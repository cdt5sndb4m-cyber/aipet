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

        // MARK: 舞台动作（由 App 里的 PetDirector 每秒推进一帧）
        var poseRaw: String = PetPose.idle.rawValue
        var frame: Int = 0
        /// 0…1 归一化的横向位置
        var x: Double = 0.5
        /// 1 面向右，-1 面向左
        var facing: Int = 1
        var propRaw: String = PetProp.none.rawValue

        init(moodRaw: String,
             message: String,
             focusMinutes: Int,
             startedAt: Date,
             level: Int,
             poseRaw: String = PetPose.idle.rawValue,
             frame: Int = 0,
             x: Double = 0.5,
             facing: Int = 1,
             propRaw: String = PetProp.none.rawValue) {
            self.moodRaw = moodRaw
            self.message = message
            self.focusMinutes = focusMinutes
            self.startedAt = startedAt
            self.level = level
            self.poseRaw = poseRaw
            self.frame = frame
            self.x = x
            self.facing = facing
            self.propRaw = propRaw
        }

        /// 旧存档里没有舞台字段时给默认值，别让实时活动解码失败
        init(from decoder: Decoder) throws {
            let c = try decoder.container(keyedBy: CodingKeys.self)
            moodRaw = try c.decode(String.self, forKey: .moodRaw)
            message = try c.decode(String.self, forKey: .message)
            focusMinutes = try c.decode(Int.self, forKey: .focusMinutes)
            startedAt = try c.decode(Date.self, forKey: .startedAt)
            level = try c.decode(Int.self, forKey: .level)
            poseRaw = try c.decodeIfPresent(String.self, forKey: .poseRaw) ?? PetPose.idle.rawValue
            frame = try c.decodeIfPresent(Int.self, forKey: .frame) ?? 0
            x = try c.decodeIfPresent(Double.self, forKey: .x) ?? 0.5
            facing = try c.decodeIfPresent(Int.self, forKey: .facing) ?? 1
            propRaw = try c.decodeIfPresent(String.self, forKey: .propRaw) ?? PetProp.none.rawValue
        }

        var mood: PetMood { PetMood(rawValue: moodRaw) ?? .happy }

        /// 给视图用的舞台状态
        var stage: StageState {
            StageState(poseRaw: poseRaw, frame: frame, x: x, facing: facing, propRaw: propRaw)
        }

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
