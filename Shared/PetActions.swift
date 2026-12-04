import AppIntents
import SwiftUI
import WidgetKit

extension Notification.Name {
    /// 锁屏 / 灵动岛上的按钮改了数据，App 收到后重读存档
    static let petDidChange = Notification.Name("pet.didChange")
}

/// 锁屏 / 灵动岛的按钮跑在 **App 进程**里（不是组件扩展），所以能直接读写 App 自己的存档，
/// 不需要 App Group。桌面组件的按钮仍然只能用深链接，那个是另一套沙盒。
struct PetFeedIntent: AppIntent {
    static var title: LocalizedStringResource = "投喂"
    static var description = IntentDescription("给 C 位的角色投一个饭团")
    static var openAppWhenRun: Bool = false

    func perform() async throws -> some IntentResult {
        PetStore.update { current in
            let id = current.selectedID
            current.feed(id)
        }
        NotificationCenter.default.post(name: .petDidChange, object: nil)
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}

struct PetPatIntent: AppIntent {
    static var title: LocalizedStringResource = "摸摸"
    static var description = IntentDescription("摸摸 C 位角色的头")
    static var openAppWhenRun: Bool = false

    func perform() async throws -> some IntentResult {
        PetStore.update { current in
            let id = current.selectedID
            current.pat(id)
        }
        NotificationCenter.default.post(name: .petDidChange, object: nil)
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}

/// AudioPlaybackIntent：告诉系统"这次要出声"，锁屏上点按不会被立刻掐断
struct PetSpeakIntent: AudioPlaybackIntent {
    static var title: LocalizedStringResource = "念一遍"
    static var description = IntentDescription("让当前角色把最新播报念出来")
    static var openAppWhenRun: Bool = false

    func perform() async throws -> some IntentResult {
        let state = PetStore.load()
        let text = state.briefing.text
        guard !text.isEmpty else { return .result() }

        await PetVoiceSpeaker.shared.speakAndWait(text, as: state.briefing.speakerID)
        return .result()
    }
}
