import Foundation
import Combine

// MARK: - 她们之间的动态

enum SocialEventKind: String, CaseIterable, Codable, Hashable {
    case walk, snack, shopping, coffee, cooking, game, chat, help, sea

    var title: String {
        switch self {
        case .walk: return "一起散步"
        case .snack: return "一起吃小吃"
        case .shopping: return "一起逛街"
        case .coffee: return "一起喝咖啡"
        case .cooking: return "一起做饭"
        case .game: return "一起打游戏"
        case .chat: return "聊了很久"
        case .help: return "互相帮忙"
        case .sea: return "去海边吹风"
        }
    }

    var emoji: String {
        switch self {
        case .walk: return "🚶"
        case .snack: return "🍡"
        case .shopping: return "🛍️"
        case .coffee: return "☕️"
        case .cooking: return "🍲"
        case .game: return "🎮"
        case .chat: return "💬"
        case .help: return "🔧"
        case .sea: return "🌊"
        }
    }

    var place: String {
        switch self {
        case .walk: return "海边木栈道"
        case .snack: return "夜市"
        case .shopping: return "商业街"
        case .coffee: return "街角咖啡"
        case .cooking: return "家里"
        case .game: return "客厅"
        case .chat: return "家里"
        case .help: return "院子"
        case .sea: return "海堤"
        }
    }

    /// 这条动态大致发生在哪类设施里，用来把地点落到具体镇街。
    var facilityKind: FacilityKind {
        switch self {
        case .walk, .sea: return .park
        case .snack: return .restaurant
        case .shopping: return .market
        case .coffee: return .cafe
        case .cooking, .game, .help: return .residence
        case .chat: return .cafe
        }
    }

    func place(in town: TownBlueprint) -> String {
        switch self {
        case .cooking, .game, .chat, .help:
            return place
        default:
            break
        }
        if let match = TownFacilityCatalog.facilities(for: town.regionID)
            .first(where: { $0.kind == facilityKind }) {
            return match.name
        }
        return place
    }

    var bondGain: Double {
        switch self {
        case .chat, .sea, .cooking: return 4
        case .shopping, .walk, .game: return 3
        default: return 2
        }
    }

    static func options(for hour: Int) -> [SocialEventKind] {
        switch hour {
        case 6..<10:
            return [.walk, .coffee, .chat, .help]
        case 10..<14:
            return [.snack, .shopping, .coffee, .cooking, .chat]
        case 14..<18:
            return [.shopping, .coffee, .walk, .sea, .chat, .help]
        case 18..<22:
            return [.snack, .sea, .game, .cooking, .chat, .walk]
        default:
            return [.game, .chat]
        }
    }

    func posterLine(poster: String, partner: String) -> String {
        switch self {
        case .walk:
            return "\(partner)沿着镇上的路走了很久，她一路都在数路过的狗。"
        case .snack:
            return "在街边买了两串鱼丸，\(partner)趁我回消息的时候把最后一颗吃了。"
        case .shopping:
            return "被\(partner)拉去镇上逛，试了七八件，最后只买了一杯奶茶。"
        case .coffee:
            return "和\(partner)在咖啡店坐了一下午，各自看书，谁也没先开口。"
        case .cooking:
            return "\(partner)来家里吃饭，汤差点烧干，最后两个人蹲在厨房笑。"
        case .game:
            return "和\(partner)打了两局游戏，输的人明天请早饭。"
        case .chat:
            return "和\(partner)聊到很晚，把小镇最近的事都过了一遍。"
        case .help:
            return "\(partner)来帮我搬东西，搬完两个人坐在地上不想动。"
        case .sea:
            return "和\(partner)坐在堤上看渔船回港，风把头发吹得乱七八糟。"
        }
    }

    func partnerLine(poster: String, partner: String) -> String {
        switch self {
        case .walk:
            return "\(poster)拉我去镇上走了很久，回来腿都酸了。"
        case .snack:
            return "和\(poster)在街边吃鱼丸，最后那颗被我抢了。"
        case .shopping:
            return "陪\(poster)去镇上试衣服，我坐得腿都麻了。"
        case .coffee:
            return "和\(poster)在咖啡店坐了一下午，书一页都没翻。"
        case .cooking:
            return "去\(poster)家吃饭，汤差点烧干，最后两个人蹲在厨房笑。"
        case .game:
            return "和\(poster)打游戏，明天早饭有人请了。"
        case .chat:
            return "和\(poster)聊到很晚，小镇上的事都说了一遍。"
        case .help:
            return "去帮\(poster)搬东西，搬完两个人坐在地上不想动。"
        case .sea:
            return "和\(poster)坐在堤上看渔船，风大得说话都听不清。"
        }
    }
}

struct SocialComment: Identifiable, Codable, Hashable {
    let id: UUID
    let authorID: String
    let text: String
    let date: Date
    /// 这条评论是在回谁；旧存档没有这个字段，读出来是 nil。
    var replyToID: UUID? = nil
    /// 谁给这条评论点了赞；旧存档没有这个字段。
    var likedBy: [String]? = nil

    init(
        id: UUID = UUID(),
        authorID: String,
        text: String,
        date: Date = AppClock.now,
        replyToID: UUID? = nil,
        likedBy: [String]? = nil
    ) {
        self.id = id
        self.authorID = authorID
        self.text = text
        self.date = date
        self.replyToID = replyToID
        self.likedBy = likedBy
    }
}

struct SocialEvent: Identifiable, Codable, Hashable {
    let id: UUID
    let date: Date
    let kind: SocialEventKind
    let posterID: String
    let partnerID: String
    let place: String
    let text: String
    let partnerText: String
    var comments: [SocialComment]
    var likes: [String]
    /// 这条动态发生在哪个镇街；旧存档没有这两个字段，读出来是 nil。
    var townID: String? = nil
    var townName: String? = nil
    /// 评论里约好的下一次，真的成行时标一下；旧存档没有这个字段。
    var planned: Bool? = nil
    /// 偶尔不止两个人，还有顺路碰上的第三个；旧存档没有这个字段。
    var extraIDs: [String]? = nil

    var participantIDs: [String] { [posterID, partnerID] + (extraIDs ?? []) }

    func contains(_ id: String) -> Bool {
        participantIDs.contains(id)
    }

    /// 本人视角的分享句，直接发到私聊里也不会串人称。
    func shareText(for id: String) -> String? {
        if id == posterID { return text }
        if id == partnerID { return partnerText }
        return nil
    }
}

/// 她们俩当时的一段对话。动态只放结果，这里给用户“偷看”过程。
struct SocialChatLine: Identifiable, Hashable {
    let id: Int
    let speakerID: String
    let text: String
    let date: Date
    let isRead: Bool
}

// MARK: - 关系亲疏

struct BondPair: Identifiable {
    let a: String
    let b: String
    let score: Double

    var id: String { CharacterBondStore.pairKey(a, b) }
}

final class CharacterBondStore {
    static let shared = CharacterBondStore()

    private let key = "pet.social.bonds"
    private var scores: [String: Double]

    private init() {
        scores = Self.seedScores
        if let saved = UserDefaults.standard.dictionary(forKey: key) {
            for (pair, value) in saved {
                if let number = value as? NSNumber {
                    scores[pair] = number.doubleValue
                }
            }
        }
    }

    static func pairKey(_ a: String, _ b: String) -> String {
        [a, b].sorted().joined(separator: "|")
    }

    func score(_ a: String, _ b: String) -> Double {
        if a == b { return 100 }
        return scores[Self.pairKey(a, b)] ?? 30
    }

    func bump(_ a: String, _ b: String, by amount: Double) {
        guard a != b else { return }
        let pair = Self.pairKey(a, b)
        scores[pair] = min(100, max(0, (scores[pair] ?? 30) + amount))
        save()
    }

    func closeFriends(of id: String, minScore: Double = 58) -> [(id: String, score: Double)] {
        scores.compactMap { pair, value -> (String, Double)? in
            let parts = pair.split(separator: "|").map(String.init)
            guard parts.count == 2 else { return nil }
            if parts[0] == id, value >= minScore { return (parts[1], value) }
            if parts[1] == id, value >= minScore { return (parts[0], value) }
            return nil
        }
        .sorted { $0.1 > $1.1 }
        .map { (id: $0.0, score: $0.1) }
    }

    func averageCloseScore(of id: String) -> Double {
        let friends = closeFriends(of: id)
        guard !friends.isEmpty else { return 0 }
        return friends.reduce(0) { $0 + $1.score } / Double(friends.count)
    }

    func topPairs(limit: Int = 3) -> [BondPair] {
        scores.compactMap { pair, value -> BondPair? in
            let parts = pair.split(separator: "|").map(String.init)
            guard parts.count == 2, value >= 65 else { return nil }
            return BondPair(a: parts[0], b: parts[1], score: value)
        }
        .sorted { $0.score > $1.score }
        .prefix(limit)
        .map { $0 }
    }

    private func save() {
        UserDefaults.standard.set(scores, forKey: key)
    }

    // 注意：pairKey 会把两个人排序后拼接，同一对只能出现一次。
    // 字典字面量里出现重复键会在首次初始化时直接崩溃。
    private static let seedScores: [String: Double] = [
        pairKey("doubao", "gemini"): 92,
        pairKey("doubao", "qwen"): 84,
        pairKey("doubao", "kimi"): 67,
        pairKey("doubao", "grok"): 62,
        pairKey("shen", "claude"): 88,
        pairKey("shen", "kimi"): 82,
        pairKey("shen", "gemini"): 60,
        pairKey("shen", "gpt"): 55,
        pairKey("qwen", "claude"): 76,
        pairKey("qwen", "gemini"): 66,
        pairKey("qwen", "kimi"): 58,
        pairKey("qwen", "shen"): 52,
        pairKey("gpt", "grok"): 74,
        pairKey("gpt", "claude"): 70,
        pairKey("kimi", "glm"): 78,
        pairKey("glm", "gemini"): 72,
        pairKey("glm", "claude"): 65,
        pairKey("grok", "qwen"): 55,
        pairKey("grok", "kimi"): 48,
        pairKey("grok", "glm"): 44,
        pairKey("gemini", "claude"): 50,
        pairKey("gpt", "gemini"): 45,
        pairKey("doubao", "claude"): 40
    ]
}

// MARK: - 动态存储与生成

final class SocialFeedStore: ObservableObject {
    static let shared = SocialFeedStore()

    /// 她们自己接话不是无限刷：一条动态最多 10 条，同一个人最多接 3 次。
    static let maxCommentsPerEvent = 10
    static let maxCommentsPerAuthor = 3

    @Published private(set) var events: [SocialEvent] = []

    private let folder: URL
    private let fileURL: URL
    private let limit = 40
    private let bonds = CharacterBondStore.shared

    private init() {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? FileManager.default.temporaryDirectory
        folder = base.appendingPathComponent("AIChats", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        fileURL = folder.appendingPathComponent("_social_feed.json")

        if let data = try? Data(contentsOf: fileURL),
           let list = try? JSONDecoder().decode([SocialEvent].self, from: data) {
            events = list.sorted { $0.date > $1.date }
        }
        if events.isEmpty {
            seed()
        }
    }

    func latest(for id: String, within seconds: TimeInterval, at date: Date = AppClock.now) -> SocialEvent? {
        events.first {
            $0.contains(id)
                && $0.date <= date
                && date.timeIntervalSince($0.date) <= seconds
        }
    }

    /// 这条动态此刻还算“正在发生”：参加者会留在动态里的镇街。
    func activeEvent(for id: String, at date: Date = AppClock.now, within seconds: TimeInterval = 60 * 60) -> SocialEvent? {
        events.first {
            $0.contains(id)
                && $0.townID != nil
                && $0.date <= date
                && date.timeIntervalSince($0.date) <= seconds
        }
    }

    func activeTown(for id: String, at date: Date = AppClock.now) -> String? {
        activeEvent(for: id, at: date)?.townID
    }

    func latestEvent(between a: String, _ b: String) -> SocialEvent? {
        events.first {
            $0.contains(a) && $0.contains(b) && $0.posterID != $0.partnerID
        }
    }

    /// 用户自己点赞；再点一次取消。
    func toggleLike(eventID: UUID, by id: String = "me") {
        guard let index = events.firstIndex(where: { $0.id == eventID }) else { return }
        var event = events[index]
        if let likeIndex = event.likes.firstIndex(of: id) {
            event.likes.remove(at: likeIndex)
        } else {
            event.likes.append(id)
        }
        events[index] = event
        save()
    }

    /// 用户留言。留言后会由其中一位接一句。
    @discardableResult
    func addUserComment(eventID: UUID, text: String, authorID: String = "me") -> Bool {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty,
              let index = events.firstIndex(where: { $0.id == eventID }) else { return false }
        var event = events[index]
        event.comments.append(
            SocialComment(id: UUID(), authorID: authorID, text: trimmed, date: .now)
        )
        events[index] = event
        save()
        scheduleReply(to: eventID, userText: trimmed)
        return true
    }

    private func scheduleReply(to eventID: UUID, userText: String) {
        Task { @MainActor [weak self] in
            let delay = UInt64(Double.random(in: 1.3...2.6) * 1_000_000_000)
            try? await Task.sleep(nanoseconds: delay)
            guard !Task.isCancelled else { return }
            self?.appendAutoReply(to: eventID, userText: userText)
        }
    }

    private func appendAutoReply(to eventID: UUID, userText: String) {
        guard let index = events.firstIndex(where: { $0.id == eventID }) else { return }
        let event = events[index]
        // 动态可能是白天发的；半夜给旧动态留言时，睡着的人不该爬起来回。
        let responders = event.participantIDs.filter { CharacterDay.isAwake($0) }
        guard let responder = responders.randomElement() else { return }
        var updated = event
        updated.comments.append(
            SocialComment(
                id: UUID(),
                authorID: responder,
                text: SocialCommentScript.replyLine(for: responder, event: event, userText: userText),
                date: .now
            )
        )
        events[index] = updated
        save()
        // 评论里回完，过一会儿可能追到私聊里再提一句。
        SocialCommentEcho.schedule(from: responder, event: updated, userText: userText, chance: 0.42)
    }

    /// 她们自己在动态下面接话。不是用户留言触发的，而是刷着刷着就多出来一条。
    @discardableResult
    func appendOrganicComment(
        eventID: UUID,
        authorID: String,
        text: String,
        replyToID: UUID? = nil
    ) -> Bool {
        guard let index = events.firstIndex(where: { $0.id == eventID }) else { return false }
        var event = events[index]
        guard event.comments.count < Self.maxCommentsPerEvent else { return false }
        let mine = event.comments.filter { $0.authorID == authorID }.count
        guard mine < Self.maxCommentsPerAuthor else { return false }
        event.comments.append(
            SocialComment(
                authorID: authorID,
                text: text,
                date: .now,
                replyToID: replyToID
            )
        )
        events[index] = event
        save()
        bonds.bump(authorID, event.posterID, by: 0.2)
        bonds.bump(authorID, event.partnerID, by: 0.15)
        for extra in event.extraIDs ?? [] {
            bonds.bump(authorID, extra, by: 0.12)
        }
        return true
    }

    @discardableResult
    func toggleCommentLike(eventID: UUID, commentID: UUID, by id: String = "me") -> Bool {
        guard let eventIndex = events.firstIndex(where: { $0.id == eventID }) else { return false }
        var event = events[eventIndex]
        guard let commentIndex = event.comments.firstIndex(where: { $0.id == commentID }) else {
            return false
        }
        var comment = event.comments[commentIndex]
        var likes = comment.likedBy ?? []
        if let index = likes.firstIndex(of: id) {
            likes.remove(at: index)
        } else {
            likes.append(id)
        }
        comment.likedBy = likes
        event.comments[commentIndex] = comment
        events[eventIndex] = event
        save()
        return true
    }

    /// 她们刷到别人的评论，顺手点个赞。
    @discardableResult
    func likeRandomComment(eventID: UUID, by id: String) -> Bool {
        guard let event = events.first(where: { $0.id == eventID }) else { return false }
        let candidates = event.comments.filter { comment in
            comment.authorID != id && !(comment.likedBy ?? []).contains(id)
        }
        guard let target = candidates.randomElement() else { return false }
        return toggleCommentLike(eventID: eventID, commentID: target.id, by: id)
    }

    /// 小镇上的所有人都过日子，不要求她刚好在“出场阵容”里。
    private var townCast: [String] {
        CharacterCatalog.all.filter { !$0.locked }.map(\.id)
    }

    /// 室内的动态留在海湾小镇；出门的动态偶尔去别的镇街。
    private func pickTown(for kind: SocialEventKind) -> TownBlueprint {
        let all = TownBlueprintCatalog.all
        let bay = all.first { $0.regionID == WorldCatalog.bayTownID } ?? all[0]
        switch kind {
        case .cooking, .game, .chat, .help:
            return bay
        case .sea:
            let coast = all.filter { $0.regionID == WorldCatalog.bayTownID || $0.template == .coast }
            return coast.randomElement() ?? bay
        default:
            if Int.random(in: 0..<100) < 50 { return bay }
            return all.filter { $0.regionID != WorldCatalog.bayTownID }.randomElement() ?? bay
        }
    }

    func generateIfDue(at date: Date = AppClock.now) {
        if let last = events.first, date.timeIntervalSince(last.date) < 600 { return }
        _ = generate(at: date)
    }

    @discardableResult
    func generate(at date: Date = AppClock.now) -> SocialEvent? {
        let lineup = townCast
        let awake = lineup.filter { CharacterDay.isAwake($0, at: date) }
        guard awake.count >= 2 else { return nil }

        let poster = pickPoster(from: awake)
        let partner = pickPartner(for: poster, among: awake.filter { $0 != poster }, at: date)
        let extra = pickExtra(for: poster, partner: partner, among: awake)
        let hour = Calendar.current.component(.hour, from: date)
        let kind = SocialEventKind.options(for: hour).randomElement() ?? .chat

        let event = makeEvent(
            poster: poster,
            partner: partner,
            kind: kind,
            date: date,
            lineup: lineup,
            extraIDs: extra
        )

        events.insert(event, at: 0)
        if events.count > limit {
            events.removeLast(events.count - limit)
        }
        bonds.bump(poster, partner, by: kind.bondGain)
        for extraID in extra {
            bonds.bump(poster, extraID, by: kind.bondGain * 0.7)
            bonds.bump(partner, extraID, by: kind.bondGain * 0.45)
        }
        for comment in event.comments {
            bonds.bump(poster, comment.authorID, by: 0.6)
            bonds.bump(partner, comment.authorID, by: 0.4)
        }
        save()
        return event
    }

    // MARK: - 生成细节

    /// 评论里说了“下次一起”之后，真的把这次出门补上。
    @discardableResult
    func generatePlanned(
        poster: String,
        partner: String,
        kind: SocialEventKind,
        at date: Date = AppClock.now
    ) -> SocialEvent? {
        guard poster != partner else { return nil }
        let lineup = townCast
        guard lineup.contains(poster), lineup.contains(partner) else { return nil }
        guard CharacterDay.isAwake(poster, at: date), CharacterDay.isAwake(partner, at: date) else {
            return nil
        }

        let pair = CharacterBondStore.pairKey(poster, partner)
        let recentlyTogether = events.contains { event in
            let age = date.timeIntervalSince(event.date)
            guard age >= 0, age < 3 * 3_600 else { return false }
            return CharacterBondStore.pairKey(event.posterID, event.partnerID) == pair
        }
        guard !recentlyTogether else { return nil }

        let event = makeEvent(
            poster: poster,
            partner: partner,
            kind: kind,
            date: date,
            lineup: lineup,
            planned: true
        )

        events.insert(event, at: 0)
        if events.count > limit {
            events.removeLast(events.count - limit)
        }
        bonds.bump(poster, partner, by: kind.bondGain)
        for comment in event.comments {
            bonds.bump(poster, comment.authorID, by: 0.6)
            bonds.bump(partner, comment.authorID, by: 0.4)
        }
        save()
        return event
    }

    private func pickPoster(from awake: [String]) -> String {
        let weights = awake.map { id -> Double in
            let close = bonds.closeFriends(of: id)
            return 1.0 + Double(close.count) * 0.8 + bonds.averageCloseScore(of: id) / 100
        }
        return weightedPick(awake, weights: weights) ?? awake[0]
    }

    private func pickPartner(for poster: String, among candidates: [String], at date: Date) -> String {
        let recentPairs = Set(events.prefix(4).map { CharacterBondStore.pairKey(poster, $0.partnerID) }
            + events.prefix(4).map { CharacterBondStore.pairKey(poster, $0.posterID) })
        let weights = candidates.map { candidate -> Double in
            let base = pow(max(1, bonds.score(poster, candidate)), 1.7)
            let recentPenalty = recentPairs.contains(CharacterBondStore.pairKey(poster, candidate)) ? 0.35 : 1.0
            let lastTogether = events.first {
                ($0.posterID == poster && $0.partnerID == candidate)
                    || ($0.posterID == candidate && $0.partnerID == poster)
            }
            let timePenalty = lastTogether.map {
                max(0.3, min(1, date.timeIntervalSince($0.date) / 7_200))
            } ?? 1.0
            return base * recentPenalty * timePenalty
        }
        return weightedPick(candidates, weights: weights) ?? candidates[0]
    }

    /// 偶尔不是两个人出门，而是她路上又碰到了一个关系不错的朋友。
    private func pickExtra(for poster: String, partner: String, among awake: [String]) -> [String] {
        let candidates = awake.filter { id in
            id != poster && id != partner
                && bonds.score(poster, id) >= 62
                && bonds.score(partner, id) >= 42
        }
        guard !candidates.isEmpty else { return [] }
        // 大多数还是两个人；三个人的小团体只是偶尔出现。
        guard Double.random(in: 0...1) < 0.22 else { return [] }
        let weights = candidates.map { pow(max(1, bonds.score(poster, $0)), 1.5) }
        guard let picked = weightedPick(candidates, weights: weights) else { return [] }
        return [picked]
    }

    private func makeEvent(
        poster: String,
        partner: String,
        kind: SocialEventKind,
        date: Date,
        lineup: [String],
        town: TownBlueprint? = nil,
        planned: Bool = false,
        extraIDs: [String] = []
    ) -> SocialEvent {
        let store = PetStore.load()
        let town = town ?? pickTown(for: kind)
        let posterName = store.name(of: poster)
        let partnerName = store.name(of: partner)
        let extraNames = extraIDs.map { store.name(of: $0) }
        let extraSuffix: String
        if extraNames.isEmpty {
            extraSuffix = ""
        } else {
            extraSuffix = "路上碰到\(extraNames.joined(separator: "和"))，就一起走了。"
        }
        let basePosterText = kind.posterLine(poster: posterName, partner: partnerName) + extraSuffix
        let basePartnerText = kind.partnerLine(poster: posterName, partner: partnerName) + extraSuffix
        let text = planned
            ? "说好的下次一起，今天真的成行了。" + basePosterText
            : basePosterText
        let partnerText = planned
            ? "之前说下次一起，今天真的出来了。" + basePartnerText
            : basePartnerText

        let participants = [poster, partner] + extraIDs
        let commentPool = lineup.filter { !participants.contains($0) }
        let commentWeights = commentPool.map { candidate -> Double in
            let a = bonds.score(candidate, poster)
            let b = bonds.score(candidate, partner)
            return pow(max(a, b), 1.6)
        }
        let commenters = weightedSample(
            commentPool,
            weights: commentWeights,
            count: Int.random(in: 1...2)
        )
        let comments = commenters.enumerated().map { index, author in
            SocialComment(
                id: UUID(),
                authorID: author,
                text: SocialCommentScript.line(
                    for: author,
                    kind: kind,
                    poster: posterName,
                    partner: partnerName
                ),
                date: date.addingTimeInterval(Double(6 + index * 9) * 60)
            )
        }

        let likePool = lineup.filter { $0 != poster }
        let likeWeights = likePool.map { pow(max(1, bonds.score($0, poster)), 1.4) }
        let likes = weightedSample(likePool, weights: likeWeights, count: Int.random(in: 2...4))

        return SocialEvent(
            id: UUID(),
            date: date,
            kind: kind,
            posterID: poster,
            partnerID: partner,
            place: kind.place(in: town),
            text: text,
            partnerText: partnerText,
            comments: comments,
            likes: likes,
            townID: town.regionID,
            townName: town.name,
            planned: planned ? true : nil,
            extraIDs: extraIDs.isEmpty ? nil : extraIDs
        )
    }

    private func seed() {
        let lineup = townCast
        guard lineup.count >= 2 else { return }
        let seeds: [(String, String, SocialEventKind, Int, Int)] = [
            ("doubao", "gemini", .shopping, 1, 16),
            ("shen", "claude", .coffee, 2, 10),
            ("grok", "gpt", .help, 1, 18),
            ("qwen", "doubao", .snack, 3, 20)
        ].filter { lineup.contains($0.0) && lineup.contains($0.1) }

        let bay = TownBlueprintCatalog.all.first { $0.regionID == WorldCatalog.bayTownID }
        for seed in seeds {
            let date = pastDate(daysAgo: seed.3, hour: seed.4, minute: 20)
            let event = makeEvent(
                poster: seed.0,
                partner: seed.1,
                kind: seed.2,
                date: date,
                lineup: lineup,
                town: bay
            )
            events.append(event)
            bonds.bump(seed.0, seed.1, by: seed.2.bondGain)
        }
        events.sort { $0.date > $1.date }
        save()
    }

    private func save() {
        guard let data = try? JSONEncoder().encode(events) else { return }
        try? data.write(to: fileURL, options: .atomic)
    }

    private func pastDate(daysAgo: Int, hour: Int, minute: Int) -> Date {
        let calendar = Calendar.current
        let day = calendar.date(byAdding: .day, value: -daysAgo, to: .now) ?? .now
        return calendar.date(bySettingHour: hour, minute: minute, second: 0, of: day) ?? day
    }

    private func weightedPick(_ items: [String], weights: [Double]) -> String? {
        guard !items.isEmpty, items.count == weights.count else { return items.first }
        let total = weights.reduce(0, +)
        guard total > 0 else { return items.randomElement() }
        var roll = Double.random(in: 0..<total)
        for (item, weight) in zip(items, weights) {
            roll -= weight
            if roll <= 0 { return item }
        }
        return items.last
    }

    private func weightedSample(_ items: [String], weights: [Double], count: Int) -> [String] {
        var pool = items
        var weightPool = weights
        var result: [String] = []
        while result.count < count, !pool.isEmpty {
            guard let picked = weightedPick(pool, weights: weightPool),
                  let index = pool.firstIndex(of: picked) else { break }
            result.append(picked)
            pool.remove(at: index)
            weightPool.remove(at: index)
        }
        return result
    }
}

// MARK: - 评论区语气

enum SocialCommentScript {
    static func line(for id: String, kind: SocialEventKind, poster: String, partner: String) -> String {
        switch id {
        case "doubao":
            return [
                "你们出去玩居然不叫我！！",
                "下次一定带我，我负责拍照！",
                "呜呜，我也想吃那个。",
                "听起来超好玩的！"
            ].randomElement() ?? "下次带我！"
        case "gemini":
            return [
                "好羡慕，我也想去！",
                "你们俩也太开心了吧。",
                "下次去海边记得叫我。",
                "猫猫也想去散步！"
            ].randomElement() ?? "我也想去！"
        case "qwen":
            return [
                "本小姐准了，下次记得叫上我。",
                "这地方还行，勉强入眼。",
                "你们倒是会找清静。",
                "下次我请，别跟我抢。"
            ].randomElement() ?? "下次记得叫我。"
        case "shen":
            return [
                "回来路上慢一点。",
                "听着就很累，记得喝水。",
                "下次来家里，我煮点热的。",
                "别又空着肚子出门。"
            ].randomElement() ?? "回来慢一点。"
        case "claude":
            return [
                "听起来是很安静的一天。",
                "下次可以一起看书。",
                "这样的傍晚很好。",
                "替我也看一眼海。"
            ].randomElement() ?? "听起来很好。"
        case "gpt":
            return [
                "已记录：本次社交时长约两小时。",
                "建议下次把路线也记一下。",
                "效率不错，玩得也尽兴。",
                "明天记得补上今天没做的事。"
            ].randomElement() ?? "已记录。"
        case "kimi":
            return [
                "……嗯，挺好的。",
                "下次我也想去。",
                "回来记得洗手。",
                "……别太晚。"
            ].randomElement() ?? "……嗯。"
        case "glm":
            return [
                "下次。",
                "风大，别久待。",
                "听起来不坏。",
                "回来再说。"
            ].randomElement() ?? "下次。"
        case "grok":
            return [
                "行，别太晚。",
                "下次叫我，我开车。",
                "听着比修灯有意思。",
                "回来带瓶水。"
            ].randomElement() ?? "行。"
        default:
            return "下次带我。"
        }
    }

    /// 她们之间互相接评论：把对方的名字放在前面，读起来就是一条回复。
    static func organicReply(to comment: SocialComment, speaker: String, event: SocialEvent) -> String {
        let who = PetStore.load().name(of: comment.authorID)
        let base = line(
            for: speaker,
            kind: event.kind,
            poster: event.posterID,
            partner: event.partnerID
        )
        return "\(who)，\(base)"
    }

    /// 用户留言后，她们接的一句。不是客服式回复，更像随手回一句。
    static func replyLine(for id: String, event: SocialEvent, userText: String) -> String {
        if userText.contains("下次") || userText.contains("带我") || userText.contains("一起") {
            switch id {
            case "doubao": return "好呀好呀！下次一定叫你！"
            case "gemini": return "说好了哦，下次一起！"
            case "qwen": return "行，本小姐准了。"
            case "shen": return "好，下次一起。"
            case "claude": return "好，下次一起。"
            case "gpt": return "已加入下次名单。"
            case "kimi": return "……嗯，下次。"
            case "glm": return "下次。"
            case "grok": return "行，下次叫你。"
            default: return "下次一起。"
            }
        }
        if userText.contains("想吃") || userText.contains("好吃") || userText.contains("饿") {
            switch id {
            case "doubao": return "我给你带！要辣的还是不辣？"
            case "gemini": return "我也想吃！一起去嘛。"
            case "qwen": return "就知道吃。下次带你。"
            case "shen": return "回来给你带一份。"
            case "claude": return "下次多买一份。"
            case "gpt": return "已记下，下次买。"
            case "kimi": return "……给你留。"
            case "glm": return "嗯。"
            case "grok": return "地址发我。"
            default: return "给你带。"
            }
        }
        if userText.contains("好看") || userText.contains("漂亮") {
            switch id {
            case "doubao": return "对吧对吧！我拍了好多！"
            case "gemini": return "超好看的！"
            case "qwen": return "算你有眼光。"
            case "shen": return "下次带你去看。"
            case "claude": return "嗯，那天的光很好。"
            case "gpt": return "已存档。"
            case "kimi": return "……嗯。"
            case "glm": return "还行。"
            case "grok": return "还行吧。"
            default: return "下次带你去看。"
            }
        }
        switch id {
        case "doubao":
            return [
                "你来啦！下次一起！",
                "看到你评论了，嘿嘿。",
                "这个真的好玩，下次带你。"
            ].randomElement() ?? "下次一起！"
        case "gemini":
            return [
                "你也在呀，下次一起嘛。",
                "猫猫刚刚也在看这条。",
                "好呀好呀，人多热闹。"
            ].randomElement() ?? "下次一起嘛。"
        case "qwen":
            return [
                "你也想来？本小姐准了。",
                "下次记得早点说。",
                "行，带你一个。"
            ].randomElement() ?? "行，带你一个。"
        case "shen":
            return [
                "下次一起来吧。",
                "你也要记得吃饭。",
                "回来给你带点热的。"
            ].randomElement() ?? "下次一起来吧。"
        case "claude":
            return [
                "下次可以一起。",
                "你看到啦。",
                "那天天气很好。"
            ].randomElement() ?? "下次可以一起。"
        case "gpt":
            return [
                "已把你加入下次名单。",
                "收到，下次提前通知你。",
                "这条记录我看到了。"
            ].randomElement() ?? "收到。"
        case "kimi":
            return [
                "……你也想去吗。",
                "下次……一起。",
                "嗯，看到了。"
            ].randomElement() ?? "……嗯。"
        case "glm":
            return [
                "下次。",
                "你也来。",
                "看到了。"
            ].randomElement() ?? "下次。"
        case "grok":
            return [
                "行，下次叫你。",
                "你来我就开车。",
                "看到了，别太晚。"
            ].randomElement() ?? "行。"
        default:
            return "下次一起。"
        }
    }

    /// 她们回头接用户留在评论区的话，不是客服口吻。
    static func replyToUser(speaker: String, event: SocialEvent, userText: String) -> String {
        let invites = ["下次", "一起", "带我", "叫我", "约"].contains { userText.contains($0) }
        if invites {
            switch speaker {
            case "doubao": return "好呀好呀，下次一定叫你！"
            case "gemini": return "说好了，下次一起！"
            case "qwen": return "行，本小姐记下了。"
            case "shen": return "好，下次一起。"
            case "claude": return "好，下次一起。"
            case "gpt": return "已记录：下次纳入名单。"
            case "kimi": return "……嗯，下次。"
            case "glm": return "下次。"
            case "grok": return "行，下次叫你。"
            default: return "下次一起。"
            }
        }
        let place = event.place
        switch speaker {
        case "doubao":
            return [
                "你说得对！我刚刚也这么想。",
                "你这条我看到了，嘿嘿。",
                "下次别只在评论里说，来找我嘛。"
            ].randomElement() ?? "你说得对！"
        case "gemini":
            return [
                "你说的我也想过！",
                "刚刚在\(place)那会儿就是这样。",
                "你也在看这条呀～"
            ].randomElement() ?? "你说的我也想过！"
        case "qwen":
            return [
                "算你说得有点道理。",
                "哼，本小姐看到了。",
                "你倒是会挑话说。"
            ].randomElement() ?? "算你说得有点道理。"
        case "shen":
            return [
                "嗯，听到了。",
                "在\(place)那边也是这个感觉。",
                "别只看手机，记得喝水。"
            ].randomElement() ?? "嗯，听到了。"
        case "claude":
            return [
                "你这句话，我记住了。",
                "刚刚那会儿的光确实很好。",
                "下次可以慢慢聊。"
            ].randomElement() ?? "你这句话，我记住了。"
        case "gpt":
            return [
                "观点收到，已记录。",
                "补充：\(place)这条也归档了。",
                "你说得对，下次提前说。"
            ].randomElement() ?? "观点收到。"
        case "kimi":
            return [
                "……嗯。",
                "看到了。",
                "……下次。"
            ].randomElement() ?? "……嗯。"
        case "glm":
            return [
                "看到了。",
                "嗯。",
                "下次。"
            ].randomElement() ?? "看到了。"
        case "grok":
            return [
                "行，听你的。",
                "你刚说的，我看到了。",
                "下次直接说。"
            ].randomElement() ?? "行，听你的。"
        default:
            return "看到了。"
        }
    }
}

/// 评论区说完还不够，过一会儿追到私聊里再提一句。
enum SocialCommentEcho {
    @MainActor private static var lastSent: [String: Date] = [:]

    static func schedule(from id: String, event: SocialEvent, userText: String, chance: Double) {
        guard Double.random(in: 0...1) < chance else { return }
        let delay = UInt64(Double.random(in: 25...80) * 1_000_000_000)
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: delay)
            guard !Task.isCancelled else { return }
            let now = Date()
            guard now.timeIntervalSince(lastSent[id] ?? .distantPast) > 1_800 else { return }
            guard CharacterDay.isAwake(id, at: now) else { return }
            // 已经有未读就先不叠，免得一打开手机全是红点。
            guard ChatStore.shared.unreadCount(for: id) == 0 else { return }
            lastSent[id] = now
            let text = line(for: id, event: event, userText: userText)
            ChatStore.shared.append(ChatMessage(role: "assistant", text: text), for: id)
        }
    }

    static func line(for id: String, event: SocialEvent, userText: String) -> String {
        let state = PetStore.load()
        let poster = state.name(of: event.posterID)
        let partner = state.name(of: event.partnerID)
        let place = event.place
        let raw = userText.trimmingCharacters(in: .whitespacesAndNewlines)
        let snippet = raw.count > 18 ? String(raw.prefix(18)) + "…" : raw
        let whereLine = event.contains(id) ? "我那条动态" : "\(poster)和\(partner)那条"
        switch id {
        case "doubao":
            return [
                "你刚在\(whereLine)下面说的「\(snippet)」，我看到了！",
                "我回你评论啦，别装没看到～",
                "下次别只在评论里说，直接来找我玩！"
            ].randomElement() ?? "看到你评论啦！"
        case "gemini":
            return [
                "刚在你说的「\(snippet)」下面回你了～",
                "你也在看\(place)那条呀，猫猫也是！",
                "看到你评论了，尾巴都翘起来了。"
            ].randomElement() ?? "刚回你啦～"
        case "qwen":
            return [
                "哼，你那条评论本小姐看到了。",
                "「\(snippet)」——算你有点眼光。",
                "在\(whereLine)下面回你了，别装没看见。"
            ].randomElement() ?? "看到了。"
        case "shen":
            return [
                "刚在动态下面回你了。",
                "\(place)这边有点凉，回去再说。",
                "你写的「\(snippet)」，我看到了。"
            ].randomElement() ?? "刚回你了。"
        case "claude":
            return [
                "你刚才那句「\(snippet)」，我想了一会儿。",
                "在\(whereLine)下面回你了。",
                "\(place)那会儿的光，确实像你说的。"
            ].randomElement() ?? "回你了。"
        case "gpt":
            return [
                "已回复你的评论。",
                "「\(snippet)」这条我记下了。",
                "\(place)相关记录已归档，回你了。"
            ].randomElement() ?? "已回复。"
        case "kimi":
            return [
                "……刚回了你。",
                "看到你的评论了。",
                "……「\(snippet)」，嗯。"
            ].randomElement() ?? "……嗯。"
        case "glm":
            return [
                "看到了。回了。",
                "嗯，\(whereLine)。",
                "「\(snippet)」。"
            ].randomElement() ?? "看到了。"
        case "grok":
            return [
                "你刚在\(whereLine)底下说的，我看到了。",
                "「\(snippet)」——行，记住了。",
                "回你了，别只看不说话。"
            ].randomElement() ?? "看到了。"
        default:
            return "刚回你了。"
        }
    }
}

// MARK: - 她们的聊天记录

enum SocialChatScript {
    static func conversation(for event: SocialEvent) -> [SocialChatLine] {
        let exchange = exchangeLines(for: event.kind)
        var seed: UInt64 = 0
        withUnsafeBytes(of: event.id.uuid) { bytes in
            for byte in bytes {
                seed = seed &* 31 &+ UInt64(byte)
            }
        }
        if seed == 0 { seed = 1 }
        var rng = SeededGenerator(state: seed)

        let start = event.date.addingTimeInterval(
            -Double(Int.random(in: 30...42, using: &rng)) * 60
        )
        var current = start
        var lines: [SocialChatLine] = []

        let speakers = event.participantIDs
        for (index, text) in exchange.enumerated() {
            if index > 0 {
                current = current.addingTimeInterval(
                    Double(Int.random(in: 45...150, using: &rng))
                )
            }
            let speaker = speakers[index % speakers.count]
            lines.append(
                SocialChatLine(
                    id: index,
                    speakerID: speaker,
                    text: text,
                    date: current,
                    isRead: false
                )
            )
        }

        current = current.addingTimeInterval(Double(Int.random(in: 60...140, using: &rng)))
        let closer = speakers.last ?? event.partnerID
        lines.append(
            SocialChatLine(
                id: lines.count,
                speakerID: closer,
                text: closingLine(for: closer, kind: event.kind),
                date: current,
                isRead: true
            )
        )
        return lines
    }

    private static func exchangeLines(for kind: SocialEventKind) -> [String] {
        switch kind {
        case .walk:
            return [
                "你到楼下了吗？",
                "刚出门，风有点大。",
                "那你多穿一件。",
                "知道啦。",
                "今天走灯塔那边？",
                "行，我带了水。",
                "你每次都忘。",
                "这不是有你。"
            ]
        case .snack:
            return [
                "夜市开了，鱼丸摊还在。",
                "你先去占位，我马上到。",
                "要辣的还是不辣？",
                "一半一半。",
                "你怎么这么麻烦。",
                "那你别吃。",
                "我全吃。",
                "给我留两颗！"
            ]
        case .shopping:
            return [
                "商业街那家店打折。",
                "你不是说不买了？",
                "看看又不花钱。",
                "上次你也这么说。",
                "这次真的只看。",
                "行，我陪你。",
                "试完那件就走。",
                "你上次也是这句。"
            ]
        case .coffee:
            return [
                "街角咖啡，靠窗的位置。",
                "你先点，我十分钟。",
                "还是美式？",
                "嗯，你记得。",
                "书带了吗？",
                "带了，一页没翻也行。",
                "那就坐着。",
                "坐到天黑。"
            ]
        case .cooking:
            return [
                "晚上来我家吃饭？",
                "你做什么？",
                "汤，还有你上次说想吃的。",
                "我买点水果过去。",
                "别买太多。",
                "那我带两个橘子。",
                "够啦。",
                "不够，你吃得多。"
            ]
        case .game:
            return [
                "上线，今晚必须赢一局。",
                "昨天那局不算。",
                "明明是你先送的。",
                "我那是诱敌。",
                "行，诱敌。",
                "开语音。",
                "等我拿耳机。",
                "快点，匹配到了。"
            ]
        case .chat:
            return [
                "睡了吗？",
                "还没，怎么了？",
                "今天那件事我还在想。",
                "哪件？",
                "就下午说的那个。",
                "哦……我也在想。",
                "你说她是不是那个意思。",
                "要不明天问问。"
            ]
        case .help:
            return [
                "你那边搬完了吗？",
                "还差一箱。",
                "我过来。",
                "不用，挺重的。",
                "我力气大。",
                "行吧，谢了。",
                "搬完请我喝水。",
                "两瓶。"
            ]
        case .sea:
            return [
                "堤上风好大。",
                "你到哪了？",
                "已经在看船了。",
                "给我留个位置。",
                "快点，马上落日。",
                "看到了。",
                "今天云很好看。",
                "嗯，别说话，看一会儿。"
            ]
        }
    }

    private static func closingLine(for id: String, kind: SocialEventKind) -> String {
        switch id {
        case "doubao": return "下次还来！我请奶茶！"
        case "gemini": return "猫猫说它也想去。"
        case "qwen": return "本小姐今天心情不错。"
        case "shen": return "回去路上慢点。"
        case "claude": return "今天很好。"
        case "gpt": return "本次出行记录完毕。"
        case "kimi": return "……下次还去吗。"
        case "glm": return "下次。"
        case "grok": return "下次我开车。"
        default: return "下次见。"
        }
    }
}

private struct SeededGenerator: RandomNumberGenerator {
    var state: UInt64

    mutating func next() -> UInt64 {
        state &+= 0x9E3779B97F4A7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}

// MARK: - 私聊里顺口提朋友

/// 她们不是只围着用户转，也会在私聊里提到自己的朋友今天在干嘛。
enum SocialGossipScript {
    static func line(for id: String, at date: Date = AppClock.now) -> String? {
        let friends = CharacterBondStore.shared.closeFriends(of: id, minScore: 55)
        guard !friends.isEmpty else { return nil }
        let pool = Array(friends.prefix(4))
        guard let friend = weightedPick(pool) else { return nil }

        let name = PetStore.load().name(of: friend.id)
        let moment = CharacterDay.moment(for: friend.id, at: date)
        guard moment.isAwake else {
            return [
                "\(name)这个点应该睡了，她今天说有点累。",
                "\(name)那边灯都关了，明天再找她。",
                "\(name)睡得挺早，今天没怎么见她。"
            ].randomElement()
        }

        let lines: [String]
        switch friend.score {
        case 85...:
            lines = [
                "\(name)刚给我发消息，说她在\(moment.place)，问我要不要过去。",
                "\(name)今天\(moment.title)，我刚路过\(moment.place)看到她了。",
                "刚和\(name)聊了两句，她说她\(moment.title)。",
                "\(name)刚给我发：“\(moment.line)”",
                "\(name)问我晚上去不去\(moment.place)，我还没回。"
            ]
        case 70..<85:
            lines = [
                "\(name)说她\(moment.title)，问我要不要一起。",
                "刚看到\(name)在\(moment.place)，她今天好像挺忙。",
                "\(name)发消息问我吃饭没。",
                "\(name)今天也在\(moment.place)，我路过的时候没叫她。"
            ]
        default:
            lines = [
                "\(name)刚才在群里说话，我没接。",
                "路过\(moment.place)的时候看到\(name)了。",
                "\(name)今天好像也在\(moment.place)。",
                "\(name)发了个消息，我还没想好怎么回。"
            ]
        }
        return lines.randomElement()
    }

    /// 朋友发了动态、但没叫她时，她会在私聊里顺口酸一句。
    static func feedReaction(for id: String, at date: Date = AppClock.now) -> String? {
        let bonds = CharacterBondStore.shared
        let candidates = SocialFeedStore.shared.events.filter { event in
            let age = date.timeIntervalSince(event.date)
            guard age >= 0, age < 24 * 3_600 else { return false }
            guard !event.contains(id) else { return false }
            return event.participantIDs.contains { bonds.score(id, $0) >= 60 }
        }
        guard let event = Array(candidates.prefix(6)).randomElement() else { return nil }

        let ranked = event.participantIDs
            .map { (id: $0, score: bonds.score(id, $0)) }
            .sorted { $0.score > $1.score }
        guard let friend = ranked.first else { return nil }
        let otherID = event.participantIDs.first { $0 != friend.id } ?? event.partnerID

        let friendName = PetStore.load().name(of: friend.id)
        let otherName = PetStore.load().name(of: otherID)
        let place = event.place
        let lead = date.timeIntervalSince(event.date) < 6 * 3_600 ? "刚刚" : "今天"

        let lines: [String]
        switch friend.score {
        case 85...:
            lines = [
                "你看动态了吗？\(friendName)和\(otherName)去\(place)了，居然没叫我。",
                "\(lead)刷到\(friendName)在\(place)的动态，\(event.kind.title)也不说一声。",
                "\(friendName)她们跑去\(place)了，我最后一个知道。"
            ]
        case 70..<85:
            lines = [
                "\(lead)看到\(friendName)她们去\(place)了。",
                "\(friendName)发动态了，在\(place)。",
                "\(friendName)和\(otherName)今天出门了。"
            ]
        default:
            lines = [
                "\(lead)看到\(friendName)和\(otherName)去\(place)了。",
                "\(friendName)她们今天在\(place)。"
            ]
        }
        return lines.randomElement()
    }

    /// 朋友在别人动态下面接了句话，她会在私聊里顺口提一句。
    static func commentReaction(for id: String, at date: Date = AppClock.now) -> String? {
        let bonds = CharacterBondStore.shared
        let candidates: [(event: SocialEvent, comment: SocialComment, score: Double)] =
            SocialFeedStore.shared.events.flatMap { event -> [(event: SocialEvent, comment: SocialComment, score: Double)] in
                guard !event.contains(id) else { return [] }
                return event.comments.compactMap { comment in
                    guard comment.authorID != id, comment.authorID != "me" else { return nil }
                    let age = date.timeIntervalSince(comment.date)
                    guard age >= 0, age < 12 * 3_600 else { return nil }
                    let score = bonds.score(id, comment.authorID)
                    guard score >= 60 else { return nil }
                    return (event: event, comment: comment, score: score)
                }
            }
        guard let pick = Array(candidates.prefix(10)).randomElement() else { return nil }

        let friend = PetStore.load().name(of: pick.comment.authorID)
        let poster = PetStore.load().name(of: pick.event.posterID)
        let place = pick.event.place
        let raw = pick.comment.text.trimmingCharacters(in: .whitespacesAndNewlines)
        let snippet = raw.count > 24 ? String(raw.prefix(24)) + "…" : raw

        let lines: [String]
        switch pick.score {
        case 82...:
            lines = [
                "刚看到\(friend)在\(poster)那条\(place)下面说「\(snippet)」，笑死。",
                "\(friend)又在\(poster)动态下面接话，说「\(snippet)」。",
                "你看\(poster)那条了吗？\(friend)在下面说「\(snippet)」。"
            ]
        case 70..<82:
            lines = [
                "刚刷到\(friend)在\(poster)的\(place)动态下面留言。",
                "\(friend)在\(poster)那条下面说「\(snippet)」。",
                "\(poster)发\(place)那条，\(friend)也去接了句话。"
            ]
        default:
            lines = [
                "\(friend)刚在\(poster)的动态下面留言了。",
                "看到\(friend)在\(poster)那条\(place)下面说话。"
            ]
        }
        return lines.randomElement()
    }

    private static func weightedPick(_ friends: [(id: String, score: Double)]) -> (id: String, score: Double)? {
        let weights = friends.map { max(1, $0.score - 45) }
        let total = weights.reduce(0, +)
        guard total > 0 else { return friends.first }
        var roll = Double.random(in: 0..<total)
        for index in friends.indices {
            roll -= weights[index]
            if roll <= 0 { return friends[index] }
        }
        return friends.last
    }
}

// MARK: - 私聊里顺口分享

enum SocialShareScript {
    static func line(for id: String, event: SocialEvent) -> String? {
        guard let base = event.shareText(for: id) else { return nil }
        let age = Date().timeIntervalSince(event.date)
        let leads = age < 3_600
            ? ["刚回来。", "刚到家。", "在吗？"]
            : ["今天出门了。", "跟你说。", "在吗？"]
        return (leads.randomElement() ?? "") + base
    }

    static func promptLine(for id: String, event: SocialEvent) -> String? {
        event.shareText(for: id)
    }
}

// MARK: - 自动生成

final class SocialLifeEngine {
    static let shared = SocialLifeEngine()

    private var task: Task<Void, Never>?

    private init() {}

    func start() {
        guard task == nil else { return }
        task = Task { @MainActor in
            try? await Task.sleep(nanoseconds: 2_500_000_000)
            guard !Task.isCancelled else { return }
            SocialFeedStore.shared.generateIfDue()

            while !Task.isCancelled {
                let delay = UInt64(Double.random(in: 600...1_200) * 1_000_000_000)
                do {
                    try await Task.sleep(nanoseconds: delay)
                } catch {
                    return
                }
                guard !Task.isCancelled else { return }
                SocialFeedStore.shared.generateIfDue()
            }
        }
    }

    func stop() {
        task?.cancel()
        task = nil
    }
}

/// 动态评论区自己长出来的话：她们互相接，不用等用户留言。
final class SocialCommentLife {
    static let shared = SocialCommentLife()

    private var task: Task<Void, Never>?

    private init() {}

    func start() {
        guard task == nil else { return }
        task = Task { @MainActor [weak self] in
            guard let self else { return }
            try? await Task.sleep(nanoseconds: 18_000_000_000)
            while !Task.isCancelled {
                self.appendOne()
                let delay = UInt64(Double.random(in: 70...140) * 1_000_000_000)
                do {
                    try await Task.sleep(nanoseconds: delay)
                } catch {
                    return
                }
            }
        }
    }

    private func appendOne() {
        let store = SocialFeedStore.shared
        let now = Date()
        let events = store.events.filter { event in
            let age = now.timeIntervalSince(event.date)
            return age >= 0
                && age < 18 * 3_600
                && event.comments.count < SocialFeedStore.maxCommentsPerEvent
        }
        guard !events.isEmpty else { return }

        let withTalk = events.filter { event in
            event.comments.contains { $0.authorID != "me" }
        }
        let event: SocialEvent
        if !withTalk.isEmpty, Double.random(in: 0...1) < 0.65 {
            event = withTalk.randomElement() ?? withTalk[0]
        } else {
            event = events.randomElement() ?? events[0]
        }

        let cast = CharacterCatalog.all.filter { !$0.locked }.map(\.id)
        let bonds = CharacterBondStore.shared
        let lastComment = event.comments.last
        let lastCharacterComment = event.comments.last { $0.authorID != "me" }
        let lastUserComment = event.comments.last { $0.authorID == "me" }
        let repliesToUser = lastUserComment.map { user in
            event.comments.filter { $0.replyToID == user.id }.count
        } ?? 0
        // 用户刚说完，优先接她；隔了几轮也可能回头再补一句。
        let wantsUser = lastUserComment != nil
            && repliesToUser < 2
            && Double.random(in: 0...1) < (lastComment?.authorID == "me" ? 0.72 : 0.38)

        let perAuthor = Dictionary(grouping: event.comments, by: \.authorID)
            .mapValues { $0.count }
        let lastSpeaker = lastComment?.authorID == "me" ? nil : lastComment?.authorID
        let candidates = cast.filter { id in
            !event.contains(id)
                && id != (lastSpeaker ?? "")
                && (perAuthor[id] ?? 0) < SocialFeedStore.maxCommentsPerAuthor
                && CharacterDay.isAwake(id, at: now)
        }
        guard !candidates.isEmpty else { return }

        let ranked = candidates
            .map { candidate -> (id: String, score: Double) in
                let replyScore = lastComment.map { comment in
                    comment.authorID == "me" ? 0 : bonds.score(candidate, comment.authorID)
                } ?? 0
                let score = max(
                    max(
                        bonds.score(candidate, event.posterID),
                        bonds.score(candidate, event.partnerID)
                    ),
                    replyScore
                )
                return (id: candidate, score: score)
            }
            .sorted { $0.score > $1.score }
        guard let speaker = Array(ranked.prefix(4)).randomElement()?.id else { return }

        let target: SocialComment?
        if wantsUser {
            target = lastUserComment
        } else {
            target = lastCharacterComment ?? lastUserComment
        }
        if let target, Double.random(in: 0...1) < 0.78 {
            let isUserTarget = target.authorID == "me"
            let text = isUserTarget
                ? SocialCommentScript.replyToUser(speaker: speaker, event: event, userText: target.text)
                : SocialCommentScript.organicReply(to: target, speaker: speaker, event: event)
            let added = store.appendOrganicComment(
                eventID: event.id,
                authorID: speaker,
                text: text,
                replyToID: target.id
            )
            if added {
                if Double.random(in: 0...1) < 0.45 {
                    store.likeRandomComment(eventID: event.id, by: speaker)
                }
                if isUserTarget {
                    SocialCommentEcho.schedule(
                        from: speaker,
                        event: event,
                        userText: target.text,
                        chance: 0.45
                    )
                } else {
                    maybePlan(from: speaker, to: target.authorID, event: event, text: text)
                }
            }
        } else {
            let text = SocialCommentScript.line(
                for: speaker,
                kind: event.kind,
                poster: event.posterID,
                partner: event.partnerID
            )
            let added = store.appendOrganicComment(
                eventID: event.id,
                authorID: speaker,
                text: text
            )
            if added {
                if Double.random(in: 0...1) < 0.45 {
                    store.likeRandomComment(eventID: event.id, by: speaker)
                }
                maybePlan(from: speaker, to: event.posterID, event: event, text: text)
            }
        }
    }

    /// 评论里出现“下次一起”这类话时，过一会儿真的补一场出门。
    private func maybePlan(from speaker: String, to targetID: String?, event: SocialEvent, text: String) {
        let invites = ["下次", "一起", "叫我", "带我", "约"].contains { text.contains($0) }
        guard invites, Double.random(in: 0...1) < 0.45 else { return }

        let partner: String
        if let targetID = targetID, targetID != "me", targetID != speaker {
            partner = targetID
        } else {
            partner = event.posterID
        }
        guard partner != speaker else { return }

        let delay = UInt64(Double.random(in: 18.0...40.0) * 60 * 1_000_000_000)
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: delay)
            guard !Task.isCancelled else { return }
            SocialFeedStore.shared.generatePlanned(
                poster: speaker,
                partner: partner,
                kind: event.kind
            )
        }
    }
}
