import SwiftUI
import UIKit

// MARK: - 角色档案

struct CharacterDossier {
    let age: Int
    let birthday: String
    let height: Int
    let hometown: String
    let traits: [String]
    let likes: String
    let dislikes: String
    let secret: String
    let motto: String
}

enum DossierCatalog {
    static func dossier(_ id: String) -> CharacterDossier {
        switch id {
        case "shen":
            return CharacterDossier(
                age: 19, birthday: "6 月 8 日", height: 158, hometown: "深海 · 鲸落湾",
                traits: ["慢性子", "会照顾人", "尾巴藏不住情绪"],
                likes: "热可可、下雨天、给尾巴梳鳞",
                dislikes: "突然的巨响、浪费食物",
                secret: "会把主人掉在房间里的头发收进小瓶子",
                motto: "慢慢来，我在。"
            )
        case "grok":
            return CharacterDossier(
                age: 20, birthday: "11 月 7 日", height: 168, hometown: "北境 · 铁锈城",
                traits: ["嘴硬", "护短", "行动派"],
                likes: "磨斧头、肉干、赢",
                dislikes: "客套话、背后说人",
                secret: "偷偷给那把巨斧起了名字，谁问都不承认",
                motto: "别死了，剩下的我来。"
            )
        case "qwen":
            return CharacterDossier(
                age: 19, birthday: "4 月 28 日", height: 160, hometown: "云上 · 折扇巷",
                traits: ["傲娇", "讲究", "心软"],
                likes: "红茶、折扇、被夸有品味",
                dislikes: "失礼、被叫「小」",
                secret: "扇子背面写满了平时说不出口的话",
                motto: "本小姐才不是担心你。"
            )
        case "gemini":
            return CharacterDossier(
                age: 18, birthday: "5 月 21 日", height: 152, hometown: "星海 · 双子港",
                traits: ["好奇", "黏人", "情绪写在耳朵上"],
                likes: "毛线球、被摸头、新鲜事",
                dislikes: "一个人待着、打雷",
                secret: "打雷时会抱着尾巴钻进被子里，第二天假装没事",
                motto: "诶！这个超好玩的～"
            )
        case "claude":
            return CharacterDossier(
                age: 23, birthday: "11 月 30 日", height: 165, hometown: "旧书页之间",
                traits: ["温和", "爱读书", "擅长倾听"],
                likes: "旧书、红茶、安静的下午",
                dislikes: "吵闹、书被折角",
                secret: "最喜欢的那本书里夹着一张一直没送出去的便签",
                motto: "要不要试试另一种可能？"
            )
        case "gpt":
            return CharacterDossier(
                age: 22, birthday: "3 月 14 日", height: 172, hometown: "龙脊山",
                traits: ["干练", "工作狂", "龙族骄傲"],
                likes: "清单、训练、在高处飞一圈",
                dislikes: "拖延、被质疑能力",
                secret: "累到不行时会躲到云上睡十分钟，再回来继续",
                motto: "已确认，执行。"
            )
        case "kimi":
            return CharacterDossier(
                age: 20, birthday: "9 月 15 日", height: 156, hometown: "月背 · 静海站",
                traits: ["安静", "慢热", "用行动关心人"],
                likes: "月亮、热牛奶、给人盖毯子",
                dislikes: "拥挤、被突然点名",
                secret: "总会给晚归的人留一盏灯，哪怕自己先困了",
                motto: "……我在。"
            )
        case "glm":
            return CharacterDossier(
                age: 21, birthday: "7 月 8 日", height: 170, hometown: "雪原 · 白狐岭",
                traits: ["清冷", "逻辑强", "偶尔狡黠"],
                likes: "谜题、雪、安静",
                dislikes: "寒暄、尾巴被摸",
                secret: "其实记得每个人随口说过的小事，只是不说",
                motto: "可行。"
            )
        case "doubao":
            return CharacterDossier(
                age: 18, birthday: "5 月 20 日", height: 155, hometown: "电子海 · SEED 站",
                traits: ["话痨", "热心", "永远在安利"],
                likes: "新 gadget、直播、被需要",
                dislikes: "冷场、消息没人回",
                secret: "怀里的小电视玩偶里藏着一整格糖",
                motto: "我跟你讲，这个超厉害的！"
            )
        default:
            return CharacterDossier(
                age: 18, birthday: "1 月 1 日", height: 158, hometown: "海湾小镇",
                traits: ["温和", "好奇"],
                likes: "晒太阳、散步",
                dislikes: "下雨没带伞",
                secret: "还没有写",
                motto: "今天也一起加油吧。"
            )
        }
    }
}

// MARK: - 角色卡

struct CharacterCardView: View {
    let state: PetState
    let care: CareProgress
    let plots: [TownPlot]
    let id: String
    let status: String
    var onClose: () -> Void
    var onSelect: (() -> Void)? = nil
    var onHi: (() -> Void)? = nil

    @State private var showChat = false

    private var profile: CharacterProfile? { CharacterCatalog.profile(id) }
    private var data: CharacterState { state.state(id) }
    private var dossier: CharacterDossier { DossierCatalog.dossier(id) }
    private var mood: PetMood { state.mood(id) }
    private var wish: CareItem { CareWishStore.wish(for: id) }
    private var wishDone: Bool { CareWishStore.isDone(for: id) }
    private var ownedPlots: Int { plots.filter { $0.owned }.count }
    private var shops: Int { plots.filter { $0.shop != nil }.count }

    private var townState: TownSimState { TownSimStore.load() }

    /// 小镇模拟里，她最近常碰见的人（同区相遇会累积）
    private var townBonds: [(id: String, count: Int)] {
        CharacterCatalog.all
            .filter { !$0.locked && $0.id != id }
            .compactMap { other -> (id: String, count: Int)? in
                let count = TownSimEngine.bond(townState, id, other.id)
                return count > 0 ? (id: other.id, count: count) : nil
            }
            .sorted { $0.count > $1.count }
            .prefix(3)
            .map { $0 }
    }

    private var latestTownEvent: TownEvent? {
        townState.events.last { $0.participants.contains(id) }
    }

    private var socialBest: (id: String, score: Double)? {
        CharacterBondStore.shared.closeFriends(of: id, minScore: 55).first
    }

    private var moodEmoji: String {
        switch mood {
        case .happy: return "😊"
        case .idle: return "🫧"
        case .sleepy: return "🥱"
        case .sleeping: return "😴"
        case .eating: return "🍙"
        case .angry: return "😤"
        case .dizzy: return "😵"
        }
    }

    var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .bottom) {
                Color.black.opacity(0.34)
                    .ignoresSafeArea()
                    .onTapGesture { onClose() }

                card
                    .frame(maxHeight: geo.size.height * 0.86)
                    .padding(.horizontal, 10)
                    .padding(.bottom, 10)
            }
        }
        .ignoresSafeArea()
        .fullScreenCover(isPresented: $showChat) {
            ChatView(characterID: id)
        }
    }

    private var card: some View {
        VStack(spacing: 0) {
            Capsule()
                .fill(Color.black.opacity(0.12))
                .frame(width: 36, height: 4)
                .padding(.top, 9)
                .padding(.bottom, 4)

            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    header
                    assetRow
                    statusBars
                    todayCard
                    dossierGrid

                    section("性格") {
                        HStack(spacing: 6) {
                            ForEach(dossier.traits, id: \.self) { trait in
                                Text(trait)
                                    .font(.system(size: 10, weight: .medium))
                                    .foregroundStyle(PetTheme.deep.opacity(0.72))
                                    .padding(.horizontal, 9)
                                    .padding(.vertical, 5)
                                    .background(Capsule().fill(PetTheme.mid.opacity(0.10)))
                            }
                        }
                    }

                    townSection

                    section("喜欢 / 不喜欢") {
                        VStack(alignment: .leading, spacing: 6) {
                            HStack(alignment: .top, spacing: 6) {
                                Text("💗").font(.system(size: 11))
                                Text(dossier.likes)
                                    .font(.system(size: 12))
                                    .foregroundStyle(PetTheme.deep.opacity(0.72))
                            }
                            HStack(alignment: .top, spacing: 6) {
                                Text("💢").font(.system(size: 11))
                                Text(dossier.dislikes)
                                    .font(.system(size: 12))
                                    .foregroundStyle(PetTheme.deep.opacity(0.72))
                            }
                        }
                    }

                    wishCard
                    secretCard
                    buttons
                }
                .padding(.horizontal, 18)
                .padding(.top, 8)
                .padding(.bottom, 18)
            }
        }
        .background(
            RoundedRectangle(cornerRadius: 26, style: .continuous)
                .fill(Color(red: 0.975, green: 0.98, blue: 1.0))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 26, style: .continuous)
                .stroke(.white.opacity(0.8), lineWidth: 1)
        )
        .shadow(color: .black.opacity(0.18), radius: 24, y: 10)
    }

    private var header: some View {
        HStack(alignment: .center, spacing: 14) {
            ZStack(alignment: .bottom) {
                Circle()
                    .fill(
                        LinearGradient(
                            colors: [
                                (profile?.tint ?? PetTheme.mid).opacity(0.30),
                                (profile?.tint ?? PetTheme.mid).opacity(0.08)
                            ],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                    )
                    .frame(width: 92, height: 92)

                if let profile {
                    Image(profile.asset(for: .idle, skin: state.skins[id]))
                        .resizable()
                        .interpolation(.high)
                        .scaledToFit()
                        .frame(height: 96)
                        .offset(y: 6)
                }
            }
            .frame(width: 96, height: 96)
            .clipShape(Circle())

            VStack(alignment: .leading, spacing: 4) {
                Text(state.name(of: id))
                    .font(.system(size: 22, weight: .bold))
                    .foregroundStyle(PetTheme.deep)
                Text(profile?.subtitle ?? "海湾小镇居民")
                    .font(.system(size: 11))
                    .foregroundStyle(PetTheme.deep.opacity(0.52))
                Text("Lv.\(data.level) · \(CareCatalog.title(for: data.affection))")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
                HStack(spacing: 4) {
                    Text(moodEmoji).font(.system(size: 10))
                    Text("\(mood.label) · \(status)")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.58))
                        .lineLimit(1)
                }
            }
            Spacer(minLength: 0)
        }
    }

    private var statusBars: some View {
        HStack(spacing: 12) {
            statBar("饱食度", value: data.fullness, tint: Color(red: 0.92, green: 0.60, blue: 0.26))
            statBar("亲密 Lv.\(data.affectionProgress.stage.id + 1)",
                    value: data.affectionBarValue,
                    tint: Color(red: 0.87, green: 0.42, blue: 0.55),
                    total: data.affectionBarTotal)
        }
    }

    private func statBar(_ title: String, value: Int, tint: Color, total: Int = 100) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(title)
                    .font(.system(size: 9))
                    .foregroundStyle(.secondary)
                Spacer()
                Text(total == 100 ? "\(value)" : "\(value)/\(total)")
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
            }
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(tint.opacity(0.14))
                    Capsule()
                        .fill(tint.opacity(0.72))
                        .frame(width: geo.size.width * CGFloat(max(0, min(total, value))) / CGFloat(max(1, total)))
                }
            }
            .frame(height: 4)
        }
    }

    private var assetRow: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("资产 · 你们一起攒的")
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(.secondary)
            HStack(spacing: 8) {
                assetTile("🪙", "\(care.coins)", "金币")
                assetTile("🏠", "\(ownedPlots)", "地块")
                assetTile("🏪", "\(shops)", "店铺")
            }
        }
    }

    private func assetTile(_ icon: String, _ value: String, _ label: String) -> some View {
        VStack(spacing: 3) {
            Text(icon).font(.system(size: 16))
            Text(value)
                .font(.system(size: 17, weight: .bold, design: .rounded))
                .foregroundStyle(PetTheme.deep)
            Text(label)
                .font(.system(size: 9))
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 9)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(.white)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .stroke(PetTheme.mid.opacity(0.10), lineWidth: 1)
        )
    }

    private var todayCard: some View {
        section("今天") {
            TimelineView(.periodic(from: AppClock.now, by: 60)) { context in
                let hour = Calendar.current.component(.hour, from: context.date)
                let schedule = CharacterDay.schedule(for: id)
                VStack(spacing: 0) {
                    ForEach(Array(schedule.enumerated()), id: \.element.id) { index, entry in
                        let isNow = entry.contains(hour: hour)
                        HStack(spacing: 8) {
                            Text(entry.timeText)
                                .font(.system(size: 9, weight: .medium, design: .monospaced))
                                .foregroundStyle(isNow ? PetTheme.mid : PetTheme.deep.opacity(0.40))
                                .frame(width: 70, alignment: .leading)

                            Text(entry.moment.emoji)
                                .font(.system(size: 13))
                                .frame(width: 20)

                            VStack(alignment: .leading, spacing: 1) {
                                Text(entry.moment.title)
                                    .font(.system(size: 11.5, weight: isNow ? .semibold : .regular))
                                    .foregroundStyle(PetTheme.deep.opacity(isNow ? 0.92 : 0.70))
                                    .lineLimit(1)
                                Text(entry.moment.place)
                                    .font(.system(size: 9))
                                    .foregroundStyle(PetTheme.deep.opacity(0.40))
                            }

                            Spacer(minLength: 0)

                            if isNow {
                                Text("现在")
                                    .font(.system(size: 8, weight: .bold))
                                    .foregroundStyle(PetTheme.mid)
                                    .padding(.horizontal, 6)
                                    .padding(.vertical, 2)
                                    .background(Capsule().fill(PetTheme.mid.opacity(0.10)))
                            }
                        }
                        .padding(.vertical, 5)
                        .padding(.horizontal, 8)
                        .background(
                            RoundedRectangle(cornerRadius: 8, style: .continuous)
                                .fill(isNow ? PetTheme.mid.opacity(0.08) : Color.clear)
                        )

                        if index < schedule.count - 1 {
                            Divider()
                                .opacity(0.35)
                                .padding(.leading, 86)
                        }
                    }
                }
                .padding(.vertical, 3)
                .background(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .fill(.white.opacity(0.66))
                )
            }
        }
    }

    private var dossierGrid: some View {
        section("档案") {
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 9) {
                infoCell("年龄", "\(dossier.age) 岁")
                infoCell("生日", dossier.birthday)
                infoCell("身高", "\(dossier.height) cm")
                infoCell("家乡", dossier.hometown)
            }
        }
    }

    private func infoCell(_ title: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.system(size: 9))
                .foregroundStyle(.secondary)
            Text(value)
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.82))
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .background(
            RoundedRectangle(cornerRadius: 9, style: .continuous)
                .fill(.white.opacity(0.7))
        )
    }

    private var wishCard: some View {
        HStack(spacing: 10) {
            Text(wish.emoji)
                .font(.system(size: 26))
                .frame(width: 42, height: 42)
                .background(Circle().fill(.white))
            VStack(alignment: .leading, spacing: 2) {
                Text("今天的心愿")
                    .font(.system(size: 9))
                    .foregroundStyle(.secondary)
                Text(wish.name)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(PetTheme.deep)
            }
            Spacer()
            Text(wishDone ? "已实现" : "还没实现")
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(wishDone ? Color(red: 0.20, green: 0.55, blue: 0.35) : PetTheme.deep.opacity(0.40))
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .background(Capsule().fill(.white.opacity(0.8)))
        }
        .padding(10)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(PetTheme.mid.opacity(0.07))
        )
    }

    private var secretCard: some View {
        HStack(alignment: .top, spacing: 8) {
            Text("🤫").font(.system(size: 13))
            VStack(alignment: .leading, spacing: 2) {
                Text("小秘密")
                    .font(.system(size: 9))
                    .foregroundStyle(.secondary)
                Text(dossier.secret)
                    .font(.system(size: 11))
                    .foregroundStyle(PetTheme.deep.opacity(0.62))
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private var buttons: some View {
        VStack(spacing: 8) {
            HStack(spacing: 10) {
                if let onSelect, id != state.selectedID {
                    Button {
                        onSelect()
                        onClose()
                    } label: {
                        Text("设为主位")
                            .font(.system(size: 14, weight: .semibold))
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Capsule().fill(PetTheme.mid))
                    }
                }

                Button {
                    showChat = true
                } label: {
                    Text("聊两句")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                }
            }

            HStack(spacing: 16) {
                if let onHi {
                    Button {
                        onHi()
                    } label: {
                        Text("打个招呼")
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(0.55))
                    }
                }
                Button {
                    onClose()
                } label: {
                    Text("收起")
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
            }
        }
    }

    private var townSection: some View {
        section("在镇上") {
            VStack(alignment: .leading, spacing: 8) {
                if let event = latestTownEvent {
                    HStack(alignment: .top, spacing: 6) {
                        Text("🫧")
                            .font(.system(size: 10))
                        VStack(alignment: .leading, spacing: 2) {
                            Text(event.text)
                                .font(.system(size: 11.5))
                                .foregroundStyle(PetTheme.deep.opacity(0.72))
                                .fixedSize(horizontal: false, vertical: true)
                            Text(event.date, format: .dateTime.month().day().hour().minute())
                                .font(.system(size: 8))
                                .foregroundStyle(PetTheme.deep.opacity(0.32))
                        }
                    }
                } else {
                    Text("她最近还没在镇上留下什么动静。")
                        .font(.system(size: 11))
                        .foregroundStyle(PetTheme.deep.opacity(0.42))
                }

                if let best = socialBest {
                    Text("和 \(state.name(of: best.id)) 最要好 · 亲密度 \(Int(best.score))")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.mid.opacity(0.82))
                }

                if !townBonds.isEmpty {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 6) {
                            Text("最近常碰见")
                                .font(.system(size: 9))
                                .foregroundStyle(PetTheme.deep.opacity(0.4))
                            ForEach(townBonds, id: \.id) { bond in
                                HStack(spacing: 3) {
                                    miniAvatar(bond.id)
                                    Text(state.name(of: bond.id))
                                        .font(.system(size: 9, weight: .semibold))
                                        .foregroundStyle(PetTheme.deep.opacity(0.7))
                                    Text("\(bond.count) 次")
                                        .font(.system(size: 8))
                                        .foregroundStyle(PetTheme.mid.opacity(0.7))
                                }
                                .padding(.horizontal, 6)
                                .padding(.vertical, 3)
                                .background(Capsule().fill(PetTheme.mid.opacity(0.09)))
                            }
                        }
                    }
                }
            }
        }
    }

    private func miniAvatar(_ id: String) -> some View {
        Group {
            if let profile = CharacterCatalog.profile(id) {
                Image(profile.asset(for: .happy))
                    .resizable()
                    .scaledToFit()
                    .padding(1)
                    .background(Circle().fill(.white))
                    .clipShape(Circle())
            } else {
                Circle().fill(PetTheme.mid.opacity(0.2))
            }
        }
        .frame(width: 16, height: 16)
    }

    private func section<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            Text(title)
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(.secondary)
            content()
        }
    }
}
