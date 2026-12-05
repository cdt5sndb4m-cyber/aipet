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
        detail: "栖澜市位于东南沿海，陆域约 1.2 万平方公里，海域约 8600 平方公里。西靠云岭与北麓山脉，东临大海，一条澜江从山谷穿过主城入海。全市下辖 5 个区县、40 个镇街，老城、港口、海岛、茶山与温泉都在一小时生活圈里。",
        specialties: ["海湾老城", "东港集装箱码头", "云岭云雾茶", "南屿渔场", "北麓温泉"],
        accent: "#3F7C8C",
        pins: [
            WorldPin(id: "bay", x: 0.545, y: 0.405),
            WorldPin(id: "yunling", x: 0.205, y: 0.155),
            WorldPin(id: "donggang", x: 0.705, y: 0.165),
            WorldPin(id: "nanyu", x: 0.885, y: 0.255),
            WorldPin(id: "beilu", x: 0.235, y: 0.750)
        ],
        available: true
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
            WorldPin(id: "lighthouse", x: 0.835, y: 0.145),
            WorldPin(id: "jiangbin", x: 0.505, y: 0.245),
            WorldPin(id: "old_street", x: 0.315, y: 0.335),
            WorldPin(id: "bay_town", x: 0.575, y: 0.455),
            WorldPin(id: "wutian", x: 0.205, y: 0.515),
            WorldPin(id: "nantang", x: 0.435, y: 0.585),
            WorldPin(id: "daxuecheng", x: 0.300, y: 0.775),
            WorldPin(id: "binhai", x: 0.665, y: 0.845)
        ],
        available: true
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
            WorldPin(id: "yanhui", x: 0.810, y: 0.165),
            WorldPin(id: "baiyun", x: 0.315, y: 0.275),
            WorldPin(id: "songfeng", x: 0.655, y: 0.335),
            WorldPin(id: "shiqiao", x: 0.205, y: 0.465),
            WorldPin(id: "yunling_town", x: 0.415, y: 0.545),
            WorldPin(id: "chating", x: 0.760, y: 0.555),
            WorldPin(id: "zhuxi", x: 0.530, y: 0.690),
            WorldPin(id: "beishan", x: 0.175, y: 0.775)
        ],
        available: true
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
            WorldPin(id: "lingang", x: 0.510, y: 0.150),
            WorldPin(id: "jintang", x: 0.760, y: 0.245),
            WorldPin(id: "gangbei", x: 0.350, y: 0.320),
            WorldPin(id: "donggang_street", x: 0.615, y: 0.455),
            WorldPin(id: "haimen", x: 0.865, y: 0.545),
            WorldPin(id: "aokou", x: 0.285, y: 0.625),
            WorldPin(id: "nangang", x: 0.570, y: 0.675),
            WorldPin(id: "shayu", x: 0.735, y: 0.820)
        ],
        available: true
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
            WorldPin(id: "shuangjiao", x: 0.365, y: 0.165),
            WorldPin(id: "qingyu", x: 0.565, y: 0.290),
            WorldPin(id: "beiao", x: 0.185, y: 0.395),
            WorldPin(id: "yushan", x: 0.790, y: 0.395),
            WorldPin(id: "nanyu_town", x: 0.405, y: 0.500),
            WorldPin(id: "dengao", x: 0.835, y: 0.690),
            WorldPin(id: "huaao", x: 0.625, y: 0.720),
            WorldPin(id: "baifan", x: 0.235, y: 0.855)
        ],
        available: true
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
            WorldPin(id: "shigu", x: 0.655, y: 0.225),
            WorldPin(id: "xiyuan", x: 0.155, y: 0.345),
            WorldPin(id: "tangkou", x: 0.830, y: 0.390),
            WorldPin(id: "wentang", x: 0.530, y: 0.445),
            WorldPin(id: "fengling", x: 0.745, y: 0.600),
            WorldPin(id: "linquan", x: 0.350, y: 0.615),
            WorldPin(id: "beilu_town", x: 0.205, y: 0.780),
            WorldPin(id: "yunhu", x: 0.445, y: 0.835)
        ],
        available: true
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
        detail: "海湾区最靠海的一块街区，也是目前唯一铺开完整生活场景的小镇。北山脊、西山、老城区、住宅区、滨海区、南山脊、大学城和海滨新城都在步行范围里。九位居民各有自己的活动圈，可以买地、开店、看今天店里来了谁。",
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
        available: true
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
        available: true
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
        available: true
    )

    static let yunlingTown = WorldRegion(
        id: "yunling_town", name: "云岭镇", badge: "镇", level: .town, parentID: yunling.id, mapAsset: nil,
        area: 68, population: 3.8, tagline: "石桥、老戏台和茶市",
        detail: "云岭区的中心镇，一条溪把镇子分成两半，三座石桥连着两岸。清晨的茶市在戏台前开秤，白墙灰瓦的屋子顺着坡一层层往上叠。",
        specialties: ["云雾茶市", "石桥", "老戏台"], accent: "#6B8F4E", pins: [], available: true
    )

    static let songfeng = WorldRegion(
        id: "songfeng", name: "松风街道", badge: "街道", level: .town, parentID: yunling.id, mapAsset: nil,
        area: 46, population: 4.2, tagline: "竹林深处的民宿",
        detail: "云岭区东侧的山坡街道，整片都是毛竹林。风一过就是松涛一样的声响，半山腰散着十几家民宿和一间只卖三种面的小馆。",
        specialties: ["竹林", "山泉", "民宿"], accent: "#4F7A4A", pins: [], available: true
    )

    static let beishan = WorldRegion(
        id: "beishan", name: "北山乡", badge: "乡", level: .town, parentID: yunling.id, mapAsset: nil,
        area: 92, population: 1.6, tagline: "瀑布和风车",
        detail: "云岭区最北的乡，山脊上立着一排白色风力发电机。溪水从三级瀑布跌下来，只有一条盘山路进出，秋天满山都是野柿子和芒草。",
        specialties: ["三级瀑布", "风车山脊", "野柿子"], accent: "#7A8C52", pins: [], available: true
    )

    static let donggangStreet = WorldRegion(
        id: "donggang_street", name: "东港街道", badge: "街道", level: .town, parentID: donggang.id, mapAsset: nil,
        area: 54, population: 15.6, tagline: "龙门吊和集装箱",
        detail: "东港区的核心街道，深水泊位一字排开，红色龙门吊昼夜不停。早上六点的海鲜市场就在码头外，渔船刚靠岸就能买到还在跳的虾。",
        specialties: ["集装箱码头", "海鲜早市", "港口夜景"], accent: "#C45D3A", pins: [], available: true
    )

    static let lingang = WorldRegion(
        id: "lingang", name: "临港镇", badge: "镇", level: .town, parentID: donggang.id, mapAsset: nil,
        area: 76, population: 8.9, tagline: "造船、储罐和铁路",
        detail: "东港区北面的工业镇。船坞里躺着半成品货轮，白色储罐排成矩阵，货运铁路直接从厂区穿过去。镇上只有一条主街，但夜班的烧烤摊很实在。",
        specialties: ["造船厂", "储罐区", "铁路货运"], accent: "#9C6A48", pins: [], available: true
    )

    static let shayu = WorldRegion(
        id: "shayu", name: "沙屿镇", badge: "镇", level: .town, parentID: donggang.id, mapAsset: nil,
        area: 38, population: 3.1, tagline: "老渔村和沙滩",
        detail: "东港区最南端的老渔村，橙瓦房子贴着海岸线排开。沙滩不大，但沙很细，礁石上还有一座小灯塔。傍晚渔船回港时，整条堤岸都是卖鱼的人。",
        specialties: ["老渔村", "小灯塔", "沙滩"], accent: "#D08452", pins: [], available: true
    )

    static let nanyuTown = WorldRegion(
        id: "nanyu_town", name: "南屿镇", badge: "镇", level: .town, parentID: nanyu.id, mapAsset: nil,
        area: 58, population: 4.6, tagline: "避风渔港和养殖筏",
        detail: "南屿县的主镇，天然避风港里停满渔船。凌晨的鱼市拍卖是岛上最热闹的时候，海面上成片的养殖筏像棋盘。跨海桥通到花岙，桥头能看到整片海湾。",
        specialties: ["鱼市拍卖", "养殖筏", "跨海桥"], accent: "#3F8AA0", pins: [], available: true
    )

    static let huaao = WorldRegion(
        id: "huaao", name: "花岙乡", badge: "乡", level: .town, parentID: nanyu.id, mapAsset: nil,
        area: 34, population: 1.8, tagline: "石屋、礁石和日落",
        detail: "南屿县南边的半岛乡，房子多是用岛上花岗岩垒的，屋顶压着瓦片。退潮时可以走到礁石区捡海螺，日落会把整片石屋染成橘色。",
        specialties: ["花岗岩石屋", "退潮礁石", "日落"], accent: "#B57A50", pins: [], available: true
    )

    static let baifan = WorldRegion(
        id: "baifan", name: "白帆镇", badge: "镇", level: .town, parentID: nanyu.id, mapAsset: nil,
        area: 22, population: 1.2, tagline: "外岛、帆船和一座灯塔",
        detail: "南屿县最外面的小岛镇，只有一班渡船和一座跨海桥能到。港湾里停着十几条白帆船，岛民大多姓白。灯塔在岛的最东端，夜里能看到东港的灯。",
        specialties: ["白帆船", "外岛灯塔", "渡船"], accent: "#4E93AA", pins: [], available: true
    )

    static let beiluTown = WorldRegion(
        id: "beilu_town", name: "北麓镇", badge: "镇", level: .town, parentID: beilu.id, mapAsset: nil,
        area: 84, population: 2.4, tagline: "湖鱼、茶园和枫林",
        detail: "北麓区湖边的镇子，一条环湖路把茶园和村子串起来。湖里出银鱼和胖头鱼，镇上馆子的招牌是砂锅鱼头。秋天枫叶从山脚一路红到湖边。",
        specialties: ["砂锅鱼头", "环湖茶园", "枫林"], accent: "#B07A44", pins: [], available: true
    )

    static let wentang = WorldRegion(
        id: "wentang", name: "温汤街道", badge: "街道", level: .town, parentID: beilu.id, mapAsset: nil,
        area: 52, population: 2.0, tagline: "露天汤池和木屋",
        detail: "北麓区山谷里的温泉街道。十几家温泉旅馆沿着溪流排开，露天汤池用石头垒成，冬天一边泡汤一边看雪。街上还有一家只做温泉蛋的小铺。",
        specialties: ["露天温泉", "温泉蛋", "山谷木屋"], accent: "#A66B45", pins: [], available: true
    )

    // MARK: - 索引

    /// 新建镇街的简易构造：统一补齐可进入、无独立地图等字段。
    private static func newTown(
        _ id: String, _ name: String, _ badge: String, _ parentID: String,
        _ area: Double, _ population: Double,
        _ tagline: String, _ detail: String,
        _ specialties: [String], _ accent: String
    ) -> WorldRegion {
        WorldRegion(
            id: id, name: name, badge: badge, level: .town, parentID: parentID,
            mapAsset: nil, area: area, population: population,
            tagline: tagline, detail: detail, specialties: specialties,
            accent: accent, pins: [], available: true
        )
    }

    static let all: [WorldRegion] = [
        city, bay, yunling, donggang, nanyu, beilu,

        bayTown, oldStreet, binhai, lighthouse,
        newTown("jiangbin", "江滨街道", "街道", bay.id, 6.4, 6.2,
                "澜江外滩和夜航船",
                "海湾区北面的滨江街道。沿江修了步道和骑行道，晚上货轮的灯会在江面拖出长线。老码头改成了外滩市集，周末有露天电影和卖热黄酒的小摊。",
                ["江滨外滩", "夜航船", "外滩市集"], "#4E7E9A"),
        newTown("wutian", "梧田街道", "街道", bay.id, 9.1, 11.8,
                "梧田夜市和老菜场",
                "海湾区西面的老居民区。梧桐树把整条街遮住，菜场早上五点开秤，晚上夜市从巷口一直摆到河边，修鞋摊和糖水铺都还在。",
                ["梧田夜市", "老菜场", "梧桐老街"], "#B8794F"),
        newTown("nantang", "南塘街道", "街道", bay.id, 7.3, 9.6,
                "河埠、画舫和南塘街",
                "海湾区南面的河埠街道。南塘河穿街而过，石埠头还停着画舫，沿河是茶馆、旧书摊和修伞铺，下雨天整条街都是伞。",
                ["南塘河", "画舫", "河埠头"], "#4F8C86"),
        newTown("daxuecheng", "大学城街道", "街道", bay.id, 12.6, 8.4,
                "六所大学和一条学生街",
                "海湾区西南的大学城街道。六所大学挤在梧桐和球场之间，学生街从早到晚都有人排队，图书馆顶层能看到整片海湾。",
                ["大学城", "学生街", "图书馆"], "#6A6FA8"),

        yunlingTown, songfeng, beishan,
        newTown("baiyun", "白云镇", "镇", yunling.id, 58, 2.6,
                "云海日出和白云寺",
                "云岭区西北的高山镇。清晨的云海会从山脊漫进镇子，白云寺的钟声比班车还早。镇上人家多在门口晒笋干和野茶。",
                ["云海日出", "白云寺", "晒笋干"], "#6E8B5A"),
        newTown("zhuxi", "竹溪乡", "乡", yunling.id, 74, 1.1,
                "竹海、溪鱼和纸坊",
                "云岭区最深的一条山沟。溪水从竹林里穿出来，老纸坊还在用竹浆做粗纸，夏天把西瓜吊在溪里冰。",
                ["竹海", "溪鱼", "古法纸坊"], "#4F7D4A"),
        newTown("shiqiao", "石桥镇", "镇", yunling.id, 41, 2.2,
                "三座石桥和茶马古道",
                "云岭区南面的老镇。三座石桥连着两岸，茶马古道从镇后翻山，青石板上还留着独轮车的车辙。",
                ["三孔石桥", "茶马古道", "老茶行"], "#7C7A55"),
        newTown("chating", "茶亭街道", "街道", yunling.id, 33, 3.0,
                "老茶亭和云雾茶市",
                "云岭区东面的茶市街道。古道边的茶亭还在施茶，清晨茶农挑着竹篓来赶市，空气里全是炒青味。",
                ["老茶亭", "云雾茶市", "炒青作坊"], "#5E8C4A"),
        newTown("yanhui", "雁回镇", "镇", yunling.id, 63, 1.9,
                "雁回山口和梯田",
                "云岭区北面的山口镇。秋天雁群会在这里歇脚，梯田从山脚一直叠到云里，镇上只有一条街和一间邮局。",
                ["雁回山口", "高山梯田", "老邮局"], "#7A8C52"),

        donggangStreet, lingang, shayu,
        newTown("gangbei", "港北街道", "街道", donggang.id, 39, 7.8,
                "集装箱堆场和司机食堂",
                "东港区北面的港区街道。彩色集装箱堆成城墙，卡车司机在路边食堂吃十块钱的快餐，夜里龙门吊的灯连成一片。",
                ["集装箱堆场", "司机食堂", "港区夜灯"], "#B65D3D"),
        newTown("jintang", "金塘镇", "镇", donggang.id, 47, 5.1,
                "修船厂和金色塘堰",
                "东港区东面的工业镇。修船厂里躺着半旧的渔船，镇外的塘堰在夕阳下是金色的，秋天有人来钓鲈鱼。",
                ["修船厂", "金塘堰", "海钓"], "#9C7048"),
        newTown("aokou", "岙口镇", "镇", donggang.id, 52, 3.4,
                "江海交汇的渔码头",
                "东港区南面的岙口。江水在这里和海水撞在一起，一边浑一边蓝。渔码头不大，但每天都有刚上岸的望潮和青蟹。",
                ["江海交汇", "渔码头", "青蟹"], "#3F8798"),
        newTown("nangang", "南港街道", "街道", donggang.id, 28, 6.6,
                "船坞、冷库和夜班烧烤",
                "东港区最南的港区街道。船坞和冷库挨着排，夜班工人下班后会在路边吃烧烤，海风里全是柴油和孜然味。",
                ["船坞", "冷库", "夜班烧烤"], "#C46A45"),
        newTown("haimen", "海门乡", "乡", donggang.id, 66, 1.3,
                "海门礁和灯塔草坡",
                "东港区最东的乡。海门礁把外海挡在外面，草坡上有一座小灯塔，风大的时候能看见浪花翻过礁石。",
                ["海门礁", "草坡灯塔", "浪花"], "#5C87A8"),

        nanyuTown, huaao, baifan,
        newTown("qingyu", "青屿镇", "镇", nanyu.id, 31, 2.8,
                "网箱养殖和青色小岛",
                "南屿县北面的养殖镇。海面上成片的网箱像棋盘，镇上人天亮前就出海投饵，青屿山把港湾抱在怀里。",
                ["网箱养殖", "青屿山", "海上日出"], "#3F8AA0"),
        newTown("beiao", "北岙乡", "乡", nanyu.id, 26, 1.5,
                "石屋、晒场和北风",
                "南屿县北面的半岛乡。房子全是花岗岩垒的，屋顶压着瓦片，晒场上摊着虾皮和紫菜，冬天北风会从巷子里穿过去。",
                ["花岗岩石屋", "晒虾皮", "北风巷"], "#A97C58"),
        newTown("yushan", "渔山乡", "乡", nanyu.id, 44, 1.0,
                "外海渔场和妈祖庙",
                "南屿县最外侧的渔山。岛上有座小妈祖庙，出海前有人来上香。外海渔场是全县最好的，但只有老船工敢去。",
                ["外海渔场", "妈祖庙", "老船工"], "#4E93AA"),
        newTown("dengao", "灯岙镇", "镇", nanyu.id, 19, 1.7,
                "灯塔湾和夜不熄的灯",
                "南屿县东面的灯塔湾。湾口灯塔整夜不熄，镇上的房子沿着灯塔的光排开，夜里从海上看像一串小灯。",
                ["灯塔湾", "夜航", "海湾石屋"], "#5C87A8"),
        newTown("shuangjiao", "双礁乡", "乡", nanyu.id, 14, 0.8,
                "双礁门和海钓点",
                "南屿县最北的双礁。两块黑礁石把水道夹成一道门，退潮时可以走过去，是岛上年轻人最喜欢的海钓点。",
                ["双礁门", "海钓", "退潮小道"], "#3D8FA6"),

        beiluTown, wentang,
        newTown("linquan", "林泉乡", "乡", beilu.id, 88, 1.2,
                "森林泉眼和护林站",
                "北麓区最深的山乡。林子里有十几处泉眼，护林站的红屋顶在树缝里忽隐忽现，秋天地上全是厚厚一层落叶。",
                ["森林泉眼", "护林站", "落叶林"], "#5E7C4A"),
        newTown("fengling", "枫岭镇", "镇", beilu.id, 71, 2.1,
                "枫岭古道和红枫谷",
                "北麓区东面的枫岭。古道从镇口一直翻到山那边，秋天红枫谷像着了火，镇上人家会卖枫叶书签和烤栗子。",
                ["枫岭古道", "红枫谷", "烤栗子"], "#A65B3A"),
        newTown("shigu", "石鼓镇", "镇", beilu.id, 54, 2.4,
                "石鼓瀑布和水碓房",
                "北麓区北面的山脚镇。溪水从石鼓瀑布跌下来，老水碓房还在舂米，镇上馆子的招牌是溪鱼豆腐锅。",
                ["石鼓瀑布", "老水碓", "溪鱼豆腐"], "#7A7050"),
        newTown("xiyuan", "溪源乡", "乡", beilu.id, 96, 0.9,
                "澜江源头和苔藓林",
                "北麓区最西的溪源。澜江从这里的石缝里流出来，整片林子都是苔藓和蕨类，只有护林员和采药人常走。",
                ["澜江源头", "苔藓林", "采药小径"], "#4F7A4A"),
        newTown("yunhu", "云湖街道", "街道", beilu.id, 37, 3.2,
                "云湖、环湖跑道和鱼市",
                "北麓区湖边的街道。环湖跑道一圈十二公里，清晨有人跑步，傍晚鱼市开秤，湖鱼直接装在竹筐里卖。",
                ["云湖", "环湖跑道", "湖鱼市"], "#3F7C8C"),
        newTown("tangkou", "汤口镇", "镇", beilu.id, 29, 1.8,
                "温泉入河口和汤屋街",
                "北麓区温泉溪入湖口的小镇。汤屋沿着溪排开，冬天整条街都是热气，镇上还有一家只做温泉蛋和米酒的小铺。",
                ["温泉溪", "汤屋街", "温泉蛋"], "#A66B45")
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

/// 白天偶尔出门：每天轮两位去别的镇街，17:00 前回家。
/// 不写 UserDefaults，纯按日期和小时算，所以不会破坏玩家手动设置的位置。
enum CharacterOuting {
    static let startHour = 10
    static let endHour = 17

    static func townID(for characterID: String, at date: Date = AppClock.now) -> String? {
        let hour = Calendar.current.component(.hour, from: date)
        guard hour >= startHour, hour < endHour else { return nil }

        let ids = CharacterCatalog.all.filter { !$0.locked }.map(\.id).sorted()
        guard !ids.isEmpty else { return nil }

        let day = Calendar.current.ordinality(of: .day, in: .year, for: date) ?? 1
        let count = min(2, ids.count)
        let start = (day * count) % ids.count
        let selected = (0..<count).map { ids[(start + $0) % ids.count] }
        guard let index = selected.firstIndex(of: characterID) else { return nil }

        let towns = WorldCatalog.all
            .filter { $0.level == .town && $0.id != WorldCatalog.bayTownID }
            .sorted { $0.id < $1.id }
        guard !towns.isEmpty else { return nil }
        let pick = (day * 17 + index * 23 + characterID.count) % towns.count
        return towns[pick].id
    }

    static func outings(at date: Date = AppClock.now) -> [(id: String, townID: String)] {
        let ids = CharacterCatalog.all.filter { !$0.locked }.map(\.id).sorted()
        return ids.compactMap { id in
            townID(for: id, at: date).map { (id, $0) }
        }
    }
}

/// 九位 AI 娘当前所在镇街。默认都住在海湾小镇。
enum CharacterPresenceStore {
    private static let key = "world.presence.v1"
    static let changed = Notification.Name("WorldPresenceChanged")

    /// 玩家手动指定的位置。没有指定时返回 nil，交给出门/社交活动决定。
    static func savedRegionID(for characterID: String) -> String? {
        (UserDefaults.standard.dictionary(forKey: key) as? [String: String])?[characterID]
    }

    static func regionID(for characterID: String) -> String {
        // 夜里或睡着时统一算在家，城市地图/镇街头像不会把人画到外面。
        if CharacterRhythmCatalog.isAtHome(characterID) {
            return WorldCatalog.bayTownID
        }
        let saved = UserDefaults.standard.dictionary(forKey: key) as? [String: String]
        // 玩家没有手动指定位置时，白天会有两位按日期轮换出门。
        if saved?[characterID] == nil,
           let outing = CharacterOuting.townID(for: characterID) {
            return outing
        }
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
