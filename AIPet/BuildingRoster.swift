import Foundation

/// 片区里有些建筑没有街道门牌（松园小区、学生宿舍、第一教学楼……）。
/// 这里给它们补一栋“能进去的楼”：楼层、房间和本地住户都由名字稳定生成，
/// 不依赖随机数，下次打开还是同一批人。
enum BuildingRoster {
    private enum Style {
        case family
        case dorm
        case classroom
        case lab
        case library
        case clinic
        case kitchen
        case shopFloor
        case station
        case office
    }

    private struct Spec {
        let floors: Int
        let unitsPerFloor: Int
        let occupancy: Int
        let style: Style
    }

    static func building(for item: AreaBuilding, blueprint: TownBlueprint, area: TownAreaLabel) -> Building? {
        guard let spec = spec(for: item) else { return nil }
        var rng = Seeded(seed: "\(blueprint.regionID)|\(area.id)|\(item.name)")
        var units: [BuildingUnit] = []

        for floor in 1...spec.floors {
            for unitIndex in 1...spec.unitsPerFloor {
                let door = "\(floor)0\(unitIndex)"
                if rng.int(100) < spec.occupancy {
                    let spot = occupant(style: spec.style, blueprint: blueprint, item: item,
                                        floor: floor, unit: unitIndex, door: door, rng: &rng)
                    units.append(BuildingUnit(door: door, floor: floor, spot: spot))
                } else {
                    units.append(BuildingUnit(door: door, floor: floor, spot: nil))
                }
            }
        }

        return Building(
            roadID: "area-\(item.id)",
            roadName: "\(blueprint.name)·\(area.text)",
            name: item.name,
            floorCount: spec.floors,
            units: units
        )
    }

    static func unitWord(for item: AreaBuilding) -> String {
        let kind = item.kind
        if kind.contains("小区") || kind.contains("社区") || kind.contains("住宅") || kind.contains("居民楼")
            || kind.contains("木屋") || kind.contains("山居") || kind.contains("院落") {
            return "户"
        }
        if kind.contains("宿舍") || kind.contains("教学楼") || kind.contains("中学") || kind == "学校"
            || kind.contains("实验楼") || kind.contains("图书馆") {
            return "间"
        }
        if kind.contains("食堂") { return "个窗口" }
        if kind.contains("饭店") || kind.contains("咖啡") || kind.contains("书店") || kind.contains("药店")
            || kind.contains("商铺") || kind.contains("铺面") || kind.contains("便利店") || kind.contains("售楼") {
            return "个铺面"
        }
        return "处"
    }

    private static func spec(for item: AreaBuilding) -> Spec? {
        let kind = item.kind
        if kind.contains("小区") || kind.contains("社区") || kind.contains("住宅") || kind.contains("居民楼") {
            return Spec(floors: 6, unitsPerFloor: 2, occupancy: 84, style: .family)
        }
        if kind.contains("宿舍") {
            return Spec(floors: 6, unitsPerFloor: 4, occupancy: 92, style: .dorm)
        }
        if kind.contains("教学楼") || kind.contains("中学") || kind == "学校" {
            return Spec(floors: 4, unitsPerFloor: 4, occupancy: 100, style: .classroom)
        }
        if kind.contains("实验楼") {
            return Spec(floors: 4, unitsPerFloor: 3, occupancy: 82, style: .lab)
        }
        if kind.contains("图书馆") {
            return Spec(floors: 5, unitsPerFloor: 3, occupancy: 80, style: .library)
        }
        if kind.contains("医院") {
            return Spec(floors: 5, unitsPerFloor: 4, occupancy: 100, style: .clinic)
        }
        if kind.contains("食堂") {
            return Spec(floors: 2, unitsPerFloor: 3, occupancy: 100, style: .kitchen)
        }
        if kind.contains("饭店") || kind.contains("咖啡") || kind.contains("书店") || kind.contains("药店")
            || kind.contains("商铺") || kind.contains("铺面") || kind.contains("便利店") || kind.contains("售楼") {
            return Spec(floors: 1, unitsPerFloor: 3, occupancy: 100, style: .shopFloor)
        }
        if kind.contains("地铁") {
            return Spec(floors: 2, unitsPerFloor: 3, occupancy: 100, style: .station)
        }
        if kind.contains("银行") || kind.contains("政务") || kind.contains("快递") {
            return Spec(floors: 2, unitsPerFloor: 3, occupancy: 90, style: .office)
        }
        if kind.contains("木屋") || kind.contains("山居") || kind.contains("渔家小院") || kind.contains("院落") {
            return Spec(floors: 2, unitsPerFloor: 2, occupancy: 76, style: .family)
        }
        return nil
    }

    private static func occupant(style: Style, blueprint: TownBlueprint, item: AreaBuilding,
                                 floor: Int, unit: Int, door: String, rng: inout Seeded) -> RoadSpot {
        let number = floor * 100 + unit
        let surname = surnames(for: blueprint.template)[rng.int(surnames(for: blueprint.template).count)]
        let name: String
        let detail: String

        switch style {
        case .family:
            let kinds = ["\(surname)家", "\(surname)师傅一家", "\(surname)阿婆", "\(surname)先生", "\(surname)小姐"]
            name = kinds[rng.int(kinds.count)]
            let habits = habits(for: blueprint.template)
            detail = "住了 \(6 + rng.int(22)) 年，\(habits[rng.int(habits.count)])。"
        case .dorm:
            let given = ["小雨", "阿哲", "小满", "安安", "阿禾", "小北", "阿岑", "小满"]
            name = "\(surname)\(given[rng.int(given.count)])"
            detail = "\(blueprint.name)的学生，\(4 + rng.int(2)) 个人一间，桌上全是书。"
        case .classroom:
            let grades = ["高一", "高二", "高三", "初一", "初二", "初三"]
            name = "\(grades[min(floor - 1, grades.count - 1)]) \(unit) 班"
            detail = "黑板上还留着上一节的板书，窗台上摆着几盆绿萝。"
        case .lab:
            let labs = ["物理实验室", "化学实验室", "生物实验室"]
            name = labs[(unit - 1) % labs.count]
            detail = "台面上摆着仪器和没写完的实验记录，靠窗那台总有人排队。"
        case .library:
            let rooms = ["借阅大厅", "自习室", "海景阅览区", "旧报库", "地方志室", "期刊室", "儿童阅览室", "整理间"]
            name = rooms[((floor - 1) * 3 + unit - 1) % rooms.count]
            detail = "很安静，只能听见翻书和椅子挪动的声音。"
        case .clinic:
            let rooms = ["挂号大厅", "内科诊室", "输液室", "药房", "外科诊室", "儿科诊室",
                         "检验科", "影像科", "手术室", "住院部 1 病区", "住院部 2 病区",
                         "护士站", "医生办公室", "留观室", "缴费窗口", "后勤库房"]
            name = rooms[((floor - 1) * 4 + unit - 1) % rooms.count]
            detail = "走廊里有着消毒水的味道，尽头的灯一直亮着。"
        case .kitchen:
            let rooms = ["一楼窗口", "二楼小炒", "后厨", "面点间", "洗碗间", "仓库"]
            name = rooms[((floor - 1) * 3 + unit - 1) % rooms.count]
            detail = "饭点最忙，锅铲声和刷卡声混在一起。"
        case .shopFloor:
            let rooms = ["店堂", "柜台", "后厨", "仓库", "二楼包间", "门口外摆"]
            name = rooms[((floor - 1) * 3 + unit - 1) % rooms.count]
            detail = "灯开着，柜台上还摊着今天的账本。"
        case .station:
            let rooms = ["站厅", "客服中心", "站台", "安检口", "便利店", "出入口"]
            name = rooms[((floor - 1) * 3 + unit - 1) % rooms.count]
            detail = "广播在报下一班车，风从出入口灌进来。"
        case .office:
            let rooms = ["办事大厅", "办公室", "档案室", "会议室", "值班室", "库房"]
            name = rooms[((floor - 1) * 3 + unit - 1) % rooms.count]
            detail = "窗口开着，桌上摞着表格和一盆小小的绿植。"
        }

        let kind: RoadSpotKind = (style == .family || style == .dorm) ? .neighbor : .facility
        return RoadSpot(
            number: number,
            name: name,
            kind: kind,
            detail: detail,
            characterID: nil,
            building: item.name,
            floor: floor,
            door: door
        )
    }

    /// 本地住户的作息：按名字稳定分到早班、晚班或夜班，夜里大多数人在家。
    static func isHome(name: String, at hour: Int) -> Bool {
        var rng = Seeded(seed: "resident|\(name)")
        let shift = rng.int(4)
        let start: Int
        let end: Int
        switch shift {
        case 0: start = 8; end = 18
        case 1: start = 10; end = 20
        case 2: start = 7; end = 16
        default: start = 20; end = 4
        }
        let working: Bool
        if start < end {
            working = hour >= start && hour < end
        } else {
            working = hour >= start || hour < end
        }
        return !working
    }

    private static func surnames(for template: TownTemplate) -> [String] {
        switch template {
        case .bay: return ["林", "陈", "周", "沈", "顾", "叶", "蔡", "吴"]
        case .oldPort: return ["陈", "王", "李", "周", "徐", "孙", "顾"]
        case .coast: return ["海", "渔", "陈", "林", "郑", "黄", "许"]
        case .mountain: return ["叶", "茶", "林", "吴", "程", "方", "江"]
        case .forest: return ["林", "枫", "池", "顾", "温", "陆", "苏"]
        }
    }

    private static func habits(for template: TownTemplate) -> [String] {
        switch template {
        case .bay: return ["门口总晒着鱼干", "阳台种满了花", "晚上会搬椅子在楼下乘凉"]
        case .oldPort: return ["门口的自行车修了又修", "灶上总炖着汤", "爱在巷口和人下棋"]
        case .coast: return ["门口补渔网", "清早出海", "屋檐下挂着一串贝壳"]
        case .mountain: return ["门口晒着笋干", "灶间总有茶香", "下雨天会收留路过的猫"]
        case .forest: return ["院里堆着柴火", "养了一只会跟路的狗", "秋天扫不完枫叶"]
        }
    }

    private struct Seeded {
        private var state: UInt64

        init(seed: String) {
            var hash: UInt64 = 1469598103934665603
            for byte in seed.utf8 {
                hash ^= UInt64(byte)
                hash = hash &* 1099511628211
            }
            state = hash == 0 ? 1 : hash
        }

        mutating func int(_ upper: Int) -> Int {
            state = state &* 6364136223846793005 &+ 1442695040888963407
            return Int((state >> 33) % UInt64(max(upper, 1)))
        }
    }
}
