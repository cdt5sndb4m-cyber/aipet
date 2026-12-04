import SwiftUI

/// 大世界层级：市 → 区/县 → 镇/街道
enum WorldLevel: Int, Codable, Hashable {
    case city = 0
    case district = 1
    case town = 2

    var title: String {
        switch self {
        case .city: return "市"
        case .district: return "区县"
        case .town: return "镇街"
        }
    }
}

/// 子区域在父级地图上的相对坐标（0~1）
struct WorldPin: Identifiable, Hashable {
    let id: String      // 子区域 id
    var x: Double
    var y: Double
}

/// 一个行政区。mapAsset 为 nil 表示本轮还没铺街区，只能看介绍卡。
struct WorldRegion: Identifiable, Hashable {
    let id: String
    let name: String
    /// 市 / 区 / 县 / 镇 / 街道 / 乡
    let badge: String
    let level: WorldLevel
    let parentID: String?
    let mapAsset: String?
    let area: Double
    /// 常住人口，单位：万
    let population: Double
    let tagline: String
    let detail: String
    let specialties: [String]
    let accent: String
    /// 下一级区域在这张地图上的位置
    let pins: [WorldPin]
    /// 是否已经铺了完整街区（只有海湾小镇为 true）
    let available: Bool

    var tint: Color { Color(hex: accent) }

    var populationText: String {
        population >= 100 ? "\(Int(population)) 万" : String(format: "%.1f 万", population)
    }

    var areaText: String {
        area.rounded() == area ? "\(Int(area)) km²" : String(format: "%.1f km²", area)
    }
}

enum WorldCatalog {
    static let cityID = "lanxi"
    static let bayDistrictID = "bay"
    static let bayTownID = "bay_town"

    // MARK: - 栖澜市

    static let city = WorldRegion(
        id: cityID,
        name: "栖澜市",
        badge: "市",
        level: .city,
        parentID: nil,
        mapAsset: "world_city",
        area: 12_080,
        population: 928,
        tagline: "山海之间，潮汐入城",
        detail: "栖澜市位于东南沿海，陆域约 1.2 万平方公里，海域约 8600 平方公里。西靠云岭与北麓山脉，东临大海，一条澜江从山谷穿过主城入海。全市下辖 5 个区县、15 个镇街，老城、港口、海岛、茶山与温泉都在一小时生活圈里。",
        specialties: ["海湾老城", "东港集装箱码头", "云岭云雾茶", "南屿渔场", "北麓温泉"],
        accent: "#3F7C8C",
        pins: [
            WorldPin(id: "bay", x: 0.545, y: 0.405),
            WorldPin(id: "yunling", x: 0.205, y: 0.155),
            WorldPin(id: "donggang", x: 0.705, y: 0.165),
            WorldPin(id: "nanyu", x: 0.885, y: 0.255),
            WorldPin(id: "beilu", x: 0.235, y: 0.750)
        ],
        available: false
    )

    // MARK: - 区县

    static let bay = WorldRegion(
        id: "bay",
        name: "海湾区",
        badge: "区",
        level: .district,
        parentID: cityID,
        mapAsset: "world_bay",
        area: 1_180,
        population: 268,
        tagline: "老城、海湾和大学城",
        detail: "栖澜市的中心城区，市政府驻地。海湾把城区弯成一个月牙：北面是灯塔岬角，中间是橙顶老城和滨海栈道，西面是住宅区与学校，南面是大学城和海滨新城。地铁 1 号线与 37 路公交把整片城区串起来。",
        specialties: ["海湾栈道", "老城夜市", "大学城", "灯塔岬角"],
        accent: "#D9773F",
        pins: [
            WorldPin(id: "bay_town", x: 0.555, y: 0.520),
            WorldPin(id: "old_street", x: 0.380, y: 0.380),
            WorldPin(id: "binhai", x: 0.600, y: 0.840),
            WorldPin(id: "lighthouse", x: 0.780, y: 0.140)
        ],
        available: false
    )

    static let yunling = WorldRegion(
        id: "yunling",
        name: "云岭区",
        badge: "区",
        level: .district,
        parentID: cityID,
        mapAsset: "world_yunling",
        area: 2_350,
        population: 96,
        tagline: "云海、茶梯田和山谷小镇",
        detail: "栖澜市西北的山地城区。清晨的云海会从山脊漫进河谷，层层茶梯田挂在坡上。云岭镇的石桥和老戏台保留得很好，松风街道多是竹林民宿，北山乡还藏着几条瀑布徒步线。",
        specialties: ["云雾茶", "茶梯田", "石桥老镇", "竹林民宿"],
        accent: "#5E8C4A",
        pins: [
            WorldPin(id: "yunling_town", x: 0.400, y: 0.550),
            WorldPin(id: "songfeng", x: 0.650, y: 0.380),
            WorldPin(id: "beishan", x: 0.160, y: 0.725)
        ],
        available: false
    )

    static let donggang = WorldRegion(
        id: "donggang",
        name: "东港区",
        badge: "区",
        level: .district,
        parentID: cityID,
        mapAsset: "world_donggang",
        area: 1_680,
        population: 214,
        tagline: "江口、集装箱和海鲜排档",
        detail: "澜江入海口的港口工业区。深水泊位、龙门吊和成排集装箱是这里的日常风景，铁路货运线一直铺到码头边。沙屿镇还留着一片老渔村和沙滩，傍晚的海鲜排档很热闹。",
        specialties: ["深水港", "集装箱码头", "沙屿沙滩", "海鲜排档"],
        accent: "#C8643C",
        pins: [
            WorldPin(id: "donggang_street", x: 0.620, y: 0.500),
            WorldPin(id: "lingang", x: 0.550, y: 0.150),
            WorldPin(id: "shayu", x: 0.720, y: 0.780)
        ],
        available: false
    )

    static let nanyu = WorldRegion(
        id: "nanyu",
        name: "南屿县",
        badge: "县",
        level: .district,
        parentID: cityID,
        mapAsset: "world_nanyu",
        area: 1_260,
        population: 88,
        tagline: "群岛、渔港和白帆",
        detail: "栖澜市东南的海岛县。主岛南屿镇有天然的避风渔港，清晨的拍卖码头最热闹；花岙乡是石屋和礁石，白帆镇在更小的外岛上，只有一班渡船和一座跨海桥能到。",
        specialties: ["渔港早市", "养殖筏", "海草房", "帆船"],
        accent: "#3D8FA6",
        pins: [
            WorldPin(id: "nanyu_town", x: 0.400, y: 0.480),
            WorldPin(id: "huaao", x: 0.660, y: 0.670),
            WorldPin(id: "baifan", x: 0.260, y: 0.840)
        ],
        available: false
    )

    static let beilu = WorldRegion(
        id: "beilu",
        name: "北麓区",
        badge: "区",
        level: .district,
        parentID: cityID,
        mapAsset: "world_beilu",
        area: 2_100,
        population: 74,
        tagline: "森林、温泉和湖边茶园",
        detail: "栖澜市西南的森林温泉区。山上是原始林和瀑布，山谷里散着几座温泉旅馆，露天汤池一年四季都冒着热气。北麓镇在湖边，有一条种满茶树的环湖路，秋天枫叶会一直红到山脚。",
        specialties: ["露天温泉", "森林瀑布", "湖鱼", "环湖茶园"],
        accent: "#B5793F",
        pins: [
            WorldPin(id: "beilu_town", x: 0.190, y: 0.765),
            WorldPin(id: "wentang", x: 0.550, y: 0.420)
        ],
        available: false
    )

    // MARK: - 镇街

    static let bayTown = WorldRegion(
        id: "bay_town",
        name: "海湾小镇",
        badge: "镇",
        level: .town,
        parentID: bay.id,
        mapAsset: "town_map",
        area: 42,
        population: 6.8,
        tagline: "九位 AI 娘住在这里",
        detail: "海湾区最靠海的一块街区，也是目前唯一铺开完整生活场景的小镇。北山脊、西山、老城区、住宅区、滨海区、南山脊、大学城和海滨新城都在步行范围里。九位居民各有自己的活动圈，可以买地、开店、收租。",
        specialties: ["老城广场", "海边栈道", "码头", "大学城", "灯塔"],
        accent: "#D9773F",
        pins: [],
        available: true
    )

    static let oldStreet = WorldRegion(
        id: "old_street",
        name: "老城街道",
        badge: "街道",
        level: .town,
        parentID: bay.id,
        mapAsset: nil,
        area: 8.6,
        population: 9.2,
        tagline: "橙顶老屋和夜市",
        detail: "海湾区人口最密的街道。织岸服装店、老城电影院、老街面馆和旧货市集都挤在几条弯巷里，晚上七点以后整条街都是灯笼和油烟。",
        specialties: ["老街夜市", "老城电影院", "旧货市集"],
        accent: "#C97642",
        pins: [],
        available: false
    )

    static let binhai = WorldRegion(
        id: "binhai",
        name: "滨海街道",
        badge: "街道",
        level: .town,
        parentID: bay.id,
        mapAsset: nil,
        area: 11.4,
        population: 7.4,
        tagline: "沙滩、冲浪和海鲜排档",
        detail: "沿着海湾南岸铺开的新街区，有 Long Beach 一样的细沙滩和一条木栈道。夏天全是冲浪板，晚上海鲜排档会摆到沙滩边，海滨新城的塔吊就在不远处。",
        specialties: ["细沙滩", "冲浪", "海鲜排档", "滨海步道"],
        accent: "#3F8FA6",
        pins: [],
        available: false
    )

    static let lighthouse = WorldRegion(
        id: "lighthouse",
        name: "灯塔街道",
        badge: "街道",
        level: .town,
        parentID: bay.id,
        mapAsset: nil,
        area: 5.2,
        population: 2.1,
        tagline: "白色灯塔和礁石步道",
        detail: "海湾区最北的岬角，白色灯塔已经亮了一百多年。礁石步道绕着崖壁走一圈，天气好时能看到南屿县的岛影。风很大，居民说在这里告白成功率最高。",
        specialties: ["白色灯塔", "礁石步道", "看岛", "海风"],
        accent: "#5C87A8",
        pins: [],
        available: false
    )

    static let yunlingTown = WorldRegion(
        id: "yunling_town", name: "云岭镇", badge: "镇", level: .town, parentID: yunling.id, mapAsset: nil,
        area: 68, population: 3.8, tagline: "石桥、老戏台和茶市",
        detail: "云岭区的中心镇，一条溪把镇子分成两半，三座石桥连着两岸。清晨的茶市在戏台前开秤，白墙灰瓦的屋子顺着坡一层层往上叠。",
        specialties: ["云雾茶市", "石桥", "老戏台"], accent: "#6B8F4E", pins: [], available: false
    )

    static let songfeng = WorldRegion(
        id: "songfeng", name: "松风街道", badge: "街道", level: .town, parentID: yunling.id, mapAsset: nil,
        area: 46, population: 4.2, tagline: "竹林深处的民宿",
        detail: "云岭区东侧的山坡街道，整片都是毛竹林。风一过就是松涛一样的声响，半山腰散着十几家民宿和一间只卖三种面的小馆。",
        specialties: ["竹林", "山泉", "民宿"], accent: "#4F7A4A", pins: [], available: false
    )

    static let beishan = WorldRegion(
        id: "beishan", name: "北山乡", badge: "乡", level: .town, parentID: yunling.id, mapAsset: nil,
        area: 92, population: 1.6, tagline: "瀑布和风车",
        detail: "云岭区最北的乡，山脊上立着一排白色风力发电机。溪水从三级瀑布跌下来，只有一条盘山路进出，秋天满山都是野柿子和芒草。",
        specialties: ["三级瀑布", "风车山脊", "野柿子"], accent: "#7A8C52", pins: [], available: false
    )

    static let donggangStreet = WorldRegion(
        id: "donggang_street", name: "东港街道", badge: "街道", level: .town, parentID: donggang.id, mapAsset: nil,
        area: 54, population: 15.6, tagline: "龙门吊和集装箱",
        detail: "东港区的核心街道，深水泊位一字排开，红色龙门吊昼夜不停。早上六点的海鲜市场就在码头外，渔船刚靠岸就能买到还在跳的虾。",
        specialties: ["集装箱码头", "海鲜早市", "港口夜景"], accent: "#C45D3A", pins: [], available: false
    )

    static let lingang = WorldRegion(
        id: "lingang", name: "临港镇", badge: "镇", level: .town, parentID: donggang.id, mapAsset: nil,
        area: 76, population: 8.9, tagline: "造船、储罐和铁路",
        detail: "东港区北面的工业镇。船坞里躺着半成品货轮，白色储罐排成矩阵，货运铁路直接从厂区穿过去。镇上只有一条主街，但夜班的烧烤摊很实在。",
        specialties: ["造船厂", "储罐区", "铁路货运"], accent: "#9C6A48", pins: [], available: false
    )

    static let shayu = WorldRegion(
        id: "shayu", name: "沙屿镇", badge: "镇", level: .town, parentID: donggang.id, mapAsset: nil,
        area: 38, population: 3.1, tagline: "老渔村和沙滩",
        detail: "东港区最南端的老渔村，橙瓦房子贴着海岸线排开。沙滩不大，但沙很细，礁石上还有一座小灯塔。傍晚渔船回港时，整条堤岸都是卖鱼的人。",
        specialties: ["老渔村", "小灯塔", "沙滩"], accent: "#D08452", pins: [], available: false
    )

    static let nanyuTown = WorldRegion(
        id: "nanyu_town", name: "南屿镇", badge: "镇", level: .town, parentID: nanyu.id, mapAsset: nil,
        area: 58, population: 4.6, tagline: "避风渔港和养殖筏",
        detail: "南屿县的主镇，天然避风港里停满渔船。凌晨的鱼市拍卖是岛上最热闹的时候，海面上成片的养殖筏像棋盘。跨海桥通到花岙，桥头能看到整片海湾。",
        specialties: ["鱼市拍卖", "养殖筏", "跨海桥"], accent: "#3F8AA0", pins: [], available: false
    )

    static let huaao = WorldRegion(
        id: "huaao", name: "花岙乡", badge: "乡", level: .town, parentID: nanyu.id, mapAsset: nil,
        area: 34, population: 1.8, tagline: "石屋、礁石和日落",
        detail: "南屿县南边的半岛乡，房子多是用岛上花岗岩垒的，屋顶压着瓦片。退潮时可以走到礁石区捡海螺，日落会把整片石屋染成橘色。",
        specialties: ["花岗岩石屋", "退潮礁石", "日落"], accent: "#B57A50", pins: [], available: false
    )

    static let baifan = WorldRegion(
        id: "baifan", name: "白帆镇", badge: "镇", level: .town, parentID: nanyu.id, mapAsset: nil,
        area: 22, population: 1.2, tagline: "外岛、帆船和一座灯塔",
        detail: "南屿县最外面的小岛镇，只有一班渡船和一座跨海桥能到。港湾里停着十几条白帆船，岛民大多姓白。灯塔在岛的最东端，夜里能看到东港的灯。",
        specialties: ["白帆船", "外岛灯塔", "渡船"], accent: "#4E93AA", pins: [], available: false
    )

    static let beiluTown = WorldRegion(
        id: "beilu_town", name: "北麓镇", badge: "镇", level: .town, parentID: beilu.id, mapAsset: nil,
        area: 84, population: 2.4, tagline: "湖鱼、茶园和枫林",
        detail: "北麓区湖边的镇子，一条环湖路把茶园和村子串起来。湖里出银鱼和胖头鱼，镇上馆子的招牌是砂锅鱼头。秋天枫叶从山脚一路红到湖边。",
        specialties: ["砂锅鱼头", "环湖茶园", "枫林"], accent: "#B07A44", pins: [], available: false
    )

    static let wentang = WorldRegion(
        id: "wentang", name: "温汤街道", badge: "街道", level: .town, parentID: beilu.id, mapAsset: nil,
        area: 52, population: 2.0, tagline: "露天汤池和木屋",
        detail: "北麓区山谷里的温泉街道。十几家温泉旅馆沿着溪流排开，露天汤池用石头垒成，冬天一边泡汤一边看雪。街上还有一家只做温泉蛋的小铺。",
        specialties: ["露天温泉", "温泉蛋", "山谷木屋"], accent: "#A66B45", pins: [], available: false
    )

    // MARK: - 索引

    static let all: [WorldRegion] = [
        city, bay, yunling, donggang, nanyu, beilu,
        bayTown, oldStreet, binhai, lighthouse,
        yunlingTown, songfeng, beishan,
        donggangStreet, lingang, shayu,
        nanyuTown, huaao, baifan,
        beiluTown, wentang
    ]

    static let byID: [String: WorldRegion] = Dictionary(uniqueKeysWithValues: all.map { ($0.id, $0) })

    static func region(_ id: String) -> WorldRegion? { byID[id] }

    static func children(of id: String) -> [WorldRegion] {
        all.filter { $0.parentID == id }
    }

    /// 从市到目标区域的完整路径（含目标）
    static func path(to id: String) -> [WorldRegion] {
        var chain: [WorldRegion] = []
        var cursor = byID[id]
        var guardCount = 0
        while let region = cursor, guardCount < 8 {
            chain.insert(region, at: 0)
            cursor = region.parentID.flatMap { byID[$0] }
            guardCount += 1
        }
        return chain
    }

    static func ancestors(of id: String) -> [WorldRegion] {
        path(to: id).dropLast()
    }

    static func isDescendant(_ candidate: String, of ancestor: String) -> Bool {
        path(to: candidate).contains { $0.id == ancestor }
    }
}

/// 九位 AI 娘当前所在镇街。默认都住在海湾小镇。
enum CharacterPresenceStore {
    private static let key = "world.presence.v1"
    static let changed = Notification.Name("WorldPresenceChanged")

    static func regionID(for characterID: String) -> String {
        let saved = UserDefaults.standard.dictionary(forKey: key) as? [String: String]
        return saved?[characterID] ?? WorldCatalog.bayTownID
    }

    static func setRegion(_ regionID: String, for characterID: String) {
        var saved = (UserDefaults.standard.dictionary(forKey: key) as? [String: String]) ?? [:]
        saved[characterID] = regionID
        UserDefaults.standard.set(saved, forKey: key)
        NotificationCenter.default.post(name: changed, object: nil)
    }

    static func resetAll() {
        UserDefaults.standard.removeObject(forKey: key)
        NotificationCenter.default.post(name: changed, object: nil)
    }

    static var unlockedIDs: [String] {
        CharacterCatalog.all.filter { !$0.locked }.map(\.id)
    }

    /// 某个镇街里常住的角色
    static func characters(in townID: String) -> [String] {
        unlockedIDs.filter { CharacterPresenceStore.regionID(for: $0) == townID }
    }

    /// 某个区域（含下级）里的角色。市/区县地图用它聚合头像。
    static func characters(inSubtree rootID: String) -> [String] {
        unlockedIDs.filter { WorldCatalog.isDescendant(CharacterPresenceStore.regionID(for: $0), of: rootID) }
    }

    static func locationName(of characterID: String) -> String {
        WorldCatalog.region(CharacterPresenceStore.regionID(for: characterID))?.name ?? "海湾小镇"
    }
}
