import Foundation

/// 一个角色自己的作息档案。谁早起、谁熬夜写在角色身上，
/// 不再让九个人共用一套「23:00 睡、7:00 起」。
struct CharacterRhythm: Equatable, Sendable {
    /// 起床的整点（0–23）
    let wakeHour: Int
    /// 入睡的整点（0–23）；小于 wakeHour 表示跨夜，比如 3 点睡、11 点起
    let sleepHour: Int
    /// 夜猫子：夜里更精神，白天反而迷糊
    var nightOwl: Bool = false

    /// 某个整点是否醒着
    func isAwake(hour: Int) -> Bool {
        let h = ((hour % 24) + 24) % 24
        if wakeHour == sleepHour { return true }
        if wakeHour < sleepHour { return h >= wakeHour && h < sleepHour }
        return h >= wakeHour || h < sleepHour
    }
}

enum CharacterRhythmCatalog {
    static func rhythm(for id: String) -> CharacterRhythm {
        switch id {
        case "gpt":
            return CharacterRhythm(wakeHour: 6, sleepHour: 23)
        case "grok":
            return CharacterRhythm(wakeHour: 8, sleepHour: 0)
        case "gemini":
            return CharacterRhythm(wakeHour: 9, sleepHour: 0)
        case "doubao":
            return CharacterRhythm(wakeHour: 8, sleepHour: 1)
        case "kimi":
            return CharacterRhythm(wakeHour: 11, sleepHour: 2, nightOwl: true)
        case "glm":
            return CharacterRhythm(wakeHour: 12, sleepHour: 3, nightOwl: true)
        default:
            return CharacterRhythm(wakeHour: 7, sleepHour: 23)
        }
    }

    /// 夜猫子的深夜行程：23:00–02:00 去新港便利店坐一会儿。
    /// 这段时间她们不算“在家”，地图上能真的看到人。
    static func isLateOuting(_ id: String, at date: Date = AppClock.now, calendar: Calendar = .current) -> Bool {
        guard rhythm(for: id).nightOwl else { return false }
        let hour = calendar.component(.hour, from: date)
        return hour >= 23 || hour < 2
    }

    /// 夜里算不算“在家”：睡着的人当然在家；22:00–05:00 就算还醒着，
    /// 也留在屋里（夜猫子只是屋里亮着灯），不参与镇上的出门和偶遇。
    /// 唯一的例外是夜猫子的深夜便利店时段。
    static func isAtHome(_ id: String, at date: Date = AppClock.now, calendar: Calendar = .current) -> Bool {
        let hour = calendar.component(.hour, from: date)
        if isLateOuting(id, at: date, calendar: calendar) { return false }
        if hour >= 22 || hour < 5 { return true }
        return !rhythm(for: id).isAwake(hour: hour)
    }

    /// 半夜还醒着的固定搭子：小月和小谱是闺蜜，作息也一样晚。
    static func nightCompanion(of id: String) -> String? {
        switch id {
        case "kimi": return "glm"
        case "glm": return "kimi"
        default: return nil
        }
    }
}
