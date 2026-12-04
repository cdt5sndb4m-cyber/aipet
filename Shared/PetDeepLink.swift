import Foundation

/// App 的深链接。桌面组件、锁屏、灵动岛上点按钮，都靠这个把 App 叫起来执行
enum PetDeepLink {
    static let scheme = "aipet"

    enum Action: String {
        case speak
        case feed
        case pat

        var url: URL { URL(string: "aipet://\(rawValue)")! }
    }

    static let speak = Action.speak.url
    static let feed = Action.feed.url
    static let pat = Action.pat.url

    static func action(for url: URL) -> Action? {
        guard url.scheme == scheme else { return nil }
        let key = url.host ?? url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        return Action(rawValue: key)
    }

    /// 兼容旧写法
    static func isSpeakRequest(_ url: URL) -> Bool { action(for: url) == .speak }
}
