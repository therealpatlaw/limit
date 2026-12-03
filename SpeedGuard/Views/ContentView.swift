import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

struct ContentView: View {
    @EnvironmentObject private var monitor: SpeedMonitor
    @EnvironmentObject private var settings: AppSettings
    @State private var showSettings = false

    var body: some View {
        ZStack {
            Backdrop(state: monitor.state)

            VStack(alignment: .leading, spacing: 0) {
                Header(showSettings: $showSettings)
                    .padding(.horizontal, 24)
                    .padding(.top, 8)

                Spacer(minLength: 8)

                SpeedDial()
                    .padding(.horizontal, 24)

                Spacer(minLength: 8)

                Rule()
                StatRow()
                Rule()
                QuickLimitPicker()
                Rule()
                Footer()
            }
            .padding(.bottom, 12)
        }
        .foregroundStyle(Palette.ink)
        .sheet(isPresented: $showSettings) {
            SettingsView()
        }
        .onAppear {
            // Used by Tools/capture_screenshots.sh to photograph the settings sheet.
            if CommandLine.arguments.contains("--settings") { showSettings = true }
        }
    }
}

// MARK: - Backdrop

/// A single flat colour field per state; the over-limit state pulses
/// between red and orange-red twice a second.
private struct Backdrop: View {
    let state: SpeedState

    var body: some View {
        Group {
            switch state {
            case .over:
                TimelineView(.periodic(from: .now, by: 0.5)) { context in
                    let bright = Int(context.date.timeIntervalSinceReferenceDate * 2) % 2 == 0
                    (bright ? Palette.red : Palette.orange)
                }
            case .near:
                Palette.yellow
            case .idle, .noFix, .ok:
                Palette.cream
            }
        }
        .ignoresSafeArea()
    }
}

private struct Rule: View {
    var body: some View {
        Rectangle().fill(Palette.hairline).frame(height: 1)
    }
}

// MARK: - Header

private struct Header: View {
    @EnvironmentObject private var monitor: SpeedMonitor
    @Binding var showSettings: Bool

    var body: some View {
        HStack(alignment: .top) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Limit")
                    .font(.display(44))
                    .tracking(-1.5)
                Text(statusText)
                    .font(.display(13, weight: .semibold))
                    .tracking(0.5)
                    .textCase(.uppercase)
                    .padding(.top, 10)
                    .accessibilityAddTraits(.updatesFrequently)
                if monitor.isLocationDenied {
                    #if canImport(UIKit)
                    if let url = URL(string: UIApplication.openSettingsURLString) {
                        Link("Location is off · open Settings", destination: url)
                            .font(.display(13, weight: .semibold))
                            .foregroundStyle(Palette.red)
                    }
                    #endif
                }
            }
            Spacer()
            Button {
                showSettings = true
            } label: {
                Image(systemName: "chevron.down")
                    .font(.system(size: 20, weight: .bold))
                    .frame(width: 44, height: 44)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Settings")
        }
    }

    private var statusText: String {
        switch monitor.state {
        case .idle: return "Tap start to begin"
        case .noFix: return "Waiting for GPS"
        case .ok: return "Within limit"
        case .near: return "Approaching limit"
        case .over: return "Slow down"
        }
    }
}

// MARK: - Dial

/// A black disc carrying the speed, ringed by dots that fill like a gauge,
/// with the limit sign overlapping its lower-left edge.
private struct SpeedDial: View {
    @EnvironmentObject private var monitor: SpeedMonitor

    var body: some View {
        GeometryReader { geo in
            let side = min(geo.size.width, geo.size.height)
            let disc = side * 0.80
            ZStack {
                DotGauge(speedKmh: monitor.speedKmh, limitKmh: monitor.effectiveLimitKmh, active: monitor.hasFix)
                    .frame(width: side, height: side)

                Circle()
                    .fill(Palette.ink)
                    .frame(width: disc, height: disc)

                VStack(spacing: -4) {
                    Text(monitor.hasFix ? "\(Int(monitor.speedKmh.rounded()))" : "--")
                        .font(.display(disc * 0.46))
                        .tracking(-disc * 0.02)
                        .monospacedDigit()
                        .minimumScaleFactor(0.5)
                        .lineLimit(1)
                        .contentTransition(.numericText())
                        .animation(.linear(duration: 0.2), value: Int(monitor.speedKmh.rounded()))
                    Text("km/h")
                        .font(.display(disc * 0.07, weight: .semibold))
                        .tracking(1)
                        .opacity(0.7)
                }
                .foregroundStyle(Palette.cream)
                .frame(width: disc, height: disc)

                LimitSign(kmh: monitor.effectiveLimitKmh, size: disc * 0.34)
                    .offset(x: -disc * 0.36, y: disc * 0.30)
            }
            .frame(width: geo.size.width, height: geo.size.height)
            .accessibilityElement(children: .combine)
            .accessibilityLabel(monitor.hasFix
                ? "\(Int(monitor.speedKmh.rounded())) kilometres per hour, limit \(monitor.effectiveLimitKmh)"
                : "No GPS fix, limit \(monitor.effectiveLimitKmh)")
        }
        .aspectRatio(1, contentMode: .fit)
    }
}

/// Forty dots on a 270° arc. Dots up to the limit fill black; dots past it fill red.
private struct DotGauge: View {
    let speedKmh: Double
    let limitKmh: Int
    let active: Bool

    private let count = 40
    private let limitIndex = 30

    var body: some View {
        Canvas { context, size in
            let radius = min(size.width, size.height) / 2 - 4
            let center = CGPoint(x: size.width / 2, y: size.height / 2)
            let dotRadius = radius * 0.028
            let lit = active ? min(count, Int((speedKmh / Double(max(limitKmh, 1))) * Double(limitIndex))) : 0
            for i in 0..<count {
                let fraction = Double(i) / Double(count - 1)
                let angle = (135 + 270 * fraction) * Double.pi / 180
                let point = CGPoint(x: center.x + radius * cos(angle), y: center.y + radius * sin(angle))
                let rect = CGRect(x: point.x - dotRadius, y: point.y - dotRadius, width: dotRadius * 2, height: dotRadius * 2)
                let color: Color
                if i < lit {
                    color = i >= limitIndex ? Palette.red : Palette.ink
                } else {
                    color = i == limitIndex ? Palette.red.opacity(0.6) : Palette.ink.opacity(0.18)
                }
                context.fill(Path(ellipseIn: rect), with: .color(color))
            }
        }
    }
}

/// Red-ringed circular sign, as posted on Singapore roads.
struct LimitSign: View {
    let kmh: Int
    var size: CGFloat = 104

    var body: some View {
        ZStack {
            Circle().fill(.white)
            Circle().strokeBorder(Palette.red, lineWidth: size * 0.12).padding(size * 0.03)
            Text("\(kmh)")
                .font(.display(size * 0.40, weight: .heavy))
                .tracking(-size * 0.015)
                .foregroundStyle(Palette.ink)
                .minimumScaleFactor(0.5)
        }
        .frame(width: size, height: size)
        .accessibilityLabel("Speed limit \(kmh)")
    }
}

// MARK: - Stats, limits, footer

private struct StatRow: View {
    @EnvironmentObject private var monitor: SpeedMonitor
    @EnvironmentObject private var settings: AppSettings

    var body: some View {
        HStack(spacing: 0) {
            stat(label: "Max", value: monitor.isMonitoring ? "\(Int(monitor.maxSpeedKmh.rounded()))" : "–")
            Rectangle().fill(Palette.hairline).frame(width: 1)
            stat(label: "Over limit", value: monitor.isMonitoring ? "\(monitor.overCount)" : "–")
            Rectangle().fill(Palette.hairline).frame(width: 1)
            stat(label: "Alert at", value: "\(monitor.alertThresholdKmh)")
        }
        .frame(height: 64)
    }

    private func stat(label: String, value: String) -> some View {
        HStack(alignment: .lastTextBaseline) {
            Text(label)
                .font(.display(12, weight: .medium))
                .foregroundStyle(Palette.mute)
            Spacer()
            Text(value)
                .font(.display(30))
                .tracking(-1)
                .monospacedDigit()
        }
        .padding(.horizontal, 16)
        .frame(maxWidth: .infinity)
    }
}

private struct QuickLimitPicker: View {
    @EnvironmentObject private var settings: AppSettings
    @EnvironmentObject private var monitor: SpeedMonitor

    var body: some View {
        HStack(spacing: 0) {
            ForEach(AppSettings.quickLimitsKmh, id: \.self) { limit in
                let selected = settings.manualLimitKmh == limit
                Button {
                    settings.manualLimitKmh = limit
                } label: {
                    Text("\(limit)")
                        .font(.display(17))
                        .monospacedDigit()
                        .foregroundStyle(selected ? Palette.cream : Palette.ink)
                        .frame(width: 46, height: 46)
                        .background(
                            Circle().fill(selected ? Palette.ink : .clear)
                        )
                        .overlay(
                            Circle().strokeBorder(Palette.ink, lineWidth: selected ? 0 : 1.5)
                        )
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Set limit to \(limit)")
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(.horizontal, 12)
        .frame(height: 72)
    }
}

private struct Footer: View {
    @EnvironmentObject private var monitor: SpeedMonitor
    @EnvironmentObject private var settings: AppSettings

    var body: some View {
        HStack(alignment: .center, spacing: 20) {
            Button {
                monitor.toggle()
            } label: {
                Text(monitor.isMonitoring ? "Stop" : "Start")
                    .font(.display(18))
                    .foregroundStyle(monitor.state == .over ? Palette.ink : Palette.cream)
                    .frame(width: 96, height: 96)
                    .background(Circle().fill(monitor.state == .over ? Palette.cream : Palette.ink))
            }
            .buttonStyle(.plain)
            .accessibilityLabel(monitor.isMonitoring ? "Stop monitoring" : "Start monitoring")

            VStack(alignment: .leading, spacing: 4) {
                Text("Limit source")
                    .font(.display(12, weight: .medium))
                    .foregroundStyle(Palette.mute)
                Text(sourceText)
                    .font(.display(15, weight: .semibold))
                    .lineLimit(3)
            }
            Spacer()
        }
        .padding(.horizontal, 24)
        .padding(.top, 16)
    }

    private var sourceText: String {
        if let map = monitor.currentMapLimit {
            switch (map.roadName, map.posted) {
            case let (name?, true): return "\(name) · posted"
            case let (name?, false): return "\(name) · no sign on map, default applies"
            case (nil, true): return "Posted limit from map"
            case (nil, false): return "No road nearby · Singapore default"
            }
        }
        if settings.autoDetectLimit {
            if !monitor.isMonitoring { return "Auto-detect on · manual until a road is found" }
            return monitor.outsideCoverage ? "Outside Singapore · using manual" : "Finding your road…"
        }
        return "Set manually"
    }
}
