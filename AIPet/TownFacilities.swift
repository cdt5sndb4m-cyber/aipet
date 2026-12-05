import SwiftUI

/// 镇街里的生活设施类型。地图上只放最常见的六类，完整清单在“设施”里。
enum FacilityKind: String, CaseIterable, Identifiable, Hashable {
    case residence, school, hospital, restaurant, market, bank
    case pharmacy, park, transit, government, culture, delivery, cafe

    var id: String { rawValue }

    var title: String {
        switch self {
        case .residence: return "住宅小区"
        case .school: return "学校"
        case .hospital: return "医院"
        case .restaurant: return "饭店"
        case .market: return "菜场 / 超市"
        case .bank: return "银行"
        case .pharmacy: return "药店"
        case .park: return "公园"
        case .transit: return "交通"
        case .government: return "政务"
        case .culture: return "文体"
        case .delivery: return "快递"
        case .cafe: return "咖啡"
        }
    }

    var shortTitle: String {
        switch self {
        case .residence: return "小区"
        case .school: return "学校"
        case .hospital: return "医院"
        case .restaurant: return "饭店"
        case .market: return "菜场"
        case .bank: return "银行"
        case .pharmacy: return "药店"
        case .park: return "公园"
        case .transit: return "车站"
        case .government: return "政务"
        case .culture: return "文体"
        case .delivery: return "快递"
        case .cafe: return "咖啡"
        }
    }

    var emoji: String {
        switch self {
        case .residence: return "🏘️"
        case .school: return "🏫"
        case .hospital: return "🏥"
        case .restaurant: return "🍜"
        case .market: return "🥬"
        case .bank: return "🏦"
        case .pharmacy: return "💊"
        case .park: return "🌳"
        case .transit: return "🚌"
        case .government: return "🏛️"
        case .culture: return "🎭"
        case .delivery: return "📦"
        case .cafe: return "☕️"
        }
    }

    var tint: Color {
        switch self {
        case .residence: return Color(red: 0.45, green: 0.55, blue: 0.40)
        case .school: return Color(red: 0.30, green: 0.50, blue: 0.72)
        case .hospital: return Color(red: 0.78, green: 0.35, blue: 0.32)
        case .restaurant: return Color(red: 0.82, green: 0.52, blue: 0.26)
        case .market: return Color(red: 0.36, green: 0.58, blue: 0.38)
        case .bank: return Color(red: 0.42, green: 0.48, blue: 0.58)
        case .pharmacy: return Color(red: 0.52, green: 0.42, blue: 0.66)
        case .park: return Color(red: 0.34, green: 0.58, blue: 0.36)
        case .transit: return Color(red: 0.35, green: 0.55, blue: 0.70)
        case .government: return Color(red: 0.55, green: 0.46, blue: 0.36)
        case .culture: return Color(red: 0.65, green: 0.40, blue: 0.55)
        case .delivery: return Color(red: 0.50, green: 0.44, blue: 0.36)
        case .cafe: return Color(red: 0.56, green: 0.38, blue: 0.26)
        }
    }
}

/// 一个具体设施。位置是相对底图的 0~1 坐标。
struct TownFacility: Identifiable, Hashable {
    let id: String
    let townID: String
    let name: String
    let kind: FacilityKind
    let x: Double
    let y: Double
    let address: String
    let detail: String
    let openHour: Int
    let closeHour: Int
    let onMap: Bool

    var hoursText: String {
        if openHour == 0 && closeHour == 24 { return "24 小时" }
        return String(format: "%02d:00–%02d:00", openHour, closeHour)
    }

    var isOpenNow: Bool {
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        if openHour == 0 && closeHour == 24 { return true }
        if closeHour > openHour { return hour >= openHour && hour < closeHour }
        return hour >= openHour || hour < closeHour
    }

    var statusText: String { isOpenNow ? "营业中" : "已打烊" }
}

enum TownFacilityCatalog {
    static func facilities(for townID: String) -> [TownFacility] {
        byTown[townID] ?? []
    }

    static func facility(id: String, townID: String) -> TownFacility? {
        facilities(for: townID).first { $0.id == id }
    }

    private static let byTown: [String: [TownFacility]] = {
        var result: [String: [TownFacility]] = [:]
        for blueprint in TownBlueprintCatalog.all {
            result[blueprint.regionID] = makeFacilities(for: blueprint)
        }
        return result
    }()

    // MARK: - 生成

    private struct Seed {
        let kind: FacilityKind
        let name: String
        let detail: String
        let open: Int
        let close: Int
    }

    private static func makeFacilities(for blueprint: TownBlueprint) -> [TownFacility] {
        if blueprint.regionID == WorldCatalog.bayTownID {
            return bayFacilities
        }
        let s = shortName(blueprint.name)
        let seeds = seeds(for: blueprint.template, short: s)
        let slots = slots(for: blueprint.template)
        var usedOnMap: Set<FacilityKind> = []

        return seeds.enumerated().map { index, seed in
            let slot = slots[index % slots.count]
            let show = !usedOnMap.contains(seed.kind) && mapKinds.contains(seed.kind)
            if show { usedOnMap.insert(seed.kind) }
            return TownFacility(
                id: "\(blueprint.regionID)_facility_\(index + 1)",
                townID: blueprint.regionID,
                name: seed.name,
                kind: seed.kind,
                x: slot.x, y: slot.y,
                address: "\(blueprint.name) · \(blueprint.zoneNames[index % blueprint.zoneNames.count])",
                detail: seed.detail,
                openHour: seed.open, closeHour: seed.close,
                onMap: show
            )
        }
    }

    private static let mapKinds: Set<FacilityKind> = [.residence, .school, .hospital, .restaurant, .market, .park]

    private static func shortName(_ name: String) -> String {
        for suffix in ["街道", "小镇", "镇", "乡"] where name.hasSuffix(suffix) {
            return String(name.dropLast(suffix.count))
        }
        return name
    }

    private static func seeds(for template: TownTemplate, short s: String) -> [Seed] {
        switch template {
        case .bay:
            return []
        case .oldPort:
            return [
                Seed(kind: .residence, name: "\(s)家园", detail: "十二栋老居民楼，八百多户。楼下有快递柜、旧车棚和两棵大梧桐，傍晚全是下棋的老人。", open: 0, close: 24),
                Seed(kind: .school, name: "\(s)中心小学", detail: "一到六年级，操场边有一排香樟。放学时门口停满电动车，小卖部的冰柜最先卖空。", open: 7, close: 18),
                Seed(kind: .hospital, name: "\(s)社区卫生服务中心", detail: "全科门诊、输液室和儿童保健。夜里看急诊要去区医院，门口常年停着一辆转诊车。", open: 8, close: 20),
                Seed(kind: .restaurant, name: "\(s)老街面馆", detail: "雪菜肉丝面和猪油拌饭，中午排队到门外。老板记得每个熟客要不要葱。", open: 7, close: 21),
                Seed(kind: .restaurant, name: "\(s)夜宵排档", detail: "晚上五点才支棚，炒粉干、卤味和冰啤酒。收摊时整条街都是塑料凳拖动的声音。", open: 17, close: 24),
                Seed(kind: .market, name: "\(s)菜市场", detail: "早上五点开秤，鱼摊在最里面，地面总是湿的。门口有家卖了二十年的豆浆摊。", open: 5, close: 19),
                Seed(kind: .bank, name: "栖澜银行\(s)支行", detail: "取号机、两个窗口，下午四点后只开一个。门口的石阶上总有人坐着等叫号。", open: 9, close: 17),
                Seed(kind: .pharmacy, name: "\(s)大药房", detail: "常用药、量血压和代煎中药。夜里按门铃，值班的人会从后面的小房间出来。", open: 8, close: 22),
                Seed(kind: .park, name: "\(s)口袋公园", detail: "几棵香樟、一圈塑胶步道和两张石桌。早上有人打太极，傍晚有人遛狗。", open: 6, close: 22),
                Seed(kind: .transit, name: "\(s)公交站", detail: "37 路和社区巴士都在这里停。站牌上贴着手写的末班车时间。", open: 5, close: 23),
                Seed(kind: .government, name: "\(s)便民服务中心", detail: "社保、医保、居住证明都能办。取号要趁早，下午四点半后窗口就少了。", open: 9, close: 17),
                Seed(kind: .culture, name: "\(s)文化礼堂", detail: "周末放老电影，平时有人下棋、排练合唱。门口黑板上写着本周活动。", open: 9, close: 21),
                Seed(kind: .delivery, name: "\(s)快递驿站", detail: "三个货架，取件报手机尾号。老板娘同时管着团购和代收水电费。", open: 8, close: 20),
                Seed(kind: .cafe, name: "\(s)咖啡馆", detail: "两张靠窗小桌，老板养了一只橘猫。下午三点以后，整条街最安静的地方。", open: 9, close: 23)
            ]
        case .coast:
            return [
                Seed(kind: .residence, name: "\(s)渔家新村", detail: "白墙橙瓦的联排小楼，门口晒着渔网和虾皮。台风季大家会一起把船拖上岸。", open: 0, close: 24),
                Seed(kind: .school, name: "\(s)中心小学", detail: "全校不到三百个孩子，很多从外村坐渡船来。操场边能看到海，升旗时风很大。", open: 7, close: 18),
                Seed(kind: .hospital, name: "\(s)卫生院", detail: "一间全科诊室、两张观察床。处理不了的伤会直接联系县医院派船。", open: 8, close: 20),
                Seed(kind: .restaurant, name: "\(s)海鲜面馆", detail: "招牌是望潮面和黄鱼面，浇头看当天船上带回什么。上午十点开门，卖完就收。", open: 10, close: 20),
                Seed(kind: .restaurant, name: "\(s)码头排档", detail: "塑料凳摆在堤岸上，虾是活的，啤酒泡在冰水里。涨潮时脚边就是海水。", open: 17, close: 24),
                Seed(kind: .market, name: "\(s)渔市", detail: "凌晨四点的拍卖最热闹，手电筒照着一筐筐鱼。晚了只能买到挑剩的小杂鱼。", open: 4, close: 12),
                Seed(kind: .bank, name: "\(s)农商行", detail: "一间门面、一台 ATM。渔民贷款和补贴都在这儿办，柜台后的人认识每一家。", open: 8, close: 17),
                Seed(kind: .pharmacy, name: "\(s)海风药房", detail: "晕船药、创可贴和风湿膏卖得最好。门口挂着一串贝壳风铃。", open: 8, close: 21),
                Seed(kind: .park, name: "\(s)海风公园", detail: "一条靠海的木栈道和几盏路灯。晚饭后有人散步，也有人坐在堤上等渔船回港。", open: 6, close: 22),
                Seed(kind: .transit, name: "\(s)码头站", detail: "渡船和环岛公交在这里换乘。候船室有一台老风扇和一块潮汐表。", open: 5, close: 23),
                Seed(kind: .government, name: "\(s)渔业服务站", detail: "办船证、报进出港、领救生衣。墙上贴着台风预警和最近的海况。", open: 8, close: 17),
                Seed(kind: .culture, name: "\(s)渔俗馆", detail: "旧渔网、木船模型和几十年前的照片。周末有老人来教孩子编绳结。", open: 9, close: 20),
                Seed(kind: .delivery, name: "\(s)快递驿站", detail: "快递跟着渡船来，通常比城里晚一天。取件时顺便能买到冰棍和电池。", open: 8, close: 19),
                Seed(kind: .cafe, name: "\(s)海边咖啡", detail: "一间玻璃小屋，涨潮时像漂在水上。老板只在天气好的时候开门。", open: 10, close: 22)
            ]
        case .mountain:
            return [
                Seed(kind: .residence, name: "\(s)山居", detail: "几排白墙灰瓦的房子顺着坡叠上去，门口堆着柴火和腌菜坛。入夜后只剩虫鸣。", open: 0, close: 24),
                Seed(kind: .school, name: "\(s)希望小学", detail: "六个年级、三间教室，孩子们大多走山路来。操场是一块平整过的水泥地。", open: 7, close: 17),
                Seed(kind: .hospital, name: "\(s)卫生院", detail: "一名全科医生和两名护士。雨天山路难走，急诊要靠镇上的面包车送。", open: 8, close: 20),
                Seed(kind: .restaurant, name: "\(s)农家菜馆", detail: "土鸡、笋干和溪鱼，米饭用木桶蒸。菜单写在门口的小黑板上，卖完就擦掉。", open: 10, close: 21),
                Seed(kind: .restaurant, name: "\(s)溪边面店", detail: "只有三种面，浇头是雪菜、笋干和煎蛋。溪水从店后的石缝里流过去。", open: 7, close: 19),
                Seed(kind: .market, name: "\(s)山货市集", detail: "清晨在祠堂前开摊，茶叶、笋干、菌子和土蜂蜜都摆在竹筐里。中午前就散了。", open: 5, close: 12),
                Seed(kind: .bank, name: "\(s)农商行", detail: "一间小门面，柜台后的人兼管着快递和话费充值。赶集日最忙。", open: 8, close: 17),
                Seed(kind: .pharmacy, name: "\(s)山里药铺", detail: "除了常用药，还卖草药和膏药。老药师会把用法写在纸包上。", open: 8, close: 20),
                Seed(kind: .park, name: "\(s)溪边公园", detail: "一段溪岸、两座石凳和一棵很大的樟树。夏天有人把西瓜吊在溪水里冰。", open: 6, close: 22),
                Seed(kind: .transit, name: "\(s)客运站", detail: "一天四班车，末班在下午五点。候车室里有一台饮水机和一张旧时刻表。", open: 6, close: 18),
                Seed(kind: .government, name: "\(s)便民服务中心", detail: "办社保、开证明、领补贴。门口的黑板写着本周下山班车的时间。", open: 9, close: 17),
                Seed(kind: .culture, name: "\(s)茶文化礼堂", detail: "老戏台改的，农闲时有人唱戏，平时摆着几张茶桌。墙上挂着采茶的老照片。", open: 9, close: 21),
                Seed(kind: .delivery, name: "\(s)快递代收点", detail: "和村口小卖部共用一间屋。快递车三天来一次，取件要自己翻纸箱。", open: 8, close: 19),
                Seed(kind: .cafe, name: "\(s)山腰咖啡", detail: "半山腰的一间木屋，只有手冲和红茶。天气好时能看到整条山谷的云。", open: 10, close: 21)
            ]
        case .forest:
            return [
                Seed(kind: .residence, name: "\(s)林语小筑", detail: "几栋木屋散在枫树和溪水之间，冬天屋檐下挂着冰凌。住户多是温泉旅馆的员工。", open: 0, close: 24),
                Seed(kind: .school, name: "\(s)中心小学", detail: "全校一百多个孩子，校车每天沿着环湖路接人。操场边就是一片枫林。", open: 7, close: 17),
                Seed(kind: .hospital, name: "\(s)温泉卫生院", detail: "除了常见病，还处理泡汤头晕和山路扭伤。冬天最忙，门口总有人裹着浴衣等。", open: 8, close: 21),
                Seed(kind: .restaurant, name: "\(s)汤屋食堂", detail: "温泉旅馆的公共食堂，招牌是砂锅鱼头和温泉蛋。晚上九点后只供应面条。", open: 7, close: 22),
                Seed(kind: .restaurant, name: "\(s)溪鱼馆", detail: "溪鱼现捞现做，一鱼两吃。老板会在桌边告诉你哪块肉最嫩。", open: 10, close: 21),
                Seed(kind: .market, name: "\(s)山货铺", detail: "干菌、笋干、土蜂蜜和枫叶书签。老板娘会按季节换门口的木牌。", open: 8, close: 19),
                Seed(kind: .bank, name: "\(s)农商行", detail: "一间木门面，柜台后的人认识所有旅馆老板。旺季取现金要排队。", open: 8, close: 17),
                Seed(kind: .pharmacy, name: "\(s)林间药房", detail: "常用药、晕车药和泡汤后用的润肤膏。门口木架上摆着晒干的草药。", open: 8, close: 21),
                Seed(kind: .park, name: "\(s)枫林公园", detail: "一条木栈道穿过枫林，秋天满地红叶。清晨有人来捡枫叶做书签。", open: 6, close: 22),
                Seed(kind: .transit, name: "\(s)温泉客运站", detail: "从市区来的班车在这里掉头，旺季会加开两班。候车室有温泉地图。", open: 6, close: 20),
                Seed(kind: .government, name: "\(s)游客服务中心", detail: "问路、寄存行李、买温泉票都在这里。工作人员会提醒哪条山路在修。", open: 8, close: 20),
                Seed(kind: .culture, name: "\(s)森林礼堂", detail: "木结构的小礼堂，周末放自然纪录片，也办过护林员的摄影展。", open: 9, close: 21),
                Seed(kind: .delivery, name: "\(s)快递驿站", detail: "和旅馆前台共用一间屋。旺季快递堆到门口，老板按房号分。", open: 8, close: 20),
                Seed(kind: .cafe, name: "\(s)湖边咖啡", detail: "面湖的一排高脚凳，只有手冲和热可可。冬天窗户上全是雾气。", open: 9, close: 22)
            ]
        }
    }

    private static func slots(for template: TownTemplate) -> [(x: Double, y: Double)] {
        switch template {
        case .bay:
            return []
        case .oldPort:
            return [(0.16, 0.30), (0.70, 0.24), (0.84, 0.48), (0.18, 0.61),
                    (0.33, 0.77), (0.57, 0.84), (0.73, 0.67), (0.50, 0.30),
                    (0.28, 0.43), (0.62, 0.55)]
        case .coast:
            return [(0.18, 0.26), (0.39, 0.22), (0.82, 0.27), (0.15, 0.53),
                    (0.72, 0.43), (0.85, 0.70), (0.55, 0.85), (0.32, 0.70),
                    (0.55, 0.48), (0.25, 0.82)]
        case .mountain:
            return [(0.16, 0.30), (0.40, 0.22), (0.82, 0.20), (0.18, 0.55),
                    (0.56, 0.60), (0.78, 0.55), (0.30, 0.78), (0.62, 0.85),
                    (0.42, 0.42), (0.68, 0.72)]
        case .forest:
            return [(0.18, 0.28), (0.52, 0.22), (0.85, 0.35), (0.14, 0.55),
                    (0.72, 0.55), (0.55, 0.78), (0.30, 0.82), (0.82, 0.75),
                    (0.38, 0.45), (0.62, 0.62)]
        }
    }

    // MARK: - 海湾小镇：按原有地图手工摆

    private static let bayFacilities: [TownFacility] = [
        TownFacility(id: "bay_facility_residence", townID: WorldCatalog.bayTownID, name: "潮汐路社区", kind: .residence,
                     x: 0.22, y: 0.41, address: "潮汐路 7 号", detail: "六栋老居民楼，楼下是鱼丸铺、修鞋摊和快递柜。傍晚有人把竹椅搬到门口乘凉。", openHour: 0, closeHour: 24, onMap: true),
        TownFacility(id: "bay_facility_school", townID: WorldCatalog.bayTownID, name: "海湾中心小学", kind: .school,
                     x: 0.40, y: 0.33, address: "钟楼大道 5 号", detail: "百年小学，操场边有一棵大榕树。放学时整条钟楼大道都是接孩子的电动车。", openHour: 7, closeHour: 18, onMap: true),
        TownFacility(id: "bay_facility_hospital", townID: WorldCatalog.bayTownID, name: "海湾区人民医院", kind: .hospital,
                     x: 0.31, y: 0.30, address: "钟楼大道 1 号", detail: "区级综合医院，急诊 24 小时。门诊楼后面有一排老樟树和一个小花园。", openHour: 0, closeHour: 24, onMap: true),
        TownFacility(id: "bay_facility_restaurant", townID: WorldCatalog.bayTownID, name: "老街面馆", kind: .restaurant,
                     x: 0.47, y: 0.46, address: "钟楼大道 17 号", detail: "雪菜黄鱼面和猪油拌饭，晚上七点后要排队。老板记得每个熟客要不要葱。", openHour: 7, closeHour: 22, onMap: true),
        TownFacility(id: "bay_facility_market", townID: WorldCatalog.bayTownID, name: "老城菜市场", kind: .market,
                     x: 0.24, y: 0.47, address: "黑石巷 2 号", detail: "早上五点开秤，鱼摊在最里面。门口豆浆摊的老板娘会替人看孩子。", openHour: 5, closeHour: 19, onMap: true),
        TownFacility(id: "bay_facility_park", townID: WorldCatalog.bayTownID, name: "灯塔公园", kind: .park,
                     x: 0.69, y: 0.36, address: "灯塔街道 · 灯塔岬", detail: "绕着灯塔的一圈草坡和礁石步道。风很大，长椅上都钉着防风的木条。", openHour: 6, closeHour: 22, onMap: true),
        TownFacility(id: "bay_facility_residence2", townID: WorldCatalog.bayTownID, name: "海湾花园", kind: .residence,
                     x: 0.18, y: 0.40, address: "住宅区 · 松园小区旁", detail: "海湾小镇最早的一批商品房，六层没有电梯。院子里有一棵很大的玉兰。", openHour: 0, closeHour: 24, onMap: false),
        TownFacility(id: "bay_facility_school2", townID: WorldCatalog.bayTownID, name: "大学城附中", kind: .school,
                     x: 0.35, y: 0.76, address: "大学城 · 图书馆路", detail: "大学城边上的完全中学，晚自习到九点半。门口书店卖最多的是一块钱的草稿纸。", openHour: 7, closeHour: 21, onMap: false),
        TownFacility(id: "bay_facility_restaurant2", townID: WorldCatalog.bayTownID, name: "海边排档", kind: .restaurant,
                     x: 0.40, y: 0.57, address: "贝壳路 · 沙滩入口", detail: "塑料凳、白炽灯，虾是活的。夏天会把桌子摆到沙滩上，涨潮前再收回来。", openHour: 17, closeHour: 24, onMap: false),
        TownFacility(id: "bay_facility_bank", townID: WorldCatalog.bayTownID, name: "海湾证券交易所", kind: .bank,
                     x: 0.55, y: 0.40, address: "老城区 · 钟楼大道", detail: "老城唯一一家证券营业部，门口电子屏滚动着红绿数字。下午三点后大厅就空了。", openHour: 9, closeHour: 17, onMap: false),
        TownFacility(id: "bay_facility_pharmacy", townID: WorldCatalog.bayTownID, name: "湾口药房", kind: .pharmacy,
                     x: 0.62, y: 0.40, address: "老城区 · 湾口路", detail: "常用药、量血压和代煎中药。夜里按门铃，值班的人会从后面小房间出来。", openHour: 8, closeHour: 22, onMap: false),
        TownFacility(id: "bay_facility_government", townID: WorldCatalog.bayTownID, name: "老城社区服务中心", kind: .government,
                     x: 0.30, y: 0.42, address: "老城区 · 钟楼大道", detail: "办居住证明、社保和老年卡。门口的宣传栏贴着本周活动。", openHour: 9, closeHour: 17, onMap: false),
        TownFacility(id: "bay_facility_culture", townID: WorldCatalog.bayTownID, name: "大学城图书馆", kind: .culture,
                     x: 0.24, y: 0.78, address: "大学城 · 图书馆路 1 号", detail: "六层，顶层有一整面朝海的窗。考试周凌晨两点还有灯亮着。", openHour: 8, closeHour: 22, onMap: false),
        TownFacility(id: "bay_facility_cinema", townID: WorldCatalog.bayTownID, name: "老城电影院", kind: .culture,
                     x: 0.45, y: 0.40, address: "老城区 · 钟楼大道", detail: "只有一个厅，放映机还是胶片的。周二半价，门口卖五块钱一袋的炒瓜子。", openHour: 10, closeHour: 24, onMap: false),
        TownFacility(id: "bay_facility_transit", townID: WorldCatalog.bayTownID, name: "地铁老城站", kind: .transit,
                     x: 0.46, y: 0.53, address: "地铁 1 号线", detail: "B 口出来就是老城夜市。早高峰有人在这里卖粢饭团和豆浆。", openHour: 5, closeHour: 23, onMap: false),
        TownFacility(id: "bay_facility_delivery", townID: WorldCatalog.bayTownID, name: "老城快递驿站", kind: .delivery,
                     x: 0.28, y: 0.44, address: "黑石巷 · 社区服务中心旁", detail: "三个货架，取件报手机尾号。老板娘同时管着团购和代收水电费。", openHour: 8, closeHour: 20, onMap: false),
        TownFacility(id: "bay_facility_cafe", townID: WorldCatalog.bayTownID, name: "潮汐咖啡", kind: .cafe,
                     x: 0.65, y: 0.47, address: "滨海区 · 潮汐路", detail: "两张靠窗小桌，老板养了一只橘猫。下午三点以后，整条街最安静的地方。", openHour: 9, closeHour: 23, onMap: false)
    ]
}
