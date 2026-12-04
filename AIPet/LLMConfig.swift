import Foundation
import Security

// MARK: - 服务商预设

/// 四家常用国产模型 + 自定义。都是 OpenAI 兼容接口，只是地址和模型名不同。
enum LLMProvider: String, CaseIterable, Identifiable {
    case deepseek
    case kimi
    case doubao
    case zhipu
    case custom

    var id: String { rawValue }

    var label: String {
        switch self {
        case .deepseek: return "DeepSeek"
        case .kimi: return "Kimi"
        case .doubao: return "豆包 · 火山方舟"
        case .zhipu: return "智谱 GLM"
        case .custom: return "自定义"
        }
    }

    var defaultBaseURL: String {
        switch self {
        case .deepseek: return "https://api.deepseek.com/v1"
        case .kimi: return "https://api.moonshot.cn/v1"
        case .doubao: return "https://ark.cn-beijing.volces.com/api/v3"
        case .zhipu: return "https://open.bigmodel.cn/api/paas/v4"
        case .custom: return ""
        }
    }

    var defaultModel: String {
        switch self {
        case .deepseek: return "deepseek-chat"
        case .kimi: return "kimi-latest"
        case .doubao: return ""
        case .zhipu: return "glm-4-flash"
        case .custom: return ""
        }
    }

    var note: String {
        switch self {
        case .deepseek:
            return "在 platform.deepseek.com 创建 API Key，模型填 deepseek-chat。"
        case .kimi:
            return "在 platform.moonshot.cn 创建 API Key，模型填 kimi-latest。"
        case .doubao:
            return "火山方舟要先去控制台创建推理接入点，模型名填 ep- 开头的那串接入点 ID。"
        case .zhipu:
            return "在 open.bigmodel.cn 创建 API Key，模型填 glm-4-flash 或 glm-4-plus。"
        case .custom:
            return "任何 OpenAI 兼容接口：地址填到 /v1 这一级，程序会自动接 /chat/completions。"
        }
    }
}

// MARK: - 配置

struct LLMSettings: Codable, Equatable {
    var provider: String = LLMProvider.deepseek.rawValue
    var baseURL: String = LLMProvider.deepseek.defaultBaseURL
    var model: String = LLMProvider.deepseek.defaultModel
    var temperature: Double = 0.8

    var providerKind: LLMProvider { LLMProvider(rawValue: provider) ?? .custom }

    /// 拼出 /chat/completions。用户可能填到 /v1 也可能填完整路径，两种都接住。
    var chatCompletionsURL: URL? {
        var base = baseURL.trimmingCharacters(in: .whitespacesAndNewlines)
        while base.hasSuffix("/") { base.removeLast() }
        guard !base.isEmpty else { return nil }
        if base.hasSuffix("/chat/completions") { return URL(string: base) }
        return URL(string: base + "/chat/completions")
    }

    var isComplete: Bool {
        chatCompletionsURL != nil && !model.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }
}

// MARK: - Keychain

/// API Key 不进 UserDefaults，单独放钥匙串。
enum KeychainStore {
    private static let service = "com.example.aipet.llm"

    static func save(_ value: String, account: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
        SecItemDelete(query as CFDictionary)
        guard !value.isEmpty else { return }
        var item = query
        item[kSecValueData as String] = Data(value.utf8)
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock as String
        SecItemAdd(item as CFDictionary, nil)
    }

    static func read(account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var result: AnyObject?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
}

// MARK: - 配置存取

final class LLMConfigStore: ObservableObject {
    static let shared = LLMConfigStore()

    private let defaultsKey = "llm.settings.v1"
    private let keychainAccount = "llm.apiKey"

    @Published var settings: LLMSettings
    @Published var apiKey: String

    init() {
        if let data = UserDefaults.standard.data(forKey: defaultsKey),
           let decoded = try? JSONDecoder().decode(LLMSettings.self, from: data) {
            settings = decoded
        } else {
            settings = LLMSettings()
        }
        apiKey = KeychainStore.read(account: keychainAccount) ?? ""
    }

    var isReady: Bool {
        !apiKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && settings.isComplete
    }

    /// 切换服务商时把地址和模型带过去，用户只补 Key
    func applyProvider(_ provider: LLMProvider) {
        settings.provider = provider.rawValue
        if provider != .custom {
            settings.baseURL = provider.defaultBaseURL
            if !provider.defaultModel.isEmpty {
                settings.model = provider.defaultModel
            }
        }
    }

    func save() {
        if let data = try? JSONEncoder().encode(settings) {
            UserDefaults.standard.set(data, forKey: defaultsKey)
        }
        KeychainStore.save(apiKey.trimmingCharacters(in: .whitespacesAndNewlines), account: keychainAccount)
    }
}
