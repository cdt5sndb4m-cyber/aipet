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

    private let moods = ["✊", "✌️", "✋"]

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                topBar

                Picker("", selection: $tab) {
                    Text("商店").tag(0)
                    Text("任务").tag(1)
                    Text("玩法").tag(2)
                    Text("成就").tag(3)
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
                        default: achievementList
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
            .onAppear {
                progress.rollover()
                CareStore.save(progress)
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

        return VStack(spacing: 12) {
            sectionHeader("给她买点什么", subtitle: "食物当顿吃，玩具当场玩；带「心愿」标的买给她有额外金币")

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
                            if item.affection > 0 { chip("+\(item.affection) 亲密", .pink) }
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
            sectionHeader("今天的任务", subtitle: "每天 0 点刷新，做完记得领金币")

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

            diaryCard
        }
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

            bathCard
            cleanSummary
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

    // MARK: - 成就

    private var achievementList: some View {
        VStack(spacing: 12) {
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
            wishDone = true
        }

        if pet.hero.level > beforeLevel {
            progress.coins += 20
        }
        if wishDone {
            let levelUp = pet.hero.level > beforeLevel ? "，升到 Lv.\(pet.hero.level)" : ""
            show("心愿达成！+\(CareWishStore.rewardCoins) 金币\(levelUp)")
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

    private func claim(_ quest: CareQuest) {
        guard progress.progress(quest) >= quest.target, !progress.isClaimed(quest) else { return }
        progress.coins += quest.reward
        progress.questClaimed.append(quest.id)
        progress.addDiary("完成任务「\(quest.title)」，领 \(quest.reward) 金币")
        show("领到 \(quest.reward) 金币")
        finish()
    }

    private func checkIn() {
        guard progress.canCheckIn else { return }
        let reward = progress.checkIn()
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
        affection = min(100, affection + item.affection)
        lastInteraction = .now
        gainExp(item.exp)
    }

    mutating func play(_ item: CareItem) {
        affection = min(100, affection + item.affection)
        lastInteraction = .now
        gainExp(item.exp)
    }
}
