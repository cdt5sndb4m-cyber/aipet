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
    /// 累计收获次数，换种子也不会清空。
    var harvests: Int = 0
}

enum GardenStore {
    private static let key = "pet.garden.v1"

    static func load() -> GardenPlot {
        guard let data = UserDefaults.standard.data(forKey: key),
              let plot = try? JSONDecoder().decode(GardenPlot.self, from: data) else {
            return GardenPlot()
        }
        return plot
    }

    static func save(_ plot: GardenPlot) {
        guard let data = try? JSONEncoder().encode(plot) else { return }
        UserDefaults.standard.set(data, forKey: key)
    }
}
