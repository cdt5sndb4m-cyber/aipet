import SwiftUI

// MARK: - 一位居民的门牌卡

struct AddressView: View {
    let state: PetState
    let characterID: String
    var onEnter: () -> Void = {}
    var onChat: () -> Void = {}
    var onClose: () -> Void = {}

    @State private var showBuilding = false

    private var address: TownAddress? { AddressBook.address(of: characterID) }
    private var road: TownRoad? { AddressBook.road(of: characterID) }
    private var neighbors: [RoadSpot] { AddressBook.neighbors(of: characterID) }
    private var name: String { state.name(of: characterID) }

    private var avatarName: String {
        let skin = state.skins[characterID]
        return CharacterCatalog.profile(characterID)?.asset(for: .idle, skin: skin) ?? "\(characterID)_idle"
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                header
                nowPill
                bondLine
                if let address { addressCard(address) }
                if let road { roadCard(road) }
                dayCard
                if !neighbors.isEmpty { neighborCard }
                buildingCard
                actions
            }
            .padding(16)
            .padding(.bottom, 24)
        }
        .background(PetTheme.background.ignoresSafeArea())
        .overlay(alignment: .topTrailing) {
            Button { onClose() } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                    .frame(width: 28, height: 28)
                    .background(Circle().fill(.white.opacity(0.9)))
            }
            .buttonStyle(.plain)
            .padding(14)
        }
        .sheet(isPresented: $showBuilding) { buildingSheet }
    }

    @ViewBuilder
    private var buildingSheet: some View {
        if let road, let spot = AddressBook.spot(of: characterID),
           let building = AddressBook.building(roadID: road.id, name: spot.building) {
            BuildingView(
                state: state,
                building: building,
                focusDoor: spot.door,
                onEnter: { _ in
                    showBuilding = false
                    onEnter()
                },
                onChat: { _ in
                    showBuilding = false
                    onChat()
                },
                onClose: { showBuilding = false }
            )
        }
    }

    @ViewBuilder
    private var buildingCard: some View {
        if let road, let spot = AddressBook.spot(of: characterID),
           let building = AddressBook.building(roadID: road.id, name: spot.building) {
            Button {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                showBuilding = true
            } label: {
                HStack(spacing: 10) {
                    Image(systemName: "building.2.fill")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .frame(width: 26, height: 26)
                        .background(Circle().fill(PetTheme.mid.opacity(0.1)))
                    VStack(alignment: .leading, spacing: 1) {
                        Text("\(spot.building) · 共 \(building.floorCount) 层")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(PetTheme.deep.opacity(0.9))
                        Text("\(road.name) \(spot.numberText)，\(building.occupiedCount) 户有人")
                            .font(.system(size: 9))
                            .foregroundStyle(PetTheme.deep.opacity(0.5))
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "chevron.right")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.2))
                }
                .padding(12)
                .background(
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .fill(.white.opacity(0.86))
                )
            }
            .buttonStyle(.plain)
        }
    }

    private var header: some View {
        HStack(spacing: 12) {
            Image(avatarName)
                .resizable()
                .scaledToFit()
                .frame(width: 62, height: 62)
                .background(Circle().fill(.white))
                .clipShape(Circle())
                .overlay(Circle().strokeBorder(PetTheme.mid.opacity(0.22), lineWidth: 1))

            VStack(alignment: .leading, spacing: 3) {
                Text(name)
                    .font(.system(size: 19, weight: .bold, design: .rounded))
                    .foregroundStyle(PetTheme.deep)
                Text(road.map { "\($0.block) · \($0.name)" } ?? "海湾小镇")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                if let address {
                    Text(address.full)
                        .font(.system(size: 9.5, weight: .medium))
                        .foregroundStyle(PetTheme.mid.opacity(0.9))
                        .lineLimit(2)
                        .textSelection(.enabled)
                }
            }
            Spacer(minLength: 0)
        }
        .padding(.trailing, 26)
    }

    @ViewBuilder
    private var bondLine: some View {
        if let note = TownBond.note(characterID) {
            HStack(spacing: 5) {
                Image(systemName: "heart.fill")
                    .font(.system(size: 8, weight: .semibold))
                Text(note)
                    .font(.system(size: 9.5, weight: .medium))
                Spacer(minLength: 0)
            }
            .foregroundStyle(PetTheme.mid.opacity(0.8))
            .padding(.horizontal, 4)
        }
    }

    @ViewBuilder
    private var nowPill: some View {
        let plan = DayPlanner.plan(for: characterID)
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        if let hit = plan.first(where: { hour >= $0.fromHour && hour < $0.toHour }) {
            HStack(spacing: 7) {
                Circle()
                    .fill(PetTheme.mid)
                    .frame(width: 6, height: 6)
                Text("此刻在 \(roadName(hit.roadID)) \(hit.number) 号")
                    .font(.system(size: 10.5, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.9))
                Text("·")
                    .foregroundStyle(PetTheme.deep.opacity(0.3))
                Text(hit.activity)
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
                    .lineLimit(1)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 11)
            .padding(.vertical, 8)
            .background(Capsule().fill(.white.opacity(0.85)))
        } else {
            HStack(spacing: 7) {
                Circle()
                    .fill(PetTheme.deep.opacity(0.25))
                    .frame(width: 6, height: 6)
                Text("此刻在家")
                    .font(.system(size: 10.5, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.75))
                Text("·")
                    .foregroundStyle(PetTheme.deep.opacity(0.3))
                Text(plan.isEmpty ? "今天不出门" : "还没出门，或者已经回来了")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.5))
                    .lineLimit(1)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 11)
            .padding(.vertical, 8)
            .background(Capsule().fill(.white.opacity(0.85)))
        }
    }

    private func addressCard(_ address: TownAddress) -> some View {
        VStack(spacing: 0) {
            ForEach(Array(address.steps.enumerated()), id: \.offset) { index, step in
                HStack(spacing: 10) {
                    Image(systemName: step.icon)
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .frame(width: 24, height: 24)
                        .background(Circle().fill(PetTheme.mid.opacity(0.1)))

                    VStack(alignment: .leading, spacing: 1) {
                        Text(step.label)
                            .font(.system(size: 9, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(0.42))
                        Text(step.value)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(PetTheme.deep.opacity(0.92))
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "chevron.down")
                        .font(.system(size: 8, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.18))
                }
                .padding(.vertical, 7)

                if index < address.steps.count - 1 {
                    Divider().opacity(0.35).padding(.leading, 34)
                }
            }
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 4)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(.white.opacity(0.86))
        )
    }

    private func roadCard(_ road: TownRoad) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 5) {
                Image(systemName: "road.lanes")
                    .font(.system(size: 10, weight: .semibold))
                Text("\(road.name) · 沿街 \(road.spots.count) 户")
                    .font(.system(size: 11, weight: .semibold))
                Spacer(minLength: 0)
                Text("\(road.shopCount) 家店")
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
            }
            .foregroundStyle(PetTheme.deep.opacity(0.8))

            Text(road.note)
                .font(.system(size: 10.5))
                .foregroundStyle(PetTheme.deep.opacity(0.62))
                .fixedSize(horizontal: false, vertical: true)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 6) {
                    ForEach(road.sortedSpots) { spot in
                        let mine = spot.characterID == characterID
                        VStack(alignment: .leading, spacing: 1) {
                            Text(spot.numberText)
                                .font(.system(size: 10, weight: .bold))
                            Text(spot.characterID.map { "\(state.name(of: $0))家" } ?? spot.name)
                                .font(.system(size: 8.5, weight: .medium))
                                .lineLimit(1)
                        }
                        .foregroundStyle(mine ? .white : PetTheme.deep.opacity(0.75))
                        .padding(.horizontal, 7)
                        .padding(.vertical, 5)
                        .background(
                            RoundedRectangle(cornerRadius: 8, style: .continuous)
                                .fill(mine ? AnyShapeStyle(PetTheme.mid) : AnyShapeStyle(.white.opacity(0.9)))
                        )
                    }
                }
            }
            .scrollBounceBehavior(.basedOnSize)
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(.white.opacity(0.86))
        )
    }

    @ViewBuilder
    private var dayCard: some View {
        let plan = DayPlanner.plan(for: characterID)
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        VStack(alignment: .leading, spacing: 9) {
            HStack(spacing: 5) {
                Image(systemName: "clock.badge.checkmark")
                    .font(.system(size: 10, weight: .semibold))
                Text("\(name)今天")
                    .font(.system(size: 11, weight: .semibold))
                Spacer(minLength: 0)
                Text(DayPlanner.headline(for: characterID))
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
            }
            .foregroundStyle(PetTheme.deep.opacity(0.8))

            if plan.isEmpty {
                Text("今天不出门，一整天都在家。")
                    .font(.system(size: 10.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
            } else {
                ForEach(Array(plan.enumerated()), id: \.offset) { _, item in
                    let active = hour >= item.fromHour && hour < item.toHour
                    HStack(spacing: 9) {
                        Text(item.timeText)
                            .font(.system(size: 10, weight: .semibold, design: .rounded))
                            .foregroundStyle(active ? PetTheme.mid : PetTheme.deep.opacity(0.38))
                            .frame(width: 38, alignment: .leading)

                        Circle()
                            .fill(active ? PetTheme.mid : PetTheme.deep.opacity(0.14))
                            .frame(width: 5, height: 5)

                        VStack(alignment: .leading, spacing: 1) {
                            Text("\(roadName(item.roadID)) \(item.number) 号 · \(spotLabel(item))")
                                .font(.system(size: 11, weight: active ? .bold : .medium))
                                .foregroundStyle(PetTheme.deep.opacity(active ? 0.95 : 0.7))
                                .lineLimit(1)
                            Text(item.activity)
                                .font(.system(size: 9))
                                .foregroundStyle(PetTheme.deep.opacity(active ? 0.62 : 0.42))
                                .lineLimit(1)
                        }
                        Spacer(minLength: 0)
                    }
                    .padding(.vertical, 3)
                    .padding(.horizontal, 6)
                    .background(
                        RoundedRectangle(cornerRadius: 7, style: .continuous)
                            .fill(active ? PetTheme.mid.opacity(0.09) : Color.clear)
                    )
                }

                Text("其余时间在家 \(AddressBook.address(of: characterID)?.short ?? "")")
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
            }
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(.white.opacity(0.86))
        )
    }

    private func roadName(_ roadID: String) -> String {
        AddressBook.road(roadID)?.name ?? roadID
    }

    private func spotLabel(_ item: PlannedStop) -> String {
        guard let road = AddressBook.road(item.roadID),
              let spot = road.spots.first(where: { $0.number == item.number }) else { return "\(item.number) 号" }
        return spot.name.isEmpty ? "\(name)家" : spot.name
    }

    private var neighborCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("同一栋楼")
                .font(.system(size: 11, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.8))

            ForEach(neighbors) { spot in
                HStack(spacing: 8) {
                    Image(systemName: spot.kind.icon)
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .frame(width: 18, height: 18)
                        .background(Circle().fill(PetTheme.mid.opacity(0.1)))
                    VStack(alignment: .leading, spacing: 1) {
                        Text("\(spot.doorText) · \(spot.name)")
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(0.85))
                        Text(spot.detail)
                            .font(.system(size: 9))
                            .foregroundStyle(PetTheme.deep.opacity(0.5))
                            .lineLimit(1)
                    }
                    Spacer(minLength: 0)
                }
            }
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(.white.opacity(0.86))
        )
    }

    private var actions: some View {
        VStack(spacing: 9) {
            Button {
                UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                onEnter()
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "door.left.hand.open")
                    Text("敲门进屋")
                }
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(.white)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 13)
                .background(Capsule().fill(PetTheme.mid))
            }
            .buttonStyle(.plain)

            Button {
                onChat()
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "bubble.left.and.bubble.right.fill")
                    Text("在门口聊两句")
                }
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(PetTheme.mid)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 11)
                .background(Capsule().fill(.white.opacity(0.9)))
                .overlay(Capsule().strokeBorder(PetTheme.mid.opacity(0.25), lineWidth: 1))
            }
            .buttonStyle(.plain)
        }
    }
}

// MARK: - 地址簿：市 → 区 → 镇街 → 路 → 门牌 → 房间

enum AddressRoute: Hashable {
    case district(String)
    case town(String)
    case road(String)
    case spot(String, Int)
    case building(String, String)
}

struct AddressBookView: View {
    let state: PetState
    var onEnter: (String) -> Void = { _ in }
    var onChat: (String) -> Void = { _ in }
    var onClose: () -> Void = {}

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(WorldCatalog.children(of: WorldCatalog.cityID)) { district in
                        NavigationLink(value: AddressRoute.district(district.id)) {
                            row(icon: "building.2.fill",
                                title: district.name,
                                sub: "\(district.badge) · \(district.populationText) · \(district.tagline)")
                        }
                    }
                } header: {
                    Text("\(WorldCatalog.city.name) · 下辖 \(WorldCatalog.children(of: WorldCatalog.cityID).count) 个区县")
                } footer: {
                    Text("一直点下去可以走到每一户的门牌和房间。")
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("地址簿")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("关闭") { onClose() }
                }
            }
            .navigationDestination(for: AddressRoute.self) { route in
                switch route {
                case .district(let id): districtPage(id)
                case .town(let id): townPage(id)
                case .road(let id): roadPage(id)
                case .spot(let roadID, let number): spotPage(roadID, number)
                case .building(let roadID, let name): buildingPage(roadID, name)
                }
            }
        }
        .tint(PetTheme.mid)
    }

    private func row(icon: String, title: String, sub: String) -> some View {
        HStack(spacing: 10) {
            Image(systemName: icon)
                .font(.system(size: 12, weight: .semibold))
                .foregroundStyle(PetTheme.mid)
                .frame(width: 26, height: 26)
                .background(Circle().fill(PetTheme.mid.opacity(0.1)))
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.9))
                Text(sub)
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.5))
                    .lineLimit(2)
            }
        }
        .padding(.vertical, 2)
    }

    @ViewBuilder
    private func districtPage(_ id: String) -> some View {
        let region = WorldCatalog.region(id)
        List {
            if let region {
                Section {
                    Text(region.detail)
                        .font(.system(size: 11.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.7))
                }
                Section("镇街") {
                    ForEach(WorldCatalog.children(of: id)) { town in
                        NavigationLink(value: AddressRoute.town(town.id)) {
                            row(icon: "mappin.and.ellipse", title: town.name,
                                sub: "\(town.badge) · \(town.populationText) · \(town.tagline)")
                        }
                    }
                }
                if !region.specialties.isEmpty {
                    Section("地标") {
                        FlowChips(items: region.specialties, tint: region.tint)
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(region?.name ?? "区县")
        .navigationBarTitleDisplayMode(.inline)
    }

    @ViewBuilder
    private func townPage(_ id: String) -> some View {
        let region = WorldCatalog.region(id)
        let roads = TownRoadCatalog.roads(for: id)
        List {
            if let region {
                Section {
                    Text(region.detail)
                        .font(.system(size: 11.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.7))
                }
            }
            if roads.isEmpty {
                Section {
                    Text("这片街区还没铺路，等下一版开工。")
                        .font(.system(size: 11.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                }
            } else {
                Section("道路 · \(roads.count) 条") {
                    ForEach(roads) { road in
                        NavigationLink(value: AddressRoute.road(road.id)) {
                            row(icon: "road.lanes", title: road.name,
                                sub: "\(road.block) · \(road.spots.count) 户 · \(road.shopCount) 家店")
                        }
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(region?.name ?? "镇街")
        .navigationBarTitleDisplayMode(.inline)
    }

    @ViewBuilder
    private func roadPage(_ id: String) -> some View {
        let road = TownRoadCatalog.road(id)
        List {
            if let road {
                Section {
                    Text(road.note)
                        .font(.system(size: 11.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.7))
                }
                Section("门牌 · \(road.spots.count) 户") {
                    ForEach(road.sortedSpots) { spot in
                        NavigationLink(value: AddressRoute.spot(road.id, spot.number)) {
                            HStack(spacing: 10) {
                                Text(spot.numberText)
                                    .font(.system(size: 11, weight: .bold, design: .rounded))
                                    .foregroundStyle(PetTheme.mid)
                                    .frame(width: 38, alignment: .leading)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(title(of: spot))
                                        .font(.system(size: 13, weight: .semibold))
                                        .foregroundStyle(PetTheme.deep.opacity(0.9))
                                    Text("\(spot.kind.label) · \(spot.floor) 楼 \(spot.door) 室")
                                        .font(.system(size: 9.5))
                                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                                }
                            }
                            .padding(.vertical, 1)
                        }
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(road?.name ?? "道路")
        .navigationBarTitleDisplayMode(.inline)
    }

    @ViewBuilder
    private func spotPage(_ roadID: String, _ number: Int) -> some View {
        let road = TownRoadCatalog.road(roadID)
        let spot = road?.spots.first { $0.number == number }
        List {
            if let spot {
                if let cid = spot.characterID, let address = AddressBook.address(of: cid) {
                    Section("住址") {
                        ForEach(Array(address.steps.enumerated()), id: \.offset) { _, step in
                            HStack(spacing: 10) {
                                Image(systemName: step.icon)
                                    .font(.system(size: 11, weight: .semibold))
                                    .foregroundStyle(PetTheme.mid)
                                    .frame(width: 24)
                                Text(step.label)
                                    .font(.system(size: 10))
                                    .foregroundStyle(PetTheme.deep.opacity(0.45))
                                Spacer(minLength: 0)
                                Text(step.value)
                                    .font(.system(size: 12, weight: .semibold))
                                    .foregroundStyle(PetTheme.deep.opacity(0.9))
                            }
                        }
                    }
                    Section {
                        Text(address.full)
                            .font(.system(size: 11))
                            .foregroundStyle(PetTheme.deep.opacity(0.55))
                            .textSelection(.enabled)
                    }
                    Section {
                        NavigationLink(value: AddressRoute.building(roadID, spot.building)) {
                            Label("看 \(spot.building) 的楼层", systemImage: "building.2.fill")
                                .font(.system(size: 13, weight: .semibold))
                        }
                        Button {
                            onEnter(cid)
                        } label: {
                            Label("敲门进屋", systemImage: "door.left.hand.open")
                                .font(.system(size: 13, weight: .semibold))
                        }
                        Button {
                            onChat(cid)
                        } label: {
                            Label("在门口聊两句", systemImage: "bubble.left.and.bubble.right.fill")
                                .font(.system(size: 13, weight: .semibold))
                        }
                    }
                } else {
                    Section("这是什么地方") {
                        Text(spot.detail)
                            .font(.system(size: 12))
                            .foregroundStyle(PetTheme.deep.opacity(0.7))
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(spot.map { title(of: $0) } ?? "门牌")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func title(of spot: RoadSpot) -> String {
        if let cid = spot.characterID {
            return "\(state.name(of: cid))家"
        }
        return spot.name
    }

    @ViewBuilder
    private func buildingPage(_ roadID: String, _ name: String) -> some View {
        let building = AddressBook.building(roadID: roadID, name: name)
        List {
            if let building {
                Section {
                    Text("\(building.floorCount) 层 · \(building.occupiedCount) 户有人 · \(AddressBook.townName) \(building.roadName)")
                        .font(.system(size: 11))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                }
                ForEach(Array((1...max(building.floorCount, 1)).reversed()), id: \.self) { floor in
                    let units = building.units(on: floor)
                    if units.contains(where: { !$0.isEmpty }) {
                        Section("\(floor) 楼") {
                            ForEach(units) { unit in
                                if let spot = unit.spot {
                                    NavigationLink(value: AddressRoute.spot(roadID, spot.number)) {
                                        HStack(spacing: 8) {
                                            Text(unit.doorText)
                                                .font(.system(size: 10, weight: .bold, design: .rounded))
                                                .foregroundStyle(PetTheme.mid)
                                                .frame(width: 46, alignment: .leading)
                                            Text(title(of: spot))
                                                .font(.system(size: 12.5, weight: .medium))
                                                .foregroundStyle(PetTheme.deep.opacity(0.85))
                                            Spacer(minLength: 0)
                                            Text(spot.kind.label)
                                                .font(.system(size: 9))
                                                .foregroundStyle(PetTheme.deep.opacity(0.4))
                                        }
                                    }
                                } else {
                                    HStack(spacing: 8) {
                                        Text(unit.doorText)
                                            .font(.system(size: 10, weight: .medium, design: .rounded))
                                            .foregroundStyle(PetTheme.deep.opacity(0.25))
                                            .frame(width: 46, alignment: .leading)
                                        Text("空置")
                                            .font(.system(size: 11))
                                            .foregroundStyle(PetTheme.deep.opacity(0.25))
                                        Spacer(minLength: 0)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(name)
        .navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - 一栋楼：逐层逐户

struct BuildingView: View {
    let state: PetState
    let building: Building
    var townName: String = AddressBook.townName
    var districtName: String = AddressBook.districtName
    var unitWord: String = "户"
    var focusDoor: String? = nil
    var onEnter: (String) -> Void = { _ in }
    var onChat: (String) -> Void = { _ in }
    var onClose: () -> Void = {}

    @State private var now = Date()

    private var hour: Int { Calendar.current.component(.hour, from: now) }
    private var residenceUnits: [BuildingUnit] {
        building.units.filter { $0.spot?.kind == .home || $0.spot?.kind == .neighbor }
    }
    private var homeCount: Int { residenceUnits.filter { unit in unit.spot.map { isAtHome($0) } ?? false }.count }
    private var headerDetail: String {
        let base = "\(AddressBook.cityName) · \(districtName) · \(townName) · \(building.floorCount) 层 · \(building.occupiedCount) \(unitWord)在用"
        guard !residenceUnits.isEmpty else { return base }
        return base + " · \(homeCount)/\(residenceUnits.count) \(unitWord)在家"
    }

    private func isAtHome(_ spot: RoadSpot) -> Bool {
        if let id = spot.characterID {
            return CharacterRhythmCatalog.isAtHome(id, at: now)
        }
        guard spot.kind == .neighbor else { return false }
        return BuildingRoster.isHome(name: spot.name, at: hour)
    }

    private var floors: [Int] {
        Array((1...max(building.floorCount, 1)).reversed())
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 8) {
                header
                ForEach(floors, id: \.self) { floor in
                    floorRow(floor)
                }
            }
            .padding(16)
            .padding(.bottom, 24)
        }
        .background(PetTheme.background.ignoresSafeArea())
        .onAppear { now = .now }
    }

    private var header: some View {
        HStack(spacing: 10) {
            Image(systemName: "building.2.fill")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(PetTheme.mid)
                .frame(width: 30, height: 30)
                .background(Circle().fill(PetTheme.mid.opacity(0.1)))

            VStack(alignment: .leading, spacing: 2) {
                Text("\(building.roadName) · \(building.name)")
                    .font(.system(size: 17, weight: .bold, design: .rounded))
                    .foregroundStyle(PetTheme.deep)
                Text(headerDetail)
                    .font(.system(size: 9.5, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.5))
            }

            Spacer(minLength: 0)

            Button { onClose() } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                    .frame(width: 28, height: 28)
                    .background(Circle().fill(.white.opacity(0.9)))
            }
            .buttonStyle(.plain)
        }
        .padding(.bottom, 4)
    }

    @ViewBuilder
    private func floorRow(_ floor: Int) -> some View {
        let units = building.units(on: floor)
        if units.isEmpty {
            EmptyView()
        } else if units.allSatisfy({ $0.isEmpty }) {
            HStack {
                Text("\(floor) 楼")
                Spacer(minLength: 0)
                Text("整层空着")
            }
            .font(.system(size: 9, weight: .medium))
            .foregroundStyle(PetTheme.deep.opacity(0.3))
            .padding(.horizontal, 12)
            .padding(.vertical, 3)
        } else {
            VStack(alignment: .leading, spacing: 5) {
                Text("\(floor) 楼")
                    .font(.system(size: 9.5, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
                    .padding(.leading, 2)
                ForEach(units) { unit in
                    unitCard(unit)
                }
            }
            .padding(.top, 3)
        }
    }

    @ViewBuilder
    private func unitCard(_ unit: BuildingUnit) -> some View {
        let isFocus = unit.door == focusDoor
        if let spot = unit.spot {
            HStack(spacing: 8) {
                Text(unit.doorText)
                    .font(.system(size: 9.5, weight: .bold, design: .rounded))
                    .foregroundStyle(spot.kind == .home ? .white : PetTheme.mid)
                    .frame(width: 44, height: 20)
                    .background(
                        RoundedRectangle(cornerRadius: 5, style: .continuous)
                            .fill(spot.kind == .home ? AnyShapeStyle(PetTheme.mid) : AnyShapeStyle(PetTheme.mid.opacity(0.1)))
                    )

                VStack(alignment: .leading, spacing: 1) {
                    Text(spot.characterID.map { "\(state.name(of: $0))家" } ?? spot.name)
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.9))
                    Text(spot.detail)
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                        .lineLimit(1)
                    if spot.kind == .home || spot.kind == .neighbor {
                        let home = isAtHome(spot)
                        HStack(spacing: 3) {
                            Circle()
                                .fill(home ? Color(red: 0.24, green: 0.62, blue: 0.36) : PetTheme.deep.opacity(0.22))
                                .frame(width: 4.5, height: 4.5)
                            Text(home ? "在家" : "出门了")
                                .font(.system(size: 8.5, weight: .medium))
                                .foregroundStyle(home ? Color(red: 0.22, green: 0.52, blue: 0.32) : PetTheme.deep.opacity(0.35))
                        }
                    }
                }

                Spacer(minLength: 0)

                if spot.characterID != nil {
                    Image(systemName: "door.left.hand.open")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                } else if spot.kind == .neighbor {
                    Image(systemName: "person.2.fill")
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.25))
                } else if spot.kind == .facility {
                    Image(systemName: "building.columns.fill")
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.22))
                }
            }
            .padding(9)
            .background(
                RoundedRectangle(cornerRadius: 11, style: .continuous)
                    .fill(.white.opacity(0.9))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 11, style: .continuous)
                    .strokeBorder(PetTheme.mid.opacity(isFocus ? 0.5 : 0), lineWidth: 1.2)
            )
            .contentShape(Rectangle())
            .onTapGesture {
                guard let cid = spot.characterID else { return }
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                onEnter(cid)
            }
        } else {
            HStack {
                Text(unit.doorText)
                    .font(.system(size: 9.5, weight: .medium, design: .rounded))
                    .foregroundStyle(PetTheme.deep.opacity(0.28))
                    .frame(width: 44, alignment: .leading)
                Text("空着")
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.25))
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 9)
            .padding(.vertical, 6)
            .background(
                RoundedRectangle(cornerRadius: 11, style: .continuous)
                    .fill(.white.opacity(0.35))
            )
        }
    }
}

// MARK: - 一家店

struct ShopTarget: Identifiable {
    let roadID: String
    let number: Int
    var id: String { "\(roadID)-\(number)" }
}

struct ShopView: View {
    let state: PetState
    let road: TownRoad
    let spot: RoadSpot
    let shop: ShopInfo
    var onClose: () -> Void = {}

    private var hour: Int { Calendar.current.component(.hour, from: Date()) }
    private var isOpen: Bool { shop.isOpen(at: hour) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                header
                status
                hereNow

                VStack(spacing: 10) {
                    infoRow(icon: "sparkles", title: "招牌", value: shop.signature)
                    Divider().opacity(0.3)
                    infoRow(icon: "person.fill", title: "老板", value: shop.keeper)
                    Divider().opacity(0.3)
                    infoRow(icon: "text.quote", title: "说一句", value: shop.note)
                }
                .padding(14)
                .background(
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .fill(.white.opacity(0.9))
                )

                Text("\(AddressBook.cityName)\(AddressBook.districtName)\(AddressBook.townName)\(road.name)\(spot.number)号\(spot.building)\(spot.floor)楼\(spot.door)室")
                    .font(.system(size: 9.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
                    .textSelection(.enabled)
            }
            .padding(16)
            .padding(.bottom, 20)
        }
        .background(PetTheme.background.ignoresSafeArea())
    }

    private var header: some View {
        HStack(spacing: 11) {
            Image(systemName: spot.kind == .facility ? "building.columns.fill" : "bag.fill")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(PetTheme.mid)
                .frame(width: 38, height: 38)
                .background(Circle().fill(PetTheme.mid.opacity(0.12)))

            VStack(alignment: .leading, spacing: 2) {
                Text(spot.name)
                    .font(.system(size: 18, weight: .bold, design: .rounded))
                    .foregroundStyle(PetTheme.deep)
                Text("\(road.name) \(spot.number) 号 · \(spot.kind.label)")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.5))
            }

            Spacer(minLength: 0)

            Button { onClose() } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                    .frame(width: 28, height: 28)
                    .background(Circle().fill(.white.opacity(0.9)))
            }
            .buttonStyle(.plain)
        }
    }

    private var status: some View {
        HStack(spacing: 6) {
            Circle()
                .fill(isOpen ? Color.green.opacity(0.75) : Color.gray.opacity(0.45))
                .frame(width: 7, height: 7)
            Text(isOpen ? "营业中" : "已打烊")
                .font(.system(size: 11.5, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.8))
            Spacer(minLength: 0)
            Text(shop.hours)
                .font(.system(size: 10))
                .foregroundStyle(PetTheme.deep.opacity(0.5))
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 9)
        .background(Capsule().fill(.white.opacity(0.85)))
    }

    private var hereNow: some View {
        let visitors = DayPlanner.visitors(roadID: road.id, number: spot.number)
        return VStack(alignment: .leading, spacing: 9) {
            HStack(spacing: 5) {
                Image(systemName: "figure.wave")
                    .font(.system(size: 10, weight: .semibold))
                Text(visitors.isEmpty ? "此刻没人" : "此刻在这里")
                    .font(.system(size: 11, weight: .semibold))
                Spacer(minLength: 0)
                if visitors.isEmpty, isOpen {
                    Text("\(shop.keeper)在柜台后面")
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
            }
            .foregroundStyle(PetTheme.deep.opacity(0.8))

            if visitors.isEmpty {
                Text(isOpen ? "推门进去没有熟人，改天再来。" : "门关着，里面黑着灯。")
                    .font(.system(size: 10.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
            } else {
                ForEach(visitors, id: \.id) { visitor in
                    HStack(spacing: 9) {
                        Image(shopAvatar(visitor.id))
                            .resizable()
                            .scaledToFit()
                            .frame(width: 30, height: 30)
                            .background(Circle().fill(.white))
                            .clipShape(Circle())

                        VStack(alignment: .leading, spacing: 1) {
                            Text(state.name(of: visitor.id))
                                .font(.system(size: 11.5, weight: .semibold))
                                .foregroundStyle(PetTheme.deep.opacity(0.9))
                            Text(visitor.activity)
                                .font(.system(size: 9))
                                .foregroundStyle(PetTheme.deep.opacity(0.5))
                                .lineLimit(2)
                        }
                        Spacer(minLength: 0)
                    }
                }
            }
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(.white.opacity(0.9))
        )
    }

    private func shopAvatar(_ id: String) -> String {
        let skin = state.skins[id]
        return CharacterCatalog.profile(id)?.asset(for: .idle, skin: skin) ?? "\(id)_idle"
    }

    private func infoRow(icon: String, title: String, value: String) -> some View {
        HStack(alignment: .top, spacing: 8) {
            Image(systemName: icon)
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(PetTheme.mid.opacity(0.8))
                .frame(width: 14)
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
                Text(value)
                    .font(.system(size: 11.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.85))
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
        }
    }
}

// MARK: - 一条路的详情（地图上点路牌进这里）

struct RoadDetailView: View {
    let state: PetState
    let road: TownRoad
    var townName: String = AddressBook.townName
    var districtName: String = AddressBook.districtName
    var onEnter: (String) -> Void = { _ in }
    var onChat: (String) -> Void = { _ in }
    var onClose: () -> Void = {}

    @State private var expanded: Set<String> = []
    @State private var shopTarget: ShopTarget?

    private var hour: Int { Calendar.current.component(.hour, from: Date()) }

    private var homeSpot: RoadSpot? { road.homeSpot }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                header

                Text(road.note)
                    .font(.system(size: 11.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.62))
                    .fixedSize(horizontal: false, vertical: true)

                VStack(spacing: 8) {
                    ForEach(road.sortedSpots) { spot in
                        row(spot)
                    }
                }

                if let homeSpot, let cid = homeSpot.characterID {
                    Button {
                        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                        onEnter(cid)
                    } label: {
                        HStack(spacing: 6) {
                            Image(systemName: "door.left.hand.open")
                            Text("去\(state.name(of: cid))家")
                        }
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 13)
                        .background(Capsule().fill(PetTheme.mid))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(16)
            .padding(.bottom, 24)
        }
        .background(PetTheme.background.ignoresSafeArea())
        .sheet(item: $shopTarget) { target in
            if let road = AddressBook.road(target.roadID),
               let spot = road.spots.first(where: { $0.number == target.number }),
               let shop = AddressBook.shop(roadID: target.roadID, number: target.number) {
                ShopView(state: state, road: road, spot: spot, shop: shop, onClose: { shopTarget = nil })
            }
        }
    }

    private var header: some View {
        HStack(spacing: 10) {
            Image(systemName: "road.lanes")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(PetTheme.mid)
                .frame(width: 30, height: 30)
                .background(Circle().fill(PetTheme.mid.opacity(0.1)))

            VStack(alignment: .leading, spacing: 2) {
                Text(road.name)
                    .font(.system(size: 18, weight: .bold, design: .rounded))
                    .foregroundStyle(PetTheme.deep)
                Text("\(AddressBook.cityName) · \(districtName) · \(townName) · \(road.block)")
                    .font(.system(size: 9.5, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.5))
            }

            Spacer(minLength: 0)

            Button { onClose() } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                    .frame(width: 28, height: 28)
                    .background(Circle().fill(.white.opacity(0.9)))
            }
            .buttonStyle(.plain)
        }
    }

    private func row(_ spot: RoadSpot) -> some View {
        let isHome = spot.kind == .home
        let isOpen = expanded.contains(spot.id)
        let shop = AddressBook.shop(roadID: road.id, number: spot.number)
        let here = DayPlanner.visitors(roadID: road.id, number: spot.number)
        return VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 8) {
                Text(spot.numberText)
                    .font(.system(size: 11, weight: .bold, design: .rounded))
                    .foregroundStyle(isHome ? .white : PetTheme.mid)
                    .frame(width: 42, height: 22)
                    .background(
                        RoundedRectangle(cornerRadius: 6, style: .continuous)
                            .fill(isHome ? AnyShapeStyle(PetTheme.mid) : AnyShapeStyle(PetTheme.mid.opacity(0.1)))
                    )

                VStack(alignment: .leading, spacing: 1) {
                    HStack(spacing: 4) {
                        Text(spot.characterID.map { "\(state.name(of: $0))家" } ?? spot.name)
                            .font(.system(size: 12.5, weight: .semibold))
                            .foregroundStyle(PetTheme.deep.opacity(0.9))
                        if !here.isEmpty {
                            Text(here.map { state.name(of: $0.id) }.joined(separator: "、") + "在这")
                                .font(.system(size: 8.5, weight: .semibold))
                                .foregroundStyle(PetTheme.mid)
                                .padding(.horizontal, 5)
                                .padding(.vertical, 2)
                                .background(Capsule().fill(PetTheme.mid.opacity(0.11)))
                        }
                    }
                    Text("\(spot.kind.label) · \(spot.building) \(spot.floor) 楼 \(spot.door) 室")
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }

                Spacer(minLength: 0)

                if isHome {
                    Image(systemName: "house.fill")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                } else if let shop {
                    HStack(spacing: 2) {
                        Circle()
                            .fill(shop.isOpen(at: hour) ? Color.green.opacity(0.7) : Color.gray.opacity(0.4))
                            .frame(width: 5, height: 5)
                        Text(shop.isOpen(at: hour) ? "营业中" : "打烊")
                            .font(.system(size: 8, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(0.45))
                    }
                } else {
                    Image(systemName: isOpen ? "chevron.up" : "chevron.down")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.25))
                }
            }

            if isOpen {
                Text(spot.detail)
                    .font(.system(size: 10.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                    .padding(.leading, 50)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(10)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(.white.opacity(isHome ? 0.95 : 0.8))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(PetTheme.mid.opacity(isHome ? 0.28 : 0), lineWidth: 1)
        )
        .contentShape(Rectangle())
        .onTapGesture {
            guard !isHome else { return }
            if shop != nil {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                shopTarget = ShopTarget(roadID: road.id, number: spot.number)
            } else {
                withAnimation(.easeOut(duration: 0.16)) {
                    if isOpen { expanded.remove(spot.id) } else { expanded.insert(spot.id) }
                }
            }
        }
    }
}
