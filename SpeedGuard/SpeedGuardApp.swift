import SwiftUI

@main
struct SpeedGuardApp: App {
    @StateObject private var monitor = SpeedMonitor()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(monitor)
                .environmentObject(monitor.settings)
                .preferredColorScheme(.light)
                .onAppear {
                    // Lets automated runs (simulator tests) begin monitoring without a tap.
                    if CommandLine.arguments.contains("--autostart") {
                        monitor.start()
                    }
                }
        }
    }
}
