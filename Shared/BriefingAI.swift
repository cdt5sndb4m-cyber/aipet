import Foundation

#if canImport(FoundationModels)
import FoundationModels
#endif

/// 把拼好的播报交给端上模型润色。拿不到模型就原样返回，绝不让播报空着。
enum BriefingAI {
    static func polish(_ draft: String, persona: String) async -> String {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            if let result = await onDevice(draft, persona: persona) {
                return result
            }
        }
        #endif
        return draft
    }

    #if canImport(FoundationModels)
    @available(iOS 26.0, *)
    private static func onDevice(_ draft: String, persona: String) async -> String? {
        let model = SystemLanguageModel.default
        guard case .available = model.availability else { return nil }

        let session = LanguageModelSession(
            model: model,
            instructions: """
            你是\(persona)，住在 iPhone 灵动岛里的桌宠。把用户给你的播报改写成一句口语化的话，不超过 40 个字。
            必须保留所有数字和事实，不得新增播报里没有的信息，不要用表情符号，不要加引号。
            """
        )

        do {
            let response = try await session.respond(to: draft)
            let text = response.content.trimmingCharacters(in: .whitespacesAndNewlines)
            return text.isEmpty ? nil : text
        } catch {
            return nil
        }
    }
    #endif
}
