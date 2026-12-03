import SwiftUI

/// Bauhaus palette: flat, saturated colour fields and ink black.
enum Palette {
    static let cream = Color(red: 0.906, green: 0.890, blue: 0.847)
    static let ink = Color(red: 0.07, green: 0.07, blue: 0.07)
    static let red = Color(red: 0.89, green: 0.15, blue: 0.17)
    static let orange = Color(red: 0.91, green: 0.28, blue: 0.17)
    static let yellow = Color(red: 0.96, green: 0.77, blue: 0.09)
    static let green = Color(red: 0.18, green: 0.49, blue: 0.24)
    static let mute = Color(red: 0.07, green: 0.07, blue: 0.07).opacity(0.45)
    static let hairline = Color(red: 0.07, green: 0.07, blue: 0.07).opacity(0.25)
}

extension Font {
    /// Tight grotesk display type used for headings and big numerals.
    static func display(_ size: CGFloat, weight: Font.Weight = .bold) -> Font {
        .system(size: size, weight: weight, design: .default)
    }
}
