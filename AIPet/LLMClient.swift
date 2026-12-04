import Foundation

/// 一轮对话。role 只用 system / user / assistant 三种。
struct LLMTurn {
    let role: String
    let content: String
}

enum LLMError: LocalizedError {
    case notConfigured
    case badURL
    case http(Int, String)
    case emptyReply

    var errorDescription: String? {
        switch self {
        case .notConfigured:
            return "还没填好接口地址、模型名或 API Key"
        case .badURL:
            return "接口地址不对，检查一下 Base URL"
        case .http(let code, let body):
            let brief = body.trimmingCharacters(in: .whitespacesAndNewlines)
            return "接口返回 \(code)" + (brief.isEmpty ? "" : "：\(String(brief.prefix(160)))")
        case .emptyReply:
            return "模型没有返回内容"
        }
    }
}

/// OpenAI 兼容的聊天客户端：/chat/completions + SSE 流式。
final class LLMClient {
    static let shared = LLMClient()

    private let session: URLSession

    private init() {
        let config = URLSessionConfiguration.default
        config.timeoutIntervalForRequest = 90
        config.timeoutIntervalForResource = 180
        config.waitsForConnectivity = false
        session = URLSession(configuration: config)
    }

    // MARK: - 流式

    func stream(turns: [LLMTurn], settings: LLMSettings, apiKey: String) -> AsyncThrowingStream<String, Error> {
        AsyncThrowingStream { continuation in
            let task = Task {
                do {
                    let request = try makeRequest(turns: turns, settings: settings, apiKey: apiKey, stream: true)
                    let (bytes, response) = try await session.bytes(for: request)
                    guard let http = response as? HTTPURLResponse else { throw LLMError.badURL }
                    guard http.statusCode == 200 else {
                        throw LLMError.http(http.statusCode, await Self.errorBody(bytes))
                    }

                    for try await line in bytes.lines {
                        try Task.checkCancellation()
                        guard line.hasPrefix("data:") else { continue }
                        let payload = String(line.dropFirst(5)).trimmingCharacters(in: .whitespaces)
                        if payload.isEmpty { continue }
                        if payload == "[DONE]" { break }
                        if let piece = Self.parseDelta(payload) {
                            continuation.yield(piece)
                        }
                    }
                    continuation.finish()
                } catch is CancellationError {
                    continuation.finish()
                } catch {
                    continuation.finish(throwing: error)
                }
            }
            continuation.onTermination = { _ in task.cancel() }
        }
    }

    // MARK: - 非流式（设置页测试连接用）

    func complete(turns: [LLMTurn], settings: LLMSettings, apiKey: String) async throws -> String {
        let request = try makeRequest(turns: turns, settings: settings, apiKey: apiKey, stream: false)
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw LLMError.badURL }
        guard http.statusCode == 200 else {
            throw LLMError.http(http.statusCode, String(data: data, encoding: .utf8) ?? "")
        }
        guard let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let choices = object["choices"] as? [[String: Any]],
              let first = choices.first,
              let message = first["message"] as? [String: Any],
              let content = message["content"] as? String,
              !content.isEmpty else {
            throw LLMError.emptyReply
        }
        return content
    }

    // MARK: - 组装请求

    private func makeRequest(turns: [LLMTurn], settings: LLMSettings, apiKey: String, stream: Bool) throws -> URLRequest {
        guard let url = settings.chatCompletionsURL else { throw LLMError.badURL }
        let key = apiKey.trimmingCharacters(in: .whitespacesAndNewlines)
        let model = settings.model.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !key.isEmpty, !model.isEmpty else { throw LLMError.notConfigured }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")

        let body: [String: Any] = [
            "model": model,
            "stream": stream,
            "temperature": settings.temperature,
            "messages": turns.map { ["role": $0.role, "content": $0.content] }
        ]
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        return request
    }

    /// 从 SSE 的 data 行里抠出增量文字。同时兼容 delta 和整段 message。
    private static func parseDelta(_ payload: String) -> String? {
        guard let data = payload.data(using: .utf8),
              let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let choices = object["choices"] as? [[String: Any]],
              let first = choices.first else { return nil }

        if let delta = first["delta"] as? [String: Any],
           let content = delta["content"] as? String,
           !content.isEmpty {
            return content
        }
        if let message = first["message"] as? [String: Any],
           let content = message["content"] as? String,
           !content.isEmpty {
            return content
        }
        return nil
    }

    private static func errorBody(_ bytes: URLSession.AsyncBytes) async -> String {
        var text = ""
        do {
            for try await line in bytes.lines {
                text += line
                if text.count > 400 { break }
            }
        } catch {
            // 读错误体失败就返回已有内容
        }
        return text
    }
}
