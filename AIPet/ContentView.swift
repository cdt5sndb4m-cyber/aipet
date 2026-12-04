import SwiftUI
import UIKit
import ActivityKit
import WidgetKit

struct ContentView: View {
    @State private var state = PetStore.load()
    @State private var activity: Activity<PetActivityAttributes>?
    @State private var toast: String?
    @State private var showEditor = false
    @State private var draftName = ""
    @State private var draftOwner = ""

    @State private var reaction: String?
    @State private var petScale: CGFloat = 1
    @State private var dragOffset: CGSize = .zero
    @State private var isBriefing = false
    @StateObject private var shaker = ShakeDetector()
    @ObservedObject private var voice = PetVoiceSpeaker.shared
    @State private var tempMood: PetMood?
    @State private var tapTimes: [Date] = []
    @State private var showSplash = true
    @AppStorage("pet.soundOn") private var soundOn = true

    /// 当前该播哪套动作
    private var heroAction: String {
        switch heroMood {
        case .eating: return "eat"
        case .sleeping, .sleepy: return "sleep"
        case .happy: return "wave"
        default: return "idle"
        }
    }

    private var heroMood: PetMood {
        if let tempMood { return tempMood }
        return state.mood(state.selectedID)
    }

    var body: some View {
        ZStack {
            PetTheme.background.ignoresSafeArea()

            ScrollView(showsIndicators: false) {
                VStack(spacing: 16) {
                    header
                    groupAvatars
                    bubble
                    briefingCard
                    crewPicker
                    statsCard
                    actions
                }
                .padding(.horizontal, 20)
                .padding(.top, 8)
                .padding(.bottom, 28)
            }

            if let toast {
                VStack {
                    Spacer()
                    Text(toast)
                        .font(.footnote.weight(.medium))
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(Capsule().fill(PetTheme.deep.opacity(0.85)))
                        .foregroundStyle(.white)
                        .padding(.bottom, 40)
                        .transition(.opacity)
                }
            }
        }
        .task {
            await bootstrap()
            if !state.briefing.isFresh {
                // 打开 App 先安静取数，等用户点刷新或换模式再念
                await refreshBriefing(speak: false)
            }
        }
        .task {
            // 没人理的时候自己发呆、冒点小符号
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 40_000_000_000)
                guard reaction == nil else { continue }
                let idleMarks = ["……", "♪", "？", "☁️"]
                withAnimation(.spring(response: 0.4, dampingFraction: 0.7)) {
                    reaction = idleMarks.randomElement()
                }
                try? await Task.sleep(nanoseconds: 2_200_000_000)
                withAnimation { reaction = nil }
            }
        }
        .sheet(isPresented: $showEditor) {
            PetProfileEditor(name: draftName, owner: draftOwner) { newName, newOwner in
                applyProfile(newName, newOwner)
            }
        }
        .onReceive(NotificationCenter.default.publisher(for: .petDidChange)) { _ in
            state = PetStore.load()
        }
        .onOpenURL { url in
            guard let action = PetDeepLink.action(for: url) else { return }
            handle(action)
        }
        .onAppear { shaker.start() }
        .onDisappear { shaker.stop() }
        .onChange(of: shaker.shakeCount) { _, _ in
            UIImpactFeedbackGenerator(style: .rigid).impactOccurred()
            SoundPlayer.shared.play("whoosh")
            setTempMood(.dizzy, for: 2.2)
        }
        .onChange(of: voice.speakingID) { _, newValue in
            if newValue == nil, tempMood == .happy {
                // 念完了，表情自然回落
                setTempMood(.happy, for: 0.6)
            }
        }
        .overlay {
            if showSplash {
                SplashView()
                    .transition(.opacity)
                    .allowsHitTesting(false)
            }
        }
        .task {
            try? await Task.sleep(nanoseconds: 1_400_000_000)
            withAnimation(.easeOut(duration: 0.45)) { showSplash = false }
        }
    }

    // MARK: - 顶部

    private var header: some View {
        HStack(alignment: .center) {
            Button {
                openEditor()
            } label: {
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Text(state.heroName)
                            .font(.title2.bold())
                            .foregroundStyle(PetTheme.deep)
                        Image(systemName: "pencil.circle.fill")
                            .font(.system(size: 15))
                            .foregroundStyle(PetTheme.mid.opacity(0.5))
                    }
                    Text("Lv.\(state.hero.level) · 经验 \(state.hero.exp)/\(state.hero.expToNext)")
                        .font(.caption)
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                }
            }
            .buttonStyle(.plain)

            Spacer()

            Button {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                withAnimation(.spring(response: 0.32, dampingFraction: 0.8)) {
                    state = PetStore.update { $0.pixelMode.toggle() }
                }
            } label: {
                Image(systemName: "square.grid.3x3.fill")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(state.pixelMode ? PetTheme.mid : PetTheme.mid.opacity(0.35))
                    .padding(7)
                    .background(Circle().fill(.white.opacity(state.pixelMode ? 0.95 : 0.6)))
            }
            .buttonStyle(.plain)
            .accessibilityLabel(Text(state.pixelMode ? "换回精细立绘" : "切换像素小人"))

            Button {
                soundOn.toggle()
                SoundPlayer.shared.isEnabled = soundOn
                if soundOn { SoundPlayer.shared.play("pop") }
            } label: {
                Image(systemName: soundOn ? "speaker.wave.2.fill" : "speaker.slash.fill")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(PetTheme.mid.opacity(0.75))
                    .padding(7)
                    .background(Circle().fill(.white.opacity(0.7)))
            }
            .buttonStyle(.plain)

            Text(heroMood.label)
                .font(.caption.bold())
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(Capsule().fill(.white.opacity(0.7)))
                .foregroundStyle(PetTheme.mid)
        }
    }

    // MARK: - 阵容

    private var groupAvatars: some View {
        let others = state.lineup.filter { $0 != state.selectedID }

        return ZStack(alignment: .bottom) {
            ForEach(Array(others.prefix(2).enumerated()), id: \.element) { index, id in
                PetAvatar(characterID: id, mood: state.mood(id), pixel: state.pixelMode)
                    .frame(height: 176)
                    .offset(x: index == 0 ? -94 : 94, y: 2)
                    .opacity(0.95)
            }

            Group {
                if !state.pixelMode, PetAnimLibrary.shared.hasAnimation(state.selectedID, heroAction) {
                    SpritePetView(characterID: state.selectedID, action: heroAction, height: 238)
                } else {
                    PetAvatar(characterID: state.selectedID, mood: heroMood, pixel: state.pixelMode)
                }
            }
            .frame(height: 238)
        }
        .frame(maxWidth: .infinity)
        .frame(height: 268)
        .shadow(color: PetTheme.mid.opacity(0.16), radius: 24, y: 12)
        .scaleEffect(petScale)
        .offset(dragOffset)
        .contentShape(Rectangle())
        .gesture(
            DragGesture()
                .onChanged { value in
                    dragOffset = CGSize(
                        width: value.translation.width * 0.35,
                        height: value.translation.height * 0.22
                    )
                }
                .onEnded { _ in
                    withAnimation(.spring(response: 0.45, dampingFraction: 0.55)) {
                        dragOffset = .zero
                    }
                }
        )
        .onTapGesture(count: 2) { react("💗💗") }
        .onTapGesture { react("💗") }
        .onLongPressGesture(minimumDuration: 0.6) { react("🎵 呼噜呼噜") }
        .overlay(alignment: .top) {
            if let reaction {
                Text(reaction)
                    .font(.system(size: 13, weight: .medium))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(Capsule().fill(.white.opacity(0.92)))
                    .foregroundStyle(PetTheme.deep.opacity(0.75))
                    .transition(.scale.combined(with: .opacity))
            }
        }
    }

    private var bubble: some View {
        Text(state.greeting(heroMood))
            .font(.subheadline)
            .foregroundStyle(PetTheme.deep.opacity(0.8))
            .multilineTextAlignment(.center)
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
            .background(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .fill(.white.opacity(0.78))
            )
            .onTapGesture { openEditor() }
    }

    // MARK: - 播报

    private var currentMode: BriefingMode {
        BriefingMode(rawValue: state.briefingMode) ?? .auto
    }

    private var modeBinding: Binding<BriefingMode> {
        Binding(
            get: { currentMode },
            set: { newValue in
                state = PetStore.update { $0.briefingMode = newValue.rawValue }
                Task { await refreshBriefing() }
            }
        )
    }

    private var speakBinding: Binding<Bool> {
        Binding(
            get: { state.speakBriefing },
            set: { newValue in
                state = PetStore.update { $0.speakBriefing = newValue }
                if !newValue { voice.stop() }
            }
        )
    }

    private var aiBinding: Binding<Bool> {
        Binding(
            get: { state.useOnDeviceAI },
            set: { newValue in
                state = PetStore.update { $0.useOnDeviceAI = newValue }
                Task { await refreshBriefing() }
            }
        )
    }

    private var briefingCard: some View {
        let speaker = CharacterCatalog.profile(state.briefing.speakerID)

        return VStack(alignment: .leading, spacing: 9) {
            HStack(spacing: 6) {
                Image(systemName: "dot.radiowaves.left.and.right")
                    .font(.system(size: 11, weight: .semibold))
                Text("播报")
                    .font(.caption.bold())
                Spacer()

                Menu {
                    Picker("播报模式", selection: modeBinding) {
                        ForEach(BriefingMode.allCases) { item in
                            Label(item.label, systemImage: item.icon).tag(item)
                        }
                    }
                    Toggle("自动朗读", isOn: speakBinding)
                    Toggle("端上模型润色", isOn: aiBinding)
                } label: {
                    HStack(spacing: 3) {
                        Image(systemName: currentMode.icon)
                            .font(.system(size: 10, weight: .semibold))
                        Text(currentMode.label)
                            .font(.system(size: 11, weight: .medium))
                    }
                    .foregroundStyle(PetTheme.mid)
                }

                if isBriefing {
                    ProgressView().controlSize(.mini)
                } else {
                    Button {
                        Task { await refreshBriefing() }
                    } label: {
                        Image(systemName: "arrow.clockwise")
                            .font(.system(size: 12, weight: .semibold))
                            .padding(4)
                    }
                    .buttonStyle(.plain)
                }
            }
            .foregroundStyle(PetTheme.deep.opacity(0.55))

            Text(state.briefing.text)
                .font(.subheadline)
                .foregroundStyle(PetTheme.deep.opacity(0.85))
                .fixedSize(horizontal: false, vertical: true)

            HStack(spacing: 5) {
                Image(speaker?.asset(for: .idle) ?? "shen_idle")
                    .resizable()
                    .scaledToFit()
                    .frame(height: 26)
                Text("由 \(state.name(of: state.briefing.speakerID)) 播报")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
                Spacer(minLength: 0)

                Button {
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    if voice.speakingID == nil {
                        speakCurrentBriefing()
                    } else {
                        voice.stop()
                    }
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: voice.speakingID == nil ? "play.circle.fill" : "stop.circle.fill")
                            .font(.system(size: 14))
                        Text(voice.speakingID == nil ? "念一遍" : "停下")
                            .font(.system(size: 10, weight: .medium))
                    }
                    .foregroundStyle(PetTheme.mid.opacity(0.85))
                    .padding(.horizontal, 9)
                    .padding(.vertical, 5)
                    .background(Capsule().fill(.white.opacity(0.85)))
                }
                .buttonStyle(.plain)
            }
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.62))
        )
    }

    // MARK: - 角色选择

    private var crewPicker: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("出场角色")
                    .font(.caption.bold())
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                Spacer()
                Text("\(state.lineup.count)/\(PetState.maxLineup) · 点右上角加减")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
            }

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 62), spacing: 10)], spacing: 10) {
                ForEach(CharacterCatalog.all) { profile in
                    characterThumb(profile)
                }
            }
        }
        .padding(.vertical, 4)
    }

    private func characterThumb(_ profile: CharacterProfile) -> some View {
        let isHero = state.selectedID == profile.id
        let inLineup = state.lineup.contains(profile.id)
        let locked = profile.locked

        return ZStack(alignment: .topTrailing) {
            VStack(spacing: 3) {
                Image(state.pixelMode ? profile.pixelBody : profile.asset(for: .idle))
                    .resizable()
                    .interpolation(state.pixelMode ? .none : .medium)
                    .scaledToFit()
                    .frame(height: 54)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 6)
                    .opacity(locked ? 0.42 : 1)
                    .background(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(.white.opacity(isHero ? 0.92 : 0.5))
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .stroke(isHero ? profile.tint.opacity(0.55) : Color.clear, lineWidth: 1.6)
                    )

                Text(state.name(of: profile.id))
                    .font(.system(size: 10, weight: isHero ? .bold : .regular))
                    .foregroundStyle(PetTheme.deep.opacity(isHero ? 0.9 : 0.55))
                    .lineLimit(1)
            }
            .contentShape(Rectangle())
            .onTapGesture {
                guard !locked else {
                    showToast("小豆的动作还在做，先锁着")
                    return
                }
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) {
                    state = PetStore.update { $0.focus(profile.id) }
                }
                PetDirector.shared.sync(state)
                if activity != nil {
                    Task { await restartCompanion() }
                }
                showToast("换到 \(state.name(of: profile.id)) 了")
            }

            if locked {
                Image(systemName: "lock.fill")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundStyle(.white)
                    .padding(4)
                    .background(Circle().fill(Color.gray.opacity(0.65)))
                    .offset(x: 3, y: -3)
            }

            Button {
                guard !locked else {
                    showToast("小豆的动作还在做，先锁着")
                    return
                }
                withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) {
                    state = PetStore.update { $0.toggleLineup(profile.id) }
                }
            } label: {
                Image(systemName: inLineup ? "checkmark.circle.fill" : "plus.circle.fill")
                    .font(.system(size: 15))
                    .symbolRenderingMode(.palette)
                    .foregroundStyle(inLineup ? profile.tint : Color.gray.opacity(0.35), Color.white)
            }
            .buttonStyle(.plain)
            .offset(x: 3, y: -3)
        }
        .frame(width: 74)
    }

    // MARK: - 状态

    private var statsCard: some View {
        VStack(spacing: 14) {
            StatRow(title: "饱食度", value: state.hero.fullness, tint: .orange)
            StatRow(title: "亲密度", value: state.hero.affection, tint: .pink)
            Divider().opacity(0.4)
            HStack {
                Label("累计陪伴 \(state.focusMinutes) 分钟", systemImage: "clock")
                    .font(.caption)
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                Spacer()
                Text(state.lineupProfiles.map { $0.name }.joined(separator: " · "))
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
            }
        }
        .padding(18)
        .background(
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .fill(.white.opacity(0.55))
        )
    }

    // MARK: - 操作

    private var actions: some View {
        HStack(spacing: 12) {
            ActionButton(title: "投喂", icon: "fork.knife") {
                feedHero()
            }

            ActionButton(title: "摸摸头", icon: "hand.raised.fill") {
                patHero()
            }

            ActionButton(
                title: activity == nil ? "灵动岛陪伴" : "结束陪伴",
                icon: activity == nil ? "bolt.heart.fill" : "stop.circle.fill",
                highlighted: activity != nil
            ) {
                Task { await toggleCompanion() }
            }
        }
    }

    // MARK: - 行为

    private func bootstrap() async {
        var latest = PetStore.load()
        latest.tick()
        PetStore.save(latest)
        latest.lineup.removeAll { CharacterCatalog.profile($0)?.locked ?? false }
        if latest.lineup.isEmpty { latest.lineup = [CharacterCatalog.defaultID] }
        if CharacterCatalog.profile(latest.selectedID)?.locked ?? false {
            latest.focus(CharacterCatalog.defaultID)
        }
        PetStore.save(latest)
        state = latest
        activity = Activity<PetActivityAttributes>.activities.first
        PetDirector.shared.attach(activity)
        PetDirector.shared.sync(latest)
    }

    /// 投喂 C 位：组件、锁屏、App 内共用这一条路径
    private func feedHero() {
        withAnimation(.spring(response: 0.35, dampingFraction: 0.7)) {
            state = PetStore.update { current in
                let id = current.selectedID
                current.feed(id)
            }
        }
        setTempMood(.eating, for: 2.6)
        SoundPlayer.shared.play("eat")
        PetDirector.shared.react(.eat, prop: .bowl, ticks: 8)
        PetDirector.shared.sync(state)
        showToast("好吃！经验 +12")
    }

    /// 摸摸 C 位
    private func patHero() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        withAnimation(.spring(response: 0.35, dampingFraction: 0.7)) {
            state = PetStore.update { current in
                let id = current.selectedID
                current.pat(id)
            }
        }
        SoundPlayer.shared.play("pop")
        setTempMood(.happy, for: 2.0)
        PetDirector.shared.react(.wave, prop: .heart, ticks: 4)
        PetDirector.shared.sync(state)
        showToast("摸摸头，亲密 +6")
    }

    /// 组件的深链接统一在这里分发
    @MainActor
    private func handle(_ action: PetDeepLink.Action) {
        switch action {
        case .speak:
            handleSpeakRequest()
        case .feed:
            feedHero()
        case .pat:
            patHero()
        }
    }

    private func openEditor() {
        draftName = state.name(of: state.selectedID)
        draftOwner = state.ownerName
        showEditor = true
    }

    private func showToast(_ text: String) {
        withAnimation { toast = text }
        Task {
            try? await Task.sleep(nanoseconds: 1_800_000_000)
            withAnimation { toast = nil }
        }
    }

    /// 摸一下：冒个符号、震一下、加点亲密度；连着戳五下会生气
    private func react(_ symbol: String) {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        SoundPlayer.shared.play("pop")
        withAnimation(.spring(response: 0.28, dampingFraction: 0.6)) {
            reaction = symbol
            petScale = 1.05
        }
        state = PetStore.update { current in
            let id = current.selectedID
            current.pat(id)
        }

        tapTimes.append(Date())
        tapTimes = tapTimes.filter { Date().timeIntervalSince($0) < 4 }
        if tapTimes.count >= 5 {
            tapTimes.removeAll()
            setTempMood(.angry, for: 2.6)
            withAnimation(.spring(response: 0.3, dampingFraction: 0.6)) {
                reaction = "💢"
            }
        }

        Task {
            try? await Task.sleep(nanoseconds: 750_000_000)
            withAnimation(.spring(response: 0.4, dampingFraction: 0.75)) {
                petScale = 1
                reaction = nil
            }
        }
    }

    /// 临时换一张表情，到点自动回落到日常四态
    private func setTempMood(_ mood: PetMood, for seconds: TimeInterval) {
        withAnimation(.easeInOut(duration: 0.18)) { tempMood = mood }
        Task {
            try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
            guard tempMood == mood else { return }
            withAnimation(.easeInOut(duration: 0.25)) { tempMood = nil }
        }
    }

    @MainActor
    private func refreshBriefing(speak: Bool = true) async {
        guard !isBriefing else { return }
        isBriefing = true
        defer { isBriefing = false }

        let briefing = await BriefingService.refresh(
            mode: currentMode,
            useAI: state.useOnDeviceAI,
            owner: state.ownerName
        )
        state = PetStore.update { $0.briefing = briefing }

        if let activity {
            var content = activity.content.state
            content.message = String(briefing.text.prefix(40))
            await activity.update(ActivityContent(state: content, staleDate: nil))
        }

        if speak && state.speakBriefing {
            speakCurrentBriefing()
        }
    }

    /// 从灵动岛 / 锁屏点「念一遍」过来：没有播报就先取一条
    @MainActor
    private func handleSpeakRequest() {
        if state.briefing.text.isEmpty {
            Task { await refreshBriefing(speak: true) }
        } else {
            speakCurrentBriefing()
        }
    }

    /// 念当前这条播报：换表情 + 交给角色声线
    @MainActor
    private func speakCurrentBriefing() {
        let text = state.briefing.text
        guard !text.isEmpty else { return }
        setTempMood(.happy, for: 6)
        voice.speak(text, as: state.briefing.speakerID)
    }

    private func applyProfile(_ newName: String, _ newOwner: String) {
        state = PetStore.update { current in
            let id = current.selectedID
            current.rename(id, to: newName, owner: newOwner)
        }
        showToast("记住啦，我叫\(state.heroName)")
        if activity != nil {
            Task { await restartCompanion() }
        }
    }

    @MainActor
    private func toggleCompanion() async {
        if let activity {
            PetDirector.shared.attach(nil)
            await activity.end(nil, dismissalPolicy: .immediate)
            self.activity = nil
        } else {
            await startCompanion()
        }
    }

    @MainActor
    private func startCompanion(minutes: Int = 45, countTowardStats: Bool = true) async {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else {
            showToast("系统里还没开启「实时活动」权限")
            return
        }

        let title = state.lineup.compactMap { CharacterCatalog.profile($0)?.name }.joined(separator: " · ")
        let attributes = PetActivityAttributes(
            characterIDs: state.lineup,
            title: title.isEmpty ? state.heroName : title
        )
        let content = ActivityContent(
            state: PetActivityAttributes.ContentState(
                moodRaw: heroMood.rawValue,
                message: state.briefing.isFresh ? String(state.briefing.text.prefix(40)) : "陪你专注中",
                focusMinutes: minutes,
                startedAt: .now,
                level: state.hero.level
            ),
            staleDate: Date.now.addingTimeInterval(TimeInterval(minutes * 60))
        )

        do {
            let started = try Activity.request(attributes: attributes, content: content, pushType: nil)
            activity = started
            PetDirector.shared.attach(started)
            PetDirector.shared.sync(state)
            if countTowardStats {
                state = PetStore.update { $0.focusMinutes += minutes }
            }
        } catch {
            showToast("开启失败：\(error.localizedDescription)")
        }
    }

    @MainActor
    private func restartCompanion() async {
        guard let current = activity else { return }
        let started = current.content.state.startedAt
        let total = current.content.state.focusMinutes
        let elapsed = Int(Date.now.timeIntervalSince(started) / 60)
        let remaining = max(1, total - elapsed)

        await current.end(nil, dismissalPolicy: .immediate)
        activity = nil
        await startCompanion(minutes: remaining, countTowardStats: false)
    }
}

// MARK: - 子视图

private struct PetProfileEditor: View {
    @Environment(\.dismiss) private var dismiss
    @State private var name: String
    @State private var owner: String
    let onSave: (String, String) -> Void

    init(name: String, owner: String, onSave: @escaping (String, String) -> Void) {
        _name = State(initialValue: name)
        _owner = State(initialValue: owner)
        self.onSave = onSave
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("她的名字") {
                    TextField("小鲸", text: $name)
                }
                Section("她怎么称呼你") {
                    TextField("主人", text: $owner)
                }
                Section {
                    Text("名字只改当前站 C 位的这位，每个角色可以单独起名。改完小组件和灵动岛一起变。")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("自定义")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("取消") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("保存") {
                        onSave(name, owner)
                        dismiss()
                    }
                }
            }
        }
        .presentationDetents([.medium])
    }
}

private struct ActionButton: View {
    let title: String
    let icon: String
    var highlighted: Bool = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 6) {
                Image(systemName: icon).font(.system(size: 16, weight: .semibold))
                Text(title).font(.caption2.weight(.medium))
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 14)
            .background(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .fill(highlighted ? PetTheme.mid : .white.opacity(0.75))
            )
            .foregroundStyle(highlighted ? .white : PetTheme.deep.opacity(0.85))
        }
        .buttonStyle(.plain)
    }
}

private struct StatRow: View {
    let title: String
    let value: Int
    let tint: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            HStack {
                Text(title)
                    .font(.caption)
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                Spacer()
                Text("\(value)")
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(PetTheme.deep.opacity(0.8))
            }
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(PetTheme.deep.opacity(0.08))
                    Capsule()
                        .fill(tint.gradient)
                        .frame(width: max(10, geo.size.width * CGFloat(value) / 100))
                }
            }
            .frame(height: 8)
        }
    }
}

#Preview {
    ContentView()
}
