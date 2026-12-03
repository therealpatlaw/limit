import Foundation
import AVFoundation
#if canImport(UIKit)
import UIKit
#endif

/// Produces the over-limit warning: a looping chime (like the speed warning
/// device fitted to Singapore vans), a haptic pulse, and an optional spoken prompt.
@MainActor
final class AlertEngine {
    private(set) var isAlerting = false

    private var player: AVAudioPlayer?
    private var hapticTimer: Timer?
    private var previewTimer: Timer?
    private let synthesizer = AVSpeechSynthesizer()

    init() {
        if let player = try? AVAudioPlayer(data: ChimeSynth.makeLoop()) {
            player.numberOfLoops = -1
            player.volume = 1.0
            player.prepareToPlay()
            self.player = player
        }
        configureAudioSession()
    }

    func start(limitKmh: Int, chime: Bool, haptics: Bool, voice: Bool) {
        guard !isAlerting else { return }
        isAlerting = true

        if chime {
            // AVAudioPlayer activates the (pre-configured) audio session itself.
            player?.currentTime = 0
            player?.play()
        }

        if haptics {
            fireHaptic()
            hapticTimer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { _ in
                Task { @MainActor in self.fireHaptic() }
            }
        }

        if voice {
            let utterance = AVSpeechUtterance(string: "Slow down. Speed limit \(limitKmh).")
            utterance.rate = AVSpeechUtteranceDefaultSpeechRate
            utterance.volume = 1.0
            synthesizer.speak(utterance)
        }
    }

    func stop() {
        guard isAlerting else { return }
        isAlerting = false
        player?.stop()
        hapticTimer?.invalidate()
        hapticTimer = nil
        if synthesizer.isSpeaking {
            synthesizer.stopSpeaking(at: .immediate)
        }
        deactivateAudioSession()
    }

    /// Speaks a new limit when the road changes, so eyes can stay on the road.
    func announce(limitKmh: Int) {
        guard !isAlerting else { return }
        let utterance = AVSpeechUtterance(string: "Limit \(limitKmh)")
        utterance.rate = AVSpeechUtteranceDefaultSpeechRate
        synthesizer.speak(utterance)
    }

    /// Plays the full alert for a few seconds so the user can hear what to expect.
    func preview(limitKmh: Int, chime: Bool, haptics: Bool, voice: Bool, seconds: TimeInterval = 3) {
        previewTimer?.invalidate()
        start(limitKmh: limitKmh, chime: chime, haptics: haptics, voice: voice)
        previewTimer = Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { _ in
            Task { @MainActor in self.stop() }
        }
    }

    private func fireHaptic() {
        #if canImport(UIKit)
        let generator = UINotificationFeedbackGenerator()
        generator.prepare()
        generator.notificationOccurred(.warning)
        #endif
    }

    /// Session calls can block, so they run off the main thread (Apple flags
    /// main-thread activation as a hang risk).
    private func configureAudioSession() {
        #if os(iOS)
        DispatchQueue.global(qos: .userInitiated).async {
            let session = AVAudioSession.sharedInstance()
            // Playback category so the chime sounds with the ring switch on silent;
            // ducking lowers music or navigation audio instead of stopping it.
            try? session.setCategory(.playback, mode: .default, options: [.mixWithOthers, .duckOthers])
        }
        #endif
    }

    private func deactivateAudioSession() {
        #if os(iOS)
        DispatchQueue.global(qos: .userInitiated).async {
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        }
        #endif
    }
}

/// Generates the chime in memory so the app needs no bundled sound file.
enum ChimeSynth {
    /// One second of 16-bit mono PCM: a rising three-note chime followed by
    /// silence, so looping it gives one chime per second.
    static func makeLoop(sampleRate: Double = 44_100) -> Data {
        let total = Int(sampleRate)
        var samples = [Int16](repeating: 0, count: total)

        func tone(frequency: Double, start: Double, duration: Double, amplitude: Double = 0.7) {
            let first = Int(start * sampleRate)
            let count = Int(duration * sampleRate)
            let attack = 0.004 * sampleRate
            let release = 0.03 * sampleRate
            for i in 0..<count {
                let index = first + i
                guard index < total else { break }
                let t = Double(i) / sampleRate
                let envelope = min(1, Double(i) / attack, Double(count - i) / release)
                let value = sin(2 * .pi * frequency * t) * amplitude * envelope
                samples[index] = Int16(max(-1, min(1, value)) * 32_767)
            }
        }

        tone(frequency: 1046.5, start: 0.00, duration: 0.14) // C6
        tone(frequency: 1318.5, start: 0.17, duration: 0.14) // E6
        tone(frequency: 1568.0, start: 0.34, duration: 0.22) // G6

        return wav(samples: samples, sampleRate: Int(sampleRate))
    }

    static func wav(samples: [Int16], sampleRate: Int) -> Data {
        var data = Data()
        let dataSize = samples.count * MemoryLayout<Int16>.size

        func append(_ value: UInt32) {
            var little = value.littleEndian
            data.append(Data(bytes: &little, count: 4))
        }
        func append(_ value: UInt16) {
            var little = value.littleEndian
            data.append(Data(bytes: &little, count: 2))
        }

        data.append(contentsOf: Array("RIFF".utf8))
        append(UInt32(36 + dataSize))
        data.append(contentsOf: Array("WAVE".utf8))
        data.append(contentsOf: Array("fmt ".utf8))
        append(UInt32(16))                      // PCM chunk size
        append(UInt16(1))                       // PCM format
        append(UInt16(1))                       // mono
        append(UInt32(sampleRate))
        append(UInt32(sampleRate * 2))          // byte rate
        append(UInt16(2))                       // block align
        append(UInt16(16))                      // bits per sample
        data.append(contentsOf: Array("data".utf8))
        append(UInt32(dataSize))
        for sample in samples {
            append(UInt16(bitPattern: sample))
        }
        return data
    }
}
