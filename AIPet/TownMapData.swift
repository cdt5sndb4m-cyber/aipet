import SwiftUI

/// 一张镇街地图的静态内容：活动圈、片区、地标、地块、家。
/// 现在读 App 内置的 JSON；以后联网时，换成服务端下发的同一份结构即可，
/// 渲染层不用改。
struct TownMapDocument: Decodable {
    struct Zone: Decodable {
        let id: String
        let name: String
        let x: Double
        let y: Double
        let w: Double
        let h: Double

        var rect: CGRect { CGRect(x: x, y: y, width: w, height: h) }
    }

    struct Area: Decodable {
        let id: String
        let text: String
        let rgb: [Double]
        let x: Double
        let y: Double

        var color: Color {
            guard rgb.count >= 3 else { return .gray }
            return Color(red: rgb[0], green: rgb[1], blue: rgb[2])
        }
    }

    struct Pin: Decodable {
        let id: String
        let emoji: String
        let text: String
        let x: Double
        let y: Double
    }

    struct Home: Decodable {
        let id: String
        let x: Double
        let y: Double
    }

    struct Plot: Decodable {
        let id: String
        let title: String
        let area: String
        let x: Double
        let y: Double
        let price: Int
    }

    let schema: Int
    let id: String
    let name: String
    let zones: [Zone]
    let areas: [Area]
    let pins: [Pin]
    let homes: [Home]
    let plots: [Plot]
}

/// 地图数据来源。目前只有 bundle；接服务器时新增一种 provider，
/// 上层拿到的仍然是 TownMapDocument。
enum TownMapStore {
    static func bundled(_ id: String) -> TownMapDocument? {
        guard let name = bundledName(for: id),
              let url = Bundle.main.url(forResource: name, withExtension: "json"),
              let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(TownMapDocument.self, from: data)
    }

    /// 以后服务器下发时，这个入口改成异步拉取 + 本地缓存。
    static let bay: TownMapDocument? = bundled("bay_town")

    private static func bundledName(for id: String) -> String? {
        switch id {
        case "bay_town": return "TownMapBay"
        default: return nil
        }
    }
}
