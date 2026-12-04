import Foundation

struct ChatMessage: Codable, Identifiable, Equatable {
    var id: UUID = UUID()
    var role: String
    var text: String
    var date: Date = .now

    var isUser: Bool { role == "user" }
}

/// 每个角色一份聊天记录，按角色 id 存成单独的 json。
final class ChatStore: ObservableObject {
    static let shared = ChatStore()

    @Published private(set) var sessions: [String: [ChatMessage]] = [:]

    private let folder: URL
    private let limit = 80

    private init() {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? FileManager.default.temporaryDirectory
        folder = base.appendingPathComponent("AIChats", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        loadAll()
    }

    func messages(for id: String) -> [ChatMessage] {
        sessions[id] ?? []
    }

    func append(_ message: ChatMessage, for id: String) {
        var list = sessions[id] ?? []
        list.append(message)
        if list.count > limit {
            list.removeFirst(list.count - limit)
        }
        sessions[id] = list
        save(id)
    }

    func clear(_ id: String) {
        sessions[id] = []
        save(id)
    }

    func delete(_ messageID: UUID, for id: String) {
        guard var list = sessions[id] else { return }
        list.removeAll { $0.id == messageID }
        sessions[id] = list
        save(id)
    }

    private func fileURL(_ id: String) -> URL {
        folder.appendingPathComponent("\(id).json")
    }

    private func save(_ id: String) {
        guard let data = try? JSONEncoder().encode(sessions[id] ?? []) else { return }
        try? data.write(to: fileURL(id), options: .atomic)
    }

    private func loadAll() {
        guard let files = try? FileManager.default.contentsOfDirectory(
            at: folder,
            includingPropertiesForKeys: nil
        ) else { return }
        for file in files where file.pathExtension == "json" {
            let id = file.deletingPathExtension().lastPathComponent
            if let data = try? Data(contentsOf: file),
               let list = try? JSONDecoder().decode([ChatMessage].self, from: data) {
                sessions[id] = list
            }
        }
    }
}
