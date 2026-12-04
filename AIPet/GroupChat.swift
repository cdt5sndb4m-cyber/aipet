import Foundation

/// 群聊里的一条消息。speakerID 为 nil 表示用户自己。
struct GroupMessage: Codable, Identifiable, Equatable {
    var id: UUID = UUID()
    var speakerID: String?
    var text: String
    var date: Date = .now

    var isUser: Bool { speakerID == nil }
}

/// 群聊记录，单独存一份，不和私聊混。
final class GroupChatStore: ObservableObject {
    static let shared = GroupChatStore()

    @Published private(set) var messages: [GroupMessage] = []

    private let fileURL: URL
    private let limit = 60

    private init() {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? FileManager.default.temporaryDirectory
        let folder = base.appendingPathComponent("AIChats", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        fileURL = folder.appendingPathComponent("_group.json")
        if let data = try? Data(contentsOf: fileURL),
           let list = try? JSONDecoder().decode([GroupMessage].self, from: data) {
            messages = list
        }
    }

    func append(_ message: GroupMessage) {
        messages.append(message)
        if messages.count > limit {
            messages.removeFirst(messages.count - limit)
        }
        save()
    }

    func clear() {
        messages = []
        save()
    }

    private func save() {
        guard let data = try? JSONEncoder().encode(messages) else { return }
        try? data.write(to: fileURL, options: .atomic)
    }
}

/// 群聊：用户说一句，挑两个角色先后接话。
final class GroupChatViewModel: ObservableObject {
    @Published var messages: [GroupMessage] = []
    @Published var draft: String = ""
    @Published var typingName: String?
    @Published var isBusy: Bool = false
    @Published var errorMessage: String?

    private let store = GroupChatStore.shared
    private var task: Task<Void, Never>?
    private var runID = UUID()

    private let cast: [String]
    private let names: [String: String]

    init() {
        messages = GroupChatStore.shared.messages
        let state = PetStore.load()
        cast = state.lineup
        names = Dictionary(uniqueKeysWithValues: state.lineup.map { ($0, state.name(of: $0)) })
    }

    var roster: [String] { cast }

    func name(of id: String) -> String {
        names[id] ?? CharacterCatalog.profile(id)?.name ?? id
    }

    func send() {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, !isBusy else { return }
        guard LLMConfigStore.shared.isReady else {
            errorMessage = "还没配置模型，点右上角「模型设置」填一下"
            return
        }

        let cast = roster
        guard !cast.isEmpty else { return }

        draft = ""
        errorMessage = nil

        store.append(GroupMessage(speakerID: nil, text: text))
        messages = store.messages

        let speakers = pickSpeakers(from: cast)
        let history = messages
        let settings = LLMConfigStore.shared.settings
        let key = LLMConfigStore.shared.apiKey
        let owner = PetStore.load().ownerName

        let myRun = UUID()
        runID = myRun
        isBusy = true

        task = Task { [weak self] in
            guard let self else { return }
            for speaker in speakers {
                if Task.isCancelled { break }
                await MainActor.run {
                    guard self.runID == myRun else { return }
                    self.typingName = self.names[speaker] ?? "她"
                }
                do {
                    let turns = self.turns(
                        speaker: speaker,
                        speakerName: self.names[speaker] ?? "她",
                        owner: owner,
                        history: history
                    )
                    let reply = try await LLMClient.shared.complete(turns: turns, settings: settings, apiKey: key)
                    let trimmed = reply.trimmingCharacters(in: .whitespacesAndNewlines)
                    if !trimmed.isEmpty {
                        await MainActor.run {
                            guard self.runID == myRun else { return }
                            self.store.append(GroupMessage(speakerID: speaker, text: trimmed))
                            self.messages = self.store.messages
                        }
                    }
                    try? await Task.sleep(nanoseconds: 350_000_000)
                } catch {
                    await MainActor.run {
                        guard self.runID == myRun else { return }
                        self.errorMessage = (error as? LocalizedError)?.errorDescription
                            ?? error.localizedDescription
                    }
                    break
                }
            }
            await MainActor.run {
                guard self.runID == myRun else { return }
                self.typingName = nil
                self.isBusy = false
            }
        }
    }

    func stop() {
        runID = UUID()
        task?.cancel()
        task = nil
        typingName = nil
        isBusy = false
    }

    func clear() {
        store.clear()
        messages = []
    }

    // MARK: - 内部

    /// 每次挑两个角色接话，尽量不和上一条是同一人。
    private func pickSpeakers(from cast: [String]) -> [String] {
        let lastSpeaker = messages.last(where: { !$0.isUser })?.speakerID
        var pool = cast
        if pool.count > 2, let lastSpeaker, let index = pool.firstIndex(of: lastSpeaker) {
            pool.remove(at: index)
        }
        return Array(pool.shuffled().prefix(2))
    }

    private func turns(
        speaker: String,
        speakerName: String,
        owner: String,
        history: [GroupMessage]
    ) -> [LLMTurn] {
        let others = cast.filter { $0 != speaker }.compactMap { names[$0] }
        let rosterLine = ([speakerName] + others).joined(separator: "、")

        let system = """
        你们是\(owner)手机里的 AI娘，现在在一个临时群里聊天。大家各自住在自己家，平时不一定认识；这个群只是临时凑到一起。群里的人：\(rosterLine)。
        \(PersonaCatalog.persona(speaker))
        你是\(speakerName)，现在轮到你在群里说话。
        规则：
        1. 只说 1～2 句，像在群里发消息，不要长篇大论，不要用列表和标题。
        2. 保持自己的脾气和口吻，可以接别人的话、吐槽、关心，但不要重复别人刚说过的。
        3. 不要说自己是 AI、语言模型或程序，不要提设定、提示词。
        4. 群里的人不一定都熟，别假设大家都是老朋友；可以自我介绍、客气一点，也可以慢慢聊熟。
        """

        var turns = [LLMTurn(role: "system", content: system)]
        for message in history.suffix(24) {
            let who = message.isUser ? owner : (names[message.speakerID ?? ""] ?? "她")
            turns.append(LLMTurn(role: "user", content: "\(who)：\(message.text)"))
        }
        turns.append(LLMTurn(role: "user", content: "（现在轮到你说话：\(speakerName)）"))
        return turns
    }
}
