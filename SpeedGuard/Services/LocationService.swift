import Foundation
import CoreLocation
import Combine

/// Wraps CLLocationManager and publishes the latest usable GPS fix.
/// Speed comes from `CLLocation.speed` (metres per second, Doppler-derived),
/// which is far steadier than differentiating positions.
final class LocationService: NSObject, ObservableObject {
    @Published private(set) var location: CLLocation?
    @Published private(set) var authorization: CLAuthorizationStatus = .notDetermined
    @Published private(set) var lastUpdate: Date?

    /// Fixes with worse horizontal accuracy (metres) are discarded; their speed is unreliable.
    var maxAcceptableAccuracy: CLLocationAccuracy = 65

    private let manager = CLLocationManager()
    private var isRunning = false

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBestForNavigation
        manager.distanceFilter = kCLDistanceFilterNone
        #if os(iOS)
        manager.activityType = .automotiveNavigation
        manager.pausesLocationUpdatesAutomatically = false
        manager.showsBackgroundLocationIndicator = true
        #endif
        authorization = manager.authorizationStatus
    }

    var isAuthorized: Bool {
        #if os(iOS)
        return authorization == .authorizedWhenInUse || authorization == .authorizedAlways
        #else
        return authorization == .authorizedAlways
        #endif
    }

    func requestPermission() {
        if manager.authorizationStatus == .notDetermined {
            manager.requestWhenInUseAuthorization()
        }
    }

    func start() {
        guard !isRunning else { return }
        isRunning = true
        #if os(iOS)
        // Requires the "location" entry in UIBackgroundModes (see Info.plist).
        manager.allowsBackgroundLocationUpdates = true
        #endif
        manager.startUpdatingLocation()
    }

    func stop() {
        isRunning = false
        manager.stopUpdatingLocation()
        #if os(iOS)
        manager.allowsBackgroundLocationUpdates = false
        #endif
        location = nil
        lastUpdate = nil
    }
}

extension LocationService: CLLocationManagerDelegate {
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        authorization = manager.authorizationStatus
        if isRunning, isAuthorized {
            manager.startUpdatingLocation()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let latest = locations.last else { return }
        guard latest.horizontalAccuracy >= 0,
              latest.horizontalAccuracy <= maxAcceptableAccuracy,
              latest.timestamp.timeIntervalSinceNow > -5 else { return }
        location = latest
        lastUpdate = Date()
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        // kCLErrorLocationUnknown and similar are transient; Core Location keeps retrying.
    }
}
