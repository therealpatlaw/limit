import Foundation
import Combine

/// User-adjustable settings, persisted in UserDefaults.
/// All speeds are stored in km/h.
final class AppSettings: ObservableObject {
    private enum Keys {
        static let manualLimit = "manualLimitKmh"
        static let autoDetect = "autoDetectLimit"
        static let tolerance = "toleranceKmh"
        static let warnBefore = "warnBeforeKmh"
        static let chime = "chimeEnabled"
        static let haptics = "hapticsEnabled"
        static let voice = "voiceEnabled"
    }

    /// Common Singapore road limits, shown as one-tap buttons.
    static let quickLimitsKmh = [40, 50, 60, 70, 80, 90]

    private let defaults: UserDefaults

    /// The limit used when auto-detect is off or has no answer.
    @Published var manualLimitKmh: Int {
        didSet { defaults.set(manualLimitKmh, forKey: Keys.manualLimit) }
    }

    /// Look up the posted limit for the current road from OpenStreetMap.
    @Published var autoDetectLimit: Bool {
        didSet { defaults.set(autoDetectLimit, forKey: Keys.autoDetect) }
    }

    /// Alert only once speed exceeds limit + tolerance.
    @Published var toleranceKmh: Int {
        didSet { defaults.set(toleranceKmh, forKey: Keys.tolerance) }
    }

    /// Show an amber "approaching" state this many km/h below the limit.
    @Published var warnBeforeKmh: Int {
        didSet { defaults.set(warnBeforeKmh, forKey: Keys.warnBefore) }
    }

    @Published var chimeEnabled: Bool {
        didSet { defaults.set(chimeEnabled, forKey: Keys.chime) }
    }

    @Published var hapticsEnabled: Bool {
        didSet { defaults.set(hapticsEnabled, forKey: Keys.haptics) }
    }

    @Published var voiceEnabled: Bool {
        didSet { defaults.set(voiceEnabled, forKey: Keys.voice) }
    }

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
        manualLimitKmh = defaults.object(forKey: Keys.manualLimit) as? Int ?? 50
        autoDetectLimit = defaults.object(forKey: Keys.autoDetect) as? Bool ?? true
        toleranceKmh = defaults.object(forKey: Keys.tolerance) as? Int ?? 0
        warnBeforeKmh = defaults.object(forKey: Keys.warnBefore) as? Int ?? 5
        chimeEnabled = defaults.object(forKey: Keys.chime) as? Bool ?? true
        hapticsEnabled = defaults.object(forKey: Keys.haptics) as? Bool ?? true
        voiceEnabled = defaults.object(forKey: Keys.voice) as? Bool ?? false
    }
}
