import AVFoundation
import SwiftUI

/// 九位角色怎么"说话"：只有一套中文系统语音，靠语速、音高和起手停顿拉开差别
struct PetVoiceStyle {
    var rate: Float
    var pitch: Float
    var volume: Float
    /// 开口前的小停顿，模仿"清嗓子"
    var pause: TimeInterval
}

enum PetVoiceCatalog {
    static func style(_ id: String) -> PetVoiceStyle {
        switch id {
        case "shen":
            return PetVoiceStyle(rate: 0.44, pitch: 1.18, volume: 0.9, pause: 0.14)   // 慢、软
        case "grok":
            return PetVoiceStyle(rate: 0.50, pitch: 0.82, volume: 0.95, pause: 0.05)  // 低、拽
        case "qwen":
            return PetVoiceStyle(rate: 0.52, pitch: 1.06, volume: 0.95, pause: 0.04)  // 大小姐
        case "gemini":
            return PetVoiceStyle(rate: 0.55, pitch: 1.28, volume: 0.95, pause: 0.02)  // 跳
        case "claude":
            return PetVoiceStyle(rate: 0.45, pitch: 1.00, volume: 0.9, pause: 0.10)   // 温和
        case "gpt":
            return PetVoiceStyle(rate: 0.47, pitch: 0.94, volume: 0.9, pause: 0.08)   // 冷静
        case "kimi":
            return PetVoiceStyle(rate: 0.41, pitch: 1.12, volume: 0.85, pause: 0.15)  // 轻
        case "glm":
            return PetVoiceStyle(rate: 0.39, pitch: 0.90, volume: 0.9, pause: 0.18)   // 懒
        case "doubao":
            return PetVoiceStyle(rate: 0.57, pitch: 1.32, volume: 1.0, pause: 0.0)    // 元气
        default:
            return PetVoiceStyle(rate: 0.48, pitch: 1.0, volume: 0.9, pause: 0.06)
        }
    }
}

/// 念播报。只是一个"把文字读出来"的通道，不做流式合成
@MainActor
final class PetVoiceSpeaker: NSObject, ObservableObject {
    static let shared = PetVoiceSpeaker()

    /// 正在说话的角色 id，nil 表示安静
    @Published private(set) var speakingID: String?

    private let synthesizer = AVSpeechSynthesizer()
    /// 等朗读结束的调用方（锁屏 / 灵动岛上的 AppIntent）
    private var waiters: [CheckedContinuation<Void, Never>] = []

    override init() {
        super.init()
        synthesizer.delegate = self
        // 跟随静音键：手机静音就不出声。duckOthers 让音乐自动压低，念完自动恢复
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.ambient, mode: .spokenAudio, options: [.duckOthers])
    }

    func speak(_ text: String, as characterID: String) {
        let clean = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty else { return }
        stop()

        let utterance = AVSpeechUtterance(string: clean)
        utterance.voice = AVSpeechSynthesisVoice(language: "zh-CN")
        let style = PetVoiceCatalog.style(characterID)
        utterance.rate = style.rate
        utterance.pitchMultiplier = style.pitch
        utterance.volume = style.volume
        utterance.preUtteranceDelay = style.pause
        // 句号太长，稍微收一点，念起来更像说话
        utterance.postUtteranceDelay = 0

        speakingID = characterID
        synthesizer.speak(utterance)
    }

    /// 给锁屏 / 灵动岛上的 AppIntent 用：一直等到念完，免得后台进程提前收工
    func speakAndWait(_ text: String, as characterID: String) async {
        let clean = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty else { return }

        // 后台朗读要显式激活会话，否则声音会被系统掐掉
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .spokenAudio, options: [.duckOthers])
        try? session.setActive(true)

        await withCheckedContinuation { (continuation: CheckedContinuation<Void, Never>) in
            waiters.append(continuation)
            speak(clean, as: characterID)
        }
    }

    func stop() {
        if synthesizer.isSpeaking {
            synthesizer.stopSpeaking(at: .immediate)
        }
        speakingID = nil
        resumeWaiters()
    }

    private func resumeWaiters() {
        let pending = waiters
        waiters.removeAll()
        pending.forEach { $0.resume() }
    }

}

extension PetVoiceSpeaker: AVSpeechSynthesizerDelegate {
    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        Task { @MainActor in
            self.speakingID = nil
            self.resumeWaiters()
        }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        Task { @MainActor in
            self.speakingID = nil
            self.resumeWaiters()
        }
    }
}
