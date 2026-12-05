import SwiftUI
import UIKit
import Combine

// MARK: - 店铺

enum TownShop: String, Codable, CaseIterable, Identifiable {
    case grocery, cafe, flower, bookstore, bakery, arcade

    var id: String { rawValue }

    var name: String {
        switch self {
        case .grocery: return "便利店"
        case .cafe: return "咖啡店"
        case .flower: return "花店"
        case .bookstore: return "书店"
        case .bakery: return "面包房"
        case .arcade: return "游戏厅"
        }
    }

    var emoji: String {
        switch self {
        case .grocery: return "🏪"
        case .cafe: return "☕️"
        case .flower: return "💐"
        case .bookstore: return "📚"
        case .bakery: return "🥐"
        case .arcade: return "🕹️"
        }
    }

    var cost: Int {
        switch self {
        case .grocery: return 60
        case .cafe: return 100
        case .flower: return 70
        case .bookstore: return 90
        case .bakery: return 80
        case .arcade: return 120
        }
    }

    var income: Int {
        switch self {
        case .grocery: return 8
        case .cafe: return 14
        case .flower: return 10
        case .bookstore: return 12
        case .bakery: return 11
        case .arcade: return 18
        }
    }

    /// 每位客人带来的营业额
    var guestPrice: Int { income }

    /// 累计接待 30 / 80 位客人升到 2 / 3 级
    func level(forLifetime lifetime: Int) -> Int {
        if lifetime >= 80 { return 3 }
        if lifetime >= 30 { return 2 }
        return 1
    }

    var levelName: String {
        switch self {
        case .grocery: return "街角小店"
        case .cafe: return "海边咖啡馆"
        case .flower: return "花坊"
        case .bookstore: return "旧书店"
        case .bakery: return "面包房"
        case .arcade: return "游戏厅"
        }
    }

    var blurb: String {
        switch self {
        case .grocery: return "居民买水买零食，细水长流"
        case .cafe: return "海边歇脚的人最多，慢慢赚"
        case .flower: return "路过的人带一支花回家"
        case .bookstore: return "旧书和明信片都很好卖"
        case .bakery: return "早上出炉，香味飘一条街"
        case .arcade: return "小孩和大人都爱来两局"
        }
    }
}

// MARK: - 地块

struct TownPlot: Codable, Identifiable {
    var id: String
    var title: String
    var area: String
    var x: Double
    var y: Double
    var price: Int
    var owned: Bool = false
    var shop: TownShop? = nil
    var lastCollect: Date? = nil

    var collectInterval: TimeInterval { 4 * 3600 }
}

enum TownPlotCatalog {
    /// 海湾小镇的地块也走 JSON；读不到时用旧表兜底。
    static let defaults: [TownPlot] = {
        if let doc = TownMapStore.bay {
            return doc.plots.map {
                TownPlot(id: $0.id, title: $0.title, area: $0.area,
                         x: $0.x, y: $0.y, price: $0.price)
            }
        }
        return [
            TownPlot(id: "plot_north", title: "北山梯田", area: "北山脊·梯田边", x: 0.085, y: 0.225, price: 40),
            TownPlot(id: "plot_west", title: "西山脚下", area: "住宅区·西坡", x: 0.080, y: 0.640, price: 50),
            TownPlot(id: "plot_south", title: "南山坡地", area: "南山脊·林间", x: 0.500, y: 0.690, price: 60),
            TownPlot(id: "plot_campus", title: "大学城旁", area: "大学城·操场东", x: 0.400, y: 0.840, price: 70),
            TownPlot(id: "plot_newtown", title: "新城工地", area: "海滨新城·路口", x: 0.660, y: 0.920, price: 80),
            TownPlot(id: "plot_beach", title: "沙滩边", area: "滨海区·沙滩入口", x: 0.400, y: 0.530, price: 90)
        ]
    }()
}

enum TownPlotStore {
    static let legacyKey = "town.plots.v1"

    static func key(for regionID: String) -> String {
        regionID == WorldCatalog.bayTownID ? legacyKey : "town.plots.\(regionID)"
    }

    static func load(key: String, defaults: [TownPlot]) -> [TownPlot] {
        guard let data = UserDefaults.standard.data(forKey: key),
              let saved = try? JSONDecoder().decode([TownPlot].self, from: data) else {
            return defaults
        }
        var merged = saved
        for item in defaults where !merged.contains(where: { $0.id == item.id }) {
            merged.append(item)
        }
        return merged
    }

    static func load() -> [TownPlot] {
        load(key: legacyKey, defaults: TownPlotCatalog.defaults)
    }

    static func loadAll() -> [TownPlot] {
        TownBlueprintCatalog.all.flatMap { blueprint in
            load(key: blueprint.plotStoreKey, defaults: blueprint.plots)
        }
    }

    static func save(_ plots: [TownPlot], key: String = legacyKey) {
        guard let data = try? JSONEncoder().encode(plots) else { return }
        UserDefaults.standard.set(data, forKey: key)
    }
}

// MARK: - 居民

struct MapResident: Identifiable {
    let id: String
    var x: Double
    var y: Double
    var facing: Int = 1
    var moving: Bool = false
    var duration: Double = 2.4
    var bubble: String? = nil
    var activity: String = "发呆"
    var atHome: Bool = false
    let seed: Double
}

// MARK: - 地图模型

@MainActor
final class TownMapModel: ObservableObject {
    @Published var plots: [TownPlot] = TownPlotStore.load()
    @Published var residents: [MapResident] = []
    @Published var news = "海湾小镇的一天开始了"
    @Published var aiEnabled = false
    @Published var isThinking = false
    @Published var reportDay: TownReportDay? = nil
    @Published var showReport = false

    private(set) var blueprint: TownBlueprint = TownBlueprintCatalog.bayTown
    private var names: [String: String] = [:]
    private var birthdays: [String: String] = [:]
    private var weatherText = "晴"
    private var isVisiting = false
    private var weather: TownWeather = .cloudy
    @Published private(set) var sim: TownSimState = TownSimStore.load()
    private var loop: Task<Void, Never>?
    private var aiLoop: Task<Void, Never>?
    private var aiFailures = 0

    /// 当前镇街的活动圈（相对地图坐标）
    private var zones: [CGRect] { blueprint.zones }
    private var zoneNames: [String] { blueprint.zoneNames }

    /// 日程按区域序号落到当前镇街的活动圈；十五个镇街都是六块，编号对得上
    private func zoneRect(_ zone: TownZone) -> CGRect {
        zones.indices.contains(zone.rawValue) ? zones[zone.rawValue] : zone.rect
    }

    /// 居民家的位置：海湾小镇用镇上的门牌，其他镇街暂时没有家
    private func homePoint(of id: String) -> CGPoint? {
        if let pin = blueprint.homePins.first(where: { $0.id == id }) {
            return CGPoint(x: pin.x, y: pin.y)
        }
        return blueprint.isBay ? TownHomes.home(of: id) : nil
    }

    /// 切到另一个镇街时，换底图、换地块存档、清空旧居民。
    func configure(_ next: TownBlueprint) {
        guard blueprint.regionID != next.regionID else { return }
        stop()
        blueprint = next
        plots = TownPlotStore.load(key: next.plotStoreKey, defaults: next.plots)
        residents = []
        news = "\(next.name)的一天开始了"
        aiEnabled = false
        aiFailures = 0
    }

    var builtCount: Int { plots.filter { $0.shop != nil }.count }

    func placeName(x: Double, y: Double) -> String {
        if blueprint.isBay, let hit = AddressBook.nearestSpot(x: x, y: y) {
            return "\(hit.road.name) \(hit.spot.number) 号"
        }
        var best = 0
        var bestDistance = Double.greatestFiniteMagnitude
        for (index, zone) in zones.enumerated() {
            let distance = hypot(Double(zone.midX) - x, Double(zone.midY) - y)
            if distance < bestDistance {
                bestDistance = distance
                best = index
            }
        }
        return zoneNames[min(best, zoneNames.count - 1)]
    }

    func statusText(_ id: String) -> String {
        if let live = LivePresence.activityText(for: id, in: blueprint.regionID) {
            return live
        }
        guard let resident = residents.first(where: { $0.id == id }) else { return "在\(blueprint.name)" }
        if blueprint.isBay, let plan = DayPlanner.stop(for: id, at: AppClock.now) {
            if resident.atHome { return "在家 · \(resident.activity)" }
            return "\(plan.road.name) \(plan.spot.number) 号 · \(resident.activity)"
        }
        if resident.atHome { return resident.activity }
        return "\(placeName(x: resident.x, y: resident.y)) · \(resident.activity)"
    }

    func plot(_ id: String) -> TownPlot? {
        plots.first(where: { $0.id == id })
    }

    /// 界面上的名字：优先用用户改过的昵称
    func displayName(_ id: String) -> String {
        names[id] ?? CharacterCatalog.profile(id)?.name ?? id
    }

    // MARK: 生命周期

    func start(ids: [String], names: [String: String], weather: String, visitors: Bool = false) {
        self.names = names
        weatherText = weather
        isVisiting = visitors
        self.weather = TownWeather.from(emoji: weather)

        sim = TownSimStore.load()
        let firstOpen = sim.lastTick == nil
        var simNames = names
        for id in TownSimEngine.ids() where simNames[id] == nil {
            simNames[id] = CharacterCatalog.profile(id)?.name ?? id
        }
        let shops = shopSpecs()
        birthdays = Dictionary(uniqueKeysWithValues: CharacterCatalog.all.map {
            ($0.id, DossierCatalog.dossier($0.id).birthday)
        })
        TownSimEngine.catchUp(&sim, weather: self.weather, names: simNames, shops: shops, birthdays: birthdays)
        if firstOpen {
            sim.lastReportDay = TownSimEngine.dayKey(AppClock.now)
            TownSimStore.save(sim)
        }
        syncResidents(ids: ids)
        if blueprint.isBay {
            news = sim.events.last?.text ?? "\(blueprint.name)的一天开始了"
        } else {
            news = "\(blueprint.name)的日常，街上偶尔有人经过"
        }
        if blueprint.isBay, !residents.isEmpty {
            let hour = Calendar.current.component(.hour, from: AppClock.now)
            let lateOut = CharacterCatalog.all
                .filter { CharacterRhythmCatalog.isLateOuting($0.id, at: AppClock.now) }
                .map { names[$0.id] ?? $0.name }
            let awakeNames = CharacterCatalog.all
                .filter { CharacterDay.isAwake($0.id, at: AppClock.now) }
                .map { names[$0.id] ?? $0.name }
            if hour >= 22 || hour < 5 {
                if !lateOut.isEmpty {
                    news = "夜深了，\(lateOut.prefix(2).joined(separator: "和"))还在新港便利店，店里的灯亮着"
                } else if !awakeNames.isEmpty {
                    news = "夜深了，\(awakeNames.prefix(2).joined(separator: "和"))屋里还亮着灯"
                } else {
                    news = "夜深了，大家都回家了，镇上只剩路灯亮着"
                }
            } else if residents.allSatisfy({ $0.atHome }) {
                if hour < 8 {
                    news = "天刚亮，镇上还没什么人，海面上一层薄雾"
                } else {
                    news = "这个点大家都待在家里，窗户透出一点光"
                }
            }
        }
        prepareReport()

        loop?.cancel()
        loop = Task { @MainActor [weak self] in
            while !Task.isCancelled {
                let wait = UInt64(Double.random(in: 2.6...4.6) * 1_000_000_000)
                try? await Task.sleep(nanoseconds: wait)
                guard !Task.isCancelled else { return }
                await self?.step()
            }
        }

        if LLMConfigStore.shared.isReady {
            aiEnabled = true
            startAI()
        }
    }

    /// 她正在这个镇街参加动态里的活动，就把人放到活动地点。
    private func socialEvent(for id: String) -> SocialEvent? {
        LivePresence.activeEvent(for: id, in: blueprint.regionID)
    }

    private func socialPoint(for id: String) -> CGPoint? {
        guard let event = socialEvent(for: id),
              let facility = TownFacilityCatalog.facilities(for: blueprint.regionID)
                .first(where: { $0.name == event.place }) else { return nil }
        // 两个人可能落在同一家店，错开一点，别叠成一个头像。
        let hash = id.unicodeScalars.reduce(0) { $0 &+ Int($1.value) }
        let dx = Double(hash % 5 - 2) * 0.009
        let dy = Double((hash / 5) % 3 - 1) * 0.007
        return CGPoint(x: facility.x + dx, y: facility.y + dy)
    }

    /// 现在的日程；生日傍晚会覆盖成“去寿星家”
    private func scheduledBlock(for id: String, at date: Date = AppClock.now) -> TownBlock {
        TownSimEngine.scheduledBlock(for: id, at: date, weather: weather,
                                     birthdays: birthdays, names: names)
    }

    private var currentBirthdayHost: String? {
        TownSimEngine.birthdayHost(at: AppClock.now, birthdays: birthdays)
    }

    /// 生日傍晚把大家放到寿星家门口，稍微错开一点
    private func birthdaySpot(for id: String) -> CGPoint? {
        guard let host = currentBirthdayHost, let home = homePoint(of: host) else { return nil }
        let hash = id.unicodeScalars.reduce(0) { $0 &+ Int($1.value) }
        let dx = Double(hash % 5 - 2) * 0.014
        let dy = Double((hash / 5) % 3 - 1) * 0.011
        return CGPoint(x: home.x + dx, y: home.y + dy)
    }

    /// 生日傍晚寿星家的位置；没有生日就返回 nil
    func birthdayHomePoint() -> CGPoint? {
        guard let host = currentBirthdayHost, let home = homePoint(of: host) else { return nil }
        return home
    }

    /// 按现在的日程把居民摆到该在的地方；在家的人先显示在家里
    private func syncResidents(ids: [String]) {
        let existing = Dictionary(uniqueKeysWithValues: residents.map { ($0.id, $0) })
        residents = ids.enumerated().map { index, id in
            let block = scheduledBlock(for: id)
            let seed = existing[id]?.seed ?? (Double.random(in: 0...100) + Double(index) * 13)
            let live = socialEvent(for: id)
            let liveActivity = live.map { "\($0.kind.title) · \($0.place)" }

            if block.zone != nil, let gathering = birthdaySpot(for: id) {
                if var resident = existing[id] {
                    resident.x = Double(gathering.x)
                    resident.y = Double(gathering.y)
                    resident.atHome = false
                    resident.activity = block.activity
                    resident.bubble = id == currentBirthdayHost ? "🎂" : "🎁"
                    return resident
                }
                return MapResident(id: id, x: Double(gathering.x), y: Double(gathering.y),
                                   facing: gathering.x > 0.5 ? -1 : 1,
                                   bubble: id == currentBirthdayHost ? "🎂" : "🎁",
                                   activity: block.activity, atHome: false, seed: seed)
            }

            if var resident = existing[id] {
                if let liveActivity {
                    resident.activity = liveActivity
                    resident.bubble = live?.kind.emoji
                    if let point = socialPoint(for: id) {
                        resident.atHome = false
                        resident.x = Double(point.x)
                        resident.y = Double(point.y)
                    } else if let home = homePoint(of: id) {
                        resident.atHome = true
                        resident.x = Double(home.x)
                        resident.y = Double(home.y)
                    } else {
                        resident.atHome = false
                    }
                } else {
                    resident.activity = block.zone == nil && homePoint(of: id) == nil ? "在住处" : block.activity
                    resident.atHome = block.zone == nil && homePoint(of: id) != nil
                    if block.zone == nil {
                        let base = zones.first ?? TownZone.plaza.rect
                        let spot = homePoint(of: id) ?? CGPoint(x: base.midX, y: base.midY)
                        resident.x = Double(spot.x)
                        resident.y = Double(spot.y)
                    }
                }
                return resident
            }

            if let point = socialPoint(for: id), let liveActivity {
                return MapResident(id: id, x: Double(point.x), y: Double(point.y),
                                   facing: point.x > 0.5 ? -1 : 1,
                                   bubble: live?.kind.emoji,
                                   activity: liveActivity, atHome: false, seed: seed)
            }
            if let zone = block.zone {
                let spot = pickPoint(in: zoneRect(zone), avoiding: nil, seed: Double(index))
                return MapResident(id: id, x: Double(spot.x), y: Double(spot.y),
                                   facing: spot.x > 0.5 ? -1 : 1,
                                   activity: liveActivity ?? block.activity, atHome: false, seed: seed)
            }
            if let home = homePoint(of: id) {
                return MapResident(id: id, x: Double(home.x), y: Double(home.y),
                                   facing: 1, activity: liveActivity ?? block.activity,
                                   atHome: liveActivity == nil, seed: seed)
            }
            let base = zones.first ?? TownZone.plaza.rect
            let spot = pickPoint(in: base, avoiding: nil, seed: Double(index))
            return MapResident(id: id, x: Double(spot.x), y: Double(spot.y),
                               facing: 1, activity: liveActivity ?? "在住处",
                               atHome: false, seed: seed)
        }
    }

    private func prepareReport() {
        let today = TownSimEngine.dayKey(AppClock.now)
        let day = TownSimEngine.recentDays(sim, count: 1).first
        reportDay = day
        // 日报说的是海湾小镇的事，去别的镇街不弹
        showReport = blueprint.isBay && sim.lastReportDay != today && !(day?.events.isEmpty ?? true)
    }

    func markReportSeen() {
        sim.lastReportDay = TownSimEngine.dayKey(AppClock.now)
        TownSimStore.save(sim)
        showReport = false
    }

    /// 手动打开日报前，把最新的一份取出来
    func refreshReportDay() {
        reportDay = TownSimEngine.recentDays(sim, count: 1).first
    }

    /// 昨天及更早的日报，手机壳里回看用
    func recentReports(count: Int = 7) -> [TownReportDay] {
        TownSimEngine.recentDays(sim, count: count)
    }

    /// 你搬来第几天
    var dayIndex: Int { sim.dayIndex }

    func stop() {
        loop?.cancel()
        loop = nil
        aiLoop?.cancel()
        aiLoop = nil
    }

    func setAI(_ on: Bool) {
        aiEnabled = on && LLMConfigStore.shared.isReady
        aiFailures = 0
        if aiEnabled {
            startAI()
        } else {
            aiLoop?.cancel()
            aiLoop = nil
        }
    }

    // MARK: 地块操作

    func markOwned(_ id: String) {
        guard let index = plots.firstIndex(where: { $0.id == id }) else { return }
        plots[index].owned = true
        TownPlotStore.save(plots, key: blueprint.plotStoreKey)
    }

    func build(_ id: String, shop: TownShop) {
        guard let index = plots.firstIndex(where: { $0.id == id }) else { return }
        plots[index].owned = true
        plots[index].shop = shop
        plots[index].lastCollect = nil
        TownPlotStore.save(plots, key: blueprint.plotStoreKey)
    }

    // MARK: 店铺

    /// 店铺落在哪块活动圈：按地块坐标找最近的圈子
    func shopZoneIndex(_ plotID: String) -> Int {
        guard let plot = plot(plotID) else { return 0 }
        return zoneIndex(x: plot.x, y: plot.y)
    }

    private func zoneIndex(x: Double, y: Double) -> Int {
        var best = 0
        var bestDistance = Double.greatestFiniteMagnitude
        for (index, zone) in zones.enumerated() {
            let distance = hypot(Double(zone.midX) - x, Double(zone.midY) - y)
            if distance < bestDistance {
                bestDistance = distance
                best = index
            }
        }
        return best
    }

    func shopLevel(_ plotID: String) -> Int {
        guard let shop = plot(plotID)?.shop else { return 1 }
        return shop.level(forLifetime: sim.lifetimeVisitors[plotID] ?? 0)
    }

    func shopLifetimeVisitors(_ plotID: String) -> Int {
        sim.lifetimeVisitors[plotID] ?? 0
    }

    func shopVisitorsToday(_ plotID: String) -> Int {
        sim.shopDays[plotID]?.visitors ?? 0
    }

    /// 今天走进过这家店的人（按到店先后，已去重）
    func shopCustomersToday(_ plotID: String) -> [String] {
        sim.shopDays[plotID]?.customerIDs ?? []
    }

    func shopRevenueToday(_ plotID: String) -> Int {
        sim.shopDays[plotID]?.revenue ?? 0
    }

    /// 此刻正待在店所在区域的人
    func shopVisitorsNow(_ plotID: String) -> [String] {
        guard plot(plotID)?.shop != nil else { return [] }
        let target = shopZoneIndex(plotID)
        return residents.filter { resident in
            guard !resident.atHome else { return false }
            return zoneIndex(x: resident.x, y: resident.y) == target
        }.map(\.id)
    }

    var pendingRevenue: Int { sim.pendingRevenue }

    /// 把日报里攒着的营业额一次收进钱包
    func collectPendingRevenue() -> Int {
        let amount = sim.pendingRevenue
        guard amount > 0 else { return 0 }
        sim.pendingRevenue = 0
        TownSimStore.save(sim)
        return amount
    }

    private func shopSpecs() -> [TownShopSpec] {
        plots.compactMap { plot in
            guard let shop = plot.shop else { return nil }
            let index = zoneIndex(x: plot.x, y: plot.y)
            let zone = TownZone(rawValue: index) ?? .plaza
            return TownShopSpec(plotID: plot.id,
                                name: shop.name,
                                zone: zone,
                                income: shop.income,
                                level: shopLevel(plot.id))
        }
    }

    // MARK: 居民行为

    private func pickPoint(in zone: CGRect, avoiding index: Int?, seed: Double) -> CGPoint {
        for _ in 0..<24 {
            let x = Double.random(in: Double(zone.minX + 0.01)...Double(zone.maxX - 0.01))
            let y = Double.random(in: Double(zone.minY + 0.008)...Double(zone.maxY - 0.008))
            let clear = residents.enumerated().allSatisfy { pair in
                if pair.offset == index { return true }
                return hypot(pair.element.x - x, pair.element.y - y) > 0.075
            }
            if clear { return CGPoint(x: x, y: y) }
        }
        return CGPoint(x: zone.midX + Double(seed).truncatingRemainder(dividingBy: 0.02),
                       y: zone.midY)
    }

    private func step() async {
        let idle = residents.indices.filter { !residents[$0].moving }
        guard let index = idle.randomElement() else { return }

        let id = residents[index].id
        if let live = socialEvent(for: id) {
            // 正在赴约的人就待在活动地点，不再按普通日程乱走。
            residents[index].activity = "\(live.kind.title) · \(live.place)"
            if let point = socialPoint(for: id) {
                residents[index].atHome = false
                residents[index].x = Double(point.x)
                residents[index].y = Double(point.y)
                residents[index].bubble = live.kind.emoji
            } else if let home = homePoint(of: id) {
                residents[index].atHome = true
                residents[index].x = Double(home.x)
                residents[index].y = Double(home.y)
                residents[index].bubble = nil
            } else {
                residents[index].atHome = false
            }
            return
        }
        // 海湾小镇：日程落到真实门牌上，人真的走到那条街那个号
        if blueprint.isBay {
            if let stop = DayPlanner.stop(for: id, at: AppClock.now),
               let point = AddressBook.point(of: stop.road, number: stop.spot.number) {
                residents[index].atHome = false
                // 两个人站同一个门牌时左右错开，别叠成一团
                let offset: CGPoint
                if CharacterRhythmCatalog.nightCompanion(of: id) != nil {
                    offset = CGPoint(x: id == "kimi" ? -0.022 : 0.022, y: 0.004)
                } else {
                    offset = CGPoint(x: (Double(index % 3) - 1) * 0.008, y: -0.012)
                }
                let target = CGPoint(x: point.x + offset.x, y: point.y + offset.y)
                let atSpot = hypot(residents[index].x - target.x, residents[index].y - target.y) < 0.012
                if atSpot {
                    residents[index].activity = stop.activity
                } else {
                    move(index, to: target)
                    residents[index].activity = "在路上了"
                }
                return
            }
            // 行程之外的时间都在自己家
            if homePoint(of: id) != nil {
                if residents[index].atHome {
                    residents[index].activity = "在家"
                } else {
                    goHome(index)
                    residents[index].activity = residents[index].moving ? "回家了" : "在家"
                }
                return
            }
        }

        let block = scheduledBlock(for: id)
        let home = homePoint(of: id)
        residents[index].activity = block.zone == nil && home == nil ? "在住处" : block.activity

        guard let zone = block.zone else {
            if !residents[index].atHome { goHome(index) }
            return
        }
        residents[index].atHome = false

        guard Double.random(in: 0...1) < 0.6 else { return }
        let rect = zoneRect(zone)
        // 在自己的区域里就就近晃，换时段了就跨区走过去
        move(index, to: pickPoint(in: rect, avoiding: index, seed: Double(index)))
    }

    private func goHome(_ index: Int) {
        guard residents.indices.contains(index) else { return }
        let id = residents[index].id
        let home = homePoint(of: id)
        let base = zones.first ?? TownZone.plaza.rect
        let target = home ?? CGPoint(x: base.midX, y: base.midY)
        let close = hypot(residents[index].x - Double(target.x), residents[index].y - Double(target.y)) < 0.02
        if close {
            let block = scheduledBlock(for: id)
            residents[index].activity = block.zone == nil && home == nil ? "在住处" : block.activity
            if home != nil { residents[index].atHome = true }
            return
        }
        move(index, to: target)
        guard home != nil else { return }
        let duration = residents[index].duration
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: UInt64(duration * 1_000_000_000))
            guard let self, self.residents.indices.contains(index) else { return }
            self.residents[index].atHome = true
        }
    }

    private func move(_ index: Int, to target: CGPoint) {
        guard residents.indices.contains(index) else { return }
        let dx = target.x - residents[index].x
        let dy = target.y - residents[index].y
        let distance = hypot(dx, dy * 1.25)

        // 转身必须在动画事务外，避免镜像时宽度扫过 0 的闪现
        residents[index].facing = dx >= 0 ? 1 : -1
        residents[index].moving = true
        residents[index].activity = "散步"
        residents[index].duration = min(3.6, max(1.3, distance * 9))
        let duration = residents[index].duration

        withAnimation(.easeInOut(duration: duration)) {
            residents[index].x = min(0.97, max(0.03, target.x))
            residents[index].y = min(0.94, max(0.05, target.y))
        }

        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: UInt64(duration * 1_000_000_000))
            guard let self, self.residents.indices.contains(index) else { return }
            self.residents[index].moving = false
        }
    }

    func sayHi(_ id: String) {
        guard let index = residents.firstIndex(where: { $0.id == id }) else { return }
        withAnimation(.spring(response: 0.3, dampingFraction: 0.7)) {
            residents[index].bubble = "👋"
        }
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 1_600_000_000)
            guard let self, let idx = self.residents.firstIndex(where: { $0.id == id }) else { return }
            withAnimation(.easeOut(duration: 0.22)) { self.residents[idx].bubble = nil }
        }
    }

    /// 你走到跟前，她转过来先说一句
    func greet(_ id: String, towardX x: Double) {
        guard let index = residents.firstIndex(where: { $0.id == id }) else { return }
        let line = TownGreeting.line(for: id)
        residents[index].facing = x >= residents[index].x ? 1 : -1
        withAnimation(.spring(response: 0.3, dampingFraction: 0.7)) {
            residents[index].bubble = line
        }
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 5_000_000_000)
            guard let self, let idx = self.residents.firstIndex(where: { $0.id == id }),
                  self.residents[idx].bubble == line else { return }
            withAnimation(.easeOut(duration: 0.3)) { self.residents[idx].bubble = nil }
        }
    }

    // MARK: AI 想法

    private func startAI() {
        aiLoop?.cancel()
        aiLoop = Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 12_000_000_000)
            while !Task.isCancelled {
                guard let self, self.aiEnabled else { return }
                await self.thinkOnce()
                guard !Task.isCancelled else { return }
                let wait = UInt64(Double.random(in: 24...38) * 1_000_000_000)
                try? await Task.sleep(nanoseconds: wait)
            }
        }
    }

    private func thinkOnce() async {
        guard !isThinking, !residents.isEmpty else { return }
        guard LLMConfigStore.shared.isReady else {
            aiEnabled = false
            return
        }
        let store = LLMConfigStore.shared

        // 只有此刻在外面的人才会有街上的想法；在家睡觉的人不参与
        let candidates = residents.indices.filter { index in
            let id = residents[index].id
            return !residents[index].atHome
                && scheduledBlock(for: id).zone != nil
        }
        guard let index = candidates.randomElement() else { return }
        let resident = residents[index]
        let name = names[resident.id] ?? "居民"
        let profile = CharacterCatalog.profile(resident.id)
        let nearby = residents
            .filter { $0.id != resident.id && hypot($0.x - resident.x, $0.y - resident.y) < 0.14 }
            .compactMap { names[$0.id] }

        let hour = Calendar.current.component(.hour, from: AppClock.now)
        let scene = nearby.isEmpty
            ? "你一个人站在\(blueprint.name)的街上"
            : "你旁边有\(nearby.joined(separator: "、"))"
        let whereText = isVisiting
            ? "你从海湾小镇来\(blueprint.name)串门"
            : "你住在\(blueprint.name)"

        let facilityNames = TownFacilityCatalog.facilities(for: blueprint.regionID)
            .prefix(8)
            .map(\.name)
            .joined(separator: "、")

        let prompt = """
        你是《栖澜市》\(blueprint.name)的\(isVisiting ? "访客" : "居民")\(name)，\(profile?.subtitle ?? "住在海边的少女")。
        \(PersonaCatalog.persona(resident.id))

        现在是\(hour)点，天气\(weatherText)。\(whereText)。\(scene)。
        街上的生活设施有：\(facilityNames)。
        按你的性格，想一句不超过 18 个字的自言自语或对旁边人的话，并选接下来要做的一件事：
        - walk：随便走走
        - sea：走到海边看海
        - chat：找旁边的人说话
        - idle：原地发呆
        只输出一行 JSON，不要解释、不要代码块：{"line":"...","act":"walk"}
        """

        isThinking = true
        defer { isThinking = false }

        do {
            let text = try await LLMClient.shared.complete(
                turns: [
                    LLMTurn(role: "system", content: prompt),
                    LLMTurn(role: "user", content: "现在")
                ],
                settings: store.settings,
                apiKey: store.apiKey
            )
            aiFailures = 0
            let thought = parseThought(text)
            await apply(thought, at: index, name: name)
        } catch {
            aiFailures += 1
            if aiFailures >= 3 {
                aiEnabled = false
                news = "AI 思考暂时连不上，先切回本地行为"
            }
        }
    }

    private struct Thought {
        let line: String
        let act: String
    }

    private func parseThought(_ text: String) -> Thought {
        if let start = text.firstIndex(of: "{"), let end = text.lastIndex(of: "}") {
            let json = String(text[start...end])
            if let data = json.data(using: .utf8),
               let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
               let line = object["line"] as? String, !line.isEmpty {
                return Thought(line: String(line.prefix(30)), act: (object["act"] as? String) ?? "idle")
            }
        }
        let cleaned = text
            .replacingOccurrences(of: "```json", with: "")
            .replacingOccurrences(of: "```", with: "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        return Thought(line: String(cleaned.prefix(30)), act: "idle")
    }

    private func apply(_ thought: Thought, at index: Int, name: String) async {
        guard residents.indices.contains(index) else { return }
        // 想法生成到落地之间可能已经到点了，睡觉的人不许再上街
        let id = residents[index].id
        guard !residents[index].atHome,
              scheduledBlock(for: id).zone != nil else { return }
        withAnimation(.spring(response: 0.3, dampingFraction: 0.72)) {
            residents[index].bubble = thought.line
        }
        news = "\(name)：\(thought.line)"

        switch thought.act {
        case "sea":
            let zone = zones[min(blueprint.scenicZoneIndex, zones.count - 1)]
            move(index, to: pickPoint(in: zone, avoiding: index, seed: Double(index)))
            residents[index].activity = "看风景"
            try? await Task.sleep(nanoseconds: 2_800_000_000)
        case "chat":
            if let buddy = residents.enumerated().first(where: {
                $0.offset != index
                    && scheduledBlock(for: $0.element.id).zone != nil
                    && hypot($0.element.x - residents[index].x, $0.element.y - residents[index].y) < 0.14
            }) {
                let side: Double = buddy.element.x >= residents[index].x ? -0.032 : 0.032
                move(index, to: CGPoint(x: buddy.element.x + side, y: buddy.element.y + 0.006))
                residents[index].activity = "聊天"
                try? await Task.sleep(nanoseconds: 2_600_000_000)
                guard residents.indices.contains(index), residents.indices.contains(buddy.offset) else { return }
                residents[buddy.offset].facing = residents[index].x >= residents[buddy.offset].x ? 1 : -1
                withAnimation(.spring(response: 0.3, dampingFraction: 0.72)) {
                    residents[buddy.offset].bubble = "💬"
                }
                try? await Task.sleep(nanoseconds: 3_200_000_000)
                if residents.indices.contains(buddy.offset) {
                    withAnimation(.easeOut(duration: 0.25)) { residents[buddy.offset].bubble = nil }
                }
            }
        case "walk":
            let zone = zones.randomElement() ?? zones[0]
            move(index, to: pickPoint(in: zone, avoiding: index, seed: Double(index)))
            try? await Task.sleep(nanoseconds: 2_800_000_000)
        default:
            residents[index].activity = "发呆"
            try? await Task.sleep(nanoseconds: 4_000_000_000)
        }

        guard residents.indices.contains(index) else { return }
        try? await Task.sleep(nanoseconds: 1_800_000_000)
        if residents.indices.contains(index), residents[index].bubble == thought.line {
            withAnimation(.easeOut(duration: 0.3)) { residents[index].bubble = nil }
        }
    }
}

// MARK: - 小镇大地图

struct TownMapView: View {
    let state: PetState
    @Binding var care: CareProgress
    let pixel: Bool
    /// 从世界地图进来时带上当前镇街
    var region: WorldRegion? = nil
    /// 从市/区县地图进来时的面包屑，如 ["栖澜市", "海湾区", "海湾小镇"]
    var trail: [String] = []
    var onSelect: (String) -> Void
    var onClose: () -> Void

    @StateObject private var town = TownMapModel()
    @State private var zoom: CGFloat = 1.4
    @State private var lastZoom: CGFloat = 1.4
    @State private var sheet: TownSheet?
    @State private var dossierID: String?
    @State private var toast: String?
    @State private var didFit = false
    @State private var addressTarget: AddressTarget?
    @State private var chatTarget: AddressTarget?
    @State private var showAddressBook = false
    @State private var roadTarget: TownRoad?
    @State private var areaTarget: TownAreaLabel?
    @State private var me: CGPoint?
    @State private var meWalking = false
    @State private var meTrip = 0
    @State private var meArrival: String?
    @State private var meCompanion: String?
    @State private var followID: String?
    @State private var followTicks = 0
    @State private var companyID: String?
    @State private var companySeconds = 0
    @State private var companyText: String?
    @AppStorage("town.meHint") private var meHintShown = false
    @AppStorage("town.meX") private var storedMeX = 0.30
    @AppStorage("town.meY") private var storedMeY = 0.42
    @AppStorage("town.areaLabels") private var showAreaLabels = true
    @State private var residentSignature = ""

    struct AddressTarget: Identifiable {
        let id: String
    }

    private let mapRatio: CGFloat = 1717.0 / 1373.0

    private var blueprint: TownBlueprint { TownBlueprintCatalog.forRegion(region) }

    private var residentIDs: [String] {
        let locals = LivePresence.characters(in: blueprint.regionID)
        if blueprint.isBay { return locals }
        let visitors = blueprint.visitorIDs.filter {
            CharacterCatalog.profile($0) != nil
                && LivePresence.regionID(for: $0) == blueprint.regionID
        }
        var seen = Set<String>()
        return (locals + visitors).filter { seen.insert($0).inserted }
    }

    private var residentCountText: String {
        if blueprint.isBay { return "\(residentIDs.count) 位居民" }
        let locals = LivePresence.characters(in: blueprint.regionID).count
        let visitors = residentIDs.count - locals
        if locals == 0 && visitors == 0 { return "此刻没人在这儿" }
        if locals == 0 { return "\(visitors) 位来串门" }
        if visitors == 0 { return "\(locals) 位在这儿" }
        return "\(locals) 位在这儿 · \(visitors) 位来串门"
    }

    private var subtitleLine: String {
        let whereText = trail.dropLast().joined(separator: " / ")
        let tail = blueprint.isBay ? "每人一个家" : "有人住这儿，也有人来串门"
        let facilityText = "\(TownFacilityCatalog.facilities(for: blueprint.regionID).count) 处设施"
        let day = "第 \(town.dayIndex) 天"
        if whereText.isEmpty {
            return "\(day) · \(residentCountText) · \(facilityText) · \(tail) · \(weatherLine)"
        }
        return "\(whereText) · \(day) · \(residentCountText) · \(facilityText) · \(tail) · \(weatherLine)"
    }

    private var weatherLine: String {
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        let night = hour >= 19 || hour < 5
        let emoji = night ? "🌙" : (state.briefing.weatherEmoji ?? "🌤")
        if let low = state.briefing.tempLow, let high = state.briefing.tempHigh {
            return "\(emoji) \(low)°~\(high)°"
        }
        return emoji
    }

    /// 夜里给插画蒙一层冷色，白天不挡；只盖地图，不盖顶栏和底栏。
    private var nightVeil: Double {
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        if hour >= 22 || hour < 5 { return 0.32 }
        if hour >= 19 { return 0.14 }
        if hour < 7 { return 0.10 }
        return 0
    }

    var body: some View {
        GeometryReader { geo in
            let baseW = geo.size.width
            let baseH = baseW * mapRatio
            let w = baseW * zoom
            let h = baseH * zoom

            ZStack {
                LinearGradient(
                    colors: [
                        Color(red: 0.80, green: 0.90, blue: 0.95),
                        Color(red: 0.93, green: 0.96, blue: 0.97)
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )
                .ignoresSafeArea()

                ScrollView([.horizontal, .vertical], showsIndicators: false) {
                    mapCanvas(width: w, height: h)
                        .frame(width: w, height: h)
                }
                .defaultScrollAnchor(.center)
                .scrollBounceBehavior(.basedOnSize)
                .ignoresSafeArea(edges: .bottom)
                .simultaneousGesture(magnifyGesture)

                if nightVeil > 0 {
                    Color(red: 0.04, green: 0.07, blue: 0.19)
                        .opacity(nightVeil)
                        .allowsHitTesting(false)
                        .ignoresSafeArea()
                }

                VStack(spacing: 0) {
                    topBar
                    Spacer(minLength: 0)
                    bottomBar
                }
                .padding(.horizontal, 12)
                .padding(.top, 4)
                .padding(.bottom, 8)

                if let companyID {
                    VStack(alignment: .leading, spacing: 6) {
                        HStack(spacing: 8) {
                            Image(systemName: "heart.fill")
                                .font(.system(size: 11, weight: .semibold))
                            Text("你在陪 \(state.name(of: companyID))")
                                .font(.system(size: 11.5, weight: .semibold))
                            Spacer(minLength: 0)
                            Button {
                                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                endCompany()
                            } label: {
                                Text("走")
                                    .font(.system(size: 10.5, weight: .semibold))
                                    .foregroundStyle(PetTheme.mid)
                                    .padding(.horizontal, 9)
                                    .padding(.vertical, 4)
                                    .background(Capsule().fill(.white))
                            }
                            .buttonStyle(.plain)
                        }
                        Text("\(state.name(of: companyID))：\(companyText ?? "……")")
                            .font(.system(size: 11))
                            .foregroundStyle(.white.opacity(0.92))
                            .lineLimit(2)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    .foregroundStyle(.white)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 10)
                    .background(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(PetTheme.deep.opacity(0.88))
                    )
                    .padding(.horizontal, 14)
                    .padding(.bottom, 120)
                    .frame(maxHeight: .infinity, alignment: .bottom)
                    .transition(.opacity)
                } else if let follow = followID {
                    HStack(spacing: 8) {
                        Image(systemName: "figure.walk.motion")
                            .font(.system(size: 11, weight: .semibold))
                        Text("正跟着 \(state.name(of: follow))")
                            .font(.system(size: 11.5, weight: .medium))
                        Button {
                            UIImpactFeedbackGenerator(style: .light).impactOccurred()
                            stopFollowing()
                        } label: {
                            Text("停")
                                .font(.system(size: 10.5, weight: .semibold))
                                .foregroundStyle(PetTheme.mid)
                                .padding(.horizontal, 9)
                                .padding(.vertical, 4)
                                .background(Capsule().fill(.white))
                        }
                        .buttonStyle(.plain)
                    }
                    .foregroundStyle(.white)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(Capsule().fill(PetTheme.mid.opacity(0.9)))
                    .padding(.bottom, 128)
                    .frame(maxHeight: .infinity, alignment: .bottom)
                    .transition(.opacity)
                } else if let meArrival {
                    VStack(alignment: .leading, spacing: 7) {
                        HStack(spacing: 8) {
                            Image(systemName: "figure.walk")
                                .font(.system(size: 11, weight: .semibold))
                            Text(meArrival)
                                .font(.system(size: 11.5, weight: .medium))
                                .lineLimit(1)
                            Spacer(minLength: 0)
                        }
                        if let companion = meCompanion {
                            HStack(spacing: 6) {
                                Button {
                                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                    chatTarget = AddressTarget(id: companion)
                                } label: {
                                    Text("说两句")
                                        .font(.system(size: 10.5, weight: .semibold))
                                        .foregroundStyle(PetTheme.mid)
                                        .padding(.horizontal, 9)
                                        .padding(.vertical, 4)
                                        .background(Capsule().fill(.white))
                                }
                                .buttonStyle(.plain)

                                Button {
                                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                    startCompany(companion)
                                } label: {
                                    Text("陪她一会儿")
                                        .font(.system(size: 10.5, weight: .semibold))
                                        .foregroundStyle(PetTheme.mid)
                                        .padding(.horizontal, 9)
                                        .padding(.vertical, 4)
                                        .background(Capsule().fill(.white))
                                }
                                .buttonStyle(.plain)

                                Button {
                                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                    startFollowing(companion)
                                } label: {
                                    Text("跟着她")
                                        .font(.system(size: 10.5, weight: .semibold))
                                        .foregroundStyle(.white)
                                        .padding(.horizontal, 9)
                                        .padding(.vertical, 4)
                                        .background(Capsule().fill(PetTheme.mid))
                                }
                                .buttonStyle(.plain)
                                Spacer(minLength: 0)
                            }
                        }
                    }
                    .foregroundStyle(.white)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 10)
                    .background(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(PetTheme.deep.opacity(0.86))
                    )
                    .padding(.horizontal, 14)
                    .padding(.bottom, 120)
                    .frame(maxHeight: .infinity, alignment: .bottom)
                    .transition(.opacity)
                }

                if let toast {
                    Text(toast)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 8)
                        .background(Capsule().fill(PetTheme.deep.opacity(0.82)))
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                        .padding(.bottom, 84)
                        .frame(maxHeight: .infinity, alignment: .bottom)
                }
            }
            .onAppear {
                if !didFit {
                    didFit = true
                    let target = (geo.size.height - 150) / baseH
                    zoom = min(2.0, max(1.05, target))
                    lastZoom = zoom
                }
                startTown()
                if me == nil { me = CGPoint(x: storedMeX, y: storedMeY) }
                if !meHintShown {
                    meHintShown = true
                    withAnimation(.easeOut(duration: 0.2)) { toast = "点地图任意位置，你就走过去" }
                    Task {
                        try? await Task.sleep(nanoseconds: 4_200_000_000)
                        withAnimation(.easeIn(duration: 0.2)) { toast = nil }
                    }
                }
                if town.showReport {
                    town.markReportSeen()
                    Task { @MainActor in
                        try? await Task.sleep(nanoseconds: 600_000_000)
                        sheet = .report
                    }
                }
            }
            .onDisappear { town.stop() }
        }
        .sheet(item: $sheet) { item in
            sheetContent(item)
        }
        .sheet(item: $addressTarget) { target in
            AddressView(
                state: state,
                characterID: target.id,
                onEnter: {
                    addressTarget = nil
                    onSelect(target.id)
                },
                onChat: {
                    addressTarget = nil
                    chatTarget = target
                },
                onClose: { addressTarget = nil }
            )
        }
        .sheet(isPresented: $showAddressBook) {
            AddressBookView(
                state: state,
                onEnter: { id in
                    showAddressBook = false
                    onSelect(id)
                },
                onChat: { id in
                    showAddressBook = false
                    chatTarget = AddressTarget(id: id)
                },
                onClose: { showAddressBook = false }
            )
        }
        .fullScreenCover(item: $chatTarget) { target in
            ChatView(characterID: target.id)
        }
        .onReceive(Timer.publish(every: 60, on: .main, in: .common).autoconnect()) { _ in
            refreshResidentsIfNeeded()
        }
        .sheet(item: $roadTarget) { road in
            RoadDetailView(
                state: state,
                road: road,
                townName: blueprint.name,
                districtName: trail.count >= 2 ? trail[trail.count - 2] : AddressBook.districtName,
                onEnter: { id in
                    roadTarget = nil
                    onSelect(id)
                },
                onChat: { id in
                    roadTarget = nil
                    chatTarget = AddressTarget(id: id)
                },
                onClose: { roadTarget = nil }
            )
        }
        .sheet(item: $areaTarget) { area in
            TownAreaPanel(
                area: area,
                blueprint: blueprint,
                townName: blueprint.name,
                districtName: trail.count >= 2 ? trail[trail.count - 2] : AddressBook.districtName,
                blurb: areaBlurb(area),
                facilities: facilities(in: area),
                buildings: AreaBuildingCatalog.buildings(for: blueprint, area: area),
                plots: plots(in: area),
                residents: residents(in: area),
                state: state,
                onFacility: { id in
                    areaTarget = nil
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.28) {
                        sheet = .facility(id)
                    }
                },
                onResident: { id in
                    areaTarget = nil
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.28) {
                        sheet = .resident(id)
                    }
                },
                onPlot: { id in
                    areaTarget = nil
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.28) {
                        sheet = .plot(id)
                    }
                },
                onRoad: { road in
                    areaTarget = nil
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.28) {
                        roadTarget = road
                    }
                },
                onHideLabels: {
                    showAreaLabels = false
                    areaTarget = nil
                },
                onClose: { areaTarget = nil }
            )
            .presentationDetents([.medium, .large])
            .presentationDragIndicator(.visible)
        }
        .overlay {
            if let dossierID {
                CharacterCardView(
                    state: state,
                    care: care,
                    plots: town.plots,
                    id: dossierID,
                    status: town.statusText(dossierID),
                    onClose: {
                        withAnimation(.easeOut(duration: 0.18)) { self.dossierID = nil }
                    },
                    onSelect: { onSelect(dossierID) },
                    onHi: { town.sayHi(dossierID) }
                )
                .transition(.opacity)
                .zIndex(100)
            }
        }
    }

    private var magnifyGesture: some Gesture {
        MagnificationGesture()
            .onChanged { value in
                zoom = min(2.8, max(0.95, lastZoom * value))
            }
            .onEnded { _ in
                lastZoom = zoom
            }
    }

    private func startTown() {
        town.configure(blueprint)
        var map: [String: String] = [:]
        for id in residentIDs { map[id] = state.name(of: id) }
        residentSignature = residentIDs.joined(separator: "|")
        town.start(ids: residentIDs, names: map, weather: weatherLine, visitors: !blueprint.isBay)
    }

    private func refreshResidentsIfNeeded() {
        let signature = residentIDs.joined(separator: "|")
        guard signature != residentSignature else { return }
        startTown()
    }

    // MARK: 顶栏 / 底栏

    private var topBar: some View {
        HStack(spacing: 10) {
            Button {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                onClose()
            } label: {
                Image(systemName: "chevron.left")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(PetTheme.deep)
                    .frame(width: 34, height: 34)
                    .background(Circle().fill(.white.opacity(0.92)))
                    .shadow(color: .black.opacity(0.08), radius: 4, y: 2)
            }
            .buttonStyle(.plain)

            VStack(alignment: .leading, spacing: 1) {
                HStack(spacing: 3) {
                    Text(blueprint.name)
                        .font(.system(size: 17, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Image(systemName: "chevron.right.circle.fill")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(PetTheme.mid.opacity(0.5))
                }
                Text(subtitleLine)
                    .font(.system(size: 9.5, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
            }
            .contentShape(Rectangle())
            .onTapGesture {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                showAddressBook = true
            }

            Spacer(minLength: 4)

            HStack(spacing: 4) {
                Text("🪙").font(.system(size: 12))
                Text("\(care.coins)")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.deep)
            }
            .padding(.horizontal, 9)
            .padding(.vertical, 6)
            .background(Capsule().fill(.white.opacity(0.92)))
            .shadow(color: .black.opacity(0.06), radius: 3, y: 1)

            Button {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                sheet = .facilities
            } label: {
                HStack(spacing: 3) {
                    Image(systemName: "building.2.fill")
                    Text("设施")
                }
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.72))
                .padding(.horizontal, 8)
                .frame(height: 32)
                .background(Capsule().fill(.white.opacity(0.88)))
                .shadow(color: .black.opacity(0.06), radius: 3, y: 1)
            }
            .buttonStyle(.plain)

            Button {
                if LLMConfigStore.shared.isReady {
                    town.setAI(!town.aiEnabled)
                    showToast(town.aiEnabled ? "居民开始自己动脑子了" : "切回本地行为")
                } else {
                    sheet = .settings
                }
            } label: {
                Image(systemName: "brain.head.profile")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(town.aiEnabled ? .white : PetTheme.deep.opacity(0.45))
                    .frame(width: 32, height: 32)
                    .background(Circle().fill(town.aiEnabled ? PetTheme.mid : Color.white.opacity(0.88)))
                    .shadow(color: .black.opacity(0.06), radius: 3, y: 1)
            }
            .buttonStyle(.plain)
        }
    }

    private var bottomBar: some View {
        VStack(spacing: 6) {
            residentStrip

            Button {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                town.refreshReportDay()
                sheet = .report
            } label: {
                HStack(spacing: 6) {
                    if town.isThinking {
                        ProgressView().controlSize(.mini)
                        Text("居民正在想事情…")
                    } else {
                        Image(systemName: "sparkles")
                        Text(town.news)
                            .lineLimit(1)
                        Text("日报")
                            .font(.system(size: 9, weight: .semibold))
                            .foregroundStyle(PetTheme.mid)
                            .padding(.horizontal, 5)
                            .padding(.vertical, 1)
                            .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                    }
                }
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.72))
                .padding(.horizontal, 11)
                .padding(.vertical, 5)
                .background(Capsule().fill(.white.opacity(0.78)))
            }
            .buttonStyle(.plain)

            HStack(spacing: 6) {
                Image(systemName: "hand.draw")
                Text("点空地买地 · 点标签看片区 · 长按头像看档案")
                    .lineLimit(1)

                Button {
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    showAreaLabels.toggle()
                    showToast(showAreaLabels ? "区域标签已打开，点标签看片区" : "区域标签已隐藏")
                } label: {
                    Image(systemName: showAreaLabels ? "eye.slash" : "eye")
                        .font(.system(size: 9, weight: .semibold))
                        .frame(width: 18, height: 16)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(showAreaLabels ? "隐藏区域标签" : "显示区域标签")
            }
            .font(.system(size: 9.5, weight: .medium))
            .foregroundStyle(PetTheme.deep.opacity(0.55))
            .padding(.horizontal, 10)
            .padding(.vertical, 4)
            .background(Capsule().fill(.white.opacity(0.66)))
        }
        .frame(maxWidth: .infinity)
    }

    /// 住户条：每家一个人，点一下就去她家。
    private var residentStrip: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 6) {
                ForEach(residentIDs, id: \.self) { id in
                    Button {
                        UIImpactFeedbackGenerator(style: .light).impactOccurred()
                        onSelect(id)
                    } label: {
                        VStack(spacing: 2) {
                            Image(assetName(id))
                                .resizable()
                                .scaledToFit()
                                .frame(width: 28, height: 28)
                                .background(Circle().fill(.white.opacity(0.9)))
                                .clipShape(Circle())
                            Text(state.name(of: id))
                                .font(.system(size: 8, weight: .medium))
                                .foregroundStyle(PetTheme.deep.opacity(0.75))
                                .lineLimit(1)
                        }
                        .frame(width: 38)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(Text("去\(state.name(of: id))家"))
                }
            }
            .padding(.horizontal, 8)
            .padding(.vertical, 5)
            .background(Capsule().fill(.white.opacity(0.86)))
        }
        .scrollBounceBehavior(.basedOnSize)
    }

    private func showToast(_ text: String) {
        withAnimation(.easeOut(duration: 0.2)) { toast = text }
        Task {
            try? await Task.sleep(nanoseconds: 1_800_000_000)
            withAnimation(.easeIn(duration: 0.2)) { toast = nil }
        }
    }

    // MARK: 地图内容

    private func mapCanvas(width: CGFloat, height: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            Image(blueprint.mapAsset)
                .resizable()
                .interpolation(.high)
                .frame(width: width, height: height)
                .clipped()

            Color.white.opacity(0.03)
                .frame(width: width, height: height)
                .allowsHitTesting(false)

            areaLabels(width: width, height: height)
            roadLayer(width: width, height: height)
            homeLayer(width: width, height: height)
            birthdayDecorLayer(width: width, height: height)
            if blueprint.isBay {
                myHomeLayer(width: width, height: height)
            }
            pinLabels(width: width, height: height)
            facilityLayer(width: width, height: height)
            plotLayer(width: width, height: height)
            residentLayer(width: width, height: height)
            meLayer(width: width, height: height)
        }
        .frame(width: width, height: height, alignment: .topLeading)
        .onTapGesture(coordinateSpace: .local) { location in
            moveMe(to: location, size: CGSize(width: width, height: height))
        }
    }

    /// 生日傍晚，寿星家门口真的亮起来：灯串、蛋糕、气球
    @ViewBuilder
    private func birthdayDecorLayer(width: CGFloat, height: CGFloat) -> some View {
        if let home = town.birthdayHomePoint() {
            let x = home.x * width
            let y = home.y * height
            let s = min(1.6, max(0.75, width / 390))
            ZStack {
                Text("生日快乐")
                    .font(.system(size: 6.5 * s, weight: .bold))
                    .foregroundStyle(Color(red: 0.55, green: 0.28, blue: 0.20))
                    .padding(.horizontal, 6 * s)
                    .padding(.vertical, 2.5 * s)
                    .background(Capsule().fill(Color(red: 1.0, green: 0.96, blue: 0.86)))
                    .overlay(Capsule().strokeBorder(Color(red: 0.90, green: 0.70, blue: 0.35), lineWidth: 0.7))
                    .shadow(color: .black.opacity(0.10), radius: 2 * s, y: 1)
                    .position(x: x, y: y - 31 * s)

                ForEach(0..<6, id: \.self) { index in
                    Circle()
                        .fill(Color(red: 1.0, green: 0.84, blue: 0.42))
                        .frame(width: 3.6 * s, height: 3.6 * s)
                        .overlay(Circle().strokeBorder(.white.opacity(0.8), lineWidth: 0.5 * s))
                        .shadow(color: Color(red: 1.0, green: 0.78, blue: 0.30).opacity(0.55), radius: 1.6 * s)
                        .position(x: x + CGFloat(index - 2) * 9 * s,
                                  y: y - 21 * s + CGFloat(abs(index - 2)) * 1.6 * s)
                }

                VStack(spacing: 0) {
                    Text("🎂")
                        .font(.system(size: 15 * s))
                    Capsule()
                        .fill(Color(red: 0.56, green: 0.37, blue: 0.25))
                        .frame(width: 24 * s, height: 3 * s)
                    Rectangle()
                        .fill(Color(red: 0.56, green: 0.37, blue: 0.25).opacity(0.55))
                        .frame(width: 1.5 * s, height: 5 * s)
                }
                .position(x: x + 29 * s, y: y + 7 * s)

                Text("🎈")
                    .font(.system(size: 10 * s))
                    .position(x: x - 30 * s, y: y - 2 * s)
                Text("🎈")
                    .font(.system(size: 8 * s))
                    .position(x: x - 38 * s, y: y - 11 * s)
            }
            .allowsHitTesting(false)
            .zIndex(6)
        }
    }

    /// 地图上的「你」：点哪走哪
    @ViewBuilder
    private func meLayer(width: CGFloat, height: CGFloat) -> some View {
        if let me {
            let scale = min(zoom, 1.8)
            VStack(spacing: -2) {
                Text("你")
                    .font(.system(size: 6.5 * scale, weight: .bold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 3)
                    .padding(.vertical, 1)
                    .background(Capsule().fill(PetTheme.deep.opacity(0.9)))
                Image(systemName: meWalking ? "figure.walk" : "figure.stand")
                    .font(.system(size: 9 * scale, weight: .bold))
                    .foregroundStyle(.white)
                    .frame(width: 20 * scale, height: 20 * scale)
                    .background(Circle().fill(PetTheme.mid))
                    .overlay(Circle().strokeBorder(.white, lineWidth: 1.2))
                    .shadow(color: .black.opacity(0.22), radius: 2, y: 1)
            }
            .position(x: me.x * width, y: me.y * height - 14)
            .allowsHitTesting(false)
            .animation(.easeInOut(duration: 0.2), value: meWalking)
            .zIndex(20)
        }
    }

    private func startCompany(_ id: String) {
        companyID = id
        companySeconds = 0
        companyText = TownTogether.line(for: id, tick: 0)
        followID = id
        followTicks = 0
        meCompanion = id
        followLoop(id)
        companyLoop(id)
    }

    private func endCompany() {
        guard let id = companyID else { return }
        TownBond.record(id, seconds: companySeconds)
        let name = state.name(of: id)
        let secs = companySeconds
        companyID = nil
        companyText = nil
        followID = nil
        meArrival = secs >= 60 ? "你和\(name)待了 \(secs / 60) 分钟" : "你和\(name)待了 \(secs) 秒"
    }

    /// 陪着她：她隔一会儿说一句，到点自己散场
    private func companyLoop(_ id: String) {
        Task { @MainActor in
            var tick = 0
            while true {
                try? await Task.sleep(nanoseconds: 7_000_000_000)
                guard companyID == id else { return }
                tick += 1
                companySeconds += 7
                companyText = TownTogether.line(for: id, tick: tick)
                if companySeconds >= 42 {
                    TownBond.record(id, seconds: companySeconds)
                    companyID = nil
                    companyText = nil
                    followID = nil
                    meArrival = "\(state.name(of: id))：\(TownTogether.goodbye(for: id))"
                    return
                }
            }
        }
    }

    private func startFollowing(_ id: String) {
        followID = id
        followTicks = 0
        meCompanion = id
        meArrival = "跟着 \(state.name(of: id))"
        followLoop(id)
    }

    private func stopFollowing() {
        followID = nil
        meArrival = nil
    }

    /// 她走哪，你跟哪；跟久了会被她发现
    private func followLoop(_ id: String) {
        Task { @MainActor in
            while true {
                try? await Task.sleep(nanoseconds: 1_250_000_000)
                guard followID == id else { return }
                guard let resident = town.residents.first(where: { $0.id == id }) else { return }
                if resident.atHome {
                    followID = nil
                    meCompanion = nil
                    if companyID == id {
                        TownBond.record(id, seconds: companySeconds)
                        let secs = companySeconds
                        companyID = nil
                        companyText = nil
                        meArrival = secs >= 60
                            ? "\(state.name(of: id))回家了，你们一起待了 \(secs / 60) 分钟"
                            : "\(state.name(of: id))回家了"
                    } else {
                        meArrival = "\(state.name(of: id))回家了"
                    }
                    return
                }
                guard let myPoint = me else { return }
                let dx = resident.x - myPoint.x
                let dy = resident.y - myPoint.y
                let distance = hypot(dx, dy)
                followTicks += 1
                if distance > 0.026 {
                    let step = max(distance, 0.0001)
                    let targetX = resident.x - (dx / step) * 0.019
                    let targetY = resident.y - (dy / step) * 0.019
                    withAnimation(.easeInOut(duration: 1.15)) {
                        me = CGPoint(x: min(0.96, max(0.04, targetX)),
                                     y: min(0.93, max(0.06, targetY)))
                    }
                    meWalking = true
                    meArrival = "跟着 \(state.name(of: id))"
                } else {
                    meWalking = false
                }
                if followTicks == 9 {
                    town.greet(id, towardX: myPoint.x)
                }
            }
        }
    }

    private func moveMe(to location: CGPoint, size: CGSize) {
        let nx = min(0.96, max(0.04, location.x / max(size.width, 1)))
        let ny = min(0.93, max(0.06, location.y / max(size.height, 1)))
        let from = me ?? CGPoint(x: 0.30, y: 0.42)
        let distance = hypot(nx - from.x, ny - from.y)
        guard distance > 0.006 else { return }

        if followID != nil {
            followID = nil
            meArrival = nil
        }
        meTrip += 1
        let trip = meTrip
        let duration = min(6.5, max(0.7, distance * 11))
        meCompanion = nil
        meArrival = nil
        meWalking = true
        withAnimation(.easeInOut(duration: duration)) {
            me = CGPoint(x: nx, y: ny)
        }
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: UInt64(duration * 1_000_000_000))
            guard trip == meTrip else { return }
            meWalking = false
            if let me {
                storedMeX = me.x
                storedMeY = me.y
            }
            arriveAtMe()
        }
    }

    private func arriveAtMe() {
        guard let me, blueprint.isBay,
              let hit = AddressBook.nearestSpot(x: me.x, y: me.y, maxDistance: 0.055) else {
            meArrival = nil
            meCompanion = nil
            return
        }
        let addressText = "\(hit.road.name) \(hit.spot.number) 号"
        let visitors = DayPlanner.visitors(roadID: hit.road.id, number: hit.spot.number)
        if visitors.isEmpty {
            meArrival = "你到了 \(addressText)"
            meCompanion = nil
        } else {
            let names = visitors.map { state.name(of: $0.id) }.joined(separator: "、")
            meArrival = "你到了 \(addressText)，\(names)在这"
            meCompanion = visitors.first?.id
            if let first = visitors.first {
                town.greet(first.id, towardX: me.x)
            }
        }
    }

    private func areaLabels(width: CGFloat, height: CGFloat) -> some View {
        ForEach(showAreaLabels ? blueprint.areas : []) { area in
            AreaTag(text: area.text, color: area.color, scale: zoom) {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                areaTarget = area
            }
            .position(x: area.x * width, y: area.y * height)
            .zIndex(4)
        }
    }

    private func nearestArea(x: Double, y: Double) -> TownAreaLabel? {
        blueprint.areas.min {
            hypot($0.x - x, $0.y - y) < hypot($1.x - x, $1.y - y)
        }
    }

    private func facilities(in area: TownAreaLabel) -> [TownFacility] {
        TownFacilityCatalog.facilities(for: blueprint.regionID).filter {
            nearestArea(x: $0.x, y: $0.y)?.id == area.id
        }
    }

    private func residents(in area: TownAreaLabel) -> [MapResident] {
        town.residents.filter {
            nearestArea(x: $0.x, y: $0.y)?.id == area.id
        }
    }

    private func plots(in area: TownAreaLabel) -> [TownPlot] {
        town.plots.filter {
            nearestArea(x: $0.x, y: $0.y)?.id == area.id
        }
    }

    private func areaBlurb(_ area: TownAreaLabel) -> String {
        if blueprint.isBay {
            switch area.id {
            case "north": return "北边这道山脊把海风挡了一半，山上只有步道和几户老住户。"
            case "west": return "西边的田和山脚，傍晚有人遛狗，白天基本是菜地。"
            case "old": return "老城区，石板路、旧书店、电影院和夜市都挤在这一片。"
            case "res": return "住宅区，松园小区、海湾花园和菜市场都在这一带。"
            case "bay": return "滨海区，灯塔、码头、海鲜排档和沙滩都朝海开着。"
            case "south": return "南山脊，翻过去就是大学城，晚上路灯很暗。"
            case "uni": return "大学城，图书馆、操场和附中，学生多，店也便宜。"
            case "new": return "海滨新城，还在装修，塔吊比住户多。"
            default: break
            }
        }
        return "\(area.text)是\(blueprint.name)的一片街区，附近有设施和住户。"
    }

    private func pinLabels(width: CGFloat, height: CGFloat) -> some View {
        // 默认缩放只留片区标签，放大地图才浮出操场、图书馆这些小地标，免得糊成一片。
        ForEach(zoom >= 1.55 ? blueprint.pins : []) { pin in
            MapPinTag(emoji: pin.emoji, text: pin.text, scale: zoom)
                .position(x: pin.x * width, y: pin.y * height)
                .allowsHitTesting(false)
        }
    }

    private struct RoadShape: Shape {
        let points: [CGPoint]
        func path(in rect: CGRect) -> Path {
            var path = Path()
            guard let first = points.first else { return path }
            path.move(to: first)
            for point in points.dropFirst() { path.addLine(to: point) }
            return path
        }
    }

    /// 九条路：底图上铺一层淡描边的虚线街道，路头挂可点的路牌。
    private func roadLayer(width: CGFloat, height: CGFloat) -> some View {
        ForEach(TownRoadCatalog.roads(for: blueprint.regionID)) { road in
            let pts = road.line.map { CGPoint(x: $0.x * width, y: $0.y * height) }
            if pts.count > 1 {
                ZStack {
                    RoadShape(points: pts)
                        .stroke(Color.white.opacity(0.46),
                                style: StrokeStyle(lineWidth: 3.0 * zoom, lineCap: .round, lineJoin: .round))
                    RoadShape(points: pts)
                        .stroke(PetTheme.mid.opacity(0.34),
                                style: StrokeStyle(lineWidth: 1.0 * zoom, lineCap: .round, lineJoin: .round,
                                                   dash: [3.5 * zoom, 2.5 * zoom]))
                }
                .allowsHitTesting(false)

                if let head = pts.first {
                    Button {
                        UIImpactFeedbackGenerator(style: .light).impactOccurred()
                        roadTarget = road
                    } label: {
                        HStack(spacing: 2) {
                            Image(systemName: "signpost.right.fill")
                                .font(.system(size: 5.5, weight: .bold))
                            Text(road.name)
                                .font(.system(size: 6.5, weight: .semibold))
                                .lineLimit(1)
                        }
                        .foregroundStyle(PetTheme.mid)
                        .padding(.horizontal, 4)
                        .padding(.vertical, 1.5)
                        .background(Capsule().fill(.white.opacity(0.86)))
                        .overlay(Capsule().strokeBorder(PetTheme.mid.opacity(0.22), lineWidth: 0.6))
                        .shadow(color: .black.opacity(0.06), radius: 1.5, y: 0.5)
                    }
                    .buttonStyle(.plain)
                    .position(head)
                    .zIndex(3)
                    .accessibilityLabel(Text("\(road.name)，\(road.spots.count) 户"))
                }
            }
        }
    }

    private func homeLayer(width: CGFloat, height: CGFloat) -> some View {
        ForEach(blueprint.homePins) { home in
            let road = AddressBook.road(of: home.id)
            let no = road?.homeSpot?.number ?? 0
            Button {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                if road != nil {
                    addressTarget = AddressTarget(id: home.id)
                } else {
                    onSelect(home.id)
                }
            } label: {
                VStack(spacing: 0) {
                    HStack(spacing: 2) {
                        Image(systemName: "house.fill")
                            .font(.system(size: 7, weight: .bold))
                            .foregroundStyle(PetTheme.mid)
                        Text(state.name(of: home.id))
                            .font(.system(size: 8, weight: .bold))
                            .foregroundStyle(PetTheme.deep.opacity(0.92))
                            .lineLimit(1)
                    }
                    if let road {
                        Text("\(road.name) \(no) 号")
                            .font(.system(size: 6.5, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(0.58))
                            .lineLimit(1)
                    }
                }
                .padding(.horizontal, 4)
                .padding(.vertical, 2)
                .background(
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .fill(.white.opacity(0.93))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .strokeBorder(PetTheme.mid.opacity(0.3), lineWidth: 0.7)
                )
                .shadow(color: .black.opacity(0.1), radius: 2, y: 1)
            }
            .buttonStyle(.plain)
            .position(x: home.x * width, y: home.y * height)
            .zIndex(4)
            .accessibilityLabel(Text("\(state.name(of: home.id))家" + (road.map { "，\($0.name)\(no)号" } ?? "")))
        }
    }

    /// 我家：小G隔壁，点一下直接回自己家
    private func myHomeLayer(width: CGFloat, height: CGFloat) -> some View {
        Button {
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            onClose()
        } label: {
            VStack(spacing: 2) {
                Circle()
                    .fill(PetTheme.mid)
                    .frame(width: 7, height: 7)
                    .overlay(Circle().strokeBorder(.white, lineWidth: 1.2))
                    .shadow(color: .black.opacity(0.18), radius: 1, y: 0.5)
                VStack(spacing: 1) {
                    HStack(spacing: 2) {
                        Image(systemName: "house.fill")
                            .font(.system(size: 7, weight: .bold))
                        Text("我家")
                            .font(.system(size: 8, weight: .bold))
                    }
                    .foregroundStyle(.white)
                    Text("玻璃塔路 88 号 · 2102")
                        .font(.system(size: 6.5, weight: .medium))
                        .foregroundStyle(.white.opacity(0.88))
                }
                .padding(.horizontal, 5)
                .padding(.vertical, 3)
                .background(
                    RoundedRectangle(cornerRadius: 6, style: .continuous)
                        .fill(PetTheme.mid.opacity(0.96))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 6, style: .continuous)
                        .strokeBorder(.white.opacity(0.85), lineWidth: 0.8)
                )
                .shadow(color: .black.opacity(0.18), radius: 2, y: 1)
            }
            .offset(y: 12)
        }
        .buttonStyle(.plain)
        .position(x: TownHomes.myHome.x * width, y: TownHomes.myHome.y * height)
        .zIndex(6)
        .accessibilityLabel(Text("回我家，玻璃塔路 88 号，A 栋 2102"))
    }

    private func facilityLayer(width: CGFloat, height: CGFloat) -> some View {
        ForEach(TownFacilityCatalog.facilities(for: blueprint.regionID).filter(\.onMap)) { facility in
            FacilityMarker(facility: facility, scale: zoom) {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                sheet = .facility(facility.id)
            }
            .position(x: facility.x * width, y: facility.y * height)
            .zIndex(5)
        }
    }

    private func plotLayer(width: CGFloat, height: CGFloat) -> some View {
        ForEach(town.plots) { plot in
            PlotMarker(plot: plot,
                       scale: zoom,
                       inside: town.shopVisitorsNow(plot.id).count,
                       today: town.shopVisitorsToday(plot.id),
                       level: town.shopLevel(plot.id)) {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                sheet = .plot(plot.id)
            }
            .position(x: plot.x * width, y: plot.y * height)
            .zIndex(2)
        }
    }

    private func residentLayer(width: CGFloat, height: CGFloat) -> some View {
        ForEach(town.residents) { resident in
            if !resident.atHome {
                Group {
                    if (region?.level ?? .town) == .town {
                        // 镇/街道这一级只放小头像，在街区里走动；
                        // 再往下到路、门牌、房间才看全身立绘。
                        MapHeadFigure(
                            asset: headAssetName(resident.id),
                            name: state.name(of: resident.id),
                            resident: resident,
                            scale: zoom,
                            onTap: {
                                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                sheet = .resident(resident.id)
                            },
                            onLongPress: {
                                UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                                withAnimation(.easeOut(duration: 0.18)) { dossierID = resident.id }
                            }
                        )
                        .position(x: resident.x * width, y: resident.y * height - 18 * min(zoom, 1.8))
                    } else {
                        MapFigure(
                            asset: assetName(resident.id),
                            name: state.name(of: resident.id),
                            resident: resident,
                            scale: zoom,
                            pixel: pixel,
                            onTap: {
                                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                sheet = .resident(resident.id)
                            },
                            onLongPress: {
                                UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                                withAnimation(.easeOut(duration: 0.18)) { dossierID = resident.id }
                            }
                        )
                        .position(x: resident.x * width, y: resident.y * height - 24 * zoom)
                    }
                }
                .zIndex(10 + resident.y)
            }
        }
    }

    private func headAssetName(_ id: String) -> String {
        let skin = state.skins[id]
        return CharacterCatalog.profile(id)?.pixelHeadName(skin: skin) ?? "\(id)_px_head"
    }

    private func assetName(_ id: String) -> String {
        let skin = state.skins[id]
        if pixel {
            return CharacterCatalog.profile(id)?.pixelBodyName(skin: skin) ?? "\(id)_px"
        }
        return CharacterCatalog.profile(id)?.asset(for: .idle, skin: skin) ?? "\(id)_idle"
    }

    // MARK: 弹窗

    @ViewBuilder
    private func sheetContent(_ item: TownSheet) -> some View {
        switch item {
        case .plot(let id):
            TownPlotPanel(town: town, care: $care, plotID: id)
        case .resident(let id):
            TownResidentPanel(state: state, id: id, town: town) {
                onSelect(id)
                sheet = nil
            }
        case .facility(let id):
            if let facility = TownFacilityCatalog.facility(id: id, townID: blueprint.regionID) {
                FacilityDetailView(
                    facility: facility,
                    state: state,
                    townName: blueprint.name,
                    districtName: trail.count >= 2 ? trail[trail.count - 2] : AddressBook.districtName
                )
            } else {
                Text("这处设施找不到了").foregroundStyle(.secondary)
            }
        case .facilities:
            TownFacilityListView(townID: blueprint.regionID, townName: blueprint.name)
        case .settings:
            ModelSettingsView()
        case .report:
            TownReportCard(day: town.reportDay,
                           pending: town.pendingRevenue,
                           onCollect: {
                               let amount = town.collectPendingRevenue()
                               guard amount > 0 else { return }
                               care.coins += amount
                               CareStore.save(care)
                           }) {
                               sheet = nil
                           }
        }
    }

}

// MARK: - 弹窗路由

private enum TownSheet: Identifiable {
    case plot(String)
    case resident(String)
    case facility(String)
    case facilities
    case settings
    case report

    var id: String {
        switch self {
        case .plot(let id): return "plot-\(id)"
        case .resident(let id): return "resident-\(id)"
        case .facility(let id): return "facility-\(id)"
        case .facilities: return "facilities"
        case .settings: return "settings"
        case .report: return "report"
        }
    }
}

// MARK: - 片区面板

private struct AreaLocalResident: Identifiable {
    let id: String
    let name: String
    let address: String
    let isHome: Bool
    let characterID: String?
    let building: Building
    let areaBuilding: AreaBuilding
}

private struct TownAreaPanel: View {
    let area: TownAreaLabel
    let blueprint: TownBlueprint
    let townName: String
    let districtName: String
    let blurb: String
    let facilities: [TownFacility]
    let buildings: [AreaBuilding]
    let plots: [TownPlot]
    let residents: [MapResident]
    let state: PetState
    var onFacility: (String) -> Void
    var onResident: (String) -> Void
    var onPlot: (String) -> Void
    var onRoad: (TownRoad) -> Void
    var onHideLabels: () -> Void
    var onClose: () -> Void

    @State private var expandedBuildingID: String?
    @State private var mapMode = true
    @State private var selectedBuildingID: String?
    @State private var buildingTarget: Building?
    @State private var buildingUnitWord = "户"

    private var localResidents: [AreaLocalResident] {
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        var result: [AreaLocalResident] = []
        for item in buildings where isResidential(item) {
            guard let house = house(for: item) else { continue }
            let occupied = house.units.compactMap { unit -> (BuildingUnit, RoadSpot)? in
                guard let spot = unit.spot, spot.kind == .neighbor || spot.kind == .home else { return nil }
                return (unit, spot)
            }
            for (unit, spot) in occupied.prefix(2) {
                let characterID = spot.characterID
                result.append(AreaLocalResident(
                    id: "\(item.id)-\(unit.door)",
                    name: characterID.map { state.name(of: $0) } ?? spot.name,
                    address: "\(item.name) · \(unit.floor) 楼 \(unit.door) 室",
                    isHome: characterID.map { CharacterRhythmCatalog.isAtHome($0, at: AppClock.now) }
                        ?? BuildingRoster.isHome(name: spot.name, at: hour),
                    characterID: characterID,
                    building: house,
                    areaBuilding: item
                ))
            }
        }
        return Array(result.prefix(8))
    }

    private func isResidential(_ item: AreaBuilding) -> Bool {
        ["小区", "社区", "住宅", "居民楼", "宿舍", "木屋", "山居", "院落"].contains {
            item.kind.contains($0)
        }
    }

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 10) {
                Circle()
                    .fill(area.color)
                    .frame(width: 10, height: 10)
                VStack(alignment: .leading, spacing: 1) {
                    Text(area.text)
                        .font(.system(size: 20, weight: .bold, design: .rounded))
                        .foregroundStyle(PetTheme.deep)
                    Text("\(townName) · 片区")
                        .font(.system(size: 9.5, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
                Spacer()
                Button {
                    withAnimation(.easeInOut(duration: 0.2)) {
                        mapMode.toggle()
                    }
                } label: {
                    HStack(spacing: 3) {
                        Image(systemName: mapMode ? "list.bullet" : "map")
                            .font(.system(size: 8.5, weight: .bold))
                        Text(mapMode ? "列表" : "地图")
                            .font(.system(size: 9.5, weight: .semibold))
                    }
                    .foregroundStyle(PetTheme.mid)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 6)
                    .background(Capsule().fill(PetTheme.mid.opacity(0.10)))
                }
                .buttonStyle(.plain)

                Button(action: onClose) {
                    Image(systemName: "xmark")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                        .frame(width: 28, height: 28)
                        .background(Circle().fill(.white.opacity(0.9)))
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 16)
            .padding(.top, 14)
            .padding(.bottom, 8)

            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text(blurb)
                        .font(.system(size: 12))
                        .lineSpacing(3)
                        .foregroundStyle(PetTheme.deep.opacity(0.72))

                    HStack(spacing: 8) {
                        statChip("建筑", "\(buildings.count)")
                        statChip("地块", "\(plots.count)")
                        statChip("此刻", "\(residents.count) 人")
                    }

                    if mapMode {
                        AreaSketchMap(
                            blueprint: blueprint,
                            area: area,
                            buildings: buildings,
                            plots: plots,
                            residents: residents,
                            state: state,
                            selectedBuildingID: $selectedBuildingID,
                            onResident: onResident,
                            onPlot: onPlot
                        )

                        if let building = selectedBuilding {
                            mapBuildingCard(building)
                        } else {
                            Text("点地图上的建筑，看看里面是什么。")
                                .font(.system(size: 10.5))
                                .foregroundStyle(PetTheme.deep.opacity(0.5))
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(11)
                                .background(RoundedRectangle(cornerRadius: 12, style: .continuous)
                                    .fill(.white.opacity(0.6)))
                        }

                        if buildings.count > 9 {
                            Text("地图上先摆 9 处，切到列表能看全部 \(buildings.count) 处。")
                                .font(.system(size: 9))
                                .foregroundStyle(PetTheme.deep.opacity(0.42))
                        }
                    } else if !buildings.isEmpty {
                        section("建筑") {
                            ForEach(buildings) { building in
                                let expanded = expandedBuildingID == building.id
                                VStack(alignment: .leading, spacing: 5) {
                                    HStack(spacing: 9) {
                                        Text(building.emoji)
                                            .font(.system(size: 15))
                                            .frame(width: 24)
                                        VStack(alignment: .leading, spacing: 1) {
                                            Text(building.name)
                                                .font(.system(size: 12, weight: .semibold))
                                                .foregroundStyle(PetTheme.deep)
                                            Text(building.kind)
                                                .font(.system(size: 8.5))
                                                .foregroundStyle(PetTheme.deep.opacity(0.45))
                                        }
                                        Spacer()
                                        Image(systemName: expanded ? "chevron.up" : "chevron.down")
                                            .font(.system(size: 8, weight: .bold))
                                            .foregroundStyle(PetTheme.deep.opacity(0.28))
                                    }

                                    if expanded {
                                        Text(building.detail)
                                            .font(.system(size: 10.5))
                                            .lineSpacing(2)
                                            .foregroundStyle(PetTheme.deep.opacity(0.65))
                                            .fixedSize(horizontal: false, vertical: true)

                                        HStack(spacing: 10) {
                                            if let facility = facility(for: building) {
                                                Button {
                                                    onFacility(facility.id)
                                                } label: {
                                                    HStack(spacing: 3) {
                                                        Text("看设施详情")
                                                        Image(systemName: "arrow.up.right")
                                                            .font(.system(size: 6.5, weight: .bold))
                                                    }
                                                    .font(.system(size: 9, weight: .semibold))
                                                    .foregroundStyle(PetTheme.mid)
                                                }
                                                .buttonStyle(.plain)
                                            }

                                            if let door = door(for: building) {
                                                Button {
                                                    onRoad(door.road)
                                                } label: {
                                                    HStack(spacing: 3) {
                                                        Text("看这条街")
                                                        Image(systemName: "road.lanes")
                                                            .font(.system(size: 7, weight: .bold))
                                                    }
                                                    .font(.system(size: 9, weight: .semibold))
                                                    .foregroundStyle(PetTheme.deep.opacity(0.5))
                                                }
                                                .buttonStyle(.plain)
                                            }

                                            if let house = house(for: building) {
                                                Button {
                                                    openBuilding(house, from: building)
                                                } label: {
                                                    HStack(spacing: 3) {
                                                        Text("进楼")
                                                        Image(systemName: "building.2")
                                                            .font(.system(size: 7, weight: .bold))
                                                    }
                                                    .font(.system(size: 9, weight: .semibold))
                                                    .foregroundStyle(PetTheme.deep.opacity(0.5))
                                                }
                                                .buttonStyle(.plain)
                                            }
                                        }
                                    }
                                }
                                .padding(.horizontal, 11)
                                .padding(.vertical, 9)
                                .background(RoundedRectangle(cornerRadius: 12, style: .continuous)
                                    .fill(.white.opacity(0.82)))
                                .contentShape(Rectangle())
                                .onTapGesture {
                                    withAnimation(.easeOut(duration: 0.18)) {
                                        expandedBuildingID = expanded ? nil : building.id
                                    }
                                }
                            }
                        }
                    }

                    if !plots.isEmpty {
                        section("这片的地块") {
                            ForEach(plots) { plot in
                                Button {
                                    onPlot(plot.id)
                                } label: {
                                    HStack(spacing: 9) {
                                        Text(plot.shop?.emoji ?? "🪧")
                                            .font(.system(size: 15))
                                            .frame(width: 24)
                                        VStack(alignment: .leading, spacing: 1) {
                                            Text(plot.title)
                                                .font(.system(size: 12, weight: .semibold))
                                                .foregroundStyle(PetTheme.deep)
                                            Text(plotStatus(plot))
                                                .font(.system(size: 8.5))
                                                .foregroundStyle(plot.owned ? PetTheme.mid : PetTheme.deep.opacity(0.45))
                                        }
                                        Spacer()
                                        Image(systemName: "chevron.right")
                                            .font(.system(size: 8, weight: .bold))
                                            .foregroundStyle(PetTheme.deep.opacity(0.25))
                                    }
                                    .padding(.horizontal, 11)
                                    .padding(.vertical, 9)
                                    .background(RoundedRectangle(cornerRadius: 12, style: .continuous)
                                        .fill(.white.opacity(0.82)))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }

                    if !residents.isEmpty {
                        section("此刻在这里") {
                            ForEach(residents) { resident in
                                Button {
                                    onResident(resident.id)
                                } label: {
                                    HStack(spacing: 9) {
                                        PixelPet(characterID: resident.id, head: true, skin: state.skins[resident.id])
                                            .frame(width: 28, height: 28)
                                            .background(Circle().fill(.white.opacity(0.9)))
                                            .clipShape(Circle())
                                        VStack(alignment: .leading, spacing: 1) {
                                            Text(state.name(of: resident.id))
                                                .font(.system(size: 12, weight: .semibold))
                                                .foregroundStyle(PetTheme.deep)
                                            Text(resident.atHome ? "在家" : resident.activity)
                                                .font(.system(size: 8.5))
                                                .foregroundStyle(PetTheme.deep.opacity(0.45))
                                                .lineLimit(1)
                                        }
                                        Spacer()
                                        Image(systemName: "chevron.right")
                                            .font(.system(size: 8, weight: .bold))
                                            .foregroundStyle(PetTheme.deep.opacity(0.25))
                                    }
                                    .padding(.horizontal, 11)
                                    .padding(.vertical, 8)
                                    .background(RoundedRectangle(cornerRadius: 12, style: .continuous)
                                        .fill(.white.opacity(0.82)))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }

                    if !localResidents.isEmpty {
                        section("住在这片") {
                            ForEach(localResidents) { person in
                                Button {
                                    if let id = person.characterID {
                                        onResident(id)
                                    } else {
                                        openBuilding(person.building, from: person.areaBuilding)
                                    }
                                } label: {
                                    HStack(spacing: 9) {
                                        if let id = person.characterID {
                                            PixelPet(characterID: id, head: true, skin: state.skins[id])
                                                .frame(width: 28, height: 28)
                                                .background(Circle().fill(.white.opacity(0.9)))
                                                .clipShape(Circle())
                                        } else {
                                            Text(String(person.name.prefix(1)))
                                                .font(.system(size: 11, weight: .bold, design: .rounded))
                                                .foregroundStyle(PetTheme.mid)
                                                .frame(width: 28, height: 28)
                                                .background(Circle().fill(PetTheme.mid.opacity(0.10)))
                                        }
                                        VStack(alignment: .leading, spacing: 1) {
                                            Text(person.name)
                                                .font(.system(size: 12, weight: .semibold))
                                                .foregroundStyle(PetTheme.deep)
                                            Text(person.address)
                                                .font(.system(size: 8.5))
                                                .foregroundStyle(PetTheme.deep.opacity(0.45))
                                                .lineLimit(1)
                                        }
                                        Spacer(minLength: 0)
                                        Text(person.isHome ? "在家" : "出门了")
                                            .font(.system(size: 8.5, weight: .medium))
                                            .foregroundStyle(person.isHome ? Color(red: 0.22, green: 0.52, blue: 0.32) : PetTheme.deep.opacity(0.35))
                                        Image(systemName: "chevron.right")
                                            .font(.system(size: 8, weight: .bold))
                                            .foregroundStyle(PetTheme.deep.opacity(0.22))
                                    }
                                    .padding(.horizontal, 11)
                                    .padding(.vertical, 8)
                                    .background(RoundedRectangle(cornerRadius: 12, style: .continuous)
                                        .fill(.white.opacity(0.82)))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }

                    Button(action: onHideLabels) {
                        HStack(spacing: 5) {
                            Image(systemName: "eye.slash")
                            Text("先隐藏这些区域标签")
                        }
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.10)))
                    }
                    .buttonStyle(.plain)
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 24)
            }
        }
        .background(Color(red: 0.975, green: 0.98, blue: 1.0))
        .onAppear {
            if selectedBuildingID == nil {
                selectedBuildingID = buildings.first?.id
            }
        }
        .sheet(item: $buildingTarget) { house in
            BuildingView(
                state: state,
                building: house,
                townName: townName,
                districtName: districtName,
                unitWord: buildingUnitWord,
                onEnter: { id in
                    buildingTarget = nil
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                        onResident(id)
                    }
                },
                onClose: { buildingTarget = nil }
            )
        }
    }

    private var selectedBuilding: AreaBuilding? {
        guard let id = selectedBuildingID else { return nil }
        return buildings.first { $0.id == id }
    }

    private func statChip(_ title: String, _ value: String) -> some View {
        HStack(spacing: 2) {
            Text(title)
                .foregroundStyle(PetTheme.deep.opacity(0.42))
            Text(value)
                .foregroundStyle(PetTheme.deep.opacity(0.72))
                .fontWeight(.semibold)
        }
        .font(.system(size: 9))
        .padding(.horizontal, 7)
        .padding(.vertical, 4)
        .background(Capsule().fill(.white.opacity(0.68)))
    }

    private func mapBuildingCard(_ building: AreaBuilding) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 8) {
                Text(building.emoji)
                    .font(.system(size: 18))
                VStack(alignment: .leading, spacing: 1) {
                    Text(building.name)
                        .font(.system(size: 12.5, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Text(building.kind)
                        .font(.system(size: 8.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.42))
                }
                Spacer()
                if let facility = facility(for: building) {
                    Text(facility.isOpenNow ? "营业中" : "已打烊")
                        .font(.system(size: 8, weight: .bold))
                        .foregroundStyle(facility.isOpenNow ? Color(red: 0.18, green: 0.52, blue: 0.32) : PetTheme.deep.opacity(0.38))
                        .padding(.horizontal, 6)
                        .padding(.vertical, 3)
                        .background(Capsule().fill(facility.isOpenNow ? Color(red: 0.88, green: 0.95, blue: 0.86) : Color.black.opacity(0.05)))
                }
            }
            Text(building.detail)
                .font(.system(size: 10.5))
                .lineSpacing(2)
                .foregroundStyle(PetTheme.deep.opacity(0.65))
                .fixedSize(horizontal: false, vertical: true)

            HStack(spacing: 8) {
                if let facility = facility(for: building) {
                    Text(door(for: building).map { "\($0.road.name) \($0.numberText)" } ?? facility.address)
                        .font(.system(size: 8.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                        .lineLimit(1)
                } else {
                    Text("\(blueprint.name) · \(building.kind)")
                        .font(.system(size: 8.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                        .lineLimit(1)
                }
                Spacer(minLength: 0)

                if let facility = facility(for: building) {
                    Button {
                        onFacility(facility.id)
                    } label: {
                        HStack(spacing: 3) {
                            Text("设施")
                            Image(systemName: "arrow.up.right")
                                .font(.system(size: 6.5, weight: .bold))
                        }
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.10)))
                    }
                    .buttonStyle(.plain)
                }

                if let door = door(for: building) {
                    Button {
                        onRoad(door.road)
                    } label: {
                        HStack(spacing: 3) {
                            Text("看街")
                            Image(systemName: "road.lanes")
                                .font(.system(size: 7, weight: .bold))
                        }
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(Capsule().fill(PetTheme.deep.opacity(0.06)))
                    }
                    .buttonStyle(.plain)
                }

                if let house = house(for: building) {
                    Button {
                        openBuilding(house, from: building)
                    } label: {
                        HStack(spacing: 3) {
                            Text("进楼")
                            Image(systemName: "building.2")
                                .font(.system(size: 7, weight: .bold))
                        }
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(Capsule().fill(PetTheme.deep.opacity(0.06)))
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .padding(11)
        .background(RoundedRectangle(cornerRadius: 12, style: .continuous)
            .fill(.white.opacity(0.82)))
    }

    private func facility(for building: AreaBuilding) -> TownFacility? {
        guard let name = building.facilityName else { return nil }
        return facilities.first { $0.name == name }
    }

    private func door(for building: AreaBuilding) -> TownDoor? {
        guard let facility = facility(for: building) else { return nil }
        return TownRoadCatalog.door(for: facility)
    }

    private func openBuilding(_ building: Building, from item: AreaBuilding) {
        buildingUnitWord = BuildingRoster.unitWord(for: item)
        buildingTarget = building
    }

    private func house(for areaBuilding: AreaBuilding) -> Building? {
        if let facility = facility(for: areaBuilding),
           let building = TownRoadCatalog.building(for: facility) {
            return building
        }
        return BuildingRoster.building(for: areaBuilding, blueprint: blueprint, area: area)
    }

    private func plotStatus(_ plot: TownPlot) -> String {
        if let shop = plot.shop { return "已开店 · \(shop.name)" }
        if plot.owned { return "已买下 · 待开店" }
        return "可买 · \(plot.price) 金币"
    }

    private func section<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            Text(title)
                .font(.system(size: 10, weight: .bold))
                .foregroundStyle(PetTheme.deep.opacity(0.55))
            content()
        }
    }
}

// MARK: - 地图标签

private struct AreaTag: View {
    let text: String
    let color: Color
    let scale: CGFloat
    var action: () -> Void

    var body: some View {
        let s = min(scale, 1.7)
        Button(action: action) {
            HStack(spacing: 2.5 * s) {
                Text(text)
                    .font(.system(size: 9.5 * s, weight: .bold))
                Image(systemName: "info.circle.fill")
                    .font(.system(size: 6.5 * s, weight: .bold))
                    .opacity(0.72)
            }
            .foregroundStyle(.white)
            .padding(.horizontal, 6.5 * s)
            .padding(.vertical, 2.5 * s)
            .background(Capsule().fill(color.opacity(0.84)))
            .overlay(Capsule().stroke(.white.opacity(0.75), lineWidth: 0.8 * s))
            .shadow(color: .black.opacity(0.14), radius: 2.5 * s, y: 1 * s)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text("\(text)，点开看片区"))
    }
}

private struct MapPinTag: View {
    let emoji: String
    let text: String
    let scale: CGFloat

    var body: some View {
        HStack(spacing: 2.5 * scale) {
            Text(emoji).font(.system(size: 9 * scale))
            Text(text)
                .font(.system(size: 8 * scale, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.78))
        }
        .padding(.horizontal, 5 * scale)
        .padding(.vertical, 2.5 * scale)
        .background(Capsule().fill(.white.opacity(0.88)))
        .shadow(color: .black.opacity(0.08), radius: 2 * scale, y: 0.8 * scale)
    }
}

// MARK: - 生活设施标记

private struct FacilityMarker: View {
    let facility: TownFacility
    let scale: CGFloat
    let action: () -> Void

    private var s: CGFloat { min(scale, 1.6) }

    var body: some View {
        Button(action: action) {
            VStack(spacing: 1 * s) {
                ZStack(alignment: .topTrailing) {
                    Text(facility.kind.emoji)
                        .font(.system(size: 11 * s))
                        .frame(width: 26 * s, height: 26 * s)
                        .background(Circle().fill(.white.opacity(0.94)))
                        .overlay(Circle().stroke(facility.kind.tint.opacity(0.62), lineWidth: 1.2 * s))
                        .shadow(color: .black.opacity(0.14), radius: 2.5 * s, y: 1 * s)

                    if facility.isOpenNow {
                        Circle()
                            .fill(Color(red: 0.20, green: 0.62, blue: 0.36))
                            .frame(width: 6 * s, height: 6 * s)
                            .overlay(Circle().stroke(.white, lineWidth: 1.2 * s))
                            .offset(x: 1 * s, y: -1 * s)
                    }
                }

                Text(facility.kind.shortTitle)
                    .font(.system(size: 6.5 * s, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.78))
                    .lineLimit(1)
                    .padding(.horizontal, 3.5 * s)
                    .padding(.vertical, 0.8 * s)
                    .background(Capsule().fill(.white.opacity(0.84)))
            }
            .frame(width: 46 * s, height: 42 * s, alignment: .bottom)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text("\(facility.name)，\(facility.kind.title)，\(facility.statusText)"))
    }
}

// MARK: - 地块标记

private struct PlotMarker: View {
    let plot: TownPlot
    let scale: CGFloat
    let inside: Int
    let today: Int
    let level: Int
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 1.5 * scale) {
                HStack(spacing: 3 * scale) {
                    Text(plot.shop?.emoji ?? (plot.owned ? "🏗️" : "🪧"))
                        .font(.system(size: 12 * scale))
                    Text(plot.shop?.name ?? (plot.owned ? "待建造" : "空地"))
                        .font(.system(size: 8.5 * scale, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.85))
                }
                if plot.shop != nil {
                    HStack(spacing: 2 * scale) {
                        if inside > 0 {
                            HStack(spacing: 0.5 * scale) {
                                ForEach(0..<min(3, inside), id: \.self) { _ in
                                    Image(systemName: "person.fill")
                                        .font(.system(size: 5.5 * scale))
                                        .foregroundStyle(Color(red: 0.30, green: 0.55, blue: 0.45))
                                }
                            }
                        }
                        Text(inside > 0 ? "\(today) 位 · 店里 \(inside) 人" : "今天 \(today) 位")
                            .font(.system(size: 7.5 * scale, weight: .medium))
                            .foregroundStyle(inside > 0 ? Color(red: 0.20, green: 0.55, blue: 0.35) : PetTheme.deep.opacity(0.45))
                        if level > 1 {
                            Text("Lv.\(level)")
                                .font(.system(size: 6.5 * scale, weight: .bold))
                                .foregroundStyle(Color(red: 0.72, green: 0.52, blue: 0.20))
                        }
                    }
                } else {
                    Text(plot.owned ? "点我开店" : "\(plot.price) 金币")
                        .font(.system(size: 7.5 * scale, weight: .medium))
                        .foregroundStyle(plot.owned ? PetTheme.mid : Color(red: 0.75, green: 0.44, blue: 0.18))
                }
            }
            .padding(.horizontal, 6 * scale)
            .padding(.vertical, 3.5 * scale)
            .background(
                RoundedRectangle(cornerRadius: 7 * scale, style: .continuous)
                    .fill(plot.shop == nil ? Color(red: 1.0, green: 0.975, blue: 0.88).opacity(0.94) : Color.white.opacity(0.94))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 7 * scale, style: .continuous)
                    .strokeBorder(
                        plot.shop == nil ? Color(red: 0.86, green: 0.55, blue: 0.22).opacity(0.9) : Color(red: 0.30, green: 0.62, blue: 0.48).opacity(0.55),
                        style: StrokeStyle(lineWidth: 1.1 * scale, dash: plot.shop == nil ? [3 * scale, 2.2 * scale] : [])
                    )
            )
            .shadow(color: .black.opacity(0.12), radius: 2.5 * scale, y: 1 * scale)
        }
        .buttonStyle(.plain)
    }
}

// MARK: - 地图上的居民

private struct MapFigure: View {
    let asset: String
    let name: String
    let resident: MapResident
    let scale: CGFloat
    let pixel: Bool
    let onTap: () -> Void
    let onLongPress: () -> Void

    @State private var didLongPress = false

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { context in
            let t = context.date.timeIntervalSinceReferenceDate + resident.seed
            let bob = resident.moving
                ? CGFloat(-abs(sin(t * 5.4))) * 2.0 * scale
                : CGFloat(-abs(sin(t * 1.5))) * 0.6 * scale

            ZStack(alignment: .bottom) {
                Ellipse()
                    .fill(Color.black.opacity(0.17))
                    .frame(width: 23 * scale, height: 4 * scale)
                    .blur(radius: 1.2 * scale)
                    .offset(y: 1.5 * scale)

                Group {
                    if let image = UIImage(named: asset) {
                        Image(uiImage: image)
                            .resizable()
                            .interpolation(pixel ? .none : .high)
                            .scaledToFit()
                            .frame(height: 42 * scale)
                    } else {
                        Circle()
                            .fill(PetTheme.mid.opacity(0.25))
                            .frame(width: 20 * scale)
                    }
                }
                .scaleEffect(x: resident.facing >= 0 ? 1 : -1, y: 1, anchor: .bottom)
                .offset(y: bob)
                .animation(nil, value: resident.facing)

                Text(name)
                    .font(.system(size: 7 * scale, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.70))
                    .lineLimit(1)
                    .padding(.horizontal, 4 * scale)
                    .padding(.vertical, 1 * scale)
                    .background(Capsule().fill(.white.opacity(0.72)))
                    .offset(y: 9 * scale)
                    .allowsHitTesting(false)
            }
            .frame(width: 64 * scale, height: 50 * scale, alignment: .bottom)
            .overlay(alignment: .top) {
                if let bubble = resident.bubble {
                    Text(bubble)
                        .font(.system(size: 9 * scale, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.85))
                        .multilineTextAlignment(.center)
                        .lineLimit(3)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, 6 * scale)
                        .padding(.vertical, 3.5 * scale)
                        .frame(maxWidth: 108 * scale)
                        .background(
                            RoundedRectangle(cornerRadius: 8 * scale, style: .continuous)
                                .fill(.white.opacity(0.95))
                        )
                        .shadow(color: .black.opacity(0.10), radius: 2.5 * scale, y: 1 * scale)
                        .offset(y: -6 * scale)
                        .transition(.scale.combined(with: .opacity))
                        .allowsHitTesting(false)
                }
            }
            .animation(.spring(response: 0.28, dampingFraction: 0.7), value: resident.bubble)
        }
        .contentShape(Rectangle())
        .onTapGesture {
            if didLongPress {
                didLongPress = false
                return
            }
            onTap()
        }
        .simultaneousGesture(
            LongPressGesture(minimumDuration: 0.45)
                .onEnded { _ in
                    didLongPress = true
                    onLongPress()
                    Task { @MainActor in
                        try? await Task.sleep(nanoseconds: 900_000_000)
                        didLongPress = false
                    }
                }
        )
        .animation(.easeInOut(duration: resident.duration), value: resident.x)
        .animation(.easeInOut(duration: resident.duration), value: resident.y)
    }
}

// MARK: - 地图上的小头像（镇/街道层）

private struct MapHeadFigure: View {
    let asset: String
    let name: String
    let resident: MapResident
    let scale: CGFloat
    let onTap: () -> Void
    let onLongPress: () -> Void

    @State private var didLongPress = false

    /// 缩放时头像不要跟着无限变大
    private var s: CGFloat { min(scale, 1.8) }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { context in
            let t = context.date.timeIntervalSinceReferenceDate + resident.seed
            let bob = resident.moving
                ? CGFloat(-abs(sin(t * 6.0))) * 1.4 * s
                : CGFloat(-abs(sin(t * 1.6))) * 0.4 * s

            VStack(spacing: 1 * s) {
                Group {
                    if let image = UIImage(named: asset) {
                        Image(uiImage: image)
                            .resizable()
                            .interpolation(.high)
                            .scaledToFill()
                            .frame(width: 30 * s, height: 30 * s)
                            .clipShape(Circle())
                            .overlay(Circle().stroke(.white, lineWidth: 2 * s))
                            .shadow(color: .black.opacity(0.18), radius: 2.5 * s, y: 1.5 * s)
                    } else {
                        Circle()
                            .fill(PetTheme.mid.opacity(0.25))
                            .frame(width: 24 * s, height: 24 * s)
                    }
                }
                .offset(y: bob)

                Text(name)
                    .font(.system(size: 7.5 * s, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.82))
                    .lineLimit(1)
                    .padding(.horizontal, 4 * s)
                    .padding(.vertical, 1 * s)
                    .background(Capsule().fill(.white.opacity(0.82)))
                    .shadow(color: .black.opacity(0.06), radius: 1.5 * s, y: 0.5 * s)
                    .allowsHitTesting(false)
            }
            .frame(width: 74 * s, height: 46 * s, alignment: .bottom)
            .overlay(alignment: .top) {
                if let bubble = resident.bubble {
                    Text(bubble)
                        .font(.system(size: 8 * s, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.85))
                        .multilineTextAlignment(.center)
                        .lineLimit(2)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, 5 * s)
                        .padding(.vertical, 3 * s)
                        .frame(maxWidth: 112 * s)
                        .background(
                            RoundedRectangle(cornerRadius: 7 * s, style: .continuous)
                                .fill(.white.opacity(0.95))
                        )
                        .shadow(color: .black.opacity(0.10), radius: 2 * s, y: 1 * s)
                        .offset(y: -7 * s)
                        .transition(.scale.combined(with: .opacity))
                        .allowsHitTesting(false)
                }
            }
            .animation(.spring(response: 0.28, dampingFraction: 0.7), value: resident.bubble)
        }
        .contentShape(Rectangle())
        .onTapGesture {
            if didLongPress {
                didLongPress = false
                return
            }
            onTap()
        }
        .simultaneousGesture(
            LongPressGesture(minimumDuration: 0.45)
                .onEnded { _ in
                    didLongPress = true
                    onLongPress()
                    Task { @MainActor in
                        try? await Task.sleep(nanoseconds: 900_000_000)
                        didLongPress = false
                    }
                }
        )
        .animation(.easeInOut(duration: resident.duration), value: resident.x)
        .animation(.easeInOut(duration: resident.duration), value: resident.y)
    }
}

// MARK: - 地块面板

private struct TownPlotPanel: View {
    @ObservedObject var town: TownMapModel
    @Binding var care: CareProgress
    let plotID: String

    @Environment(\.dismiss) private var dismiss
    @State private var justBuilt = false

    private var plot: TownPlot? { town.plot(plotID) }

    var body: some View {
        NavigationStack {
            Group {
                if let plot {
                    content(plot)
                } else {
                    Text("这块地找不到了").foregroundStyle(.secondary)
                }
            }
            .navigationTitle(plot?.title ?? "地块")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("完成") { dismiss() }
                }
            }
        }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    }

    @ViewBuilder
    private func content(_ plot: TownPlot) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 8) {
                    Text(plot.area)
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(.secondary)
                    Spacer()
                    if let shop = plot.shop {
                        Text("\(shop.emoji) \(shop.name)")
                            .font(.system(size: 11, weight: .semibold))
                            .padding(.horizontal, 9)
                            .padding(.vertical, 4)
                            .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                    }
                }

                if !plot.owned {
                    buySection(plot)
                } else if let shop = plot.shop {
                    shopSection(plot, shop: shop)
                } else {
                    buildSection(plot)
                }
            }
            .padding(16)
        }
    }

    // MARK: 买地

    private func buySection(_ plot: TownPlot) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("这块临街空地还空着。买下来，就能在这里盖一家自己的店。")
                .font(.system(size: 13))
                .foregroundStyle(PetTheme.deep.opacity(0.72))
                .fixedSize(horizontal: false, vertical: true)

            HStack(alignment: .firstTextBaseline, spacing: 4) {
                Text("🪙").font(.system(size: 16))
                Text("\(plot.price)")
                    .font(.system(size: 28, weight: .bold, design: .rounded))
                    .foregroundStyle(PetTheme.deep)
                Text("金币")
                    .font(.system(size: 12))
                    .foregroundStyle(.secondary)
                Spacer()
                Text("现有 \(care.coins)")
                    .font(.system(size: 11))
                    .foregroundStyle(.secondary)
            }

            Button {
                buy(plot)
            } label: {
                Text(care.coins >= plot.price ? "买下这块地" : "还差 \(plot.price - care.coins) 金币")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(
                        RoundedRectangle(cornerRadius: 13, style: .continuous)
                            .fill(care.coins >= plot.price ? PetTheme.mid : Color.gray.opacity(0.45))
                    )
            }
            .disabled(care.coins < plot.price)

            Text("买地只是第一步，开店还要一笔建造费。店开起来后，按每天到店的客人日结营业额。")
                .font(.system(size: 10))
                .foregroundStyle(.secondary)
        }
    }

    // MARK: 建造

    private func buildSection(_ plot: TownPlot) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(justBuilt ? "开好了！" : "这块地是你的了，选一个想开的店：")
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.75))

            LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                ForEach(TownShop.allCases) { shop in
                    Button {
                        build(plot, shop: shop)
                    } label: {
                        VStack(alignment: .leading, spacing: 5) {
                            HStack(spacing: 5) {
                                Text(shop.emoji).font(.system(size: 20))
                                Text(shop.name)
                                    .font(.system(size: 12.5, weight: .semibold))
                                    .foregroundStyle(PetTheme.deep)
                                Spacer(minLength: 0)
                            }
                            Text(shop.blurb)
                                .font(.system(size: 9))
                                .foregroundStyle(.secondary)
                                .lineLimit(2)
                                .fixedSize(horizontal: false, vertical: true)
                            HStack(spacing: 3) {
                                Text("🪙 \(shop.cost)")
                                    .font(.system(size: 10, weight: .semibold))
                                    .foregroundStyle(care.coins >= shop.cost ? PetTheme.mid : .secondary)
                                Spacer()
                                Text("每位 \(shop.guestPrice) 金币")
                                    .font(.system(size: 9, weight: .medium))
                                    .foregroundStyle(Color(red: 0.20, green: 0.55, blue: 0.35))
                            }
                        }
                        .padding(10)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(
                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                .fill(care.coins >= shop.cost ? Color.white : Color.gray.opacity(0.08))
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                .stroke(PetTheme.mid.opacity(care.coins >= shop.cost ? 0.18 : 0.06), lineWidth: 1)
                        )
                    }
                    .buttonStyle(.plain)
                    .disabled(care.coins < shop.cost)
                }
            }

            Text("现有 \(care.coins) 金币。店建好后按到店客人日结，营业额第二天在日报里收。")
                .font(.system(size: 10))
                .foregroundStyle(.secondary)
        }
    }

    // MARK: 已开店

    private func shopSection(_ plot: TownPlot, shop: TownShop) -> some View {
        let level = town.shopLevel(plot.id)
        let lifetime = town.shopLifetimeVisitors(plot.id)
        let today = town.shopVisitorsToday(plot.id)
        let revenue = town.shopRevenueToday(plot.id)
        let inside = town.shopVisitorsNow(plot.id)
        let guests = town.shopCustomersToday(plot.id)
        let pending = town.pendingRevenue

        return VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Text(shop.emoji)
                    .font(.system(size: 44))
                    .frame(width: 64, height: 64)
                    .background(RoundedRectangle(cornerRadius: 16).fill(PetTheme.mid.opacity(0.08)))
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Text(shop.name)
                            .font(.system(size: 20, weight: .bold))
                            .foregroundStyle(PetTheme.deep)
                        Text("Lv.\(level)")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(Color(red: 0.66, green: 0.46, blue: 0.16))
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(Capsule().fill(Color(red: 0.96, green: 0.90, blue: 0.74)))
                    }
                    Text("\(shop.levelName) · \(shop.blurb)")
                        .font(.system(size: 11))
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }

            Divider()

            HStack(spacing: 8) {
                stat("今天到店", "\(today) 位")
                stat("今日预计", "\(revenue) 金币")
                stat("累计接待", "\(lifetime) 位")
            }

            VStack(alignment: .leading, spacing: 6) {
                Text("今天来过")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(.secondary)
                if guests.isEmpty {
                    Text("还没人进门，等她们路过。")
                        .font(.system(size: 12))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                } else {
                    Text(guests.prefix(8).map { town.displayName($0) }.joined(separator: "、")
                         + (guests.count > 8 ? " 等 \(guests.count) 位" : ""))
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.72))
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .padding(10)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 12).fill(.white.opacity(0.72)))

            VStack(alignment: .leading, spacing: 6) {
                Text("现在在店里")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(.secondary)
                if inside.isEmpty {
                    Text("这会儿没人，等她们路过。")
                        .font(.system(size: 12))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                } else {
                    Text(inside.prefix(6).map { town.displayName($0) }.joined(separator: "、"))
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(Color(red: 0.20, green: 0.55, blue: 0.35))
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .padding(10)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 12).fill(PetTheme.mid.opacity(0.06)))

            upgradeRow(level: level, lifetime: lifetime)

            if pending > 0 {
                HStack(spacing: 10) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("账本上还有 \(pending) 金币没拿")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(PetTheme.deep)
                        Text("攒着不会丢，日报里也能收")
                            .font(.system(size: 9.5))
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    Button {
                        takePending()
                    } label: {
                        Text("收下")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 14)
                            .padding(.vertical, 8)
                            .background(Capsule().fill(PetTheme.mid))
                    }
                    .buttonStyle(.plain)
                }
                .padding(12)
                .background(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .fill(Color(red: 1.0, green: 0.97, blue: 0.88))
                )
            }

            Text("店里没人守也不影响：每天按到店的客人日结，第二天进账本。")
                .font(.system(size: 10))
                .foregroundStyle(.secondary)
        }
    }

    private func stat(_ title: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.system(size: 9.5))
                .foregroundStyle(.secondary)
            Text(value)
                .font(.system(size: 14, weight: .bold, design: .rounded))
                .foregroundStyle(PetTheme.deep)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(.white.opacity(0.75)))
    }

    @ViewBuilder
    private func upgradeRow(level: Int, lifetime: Int) -> some View {
        let goal = level == 1 ? 30 : 80
        if level < 3 {
            VStack(alignment: .leading, spacing: 5) {
                HStack {
                    Text("再接待 \(max(0, goal - lifetime)) 位客人，升到 Lv.\(level + 1)")
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.7))
                    Spacer()
                    Text("\(lifetime) / \(goal)")
                        .font(.system(size: 10))
                        .foregroundStyle(.secondary)
                }
                ProgressView(value: Double(min(lifetime, goal)), total: Double(goal))
                    .tint(PetTheme.mid)
            }
        } else {
            Text("已经经营成镇上的老店，客人都认得这里。")
                .font(.system(size: 11))
                .foregroundStyle(PetTheme.deep.opacity(0.6))
        }
    }

    private func takePending() {
        let amount = town.collectPendingRevenue()
        guard amount > 0 else { return }
        care.coins += amount
        CareStore.save(care)
        UINotificationFeedbackGenerator().notificationOccurred(.success)
    }

    // MARK: 操作

    private func buy(_ plot: TownPlot) {
        guard !plot.owned, care.coins >= plot.price else { return }
        care.coins -= plot.price
        care.diary.insert(CareDiary(date: .now, text: "在\(town.blueprint.name)买下了「\(plot.title)」"), at: 0)
        if care.diary.count > 80 { care.diary.removeLast(care.diary.count - 80) }
        CareStore.save(care)
        town.markOwned(plot.id)
        UINotificationFeedbackGenerator().notificationOccurred(.success)
    }

    private func build(_ plot: TownPlot, shop: TownShop) {
        guard care.coins >= shop.cost else { return }
        care.coins -= shop.cost
        care.diary.insert(CareDiary(date: .now, text: "在\(town.blueprint.name)开了一家\(shop.name)"), at: 0)
        if care.diary.count > 80 { care.diary.removeLast(care.diary.count - 80) }
        CareStore.save(care)
        town.build(plot.id, shop: shop)
        justBuilt = true
        UINotificationFeedbackGenerator().notificationOccurred(.success)
    }
}

// MARK: - 居民面板

private struct TownResidentPanel: View {
    let state: PetState
    let id: String
    @ObservedObject var town: TownMapModel
    var onSelect: () -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var showChat = false

    private var profile: CharacterProfile? { CharacterCatalog.profile(id) }
    private var data: CharacterState { state.state(id) }

    var body: some View {
        VStack(spacing: 12) {
            Capsule()
                .fill(Color.black.opacity(0.12))
                .frame(width: 36, height: 4)
                .padding(.top, 8)

            if let profile {
                Image(profile.asset(for: .idle, skin: state.skins[id]))
                    .resizable()
                    .interpolation(.high)
                    .scaledToFit()
                    .frame(height: 104)
            }

            Text(state.name(of: id))
                .font(.system(size: 20, weight: .bold))
                .foregroundStyle(PetTheme.deep)

            Text("Lv.\(data.level) · \(CareCatalog.title(for: data.affection)) · 亲密度 \(data.affection)")
                .font(.system(size: 11))
                .foregroundStyle(.secondary)

            if let address = AddressBook.address(of: id) {
                VStack(spacing: 2) {
                    HStack(spacing: 3) {
                        Image(systemName: "location.fill")
                            .font(.system(size: 8, weight: .semibold))
                        Text("此刻在 \(town.statusText(id))")
                    }
                    .font(.system(size: 10.5, weight: .medium))
                    .foregroundStyle(PetTheme.mid.opacity(0.9))

                    Text("家 \(address.short) \(address.building) \(address.floor) 楼 \(address.door) 室")
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
            }

            if let profile {
                Text(profile.line(for: state.mood(id), owner: state.ownerName))
                    .font(.system(size: 12))
                    .multilineTextAlignment(.center)
                    .foregroundStyle(PetTheme.deep.opacity(0.65))
                    .padding(.horizontal, 20)
                    .lineLimit(3)
                    .fixedSize(horizontal: false, vertical: true)
            }

            HStack(spacing: 10) {
                Button {
                    town.sayHi(id)
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                } label: {
                    Text("打个招呼")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                }

                Button {
                    onSelect()
                } label: {
                    Text("去她家")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(Capsule().fill(PetTheme.mid))
                }
            }

            Button {
                showChat = true
            } label: {
                Text("聊两句")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
            }
            .padding(.bottom, 10)
        }
        .presentationDetents([.height(430)])
        .presentationDragIndicator(.hidden)
        .fullScreenCover(isPresented: $showChat) {
            ChatView(characterID: id)
        }
    }
}
