import Foundation

// MARK: - 阳台小园

struct GardenSeed: Identifiable {
    let id: String
    let name: String
    let emoji: String
    let days: Int
    let cost: Int
    let coins: Int
    let affection: Int
    let exp: Int
    let unlockHarvests: Int
    let line: String
}

enum GardenCatalog {
    static let seeds: [GardenSeed] = [
        GardenSeed(
            id: "tomato",
            name: "小番茄",
            emoji: "🍅",
            days: 3,
            cost: 20,
            coins: 55,
            affection: 3,
            exp: 8,
            unlockHarvests: 0,
            line: "小番茄红了一串，她洗了两颗，一颗塞进你嘴里。"
        ),
        GardenSeed(
            id: "sunflower",
            name: "向日葵",
            emoji: "🌻",
            days: 4,
            cost: 30,
            coins: 90,
            affection: 4,
            exp: 12,
            unlockHarvests: 2,
            line: "向日葵朝着窗外的光转过去，她搬了把椅子坐在旁边看。"
        ),
        GardenSeed(
            id: "moonflower",
            name: "月光花",
            emoji: "🌙",
            days: 5,
            cost: 50,
            coins: 160,
            affection: 6,
            exp: 18,
            unlockHarvests: 6,
            line: "月光花在夜里慢慢开了，她把灯关小，怕惊到它。"
        )
    ]

    static func seed(_ id: String?) -> GardenSeed? {
        guard let id else { return nil }
        return seeds.first { $0.id == id }
    }
}

struct GardenPlot: Codable {
    var seedID: String?
    var plantedAt: Date?
    /// 已经浇过水的天数；种下当天算第一天。
    var growthDays: Int = 0
    var lastWateredDay: String = ""
}

struct GardenState: Codable {
    var plots: [GardenPlot] = [GardenPlot(), GardenPlot(), GardenPlot()]
    var totalHarvests: Int = 0
    var harvestedSeeds: [String] = []

    /// 收获 3 次开第二只盆，10 次开第三只。
    var unlockedPlots: Int {
        if totalHarvests >= 10 { return 3 }
        if totalHarvests >= 3 { return 2 }
        return 1
    }

    var nextUnlockHint: String {
        switch unlockedPlots {
        case 1: return "再收获 \(max(0, 3 - totalHarvests)) 次开第二只花盆"
        case 2: return "再收获 \(max(0, 10 - totalHarvests)) 次开第三只花盆"
        default: return "三只花盆都开了"
        }
    }
}

enum GardenStore {
    private static let key = "pet.garden.v2"
    private static let legacyKey = "pet.garden.v1"

    static func load() -> GardenState {
        if let data = UserDefaults.standard.data(forKey: key),
           let state = try? JSONDecoder().decode(GardenState.self, from: data) {
            return normalized(state)
        }

        // 从单花盆版本迁移：保住正在种的那一盆和累计收获。
        if let data = UserDefaults.standard.data(forKey: legacyKey),
           let old = try? JSONDecoder().decode(LegacyGardenPlot.self, from: data) {
            var state = GardenState()
            state.plots[0] = GardenPlot(
                seedID: old.seedID,
                plantedAt: old.plantedAt,
                growthDays: old.growthDays,
                lastWateredDay: old.lastWateredDay
            )
            state.totalHarvests = old.harvests
            save(state)
            return state
        }

        return GardenState()
    }

    static func save(_ state: GardenState) {
        guard let data = try? JSONEncoder().encode(normalized(state)) else { return }
        UserDefaults.standard.set(data, forKey: key)
    }

    private static func normalized(_ state: GardenState) -> GardenState {
        var value = state
        while value.plots.count < 3 {
            value.plots.append(GardenPlot())
        }
        if value.plots.count > 3 {
            value.plots = Array(value.plots.prefix(3))
        }
        return value
    }

    private struct LegacyGardenPlot: Codable {
        var seedID: String?
        var plantedAt: Date?
        var growthDays: Int = 0
        var lastWateredDay: String = ""
        var harvests: Int = 0
    }
}
