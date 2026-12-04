import SwiftUI
import Combine

/// 栖澜市大世界：市 → 区县 → 镇街。市/区县只显示 AI 娘的小头像，
/// 只有进入海湾小镇才切到 TownMapView 的全身立绘。
struct WorldMapView: View {
    let state: PetState
    @Binding var care: CareProgress
    let pixel: Bool
    var onSelect: (String) -> Void
    var onClose: () -> Void

    @State private var stack: [WorldRegion] = [WorldCatalog.city]
    @State private var zoom: CGFloat = 1.4
    @State private var lastZoom: CGFloat = 1.4
    @State private var didFit = false
    @State private var headRegion: WorldRegion?
    @State private var previewRegion: WorldRegion?
    @State private var toast: String?
    @State private var showSocial = false
    @State private var now = Date()
    @State private var chatTarget: HeadChatTarget?
    @State private var dossierID: String?

    private var current: WorldRegion { stack.last ?? WorldCatalog.city }

    private var children: [WorldRegion] {
        WorldCatalog.children(of: current.id)
    }

    var body: some View {
        Group {
            if current.id == WorldCatalog.bayTownID {
                TownMapView(
                    state: state,
                    care: $care,
                    pixel: pixel,
                    region: current,
                    trail: stack.map(\.name),
                    onSelect: onSelect,
                    onClose: { pop() }
                )
            } else {
                levelMap
            }
        }
        .onReceive(NotificationCenter.default.publisher(for: CharacterPresenceStore.changed)) { _ in
            // 位置变化后重绘头像
        }
        .onReceive(Timer.publish(every: 60, on: .main, in: .common).autoconnect()) { date in
            now = date
        }
        .fullScreenCover(item: $chatTarget) { target in
            ChatView(characterID: target.id)
        }
        .overlay {
            if let dossierID {
                CharacterCardView(
                    state: state,
                    care: care,
                    plots: TownPlotStore.loadAll(),
                    id: dossierID,
                    status: LivePresence.activityText(for: dossierID)
                        ?? CharacterDay.moment(for: dossierID).title,
                    onClose: {
                        withAnimation(.easeOut(duration: 0.18)) { self.dossierID = nil }
                    },
                    onSelect: { onSelect(dossierID) },
                    onHi: {}
                )
                .transition(.opacity)
                .zIndex(100)
            }
        }
    }

    // MARK: - 市 / 区县地图

    private var levelMap: some View {
        GeometryReader { geo in
            let baseW = geo.size.width
            let baseH = baseW * (1717.0 / 1373.0)
            let w = baseW * zoom
            let h = baseH * zoom

            ZStack {
                LinearGradient(
                    colors: [
                        Color(red: 0.82, green: 0.90, blue: 0.94),
                        Color(red: 0.94, green: 0.96, blue: 0.95)
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )
                .ignoresSafeArea()

                ScrollView([.horizontal, .vertical], showsIndicators: false) {
                    canvas(width: w, height: h)
                        .frame(width: w, height: h)
                }
                .defaultScrollAnchor(.center)
                .scrollBounceBehavior(.basedOnSize)
                .ignoresSafeArea(edges: .bottom)
                .simultaneousGesture(magnifyGesture)

                VStack(spacing: 8) {
                    topBar
                    if stack.count > 1 { breadcrumb }
                    Spacer(minLength: 0)
                    bottomBar
                }
                .padding(.horizontal, 12)
                .padding(.top, 4)
                .padding(.bottom, 8)

                if let toast {
                    Text(toast)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 8)
                        .background(Capsule().fill(PetTheme.deep.opacity(0.84)))
                        .shadow(color: .black.opacity(0.12), radius: 8, y: 3)
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                        .padding(.bottom, 72)
                        .frame(maxHeight: .infinity, alignment: .bottom)
                }
            }
            .onAppear {
                if !didFit {
                    didFit = true
                    fit(geo: geo, baseH: baseH)
                }
            }
            .onChange(of: current.id) { _, _ in
                zoom = 1.4
                lastZoom = 1.4
                didFit = false
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) {
                    fit(geo: geo, baseH: baseH)
                    didFit = true
                }
            }
        }
        .sheet(item: $headRegion) { region in
            WorldHeadSheet(
                region: region,
                ids: LivePresence.characters(inSubtree: region.id),
                state: state,
                onEnter: {
                    headRegion = nil
                    jump(to: region.id)
                },
                onChat: { id in
                    headRegion = nil
                    chatTarget = HeadChatTarget(id: id)
                },
                onVisit: { id in
                    headRegion = nil
                    jump(to: LivePresence.regionID(for: id))
                },
                onDossier: { id in
                    headRegion = nil
                    dossierID = id
                }
            )
            .presentationDetents([.medium, .large])
            .presentationDragIndicator(.visible)
        }
        .sheet(item: $previewRegion) { region in
            WorldTownPreviewSheet(
                region: region,
                ids: LivePresence.characters(in: region.id),
                state: state,
                onEnter: {
                    previewRegion = nil
                    jump(to: region.id)
                }
            )
            .presentationDetents([.medium, .large])
            .presentationDragIndicator(.visible)
        }
        .sheet(isPresented: $showSocial) {
            SocialFeedView(
                onClose: { showSocial = false },
                onVisitTown: { townID in
                    showSocial = false
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.28) {
                        jump(to: townID)
                    }
                }
            )
        }
    }

    private func fit(geo: GeometryProxy, baseH: CGFloat) {
        let target = (geo.size.height - 150) / baseH
        zoom = min(2.1, max(1.02, target))
        lastZoom = zoom
    }

    private var magnifyGesture: some Gesture {
        MagnificationGesture()
            .onChanged { value in
                zoom = min(2.7, max(0.98, lastZoom * value))
            }
            .onEnded { _ in
                lastZoom = zoom
            }
    }

    private func canvas(width w: CGFloat, height h: CGFloat) -> some View {
        ZStack {
            Image(current.mapAsset ?? "world_city")
                .resizable()
                .interpolation(.high)
                .frame(width: w, height: h)
                .overlay(
                    LinearGradient(
                        colors: [.white.opacity(0.05), .clear, .black.opacity(0.04)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )

            ForEach(children) { child in
                if let pin = current.pins.first(where: { $0.id == child.id }) {
                    let px = w * pin.x
                    let py = h * pin.y
                    let ids = LivePresence.characters(inSubtree: child.id)

                    Circle()
                        .fill(child.tint)
                        .frame(width: 7, height: 7)
                        .overlay(Circle().stroke(.white, lineWidth: 1.6))
                        .shadow(color: .black.opacity(0.18), radius: 2, y: 1)
                        .position(x: px, y: py)

                    WorldPlaceTag(region: child, compact: children.count > 5)
                        .position(x: px, y: py - 27)
                        .onTapGesture { open(child) }

                    if !ids.isEmpty {
                        WorldAvatarCluster(ids: ids, state: state) {
                            headRegion = child
                        }
                        .position(x: px, y: py - 61)
                    }
                }
            }
        }
    }

    // MARK: - 顶栏 / 面包屑 / 底栏

    private var topBar: some View {
        HStack(alignment: .center, spacing: 9) {
            Button {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                pop()
            } label: {
                Image(systemName: "chevron.left")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(PetTheme.deep)
                    .frame(width: 34, height: 34)
                    .background(Circle().fill(.white.opacity(0.94)))
                    .shadow(color: .black.opacity(0.08), radius: 4, y: 2)
            }
            .buttonStyle(.plain)

            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 6) {
                    Text(current.name)
                        .font(.system(size: 19, weight: .bold, design: .rounded))
                        .foregroundStyle(PetTheme.deep)
                    Text(current.badge)
                        .font(.system(size: 9, weight: .bold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 2)
                        .background(Capsule().fill(current.tint))
                }
                Text("\(children.count) 个\(nextLabel) · \(current.populationText)常住 · \(current.areaText)")
                    .font(.system(size: 9.5, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.58))
            }

            Spacer(minLength: 0)

            if current.level == .city {
                Text(outingText)
                    .font(.system(size: 9, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 5)
                    .background(Capsule().fill(PetTheme.mid.opacity(0.09)))
            }

            if stack.count > 1 {
                Button {
                    withAnimation(.easeOut(duration: 0.18)) {
                        stack = [WorldCatalog.city]
                    }
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "globe.asia.australia.fill")
                        Text("全市")
                    }
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.72))
                    .padding(.horizontal, 9)
                    .padding(.vertical, 7)
                    .background(Capsule().fill(.white.opacity(0.9)))
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .background(
            RoundedRectangle(cornerRadius: 15, style: .continuous)
                .fill(Color(red: 0.99, green: 0.98, blue: 0.95).opacity(0.94))
                .shadow(color: .black.opacity(0.10), radius: 10, y: 4)
        )
    }

    private var breadcrumb: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 5) {
                ForEach(Array(stack.enumerated()), id: \.element.id) { index, region in
                    Button {
                        guard index < stack.count - 1 else { return }
                        withAnimation(.easeOut(duration: 0.18)) {
                            stack = Array(stack.prefix(index + 1))
                        }
                    } label: {
                        Text(region.name)
                            .font(.system(size: 10, weight: index == stack.count - 1 ? .bold : .medium))
                            .foregroundStyle(index == stack.count - 1 ? PetTheme.deep : PetTheme.deep.opacity(0.6))
                    }
                    .buttonStyle(.plain)

                    if index < stack.count - 1 {
                        Image(systemName: "chevron.right")
                            .font(.system(size: 7, weight: .bold))
                            .foregroundStyle(PetTheme.deep.opacity(0.3))
                    }
                }
            }
            .padding(.horizontal, 11)
            .padding(.vertical, 6)
        }
        .background(
            Capsule()
                .fill(Color(red: 0.99, green: 0.98, blue: 0.95).opacity(0.88))
                .shadow(color: .black.opacity(0.06), radius: 6, y: 2)
        )
        .frame(maxWidth: 300)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.leading, 2)
    }

    private var bottomBar: some View {
        HStack(spacing: 9) {
            HStack(spacing: 6) {
                Circle().fill(WorldCatalog.city.tint).frame(width: 7, height: 7)
                Text(current.level == .city ? "区县" : "镇街")
                Rectangle().fill(PetTheme.deep.opacity(0.2)).frame(width: 1, height: 10)
                Image(systemName: "hand.draw.fill")
                Text("点标签进入")
                Rectangle().fill(PetTheme.deep.opacity(0.2)).frame(width: 1, height: 10)
                Image(systemName: "arrow.up.left.and.arrow.down.right")
                Text("捏合缩放")
            }
            .font(.system(size: 9.5, weight: .medium))
            .foregroundStyle(PetTheme.deep.opacity(0.6))

            Spacer(minLength: 0)

            if current.level == .district {
                Text("镇街都能进")
                    .font(.system(size: 8.5, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.42))
            } else {
                Button {
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    showSocial = true
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "bubble.left.and.bubble.right.fill")
                        Text("城市动态")
                    }
                    .font(.system(size: 9.5, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 5)
                    .background(Capsule().fill(PetTheme.mid.opacity(0.10)))
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(
            Capsule()
                .fill(Color(red: 0.99, green: 0.98, blue: 0.95).opacity(0.9))
                .shadow(color: .black.opacity(0.06), radius: 6, y: 2)
        )
    }

    private var outingText: String {
        let out = LivePresence.awayCount(at: now)
        return out == 0 ? "都在家" : "\(out) 人不在家"
    }

    private var nextLabel: String {
        switch current.level {
        case .city: return "区县"
        case .district: return "镇街"
        case .town: return "街区"
        }
    }

    // MARK: - 导航

    private func open(_ region: WorldRegion) {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        if region.level == .district {
            push(region)
        } else if region.available {
            push(region)
        } else {
            previewRegion = region
        }
    }

    private func push(_ region: WorldRegion) {
        withAnimation(.easeInOut(duration: 0.22)) {
            stack.append(region)
        }
    }

    private func jump(to id: String) {
        let path = WorldCatalog.path(to: id)
        guard !path.isEmpty else { return }
        withAnimation(.easeInOut(duration: 0.22)) {
            stack = path
        }
    }

    private func pop() {
        if stack.count > 1 {
            withAnimation(.easeInOut(duration: 0.2)) {
                stack.removeLast()
            }
        } else {
            onClose()
        }
    }
}

// MARK: - 地图标签

private struct WorldPlaceTag: View {
    let region: WorldRegion
    var compact: Bool = false

    private var isBig: Bool { region.level == .district }

    var body: some View {
        HStack(spacing: compact ? 0 : 5) {
            if !compact {
                Text(region.badge)
                    .font(.system(size: isBig ? 8 : 7, weight: .bold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 4)
                    .padding(.vertical, 1.5)
                    .background(Capsule().fill(region.tint.opacity(region.available || isBig ? 1 : 0.45)))
            }

            Text(region.name)
                .font(.system(size: compact ? 9 : (isBig ? 12 : 10.5), weight: .bold, design: .rounded))
                .foregroundStyle(PetTheme.deep.opacity(region.available || isBig ? 1 : 0.72))

            if !region.available && !isBig && !compact {
                Text("建设中")
                    .font(.system(size: 6.5, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
            }
        }
        .padding(.horizontal, compact ? 5 : 7)
        .padding(.vertical, compact ? 3 : 4)
        .background(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill(Color(red: 1.0, green: 0.98, blue: 0.93).opacity(0.94))
                .shadow(color: .black.opacity(0.12), radius: 3, y: 1.5)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .stroke(region.tint.opacity(0.42), lineWidth: 0.9)
        )
        .contentShape(Rectangle())
    }
}

// MARK: - 头像簇

struct WorldAvatarCluster: View {
    let ids: [String]
    let state: PetState
    let action: () -> Void

    private let headSize: CGFloat = 29

    var body: some View {
        Button(action: action) {
            HStack(spacing: -8) {
                ForEach(Array(ids.prefix(3)), id: \.self) { id in
                    head(id)
                }
                if ids.count > 3 {
                    Text("+\(ids.count - 3)")
                        .font(.system(size: 9, weight: .bold, design: .rounded))
                        .foregroundStyle(.white)
                        .frame(width: headSize, height: headSize)
                        .background(Circle().fill(PetTheme.deep.opacity(0.82)))
                        .overlay(Circle().stroke(.white, lineWidth: 1.6))
                }
            }
            .padding(.horizontal, 5)
            .padding(.vertical, 4)
            .background(Capsule().fill(.white.opacity(0.9)))
            .overlay(Capsule().stroke(.white.opacity(0.9), lineWidth: 1))
            .shadow(color: .black.opacity(0.16), radius: 5, y: 2)
        }
        .buttonStyle(.plain)
    }

    private func head(_ id: String) -> some View {
        let name = CharacterCatalog.profile(id)?.pixelHeadName(skin: state.skins[id]) ?? "\(id)_px_head"
        return Image(name)
            .resizable()
            .interpolation(.high)
            .scaledToFill()
            .frame(width: headSize, height: headSize)
            .clipShape(Circle())
            .overlay(Circle().stroke(.white, lineWidth: 1.8))
    }
}

// MARK: - 头像列表

private struct HeadChatTarget: Identifiable {
    let id: String
}

private struct WorldHeadSheet: View {
    let region: WorldRegion
    let ids: [String]
    let state: PetState
    var onEnter: () -> Void
    var onChat: (String) -> Void = { _ in }
    var onVisit: (String) -> Void = { _ in }
    var onDossier: (String) -> Void = { _ in }

    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    HStack(alignment: .center, spacing: 10) {
                        VStack(alignment: .leading, spacing: 3) {
                            Text("\(region.name)的居民")
                                .font(.system(size: 20, weight: .bold, design: .rounded))
                                .foregroundStyle(PetTheme.deep)
                            Text("她们现在在\(region.name)。点名字聊两句，长按看档案")
                                .font(.system(size: 11, weight: .medium))
                                .foregroundStyle(PetTheme.deep.opacity(0.52))
                        }
                        Spacer()
                        Text("\(ids.count) 位")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(region.tint)
                            .padding(.horizontal, 9)
                            .padding(.vertical, 5)
                            .background(Capsule().fill(region.tint.opacity(0.12)))
                    }
                    .padding(.top, 4)

                    VStack(spacing: 0) {
                        ForEach(ids, id: \.self) { id in
                            HStack(spacing: 11) {
                                head(id)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(state.name(of: id))
                                        .font(.system(size: 15, weight: .bold))
                                        .foregroundStyle(PetTheme.deep)
                                    Text(LivePresence.activityText(for: id)
                                        ?? CharacterCatalog.profile(id)?.subtitle
                                        ?? "AI 娘")
                                        .font(.system(size: 10.5, weight: .medium))
                                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                                        .lineLimit(1)
                                }
                                Spacer()
                                VStack(alignment: .trailing, spacing: 2) {
                                    Text("在这里")
                                        .font(.system(size: 9, weight: .semibold))
                                        .foregroundStyle(region.tint)
                                    Text(LivePresence.locationName(of: id))
                                        .font(.system(size: 9, weight: .medium))
                                        .foregroundStyle(PetTheme.deep.opacity(0.42))
                                }

                                HStack(spacing: 6) {
                                    Button {
                                        UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                        onChat(id)
                                    } label: {
                                        Image(systemName: "bubble.left.fill")
                                            .font(.system(size: 10, weight: .semibold))
                                            .foregroundStyle(PetTheme.mid)
                                            .frame(width: 27, height: 27)
                                            .background(Circle().fill(PetTheme.mid.opacity(0.10)))
                                    }
                                    .buttonStyle(.plain)

                                    Button {
                                        UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                        onVisit(id)
                                    } label: {
                                        Image(systemName: "mappin.and.ellipse")
                                            .font(.system(size: 10, weight: .semibold))
                                            .foregroundStyle(PetTheme.mid)
                                            .frame(width: 27, height: 27)
                                            .background(Circle().fill(PetTheme.mid.opacity(0.10)))
                                    }
                                    .buttonStyle(.plain)
                                }
                            }
                            .padding(.vertical, 9)
                            .contentShape(Rectangle())
                            .onLongPressGesture {
                                UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                                onDossier(id)
                            }
                            .contextMenu {
                                Button {
                                    onChat(id)
                                } label: {
                                    Label("聊两句", systemImage: "bubble.left.and.bubble.right.fill")
                                }
                                Button {
                                    onDossier(id)
                                } label: {
                                    Label("看档案", systemImage: "person.text.rectangle")
                                }
                            }
                            if id != (ids.last ?? "") {
                                Divider().opacity(0.25)
                            }
                        }
                    }
                    .padding(.horizontal, 12)
                    .background(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(Color(red: 0.98, green: 0.98, blue: 1.0))
                    )

                    if region.available {
                        Button {
                            onEnter()
                            dismiss()
                        } label: {
                            HStack(spacing: 7) {
                                Image(systemName: "figure.walk")
                                Text(region.level == .town ? "进镇街看看" : "进入\(region.name)")
                            }
                            .font(.system(size: 14, weight: .bold))
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(
                                RoundedRectangle(cornerRadius: 13, style: .continuous)
                                    .fill(region.tint)
                            )
                        }
                        .buttonStyle(.plain)
                    } else {
                        HStack(spacing: 7) {
                            Image(systemName: "hammer.fill")
                            Text("这里的街区还在建设中，先看看介绍卡")
                        }
                        .font(.system(size: 10.5, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .background(Capsule().fill(PetTheme.deep.opacity(0.05)))
                    }
                }
                .padding(16)
            }
            .background(Color(red: 0.96, green: 0.97, blue: 0.99).ignoresSafeArea())
            .navigationTitle("居民")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("关闭") { dismiss() }
                        .foregroundStyle(PetTheme.mid)
                }
            }
        }
    }

    private func head(_ id: String) -> some View {
        let name = CharacterCatalog.profile(id)?.pixelHeadName(skin: state.skins[id]) ?? "\(id)_px_head"
        return Image(name)
            .resizable()
            .interpolation(.high)
            .scaledToFill()
            .frame(width: 40, height: 40)
            .clipShape(Circle())
            .overlay(Circle().stroke(.white, lineWidth: 2))
            .shadow(color: .black.opacity(0.08), radius: 3, y: 1)
    }
}

// MARK: - 未开放镇街介绍卡

private struct WorldTownPreviewSheet: View {
    let region: WorldRegion
    let ids: [String]
    let state: PetState
    var onEnter: () -> Void

    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    ZStack(alignment: .bottomLeading) {
                        RoundedRectangle(cornerRadius: 18, style: .continuous)
                            .fill(
                                LinearGradient(
                                    colors: [region.tint.opacity(0.82), region.tint.opacity(0.45)],
                                    startPoint: .topLeading,
                                    endPoint: .bottomTrailing
                                )
                            )
                            .frame(height: 118)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(region.name)
                                .font(.system(size: 25, weight: .bold, design: .rounded))
                                .foregroundStyle(.white)
                            Text(region.tagline)
                                .font(.system(size: 11.5, weight: .medium))
                                .foregroundStyle(.white.opacity(0.82))
                        }
                        .padding(16)
                    }
                    .overlay(alignment: .topTrailing) {
                        Text("街区建设中")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 9)
                            .padding(.vertical, 5)
                            .background(Capsule().fill(.black.opacity(0.22)))
                            .padding(12)
                    }

                    HStack(spacing: 16) {
                        stat("面积", region.areaText)
                        stat("常住", region.populationText)
                        stat("上级", WorldCatalog.region(region.parentID ?? "")?.name ?? "栖澜市")
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)

                    Text(region.detail)
                        .font(.system(size: 13, weight: .regular))
                        .foregroundStyle(PetTheme.deep.opacity(0.78))
                        .lineSpacing(4)

                    VStack(alignment: .leading, spacing: 7) {
                        Text("这里的日常")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(PetTheme.deep.opacity(0.62))
                        FlowChips(items: region.specialties, tint: region.tint)
                    }

                    if !ids.isEmpty {
                        VStack(alignment: .leading, spacing: 7) {
                            Text("住在这里的 AI 娘")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(PetTheme.deep.opacity(0.62))
                            HStack(spacing: 8) {
                                ForEach(ids, id: \.self) { id in
                                    HStack(spacing: 5) {
                                        let name = CharacterCatalog.profile(id)?.pixelHeadName(skin: state.skins[id]) ?? "\(id)_px_head"
                                        Image(name)
                                            .resizable()
                                            .scaledToFill()
                                            .frame(width: 24, height: 24)
                                            .clipShape(Circle())
                                        Text(state.name(of: id))
                                            .font(.system(size: 10.5, weight: .medium))
                                            .foregroundStyle(PetTheme.deep.opacity(0.72))
                                    }
                                }
                            }
                        }
                    }

                    HStack(spacing: 7) {
                        Image(systemName: "hammer.fill")
                        Text("下一轮会用街区模板把这里铺开，也会开放买地和开店。")
                    }
                    .font(.system(size: 10.5, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.46))
                    .padding(.vertical, 10)
                    .frame(maxWidth: .infinity)
                    .background(Capsule().fill(PetTheme.deep.opacity(0.05)))
                }
                .padding(16)
            }
            .background(Color(red: 0.96, green: 0.97, blue: 0.99).ignoresSafeArea())
            .navigationTitle(region.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("关闭") { dismiss() }
                        .foregroundStyle(PetTheme.mid)
                }
            }
        }
    }

    private func stat(_ title: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.system(size: 9, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.42))
            Text(value)
                .font(.system(size: 13, weight: .bold, design: .rounded))
                .foregroundStyle(PetTheme.deep)
        }
    }
}

// MARK: - 小标签流式布局

struct FlowChips: View {
    let items: [String]
    let tint: Color

    private let columns = [GridItem(.adaptive(minimum: 76), spacing: 6, alignment: .leading)]

    var body: some View {
        LazyVGrid(columns: columns, alignment: .leading, spacing: 6) {
            ForEach(items, id: \.self) { item in
                Text(item)
                    .font(.system(size: 10, weight: .medium))
                    .foregroundStyle(tint)
                    .lineLimit(1)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 5)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Capsule().fill(tint.opacity(0.1)))
            }
        }
    }
}
