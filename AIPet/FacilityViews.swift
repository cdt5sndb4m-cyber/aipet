import SwiftUI

// MARK: - 设施清单

struct TownFacilityListView: View {
    let townID: String
    let townName: String

    @Environment(\.dismiss) private var dismiss

    private var facilities: [TownFacility] { TownFacilityCatalog.facilities(for: townID) }

    private var openCount: Int { facilities.filter(\.isOpenNow).count }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    HStack(spacing: 12) {
                        Image(systemName: "building.2.crop.circle.fill")
                            .font(.system(size: 30))
                            .foregroundStyle(PetTheme.mid)
                        VStack(alignment: .leading, spacing: 3) {
                            Text("\(townName)的生活设施")
                                .font(.system(size: 15, weight: .bold))
                                .foregroundStyle(PetTheme.deep)
                            Text("共 \(facilities.count) 处 · 现在 \(openCount) 处营业中")
                                .font(.system(size: 10.5, weight: .medium))
                                .foregroundStyle(PetTheme.deep.opacity(0.55))
                        }
                    }
                    .padding(.vertical, 4)
                }

                ForEach(FacilityKind.allCases) { kind in
                    let items = facilities.filter { $0.kind == kind }
                    if !items.isEmpty {
                        Section {
                            ForEach(items) { facility in
                                row(facility)
                            }
                        } header: {
                            HStack(spacing: 5) {
                                Text(kind.emoji)
                                Text(kind.title)
                            }
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("生活设施")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("完成") { dismiss() }
                }
            }
        }
        .tint(PetTheme.mid)
    }

    private func row(_ facility: TownFacility) -> some View {
        HStack(alignment: .top, spacing: 9) {
            Text(facility.kind.emoji)
                .font(.system(size: 20))
                .frame(width: 28, height: 28)
                .background(Circle().fill(facility.kind.tint.opacity(0.12)))

            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 6) {
                    Text(facility.name)
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.92))
                    Text(facility.statusText)
                        .font(.system(size: 8, weight: .bold))
                        .foregroundStyle(facility.isOpenNow ? Color(red: 0.18, green: 0.52, blue: 0.32) : PetTheme.deep.opacity(0.38))
                        .padding(.horizontal, 4)
                        .padding(.vertical, 1.5)
                        .background(Capsule().fill(facility.isOpenNow ? Color(red: 0.88, green: 0.95, blue: 0.86) : Color.black.opacity(0.05)))
                }
                Text(doorLine(facility))
                    .font(.system(size: 9.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.48))
                Text(facility.detail)
                    .font(.system(size: 10.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.66))
                    .lineLimit(2)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(.vertical, 3)
    }

    private func doorLine(_ facility: TownFacility) -> String {
        if let door = TownRoadCatalog.door(for: facility) {
            return "\(door.road.name) \(door.numberText) · \(facility.hoursText)"
        }
        return "\(facility.hoursText) · \(facility.address)"
    }
}

// MARK: - 单个设施

struct FacilityDetailView: View {
    let facility: TownFacility
    var state: PetState? = nil
    var townName: String = AddressBook.townName
    var districtName: String = AddressBook.districtName
    @Environment(\.dismiss) private var dismiss
    @State private var showRoad = false

    private var door: TownDoor? { TownRoadCatalog.door(for: facility) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack(alignment: .top, spacing: 13) {
                    Text(facility.kind.emoji)
                        .font(.system(size: 34))
                        .frame(width: 54, height: 54)
                        .background(Circle().fill(facility.kind.tint.opacity(0.14)))

                    VStack(alignment: .leading, spacing: 4) {
                        Text(facility.name)
                            .font(.system(size: 21, weight: .bold, design: .rounded))
                            .foregroundStyle(PetTheme.deep)
                        Text(facility.kind.title)
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(facility.kind.tint)
                        HStack(spacing: 5) {
                            Circle()
                                .fill(facility.isOpenNow ? Color(red: 0.20, green: 0.58, blue: 0.34) : Color.gray.opacity(0.5))
                                .frame(width: 6, height: 6)
                            Text(facility.isOpenNow ? "现在营业中" : "现在已打烊")
                                .font(.system(size: 9.5, weight: .medium))
                                .foregroundStyle(PetTheme.deep.opacity(0.55))
                        }
                    }
                    Spacer(minLength: 0)
                }

                HStack(spacing: 8) {
                    infoCard("营业时间", facility.hoursText, "clock.fill")
                    infoCard("位置", facility.address, "mappin.and.ellipse")
                }

                if let door {
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Label("门牌", systemImage: "signpost.right.fill")
                                .font(.system(size: 11, weight: .bold))
                                .foregroundStyle(PetTheme.deep.opacity(0.78))
                            Spacer()
                            Text("\(door.road.name) \(door.numberText)")
                                .font(.system(size: 11.5, weight: .semibold, design: .rounded))
                                .foregroundStyle(PetTheme.mid)
                        }
                        Text("沿街第 \(door.spot.number) 户 · \(door.road.block)")
                            .font(.system(size: 10))
                            .foregroundStyle(PetTheme.deep.opacity(0.45))
                        if state != nil {
                            Button {
                                showRoad = true
                            } label: {
                                HStack(spacing: 5) {
                                    Image(systemName: "road.lanes")
                                    Text("看这条街的门牌")
                                }
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(PetTheme.mid)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(13)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(.white.opacity(0.86)))
                }

                VStack(alignment: .leading, spacing: 6) {
                    Text("这里是什么地方")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.85))
                    Text(facility.detail)
                        .font(.system(size: 12.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.68))
                        .fixedSize(horizontal: false, vertical: true)
                }
                .padding(13)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(.white.opacity(0.86)))

                VStack(alignment: .leading, spacing: 6) {
                    Text("谁会来这里")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.85))
                    Text(crowdText)
                        .font(.system(size: 12))
                        .foregroundStyle(PetTheme.deep.opacity(0.62))
                        .fixedSize(horizontal: false, vertical: true)
                }
                .padding(13)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(.white.opacity(0.86)))

                Text(door == nil ? "这是镇上的一处日常角落，路还没铺到它门口。" : "这条路已经铺到门口了，地址簿里也能按门牌找到它。")
                    .font(.system(size: 10.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.42))
                    .fixedSize(horizontal: false, vertical: true)
            }
            .padding(16)
            .padding(.bottom, 20)
        }
        .background(PetTheme.background.ignoresSafeArea())
        .overlay(alignment: .topTrailing) {
            Button { dismiss() } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                    .frame(width: 28, height: 28)
                    .background(Circle().fill(.white.opacity(0.92)))
            }
            .buttonStyle(.plain)
            .padding(14)
        }
        .sheet(isPresented: $showRoad) {
            if let state, let door {
                RoadDetailView(
                    state: state,
                    road: door.road,
                    townName: townName,
                    districtName: districtName,
                    onClose: { showRoad = false }
                )
            }
        }
    }

    private func infoCard(_ title: String, _ value: String, _ icon: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 4) {
                Image(systemName: icon)
                Text(title)
            }
            .font(.system(size: 9, weight: .semibold))
            .foregroundStyle(PetTheme.deep.opacity(0.42))
            Text(value)
                .font(.system(size: 10.5, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.78))
                .lineLimit(2)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(10)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(.white.opacity(0.82)))
    }

    private var crowdText: String {
        switch facility.kind {
        case .residence:
            return "下班的人、推婴儿车的年轻父母、在楼下下棋的老人。饭点能闻到各家厨房的味道。"
        case .school:
            return "学生、接孩子的家长、门口卖文具和烤肠的小摊。放学铃一响，整条街都热闹起来。"
        case .hospital:
            return "拿药的老人、带孩子看病的父母、值夜班的护士。门口的便利店生意一直不错。"
        case .restaurant:
            return "附近的上班族、放学不回家的学生、晚上出来吃宵夜的邻居。老板能叫出很多人的名字。"
        case .market:
            return "早起买菜的居民、餐馆采购、推着小车卖豆腐和咸菜的人。地面总是湿的，声音很杂。"
        case .bank:
            return "取退休金的老人、办贷款的店主、午休时间来打流水的上班族。"
        case .pharmacy:
            return "买常用药的邻居、量血压的老人、夜里按门铃的急诊家属。"
        case .park:
            return "打太极的老人、遛狗的年轻人、放学后在草地上追跑的小孩。"
        case .transit:
            return "通勤的人、拖着行李箱的旅客、在站牌下吃早饭的学生。末班车前后最安静。"
        case .government:
            return "办社保和居住证明的居民、来咨询政策的老人、门口维持秩序的保安。"
        case .culture:
            return "下棋的老人、排练合唱的阿姨、周末来看电影或展览的年轻人。"
        case .delivery:
            return "取快递的邻居、来寄件的店主、在门口顺便买瓶水的人。"
        case .cafe:
            return "带电脑办公的人、约会的情侣、放学来写作业的学生。下午三点以后最安静。"
        }
    }
}
