import Foundation

/// 一个完整住址：市 → 区 → 镇/街道 → 路 → 号 → 栋 → 楼 → 室
struct TownAddress: Hashable {
    let city: String
    let district: String
    let town: String
    let road: String
    let number: Int
    let building: String     // "2 栋" / "A 栋"
    let floor: Int
    let door: String         // "301"

    var lineCity: String { "\(city) · \(district)" }
    var lineTown: String { town }
    var lineRoad: String { "\(road) \(number) 号" }
    var lineDoor: String { "\(building) \(floor) 楼 \(door) 室" }

    var numberText: String { "\(number) 号" }
    var roomText: String { "\(door) 室" }

    /// 一行短地址，用在卡片、气泡、地图标签
    var short: String { "\(road) \(number) 号" }

    /// 完整地址
    var full: String {
        "\(city)\(district)\(town)\(road)\(number)号\(building)\(floor)楼\(door)室"
    }

    /// 逐级阶梯，供地址页由上到下列出
    var steps: [(icon: String, label: String, value: String)] {
        [
            ("building.2.fill", "城市", "\(city) \(district)"),
            ("house.lodge.fill", "镇街", town),
            ("road.lanes", "道路", lineRoad),
            ("door.left.hand.open", "门牌", lineDoor)
        ]
    }
}

/// 沿街门牌的类型
enum RoadSpotKind: String, Hashable {
    case home
    case shop
    case neighbor
    case facility

    var icon: String {
        switch self {
        case .home: return "house.fill"
        case .shop: return "bag.fill"
        case .neighbor: return "person.2.fill"
        case .facility: return "building.columns.fill"
        }
    }

    var label: String {
        switch self {
        case .home: return "家"
        case .shop: return "店"
        case .neighbor: return "邻居"
        case .facility: return "公共"
        }
    }
}

/// 一个门牌
struct RoadSpot: Identifiable, Hashable {
    let number: Int
    /// 静态名字；住着 AI 娘的门牌留空，用运行时名字拼
    let name: String
    let kind: RoadSpotKind
    let detail: String
    let characterID: String?
    let building: String
    let floor: Int
    let door: String

    var id: String { characterID ?? "\(number)-\(name)" }

    var numberText: String { "\(number) 号" }
    var doorText: String { "\(building) \(floor) 楼 \(door) 室" }

    func displayName(characterName: String) -> String {
        characterID == nil ? name : "\(characterName)家"
    }
}

/// 一条路
struct TownRoad: Identifiable, Hashable {
    let id: String
    let name: String
    let block: String        // 所属街区，如「滨海区」
    let note: String
    let x: Double            // 在地图上的位置（归一化）
    let y: Double
    let spots: [RoadSpot]
    /// 非海湾小镇的生成道路直接把走向存在这里
    var linePoints: [RoadPathPoint] = []

    var sortedSpots: [RoadSpot] { spots.sorted { $0.number < $1.number } }

    var homeSpot: RoadSpot? { spots.first { $0.kind == .home } }

    var shopCount: Int { spots.filter { $0.kind == .shop }.count }

    /// 这条路在地图上的走向（归一化坐标），用来把路画到底图上
    var line: [RoadPathPoint] { linePoints.isEmpty ? (AddressBook.lines[id] ?? []) : linePoints }
}

/// 道路走向上的一个点
struct RoadPathPoint: Hashable {
    let x: Double
    let y: Double
}

enum AddressBook {
    static let cityName = "栖澜市"
    static let districtName = "海湾区"
    static let townName = "海湾小镇"

    static let roads: [TownRoad] = [
        TownRoad(
            id: "chaoxi", name: "潮汐路", block: "滨海区",
            note: "贴着栈桥的一条路，涨潮时浪会拍上路沿，路边全是鱼丸铺和晒网的竹架。",
            x: 0.375, y: 0.495,
            spots: [
                RoadSpot(number: 3, name: "老陈鱼丸铺", kind: .shop,
                         detail: "开了三十年的手打鱼丸，早上七点第一锅。", characterID: nil,
                         building: "1 栋", floor: 1, door: "101"),
                RoadSpot(number: 7, name: "", kind: .home,
                         detail: "窗朝海，阳台能看到整条栈桥。", characterID: "shen",
                         building: "2 栋", floor: 3, door: "301"),
                RoadSpot(number: 11, name: "潮汐书屋", kind: .shop,
                         detail: "只卖海洋和航海的书，老板养了一只三花猫。", characterID: nil,
                         building: "3 栋", floor: 1, door: "102"),
                RoadSpot(number: 15, name: "观潮台", kind: .facility,
                         detail: "退潮时可以下到礁石区，栏杆上挂满祈福的木牌。", characterID: nil,
                         building: "观景台", floor: 1, door: "001"),
                RoadSpot(number: 19, name: "周姨家", kind: .neighbor,
                         detail: "退休的灯塔看守人，晚上会在门口摇蒲扇。", characterID: nil,
                         building: "4 栋", floor: 2, door: "202")
            ]
        ),
        TownRoad(
            id: "heishi", name: "黑石巷", block: "老城区",
            note: "石板路被磨得发亮，两侧是黑石垒的老墙，巷子深处有铁匠铺的敲打声。",
            x: 0.070, y: 0.320,
            spots: [
                RoadSpot(number: 2, name: "老铁匠铺", kind: .shop,
                         detail: "还在手工打刀，门口挂着成排的镰刀和门环。", characterID: nil,
                         building: "1 栋", floor: 1, door: "101"),
                RoadSpot(number: 4, name: "", kind: .home,
                         detail: "二楼朝巷，窗台上摆着几把旧斧头。", characterID: "grok",
                         building: "2 栋", floor: 1, door: "102"),
                RoadSpot(number: 8, name: "旧货铺", kind: .shop,
                         detail: "什么都收，什么都卖，柜台底下压着半张老地图。", characterID: nil,
                         building: "3 栋", floor: 1, door: "101"),
                RoadSpot(number: 12, name: "巷口修表摊", kind: .shop,
                         detail: "一张小桌、一盏台灯，修一块表要三天。", characterID: nil,
                         building: "3 栋", floor: 1, door: "103")
            ]
        ),
        TownRoad(
            id: "zhonglou", name: "钟楼大道", block: "老城区",
            note: "从老城广场笔直穿过的主街，钟楼在路口，晚上整条街都是灯笼。",
            x: 0.300, y: 0.408,
            spots: [
                RoadSpot(number: 1, name: "老城钟楼", kind: .facility,
                         detail: "每小时敲一次，整点会多敲一下。", characterID: nil,
                         building: "钟楼", floor: 1, door: "001"),
                RoadSpot(number: 5, name: "", kind: .home,
                         detail: "顶楼，能看到广场和整条街的灯。", characterID: "qwen",
                         building: "1 栋", floor: 5, door: "501"),
                RoadSpot(number: 9, name: "织岸服装店", kind: .shop,
                         detail: "老板娘会改衣服，量体不用尺子。", characterID: nil,
                         building: "2 栋", floor: 1, door: "101"),
                RoadSpot(number: 13, name: "老城电影院", kind: .facility,
                         detail: "只有一个厅，放映机还是胶片的。", characterID: nil,
                         building: "影院", floor: 1, door: "001"),
                RoadSpot(number: 17, name: "老街面馆", kind: .shop,
                         detail: "雪菜黄鱼面，晚上七点后要排队。", characterID: nil,
                         building: "3 栋", floor: 1, door: "102")
            ]
        ),
        TownRoad(
            id: "beike", name: "贝壳路", block: "滨海区",
            note: "沿着沙滩的一条木栈道，夏天全是冲浪板，晚上排档会摆到沙子上。",
            x: 0.320, y: 0.585,
            spots: [
                RoadSpot(number: 6, name: "冲浪板租赁", kind: .shop,
                         detail: "按小时租，老板会免费教半小时。", characterID: nil,
                         building: "1 栋", floor: 1, door: "101"),
                RoadSpot(number: 22, name: "", kind: .home,
                         detail: "一楼带小院，门口永远晾着泳衣。", characterID: "gemini",
                         building: "3 栋", floor: 2, door: "203"),
                RoadSpot(number: 26, name: "海边排档", kind: .shop,
                         detail: "塑料凳、白炽灯，虾是活的。", characterID: nil,
                         building: "4 栋", floor: 1, door: "101"),
                RoadSpot(number: 30, name: "沙滩救生站", kind: .facility,
                         detail: "两把高脚椅，一面红旗，一台老望远镜。", characterID: nil,
                         building: "救生站", floor: 1, door: "001")
            ]
        ),
        TownRoad(
            id: "tushu", name: "图书馆路", block: "大学城",
            note: "两侧是梧桐和自习室，凌晨两点还有灯亮着的窗口。",
            x: 0.240, y: 0.770,
            spots: [
                RoadSpot(number: 1, name: "大学图书馆", kind: .facility,
                         detail: "六层，顶层有一整面朝海的窗。", characterID: nil,
                         building: "主楼", floor: 1, door: "001"),
                RoadSpot(number: 9, name: "", kind: .home,
                         detail: "四楼，书架从左墙一直顶到天花板。", characterID: "claude",
                         building: "6 栋", floor: 4, door: "402"),
                RoadSpot(number: 12, name: "打印店", kind: .shop,
                         detail: "论文装订五块，老板能背出所有学院的名字。", characterID: nil,
                         building: "2 栋", floor: 1, door: "101"),
                RoadSpot(number: 16, name: "通宵自习室", kind: .facility,
                         detail: "刷学生卡进，饮水机永远在响。", characterID: nil,
                         building: "3 栋", floor: 2, door: "201"),
                RoadSpot(number: 20, name: "学生食堂", kind: .shop,
                         detail: "二楼小炒，三楼面食，阿姨手不抖。", characterID: nil,
                         building: "食堂", floor: 1, door: "001")
            ]
        ),
        TownRoad(
            id: "boli", name: "玻璃塔路", block: "海滨新城",
            note: "刚铺好的柏油路，两侧是玻璃幕墙和还没拆的脚手架。",
            x: 0.700, y: 0.660,
            spots: [
                RoadSpot(number: 66, name: "新港便利店", kind: .shop,
                         detail: "24 小时，值夜班的店员在看书。", characterID: nil,
                         building: "1 栋", floor: 1, door: "101"),
                RoadSpot(number: 88, name: "", kind: .home,
                         detail: "二十一楼，落地窗对着整个海湾。", characterID: "gpt",
                         building: "A 栋", floor: 21, door: "2101"),
                RoadSpot(number: 92, name: "云端咖啡", kind: .shop,
                         detail: "开在裙楼顶层，露台能看到塔吊在转。", characterID: nil,
                         building: "B 栋", floor: 3, door: "301"),
                RoadSpot(number: 100, name: "新城物业", kind: .facility,
                         detail: "报修、快递、装修备案都在这，窗口只开两个。", characterID: nil,
                         building: "C 栋", floor: 1, door: "101")
            ]
        ),
        TownRoad(
            id: "dengshou", name: "灯守路", block: "灯塔街道",
            note: "岬角上唯一的一条路，风大，两侧只有礁石和一排矮房。",
            x: 0.860, y: 0.390,
            spots: [
                RoadSpot(number: 1, name: "", kind: .home,
                         detail: "离灯塔最近的一栋，夜里能听见灯机的转动声。", characterID: "kimi",
                         building: "1 栋", floor: 1, door: "101"),
                RoadSpot(number: 2, name: "灯塔值班室", kind: .facility,
                         detail: "记录本上写着一百多年的天气。", characterID: nil,
                         building: "值班室", floor: 1, door: "001"),
                RoadSpot(number: 5, name: "礁石茶摊", kind: .shop,
                         detail: "只有一张桌子，茶是咸的。", characterID: nil,
                         building: "1 栋", floor: 1, door: "102"),
                RoadSpot(number: 9, name: "观岛平台", kind: .facility,
                         detail: "晴天能看到南屿县的岛影。", characterID: nil,
                         building: "平台", floor: 1, door: "001")
            ]
        ),
        TownRoad(
            id: "yunshang", name: "云上小路", block: "西山",
            note: "从梯田顶上绕下来的一条土路，早上会漫过云，路边的茶垄一层压一层。",
            x: 0.095, y: 0.180,
            spots: [
                RoadSpot(number: 3, name: "", kind: .home,
                         detail: "背靠茶山，院子里晒着一簸箕茶叶。", characterID: "glm",
                         building: "1 栋", floor: 2, door: "201"),
                RoadSpot(number: 6, name: "茶农老李家", kind: .neighbor,
                         detail: "采了四十年茶，手上有洗不掉的青色。", characterID: nil,
                         building: "2 栋", floor: 1, door: "101"),
                RoadSpot(number: 9, name: "云岭茶铺", kind: .shop,
                         detail: "只卖当季的云雾茶，可以坐下喝一碗。", characterID: nil,
                         building: "1 栋", floor: 1, door: "101"),
                RoadSpot(number: 12, name: "梯田观景台", kind: .facility,
                         detail: "木板搭的台子，看日出最好的位置。", characterID: nil,
                         building: "平台", floor: 1, door: "001")
            ]
        ),
        TownRoad(
            id: "xingang", name: "新港路", block: "海滨新城",
            note: "工地边上的临时路，水泥车和塔吊昼夜不停，路边是铁皮食堂。",
            x: 0.640, y: 0.850,
            spots: [
                RoadSpot(number: 55, name: "工地食堂", kind: .shop,
                         detail: "十块钱一份，米饭管够。", characterID: nil,
                         building: "1 栋", floor: 1, door: "101"),
                RoadSpot(number: 66, name: "", kind: .home,
                         detail: "三楼朝工地，窗户关不严，但她不介意。", characterID: "doubao",
                         building: "5 栋", floor: 3, door: "302"),
                RoadSpot(number: 70, name: "建材仓库", kind: .facility,
                         detail: "钢筋、水泥、脚手架扣件，登记才能进。", characterID: nil,
                         building: "仓库", floor: 1, door: "001"),
                RoadSpot(number: 74, name: "塔吊指挥室", kind: .facility,
                         detail: "对讲机里全天都是「落、落、再落一点」。", characterID: nil,
                         building: "指挥室", floor: 1, door: "001")
            ]
        )
    ]

    /// 九条路在地图上的走向。首点是路牌位置，其余点顺着底图上的街巷铺开。
    static let lines: [String: [RoadPathPoint]] = [
        "chaoxi": [
            RoadPathPoint(x: 0.255, y: 0.445),
            RoadPathPoint(x: 0.330, y: 0.475),
            RoadPathPoint(x: 0.420, y: 0.505),
            RoadPathPoint(x: 0.500, y: 0.518)
        ],
        "heishi": [
            RoadPathPoint(x: 0.058, y: 0.265),
            RoadPathPoint(x: 0.062, y: 0.290),
            RoadPathPoint(x: 0.078, y: 0.345),
            RoadPathPoint(x: 0.095, y: 0.400)
        ],
        "zhonglou": [
            RoadPathPoint(x: 0.285, y: 0.285),
            RoadPathPoint(x: 0.292, y: 0.360),
            RoadPathPoint(x: 0.300, y: 0.430),
            RoadPathPoint(x: 0.318, y: 0.505)
        ],
        "beike": [
            RoadPathPoint(x: 0.255, y: 0.625),
            RoadPathPoint(x: 0.300, y: 0.600),
            RoadPathPoint(x: 0.360, y: 0.588),
            RoadPathPoint(x: 0.415, y: 0.605)
        ],
        "tushu": [
            RoadPathPoint(x: 0.075, y: 0.745),
            RoadPathPoint(x: 0.160, y: 0.762),
            RoadPathPoint(x: 0.260, y: 0.778),
            RoadPathPoint(x: 0.345, y: 0.792)
        ],
        "boli": [
            RoadPathPoint(x: 0.665, y: 0.600),
            RoadPathPoint(x: 0.680, y: 0.625),
            RoadPathPoint(x: 0.705, y: 0.685),
            RoadPathPoint(x: 0.725, y: 0.755)
        ],
        "dengshou": [
            RoadPathPoint(x: 0.795, y: 0.325),
            RoadPathPoint(x: 0.835, y: 0.365),
            RoadPathPoint(x: 0.875, y: 0.410),
            RoadPathPoint(x: 0.905, y: 0.455)
        ],
        "yunshang": [
            RoadPathPoint(x: 0.022, y: 0.155),
            RoadPathPoint(x: 0.070, y: 0.175),
            RoadPathPoint(x: 0.120, y: 0.195),
            RoadPathPoint(x: 0.175, y: 0.215)
        ],
        "xingang": [
            RoadPathPoint(x: 0.545, y: 0.815),
            RoadPathPoint(x: 0.600, y: 0.840),
            RoadPathPoint(x: 0.665, y: 0.862),
            RoadPathPoint(x: 0.725, y: 0.885)
        ]
    ]

    // MARK: - 地点坐标

    /// 门牌沿这条路均匀铺开时的位置
    static func point(of road: TownRoad, index: Int, count: Int) -> RoadPathPoint {
        let pts = road.line
        guard pts.count > 1 else { return RoadPathPoint(x: road.x, y: road.y) }
        let safeCount = max(count, 1)
        let t = (Double(index) + 0.5) / Double(safeCount)
        return pointAlong(pts, t: t)
    }

    /// 离某个坐标最近的门牌，用于「她此刻在哪」
    static func nearestSpot(x: Double, y: Double, maxDistance: Double = 0.075) -> (road: TownRoad, spot: RoadSpot)? {
        var bestDistance = Double.greatestFiniteMagnitude
        var best: (TownRoad, RoadSpot)?
        for road in roads {
            let spots = road.sortedSpots
            for (index, spot) in spots.enumerated() {
                let p = point(of: road, index: index, count: spots.count)
                let d = hypot(p.x - x, p.y - y)
                if d < bestDistance {
                    bestDistance = d
                    best = (road, spot)
                }
            }
        }
        guard let best, bestDistance <= maxDistance else { return nil }
        return (best.0, best.1)
    }

    private static func pointAlong(_ pts: [RoadPathPoint], t: Double) -> RoadPathPoint {
        guard pts.count > 1 else { return pts.first ?? RoadPathPoint(x: 0.5, y: 0.5) }
        var lengths: [Double] = []
        var total = 0.0
        for i in 1..<pts.count {
            let d = hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
            lengths.append(d)
            total += d
        }
        guard total > 0 else { return pts[0] }
        var target = min(max(t, 0), 1) * total
        for i in 0..<lengths.count {
            let segment = lengths[i]
            if target <= segment || i == lengths.count - 1 {
                let f = segment > 0 ? min(target / segment, 1) : 0
                return RoadPathPoint(
                    x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
                    y: pts[i].y + (pts[i + 1].y - pts[i].y) * f
                )
            }
            target -= segment
        }
        return pts[pts.count - 1]
    }

    /// 沿街店铺的营业信息，key 为 "路id-号"
    static let shops: [String: ShopInfo] = [
        "chaoxi-3": ShopInfo(hours: "06:30 - 13:00", open: 6, close: 13,
                             signature: "手打鱼丸汤 8 元", keeper: "陈师傅",
                             note: "三十年的老摊，早上第一锅汤最清。小鲸每天来一碗，不要葱。"),
        "chaoxi-11": ShopInfo(hours: "10:00 - 20:00", open: 10, close: 20,
                              signature: "航海旧书、海图", keeper: "阿禾",
                              note: "只卖海和船的书。柜台玻璃下压着小鲸寄卖的一枚贝壳，标价写着「不卖」。"),
        "chaoxi-15": ShopInfo(hours: "全天开放", open: 0, close: 24,
                              signature: "看海、看栈桥", keeper: "市政",
                              note: "栏杆上挂满木牌。退潮能下到礁石，风大的时候站不稳。",
                              alwaysOpen: true),
        "heishi-2": ShopInfo(hours: "08:00 - 17:00", open: 8, close: 17,
                             signature: "手打菜刀、门环", keeper: "老铁",
                             note: "炉子一年到头不熄。小格来配过一次斧柄，被夸了手劲。"),
        "heishi-8": ShopInfo(hours: "09:00 - 18:00", open: 9, close: 18,
                             signature: "旧货、旧地图、旧钟", keeper: "胖姐",
                             note: "什么都收。小格在这儿淘到过半张海图，缺的那半在灯塔。"),
        "heishi-12": ShopInfo(hours: "10:00 - 16:00", open: 10, close: 16,
                              signature: "修表、换电池", keeper: "老周",
                              note: "一张小桌一盏灯，修一块表要三天，但他从不误期。"),
        "zhonglou-9": ShopInfo(hours: "09:30 - 21:00", open: 9, close: 21,
                               signature: "改衣、量体", keeper: "织岸",
                               note: "量体不用尺子，看一眼就报数。小千的裙子都在这儿改。"),
        "zhonglou-13": ShopInfo(hours: "14:00 - 23:00", open: 14, close: 23,
                                signature: "胶片放映，两场", keeper: "老麦",
                                note: "只有一个厅，椅子是木头的。散场后他会站在门口抽烟。"),
        "zhonglou-17": ShopInfo(hours: "06:00 - 20:00", open: 6, close: 20,
                                signature: "雪菜黄鱼面 12 元", keeper: "阿婆",
                                note: "汤是前一天熬的。七点以后要排队，熟客都坐里间。"),
        "beike-6": ShopInfo(hours: "08:00 - 18:00", open: 8, close: 18,
                            signature: "冲浪板 20 元/小时", keeper: "阿海",
                            note: "租板免费教半小时。小双的板常年存在最里面那格。"),
        "beike-26": ShopInfo(hours: "17:00 - 01:00", open: 17, close: 1,
                             signature: "椒盐皮皮虾 38 元", keeper: "大勇",
                             note: "塑料凳、白炽灯，虾是活的。风一吹塑料布就哗哗响。"),
        "tushu-12": ShopInfo(hours: "08:30 - 19:00", open: 8, close: 19,
                             signature: "论文装订 5 元", keeper: "小赵",
                             note: "能背出所有学院的名字，也记得谁延毕了。"),
        "tushu-16": ShopInfo(hours: "24 小时", open: 0, close: 24,
                             signature: "通宵自习", keeper: "学校",
                             note: "刷学生卡进。凌晨三点还有四个位置亮着灯。",
                             alwaysOpen: true),
        "tushu-20": ShopInfo(hours: "06:30 - 21:00", open: 6, close: 21,
                             signature: "二楼小炒、三楼面食", keeper: "食堂",
                             note: "阿姨手不抖。八点后只剩面和汤。"),
        "boli-66": ShopInfo(hours: "24 小时", open: 0, close: 24,
                            signature: "关东煮、热咖啡", keeper: "夜班店员",
                            note: "值夜班的那个总在看书，结账时才抬头。",
                            alwaysOpen: true),
        "boli-92": ShopInfo(hours: "09:00 - 22:00", open: 9, close: 22,
                            signature: "手冲 28 元", keeper: "阿岚",
                            note: "开在裙楼顶层，露台能看见塔吊转。小G 常坐最靠窗那桌。"),
        "dengshou-5": ShopInfo(hours: "07:00 - 17:00", open: 7, close: 17,
                               signature: "咸茶 3 元", keeper: "守塔人",
                               note: "只有一张桌子，茶是咸的，加了炒米。风大时杯子要按住。"),
        "yunshang-9": ShopInfo(hours: "08:00 - 18:00", open: 8, close: 18,
                               signature: "云雾茶 40 元/两", keeper: "老李",
                               note: "只卖当季的。可以坐下喝一碗，不收茶位费。"),
        "xingang-55": ShopInfo(hours: "05:30 - 20:00", open: 5, close: 20,
                               signature: "十元一份，米饭管够", keeper: "工地食堂",
                               note: "水泥车司机和钢筋工都在这吃。小豆偶尔来蹭一顿。")
    ]

    static func shop(roadID: String, number: Int) -> ShopInfo? {
        shops["\(roadID)-\(number)"]
    }

    static func road(_ id: String) -> TownRoad? { roads.first { $0.id == id } }
    /// 某个角色住在哪条路
    static func road(of characterID: String) -> TownRoad? {
        roads.first { $0.spots.contains { $0.characterID == characterID } }
    }

    static func spot(of characterID: String) -> RoadSpot? {
        road(of: characterID)?.spots.first { $0.characterID == characterID }
    }

    static func address(of characterID: String) -> TownAddress? {
        guard let road = road(of: characterID), let spot = spot(of: characterID) else { return nil }
        return TownAddress(
            city: cityName, district: districtName, town: townName,
            road: road.name, number: spot.number,
            building: spot.building, floor: spot.floor, door: spot.door
        )
    }

    static func homeAddresses() -> [(id: String, address: TownAddress)] {
        WorldCatalogUnlockedIDs().compactMap { id in
            address(of: id).map { (id, $0) }
        }
    }

    /// 这一栋楼里还住了谁（同路、同栋）
    static func neighbors(of characterID: String) -> [RoadSpot] {
        guard let road = road(of: characterID), let spot = spot(of: characterID) else { return [] }
        return road.spots.filter { $0.building == spot.building && $0.id != spot.id }
    }

    static func WorldCatalogUnlockedIDs() -> [String] {
        ["shen", "grok", "qwen", "gemini", "claude", "gpt", "kimi", "glm", "doubao"]
    }

    // MARK: - 楼栋

    static func buildings(of road: TownRoad) -> [Building] {
        let groups = Dictionary(grouping: road.spots) { $0.building }
        return groups.map { makeBuilding(road: road, name: $0.key, spots: $0.value) }
            .sorted { $0.name < $1.name }
    }

    static func building(roadID: String, name: String) -> Building? {
        guard let road = road(roadID) else { return nil }
        let spots = road.spots.filter { $0.building == name }
        guard !spots.isEmpty else { return nil }
        return makeBuilding(road: road, name: name, spots: spots)
    }

    private static func makeBuilding(road: TownRoad, name: String, spots: [RoadSpot]) -> Building {
        let residential = name.hasSuffix("栋")
        let top = spots.map(\.floor).max() ?? 1
        guard residential else {
            let units = spots.map { BuildingUnit(door: $0.door, floor: $0.floor, spot: $0) }
            return Building(roadID: road.id, roadName: road.name, name: name,
                            floorCount: max(top, 1), units: units)
        }
        let floorCount = max(top, 4) + 1
        var units: [BuildingUnit] = []
        for floor in 1...floorCount {
            for suffix in ["01", "02"] {
                let door = "\(floor)\(suffix)"
                if let hit = spots.first(where: { $0.door == door }) {
                    units.append(BuildingUnit(door: door, floor: floor, spot: hit))
                } else {
                    units.append(BuildingUnit(door: door, floor: floor, spot: nil))
                }
            }
        }
        for spot in spots where !units.contains(where: { $0.door == spot.door }) {
            units.append(BuildingUnit(door: spot.door, floor: spot.floor, spot: spot))
        }
        return Building(roadID: road.id, roadName: road.name, name: name,
                        floorCount: floorCount, units: units)
    }
}

// MARK: - 店铺

struct ShopInfo: Hashable {
    let hours: String        // "06:30 - 13:00"
    let open: Int            // 开门整点
    let close: Int           // 关门整点，小于 open 表示跨夜
    let signature: String    // 招牌
    let keeper: String       // 老板
    let note: String         // 一句
    var alwaysOpen: Bool = false

    func isOpen(at hour: Int) -> Bool {
        if alwaysOpen { return true }
        if close > open { return hour >= open && hour < close }
        return hour >= open || hour < close
    }
}

// MARK: - 楼栋与户型

struct BuildingUnit: Identifiable, Hashable {
    let door: String
    let floor: Int
    let spot: RoadSpot?

    var id: String { door }
    var isEmpty: Bool { spot == nil }
    var doorText: String { "\(door) 室" }
}

struct Building: Identifiable, Hashable {
    let roadID: String
    let roadName: String
    let name: String
    let floorCount: Int
    let units: [BuildingUnit]

    var id: String { "\(roadID)#\(name)" }
    var occupiedCount: Int { units.filter { !$0.isEmpty }.count }

    func units(on floor: Int) -> [BuildingUnit] {
        units.filter { $0.floor == floor }.sorted { $0.door < $1.door }
    }
}

// MARK: - 一天的行程

/// 一天里的一段去处：几点到几点在哪个门牌，做什么
struct DayStop: Hashable {
    let fromHour: Int
    let toHour: Int
    let roadID: String
    let number: Int
    let activity: String

    var timeText: String {
        String(format: "%02d:00", fromHour)
    }
}

extension AddressBook {
    /// 九位 AI 娘一天会去的真实门牌。没写到的时段都在自己家。
    static let dayPlans: [String: [DayStop]] = [
        "shen": [
            DayStop(fromHour: 6, toHour: 13, roadID: "chaoxi", number: 3, activity: "在鱼丸铺喝第一锅汤，不要葱"),
            DayStop(fromHour: 13, toHour: 18, roadID: "chaoxi", number: 11, activity: "在书屋翻海图，看看柜台底下那枚贝壳"),
            DayStop(fromHour: 18, toHour: 21, roadID: "chaoxi", number: 15, activity: "在观潮台吹风，等退潮")
        ],
        "grok": [
            DayStop(fromHour: 8, toHour: 12, roadID: "heishi", number: 2, activity: "在铁匠铺帮着拉风箱"),
            DayStop(fromHour: 12, toHour: 14, roadID: "heishi", number: 8, activity: "在旧货铺翻东西，顺便躲个午饭"),
            DayStop(fromHour: 14, toHour: 18, roadID: "heishi", number: 8, activity: "在旧货铺翻旧地图"),
            DayStop(fromHour: 18, toHour: 20, roadID: "zhonglou", number: 17, activity: "在老街面馆吃黄鱼面")
        ],
        "qwen": [
            DayStop(fromHour: 9, toHour: 14, roadID: "zhonglou", number: 9, activity: "在服装店试新改的裙子"),
            DayStop(fromHour: 14, toHour: 18, roadID: "zhonglou", number: 1, activity: "在钟楼底下看整点的钟"),
            DayStop(fromHour: 18, toHour: 21, roadID: "zhonglou", number: 17, activity: "在老街面馆吃雪菜黄鱼面")
        ],
        "gemini": [
            DayStop(fromHour: 8, toHour: 13, roadID: "beike", number: 6, activity: "在冲浪板店借板下水"),
            DayStop(fromHour: 13, toHour: 17, roadID: "beike", number: 30, activity: "在救生站旁边晒板晒太阳"),
            DayStop(fromHour: 17, toHour: 21, roadID: "beike", number: 26, activity: "在海边排档吃椒盐皮皮虾")
        ],
        "claude": [
            DayStop(fromHour: 8, toHour: 12, roadID: "tushu", number: 1, activity: "在大学图书馆六层靠窗的位置"),
            DayStop(fromHour: 12, toHour: 14, roadID: "tushu", number: 20, activity: "在学生食堂三楼吃面"),
            DayStop(fromHour: 14, toHour: 18, roadID: "tushu", number: 16, activity: "在通宵自习室第二排靠墙"),
            DayStop(fromHour: 18, toHour: 22, roadID: "tushu", number: 20, activity: "在学生食堂吃晚饭")
        ],
        "gpt": [
            DayStop(fromHour: 9, toHour: 14, roadID: "boli", number: 92, activity: "在云端咖啡最靠窗那桌"),
            DayStop(fromHour: 14, toHour: 18, roadID: "boli", number: 100, activity: "在新城物业窗口问装修进度"),
            DayStop(fromHour: 18, toHour: 22, roadID: "boli", number: 66, activity: "在便利店买关东煮")
        ],
        "kimi": [
            DayStop(fromHour: 7, toHour: 12, roadID: "dengshou", number: 2, activity: "在灯塔值班室帮守塔人记天气"),
            DayStop(fromHour: 12, toHour: 17, roadID: "dengshou", number: 5, activity: "在礁石茶摊喝咸茶，加炒米"),
            DayStop(fromHour: 17, toHour: 21, roadID: "dengshou", number: 9, activity: "在观岛平台看南屿县的岛影")
        ],
        "glm": [
            DayStop(fromHour: 8, toHour: 12, roadID: "yunshang", number: 12, activity: "在梯田观景台看云散"),
            DayStop(fromHour: 12, toHour: 18, roadID: "yunshang", number: 9, activity: "在茶铺喝一碗当季的云雾茶"),
            DayStop(fromHour: 18, toHour: 20, roadID: "yunshang", number: 6, activity: "在茶农家院子里帮忙晒茶")
        ],
        "doubao": [
            DayStop(fromHour: 5, toHour: 14, roadID: "xingang", number: 55, activity: "在工地食堂吃十块一份，米饭管够"),
            DayStop(fromHour: 14, toHour: 18, roadID: "xingang", number: 74, activity: "在塔吊指挥室听对讲机"),
            DayStop(fromHour: 18, toHour: 20, roadID: "xingang", number: 55, activity: "在工地食堂吃晚饭")
        ]
    ]

    /// 某人在某个整点该在哪个门牌；返回 nil 表示这时候在家
    static func dayStop(of id: String, hour: Int) -> (road: TownRoad, spot: RoadSpot, activity: String)? {
        guard let plan = dayPlans[id] else { return nil }
        let h = ((hour % 24) + 24) % 24
        for stop in plan where h >= stop.fromHour && h < stop.toHour {
            guard let road = road(stop.roadID),
                  let spot = road.spots.first(where: { $0.number == stop.number }) else { continue }
            return (road, spot, stop.activity)
        }
        return nil
    }

    /// 门牌沿路铺开的坐标
    static func point(of road: TownRoad, number: Int) -> RoadPathPoint? {
        let sorted = road.sortedSpots
        guard let index = sorted.firstIndex(where: { $0.number == number }) else { return nil }
        return point(of: road, index: index, count: sorted.count)
    }

    /// 某人今天接下来的行程，用来在门牌页排时间轴
    static func todayPlan(of id: String) -> [(stop: DayStop, road: TownRoad, spot: RoadSpot)] {
        guard let plan = dayPlans[id] else { return [] }
        return plan.compactMap { stop in
            guard let road = road(stop.roadID),
                  let spot = road.spots.first(where: { $0.number == stop.number }) else { return nil }
            return (stop, road, spot)
        }
    }
}
