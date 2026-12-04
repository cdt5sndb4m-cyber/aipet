import Foundation
import ActivityKit

/// 灵动岛 / 锁屏实时活动
struct PetActivityAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        /// 存 rawValue，避免枚举解码在多进程间出问题
        var moodRaw: String
        var message: String
        /// 本次陪伴时长（分钟）
        var focusMinutes: Int
        var startedAt: Date
        var level: Int

        var mood: PetMood { PetMood(rawValue: moodRaw) ?? .happy }

        var endDate: Date {
            startedAt.addingTimeInterval(TimeInterval(focusMinutes * 60))
        }

        /// timer 的区间必须满足 lower <= upper，否则会崩
        var remaining: ClosedRange<Date> {
            let end = endDate
            return min(Date.now, end)...max(Date.now, end)
        }
    }

    /// 一起出场的角色
    var characterIDs: [String]
    /// 显示用的标题，比如「小深 · 小格」
    var title: String
}
