import Foundation

// MARK: - 皮肤

/// 角色皮肤。现在只有小克、小G各一套「旧版女仆」，
/// 资源是 `{id}_maid_*`，默认造型仍用 `{id}_*`，所以没选皮肤的角色完全不受影响。
enum PetSkinCatalog {
    static let maid = "maid"
    /// 旧版女仆的亲密度门槛，对应「亲近」
    static let maidUnlock = 40

    struct Option: Identifiable, Hashable {
        let id: String
        let name: String
        /// 解锁所需亲密度，0 表示一开始就有
        let unlock: Int
    }

    static func options(for id: String) -> [Option] {
        switch id {
        case "claude", "gpt":
            return [
                Option(id: "", name: "B站设定", unlock: 0),
                Option(id: maid, name: "旧版女仆", unlock: maidUnlock)
            ]
        default:
            return []
        }
    }

    static func option(_ skin: String, for id: String) -> Option? {
        options(for: id).first { $0.id == skin }
    }

    /// 没在目录里的皮肤不拦，避免旧存档被误判成未解锁
    static func isUnlocked(_ skin: String, for id: String, affection: Int) -> Bool {
        guard let option = option(skin, for: id) else { return true }
        return affection >= option.unlock
    }

    /// 取资源名前缀：默认就是角色 id，女仆皮肤加 `_maid`
    static func base(_ id: String, skin: String?) -> String {
        skin == maid ? "\(id)_maid" : id
    }
}
