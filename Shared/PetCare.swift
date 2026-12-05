import Foundation

// MARK: - 商店

struct CareItem: Identifiable, Hashable {
    enum Kind: String, Codable {
        case food
        case toy
        case soap
    }

    let id: String
    let name: String
    let emoji: String
    let desc: String
    let price: Int
    let fullness: Int
    let affection: Int
    let exp: Int
    let kind: Kind
}

enum CareCatalog {
    static let items: [CareItem] = [
        CareItem(id: "fish", name: "小鱼干", emoji: "🐟", desc: "最常吃的一种，便宜管饱",
                 price: 15, fullness: 18, affection: 1, exp: 10, kind: .food),
        CareItem(id: "pudding", name: "焦糖布丁", emoji: "🍮", desc: "甜食，亲密度涨得快",
                 price: 35, fullness: 14, affection: 3, exp: 16, kind: .food),
        CareItem(id: "feast", name: "豪华鱼宴", emoji: "🍱", desc: "一顿顶三顿，经验也多",
                 price: 80, fullness: 42, affection: 4, exp: 42, kind: .food),
        CareItem(id: "cake", name: "草莓蛋糕", emoji: "🍰", desc: "奶油很足，她会慢慢吃完",
                 price: 55, fullness: 16, affection: 4, exp: 24, kind: .food),
        CareItem(id: "milk", name: "热牛奶", emoji: "🥛", desc: "睡前一杯，暖乎乎的",
                 price: 20, fullness: 12, affection: 2, exp: 8, kind: .food),
        CareItem(id: "yarn", name: "毛线球", emoji: "🧶", desc: "滚来滚去能玩半天",
                 price: 45, fullness: 0, affection: 3, exp: 18, kind: .toy),
        CareItem(id: "wand", name: "逗猫棒", emoji: "🎣", desc: "跳起来抓，超开心",
                 price: 60, fullness: 0, affection: 4, exp: 26, kind: .toy),
        CareItem(id: "bell", name: "小铃铛", emoji: "🔔", desc: "一摇就响，她会追着跑",
                 price: 30, fullness: 0, affection: 2, exp: 12, kind: .toy),
        CareItem(id: "plane", name: "纸飞机", emoji: "✈️", desc: "扔出去，她会扑过去接",
                 price: 40, fullness: 0, affection: 3, exp: 16, kind: .toy),
        CareItem(id: "soap", name: "香香皂", emoji: "🧼", desc: "洗个澡，清洁 +45",
                 price: 25, fullness: 0, affection: 1, exp: 8, kind: .soap)
    ]

    /// 亲密度称号
    static func title(for affection: Int) -> String {
        PetStage.stage(for: affection).title
    }

    static let achievements: [Achievement] = [
        Achievement(id: "feed1", title: "第一口", detail: "喂她吃一次东西", icon: "🍙", goal: 1) { p, _ in p.feeds },
        Achievement(id: "feed30", title: "投喂达人", detail: "累计投喂 30 次", icon: "🍱", goal: 30) { p, _ in p.feeds },
        Achievement(id: "pat50", title: "摸头狂魔", detail: "累计摸头 50 次", icon: "🤚", goal: 50) { p, _ in p.pats },
        Achievement(id: "game10", title: "玩伴", detail: "玩 10 局猜拳", icon: "✊", goal: 10) { p, _ in p.games },
        Achievement(id: "bath10", title: "香喷喷", detail: "洗澡 10 次", icon: "🛁", goal: 10) { p, _ in p.baths },
        Achievement(id: "streak7", title: "形影不离", detail: "连续签到 7 天", icon: "📅", goal: 7) { p, _ in p.streak },
        Achievement(id: "aff200", title: "开始在意", detail: "亲密度到 200", icon: "💗", goal: 200) { _, s in s.hero.affection },
        Achievement(id: "aff500", title: "亲近的人", detail: "亲密度到 500", icon: "🌸", goal: 500) { _, s in s.hero.affection },
        Achievement(id: "aff1400", title: "离不开你", detail: "亲密度到 1400", icon: "🧸", goal: 1400) { _, s in s.hero.affection },
        Achievement(id: "aff3500", title: "灵魂伴侣", detail: "亲密度到 3500", icon: "💫", goal: 3500) { _, s in s.hero.affection },
        Achievement(id: "aff4400", title: "灵魂共鸣", detail: "亲密度到 4400", icon: "🎶", goal: 4400) { _, s in s.hero.affection },
        Achievement(id: "aff6500", title: "长久陪伴", detail: "亲密度到 6500", icon: "🕰️", goal: 6500) { _, s in s.hero.affection },
        Achievement(id: "aff10000", title: "刻进日常", detail: "亲密度到 10000", icon: "🏡", goal: 10000) { _, s in s.hero.affection },
        Achievement(id: "aff20000", title: "来日方长", detail: "亲密度到 20000", icon: "🌌", goal: 20000) { _, s in s.hero.affection },
        Achievement(id: "lv10", title: "养成有成", detail: "等级到 10 级", icon: "⭐", goal: 10) { _, s in s.hero.level },
        Achievement(id: "rich", title: "小富婆", detail: "一次攒到 500 金币", icon: "🪙", goal: 500) { p, _ in p.coins }
    ]
}

struct Achievement: Identifiable {
    let id: String
    let title: String
    let detail: String
    let icon: String
    let goal: Int
    let value: (CareProgress, PetState) -> Int
}

// MARK: - 每日任务

enum QuestKind: String, Codable {
    case feed
    case pat
    case game
    case bath
    /// 在房间舞台里陪她做点小事（点小窝、窗户、书架、挂钟）
    case room
}

struct CareQuest: Identifiable, Hashable {
    let id: String
    let title: String
    let icon: String
    let target: Int
    let reward: Int
    let kind: QuestKind
}

enum QuestCatalog {
    static let daily: [CareQuest] = [
        CareQuest(id: "q_feed", title: "喂她吃点东西", icon: "🍙", target: 3, reward: 30, kind: .feed),
        CareQuest(id: "q_pat", title: "摸摸头 5 次", icon: "🤚", target: 5, reward: 25, kind: .pat),
        CareQuest(id: "q_game", title: "陪她玩一局猜拳", icon: "✊", target: 1, reward: 35, kind: .game),
        CareQuest(id: "q_bath", title: "给她洗个澡", icon: "🛁", target: 1, reward: 20, kind: .bath),
        CareQuest(id: "q_room", title: "在房间里陪她 3 次", icon: "🛋️", target: 3, reward: 20, kind: .room)
    ]
}

// MARK: - 每周目标

enum WeeklyQuestKind: String, Codable {
    case task
    case checkin
    case wish
    case chat
}

struct WeeklyQuest: Identifiable {
    let id: String
    let title: String
    let icon: String
    let target: Int
    let reward: Int
    let kind: WeeklyQuestKind
}

enum WeeklyQuestCatalog {
    static let all: [WeeklyQuest] = [
        WeeklyQuest(id: "w_task", title: "完成 8 个今日任务", icon: "📋",
                    target: 8, reward: 80, kind: .task),
        WeeklyQuest(id: "w_checkin", title: "本周签到 2 天", icon: "📅",
                    target: 2, reward: 50, kind: .checkin),
        WeeklyQuest(id: "w_wish", title: "实现 2 个心愿", icon: "🎁",
                    target: 2, reward: 100, kind: .wish),
        WeeklyQuest(id: "w_chat", title: "和她说 12 句话", icon: "💬",
                    target: 12, reward: 60, kind: .chat)
    ]
}

/// 周目标按 ISO 周存进度，周一 0 点自动换一页；不碰旧存档。
enum WeeklyQuestStore {
    static func weekKey(_ date: Date = AppClock.now) -> String {
        var calendar = Calendar(identifier: .iso8601)
        calendar.firstWeekday = 2
        let parts = calendar.dateComponents([.yearForWeekOfYear, .weekOfYear], from: date)
        let year = parts.yearForWeekOfYear ?? 0
        let week = parts.weekOfYear ?? 0
        return String(format: "%04d-W%02d", year, week)
    }

    private static func key(_ suffix: String) -> String {
        "pet.weekly.\(weekKey()).\(suffix)"
    }

    private static func claimed() -> [String] {
        UserDefaults.standard.stringArray(forKey: key("claimed")) ?? []
    }

    static func progress(_ kind: WeeklyQuestKind) -> Int {
        UserDefaults.standard.integer(forKey: key(kind.rawValue))
    }

    static func bump(_ kind: WeeklyQuestKind, by amount: Int = 1) {
        let next = progress(kind) + amount
        UserDefaults.standard.set(next, forKey: key(kind.rawValue))
    }

    static func isClaimed(_ id: String) -> Bool {
        claimed().contains(id)
    }

    /// 返回是否刚领到
    @discardableResult
    static func claim(_ quest: WeeklyQuest) -> Bool {
        guard progress(quest.kind) >= quest.target, !isClaimed(quest.id) else { return false }
        var ids = claimed()
        ids.append(quest.id)
        UserDefaults.standard.set(ids, forKey: key("claimed"))
        return true
    }
}

// MARK: - 今日全勤宝箱

/// 当天的五项任务全部领完后，可以开一个宝箱；连续全勤天数越多，奖励越高。
enum DailyClearStore {
    private static let dayKey = "pet.clear.day"
    private static let streakKey = "pet.clear.streak"

    static func isClaimedToday(now: Date = AppClock.now) -> Bool {
        UserDefaults.standard.string(forKey: dayKey) == CareProgress.dayKey(now)
    }

    static func currentStreak(now: Date = AppClock.now) -> Int {
        guard let last = UserDefaults.standard.string(forKey: dayKey) else { return 0 }
        let today = CareProgress.dayKey(now)
        if last == today { return UserDefaults.standard.integer(forKey: streakKey) }
        let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: now) ?? now
        if last == CareProgress.dayKey(yesterday) {
            return UserDefaults.standard.integer(forKey: streakKey)
        }
        return 0
    }

    /// 今天第一次开，返回新的连续天数；今天已经开过返回 0
    static func claim(now: Date = AppClock.now) -> Int {
        let today = CareProgress.dayKey(now)
        guard UserDefaults.standard.string(forKey: dayKey) != today else { return 0 }
        let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: now) ?? now
        let last = UserDefaults.standard.string(forKey: dayKey)
        let next = last == CareProgress.dayKey(yesterday)
            ? UserDefaults.standard.integer(forKey: streakKey) + 1
            : 1
        UserDefaults.standard.set(today, forKey: dayKey)
        UserDefaults.standard.set(next, forKey: streakKey)
        return next
    }

    static func reward(streak: Int) -> (coins: Int, affection: Int, exp: Int) {
        let level = min(max(streak, 1), 7)
        return (50 + level * 10, 2 + level / 2, 5 + level)
    }
}

// MARK: - 相伴日历

/// 记录哪些天打开过 App 或和她互动过；只为相伴日历，不影响亲密度。
enum PetPresenceStore {
    private static let key = "pet.presence.days"

    static func days() -> Set<String> {
        Set(UserDefaults.standard.stringArray(forKey: key) ?? [])
    }

    static func mark(_ date: Date = AppClock.now) {
        let day = CareProgress.dayKey(date)
        var values = days()
        guard !values.contains(day) else { return }
        values.insert(day)
        // 只留最近 500 天，足够翻一年多的日历。
        UserDefaults.standard.set(Array(values.sorted().suffix(500)), forKey: key)
    }

    static func count(in month: Date, calendar: Calendar = .current) -> Int {
        let prefix = String(format: "%04d-%02d-",
                            calendar.component(.year, from: month),
                            calendar.component(.month, from: month))
        return days().filter { $0.hasPrefix(prefix) }.count
    }
}

// MARK: - 每日心意额度

/// 正常互动每天能涨的心意，随关系等级递增；心愿、纪念日等奖励不走这里。
enum AffectionBudget {
    static let baseDailyLimit = 6
    private static let dayKey = "pet.affection.day"
    private static let usedKey = "pet.affection.used"

    /// 初见每天 6 点，之后每升一阶 +6 点；不然后期升级太慢。
    static func dailyLimit(for affection: Int) -> Int {
        let stage = PetStage.stage(for: affection)
        return baseDailyLimit * max(1, stage.id + 1)
    }

    static func usedToday(for affection: Int, now: Date = AppClock.now) -> Int {
        guard UserDefaults.standard.string(forKey: dayKey) == CareProgress.dayKey(now) else { return 0 }
        return min(dailyLimit(for: affection), UserDefaults.standard.integer(forKey: usedKey))
    }

    static func remaining(for affection: Int, now: Date = AppClock.now) -> Int {
        max(0, dailyLimit(for: affection) - usedToday(for: affection, now: now))
    }

    /// 返回真正发出去的心意值
    static func grant(_ amount: Int, for affection: Int, now: Date = AppClock.now) -> Int {
        guard amount > 0 else { return 0 }
        let day = CareProgress.dayKey(now)
        var used = UserDefaults.standard.string(forKey: dayKey) == day
            ? UserDefaults.standard.integer(forKey: usedKey)
            : 0
        let limit = dailyLimit(for: affection)
        let granted = min(amount, max(0, limit - used))
        guard granted > 0 else { return 0 }
        used += granted
        UserDefaults.standard.set(day, forKey: dayKey)
        UserDefaults.standard.set(used, forKey: usedKey)
        return granted
    }
}

// MARK: - 存档

struct CareDiary: Codable, Identifiable, Hashable {
    var id: String { "\(date.timeIntervalSince1970)-\(text)" }
    var date: Date
    var text: String
}

struct CareProgress: Codable {
    var coins: Int = 120
    /// 每个角色的清洁度
    var care: [String: Int] = [:]
    /// 清洁度上次结算时间
    var careTick: Date = AppClock.now
    /// 上次签到日期（当天 0 点）
    var lastCheckIn: Date? = nil
    var streak: Int = 0
    /// 任务所属日期，跨天自动重置
    var questDay: String = ""
    var questProgress: [String: Int] = [:]
    var questClaimed: [String] = []
    var feeds: Int = 0
    var pats: Int = 0
    var games: Int = 0
    var baths: Int = 0
    var achievements: [String] = []
    var diary: [CareDiary] = []

    // MARK: 清洁度

    func clean(_ id: String) -> Int {
        care[id] ?? 80
    }

    mutating func setClean(_ id: String, _ value: Int) {
        care[id] = max(0, min(100, value))
    }

    /// 每小时掉 3 点清洁度
    mutating func decayCleanliness() {
        let hours = Date.now.timeIntervalSince(careTick) / 3600
        guard hours > 0.2 else { return }
        careTick = .now
        let loss = Int(hours * 3)
        guard loss > 0 else { return }
        for (id, value) in care {
            care[id] = max(0, value - loss)
        }
    }

    // MARK: 每日任务

    static func dayKey(_ date: Date = AppClock.now) -> String {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: date)
    }

    mutating func rollover() {
        decayCleanliness()
        let today = Self.dayKey()
        if questDay != today {
            questDay = today
            questProgress = [:]
            questClaimed = []
        }
    }

    mutating func bump(_ kind: QuestKind, by amount: Int = 1) {
        rollover()
        switch kind {
        case .feed: feeds += amount
        case .pat: pats += amount
        case .game: games += amount
        case .bath: baths += amount
        case .room: break
        }
        for quest in QuestCatalog.daily where quest.kind == kind {
            let current = questProgress[quest.id] ?? 0
            questProgress[quest.id] = min(quest.target, current + amount)
        }
    }

    func progress(_ quest: CareQuest) -> Int {
        questProgress[quest.id] ?? 0
    }

    func isClaimed(_ quest: CareQuest) -> Bool {
        questClaimed.contains(quest.id)
    }

    // MARK: 签到

    var canCheckIn: Bool {
        guard let last = lastCheckIn else { return true }
        return !Calendar.current.isDateInToday(last)
    }

    mutating func checkIn() -> Int {
        let calendar = Calendar.current
        if let last = lastCheckIn, calendar.isDateInYesterday(last) {
            streak += 1
        } else if let last = lastCheckIn, calendar.isDateInToday(last) {
            return 0
        } else {
            streak = 1
        }
        lastCheckIn = .now
        let reward = min(60, 20 + streak * 5)
        coins += reward
        addDiary("签到第 \(streak) 天，领了 \(reward) 金币")
        return reward
    }

    mutating func addDiary(_ text: String) {
        diary.insert(CareDiary(date: .now, text: text), at: 0)
        if diary.count > 30 { diary.removeLast(diary.count - 30) }
    }

    /// 检查成就，返回新解锁的
    mutating func checkAchievements(with state: PetState) -> [Achievement] {
        var unlocked: [Achievement] = []
        for item in CareCatalog.achievements where !achievements.contains(item.id) {
            if item.value(self, state) >= item.goal {
                achievements.append(item.id)
                unlocked.append(item)
            }
        }
        return unlocked
    }
}

// MARK: - 存储

enum CareStore {
    static let key = "pet.care.v1"

    static func load() -> CareProgress {
        guard let data = UserDefaults.standard.data(forKey: key),
              let value = try? JSONDecoder().decode(CareProgress.self, from: data) else {
            return CareProgress()
        }
        return value
    }

    static func save(_ progress: CareProgress) {
        guard let data = try? JSONEncoder().encode(progress) else { return }
        UserDefaults.standard.set(data, forKey: key)
    }

    @discardableResult
    static func update(_ body: (inout CareProgress) -> Void) -> CareProgress {
        var value = load()
        value.rollover()
        body(&value)
        save(value)
        return value
    }
}

// MARK: - 收藏图鉴

/// 买过一次的东西就会留进收藏册，不跟角色走；集齐有一次性奖励。
enum CareCollectionStore {
    static let firstReward = 10
    static let completeReward = 200
    static let completeAffection = 10
    static let completeExp = 30

    private static let key = "pet.collection"

    static var total: Int { CareCatalog.items.count }

    static func collected() -> Set<String> {
        Set(UserDefaults.standard.stringArray(forKey: key) ?? [])
    }

    static func count() -> Int { collected().count }

    static func has(_ id: String) -> Bool { collected().contains(id) }

    /// 记一件新东西，返回是否第一次收进来
    @discardableResult
    static func mark(_ id: String) -> Bool {
        var ids = collected()
        guard !ids.contains(id) else { return false }
        ids.insert(id)
        UserDefaults.standard.set(Array(ids), forKey: key)
        return true
    }
}

// MARK: - 每日心愿

/// 每天她想要一件小东西：买给她，除了东西本身的效果，还能拿到金币和亲密奖励。
/// 状态按角色分开存在 UserDefaults 里，跨天自动换新，也在旧存档上零迁移。
enum CareWishStore {
    static let rewardCoins = 30
    static let rewardAffection = 3
    static let rewardExp = 12

    private static func key(_ suffix: String, _ id: String) -> String {
        "pet.wish.\(id).\(suffix)"
    }

    private static let totalKey = "pet.wish.total"

    /// 累计实现过多少个心愿（跨角色），档案页用
    static func completedCount() -> Int {
        UserDefaults.standard.integer(forKey: totalKey)
    }

    /// 香皂是清洁用品，不算“想要”
    private static var pool: [CareItem] {
        CareCatalog.items.filter { $0.kind != .soap }
    }

    static func line(for item: CareItem) -> String {
        item.kind == .food ? "今天想吃\(item.name)" : "今天想玩\(item.name)"
    }

    static func wish(for id: String, now: Date = AppClock.now) -> CareItem {
        let day = CareProgress.dayKey(now)
        let dayKey = key("day", id)
        let itemKey = key("item", id)

        if UserDefaults.standard.string(forKey: dayKey) == day,
           let stored = UserDefaults.standard.string(forKey: itemKey),
           let item = pool.first(where: { $0.id == stored }) {
            return item
        }

        let ordinal = Calendar.current.ordinality(of: .day, in: .year, for: now) ?? 1
        let seed = ordinal &* 17 &+ id.unicodeScalars.reduce(0) { $0 &+ Int($1.value) }
        let item = pool[abs(seed) % pool.count]

        UserDefaults.standard.set(day, forKey: dayKey)
        UserDefaults.standard.set(item.id, forKey: itemKey)
        UserDefaults.standard.set(false, forKey: key("done", id))
        return item
    }

    static func isDone(for id: String, now: Date = AppClock.now) -> Bool {
        guard UserDefaults.standard.string(forKey: key("day", id)) == CareProgress.dayKey(now) else {
            return false
        }
        return UserDefaults.standard.bool(forKey: key("done", id))
    }

    /// 用掉的正是一直想要的那件，才结算；返回是否刚达成
    @discardableResult
    static func complete(itemID: String, for id: String, now: Date = AppClock.now) -> Bool {
        let item = wish(for: id, now: now)
        guard item.id == itemID, !isDone(for: id, now: now) else { return false }
        UserDefaults.standard.set(true, forKey: key("done", id))
        UserDefaults.standard.set(completedCount() + 1, forKey: totalKey)
        return true
    }
}
