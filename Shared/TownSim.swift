import Foundation
import CoreGraphics

// MARK: - 天气

enum TownWeather: String, Codable {
    case sunny, cloudy, rain, snow

    static func from(emoji: String?) -> TownWeather {
        guard let emoji, !emoji.isEmpty else { return .cloudy }
        if emoji.contains("❄") || emoji.contains("🌨") { return .snow }
        if emoji.contains("🌧") || emoji.contains("🌦") || emoji.contains("⛈") { return .rain }
        if emoji.contains("☀") || emoji.contains("🌞") || emoji.contains("🌤") { return .sunny }
        return .cloudy
    }

    var label: String {
        switch self {
        case .sunny: return "晴"
        case .cloudy: return "多云"
        case .rain: return "雨"
        case .snow: return "雪"
        }
    }

    /// 下雨下雪，大家都往能躲的地方去
    var keepsPeopleInside: Bool { self == .rain || self == .snow }
}

// MARK: - 活动区

enum TownZone: Int, CaseIterable, Codable {
    case plaza = 0
    case seaside
    case dock
    case residential
    case campus
    case newtown

    var name: String {
        switch self {
        case .plaza: return "老城广场"
        case .seaside: return "海边栈道"
        case .dock: return "码头"
        case .residential: return "住宅区"
        case .campus: return "大学城"
        case .newtown: return "海滨新城"
        }
    }

    /// 地图上这块活动区（相对坐标 0…1），和 TownMapView 共用一套
    var rect: CGRect {
        switch self {
        case .plaza: return CGRect(x: 0.24, y: 0.37, width: 0.10, height: 0.07)
        case .seaside: return CGRect(x: 0.38, y: 0.47, width: 0.17, height: 0.06)
        case .dock: return CGRect(x: 0.66, y: 0.42, width: 0.11, height: 0.05)
        case .residential: return CGRect(x: 0.07, y: 0.38, width: 0.10, height: 0.08)
        case .campus: return CGRect(x: 0.14, y: 0.81, width: 0.16, height: 0.06)
        case .newtown: return CGRect(x: 0.56, y: 0.75, width: 0.14, height: 0.09)
        }
    }

    static func nearest(x: Double, y: Double) -> TownZone {
        var best = TownZone.plaza
        var bestDistance = Double.greatestFiniteMagnitude
        for zone in TownZone.allCases {
            let distance = hypot(Double(zone.rect.midX) - x, Double(zone.rect.midY) - y)
            if distance < bestDistance {
                bestDistance = distance
                best = zone
            }
        }
        return best
    }
}

// MARK: - 家

enum TownHomes {
    /// 九位居民的家，按地图上的街区位置摆
    static let positions: [String: CGPoint] = [
        "shen": CGPoint(x: 0.390, y: 0.520),
        "grok": CGPoint(x: 0.075, y: 0.330),
        "qwen": CGPoint(x: 0.295, y: 0.415),
        "gemini": CGPoint(x: 0.350, y: 0.555),
        "claude": CGPoint(x: 0.235, y: 0.775),
        "gpt": CGPoint(x: 0.700, y: 0.665),
        "kimi": CGPoint(x: 0.855, y: 0.395),
        "glm": CGPoint(x: 0.100, y: 0.185),
        "doubao": CGPoint(x: 0.645, y: 0.845)
    ]

    /// 我自己的家：就住小G隔壁
    static let myHome = CGPoint(x: 0.716, y: 0.682)

    static func home(of id: String) -> CGPoint {
        positions[id] ?? CGPoint(x: 0.5, y: 0.5)
    }
}

// MARK: - 性格倾向

struct TownTrait {
    let dayZone: TownZone
    let eveningZone: TownZone
    let earlyBird: Bool
}

enum TownTraits {
    static func trait(_ id: String) -> TownTrait {
        switch id {
        case "shen":
            return TownTrait(dayZone: .seaside, eveningZone: .seaside, earlyBird: false)
        case "grok":
            return TownTrait(dayZone: .dock, eveningZone: .newtown, earlyBird: true)
        case "qwen":
            return TownTrait(dayZone: .campus, eveningZone: .plaza, earlyBird: true)
        case "gemini":
            return TownTrait(dayZone: .dock, eveningZone: .newtown, earlyBird: false)
        case "claude":
            return TownTrait(dayZone: .plaza, eveningZone: .plaza, earlyBird: false)
        case "gpt":
            return TownTrait(dayZone: .newtown, eveningZone: .dock, earlyBird: true)
        case "kimi":
            return TownTrait(dayZone: .seaside, eveningZone: .seaside, earlyBird: false)
        case "glm":
            return TownTrait(dayZone: .residential, eveningZone: .plaza, earlyBird: false)
        case "doubao":
            return TownTrait(dayZone: .newtown, eveningZone: .plaza, earlyBird: false)
        default:
            return TownTrait(dayZone: .plaza, eveningZone: .plaza, earlyBird: false)
        }
    }
}

// MARK: - 日程

struct TownBlock {
    let fromHour: Int
    let toHour: Int
    /// nil 表示在家
    let zone: TownZone?
    let activity: String
}

enum TownSchedule {
    /// 按每个角色自己的作息排一天：睡觉时一定在家，夜猫子中午才起床。
    static func blocks(for id: String, date: Date = AppClock.now, weather: TownWeather, calendar: Calendar = .current) -> [TownBlock] {
        let trait = TownTraits.trait(id)
        let rhythm = CharacterRhythmCatalog.rhythm(for: id)
        let weekday = calendar.component(.weekday, from: date)
        let weekend = weekday == 1 || weekday == 7
        let inside = weather.keepsPeopleInside

        let dayZone: TownZone? = inside ? .plaza : trait.dayZone
        let eveningZone: TownZone? = inside ? .plaza : trait.eveningZone
        let shift = rhythm.wakeHour - 7

        func slot(_ hour: Int) -> TownBlock {
            guard rhythm.isAwake(hour: hour) else {
                return TownBlock(fromHour: hour, toHour: hour + 1, zone: nil, activity: "睡觉")
            }
            // 深夜还醒着的夜猫子：小月和小谱会去 24 小时便利店坐一会儿，其余人留在屋里
            if hour >= 22 || hour < 5 {
                if rhythm.nightOwl, hour >= 23 || hour < 2 {
                    return TownBlock(fromHour: hour, toHour: hour + 1, zone: .newtown, activity: "在24小时便利店")
                }
                return TownBlock(fromHour: hour, toHour: hour + 1, zone: nil, activity: "还没睡")
            }
            let clock = (hour - shift + 24) % 24
            switch clock {
            case 7..<9:
                if rhythm.wakeHour >= 9 {
                    return TownBlock(fromHour: hour, toHour: hour + 1, zone: nil, activity: "刚起床")
                }
                if trait.earlyBird && !inside {
                    return TownBlock(fromHour: hour, toHour: hour + 1, zone: .plaza, activity: "吃早饭")
                }
                return TownBlock(fromHour: hour, toHour: hour + 1, zone: nil, activity: "赖床")
            case 9..<12:
                return TownBlock(fromHour: hour, toHour: hour + 1,
                                 zone: dayZone,
                                 activity: activity(for: dayZone, weekend: weekend, morning: true))
            case 12..<14:
                return TownBlock(fromHour: hour, toHour: hour + 1,
                                 zone: inside ? .plaza : (weekend ? .plaza : dayZone),
                                 activity: inside ? "躲雨吃饭" : "吃午饭")
            case 14..<18:
                return TownBlock(fromHour: hour, toHour: hour + 1,
                                 zone: dayZone,
                                 activity: activity(for: dayZone, weekend: weekend, morning: false))
            case 18..<21:
                return TownBlock(fromHour: hour, toHour: hour + 1,
                                 zone: eveningZone,
                                 activity: eveningActivity(for: eveningZone, weather: weather))
            default:
                return TownBlock(fromHour: hour, toHour: hour + 1, zone: nil, activity: "在家")
            }
        }

        var blocks: [TownBlock] = []
        var start = 0
        var current = slot(0)
        for hour in 1...24 {
            let next = hour < 24 ? slot(hour) : current
            if hour == 24 || next.zone != current.zone || next.activity != current.activity {
                blocks.append(TownBlock(fromHour: start, toHour: hour, zone: current.zone, activity: current.activity))
                start = hour
                current = next
            }
        }

        // 睡觉跨夜：首尾同状态就接成一段，免得零点前后断成两截
        if blocks.count > 1,
           let head = blocks.first,
           let tail = blocks.last,
           head.zone == tail.zone,
           head.activity == tail.activity {
            blocks.removeFirst()
            blocks.removeLast()
            blocks.insert(
                TownBlock(fromHour: tail.fromHour, toHour: head.toHour, zone: head.zone, activity: head.activity),
                at: 0
            )
        }
        return blocks
    }

    static func block(for id: String, at date: Date = AppClock.now, weather: TownWeather, calendar: Calendar = .current) -> TownBlock {
        let hour = calendar.component(.hour, from: date)
        let all = blocks(for: id, date: date, weather: weather, calendar: calendar)
        if let hit = all.first(where: { hour >= $0.fromHour && hour < $0.toHour }) {
            return hit
        }
        if let hit = all.first(where: { $0.fromHour > $0.toHour && (hour >= $0.fromHour || hour < $0.toHour) }) {
            return hit
        }
        return all[0]
    }

    private static func activity(for zone: TownZone?, weekend: Bool, morning: Bool) -> String {
        guard let zone else { return "在家" }
        switch zone {
        case .plaza: return morning ? "逛街" : "在广场坐着"
        case .seaside: return "看海"
        case .dock: return "在码头帮忙"
        case .residential: return "在家附近转"
        case .campus: return weekend ? "在操场" : (morning ? "上课" : "在图书馆")
        case .newtown: return "逛新城"
        }
    }

    private static func eveningActivity(for zone: TownZone?, weather: TownWeather) -> String {
        guard let zone else { return "在家" }
        if weather.keepsPeopleInside { return "在屋檐下等雨停" }
        switch zone {
        case .plaza: return "在广场散步"
        case .seaside: return "看日落"
        case .dock: return "看船"
        case .residential: return "回家路上"
        case .campus: return "在操场"
        case .newtown: return "逛夜市"
        }
    }
}

// MARK: - 事件

enum TownEventKind: String, Codable {
    case life, meet, weather, shop, milestone
}

struct TownEvent: Codable, Identifiable, Equatable {
    var id: String
    var date: Date
    var kind: TownEventKind
    var text: String
    var participants: [String] = []
}

/// 日报里的一段时间
struct TownReportGroup: Identifiable {
    let id: String
    let title: String
    let events: [TownEvent]
}

/// 一天的小镇日报
struct TownReportDay: Identifiable {
    let id: String
    let date: Date
    let events: [TownEvent]
    let revenue: Int

    /// 最近 7 天都用这个标题
    var title: String {
        let calendar = Calendar.current
        if calendar.isDateInToday(date) { return "今天" }
        if calendar.isDateInYesterday(date) { return "昨天" }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "zh_CN")
        formatter.dateFormat = "M 月 d 日"
        return formatter.string(from: date)
    }

    /// 昨夜 / 上午 / 下午 / 傍晚
    var groups: [TownReportGroup] {
        let calendar = Calendar.current
        var night: [TownEvent] = []
        var morning: [TownEvent] = []
        var afternoon: [TownEvent] = []
        var evening: [TownEvent] = []
        for event in events {
            switch calendar.component(.hour, from: event.date) {
            case 0..<6: night.append(event)
            case 6..<12: morning.append(event)
            case 12..<18: afternoon.append(event)
            default: evening.append(event)
            }
        }
        return [
            TownReportGroup(id: "night", title: "昨夜", events: night),
            TownReportGroup(id: "morning", title: "上午", events: morning),
            TownReportGroup(id: "afternoon", title: "下午", events: afternoon),
            TownReportGroup(id: "evening", title: "傍晚", events: evening)
        ].filter { !$0.events.isEmpty }
    }
}

// MARK: - 存档

struct TownResidentState: Codable {
    var zoneRaw: Int = -1
    var activity: String = "在家"
}

struct TownShopDay: Codable {
    var visitors: Int = 0
    var revenue: Int = 0
    var customerIDs: [String] = []
}

struct TownSimState: Codable {
    var version: Int = 1
    var firstDay: Date = AppClock.now
    var lastTick: Date? = nil
    var dayIndex: Int = 1
    var residents: [String: TownResidentState] = [:]
    /// "a|b" → 0…100
    var bonds: [String: Int] = [:]
    /// 最近一次见面/结算时间；久不见会慢慢变淡（旧存档没有这一项也能读）
    var bondSeen: [String: Date]? = nil
    /// "a|b" → 闹别扭那天的 dayKey；第二天再碰上就和好
    var quarrels: [String: String]? = nil
    var events: [TownEvent] = []
    var pendingRevenue: Int = 0
    var shopDays: [String: TownShopDay] = [:]
    var dayRevenue: [String: Int] = [:]
    var lifetimeVisitors: [String: Int] = [:]
    var lastReportDay: String? = nil

    var todayRevenue: Int {
        dayRevenue[TownSimEngine.dayKey(AppClock.now)] ?? 0
    }
}

enum TownSimStore {
    static let key = "town.sim.v1"

    static func load() -> TownSimState {
        guard
            let data = PetStore.defaults.data(forKey: key),
            let state = try? JSONDecoder().decode(TownSimState.self, from: data)
        else {
            return TownSimState()
        }
        return state
    }

    static func save(_ state: TownSimState) {
        if let data = try? JSONEncoder().encode(state) {
            PetStore.defaults.set(data, forKey: key)
        }
    }

    static func wipe() {
        PetStore.defaults.removeObject(forKey: key)
    }
}

// MARK: - 店

/// 小镇里一家店，喂给模拟器算客流
struct TownShopSpec {
    let plotID: String
    let name: String
    let zone: TownZone
    let income: Int
    let level: Int
}

// MARK: - 随机

/// 稳定随机：同样的种子永远得到同样的结果，重复打开不会改写历史
struct TownRandom {
    private var state: UInt64

    init(seed: String) {
        var hash: UInt64 = 0xcbf2_9ce4_8422_2325
        for byte in seed.utf8 {
            hash ^= UInt64(byte)
            hash = hash &* 0x0000_0100_0000_01b3
        }
        state = hash == 0 ? 0x9e37_79b9_7f4a_7c15 : hash
    }

    mutating func next() -> UInt64 {
        state ^= state << 13
        state ^= state >> 7
        state ^= state << 17
        return state
    }

    mutating func unit() -> Double {
        Double(next() % 10_000) / 10_000.0
    }

    mutating func chance(_ probability: Double) -> Bool {
        unit() < probability
    }

    mutating func int(_ range: ClosedRange<Int>) -> Int {
        guard range.upperBound > range.lowerBound else { return range.lowerBound }
        let span = UInt64(range.upperBound - range.lowerBound + 1)
        return range.lowerBound + Int(next() % span)
    }

    mutating func pick<T>(_ array: [T]) -> T? {
        guard !array.isEmpty else { return nil }
        return array[Int(next() % UInt64(array.count))]
    }
}

// MARK: - 模拟

enum TownSimEngine {
    static let stepMinutes = 20
    static let maxCatchUpDays = 7
    static let maxEvents = 200

    static let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.locale = Locale(identifier: "zh_CN")
        return calendar
    }()

    static func ids() -> [String] {
        CharacterCatalog.all.filter { !$0.locked }.map(\.id)
    }

    static func dayKey(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.string(from: date)
    }

    /// 朴素的“最近 7 天”列表，最新的在前
    static func recentDays(_ state: TownSimState, count: Int = 7, now: Date = AppClock.now) -> [TownReportDay] {
        var days: [TownReportDay] = []
        for offset in 0..<max(1, count) {
            guard let date = calendar.date(byAdding: .day, value: -offset, to: now) else { continue }
            let key = dayKey(date)
            let events = state.events.filter { dayKey($0.date) == key }.sorted { $0.date < $1.date }
            days.append(TownReportDay(id: key, date: date, events: events, revenue: state.dayRevenue[key] ?? 0))
        }
        return days
    }

    /// 补算离开期间的世界。返回是否有新的日报内容。
    @discardableResult
    static func catchUp(_ state: inout TownSimState, now: Date = AppClock.now, weather: TownWeather, names: [String: String], shops: [TownShopSpec] = [], birthdays: [String: String] = [:]) -> Bool {
        let residents = ids()
        guard !residents.isEmpty else { return false }

        if state.lastTick == nil {
            state.firstDay = now
            state.lastTick = now
            state.dayIndex = 1
            state.residents = snapshot(residents, at: now, weather: weather, birthdays: birthdays, names: names)
            TownSimStore.save(state)
            return false
        }

        let hadEventsBefore = state.events.count
        var cursor = state.lastTick ?? now
        if cursor >= now {
            state.lastTick = now
            state.residents = snapshot(residents, at: now, weather: weather, birthdays: birthdays, names: names)
            TownSimStore.save(state)
            return false
        }

        let earliest = now.addingTimeInterval(-Double(maxCatchUpDays) * 86_400)
        var truncated = false
        if cursor < earliest {
            cursor = earliest
            truncated = true
        }

        var currentDay = dayKey(cursor)
        var dayEventCount = 0
        var dayMeetCount = 0
        var guardCount = 0
        let startedAt = cursor
        let step = TimeInterval(stepMinutes * 60)

        while cursor < now && guardCount < 600 {
            guardCount += 1
            // 最后一格不要落到未来
            cursor = min(cursor.addingTimeInterval(step), now)
            let key = dayKey(cursor)

            if key != currentDay {
                settle(day: currentDay, at: cursor, state: &state, shops: shops)
                currentDay = key
                dayEventCount = 0
                dayMeetCount = 0
                append(&state, kind: .weather, at: cursor,
                       text: weatherLine(weather, at: cursor, residents: residents, names: names),
                       participants: [])
                dayEventCount += 1
                appendDayMarkers(&state, at: cursor, birthdays: birthdays, names: names)
            }

            simulateBucket(&state, at: cursor, weather: weather, residents: residents,
                           names: names, shops: shops, birthdays: birthdays,
                           dayEventCount: &dayEventCount, dayMeetCount: &dayMeetCount)
        }

        if truncated {
            append(&state, kind: .milestone, at: now,
                   text: "你离开了一阵子，小镇还是照常过日子", participants: [])
        } else if now.timeIntervalSince(startedAt) > 7_200 {
            // 出门一趟回来，总不能一条记录都没有
            let today = dayKey(now)
            if !state.events.contains(where: { dayKey($0.date) == today }) {
                append(&state, kind: .weather, at: now,
                       text: "这几个小时镇上安安静静的，只有海风一直吹", participants: [])
            }
        }

        state.lastTick = now
        state.dayIndex = dayIndex(from: state.firstDay, to: now)
        state.residents = snapshot(residents, at: now, weather: weather, birthdays: birthdays, names: names)
        state.events = Array(state.events.suffix(maxEvents))
        TownSimStore.save(state)
        return state.events.count > hadEventsBefore
    }

    // MARK: 日子里的节点

    private static func appendDayMarkers(_ state: inout TownSimState, at date: Date,
                                         birthdays: [String: String], names: [String: String]) {
        let dayNo = dayIndex(from: state.firstDay, to: date)
        if let line = milestoneLine(dayNo) {
            append(&state, kind: .milestone, at: date, text: line, participants: [])
        }

        guard !birthdays.isEmpty else { return }
        let parts = calendar.dateComponents([.month, .day], from: date)
        for (id, birthday) in birthdays {
            guard let (month, day) = parseBirthday(birthday),
                  month == parts.month, day == parts.day else { continue }
            append(&state, kind: .milestone, at: date,
                   text: "今天是\(names[id] ?? "有人")的生日，傍晚大家会去她家坐一会儿",
                   participants: [id])
        }
    }

    private static func milestoneLine(_ day: Int) -> String? {
        switch day {
        case 7: return "你搬来第 7 天，小镇在广场办了个小集市"
        case 30: return "你搬来第 30 天，晚上海边放了烟花"
        case 100: return "你搬来第 100 天，大家在广场拍了张合影"
        default: return nil
        }
    }

    private static func parseBirthday(_ text: String) -> (Int, Int)? {
        let parts = text.replacingOccurrences(of: " ", with: "")
            .split(whereSeparator: { $0 == "月" || $0 == "日" })
        guard parts.count >= 2, let month = Int(parts[0]), let day = Int(parts[1]) else { return nil }
        return (month, day)
    }

    /// 生日傍晚 18–21 点，寿星是谁；其它时间返回 nil
    static func birthdayHost(at date: Date, birthdays: [String: String]) -> String? {
        guard !birthdays.isEmpty else { return nil }
        let hour = calendar.component(.hour, from: date)
        guard hour >= 18, hour < 21 else { return nil }
        let parts = calendar.dateComponents([.month, .day], from: date)
        for (id, birthday) in birthdays {
            guard let (month, day) = parseBirthday(birthday),
                  month == parts.month, day == parts.day else { continue }
            return id
        }
        return nil
    }

    /// 日程加一层生日覆盖：傍晚大家都去寿星家
    static func scheduledBlock(for id: String, at date: Date, weather: TownWeather,
                               birthdays: [String: String] = [:], names: [String: String] = [:]) -> TownBlock {
        let base = TownSchedule.block(for: id, at: date, weather: weather, calendar: calendar)
        guard let host = birthdayHost(at: date, birthdays: birthdays) else { return base }
        // 已经睡着的人不硬拉起来
        guard base.zone != nil else { return base }
        if id == host {
            return TownBlock(fromHour: base.fromHour, toHour: base.toHour,
                             zone: .residential, activity: "在家等大家")
        }
        return TownBlock(fromHour: base.fromHour, toHour: base.toHour,
                         zone: .residential, activity: "去给\(names[host] ?? "她")过生日")
    }

    // MARK: 单格推进

    private static func simulateBucket(_ state: inout TownSimState, at date: Date, weather: TownWeather,
                                       residents: [String], names: [String: String], shops: [TownShopSpec],
                                       birthdays: [String: String],
                                       dayEventCount: inout Int, dayMeetCount: inout Int) {
        var byZone: [TownZone: [String]] = [:]
        var entered: [TownZone: [String]] = [:]

        for id in residents {
            let block = scheduledBlock(for: id, at: date, weather: weather,
                                       birthdays: birthdays, names: names)
            let previousZone = state.residents[id]?.zoneRaw ?? -1
            var resident = state.residents[id] ?? TownResidentState()
            resident.zoneRaw = block.zone?.rawValue ?? -1
            resident.activity = block.zone == nil ? "在家" : block.activity
            state.residents[id] = resident
            if let zone = block.zone {
                byZone[zone, default: []].append(id)
                // 从别的区域走进来才算一次到店，一直待着不重复计
                if previousZone != zone.rawValue {
                    entered[zone, default: []].append(id)
                }
            }
        }

        // 生日傍晚第一次进入 18 点：记一条“大家真的去了”
        if let host = birthdayHost(at: date, birthdays: birthdays),
           calendar.component(.hour, from: date) == 18 {
            let name = names[host] ?? "有人"
            let today = dayKey(date)
            let alreadyLogged = state.events.contains {
                dayKey($0.date) == today && $0.text.contains("去\(name)家")
            }
            if !alreadyLogged {
                append(&state, kind: .milestone, at: date,
                       text: "傍晚，大家陆续去了\(name)家，屋里的灯一直亮着",
                       participants: [host] + residents.filter { $0 != host })
                dayEventCount += 1
            }
        }

        // 相遇：同一块区域的人有机会凑到一起
        for (zone, people) in byZone where people.count >= 2 {
            guard people.count >= 2 else { continue }
            for i in 0..<(people.count - 1) {
                for j in (i + 1)..<people.count {
                    var random = TownRandom(seed: "\(dayKey(date))-\(zone.rawValue)-\(people[i])-\(people[j])-\(hourBucket(date))")
                    guard random.chance(0.12) else { continue }
                    let a = names[people[i]] ?? "有人"
                    let b = names[people[j]] ?? "有人"
                    let key = bondKey(people[i], people[j])
                    let current = state.bonds[key] ?? 0
                    let today = dayKey(date)

                    // 昨天闹过别扭，今天再碰上就顺台阶和好
                    if let quarrels = state.quarrels, let quarrelDay = quarrels[key], quarrelDay != today {
                        var next = state.quarrels ?? [:]
                        next.removeValue(forKey: key)
                        state.quarrels = next
                        bumpBond(&state, people[i], people[j], by: 3, at: date)
                        if dayEventCount < 6 {
                            append(&state, kind: .meet, at: date,
                                   text: "\(a)给\(b)递了杯热茶，两个人又像以前一样了",
                                   participants: [people[i], people[j]])
                            dayMeetCount += 1
                            dayEventCount += 1
                        }
                        continue
                    }
                    if let quarrels = state.quarrels, quarrels[key] == today { continue }

                    // 关系已经很淡的人，偶尔会为点小事别扭一下
                    if current > 0, current <= 20, random.chance(0.22), dayEventCount < 6 {
                        var next = state.quarrels ?? [:]
                        next[key] = today
                        state.quarrels = next
                        append(&state, kind: .meet, at: date,
                               text: "\(a)和\(b)在\(zone.name)碰上，话不投机，各自走开了",
                               participants: [people[i], people[j]])
                        dayMeetCount += 1
                        dayEventCount += 1
                        continue
                    }

                    bumpBond(&state, people[i], people[j], by: 1, at: date)
                    if dayMeetCount < 2, dayEventCount < 6, random.chance(0.5) {
                        append(&state, kind: .meet, at: date,
                               text: "\(a)和\(b)在\(zone.name)碰上了，站着聊了一会儿",
                               participants: [people[i], people[j]])
                        dayMeetCount += 1
                        dayEventCount += 1
                    }
                }
            }
        }

        // 店铺客流：只算新走进这块区域的人
        for shop in shops {
            guard let people = entered[shop.zone], !people.isEmpty else { continue }
            var day = state.shopDays[shop.plotID] ?? TownShopDay()
            let add = people.count
            day.visitors += add
            day.revenue += add * shop.income * shop.level
            for id in people where !day.customerIDs.contains(id) {
                day.customerIDs.append(id)
            }
            state.shopDays[shop.plotID] = day
        }

        // 时不时记一条生活流水：每格 12% 概率，一天最多六条
        var random = TownRandom(seed: "\(dayKey(date))-life-\(hourBucket(date))")
        if dayEventCount < 6, random.chance(0.12), let id = random.pick(residents),
           let zoneRaw = state.residents[id]?.zoneRaw, zoneRaw >= 0,
           let zone = TownZone(rawValue: zoneRaw) {
            let name = names[id] ?? "有人"
            let activity = state.residents[id]?.activity ?? "待着"
            append(&state, kind: .life, at: date,
                   text: lifeLine(name: name, zone: zone, activity: activity, hour: calendar.component(.hour, from: date)),
                   participants: [id])
            dayEventCount += 1
        }
    }

    private static func lifeLine(name: String, zone: TownZone, activity: String, hour: Int) -> String {
        let period: String
        switch hour {
        case 5..<11: period = "早上"
        case 11..<14: period = "中午"
        case 14..<18: period = "下午"
        default: period = "傍晚"
        }
        switch (zone, hour) {
        case (.seaside, 0..<11):
            return "\(period)，\(name)一个人在\(zone.name)走了很久，鞋边都湿了"
        case (.seaside, _):
            return "\(period)的\(zone.name)风不大，\(name)在那儿\(activity)"
        case (.campus, _):
            return "\(period)，\(name)在\(zone.name)\(activity)，一直到天色暗下来"
        case (.plaza, _):
            return "路过\(zone.name)的时候，看见\(name)在\(activity)"
        case (.dock, _):
            return "\(name)\(period)在\(zone.name)\(activity)，手上沾了点咸味"
        case (.newtown, _):
            return "\(period)的\(zone.name)人不多，\(name)在\(activity)"
        case (.residential, _):
            return "\(name)\(period)在\(zone.name)\(activity)，顺手给门口的花浇了水"
        }
    }

    // MARK: 结算

    private static func settle(day: String, at date: Date, state: inout TownSimState, shops: [TownShopSpec]) {
        decayBonds(&state, at: date)
        var totalVisitors = 0
        var totalRevenue = 0
        for shop in shops {
            guard let dayState = state.shopDays[shop.plotID], dayState.visitors > 0 else { continue }
            totalVisitors += dayState.visitors
            totalRevenue += dayState.revenue
            state.lifetimeVisitors[shop.plotID, default: 0] += dayState.visitors
            state.shopDays[shop.plotID] = TownShopDay()
        }
        state.pendingRevenue += totalRevenue
        if totalRevenue > 0 {
            state.dayRevenue[day] = totalRevenue
            append(&state, kind: .shop, at: date,
                   text: "昨天店里来了 \(totalVisitors) 位客人，营业额 \(totalRevenue) 金币",
                   participants: [])
        }
    }

    // MARK: 小工具

    private static func snapshot(_ residents: [String], at date: Date, weather: TownWeather,
                                 birthdays: [String: String] = [:], names: [String: String] = [:]) -> [String: TownResidentState] {
        var result: [String: TownResidentState] = [:]
        for id in residents {
            let block = scheduledBlock(for: id, at: date, weather: weather,
                                       birthdays: birthdays, names: names)
            result[id] = TownResidentState(zoneRaw: block.zone?.rawValue ?? -1,
                                           activity: block.zone == nil ? "在家" : block.activity)
        }
        return result
    }

    private static func dayIndex(from start: Date, to now: Date) -> Int {
        let from = calendar.startOfDay(for: start)
        let to = calendar.startOfDay(for: now)
        let days = calendar.dateComponents([.day], from: from, to: to).day ?? 0
        return max(1, days + 1)
    }

    private static func hourBucket(_ date: Date) -> Int {
        calendar.component(.hour, from: date) * 3 + calendar.component(.minute, from: date) / stepMinutes
    }

    private static func bondKey(_ a: String, _ b: String) -> String {
        [a, b].sorted().joined(separator: "|")
    }

    private static func bumpBond(_ state: inout TownSimState, _ a: String, _ b: String, by amount: Int, at date: Date) {
        let key = bondKey(a, b)
        let current = state.bonds[key] ?? 0
        state.bonds[key] = min(100, current + amount)
        var seen = state.bondSeen ?? [:]
        seen[key] = date
        state.bondSeen = seen
    }

    /// 三天以上没见面就慢慢变淡；一次最多掉 3 点
    private static func decayBonds(_ state: inout TownSimState, at date: Date) {
        guard !state.bonds.isEmpty else { return }
        var seen = state.bondSeen ?? [:]
        for (key, score) in Array(state.bonds) {
            guard score > 0 else { continue }
            guard let last = seen[key] else {
                seen[key] = date
                continue
            }
            let days = Int(date.timeIntervalSince(last) / 86_400)
            guard days >= 3 else { continue }
            let next = max(0, score - min(3, days - 2))
            if next == 0 {
                state.bonds.removeValue(forKey: key)
                seen.removeValue(forKey: key)
            } else {
                state.bonds[key] = next
                seen[key] = date
            }
        }
        state.bondSeen = seen
    }

    static func bond(_ state: TownSimState, _ a: String, _ b: String) -> Int {
        state.bonds[bondKey(a, b)] ?? 0
    }

    private static func append(_ state: inout TownSimState, kind: TownEventKind, at date: Date, text: String, participants: [String]) {
        guard !text.isEmpty else { return }
        let id = "\(dayKey(date))-\(kind.rawValue)-\(Int(date.timeIntervalSince1970))-\(state.events.count)"
        state.events.append(TownEvent(id: id, date: date, kind: kind, text: text, participants: participants))
        if state.events.count > maxEvents {
            state.events = Array(state.events.suffix(maxEvents))
        }
    }

    private static func weatherLine(_ weather: TownWeather, at date: Date, residents: [String], names: [String: String]) -> String {
        var random = TownRandom(seed: "\(dayKey(date))-weather")
        switch weather {
        case .rain:
            return "一早就下雨，街上没什么人，都躲在屋檐底下"
        case .snow:
            return "下雪了，屋顶白了一层，大家出门都缩着脖子"
        case .sunny:
            if let id = random.pick(residents), let name = names[id] {
                return "太阳很好，\(name)一早就出门了"
            }
            return "太阳很好，海面亮得晃眼"
        case .cloudy:
            return "天有点阴，风里带着海腥味"
        }
    }
}

// MARK: - 日报文案

enum TownReportVoice {
    /// 给日报卡片写一句总述
    static func summary(_ day: TownReportDay) -> String {
        if day.events.isEmpty {
            return "这一天安安静静的，没什么特别的事"
        }
        let meets = day.events.filter { $0.kind == .meet }.count
        let lives = day.events.filter { $0.kind == .life }.count
        var parts: [String] = []
        if lives > 0 { parts.append("\(lives) 件小事") }
        if meets > 0 { parts.append("\(meets) 次碰面") }
        if day.revenue > 0 { parts.append("店里进账 \(day.revenue) 金币") }
        if parts.isEmpty { return "这一天安安静静的" }
        return "这一天有 " + parts.joined(separator: "、")
    }
}
