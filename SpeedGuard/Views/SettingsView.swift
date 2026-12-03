import SwiftUI

struct SettingsView: View {
    @EnvironmentObject private var monitor: SpeedMonitor
    @EnvironmentObject private var settings: AppSettings
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Stepper(value: $settings.manualLimitKmh, in: 20...130, step: 5) {
                        LabeledContent("Manual limit", value: "\(settings.manualLimitKmh) km/h")
                    }
                    Toggle("Auto-detect from map", isOn: $settings.autoDetectLimit)
                } header: {
                    Text("Speed limit")
                } footer: {
                    Text(monitor.offlineDataAvailable
                         ? "Auto-detect uses a built-in map of Singapore's roads, so it works without mobile data and nothing leaves your phone. Roads with no recorded sign get the legal default of 50 km/h (80 on expressways). Outside Singapore the manual limit applies. Always check the signs."
                         : "The built-in road map could not be loaded, so the manual limit applies. Always check the signs.")
                }

                Section {
                    Stepper(value: $settings.toleranceKmh, in: 0...15) {
                        LabeledContent("Tolerance", value: "+\(settings.toleranceKmh) km/h")
                    }
                    Stepper(value: $settings.warnBeforeKmh, in: 0...15) {
                        LabeledContent("Amber warning", value: "\(settings.warnBeforeKmh) km/h below")
                    }
                    Toggle("Chime", isOn: $settings.chimeEnabled)
                    Toggle("Vibration", isOn: $settings.hapticsEnabled)
                    Toggle("Voice prompt", isOn: $settings.voiceEnabled)
                    Button("Test alert for 3 seconds") {
                        monitor.previewAlert()
                    }
                } header: {
                    Text("Alert")
                } footer: {
                    Text("The chime repeats every second until you drop back under the limit. It plays even with the ring switch on silent and ducks music or navigation audio while sounding.")
                }

                Section("How it works") {
                    Text("Speed comes from GPS and is usually within 1 to 2 km/h of the car's speedometer, which itself reads slightly high by design.")
                    Text("While monitoring, the screen stays on and the app keeps running in the background, with the blue location indicator in the status bar.")
                    Text("Limit is an aid, not a guarantee. Posted signs and your own attention take precedence.")
                }
                .font(.footnote)
                .foregroundStyle(.secondary)

                Section {
                    LabeledContent("Version", value: "\(AppInfo.version) (\(AppInfo.build))")
                    if let generated = monitor.offlineDataGenerated {
                        LabeledContent("Road data", value: "Singapore, \(generated)")
                    }
                    Link("OpenStreetMap copyright", destination: AppInfo.osmCopyrightURL)
                    Link("Privacy policy", destination: AppInfo.privacyPolicyURL)
                    Link("Road data and build tools", destination: AppInfo.sourceURL)
                } header: {
                    Text("About")
                } footer: {
                    Text("Map data © OpenStreetMap contributors, available under the Open Database License (ODbL). The speed-limit file built from it is offered under the same licence at the link above. Your location never leaves your phone.")
                }
            }
            .scrollContentBackground(.hidden)
            .background(Palette.cream)
            .tint(Palette.ink)
            .navigationTitle("Settings")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                        .font(.display(17))
                }
            }
        }
        .foregroundStyle(Palette.ink)
    }
}
