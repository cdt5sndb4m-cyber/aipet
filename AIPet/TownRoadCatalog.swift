import Foundation

struct TownDoor {
    let road: TownRoad
    let spot: RoadSpot

    var numberText: String { spot.numberText }
}

/// 每个镇街的道路。海湾小镇用 AddressBook 里手工铺的九条路，
/// 其余镇街按模板生成三条街，沿街门牌来自生活设施。
enum TownRoadCatalog {
    static func roads(for townID: String) -> [TownRoad] {
        if townID == WorldCatalog.bayTownID { return AddressBook.roads }
        return byTown[townID] ?? []
    }

    /// 设施和沿街门牌是一一对应的；海湾小镇的老设施没有门牌数据，返回 nil。
    static func door(for facility: TownFacility) -> TownDoor? {
        for road in roads(for: facility.townID) {
            if let spot = road.spots.first(where: { $0.name == facility.name }) {
                return TownDoor(road: road, spot: spot)
            }
        }
        return nil
    }

    static func building(for facility: TownFacility) -> Building? {
        guard let door = door(for: facility) else { return nil }
        return AddressBook.building(road: door.road, name: door.spot.building)
    }

    static func road(_ id: String) -> TownRoad? {
        if let road = AddressBook.road(id) { return road }
        for roads in byTown.values {
            if let road = roads.first(where: { $0.id == id }) { return road }
        }
        return nil
    }

    private static let byTown: [String: [TownRoad]] = {
        var result: [String: [TownRoad]] = [:]
        for blueprint in TownBlueprintCatalog.all where blueprint.regionID != WorldCatalog.bayTownID {
            result[blueprint.regionID] = makeRoads(for: blueprint)
        }
        return result
    }()

    private static func makeRoads(for blueprint: TownBlueprint) -> [TownRoad] {
        let facilities = TownFacilityCatalog.facilities(for: blueprint.regionID)
        guard !facilities.isEmpty else { return [] }
        let short = shortName(blueprint.name)
        let names = roadNames(for: blueprint.template, short: short)
        let paths = roadPaths(for: blueprint.template)
        let chunks = chunk(facilities, into: 3)

        return names.enumerated().map { index, name in
            let path = paths[index % paths.count]
            let items = chunks[index]
            let spots = items.enumerated().map { spotIndex, facility -> RoadSpot in
                RoadSpot(
                    number: spotIndex * 2 + 1,
                    name: facility.name,
                    kind: spotKind(facility.kind),
                    detail: facility.detail,
                    characterID: nil,
                    building: "\(spotIndex + 1) 栋",
                    floor: 1,
                    door: "10\(spotIndex + 1)"
                )
            }
            return TownRoad(
                id: "\(blueprint.regionID)_road_\(index + 1)",
                name: name,
                block: blueprint.zoneNames[index % blueprint.zoneNames.count],
                note: roadNote(for: blueprint.template, short: short),
                x: path.first?.x ?? 0.5,
                y: path.first?.y ?? 0.5,
                spots: spots,
                linePoints: path
            )
        }
    }

    private static func chunk(_ items: [TownFacility], into count: Int) -> [[TownFacility]] {
        guard count > 0 else { return [] }
        var result = Array(repeating: [TownFacility](), count: count)
        for (index, item) in items.enumerated() {
            result[index % count].append(item)
        }
        return result
    }

    private static func spotKind(_ kind: FacilityKind) -> RoadSpotKind {
        switch kind {
        case .residence:
            return .neighbor
        case .restaurant, .market, .bank, .pharmacy, .cafe:
            return .shop
        default:
            return .facility
        }
    }

    private static func shortName(_ name: String) -> String {
        for suffix in ["街道", "小镇", "镇", "乡"] where name.hasSuffix(suffix) {
            return String(name.dropLast(suffix.count))
        }
        return name
    }

    private static func roadNames(for template: TownTemplate, short: String) -> [String] {
        switch template {
        case .bay:
            return []
        case .oldPort:
            return ["\(short)正街", "\(short)河沿路", "\(short)市场巷"]
        case .coast:
            return ["\(short)海堤路", "\(short)渔港路", "\(short)灯塔路"]
        case .mountain:
            return ["\(short)溪路", "\(short)茶山路", "\(short)石桥路"]
        case .forest:
            return ["\(short)环湖路", "\(short)汤泉路", "\(short)枫林路"]
        }
    }

    private static func roadNote(for template: TownTemplate, short: String) -> String {
        switch template {
        case .bay:
            return ""
        case .oldPort:
            return "\(short)最热闹的一条街。早上是菜场和送孩子的人，晚上是面馆和排档的灯，石板路被鞋底磨得发亮。"
        case .coast:
            return "沿着海堤走，一边是白墙橙瓦的渔家小楼，一边是停满船的港。涨潮时能听见水拍堤岸。"
        case .mountain:
            return "顺着溪水铺的石板路。雨天有雾，晴天能看见茶山，路边人家门口总晒着笋干和野茶。"
        case .forest:
            return "环湖的柏油路，早上有人跑步，傍晚有温泉旅馆的接驳车。秋天整条路都是枫叶。"
        }
    }

    private static func roadPaths(for template: TownTemplate) -> [[RoadPathPoint]] {
        switch template {
        case .bay:
            return []
        case .oldPort:
            return [
                [.init(x: 0.120, y: 0.300), .init(x: 0.280, y: 0.360), .init(x: 0.450, y: 0.420),
                 .init(x: 0.620, y: 0.460), .init(x: 0.820, y: 0.500)],
                [.init(x: 0.450, y: 0.180), .init(x: 0.440, y: 0.340), .init(x: 0.430, y: 0.500),
                 .init(x: 0.420, y: 0.660), .init(x: 0.400, y: 0.840)],
                [.init(x: 0.100, y: 0.620), .init(x: 0.240, y: 0.600), .init(x: 0.400, y: 0.580),
                 .init(x: 0.560, y: 0.560), .init(x: 0.740, y: 0.540)]
            ]
        case .coast:
            return [
                [.init(x: 0.120, y: 0.360), .init(x: 0.280, y: 0.400), .init(x: 0.460, y: 0.460),
                 .init(x: 0.640, y: 0.520), .init(x: 0.840, y: 0.580)],
                [.init(x: 0.300, y: 0.180), .init(x: 0.310, y: 0.340), .init(x: 0.320, y: 0.500),
                 .init(x: 0.330, y: 0.680), .init(x: 0.340, y: 0.860)],
                [.init(x: 0.480, y: 0.640), .init(x: 0.560, y: 0.700), .init(x: 0.660, y: 0.760),
                 .init(x: 0.780, y: 0.820)]
            ]
        case .mountain:
            return [
                [.init(x: 0.120, y: 0.380), .init(x: 0.280, y: 0.440), .init(x: 0.440, y: 0.500),
                 .init(x: 0.620, y: 0.560), .init(x: 0.820, y: 0.620)],
                [.init(x: 0.300, y: 0.160), .init(x: 0.340, y: 0.320), .init(x: 0.380, y: 0.480),
                 .init(x: 0.420, y: 0.640), .init(x: 0.460, y: 0.820)],
                [.init(x: 0.520, y: 0.280), .init(x: 0.600, y: 0.380), .init(x: 0.700, y: 0.480),
                 .init(x: 0.800, y: 0.560)]
            ]
        case .forest:
            return [
                [.init(x: 0.100, y: 0.700), .init(x: 0.240, y: 0.760), .init(x: 0.400, y: 0.800),
                 .init(x: 0.580, y: 0.820), .init(x: 0.780, y: 0.780)],
                [.init(x: 0.460, y: 0.140), .init(x: 0.480, y: 0.300), .init(x: 0.500, y: 0.460),
                 .init(x: 0.520, y: 0.620), .init(x: 0.540, y: 0.780)],
                [.init(x: 0.180, y: 0.460), .init(x: 0.300, y: 0.420), .init(x: 0.440, y: 0.380),
                 .init(x: 0.600, y: 0.340), .init(x: 0.780, y: 0.300)]
            ]
        }
    }
}
