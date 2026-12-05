import SwiftUI
import UIKit

// MARK: - 手机里的 App

/// 手机主屏上的 App。真正做出来的只有汐信、天气和设置，其他先占个位。
enum PhoneApp: String, CaseIterable, Identifiable, Equatable {
    case chat
    case photos
    case weather
    case calendar
    case music
    case notes
    case maps
    case settings
    case camera
    case clock
    case store
    case health
    case phone
    case safari
    case wallet
    case files
    case calculator
    case voiceMemos
    case books
    case podcasts
    case translate
    case shortcuts
    case stocks
    case tips
    case journal

    var id: String { rawValue }

    static let grid: [PhoneApp] = [
        .chat, .photos, .weather, .calendar,
        .music, .notes, .maps, .settings,
        .camera, .clock, .store, .health,
        .calculator, .voiceMemos, .books, .podcasts,
        .translate, .shortcuts, .stocks, .tips,
        .journal
    ]

    static let dock: [PhoneApp] = [.phone, .safari, .wallet, .files]

    var title: String {
        switch self {
        case .chat: return "汐信"
        case .photos: return "相册"
        case .weather: return "天气"
        case .calendar: return "日历"
        case .music: return "音乐"
        case .notes: return "备忘录"
        case .maps: return "地图"
        case .settings: return "设置"
        case .camera: return "相机"
        case .clock: return "时钟"
        case .store: return "商店"
        case .health: return "健康"
        case .phone: return "电话"
        case .safari: return "浏览器"
        case .wallet: return "钱包"
        case .files: return "文件"
        case .calculator: return "计算器"
        case .voiceMemos: return "语音备忘录"
        case .books: return "图书"
        case .podcasts: return "播客"
        case .translate: return "翻译"
        case .shortcuts: return "快捷指令"
        case .stocks: return "股市"
        case .tips: return "提示"
        case .journal: return "小镇日报"
        }
    }

    var symbol: String {
        switch self {
        case .chat: return "ellipsis.bubble.fill"
        case .photos: return "photo.on.rectangle.angled"
        case .weather: return "cloud.sun.fill"
        case .calendar: return "calendar"
        case .music: return "music.note"
        case .notes: return "note.text"
        case .maps: return "map.fill"
        case .settings: return "gearshape.fill"
        case .camera: return "camera.fill"
        case .clock: return "clock.fill"
        case .store: return "bag.fill"
        case .health: return "heart.fill"
        case .phone: return "phone.fill"
        case .safari: return "safari.fill"
        case .wallet: return "wallet.pass.fill"
        case .files: return "folder.fill"
        case .calculator: return "plus.forwardslash.minus"
        case .voiceMemos: return "waveform"
        case .books: return "book.fill"
        case .podcasts: return "mic.fill"
        case .translate: return "globe"
        case .shortcuts: return "bolt.fill"
        case .stocks: return "chart.line.uptrend.xyaxis"
        case .tips: return "lightbulb.fill"
        case .journal: return "newspaper.fill"
        }
    }

    var colors: [Color] {
        switch self {
        case .chat:
            return [Color(red: 0.22, green: 0.74, blue: 0.70), Color(red: 0.16, green: 0.56, blue: 0.66)]
        case .photos:
            return [Color(red: 1.00, green: 0.72, blue: 0.38), Color(red: 0.96, green: 0.38, blue: 0.50)]
        case .weather:
            return [Color(red: 0.38, green: 0.70, blue: 0.98), Color(red: 0.22, green: 0.48, blue: 0.92)]
        case .calendar:
            return [Color(red: 1.00, green: 0.98, blue: 0.96), Color(red: 0.94, green: 0.91, blue: 0.87)]
        case .music:
            return [Color(red: 1.00, green: 0.44, blue: 0.56), Color(red: 0.92, green: 0.22, blue: 0.40)]
        case .notes:
            return [Color(red: 1.00, green: 0.87, blue: 0.36), Color(red: 0.98, green: 0.68, blue: 0.20)]
        case .maps:
            return [Color(red: 0.45, green: 0.82, blue: 0.51), Color(red: 0.20, green: 0.64, blue: 0.42)]
        case .settings:
            return [Color(red: 0.60, green: 0.63, blue: 0.70), Color(red: 0.39, green: 0.42, blue: 0.50)]
        case .camera:
            return [Color(red: 0.35, green: 0.37, blue: 0.42), Color(red: 0.12, green: 0.13, blue: 0.16)]
        case .clock:
            return [Color(red: 0.17, green: 0.18, blue: 0.20), Color(red: 0.04, green: 0.05, blue: 0.06)]
        case .store:
            return [Color(red: 0.29, green: 0.62, blue: 1.00), Color(red: 0.12, green: 0.36, blue: 0.92)]
        case .health:
            return [Color(red: 1.00, green: 0.48, blue: 0.55), Color(red: 0.88, green: 0.22, blue: 0.36)]
        case .phone:
            return [Color(red: 0.39, green: 0.82, blue: 0.46), Color(red: 0.14, green: 0.61, blue: 0.27)]
        case .safari:
            return [Color(red: 0.32, green: 0.72, blue: 1.00), Color(red: 0.10, green: 0.43, blue: 0.92)]
        case .wallet:
            return [Color(red: 0.25, green: 0.27, blue: 0.31), Color(red: 0.07, green: 0.08, blue: 0.10)]
        case .files:
            return [Color(red: 0.33, green: 0.68, blue: 1.00), Color(red: 0.17, green: 0.45, blue: 0.92)]
        case .calculator:
            return [Color(red: 0.33, green: 0.35, blue: 0.40), Color(red: 0.10, green: 0.11, blue: 0.14)]
        case .voiceMemos:
            return [Color(red: 0.34, green: 0.36, blue: 0.42), Color(red: 0.13, green: 0.14, blue: 0.18)]
        case .books:
            return [Color(red: 1.00, green: 0.63, blue: 0.30), Color(red: 0.92, green: 0.37, blue: 0.20)]
        case .podcasts:
            return [Color(red: 0.63, green: 0.48, blue: 0.95), Color(red: 0.42, green: 0.28, blue: 0.78)]
        case .translate:
            return [Color(red: 0.30, green: 0.72, blue: 0.98), Color(red: 0.13, green: 0.46, blue: 0.86)]
        case .shortcuts:
            return [Color(red: 0.48, green: 0.42, blue: 0.92), Color(red: 0.29, green: 0.22, blue: 0.72)]
        case .stocks:
            return [Color(red: 0.20, green: 0.22, blue: 0.25), Color(red: 0.06, green: 0.07, blue: 0.09)]
        case .tips:
            return [Color(red: 1.00, green: 0.78, blue: 0.28), Color(red: 0.98, green: 0.56, blue: 0.16)]
        case .journal:
            return [Color(red: 0.93, green: 0.80, blue: 0.54), Color(red: 0.78, green: 0.58, blue: 0.30)]
        }
    }
}

// MARK: - 手机

/// 手机：一个假装是真机的主屏，聊天、天气、设置都在里面。
struct PhoneView: View {
    @Environment(\.dismiss) private var dismiss
    @ObservedObject private var config = LLMConfigStore.shared
    @ObservedObject private var chats = ChatStore.shared
    @ObservedObject private var groups = GroupChatStore.shared
    @AppStorage("pet.soundOn") private var soundOn = true
    @State private var petState = PetStore.load()

    private enum Screen: Equatable {
        case home
        case chats
        case friends
        case me
        case moments
        case app(PhoneApp)
    }

    private enum PhoneTab {
        case chats
        case friends
        case me

        var screen: Screen {
            switch self {
            case .chats: return .chats
            case .friends: return .friends
            case .me: return .me
            }
        }
    }

    @State private var screen: Screen = .home
    @State private var chatWith: String?
    @State private var showGroup = false
    @State private var showModelSettings = false
    @State private var search = ""

    private var cast: [CharacterProfile] {
        CharacterCatalog.all.filter { !$0.locked }
    }

    var body: some View {
        ZStack(alignment: .topTrailing) {
            Color(red: 0.04, green: 0.05, blue: 0.08)
                .ignoresSafeArea()

            GeometryReader { geo in
                let width = min(geo.size.width - 24, (geo.size.height - 40) * 0.47)
                phone(width: width)
                    .frame(width: width, height: width * 2.06)
                    .position(x: geo.size.width / 2, y: geo.size.height / 2)
            }

            Button {
                dismiss()
            } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(.white.opacity(0.85))
                    .padding(9)
                    .background(Circle().fill(.white.opacity(0.14)))
            }
            .padding(.trailing, 18)
            .padding(.top, 6)
        }
        .onAppear {
            SoundPlayer.shared.isEnabled = soundOn
        }
        .ignoresSafeArea(.keyboard, edges: .bottom)
        .fullScreenCover(isPresented: Binding(
            get: { chatWith != nil },
            set: { if !$0 { chatWith = nil; petState = PetStore.load() } }
        )) {
            if let id = chatWith {
                ChatView(characterID: id)
            }
        }
        .fullScreenCover(isPresented: $showGroup) {
            GroupChatView()
        }
        .sheet(isPresented: $showModelSettings) {
            ModelSettingsView()
        }
    }

    // MARK: - 机身

    private func phone(width: CGFloat) -> some View {
        ZStack {
            RoundedRectangle(cornerRadius: width * 0.14, style: .continuous)
                .fill(Color(red: 0.075, green: 0.085, blue: 0.11))
                .overlay(
                    RoundedRectangle(cornerRadius: width * 0.14, style: .continuous)
                        .stroke(.white.opacity(0.14), lineWidth: 1)
                )
                .shadow(color: .black.opacity(0.55), radius: 28, y: 16)

            screenContent
                .clipShape(RoundedRectangle(cornerRadius: width * 0.115, style: .continuous))
                .padding(width * 0.022)

            Capsule()
                .fill(.black)
                .frame(width: width * 0.29, height: width * 0.062)
                .offset(y: -width * 2.06 / 2 + width * 0.085)

            Button {
                goHome()
            } label: {
                Capsule()
                    .fill(.black.opacity(0.23))
                    .frame(width: width * 0.34, height: 4)
                    .frame(width: width * 0.5, height: 22)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .offset(y: width * 2.06 / 2 - width * 0.06)
            .accessibilityLabel("回到主屏")
        }
    }

    @ViewBuilder
    private var screenContent: some View {
        ZStack {
            if screen == .home {
                PhoneWallpaper()
            } else {
                Color(red: 0.968, green: 0.955, blue: 0.945)
            }

            Group {
                switch screen {
                case .home:
                    homeScreen
                case .chats:
                    chatScreen
                case .friends:
                    friendScreen
                case .me:
                    meScreen
                case .moments:
                    SocialFeedView {
                        withAnimation(.spring(response: 0.34, dampingFraction: 0.88)) {
                            screen = .chats
                        }
                    }
                case .app(let app):
                    appScreen(app)
                }
            }
            .transition(.opacity.combined(with: .scale(scale: 0.985)))
        }
        .animation(.spring(response: 0.34, dampingFraction: 0.88), value: screen)
    }

    // MARK: - 主屏

    private var homeScreen: some View {
        VStack(spacing: 0) {
            statusBar

            ScrollView(showsIndicators: false) {
                VStack(spacing: 14) {
                    homeWidget
                    appGrid
                }
                .padding(.horizontal, 16)
                .padding(.top, 10)
                .padding(.bottom, 8)
            }

            Spacer(minLength: 0)

            searchPill
                .padding(.bottom, 8)

            dock
                .padding(.horizontal, 14)
                .padding(.bottom, 6)

            pageDots
                .padding(.bottom, 8)
        }
    }

    private var homeWidget: some View {
        TimelineView(.periodic(from: AppClock.now, by: 60)) { context in
            HStack(alignment: .top, spacing: 8) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(context.date, format: .dateTime.month(.wide).day())
                        .font(.system(size: 9, weight: .semibold))
                    Text(context.date, format: .dateTime.weekday(.wide))
                        .font(.system(size: 8))
                        .opacity(0.72)

                    Spacer(minLength: 0)

                    Text(greeting)
                        .font(.system(size: 15, weight: .bold))
                    Text("今天也在这里")
                        .font(.system(size: 8))
                        .opacity(0.72)
                }

                Spacer(minLength: 0)

                VStack(alignment: .trailing, spacing: 2) {
                    Text(weatherEmoji)
                        .font(.system(size: 26))
                    Text("\(tempHigh)°")
                        .font(.system(size: 21, weight: .bold, design: .rounded))
                    Text(placeName)
                        .font(.system(size: 8))
                        .opacity(0.72)
                }
            }
            .foregroundStyle(.white)
            .padding(14)
            .frame(height: 106)
            .background(
                RoundedRectangle(cornerRadius: 22, style: .continuous)
                    .fill(.white.opacity(0.14))
                    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 22, style: .continuous)
                    .stroke(.white.opacity(0.26), lineWidth: 1)
            )
            .shadow(color: .black.opacity(0.12), radius: 14, y: 7)
        }
    }

    private var appGrid: some View {
        LazyVGrid(
            columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 4),
            spacing: 14
        ) {
            ForEach(PhoneApp.grid) { app in
                appButton(app)
            }
        }
    }

    private func appButton(_ app: PhoneApp) -> some View {
        Button {
            open(app)
        } label: {
            VStack(spacing: 4) {
                ZStack(alignment: .topTrailing) {
                    PhoneAppIcon(app: app, size: 52)
                    if app == .chat, chatBadge > 0 {
                        badge(chatBadge)
                            .offset(x: 7, y: -6)
                    }
                }

                Text(app.title)
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(.white.opacity(0.96))
                    .shadow(color: .black.opacity(0.28), radius: 2, y: 1)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(PhoneIconButtonStyle())
    }

    private var dock: some View {
        HStack(spacing: 15) {
            ForEach(PhoneApp.dock) { app in
                Button {
                    open(app)
                } label: {
                    PhoneAppIcon(app: app, size: 52)
                }
                .buttonStyle(PhoneIconButtonStyle())
            }
        }
        .padding(.horizontal, 17)
        .padding(.vertical, 10)
        .background(
            RoundedRectangle(cornerRadius: 25, style: .continuous)
                .fill(.white.opacity(0.16))
                .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 25, style: .continuous))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 25, style: .continuous)
                .stroke(.white.opacity(0.24), lineWidth: 1)
        )
    }

    private var searchPill: some View {
        Button {
            withAnimation(.spring(response: 0.34, dampingFraction: 0.88)) {
                screen = .chats
            }
        } label: {
            HStack(spacing: 4) {
                Image(systemName: "magnifyingglass")
                    .font(.system(size: 8, weight: .semibold))
                Text("搜索")
                    .font(.system(size: 9, weight: .medium))
            }
            .foregroundStyle(.white.opacity(0.88))
            .frame(width: 92, height: 22)
            .background(Capsule().fill(.white.opacity(0.18)))
            .overlay(Capsule().stroke(.white.opacity(0.18), lineWidth: 0.6))
        }
        .buttonStyle(.plain)
    }

    private var pageDots: some View {
        Capsule()
            .fill(.white.opacity(0.9))
            .frame(width: 17, height: 4)
    }

    private var greeting: String {
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        if hour < 6 { return "凌晨了" }
        if hour < 11 { return "早上好" }
        if hour < 14 { return "中午好" }
        if hour < 18 { return "下午好" }
        return "晚上好"
    }

    private var weatherEmoji: String {
        petState.briefing.weatherEmoji ?? "☀️"
    }

    private var tempHigh: Int {
        petState.briefing.tempHigh ?? 23
    }

    private var tempLow: Int {
        petState.briefing.tempLow ?? 15
    }

    private var placeName: String {
        guard let place = petState.briefing.place, !place.isEmpty else { return "上海" }
        return place
    }

    private var chatBadge: Int {
        chats.totalUnread + groups.unreadCount
    }

    private func badge(_ count: Int) -> some View {
        Text(count > 99 ? "99+" : "\(count)")
            .font(.system(size: 8, weight: .bold, design: .rounded))
            .foregroundStyle(.white)
            .padding(.horizontal, count > 9 ? CGFloat(4) : CGFloat(0))
            .frame(minWidth: 15, minHeight: 15)
            .background(Capsule().fill(Color(red: 0.93, green: 0.24, blue: 0.25)))
            .overlay(Capsule().stroke(.white.opacity(0.9), lineWidth: 1.2))
    }

    private func open(_ app: PhoneApp) {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        withAnimation(.spring(response: 0.34, dampingFraction: 0.86)) {
            if app == .chat {
                screen = .chats
            } else {
                screen = .app(app)
            }
        }
    }

    private func goHome() {
        guard screen != .home else { return }
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        search = ""
        withAnimation(.spring(response: 0.34, dampingFraction: 0.88)) {
            screen = .home
        }
    }

    // MARK: - 状态栏

    private var statusBar: some View {
        TimelineView(.periodic(from: AppClock.now, by: 30)) { context in
            HStack {
                Text(context.date, format: .dateTime.hour().minute())
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.82))

                Spacer()

                HStack(spacing: 4) {
                    Text("5G")
                        .font(.system(size: 7, weight: .bold))
                    Image(systemName: "cellularbars")
                        .font(.system(size: 8, weight: .semibold))
                    Image(systemName: "wifi")
                        .font(.system(size: 8, weight: .semibold))
                    Image(systemName: "battery.100")
                        .font(.system(size: 11, weight: .medium))
                }
                .foregroundStyle(PetTheme.deep.opacity(0.68))
            }
            .padding(.horizontal, 18)
            .padding(.top, 10)
            .padding(.bottom, 2)
        }
    }

    // MARK: - 汐信

    private var chatScreen: some View {
        VStack(spacing: 0) {
            statusBar
            chatHeader
            searchField

            ScrollView(showsIndicators: false) {
                LazyVStack(spacing: 0) {
                    if showsGroup {
                        groupConversationRow
                    }

                    if !filteredCast.isEmpty {
                        sectionHeader("最近", trailing: "\(filteredCast.count)")
                    }

                    ForEach(filteredCast) { profile in
                        chatRow(profile)
                    }

                    if filteredCast.isEmpty {
                        emptySearch
                    }
                }
                .padding(.horizontal, 14)
                .padding(.bottom, 12)
            }

            phoneTabBar(selected: .chats)
        }
    }

    private var chatHeader: some View {
        HStack(alignment: .center, spacing: 8) {
            VStack(alignment: .leading, spacing: 1) {
                HStack(alignment: .firstTextBaseline, spacing: 5) {
                    Text("汐信")
                        .font(.system(size: 24, weight: .bold, design: .rounded))
                        .foregroundStyle(PetTheme.deep)
                    Text("TIDE")
                        .font(.system(size: 7, weight: .black))
                        .tracking(1.4)
                        .foregroundStyle(Color(red: 0.22, green: 0.62, blue: 0.62))
                }

                HStack(spacing: 4) {
                    Circle()
                        .fill(config.isReady ? Color(red: 0.28, green: 0.72, blue: 0.46) : Color.orange)
                        .frame(width: 5, height: 5)
                    Text(config.isReady ? (chatBadge > 0 ? "\(chatBadge) 条未读" : "和她们说说话") : "模型还没连接")
                        .font(.system(size: 8))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
            }

            Spacer()

            Button {
                withAnimation(.spring(response: 0.34, dampingFraction: 0.88)) {
                    screen = .moments
                }
            } label: {
                Image(systemName: "sparkles")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
                    .frame(width: 32, height: 32)
                    .background(Circle().fill(.white.opacity(0.9)))
            }
            .buttonStyle(.plain)

            Button {
                withAnimation(.spring(response: 0.34, dampingFraction: 0.88)) {
                    screen = .friends
                }
            } label: {
                Image(systemName: "square.and.pencil")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
                    .frame(width: 32, height: 32)
                    .background(Circle().fill(.white.opacity(0.9)))
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 16)
        .padding(.top, 4)
        .padding(.bottom, 8)
    }

    private var searchField: some View {
        HStack(spacing: 5) {
            Image(systemName: "magnifyingglass")
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.35))

            TextField("搜索聊天、联系人", text: $search)
                .font(.system(size: 11))
                .textInputAutocapitalization(.never)
                .disableAutocorrection(true)

            if !search.isEmpty {
                Button {
                    search = ""
                } label: {
                    Image(systemName: "xmark.circle.fill")
                        .font(.system(size: 11))
                        .foregroundStyle(PetTheme.deep.opacity(0.28))
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 10)
        .frame(height: 32)
        .background(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .fill(Color.black.opacity(0.055))
        )
        .padding(.horizontal, 14)
        .padding(.bottom, 8)
    }

    private var showsGroup: Bool {
        search.isEmpty || "海湾小镇".localizedCaseInsensitiveContains(search) || groupPreview.localizedCaseInsensitiveContains(search)
    }

    private var groupConversationRow: some View {
        Button {
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            showGroup = true
        } label: {
            HStack(spacing: 10) {
                groupAvatars

                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 5) {
                        Text("海湾小镇")
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(PetTheme.deep)
                        Text("临时群")
                            .font(.system(size: 8, weight: .medium))
                            .foregroundStyle(PetTheme.mid)
                            .padding(.horizontal, 5)
                            .padding(.vertical, 2)
                            .background(Capsule().fill(PetTheme.mid.opacity(0.10)))
                        Text("\(groups.memberIDs.count)人")
                            .font(.system(size: 8, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(0.34))
                    }
                    Text(groupPreview)
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.44))
                        .lineLimit(1)
                }

                Spacer(minLength: 0)

                VStack(alignment: .trailing, spacing: 4) {
                    Text(timeLabel(groups.messages.last?.date))
                        .font(.system(size: 8))
                        .foregroundStyle(PetTheme.deep.opacity(0.34))
                    HStack(spacing: 4) {
                        if groups.unreadCount > 0 {
                            badge(groups.unreadCount)
                        }
                        Image(systemName: "pin.fill")
                            .font(.system(size: 8))
                            .foregroundStyle(PetTheme.deep.opacity(0.22))
                    }
                }
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 9)
            .background(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .fill(.white.opacity(0.86))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .stroke(.white.opacity(0.8), lineWidth: 1)
            )
            .padding(.bottom, 8)
        }
        .buttonStyle(.plain)
    }

    private var groupAvatars: some View {
        let people = groups.memberIDs.compactMap { CharacterCatalog.profile($0) }
        let visible = Array((people.isEmpty ? cast : people).prefix(3))
        return ZStack {
            Circle()
                .fill(Color(red: 0.36, green: 0.72, blue: 0.53))
                .frame(width: 40, height: 40)

            ForEach(visible.indices, id: \.self) { index in
                let profile = visible[index]
                Image(profile.asset(for: .happy))
                    .resizable()
                    .scaledToFit()
                    .frame(width: 24, height: 24)
                    .background(Circle().fill(.white))
                    .clipShape(Circle())
                    .overlay(Circle().stroke(.white, lineWidth: 1.2))
                    .offset(x: CGFloat(index) * 10 - 10, y: 7)
            }
        }
        .frame(width: 42, height: 42)
        .clipShape(Circle())
    }

    private var groupPreview: String {
        guard let last = groups.messages.last else { return "还没人说话" }
        let who = last.isUser ? "你" : petState.name(of: last.speakerID ?? "")
        return "\(who)：\(last.text)"
    }

    private var filteredCast: [CharacterProfile] {
        let keyword = search.trimmingCharacters(in: .whitespacesAndNewlines)
        let list = cast.filter {
            keyword.isEmpty || petState.name(of: $0.id).localizedCaseInsensitiveContains(keyword)
        }
        return list.sorted {
            let left = chats.messages(for: $0.id).last?.date ?? .distantPast
            let right = chats.messages(for: $1.id).last?.date ?? .distantPast
            if left == right { return $0.id < $1.id }
            return left > right
        }
    }

    private func chatRow(_ profile: CharacterProfile) -> some View {
        let unread = chats.unreadCount(for: profile.id)
        let date = chats.messages(for: profile.id).last?.date

        return Button {
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            chatWith = profile.id
        } label: {
            HStack(spacing: 10) {
                avatar(profile, size: 42, online: CharacterDay.isAwake(profile.id))

                VStack(alignment: .leading, spacing: 3) {
                    Text(petState.name(of: profile.id))
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(PetTheme.deep)
                        .lineLimit(1)

                    Text(preview(for: profile.id))
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                        .lineLimit(1)
                }

                Spacer(minLength: 0)

                VStack(alignment: .trailing, spacing: 4) {
                    Text(timeLabel(date))
                        .font(.system(size: 8))
                        .foregroundStyle(PetTheme.deep.opacity(0.32))

                    if unread > 0 {
                        badge(unread)
                    } else {
                        Image(systemName: "chevron.right")
                            .font(.system(size: 7, weight: .bold))
                            .foregroundStyle(PetTheme.deep.opacity(0.14))
                    }
                }
            }
            .padding(.horizontal, 8)
            .padding(.vertical, 8)
            .background(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(.white.opacity(0.56))
            )
            .padding(.bottom, 4)
        }
        .buttonStyle(.plain)
    }

    private func preview(for id: String) -> String {
        guard let last = chats.messages(for: id).last else { return "还没聊过，打个招呼吧" }
        return (last.isUser ? "你：" : "") + last.text
    }

    private func sectionHeader(_ title: String, trailing: String? = nil) -> some View {
        HStack {
            Text(title)
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.38))
            Spacer()
            if let trailing {
                Text(trailing)
                    .font(.system(size: 8))
                    .foregroundStyle(PetTheme.deep.opacity(0.28))
            }
        }
        .padding(.horizontal, 4)
        .padding(.top, 2)
        .padding(.bottom, 5)
    }

    private var emptySearch: some View {
        VStack(spacing: 6) {
            Image(systemName: "magnifyingglass")
                .font(.system(size: 22))
                .foregroundStyle(PetTheme.deep.opacity(0.20))
            Text("没有找到这个人")
                .font(.system(size: 11))
                .foregroundStyle(PetTheme.deep.opacity(0.45))
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 38)
    }

    private func avatar(_ profile: CharacterProfile, size: CGFloat, online: Bool) -> some View {
        ZStack(alignment: .bottomTrailing) {
            Image(profile.asset(for: .happy))
                .resizable()
                .scaledToFit()
                .frame(width: size, height: size)
                .background(Circle().fill(.white.opacity(0.92)))
                .clipShape(Circle())
                .overlay(Circle().stroke(.white.opacity(0.8), lineWidth: 1))

            if online {
                Circle()
                    .fill(Color(red: 0.27, green: 0.78, blue: 0.48))
                    .frame(width: 9, height: 9)
                    .overlay(Circle().stroke(.white, lineWidth: 1.5))
                    .offset(x: 1, y: 1)
            }
        }
    }

    // MARK: - 通讯录

    private var friendScreen: some View {
        VStack(spacing: 0) {
            statusBar
            simpleHeader("通讯录", subtitle: "\(cast.count) 位居民")
            searchField

            ScrollView(showsIndicators: false) {
                LazyVStack(spacing: 6) {
                    ForEach(filteredCast) { profile in
                        friendRow(profile)
                    }
                    if filteredCast.isEmpty {
                        emptySearch
                    }
                }
                .padding(.horizontal, 14)
                .padding(.bottom, 12)
            }

            phoneTabBar(selected: .friends)
        }
    }

    private func friendRow(_ profile: CharacterProfile) -> some View {
        Button {
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            chatWith = profile.id
        } label: {
            HStack(spacing: 10) {
                avatar(profile, size: 44, online: CharacterDay.isAwake(profile.id))

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 5) {
                        Text(petState.name(of: profile.id))
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(PetTheme.deep)
                        Text(profile.subtitle)
                            .font(.system(size: 8))
                            .foregroundStyle(PetTheme.deep.opacity(0.35))
                            .lineLimit(1)
                    }
                    if let address = AddressBook.address(of: profile.id) {
                        HStack(spacing: 3) {
                            Image(systemName: "house.fill")
                                .font(.system(size: 7, weight: .semibold))
                            Text(address.short)
                                .font(.system(size: 8.5, weight: .medium))
                        }
                        .foregroundStyle(PetTheme.mid.opacity(0.75))
                    }
                    if let stop = DayPlanner.stop(for: profile.id, at: AppClock.now) {
                        HStack(spacing: 3) {
                            Image(systemName: "location.fill")
                                .font(.system(size: 7, weight: .semibold))
                            Text("\(stop.road.name) \(stop.spot.number) 号 · \(stop.activity)")
                                .font(.system(size: 8.5, weight: .medium))
                                .lineLimit(1)
                        }
                        .foregroundStyle(PetTheme.mid.opacity(0.9))
                    } else {
                        HStack(spacing: 3) {
                            Image(systemName: "moon.zzz.fill")
                                .font(.system(size: 7, weight: .semibold))
                            Text("此刻在家")
                                .font(.system(size: 8.5, weight: .medium))
                        }
                        .foregroundStyle(PetTheme.deep.opacity(0.4))
                    }
                    Text("\(CharacterDay.moment(for: profile.id).emoji) \(CharacterDay.moment(for: profile.id).title)")
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.46))
                        .lineLimit(1)
                }

                Spacer(minLength: 0)

                Image(systemName: "bubble.left.fill")
                    .font(.system(size: 11))
                    .foregroundStyle(PetTheme.mid.opacity(0.7))
            }
            .padding(9)
            .background(
                RoundedRectangle(cornerRadius: 15, style: .continuous)
                    .fill(.white.opacity(0.62))
            )
        }
        .buttonStyle(.plain)
    }

    // MARK: - 我

    private var meScreen: some View {
        VStack(spacing: 0) {
            statusBar
            simpleHeader("我", subtitle: "海湾小镇 · 居民")

            ScrollView(showsIndicators: false) {
                VStack(spacing: 12) {
                    meCard
                    settingsGroup {
                        settingsRow("模型设置", icon: "brain.head.profile", value: config.isReady ? "已连接" : "未连接", action: {
                            showModelSettings = true
                        })
                        Divider().padding(.leading, 38)
                        soundRow
                    }
                    settingsGroup {
                        settingsRow("关于汐信", icon: "info.circle", value: appVersion)
                        Divider().padding(.leading, 38)
                        settingsRow("手机型号", icon: "iphone", value: "AIPet Phone")
                    }
                }
                .padding(.horizontal, 14)
                .padding(.bottom, 12)
            }

            phoneTabBar(selected: .me)
        }
    }

    private var meCard: some View {
        HStack(spacing: 12) {
            if let profile = CharacterCatalog.profile(petState.selectedID) {
                avatar(profile, size: 54, online: false)
            }

            VStack(alignment: .leading, spacing: 3) {
                Text(petState.ownerName)
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(PetTheme.deep)
                Text("和 \(petState.heroName) 住在这个小镇")
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
                Text("Lv.\(petState.hero.level) · 亲密 \(petState.hero.affection)")
                    .font(.system(size: 8))
                    .foregroundStyle(PetTheme.mid.opacity(0.7))
            }

            Spacer(minLength: 0)
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.78))
        )
    }

    // MARK: - 天气

    private var weatherScreen: some View {
        VStack(spacing: 0) {
            statusBar
            appNavBar(.weather)

            ScrollView(showsIndicators: false) {
                VStack(spacing: 12) {
                    VStack(spacing: 6) {
                        Text(placeName)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(.white.opacity(0.88))
                        Text("\(tempHigh)°")
                            .font(.system(size: 62, weight: .thin, design: .rounded))
                            .foregroundStyle(.white)
                        Text("\(weatherEmoji)  今天 · 空气不错")
                            .font(.system(size: 11))
                            .foregroundStyle(.white.opacity(0.85))
                        HStack(spacing: 12) {
                            Text("最高 \(tempHigh)°")
                            Text("最低 \(tempLow)°")
                        }
                        .font(.system(size: 9))
                        .foregroundStyle(.white.opacity(0.72))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 18)
                    .background(
                        RoundedRectangle(cornerRadius: 24, style: .continuous)
                            .fill(
                                LinearGradient(
                                    colors: [
                                        Color(red: 0.38, green: 0.70, blue: 0.98),
                                        Color(red: 0.25, green: 0.48, blue: 0.90)
                                    ],
                                    startPoint: .topLeading,
                                    endPoint: .bottomTrailing
                                )
                            )
                    )

                    weatherCard(title: "接下来", rows: [
                        ("现在", weatherEmoji, "\(tempHigh)°"),
                        ("15:00", "⛅️", "\(max(tempLow, tempHigh - 2))°"),
                        ("16:00", "🌤️", "\(max(tempLow, tempHigh - 3))°"),
                        ("17:00", "🌥️", "\(tempLow + 2)°"),
                        ("18:00", "🌙", "\(tempLow)°")
                    ])

                    weatherCard(title: "今天", rows: [
                        ("日出", "🌅", "06:12"),
                        ("日落", "🌇", "17:38"),
                        ("湿度", "💧", "62%"),
                        ("风", "🍃", "东南风 2 级")
                    ])
                }
                .padding(14)
            }
        }
    }

    private func weatherCard(title: String, rows: [(String, String, String)]) -> some View {
        VStack(alignment: .leading, spacing: 9) {
            Text(title)
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.38))

            ForEach(rows.indices, id: \.self) { index in
                let row = rows[index]
                HStack(spacing: 8) {
                    Text(row.1)
                        .font(.system(size: 13))
                    Text(row.0)
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                    Spacer()
                    Text(row.2)
                        .font(.system(size: 10, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.75))
                }
            }
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(.white.opacity(0.72))
        )
    }

    // MARK: - 设置

    private var settingsScreen: some View {
        VStack(spacing: 0) {
            statusBar
            appNavBar(.settings)

            ScrollView(showsIndicators: false) {
                VStack(spacing: 12) {
                    settingsGroup {
                        settingsRow("模型设置", icon: "brain.head.profile", value: config.isReady ? "已连接" : "未连接", action: {
                            showModelSettings = true
                        })
                        Divider().padding(.leading, 38)
                        soundRow
                    }

                    settingsGroup {
                        settingsRow("聊天字体", icon: "textformat.size", value: "标准")
                        Divider().padding(.leading, 38)
                        settingsRow("聊天背景", icon: "photo", value: "暖白")
                    }

                    settingsGroup {
                        settingsRow("版本", icon: "info.circle", value: appVersion)
                        Divider().padding(.leading, 38)
                        settingsRow("开发者", icon: "hammer", value: "AIPet")
                    }
                }
                .padding(.horizontal, 14)
                .padding(.bottom, 12)
            }
        }
    }

    private var soundRow: some View {
        HStack(spacing: 9) {
            Image(systemName: "speaker.wave.2.fill")
                .font(.system(size: 12, weight: .semibold))
                .foregroundStyle(PetTheme.mid)
                .frame(width: 22)

            Text("声音")
                .font(.system(size: 12))
                .foregroundStyle(PetTheme.deep)

            Spacer()

            Toggle("", isOn: Binding(
                get: { soundOn },
                set: { value in
                    soundOn = value
                    SoundPlayer.shared.isEnabled = value
                    if value { SoundPlayer.shared.play("pop") }
                }
            ))
            .labelsHidden()
            .scaleEffect(0.76)
        }
        .padding(.horizontal, 10)
        .frame(height: 38)
    }

    private func settingsGroup<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        VStack(spacing: 0) {
            content()
        }
        .background(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(.white.opacity(0.72))
        )
    }

    private func settingsRow(
        _ title: String,
        icon: String,
        value: String,
        action: (() -> Void)? = nil
    ) -> some View {
        Button {
            action?()
        } label: {
            HStack(spacing: 9) {
                Image(systemName: icon)
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
                    .frame(width: 22)

                Text(title)
                    .font(.system(size: 12))
                    .foregroundStyle(PetTheme.deep)

                Spacer()

                Text(value)
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.35))

                if action != nil {
                    Image(systemName: "chevron.right")
                        .font(.system(size: 8, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.18))
                }
            }
            .padding(.horizontal, 10)
            .frame(height: 38)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(action == nil)
    }

    private var appVersion: String {
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.1"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "18"
        return "\(version) (\(build))"
    }

    // MARK: - App 页面

    @ViewBuilder
    private func appScreen(_ app: PhoneApp) -> some View {
        switch app {
        case .weather:
            weatherScreen
        case .settings:
            settingsScreen
        case .journal:
            journalScreen
        default:
            VStack(spacing: 0) {
                statusBar
                appNavBar(app)
                placeholderScreen(app)
            }
        }
    }

    private var journalScreen: some View {
        VStack(spacing: 0) {
            statusBar
            appNavBar(.journal)
            TownReportFeed(days: TownSimEngine.recentDays(TownSimStore.load(), count: 7))
            Spacer(minLength: 0)
        }
    }

    private func appNavBar(_ app: PhoneApp) -> some View {
        HStack(spacing: 8) {
            Button {
                goHome()
            } label: {
                Image(systemName: "chevron.left")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.mid)
                    .frame(width: 26, height: 26)
                    .background(Circle().fill(.white.opacity(0.72)))
            }
            .buttonStyle(.plain)

            Text(app.title)
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(PetTheme.deep)

            Spacer()

            Image(systemName: app.symbol)
                .font(.system(size: 12, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.25))
        }
        .padding(.horizontal, 16)
        .padding(.top, 4)
        .padding(.bottom, 8)
    }

    private func placeholderScreen(_ app: PhoneApp) -> some View {
        VStack(spacing: 10) {
            Spacer()

            PhoneAppIcon(app: app, size: 78)

            Text(app.title)
                .font(.system(size: 19, weight: .bold))
                .foregroundStyle(PetTheme.deep)
                .padding(.top, 4)

            Text("这个 App 还在装修")
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.52))

            Text("先回主屏，或者去汐信找她们。")
                .font(.system(size: 10))
                .foregroundStyle(PetTheme.deep.opacity(0.36))

            Button {
                goHome()
            } label: {
                Text("回主屏")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 18)
                    .padding(.vertical, 8)
                    .background(Capsule().fill(PetTheme.mid))
            }
            .buttonStyle(.plain)
            .padding(.top, 6)

            Spacer()
        }
        .frame(maxWidth: .infinity)
        .padding(.horizontal, 20)
    }

    // MARK: - 标题 / 标签栏

    private func simpleHeader(_ title: String, subtitle: String) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Text(title)
                .font(.system(size: 22, weight: .bold, design: .rounded))
                .foregroundStyle(PetTheme.deep)
            Text(subtitle)
                .font(.system(size: 8))
                .foregroundStyle(PetTheme.deep.opacity(0.35))
            Spacer()
        }
        .padding(.horizontal, 16)
        .padding(.top, 4)
        .padding(.bottom, 8)
    }

    private func phoneTabBar(selected: PhoneTab) -> some View {
        HStack(spacing: 0) {
            tabItem("消息", icon: "bubble.left.fill", tab: .chats, selected: selected, badge: chatBadge)
            tabItem("通讯录", icon: "person.2.fill", tab: .friends, selected: selected, badge: 0)
            tabItem("我", icon: "person.crop.circle.fill", tab: .me, selected: selected, badge: 0)
        }
        .padding(.top, 7)
        .padding(.bottom, 16)
        .background(.ultraThinMaterial)
        .overlay(alignment: .top) {
            Rectangle()
                .fill(PetTheme.deep.opacity(0.06))
                .frame(height: 0.5)
        }
    }

    private func tabItem(
        _ title: String,
        icon: String,
        tab: PhoneTab,
        selected: PhoneTab,
        badge: Int
    ) -> some View {
        let active = tab.screen == selected.screen
        return Button {
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            withAnimation(.spring(response: 0.32, dampingFraction: 0.88)) {
                screen = tab.screen
            }
        } label: {
            VStack(spacing: 3) {
                ZStack(alignment: .topTrailing) {
                    Image(systemName: icon)
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(active ? PetTheme.mid : PetTheme.deep.opacity(0.28))
                    if badge > 0 {
                        Circle()
                            .fill(Color(red: 0.93, green: 0.24, blue: 0.25))
                            .frame(width: 5, height: 5)
                            .offset(x: 4, y: -2)
                    }
                }
                Text(title)
                    .font(.system(size: 8, weight: active ? .semibold : .regular))
                    .foregroundStyle(active ? PetTheme.mid : PetTheme.deep.opacity(0.32))
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
    }

    // MARK: - 时间

    private static let clockFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm"
        return formatter
    }()

    private static let shortDateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "M/d"
        return formatter
    }()

    private static let weekdayFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "EEE"
        return formatter
    }()

    private func timeLabel(_ date: Date?) -> String {
        guard let date else { return "" }
        let calendar = Calendar.current
        if calendar.isDateInToday(date) {
            return Self.clockFormatter.string(from: date)
        }
        if calendar.isDateInYesterday(date) {
            return "昨天"
        }
        if let days = calendar.dateComponents([.day], from: date, to: .now).day, days < 7 {
            return Self.weekdayFormatter.string(from: date)
        }
        return Self.shortDateFormatter.string(from: date)
    }
}

// MARK: - 图标 / 壁纸 / 按钮手感

private struct PhoneAppIcon: View {
    let app: PhoneApp
    let size: CGFloat

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: size * 0.23, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: app.colors,
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )

            if app == .chat {
                chatGlyph
            } else if app == .calendar {
                calendarGlyph
            } else if app == .clock {
                clockGlyph
            } else {
                Image(systemName: app.symbol)
                    .font(.system(size: size * 0.38, weight: .semibold))
                    .foregroundStyle(.white)
                    .shadow(color: .black.opacity(0.12), radius: 1, y: 1)
            }
        }
        .frame(width: size, height: size)
        .overlay(
            RoundedRectangle(cornerRadius: size * 0.23, style: .continuous)
                .stroke(.white.opacity(0.22), lineWidth: 0.8)
        )
        .shadow(color: .black.opacity(0.18), radius: 5, y: 3)
    }

    private var chatGlyph: some View {
        ZStack {
            Circle()
                .fill(.white.opacity(0.13))
                .frame(width: size * 0.76, height: size * 0.76)
                .offset(x: size * 0.12, y: -size * 0.12)

            Image(systemName: "ellipsis.bubble.fill")
                .font(.system(size: size * 0.42, weight: .semibold))
                .foregroundStyle(.white)
                .shadow(color: .black.opacity(0.14), radius: 1.5, y: 1)
        }
    }

    private var calendarGlyph: some View {
        let day = Calendar.current.component(.day, from: AppClock.now)
        let month = Calendar.current.component(.month, from: AppClock.now)
        return VStack(spacing: 0) {
            Text("\(month)月")
                .font(.system(size: size * 0.115, weight: .bold))
                .foregroundStyle(Color(red: 0.88, green: 0.23, blue: 0.24))
                .padding(.top, size * 0.13)
            Text("\(day)")
                .font(.system(size: size * 0.3, weight: .bold, design: .rounded))
                .foregroundStyle(Color(red: 0.13, green: 0.14, blue: 0.16))
            Spacer(minLength: 0)
        }
        .frame(width: size * 0.78, height: size * 0.78)
        .background(
            RoundedRectangle(cornerRadius: size * 0.09, style: .continuous)
                .fill(.white)
        )
    }

    private var clockGlyph: some View {
        ZStack {
            Circle()
                .fill(.white)
                .frame(width: size * 0.7, height: size * 0.7)
            Text(Self.clockText)
                .font(.system(size: size * 0.16, weight: .bold, design: .rounded))
                .foregroundStyle(Color(red: 0.10, green: 0.11, blue: 0.13))
        }
    }

    private static var clockText: String {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm"
        return formatter.string(from: AppClock.now)
    }
}

private struct PhoneWaveShape: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: 0, y: rect.height * 0.42))
        path.addCurve(
            to: CGPoint(x: rect.width, y: rect.height * 0.34),
            control1: CGPoint(x: rect.width * 0.28, y: rect.height * 0.18),
            control2: CGPoint(x: rect.width * 0.68, y: rect.height * 0.56)
        )
        path.addLine(to: CGPoint(x: rect.width, y: rect.height))
        path.addLine(to: CGPoint(x: 0, y: rect.height))
        path.closeSubpath()
        return path
    }
}

private struct PhoneWallpaper: View {
    var body: some View {
        GeometryReader { geo in
            ZStack {
                LinearGradient(
                    colors: [
                        Color(red: 0.99, green: 0.80, blue: 0.70),
                        Color(red: 0.94, green: 0.72, blue: 0.77),
                        Color(red: 0.56, green: 0.65, blue: 0.85),
                        Color(red: 0.24, green: 0.34, blue: 0.54)
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )

                Circle()
                    .fill(Color(red: 1.00, green: 0.87, blue: 0.57).opacity(0.75))
                    .frame(width: geo.size.width * 0.72, height: geo.size.width * 0.72)
                    .blur(radius: 26)
                    .offset(x: geo.size.width * 0.24, y: -geo.size.height * 0.27)

                Circle()
                    .fill(Color(red: 0.42, green: 0.76, blue: 0.84).opacity(0.34))
                    .frame(width: geo.size.width * 0.90, height: geo.size.width * 0.90)
                    .blur(radius: 34)
                    .offset(x: -geo.size.width * 0.32, y: geo.size.height * 0.04)

                PhoneWaveShape()
                    .fill(.white.opacity(0.12))
                    .frame(height: geo.size.height * 0.25)
                    .offset(y: geo.size.height * 0.19)

                PhoneWaveShape()
                    .fill(Color(red: 0.12, green: 0.20, blue: 0.36).opacity(0.36))
                    .frame(height: geo.size.height * 0.28)
                    .offset(y: geo.size.height * 0.24)
                    .scaleEffect(x: 1.1, y: 1, anchor: .center)

                LinearGradient(
                    colors: [.clear, .black.opacity(0.20)],
                    startPoint: .center,
                    endPoint: .bottom
                )
            }
        }
    }
}

private struct PhoneIconButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.90 : 1)
            .animation(.spring(response: 0.24, dampingFraction: 0.68), value: configuration.isPressed)
    }
}
