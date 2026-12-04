import Foundation

/// 片区里的一栋楼/一个地方。设施能对上名字的，点进去就是设施详情；
/// 对不上的地标就在片区面板里展开一句介绍。
struct AreaBuilding: Identifiable, Hashable {
    let id: String
    let name: String
    let emoji: String
    let kind: String
    let detail: String
    var facilityName: String? = nil
}

enum AreaBuildingCatalog {
    static func buildings(for blueprint: TownBlueprint, area: TownAreaLabel) -> [AreaBuilding] {
        if blueprint.isBay, let list = bayBuildings[area.id] {
            return list
        }

        let facilities = TownFacilityCatalog.facilities(for: blueprint.regionID).filter {
            nearestArea(in: blueprint, x: $0.x, y: $0.y)?.id == area.id
        }
        var list = facilities.map { facility in
            AreaBuilding(
                id: "facility-\(facility.id)",
                name: facility.name,
                emoji: facility.kind.emoji,
                kind: facility.kind.title,
                detail: facility.detail,
                facilityName: facility.name
            )
        }

        if list.isEmpty {
            list = genericBuildings(for: blueprint, area: area)
        } else if list.count < 3 {
            list.append(contentsOf: genericBuildings(for: blueprint, area: area).prefix(3 - list.count))
        }
        return list
    }

    private static func nearestArea(in blueprint: TownBlueprint, x: Double, y: Double) -> TownAreaLabel? {
        blueprint.areas.min {
            hypot($0.x - x, $0.y - y) < hypot($1.x - x, $1.y - y)
        }
    }

    private static func genericBuildings(for blueprint: TownBlueprint, area: TownAreaLabel) -> [AreaBuilding] {
        let prefix = area.text
        switch blueprint.template {
        case .bay, .oldPort:
            return [
                AreaBuilding(id: "\(area.id)-homes", name: "\(prefix)居民楼", emoji: "🏠",
                             kind: "住宅", detail: "几排临街的老楼，楼下是车棚、快递柜和一张石桌。"),
                AreaBuilding(id: "\(area.id)-shops", name: "\(prefix)沿街铺面", emoji: "🏪",
                             kind: "商铺", detail: "门面都不大，早上卖早点，晚上收得很晚。"),
                AreaBuilding(id: "\(area.id)-lane", name: "\(prefix)小巷", emoji: "🪧",
                             kind: "街巷", detail: "一条能穿到隔壁片区的窄巷，墙上贴着褪色的通知。")
            ]
        case .coast:
            return [
                AreaBuilding(id: "\(area.id)-yard", name: "\(prefix)渔家小院", emoji: "🏡",
                             kind: "院落", detail: "门口晒着渔网和虾皮，风一大就能闻到海腥味。"),
                AreaBuilding(id: "\(area.id)-pier", name: "\(prefix)小码头", emoji: "⛵️",
                             kind: "码头", detail: "几条小船系在石桩上，退潮时能走到滩涂边。"),
                AreaBuilding(id: "\(area.id)-shed", name: "\(prefix)晒场", emoji: "🪣",
                             kind: "空地", detail: "白天晒鱼干，傍晚收完就只剩竹架和几只猫。")
            ]
        case .mountain:
            return [
                AreaBuilding(id: "\(area.id)-house", name: "\(prefix)山居", emoji: "🏡",
                             kind: "山居", detail: "白墙灰瓦顺着坡叠上去，门口堆着柴火和腌菜坛。"),
                AreaBuilding(id: "\(area.id)-tea", name: "\(prefix)茶棚", emoji: "🍵",
                             kind: "茶棚", detail: "几张竹椅，一壶粗茶，山风从廊下穿过去。"),
                AreaBuilding(id: "\(area.id)-path", name: "\(prefix)石阶", emoji: "🪜",
                             kind: "山路", detail: "石阶被雨水磨得发亮，两边是蕨草和野茶。")
            ]
        case .forest:
            return [
                AreaBuilding(id: "\(area.id)-cabin", name: "\(prefix)木屋", emoji: "🛖",
                             kind: "木屋", detail: "原木墙、铁皮顶，屋檐下挂着一串风铃。"),
                AreaBuilding(id: "\(area.id)-bath", name: "\(prefix)汤池", emoji: "♨️",
                             kind: "汤池", detail: "石头围起来的一汪热水，夜里能看到白汽。"),
                AreaBuilding(id: "\(area.id)-trail", name: "\(prefix)林间道", emoji: "🌲",
                             kind: "步道", detail: "松针铺了一地，走上去没什么声音。")
            ]
        }
    }

    private static let bayBuildings: [String: [AreaBuilding]] = [
        "north": [
            AreaBuilding(id: "bay-north-trail", name: "北山脊步道", emoji: "🥾", kind: "步道",
                         detail: "沿着山脊走四十分钟能到望海亭，路上没有路灯。"),
            AreaBuilding(id: "bay-north-pavilion", name: "望海亭", emoji: "⛩️", kind: "亭子",
                         detail: "一座水泥小亭，能看见整个海湾和远处的船。"),
            AreaBuilding(id: "bay-north-tea", name: "北山茶园", emoji: "🍃", kind: "茶园",
                         detail: "十几亩坡地茶，采茶季会有临时工棚。")
        ],
        "west": [
            AreaBuilding(id: "bay-west-terrace", name: "西山梯田", emoji: "🌾", kind: "梯田",
                         detail: "一层层水田从山脚铺上去，秋天是整片金黄。"),
            AreaBuilding(id: "bay-west-orchard", name: "西山果园", emoji: "🍊", kind: "果园",
                         detail: "橘子和杨梅各占一半，果园边有一间看果的小屋。"),
            AreaBuilding(id: "bay-west-shrine", name: "山脚土地庙", emoji: "🏮", kind: "小庙",
                         detail: "只有一间屋，门口香炉里总插着几根没烧完的香。")
        ],
        "old": [
            AreaBuilding(id: "bay-old-clock", name: "钟楼", emoji: "🕰️", kind: "地标",
                         detail: "老城的中心，整点会响，声音能传到码头。"),
            AreaBuilding(id: "bay-old-books", name: "老城旧书店", emoji: "📚", kind: "书店",
                         detail: "书架挤到天花板，老板按斤卖旧书，也收旧信。"),
            AreaBuilding(id: "bay-old-cinema", name: "老城电影院", emoji: "🎬", kind: "电影院",
                         detail: "只有一个厅，周二半价，门口卖五块钱一袋的炒瓜子。", facilityName: "老城电影院"),
            AreaBuilding(id: "bay-old-noodle", name: "老街面馆", emoji: "🍜", kind: "饭店",
                         detail: "雪菜黄鱼面和猪油拌饭，晚上七点后要排队。", facilityName: "老街面馆"),
            AreaBuilding(id: "bay-old-market", name: "老城菜市场", emoji: "🥬", kind: "菜场",
                         detail: "早上五点开秤，鱼摊在最里面，门口豆浆摊会替人看孩子。", facilityName: "老城菜市场"),
            AreaBuilding(id: "bay-old-pharmacy", name: "湾口药房", emoji: "💊", kind: "药店",
                         detail: "常用药、量血压和代煎中药，夜里按门铃有人值班。", facilityName: "湾口药房"),
            AreaBuilding(id: "bay-old-school", name: "海湾中心小学", emoji: "🏫", kind: "学校",
                         detail: "百年小学，操场边有一棵大榕树。", facilityName: "海湾中心小学"),
            AreaBuilding(id: "bay-old-hospital", name: "海湾区人民医院", emoji: "🏥", kind: "医院",
                         detail: "区级综合医院，急诊 24 小时。", facilityName: "海湾区人民医院"),
            AreaBuilding(id: "bay-old-bank", name: "海湾证券交易所", emoji: "🏦", kind: "银行",
                         detail: "老城唯一一家证券营业部，下午三点后大厅就空了。", facilityName: "海湾证券交易所"),
            AreaBuilding(id: "bay-old-metro", name: "地铁老城站", emoji: "🚇", kind: "地铁站",
                         detail: "B 口出来就是老城夜市，早高峰有人卖粢饭团。", facilityName: "地铁老城站"),
            AreaBuilding(id: "bay-old-delivery", name: "老城快递驿站", emoji: "📦", kind: "快递",
                         detail: "三个货架，取件报手机尾号。", facilityName: "老城快递驿站")
        ],
        "res": [
            AreaBuilding(id: "bay-res-songyuan", name: "松园小区", emoji: "🏘️", kind: "小区",
                         detail: "六层老楼，院子里有一棵很大的玉兰。"),
            AreaBuilding(id: "bay-res-garden", name: "海湾花园", emoji: "🏡", kind: "小区",
                         detail: "海湾小镇最早的一批商品房，没有电梯。", facilityName: "海湾花园"),
            AreaBuilding(id: "bay-res-tide", name: "潮汐路社区", emoji: "🏠", kind: "社区",
                         detail: "六栋老居民楼，楼下是鱼丸铺、修鞋摊和快递柜。", facilityName: "潮汐路社区"),
            AreaBuilding(id: "bay-res-center", name: "老城社区服务中心", emoji: "🏛️", kind: "政务",
                         detail: "办居住证明、社保和老年卡。", facilityName: "老城社区服务中心"),
            AreaBuilding(id: "bay-res-park", name: "社区公园", emoji: "🌳", kind: "公园",
                         detail: "几张石桌、一圈步道，早上有人打太极。")
        ],
        "bay": [
            AreaBuilding(id: "bay-bay-lighthouse", name: "灯塔", emoji: "🗼", kind: "地标",
                         detail: "白色的老灯塔，晚上灯一亮，海上就能看见。"),
            AreaBuilding(id: "bay-bay-pier", name: "码头", emoji: "⛵️", kind: "码头",
                         detail: "渔船和渡船都从这里进出，早上最热闹。"),
            AreaBuilding(id: "bay-bay-seafood", name: "海鲜排档", emoji: "🦐", kind: "饭店",
                         detail: "塑料凳、白炽灯，虾是活的。", facilityName: "海边排档"),
            AreaBuilding(id: "bay-bay-cafe", name: "潮汐咖啡", emoji: "☕️", kind: "咖啡",
                         detail: "两张靠窗小桌，老板养了一只橘猫。", facilityName: "潮汐咖啡"),
            AreaBuilding(id: "bay-bay-park", name: "灯塔公园", emoji: "🌊", kind: "公园",
                         detail: "绕着灯塔的一圈草坡和礁石步道。", facilityName: "灯塔公园"),
            AreaBuilding(id: "bay-bay-beach", name: "月牙沙滩", emoji: "🏖️", kind: "沙滩",
                         detail: "退潮时能捡到小螃蟹，夏天傍晚有人放风筝。")
        ],
        "south": [
            AreaBuilding(id: "bay-south-trail", name: "南山步道", emoji: "🥾", kind: "步道",
                         detail: "从老城翻到大学城的一条石阶路，晚上很暗。"),
            AreaBuilding(id: "bay-south-clearing", name: "林间空地", emoji: "🌲", kind: "空地",
                         detail: "几棵松树围出来的一块平地，有人在这里练车。"),
            AreaBuilding(id: "bay-south-orchard", name: "南坡果园", emoji: "🍑", kind: "果园",
                         detail: "桃子和李子各一片，果子熟的时候会摆摊。")
        ],
        "uni": [
            AreaBuilding(id: "bay-uni-library", name: "大学城图书馆", emoji: "📖", kind: "图书馆",
                         detail: "六层，顶层有一整面朝海的窗。考试周凌晨两点还有灯亮着。", facilityName: "大学城图书馆"),
            AreaBuilding(id: "bay-uni-teach", name: "第一教学楼", emoji: "🏫", kind: "教学楼",
                         detail: "公共课都在这栋楼，走廊里永远有人抱着书跑。"),
            AreaBuilding(id: "bay-uni-lab", name: "实验楼", emoji: "🔬", kind: "实验楼",
                         detail: "晚上十点锁门，三楼有一间总亮着灯的实验室。"),
            AreaBuilding(id: "bay-uni-dorm", name: "学生宿舍", emoji: "🛏️", kind: "宿舍",
                         detail: "六人间，楼下是洗衣房和小卖部，晚上十一点熄灯。"),
            AreaBuilding(id: "bay-uni-canteen", name: "食堂", emoji: "🍚", kind: "食堂",
                         detail: "一楼便宜，二楼有小炒，饭点排队能排到门口。"),
            AreaBuilding(id: "bay-uni-track", name: "操场", emoji: "🏃", kind: "操场",
                         detail: "四百米跑道，晚上有人跑步，也有人坐在看台上聊天。"),
            AreaBuilding(id: "bay-uni-school", name: "大学城附中", emoji: "🏫", kind: "中学",
                         detail: "大学城边上的完全中学，晚自习到九点半。", facilityName: "大学城附中")
        ],
        "new": [
            AreaBuilding(id: "bay-new-site", name: "海滨新城工地", emoji: "🏗️", kind: "工地",
                         detail: "塔吊比住户多，围挡上贴着效果图。"),
            AreaBuilding(id: "bay-new-sales", name: "售楼处", emoji: "🏢", kind: "售楼处",
                         detail: "一间临时玻璃房，沙盘上的树比真树还多。"),
            AreaBuilding(id: "bay-new-pier", name: "临时码头", emoji: "🛥️", kind: "码头",
                         detail: "施工船停靠的地方，闲人不能进。"),
            AreaBuilding(id: "bay-new-park", name: "规划公园", emoji: "🌱", kind: "公园",
                         detail: "图纸上的公园，现在是一片长满草的平地。")
        ]
    ]
}
