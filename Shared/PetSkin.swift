import Foundation

// MARK: - 皮肤

/// 角色皮肤。现在只有小克、小G各一套「旧版女仆」，
/// 资源是 `{id}_maid_*`，默认造型仍用 `{id}_*`，所以没选皮肤的角色完全不受影响。
enum PetSkinCatalog {
    static let maid = "maid"

    struct Option: Identifiable, Hashable {
        let id: String
        let name: String
    }

    static func options(for id: String) -> [Option] {
        switch id {
        case "claude", "gpt":
            return [
                Option(id: "", name: "B站设定"),
                Option(id: maid, name: "旧版女仆")
            ]
        default:
            return []
        }
    }

    /// 取资源名前缀：默认就是角色 id，女仆皮肤加 `_maid`
    static func base(_ id: String, skin: String?) -> String {
        skin == maid ? "\(id)_maid" : id
    }
}
