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
    @AppStorage("pet.voiceID") private var voiceID = ""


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
                    interactionBar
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
                VStack(spacing: 2) {
                    PetAvatar(characterID: id, mood: state.mood(id), pixel: state.pixelMode)
                        .frame(height: 176)
                    Text(state.name(of: id))
                        .font(.system(size: 9, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
                .offset(x: index == 0 ? -94 : 94, y: 2)
                .opacity(0.95)
                .contentShape(Rectangle())
                .onTapGesture {
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    switchHero(id)
                }
            }

            Group {
                if !state.pixelMode {
                    PetAvatar(characterID: state.selectedID, mood: heroMood)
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
            DragGesture(minimumDistance: 8)
                .onChanged { value in
                    dragOffset = CGSize(
                        width: value.translation.width * 0.35,
                        height: value.translation.height * 0.22
                    )
                }
                .onEnded { value in
                    let dx = value.translation.width
                    let dy = value.translation.height
                    withAnimation(.spring(response: 0.45, dampingFraction: 0.55)) {
                        dragOffset = .zero
                    }
                    if abs(dy) > 55, abs(dy) > abs(dx) {
                        if dy < 0 { liftHero() } else { sootheHero() }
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
                    Divider()
                    Menu {
                        Button {
                            voiceID = ""
                            showToast("音色已改成自动分配")
                        } label: {
                            Label("自动（按角色分配）", systemImage: voiceID.isEmpty ? "checkmark.circle.fill" : "circle")
                        }
                        ForEach(PetVoiceCatalog.chineseVoices) { option in
                            Button {
                                voiceID = option.id
                                voice.speak("我是\(state.heroName)，今天也一起加油吧。", as: state.selectedID)
                            } label: {
                                Label("\(option.name) · \(option.quality)", systemImage: voiceID == option.id ? "checkmark.circle.fill" : "circle")
                            }
                        }
                        Divider()
                        Button {
                            voiceID = ""
                            voice.speak("我是\(state.heroName)，今天天气不错，要不要出去走走？", as: state.selectedID)
                        } label: {
                            Label("试听自动音色", systemImage: "waveform")
                        }
                    } label: {
                        Label("音色", systemImage: "music.mic")
                    }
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

            Text("想更好听：设置 → 辅助功能 → 朗读内容 → 声音 → 中文，下载“增强”音质后回这里选。")
                .font(.system(size: 9))
                .foregroundStyle(PetTheme.deep.opacity(0.32))
                .fixedSize(horizontal: false, vertical: true)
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
                Text("阵容 \(state.lineup.count)/\(PetState.maxLineup) · 点立绘换主位")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
            }

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 80), spacing: 10)], spacing: 12) {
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

        return VStack(spacing: 5) {
            Button {
                guard !locked else {
                    showToast("小豆还在做动作，先锁着")
                    return
                }
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                switchHero(profile.id)
            } label: {
                ZStack(alignment: .topTrailing) {
                    Image(state.pixelMode ? profile.pixelBody : profile.asset(for: .idle))
                        .resizable()
                        .interpolation(state.pixelMode ? .none : .medium)
                        .scaledToFit()
                        .frame(height: 56)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 7)
                        .opacity(locked ? 0.4 : 1)
                        .background(
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .fill(.white.opacity(isHero ? 0.95 : 0.5))
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .stroke(isHero ? profile.tint : Color.clear, lineWidth: isHero ? 2 : 0)
                        )

                    if locked {
                        Image(systemName: "lock.fill")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(4)
                            .background(Circle().fill(Color.gray.opacity(0.7)))
                            .padding(4)
                    } else if isHero {
                        Text("主位")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(Capsule().fill(profile.tint))
                            .padding(4)
                    }
                }
            }
            .buttonStyle(.plain)

            Text(state.name(of: profile.id))
                .font(.system(size: 11, weight: isHero ? .bold : .regular))
                .foregroundStyle(PetTheme.deep.opacity(isHero ? 0.92 : 0.55))
                .lineLimit(1)

            Button {
                guard !locked else { return }
                UIImpactFeedbackGenerator(style: .soft).impactOccurred()
                if !inLineup && state.lineup.count >= PetState.maxLineup {
                    showToast("阵容满了，先移出一位")
                    return
                }
                withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) {
                    state = PetStore.update { $0.toggleLineup(profile.id) }
                }
                if activity != nil { Task { await restartCompanion() } }
            } label: {
                Text(locked ? "未解锁" : (inLineup ? "已加入" : "＋加入"))
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundStyle(locked ? Color.gray : (inLineup ? profile.tint : PetTheme.deep.opacity(0.5)))
                    .padding(.horizontal, 9)
                    .padding(.vertical, 3)
                    .background(Capsule().fill(.white.opacity(inLineup ? 0.95 : 0.55)))
                    .overlay(Capsule().stroke(inLineup ? profile.tint.opacity(0.5) : Color.clear, lineWidth: 1))
            }
            .buttonStyle(.plain)
            .disabled(locked)
        }
        .frame(width: 80)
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

    /// 举高高：上滑
    private func liftHero() {
        UIImpactFeedbackGenerator(style: .rigid).impactOccurred()
        SoundPlayer.shared.play("whoosh")
        withAnimation(.spring(response: 0.3, dampingFraction: 0.5)) {
            petScale = 1.12
        }
        reaction = "🎈 举高高"
        state = PetStore.update { current in
            current.pat(current.selectedID)
        }
        setTempMood(.happy, for: 2.0)
        PetDirector.shared.react(.wave, prop: .spark, ticks: 4)
        PetDirector.shared.sync(state)
        Task {
            try? await Task.sleep(nanoseconds: 500_000_000)
            withAnimation(.spring(response: 0.35, dampingFraction: 0.7)) { petScale = 1 }
        }
    }

    /// 哄睡：下滑
    private func sootheHero() {
        UIImpactFeedbackGenerator(style: .soft).impactOccurred()
        setTempMood(.sleeping, for: 4.0)
        SoundPlayer.shared.play("pop")
        reaction = "💤 哄睡中"
        PetDirector.shared.react(.sleep, prop: .zzz, ticks: 10)
        PetDirector.shared.sync(state)
        showToast("小声一点，她睡着了")
    }

    /// 逗她：随机台词
    private func teaseHero() {
        let lines = ["诶嘿～", "别戳啦！", "你在干嘛呀", "再闹我要生气了", "哼，才不理你"]
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        SoundPlayer.shared.play("pop")
        reaction = lines.randomElement()
        setTempMood(.angry, for: 1.6)
        PetDirector.shared.react(.dizzy, prop: .sweat, ticks: 3)
        PetDirector.shared.sync(state)
    }

    /// 抱抱
    private func hugHero() {
        UIImpactFeedbackGenerator(style: .soft).impactOccurred()
        withAnimation(.spring(response: 0.4, dampingFraction: 0.6)) {
            petScale = 1.06
        }
        reaction = "🫂 抱抱"
        state = PetStore.update { current in
            current.pat(current.selectedID)
            current.pat(current.selectedID)
        }
        setTempMood(.happy, for: 2.6)
        PetDirector.shared.react(.wave, prop: .heart, ticks: 6)
        PetDirector.shared.sync(state)
        Task {
            try? await Task.sleep(nanoseconds: 600_000_000)
            withAnimation(.spring(response: 0.4, dampingFraction: 0.7)) { petScale = 1 }
        }
    }

    /// 一排明牌互动，不用猜手势
    private var interactionBar: some View {
        HStack(spacing: 8) {
            interactionButton("摸摸", icon: "hand.raised.fill") { patHero() }
            interactionButton("投喂", icon: "fork.knife") { feedHero() }
            interactionButton("逗她", icon: "sparkles") { teaseHero() }
            interactionButton("抱抱", icon: "heart.fill") { hugHero() }
        }
    }

    private func interactionButton(_ title: String, icon: String, action: @escaping () -> Void) -> some View {
        Button {
            action()
        } label: {
            HStack(spacing: 4) {
                Image(systemName: icon)
                    .font(.system(size: 11, weight: .semibold))
                Text(title)
                    .font(.system(size: 11, weight: .medium))
            }
            .foregroundStyle(PetTheme.mid)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 9)
            .background(
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .fill(.white.opacity(0.72))
            )
        }
        .buttonStyle(.plain)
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

    /// 换主位：阵容置顶 + 导演跟着换 + 灵动岛重启
    private func switchHero(_ id: String) {
        guard id != state.selectedID else { return }
        withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) {
            state = PetStore.update { $0.focus(id) }
        }
        PetDirector.shared.sync(state)
        if activity != nil {
            Task { await restartCompanion() }
        }
        showToast("换到 \(state.name(of: id)) 了")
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
            if let place = briefing.place, !place.isEmpty { content.place = place }
            if let emoji = briefing.weatherEmoji, !emoji.isEmpty { content.weatherEmoji = emoji }
            if let low = briefing.tempLow { content.tempLow = low }
            if let high = briefing.tempHigh { content.tempHigh = high }
            content.fullness = state.hero.fullness
            content.affection = state.hero.affection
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
                level: state.hero.level,
                place: state.briefing.place ?? "上海",
                weatherEmoji: state.briefing.weatherEmoji ?? "☀️",
                tempLow: state.briefing.tempLow ?? 15,
                tempHigh: state.briefing.tempHigh ?? 23,
                fullness: state.hero.fullness,
                affection: state.hero.affection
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
