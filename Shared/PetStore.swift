import Foundation
import WidgetKit

enum SharedConfig {
    /// App Group 开关。
    ///
    /// - `nil`（默认）：不依赖 App Group，App 和小组件各存各的状态。
    ///   小组件里的「投喂 / 摸摸」照样能用、数据照样会涨，只是不会和主 App 同步。
    ///   免费 Apple ID 签名时用这个模式，不会因为缺少能力而签不过。
    /// - 填上 `"group.你的前缀.aipet"`：三端共享同一份状态。
    ///   需要付费开发者账号，并在两个 target 的 Signing & Capabilities 里加上 App Groups。
    static let appGroupID: String? = nil

    static let stateKey = "pet.state.v1"
    static let widgetKind = "PetHomeWidget"
}

/// 状态存储。开了 App Group 就写共享域，没开就各自写自己的 standard。
enum PetStore {
    static var isShared: Bool { SharedConfig.appGroupID != nil }

    static var defaults: UserDefaults {
        if let id = SharedConfig.appGroupID, let shared = UserDefaults(suiteName: id) {
            return shared
        }
        return .standard
    }

    static func load() -> PetState {
        guard
            let data = defaults.data(forKey: SharedConfig.stateKey),
            let state = try? JSONDecoder().decode(PetState.self, from: data)
        else {
            return .initial
        }
        return state
    }

    static func save(_ state: PetState, reloadWidget: Bool = true) {
        if let data = try? JSONEncoder().encode(state) {
            defaults.set(data, forKey: SharedConfig.stateKey)
        }
        if reloadWidget {
            WidgetCenter.shared.reloadTimelines(ofKind: SharedConfig.widgetKind)
        }
    }

    /// 读 -> 结算 -> 修改 -> 写，一步到位
    @discardableResult
    static func update(_ body: (inout PetState) -> Void) -> PetState {
        PetPresenceStore.mark()
        var state = load()
        state.tick()
        body(&state)
        save(state)
        return state
    }
}
