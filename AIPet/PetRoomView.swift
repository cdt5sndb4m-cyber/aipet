import SwiftUI
import UIKit

// MARK: - 房间行为模型

/// App 内的房间舞台：她会真的在房间里走、跑、发呆、打盹、去吃饭、回小窝睡觉。
///
/// 没有骨骼动画素材，所以用「位置补间 + 迈步起伏 + 转身镜像」把静态立绘演活：
/// 每一段行为都是一个 async 序列，视图只负责按当前状态画。
@MainActor
final class PetRoomModel: ObservableObject {
    /// 横向位置，0…1（地板可用宽度）
    @Published var x: CGFloat = 0.5
    /// 1 朝右，-1 朝左
    @Published var facing: Int = 1
    /// 被拎起来的高度
    @Published var lift: CGFloat = 0
    /// 纵向压缩/拉伸，1 为原样；起跳前压扁、空中拉长、落地回弹
    @Published var stretch: CGFloat = 1
    /// 临时表情；nil 表示用角色自己的心情
    @Published var moodOverride: PetMood?
    @Published var walking = false
    @Published var stepPhase = 0
    @Published var walkFrame = 0
    @Published var prop: PetProp = .none
    /// 碗 / 球的位置（nil 表示场上没有）
    @Published var bowlX: CGFloat?
    @Published var ballX: CGFloat?
    @Published var status = "在发呆"
    @Published var reaction: String?
    @Published var sleeping = false
    @Published var isNight = false

    // 同伴：位置、朝向、临时表情、是否在挪动
    @Published var partnerX: [String: CGFloat] = [:]
    @Published var partnerFacing: [String: Int] = [:]
    @Published var partnerMood: [String: PetMood] = [:]
    @Published var partnerMoving: Set<String> = []
    /// 同伴头顶的小气泡
    @Published var partnerReaction: [String: String] = [:]
    private var greetCooldown: [String: Date] = [:]

    /// 碰撞半宽，按地板可用宽度归一化
    let heroHalf: CGFloat = 0.052
    let partnerHalf: CGFloat = 0.05

    private var crowdTask: Task<Void, Never>?
    private var partnerIDs: [String] = []

    /// 当前小时，用于房间挂钟和整点报时
    @Published var hour = Calendar.current.component(.hour, from: Date())
    private var clockTask: Task<Void, Never>?

    /// 小窝固定在地板左侧
    let cushionX: CGFloat = 0.12

    private var loop: Task<Void, Never>?
    private var stepTask: Task<Void, Never>?
    private var burstStamp = Date.distantPast

    private let walkSpeed: CGFloat = 0.30
    private let runSpeed: CGFloat = 0.62

    // MARK: 生命周期

    func start() {
        guard loop == nil else { return }
        startClock()
        updateNight()
        status = "在发呆"
        loop = Task { @MainActor [weak self] in
            await self?.ambient()
        }
    }

    func stop() {
        loop?.cancel()
        loop = nil
        stopStepping()
        bowlX = nil
        ballX = nil
        prop = .none
        sleeping = false
        stretch = 1
    }

    /// 换主位时用：清掉上一只留下的动作，重新开始巡游
    func reset() {
        loop?.cancel()
        stopStepping()
        moodOverride = nil
        prop = .none
        bowlX = nil
        ballX = nil
        sleeping = false
        stretch = 1
        status = "在发呆"
        updateNight()
        loop = Task { @MainActor [weak self] in
            await self?.ambient()
        }
    }

    // MARK: 用户互动

    /// 点地板：走过去
    func walkTo(_ unit: CGFloat) {
        begin { [weak self] in
            guard let self else { return }
            self.status = "走过来看看"
            guard await self.walk(to: unit, fast: false) else { return }
            self.status = "在这里发呆"
            _ = await self.pause(1.6)
        }
    }

    /// 投喂：放下碗 → 跑过去 → 捧着吃 → 开心
    func feed() {
        begin { [weak self] in
            guard let self else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.bowlX = CGFloat.random(in: 0.16...0.84)
                self.status = "饭团放好啦"
            }
            guard await self.pause(0.7) else { return }

            self.status = "去吃饭"
            guard await self.walk(to: self.bowlX ?? 0.5, fast: true) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.bowlX = nil
                self.moodOverride = .eating
                self.prop = .bowl
                self.facing = 1
            }
            self.status = "在吃饭"
            guard await self.pause(3.0) else { return }

            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = .happy
            }
            self.status = "吃饱啦"
            self.burst("💗")
            _ = await self.pause(1.4)
        }
    }

    /// 玩球：把球丢出去 → 追 → 扑 → 开心
    func play() {
        begin { [weak self] in
            guard let self else { return }
            let target = CGFloat.random(in: 0.12...0.88)
            withAnimation(.easeInOut(duration: 0.2)) {
                self.ballX = target
                self.status = "球丢出去啦"
            }
            guard await self.pause(0.6) else { return }

            self.status = "去追球"
            guard await self.walk(to: target, fast: true) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.ballX = nil
                self.moodOverride = .happy
            }
            self.burst("✨")
            guard await self.hop(times: 3) else { return }
            self.status = "玩得好开心"
            _ = await self.pause(1.2)
        }
    }

    /// 哄睡：回小窝 → 趴下 → 冒 zzz
    func sleep() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "困了，回小窝"
            guard await self.walk(to: self.cushionX, fast: false) else { return }
            withAnimation(.easeInOut(duration: 0.3)) {
                self.facing = 1
                self.moodOverride = .sleeping
                self.prop = .zzz
                self.sleeping = true
            }
            self.status = "睡着了"
            guard await self.pause(14.0) else { return }
            self.sleeping = false
            withAnimation(.easeInOut(duration: 0.3)) {
                self.prop = .none
                self.moodOverride = nil
            }
            self.status = "睡醒啦"
        }
    }

    /// 摸摸头：原地跳两下、冒心
    func pat() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "被摸摸头"
            self.burst("💗")
            withAnimation(.easeInOut(duration: 0.18)) { self.moodOverride = .happy }
            guard await self.hop(times: 2) else { return }
            _ = await self.pause(0.9)
        }
    }

    /// 举高高：拎到半空停一下
    func liftUp() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "被举高高"
            self.burst("🎈")
            withAnimation(.easeInOut(duration: 0.2)) { self.moodOverride = .happy }
            withAnimation(.spring(response: 0.32, dampingFraction: 0.5)) { self.lift = 42 }
            guard await self.pause(0.9) else { return }
            withAnimation(.easeIn(duration: 0.24)) { self.lift = 0 }
            guard await self.pause(0.4) else { return }
            _ = await self.pause(0.8)
        }
    }

    /// 抱抱：贴近、冒心
    func hug() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "被抱抱"
            self.burst("🫂")
            withAnimation(.easeInOut(duration: 0.2)) { self.moodOverride = .happy }
            guard await self.hop(times: 2) else { return }
            _ = await self.pause(1.0)
        }
    }

    /// 逗她：假装生气
    func tease() {
        begin { [weak self] in
            guard let self else { return }
            let lines = ["诶嘿～", "别戳啦！", "你在干嘛呀", "再闹我要生气了", "哼，才不理你"]
            self.status = "被逗到了"
            self.burst(lines.randomElement() ?? "哼")
            withAnimation(.spring(response: 0.22, dampingFraction: 0.5)) {
                self.moodOverride = .angry
                self.prop = .sweat
                self.lift = 8
            }
            guard await self.pause(0.35) else { return }
            withAnimation(.easeIn(duration: 0.2)) { self.lift = 0 }
            guard await self.pause(1.2) else { return }
            withAnimation(.easeInOut(duration: 0.2)) { self.moodOverride = .happy }
            _ = await self.pause(0.6)
        }
    }

    /// 连戳五下：生气
    func angry() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "被戳烦了！"
            self.burst("💢")
            withAnimation(.spring(response: 0.25, dampingFraction: 0.5)) {
                self.moodOverride = .angry
                self.prop = .sweat
                self.lift = 12
                self.facing = 1
            }
            guard await self.pause(0.3) else { return }
            withAnimation(.easeIn(duration: 0.2)) { self.lift = 0 }
            _ = await self.pause(2.2)
        }
    }

    /// 升级庆祝
    func celebrate() {
        burst("🎉")
        Task { @MainActor [weak self] in
            _ = await self?.hop(times: 3)
        }
    }

    // MARK: 拖拽

    func beginDrag() {
        loop?.cancel()
        loop = nil
        stopStepping()
        sleeping = false
        withAnimation(.easeInOut(duration: 0.16)) {
            moodOverride = .dizzy
            prop = .none
            stretch = 1.05
        }
        status = "被拎起来了"
    }

    func dragChanged(dx: CGFloat, dy: CGFloat) {
        x = heroSpot(min(0.92, max(0.08, x + dx)))
        lift = max(0, -dy)
        stretch = 1 + min(0.06, lift / 500)
    }

    func endDrag() {
        withAnimation(.spring(response: 0.35, dampingFraction: 0.45)) { lift = 0 }
        begin { [weak self] in
            guard let self else { return }
            guard await self.pause(0.18) else { return }
            self.burst("💫")
            withAnimation(.easeInOut(duration: 0.18)) { self.moodOverride = .happy }
            self.status = "被放下来了"
            guard await self.hop(times: 1) else { return }
            _ = await self.pause(0.8)
        }
    }

    // MARK: 自主行为

    private func ambient() async {
        updateNight()
        guard await pause(0.6) else { return }

        while !Task.isCancelled {
            if sleeping {
                guard await pause(1.0) else { return }
                continue
            }
            updateNight()

            let roll = Int.random(in: 0..<100)
            if roll < 38 {
                await wander(fast: false)
            } else if roll < 52 {
                let ok = await hop(times: 1)
                if ok { status = "在发呆" }
            } else if roll < 64 {
                await lookAround()
            } else if roll < 76 {
                await dozeOff()
            } else if roll < 90 {
                await greet()
            } else {
                await wander(fast: true)
            }

            guard !Task.isCancelled else { return }
            let rest = Double.random(in: 0.55...1.6)
            guard await pause(rest) else { return }
        }
    }

    private func wander(fast: Bool) async {
        status = fast ? "在房间里跑" : "在房间里溜达"
        guard await walk(to: CGFloat.random(in: 0.1...0.9), fast: fast) else { return }
        status = "在发呆"
    }

    private func lookAround() async {
        status = "在东张西望"
        withAnimation(.easeInOut(duration: 0.2)) { facing = -1 }
        guard await pause(0.7) else { return }
        withAnimation(.easeInOut(duration: 0.2)) { facing = 1 }
        guard await pause(0.7) else { return }
        status = "在发呆"
    }

    private func dozeOff() async {
        status = "在打盹"
        withAnimation(.easeInOut(duration: 0.25)) {
            moodOverride = .sleepy
            prop = .zzz
            facing = 1
        }
        guard await pause(4.0) else { return }
        withAnimation(.easeInOut(duration: 0.25)) {
            moodOverride = nil
            prop = .none
        }
        status = "在发呆"
    }

    private func greet() async {
        status = "在跟你打招呼"
        withAnimation(.easeInOut(duration: 0.2)) {
            moodOverride = .happy
            prop = .note
            facing = 1
        }
        guard await pause(2.0) else { return }
        withAnimation(.easeInOut(duration: 0.2)) {
            moodOverride = nil
            prop = .none
        }
        status = "在发呆"
    }

    // MARK: 报时

    private func startClock() {
        guard clockTask == nil else { return }
        clockTask = Task { @MainActor [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 20_000_000_000)
                self?.tickClock()
            }
        }
    }

    private func tickClock() {
        let now = Calendar.current.component(.hour, from: Date())
        guard now != hour else { return }
        hour = now
        announceHour(now)
    }

    /// 整点：抬头报个时，同伴也会跟着应一声
    private func announceHour(_ hour: Int) {
        guard !sleeping else { return }
        let period: String
        switch hour {
        case 0..<5: period = "凌晨"
        case 5..<8: period = "早上"
        case 8..<11: period = "上午"
        case 11..<13: period = "中午"
        case 13..<18: period = "下午"
        default: period = "晚上"
        }
        status = "\(period) \(hour) 点啦"
        burst("🕒")
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 2_600_000_000)
            guard let self, !self.sleeping else { return }
            self.status = "在发呆"
        }
    }

    // MARK: 同伴（碰撞 + 自主小动作）

    /// 同步出场阵容，给新角色安排站位
    func syncPartners(_ ids: [String]) {
        let trimmed = Array(ids.prefix(2))
        partnerIDs = trimmed
        for (index, id) in trimmed.enumerated() where partnerX[id] == nil {
            partnerX[id] = index == 0 ? 0.05 : 0.95
            partnerFacing[id] = index == 0 ? 1 : -1
        }
        partnerX = partnerX.filter { trimmed.contains($0.key) }
        partnerFacing = partnerFacing.filter { trimmed.contains($0.key) }
        partnerMood = partnerMood.filter { trimmed.contains($0.key) }
        partnerReaction = partnerReaction.filter { trimmed.contains($0.key) }
        startCrowdIfNeeded()
    }

    private func startCrowdIfNeeded() {
        guard crowdTask == nil else { return }
        crowdTask = Task { @MainActor [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: UInt64(Double.random(in: 4.5...9) * 1_000_000_000))
                guard !Task.isCancelled, let self else { return }
                guard let id = self.partnerIDs.randomElement() else { continue }
                await self.partnerAct(id)
            }
        }
    }

    /// 同伴自己找点事做：挪个位置，或者原地蹦一下 / 换个表情
    private func partnerAct(_ id: String) async {
        guard let from = partnerX[id] else { return }

        // 两个同伴都在场时，偶尔凑在一起说两句
        let buddies = partnerIDs.filter { $0 != id }
        if Int.random(in: 0..<10) < 3, let buddy = buddies.randomElement(),
           let buddyX = partnerX[buddy] {
            partnerFacing[id] = buddyX > from ? 1 : -1
            partnerFacing[buddy] = from > buddyX ? 1 : -1
            withAnimation(.easeInOut(duration: 0.2)) {
                partnerReaction[id] = "💬"
                partnerReaction[buddy] = "💬"
                partnerMood[id] = .happy
                partnerMood[buddy] = .happy
            }
            try? await Task.sleep(nanoseconds: 2_200_000_000)
            withAnimation(.easeInOut(duration: 0.2)) {
                partnerReaction[id] = nil
                partnerReaction[buddy] = nil
                partnerMood[id] = nil
                partnerMood[buddy] = nil
            }
            return
        }

        if isNight, Int.random(in: 0..<10) < 5 {
            withAnimation(.easeInOut(duration: 0.3)) { partnerMood[id] = .sleepy }
            try? await Task.sleep(nanoseconds: 2_600_000_000)
            withAnimation(.easeInOut(duration: 0.3)) { partnerMood[id] = nil }
            return
        }

        if Int.random(in: 0..<10) < 5 {
            let target = freeSpot(near: CGFloat.random(in: 0.05...0.95), for: id)
            guard abs(target - from) > 0.04 else { return }
            partnerMoving.insert(id)
            partnerFacing[id] = target > from ? 1 : -1
            let duration = max(1.4, Double(abs(target - from) / 0.09))
            withAnimation(.linear(duration: duration)) { partnerX[id] = target }
            try? await Task.sleep(nanoseconds: UInt64(duration * 1_000_000_000))
            partnerMoving.remove(id)
        } else {
            withAnimation(.easeInOut(duration: 0.2)) {
                partnerMood[id] = Bool.random() ? .happy : .dizzy
            }
            try? await Task.sleep(nanoseconds: 1_200_000_000)
            withAnimation(.easeInOut(duration: 0.2)) { partnerMood[id] = nil }
        }
    }

    /// 给同伴找一个不和主角、其他同伴重叠的落点
    private func freeSpot(near candidate: CGFloat, for id: String) -> CGFloat {
        var spot = min(0.95, max(0.05, candidate))
        var blockers: [(CGFloat, CGFloat)] = [(x, heroHalf + partnerHalf)]
        for (other, px) in partnerX where other != id {
            blockers.append((px, partnerHalf * 2))
        }
        for (blocker, gap) in blockers where abs(spot - blocker) < gap {
            spot = blocker + (spot >= blocker ? gap : -gap)
        }
        return min(0.95, max(0.05, spot))
    }

    /// 主位走到同伴身边时，两个人打个招呼
    func greetIfClose() {
        guard let nearest = partnerX.min(by: { abs($0.value - x) < abs($1.value - x) }) else { return }
        let gap = heroHalf + partnerHalf
        guard abs(nearest.value - x) < gap + 0.10 else { return }
        let id = nearest.key
        let now = Date()
        if let last = greetCooldown[id], now.timeIntervalSince(last) < 8 { return }
        greetCooldown[id] = now

        partnerFacing[id] = x < nearest.value ? -1 : 1
        withAnimation(.easeInOut(duration: 0.2)) {
            partnerMood[id] = .happy
        }
        partnerReaction[id] = Bool.random() ? "❤️" : "💬"
        burst("❤️")

        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 1_600_000_000)
            guard let self else { return }
            withAnimation(.easeInOut(duration: 0.2)) { self.partnerMood[id] = nil }
            self.partnerReaction[id] = nil
        }
    }

    /// 主角的落点：不能挤进其他角色身体里
    func heroSpot(_ target: CGFloat) -> CGFloat {
        var spot = min(0.9, max(0.1, target))
        for (_, px) in partnerX {
            let gap = heroHalf + partnerHalf
            if abs(spot - px) < gap {
                spot = px + (spot >= px ? gap : -gap)
            }
        }
        return min(0.9, max(0.1, spot))
    }

    // MARK: 基础动作

    /// 走到某个归一化位置。返回 false 表示中途被打断
    private func walk(to target: CGFloat, fast: Bool) async -> Bool {
        let destination = heroSpot(target)
        let distance = abs(destination - x)
        guard distance > 0.015 else { return !Task.isCancelled }

        let nextFacing = destination > x ? 1 : -1
        if nextFacing != facing {
            // 先转身、压一下重心，再迈步；比原地瞬间镜像自然
            withAnimation(.spring(response: 0.18, dampingFraction: 0.72)) {
                facing = nextFacing
                stretch = 0.965
            }
            guard await pause(0.10) else { return false }
            withAnimation(.spring(response: 0.2, dampingFraction: 0.7)) { stretch = 1 }
            guard await pause(0.06) else { return false }
        } else {
            facing = nextFacing
        }

        moodOverride = nil
        prop = .none
        walking = true
        startStepping(fast: fast)

        let duration = max(0.20, Double(distance / (fast ? runSpeed : walkSpeed)))
        // 起步和收步都有一点加速/减速，不再是匀速滑过去
        withAnimation(.easeInOut(duration: duration)) { x = destination }
        let finished = await pause(duration)
        if finished {
            stopStepping()
            walkFrame = 0
            greetIfClose()
            withAnimation(.spring(response: 0.18, dampingFraction: 0.6)) { stretch = 0.96 }
            _ = await pause(0.08)
            withAnimation(.spring(response: 0.24, dampingFraction: 0.68)) { stretch = 1 }
        }
        return finished
    }

    private func hop(times: Int) async -> Bool {
        for _ in 0..<max(1, times) {
            guard !Task.isCancelled else { return false }

            // 蓄力：先压扁一点
            withAnimation(.easeOut(duration: 0.07)) { stretch = 0.90 }
            guard await pause(0.07) else { resetPose(); return false }

            // 起跳：拉长、离地
            withAnimation(.spring(response: 0.20, dampingFraction: 0.62)) {
                lift = 34
                stretch = 1.07
            }
            guard await pause(0.21) else { resetPose(); return false }

            // 下落
            withAnimation(.easeIn(duration: 0.17)) {
                lift = 0
                stretch = 1.0
            }
            guard await pause(0.17) else { resetPose(); return false }

            // 落地压一下再回弹
            withAnimation(.spring(response: 0.16, dampingFraction: 0.55)) { stretch = 0.93 }
            guard await pause(0.10) else { resetPose(); return false }
            withAnimation(.spring(response: 0.22, dampingFraction: 0.66)) { stretch = 1.0 }
            guard await pause(0.14) else { resetPose(); return false }
        }
        return !Task.isCancelled
    }

    private func resetPose() {
        withAnimation(.spring(response: 0.2, dampingFraction: 0.7)) {
            lift = 0
            stretch = 1
        }
    }

    private func startStepping(fast: Bool) {
        stepTask?.cancel()
        let interval: UInt64 = fast ? 95_000_000 : 135_000_000
        stepTask = Task { @MainActor [weak self] in
            var phase = 0
            var frame = 0
            while !Task.isCancelled {
                withAnimation(.easeInOut(duration: 0.18)) { self?.stepPhase = phase }
                self?.walkFrame = frame
                phase = (phase + 1) % 2
                frame = (frame + 1) % 6
                try? await Task.sleep(nanoseconds: interval)
            }
        }
    }

    private func stopStepping() {
        stepTask?.cancel()
        stepTask = nil
        walking = false
        stepPhase = 0
        walkFrame = 0
    }

    /// 一次可被打断的暂停。返回 false 表示被取消
    @discardableResult
    private func pause(_ seconds: Double) async -> Bool {
        do {
            try await Task.sleep(nanoseconds: UInt64(max(0, seconds) * 1_000_000_000))
            return !Task.isCancelled
        } catch {
            return false
        }
    }

    /// 开一段新编排：先停掉正在跑的，再在结束时回到自主巡游
    private func begin(_ body: @escaping @MainActor () async -> Void) {
        loop?.cancel()
        stopStepping()
        moodOverride = nil
        prop = .none
        sleeping = false
        withAnimation(.spring(response: 0.2, dampingFraction: 0.72)) { stretch = 1 }

        loop = Task { @MainActor [weak self] in
            await body()
            guard let self, !Task.isCancelled else { return }
            guard await self.pause(0.45) else { return }
            self.moodOverride = nil
            self.prop = .none
            self.sleeping = false
            self.status = "在发呆"
            await self.ambient()
        }
    }

    // MARK: 小工具

    func burst(_ symbol: String) {
        let stamp = Date()
        burstStamp = stamp
        withAnimation(.spring(response: 0.3, dampingFraction: 0.6)) { reaction = symbol }
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 1_300_000_000)
            guard let self, self.burstStamp == stamp else { return }
            withAnimation(.easeOut(duration: 0.2)) { self.reaction = nil }
        }
    }

    private func updateNight() {
        let hour = Calendar.current.component(.hour, from: .now)
        isNight = hour >= 22 || hour < 6
    }
}

// MARK: - 房间舞台

/// 房间视图：墙、窗、地板、地毯、小窝、绿植、饭碗、球，还有会自己走动的她。
struct PetRoomView: View {
    let state: PetState
    let heroMood: PetMood
    let pixel: Bool
    let heroName: String
    @ObservedObject var model: PetRoomModel
    var onTapHero: () -> Void = {}
    var onTapPartner: (String) -> Void = { _ in }
    var onTapFloor: (CGFloat) -> Void = { _ in }

    @State private var dragging = false
    @State private var breathing = false
    @State private var swaying = false

    var body: some View {
        GeometryReader { geo in
            let layout = RoomLayout(size: geo.size)

            ZStack(alignment: .topLeading) {
                backdrop(layout)
                window(layout)
                weatherTag(layout)
                wallArt(layout)
                clock(layout)
                rug(layout)
                plant(layout)
                cushion(layout)

                if let bowlX = model.bowlX {
                    bowl(layout, at: bowlX)
                }
                if let ballX = model.ballX {
                    ball(layout, at: ballX)
                }

                partners(layout)
                hero(layout)
                prop(layout)
                reaction(layout)
            }
            .overlay(alignment: .topLeading) { statusChip.allowsHitTesting(false) }
            .overlay(alignment: .bottomTrailing) { hint.allowsHitTesting(false) }
            .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 28, style: .continuous)
                    .strokeBorder(.white.opacity(model.isNight ? 0.10 : 0.55), lineWidth: 1.5)
            )
            .contentShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
            .gesture(
                SpatialTapGesture(coordinateSpace: .local)
                    .onEnded { value in
                        guard value.location.y > layout.floorY - 26 else { return }
                        let unit = (value.location.x - layout.margin) / layout.travel
                        onTapFloor(min(0.9, max(0.1, unit)))
                    }
            )
        }
        .frame(height: 352)
        .shadow(color: PetTheme.mid.opacity(model.isNight ? 0.28 : 0.16), radius: 26, y: 14)
        .onAppear {
            model.syncPartners(state.lineup.filter { $0 != state.selectedID })
            withAnimation(.easeInOut(duration: 2.6).repeatForever(autoreverses: true)) {
                breathing = true
            }
            withAnimation(.easeInOut(duration: 3.9).repeatForever(autoreverses: true)) {
                swaying = true
            }
        }
        .onChange(of: state.lineup) { _, lineup in
            model.syncPartners(lineup.filter { $0 != state.selectedID })
        }
        .onChange(of: state.selectedID) { _, _ in
            model.syncPartners(state.lineup.filter { $0 != state.selectedID })
        }
    }

    // MARK: 场景

    private func backdrop(_ l: RoomLayout) -> some View {
        ZStack(alignment: .topLeading) {
            wallPaint
                .frame(width: l.w, height: l.floorY)

            floorPaint
                .frame(width: l.w, height: l.h - l.floorY)
                .offset(y: l.floorY)

            Rectangle()
                .fill(.white.opacity(model.isNight ? 0.10 : 0.55))
                .frame(width: l.w, height: 3)
                .offset(y: l.floorY)

            ForEach(1..<5, id: \.self) { i in
                Rectangle()
                    .fill(Color.black.opacity(model.isNight ? 0.10 : 0.05))
                    .frame(width: l.w, height: 1)
                    .offset(y: l.floorY + CGFloat(i) * (l.h - l.floorY) / 5)
            }
        }
        .frame(width: l.w, height: l.h, alignment: .topLeading)
    }

    private func window(_ l: RoomLayout) -> some View {
        let winW = l.w * 0.30
        let winH = l.floorY * 0.34

        return ZStack {
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .fill(windowPaint)

            if model.isNight {
                Circle().fill(.white.opacity(0.92))
                    .frame(width: winH * 0.20)
                    .offset(x: winW * 0.22, y: -winH * 0.20)
                Circle().fill(.white.opacity(0.55))
                    .frame(width: 2.5)
                    .offset(x: -winW * 0.24, y: winH * 0.14)
                Circle().fill(.white.opacity(0.4))
                    .frame(width: 2)
                    .offset(x: winW * 0.04, y: -winH * 0.28)
            } else if let emoji = state.briefing.weatherEmoji, !emoji.isEmpty {
                // 窗外按当天真实天气来：晴、云、雨、雪直接用天气符号
                Text(emoji)
                    .font(.system(size: winH * 0.30))
                    .offset(x: winW * 0.20, y: -winH * 0.16)
                Capsule()
                    .fill(.white.opacity(0.8))
                    .frame(width: winW * 0.34, height: 6)
                    .offset(x: -winW * 0.12, y: winH * 0.16)
            } else {
                Circle()
                    .fill(Color(red: 1.0, green: 0.90, blue: 0.62))
                    .frame(width: winH * 0.26)
                    .offset(x: winW * 0.22, y: -winH * 0.18)
                Capsule()
                    .fill(.white.opacity(0.8))
                    .frame(width: winW * 0.34, height: 6)
                    .offset(x: -winW * 0.12, y: winH * 0.16)
                Capsule()
                    .fill(.white.opacity(0.55))
                    .frame(width: winW * 0.22, height: 5)
                    .offset(x: winW * 0.12, y: winH * 0.28)
            }

            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .strokeBorder(.white.opacity(0.92), lineWidth: 5)

            Rectangle().fill(.white.opacity(0.9)).frame(width: 3)
            Rectangle().fill(.white.opacity(0.9)).frame(height: 3)
        }
        .frame(width: winW, height: winH)
        .offset(x: l.w * 0.07, y: l.floorY * 0.12)
        .shadow(color: .black.opacity(0.08), radius: 6, y: 3)
    }

    private func weatherTag(_ l: RoomLayout) -> some View {
        Group {
            if let low = state.briefing.tempLow, let high = state.briefing.tempHigh {
                Text("\(low)° ~ \(high)°")
                    .font(.system(size: 8, weight: .semibold))
                    .foregroundStyle(model.isNight ? Color.white.opacity(0.75) : PetTheme.deep.opacity(0.55))
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(
                        Capsule().fill(.white.opacity(model.isNight ? 0.16 : 0.72))
                    )
                    .position(
                        x: l.w * 0.07 + l.w * 0.15,
                        y: l.floorY * 0.12 + l.floorY * 0.34 + 14
                    )
            }
        }
        .allowsHitTesting(false)
    }

    private func wallArt(_ l: RoomLayout) -> some View {
        let w = l.w * 0.13

        return RoundedRectangle(cornerRadius: 6, style: .continuous)
            .fill(.white.opacity(model.isNight ? 0.18 : 0.75))
            .frame(width: w, height: w * 0.78)
            .overlay(
                Image(systemName: "heart.fill")
                    .font(.system(size: w * 0.30))
                    .foregroundStyle(Color(red: 0.98, green: 0.55, blue: 0.66).opacity(0.9))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 6, style: .continuous)
                    .strokeBorder(.white.opacity(model.isNight ? 0.25 : 0.7), lineWidth: 2)
            )
            .offset(x: l.w * 0.72, y: l.floorY * 0.16)
    }

    private func clock(_ l: RoomLayout) -> some View {
        TimelineView(.periodic(from: .now, by: 20)) { context in
            let comps = Calendar.current.dateComponents([.hour, .minute], from: context.date)
            let hourAngle = Double((comps.hour ?? 0) % 12) * 30 + Double(comps.minute ?? 0) * 0.5
            let minuteAngle = Double(comps.minute ?? 0) * 6

            ZStack {
                Circle().fill(.white.opacity(model.isNight ? 0.24 : 0.92))
                Circle().strokeBorder(PetTheme.mid.opacity(0.30), lineWidth: 1.2)

                Capsule()
                    .fill(PetTheme.deep.opacity(0.72))
                    .frame(width: 1.8, height: 10)
                    .offset(y: -5)
                    .rotationEffect(.degrees(hourAngle))

                Capsule()
                    .fill(PetTheme.deep.opacity(0.42))
                    .frame(width: 1.3, height: 14)
                    .offset(y: -7)
                    .rotationEffect(.degrees(minuteAngle))

                Circle()
                    .fill(PetTheme.deep.opacity(0.80))
                    .frame(width: 3)
            }
            .frame(width: 40, height: 40)
        }
        .position(x: l.w * 0.45, y: l.floorY * 0.30)
    }

    private func rug(_ l: RoomLayout) -> some View {
        Ellipse()
            .fill(.white.opacity(model.isNight ? 0.08 : 0.32))
            .frame(width: l.w * 0.64, height: (l.h - l.floorY) * 0.46)
            .overlay(
                Ellipse()
                    .strokeBorder(.white.opacity(model.isNight ? 0.06 : 0.45), lineWidth: 1.5)
                    .padding(6)
            )
            .position(x: l.w * 0.52, y: l.floorY + (l.h - l.floorY) * 0.40)
    }

    private func plant(_ l: RoomLayout) -> some View {
        ZStack(alignment: .bottom) {
            ForEach(0..<5, id: \.self) { i in
                Ellipse()
                    .fill(Color(red: 0.45, green: 0.72, blue: 0.55).opacity(0.88))
                    .frame(width: 15, height: 40)
                    .rotationEffect(.degrees(Double(i - 2) * 20), anchor: .bottom)
                    .offset(y: -16)
            }
            Trapezoid()
                .fill(Color(red: 0.86, green: 0.60, blue: 0.46))
                .frame(width: 34, height: 24)
        }
        .frame(width: 74, height: 72, alignment: .bottom)
        .position(x: l.w - 44, y: l.floorY - 18)
    }

    private func cushion(_ l: RoomLayout) -> some View {
        let w = l.w * 0.16

        return RoundedRectangle(cornerRadius: w * 0.34, style: .continuous)
            .fill(Color(red: 0.93, green: 0.76, blue: 0.84))
            .frame(width: w, height: w * 0.42)
            .overlay(
                RoundedRectangle(cornerRadius: w * 0.34, style: .continuous)
                    .strokeBorder(.white.opacity(0.65), lineWidth: 2)
                    .padding(2)
            )
            .position(x: l.centerX(model.cushionX), y: l.floorY + 7)
            .shadow(color: .black.opacity(0.08), radius: 3, y: 2)
    }

    private func bowl(_ l: RoomLayout, at unit: CGFloat) -> some View {
        PetPropView(kind: .bowl, frame: 0, scale: 1.5)
            .position(x: l.centerX(unit), y: l.floorY + 6)
    }

    private func ball(_ l: RoomLayout, at unit: CGFloat) -> some View {
        ZStack {
            Ellipse()
                .fill(.black.opacity(0.10))
                .frame(width: 16, height: 5)
                .offset(y: 8)
            Circle()
                .fill(
                    LinearGradient(
                        colors: [
                            Color(red: 1.0, green: 0.65, blue: 0.56),
                            Color(red: 0.94, green: 0.38, blue: 0.45)
                        ],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .frame(width: 16, height: 16)
            Circle()
                .fill(.white.opacity(0.75))
                .frame(width: 4, height: 4)
                .offset(x: -4, y: -4)
        }
        .position(x: l.centerX(unit), y: l.floorY - 4)
    }

    // MARK: 角色

    private func partners(_ l: RoomLayout) -> some View {
        let others = Array(state.lineup.filter { $0 != state.selectedID }.prefix(2))
        let height = l.petH * 0.52

        return ForEach(Array(others.enumerated()), id: \.element) { index, id in
            let px = model.partnerX[id] ?? (index == 0 ? 0.05 : 0.95)
            PartnerFigure(
                asset: assetName(id: id, mood: model.partnerMood[id] ?? state.mood(id)),
                name: state.name(of: id),
                height: height,
                pixel: pixel,
                isNight: model.isNight,
                delay: Double(index) * 1.1,
                facing: model.partnerFacing[id] ?? (index == 0 ? 1 : -1),
                moving: model.partnerMoving.contains(id),
                reaction: model.partnerReaction[id]
            )
            .contentShape(Rectangle())
            .onTapGesture { onTapPartner(id) }
            .position(
                x: l.centerX(px),
                y: l.floorY - height / 2 - 4
            )
        }
    }

    private func hero(_ l: RoomLayout) -> some View {
        let asset = assetName(id: state.selectedID, mood: model.moodOverride ?? heroMood)
        let centerY = l.floorY - l.petH / 2 + 12
        let heroImage = UIImage(named: asset)

        // 步伐幅度压小、节奏放慢，靠位移和起伏表达走路，不再切换走路贴图
        let stepBob: CGFloat = model.walking ? (model.stepPhase == 0 ? 0 : -2.2) : 0
        let stepSquash: CGFloat = model.walking ? (model.stepPhase == 0 ? 1.008 : 0.994) : 1
        let squash = model.stretch * stepSquash
        let breath: CGFloat = breathing ? 1.012 : 1.0
        let scaleY = squash * breath
        let scaleX = 1 / max(0.82, squash)
        let walkLean = model.walking
            ? Double(model.facing) * 0.8 + (model.stepPhase == 0 ? -0.7 : 0.7)
            : 0
        let idleSway = model.walking ? 0 : (swaying ? 0.7 : -0.7)
        let lean = walkLean + idleSway

        // 离地越高，影子越小越淡
        let liftRatio = min(1, model.lift / 120)
        let shadowW = l.petW * 0.62 * (1 - 0.38 * liftRatio)
        let shadowH = 10 * (1 - 0.28 * liftRatio)
        let shadowOpacity = Double(model.isNight ? 0.22 : 0.13) * Double(1 - 0.55 * liftRatio)

        return ZStack {
            Ellipse()
                .fill(Color.black.opacity(shadowOpacity))
                .frame(width: shadowW, height: shadowH)
                .position(x: l.centerX(model.x), y: l.floorY + 9)

            Group {
                if let heroImage {
                    Image(uiImage: heroImage)
                        .resizable()
                        .interpolation(pixel ? .none : .high)
                        .scaledToFit()
                        .frame(width: l.petW, height: l.petH)
                } else {
                    Color.clear.frame(width: l.petW, height: l.petH)
                }
            }
            .scaleEffect(
                x: (model.facing >= 0 ? 1 : -1) * scaleX,
                y: scaleY,
                anchor: .bottom
            )
            .rotationEffect(.degrees(lean), anchor: .bottom)
            .offset(y: -(model.lift + stepBob))
            .animation(.easeInOut(duration: 0.18), value: model.stepPhase)
            .contentShape(Rectangle())
            .onTapGesture { onTapHero() }
            .highPriorityGesture(
                DragGesture(minimumDistance: 8)
                    .onChanged { value in
                        if !dragging {
                            dragging = true
                            model.beginDrag()
                        }
                        model.dragChanged(
                            dx: value.translation.width / l.travel,
                            dy: value.translation.height
                        )
                    }
                    .onEnded { _ in
                        dragging = false
                        model.endDrag()
                    }
            )
            .position(x: l.centerX(model.x), y: centerY)
        }
    }

    private func prop(_ l: RoomLayout) -> some View {
        Group {
            if model.prop != .none {
                PetPropView(kind: model.prop, frame: 0, scale: 1.5)
                    .shadow(color: .black.opacity(0.22), radius: 2, y: 1)
                    .position(
                        x: l.centerX(model.x) + l.petW * 0.34,
                        y: l.floorY - l.petH * 0.56 - model.lift
                    )
                    .allowsHitTesting(false)
                    .transition(.opacity)
            }
        }
    }

    private func reaction(_ l: RoomLayout) -> some View {
        Group {
            if let reaction = model.reaction {
                Text(reaction)
                    .font(.system(size: 15, weight: .semibold))
                    .padding(.horizontal, 11)
                    .padding(.vertical, 5)
                    .background(Capsule().fill(.white.opacity(0.94)))
                    .foregroundStyle(PetTheme.deep.opacity(0.8))
                    .position(
                        x: min(l.w - 34, max(34, l.centerX(model.x))),
                        y: l.floorY - l.petH + 2 - model.lift
                    )
                    .transition(.scale.combined(with: .opacity))
                    .allowsHitTesting(false)
            }
        }
    }

    // MARK: 小标签

    private var statusChip: some View {
        HStack(spacing: 5) {
            Circle()
                .fill(CharacterCatalog.profile(state.selectedID)?.tint ?? PetTheme.mid)
                .frame(width: 5, height: 5)
            Text("\(heroName) · \(model.status)")
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(model.isNight ? Color.white.opacity(0.85) : PetTheme.deep.opacity(0.7))
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 5)
        .background(
            Capsule().fill(model.isNight ? Color.black.opacity(0.32) : Color.white.opacity(0.75))
        )
        .padding(10)
    }

    private var hint: some View {
        Text("点地板会走过来")
            .font(.system(size: 8))
            .foregroundStyle(model.isNight ? Color.white.opacity(0.45) : PetTheme.deep.opacity(0.35))
            .padding(10)
    }

    // MARK: 配色与素材

    private var wallPaint: LinearGradient {
        if model.isNight {
            return LinearGradient(
                colors: [
                    Color(red: 0.13, green: 0.16, blue: 0.32),
                    Color(red: 0.24, green: 0.26, blue: 0.46)
                ],
                startPoint: .top,
                endPoint: .bottom
            )
        }
        return LinearGradient(
            colors: [
                Color(red: 0.95, green: 0.96, blue: 1.0),
                Color(red: 0.87, green: 0.91, blue: 1.0)
            ],
            startPoint: .top,
            endPoint: .bottom
        )
    }

    private var floorPaint: LinearGradient {
        if model.isNight {
            return LinearGradient(
                colors: [
                    Color(red: 0.32, green: 0.28, blue: 0.40),
                    Color(red: 0.23, green: 0.20, blue: 0.31)
                ],
                startPoint: .top,
                endPoint: .bottom
            )
        }
        return LinearGradient(
            colors: [
                Color(red: 0.95, green: 0.89, blue: 0.81),
                Color(red: 0.89, green: 0.81, blue: 0.72)
            ],
            startPoint: .top,
            endPoint: .bottom
        )
    }

    private var windowPaint: LinearGradient {
        if model.isNight {
            return LinearGradient(
                colors: [
                    Color(red: 0.10, green: 0.13, blue: 0.31),
                    Color(red: 0.26, green: 0.30, blue: 0.56)
                ],
                startPoint: .top,
                endPoint: .bottom
            )
        }
        return LinearGradient(
            colors: [
                Color(red: 0.72, green: 0.87, blue: 1.0),
                Color(red: 0.93, green: 0.97, blue: 1.0)
            ],
            startPoint: .top,
            endPoint: .bottom
        )
    }

    private func assetName(id: String, mood: PetMood) -> String {
        let skin = state.skins[id]
        let base = PetSkinCatalog.base(id, skin: skin)
        guard pixel else {
            return CharacterCatalog.profile(id)?.asset(for: mood, skin: skin) ?? "\(base)_idle"
        }
        switch mood {
        case .idle: return "\(base)_px"
        case .happy: return "\(base)_px_wave"
        case .sleepy: return "\(base)_px_sleepy"
        case .sleeping: return "\(base)_px_sleep"
        case .eating: return "\(base)_px_eat"
        case .angry: return "\(base)_px_angry"
        case .dizzy: return "\(base)_px_dizzy"
        }
    }
}

// MARK: - 布局

private struct RoomLayout {
    let size: CGSize

    var w: CGFloat { size.width }
    var h: CGFloat { size.height }
    var floorY: CGFloat { h * 0.66 }
    var petH: CGFloat { min(h * 0.56, 200) }
    var petW: CGFloat { petH * 0.80 }
    var margin: CGFloat { 16 }
    var travel: CGFloat { max(1, w - petW - margin * 2) }

    func left(_ unit: CGFloat) -> CGFloat { margin + unit * travel }
    func centerX(_ unit: CGFloat) -> CGFloat { left(unit) + petW / 2 }
}

/// 把 6 格横向动作条在内存里裁成单帧，避免整张条被当成一个小人、也避免偏移裁切在真机上错位
final class WalkSpriteCache {
    static let shared = WalkSpriteCache()
    private var cache: [String: [UIImage]] = [:]

    func frames(_ name: String, count: Int = 6) -> [UIImage] {
        if let hit = cache[name] { return hit }
        guard let image = UIImage(named: name), let cg = image.cgImage, cg.width >= count else { return [] }
        let frameW = cg.width / count
        let frameH = cg.height
        var out: [UIImage] = []
        for index in 0..<count {
            let rect = CGRect(x: index * frameW, y: 0, width: frameW, height: frameH)
            if let part = cg.cropping(to: rect) {
                out.append(UIImage(cgImage: part, scale: image.scale, orientation: .up))
            }
        }
        cache[name] = out
        return out
    }
}

struct WalkStripView: View {
    let name: String
    let frame: Int
    let height: CGFloat
    var pixel: Bool = false

    var body: some View {
        let frames = WalkSpriteCache.shared.frames(name)
        if frames.isEmpty {
            Color.clear
        } else {
            Image(uiImage: frames[frame % frames.count])
                .resizable()
                .interpolation(pixel ? .none : .high)
                .scaledToFit()
                .frame(height: height)
                .clipped()
        }
    }
}

/// 伴舞角色：站着也有呼吸和轻微摇摆，不会像贴纸一样钉死
private struct PartnerFigure: View {
    let asset: String
    let name: String
    let height: CGFloat
    let pixel: Bool
    let isNight: Bool
    let delay: Double
    var facing: Int = 1
    var moving: Bool = false
    var reaction: String?

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { context in
            let t = context.date.timeIntervalSinceReferenceDate + delay
            // 走动时迈步起伏，站着时只是轻轻呼吸，不会像滑冰一样飘
            let wave = sin(t * 7.2)
            let bob: CGFloat = moving ? CGFloat(-abs(wave)) * 2.4 : CGFloat(sin(t * 1.9)) * 1.6
            let tilt: Double = moving ? wave * 1.8 : sin(t * 0.9) * 1.0

            VStack(spacing: 0) {
                Image(asset)
                    .resizable()
                    .interpolation(pixel ? .none : .medium)
                    .scaledToFit()
                    .scaleEffect(x: facing >= 0 ? 1 : -1, y: 1)
                    .frame(height: height)
                    .offset(y: bob)
                    .rotationEffect(.degrees(tilt))

                Text(name)
                    .font(.system(size: 8, weight: .medium))
                    .foregroundStyle(isNight ? Color.white.opacity(0.7) : PetTheme.deep.opacity(0.55))
                    .padding(.horizontal, 5)
                    .padding(.vertical, 1)
                    .background(
                        Capsule().fill(isNight ? Color.black.opacity(0.3) : Color.white.opacity(0.65))
                    )
            }
            .overlay(alignment: .top) {
                if let reaction {
                    Text(reaction)
                        .font(.system(size: 12))
                        .padding(5)
                        .background(Circle().fill(.white.opacity(0.92)))
                        .shadow(color: .black.opacity(0.10), radius: 3, y: 1)
                        .offset(y: -12)
                        .transition(.scale.combined(with: .opacity))
                }
            }
            .animation(.spring(response: 0.28, dampingFraction: 0.7), value: reaction)
        }
    }
}
