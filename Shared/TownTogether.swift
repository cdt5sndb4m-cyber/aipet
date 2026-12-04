import Foundation

/// 你和每个 AI 娘一起待过多久：存在本地，关掉 App 也记得
enum TownBond {
    private static func key(_ id: String, _ field: String) -> String {
        "town.bond.\(id).\(field)"
    }

    static func count(_ id: String) -> Int {
        UserDefaults.standard.integer(forKey: key(id, "count"))
    }

    static func seconds(_ id: String) -> Int {
        UserDefaults.standard.integer(forKey: key(id, "seconds"))
    }

    static func lastDate(_ id: String) -> Date? {
        UserDefaults.standard.object(forKey: key(id, "last")) as? Date
    }

    static func record(_ id: String, seconds: Int) {
        guard seconds > 0 else { return }
        let defaults = UserDefaults.standard
        defaults.set(count(id) + 1, forKey: key(id, "count"))
        defaults.set(TownBond.seconds(id) + seconds, forKey: key(id, "seconds"))
        defaults.set(Date(), forKey: key(id, "last"))
    }

    /// 一句给熟人看的话；还没一起待过就返回 nil
    static func note(_ id: String) -> String? {
        let times = count(id)
        guard times > 0 else { return nil }
        let minutes = max(1, seconds(id) / 60)
        if times < 3 { return "你们一起待过 \(times) 次，\(minutes) 分钟" }
        return "老熟人了：一起待过 \(times) 次，\(minutes) 分钟"
    }
}

/// 陪着她的时候她说的话
enum TownTogether {
    private static let lines: [String: [String]] = [
        "shen": [
            "这汤要趁热。",
            "你看那条船，今天回来得早。",
            "我不太会说话，你别介意。",
            "退潮以后，礁石那边能捡到小螺。"
        ],
        "grok": [
            "手别碰那块，还烫。",
            "你力气还行啊。",
            "这锤子用了十二年，柄换了三次。",
            "旧货铺那半张图，我还惦记着。"
        ],
        "qwen": [
            "你站远点，我量一下。",
            "这条边我改了三遍。",
            "钟响的时候别说话。",
            "里间安静，坐那边吧。"
        ],
        "gemini": [
            "浪来了，站稳。",
            "板给你，我在后面看着。",
            "晒黑一点也没什么。",
            "虾要趁热剥。"
        ],
        "claude": [
            "这一页你读读看。",
            "别出声，管理员过来了。",
            "食堂八点还有面。",
            "这个位置的光最好，下午会斜进来。"
        ],
        "gpt": [
            "塔吊一天转八百圈。",
            "这杯我请。",
            "物业又拖了，习惯了。",
            "从这里看，整个海湾是一张图。"
        ],
        "kimi": [
            "风大，站我后面。",
            "灯亮的时候，海面上会有一条路。",
            "咸茶要小口喝。",
            "值班本上今天的天气，我写好了。"
        ],
        "glm": [
            "这泡是今年的。",
            "云走得很慢。",
            "茶叶要翻，不然会闷。",
            "山下的海，从这里看只有一条线。"
        ],
        "doubao": [
            "再来一碗？",
            "上面在吊东西，别站底下。",
            "十块，随便吃。",
            "等这栋盖完，我就搬到有窗的那边。"
        ]
    ]

    static func line(for id: String, tick: Int) -> String {
        guard let pool = lines[id], !pool.isEmpty else { return "……" }
        return pool[tick % pool.count]
    }

    static func goodbye(for id: String) -> String {
        switch id {
        case "shen": return "那我先回去了，路上小心。"
        case "grok": return "走吧，天黑了巷子不好走。"
        case "qwen": return "下次来试新裙子。"
        case "gemini": return "下次带你下水。"
        case "claude": return "路上别看手机。"
        case "gpt": return "电梯在左边。"
        case "kimi": return "风大，把领子立起来。"
        case "glm": return "带一包茶回去。"
        default: return "慢走啊。"
        }
    }
}
