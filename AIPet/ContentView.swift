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
    @State private var draftSkin = ""

    @StateObject private var room = PetRoomModel()
    @State private var care = CareStore.load()
    @State private var showCare = false
    @State private var showChat = false
    @State private var showPhone = false
    @State private var showGroup = false
    @State private var showTalkMenu = false
    @State private var dossierID: String?
    @State private var showWorld = false
    @State private var showLocalMap = false
    /// nil = 在我家；有值 = 正在这个角色自己家串门
    @State private var visitingID: String?
    @State private var activeEvent: PetEvent?
    @State private var eventDoneToday = JourneyStore.hasEventToday()
    @State private var newStage: PetStage?
    @State private var stageReward: String?
    @State private var anniversary: Int?
    @State private var didOfferEvent = false
    @Environment(\.scenePhase) private var scenePhase
    @State private var isBriefing = false
    @StateObject private var shaker = ShakeDetector()
    @State private var tempMood: PetMood?
    @State private var tapTimes: [Date] = []
    @State private var showSplash = true
    @AppStorage("pet.soundOn") private var soundOn = true


    private var heroMood: PetMood {
        if let tempMood { return tempMood }
        return state.mood(state.selectedID)
    }

    /// 房间只画当前串门的这一个；群聊等别处仍然可以有自己的名单
    private var roomState: PetState {
        guard let visitingID else { return state }
        var solo = state
        solo.selectedID = visitingID
        solo.lineup = [visitingID]
        return solo
    }

    var body: some View {
        ZStack {
            PetTheme.background.ignoresSafeArea()

            ScrollView(showsIndicators: false) {
                VStack(spacing: 16) {
                    if visitingID == nil {
                        myHomeHeader
                            .padding(.horizontal, 20)
                        myHomeStage
                            .padding(.horizontal, 8)
                        townBanner
                            .padding(.horizontal, 20)
                        myHomeHouses
                            .padding(.horizontal, 20)
                        myHomeActions
                            .padding(.horizontal, 20)
                    } else {
                        header
                            .padding(.horizontal, 20)
                        petRoom
                            .padding(.horizontal, 8)
                        townBanner
                            .padding(.horizontal, 20)
                        journeyCard
                            .padding(.horizontal, 20)
                        interactionBar
                            .padding(.horizontal, 20)
                        bubble
                            .padding(.horizontal, 20)
                        briefingCard
                            .padding(.horizontal, 20)
                        actions
                            .padding(.horizontal, 20)
                    }
                }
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

            if let dossierID {
                CharacterCardView(
                    state: state,
                    care: care,
                    plots: TownPlotStore.loadAll(),
                    id: dossierID,
                    status: "房间里 · \(room.status)",
                    onClose: {
                        withAnimation(.easeOut(duration: 0.18)) { self.dossierID = nil }
                    },
                    onSelect: nil,
                    onHi: { room.say("唔……被你发现了。") }
                )
                .transition(.opacity)
                .zIndex(50)
            }
        }
        .task {
            await bootstrap()
            eventDoneToday = JourneyStore.hasEventToday()
            if !state.briefing.isFresh {
                // 打开 App 先安静取一条，不打扰
                await refreshBriefing()
            }
            if !eventDoneToday, visitingID != nil {
                // 在她家安顿下来，再让今天的小事发生；我家里不弹她的事
                try? await Task.sleep(nanoseconds: 2_000_000_000)
                if visitingID != nil {
                    maybeOfferDailyEvent()
                }
            }
        }
        .sheet(isPresented: $showEditor) {
            PetProfileEditor(name: draftName, owner: draftOwner,
                             characterID: state.selectedID,
                             skin: draftSkin,
                             affection: state.hero.affection) { newName, newOwner, newSkin in
                applyProfile(newName, newOwner, newSkin)
            }
        }
        .sheet(isPresented: $showCare) {
            CareCenterView()
                .onDisappear {
                    state = PetStore.load()
                    care = CareStore.load()
                    PetDirector.shared.sync(state)
                    syncStage()
                }
        }
        .sheet(item: $activeEvent) { event in
            DailyEventSheet(event: event, heroName: state.heroName) { choice in
                resolveEvent(event, choice)
            }
        }
        .fullScreenCover(isPresented: $showChat) {
            ChatView(characterID: state.selectedID)
        }
        .fullScreenCover(isPresented: $showGroup) {
            GroupChatView()
        }
        .fullScreenCover(isPresented: $showPhone) {
            PhoneView()
        }
        .fullScreenCover(isPresented: $showWorld) {
            WorldMapView(state: state, care: $care, pixel: state.pixelMode,
                         onSelect: { id in
                             enterHome(id)
                             showWorld = false
                         },
                         onClose: { showWorld = false })
        }
        .fullScreenCover(isPresented: $showLocalMap) {
            TownMapView(
                state: state,
                care: $care,
                pixel: state.pixelMode,
                region: WorldCatalog.region(WorldCatalog.bayTownID),
                trail: [AddressBook.cityName, AddressBook.districtName, AddressBook.townName],
                onSelect: { id in
                    enterHome(id)
                    showLocalMap = false
                },
                onClose: { showLocalMap = false }
            )
        }
        .onReceive(NotificationCenter.default.publisher(for: .petDidChange)) { _ in
            state = PetStore.load()
        }
        .onOpenURL { url in
            guard let action = PetDeepLink.action(for: url) else { return }
            handle(action)
        }
        .onAppear {
            shaker.start()
            if visitingID != nil { room.start() }
            ChatLifeEngine.shared.start()
            SocialLifeEngine.shared.start()
        }
        .onDisappear {
            shaker.stop()
            room.stop()
        }
        .onChange(of: shaker.shakeCount) { _, _ in
            UIImpactFeedbackGenerator(style: .rigid).impactOccurred()
            SoundPlayer.shared.play("whoosh")
            setTempMood(.dizzy, for: 2.2)
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active {
                // 跨过零点再回来时，今日小事要重新对一次日期
                eventDoneToday = JourneyStore.hasEventToday()
                state = PetStore.load()
                care = CareStore.load()
            }
        }
        .overlay {
            if showSplash {
                SplashView()
                    .transition(.opacity)
                    .allowsHitTesting(false)
            }
        }
        .overlay {
            if let stage = newStage {
                StageUpView(stage: stage, name: state.heroName, reward: stageReward) {
                    withAnimation(.easeOut(duration: 0.2)) {
                        newStage = nil
                        stageReward = nil
                    }
                }
            }
        }
        .overlay {
            if let days = anniversary {
                AnniversaryView(days: days, name: state.heroName) {
                    withAnimation(.easeOut(duration: 0.2)) { anniversary = nil }
                }
            }
        }
        .task {
            try? await Task.sleep(nanoseconds: 1_400_000_000)
            withAnimation(.easeOut(duration: 0.45)) { showSplash = false }
        }
        .task {
            // 一直开着 App 但完全不理她，也要按半天一格慢慢掉
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 30 * 60 * 1_000_000_000)
                guard !Task.isCancelled else { break }
                var latest = PetStore.load()
                let loss = latest.tick()
                guard loss > 0 else { continue }
                PetStore.save(latest)
                state = latest
                PetDirector.shared.sync(latest)
                syncStage(celebrate: false)
                showToast("好久没陪她了，亲密度 -\(loss)")
            }
        }
    }

    // MARK: - 我家

    private var homeIsNight: Bool {
        let hour = Calendar.current.component(.hour, from: .now)
        return hour >= 22 || hour < 6
    }

    private var homeTemperature: String? {
        guard let low = state.briefing.tempLow, let high = state.briefing.tempHigh else { return nil }
        return "\(low)° ~ \(high)°"
    }

    private var myHomeHeader: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: 3) {
                Text("我家")
                    .font(.title2.bold())
                    .foregroundStyle(PetTheme.deep)
                Text("海湾小镇 · 她们都回自己家了")
                    .font(.caption)
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
            }

            Spacer()

            Button {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                showCare = true
            } label: {
                HStack(spacing: 3) {
                    Text("🪙").font(.system(size: 11))
                    Text("\(care.coins)")
                        .font(.system(size: 12, weight: .bold))
                        .monospacedDigit()
                        .foregroundStyle(PetTheme.deep.opacity(0.75))
                }
                .padding(.horizontal, 9)
                .padding(.vertical, 6)
                .background(Capsule().fill(.white.opacity(0.78)))
            }
            .buttonStyle(.plain)

            Button {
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
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                showPhone = true
            } label: {
                Image(systemName: "iphone")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(PetTheme.mid.opacity(0.8))
                    .padding(7)
                    .background(Circle().fill(.white.opacity(0.78)))
            }
            .buttonStyle(.plain)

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
        }
    }

    /// 我家：没有角色，只有一间安静的屋子和一扇通往街区的门
    private var myHomeStage: some View {
        GeometryReader { geo in
            ZStack {
                RoomViewport(height: RoomCanvas.height, minCanvasWidth: RoomCanvas.minWidth) { l in
                    ZStack(alignment: .topLeading) {
                        RoomBackdrop(
                            layout: l,
                            isNight: homeIsNight,
                            weatherEmoji: state.briefing.weatherEmoji,
                            temperature: homeTemperature,
                            plantWater: 0
                        )
                        .allowsHitTesting(false)

                        RoomDoorHitArea(layout: l) {
                            openLocalMap()
                        }
                    }
                }

                VStack(spacing: 5) {
                    Text("家里很安静")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.78))
                    Text("她们都在自己家，想见谁就去谁家")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.50))
                }
                .padding(.horizontal, 14)
                .padding(.vertical, 9)
                .background(
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .fill(.white.opacity(homeIsNight ? 0.64 : 0.78))
                )
                .frame(maxHeight: .infinity, alignment: .top)
                .padding(.top, 72)
                .allowsHitTesting(false)

                HStack(spacing: 5) {
                    Image(systemName: "hand.draw.fill")
                    Text("往右滑，点门出门")
                }
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.48))
                .padding(.horizontal, 11)
                .padding(.vertical, 6)
                .background(Capsule().fill(.white.opacity(homeIsNight ? 0.18 : 0.66)))
                .frame(maxHeight: .infinity, alignment: .bottom)
                .padding(.bottom, 16)
                .allowsHitTesting(false)
            }
            .frame(width: geo.size.width, height: RoomCanvas.height)
            .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 28, style: .continuous)
                    .strokeBorder(.white.opacity(homeIsNight ? 0.10 : 0.55), lineWidth: 1.5)
            )
        }
        .frame(height: RoomCanvas.height)
        .shadow(color: PetTheme.mid.opacity(homeIsNight ? 0.28 : 0.16), radius: 26, y: 14)
    }

    /// 每个角色自己住一栋；这里只列门牌，不把她拉到我家来
    private var myHomeHouses: some View {
        let residents = CharacterCatalog.all.filter { !$0.locked }
        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Text("她们的家")
                    .font(.headline)
                    .foregroundStyle(PetTheme.deep)
                Text("一个人住")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.42))
                Spacer()
                Button("地区地图") {
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    showLocalMap = true
                }
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(PetTheme.mid)
            }

            LazyVGrid(
                columns: [
                    GridItem(.flexible(), spacing: 10),
                    GridItem(.flexible(), spacing: 10)
                ],
                spacing: 10
            ) {
                ForEach(residents) { profile in
                    Button {
                        enterHome(profile.id)
                    } label: {
                        HStack(spacing: 8) {
                            Image(state.pixelMode
                                  ? profile.pixelBodyName(skin: state.skins[profile.id])
                                  : profile.asset(for: .idle, skin: state.skins[profile.id]))
                                .resizable()
                                .interpolation(state.pixelMode ? .none : .high)
                                .scaledToFit()
                                .frame(width: 38, height: 46)

                            VStack(alignment: .leading, spacing: 2) {
                                Text(state.name(of: profile.id))
                                    .font(.system(size: 12, weight: .semibold))
                                    .foregroundStyle(PetTheme.deep)
                                Text("去她家")
                                    .font(.system(size: 9))
                                    .foregroundStyle(PetTheme.deep.opacity(0.42))
                            }
                            .lineLimit(1)

                            Spacer(minLength: 2)

                            Image(systemName: "chevron.right")
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundStyle(PetTheme.deep.opacity(0.22))
                        }
                        .padding(.horizontal, 9)
                        .padding(.vertical, 7)
                        .background(
                            RoundedRectangle(cornerRadius: 16, style: .continuous)
                                .fill(.white.opacity(0.68))
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 16, style: .continuous)
                                .stroke(profile.tint.opacity(0.16), lineWidth: 1)
                        )
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }

    private var myHomeActions: some View {
        HStack(spacing: 8) {
            ActionButton(title: "世界", icon: "globe.asia.australia.fill") {
                showWorld = true
            }
            ActionButton(title: "手机", icon: "iphone") {
                showPhone = true
            }
            ActionButton(title: "小屋", icon: "storefront.fill") {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                showCare = true
            }
        }
    }

    // MARK: - 顶部

    private var header: some View {
        HStack(alignment: .center) {
            Button {
                goHome()
            } label: {
                Image(systemName: "house.fill")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(PetTheme.mid.opacity(0.8))
                    .padding(7)
                    .background(Circle().fill(.white.opacity(0.78)))
            }
            .buttonStyle(.plain)
            .accessibilityLabel(Text("回我家"))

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
                showCare = true
            } label: {
                HStack(spacing: 3) {
                    Text("🪙").font(.system(size: 11))
                    Text("\(care.coins)")
                        .font(.system(size: 12, weight: .bold))
                        .monospacedDigit()
                        .foregroundStyle(PetTheme.deep.opacity(0.75))
                }
                .padding(.horizontal, 9)
                .padding(.vertical, 6)
                .background(Capsule().fill(.white.opacity(0.78)))
            }
            .buttonStyle(.plain)
            .accessibilityLabel(Text("打开养成小屋"))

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
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                showPhone = true
            } label: {
                Image(systemName: "iphone")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(PetTheme.mid.opacity(0.8))
                    .padding(7)
                    .background(Circle().fill(.white.opacity(0.78)))
            }
            .buttonStyle(.plain)
            .accessibilityLabel(Text("打开手机"))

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

        }
    }

    // MARK: - 房间舞台

    private var petRoom: some View {
        PetRoomView(
            state: roomState,
            heroMood: heroMood,
            pixel: state.pixelMode,
            heroName: roomState.heroName,
            model: room,
            onTapHero: { patHero() },
            onTapPartner: { id in enterHome(id) },
            onTapFloor: { unit in
                room.walkTo(unit)
            },
            onRoomMoment: { place in
                roomMoment(place)
            },
            onOpenDoor: {
                openLocalMap()
            },
            onLongPressHero: {
                withAnimation(.easeOut(duration: 0.18)) { dossierID = state.selectedID }
            }
        )
        .overlay(alignment: .top) {
            if showTalkMenu {
                talkMenu
                    .padding(.top, 96)
                    .transition(.scale(scale: 0.92).combined(with: .opacity))
            }
        }
    }

    private var bubble: some View {
        Text(bubbleLine)
            .font(.subheadline)
            .foregroundStyle(PetTheme.deep.opacity(0.8))
            .multilineTextAlignment(.center)
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
            .background(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .fill(.white.opacity(0.78))
            )
            .onTapGesture { openTalkMenu() }
    }

    private func openTalkMenu() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        withAnimation(.spring(response: 0.26, dampingFraction: 0.82)) {
            showTalkMenu.toggle()
        }
        guard showTalkMenu else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) {
            withAnimation(.easeOut(duration: 0.2)) { showTalkMenu = false }
        }
    }

    /// 点她头顶那句话，冒出的小条：手机 / 聊天 / 群聊 / 改名。
    private var talkMenu: some View {
        HStack(spacing: 0) {
            talkMenuButton("手机", icon: "iphone") {
                showTalkMenu = false
                showPhone = true
            }
            Divider().frame(height: 16)
            talkMenuButton("聊天", icon: "bubble.left.fill") {
                showTalkMenu = false
                showChat = true
            }
            Divider().frame(height: 16)
            talkMenuButton("群聊", icon: "person.3.fill") {
                showTalkMenu = false
                showGroup = true
            }
            Divider().frame(height: 16)
            talkMenuButton("改名", icon: "pencil") {
                showTalkMenu = false
                openEditor()
            }
        }
        .padding(.horizontal, 2)
        .padding(.vertical, 2)
        .background(Capsule().fill(.white))
        .shadow(color: PetTheme.deep.opacity(0.14), radius: 10, y: 4)
    }

    private func talkMenuButton(_ title: String, icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 3) {
                Image(systemName: icon)
                    .font(.system(size: 10, weight: .semibold))
                Text(title)
                    .font(.system(size: 12, weight: .medium))
            }
            .foregroundStyle(PetTheme.deep.opacity(0.85))
            .padding(.horizontal, 10)
            .padding(.vertical, 6)
        }
        .buttonStyle(.plain)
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
                Image(speaker.map { $0.asset(for: .idle, skin: state.skins[$0.id]) } ?? "shen_idle")
                    .resizable()
                    .scaledToFit()
                    .frame(height: 26)
                Text("由 \(state.name(of: state.briefing.speakerID)) 播报")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
                Spacer(minLength: 0)
            }
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.62))
        )
    }

    // MARK: - 小镇入口

    private var townBanner: some View {
        let residents = CharacterCatalog.all.filter { !$0.locked }
        return Button {
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            showLocalMap = true
        } label: {
            HStack(spacing: 12) {
                ZStack {
                    Circle()
                        .fill(
                            LinearGradient(
                                colors: [
                                    Color(red: 0.42, green: 0.74, blue: 0.84),
                                    Color(red: 0.68, green: 0.88, blue: 0.90)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        .frame(width: 38, height: 38)
                    Image(systemName: "water.waves")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(.white)
                }

                VStack(alignment: .leading, spacing: 2) {
                    Text("海湾小镇")
                        .font(.subheadline.bold())
                        .foregroundStyle(PetTheme.deep)
                    Text("我家所在的街区 · \(residents.count) 位居民")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }

                Spacer(minLength: 4)

                HStack(spacing: -9) {
                    ForEach(residents.prefix(4)) { profile in
                        Image(profile.asset(for: .idle, skin: state.skins[profile.id]))
                            .resizable()
                            .scaledToFit()
                            .frame(width: 26, height: 26)
                            .clipShape(Circle())
                            .background(Circle().fill(.white.opacity(0.9)))
                            .overlay(Circle().stroke(.white, lineWidth: 1))
                    }
                }

                Image(systemName: "chevron.right")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.35))
            }
            .padding(.horizontal, 13)
            .padding(.vertical, 11)
            .background(
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .fill(.white.opacity(0.62))
            )
        }
        .buttonStyle(.plain)
    }

    // MARK: - 状态

    private var bubbleLine: String {
        if care.clean(state.selectedID) < 30 {
            return "身上黏黏的……想洗个澡。"
        }
        return state.greeting(heroMood)
    }

    private var journeyCard: some View {
        JourneyCard(
            state: state,
            care: care,
            eventDone: eventDoneToday,
            onOpenCare: {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                showCare = true
            },
            onOpenEvent: { openEvent() }
        )
    }

    // MARK: - 操作

    private var actions: some View {
        HStack(spacing: 8) {
            ActionButton(title: "投喂", icon: "fork.knife") {
                feedHero()
            }

            ActionButton(title: "摸摸", icon: "hand.raised.fill") {
                patHero()
            }

            ActionButton(title: "玩球", icon: "tennisball.fill") {
                playHero()
            }

            ActionButton(title: "小屋", icon: "storefront.fill") {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                showCare = true
            }

            ActionButton(
                title: activity == nil ? "陪伴" : "结束",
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
        let neglectLoss = latest.tick()
        PetStore.save(latest)
        latest.lineup.removeAll { CharacterCatalog.profile($0)?.locked ?? false }
        if latest.lineup.isEmpty { latest.lineup = [CharacterCatalog.defaultID] }
        if CharacterCatalog.profile(latest.selectedID)?.locked ?? false {
            latest.focus(CharacterCatalog.defaultID)
        }
        JourneyStore.migrateStageScaleIfNeeded(latest)
        PetStore.save(latest)
        state = latest
        activity = Activity<PetActivityAttributes>.activities.first
        PetDirector.shared.attach(activity)
        PetDirector.shared.sync(latest)
        syncStage(celebrate: false)
        if neglectLoss > 0 {
            showToast("好久没陪她了，亲密度 -\(neglectLoss)")
        }
    }

    /// 今日小事：没做过就打开，做过就把结果再给她看一遍
    private func openEvent() {
        if eventDoneToday, let result = JourneyStore.lastEventResult() {
            showToast(result)
        } else {
            activeEvent = JourneyStore.todaysEvent()
        }
    }

    private func maybeOfferDailyEvent() {
        guard !eventDoneToday, !didOfferEvent, activeEvent == nil, !showCare, !showEditor else { return }
        didOfferEvent = true
        activeEvent = JourneyStore.todaysEvent()
    }

    private func resolveEvent(_ event: PetEvent, _ choice: PetEventChoice) {
        state = PetStore.update { current in
            current.apply(
                affection: choice.affection,
                exp: choice.exp,
                fullness: choice.fullness,
                id: current.selectedID
            )
        }
        care = CareStore.update { progress in
            progress.coins = max(0, progress.coins + choice.coins)
            let id = state.selectedID
            let clean = progress.clean(id)
            progress.setClean(id, clean + choice.clean)
            progress.addDiary("\(event.title)：\(choice.result)")
        }
        JourneyStore.markEventDone(choice.result)
        eventDoneToday = true
        PetDirector.shared.sync(state)
        showToast(choice.affection >= 0 ? "她好像更亲近你了" : "她把这件事记下了")
        syncStage()
    }

    /// 相伴满 7 / 30 / 100 / 365 天时，给一次纪念礼物
    private func checkAnniversary() {
        let days = PetTogetherStore.days(fallback: care.diary.last?.date)
        guard let milestone = PetTogetherStore.pending(days: days) else { return }
        PetTogetherStore.markCelebrated(milestone)

        let reward = PetTogetherStore.reward(for: milestone)
        care = CareStore.update { progress in
            progress.coins += reward.coins
            progress.addDiary("相伴第 \(milestone) 天：\(reward.line)")
        }
        state = PetStore.update { current in
            current.apply(affection: reward.affection, exp: 10)
        }
        PetDirector.shared.sync(state)

        didOfferEvent = true
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        SoundPlayer.shared.play("pop")
        withAnimation(.easeOut(duration: 0.3)) { showSplash = false }
        withAnimation(.spring(response: 0.45, dampingFraction: 0.8)) {
            anniversary = milestone
        }
    }

    /// 亲密度跨过阶段线时，给她一个正式的进阶
    private func syncStage(celebrate: Bool = true) {
        let id = state.selectedID
        let stage = PetStage.stage(for: state.hero.affection)
        let index = stage.id
        let seen = JourneyStore.seenStage(id)
        JourneyStore.markStage(id, index)
        guard celebrate, let seen, index > seen else { return }

        var reward: String?
        if !JourneyStore.hasStageReward(id, index) {
            JourneyStore.markStageReward(id, index)
            let coins = 30 + min(index, 30) * 10
            care = CareStore.update { $0.coins += coins }
            reward = "🪙 +\(coins) 金币"
        }

        UINotificationFeedbackGenerator().notificationOccurred(.success)
        SoundPlayer.shared.play("pop")
        withAnimation(.spring(response: 0.45, dampingFraction: 0.8)) {
            stageReward = reward
            newStage = stage
        }
    }

    /// 投喂 C 位：组件、锁屏、App 内共用这一条路径
    private func feedHero() {
        let before = state.hero.level
        withAnimation(.spring(response: 0.35, dampingFraction: 0.7)) {
            state = PetStore.update { current in
                let id = current.selectedID
                current.feed(id)
            }
        }
        care = CareStore.update { progress in
            progress.bump(.feed)
            progress.coins += 2
            progress.addDiary("给\(state.heroName)喂了一口")
        }
        setTempMood(.eating, for: 2.6)
        SoundPlayer.shared.play("eat")
        room.feed()
        PetDirector.shared.react(.eat, prop: .bowl, ticks: 8)
        PetDirector.shared.sync(state)
        if state.hero.level > before {
            room.celebrate()
            showToast("升级啦！Lv.\(state.hero.level)")
        } else {
            showToast("好吃！经验 +12")
        }
        syncStage()
    }

    /// 房间家具互动：计入每日「在房间里陪她」任务，前 3 次每天加一点经验和金币
    private func roomMoment(_ place: String) {
        let quest = QuestCatalog.daily.first { $0.kind == .room }
        let before = quest.map { care.progress($0) } ?? 0
        let target = quest?.target ?? 3
        let rewarded = before < target

        state = PetStore.update { current in
            let id = current.selectedID
            current.touch(id)
            if rewarded {
                current.gainExp(2, id: id)
            }
        }

        let name = state.heroName
        care = CareStore.update { progress in
            progress.bump(.room)
            if rewarded {
                progress.coins += 1
                progress.addDiary("在\(place)边陪了一会儿\(name)")
            }
        }
        PetDirector.shared.sync(state)
    }

    /// 摸摸 C 位：戳她、按按钮、锁屏上点，都走这一条
    private func patHero() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        let before = state.hero.level
        let beforeAffection = state.hero.affection
        withAnimation(.spring(response: 0.35, dampingFraction: 0.7)) {
            state = PetStore.update { current in
                let id = current.selectedID
                current.pat(id)
            }
        }
        care = CareStore.update { progress in
            progress.bump(.pat)
            progress.coins += 1
        }
        SoundPlayer.shared.play("pop")
        setTempMood(.happy, for: 2.0)
        room.pat()
        PetDirector.shared.react(.wave, prop: .heart, ticks: 4)
        PetDirector.shared.sync(state)

        // 4 秒内连戳 5 下，她会生气
        tapTimes.append(Date())
        tapTimes = tapTimes.filter { Date().timeIntervalSince($0) < 4 }
        var gotAngry = false
        if tapTimes.count >= 5 {
            tapTimes.removeAll()
            gotAngry = true
            setTempMood(.angry, for: 2.6)
            room.angry()
        }

        if state.hero.level > before {
            room.celebrate()
            showToast("升级啦！Lv.\(state.hero.level)")
        } else if gotAngry {
            showToast("别戳啦，她生气了")
        } else if state.hero.affection > beforeAffection {
            showToast("摸摸头，亲密 +\(state.hero.affection - beforeAffection)")
        } else {
            showToast("今天的心意已经满了，明天再摸")
        }
        syncStage()
    }

    /// 玩球：把球丢出去，她会跑去追
    private func playHero() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        SoundPlayer.shared.play("pop")
        let before = state.hero.level
        state = PetStore.update { current in
            let id = current.selectedID
            current.play(id)
        }
        room.play()
        if state.hero.level > before {
            room.celebrate()
            showToast("升级啦！Lv.\(state.hero.level)")
        } else {
            showToast("球丢出去啦")
        }
        syncStage()
    }

    /// 举高高：拎到半空停一下
    private func liftHero() {
        UIImpactFeedbackGenerator(style: .rigid).impactOccurred()
        SoundPlayer.shared.play("whoosh")
        state = PetStore.update { current in
            current.pat(current.selectedID)
        }
        setTempMood(.happy, for: 2.0)
        room.liftUp()
        PetDirector.shared.react(.wave, prop: .spark, ticks: 4)
        PetDirector.shared.sync(state)
        showToast("举高高——")
        syncStage()
    }

    /// 哄睡：回小窝趴一会儿
    private func sootheHero() {
        UIImpactFeedbackGenerator(style: .soft).impactOccurred()
        SoundPlayer.shared.play("whoosh")
        state = PetStore.update { current in
            let id = current.selectedID
            current.touch(id)
        }
        setTempMood(.sleeping, for: 4.0)
        room.sleep()
        PetDirector.shared.react(.sleep, prop: .zzz, ticks: 10)
        PetDirector.shared.sync(state)
        showToast("小声一点，她睡着了")
    }

    /// 逗她：假装生气
    private func teaseHero() {
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        SoundPlayer.shared.play("pop")
        state = PetStore.update { current in
            let id = current.selectedID
            current.touch(id)
        }
        setTempMood(.angry, for: 1.6)
        room.tease()
        PetDirector.shared.react(.dizzy, prop: .sweat, ticks: 3)
        PetDirector.shared.sync(state)
    }

    /// 抱抱
    private func hugHero() {
        UIImpactFeedbackGenerator(style: .soft).impactOccurred()
        SoundPlayer.shared.play("pop")
        let before = state.hero.level
        state = PetStore.update { current in
            current.pat(current.selectedID)
            current.pat(current.selectedID)
        }
        setTempMood(.happy, for: 2.6)
        room.hug()
        PetDirector.shared.react(.wave, prop: .heart, ticks: 6)
        PetDirector.shared.sync(state)
        if state.hero.level > before {
            room.celebrate()
            showToast("升级啦！Lv.\(state.hero.level)")
        } else {
            showToast("抱抱～")
        }
        syncStage()
    }

    /// 一排明牌互动，不用猜手势
    private var interactionBar: some View {
        HStack(spacing: 8) {
            interactionButton("逗她", icon: "sparkles") { teaseHero() }
            interactionButton("抱抱", icon: "heart.fill") { hugHero() }
            interactionButton("举高高", icon: "arrow.up.circle.fill") { liftHero() }
            interactionButton("哄睡", icon: "moon.zzz.fill") { sootheHero() }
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
        if visitingID == nil {
            enterHome(state.selectedID)
        }
        switch action {
        case .feed:
            feedHero()
        case .pat:
            patHero()
        }
    }

    private func openEditor() {
        draftName = state.name(of: state.selectedID)
        draftOwner = state.ownerName
        draftSkin = state.skins[state.selectedID] ?? ""
        showEditor = true
    }

    /// 去她自己的家：只带她一个人，不把别人也搬进来
    private func enterHome(_ id: String) {
        guard CharacterCatalog.profile(id) != nil else { return }
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        state = PetStore.update { current in
            current.focus(id)
        }
        withAnimation(.easeOut(duration: 0.2)) { visitingID = id }
        room.reset()
        checkAnniversary()
        if !eventDoneToday {
            Task {
                try? await Task.sleep(nanoseconds: 1_400_000_000)
                guard visitingID == id else { return }
                maybeOfferDailyEvent()
            }
        }
        PetDirector.shared.sync(state)
        if activity != nil {
            Task { await restartCompanion() }
        }
    }

    /// 从她家回我家；房间里不留下任何角色
    private func goHome() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        showTalkMenu = false
        dossierID = nil
        room.stop()
        withAnimation(.easeInOut(duration: 0.2)) { visitingID = nil }
    }

    /// 从自家大门出去：先落到自己家所在的街区，而不是一上来就是市级地图
    private func openLocalMap() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        showLocalMap = true
    }

    private func showToast(_ text: String) {
        withAnimation { toast = text }
        Task {
            try? await Task.sleep(nanoseconds: 1_800_000_000)
            withAnimation { toast = nil }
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
    private func refreshBriefing() async {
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
    }

    private func applyProfile(_ newName: String, _ newOwner: String, _ newSkin: String) {
        state = PetStore.update { current in
            let id = current.selectedID
            current.rename(id, to: newName, owner: newOwner)
            if newSkin.isEmpty {
                current.skins[id] = nil
            } else {
                current.skins[id] = newSkin
            }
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

        // 用用户改过的名字，灵动岛横幅第一位就是她现在的名字
        let title = state.lineup.map { state.name(of: $0) }.joined(separator: " · ")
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
    @State private var skin: String
    @State private var showLockHint = false
    let characterID: String
    let affection: Int
    let onSave: (String, String, String) -> Void

    init(name: String, owner: String, characterID: String, skin: String,
         affection: Int, onSave: @escaping (String, String, String) -> Void) {
        _name = State(initialValue: name)
        _owner = State(initialValue: owner)
        _skin = State(initialValue: skin)
        self.characterID = characterID
        self.affection = affection
        self.onSave = onSave
    }

    private var skinOptions: [PetSkinCatalog.Option] {
        PetSkinCatalog.options(for: characterID)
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
                if !skinOptions.isEmpty {
                    Section("她的造型") {
                        HStack(spacing: 10) {
                            ForEach(skinOptions) { option in
                                skinCard(option)
                            }
                        }
                        .padding(.vertical, 2)
                        if showLockHint {
                            Text("再陪陪她，亲密度到「亲近」就能换上旧版女仆。")
                                .font(.footnote)
                                .foregroundStyle(PetTheme.mid)
                        }
                    }
                }
                Section {
                    Text(footnote)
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
                        onSave(name, owner, skin)
                        dismiss()
                    }
                }
            }
        }
        .presentationDetents([.medium, .large])
    }

    private var footnote: String {
        let base = "名字和造型只改当前站 C 位的这位，每个角色可以单独设置。改完 App 里立刻生效。"
        guard !skinOptions.isEmpty else { return base }
        if affection >= PetSkinCatalog.maidUnlock {
            return base + "旧版女仆已解锁。"
        }
        let gap = PetSkinCatalog.maidUnlock - affection
        return base + "旧版女仆还要 \(gap) 点亲密度，到「亲近」解锁。"
    }

    private func skinCard(_ option: PetSkinCatalog.Option) -> some View {
        let unlocked = PetSkinCatalog.isUnlocked(option.id, for: characterID, affection: affection)
        let selected = skin == option.id
        let owned = unlocked || selected

        return Button {
            if owned {
                withAnimation(.easeOut(duration: 0.15)) {
                    skin = option.id
                    showLockHint = false
                }
            } else {
                UIImpactFeedbackGenerator(style: .soft).impactOccurred()
                withAnimation(.easeOut(duration: 0.15)) { showLockHint = true }
            }
        } label: {
            VStack(spacing: 4) {
                Text(option.name)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(owned ? 0.9 : 0.45))
                Text(selected ? "正在用" : (unlocked ? "可切换" : "亲密度 \(option.unlock) 解锁"))
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
            .background(
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .fill(selected ? PetTheme.mid.opacity(0.14) : Color(uiColor: .secondarySystemBackground))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .stroke(selected ? PetTheme.mid : .clear, lineWidth: 1.5)
            )
            .overlay(alignment: .topTrailing) {
                if !unlocked {
                    Image(systemName: "lock.fill")
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.4))
                        .padding(7)
                }
            }
        }
        .buttonStyle(.plain)
    }
}

private struct ActionButton: View {
    let title: String
    let icon: String
    var highlighted: Bool = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 5) {
                Image(systemName: icon).font(.system(size: 15, weight: .semibold))
                Text(title).font(.system(size: 10, weight: .medium))
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .background(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .fill(highlighted ? PetTheme.mid : .white.opacity(0.75))
            )
            .foregroundStyle(highlighted ? .white : PetTheme.deep.opacity(0.85))
        }
        .buttonStyle(.plain)
    }
}

#Preview {
    ContentView()
}
