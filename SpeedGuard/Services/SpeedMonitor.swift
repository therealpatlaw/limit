import Foundation
import Combine
import CoreLocation
#if canImport(UIKit)
import UIKit
#endif

enum SpeedState: Equatable {
    case idle      // not monitoring
    case noFix     // monitoring, waiting for GPS
    case ok
    case near      // within warn-before band under the limit
    case over      // alerting
}

enum LimitSource: Equatable {
    case manual
    case map
}

/// Central state: combines location, settings and the map lookup, decides
/// when the car is over the limit, and drives the AlertEngine.
@MainActor
final class SpeedMonitor: ObservableObject {
    @Published private(set) var isMonitoring = false
    @Published private(set) var hasFix = false
    @Published private(set) var speedKmh: Double = 0
    @Published private(set) var state: SpeedState = .idle
    @Published private(set) var mapLimit: MapSpeedLimit?
    /// True while auto-detect is on but the car is outside the bundled map's coverage.
    @Published private(set) var outsideCoverage = false
    @Published private(set) var authorization: CLAuthorizationStatus = .notDetermined
    @Published private(set) var overCount = 0
    @Published private(set) var maxSpeedKmh: Double = 0

    let settings: AppSettings

    private let location: LocationService
    private let alerts: AlertEngine
    private var offlineProvider: OfflineSpeedLimitProvider?
    private var offlineDataLoading = true
    @Published private(set) var offlineDataAvailable = false
    /// Date the bundled road data was generated (ISO 8601), for the About screen.
    @Published private(set) var offlineDataGenerated: String?
    private var cancellables = Set<AnyCancellable>()
    private var lastAnnouncedLimit: Int?
    private var staleTimer: Timer?

    /// A map limit older than this is ignored and the manual limit takes over.
    private let mapLimitMaxAge: TimeInterval = 180
    /// Readings older than this mean GPS has been lost.
    private let fixStaleAfter: TimeInterval = 6
    /// Speed must drop this far below the threshold before the alert clears.
    private let hysteresisKmh: Double = 2

    init(settings: AppSettings = AppSettings(),
         location: LocationService = LocationService()) {
        self.settings = settings
        self.location = location
        self.alerts = AlertEngine()
        authorization = location.authorization

        location.$location
            .compactMap { $0 }
            .sink { [weak self] fix in self?.handle(fix) }
            .store(in: &cancellables)

        location.$authorization
            .sink { [weak self] status in self?.authorization = status }
            .store(in: &cancellables)

        settings.objectWillChange
            .receive(on: DispatchQueue.main)
            .sink { [weak self] _ in self?.evaluate() }
            .store(in: &cancellables)

        Task { [weak self] in
            let provider = await OfflineSpeedLimitProvider.loadFromBundle()
            guard let self else { return }
            self.offlineProvider = provider
            self.offlineDataAvailable = provider != nil
            self.offlineDataGenerated = provider?.generated
            self.offlineDataLoading = false
            // A fix that arrived while the data was loading was held back; judge it now.
            if self.isMonitoring, let fix = self.location.location {
                self.handle(fix)
            }
        }
    }

    // MARK: Derived values

    var currentMapLimit: MapSpeedLimit? {
        guard settings.autoDetectLimit, let limit = mapLimit,
              Date().timeIntervalSince(limit.fetchedAt) < mapLimitMaxAge else { return nil }
        return limit
    }

    var effectiveLimitKmh: Int {
        currentMapLimit?.kmh ?? settings.manualLimitKmh
    }

    var limitSource: LimitSource {
        currentMapLimit == nil ? .manual : .map
    }

    var alertThresholdKmh: Int {
        effectiveLimitKmh + settings.toleranceKmh
    }

    var isLocationDenied: Bool {
        authorization == .denied || authorization == .restricted
    }

    // MARK: Control

    func start() {
        guard !isMonitoring else { return }
        location.requestPermission()
        location.start()
        isMonitoring = true
        hasFix = false
        speedKmh = 0
        overCount = 0
        maxSpeedKmh = 0
        outsideCoverage = false
        mapLimit = nil
        lastAnnouncedLimit = nil

        staleTimer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { _ in
            Task { @MainActor in self.checkForStaleFix() }
        }
        setIdleTimerDisabled(true)
        evaluate()
    }

    func stop() {
        guard isMonitoring else { return }
        isMonitoring = false
        location.stop()
        staleTimer?.invalidate()
        staleTimer = nil
        hasFix = false
        speedKmh = 0
        setIdleTimerDisabled(false)
        evaluate()
    }

    func toggle() {
        isMonitoring ? stop() : start()
    }

    func previewAlert() {
        alerts.preview(limitKmh: effectiveLimitKmh,
                       chime: settings.chimeEnabled,
                       haptics: settings.hapticsEnabled,
                       voice: settings.voiceEnabled)
    }

    // MARK: Internals

    private func handle(_ fix: CLLocation) {
        guard isMonitoring else { return }
        hasFix = true
        if fix.speed >= 0 {
            speedKmh = fix.speed * 3.6
            maxSpeedKmh = max(maxSpeedKmh, speedKmh)
        }
        if settings.autoDetectLimit, OfflineSpeedLimitProvider.covers(fix.coordinate) {
            outsideCoverage = false
            if offlineDataLoading {
                return // data still loading (a few hundred ms after launch); replayed when ready
            }
            if let offline = offlineProvider {
                // The lookup answers within milliseconds and evaluates itself, so the
                // fix is never judged against a stale limit in the meantime.
                lookupOffline(offline, at: fix)
                return
            }
        } else if settings.autoDetectLimit {
            // Outside Singapore nothing leaves the phone; the manual limit applies.
            outsideCoverage = true
            mapLimit = nil
        }
        evaluate()
    }

    /// Offline data answers every fix. Off the road network (car park, driveway)
    /// nothing is within range, and Singapore's legal default applies.
    private func lookupOffline(_ provider: OfflineSpeedLimitProvider, at fix: CLLocation) {
        Task { [weak self] in
            let found = await provider.limit(near: fix)
            guard let self, self.isMonitoring else { return }
            let result = found ?? MapSpeedLimit(kmh: provider.defaultKmh, roadName: nil, posted: false, fetchedAt: Date())
            self.mapLimit = result
            self.evaluate()
        }
    }

    private func checkForStaleFix() {
        guard isMonitoring, hasFix else { return }
        let age = location.lastUpdate.map { Date().timeIntervalSince($0) } ?? .infinity
        if age > fixStaleAfter {
            hasFix = false
            evaluate()
        }
    }

    private func evaluate() {
        guard isMonitoring else {
            state = .idle
            alerts.stop()
            return
        }
        guard hasFix else {
            state = .noFix
            alerts.stop()
            return
        }

        announceLimitIfChanged()

        let threshold = Double(alertThresholdKmh)
        let wasOver = state == .over
        let isOver = wasOver ? speedKmh > threshold - hysteresisKmh : speedKmh > threshold

        if isOver {
            if !wasOver {
                overCount += 1
                alerts.start(limitKmh: effectiveLimitKmh,
                             chime: settings.chimeEnabled,
                             haptics: settings.hapticsEnabled,
                             voice: settings.voiceEnabled)
            }
            state = .over
        } else {
            if wasOver { alerts.stop() }
            let nearBand = Double(effectiveLimitKmh - settings.warnBeforeKmh)
            state = speedKmh >= nearBand ? .near : .ok
        }
    }


    private func announceLimitIfChanged() {
        let limit = effectiveLimitKmh
        defer { lastAnnouncedLimit = limit }
        guard settings.voiceEnabled, settings.autoDetectLimit, hasFix,
              let previous = lastAnnouncedLimit, previous != limit, state != .over else { return }
        alerts.announce(limitKmh: limit)
    }

    private func setIdleTimerDisabled(_ disabled: Bool) {
        #if canImport(UIKit)
        UIApplication.shared.isIdleTimerDisabled = disabled
        #endif
    }
}
