import SwiftUI

/// 养成中心：商店、每日任务、猜拳、成就和日记
struct CareCenterView: View {
    @Environment(\.dismiss) private var dismiss

    @State private var tab = 0
    @State private var progress = CareStore.load()
    @State private var pet = PetStore.load()
    @State private var toast: String?
    @State private var rpsMine: Int?
    @State private var rpsHers: Int?
    @State private var rpsText = ""

    @State private var memory: [MemoryCard] = []
    @State private var memoryFirst: Int?
    @State private var memoryBusy = false
    @State private var memoryMoves = 0
    @State private var memoryReward: Int?
    @State private var selectedKeepsake: BondKeepsake?
    @State private var calendarMonth = Date()
    @State private var garden = GardenStore.load()
    @State private var hobby = HobbyStore.load(characterID: PetStore.load().selectedID)
    @State private var commissions = CommissionStore.loadForToday()

    private let moods = ["✊", "✌️", "✋"]

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                topBar

                Picker("", selection: $tab) {
                    Text("商店").tag(0)
                    Text("任务").tag(1)
                    Text("玩法").tag(2)
                    Text("档案").tag(3)
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 16)
                .padding(.vertical, 10)

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 14) {
                        switch tab {
                        case 0: shop
                        case 1: questList
                        case 2: playGround
                        default: archiveView
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 30)
                    .padding(.top, 4)
                }
            }
            .background(PetTheme.background.ignoresSafeArea())
            .navigationTitle("养成小屋")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("完成") { dismiss() }
                        .foregroundStyle(PetTheme.mid)
                }
            }
            .overlay(alignment: .bottom) { toastView }
            .sheet(item: $selectedKeepsake) { item in
                keepsakeDetail(item)
                    .presentationDetents([.height(330)])
                    .presentationDragIndicator(.visible)
            }
            .onAppear {
                progress.rollover()
                CareStore.save(progress)
                commissions = CommissionStore.loadForToday()
                if memory.isEmpty {
                    startMemory()
                }
            }
        }
    }

    // MARK: - 顶栏

    private var topBar: some View {
        HStack(spacing: 10) {
            HStack(spacing: 5) {
                Text("🪙").font(.system(size: 15))
                Text("\(progress.coins)")
                    .font(.system(size: 15, weight: .bold))
                    .monospacedDigit()
                    .foregroundStyle(PetTheme.deep)
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 7)
            .background(Capsule().fill(.white.opacity(0.85)))

            Text("\(pet.heroName) · \(CareCatalog.title(for: pet.hero.affection))")
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.6))

            Spacer()

            Button {
                checkIn()
            } label: {
                HStack(spacing: 4) {
                    Image(systemName: progress.canCheckIn ? "calendar.badge.plus" : "checkmark.seal.fill")
                        .font(.system(size: 11, weight: .semibold))
                    Text(progress.canCheckIn ? "签到" : "已签 \(progress.streak) 天")
                        .font(.system(size: 11, weight: .semibold))
                }
                .foregroundStyle(progress.canCheckIn ? .white : PetTheme.deep.opacity(0.5))
                .padding(.horizontal, 11)
                .padding(.vertical, 7)
                .background(
                    Capsule().fill(progress.canCheckIn ? PetTheme.mid : Color.white.opacity(0.7))
                )
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 16)
        .padding(.top, 6)
    }

    // MARK: - 商店

    private var shop: some View {
        let wishItem = CareWishStore.isDone(for: pet.selectedID)
            ? nil
            : CareWishStore.wish(for: pet.selectedID)
        let affectionFull = AffectionBudget.remaining(for: pet.hero.affection) == 0

        return VStack(spacing: 12) {
            sectionHeader("给她买点什么",
                         subtitle: affectionFull
                            ? "今天心意已满，买东西只加饱食和经验"
                            : "食物当顿吃，玩具当场玩；带「心愿」标的买给她有额外金币")

            ForEach(CareCatalog.items) { item in
                let wished = wishItem?.id == item.id
                HStack(spacing: 12) {
                    Text(item.emoji)
                        .font(.system(size: 26))
                        .frame(width: 46, height: 46)
                        .background(Circle().fill(.white.opacity(0.9)))

                    VStack(alignment: .leading, spacing: 3) {
                        HStack(spacing: 5) {
                            Text(item.name)
                                .font(.system(size: 14, weight: .semibold))
                                .foregroundStyle(PetTheme.deep)
                            if wished { chip("心愿", .orange) }
                        }
                        Text(item.desc)
                            .font(.system(size: 10))
                            .foregroundStyle(PetTheme.deep.opacity(0.45))
                            .lineLimit(1)
                        HStack(spacing: 5) {
                            if item.fullness > 0 { chip("+\(item.fullness) 饱食", .orange) }
                            if item.affection > 0 && !affectionFull { chip("+\(item.affection) 亲密", .pink) }
                            if item.exp > 0 { chip("+\(item.exp) 经验", PetTheme.mid) }
                        }
                    }

                    Spacer(minLength: 4)

                    Button {
                        buy(item)
                    } label: {
                        Text("\(item.price)")
                            .font(.system(size: 12, weight: .bold))
                            .monospacedDigit()
                            .foregroundStyle(.white)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 7)
                            .background(Capsule().fill(progress.coins >= item.price ? PetTheme.mid : Color.gray.opacity(0.45)))
                    }
                    .buttonStyle(.plain)
                }
                .padding(12)
                .background(
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .fill(.white.opacity(0.6))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .stroke(wished ? PetTheme.mid.opacity(0.5) : .clear, lineWidth: 1.2)
                )
            }
        }
    }

    // MARK: - 任务

    private var questList: some View {
        VStack(spacing: 12) {
            sectionHeader("今天的任务", subtitle: "每天 0 点刷新，全部领完还有宝箱")

            ForEach(QuestCatalog.daily) { quest in
                let done = progress.progress(quest) >= quest.target
                let claimed = progress.isClaimed(quest)

                HStack(spacing: 12) {
                    Text(quest.icon)
                        .font(.system(size: 22))
                        .frame(width: 40, height: 40)
                        .background(Circle().fill(.white.opacity(0.9)))

                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text(quest.title)
                                .font(.system(size: 13, weight: .semibold))
                                .foregroundStyle(PetTheme.deep)
                            Spacer()
                            Text("\(min(progress.progress(quest), quest.target))/\(quest.target)")
                                .font(.system(size: 10))
                                .monospacedDigit()
                                .foregroundStyle(PetTheme.deep.opacity(0.45))
                        }
                        ProgressView(value: Double(min(progress.progress(quest), quest.target)),
                                     total: Double(quest.target))
                            .tint(claimed ? .gray : PetTheme.mid)
                            .scaleEffect(x: 1, y: 0.7, anchor: .center)
                    }

                    Button {
                        claim(quest)
                    } label: {
                        Text(claimed ? "已领" : (done ? "领 \(quest.reward)" : "🪙\(quest.reward)"))
                            .font(.system(size: 11, weight: .bold))
                            .foregroundStyle(claimed ? Color.gray : (done ? .white : PetTheme.deep.opacity(0.35)))
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(
                                Capsule().fill(done && !claimed ? PetTheme.mid : Color.white.opacity(0.8))
                            )
                    }
                    .buttonStyle(.plain)
                    .disabled(!done || claimed)
                }
                .padding(12)
                .background(
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .fill(.white.opacity(0.6))
                )
            }

            chatQuestCard
            chatMilestoneCard

            dailyClearCard
            commissionCard

            sectionHeader("本周的四件事", subtitle: "每周一 0 点刷新，不用赶")

            VStack(spacing: 0) {
                ForEach(WeeklyQuestCatalog.all) { quest in
                    weeklyRow(quest)
                    if quest.id != WeeklyQuestCatalog.all.last?.id {
                        Divider()
                            .padding(.leading, 52)
                            .opacity(0.35)
                    }
                }
            }
            .padding(.vertical, 4)
            .background(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .fill(.white.opacity(0.6))
            )

            diaryCard
        }
    }

    private var commissionCard: some View {
        let items = commissions.ids.compactMap(CommissionCatalog.commission)

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("今日委托")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Text("她今天想请你帮两件小事")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
                Spacer()
                Text("\(commissions.claimed.count)/\(max(1, items.count))")
                    .font(.system(size: 9, weight: .medium))
                    .monospacedDigit()
                    .foregroundStyle(PetTheme.mid)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(Capsule().fill(PetTheme.mid.opacity(0.1)))
            }

            ForEach(items) { item in
                let value = min(commissionProgress(item.kind), item.target)
                let done = value >= item.target
                let claimed = commissions.claimed.contains(item.id)

                HStack(spacing: 10) {
                    Text(item.icon)
                        .font(.system(size: 20))
                        .frame(width: 36, height: 36)
                        .background(Circle().fill(.white.opacity(0.85)))

                    VStack(alignment: .leading, spacing: 5) {
                        HStack {
                            Text(item.title)
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(PetTheme.deep)
                            Spacer()
                            Text("\(value)/\(item.target)")
                                .font(.system(size: 9))
                                .monospacedDigit()
                                .foregroundStyle(PetTheme.deep.opacity(0.4))
                        }
                        ProgressView(value: Double(value), total: Double(item.target))
                            .tint(claimed ? .gray : PetTheme.mid)
                            .scaleEffect(x: 1, y: 0.6, anchor: .center)
                    }

                    Button {
                        claimCommission(item)
                    } label: {
                        Text(claimed ? "已领" : (done ? "领 \(item.reward)" : "🪙\(item.reward)"))
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(claimed ? Color.gray : (done ? .white : PetTheme.deep.opacity(0.35)))
                            .padding(.horizontal, 9)
                            .padding(.vertical, 6)
                            .background(
                                Capsule().fill(done && !claimed ? PetTheme.mid : Color.white.opacity(0.8))
                            )
                    }
                    .buttonStyle(.plain)
                    .disabled(!done || claimed)
                }
                .padding(9)
                .background(
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .fill(.white.opacity(0.55))
                )
            }

            if CommissionStore.allClaimed(commissions) {
                Text("今天的委托都做完了，她会记着的。")
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.35))
            }
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private func commissionProgress(_ kind: CommissionKind) -> Int {
        switch kind {
        case .feed:
            return progress.questProgress["q_feed"] ?? 0
        case .pat:
            return progress.questProgress["q_pat"] ?? 0
        case .chat:
            return ChatBondStore.count()
        case .game:
            return progress.questProgress["q_game"] ?? 0
        case .bath:
            return progress.questProgress["q_bath"] ?? 0
        case .room:
            return progress.questProgress["q_room"] ?? 0
        case .tasks:
            return progress.questClaimed.count
        case .memory:
            return MemoryGameStore.playsToday()
        case .wish:
            return CareWishStore.isDone(for: pet.selectedID) ? 1 : 0
        case .checkin:
            guard let last = progress.lastCheckIn else { return 0 }
            return Calendar.current.isDateInToday(last) ? 1 : 0
        }
    }

    private func claimCommission(_ item: Commission) {
        guard commissionProgress(item.kind) >= item.target,
              !commissions.claimed.contains(item.id),
              CommissionStore.claim(item.id) else { return }

        commissions = CommissionStore.loadForToday()

        var next = CareStore.load()
        next.coins += item.reward
        CareStore.save(next)
        progress = next
        toast = "完成委托：🪙 +\(item.reward)"
    }

    private var chatQuestCard: some View {
        let count = ChatBondStore.count()
        let done = count >= ChatQuestStore.target
        let claimed = ChatQuestStore.isClaimed()

        return HStack(spacing: 12) {
            Text("💬")
                .font(.system(size: 23))
                .frame(width: 42, height: 42)
                .background(Circle().fill(.white.opacity(0.9)))

            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 5) {
                    Text("和她说说话")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(PetTheme.deep)
                    chip("额外", PetTheme.mid)
                    Spacer()
                    Text("\(min(count, ChatQuestStore.target))/\(ChatQuestStore.target)")
                        .font(.system(size: 10))
                        .monospacedDigit()
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
                Text("累计 \(ChatBondStore.total()) 句 · 聊满 \(ChatQuestStore.target) 句领 \(ChatQuestStore.reward) 金币，不占全勤")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
                    .lineLimit(2)
                ProgressView(value: Double(min(count, ChatQuestStore.target)),
                             total: Double(ChatQuestStore.target))
                    .tint(claimed ? .gray : PetTheme.mid)
                    .scaleEffect(x: 1, y: 0.7, anchor: .center)
            }

            Button {
                claimChatQuest()
            } label: {
                Text(claimed ? "已领" : (done ? "领 \(ChatQuestStore.reward)" : "🔒"))
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(claimed ? Color.gray : (done ? .white : PetTheme.deep.opacity(0.35)))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(
                        Capsule().fill(done && !claimed ? PetTheme.mid : Color.white.opacity(0.8))
                    )
            }
            .buttonStyle(.plain)
            .disabled(!done || claimed)
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private var chatMilestoneCard: some View {
        let total = ChatBondStore.total()

        return VStack(spacing: 0) {
            if let milestone = ChatMilestoneStore.next() {
                let done = total >= milestone.target
                let gap = max(0, milestone.target - total)

                HStack(spacing: 12) {
                    Text("🏅")
                        .font(.system(size: 23))
                        .frame(width: 42, height: 42)
                        .background(Circle().fill(.white.opacity(0.9)))

                    VStack(alignment: .leading, spacing: 6) {
                        HStack(spacing: 5) {
                            Text("聊天里程碑 · \(milestone.title)")
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundStyle(PetTheme.deep)
                                .lineLimit(1)
                                .minimumScaleFactor(0.8)
                            chip("长期", .orange)
                            Spacer(minLength: 2)
                            Text("\(min(total, milestone.target))/\(milestone.target)")
                                .font(.system(size: 10))
                                .monospacedDigit()
                                .foregroundStyle(PetTheme.deep.opacity(0.45))
                        }
                        Text(done
                             ? "已经聊到了，领 \(milestone.coins) 金币 + \(milestone.exp) 经验"
                             : "再聊 \(gap) 句，领 \(milestone.coins) 金币 + \(milestone.exp) 经验")
                            .font(.system(size: 10))
                            .foregroundStyle(PetTheme.deep.opacity(0.45))
                            .lineLimit(2)
                        ProgressView(value: Double(min(total, milestone.target)),
                                     total: Double(milestone.target))
                            .tint(done ? PetTheme.mid : PetTheme.deep.opacity(0.25))
                            .scaleEffect(x: 1, y: 0.7, anchor: .center)
                    }

                    Button {
                        claimChatMilestone(milestone)
                    } label: {
                        Text(done ? "领取" : "🔒")
                            .font(.system(size: 11, weight: .bold))
                            .foregroundStyle(done ? .white : PetTheme.deep.opacity(0.35))
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(
                                Capsule().fill(done ? PetTheme.mid : Color.white.opacity(0.8))
                            )
                    }
                    .buttonStyle(.plain)
                    .disabled(!done)
                }
            } else {
                HStack(spacing: 12) {
                    Text("🏅")
                        .font(.system(size: 23))
                        .frame(width: 42, height: 42)
                        .background(Circle().fill(.white.opacity(0.9)))

                    VStack(alignment: .leading, spacing: 4) {
                        Text("聊天里程碑全部达成")
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(PetTheme.deep)
                        Text("累计 \(total) 句 · 你们已经无话不谈")
                            .font(.system(size: 10))
                            .foregroundStyle(PetTheme.deep.opacity(0.45))
                    }

                    Spacer(minLength: 4)

                    Text("✓")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(PetTheme.mid)
                }
            }
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private var dailyClearCard: some View {
        let total = QuestCatalog.daily.count
        let done = QuestCatalog.daily.filter { progress.isClaimed($0) }.count
        let allDone = done == total
        let claimed = DailyClearStore.isClaimedToday()
        let streak = DailyClearStore.currentStreak()

        return HStack(spacing: 12) {
            Text(claimed ? "🎉" : "🎁")
                .font(.system(size: 24))
                .frame(width: 42, height: 42)
                .background(Circle().fill(.white.opacity(0.9)))

            VStack(alignment: .leading, spacing: 4) {
                Text(claimed ? "今天的宝箱开过了" : "今日全勤宝箱")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(PetTheme.deep)
                Text(claimed
                     ? "连续全勤 \(streak) 天，明天再来"
                     : (allDone ? "五项都领完了，开吧" : "领完今天的任务就能开 · \(done)/\(total)"))
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
            }

            Spacer(minLength: 4)

            Button {
                claimDailyClear()
            } label: {
                Text(claimed ? "已开" : (allDone ? "开宝箱" : "🔒"))
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(claimed ? Color.gray : (allDone ? .white : PetTheme.deep.opacity(0.35)))
                    .padding(.horizontal, 12)
                    .padding(.vertical, 7)
                    .background(
                        Capsule().fill(allDone && !claimed ? PetTheme.mid : Color.white.opacity(0.8))
                    )
            }
            .buttonStyle(.plain)
            .disabled(!allDone || claimed)
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    // MARK: - 玩法

    private var playGround: some View {
        VStack(spacing: 12) {
            sectionHeader("猜拳", subtitle: "赢 40 金币，平 20，输也有 10")

            VStack(spacing: 12) {
                HStack(spacing: 18) {
                    VStack(spacing: 4) {
                        Text(rpsMine.map { moods[$0] } ?? "❔")
                            .font(.system(size: 40))
                        Text("你")
                            .font(.system(size: 9))
                            .foregroundStyle(PetTheme.deep.opacity(0.4))
                    }
                    Text("VS")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.3))
                    VStack(spacing: 4) {
                        Text(rpsHers.map { moods[$0] } ?? "❔")
                            .font(.system(size: 40))
                        Text(pet.heroName)
                            .font(.system(size: 9))
                            .foregroundStyle(PetTheme.deep.opacity(0.4))
                    }
                }

                Text(rpsText.isEmpty ? "出拳吧，她会认真跟你玩的" : rpsText)
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.65))

                HStack(spacing: 10) {
                    ForEach(0..<3, id: \.self) { index in
                        Button {
                            playRPS(index)
                        } label: {
                            Text(moods[index])
                                .font(.system(size: 26))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 10)
                                .background(
                                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                                        .fill(.white.opacity(0.9))
                                )
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .padding(14)
            .background(
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .fill(.white.opacity(0.6))
            )

            memoryCard
            gardenCard
            hobbyCard
            bathCard
            cleanSummary
        }
    }

    private var memoryCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("她的收藏盒")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Text("翻开三对小玩意；错得越少，金币越多")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
                Spacer()
                Text("今日 \(min(MemoryGameStore.playsToday(), 3))/3")
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(PetTheme.mid)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(Capsule().fill(PetTheme.mid.opacity(0.1)))
            }

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3), spacing: 8) {
                ForEach(memory.indices, id: \.self) { index in
                    let card = memory[index]
                    Button {
                        flipMemory(index)
                    } label: {
                        ZStack {
                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                .fill(card.matched ? PetTheme.mid.opacity(0.14) : .white.opacity(0.92))
                            Text(card.faceUp || card.matched ? card.emoji : "❔")
                                .font(.system(size: 24))
                                .opacity(card.matched ? 0.55 : 1)
                        }
                        .frame(height: 54)
                        .overlay(
                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                .stroke(card.matched ? PetTheme.mid.opacity(0.35) : .clear, lineWidth: 1)
                        )
                    }
                    .buttonStyle(.plain)
                }
            }

            if let reward = memoryReward {
                HStack(spacing: 8) {
                    Text(reward > 0 ? "整理好啦，+\(reward) 金币" : "今天奖励领完了，纯陪她玩")
                        .font(.system(size: 10, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                    Spacer()
                    Button {
                        startMemory()
                    } label: {
                        Text("再来一局")
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(PetTheme.mid)
                    }
                    .buttonStyle(.plain)
                }
            } else {
                Text(memoryMoves == 0 ? "点两张一样的，就能收进盒子" : "已经翻了 \(memoryMoves) 次")
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.35))
            }
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private var gardenCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("阳台小园")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Text("每天浇一次水；忘了也不会枯，只是长得慢")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 3) {
                    Text("收获 \(garden.totalHarvests) 次 · 花盆 \(garden.unlockedPlots)/3")
                        .font(.system(size: 9, weight: .medium))
                        .monospacedDigit()
                        .foregroundStyle(PetTheme.mid)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.1)))
                    Text(garden.nextUnlockHint)
                        .font(.system(size: 8))
                        .foregroundStyle(PetTheme.deep.opacity(0.3))
                }
            }

            ForEach(0..<3, id: \.self) { index in
                if index < garden.unlockedPlots {
                    gardenPlotRow(index)
                } else {
                    lockedGardenRow(index)
                }
            }

            Text("向日葵收获 2 次解锁；月光花收获 6 次解锁。")
                .font(.system(size: 8))
                .foregroundStyle(PetTheme.deep.opacity(0.3))

            gardenAlbum
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private func gardenPlotRow(_ index: Int) -> some View {
        let today = CareProgress.dayKey()
        let plot = garden.plots[index]
        let seed = GardenCatalog.seed(plot.seedID)
        let icon = seed.map { gardenEmoji($0, in: plot) } ?? "🪴"
        let ready = seed.map { plot.growthDays >= $0.days } ?? false
        let wateredToday = plot.lastWateredDay == today

        return HStack(spacing: 10) {
            Text(icon)
                .font(.system(size: 28))
                .frame(width: 48, height: 48)
                .background(Circle().fill(.white.opacity(0.85)))

            if let seed {
                VStack(alignment: .leading, spacing: 4) {
                    Text(seed.name)
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(PetTheme.deep)
                    Text("第 \(min(plot.growthDays, seed.days))/\(seed.days) 天")
                        .font(.system(size: 9, weight: .medium))
                        .monospacedDigit()
                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                    HStack(spacing: 3) {
                        ForEach(0..<seed.days, id: \.self) { day in
                            Circle()
                                .fill(day < plot.growthDays ? PetTheme.mid : PetTheme.deep.opacity(0.1))
                                .frame(width: 5, height: 5)
                        }
                    }
                }

                Spacer(minLength: 4)

                if ready {
                    Button {
                        harvestGarden(seed, at: index)
                    } label: {
                        Text("收获")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 7)
                            .background(Capsule().fill(PetTheme.mid))
                    }
                    .buttonStyle(.plain)
                } else if wateredToday {
                    Text("今天浇过了")
                        .font(.system(size: 8, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.35))
                        .padding(.horizontal, 8)
                        .padding(.vertical, 6)
                        .background(Capsule().fill(.white.opacity(0.65)))
                } else {
                    Button {
                        waterGarden(seed, at: index)
                    } label: {
                        Text("浇水")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(PetTheme.mid)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 7)
                            .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                    }
                    .buttonStyle(.plain)
                }
            } else {
                VStack(alignment: .leading, spacing: 3) {
                    Text("空花盆")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.7))
                    Text("第 \(index + 1) 只盆")
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.35))
                }

                Spacer(minLength: 4)

                Menu {
                    ForEach(GardenCatalog.seeds) { item in
                        let unlocked = garden.totalHarvests >= item.unlockHarvests
                        Button {
                            plantGarden(item, at: index)
                        } label: {
                            Text(unlocked
                                 ? "\(item.emoji) \(item.name) · 🪙\(item.cost)"
                                 : "🔒 \(item.name) · 收获 \(item.unlockHarvests) 次解锁")
                        }
                        .disabled(!unlocked || progress.coins < item.cost)
                    }
                } label: {
                    Text("种点什么")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(PetTheme.mid)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 7)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                }
            }
        }
        .padding(10)
        .background(
            RoundedRectangle(cornerRadius: 15, style: .continuous)
                .fill(.white.opacity(0.72))
        )
    }

    private func lockedGardenRow(_ index: Int) -> some View {
        let need = index == 1 ? max(0, 3 - garden.totalHarvests) : max(0, 10 - garden.totalHarvests)

        return HStack(spacing: 10) {
            Text("🔒")
                .font(.system(size: 20))
                .frame(width: 48, height: 48)
                .background(Circle().fill(PetTheme.deep.opacity(0.05)))

            VStack(alignment: .leading, spacing: 3) {
                Text("第 \(index + 1) 只花盆")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
                Text("再收获 \(need) 次解锁")
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.32))
            }

            Spacer()
        }
        .padding(10)
        .background(
            RoundedRectangle(cornerRadius: 15, style: .continuous)
                .fill(.white.opacity(0.35))
        )
    }

    private var gardenAlbum: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("花谱")
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.4))

            HStack(spacing: 7) {
                ForEach(GardenCatalog.seeds) { seed in
                    let owned = garden.harvestedSeeds.contains(seed.id)
                    VStack(spacing: 2) {
                        Text(owned ? seed.emoji : "❔")
                            .font(.system(size: 18))
                        Text(owned ? seed.name : "未收获")
                            .font(.system(size: 8, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(owned ? 0.6 : 0.25))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 6)
                    .background(
                        RoundedRectangle(cornerRadius: 10, style: .continuous)
                            .fill(owned ? PetTheme.mid.opacity(0.08) : .white.opacity(0.45))
                    )
                }
            }
        }
    }

    private func gardenEmoji(_ seed: GardenSeed, in plot: GardenPlot) -> String {
        if plot.growthDays >= seed.days { return seed.emoji }
        if plot.growthDays >= max(1, seed.days - 1) { return "🌿" }
        return "🌱"
    }

    private func plantGarden(_ seed: GardenSeed, at index: Int) {
        guard garden.plots.indices.contains(index),
              index < garden.unlockedPlots,
              garden.plots[index].seedID == nil else { return }
        guard garden.totalHarvests >= seed.unlockHarvests else {
            toast = "再收获 \(seed.unlockHarvests - garden.totalHarvests) 次，才能种\(seed.name)"
            return
        }
        guard progress.coins >= seed.cost else {
            toast = "金币不够，先去做点任务吧"
            return
        }

        var next = CareStore.load()
        next.coins -= seed.cost
        CareStore.save(next)
        progress = next

        garden.plots[index] = GardenPlot(
            seedID: seed.id,
            plantedAt: AppClock.now,
            growthDays: 1,
            lastWateredDay: CareProgress.dayKey()
        )
        GardenStore.save(garden)
        toast = "种下了\(seed.name)，明天记得来浇水"
    }

    private func waterGarden(_ seed: GardenSeed, at index: Int) {
        let today = CareProgress.dayKey()
        guard garden.plots.indices.contains(index),
              let growing = GardenCatalog.seed(garden.plots[index].seedID),
              growing.id == seed.id,
              garden.plots[index].growthDays < seed.days,
              garden.plots[index].lastWateredDay != today else { return }

        garden.plots[index].growthDays += 1
        garden.plots[index].lastWateredDay = today
        GardenStore.save(garden)
        toast = garden.plots[index].growthDays >= seed.days ? "\(seed.name)可以收获了" : "浇过水了，明天再来"
    }

    private func harvestGarden(_ seed: GardenSeed, at index: Int) {
        guard garden.plots.indices.contains(index),
              garden.plots[index].seedID == seed.id,
              garden.plots[index].growthDays >= seed.days else { return }

        let before = garden.unlockedPlots
        var next = CareStore.load()
        next.coins += seed.coins
        next.addDiary("\(pet.heroName)：\(seed.line)")
        CareStore.save(next)
        progress = next

        let heroID = pet.selectedID
        pet = PetStore.update { state in
            state.apply(affection: seed.affection, exp: seed.exp, id: heroID)
        }

        garden.plots[index] = GardenPlot()
        garden.totalHarvests += 1
        if !garden.harvestedSeeds.contains(seed.id) {
            garden.harvestedSeeds.append(seed.id)
        }
        GardenStore.save(garden)

        let after = garden.unlockedPlots
        var message = "收获\(seed.name)：🪙 +\(seed.coins) · 💗 +\(seed.affection)"
        if after > before {
            message += " · 第 \(after) 只花盆开了"
        }
        toast = message
    }

    private var hobbyCard: some View {
        let chosen = HobbyCatalog.hobby(hobby.hobbyID)
        let practicedToday = hobby.lastPracticedDay == CareProgress.dayKey()

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("她的小课桌")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Text("每天陪她练一次，慢慢攒成作品")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
                Spacer()
                if let chosen {
                    Text("\(chosen.name) · \(hobby.sessions) 天")
                        .font(.system(size: 9, weight: .medium))
                        .monospacedDigit()
                        .foregroundStyle(PetTheme.mid)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.1)))
                }
            }

            if let chosen {
                if let next = HobbyCatalog.nextWork(chosen, sessions: hobby.sessions) {
                    VStack(alignment: .leading, spacing: 5) {
                        HStack {
                            Text("下一件：\(next.title)")
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(PetTheme.deep.opacity(0.65))
                            Spacer()
                            Text("\(hobby.sessions)/\(next.sessions) 天")
                                .font(.system(size: 9))
                                .monospacedDigit()
                                .foregroundStyle(PetTheme.deep.opacity(0.4))
                        }
                        ProgressView(value: Double(min(hobby.sessions, next.sessions)),
                                     total: Double(next.sessions))
                            .tint(PetTheme.mid)
                            .scaleEffect(x: 1, y: 0.6, anchor: .center)
                    }
                } else {
                    Text("这一门已经学完了，作品都收在下面。")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }

                HStack(spacing: 8) {
                    ForEach(chosen.works) { work in
                        let unlocked = hobby.unlockedWorks.contains(work.id)
                        VStack(spacing: 3) {
                            Text(unlocked ? work.icon : "❔")
                                .font(.system(size: 20))
                            Text(unlocked ? work.title : "第 \(work.sessions) 天")
                                .font(.system(size: 8, weight: .medium))
                                .lineLimit(2)
                                .multilineTextAlignment(.center)
                                .foregroundStyle(PetTheme.deep.opacity(unlocked ? 0.6 : 0.28))
                        }
                        .frame(maxWidth: .infinity, minHeight: 56)
                        .padding(.vertical, 5)
                        .background(
                            RoundedRectangle(cornerRadius: 11, style: .continuous)
                                .fill(unlocked ? PetTheme.mid.opacity(0.08) : .white.opacity(0.45))
                        )
                    }
                }

                if let latest = chosen.works.last(where: { hobby.unlockedWorks.contains($0.id) }) {
                    Text("最近的作品：\(latest.title)。\(latest.line)")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                        .fixedSize(horizontal: false, vertical: true)
                }

                if practicedToday {
                    Text("今天已经练过了，明天再来。")
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.35))
                } else {
                    Button {
                        practiceHobby()
                    } label: {
                        Text("陪她练一会儿")
                            .font(.system(size: 11, weight: .bold))
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 9)
                            .background(Capsule().fill(PetTheme.mid))
                    }
                    .buttonStyle(.plain)
                }
            } else {
                Text("她最近想学点什么？选一门，之后每天都能陪她练。")
                    .font(.system(size: 11))
                    .foregroundStyle(PetTheme.deep.opacity(0.5))

                HStack(spacing: 8) {
                    ForEach(HobbyCatalog.all) { item in
                        Button {
                            chooseHobby(item)
                        } label: {
                            VStack(spacing: 4) {
                                Text(item.icon)
                                    .font(.system(size: 24))
                                Text(item.name)
                                    .font(.system(size: 10, weight: .semibold))
                                    .foregroundStyle(PetTheme.deep.opacity(0.75))
                                Text(item.blurb)
                                    .font(.system(size: 8))
                                    .lineLimit(2)
                                    .multilineTextAlignment(.center)
                                    .foregroundStyle(PetTheme.deep.opacity(0.4))
                            }
                            .frame(maxWidth: .infinity, minHeight: 75)
                            .padding(.vertical, 8)
                            .background(
                                RoundedRectangle(cornerRadius: 13, style: .continuous)
                                    .fill(.white.opacity(0.8))
                            )
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private func chooseHobby(_ item: Hobby) {
        guard hobby.hobbyID == nil else { return }
        hobby = HobbyProgress(hobbyID: item.id)
        HobbyStore.save(hobby, characterID: pet.selectedID)
        toast = "她决定试试\(item.name)"
    }

    private func practiceHobby() {
        guard let chosen = HobbyCatalog.hobby(hobby.hobbyID) else { return }
        let today = CareProgress.dayKey()
        guard hobby.lastPracticedDay != today else { return }

        let heroID = pet.selectedID
        hobby.sessions += 1
        hobby.lastPracticedDay = today

        var unlocked: [HobbyWork] = []
        for work in chosen.works
        where hobby.sessions >= work.sessions && !hobby.unlockedWorks.contains(work.id) {
            hobby.unlockedWorks.append(work.id)
            unlocked.append(work)
        }

        var next = CareStore.load()
        for work in unlocked {
            next.coins += work.coins
        }
        if let last = unlocked.last {
            next.addDiary("\(pet.heroName)：\(last.line)")
        }
        CareStore.save(next)
        progress = next

        let bonusExp = unlocked.reduce(0) { $0 + $1.exp }
        pet = PetStore.update { state in
            state.apply(exp: 6 + bonusExp, id: heroID)
        }
        HobbyStore.save(hobby, characterID: heroID)

        if let last = unlocked.last {
            toast = "完成「\(last.title)」：🪙 +\(last.coins) · ✨ +\(last.exp + 6)"
        } else {
            toast = "陪她练了一会儿：✨ +6"
        }
    }

    private var bathCard: some View {
        HStack(spacing: 12) {
            Text("🛁")
                .font(.system(size: 24))
                .frame(width: 42, height: 42)
                .background(Circle().fill(.white.opacity(0.9)))
            VStack(alignment: .leading, spacing: 3) {
                Text("洗香香")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(PetTheme.deep)
                Text("清洁 +45，亲密度也会涨一点")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
            }
            Spacer()
            Button {
                bath()
            } label: {
                Text("25")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 13)
                    .padding(.vertical, 7)
                    .background(Capsule().fill(progress.coins >= 25 ? PetTheme.mid : Color.gray.opacity(0.45)))
            }
            .buttonStyle(.plain)
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private var cleanSummary: some View {
        VStack(spacing: 8) {
            HStack {
                Text("清洁度")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.7))
                Spacer()
                Text("\(progress.clean(pet.selectedID))")
                    .font(.system(size: 12, weight: .bold))
                    .monospacedDigit()
                    .foregroundStyle(PetTheme.deep)
            }
            ProgressView(value: Double(progress.clean(pet.selectedID)), total: 100)
                .tint(progress.clean(pet.selectedID) < 30 ? .orange : .teal)
            Text(progress.clean(pet.selectedID) < 30 ? "有点脏了，再不洗要闹脾气" : "现在还挺干净的，每小时会掉 3 点")
                .font(.system(size: 9))
                .foregroundStyle(PetTheme.deep.opacity(0.35))
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    // MARK: - 档案

    private var archiveView: some View {
        VStack(spacing: 12) {
            archiveHeader
            archiveStats
            presenceCard
            stageLadder
            keepsakeShelf
            skinShelf
            collectionShelf
            milestoneShelf

            sectionHeader("成就", subtitle: "达成就自动点亮，不用手动领")

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 96), spacing: 10)], spacing: 10) {
                ForEach(CareCatalog.achievements) { item in
                    let unlocked = progress.achievements.contains(item.id)
                    VStack(spacing: 5) {
                        Text(unlocked ? item.icon : "🔒")
                            .font(.system(size: 24))
                            .opacity(unlocked ? 1 : 0.45)
                        Text(item.title)
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(PetTheme.deep.opacity(unlocked ? 0.9 : 0.4))
                        Text(item.detail)
                            .font(.system(size: 8))
                            .multilineTextAlignment(.center)
                            .foregroundStyle(PetTheme.deep.opacity(0.35))
                            .lineLimit(2)
                            .frame(height: 22)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .fill(.white.opacity(unlocked ? 0.85 : 0.45))
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .stroke(unlocked ? PetTheme.mid.opacity(0.35) : Color.clear, lineWidth: 1)
                    )
                }
            }

            diaryCard
        }
    }

    private var archiveHeader: some View {
        let stage = PetStage.stage(for: pet.hero.affection)
        let days = PetTogetherStore.days(fallback: progress.diary.last?.date)

        return HStack(spacing: 14) {
            PetAvatar(characterID: pet.selectedID, mood: .idle, animated: false, pixel: true,
                      skin: pet.skins[pet.selectedID])
                .frame(width: 62, height: 62)
                .background(Circle().fill(.white.opacity(0.85)))

            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 6) {
                    Text(pet.heroName)
                        .font(.system(size: 17, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Text("\(stage.symbol) \(stage.title) · Lv.\(stage.id + 1)")
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .padding(.horizontal, 7)
                        .padding(.vertical, 3)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                }
                Text("她叫你「\(pet.ownerName)」")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
                Text("相伴第 \(days) 天 · Lv.\(pet.hero.level)")
                    .font(.system(size: 10, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
            }

            Spacer(minLength: 4)
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private var archiveStats: some View {
        let stage = PetStage.stage(for: pet.hero.affection)

        return LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 4), spacing: 8) {
            statCell("💗", pet.hero.affection, "亲密度")
            statCell("🏅", stage.id + 1, "关系等级")
            statCell("🍙", progress.feeds, "投喂")
            statCell("🤚", progress.pats, "摸摸")
            statCell("✊", progress.games, "猜拳")
            statCell("🛁", progress.baths, "洗澡")
            statCell("🎁", CareWishStore.completedCount(), "心愿达成")
            statCell("📅", progress.streak, "连续签到")
        }
    }

    private var presenceCard: some View {
        var calendar = Calendar(identifier: .gregorian)
        calendar.firstWeekday = 2
        let month = monthStart(calendarMonth, calendar: calendar)
        let currentMonth = monthStart(.now, calendar: calendar)
        let canGoNext = month < currentMonth
        let parts = calendar.dateComponents([.year, .month], from: month)
        let year = parts.year ?? 0
        let monthNumber = parts.month ?? 1
        let dayCount = calendar.range(of: .day, in: .month, for: month)?.count ?? 30
        let weekday = calendar.component(.weekday, from: month)
        let leading = (weekday - calendar.firstWeekday + 7) % 7
        let activeDays = PetPresenceStore.days()
        let monthCount = PetPresenceStore.count(in: month, calendar: calendar)
        let todayKey = CareProgress.dayKey()
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "zh_CN")
        formatter.dateFormat = "yyyy年M月"
        let title = formatter.string(from: month)

        return VStack(alignment: .leading, spacing: 9) {
            HStack(spacing: 8) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("相伴日历")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Text("这个月陪了她 \(monthCount) 天 · 累计 \(activeDays.count) 天")
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }

                Spacer(minLength: 4)

                Button {
                    shiftMonth(-1, calendar: calendar)
                } label: {
                    Image(systemName: "chevron.left")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.5))
                        .frame(width: 24, height: 24)
                        .background(Circle().fill(.white.opacity(0.75)))
                }
                .buttonStyle(.plain)

                Text(title)
                    .font(.system(size: 10, weight: .semibold))
                    .monospacedDigit()
                    .foregroundStyle(PetTheme.deep.opacity(0.65))
                    .frame(minWidth: 64)

                Button {
                    shiftMonth(1, calendar: calendar)
                } label: {
                    Image(systemName: "chevron.right")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(canGoNext ? 0.5 : 0.18))
                        .frame(width: 24, height: 24)
                        .background(Circle().fill(.white.opacity(canGoNext ? 0.75 : 0.35)))
                }
                .buttonStyle(.plain)
                .disabled(!canGoNext)
            }

            HStack(spacing: 4) {
                ForEach(["一", "二", "三", "四", "五", "六", "日"], id: \.self) { day in
                    Text(day)
                        .font(.system(size: 8, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.35))
                        .frame(maxWidth: .infinity)
                }
            }

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 4), count: 7), spacing: 4) {
                ForEach(0..<leading, id: \.self) { _ in
                    Color.clear.frame(height: 30)
                }

                ForEach(1...dayCount, id: \.self) { day in
                    let key = String(format: "%04d-%02d-%02d", year, monthNumber, day)
                    let active = activeDays.contains(key)
                    let isToday = key == todayKey

                    VStack(spacing: 2) {
                        Text("\(day)")
                            .font(.system(size: 10, weight: active ? .semibold : .regular))
                            .monospacedDigit()
                            .foregroundStyle(PetTheme.deep.opacity(active ? 0.85 : 0.4))
                        Circle()
                            .fill(active ? PetTheme.mid : Color.clear)
                            .frame(width: 4, height: 4)
                    }
                    .frame(maxWidth: .infinity)
                    .frame(height: 30)
                    .background(
                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                            .fill(active ? PetTheme.mid.opacity(0.12) : .clear)
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                            .stroke(isToday ? PetTheme.mid.opacity(0.45) : .clear, lineWidth: 1)
                    )
                }
            }

            Text("从这一版开始记录；打开 App 或和她互动，都会点亮当天。")
                .font(.system(size: 9))
                .foregroundStyle(PetTheme.deep.opacity(0.35))
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private func monthStart(_ date: Date, calendar: Calendar) -> Date {
        calendar.date(from: calendar.dateComponents([.year, .month], from: date)) ?? date
    }

    private func shiftMonth(_ delta: Int, calendar: Calendar) {
        guard let next = calendar.date(byAdding: .month, value: delta, to: calendarMonth) else { return }
        let nextStart = monthStart(next, calendar: calendar)
        let currentStart = monthStart(.now, calendar: calendar)
        guard nextStart <= currentStart else { return }
        withAnimation(.easeOut(duration: 0.2)) {
            calendarMonth = next
        }
    }

    private var stageLadder: some View {
        let current = PetStage.stage(for: pet.hero.affection)
        var stages = PetStage.named
        if current.id >= stages.count {
            stages.append(current)
        }

        return VStack(alignment: .leading, spacing: 8) {
            sectionHeader("关系阶梯", subtitle: "3500 之后不封顶，每一阶都算数")

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(stages) { stage in
                        let passed = pet.hero.affection >= stage.affection
                        let isCurrent = stage.id == current.id

                        VStack(spacing: 4) {
                            Text(stage.symbol)
                                .font(.system(size: 20))
                            Text(stage.title)
                                .font(.system(size: 9, weight: .semibold))
                                .lineLimit(2)
                                .minimumScaleFactor(0.7)
                                .multilineTextAlignment(.center)
                                .frame(height: 24)
                            Text("\(stage.affection)")
                                .font(.system(size: 8, weight: .medium))
                                .monospacedDigit()
                            Text(isCurrent ? "现在" : (passed ? "已抵达" : "未解锁"))
                                .font(.system(size: 7, weight: .bold))
                                .foregroundStyle(isCurrent ? PetTheme.mid : PetTheme.deep.opacity(0.3))
                        }
                        .foregroundStyle(PetTheme.deep.opacity(passed ? 0.75 : 0.3))
                        .frame(width: 78)
                        .padding(.vertical, 9)
                        .background(
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .fill(.white.opacity(isCurrent ? 0.85 : 0.55))
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .stroke(isCurrent ? PetTheme.mid.opacity(0.4) : .clear, lineWidth: 1)
                        )
                    }
                }
            }
        }
    }

    private var keepsakeShelf: some View {
        let affection = pet.hero.affection
        let unlocked = BondKeepsakeCatalog.all.filter { affection >= $0.target }.count

        return VStack(alignment: .leading, spacing: 8) {
            sectionHeader("她留下的东西", subtitle: "关系走到哪里，就会多一件 · \(unlocked)/\(BondKeepsakeCatalog.all.count)")

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(BondKeepsakeCatalog.all) { item in
                        let got = affection >= item.target

                        Button {
                            guard got else { return }
                            selectedKeepsake = item
                        } label: {
                            VStack(spacing: 4) {
                                Text(got ? item.emoji : "🔒")
                                    .font(.system(size: 23))
                                    .opacity(got ? 1 : 0.35)
                                Text(got ? item.name : "??")
                                    .font(.system(size: 10, weight: .semibold))
                                    .foregroundStyle(PetTheme.deep.opacity(got ? 0.85 : 0.35))
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.7)
                                Text(got ? item.stage : "亲密 \(item.target)")
                                    .font(.system(size: 8, weight: .medium))
                                    .foregroundStyle(PetTheme.deep.opacity(got ? 0.4 : 0.28))
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.7)
                            }
                            .frame(width: 72, height: 82)
                            .background(
                                RoundedRectangle(cornerRadius: 15, style: .continuous)
                                    .fill(.white.opacity(got ? 0.72 : 0.4))
                            )
                            .overlay(
                                RoundedRectangle(cornerRadius: 15, style: .continuous)
                                    .stroke(got ? PetTheme.mid.opacity(0.22) : .clear, lineWidth: 1)
                            )
                        }
                        .buttonStyle(.plain)
                        .disabled(!got)
                    }
                }
            }
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private func keepsakeDetail(_ item: BondKeepsake) -> some View {
        VStack(spacing: 12) {
            Text(item.emoji)
                .font(.system(size: 54))

            Text(item.name)
                .font(.title3.bold())
                .foregroundStyle(PetTheme.deep)

            Text("\(pet.heroName)留下的 · \(item.stage)")
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(PetTheme.mid)

            Text(item.note)
                .font(.system(size: 14))
                .lineSpacing(4)
                .multilineTextAlignment(.center)
                .foregroundStyle(PetTheme.deep.opacity(0.65))
                .padding(.horizontal, 12)

            Button {
                selectedKeepsake = nil
            } label: {
                Text("收好")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 28)
                    .padding(.vertical, 9)
                    .background(Capsule().fill(PetTheme.mid))
            }
            .buttonStyle(.plain)
            .padding(.top, 2)
        }
        .padding(22)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(PetTheme.background.ignoresSafeArea())
    }

    private func statCell(_ icon: String, _ value: Int, _ label: String) -> some View {
        VStack(spacing: 3) {
            Text(icon).font(.system(size: 14))
            Text("\(value)")
                .font(.system(size: 15, weight: .bold))
                .monospacedDigit()
                .lineLimit(1)
                .minimumScaleFactor(0.55)
                .foregroundStyle(PetTheme.deep)
            Text(label)
                .font(.system(size: 8))
                .foregroundStyle(PetTheme.deep.opacity(0.4))
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 9)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(.white.opacity(0.6))
        )
    }

    private var skinShelf: some View {
        let options = PetSkinCatalog.options(for: pet.selectedID)
        let current = pet.skins[pet.selectedID] ?? ""

        return VStack(alignment: .leading, spacing: 8) {
            sectionHeader("皮肤柜", subtitle: options.isEmpty ? "这位还没有额外造型" : "旧版女仆要亲密度到「亲近」解锁")

            if options.isEmpty {
                Text("小克和小G各有一套旧版女仆，切到她们时这里会出现。")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(12)
                    .background(
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .fill(.white.opacity(0.45))
                    )
            } else {
                HStack(spacing: 10) {
                    ForEach(options) { option in
                        let unlocked = PetSkinCatalog.isUnlocked(option.id, for: pet.selectedID,
                                                                  affection: pet.hero.affection)
                        VStack(spacing: 5) {
                            PetAvatar(characterID: pet.selectedID, mood: .idle, animated: false,
                                      pixel: true, skin: option.id)
                                .frame(width: 50, height: 50)
                            Text(option.name)
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(PetTheme.deep.opacity(unlocked ? 0.85 : 0.4))
                            Text(current == option.id ? "正在用" : (unlocked ? "已解锁" : "亲密度 \(option.unlock) 解锁"))
                                .font(.system(size: 8))
                                .foregroundStyle(PetTheme.deep.opacity(0.4))
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .background(
                            RoundedRectangle(cornerRadius: 16, style: .continuous)
                                .fill(.white.opacity(current == option.id ? 0.85 : 0.55))
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 16, style: .continuous)
                                .stroke(current == option.id ? PetTheme.mid.opacity(0.4) : .clear, lineWidth: 1)
                        )
                        .overlay(alignment: .topTrailing) {
                            if !unlocked {
                                Image(systemName: "lock.fill")
                                    .font(.system(size: 9))
                                    .foregroundStyle(PetTheme.deep.opacity(0.35))
                                    .padding(7)
                            }
                        }
                    }
                }
            }
        }
    }

    private var collectionShelf: some View {
        let collected = CareCollectionStore.collected()
        let total = CareCollectionStore.total

        return VStack(alignment: .leading, spacing: 8) {
            sectionHeader("她的收藏", subtitle: "买过的东西都会记下来 · \(collected.count)/\(total)")

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 7), count: 5), spacing: 7) {
                ForEach(CareCatalog.items) { item in
                    let got = collected.contains(item.id)
                    VStack(spacing: 3) {
                        Text(got ? item.emoji : "❔")
                            .font(.system(size: 20))
                            .opacity(got ? 1 : 0.28)
                        Text(got ? item.name : "？？")
                            .font(.system(size: 8, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(got ? 0.65 : 0.3))
                            .lineLimit(1)
                            .minimumScaleFactor(0.7)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 9)
                    .background(
                        RoundedRectangle(cornerRadius: 13, style: .continuous)
                            .fill(.white.opacity(got ? 0.8 : 0.35))
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 13, style: .continuous)
                            .stroke(got ? PetTheme.mid.opacity(0.25) : .clear, lineWidth: 1)
                    )
                }
            }

            if collected.count == total {
                Text("集齐了。她把这 \(total) 样都尝过、玩过了。")
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.mid)
            }
        }
    }

    private var milestoneShelf: some View {
        let celebrated = PetTogetherStore.celebrated
        let icons = [7: "🌱", 30: "🌸", 100: "💞", 365: "💫"]

        return VStack(alignment: .leading, spacing: 8) {
            sectionHeader("纪念章", subtitle: "相伴到第 7 / 30 / 100 / 365 天各一枚")

            HStack(spacing: 8) {
                ForEach(PetTogetherStore.milestones, id: \.self) { milestone in
                    let lit = celebrated >= milestone
                    VStack(spacing: 4) {
                        Text(lit ? (icons[milestone] ?? "🏅") : "🔒")
                            .font(.system(size: 20))
                            .opacity(lit ? 1 : 0.35)
                        Text("\(milestone) 天")
                            .font(.system(size: 9, weight: .medium))
                            .foregroundStyle(PetTheme.deep.opacity(lit ? 0.6 : 0.3))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                    .background(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(.white.opacity(lit ? 0.7 : 0.4))
                    )
                }
            }
        }
    }

    private var diaryCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("陪伴日记")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.65))
                Spacer()
                Text("最近 \(min(progress.diary.count, 8)) 条")
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.35))
            }

            if progress.diary.isEmpty {
                Text("还没有记录，喂她吃一口就有的写了。")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.35))
            } else {
                ForEach(progress.diary.prefix(8)) { entry in
                    HStack(alignment: .top, spacing: 6) {
                        Text(Self.timeFormatter.string(from: entry.date))
                            .font(.system(size: 9))
                            .monospacedDigit()
                            .foregroundStyle(PetTheme.deep.opacity(0.3))
                            .frame(width: 46, alignment: .leading)
                        Text(entry.text)
                            .font(.system(size: 10))
                            .foregroundStyle(PetTheme.deep.opacity(0.6))
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(.white.opacity(0.55))
        )
    }

    // MARK: - 小部件

    private func sectionHeader(_ title: String, subtitle: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.system(size: 13, weight: .bold))
                .foregroundStyle(PetTheme.deep.opacity(0.8))
            Text(subtitle)
                .font(.system(size: 9))
                .foregroundStyle(PetTheme.deep.opacity(0.35))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func chip(_ text: String, _ color: Color) -> some View {
        Text(text)
            .font(.system(size: 8, weight: .medium))
            .foregroundStyle(color)
            .padding(.horizontal, 5)
            .padding(.vertical, 2)
            .background(Capsule().fill(color.opacity(0.12)))
    }

    private var toastView: some View {
        Group {
            if let toast {
                Text(toast)
                    .font(.footnote.weight(.medium))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 9)
                    .background(Capsule().fill(PetTheme.deep.opacity(0.88)))
                    .padding(.bottom, 18)
                    .transition(.opacity)
            }
        }
    }

    private static let timeFormatter: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "MM/dd HH:mm"
        return f
    }()

    // MARK: - 行为

    private func startMemory() {
        let emojis = ["🐚", "🔘", "🍬"]
        memory = (emojis + emojis).enumerated().map { MemoryCard(id: $0.offset, emoji: $0.element) }.shuffled()
        memoryFirst = nil
        memoryBusy = false
        memoryMoves = 0
        memoryReward = nil
    }

    private func flipMemory(_ index: Int) {
        guard index < memory.count, !memoryBusy, !memory[index].faceUp, !memory[index].matched else { return }
        memory[index].faceUp = true

        guard let first = memoryFirst else {
            memoryFirst = index
            return
        }
        memoryMoves += 1

        if memory[first].emoji == memory[index].emoji {
            memory[first].matched = true
            memory[index].matched = true
            memoryFirst = nil
            if memory.allSatisfy({ $0.matched }) {
                settleMemory()
            }
        } else {
            memoryBusy = true
            let a = first
            let b = index
            Task {
                try? await Task.sleep(nanoseconds: 650_000_000)
                memory[a].faceUp = false
                memory[b].faceUp = false
                memoryFirst = nil
                memoryBusy = false
            }
        }
    }

    private func settleMemory() {
        let wrong = max(0, memoryMoves - 3)
        let plays = MemoryGameStore.playsToday()
        let reward: Int
        if plays >= 3 {
            reward = 0
        } else {
            MemoryGameStore.recordPlay()
            reward = wrong == 0 ? 50 : (wrong <= 2 ? 35 : 20)
            progress.coins += reward
            progress.addDiary("陪\(pet.heroName)整理收藏盒，赢了 \(reward) 金币")
        }
        memoryReward = reward
        finish()
    }

    private func buy(_ item: CareItem) {
        guard progress.coins >= item.price else {
            show("金币不够，去玩两局猜拳")
            return
        }
        let hero = pet.selectedID
        let beforeLevel = pet.hero.level
        progress.coins -= item.price

        switch item.kind {
        case .food:
            pet = PetStore.update { s in
                s.characters[hero, default: CharacterState()].eat(item)
            }
            progress.bump(.feed)
            progress.addDiary("喂了\(pet.heroName)一份\(item.name)")
        case .toy:
            pet = PetStore.update { s in
                s.characters[hero, default: CharacterState()].play(item)
            }
            progress.addDiary("拿\(item.name)逗了\(pet.heroName)")
        case .soap:
            let next = progress.clean(hero) + 45
            progress.setClean(hero, next)
            pet = PetStore.update { s in
                s.characters[hero, default: CharacterState()].pat()
            }
            progress.bump(.bath)
            progress.addDiary("给\(pet.heroName)洗了个澡")
        }

        var wishDone = false
        if CareWishStore.complete(itemID: item.id, for: hero) {
            progress.coins += CareWishStore.rewardCoins
            pet = PetStore.update { s in
                s.apply(affection: CareWishStore.rewardAffection,
                        exp: CareWishStore.rewardExp,
                        id: hero)
            }
            progress.addDiary("实现了\(pet.heroName)今天的心愿：\(item.name)")
            WeeklyQuestStore.bump(.wish)
            wishDone = true
        }

        let newCollection = CareCollectionStore.mark(item.id)
        if newCollection {
            progress.coins += CareCollectionStore.firstReward
        }
        let collectionComplete = newCollection
            && CareCollectionStore.count() == CareCollectionStore.total
        if collectionComplete {
            progress.coins += CareCollectionStore.completeReward
            pet = PetStore.update { s in
                s.apply(affection: CareCollectionStore.completeAffection,
                        exp: CareCollectionStore.completeExp,
                        id: hero)
            }
            progress.addDiary("集齐了\(pet.heroName)的收藏册")
        }

        if pet.hero.level > beforeLevel {
            progress.coins += 20
        }
        let levelUp = pet.hero.level > beforeLevel ? "，升到 Lv.\(pet.hero.level)" : ""
        let collectionNote = newCollection
            ? (collectionComplete ? "，收藏集齐！+\(CareCollectionStore.completeReward) 金币"
                                  : "，+\(CareCollectionStore.firstReward) 金币")
            : ""
        if wishDone {
            show("心愿达成！+\(CareWishStore.rewardCoins) 金币\(levelUp)\(collectionNote)")
        } else if collectionComplete {
            show("收藏集齐！+\(CareCollectionStore.completeReward) 金币\(levelUp)")
        } else if newCollection {
            show("新收藏：\(item.name)\(levelUp)\(collectionNote)")
        } else if pet.hero.level > beforeLevel {
            show("升级啦！Lv.\(pet.hero.level)")
        } else {
            show("\(item.emoji) \(item.name) 用掉了")
        }
        finish()
    }

    private func bath() {
        guard progress.coins >= 25 else {
            show("金币不够，先玩两局")
            return
        }
        let hero = pet.selectedID
        progress.coins -= 25
        progress.setClean(hero, progress.clean(hero) + 45)
        progress.bump(.bath)
        pet = PetStore.update { s in s.characters[hero, default: CharacterState()].pat() }
        progress.addDiary("给\(pet.heroName)洗了个香香澡")
        show("洗完了，毛都蓬起来了")
        finish()
    }

    private func playRPS(_ mine: Int) {
        let hers = Int.random(in: 0..<3)
        rpsMine = mine
        rpsHers = hers

        let diff = (mine - hers + 3) % 3
        var reward = 10
        if diff == 0 {
            reward = 20
            rpsText = "平局，她鼓着脸说再来"
        } else if diff == 2 {
            reward = 40
            rpsText = "你赢了！她不情不愿地掏金币"
        } else {
            reward = 10
            rpsText = "她赢了，尾巴翘得老高"
        }

        progress.coins += reward
        progress.bump(.game)
        progress.addDiary("猜拳赢了 \(reward) 金币")
        if diff == 2 {
            pet = PetStore.update { s in s.characters[s.selectedID, default: CharacterState()].pat() }
        }
        finish()
    }

    private func weeklyRow(_ quest: WeeklyQuest) -> some View {
        let value = min(WeeklyQuestStore.progress(quest.kind), quest.target)
        let done = value >= quest.target
        let claimed = WeeklyQuestStore.isClaimed(quest.id)

        return HStack(spacing: 12) {
            Text(quest.icon)
                .font(.system(size: 18))
                .frame(width: 34, height: 34)
                .background(Circle().fill(.white.opacity(0.9)))

            VStack(alignment: .leading, spacing: 5) {
                Text(quest.title)
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(PetTheme.deep)
                HStack(spacing: 6) {
                    ProgressView(value: Double(value), total: Double(quest.target))
                        .tint(claimed ? .gray : PetTheme.mid)
                        .scaleEffect(x: 1, y: 0.65, anchor: .center)
                    Text("\(value)/\(quest.target)")
                        .font(.system(size: 9))
                        .monospacedDigit()
                        .foregroundStyle(PetTheme.deep.opacity(0.4))
                }
            }

            Button {
                claimWeekly(quest)
            } label: {
                Text(claimed ? "已领" : (done ? "领 \(quest.reward)" : "🪙\(quest.reward)"))
                    .font(.system(size: 10, weight: .bold))
                    .foregroundStyle(claimed ? Color.gray : (done ? .white : PetTheme.deep.opacity(0.35)))
                    .padding(.horizontal, 9)
                    .padding(.vertical, 5)
                    .background(
                        Capsule().fill(done && !claimed ? PetTheme.mid : Color.white.opacity(0.8))
                    )
            }
            .buttonStyle(.plain)
            .disabled(!done || claimed)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 9)
    }

    private func claimDailyClear() {
        let allDone = QuestCatalog.daily.allSatisfy { progress.isClaimed($0) }
        guard allDone, !DailyClearStore.isClaimedToday() else { return }
        let streak = DailyClearStore.claim()
        guard streak > 0 else { return }
        let reward = DailyClearStore.reward(streak: streak)
        progress.coins += reward.coins
        let hero = pet.selectedID
        pet = PetStore.update { s in
            s.apply(affection: reward.affection, exp: reward.exp, id: hero)
        }
        progress.addDiary("今日任务全清，开了全勤宝箱（连续 \(streak) 天）")
        show("全勤宝箱 +\(reward.coins) 金币")
        finish()
    }

    private func claimWeekly(_ quest: WeeklyQuest) {
        guard WeeklyQuestStore.claim(quest) else { return }
        progress.coins += quest.reward
        progress.addDiary("完成本周目标「\(quest.title)」，领 \(quest.reward) 金币")
        show("领到 \(quest.reward) 金币")
        finish()
    }

    private func claim(_ quest: CareQuest) {
        guard progress.progress(quest) >= quest.target, !progress.isClaimed(quest) else { return }
        progress.coins += quest.reward
        progress.questClaimed.append(quest.id)
        WeeklyQuestStore.bump(.task)
        progress.addDiary("完成任务「\(quest.title)」，领 \(quest.reward) 金币")
        show("领到 \(quest.reward) 金币")
        finish()
    }

    private func claimChatQuest() {
        guard ChatQuestStore.claim() else { return }
        progress.coins += ChatQuestStore.reward
        progress.addDiary("完成聊天小目标，领 \(ChatQuestStore.reward) 金币")
        show("聊天小目标 +\(ChatQuestStore.reward) 金币")
        finish()
    }

    private func claimChatMilestone(_ milestone: ChatMilestone) {
        guard ChatMilestoneStore.claim(milestone) else { return }
        let hero = pet.selectedID
        progress.coins += milestone.coins
        withAnimation {
            pet = PetStore.update { current in
                current.gainExp(milestone.exp, id: hero)
            }
        }
        progress.addDiary("聊天里程碑「\(milestone.title)」达成，领 \(milestone.coins) 金币 +\(milestone.exp) 经验")
        show("聊天里程碑 +\(milestone.coins) 金币")
        finish()
    }

    private func checkIn() {
        guard progress.canCheckIn else { return }
        let reward = progress.checkIn()
        WeeklyQuestStore.bump(.checkin)
        show("签到成功，+\(reward) 金币")
        finish()
    }

    /// 统一的收尾：存档、查成就、刷新界面
    private func finish() {
        let unlocked = progress.checkAchievements(with: pet)
        if let first = unlocked.first {
            show("成就点亮：\(first.icon) \(first.title)")
            progress.coins += 30
        }
        CareStore.save(progress)
        PetStore.save(pet)
        NotificationCenter.default.post(name: .petDidChange, object: nil)
    }

    private func show(_ text: String) {
        withAnimation(.easeOut(duration: 0.2)) { toast = text }
        Task {
            try? await Task.sleep(nanoseconds: 1_800_000_000)
            withAnimation(.easeIn(duration: 0.2)) {
                if toast == text { toast = nil }
            }
        }
    }
}

// MARK: - 商品作用

extension CharacterState {
    mutating func eat(_ item: CareItem) {
        fullness = min(100, fullness + item.fullness)
        addAffection(item.affection)
        lastInteraction = .now
        gainExp(item.exp)
    }

    mutating func play(_ item: CareItem) {
        addAffection(item.affection)
        lastInteraction = .now
        gainExp(item.exp)
    }
}

// MARK: - 收藏盒

private struct MemoryCard: Identifiable {
    let id: Int
    let emoji: String
    var faceUp = false
    var matched = false
}

private enum MemoryGameStore {
    private static func key(_ suffix: String) -> String {
        "pet.memory.\(suffix)"
    }

    static func playsToday(now: Date = AppClock.now) -> Int {
        guard UserDefaults.standard.string(forKey: key("day")) == CareProgress.dayKey(now) else {
            return 0
        }
        return UserDefaults.standard.integer(forKey: key("plays"))
    }

    static func recordPlay(now: Date = AppClock.now) {
        let day = CareProgress.dayKey(now)
        if UserDefaults.standard.string(forKey: key("day")) != day {
            UserDefaults.standard.set(day, forKey: key("day"))
            UserDefaults.standard.set(0, forKey: key("plays"))
        }
        UserDefaults.standard.set(playsToday(now: now) + 1, forKey: key("plays"))
    }
}
