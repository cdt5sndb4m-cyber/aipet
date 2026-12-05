import Foundation

// MARK: - 成长阶段

/// 以亲密度为轴的成长阶段。等级（经验）管能力，阶段管关系。
struct PetStage: Identifiable, Equatable {
    let id: Int
    let title: String
    let caption: String
    let symbol: String
    /// 进入这一阶段所需的亲密度
    let affection: Int

    /// 一级 200 起步，之后每级需求再多 100；3500 之后不封顶，继续按 900、1000、1100……升级。
    static let named: [PetStage] = [
        PetStage(id: 0, title: "初见", caption: "刚认识，还有点拘谨", symbol: "🌱", affection: 0),
        PetStage(id: 1, title: "眼熟", caption: "开始记住你的作息", symbol: "🍀", affection: 200),
        PetStage(id: 2, title: "亲近", caption: "会主动凑到你手边", symbol: "🌸", affection: 500),
        PetStage(id: 3, title: "依赖", caption: "一天不见就会想你", symbol: "💞", affection: 900),
        PetStage(id: 4, title: "黏人", caption: "走哪跟哪，甩都甩不掉", symbol: "🧸", affection: 1400),
        PetStage(id: 5, title: "习惯", caption: "你不在的时候，她会去门口等", symbol: "🏡", affection: 2000),
        PetStage(id: 6, title: "家人", caption: "不用说什么，已经是一家人了", symbol: "🫶", affection: 2700),
        PetStage(id: 7, title: "灵魂伴侣", caption: "不用说也懂", symbol: "💫", affection: 3500)
    ]

    /// 3500 之后的第 n 级门槛：3500 + 900 + 1000 + … + (n 对应的递增段)。
    static func threshold(forLevel level: Int) -> Int {
        guard level > 7 else { return named[max(0, min(level, named.count - 1))].affection }
        let n = level
        return 3500 + 200 * (n - 7) + 50 * (n * (n - 1) - 42)
    }

    static func stage(atLevel level: Int) -> PetStage {
        if level >= 0, level < named.count { return named[level] }
        return PetStage(
            id: level,
            title: "灵魂伴侣 · \(level - 6) 阶",
            caption: "没有上限，继续一起生活",
            symbol: "💫",
            affection: threshold(forLevel: level)
        )
    }

    static func stage(for affection: Int) -> PetStage {
        guard let top = named.last, affection >= top.affection else {
            return named.last { affection >= $0.affection } ?? named[0]
        }
        if affection == top.affection { return top }

        // 3500 以后用二分找当前等级，避免亲密度很大时逐级循环。
        var low = top.id
        var high = top.id + 1
        while threshold(forLevel: high) <= affection {
            high *= 2
        }
        while low + 1 < high {
            let mid = (low + high) / 2
            if threshold(forLevel: mid) <= affection {
                low = mid
            } else {
                high = mid
            }
        }
        return stage(atLevel: low)
    }

    /// 下一个还没到的阶段
    static func next(after affection: Int) -> PetStage? {
        stage(atLevel: stage(for: affection).id + 1)
    }

    /// 当前等级内的进度
    static func progress(for affection: Int) -> PetStageProgress {
        let current = stage(for: affection)
        let next = stage(atLevel: current.id + 1)
        return PetStageProgress(
            stage: current,
            next: next,
            current: max(0, affection - current.affection),
            span: max(1, next.affection - current.affection)
        )
    }
}

struct PetStageProgress {
    let stage: PetStage
    let next: PetStage?
    let current: Int
    let span: Int

    var barValue: Int { current }
    var barTotal: Int { max(1, span) }
    /// 距离下一级还差多少
    var remaining: Int { max(0, span - current) }
}

// MARK: - 关系纪念物

/// 亲密度走到某个阶段后，她会留下一件小东西。
struct BondKeepsake: Identifiable {
    let id: String
    let emoji: String
    let name: String
    let note: String
    let target: Int
    let stage: String
}

enum BondKeepsakeCatalog {
    static let all: [BondKeepsake] = [
        BondKeepsake(id: "sugar", emoji: "🍬", name: "第一颗糖",
                     note: "第一次见面，她把口袋里的糖塞给你，说这是见面礼。",
                     target: 0, stage: "初见"),
        BondKeepsake(id: "ribbon", emoji: "🎀", name: "同款发绳",
                     note: "她买了两根，一根自己戴，一根硬塞给你，说这样才算一伙的。",
                     target: 200, stage: "眼熟"),
        BondKeepsake(id: "ticket", emoji: "🎫", name: "电影票根",
                     note: "那天你们坐在最后一排，她看到一半就靠过来了。",
                     target: 500, stage: "亲近"),
        BondKeepsake(id: "key", emoji: "🔑", name: "备用钥匙",
                     note: "她把你家的备用钥匙挂在自己包上，说这样就不会把你锁在外面。",
                     target: 900, stage: "依赖"),
        BondKeepsake(id: "mug", emoji: "☕", name: "成对的杯子",
                     note: "一只在她手里，一只留在你桌上；她说这样喝水也算一起。",
                     target: 1400, stage: "黏人"),
        BondKeepsake(id: "plant", emoji: "🪴", name: "阳台小盆栽",
                     note: "你们一起种下的，她说要养到开花，再拍一张合照。",
                     target: 2000, stage: "习惯"),
        BondKeepsake(id: "frame", emoji: "🖼️", name: "合照相框",
                     note: "照片里她笑得很得意，因为那是她偷偷设成壁纸的那张。",
                     target: 2700, stage: "家人"),
        BondKeepsake(id: "nightlight", emoji: "🌟", name: "星形夜灯",
                     note: "她说以后不管你多晚回来，都留一盏灯。",
                     target: 3500, stage: "灵魂伴侣"),
        BondKeepsake(id: "bookmark", emoji: "📖", name: "刻字书签",
                     note: "上面刻着你们名字的缩写，字很小，只有凑近才看得清。",
                     target: 4400, stage: "灵魂共鸣"),
        BondKeepsake(id: "postcard", emoji: "✉️", name: "旅行明信片",
                     note: "她从很远的地方寄回来，落款只写了两个字：回家。",
                     target: 6500, stage: "长久陪伴"),
        BondKeepsake(id: "album", emoji: "📔", name: "日常相册",
                     note: "全是不起眼的小事——吃饭、发呆、等雨停；翻起来却很长。",
                     target: 10000, stage: "刻进日常"),
        BondKeepsake(id: "letter", emoji: "💌", name: "来日方长的信",
                     note: "信里没有结尾，因为她说过，故事还要继续写下去。",
                     target: 20000, stage: "来日方长")
    ]
}

// MARK: - 每日小事

struct PetEventChoice: Identifiable {
    let id: String
    let label: String
    let result: String
    var affection: Int = 0
    var exp: Int = 0
    var coins: Int = 0
    var fullness: Int = 0
    var clean: Int = 0
}

struct PetEvent: Identifiable {
    let id: String
    let title: String
    let icon: String
    let text: String
    let choices: [PetEventChoice]
}

enum PetEventCatalog {
    static let all: [PetEvent] = [
        PetEvent(
            id: "box",
            title: "窗台上的纸箱",
            icon: "📦",
            text: "快递拆完，纸箱还放在窗边。她围着转了两圈，尾巴似的东西蠢蠢欲动。",
            choices: [
                PetEventChoice(id: "give", label: "把纸箱推给她",
                               result: "她一头钻进去，只露出半张脸，满意得不肯出来。",
                               affection: 3, exp: 12, clean: -3),
                PetEventChoice(id: "tidy", label: "把纸箱收起来",
                               result: "她盯着你叠纸箱的手，安静了三秒，然后扭头走了。",
                               affection: -2, exp: 4)
            ]
        ),
        PetEvent(
            id: "night",
            title: "半夜的脚步声",
            icon: "🌙",
            text: "凌晨一点，客厅传来窸窸窣窣的声响。她好像又偷偷起来了。",
            choices: [
                PetEventChoice(id: "check", label: "起来看看",
                               result: "你推开门，她正抱着饼干罐愣住，耳朵都僵了。",
                               affection: 2, exp: 8, fullness: 8),
                PetEventChoice(id: "sleep", label: "装睡，假装没听见",
                               result: "第二天早上，罐子空了，她装作什么都不知道。",
                               affection: 1, exp: 5, fullness: 6)
            ]
        ),
        PetEvent(
            id: "milk",
            title: "打翻的牛奶",
            icon: "🥛",
            text: "桌边的牛奶洒了一地。她站在原地，爪子还悬在半空。",
            choices: [
                PetEventChoice(id: "care", label: "先看她有没有吓到",
                               result: "她愣愣地让你检查，小声说没事，然后主动去拿抹布。",
                               affection: 4, exp: 10, clean: -8),
                PetEventChoice(id: "clean", label: "招呼她一起收拾",
                               result: "你们蹲在地上擦了半天，她边擦边偷笑。",
                               affection: 2, exp: 8, clean: 10)
            ]
        ),
        PetEvent(
            id: "button",
            title: "一颗纽扣",
            icon: "🔘",
            text: "她在地毯缝里抠出一颗旧纽扣，举到你面前，像献宝。",
            choices: [
                PetEventChoice(id: "keep", label: "认真收进抽屉",
                               result: "她把抽屉看了又看，确认你真的收好了，才满意地走开。",
                               affection: 3, exp: 8),
                PetEventChoice(id: "play", label: "笑着给她当玩具",
                               result: "她滚着纽扣满屋跑，最后一头撞在沙发脚上。",
                               affection: 1, exp: 6, clean: -5)
            ]
        ),
        PetEvent(
            id: "rain",
            title: "下雨的午后",
            icon: "🌧️",
            text: "窗外下起雨，她趴在玻璃前，用指尖跟着雨滴走。",
            choices: [
                PetEventChoice(id: "watch", label: "陪她看一会儿",
                               result: "你们谁都没说话。雨声里，她慢慢靠在你肩上。",
                               affection: 3, exp: 10),
                PetEventChoice(id: "blanket", label: "给她一条毯子，继续忙",
                               result: "她裹着毯子睡着了，呼吸声很轻。",
                               affection: 1, exp: 6)
            ]
        ),
        PetEvent(
            id: "coin",
            title: "沙发缝里的硬币",
            icon: "🪙",
            text: "沙发缝里摸出一枚硬币，她眼睛一下亮了。",
            choices: [
                PetEventChoice(id: "bank", label: "投进她的小猪存钱罐",
                               result: "硬币落进去叮当一声，她趴在那儿听了半天。",
                               affection: 2, exp: 5, coins: 15),
                PetEventChoice(id: "hers", label: "让她自己决定怎么花",
                               result: "她攥着硬币想了很久，最后买了你爱吃的糖。",
                               affection: 4, exp: 8)
            ]
        ),
        PetEvent(
            id: "hungry",
            title: "半夜饿了",
            icon: "🍜",
            text: "她抱着肚子坐在床边，可怜巴巴地看着你。",
            choices: [
                PetEventChoice(id: "cook", label: "去厨房煮点热的",
                               result: "她端着碗，小口小口地喝，眼睛一直弯着。",
                               affection: 2, exp: 10, fullness: 18),
                PetEventChoice(id: "wait", label: "哄她再忍一晚",
                               result: "她乖乖躺回去，翻来覆去很久才睡着。",
                               affection: -2, exp: 5)
            ]
        ),
        PetEvent(
            id: "album",
            title: "手机相册",
            icon: "📷",
            text: "她凑过来看你的手机，屏幕上正好是一张她的照片。",
            choices: [
                PetEventChoice(id: "show", label: "翻给她看",
                               result: "她一边说拍得不好看，一边把每张都看完了。",
                               affection: 3, exp: 8),
                PetEventChoice(id: "lock", label: "赶紧锁屏",
                               result: "她哼了一声，转身去玩毛线球了。",
                               affection: -2, exp: 4)
            ]
        )
    ]
}

// MARK: - 聊天心意

/// 每天和她说几句话，也能攒一点心意；最多 3 点，避免聊天刷亲密度。
enum ChatBondStore {
    static let dailyLimit = 3
    private static let dayKey = "pet.chat.day"
    private static let countKey = "pet.chat.count"
    private static let totalKey = "pet.chat.total"

    static func count(now: Date = AppClock.now) -> Int {
        guard UserDefaults.standard.string(forKey: dayKey) == CareProgress.dayKey(now) else { return 0 }
        return min(dailyLimit, UserDefaults.standard.integer(forKey: countKey))
    }

    static func total() -> Int {
        max(0, UserDefaults.standard.integer(forKey: totalKey))
    }

    static func remaining(now: Date = AppClock.now) -> Int {
        max(0, dailyLimit - count(now: now))
    }

    /// 记录一条发出的消息，返回今天累计发了几条。
    @discardableResult
    static func record(now: Date = AppClock.now) -> Int {
        let day = CareProgress.dayKey(now)
        var count = UserDefaults.standard.string(forKey: dayKey) == day
            ? UserDefaults.standard.integer(forKey: countKey)
            : 0
        count += 1
        UserDefaults.standard.set(day, forKey: dayKey)
        UserDefaults.standard.set(count, forKey: countKey)
        UserDefaults.standard.set(total() + 1, forKey: totalKey)
        WeeklyQuestStore.bump(.chat)
        return count
    }
}

/// 聊天小目标：聊满三句可以额外领一次金币，不挤占每日五项任务和全勤宝箱。
enum ChatQuestStore {
    static let target = ChatBondStore.dailyLimit
    static let reward = 25
    private static let claimedDayKey = "pet.chatquest.day"

    static func isClaimed(now: Date = AppClock.now) -> Bool {
        UserDefaults.standard.string(forKey: claimedDayKey) == CareProgress.dayKey(now)
    }

    static func canClaim(now: Date = AppClock.now) -> Bool {
        !isClaimed(now: now) && ChatBondStore.count(now: now) >= target
    }

    @discardableResult
    static func claim(now: Date = AppClock.now) -> Bool {
        guard canClaim(now: now) else { return false }
        UserDefaults.standard.set(CareProgress.dayKey(now), forKey: claimedDayKey)
        return true
    }
}

/// 累计聊天里程碑：聊得越久，一次性奖励越厚。
struct ChatMilestone: Identifiable {
    let id: String
    let title: String
    let target: Int
    let coins: Int
    let exp: Int
}

enum ChatMilestoneCatalog {
    static let all: [ChatMilestone] = [
        ChatMilestone(id: "chat30", title: "聊开了", target: 30, coins: 20, exp: 10),
        ChatMilestone(id: "chat100", title: "话匣子", target: 100, coins: 50, exp: 25),
        ChatMilestone(id: "chat300", title: "无话不谈", target: 300, coins: 120, exp: 60),
        ChatMilestone(id: "chat1000", title: "聊天成习惯", target: 1000, coins: 250, exp: 120),
        ChatMilestone(id: "chat3000", title: "聊天是日常", target: 3000, coins: 500, exp: 300)
    ]
}

enum ChatMilestoneStore {
    private static let prefix = "pet.chatmilestone."

    static func hasClaimed(_ id: String) -> Bool {
        UserDefaults.standard.bool(forKey: prefix + id)
    }

    /// 按顺序返回下一个还没领的里程碑，全部领完返回 nil。
    static func next() -> ChatMilestone? {
        ChatMilestoneCatalog.all.first { !hasClaimed($0.id) }
    }

    @discardableResult
    static func claim(_ milestone: ChatMilestone) -> Bool {
        guard ChatBondStore.total() >= milestone.target,
              !hasClaimed(milestone.id) else { return false }
        UserDefaults.standard.set(true, forKey: prefix + milestone.id)
        return true
    }
}

// MARK: - 养成存档（本地轻量记录）

enum JourneyStore {
    private static let eventDayKey = "pet.event.day"
    private static let eventResultKey = "pet.event.result"
    private static let stagePrefix = "pet.stage.seen."

    static func hasEventToday() -> Bool {
        UserDefaults.standard.string(forKey: eventDayKey) == CareProgress.dayKey()
    }

    static func lastEventResult() -> String? {
        guard hasEventToday() else { return nil }
        return UserDefaults.standard.string(forKey: eventResultKey)
    }

    static func markEventDone(_ result: String) {
        UserDefaults.standard.set(CareProgress.dayKey(), forKey: eventDayKey)
        UserDefaults.standard.set(result, forKey: eventResultKey)
    }

    /// 按日期固定地挑一件今天的小事，同一天不会变
    static func todaysEvent(now: Date = AppClock.now) -> PetEvent {
        let calendar = Calendar.current
        let day = calendar.ordinality(of: .day, in: .year, for: now) ?? 1
        let month = calendar.component(.month, from: now)
        let index = abs(day &* 7 &+ month) % PetEventCatalog.all.count
        return PetEventCatalog.all[index]
    }

    static func seenStage(_ id: String) -> Int? {
        UserDefaults.standard.object(forKey: stagePrefix + id) as? Int
    }

    static func markStage(_ id: String, _ index: Int) {
        UserDefaults.standard.set(index, forKey: stagePrefix + id)
    }

    private static let stageRewardPrefix = "pet.stage.reward."

    static func hasStageReward(_ id: String, _ index: Int) -> Bool {
        UserDefaults.standard.bool(forKey: stageRewardPrefix + "\(id).\(index)")
    }

    static func markStageReward(_ id: String, _ index: Int) {
        UserDefaults.standard.set(true, forKey: stageRewardPrefix + "\(id).\(index)")
    }

    private static let scaleKey = "pet.stage.scale"

    /// 旧阶段线 0/20/40/60/80/95/140/180 换成新的 200 起步曲线时，
    /// 把「已看过」重置到当前阶段，免得旧存档永远收不到进阶页。
    static func migrateStageScaleIfNeeded(_ state: PetState) {
        guard UserDefaults.standard.string(forKey: scaleKey) != "v2" else { return }
        for (id, value) in state.characters {
            markStage(id, PetStage.stage(for: value.affection).id)
        }
        UserDefaults.standard.set("v2", forKey: scaleKey)
    }
}

// MARK: - 事件结算

extension PetState {
    /// 一次性结算事件带来的数值变化，统一做上下限保护
    mutating func apply(affection: Int = 0, exp: Int = 0, fullness: Int = 0, id: String? = nil) {
        let key = id ?? selectedID
        var value = characters[key] ?? CharacterState()
        value.affection = max(0, value.affection + affection)
        value.fullness = max(0, min(100, value.fullness + fullness))
        value.lastInteraction = .now
        value.gainExp(max(0, exp))
        characters[key] = value
    }
}
