import Foundation

/// 让她们在私聊里也有自己的节奏：隔一阵会主动发一句，不是只在被戳的时候才开口。
@MainActor
final class ChatLifeEngine: ObservableObject {
    static let shared = ChatLifeEngine()

    private var task: Task<Void, Never>?
    private let store = ChatStore.shared
    private let nudgeKey = "pet.chat.lastNudge"
    private var lastNudge: [String: Date] = [:]

    private init() {
        let raw = UserDefaults.standard.dictionary(forKey: nudgeKey) as? [String: Double] ?? [:]
        lastNudge = raw.mapValues { Date(timeIntervalSince1970: $0) }
    }

    func start() {
        guard task == nil else { return }
        task = Task { [weak self] in
            await self?.loop()
        }
    }

    private func loop() async {
        // 冷启动先别急着弹，等界面落定；随后每次随机 3～7 分钟。
        try? await Task.sleep(nanoseconds: 10_000_000_000)
        guard !Task.isCancelled else { return }
        await sendOne(force: true)

        while !Task.isCancelled {
            let delay = UInt64(Double.random(in: 180...420) * 1_000_000_000)
            do {
                try await Task.sleep(nanoseconds: delay)
            } catch {
                return
            }
            guard !Task.isCancelled else { return }
            await sendOne(force: false)
        }
    }

    private func sendOne(force: Bool) async {
        let state = PetStore.load()
        let now = Date()
        var candidates: [String] = []

        for id in state.lineup {
            // 已经有未读就先不叠第二条，免得一打开手机全是红点。
            guard store.unreadCount(for: id) == 0 else { continue }

            // 睡着的人不会主动发消息；这一点比“定时问候”更像活人。
            let moment = CharacterDay.moment(for: id, at: now)
            guard moment.isAwake else { continue }

            let history = store.messages(for: id)
            let lastDate = history.last?.date ?? .distantPast
            let silence = now.timeIntervalSince(lastDate)
            let sinceNudge = now.timeIntervalSince(lastNudge[id] ?? .distantPast)
            let minimumSilence: TimeInterval = force ? 60 : 600

            if silence >= minimumSilence && sinceNudge >= 1_200 {
                candidates.append(id)
            }
        }

        guard !candidates.isEmpty else { return }
        // 最近刚和谁出去玩过的人更可能来找你分享；但不是每次都被她抢到。
        let sociallyFresh = candidates.filter {
            SocialFeedStore.shared.latest(for: $0, within: 8 * 3_600, at: now) != nil
        }
        let id: String
        if !sociallyFresh.isEmpty, Double.random(in: 0...1) < 0.62 {
            id = sociallyFresh.randomElement() ?? candidates[0]
        } else {
            id = candidates.randomElement() ?? candidates[0]
        }
        let moment = CharacterDay.moment(for: id, at: now)
        let history = store.messages(for: id)
        let text = ChatLifeScript.line(
            for: id,
            last: history.last,
            recent: Array(history.suffix(8)),
            name: state.name(of: id),
            owner: state.ownerName,
            at: now,
            moment: moment
        )
        store.append(ChatMessage(role: "assistant", text: text), for: id)
        lastNudge[id] = now
        saveNudge()
    }

    private func saveNudge() {
        UserDefaults.standard.set(
            lastNudge.mapValues { $0.timeIntervalSince1970 },
            forKey: nudgeKey
        )
    }
}

/// 没配模型也能用的日常消息。语气按角色分开，尽量像随手发来的一句。
enum ChatLifeScript {
    private static let lines: [String: [String]] = [
        "shen": [
            "刚把窗边的垫子收进来，外面起风了。",
            "你那边忙完了吗？不用急着回。",
            "锅里留了汤，回来记得热一下。",
            "今天走的路有点多，腿有点酸。",
            "我先坐一会儿，尾巴有点沉。"
        ],
        "grok": [
            "喂，还活着吗？",
            "刚把院子的灯修好，亮得刺眼。",
            "路过便利店，顺手买了瓶水。",
            "别熬太晚，明天还有事。",
            "有事就说，别憋着。"
        ],
        "qwen": [
            "本小姐今天心情不错，允许你请安。",
            "你午饭又糊弄了吧。",
            "街上新开了一家店，排队排到路口。",
            "这么晚还不睡，成何体统。",
            "扇子借你扇两下，别热着。"
        ],
        "gemini": [
            "主人主人！今天有好好吃饭吗～",
            "我刚发现窗外的云像一条鱼！",
            "晚上一起看灯吗？",
            "还不睡的话，猫猫要生气了哦。",
            "诶嘿，我刚把尾巴梳好了。"
        ],
        "claude": [
            "今天读到一句很喜欢的话，想讲给你听。",
            "红茶泡好了，你要是路过就进来坐坐。",
            "天凉了，记得加件衣服。",
            "书看到一半，忽然想起你。",
            "窗外很安静，适合慢慢说话。"
        ],
        "gpt": [
            "今日进度：已完成。你那边呢？",
            "提醒一下，明天上午有个安排。",
            "刚处理完手头的事，现在有空。",
            "建议现在休息，效率会更高。",
            "已确认。不用回，看到就行。"
        ],
        "kimi": [
            "……在。",
            "刚煮了粥。",
            "外面降温了。",
            "灯给你留着。",
            "不吵你。"
        ],
        "glm": [
            "无事。",
            "记得吃饭。",
            "天黑了。",
            "早点睡。",
            "有事再说。"
        ],
        "doubao": [
            "主人主人！我今天发现一个超好玩的东西！",
            "你吃饭了吗？没吃的话我陪你！",
            "晚上好呀！今天过得怎么样！",
            "还不睡吗？我陪你到睡着！",
            "我跟你讲，今天街上超热闹！"
        ]
    ]

    private static let openers: [String: [String]] = [
        "shen": ["你来了。今天过得怎么样？", "来了就好，先坐。"],
        "grok": ["终于想起我了？", "说吧，什么事。"],
        "qwen": ["哼，本小姐等你半天了。", "来了？坐吧。"],
        "gemini": ["主人！你终于来啦～", "诶嘿，我正想你。"],
        "claude": ["来了？先坐。", "刚好泡了茶。"],
        "gpt": ["在线。有事说事。", "已就位，说吧。"],
        "kimi": ["……你来啦。", "嗯，我在。"],
        "glm": ["来了。", "说。"],
        "doubao": ["主人主人！你终于来了！", "哇！我等你好久！"]
    ]

    private static let lateReplies: [String: [String]] = [
        "shen": ["刚刚没看到，你还在吗？", "才看到消息，别急。"],
        "grok": ["刚看到。说。", "刚才没看手机。"],
        "qwen": ["本小姐才不是故意不回。", "刚看到，哼。"],
        "gemini": ["诶！我刚没看手机～", "啊啊刚看到！对不起嘛～"],
        "claude": ["抱歉，刚刚在看书，没及时回。", "刚看到，你说。"],
        "gpt": ["刚看到，处理完了。", "已读，刚才在忙。"],
        "kimi": ["……刚看到。", "嗯，刚才不在。"],
        "glm": ["刚看到。", "在。"],
        "doubao": ["啊啊啊我刚看到！", "对不起对不起，刚没看手机！"]
    ]

    static func opener(for id: String, name: String, owner: String, at date: Date) -> String {
        let moment = CharacterDay.moment(for: id, at: date)
        guard moment.isAwake else { return "……（她好像睡着了）" }
        let lead = ["你来了。", "来了？", "在呢。"].randomElement() ?? ""
        return lead + moment.line
    }

    static func line(
        for id: String,
        last: ChatMessage?,
        recent: [ChatMessage],
        name: String,
        owner: String,
        at date: Date,
        moment: CharacterMoment
    ) -> String {
        if let last, last.isUser, date.timeIntervalSince(last.date) > 600 {
            if let line = lateReplies[id]?.randomElement() { return line }
        }
        let recentTexts = Set(recent.map(\.text))
        if let event = SocialFeedStore.shared.latest(for: id, within: 8 * 3_600, at: date),
           let base = event.shareText(for: id),
           !recentTexts.contains(base),
           !recentTexts.contains(where: { $0.contains(base) }),
           Double.random(in: 0...1) < 0.72,
           let share = SocialShareScript.line(for: id, event: event) {
            return share
        }
        if Double.random(in: 0...1) < 0.24,
           let groupLine = GroupGossipScript.line(for: id, recent: recent, at: date),
           !recentTexts.contains(groupLine),
           !recentTexts.contains(where: { $0.contains(groupLine) }) {
            return groupLine
        }
        if Double.random(in: 0...1) < 0.26,
           let commentLine = SocialGossipScript.commentReaction(for: id, at: date),
           !recentTexts.contains(commentLine),
           !recentTexts.contains(where: { $0.contains(commentLine) }) {
            return commentLine
        }
        if Double.random(in: 0...1) < 0.34,
           let reaction = SocialGossipScript.feedReaction(for: id, at: date),
           !recentTexts.contains(reaction),
           !recentTexts.contains(where: { $0.contains(reaction) }) {
            return reaction
        }
        if Double.random(in: 0...1) < 0.45,
           let gossip = SocialGossipScript.line(for: id, at: date),
           !recentTexts.contains(gossip),
           !recentTexts.contains(where: { $0.contains(gossip) }) {
            return gossip
        }
        if !recentTexts.contains(moment.line) { return moment.line }
        if let alternate = lines[id]?.filter({ !recentTexts.contains($0) }).randomElement() {
            return alternate
        }
        return moment.line
    }
}

/// 私聊里提一句群里刚发生的事：把群聊原话带出来，而不是各聊各的。
enum GroupGossipScript {
    private struct Mention {
        let message: GroupMessage
        let bond: Double
        let text: String
    }

    static func line(for id: String, recent: [ChatMessage], at date: Date = AppClock.now) -> String? {
        let recentText = recent.map(\.text).joined(separator: "\n")
        let bonds = CharacterBondStore.shared
        let candidates: [Mention] = GroupChatStore.shared.messages.suffix(36).compactMap { message in
            guard let speaker = message.speakerID, speaker != id else { return nil }
            let age = date.timeIntervalSince(message.date)
            guard age >= 0, age < 12 * 3_600 else { return nil }
            let bond = bonds.score(id, speaker)
            guard bond >= 55 else { return nil }
            let text = message.text.trimmingCharacters(in: .whitespacesAndNewlines)
            guard text.count >= 8 else { return nil }
            return Mention(message: message, bond: bond, text: text)
        }

        guard let picked = candidates.last(where: { !recentText.contains(short($0.text)) }) ?? candidates.last else {
            return nil
        }

        let speakerID = picked.message.speakerID ?? ""
        let speakerName = PetStore.load().name(of: speakerID)
        let quote = short(picked.text)
        let pool: [String]
        if picked.bond >= 78 {
            pool = [
                "刚群里\(speakerName)说「\(quote)」，你怎么看？",
                "你看群了吗？\(speakerName)又在说「\(quote)」。",
                "\(speakerName)在群里提「\(quote)」，我一下想到你。"
            ]
        } else {
            pool = [
                "刚看到\(speakerName)在群里说「\(quote)」。",
                "群里\(speakerName)提到「\(quote)」，你知道吗？",
                "\(speakerName)刚才在群里说「\(quote)」。"
            ]
        }
        return pool.randomElement()
    }

    private static func short(_ text: String) -> String {
        let clean = text.replacingOccurrences(of: "\n", with: " ")
        if clean.count <= 24 { return clean }
        return String(clean.prefix(23)) + "…"
    }
}
