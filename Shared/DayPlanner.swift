import Foundation

/// 现排的一天里的一段：几点到几点在哪条路几号，做什么
struct PlannedStop: Hashable {
    let fromHour: Int
    let toHour: Int
    let roadID: String
    let number: Int
    let activity: String

    var timeText: String { String(format: "%02d:00", fromHour) }
    var timeRangeText: String { String(format: "%02d:00 - %02d:00", fromHour, toHour) }
}

/// 此刻在某处的人
struct DayVisitor: Identifiable, Hashable {
    let id: String
    let activity: String
}

/// 每天现排的行程：同一个人同一天固定，换一天就换一套。
/// 以「角色 + 日期」为种子，所以关掉 App 再进来还是同一天的样子，过了零点就变。
enum DayPlanner {
    struct Option {
        let road: String
        let number: Int
        let text: String

        init(_ road: String, _ number: Int, _ text: String) {
            self.road = road
            self.number = number
            self.text = text
        }
    }

    /// 一个人的口味：平时去的、吃饭的、傍晚的、周末想去玩的
    struct Taste {
        let work: [Option]
        let lunch: [Option]
        let evening: [Option]
        let play: [Option]
    }

    static let tastes: [String: Taste] = [
        "shen": Taste(
            work: [
                Option("chaoxi", 11, "在书屋理航海图，给旧海图编号"),
                Option("chaoxi", 3, "在鱼丸铺帮忙收碗"),
                Option("chaoxi", 15, "在观潮台记潮位")
            ],
            lunch: [
                Option("chaoxi", 3, "一碗鱼丸汤，还是不要葱"),
                Option("zhonglou", 17, "雪菜黄鱼面"),
                Option("tushu", 20, "食堂二楼的饭")
            ],
            evening: [
                Option("chaoxi", 15, "在观潮台吹风，等退潮"),
                Option("beike", 26, "在排档吃虾"),
                Option("chaoxi", 11, "在书屋关门前还书")
            ],
            play: [
                Option("beike", 30, "在沙滩上走很久"),
                Option("dengshou", 9, "在观岛平台看岛影"),
                Option("chaoxi", 15, "在观潮台坐一下午")
            ]
        ),
        "grok": Taste(
            work: [
                Option("heishi", 2, "在铁匠铺拉风箱、磨刀"),
                Option("heishi", 8, "在旧货铺翻旧货"),
                Option("heishi", 12, "蹲在修表摊看老周修表")
            ],
            lunch: [
                Option("zhonglou", 17, "老街面馆，加一份浇头"),
                Option("tushu", 20, "食堂三楼的面"),
                Option("chaoxi", 3, "鱼丸汤，多要一碗")
            ],
            evening: [
                Option("zhonglou", 13, "在电影院看一场胶片"),
                Option("beike", 26, "在排档喝一瓶"),
                Option("heishi", 8, "在旧货铺门口坐着")
            ],
            play: [
                Option("beike", 6, "去借板下水"),
                Option("beike", 30, "在沙滩上躺着"),
                Option("zhonglou", 13, "连看两场电影")
            ]
        ),
        "qwen": Taste(
            work: [
                Option("zhonglou", 9, "在服装店帮织岸改衣服"),
                Option("zhonglou", 1, "在钟楼底下看整点的钟"),
                Option("zhonglou", 13, "在影院帮着检票")
            ],
            lunch: [
                Option("zhonglou", 17, "雪菜黄鱼面，坐里间"),
                Option("tushu", 20, "食堂二楼的饭"),
                Option("chaoxi", 3, "鱼丸汤")
            ],
            evening: [
                Option("zhonglou", 1, "在钟楼广场看灯笼"),
                Option("zhonglou", 13, "看最后一场电影"),
                Option("beike", 30, "在沙滩上散步")
            ],
            play: [
                Option("zhonglou", 9, "在服装店试一整天衣服"),
                Option("beike", 30, "在沙滩上拍照"),
                Option("boli", 92, "在云端咖啡坐一下午")
            ]
        ),
        "gemini": Taste(
            work: [
                Option("beike", 6, "在冲浪板店教人上板"),
                Option("beike", 30, "在救生站值班看海"),
                Option("beike", 26, "帮大勇收桌子")
            ],
            lunch: [
                Option("beike", 26, "皮皮虾，一个人一盆"),
                Option("chaoxi", 3, "鱼丸汤"),
                Option("tushu", 20, "食堂二楼的饭")
            ],
            evening: [
                Option("beike", 30, "在救生站看日落"),
                Option("beike", 26, "在排档吃到打烊"),
                Option("chaoxi", 15, "在观潮台吹风")
            ],
            play: [
                Option("beike", 6, "抱着板在海里泡一天"),
                Option("beike", 30, "在沙滩上晒太阳"),
                Option("dengshou", 9, "在观岛平台看海")
            ]
        ),
        "claude": Taste(
            work: [
                Option("tushu", 1, "在图书馆六层靠窗的位置"),
                Option("tushu", 16, "在通宵自习室第二排靠墙"),
                Option("tushu", 12, "在打印店帮着装订论文")
            ],
            lunch: [
                Option("tushu", 20, "食堂三楼的面"),
                Option("zhonglou", 17, "老街面馆"),
                Option("boli", 66, "便利店的饭团")
            ],
            evening: [
                Option("tushu", 16, "在自习室待到很晚"),
                Option("tushu", 1, "在图书馆闭馆前还书"),
                Option("boli", 66, "买一杯热咖啡")
            ],
            play: [
                Option("tushu", 1, "在图书馆待一整天"),
                Option("chaoxi", 11, "在书屋翻旧海图"),
                Option("dengshou", 9, "在观岛平台看书")
            ]
        ),
        "gpt": Taste(
            work: [
                Option("boli", 92, "在云端咖啡最靠窗那桌"),
                Option("boli", 100, "在物业窗口问装修进度"),
                Option("boli", 66, "在便利店买关东煮")
            ],
            lunch: [
                Option("boli", 66, "关东煮当午饭"),
                Option("xingang", 55, "工地食堂十块一份"),
                Option("boli", 92, "咖啡配三明治")
            ],
            evening: [
                Option("boli", 92, "在露台看塔吊转"),
                Option("boli", 66, "在便利店翻杂志"),
                Option("beike", 26, "去排档吃虾")
            ],
            play: [
                Option("boli", 92, "在云端咖啡坐一下午"),
                Option("beike", 26, "在排档吃到很晚"),
                Option("dengshou", 9, "去观岛平台吹风")
            ]
        ),
        "kimi": Taste(
            work: [
                Option("dengshou", 2, "在值班室帮守塔人记天气"),
                Option("dengshou", 5, "在茶摊烧水"),
                Option("dengshou", 9, "在观岛平台擦栏杆")
            ],
            lunch: [
                Option("dengshou", 5, "咸茶配炒米，算一顿"),
                Option("zhonglou", 17, "老街面馆"),
                Option("tushu", 20, "食堂二楼的饭")
            ],
            evening: [
                Option("dengshou", 9, "在观岛平台看灯亮起来"),
                Option("dengshou", 5, "在茶摊坐到最后"),
                Option("beike", 30, "在沙滩上看海")
            ],
            play: [
                Option("dengshou", 9, "在观岛平台待一整天"),
                Option("beike", 30, "在沙滩上捡贝壳"),
                Option("chaoxi", 15, "在观潮台看潮")
            ]
        ),
        "glm": Taste(
            work: [
                Option("yunshang", 9, "在茶铺给人倒茶"),
                Option("yunshang", 12, "在梯田观景台看云"),
                Option("yunshang", 6, "在茶农院子里帮忙摊茶")
            ],
            lunch: [
                Option("yunshang", 9, "茶铺的腌菜配饭"),
                Option("tushu", 20, "食堂二楼的饭"),
                Option("zhonglou", 17, "老街面馆")
            ],
            evening: [
                Option("yunshang", 6, "在院子里收茶"),
                Option("yunshang", 12, "在观景台看日落"),
                Option("yunshang", 9, "在茶铺关门后坐一会儿")
            ],
            play: [
                Option("yunshang", 12, "在观景台看一整天云"),
                Option("yunshang", 6, "帮茶农采一天茶"),
                Option("dengshou", 9, "下山去观岛平台")
            ]
        ),
        "doubao": Taste(
            work: [
                Option("xingang", 55, "在工地食堂打饭"),
                Option("xingang", 74, "在塔吊指挥室听对讲机"),
                Option("xingang", 70, "在仓库帮着点数")
            ],
            lunch: [
                Option("xingang", 55, "十块一份，米饭管够"),
                Option("boli", 66, "便利店关东煮"),
                Option("tushu", 20, "食堂二楼的饭")
            ],
            evening: [
                Option("xingang", 55, "在食堂吃晚饭"),
                Option("boli", 66, "在便利店门口坐一会儿"),
                Option("beike", 26, "去排档吃虾")
            ],
            play: [
                Option("beike", 30, "在沙滩上跑"),
                Option("beike", 26, "在排档吃一下午"),
                Option("boli", 66, "在便利店待一天")
            ]
        )
    ]

    /// 全镇能去的地方，除去住人的门牌
    private static let publicSpots: [Option] = {
        var list: [Option] = []
        for road in AddressBook.roads {
            for spot in road.sortedSpots {
                switch spot.kind {
                case .shop:
                    list.append(Option(road.id, spot.number, "在\(spot.name)逛了逛"))
                case .facility:
                    list.append(Option(road.id, spot.number, "在\(spot.name)待了一会儿"))
                default:
                    continue
                }
            }
        }
        return list
    }()

    static func dayKey(_ date: Date = AppClock.now) -> String {
        let parts = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date)
        return "\(parts.year ?? 0)-\(parts.month ?? 0)-\(parts.day ?? 0)"
    }

    /// 今天这份行程。返回空数组表示今天不出门。
    static func plan(for id: String, on date: Date = AppClock.now) -> [PlannedStop] {
        guard let taste = tastes[id] else { return [] }
        let calendar = Calendar(identifier: .gregorian)
        let weekday = calendar.component(.weekday, from: date)
        let weekend = weekday == 1 || weekday == 7
        var rng = TownRandom(seed: "plan2-\(id)-\(dayKey(date))")

        // 偶尔一整天不想出门
        if rng.chance(0.08) { return [] }

        var stops: [PlannedStop] = []
        var cursor = max(5, (weekend ? 11 : 8) + rng.int(-1...1))

        func add(_ option: Option?, hours: Int) {
            guard let option, hours > 0, cursor < 21 else { return }
            let end = min(cursor + hours, 22)
            guard end > cursor else { return }
            stops.append(PlannedStop(fromHour: cursor, toHour: end,
                                     roadID: option.road, number: option.number,
                                     activity: option.text))
            cursor = end
        }

        func wander(_ hours: Int) {
            guard let spot = rng.pick(publicSpots) else { return }
            add(spot, hours: hours)
        }

        if !weekend {
            add(rng.pick(taste.work), hours: rng.int(3...4))
        }
        if rng.chance(0.25) { wander(1) }
        add(rng.pick(taste.lunch), hours: rng.int(1...2))

        if weekend {
            add(rng.pick(taste.play), hours: rng.int(3...4))
        } else if rng.chance(0.32) {
            wander(rng.int(2...3))
        } else {
            add(rng.pick(taste.work), hours: rng.int(3...4))
        }

        if rng.chance(0.2) { add(rng.pick(taste.lunch), hours: 1) }
        add(rng.pick(taste.evening), hours: rng.int(2...3))

        return stops
    }

    /// 此刻她在哪；nil 表示在家
    static func stop(for id: String, at date: Date = AppClock.now) -> (road: TownRoad, spot: RoadSpot, activity: String)? {
        let hour = Calendar(identifier: .gregorian).component(.hour, from: date)
        // 夜猫子的深夜行程：新港便利店 24 小时开着
        if CharacterRhythmCatalog.isLateOuting(id, at: date),
           let road = AddressBook.road("boli"),
           let spot = road.spots.first(where: { $0.number == 66 }) {
            let activity = (hour >= 0 && hour < 2) ? "在便利店吃关东煮" : "在24小时便利店"
            return (road, spot, activity)
        }
        for item in plan(for: id, on: date) where hour >= item.fromHour && hour < item.toHour {
            guard let road = AddressBook.road(item.roadID),
                  let spot = road.spots.first(where: { $0.number == item.number }) else { continue }
            return (road, spot, item.activity)
        }
        return nil
    }

    static func headline(for id: String, on date: Date = AppClock.now) -> String {
        if plan(for: id, on: date).isEmpty { return "今天不出门" }
        let weekday = Calendar(identifier: .gregorian).component(.weekday, from: date)
        if weekday == 1 || weekday == 7 { return "周末，出去转转" }
        return "平常的一天"
    }

    /// 此刻在这个门牌的人
    static func visitors(roadID: String, number: Int, at date: Date = AppClock.now) -> [DayVisitor] {
        AddressBook.WorldCatalogUnlockedIDs().compactMap { id in
            guard let stop = stop(for: id, at: date),
                  stop.road.id == roadID,
                  stop.spot.number == number else { return nil }
            return DayVisitor(id: id, activity: stop.activity)
        }
    }
}

/// 你走到跟前时，她先开口的那一句
enum TownGreeting {
    private static let lines: [String: [String]] = [
        "shen": [
            "你来啦。要不要一碗？不要葱，我记得。",
            "潮刚退，礁石那边能下去走。",
            "这页海图你看，1962 年这里还是滩涂。"
        ],
        "grok": [
            "正好，帮我扶一下这块铁。",
            "别踩那条线，刚磨的。",
            "这半张图缺的角，我总觉得在灯塔。"
        ],
        "qwen": [
            "你看这条边，我改了三遍。",
            "钟快敲了，站这儿听最清楚。",
            "里间还有个位置，坐吧。"
        ],
        "gemini": [
            "下水吗？板还有一块。",
            "今天浪不大，适合新手。",
            "虾刚上，坐下吃。"
        ],
        "claude": [
            "嘘——这页我刚看到一半。",
            "六层靠窗那个位置，今天没人。",
            "你也没睡？食堂还有面。"
        ],
        "gpt": [
            "坐吧，这个位置看塔吊最好。",
            "咖啡刚冲的，别客气。",
            "物业的人又拖了，我在这儿等。"
        ],
        "kimi": [
            "风大，你站我这边。",
            "灯还有十分钟亮。",
            "茶是咸的，第一次喝会不习惯。"
        ],
        "glm": [
            "刚泡的，喝一碗再走。",
            "云刚散，能看见整个海湾。",
            "院子里晒着茶，帮我翻一下？"
        ],
        "doubao": [
            "吃了吗？这儿米饭管够。",
            "上面在吊东西，别站底下。",
            "十块一份，我给你打。"
        ]
    ]

    static func line(for id: String, at date: Date = AppClock.now) -> String {
        let pool = lines[id] ?? ["你来啦。"]
        let hour = Calendar(identifier: .gregorian).component(.hour, from: date)
        return pool[hour % pool.count]
    }
}
