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
    /// 头顶气泡里的台词；nil 表示没在说话
    @Published var speech: String?
    /// 同伴头顶气泡里的台词
    @Published var partnerSpeech: [String: String] = [:]
    private var speechStamp = Date.distantPast
    private var partnerSpeechStamp: [String: Date] = [:]
    @Published var plantWater = UserDefaults.standard.integer(forKey: "pet.plantWater") {
        didSet { UserDefaults.standard.set(plantWater, forKey: "pet.plantWater") }
    }
    @Published var sleeping = false
    /// 门是否打开：回家/出门时让门真的开一下
    @Published var doorOpen = false
    /// 今天的天气符号，用来决定要不要去窗边看雨/看雪
    @Published var weatherEmoji: String?
    @Published var isNight = false
    /// 傍晚：外面天还没黑透，但屋里该有点暖光了
    @Published var isEvening = false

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
    let cushionX: CGFloat = 0.23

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
        say("我在这儿。")
        loop = Task { @MainActor [weak self] in
            await self?.ambient()
        }
    }

    /// 同步今天的天气。房间每天会重新出现，天气也可能在后台更新。
    func setWeather(_ emoji: String?) {
        weatherEmoji = emoji
    }

    private var weatherKey: String { weatherEmoji ?? "" }

    private var isRainy: Bool {
        let key = weatherKey.lowercased()
        return key.contains("雨") || key.contains("🌧") || key.contains("🌦") || key.contains("⛈") || key.contains("rain")
    }

    private var isSnowy: Bool {
        let key = weatherKey.lowercased()
        return key.contains("雪") || key.contains("❄") || key.contains("🌨") || key.contains("snow")
    }

    private var isWetWeather: Bool { isRainy || isSnowy }

    /// 回到房间：从自家大门进来，再按现在的时间打招呼
    func comeHome(townLine: String? = nil) {
        startClock()
        updateNight()
        x = 0.945
        facing = -1
        withAnimation(.easeOut(duration: 0.28)) { doorOpen = true }
        begin { [weak self] in
            guard let self else { return }
            self.status = "刚回到家"
            guard await self.pause(0.38) else { return }
            self.say(self.homeGreeting, duration: 2.6)
            guard await self.walk(to: 0.90, fast: false) else { return }
            self.status = self.isWetWeather ? "把伞放回伞桶" : "在玄关换鞋"
            self.burst(self.isWetWeather ? "☂️" : "👟")
            guard await self.pause(0.9) else { return }
            guard await self.walk(to: 0.62, fast: false) else { return }
            withAnimation(.easeIn(duration: 0.22)) { self.doorOpen = false }
            self.facing = 1
            self.status = "在发呆"
            if let townLine {
                guard await self.pause(1.0) else { return }
                self.say(townLine, duration: 4.2)
            }
        }
    }

    /// 出门：先真的走到门口，再打开街区地图
    func goOut(then: @escaping @MainActor () -> Void) {
        withAnimation(.easeOut(duration: 0.28)) { doorOpen = true }
        begin { [weak self] in
            guard let self else { return }
            self.status = "去门口"
            self.say("我出门啦。", duration: 1.2)
            guard await self.walk(to: 0.90, fast: false) else { return }
            self.status = self.isWetWeather ? "拿上伞" : "在玄关换鞋"
            self.burst(self.isWetWeather ? "☂️" : "👟")
            guard await self.pause(0.75) else { return }
            guard await self.walk(to: 0.945, fast: false) else { return }
            self.facing = 1
            guard await self.pause(0.35) else { return }
            then()
        }
    }

    private var homeGreeting: String {
        if isWetWeather, Bool.random() {
            let lines = isSnowy
                ? ["外面下雪了，我回来啦。", "雪落在门口，好冷…", "我拍掉身上的雪才进来的。"]
                : ["外面下雨了，我回来啦。", "雨有点大，我跑回来的。", "门口的地垫被我踩湿了。"]
            return lines.randomElement() ?? "我回来啦。"
        }
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        switch hour {
        case 5..<11:
            return ["早呀。", "今天也一起。", "我刚醒。"].randomElement() ?? "早呀。"
        case 11..<17:
            return ["回来啦。", "我正想找你。", "外面热不热？"].randomElement() ?? "回来啦。"
        case 17..<22:
            return ["你回来啦。", "今天辛苦啦。", "我刚把灯打开。"].randomElement() ?? "你回来啦。"
        default:
            return ["这么晚才回来。", "我有点困了…", "小声一点，大家都睡了。"].randomElement() ?? "这么晚才回来。"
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
        doorOpen = false
        stretch = 1
        speech = nil
        partnerSpeech = [:]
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
        doorOpen = false
        stretch = 1
        status = "在发呆"
        speech = nil
        partnerSpeech = [:]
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
                self.bowlX = 0.755
                self.status = "饭团放餐桌上了"
            }
            self.say("饭团？是给我的吗？")
            guard await self.pause(0.7) else { return }

            self.status = "去餐桌"
            guard await self.walk(to: self.bowlX ?? 0.755, fast: true) else { return }
            self.facing = 1
            withAnimation(.easeInOut(duration: 0.2)) {
                self.bowlX = nil
                self.moodOverride = .eating
                self.prop = .bowl
            }
            self.status = "在吃饭"
            self.say("开饭啦。")
            guard await self.pause(3.0) else { return }

            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = .happy
            }
            self.status = "吃饱啦"
            self.say("好吃，吃饱啦。")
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
            self.say("球给我！")
            guard await self.pause(0.6) else { return }

            self.status = "去追球"
            guard await self.walk(to: target, fast: true) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.ballX = nil
                self.moodOverride = .happy
            }
            self.burst("✨")
            self.say("接住啦！")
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
            self.say("困了，去躺一会儿…")
            guard await self.walk(to: self.cushionX, fast: false) else { return }
            self.facing = 1
            withAnimation(.easeInOut(duration: 0.3)) {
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
            self.say("睡醒啦。")
        }
    }

    /// 摸摸头：原地跳两下、冒心
    func pat() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "被摸摸头"
            self.burst("💗")
            self.say("嘿嘿，再摸一下。")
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
            self.say("哇——再高一点。")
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
            self.say("抱抱。")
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
            self.say(lines.randomElement() ?? "哼")
            self.burst("💢")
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
            self.say("哼，不理你了。")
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
        say("放我下来啦。")
    }

    func dragChanged(dx: CGFloat, dy: CGFloat) {
        x = heroSpot(min(0.92, max(0.08, x + dx)))
        lift = max(0, -dy)
        stretch = 1 + min(0.06, lift / 500)
    }

    func endDrag() {
        withAnimation(.spring(response: 0.35, dampingFraction: 0.45)) { lift = 0 }
        let drop = x
        Task { @MainActor [weak self] in
            guard let self else { return }
            try? await Task.sleep(nanoseconds: 240_000_000)
            guard !Task.isCancelled else { return }

            // 放到家具旁边就顺便做那件事，不用再点一次
            if abs(drop - self.cushionX) < 0.07 {
                self.burst("💤")
                self.sleep()
                return
            }
            if drop < 0.30 {
                self.burst("🌤")
                self.lookOutside(weather: nil, temperature: nil)
                return
            }
            if drop > 0.30 && drop < 0.52 {
                self.burst("🪴")
                self.balconyTime()
                return
            }
            if drop > 0.86 {
                self.burst("🧺")
                self.tidyEntry()
                return
            }

            self.begin { [weak self] in
                guard let self else { return }
                guard await self.pause(0.18) else { return }
                self.burst("💫")
                withAnimation(.easeInOut(duration: 0.18)) { self.moodOverride = .happy }
                self.status = "被放下来了"
                self.say("站稳啦。")
                guard await self.hop(times: 1) else { return }
                _ = await self.pause(0.8)
            }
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
            if isWetWeather && roll < 16 {
                await weatherMoment()
            } else if roll < 32 {
                await wander(fast: false)
            } else if roll < 44 {
                let ok = await hop(times: 1)
                if ok { status = "在发呆" }
            } else if roll < 54 {
                await lookAround()
            } else if roll < 64 {
                await dozeOff()
            } else if roll < 74 {
                await greet()
            } else if roll < 79 {
                await readAlone()
            } else if roll < 84 {
                await watchView()
            } else if roll < 88 {
                await balconyMoment()
            } else if roll < 92 {
                await sofaMoment()
            } else if roll < 95 {
                await cookMoment()
            } else if roll < 98 {
                await washMoment()
            } else {
                await wander(fast: true)
            }

            guard !Task.isCancelled else { return }
            let rest = Double.random(in: 0.55...1.6)
            guard await pause(rest) else { return }
        }
    }

    /// 雨雪天自己跑去窗边看一会儿，不是被点才去
    private func weatherMoment() async {
        status = isSnowy ? "想去看雪" : "想去看雨"
        guard await walk(to: 0.23, fast: false) else { return }
        status = isSnowy ? "在看雪" : "在看雨"
        burst(isSnowy ? "❄️" : "🌧️")
        say(weatherMomentLine, duration: 3.8)
        _ = await pause(3.4)
        status = "在发呆"
    }

    private var weatherMomentLine: String {
        if isSnowy {
            return ["外面下雪了，玻璃上都是小白点。", "雪下得很轻，一点声音都没有。", "等雪积起来，我想去阳台看看。"].randomElement() ?? "外面下雪了。"
        }
        return ["雨点一直在敲窗户。", "外面在下雨，玻璃上都是水痕。", "这种天气，最适合待在家里。"].randomElement() ?? "外面在下雨。"
    }

    private func wander(fast: Bool) async {
        status = fast ? "在房间里跑" : "在房间里溜达"
        guard await walk(to: CGFloat.random(in: 0.1...0.9), fast: fast) else { return }
        status = "在发呆"
    }

    private func lookAround() async {
        status = "在东张西望"
        facing = -1
        guard await pause(0.7) else { return }
        facing = 1
        guard await pause(0.7) else { return }
        status = "在发呆"
    }

    private func dozeOff() async {
        status = "在打盹"
        say("有点困…")
        facing = 1
        withAnimation(.easeInOut(duration: 0.25)) {
            moodOverride = .sleepy
            prop = .zzz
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
        facing = 1
        say(["嗨，今天也一起。", "你回来啦。", "我正想找你。"].randomElement() ?? "嗨。")
        withAnimation(.easeInOut(duration: 0.2)) {
            moodOverride = .happy
            prop = .note
        }
        guard await pause(2.0) else { return }
        withAnimation(.easeInOut(duration: 0.2)) {
            moodOverride = nil
            prop = .none
        }
        status = "在发呆"
    }

    /// 自己去书架翻书：走到书架边站定，冒一本书
    private func readAlone() async {
        status = "去书架翻翻书"
        say("这本书好像不错。")
        guard await walk(to: 0.62, fast: false) else { return }
        facing = 1
        status = "在看书"
        burst("📖")
        guard await pause(5.0) else { return }
        status = "在发呆"
    }

    /// 自己溜达到窗边看外面
    private func watchView() async {
        status = "溜达到窗边"
        say("外面天气不错。")
        guard await walk(to: 0.23, fast: false) else { return }
        facing = -1
        status = "在看窗外"
        burst("🌤")
        guard await pause(4.0) else { return }
        status = "在发呆"
    }

    /// 自己溜达到阳台吹吹风
    private func balconyMoment() async {
        status = "去阳台"
        guard await walk(to: 0.43, fast: false) else { return }
        facing = 1
        status = "在阳台吹风"
        burst("🪴")
        withAnimation(.easeInOut(duration: 0.2)) { prop = .spark }
        guard await pause(3.2) else { return }
        withAnimation(.easeInOut(duration: 0.2)) { prop = .none }
        status = "在发呆"
    }

    /// 自己窝到沙发上歇一会儿
    private func sofaMoment() async {
        status = "去沙发"
        guard await walk(to: 0.62, fast: false) else { return }
        facing = 1
        status = "窝在沙发上"
        burst("🛋")
        withAnimation(.easeInOut(duration: 0.2)) { prop = .heart }
        guard await pause(3.4) else { return }
        withAnimation(.easeInOut(duration: 0.2)) { prop = .none }
        status = "在发呆"
    }

    /// 自己去厨房弄点吃的
    private func cookMoment() async {
        status = "去厨房"
        guard await walk(to: 0.84, fast: false) else { return }
        facing = 1
        status = "在厨房弄吃的"
        burst("🍳")
        withAnimation(.easeInOut(duration: 0.2)) { prop = .steam }
        guard await pause(3.8) else { return }
        withAnimation(.easeInOut(duration: 0.2)) { prop = .none }
        status = "端到餐桌"
        guard await walk(to: 0.755, fast: false) else { return }
        facing = 1
        status = "在吃饭"
        withAnimation(.easeInOut(duration: 0.2)) {
            moodOverride = .eating
            prop = .bowl
        }
        guard await pause(2.8) else { return }
        withAnimation(.easeInOut(duration: 0.2)) {
            prop = .none
            moodOverride = .happy
        }
        status = "吃饱啦"
    }

    /// 自己去洗漱台洗把脸
    private func washMoment() async {
        status = "去洗漱台"
        guard await walk(to: 0.09, fast: false) else { return }
        facing = 1
        status = "在洗漱"
        burst("💧")
        withAnimation(.easeInOut(duration: 0.2)) { prop = .steam }
        guard await pause(3.2) else { return }
        withAnimation(.easeInOut(duration: 0.2)) { prop = .none }
        status = "在发呆"
    }

    /// 点绿植：浇点水，绿植会一点点长大
    func waterPlant() {
        guard !sleeping else { return }
        let before = plantWater
        plantWater = min(6, plantWater + 1)
        if before < 6, plantWater >= 6 {
            burst("🌸")
            status = "绿植开花啦"
            say("开花啦，好看吗？")
        } else {
            burst("💧")
            status = "给绿植浇了点水"
            say("喝点水，快快长。")
        }
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 1_600_000_000)
            guard let self, !self.sleeping else { return }
            self.status = "在发呆"
        }
    }

    /// 点书架：抽本书看一会儿
    func readBook() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去书架拿本书"
            self.say("找本书看看。")
            guard await self.walk(to: 0.62, fast: false) else { return }
            self.status = "在看书"
            self.facing = 1
            self.burst("📖")
            guard await self.pause(6.0) else { return }
            self.status = "合上书啦"
            _ = await self.pause(0.9)
        }
    }

    /// 点餐桌：走到桌边坐下吃一点
    func dine() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去餐桌"
            self.say(["今天想吃点什么…", "一个人也要好好吃饭。"].randomElement() ?? "吃饭啦。")
            guard await self.walk(to: 0.755, fast: false) else { return }
            self.facing = 1
            self.status = "在吃饭"
            withAnimation(.easeInOut(duration: 0.2)) {
                self.moodOverride = .eating
                self.prop = .bowl
            }
            self.burst("🍚")
            guard await self.pause(3.2) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = .happy
            }
            self.status = "吃饱啦"
            self.say("吃饱啦。")
            _ = await self.pause(1.2)
        }
    }

    /// 点梳妆台：坐一会儿，写点东西
    func sitAtDesk() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去梳妆台"
            self.say("坐一会儿，写点东西。")
            guard await self.walk(to: 0.315, fast: false) else { return }
            self.facing = 1
            self.status = "在梳妆台前"
            withAnimation(.easeInOut(duration: 0.2)) {
                self.moodOverride = .happy
                self.prop = .note
            }
            guard await self.pause(4.0) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = nil
            }
            self.status = "在发呆"
        }
    }

    /// 点玄关柜：整理包和鞋，准备出门或刚回来
    func tidyEntry() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去玄关"
            self.say("把包放好，鞋也摆整齐。")
            guard await self.walk(to: 0.89, fast: false) else { return }
            self.facing = 1
            self.status = "在玄关整理"
            self.burst("🧺")
            guard await self.pause(2.4) else { return }
            self.status = "在发呆"
        }
    }

    /// 点阳台：去玻璃前吹吹海风，顺手看看晾着的衣服
    func balconyTime() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去阳台"
            self.say(["海风把头发吹乱了。", "衣服快晒干了。", "今天的海是奶油色的。"].randomElement() ?? "阳台真舒服。")
            guard await self.walk(to: 0.43, fast: false) else { return }
            self.facing = 1
            self.status = "在阳台吹风"
            withAnimation(.easeInOut(duration: 0.2)) {
                self.moodOverride = .happy
                self.prop = .spark
            }
            self.burst("🪴")
            guard await self.pause(4.2) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = nil
            }
            self.status = "在发呆"
        }
    }

    /// 点沙发：窝在沙发上休息一会儿
    func sofaTime() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去沙发"
            self.say(["窝一会儿。", "今天想赖在沙发上。"].randomElement() ?? "休息一下。")
            guard await self.walk(to: 0.62, fast: false) else { return }
            self.facing = 1
            self.status = "窝在沙发上"
            withAnimation(.easeInOut(duration: 0.2)) {
                self.moodOverride = .happy
                self.prop = .heart
            }
            self.burst("🛋")
            guard await self.pause(4.0) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = nil
            }
            self.status = "在发呆"
        }
    }

    /// 点电视：走到电视前看一会儿
    func watchTV() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去看电视"
            self.say("看看今天有什么节目。")
            guard await self.walk(to: 0.74, fast: false) else { return }
            self.facing = 1
            self.status = "在看电视"
            withAnimation(.easeInOut(duration: 0.2)) {
                self.moodOverride = .happy
                self.prop = .spark
            }
            self.burst("📺")
            guard await self.pause(4.6) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = nil
            }
            self.status = "在发呆"
        }
    }

    /// 点洗漱台：洗把脸
    func washUp() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去洗漱台"
            self.say(["洗把脸清醒一下。", "水有点凉。"].randomElement() ?? "洗漱一下。")
            guard await self.walk(to: 0.09, fast: false) else { return }
            self.facing = 1
            self.status = "在洗漱"
            withAnimation(.easeInOut(duration: 0.2)) {
                self.moodOverride = .happy
                self.prop = .steam
            }
            self.burst("💧")
            guard await self.pause(3.4) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = nil
            }
            self.status = "在发呆"
        }
    }

    /// 点厨房：做点热的
    func cook() {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去厨房"
            self.say(["煮点热的。", "今天做个简单的。"].randomElement() ?? "做饭啦。")
            guard await self.walk(to: 0.84, fast: false) else { return }
            self.facing = 1
            self.status = "在做饭"
            withAnimation(.easeInOut(duration: 0.2)) {
                self.moodOverride = .happy
                self.prop = .steam
            }
            self.burst("🍳")
            guard await self.pause(4.2) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = nil
            }
            self.status = "做好啦"
            self.say("闻起来还不错，端过去吃。")
            guard await self.walk(to: 0.755, fast: false) else { return }
            self.facing = 1
            self.status = "在吃饭"
            withAnimation(.easeInOut(duration: 0.2)) {
                self.moodOverride = .eating
                self.prop = .bowl
            }
            self.burst("🍚")
            guard await self.pause(3.2) else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                self.prop = .none
                self.moodOverride = .happy
            }
            self.status = "吃饱啦"
            self.say("自己做的，还行。")
            _ = await self.pause(1.2)
        }
    }

    /// 点挂钟：抬头报一下现在几点
    func chime() {        guard !sleeping else { return }
        let now = Calendar.current.component(.hour, from: Date())
        hour = now
        announceHour(now)
    }

    /// 点窗户：走到窗边看看今天的天气
    func lookOutside(weather: String?, temperature: String?) {
        begin { [weak self] in
            guard let self else { return }
            self.status = "去窗边看看天气"
            if let weather, weather.contains("雨") || weather.contains("🌧") || weather.contains("🌦") || weather.contains("⛈") {
                self.say("外面在下雨。")
            } else if let weather, weather.contains("雪") || weather.contains("❄") || weather.contains("🌨") {
                self.say("外面在下雪。")
            } else if let temperature {
                self.say("外面 \(temperature)。")
            } else {
                self.say("看看外面。")
            }
            guard await self.walk(to: 0.23, fast: false) else { return }
            self.status = "在看窗外"
            self.burst(weather ?? "🌤")
            if let temperature {
                self.status = "窗外 \(temperature)"
            }
            _ = await self.pause(2.4)
            self.status = "在发呆"
        }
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
        updateNight()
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
        say("\(period) \(hour) 点啦。")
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
        partnerSpeech = partnerSpeech.filter { trimmed.contains($0.key) }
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
            let exchange = [
                ("今天也一起玩吧。", "好呀，正好有空。"),
                ("你刚才在看什么？", "窗外好像要下雨。"),
                ("站一会儿，歇歇脚。", "嗯，地板挺暖。")
            ].randomElement() ?? ("一起待会儿？", "好呀。")
            partnerSay(id, exchange.0, duration: 2.8)
            partnerSay(buddy, exchange.1, duration: 2.8)
            withAnimation(.easeInOut(duration: 0.2)) {
                partnerMood[id] = .happy
                partnerMood[buddy] = .happy
            }
            try? await Task.sleep(nanoseconds: 2_200_000_000)
            withAnimation(.easeInOut(duration: 0.2)) {
                partnerMood[id] = nil
                partnerMood[buddy] = nil
            }
            return
        }

        if isNight, Int.random(in: 0..<10) < 5 {
            partnerSay(id, "有点困…")
            withAnimation(.easeInOut(duration: 0.3)) { partnerMood[id] = .sleepy }
            try? await Task.sleep(nanoseconds: 2_600_000_000)
            withAnimation(.easeInOut(duration: 0.3)) { partnerMood[id] = nil }
            return
        }

        if Int.random(in: 0..<10) < 5 {
            let picked = freeSpot(near: CGFloat.random(in: 0.05...0.95), for: id)
            // 直线走会穿过主位/同伴时就换个落点，别从人家身上穿过去
            let target = freeSpot(near: avoidCrossing(from: from, to: picked, for: id), for: id)
            guard abs(target - from) > 0.04 else { return }
            partnerMoving.insert(id)
            partnerFacing[id] = target > from ? 1 : -1
            // 转身站半拍再迈步，避免“贴图瞬间镜像 + 立刻平移”的滑行感
            try? await Task.sleep(nanoseconds: 160_000_000)
            let duration = max(1.4, Double(abs(target - from) / 0.09))
            withAnimation(.easeInOut(duration: duration)) { partnerX[id] = target }
            try? await Task.sleep(nanoseconds: UInt64(duration * 1_000_000_000))
            partnerMoving.remove(id)
        } else {
            // 闲下来会转头看一眼主位，不是永远盯着一个方向
            if Bool.random() {
                partnerFacing[id] = x > from ? 1 : -1
            }
            withAnimation(.easeInOut(duration: 0.2)) {
                partnerMood[id] = Bool.random() ? .happy : .dizzy
            }
            if Int.random(in: 0..<10) < 4 {
                partnerSay(id, ["嗯…", "今天也一起。", "地板好暖。", "她好像很忙。"].randomElement() ?? "嗯…")
            }
            try? await Task.sleep(nanoseconds: 1_200_000_000)
            withAnimation(.easeInOut(duration: 0.2)) { partnerMood[id] = nil }
        }
    }

    /// 如果这段路会从主位或另一个同伴身上穿过去，就把落点挪到出发点这一侧
    private func avoidCrossing(from: CGFloat, to target: CGFloat, for id: String) -> CGFloat {
        let heroGap = heroHalf + partnerHalf + 0.015
        if (from - x) * (target - x) < 0, abs(from - x) > heroGap {
            return x + (from > x ? heroGap : -heroGap)
        }
        for (other, px) in partnerX where other != id {
            let gap = partnerHalf * 2 + 0.015
            if (from - px) * (target - px) < 0, abs(from - px) > gap {
                return px + (from > px ? gap : -gap)
            }
        }
        return target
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
        partnerSay(id, Bool.random() ? "你过来啦。" : "一起站会儿？", duration: 2.4)
        say("嗯，我在这儿。")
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
            // 镜像必须瞬时赋值：带隐式动画会让宽度扫过 0，真机上就是一下“闪现”
            facing = nextFacing
            withAnimation(.spring(response: 0.18, dampingFraction: 0.72)) {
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
        // 一步 0.30s（跑 0.22s）：之前 95ms 一切换，真机上就是“抽搐”
        let interval: UInt64 = fast ? 220_000_000 : 300_000_000
        stepTask = Task { @MainActor [weak self] in
            var phase = 0
            var frame = 0
            while !Task.isCancelled {
                withAnimation(.easeInOut(duration: 0.26)) { self?.stepPhase = phase }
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
        speech = nil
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

    /// 头顶气泡说一句短台词，到时间自己消失
    func say(_ text: String, duration: Double = 3.2) {
        let stamp = Date()
        speechStamp = stamp
        withAnimation(.spring(response: 0.26, dampingFraction: 0.78)) { speech = text }
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: UInt64(max(0.6, duration) * 1_000_000_000))
            guard let self, self.speechStamp == stamp else { return }
            withAnimation(.easeOut(duration: 0.2)) { self.speech = nil }
        }
    }

    /// 同伴头顶气泡；两个同伴可以同时各说一句
    func partnerSay(_ id: String, _ text: String, duration: Double = 2.8) {
        let stamp = Date()
        partnerSpeechStamp[id] = stamp
        withAnimation(.spring(response: 0.26, dampingFraction: 0.78)) { partnerSpeech[id] = text }
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: UInt64(max(0.6, duration) * 1_000_000_000))
            guard let self, self.partnerSpeechStamp[id] == stamp else { return }
            withAnimation(.easeOut(duration: 0.2)) { self.partnerSpeech[id] = nil }
        }
    }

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
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        isNight = hour >= 22 || hour < 6
        isEvening = hour >= 17 && hour < 22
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
    /// 房间家具互动（小窝/窗户/书架/挂钟），用于每日陪伴任务
    var onRoomMoment: (String) -> Void = { _ in }
    /// 从自己家大门出去，进入海湾小镇的街区
    var onOpenDoor: () -> Void = {}
    /// 长按她，冒出发消息的入口
    var onLongPressHero: () -> Void = {}

    @State private var dragging = false
    @State private var breathing = false
    @State private var swaying = false

    var body: some View {
        GeometryReader { geo in
            let temperature: String? = {
                guard let low = state.briefing.tempLow, let high = state.briefing.tempHigh else { return nil }
                return "\(low)° ~ \(high)°"
            }()

            ZStack(alignment: .topLeading) {
                RoomViewport(height: RoomCanvas.height, minCanvasWidth: RoomCanvas.minWidth) { layout in
                    roomScene(layout, temperature: temperature)
                }
            }
            .overlay(alignment: .topLeading) { statusChip.allowsHitTesting(false) }
            .frame(width: geo.size.width, height: RoomCanvas.height)
            .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 28, style: .continuous)
                    .strokeBorder(.white.opacity(model.isNight ? 0.10 : 0.55), lineWidth: 1.5)
            )
            .contentShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
        }
        .frame(height: RoomCanvas.height)
        .shadow(color: PetTheme.mid.opacity(model.isNight ? 0.28 : 0.16), radius: 26, y: 14)
        .onAppear {
            model.syncPartners(state.lineup.filter { $0 != state.selectedID })
            withAnimation(.easeInOut(duration: 2.6).repeatForever(autoreverses: true)) {
                breathing = true
            }
            withAnimation(.easeInOut(duration: 3.9).repeatForever(autoreverses: true)) {
                swaying = true
            }
            model.setWeather(state.briefing.weatherEmoji)
            if let event = todayTownEvent {
                model.comeHome(townLine: townLine(for: event))
            } else {
                model.comeHome()
            }
        }
        .onChange(of: state.lineup) { _, lineup in
            model.syncPartners(lineup.filter { $0 != state.selectedID })
        }
        .onChange(of: state.selectedID) { _, _ in
            model.syncPartners(state.lineup.filter { $0 != state.selectedID })
        }
        .onChange(of: state.briefing.weatherEmoji) { _, weather in
            model.setWeather(weather)
        }
    }

    /// 1180 宽的房间内容。屏幕只截取中间一屏，左右滑动看浴室、卧室、阳台、餐厨和玄关。
    /// 今天小镇里与她有关的一条事；没有就不说话
    private var todayTownEvent: TownEvent? {
        let today = TownSimEngine.dayKey(AppClock.now)
        return TownSimStore.load().events.last {
            $0.participants.contains(state.selectedID) && TownSimEngine.dayKey($0.date) == today
        }
    }

    private func townLine(for event: TownEvent) -> String {
        if event.text.contains("生日") {
            return "今天是我生日，晚上大家要来家里。"
        }
        switch event.kind {
        case .meet: return "今天在镇上碰见熟人，站着聊了一会儿。"
        case .life: return "今天出门走了走，镇上还是老样子。"
        case .shop: return "今天店里来了客人，我忙着招呼。"
        case .weather: return "今天镇上天气还不错。"
        case .milestone: return "今天镇上有点热闹。"
        }
    }

    private func roomScene(_ layout: RoomLayout, temperature: String?) -> some View {
        ZStack(alignment: .topLeading) {
            RoomBackdrop(
                layout: layout,
                isNight: model.isNight,
                weatherEmoji: state.briefing.weatherEmoji,
                temperature: temperature,
                plantWater: model.plantWater,
                doorPlate: AddressBook.address(of: state.selectedID)?.door ?? "302",
                doorOpen: model.doorOpen
            )
            .allowsHitTesting(false)

            bedTap(layout)
            plantTap(layout)
            bathroomTap(layout)
            windowTap(layout)
            balconyTap(layout)
            shelfTap(layout)
            clockTap(layout)
            sofaTap(layout)
            tvTap(layout)
            kitchenTap(layout)
            diningTap(layout)
            deskTap(layout)
            entryTap(layout)

            if let bowlX = model.bowlX {
                bowl(layout, at: bowlX)
            }
            if let ballX = model.ballX {
                ball(layout, at: ballX)
            }

            partners(layout)
            hero(layout)
            heroSpeechBubble(layout)
            partnerSpeechBubbles(layout)
            prop(layout)
            reaction(layout)

            // 门永远在房间最右侧；点门才是真正的“出门”
            RoomDoorHitArea(layout: layout) {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                model.goOut {
                    onOpenDoor()
                }
            }
        }
        .frame(width: layout.w, height: layout.h, alignment: .topLeading)
        .overlay {
            ZStack {
                if model.isEvening {
                    LinearGradient(
                        colors: [
                            Color(red: 1.0, green: 0.66, blue: 0.38).opacity(0.13),
                            Color(red: 0.62, green: 0.40, blue: 0.52).opacity(0.07)
                        ],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                    .allowsHitTesting(false)
                    .transition(.opacity)
                }
                if model.sleeping {
                    Color.black.opacity(model.isNight ? 0.26 : 0.15)
                        .allowsHitTesting(false)
                        .transition(.opacity)
                }
            }
        }
        .contentShape(Rectangle())
        .gesture(
            SpatialTapGesture(coordinateSpace: .local)
                .onEnded { value in
                    guard value.location.y > layout.floorY - 26 else { return }
                    let unit = (value.location.x - layout.margin) / layout.travel
                    onTapFloor(min(0.9, max(0.1, unit)))
                }
        )
    }

    // MARK: 道具

    /// 点小窝：回窝睡一觉（新房间的小窝是床）
    private func bedTap(_ l: RoomLayout) -> some View {
        let width = min(l.w * 0.37, 130)
        return Color.clear
            .frame(width: width * 0.86, height: 58)
            .contentShape(Rectangle())
            .onTapGesture { model.sleep(); onRoomMoment("小窝") }
            .position(x: l.w * 0.23, y: l.standY - 20)
    }

    /// 点绿植：浇水，浇满六次会开花
    private func plantTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 48, height: 62)
            .contentShape(Rectangle())
            .onTapGesture {
                model.waterPlant()
                if !model.sleeping { onRoomMoment("绿植") }
            }
            .position(x: l.w * 0.04, y: l.standY + 2)
    }

    /// 点洗漱台：走过去洗把脸
    private func bathroomTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 74, height: 94)
            .contentShape(Rectangle())
            .onTapGesture {
                model.washUp()
                onRoomMoment("洗漱台")
            }
            .position(x: l.w * 0.105, y: l.floorY - 80)
    }

    /// 点厨房：去灶台边弄点吃的
    private func kitchenTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 80, height: 78)
            .contentShape(Rectangle())
            .onTapGesture {
                model.cook()
                onRoomMoment("厨房")
            }
            .position(x: l.w * 0.845, y: l.floorY - 42)
    }

    /// 点窗户：走到窗边看今天的天气
    private func windowTap(_ l: RoomLayout) -> some View {
        let winW = min(l.w * 0.095, 108)
        let winH = min(l.floorY * 0.64, 138)
        let top = l.floorY - winH - 12
        return Color.clear
            .frame(width: winW * 0.94, height: winH * 0.94)
            .contentShape(Rectangle())
            .onTapGesture {
                let temp: String? = {
                    guard let low = state.briefing.tempLow, let high = state.briefing.tempHigh else { return nil }
                    return "\(low)° ~ \(high)°"
                }()
                model.lookOutside(weather: state.briefing.weatherEmoji, temperature: temp)
                onRoomMoment("窗户")
            }
            .position(x: l.w * 0.23, y: top + winH / 2)
    }

    /// 点阳台：走到玻璃前吹吹海风
    private func balconyTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: min(l.w * 0.16, 190), height: 190)
            .contentShape(Rectangle())
            .onTapGesture {
                model.balconyTime()
                onRoomMoment("阳台")
            }
            .position(x: l.w * 0.43, y: l.floorY - 100)
    }

    /// 点书架：她会走过去翻书
    private func shelfTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: min(l.w * 0.15, 54) + 10, height: 94)
            .contentShape(Rectangle())
            .onTapGesture { model.readBook(); onRoomMoment("书架") }
            .position(x: l.w * 0.62, y: l.floorY - 130)
    }

    /// 点挂钟：报时
    private func clockTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 44, height: 44)
            .contentShape(Rectangle())
            .onTapGesture { model.chime(); onRoomMoment("挂钟") }
            .position(x: l.w * 0.65, y: l.floorY - 250)
    }

    /// 点沙发：窝一会儿
    private func sofaTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 108, height: 72)
            .contentShape(Rectangle())
            .onTapGesture {
                model.sofaTime()
                onRoomMoment("沙发")
            }
            .position(x: l.w * 0.62, y: l.standY - 12)
    }

    /// 点电视：站到电视前看一会儿
    private func tvTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 46, height: 42)
            .contentShape(Rectangle())
            .onTapGesture {
                model.watchTV()
                onRoomMoment("电视")
            }
            .position(x: l.w * 0.82, y: l.floorY - 195)
    }

    /// 点餐桌：坐下来吃一点
    private func diningTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 118, height: 84)
            .contentShape(Rectangle())
            .onTapGesture {
                model.dine()
                onRoomMoment("餐桌")
            }
            .position(x: l.w * 0.755, y: l.standY - 4)
    }

    /// 点梳妆台：坐一会儿，写点东西
    private func deskTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 92, height: 76)
            .contentShape(Rectangle())
            .onTapGesture {
                model.sitAtDesk()
                onRoomMoment("梳妆台")
            }
            .position(x: l.w * 0.315, y: l.standY - 22)
    }

    /// 点玄关柜：整理一下包和鞋
    private func entryTap(_ l: RoomLayout) -> some View {
        Color.clear
            .frame(width: 56, height: 88)
            .contentShape(Rectangle())
            .onTapGesture {
                model.tidyEntry()
                onRoomMoment("玄关")
            }
            .position(x: l.w * 0.89, y: l.standY - 28)
    }

    private func bowl(_ l: RoomLayout, at unit: CGFloat) -> some View {
        ZStack {
            Ellipse()
                .fill(.black.opacity(model.isNight ? 0.28 : 0.12))
                .frame(width: 26, height: 7)
                .offset(y: 7)
                .blur(radius: 1.5)
            PetPropView(kind: .bowl, frame: 0, scale: 1.5)
        }
        .position(x: l.centerX(unit), y: l.standY - 10)
    }

    private func ball(_ l: RoomLayout, at unit: CGFloat) -> some View {
        ZStack {
            Ellipse()
                .fill(.black.opacity(model.isNight ? 0.28 : 0.12))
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
        .position(x: l.centerX(unit), y: l.standY - 4)
    }

    // MARK: 角色

    private func partners(_ l: RoomLayout) -> some View {
        let others = Array(state.lineup.filter { $0 != state.selectedID }.prefix(2))
        let height = l.petH * 0.42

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
                reaction: model.partnerSpeech[id] == nil ? model.partnerReaction[id] : nil
            )
            .contentShape(Rectangle())
            .onTapGesture { onTapPartner(id) }
            .position(
                x: l.centerX(px),
                y: l.standY - height / 2
            )
        }
    }

    private func hero(_ l: RoomLayout) -> some View {
        let mood = model.moodOverride ?? heroMood
        let asset = assetName(id: state.selectedID, mood: mood)
        // 不同姿势的立绘画布宽度不一样（挥手、困倦会宽很多）。统一按高度缩放，
        // 再给宽度留 1.35 倍余量，换姿势时人才不会突然缩一圈。
        let imageMaxW = l.petW * 1.35
        let imageMaxH = l.petH * 0.94
        let centerY = l.standY - imageMaxH / 2
        let heroImage = UIImage(named: asset)

        // 步伐幅度压小、节奏放慢，靠位移和起伏表达走路，不再切换走路贴图
        let stepBob: CGFloat = model.walking ? (model.stepPhase == 0 ? 0 : -3.0) : 0
        let stepSquash: CGFloat = model.walking ? (model.stepPhase == 0 ? 1.012 : 0.990) : 1
        let stepSway: CGFloat = model.walking ? (model.stepPhase == 0 ? -1.6 : 1.6) : 0
        let squash = model.stretch * stepSquash
        let breath: CGFloat = breathing ? 1.02 : 1.0
        let scaleY = squash * breath
        let scaleX = 1 / max(0.82, squash)
        let walkLean = model.walking
            ? Double(model.facing) * 0.8 + (model.stepPhase == 0 ? -0.7 : 0.7)
            : 0
        let idleSway: CGFloat = model.walking ? 0 : (swaying ? 1.1 : -1.1)
        let lean = walkLean + idleSway

        // 离地越高，贴地影越小越淡；另一层软影负责“阳光/灯光把影子拉出去”的方向感
        let liftRatio = min(1, model.lift / 110)
        let stepAir: CGFloat = model.walking && model.stepPhase == 1 ? 1 : 0
        let contactW = l.petW * (model.sleeping ? 0.94 : (model.walking ? 0.50 : 0.62)) * (1 - 0.28 * liftRatio) * (1 - 0.10 * stepAir)
        let contactH = 7 * (1 - 0.34 * liftRatio)
        let contactOpacity = Double(model.isNight ? 0.30 : 0.18) * Double(1 - 0.55 * liftRatio) * Double(1 - 0.18 * stepAir)
        let castW = l.petW * (model.sleeping ? 1.06 : 0.84) * (1 - 0.18 * liftRatio) * (1 - 0.05 * stepAir)
        let castH = 12 * (1 - 0.22 * liftRatio)
        let castOpacity = Double(model.isNight ? 0.20 : 0.085) * Double(1 - 0.4 * liftRatio)
        let castX = l.centerX(model.x) + (model.isNight ? -7 : 8)

        return ZStack {
            Ellipse()
                .fill(Color.black.opacity(castOpacity))
                .frame(width: castW, height: castH)
                .blur(radius: 5)
                .position(x: castX, y: l.standY + 6)
                .allowsHitTesting(false)

            Ellipse()
                .fill(Color.black.opacity(contactOpacity))
                .frame(width: contactW, height: contactH)
                .blur(radius: 1.4)
                .position(x: l.centerX(model.x), y: l.standY + 2)
                .allowsHitTesting(false)

            if model.walking {
                ForEach(0..<2, id: \.self) { side in
                    let active = model.stepPhase == side
                    Ellipse()
                        .fill(Color.white.opacity(model.isNight ? 0.18 : 0.42))
                        .frame(width: 7, height: 3.4)
                        .blur(radius: 2)
                        .scaleEffect(active ? 1.15 : 0.45, anchor: .center)
                        .opacity(active ? 0.7 : 0)
                        .position(
                            x: l.centerX(model.x) + CGFloat(model.facing) * CGFloat(side == 0 ? -1 : 1) * l.petW * 0.14,
                            y: l.standY - 1
                        )
                        .animation(.easeOut(duration: 0.3), value: model.stepPhase)
                        .allowsHitTesting(false)
                }
            }

            Group {
                if let heroImage {
                    GroundedSprite(
                        image: heroImage,
                        maxWidth: imageMaxW,
                        maxHeight: imageMaxH,
                        pixel: pixel
                    )
                } else {
                    Color.clear.frame(width: imageMaxW, height: imageMaxH)
                }
            }
            .scaleEffect(
                x: (model.facing >= 0 ? 1 : -1) * scaleX,
                y: scaleY,
                anchor: .bottom
            )
            .rotationEffect(.degrees(lean), anchor: .bottom)
            .offset(x: stepSway, y: -(model.lift + stepBob))
            .animation(.easeInOut(duration: 0.26), value: model.stepPhase)
            .animation(.easeInOut(duration: 0.2), value: model.sleeping)
            .contentShape(Rectangle())
            .onTapGesture {
                onTapHero()
            }
            .simultaneousGesture(
                LongPressGesture(minimumDuration: 0.45)
                    .onEnded { _ in onLongPressHero() }
            )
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

    /// 主位头顶的说话气泡。气泡位置按头高算，但左右夹在房间里，别被裁掉
    @ViewBuilder
    private func heroSpeechBubble(_ l: RoomLayout) -> some View {
        if let speech = model.speech {
            RoomSpeechBubble(text: speech, isNight: model.isNight)
                .position(
                    x: min(l.w - 78, max(78, l.centerX(model.x))),
                    y: l.standY - l.petH * 0.94 - 30 - model.lift
                )
                .transition(.scale(scale: 0.82, anchor: .bottom).combined(with: .opacity))
                .allowsHitTesting(false)
        }
    }

    /// 同伴头顶的气泡：分别夹在房间两侧，两个人同时说话也不会出画
    private func partnerSpeechBubbles(_ l: RoomLayout) -> some View {
        let others = Array(state.lineup.filter { $0 != state.selectedID }.prefix(2))
        let partnerH = l.petH * 0.42
        return ForEach(Array(others.enumerated()), id: \.element) { index, id in
            if let speech = model.partnerSpeech[id] {
                let px = model.partnerX[id] ?? (index == 0 ? 0.05 : 0.95)
                RoomSpeechBubble(text: speech, isNight: model.isNight, compact: true)
                    .position(
                        x: min(l.w - 66, max(66, l.centerX(px))),
                        y: l.standY - partnerH - 22
                    )
                    .transition(.scale(scale: 0.82, anchor: .bottom).combined(with: .opacity))
                    .allowsHitTesting(false)
            }
        }
    }

    private func prop(_ l: RoomLayout) -> some View {
        Group {
            if model.prop != .none {
                PetPropView(kind: model.prop, frame: 0, scale: 1.5)
                    .shadow(color: .black.opacity(0.22), radius: 2, y: 1)
                    .position(
                        x: l.centerX(model.x) + l.petW * 0.34,
                        y: l.standY - (model.sleeping ? l.petH * 0.30 : l.petH * 0.56) - model.lift
                    )
                    .allowsHitTesting(false)
                    .transition(.opacity)
            }
        }
    }

    private func reaction(_ l: RoomLayout) -> some View {
        Group {
            if let reaction = model.reaction, model.speech == nil {
                Text(reaction)
                    .font(.system(size: 15, weight: .semibold))
                    .padding(.horizontal, 11)
                    .padding(.vertical, 5)
                    .background(Capsule().fill(.white.opacity(0.94)))
                    .foregroundStyle(PetTheme.deep.opacity(0.8))
                    .position(
                        x: min(l.w - 34, max(34, l.centerX(model.x))),
                        y: l.standY - l.petH + 2 - model.lift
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
        Text("左右滑看房间 · 点门出门 · 点小窝/窗户/书架/绿植 · 挂钟报时")
            .font(.system(size: 8))
            .foregroundStyle(model.isNight ? Color.white.opacity(0.45) : PetTheme.deep.opacity(0.35))
            .padding(10)
    }

    // MARK: 素材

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

/// 伴舞角色：站着也有呼吸和轻微摇摆；脚底有接触影，名字牌落在她脚前的地板上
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

    private var maxWidth: CGFloat { height * 1.22 }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { context in
            let t = context.date.timeIntervalSinceReferenceDate + delay
            // 走动时迈步起伏，站着时只是轻轻呼吸，不会像滑冰一样飘
            let wave = sin(t * 7.2)
            let breatheWave = sin(t * 1.9)
            let air: CGFloat = moving ? CGFloat(abs(wave)) : 0
            let bob: CGFloat = moving ? -air * 2.4 : CGFloat(-abs(breatheWave)) * 0.9
            let tilt: Double = moving ? wave * 1.8 : sin(t * 0.9) * 1.0
            // 迈步时脚离地→身体拉长、影子缩小；落地→压回去，看起来才像踩在地上
            let bodyScaleY: CGFloat = moving ? 1 + 0.014 * air : 1 + 0.006 * CGFloat(abs(breatheWave))
            let swayX: CGFloat = moving ? CGFloat(wave) * 0.7 : 0
            let shadowShrink: CGFloat = 1 - 0.10 * air

            ZStack(alignment: .bottom) {
                Ellipse()
                    .fill(Color.black.opacity(isNight ? 0.22 : 0.10))
                    .frame(width: height * 0.78 * shadowShrink, height: 8 * shadowShrink)
                    .offset(x: isNight ? -4 : 5, y: 5)
                    .blur(radius: 3)
                    .allowsHitTesting(false)

                Ellipse()
                    .fill(Color.black.opacity(isNight ? 0.28 : 0.16))
                    .frame(width: height * 0.54 * shadowShrink, height: 5 * shadowShrink)
                    .offset(y: 2)
                    .blur(radius: 1.2)
                    .allowsHitTesting(false)

                Group {
                    if let image = UIImage(named: asset) {
                        GroundedSprite(
                            image: image,
                            maxWidth: maxWidth,
                            maxHeight: height,
                            pixel: pixel
                        )
                    } else {
                        Color.clear.frame(width: maxWidth, height: height)
                    }
                }
                .scaleEffect(x: facing >= 0 ? 1 : -1, y: bodyScaleY, anchor: .bottom)
                .rotationEffect(.degrees(tilt), anchor: .bottom)
                .offset(x: swayX, y: bob)

                Text(name)
                    .font(.system(size: 8, weight: .medium))
                    .foregroundStyle(isNight ? Color.white.opacity(0.72) : PetTheme.deep.opacity(0.58))
                    .padding(.horizontal, 6)
                    .padding(.vertical, 1.5)
                    .background(
                        Capsule().fill(isNight ? Color.black.opacity(0.34) : Color.white.opacity(0.72))
                    )
                    .offset(y: 18)
                    .allowsHitTesting(false)
            }
            .frame(width: maxWidth, height: height, alignment: .bottom)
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

/// 房间里的说话气泡：白纸卡片、下方一个小尖角，夜里换成深色纸
private struct RoomSpeechBubble: View {
    let text: String
    let isNight: Bool
    var compact: Bool = false

    private var paper: Color {
        isNight ? Color(red: 0.16, green: 0.17, blue: 0.24).opacity(0.97) : Color.white.opacity(0.97)
    }

    private var ink: Color {
        isNight ? Color.white.opacity(0.92) : PetTheme.deep.opacity(0.86)
    }

    var body: some View {
        Text(text)
            .font(.system(size: compact ? 10 : 10.5, weight: .medium))
            .foregroundStyle(ink)
            .multilineTextAlignment(.center)
            .lineSpacing(1)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: compact ? 112 : 138)
            .padding(.horizontal, 10)
            .padding(.top, 7)
            .padding(.bottom, 12)
            .background(
                SpeechBubbleShape()
                    .fill(paper)
                    .shadow(color: .black.opacity(isNight ? 0.28 : 0.13), radius: 5, y: 2)
            )
            .overlay(
                SpeechBubbleShape()
                    .stroke(Color.black.opacity(isNight ? 0.20 : 0.06), lineWidth: 0.8)
            )
            .animation(.spring(response: 0.26, dampingFraction: 0.78), value: text)
    }
}

private struct SpeechBubbleShape: Shape {
    var tailHeight: CGFloat = 6
    var tailWidth: CGFloat = 11

    func path(in rect: CGRect) -> Path {
        let radius: CGFloat = 10
        let bodyBottom = max(radius, rect.height - tailHeight)
        let mid = rect.midX
        var path = Path()

        path.move(to: CGPoint(x: radius, y: 0))
        path.addLine(to: CGPoint(x: rect.width - radius, y: 0))
        path.addQuadCurve(
            to: CGPoint(x: rect.width, y: radius),
            control: CGPoint(x: rect.width, y: 0)
        )
        path.addLine(to: CGPoint(x: rect.width, y: bodyBottom - radius))
        path.addQuadCurve(
            to: CGPoint(x: rect.width - radius, y: bodyBottom),
            control: CGPoint(x: rect.width, y: bodyBottom)
        )
        path.addLine(to: CGPoint(x: mid + tailWidth / 2, y: bodyBottom))
        path.addLine(to: CGPoint(x: mid, y: rect.height))
        path.addLine(to: CGPoint(x: mid - tailWidth / 2, y: bodyBottom))
        path.addLine(to: CGPoint(x: radius, y: bodyBottom))
        path.addQuadCurve(
            to: CGPoint(x: 0, y: bodyBottom - radius),
            control: CGPoint(x: 0, y: bodyBottom)
        )
        path.addLine(to: CGPoint(x: 0, y: radius))
        path.addQuadCurve(
            to: CGPoint(x: radius, y: 0),
            control: CGPoint(x: 0, y: 0)
        )
        path.closeSubpath()
        return path
    }
}

