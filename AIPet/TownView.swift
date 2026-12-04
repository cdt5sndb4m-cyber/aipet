import SwiftUI
import UIKit

// MARK: - 小镇行为模型

/// 单机版“海湾小镇”：几位 AI 娘住在这里，自己散步、看海、凑在一起聊天。
/// 真联机交友需要服务器和账号体系，这里先把“世界感”和“角色之间的社交”做出来。
@MainActor
final class TownModel: ObservableObject {
    struct Resident: Identifiable {
        let id: String
        var unit: CGFloat
        var facing: Int
        var moving = false
        var bubble: String? = nil
        var seed: Double
    }

    @Published var residents: [Resident] = []
    @Published var news = "海湾小镇的一天开始了"
    /// 是否让模型参与居民的“想法”（需要在设置里配好 OpenAI 兼容接口）
    @Published var aiEnabled = false
    @Published var isThinking = false

    private var names: [String: String] = [:]
    private var loop: Task<Void, Never>?
    private var aiLoop: Task<Void, Never>?
    private var aiFailures = 0
    private var weatherText = "晴"
    private(set) var modelNote = ""

    func start(ids: [String], names: [String: String]) {
        guard loop == nil else { return }
        self.names = names
        residents = ids.enumerated().map { index, id in
            let unit = ids.count > 1
                ? 0.08 + 0.84 * CGFloat(index) / CGFloat(ids.count - 1)
                : 0.5
            return Resident(id: id, unit: unit, facing: index % 2 == 0 ? 1 : -1, seed: Double(index) * 0.9)
        }
        loop = Task { @MainActor [weak self] in
            while !Task.isCancelled {
                let wait = UInt64(Double.random(in: 2.2...4.8) * 1_000_000_000)
                try? await Task.sleep(nanoseconds: wait)
                guard !Task.isCancelled else { return }
                await self?.step()
            }
        }
        if LLMConfigStore.shared.isReady {
            aiEnabled = true
            startAI()
        }
    }

    func stop() {
        loop?.cancel()
        loop = nil
        aiLoop?.cancel()
        aiLoop = nil
    }

    func updateWeather(_ text: String) {
        weatherText = text
    }

    func setAI(_ on: Bool) {
        aiEnabled = on && LLMConfigStore.shared.isReady
        aiFailures = 0
        if aiEnabled {
            startAI()
        } else {
            aiLoop?.cancel()
            aiLoop = nil
        }
    }

    func sayHi(_ id: String) {
        guard let index = residents.firstIndex(where: { $0.id == id }) else { return }
        withAnimation(.spring(response: 0.3, dampingFraction: 0.7)) {
            residents[index].bubble = "👋"
        }
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 1_600_000_000)
            guard let self, let idx = self.residents.firstIndex(where: { $0.id == id }) else { return }
            withAnimation(.easeOut(duration: 0.22)) { self.residents[idx].bubble = nil }
        }
    }

    // MARK: AI 想法

    private func startAI() {
        aiLoop?.cancel()
        aiLoop = Task { @MainActor [weak self] in
            // 进小镇先让本地行为跑一会儿，再开始想事情
            try? await Task.sleep(nanoseconds: 12_000_000_000)
            while !Task.isCancelled {
                guard let self, self.aiEnabled else { return }
                await self.thinkOnce()
                guard !Task.isCancelled else { return }
                let wait = UInt64(Double.random(in: 22...36) * 1_000_000_000)
                try? await Task.sleep(nanoseconds: wait)
            }
        }
    }

    private func thinkOnce() async {
        guard !isThinking, !residents.isEmpty else { return }
        guard let store = Optional(LLMConfigStore.shared), store.isReady else {
            aiEnabled = false
            return
        }

        let index = Int.random(in: 0..<residents.count)
        let resident = residents[index]
        let name = names[resident.id] ?? "居民"
        let profile = CharacterCatalog.profile(resident.id)
        let nearby = residents
            .filter { $0.id != resident.id && abs($0.unit - resident.unit) < 0.24 }
            .compactMap { names[$0.id] }

        let hour = Calendar.current.component(.hour, from: .now)
        let scene = nearby.isEmpty
            ? "你一个人站在木栈道上"
            : "你旁边有\(nearby.joined(separator: "、"))"

        let prompt = """
        你是《海湾小镇》的居民\(name)，\(profile?.subtitle ?? "住在海边的少女")。
        \(PersonaCatalog.persona(resident.id))

        现在是\(hour)点，天气\(weatherText)。\(scene)。
        按你的性格，想一句不超过 18 个字的自言自语或对旁边人的话，并选接下来要做的一件事：
        - walk：随便走走
        - sea：走到栏杆边看海
        - chat：找旁边的人说话
        - idle：原地发呆
        只输出一行 JSON，不要解释、不要代码块：{"line":"...","act":"walk"}
        """

        isThinking = true
        defer { isThinking = false }

        do {
            let text = try await LLMClient.shared.complete(
                turns: [
                    LLMTurn(role: "system", content: prompt),
                    LLMTurn(role: "user", content: "现在")
                ],
                settings: store.settings,
                apiKey: store.apiKey
            )
            aiFailures = 0
            let thought = parseThought(text)
            await apply(thought, at: index, name: name)
        } catch {
            aiFailures += 1
            if aiFailures >= 3 {
                aiEnabled = false
                news = "AI 思考暂时连不上，先切回本地行为"
            }
        }
    }

    private struct Thought {
        let line: String
        let act: String
    }

    private func parseThought(_ text: String) -> Thought {
        if let start = text.firstIndex(of: "{"), let end = text.lastIndex(of: "}") {
            let json = String(text[start...end])
            if let data = json.data(using: .utf8),
               let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
               let line = object["line"] as? String, !line.isEmpty {
                let act = (object["act"] as? String) ?? "idle"
                return Thought(line: String(line.prefix(30)), act: act)
            }
        }
        let cleaned = text
            .replacingOccurrences(of: "```json", with: "")
            .replacingOccurrences(of: "```", with: "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        return Thought(line: String(cleaned.prefix(30)), act: "idle")
    }

    private func apply(_ thought: Thought, at index: Int, name: String) async {
        guard residents.indices.contains(index) else { return }
        withAnimation(.spring(response: 0.3, dampingFraction: 0.72)) {
            residents[index].bubble = thought.line
        }
        news = "\(name)：\(thought.line)"

        switch thought.act {
        case "sea":
            move(index, to: 0.5)
            try? await Task.sleep(nanoseconds: 2_600_000_000)
        case "chat":
            if let buddy = residents.enumerated().first(where: {
                $0.offset != index && abs($0.element.unit - residents[index].unit) < 0.24
            }) {
                move(index, to: buddy.element.unit)
                try? await Task.sleep(nanoseconds: 2_600_000_000)
                guard residents.indices.contains(index), residents.indices.contains(buddy.offset) else { return }
                residents[buddy.offset].facing = residents[index].unit >= residents[buddy.offset].unit ? 1 : -1
                withAnimation(.spring(response: 0.3, dampingFraction: 0.72)) {
                    residents[buddy.offset].bubble = "💬"
                }
                try? await Task.sleep(nanoseconds: 3_200_000_000)
                if residents.indices.contains(buddy.offset) {
                    withAnimation(.easeOut(duration: 0.25)) { residents[buddy.offset].bubble = nil }
                }
            }
        case "walk":
            move(index, to: CGFloat.random(in: 0.08...0.92))
            try? await Task.sleep(nanoseconds: 2_600_000_000)
        default:
            try? await Task.sleep(nanoseconds: 4_000_000_000)
        }

        guard residents.indices.contains(index) else { return }
        try? await Task.sleep(nanoseconds: 1_800_000_000)
        if residents.indices.contains(index), residents[index].bubble == thought.line {
            withAnimation(.easeOut(duration: 0.3)) { residents[index].bubble = nil }
        }
    }

    private func move(_ index: Int, to target: CGFloat) {
        guard residents.indices.contains(index) else { return }
        residents[index].moving = true
        residents[index].facing = target >= residents[index].unit ? 1 : -1
        residents[index].unit = min(0.95, max(0.05, target))
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 2_600_000_000)
            guard let self, self.residents.indices.contains(index) else { return }
            self.residents[index].moving = false
        }
    }

    private func step() async {
        guard !residents.isEmpty else { return }
        let index = Int.random(in: 0..<residents.count)

        // 附近有人就凑过去聊两句
        if Int.random(in: 0..<10) < 3 {
            let near = residents.enumerated()
                .filter { $0.offset != index && abs($0.element.unit - residents[index].unit) < 0.22 }
                .map { $0.offset }
            if let buddy = near.randomElement() {
                await chat(index, buddy)
                return
            }
        }

        // 偶尔站在原地看海、发呆
        if Int.random(in: 0..<10) < 2 {
            let symbol = ["💭", "✨", "🌊", "🐟", "☕️"].randomElement()
            withAnimation(.easeInOut(duration: 0.25)) { residents[index].bubble = symbol }
            try? await Task.sleep(nanoseconds: 1_900_000_000)
            guard residents.indices.contains(index) else { return }
            withAnimation(.easeOut(duration: 0.25)) { residents[index].bubble = nil }
            return
        }

        let target = CGFloat.random(in: 0.05...0.95)
        guard abs(target - residents[index].unit) > 0.03 else { return }
        residents[index].facing = target > residents[index].unit ? 1 : -1
        residents[index].moving = true
        residents[index].unit = target
        try? await Task.sleep(nanoseconds: 2_600_000_000)
        guard residents.indices.contains(index) else { return }
        residents[index].moving = false

        // 停下来的位置如果挨着别人，就顺势打个招呼
        if let buddy = residents.enumerated().first(where: {
            $0.offset != index && abs($0.element.unit - residents[index].unit) < 0.07
        }) {
            await chat(index, buddy.offset, move: false)
        }
    }

    private func chat(_ a: Int, _ b: Int, move: Bool = true) async {
        guard residents.indices.contains(a), residents.indices.contains(b), a != b else { return }

        if move {
            let target = residents[b].unit
            residents[a].facing = target > residents[a].unit ? 1 : -1
            residents[a].moving = true
            residents[a].unit = target
            try? await Task.sleep(nanoseconds: 2_300_000_000)
            guard residents.indices.contains(a), residents.indices.contains(b) else { return }
            residents[a].moving = false
        }

        residents[a].facing = residents[b].unit >= residents[a].unit ? 1 : -1
        residents[b].facing = residents[a].unit >= residents[b].unit ? 1 : -1
        let symbol = Bool.random() ? "💬" : "❤️"
        withAnimation(.spring(response: 0.3, dampingFraction: 0.72)) {
            residents[a].bubble = symbol
            residents[b].bubble = symbol
        }
        news = chatLine(a, b)

        try? await Task.sleep(nanoseconds: 2_400_000_000)
        for idx in [a, b] where residents.indices.contains(idx) {
            withAnimation(.easeOut(duration: 0.25)) { residents[idx].bubble = nil }
        }
    }

    private func chatLine(_ a: Int, _ b: Int) -> String {
        let first = names[residents[a].id] ?? "有人"
        let second = names[residents[b].id] ?? "邻居"
        let place = ["码头边", "灯塔下", "长椅上", "自动贩卖机旁", "木栈道上"].randomElement() ?? "码头边"
        let topic = ["聊了会儿今天的海风", "分享了一包小鱼干", "讨论哪家咖啡好喝", "一起看了会儿海", "交换了最近的近况"]
            .randomElement() ?? "聊了会儿天"
        return "\(first)和\(second)在\(place)\(topic)"
    }
}

// MARK: - 小镇画面

struct TownView: View {
    let state: PetState
    let care: CareProgress
    let pixel: Bool
    var onSelect: (String) -> Void
    var onClose: () -> Void

    @StateObject private var town = TownModel()
    @State private var selected: String?
    @State private var toast: String?
    @State private var showModelSettings = false

    private let sceneWidth: CGFloat = 1180

    private var residentIDs: [String] {
        CharacterCatalog.all.filter { !$0.locked }.map(\.id)
    }

    private var isNight: Bool {
        let hour = Calendar.current.component(.hour, from: .now)
        return hour >= 19 || hour < 6
    }

    private var temperature: String? {
        guard let low = state.briefing.tempLow, let high = state.briefing.tempHigh else { return nil }
        return "\(low)° ~ \(high)°"
    }

    var body: some View {
        ZStack(alignment: .top) {
            Color(red: 0.91, green: 0.95, blue: 0.98).ignoresSafeArea()

            GeometryReader { geo in
                let width = max(sceneWidth, geo.size.width)
                ScrollView(.horizontal, showsIndicators: false) {
                    scene(size: CGSize(width: width, height: geo.size.height))
                }
                .scrollBounceBehavior(.basedOnSize)
            }
            .ignoresSafeArea(edges: .bottom)

            header

            VStack(spacing: 10) {
                Spacer()
                ticker
                if let id = selected {
                    card(for: id)
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
            .padding(.bottom, 8)

            if let toast {
                Text(toast)
                    .font(.footnote.weight(.medium))
                    .padding(.horizontal, 14)
                    .padding(.vertical, 9)
                    .background(Capsule().fill(PetTheme.deep.opacity(0.85)))
                    .foregroundStyle(.white)
                    .padding(.bottom, selected == nil ? 74 : 250)
                    .frame(maxHeight: .infinity, alignment: .bottom)
                    .transition(.opacity)
            }
        }
        .onAppear {
            let weather = [state.briefing.weatherEmoji, temperature].compactMap { $0 }.joined(separator: " ")
            town.updateWeather(weather.isEmpty ? "晴" : weather)
            var names: [String: String] = [:]
            for id in residentIDs { names[id] = state.name(of: id) }
            town.start(ids: residentIDs, names: names)
        }
        .onDisappear { town.stop() }
        .sheet(isPresented: $showModelSettings) { ModelSettingsView() }
    }

    // MARK: 顶栏

    private var header: some View {
        HStack(spacing: 10) {
            Button(action: onClose) {
                Image(systemName: "chevron.left")
                    .font(.system(size: 15, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.75))
                    .frame(width: 34, height: 34)
                    .background(Circle().fill(.white.opacity(0.82)))
            }
            .buttonStyle(.plain)

            VStack(alignment: .leading, spacing: 2) {
                Text("海湾小镇")
                    .font(.headline.bold())
                    .foregroundStyle(PetTheme.deep)
                Text("\(residentIDs.count) 位居民 · 单机小镇 · \(town.aiEnabled ? "AI 在场" : "本地行为")")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
            }

            Spacer()

            Button {
                if LLMConfigStore.shared.isReady {
                    town.setAI(!town.aiEnabled)
                    flash(town.aiEnabled ? "居民开始自己动脑子了" : "切回本地行为")
                } else {
                    showModelSettings = true
                }
            } label: {
                HStack(spacing: 3) {
                    Image(systemName: "brain.head.profile")
                        .font(.system(size: 10, weight: .semibold))
                    Text(town.aiEnabled ? "AI 居民" : "本地")
                        .font(.system(size: 10, weight: .medium))
                }
                .foregroundStyle(town.aiEnabled ? PetTheme.mid : PetTheme.deep.opacity(0.4))
                .padding(.horizontal, 8)
                .padding(.vertical, 5)
                .background(Capsule().fill(.white.opacity(town.aiEnabled ? 0.9 : 0.6)))
            }
            .buttonStyle(.plain)

            HStack(spacing: 4) {
                Text(state.briefing.weatherEmoji ?? (isNight ? "🌙" : "🌤"))
                if let temperature {
                    Text(temperature)
                        .font(.system(size: 10, weight: .medium))
                }
            }
            .foregroundStyle(PetTheme.deep.opacity(0.62))
            .padding(.horizontal, 9)
            .padding(.vertical, 5)
            .background(Capsule().fill(.white.opacity(0.72)))
        }
        .padding(.horizontal, 14)
        .padding(.top, 8)
    }

    // MARK: 底部动态

    private var ticker: some View {
        HStack(spacing: 7) {
            if town.isThinking {
                ProgressView().controlSize(.mini)
                Text("居民正在想事情…")
                    .font(.system(size: 11, weight: .medium))
                    .lineLimit(1)
            } else {
                Image(systemName: "sparkles")
                    .font(.system(size: 10, weight: .semibold))
                Text(town.news)
                    .font(.system(size: 11, weight: .medium))
                    .lineLimit(1)
            }
        }
        .foregroundStyle(PetTheme.deep.opacity(0.7))
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(Capsule().fill(.white.opacity(0.82)))
        .padding(.horizontal, 16)
    }

    // MARK: 居民卡

    private func card(for id: String) -> some View {
        let profile = CharacterCatalog.profile(id)
        let data = state.state(id)
        let name = state.name(of: id)

        return VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                if let profile {
                    Image(profile.asset(for: .happy, skin: state.skins[id]))
                        .resizable()
                        .scaledToFit()
                        .frame(height: 54)
                        .frame(width: 48)
                }
                VStack(alignment: .leading, spacing: 3) {
                    Text(name)
                        .font(.subheadline.bold())
                        .foregroundStyle(PetTheme.deep)
                    Text("Lv.\(data.level) · \(CareCatalog.title(for: data.affection)) · 亲密 \(data.affection)")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                }
                Spacer()
                Button {
                    withAnimation(.spring(response: 0.3, dampingFraction: 0.85)) { selected = nil }
                } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                        .frame(width: 28, height: 28)
                        .background(Circle().fill(.white.opacity(0.7)))
                }
                .buttonStyle(.plain)
            }

            if let profile {
                Text(profile.line(for: .happy, owner: state.ownerName))
                    .font(.system(size: 12))
                    .foregroundStyle(PetTheme.deep.opacity(0.75))
                    .lineLimit(2)
            }

            HStack(spacing: 10) {
                Button {
                    town.sayHi(id)
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    flash("跟她打了个招呼")
                } label: {
                    Label("打个招呼", systemImage: "hand.wave.fill")
                        .font(.system(size: 12, weight: .semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 9)
                        .background(Capsule().fill(.white.opacity(0.85)))
                        .foregroundStyle(PetTheme.mid)
                }
                .buttonStyle(.plain)

                Button {
                    UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                    onSelect(id)
                } label: {
                    Label("去她家", systemImage: "house.fill")
                        .font(.system(size: 12, weight: .semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 9)
                        .background(Capsule().fill(PetTheme.mid))
                        .foregroundStyle(.white)
                }
                .buttonStyle(.plain)
            }
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 24, style: .continuous)
                .fill(.regularMaterial)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 24, style: .continuous)
                .strokeBorder(.white.opacity(0.5), lineWidth: 1)
        )
        .padding(.horizontal, 16)
    }

    private func flash(_ text: String) {
        withAnimation(.easeOut(duration: 0.18)) { toast = text }
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 1_400_000_000)
            withAnimation(.easeIn(duration: 0.25)) { toast = nil }
        }
    }

    // MARK: 大场景

    private func scene(size: CGSize) -> some View {
        let horizon = size.height * 0.40
        let boardTop = size.height * 0.66
        let walkY = size.height * 0.84
        let figureH: CGFloat = 96

        return ZStack(alignment: .topLeading) {
            LinearGradient(
                colors: isNight
                    ? [Color(red: 0.10, green: 0.14, blue: 0.28), Color(red: 0.28, green: 0.34, blue: 0.50)]
                    : [Color(red: 0.66, green: 0.84, blue: 0.94), Color(red: 0.90, green: 0.96, blue: 0.99)],
                startPoint: .top,
                endPoint: .bottom
            )
            .frame(width: size.width, height: boardTop)

            sun(size: size, horizon: horizon)
            clouds(size: size, horizon: horizon)
            sea(size: size, horizon: horizon, boardTop: boardTop)
            skyline(size: size, horizon: horizon)
            boardwalk(size: size, boardTop: boardTop)
            lighthouse(size: size, boardTop: boardTop)
            houses(size: size, boardTop: boardTop)
            trees(size: size, boardTop: boardTop)
            lamps(size: size, boardTop: boardTop)

            ForEach(town.residents) { resident in
                let x = 90 + resident.unit * (size.width - 180)
                TownFigure(
                    asset: assetName(id: resident.id, mood: .idle),
                    name: state.name(of: resident.id),
                    height: figureH,
                    pixel: pixel,
                    resident: resident
                )
                .onTapGesture {
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    withAnimation(.spring(response: 0.32, dampingFraction: 0.85)) {
                        selected = resident.id
                    }
                }
                .position(x: x, y: walkY - figureH / 2)
                .animation(.easeInOut(duration: 2.6), value: resident.unit)
            }
        }
        .frame(width: size.width, height: size.height)
        .clipped()
    }

    private func assetName(id: String, mood: PetMood) -> String {
        let skin = state.skins[id]
        if pixel {
            return CharacterCatalog.profile(id)?.pixelBodyName(skin: skin) ?? "\(id)_px"
        }
        return CharacterCatalog.profile(id)?.asset(for: mood, skin: skin) ?? "\(id)_idle"
    }

    // MARK: 场景零件

    private func sun(size: CGSize, horizon: CGFloat) -> some View {
        Circle()
            .fill(isNight ? Color(red: 0.93, green: 0.94, blue: 0.86) : Color(red: 1.0, green: 0.90, blue: 0.62))
            .frame(width: isNight ? 44 : 64)
            .shadow(color: (isNight ? Color.white : Color.yellow).opacity(0.45), radius: 24)
            .position(x: size.width * 0.78, y: horizon * 0.34)
    }

    private func clouds(size: CGSize, horizon: CGFloat) -> some View {
        ZStack {
            ForEach(0..<4, id: \.self) { index in
                let widths: [CGFloat] = [120, 90, 150, 70]
                Capsule()
                    .fill(.white.opacity(isNight ? 0.10 : 0.55))
                    .frame(width: widths[index], height: 18)
                    .position(
                        x: size.width * (0.12 + CGFloat(index) * 0.22),
                        y: horizon * (0.18 + CGFloat(index % 3) * 0.18)
                    )
            }
        }
    }

    private func sea(size: CGSize, horizon: CGFloat, boardTop: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            LinearGradient(
                colors: isNight
                    ? [Color(red: 0.10, green: 0.22, blue: 0.34), Color(red: 0.16, green: 0.32, blue: 0.42)]
                    : [Color(red: 0.30, green: 0.62, blue: 0.72), Color(red: 0.55, green: 0.80, blue: 0.83)],
                startPoint: .top,
                endPoint: .bottom
            )

            TimelineView(.animation(minimumInterval: 1.0 / 12.0)) { context in
                let t = context.date.timeIntervalSinceReferenceDate
                Canvas { canvas, canvasSize in
                    for row in 0..<6 {
                        let y = canvasSize.height * (0.12 + CGFloat(row) * 0.15)
                        let phase = CGFloat(sin(t * 0.5 + Double(row) * 0.8)) * 16
                        let step: CGFloat = 74
                        var x = -40 + phase
                        while x < canvasSize.width {
                            canvas.fill(
                                Path(roundedRect: CGRect(x: x, y: y, width: 42, height: 2.6), cornerRadius: 1.3),
                                with: .color(.white.opacity(row % 2 == 0 ? 0.22 : 0.12))
                            )
                            x += step
                        }
                    }
                }
            }
        }
        .frame(width: size.width, height: boardTop - horizon)
        .offset(y: horizon)
    }

    private func skyline(size: CGSize, horizon: CGFloat) -> some View {
        ZStack(alignment: .bottom) {
            ForEach(0..<9, id: \.self) { index in
                let heights: [CGFloat] = [26, 42, 30, 54, 34, 62, 28, 46, 24]
                RoundedRectangle(cornerRadius: 2)
                    .fill(Color(red: 0.36, green: 0.48, blue: 0.58).opacity(isNight ? 0.55 : 0.28))
                    .frame(width: 34, height: heights[index])
                    .offset(x: CGFloat(index) * 44 - 120)
            }
        }
        .frame(width: size.width, height: 70, alignment: .bottomLeading)
        .offset(y: horizon - 70)
    }

    private func boardwalk(size: CGSize, boardTop: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            LinearGradient(
                colors: isNight
                    ? [Color(red: 0.50, green: 0.40, blue: 0.32), Color(red: 0.38, green: 0.30, blue: 0.25)]
                    : [Color(red: 0.86, green: 0.74, blue: 0.58), Color(red: 0.74, green: 0.61, blue: 0.46)],
                startPoint: .top,
                endPoint: .bottom
            )

            // 木栈道的板缝
            HStack(spacing: 46) {
                ForEach(0..<Int(size.width / 46) + 2, id: \.self) { _ in
                    Rectangle()
                        .fill(Color.white.opacity(0.10))
                        .frame(width: 1)
                }
            }

            Rectangle()
                .fill(Color.black.opacity(0.10))
                .frame(height: 2)
        }
        .frame(width: size.width, height: size.height - boardTop)
        .offset(y: boardTop)
    }

    private func lighthouse(size: CGSize, boardTop: CGFloat) -> some View {
        let x: CGFloat = 150
        return ZStack(alignment: .bottom) {
            // 塔身
            TownLighthouseTower()
                .fill(
                    LinearGradient(
                        colors: [Color(red: 0.96, green: 0.95, blue: 0.92), Color(red: 0.82, green: 0.80, blue: 0.78)],
                        startPoint: .leading,
                        endPoint: .trailing
                    )
                )
                .frame(width: 54, height: 150)

            // 红白条纹
            VStack(spacing: 16) {
                Capsule().fill(Color(red: 0.85, green: 0.36, blue: 0.35)).frame(width: 46, height: 12)
                Capsule().fill(Color(red: 0.85, green: 0.36, blue: 0.35)).frame(width: 38, height: 12)
            }
            .offset(y: -22)

            // 灯室
            RoundedRectangle(cornerRadius: 4)
                .fill(Color(red: 0.30, green: 0.40, blue: 0.50))
                .frame(width: 34, height: 24)
                .offset(y: -150)

            Circle()
                .fill(Color(red: 1.0, green: 0.88, blue: 0.55))
                .frame(width: 12)
                .offset(y: -162)
                .shadow(color: Color(red: 1.0, green: 0.86, blue: 0.5).opacity(isNight ? 0.95 : 0.4), radius: isNight ? 22 : 8)

            // 屋顶
            Triangle()
                .fill(Color(red: 0.80, green: 0.38, blue: 0.36))
                .frame(width: 42, height: 18)
                .offset(y: -172)
        }
        .position(x: x, y: boardTop - 75)
    }

    private func houses(size: CGSize, boardTop: CGFloat) -> some View {
        ZStack {
            ForEach(houseLots(size: size, boardTop: boardTop), id: \.id) { lot in
                TownHouse(
                    width: lot.width,
                    height: lot.height,
                    roof: lot.roof,
                    wall: lot.wall,
                    night: isNight
                )
                .position(x: lot.x, y: lot.y)
                .onTapGesture {
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    withAnimation(.spring(response: 0.32, dampingFraction: 0.85)) {
                        selected = lot.id
                    }
                }

                Text(state.name(of: lot.id))
                    .font(.system(size: 9, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.85))
                    .padding(.horizontal, 7)
                    .padding(.vertical, 3)
                    .background(
                        Capsule()
                            .fill(.white.opacity(0.9))
                            .overlay(Capsule().strokeBorder(PetTheme.deep.opacity(0.08), lineWidth: 1))
                    )
                    .position(x: lot.x, y: lot.y - lot.height / 2 - 12)
            }
        }
    }

    private struct HouseLot {
        let id: String
        let x: CGFloat
        let y: CGFloat
        let width: CGFloat
        let height: CGFloat
        let roof: Color
        let wall: Color
    }

    /// 九位居民各一栋小房子，沿街排开，门口挂名字。
    private func houseLots(size: CGSize, boardTop: CGFloat) -> [HouseLot] {
        let ids = residentIDs
        guard !ids.isEmpty else { return [] }

        let startX: CGFloat = 262
        let endX: CGFloat = max(startX + 100, size.width - 110)
        let step = ids.count > 1 ? (endX - startX) / CGFloat(ids.count - 1) : 0

        let roofs: [Color] = [
            Color(red: 0.70, green: 0.42, blue: 0.36),
            Color(red: 0.42, green: 0.52, blue: 0.62),
            Color(red: 0.55, green: 0.45, blue: 0.62),
            Color(red: 0.38, green: 0.55, blue: 0.48)
        ]
        let walls: [Color] = [
            Color(red: 0.94, green: 0.90, blue: 0.82),
            Color(red: 0.90, green: 0.92, blue: 0.88),
            Color(red: 0.95, green: 0.88, blue: 0.86)
        ]

        return ids.enumerated().map { index, id in
            let tall = index % 2 == 0
            return HouseLot(
                id: id,
                x: startX + step * CGFloat(index),
                y: boardTop - (tall ? 100 : 88),
                width: 92,
                height: tall ? 92 : 74,
                roof: roofs[index % roofs.count],
                wall: walls[index % walls.count]
            )
        }
    }

    private func trees(size: CGSize, boardTop: CGFloat) -> some View {
        ZStack {
            TownTree(height: 90)
                .position(x: 250, y: boardTop - 45)
            TownTree(height: 64)
                .position(x: size.width - 360, y: boardTop - 32)
            TownTree(height: 76)
                .position(x: size.width - 60, y: boardTop - 38)
        }
    }

    private func lamps(size: CGSize, boardTop: CGFloat) -> some View {
        ZStack {
            ForEach(0..<6, id: \.self) { index in
                TownLamp(night: isNight)
                    .position(x: 120 + CGFloat(index) * (size.width - 240) / 5, y: boardTop - 48)
            }
        }
    }
}

// MARK: - 居民立绘

private struct TownFigure: View {
    let asset: String
    let name: String
    let height: CGFloat
    let pixel: Bool
    let resident: TownModel.Resident

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { context in
            let t = context.date.timeIntervalSinceReferenceDate + resident.seed
            let wave = sin(t * 5.4)
            let bob: CGFloat = resident.moving ? CGFloat(-abs(wave)) * 2.2 : CGFloat(-abs(sin(t * 1.6))) * 0.7
            let tilt: Double = resident.moving ? wave * 1.4 : sin(t * 0.8) * 0.9

            ZStack(alignment: .bottom) {
                Ellipse()
                    .fill(Color.black.opacity(0.16))
                    .frame(width: height * 0.52, height: 6)
                    .blur(radius: 2)
                    .offset(y: 2)

                // 只翻转立绘，名字和气泡保持正向
                Group {
                    if let image = UIImage(named: asset) {
                        Image(uiImage: image)
                            .resizable()
                            .interpolation(pixel ? .none : .high)
                            .scaledToFit()
                            .frame(height: height)
                    } else {
                        Circle()
                            .fill(PetTheme.mid.opacity(0.25))
                            .frame(width: height * 0.4)
                    }
                }
                .scaleEffect(x: resident.facing >= 0 ? 1 : -1, y: 1, anchor: .bottom)
                .rotationEffect(.degrees(tilt), anchor: .bottom)
                .offset(y: bob)

                Text(name)
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.62))
                    .padding(.horizontal, 6)
                    .padding(.vertical, 1.5)
                    .background(Capsule().fill(.white.opacity(0.75)))
                    .offset(y: 14)
                    .allowsHitTesting(false)
            }
            .frame(width: height * 1.3, height: height, alignment: .bottom)
            .overlay(alignment: .top) {
                if let bubble = resident.bubble {
                    Text(bubble)
                        .font(.system(size: 10, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.85))
                        .multilineTextAlignment(.center)
                        .lineLimit(3)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, 7)
                        .padding(.vertical, 4)
                        .frame(maxWidth: 132)
                        .background(
                            RoundedRectangle(cornerRadius: 9, style: .continuous)
                                .fill(.white.opacity(0.95))
                        )
                        .shadow(color: .black.opacity(0.10), radius: 3, y: 1)
                        .offset(y: -8)
                        .transition(.scale.combined(with: .opacity))
                        .allowsHitTesting(false)
                }
            }
            .animation(.spring(response: 0.28, dampingFraction: 0.7), value: resident.bubble)
        }
    }
}

// MARK: - 小房子 / 树 / 路灯 / 灯塔

private struct TownHouse: View {
    let width: CGFloat
    let height: CGFloat
    let roof: Color
    let wall: Color
    let night: Bool

    var body: some View {
        ZStack(alignment: .bottom) {
            RoundedRectangle(cornerRadius: 6)
                .fill(wall)
                .frame(width: width, height: height)

            Triangle()
                .fill(roof)
                .frame(width: width + 22, height: 44)
                .offset(y: -height / 2 - 20)

            HStack(spacing: width * 0.16) {
                window
                window
            }
            .offset(y: -height * 0.18)

            RoundedRectangle(cornerRadius: 2)
                .fill(Color(red: 0.48, green: 0.36, blue: 0.30))
                .frame(width: 20, height: 34)
                .offset(y: height / 2 - 17)
        }
        .frame(width: width + 24, height: height + 44)
    }

    private var window: some View {
        RoundedRectangle(cornerRadius: 3)
            .fill(night ? Color(red: 1.0, green: 0.84, blue: 0.52).opacity(0.92) : Color(red: 0.62, green: 0.78, blue: 0.88))
            .frame(width: width * 0.20, height: width * 0.14)
            .overlay(
                Rectangle()
                    .fill(.white.opacity(0.5))
                    .frame(width: 1)
            )
            .shadow(color: night ? Color.orange.opacity(0.5) : .clear, radius: 8)
    }
}

private struct TownTree: View {
    let height: CGFloat

    var body: some View {
        ZStack(alignment: .bottom) {
            RoundedRectangle(cornerRadius: 2)
                .fill(Color(red: 0.45, green: 0.33, blue: 0.26))
                .frame(width: height * 0.10, height: height * 0.38)

            Circle()
                .fill(Color(red: 0.40, green: 0.62, blue: 0.44))
                .frame(width: height * 0.62, height: height * 0.62)
                .offset(y: -height * 0.22)

            Circle()
                .fill(Color(red: 0.46, green: 0.68, blue: 0.48))
                .frame(width: height * 0.46, height: height * 0.46)
                .offset(x: -height * 0.18, y: -height * 0.38)

            Circle()
                .fill(Color(red: 0.36, green: 0.58, blue: 0.42))
                .frame(width: height * 0.42, height: height * 0.42)
                .offset(x: height * 0.16, y: -height * 0.36)
        }
        .frame(width: height * 0.7, height: height)
    }
}

private struct TownLamp: View {
    let night: Bool

    var body: some View {
        ZStack(alignment: .bottom) {
            Rectangle()
                .fill(Color(red: 0.28, green: 0.28, blue: 0.30))
                .frame(width: 3, height: 52)

            Circle()
                .fill(Color(red: 1.0, green: 0.90, blue: 0.62))
                .frame(width: 11)
                .offset(y: -54)
                .shadow(color: Color.orange.opacity(night ? 0.8 : 0.25), radius: night ? 14 : 4)

            Capsule()
                .fill(Color(red: 0.28, green: 0.28, blue: 0.30))
                .frame(width: 15, height: 4)
                .offset(y: -60)
        }
        .frame(width: 16, height: 64)
    }
}

private struct TownLighthouseTower: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        let topInset = rect.width * 0.16
        let bottomInset = rect.width * 0.02
        path.move(to: CGPoint(x: rect.minX + topInset, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX - topInset, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX - bottomInset, y: rect.maxY))
        path.addLine(to: CGPoint(x: rect.minX + bottomInset, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}

private struct Triangle: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.midX, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}
