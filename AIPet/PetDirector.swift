import Foundation
import ActivityKit
import AVFoundation

/// 灵动岛上的「自主行为」导演。
///
/// 实时活动本身不能跑定时器，所以由 App 进程每秒推一帧新状态：
/// 往左走、往右走、停下吃口饭、犯困打盹、被摸头就招手……
/// 只要 App 还活着（靠后台静音音频保活），岛上就会一直动。
@MainActor
final class PetDirector {
    static let shared = PetDirector()

    private var timer: Timer?
    private var activity: Activity<PetActivityAttributes>?
    private var baseState: PetActivityAttributes.ContentState?
    private var stage = StageState()

    private var behavior: PetPose = .idle
    private var ticksLeft = 0
    private var targetX: Double = 0.5

    private var player: AVAudioPlayer?
    private var interruptionObserver: NSObjectProtocol?

    private let tickInterval: TimeInterval = 0.6
    private let minX: Double = 0.06
    private let maxX: Double = 0.94

    private init() {}

    // MARK: - 挂载 / 卸载

    func attach(_ newActivity: Activity<PetActivityAttributes>?) {
        stop()
        activity = newActivity
        guard let newActivity else { return }

        let content = newActivity.content.state
        baseState = content
        stage = StageState(poseRaw: content.poseRaw,
                           frame: content.frame,
                           x: content.x,
                           facing: content.facing,
                           propRaw: content.propRaw)
        start()
    }

    func start() {
        guard activity != nil else { return }
        startKeepAlive()
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: tickInterval, repeats: true) { [weak self] _ in
            Task { @MainActor in self?.tick() }
        }
        if ticksLeft <= 0 {
            nextBehavior(forced: .idle)
        }
    }

    func stop() {
        timer?.invalidate()
        timer = nil
        player?.stop()
        player = nil
        if let interruptionObserver {
            NotificationCenter.default.removeObserver(interruptionObserver)
            self.interruptionObserver = nil
        }
        try? AVAudioSession.sharedInstance().setActive(false, options: [.notifyOthersOnDeactivation])
    }

    /// App 内状态变化时同步一下（等级、心情、播报文字、横幅上的位置天气）
    func sync(_ state: PetState, message: String? = nil) {
        guard var content = baseState else { return }
        content.level = state.hero.level
        content.moodRaw = state.mood(state.selectedID).rawValue
        content.fullness = state.hero.fullness
        content.affection = state.hero.affection
        if let message { content.message = String(message.prefix(40)) }
        if let place = state.briefing.place, !place.isEmpty { content.place = place }
        if let emoji = state.briefing.weatherEmoji, !emoji.isEmpty { content.weatherEmoji = emoji }
        if let low = state.briefing.tempLow { content.tempLow = low }
        if let high = state.briefing.tempHigh { content.tempHigh = high }
        baseState = content
    }

    // MARK: - 互动反应

    /// 投喂 → 当场开吃；摸头 → 招手冒心；念一遍 → 冒音符
    func react(_ pose: PetPose, prop: PetProp = .none, ticks: Int = 5) {
        guard activity != nil else { return }
        behavior = pose
        stage.poseRaw = pose.rawValue
        stage.propRaw = prop.rawValue
        stage.frame = 0
        if pose == .sleep { stage.x = min(max(stage.x, minX), maxX) }
        ticksLeft = ticks
        push()
    }

    // MARK: - 行为机

    private func tick() {
        ticksLeft -= 1

        switch behavior {
        case .walk, .run:
            let speed: Double = behavior == .run ? 0.13 : 0.055
            let direction: Double = targetX >= stage.x ? 1 : -1
            stage.facing = direction > 0 ? 1 : -1
            stage.x = min(maxX, max(minX, stage.x + direction * speed))
            stage.frame = stage.frame == 1 ? 0 : 1
            if abs(stage.x - targetX) <= speed {
                ticksLeft = 0
            }
        case .sleep:
            // 睡的时候偶尔翻个身
            stage.frame = (ticksLeft % 4 == 0) ? (stage.frame == 1 ? 0 : 1) : stage.frame
        default:
            stage.frame = stage.frame == 1 ? 0 : 1
        }

        if ticksLeft <= 0 {
            nextBehavior()
        }
        push()
    }

    private func nextBehavior(forced: PetPose? = nil) {
        let hour = Calendar.current.component(.hour, from: .now)
        let isNight = hour >= 23 || hour < 7
        let isDawn = hour >= 7 && hour < 9

        let choice: PetPose
        if let forced {
            choice = forced
        } else {
            var pool: [(PetPose, Int)] = isNight
                ? [(.sleep, 52), (.idle, 22), (.walk, 16), (.eat, 10)]
                : [(.idle, 26), (.walk, 27), (.run, 10), (.eat, 13), (.wave, 8), (.dizzy, 4)]
            if isDawn {
                pool.append((.wave, 14))
            }
            choice = Self.pick(pool)
        }

        behavior = choice
        stage.poseRaw = choice.rawValue
        stage.propRaw = PetProp.none.rawValue

        switch choice {
        case .walk, .run:
            // 走一段，换个方向
            targetX = Double.random(in: 0.12...0.88)
            stage.facing = targetX >= stage.x ? 1 : -1
            ticksLeft = choice == .run ? 12 : 40
            stage.x = min(maxX, max(minX, stage.x))
        case .eat:
            stage.propRaw = PetProp.bowl.rawValue
            ticksLeft = 8
        case .sleep:
            stage.propRaw = PetProp.zzz.rawValue
            ticksLeft = 16
            stage.x = min(maxX, max(minX, stage.x))
        case .wave:
            stage.propRaw = PetProp.note.rawValue
            ticksLeft = 5
        case .dizzy:
            stage.propRaw = PetProp.spark.rawValue
            ticksLeft = 4
        case .angry:
            stage.propRaw = PetProp.sweat.rawValue
            ticksLeft = 4
        default:
            ticksLeft = Int.random(in: 4...8)
        }

        push()
    }

    private static func pick(_ pool: [(PetPose, Int)]) -> PetPose {
        let total = pool.reduce(0) { $0 + $1.1 }
        var roll = Int.random(in: 0..<max(1, total))
        for (pose, weight) in pool {
            roll -= weight
            if roll < 0 { return pose }
        }
        return .idle
    }

    // MARK: - 推送到实时活动

    private func push() {
        guard let activity, var content = baseState else { return }
        content.poseRaw = stage.poseRaw
        content.frame = stage.frame
        content.x = stage.x
        content.facing = stage.facing
        content.propRaw = stage.propRaw
        baseState = content

        let payload = ActivityContent(state: content, staleDate: content.endDate)
        Task { await activity.update(payload) }
    }

    // MARK: - 后台保活（静音音频）

    private func startKeepAlive() {
        guard player == nil else { return }
        guard let url = Bundle.main.url(forResource: "quiet", withExtension: "wav") else { return }

        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
        try? session.setActive(true)

        guard let player = try? AVAudioPlayer(contentsOf: url) else { return }
        player.numberOfLoops = -1
        player.volume = 0.004
        player.play()
        self.player = player

        if interruptionObserver == nil {
            interruptionObserver = NotificationCenter.default.addObserver(
                forName: AVAudioSession.interruptionNotification,
                object: session,
                queue: .main
            ) { [weak self] note in
                guard let info = note.userInfo,
                      let raw = info[AVAudioSessionInterruptionTypeKey] as? UInt,
                      let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
                Task { @MainActor in
                    switch type {
                    case .ended:
                        try? AVAudioSession.sharedInstance().setActive(true)
                        self?.player?.play()
                    default:
                        break
                    }
                }
            }
        }
    }
}
