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
    /// 系统里所有中文音色，按音质排序
    struct VoiceOption: Identifiable, Hashable {
        let id: String
        let name: String
        let quality: String
        let lang: String
    }

    static var chineseVoices: [VoiceOption] {
        AVSpeechSynthesisVoice.speechVoices()
            .filter { $0.language.hasPrefix("zh") }
            .map { voice in
                let q: String
                switch voice.quality {
                case .premium: q = "高级"
                case .enhanced: q = "增强"
                default: q = "标准"
                }
                return VoiceOption(id: voice.identifier, name: voice.name, quality: q, lang: voice.language)
            }
            .sorted { rank($0.quality) > rank($1.quality) }
    }

    private static func rank(_ quality: String) -> Int {
        switch quality {
        case "高级": return 3
        case "增强": return 2
        default: return 1
        }
    }

    /// 用户手动指定的音色
    static var overrideID: String {
        get { UserDefaults.standard.string(forKey: "pet.voiceID") ?? "" }
        set { UserDefaults.standard.set(newValue, forKey: "pet.voiceID") }
    }

    /// 给某个角色挑音色：优先用系统里音质最好的中文音色，再按角色错开
    static func voice(for id: String) -> AVSpeechSynthesisVoice? {
        let all = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("zh") }
        if !overrideID.isEmpty, let picked = all.first(where: { $0.identifier == overrideID }) {
            return picked
        }
        guard !all.isEmpty else { return AVSpeechSynthesisVoice(language: "zh-CN") }

        let ranked = all.sorted { a, b in
            let qa: Int, qb: Int
            switch a.quality { case .premium: qa = 3; case .enhanced: qa = 2; default: qa = 1 }
            switch b.quality { case .premium: qb = 3; case .enhanced: qb = 2; default: qb = 1 }
            if qa != qb { return qa > qb }
            return a.language < b.language
        }
        let order = CharacterCatalog.all.firstIndex { $0.id == id } ?? 0
        return ranked[order % ranked.count]
    }

    static func style(_ id: String) -> PetVoiceStyle {
        switch id {
        case "shen":
            return PetVoiceStyle(rate: 0.46, pitch: 1.06, volume: 0.95, pause: 0.12)   // 慢、软
        case "grok":
            return PetVoiceStyle(rate: 0.50, pitch: 0.90, volume: 0.95, pause: 0.06)   // 低、拽
        case "qwen":
            return PetVoiceStyle(rate: 0.50, pitch: 1.02, volume: 0.95, pause: 0.05)   // 大小姐
        case "gemini":
            return PetVoiceStyle(rate: 0.52, pitch: 1.10, volume: 0.95, pause: 0.03)   // 跳
        case "claude":
            return PetVoiceStyle(rate: 0.47, pitch: 0.99, volume: 0.95, pause: 0.10)   // 温和
        case "gpt":
            return PetVoiceStyle(rate: 0.48, pitch: 0.95, volume: 0.95, pause: 0.08)   // 冷静
        case "kimi":
            return PetVoiceStyle(rate: 0.44, pitch: 1.05, volume: 0.9, pause: 0.14)    // 轻
        case "glm":
            return PetVoiceStyle(rate: 0.42, pitch: 0.93, volume: 0.9, pause: 0.16)    // 懒
        case "doubao":
            return PetVoiceStyle(rate: 0.53, pitch: 1.12, volume: 1.0, pause: 0.02)    // 元气
        default:
            return PetVoiceStyle(rate: 0.48, pitch: 1.0, volume: 0.95, pause: 0.06)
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
        utterance.voice = PetVoiceCatalog.voice(for: characterID)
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
