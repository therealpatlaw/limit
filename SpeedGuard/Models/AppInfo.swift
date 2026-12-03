import Foundation

/// Version strings and the public links shown on the About screen.
enum AppInfo {
    static var version: String {
        Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "–"
    }

    static var build: String {
        Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "–"
    }

    // Public pages for the About screen (GitHub Pages and the repository).
    static let privacyPolicyURL = URL(string: "https://therealpatlaw.github.io/limit/privacy")!
    static let sourceURL = URL(string: "https://github.com/therealpatlaw/limit")!

    static let osmCopyrightURL = URL(string: "https://www.openstreetmap.org/copyright")!
    static let odblURL = URL(string: "https://opendatacommons.org/licenses/odbl/1-0/")!
}
