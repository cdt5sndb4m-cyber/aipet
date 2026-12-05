import AppIntents
import ActivityKit
import Foundation

/// 快捷指令入口：把任何 App 里的一句话、一条标题、一个数字丢给她念出来。
/// 会写进播报卡，并顺手更新正在跑的实时活动。
struct TellPetIntent: AppIntent {
    static var title: LocalizedStringResource = "跟AI娘说句话"
    static var description = IntentDescription("把一句话写进她的播报里，顺便刷新灵动岛。")

    @Parameter(title: "要说的话")
    var text: String

    @Parameter(title: "谁来念", description: "小鲸 / 小格 / 小千 / 小双 / 小克 / 小G / 小月 / 小谱 / 小豆，留空就用当前 C 位")
    var character: String?

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else {
            return .result(dialog: "什么都没说呀。")
        }

        let line = String(trimmed.prefix(60))
        var spoken = line
        let state = PetStore.update { current in
            let speaker = Self.resolve(character, in: current)
            spoken = BriefingVoice.custom(speaker, text: line)
            current.briefing = Briefing(text: spoken, speakerID: speaker, updatedAt: AppClock.now)
        }

        if let activity = Activity<PetActivityAttributes>.activities.first {
            var content = activity.content.state
            content.message = String(spoken.prefix(40))
            await activity.update(ActivityContent(state: content, staleDate: nil))
        }

        let speakerName = state.name(of: state.briefing.speakerID)
        return .result(dialog: "\(speakerName)：\(spoken)")
    }

    private static func resolve(_ raw: String?, in state: PetState) -> String {
        guard let raw, !raw.trimmingCharacters(in: .whitespaces).isEmpty else {
            return state.selectedID
        }
        let key = raw.trimmingCharacters(in: .whitespaces)
        let match = CharacterCatalog.all.first { profile in
            profile.id == key || profile.name == key || state.name(of: profile.id) == key
        }
        return match?.id ?? state.selectedID
    }
}
