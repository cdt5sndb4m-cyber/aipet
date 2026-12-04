import SwiftUI

/// 镇街地形模板。前四套给海湾小镇以外的镇街复用，海湾小镇仍用自己的手绘大地图。
enum TownTemplate: String {
    case bay
    case oldPort
    case coast
    case mountain
    case forest

    var mapAsset: String {
        switch self {
        case .bay: return "town_map"
        case .oldPort: return "town_tpl_old"
        case .coast: return "town_tpl_coast"
        case .mountain: return "town_tpl_mountain"
        case .forest: return "town_tpl_forest"
        }
    }

    var displayName: String {
        switch self {
        case .bay: return "海湾小镇"
        case .oldPort: return "老港口街区"
        case .coast: return "海滨渔村"
        case .mountain: return "山乡村镇"
        case .forest: return "森林温泉村"
        }
    }
}

struct TownAreaLabel: Identifiable {
    let id: String
    let text: String
    let color: Color
    let x: Double
    let y: Double
}

struct TownPinLabel: Identifiable {
    let id: String
    let emoji: String
    let text: String
    let x: Double
    let y: Double
}

struct TownHomePin: Identifiable {
    let id: String
    let x: Double
    let y: Double
}

/// 一个活动圈。带稳定 id，方便以后按块引用、按块同步给服务器。
struct TownZoneBox: Identifiable {
    let id: String
    let name: String
    let rect: CGRect
}

/// 一个镇街的完整街区配置：底图、活动圈、地块、标签、来访居民。
struct TownBlueprint {
    let regionID: String
    let name: String
    let template: TownTemplate
    let plots: [TownPlot]
    let zoneList: [TownZoneBox]
    let areas: [TownAreaLabel]
    let pins: [TownPinLabel]
    let homePins: [TownHomePin]
    let visitorIDs: [String]

    /// 旧接口：很多地方按顺序取矩形和名字，这里从 zoneList 派生，行为不变。
    var zones: [CGRect] { zoneList.map(\.rect) }
    var zoneNames: [String] { zoneList.map(\.name) }

    init(regionID: String, name: String, template: TownTemplate, plots: [TownPlot],
         zoneList: [TownZoneBox], areas: [TownAreaLabel], pins: [TownPinLabel],
         homePins: [TownHomePin], visitorIDs: [String]) {
        self.regionID = regionID
        self.name = name
        self.template = template
        self.plots = plots
        self.zoneList = zoneList
        self.areas = areas
        self.pins = pins
        self.homePins = homePins
        self.visitorIDs = visitorIDs
    }

    /// 模板用：还没有 id 的旧式数组，按顺序补一个稳定的占位 id。
    init(regionID: String, name: String, template: TownTemplate, plots: [TownPlot],
         zones: [CGRect], zoneNames: [String], areas: [TownAreaLabel], pins: [TownPinLabel],
         homePins: [TownHomePin], visitorIDs: [String]) {
        self.init(
            regionID: regionID,
            name: name,
            template: template,
            plots: plots,
            zoneList: zones.enumerated().map { index, rect in
                TownZoneBox(id: "zone_\(index + 1)",
                         name: index < zoneNames.count ? zoneNames[index] : "街区 \(index + 1)",
                         rect: rect)
            },
            areas: areas,
            pins: pins,
            homePins: homePins,
            visitorIDs: visitorIDs
        )
    }

    var isBay: Bool { regionID == WorldCatalog.bayTownID }
    var mapAsset: String { template.mapAsset }

    /// AI 说“去看看水/风景”时去的活动圈
    var scenicZoneIndex: Int {
        switch template {
        case .bay: return 1
        case .oldPort: return 2
        case .coast: return 1
        case .mountain: return 3
        case .forest: return 2
        }
    }
    var plotStoreKey: String { TownPlotStore.key(for: regionID) }
}

enum TownBlueprintCatalog {
    // MARK: - 海湾小镇（内容来自 TownMapBay.json，读不到时退回旧代码表）

    static let bayTown: TownBlueprint = {
        guard let doc = TownMapStore.bay else { return fallbackBayTown }
        return TownBlueprint(
            regionID: doc.id,
            name: doc.name,
            template: .bay,
            plots: TownPlotCatalog.defaults,
            zoneList: doc.zones.map { TownZoneBox(id: $0.id, name: $0.name, rect: $0.rect) },
            areas: doc.areas.map {
                TownAreaLabel(id: $0.id, text: $0.text, color: $0.color, x: $0.x, y: $0.y)
            },
            pins: doc.pins.map {
                TownPinLabel(id: $0.id, emoji: $0.emoji, text: $0.text, x: $0.x, y: $0.y)
            },
            homePins: doc.homes.map { TownHomePin(id: $0.id, x: $0.x, y: $0.y) },
            visitorIDs: []
        )
    }()

    private static let fallbackBayTown = TownBlueprint(
        regionID: "bay_town",
        name: "海湾小镇",
        template: .bay,
        plots: TownPlotCatalog.defaults,
        zones: [
            CGRect(x: 0.275, y: 0.400, width: 0.100, height: 0.070),
            CGRect(x: 0.38, y: 0.47, width: 0.17, height: 0.06),
            CGRect(x: 0.66, y: 0.42, width: 0.11, height: 0.05),
            CGRect(x: 0.07, y: 0.38, width: 0.10, height: 0.08),
            CGRect(x: 0.14, y: 0.81, width: 0.16, height: 0.06),
            CGRect(x: 0.625, y: 0.715, width: 0.135, height: 0.100)
        ],
        zoneNames: ["老城广场", "海边栈道", "码头", "住宅区", "大学城", "海滨新城"],
        areas: [
            TownAreaLabel(id: "north", text: "北山脊", color: Color(red: 0.25, green: 0.45, blue: 0.30), x: 0.40, y: 0.045),
            TownAreaLabel(id: "west", text: "西山", color: Color(red: 0.32, green: 0.48, blue: 0.28), x: 0.085, y: 0.140),
            TownAreaLabel(id: "old", text: "老城区", color: Color(red: 0.78, green: 0.47, blue: 0.24), x: 0.285, y: 0.245),
            TownAreaLabel(id: "res", text: "住宅区", color: Color(red: 0.33, green: 0.52, blue: 0.78), x: 0.085, y: 0.360),
            TownAreaLabel(id: "bay", text: "滨海区", color: Color(red: 0.20, green: 0.58, blue: 0.65), x: 0.635, y: 0.300),
            TownAreaLabel(id: "south", text: "南山脊", color: Color(red: 0.27, green: 0.46, blue: 0.30), x: 0.330, y: 0.650),
            TownAreaLabel(id: "uni", text: "大学城", color: Color(red: 0.38, green: 0.42, blue: 0.68), x: 0.185, y: 0.735),
            TownAreaLabel(id: "new", text: "海滨新城", color: Color(red: 0.38, green: 0.47, blue: 0.55), x: 0.735, y: 0.770)
        ],
        pins: [
            TownPinLabel(id: "lighthouse", emoji: "🗼", text: "灯塔", x: 0.860, y: 0.372),
            TownPinLabel(id: "harbor", emoji: "⛵️", text: "码头", x: 0.705, y: 0.438),
            TownPinLabel(id: "plaza", emoji: "⛲️", text: "广场", x: 0.322, y: 0.442),
            TownPinLabel(id: "track", emoji: "🏃", text: "操场", x: 0.205, y: 0.862),
            TownPinLabel(id: "library", emoji: "📖", text: "图书馆", x: 0.065, y: 0.785),
            TownPinLabel(id: "metro", emoji: "🚇", text: "地铁 1 号线", x: 0.422, y: 0.752),
            TownPinLabel(id: "bus", emoji: "🚌", text: "37 路", x: 0.500, y: 0.445)
        ],
        homePins: [
            TownHomePin(id: "shen", x: 0.390, y: 0.520),
            TownHomePin(id: "grok", x: 0.075, y: 0.330),
            TownHomePin(id: "qwen", x: 0.295, y: 0.415),
            TownHomePin(id: "gemini", x: 0.350, y: 0.555),
            TownHomePin(id: "claude", x: 0.235, y: 0.775),
            TownHomePin(id: "gpt", x: 0.700, y: 0.665),
            TownHomePin(id: "kimi", x: 0.855, y: 0.395),
            TownHomePin(id: "glm", x: 0.100, y: 0.185),
            TownHomePin(id: "doubao", x: 0.645, y: 0.845)
        ],
        visitorIDs: []
    )

    // MARK: - 模板活动圈

    private static let oldZones = [
        CGRect(x: 0.38, y: 0.22, width: 0.14, height: 0.10),
        CGRect(x: 0.42, y: 0.44, width: 0.08, height: 0.18),
        CGRect(x: 0.12, y: 0.40, width: 0.12, height: 0.07),
        CGRect(x: 0.080, y: 0.455, width: 0.120, height: 0.057),
        CGRect(x: 0.62, y: 0.45, width: 0.10, height: 0.13),
        CGRect(x: 0.40, y: 0.78, width: 0.15, height: 0.10)
    ]
    private static let oldZoneNames = ["老戏台", "石板街", "运河码头", "集市", "茶馆巷", "南街口"]
    private static let oldAreas = [
        TownAreaLabel(id: "stage", text: "老戏台", color: Color(red: 0.67, green: 0.42, blue: 0.25), x: 0.45, y: 0.145),
        TownAreaLabel(id: "street", text: "石板街", color: Color(red: 0.55, green: 0.46, blue: 0.38), x: 0.535, y: 0.535),
        TownAreaLabel(id: "canal", text: "运河码头", color: Color(red: 0.20, green: 0.58, blue: 0.65), x: 0.115, y: 0.315),
        TownAreaLabel(id: "market", text: "集市", color: Color(red: 0.78, green: 0.52, blue: 0.26), x: 0.155, y: 0.505),
        TownAreaLabel(id: "port", text: "港口", color: Color(red: 0.34, green: 0.48, blue: 0.55), x: 0.285, y: 0.055),
        TownAreaLabel(id: "south", text: "南街口", color: Color(red: 0.45, green: 0.55, blue: 0.40), x: 0.50, y: 0.860)
    ]
    private static let oldPins = [
        TownPinLabel(id: "stage", emoji: "🏮", text: "戏台", x: 0.450, y: 0.250),
        TownPinLabel(id: "bridge", emoji: "🌉", text: "石桥", x: 0.220, y: 0.220),
        TownPinLabel(id: "boat", emoji: "⛵️", text: "码头", x: 0.150, y: 0.360),
        TownPinLabel(id: "tea", emoji: "🍵", text: "茶馆", x: 0.660, y: 0.500),
        TownPinLabel(id: "warehouse", emoji: "📦", text: "旧仓", x: 0.205, y: 0.160)
    ]
    private static let oldPlots = makePlots("old", [
        ("河岸空地", "运河·石桥边", 0.10, 0.55, 50),
        ("戏台东侧", "老戏台·东巷", 0.62, 0.28, 60),
        ("老仓旁", "码头·旧仓库", 0.18, 0.18, 70),
        ("南街转角", "南街·花店旁", 0.68, 0.75, 80),
        ("集市后巷", "集市·后巷", 0.30, 0.66, 90),
        ("石桥头", "运河·拱桥", 0.06, 0.24, 45)
    ])

    private static let coastZones = [
        CGRect(x: 0.305, y: 0.402, width: 0.105, height: 0.065),
        CGRect(x: 0.110, y: 0.435, width: 0.160, height: 0.065),
        CGRect(x: 0.630, y: 0.715, width: 0.110, height: 0.080),
        CGRect(x: 0.690, y: 0.505, width: 0.110, height: 0.070),
        CGRect(x: 0.500, y: 0.398, width: 0.095, height: 0.062),
        CGRect(x: 0.205, y: 0.875, width: 0.145, height: 0.075)
    ]
    private static let coastZoneNames = ["村口小广场", "渔港码头", "月牙沙滩", "木栈道", "海鲜排档", "下村菜园"]
    private static let coastAreas = [
        TownAreaLabel(id: "village", text: "渔村", color: Color(red: 0.80, green: 0.48, blue: 0.25), x: 0.32, y: 0.235),
        TownAreaLabel(id: "harbor", text: "渔港", color: Color(red: 0.18, green: 0.55, blue: 0.64), x: 0.18, y: 0.500),
        TownAreaLabel(id: "beach", text: "月牙沙滩", color: Color(red: 0.88, green: 0.72, blue: 0.42), x: 0.58, y: 0.680),
        TownAreaLabel(id: "lighthouse", text: "灯塔岬", color: Color(red: 0.36, green: 0.55, blue: 0.62), x: 0.84, y: 0.430),
        TownAreaLabel(id: "lower", text: "下村", color: Color(red: 0.55, green: 0.58, blue: 0.38), x: 0.28, y: 0.860)
    ]
    private static let coastPins = [
        TownPinLabel(id: "lighthouse", emoji: "🗼", text: "灯塔", x: 0.866, y: 0.548),
        TownPinLabel(id: "harbor", emoji: "⛵️", text: "码头", x: 0.302, y: 0.546),
        TownPinLabel(id: "food", emoji: "🦐", text: "排档", x: 0.545, y: 0.415),
        TownPinLabel(id: "boardwalk", emoji: "🪵", text: "栈道", x: 0.750, y: 0.600),
        TownPinLabel(id: "beach", emoji: "🏖", text: "沙滩", x: 0.580, y: 0.750)
    ]
    private static let coastPlots = makePlots("coast", [
        ("港边坡地", "渔港·村口", 0.10, 0.42, 50),
        ("沙滩入口", "月牙沙滩·北口", 0.72, 0.78, 80),
        ("灯塔坡下", "灯塔岬·坡地", 0.86, 0.62, 90),
        ("村口坡地", "渔村·北坡", 0.18, 0.28, 60),
        ("上村转角", "渔村·上街", 0.55, 0.25, 70),
        ("菜园边", "下村·菜园", 0.25, 0.88, 45)
    ])

    private static let mountainZones = [
        CGRect(x: 0.30, y: 0.48, width: 0.16, height: 0.10),
        CGRect(x: 0.400, y: 0.470, width: 0.110, height: 0.050),
        CGRect(x: 0.55, y: 0.48, width: 0.10, height: 0.09),
        CGRect(x: 0.72, y: 0.45, width: 0.12, height: 0.08),
        CGRect(x: 0.22, y: 0.66, width: 0.12, height: 0.10),
        CGRect(x: 0.10, y: 0.24, width: 0.12, height: 0.10)
    ]
    private static let mountainZoneNames = ["晒茶场", "祠堂前", "溪边茶坊", "石拱桥", "下村水埠", "茶梯田"]
    private static let mountainAreas = [
        TownAreaLabel(id: "tea", text: "云岭茶山", color: Color(red: 0.34, green: 0.55, blue: 0.28), x: 0.18, y: 0.180),
        TownAreaLabel(id: "village", text: "溪边村", color: Color(red: 0.48, green: 0.50, blue: 0.42), x: 0.35, y: 0.380),
        TownAreaLabel(id: "bridge", text: "石拱桥", color: Color(red: 0.42, green: 0.56, blue: 0.55), x: 0.78, y: 0.430),
        TownAreaLabel(id: "lower", text: "下村", color: Color(red: 0.45, green: 0.55, blue: 0.38), x: 0.22, y: 0.720),
        TownAreaLabel(id: "bamboo", text: "竹林", color: Color(red: 0.28, green: 0.48, blue: 0.30), x: 0.86, y: 0.650)
    ]
    private static let mountainPins = [
        TownPinLabel(id: "tea", emoji: "🍃", text: "晒茶场", x: 0.400, y: 0.530),
        TownPinLabel(id: "shrine", emoji: "🏮", text: "祠堂", x: 0.440, y: 0.430),
        TownPinLabel(id: "teahouse", emoji: "🍵", text: "茶坊", x: 0.600, y: 0.540),
        TownPinLabel(id: "bridge", emoji: "🌉", text: "拱桥", x: 0.780, y: 0.480),
        TownPinLabel(id: "dock", emoji: "🛶", text: "水埠", x: 0.280, y: 0.720)
    ]
    private static let mountainPlots = makePlots("mountain", [
        ("茶园边", "茶山·东坡", 0.10, 0.42, 40),
        ("溪西空地", "溪边村·西口", 0.18, 0.58, 50),
        ("石桥头", "石拱桥·桥头", 0.84, 0.55, 70),
        ("下村口", "下村·水埠旁", 0.25, 0.82, 60),
        ("竹林边", "竹林·小径", 0.72, 0.78, 80),
        ("山坡台地", "茶山·高处", 0.62, 0.22, 90)
    ])

    private static let forestZones = [
        CGRect(x: 0.26, y: 0.46, width: 0.12, height: 0.10),
        CGRect(x: 0.40, y: 0.40, width: 0.16, height: 0.10),
        CGRect(x: 0.735, y: 0.482, width: 0.110, height: 0.045),
        CGRect(x: 0.28, y: 0.68, width: 0.14, height: 0.09),
        CGRect(x: 0.06, y: 0.62, width: 0.12, height: 0.10),
        CGRect(x: 0.56, y: 0.54, width: 0.12, height: 0.10)
    ]
    private static let forestZoneNames = ["露天汤池", "汤屋前庭", "湖上木桥", "湖码头", "茶园小径", "枫林石阶"]
    private static let forestAreas = [
        TownAreaLabel(id: "inn", text: "温泉汤屋", color: Color(red: 0.62, green: 0.40, blue: 0.28), x: 0.18, y: 0.320),
        TownAreaLabel(id: "spring", text: "露天汤池", color: Color(red: 0.72, green: 0.58, blue: 0.42), x: 0.30, y: 0.450),
        TownAreaLabel(id: "valley", text: "溪谷", color: Color(red: 0.40, green: 0.52, blue: 0.48), x: 0.55, y: 0.300),
        TownAreaLabel(id: "lake", text: "镜湖", color: Color(red: 0.28, green: 0.55, blue: 0.62), x: 0.45, y: 0.780),
        TownAreaLabel(id: "tea", text: "茶园", color: Color(red: 0.35, green: 0.52, blue: 0.30), x: 0.10, y: 0.650),
        TownAreaLabel(id: "maple", text: "枫林", color: Color(red: 0.72, green: 0.38, blue: 0.24), x: 0.82, y: 0.550)
    ]
    private static let forestPins = [
        TownPinLabel(id: "spring", emoji: "♨️", text: "汤池", x: 0.280, y: 0.500),
        TownPinLabel(id: "bridge", emoji: "🌉", text: "木桥", x: 0.783, y: 0.503),
        TownPinLabel(id: "dock", emoji: "🛶", text: "码头", x: 0.380, y: 0.740),
        TownPinLabel(id: "teahouse", emoji: "🍵", text: "茶屋", x: 0.820, y: 0.380),
        TownPinLabel(id: "falls", emoji: "💧", text: "瀑布", x: 0.550, y: 0.180)
    ]
    private static let forestPlots = makePlots("forest", [
        ("汤池边", "温泉·竹篱旁", 0.18, 0.62, 60),
        ("溪畔空地", "溪谷·东岸", 0.65, 0.45, 80),
        ("枫林坡地", "枫林·坡上", 0.82, 0.65, 90),
        ("湖湾空地", "镜湖·西岸", 0.10, 0.70, 70),
        ("茶田边", "茶园·小径", 0.08, 0.72, 50),
        ("山道口", "溪谷·山道", 0.55, 0.30, 100)
    ])

    // MARK: - 其余镇街

    static let all: [TownBlueprint] = [
        bayTown,

        // 海湾区
        make("old_street", "老城街道", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["shen", "claude", "glm"]),
        make("binhai", "滨海街道", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["gemini", "qwen", "doubao"]),
        make("lighthouse", "灯塔街道", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["kimi", "shen", "claude"]),
        make("jiangbin", "江滨街道", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["qwen", "gpt", "kimi"]),
        make("wutian", "梧田街道", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["grok", "glm", "doubao"]),
        make("nantang", "南塘街道", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["shen", "gemini", "claude"]),
        make("daxuecheng", "大学城街道", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["claude", "kimi", "gpt"]),

        // 云岭区
        make("yunling_town", "云岭镇", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["doubao", "claude", "kimi"]),
        make("songfeng", "松风街道", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["kimi", "glm", "claude"]),
        make("beishan", "北山乡", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["gpt", "doubao", "shen"]),
        make("baiyun", "白云镇", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["doubao", "glm", "shen"]),
        make("zhuxi", "竹溪乡", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["kimi", "qwen", "grok"]),
        make("shiqiao", "石桥镇", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["claude", "gpt", "doubao"]),
        make("chating", "茶亭街道", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["glm", "shen", "kimi"]),
        make("yanhui", "雁回镇", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["gpt", "doubao", "claude"]),

        // 东港区
        make("donggang_street", "东港街道", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["grok", "gpt", "qwen"]),
        make("lingang", "临港镇", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["gpt", "glm", "grok"]),
        make("shayu", "沙屿镇", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["grok", "doubao", "gemini"]),
        make("gangbei", "港北街道", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["grok", "gpt", "glm"]),
        make("jintang", "金塘镇", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["qwen", "doubao", "shen"]),
        make("aokou", "岙口镇", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["gemini", "kimi", "claude"]),
        make("nangang", "南港街道", .oldPort, oldPlots, oldZones, oldZoneNames, oldAreas, oldPins, ["gpt", "glm", "grok"]),
        make("haimen", "海门乡", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["shen", "claude", "gemini"]),

        // 南屿县
        make("nanyu_town", "南屿镇", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["shen", "kimi", "qwen"]),
        make("huaao", "花岙乡", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["claude", "gemini", "glm"]),
        make("baifan", "白帆镇", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["kimi", "shen", "gpt"]),
        make("qingyu", "青屿镇", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["grok", "doubao", "qwen"]),
        make("beiao", "北岙乡", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["claude", "glm", "kimi"]),
        make("yushan", "渔山乡", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["shen", "gpt", "gemini"]),
        make("dengao", "灯岙镇", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["kimi", "qwen", "claude"]),
        make("shuangjiao", "双礁乡", .coast, coastPlots, coastZones, coastZoneNames, coastAreas, coastPins, ["doubao", "grok", "shen"]),

        // 北麓区
        make("beilu_town", "北麓镇", .forest, forestPlots, forestZones, forestZoneNames, forestAreas, forestPins, ["claude", "shen", "gemini"]),
        make("wentang", "温汤街道", .forest, forestPlots, forestZones, forestZoneNames, forestAreas, forestPins, ["kimi", "doubao", "glm"]),
        make("linquan", "林泉乡", .forest, forestPlots, forestZones, forestZoneNames, forestAreas, forestPins, ["kimi", "glm", "claude"]),
        make("fengling", "枫岭镇", .forest, forestPlots, forestZones, forestZoneNames, forestAreas, forestPins, ["shen", "gemini", "doubao"]),
        make("shigu", "石鼓镇", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["gpt", "qwen", "grok"]),
        make("xiyuan", "溪源乡", .mountain, mountainPlots, mountainZones, mountainZoneNames, mountainAreas, mountainPins, ["claude", "kimi", "shen"]),
        make("yunhu", "云湖街道", .forest, forestPlots, forestZones, forestZoneNames, forestAreas, forestPins, ["glm", "doubao", "qwen"]),
        make("tangkou", "汤口镇", .forest, forestPlots, forestZones, forestZoneNames, forestAreas, forestPins, ["gemini", "claude", "kimi"])
    ]

    static let byID: [String: TownBlueprint] = Dictionary(uniqueKeysWithValues: all.map { ($0.regionID, $0) })

    static func forRegion(_ region: WorldRegion?) -> TownBlueprint {
        guard let region, region.id != WorldCatalog.bayTownID else { return bayTown }
        return byID[region.id] ?? bayTown
    }

    // MARK: - 构造

    private static func make(
        _ id: String,
        _ name: String,
        _ template: TownTemplate,
        _ plots: [TownPlot],
        _ zones: [CGRect],
        _ zoneNames: [String],
        _ areas: [TownAreaLabel],
        _ pins: [TownPinLabel],
        _ visitors: [String]
    ) -> TownBlueprint {
        let prefixed = plots.enumerated().map { index, plot -> TownPlot in
            var copy = plot
            copy.id = "\(id)_plot_\(index + 1)"
            return copy
        }
        return TownBlueprint(
            regionID: id,
            name: name,
            template: template,
            plots: prefixed,
            zones: zones,
            zoneNames: zoneNames,
            areas: areas,
            pins: pins,
            homePins: [],
            visitorIDs: visitors
        )
    }

    private static func makePlots(_ prefix: String, _ specs: [(String, String, Double, Double, Int)]) -> [TownPlot] {
        specs.enumerated().map { index, item in
            TownPlot(
                id: "\(prefix)_plot_\(index + 1)",
                title: item.0,
                area: item.1,
                x: item.2,
                y: item.3,
                price: item.4
            )
        }
    }
}

