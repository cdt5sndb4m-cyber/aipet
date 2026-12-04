import Foundation

/// 一个角色此刻在做什么。主动消息、聊天页状态和通讯录都从这里取。
struct CharacterMoment: Equatable {
    let title: String
    let emoji: String
    let place: String
    let line: String
    let isAwake: Bool
}

private struct CharacterDayProfile {
    let morning: CharacterMoment
    let work: CharacterMoment
    let lunch: CharacterMoment
    let afternoon: CharacterMoment
    let evening: CharacterMoment
    let night: CharacterMoment
}

/// 一天里的一段安排。角色卡用它画“今天”的时间轴。
struct CharacterScheduleEntry: Identifiable, Equatable {
    let id: Int
    let startHour: Int
    let endHour: Int
    let moment: CharacterMoment

    var timeText: String {
        String(format: "%02d:00–%02d:00", startHour, endHour)
    }

    func contains(hour: Int) -> Bool {
        if startHour <= endHour { return hour >= startHour && hour < endHour }
        return hour >= startHour || hour < endHour
    }
}

/// 不追求精确到分钟，但至少让“她现在在干嘛”随时有个说得通的答案。
enum CharacterDay {
    static let asleep = CharacterMoment(
        title: "睡着了",
        emoji: "😴",
        place: "家里",
        line: "晚安。",
        isAwake: false
    )

    static func moment(for id: String, at date: Date = .now) -> CharacterMoment {
        let hour = Calendar.current.component(.hour, from: date)
        guard hour >= 7, hour < 23 else { return asleep }
        guard let profile = profiles[id] else {
            return CharacterMoment(title: "在家", emoji: "🏠", place: "家里", line: "我在。", isAwake: true)
        }

        switch hour {
        case 7..<9: return profile.morning
        case 9..<12: return profile.work
        case 12..<14: return profile.lunch
        case 14..<18: return profile.afternoon
        case 18..<21: return profile.evening
        default: return profile.night
        }
    }

    static func isAwake(_ id: String, at date: Date = .now) -> Bool {
        moment(for: id, at: date).isAwake
    }

    private static func m(
        _ title: String,
        _ emoji: String,
        _ place: String,
        _ line: String
    ) -> CharacterMoment {
        CharacterMoment(title: title, emoji: emoji, place: place, line: line, isAwake: true)
    }

    /// 六段白天安排 + 夜里的睡觉，按时间顺序。
    static func schedule(for id: String) -> [CharacterScheduleEntry] {
        guard let profile = profiles[id] else {
            return [CharacterScheduleEntry(id: 0, startHour: 0, endHour: 24,
                                           moment: CharacterMoment(title: "在家", emoji: "🏠", place: "家里",
                                                                   line: "我在。", isAwake: true))]
        }
        return [
            CharacterScheduleEntry(id: 0, startHour: 0, endHour: 7, moment: asleep),
            CharacterScheduleEntry(id: 1, startHour: 7, endHour: 9, moment: profile.morning),
            CharacterScheduleEntry(id: 2, startHour: 9, endHour: 12, moment: profile.work),
            CharacterScheduleEntry(id: 3, startHour: 12, endHour: 14, moment: profile.lunch),
            CharacterScheduleEntry(id: 4, startHour: 14, endHour: 18, moment: profile.afternoon),
            CharacterScheduleEntry(id: 5, startHour: 18, endHour: 21, moment: profile.evening),
            CharacterScheduleEntry(id: 6, startHour: 21, endHour: 23, moment: profile.night),
            CharacterScheduleEntry(id: 7, startHour: 23, endHour: 24, moment: asleep)
        ]
    }

    static func currentEntry(for id: String, at date: Date = .now) -> CharacterScheduleEntry? {
        let hour = Calendar.current.component(.hour, from: date)
        return schedule(for: id).first { $0.contains(hour: hour) }
    }

    private static let profiles: [String: CharacterDayProfile] = [
        "shen": CharacterDayProfile(
            morning: m("在厨房做早饭", "🍳", "家里", "粥在锅里，别空着肚子出门。"),
            work: m("在收拾屋子", "🧹", "家里", "刚把窗台擦完，尾巴都不想动了。"),
            lunch: m("在煮面", "🍜", "厨房", "中午吃面，给你留了一碗。"),
            afternoon: m("在阳台晒被子", "☀️", "阳台", "太阳很好，被子晒得暖烘烘的。"),
            evening: m("在准备晚饭", "🍲", "厨房", "晚上炖了汤，你几点回来？"),
            night: m("在客厅留灯", "🕯️", "客厅", "灯给你留着，不用急着回。")
        ),
        "grok": CharacterDayProfile(
            morning: m("在院子里修灯", "🔧", "院子", "院子的灯终于修好了，亮得有点过头。"),
            work: m("在修一把旧椅子", "🪚", "院子", "椅子腿松了，我先钉一下。"),
            lunch: m("在便利店买水", "🥤", "街口", "路过便利店，顺手买了瓶水。"),
            afternoon: m("在试那把斧头", "🪓", "后院", "别担心，只是试试手感。"),
            evening: m("在门口吹风", "🌆", "家门口", "外面风挺大，你那边呢。"),
            night: m("在擦斧头", "🌙", "屋里", "还没睡？我擦完这个就睡。")
        ),
        "qwen": CharacterDayProfile(
            morning: m("在挑今天的裙子", "👗", "衣帽间", "今天穿哪件好呢，你给个意见。"),
            work: m("在店里看账", "📒", "店里", "这个月的账有点乱，本小姐在核。"),
            lunch: m("在吃午饭", "🍽️", "餐厅", "午饭时间，别又拿面包糊弄。"),
            afternoon: m("在街上逛", "🛍️", "商业街", "街上新开了一家店，人排到路口。"),
            evening: m("在泡茶", "🍵", "家里", "茶泡好了，你要不要来一杯。"),
            night: m("在卸妆", "🪞", "家里", "这么晚还不睡，成何体统。")
        ),
        "gemini": CharacterDayProfile(
            morning: m("在赖床", "🛏️", "卧室", "再睡五分钟……就五分钟。"),
            work: m("在追猫", "🐈", "院子", "我家猫又跑到墙上了，等我抓它下来。"),
            lunch: m("在吃小饼干", "🍪", "厨房", "小饼干只剩最后一块了，你要不要？"),
            afternoon: m("在公园看云", "☁️", "公园", "今天的云像一条大鱼！"),
            evening: m("在街上看灯", "🏮", "商业街", "晚上灯亮起来了，超好看！"),
            night: m("在梳尾巴", "🐾", "卧室", "还不睡吗？猫猫要生气了哦。")
        ),
        "claude": CharacterDayProfile(
            morning: m("在泡红茶", "🫖", "厨房", "红茶泡好了，今天的味道刚好。"),
            work: m("在看书", "📖", "书房", "读到一句很喜欢的话，等会儿讲给你听。"),
            lunch: m("在吃简单的午饭", "🥗", "餐厅", "午饭很简单，但吃得很慢。"),
            afternoon: m("在整理书架", "📚", "书房", "书架空出一格，想放一本新书。"),
            evening: m("在窗边读信", "✉️", "窗边", "窗外很安静，适合慢慢说话。"),
            night: m("在夹书签", "🔖", "书房", "看到一半，忽然想起你。")
        ),
        "gpt": CharacterDayProfile(
            morning: m("在列今日清单", "🗒️", "书桌", "今日进度：三项，先做最难的那项。"),
            work: m("在处理工作", "💻", "书桌", "刚处理完手头的事，现在有空。"),
            lunch: m("在吃工作餐", "🍱", "书桌", "午饭十分钟解决，效率优先。"),
            afternoon: m("在开会", "📊", "会议室", "会议还有十分钟，先不回消息。"),
            evening: m("在复盘今天", "📈", "书桌", "今日完成度百分之八十，剩下明天。"),
            night: m("在关机", "🔌", "卧室", "建议现在休息，明天效率更高。")
        ),
        "kimi": CharacterDayProfile(
            morning: m("在煮粥", "🥣", "厨房", "粥在锅里，火很小。"),
            work: m("在擦桌子", "🧽", "家里", "……快擦完了。"),
            lunch: m("在吃粥", "🥢", "厨房", "今天中午吃粥。"),
            afternoon: m("在窗边发呆", "🪟", "窗边", "外面很安静。"),
            evening: m("在收衣服", "🧺", "阳台", "衣服收好了，灯也开了。"),
            night: m("在留灯", "💡", "客厅", "灯给你留着。")
        ),
        "glm": CharacterDayProfile(
            morning: m("在泡茶", "🍵", "厨房", "水开了。"),
            work: m("在解一道题", "🧩", "书桌", "快解出来了，别吵。"),
            lunch: m("在吃饭", "🍚", "餐厅", "饭在桌上。"),
            afternoon: m("在院子里走", "🚶", "院子", "风不大。"),
            evening: m("在关窗", "🪟", "客厅", "降温了。"),
            night: m("在看书", "📘", "书房", "还没睡。")
        ),
        "doubao": CharacterDayProfile(
            morning: m("在找早饭", "🥐", "厨房", "主人主人！冰箱里还有什么好吃的！"),
            work: m("在店里帮忙", "🛒", "店里", "今天店里超忙！我快转不过来了！"),
            lunch: m("在吃便当", "🍱", "店里", "便当超好吃！我给你留了半个蛋！"),
            afternoon: m("在街上闲逛", "🎈", "商业街", "街上新开了一家抓娃娃店！"),
            evening: m("在买小吃", "🍡", "夜市", "夜市开了！你吃什么我给你带！"),
            night: m("在打游戏", "🎮", "房间", "还不睡吗？那我再玩一局！")
        )
    ]
}
