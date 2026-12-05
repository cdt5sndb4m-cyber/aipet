import Foundation

/// 群聊里的一条消息。speakerID 为 nil 表示用户自己。
struct GroupMessage: Codable, Identifiable, Equatable {
    var id: UUID = UUID()
    var speakerID: String?
    var text: String
    var date: Date = AppClock.now

    var isUser: Bool { speakerID == nil }
}

/// 群聊记录和群成员，单独存一份，不和私聊混。
final class GroupChatStore: ObservableObject {
    static let shared = GroupChatStore()
    // 九位角色都能进同一个群；以前卡在 6 个，想凑齐一桌都不行。
    static let maxMembers = 9
    static let minMembers = 2

    @Published private(set) var messages: [GroupMessage] = []
    @Published private(set) var memberIDs: [String] = []
    @Published private(set) var lastRead: Date = .distantPast

    /// 群聊页是否正开着。开着时由页面里的 ViewModel 负责接话；
    /// 关掉后交给后台生活引擎，让群里继续有人说话。
    var isGroupVisible = false

    private let fileURL: URL
    private let limit = 80
    private let membersKey = "pet.group.members"
    private let readKey = "pet.group.lastRead"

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
        if let stamp = UserDefaults.standard.object(forKey: readKey) as? Double {
            lastRead = Date(timeIntervalSince1970: stamp)
        }
        loadMembers()
    }

    var unreadCount: Int {
        messages.filter { !$0.isUser && $0.date > lastRead }.count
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
        lastRead = .now
        UserDefaults.standard.set(lastRead.timeIntervalSince1970, forKey: readKey)
        save()
    }

    func markRead() {
        lastRead = .now
        UserDefaults.standard.set(lastRead.timeIntervalSince1970, forKey: readKey)
    }

    @discardableResult
    func addMember(_ id: String) -> Bool {
        guard memberIDs.count < Self.maxMembers,
              !memberIDs.contains(id),
              let profile = CharacterCatalog.profile(id),
              !profile.locked else { return false }
        memberIDs.append(id)
        saveMembers()
        return true
    }

    @discardableResult
    func removeMember(_ id: String) -> Bool {
        guard memberIDs.count > Self.minMembers,
              let index = memberIDs.firstIndex(of: id) else { return false }
        memberIDs.remove(at: index)
        saveMembers()
        return true
    }

    private func save() {
        guard let data = try? JSONEncoder().encode(messages) else { return }
        try? data.write(to: fileURL, options: .atomic)
    }

    private func loadMembers() {
        let saved = UserDefaults.standard.stringArray(forKey: membersKey) ?? []
        var ids = saved.filter { id in
            guard let profile = CharacterCatalog.profile(id) else { return false }
            return !profile.locked
        }

        if ids.isEmpty {
            ids = PetStore.load().lineup
            if ids.count < 3 {
                for profile in CharacterCatalog.all where !profile.locked && !ids.contains(profile.id) {
                    ids.append(profile.id)
                    if ids.count >= 3 { break }
                }
            }
        }

        // 旧存档或角色被锁时可能只剩一个人；补到至少两个人，群才聊得起来。
        if ids.count < Self.minMembers {
            for profile in CharacterCatalog.all where !profile.locked && !ids.contains(profile.id) {
                ids.append(profile.id)
                if ids.count >= Self.minMembers { break }
            }
        }

        memberIDs = Array(ids.prefix(Self.maxMembers))
        saveMembers()
    }

    private func saveMembers() {
        UserDefaults.standard.set(memberIDs, forKey: membersKey)
    }
}

/// 群聊：用户说一句会有人接；没人说话时，她们也会自己聊起来。
@MainActor
final class GroupChatViewModel: ObservableObject {
    @Published var messages: [GroupMessage] = []
    @Published var draft: String = ""
    @Published var typingName: String?
    @Published var isBusy: Bool = false
    @Published var errorMessage: String?
    @Published var autoChatEnabled: Bool {
        didSet {
            UserDefaults.standard.set(autoChatEnabled, forKey: Self.autoKey)
        }
    }

    static let autoKey = "pet.group.autoChat"

    private let store = GroupChatStore.shared
    private var task: Task<Void, Never>?
    private var ambientTask: Task<Void, Never>?
    private var runID = UUID()
    private var lastUserAt = Date.distantPast
    private var isSeeding = false

    init() {
        messages = GroupChatStore.shared.messages
        autoChatEnabled = UserDefaults.standard.object(forKey: Self.autoKey) as? Bool ?? true
    }

    var roster: [String] { store.memberIDs }

    func name(of id: String) -> String {
        PetStore.load().name(of: id)
    }

    // MARK: - 用户发言

    func send() {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, !isBusy else { return }
        guard !roster.isEmpty else {
            errorMessage = "群里还没有人，先去群成员里拉几个人"
            return
        }
        guard LLMConfigStore.shared.isReady else {
            errorMessage = "还没配置模型，点右上角「模型设置」填一下"
            return
        }

        let cast = roster
        draft = ""
        errorMessage = nil
        lastUserAt = .now

        store.append(GroupMessage(speakerID: nil, text: text))
        messages = store.messages

        let speakers = pickSpeakers(from: cast)
        // 这个点一个醒着的都没有：消息发出去就好，别硬拉睡着的人起来回。
        guard !speakers.isEmpty else { return }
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
                self.typingName = self.name(of: speaker)
                do {
                    let turns = self.turns(
                        speaker: speaker,
                        speakerName: self.name(of: speaker),
                        owner: owner,
                        history: history,
                        ambient: false
                    )
                    let reply = try await LLMClient.shared.complete(turns: turns, settings: settings, apiKey: key)
                    let trimmed = reply.trimmingCharacters(in: .whitespacesAndNewlines)
                    if !trimmed.isEmpty {
                        guard self.runID == myRun else { return }
                        self.store.append(GroupMessage(speakerID: speaker, text: trimmed))
                        self.messages = self.store.messages
                    }
                    try? await Task.sleep(nanoseconds: 350_000_000)
                } catch {
                    guard self.runID == myRun else { return }
                    self.errorMessage = (error as? LocalizedError)?.errorDescription
                        ?? error.localizedDescription
                    break
                }
            }
            guard self.runID == myRun else { return }
            self.typingName = nil
            self.isBusy = false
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
        lastUserAt = .distantPast
        if ambientTask != nil {
            Task { await seedIfNeeded() }
        }
    }

    // MARK: - 她们自己聊

    func startAmbient() {
        guard ambientTask == nil else { return }
        ambientTask = Task { [weak self] in
            guard let self else { return }
            await self.ambientLoop()
        }
    }

    func stopAmbient() {
        ambientTask?.cancel()
        ambientTask = nil
        typingName = nil
    }

    func membersDidChange() {
        if messages.isEmpty {
            Task { await seedIfNeeded() }
        }
    }

    private func ambientLoop() async {
        try? await Task.sleep(nanoseconds: 700_000_000)
        guard !Task.isCancelled else { return }
        await seedIfNeeded()

        var tick = 0
        while !Task.isCancelled {
            let delay = UInt64(Double.random(in: 18...30) * 1_000_000_000)
            do {
                try await Task.sleep(nanoseconds: delay)
            } catch {
                return
            }
            guard !Task.isCancelled else { return }
            guard autoChatEnabled,
                  !isBusy,
                  typingName == nil,
                  roster.count >= 2,
                  Date().timeIntervalSince(lastUserAt) > 8 else { continue }

            tick += 1
            await speakAmbient()

            // 偶尔连着说两句，更像真的在聊，而不是定时播报。
            if tick % 4 == 0, !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 1_200_000_000)
                if !Task.isCancelled { await speakAmbient() }
            }
        }
    }

    private func seedIfNeeded() async {
        guard !isSeeding, roster.count >= 2 else { return }
        guard roster.filter({ CharacterDay.isAwake($0) }).count >= 2 else { return }

        // 群里已经有旧消息时，不硬塞开场白；但如果上次说话已经过去很久，
        // 进来后先让一个人接一句，别让页面像停摆。
        if !messages.isEmpty {
            guard let last = messages.last,
                  Date().timeIntervalSince(last.date) > 90 else { return }
            isSeeding = true
            defer { isSeeding = false }
            try? await Task.sleep(nanoseconds: 700_000_000)
            guard !Task.isCancelled else { return }
            await speakAmbient()
            return
        }

        isSeeding = true
        defer { isSeeding = false }
        // 开场白只能由醒着的人说；不然 guard 只保证“有两个人醒着”，
        // cast[0]/cast[1] 仍可能正好是睡着的成员。
        let cast = roster.filter { CharacterDay.isAwake($0) }
        guard cast.count >= 2 else { return }
        await appendAmbient(
            speaker: cast[0],
            text: GroupAmbientScript.opener(for: cast[0], owner: PetStore.load().ownerName)
        )
        try? await Task.sleep(nanoseconds: 1_400_000_000)
        guard !Task.isCancelled else { return }
        await appendAmbient(
            speaker: cast[1],
            text: GroupAmbientScript.reply(to: cast[0], speaker: cast[1], owner: PetStore.load().ownerName)
        )
    }

    private func speakAmbient() async {
        let cast = roster
        guard cast.count >= 2 else { return }
        guard let speaker = pickAmbientSpeaker(from: cast) else { return }

        var reply: String?
        if LLMConfigStore.shared.isReady {
            let history = messages
            let settings = LLMConfigStore.shared.settings
            let key = LLMConfigStore.shared.apiKey
            let owner = PetStore.load().ownerName
            let turns = turns(
                speaker: speaker,
                speakerName: name(of: speaker),
                owner: owner,
                history: history,
                ambient: true
            )
            do {
                let raw = try await LLMClient.shared.complete(turns: turns, settings: settings, apiKey: key)
                let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
                if !trimmed.isEmpty { reply = trimmed }
            } catch {
                // 自动聊天不弹错误条，退回本地台词，保证群里一直有动静。
            }
        }

        let socialLocal: String? = {
            guard Double.random(in: 0...1) < 0.45,
                  let event = SocialFeedStore.shared.latest(for: speaker, within: 12 * 3_600),
                  let line = SocialShareScript.promptLine(for: speaker, event: event) else { return nil }
            return line
        }()
        let topicLocal = GroupTopicScript.topic(for: speaker, roster: cast, recent: messages)
        let text = reply ?? socialLocal ?? topicLocal?.text ?? GroupAmbientScript.line(
            for: speaker,
            after: messages.last,
            name: name,
            owner: PetStore.load().ownerName
        )
        await appendAmbient(speaker: speaker, text: text)
    }

    private func appendAmbient(speaker: String, text: String) async {
        typingName = name(of: speaker)
        try? await Task.sleep(nanoseconds: 650_000_000)
        guard !Task.isCancelled else {
            typingName = nil
            return
        }
        store.append(GroupMessage(speakerID: speaker, text: text))
        messages = store.messages
        typingName = nil
    }

    // MARK: - 内部

    private func pickSpeakers(from cast: [String]) -> [String] {
        // 群里也一样：睡着的人不会接话，夜里可能只有一两个人醒着。
        let awake = cast.filter { CharacterDay.isAwake($0) }
        guard !awake.isEmpty else { return [] }
        let lastSpeaker = messages.last(where: { !$0.isUser })?.speakerID
        var pool = awake
        if pool.count > 2, let lastSpeaker, let index = pool.firstIndex(of: lastSpeaker) {
            pool.remove(at: index)
        }
        return Array(pool.shuffled().prefix(2))
    }

    private func pickAmbientSpeaker(from cast: [String]) -> String? {
        let awake = cast.filter { CharacterDay.isAwake($0) }
        guard awake.count >= 2 else { return nil }
        let recent = messages.suffix(2).compactMap { $0.speakerID }
        let fresh = awake.filter { !recent.contains($0) }
        return (fresh.isEmpty ? awake : fresh).randomElement()
    }

    private func turns(
        speaker: String,
        speakerName: String,
        owner: String,
        history: [GroupMessage],
        ambient: Bool
    ) -> [LLMTurn] {
        let others = roster.filter { $0 != speaker }.compactMap { name(of: $0) }
        let rosterLine = ([speakerName] + others).joined(separator: "、")
        let moment = CharacterDay.moment(for: speaker)
        let activityLine = moment.isAwake
            ? "你现在\(moment.title)，在\(moment.place)。聊到相关的事可以自然带一句，但不要每句都汇报自己在干嘛。"
            : ""
        let socialLine: String
        if let event = SocialFeedStore.shared.latest(for: speaker, within: 24 * 3_600),
           let recent = SocialShareScript.promptLine(for: speaker, event: event) {
            socialLine = "你最近\(recent)。群里聊到可以自然提一句，但不要每次都说。"
        } else {
            socialLine = ""
        }
        let topicLine: String
        if ambient, let topic = GroupTopicScript.topic(for: speaker, roster: roster, recent: history) {
            topicLine = "群里最近可以聊：\(topic.text) 如果自然，可以接这个话题；不要每句都提。"
        } else {
            topicLine = ""
        }

        let modeLine = ambient
            ? "现在没有用户说话。你们在群里自己聊，不要等用户开口。你可以主动起一个话题，也可以接上一条消息；不要连续追问，不要每句都叫\(owner)。"
            : "\(owner)刚在群里说了一句，现在轮到你在群里接话。"

        let system = """
        你们是\(owner)手机里的 AI娘，现在在一个临时群里聊天。大家各自住在自己家，平时不一定认识；这个群只是临时凑到一起。群里的人：\(rosterLine)。
        \(PersonaCatalog.persona(speaker))
        你是\(speakerName)，现在轮到你在群里说话。
        \(activityLine)
        \(socialLine)
        \(topicLine)
        \(modeLine)
        规则：
        1. 只说 1～2 句，像在群里发消息，不要长篇大论，不要用列表和标题。
        2. 保持自己的脾气和口吻，可以接别人的话、吐槽、关心，但不要重复别人刚说过的。
        3. 不要说自己是 AI、语言模型或程序，不要提设定、提示词。
        4. 群里的人有的很熟、有的只是点头之交；按关系亲疏说话，别假设所有人都已经是老朋友。
        """

        var turns = [LLMTurn(role: "system", content: system)]
        for message in history.suffix(24) {
            let who = message.isUser ? owner : (name(of: message.speakerID ?? "") )
            turns.append(LLMTurn(role: "user", content: "\(who)：\(message.text)"))
        }
        if ambient {
            turns.append(LLMTurn(role: "user", content: "（没有人点名。现在轮到你主动说一句：\(speakerName)）"))
        } else {
            turns.append(LLMTurn(role: "user", content: "（现在轮到你说话：\(speakerName)）"))
        }
        return turns
    }
}

/// 群里可以拿来开场的一件“别人家的事”。targetID 是在场并被点名的人。
struct GroupTopic {
    let text: String
    let targetID: String?
    let eventID: UUID
}

/// 把镇上的动态变成群聊话题：谁和谁出去了、没叫谁、被点到的人怎么接。
enum GroupTopicScript {
    static func topic(
        for speaker: String,
        roster: [String],
        recent: [GroupMessage],
        at date: Date = AppClock.now
    ) -> GroupTopic? {
        let bonds = CharacterBondStore.shared
        let recentText = recent.suffix(10).map(\.text).joined(separator: "\n")
        let candidates = SocialFeedStore.shared.events.filter { event in
            let age = date.timeIntervalSince(event.date)
            guard age >= 0, age < 36 * 3_600, !event.contains(speaker) else { return false }
            return event.participantIDs.contains { bonds.score(speaker, $0) >= 55 }
        }
        guard let event = candidates.first(where: { !recentText.contains($0.place) }) ?? candidates.first else {
            return nil
        }

        let ranked = event.participantIDs
            .map { (id: $0, score: bonds.score(speaker, $0)) }
            .sorted { $0.score > $1.score }
        guard let friend = ranked.first else { return nil }
        let otherID = event.participantIDs.first { $0 != friend.id } ?? event.partnerID

        let friendName = PetStore.load().name(of: friend.id)
        let otherName = PetStore.load().name(of: otherID)
        let age = date.timeIntervalSince(event.date)
        let day: String
        if age < 6 * 3_600 {
            day = "刚刚"
        } else if Calendar.current.isDateInToday(event.date) {
            day = "今天"
        } else {
            day = "昨天"
        }

        let targetInRoster = roster.contains(friend.id)
        let text: String
        if targetInRoster {
            text = "\(friendName)，你\(day)和\(otherName)去\(event.place)了？怎么没说。"
        } else if friend.score >= 78 {
            text = "你们看动态没，\(friendName)和\(otherName)\(day)去\(event.place)了，居然没叫我。"
        } else {
            text = "\(friendName)她们\(day)去\(event.place)了。"
        }

        return GroupTopic(text: text, targetID: targetInRoster ? friend.id : nil, eventID: event.id)
    }
}

/// 没配模型时的本地群聊台词。只负责让群里有生活气，不替代模型。
enum GroupAmbientScript {
    private static let openers: [String: [String]] = [
        "shen": [
            "海边的风把窗吹得响，你们那边也这样吗？",
            "我刚把晒的被子收进来，差点被吹走。",
            "有人在吗，想问下镇上的鱼市几点收摊。"
        ],
        "grok": [
            "这个群谁建的，先把群名改了。",
            "刚修好院子的灯，亮得有点过头。",
            "别都潜水，出来说句话。"
        ],
        "qwen": [
            "谁把我拉进来的？我还没化妆。",
            "先说好，群里不许发奇怪的东西。",
            "今天街上那家店排队排到路口了。"
        ],
        "gemini": [
            "大家好呀，我是刚搬来的，先冒个泡～",
            "有人养猫吗，我家猫一直盯着窗外。",
            "晚上有人一起去看灯吗？"
        ],
        "claude": [
            "刚收拾完书架，发现多出一本没读过的。",
            "这个群名挺有意思，临时群。",
            "有人要借书吗，我这边有几本闲着的。"
        ],
        "gpt": [
            "刚到家，先报个到。",
            "谁家的网速快，帮我看看这个链接。",
            "今天完成了三件小事，打卡。"
        ],
        "kimi": [
            "……在。",
            "刚泡了茶，有点烫。",
            "窗户没关，风进来了。"
        ],
        "glm": [
            "无事。先看看。",
            "谁把群设置成免打扰了。",
            "晚上降温，记得关窗。"
        ],
        "doubao": [
            "哇，群里好多人！我先自我介绍！",
            "我刚买了小饼干，有人要吃吗？",
            "有人陪我说话吗，好无聊呀～"
        ]
    ]

    private static let reactions = [
        "我也这么觉得。",
        "你说得对，我这边也是。",
        "真的假的？",
        "那下次一起去。",
        "先别急，慢慢说。",
        "我记下了。",
        "听起来不错。",
        "刚才没看到，抱歉。"
    ]

    static func opener(for id: String, owner: String) -> String {
        if let lines = openers[id], let line = lines.randomElement() { return line }
        return "\(owner)，群里有人吗？"
    }

    static func reply(to other: String, speaker: String, owner: String) -> String {
        let who = CharacterCatalog.profile(other)?.name ?? "她"
        let pool = [
            "\(who)，我也刚到，先看看。",
            "\(who)，你说的是哪家店？",
            "\(who)，我这边也差不多。",
            "\(who)，晚上一起吗？",
            "\(who)，先算我一个。"
        ]
        return pool.randomElement() ?? "\(who)，我在。"
    }

    static func line(for id: String, after last: GroupMessage?, name: (String) -> String, owner: String) -> String {
        if let last, !last.isUser, Int.random(in: 0...2) != 0 {
            return reaction(to: last, name: name)
        }
        return opener(for: id, owner: owner)
    }

    private static func reaction(to message: GroupMessage, name: (String) -> String) -> String {
        let who = name(message.speakerID ?? "")
        if let line = reactions.randomElement() {
            return "\(who)，\(line)"
        }
        return "\(who)，我在听。"
    }

    /// 关掉群聊页以后，她们自己接话时用。关系越近，语气越不客气。
    static func backgroundReply(
        to starter: String,
        speaker: String,
        bond: Double,
        topic: GroupTopic? = nil
    ) -> String {
        if let topic, topic.targetID == speaker {
            let pool = [
                "去了呀，你又没问。",
                "就逛了逛，下次叫你。",
                "你怎么什么都知道。",
                "没有，别听她瞎说。"
            ]
            return pool.randomElement() ?? "去了呀。"
        }

        let who = PetStore.load().name(of: starter)
        let pool: [String]
        if bond >= 78 {
            pool = [
                "\(who)，你又开始了。",
                "\(who)，我在呢，你说。",
                "\(who)，这事你上次也提过。",
                "\(who)，行，听你的。"
            ]
        } else if bond >= 58 {
            pool = [
                "\(who)，我也这么觉得。",
                "\(who)，真的假的？",
                "\(who)，然后呢？",
                "\(who)，我也刚想说。"
            ]
        } else {
            pool = [
                "\(who)，嗯，我看到了。",
                "\(who)，是吗。",
                "\(who)，我在听。",
                "\(who)，先看看。"
            ]
        }
        return pool.randomElement() ?? "\(who)，我在。"
    }
}

/// 群聊的后台生活：不用打开群，她们也会在群里自己聊两句。
/// 只生成短句，不调用模型，避免在后台偷偷花钱。
@MainActor
final class GroupBackgroundLife {
    static let shared = GroupBackgroundLife()

    private var task: Task<Void, Never>?

    private init() {}

    func start() {
        guard task == nil else { return }
        task = Task { [weak self] in
            guard let self else { return }
            // 给 App 一点启动时间，别一进来就弹群消息。
            try? await Task.sleep(nanoseconds: 8_000_000_000)
            while !Task.isCancelled {
                if self.shouldSpeak {
                    await self.postExchange()
                }
                let delay = UInt64(Double.random(in: 45...90) * 1_000_000_000)
                do {
                    try await Task.sleep(nanoseconds: delay)
                } catch {
                    return
                }
            }
        }
    }

    private var shouldSpeak: Bool {
        let store = GroupChatStore.shared
        guard store.memberIDs.count >= 2 else { return false }
        guard UserDefaults.standard.object(forKey: GroupChatViewModel.autoKey) as? Bool ?? true else {
            return false
        }
        guard !store.isGroupVisible else { return false }
        guard store.memberIDs.filter({ CharacterDay.isAwake($0) }).count >= 2 else { return false }
        if let last = store.messages.last,
           Date().timeIntervalSince(last.date) < 120 {
            return false
        }
        return true
    }

    private func postExchange() async {
        let store = GroupChatStore.shared
        let awake = store.memberIDs.filter { CharacterDay.isAwake($0) }
        guard awake.count >= 2, let starter = awake.randomElement() else { return }

        let topic = GroupTopicScript.topic(for: starter, roster: awake, recent: store.messages)
        let friends = awake
            .filter { $0 != starter }
            .map { (id: $0, score: CharacterBondStore.shared.score(starter, $0)) }
            .sorted { $0.score > $1.score }
        let preferred: String?
        if let target = topic?.targetID, awake.contains(target), target != starter {
            preferred = target
        } else {
            preferred = nil
        }
        guard let responder = preferred ?? Array(friends.prefix(3)).randomElement()?.id else { return }

        let owner = PetStore.load().ownerName
        store.append(GroupMessage(
            speakerID: starter,
            text: topic?.text ?? GroupAmbientScript.opener(for: starter, owner: owner)
        ))

        // 多数时候另一个人会接一句，像真的在群里聊起来。
        guard Double.random(in: 0...1) < 0.8 else { return }
        let wait = UInt64(Double.random(in: 2...5) * 1_000_000_000)
        try? await Task.sleep(nanoseconds: wait)
        guard !Task.isCancelled, !store.isGroupVisible else { return }

        let bond = CharacterBondStore.shared.score(starter, responder)
        store.append(GroupMessage(
            speakerID: responder,
            text: GroupAmbientScript.backgroundReply(
                to: starter,
                speaker: responder,
                bond: bond,
                topic: topic
            )
        ))
    }
}
