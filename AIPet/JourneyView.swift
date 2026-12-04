import SwiftUI

// MARK: - 相伴纪念

/// 从第一次打开（或最早一条日记）算起，记录一起走过多少天。
enum PetTogetherStore {
    private static let sinceKey = "pet.together.since"
    private static let celebratedKey = "pet.together.celebrated"

    static let milestones = [7, 30, 100, 365]

    static func since(fallback: Date? = nil) -> Date {
        if let value = UserDefaults.standard.object(forKey: sinceKey) as? Double {
            return Date(timeIntervalSince1970: value)
        }
        let start = fallback ?? .now
        UserDefaults.standard.set(start.timeIntervalSince1970, forKey: sinceKey)
        return start
    }

    static func days(fallback: Date? = nil, now: Date = .now) -> Int {
        let calendar = Calendar.current
        let start = calendar.startOfDay(for: since(fallback: fallback))
        let today = calendar.startOfDay(for: now)
        let diff = calendar.dateComponents([.day], from: start, to: today).day ?? 0
        return max(1, diff + 1)
    }

    /// 已经到了、但还没庆祝过的最高里程碑
    static func pending(days: Int) -> Int? {
        let celebrated = UserDefaults.standard.integer(forKey: celebratedKey)
        return milestones.last { $0 <= days && $0 > celebrated }
    }

    static var celebrated: Int {
        UserDefaults.standard.integer(forKey: celebratedKey)
    }

    static func markCelebrated(_ milestone: Int) {
        let celebrated = UserDefaults.standard.integer(forKey: celebratedKey)
        guard milestone > celebrated else { return }
        UserDefaults.standard.set(milestone, forKey: celebratedKey)
    }

    static func reward(for milestone: Int) -> (coins: Int, affection: Int, line: String) {
        switch milestone {
        case 365:
            return (500, 20, "一年了，她还是会在你开门时抬头。")
        case 100:
            return (300, 15, "窗台上的日历被她画满了圈。")
        case 30:
            return (150, 10, "她学会在你回家前，先趴在门口等。")
        default:
            return (50, 5, "她把她最喜欢的小石子放进了你的手心。")
        }
    }
}

// MARK: - 首页成长卡

/// 把「养成」搬到首页：阶段、经验、三条需求、今日进度和下一目标都在这儿。
struct JourneyCard: View {
    let state: PetState
    let care: CareProgress
    let eventDone: Bool
    let onOpenCare: () -> Void
    let onOpenEvent: () -> Void

    private var stage: PetStage { state.hero.affectionProgress.stage }
    private var affection: PetStageProgress { state.hero.affectionProgress }
    private var next: PetStage? { affection.next }
    private var affectionLimit: Int { AffectionBudget.dailyLimit(for: state.hero.affection) }
    private var affectionUsed: Int { AffectionBudget.usedToday(for: state.hero.affection) }
    private var affectionRemaining: Int { AffectionBudget.remaining(for: state.hero.affection) }
    private var questDone: Int {
        QuestCatalog.daily.filter { care.progress($0) >= $0.target }.count
    }
    private var wish: CareItem { CareWishStore.wish(for: state.selectedID) }
    private var wishDone: Bool { CareWishStore.isDone(for: state.selectedID) }
    private var togetherDays: Int { PetTogetherStore.days(fallback: care.diary.last?.date) }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .center, spacing: 10) {
                Text(stage.symbol)
                    .font(.system(size: 23))
                    .frame(width: 44, height: 44)
                    .background(Circle().fill(PetTheme.mid.opacity(0.12)))

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) {
                        Text(stage.title)
                            .font(.system(size: 15, weight: .bold))
                            .foregroundStyle(PetTheme.deep)
                        Text("亲密 Lv.\(stage.id + 1)")
                            .font(.system(size: 10, weight: .bold))
                            .monospacedDigit()
                            .foregroundStyle(PetTheme.mid)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                    }
                    Text(stage.caption)
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                    Text("相伴第 \(togetherDays) 天")
                        .font(.system(size: 9, weight: .medium))
                        .foregroundStyle(PetTheme.deep.opacity(0.35))
                }

                Spacer(minLength: 4)

                Button(action: onOpenCare) {
                    HStack(spacing: 3) {
                        Text("养成小屋")
                        Image(systemName: "chevron.right")
                            .font(.system(size: 8, weight: .bold))
                    }
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 6)
                    .background(Capsule().fill(PetTheme.mid.opacity(0.1)))
                }
                .buttonStyle(.plain)
            }

            VStack(spacing: 5) {
                ProgressView(value: Double(state.hero.exp), total: Double(max(1, state.hero.expToNext)))
                    .tint(PetTheme.mid)
                    .scaleEffect(x: 1, y: 0.8, anchor: .center)

                HStack(spacing: 4) {
                    Text("Lv.\(state.hero.level) · 经验 \(state.hero.exp)/\(state.hero.expToNext)")
                    Spacer()
                    if let next {
                        Text("再 +\(affection.remaining) 亲密 → \(nextLabel(next))")
                    } else {
                        Text("继续陪她，亲密度没有上限")
                    }
                }
                .font(.system(size: 9, weight: .medium))
                .foregroundStyle(PetTheme.deep.opacity(0.4))
            }

            HStack(spacing: 12) {
                need("🍚", state.hero.fullness, .orange)
                need("💗", affection.barValue, .pink, total: affection.barTotal)
                need("🫧", care.clean(state.selectedID), .teal)
            }

            HStack(spacing: 4) {
                Text("今日心意")
                Text("\(affectionUsed)/\(affectionLimit)")
                    .foregroundStyle(PetTheme.mid)
                    .monospacedDigit()
                Spacer(minLength: 4)
                if affectionRemaining == 0 {
                    Text("已满，明天继续")
                }
            }
            .font(.system(size: 9, weight: .medium))
            .foregroundStyle(PetTheme.deep.opacity(0.4))

            Button(action: onOpenCare) {
                HStack(spacing: 6) {
                    Text("🎁").font(.system(size: 11))
                    Text(wishDone ? "今天的心愿已经实现" : "她\(CareWishStore.line(for: wish))")
                        .font(.system(size: 10, weight: .medium))
                    Spacer(minLength: 4)
                    if wishDone {
                        Image(systemName: "checkmark")
                            .font(.system(size: 8, weight: .bold))
                    } else {
                        Text("去准备")
                            .font(.system(size: 9, weight: .semibold))
                    }
                }
                .foregroundStyle(wishDone ? PetTheme.deep.opacity(0.4) : PetTheme.mid)
                .padding(.horizontal, 10)
                .padding(.vertical, 7)
                .background(
                    RoundedRectangle(cornerRadius: 11, style: .continuous)
                        .fill(PetTheme.mid.opacity(wishDone ? 0.05 : 0.1))
                )
            }
            .buttonStyle(.plain)

            Divider().opacity(0.35)

            HStack(spacing: 6) {
                Label("今日 \(questDone)/\(QuestCatalog.daily.count)", systemImage: "checklist")
                Text("·").opacity(0.3)
                Label("连续 \(care.streak) 天", systemImage: "flame.fill")

                Spacer(minLength: 4)

                Button(action: onOpenEvent) {
                    HStack(spacing: 4) {
                        Text(eventDone ? "今日小事 ✓" : "今日小事")
                        if !eventDone {
                            Circle().fill(.orange).frame(width: 5, height: 5)
                        }
                    }
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundStyle(eventDone ? PetTheme.deep.opacity(0.4) : .orange)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 5)
                    .background(Capsule().fill(eventDone ? Color.white.opacity(0.6) : Color.orange.opacity(0.12)))
                }
                .buttonStyle(.plain)
            }
            .font(.system(size: 10, weight: .medium))
            .foregroundStyle(PetTheme.deep.opacity(0.5))
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .fill(.white.opacity(0.62))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .stroke(.white.opacity(0.7), lineWidth: 1)
        )
    }

    private func nextLabel(_ next: PetStage) -> String {
        next.id < PetStage.named.count ? "「\(next.title)」" : "亲密 Lv.\(next.id + 1)"
    }

    private func need(_ icon: String, _ value: Int, _ tint: Color, total: Int = 100) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 3) {
                Text(icon).font(.system(size: 10))
                Text(total == 100 ? "\(value)" : "\(value)/\(total)")
                    .font(.system(size: 11, weight: .semibold))
                    .monospacedDigit()
                    .foregroundStyle(PetTheme.deep.opacity(0.7))
            }
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(PetTheme.deep.opacity(0.08))
                    Capsule()
                        .fill(tint.opacity(0.8))
                        .frame(width: max(4, geo.size.width * CGFloat(min(total, max(0, value))) / CGFloat(max(1, total))))
                }
            }
            .frame(height: 5)
        }
        .frame(maxWidth: .infinity)
    }
}

// MARK: - 进阶庆祝

struct StageUpView: View {
    let stage: PetStage
    let name: String
    var reward: String? = nil
    let onClose: () -> Void

    var body: some View {
        ZStack {
            Color.black.opacity(0.45)
                .ignoresSafeArea()
                .onTapGesture(perform: onClose)

            VStack(spacing: 10) {
                Text(stage.symbol)
                    .font(.system(size: 54))
                    .padding(.bottom, 2)

                Text("关系进阶")
                    .font(.system(size: 10, weight: .semibold))
                    .tracking(4)
                    .foregroundStyle(PetTheme.mid)

                Text(stage.title)
                    .font(.system(size: 30, weight: .black))
                    .foregroundStyle(PetTheme.deep)

                Text("亲密 Lv.\(stage.id + 1)")
                    .font(.system(size: 11, weight: .bold))
                    .monospacedDigit()
                    .foregroundStyle(PetTheme.mid)

                Text("\(name)\(stage.caption)")
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                    .multilineTextAlignment(.center)

                if let reward {
                    Label(reward, systemImage: "gift.fill")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(PetTheme.mid)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 5)
                        .background(Capsule().fill(PetTheme.mid.opacity(0.12)))
                        .padding(.top, 1)
                }

                Text("你们之间多了一种新的相处方式。")
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.4))

                Button(action: onClose) {
                    Text("继续陪她")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 28)
                        .padding(.vertical, 10)
                        .background(Capsule().fill(PetTheme.mid))
                }
                .buttonStyle(.plain)
                .padding(.top, 8)
            }
            .padding(.horizontal, 30)
            .padding(.vertical, 26)
            .background(
                RoundedRectangle(cornerRadius: 28, style: .continuous)
                    .fill(.white)
            )
            .padding(.horizontal, 40)
        }
        .transition(.opacity)
    }
}

// MARK: - 今日小事

struct DailyEventSheet: View {
    let event: PetEvent
    let heroName: String
    let onFinish: (PetEventChoice) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var picked: PetEventChoice?

    var body: some View {
        NavigationStack {
            ScrollView(showsIndicators: false) {
                VStack(spacing: 16) {
                    Text(event.icon)
                        .font(.system(size: 46))
                        .frame(width: 86, height: 86)
                        .background(Circle().fill(PetTheme.mid.opacity(0.1)))

                    VStack(spacing: 6) {
                        Text("\(heroName)的今日小事")
                            .font(.system(size: 9, weight: .semibold))
                            .tracking(2)
                            .foregroundStyle(PetTheme.deep.opacity(0.35))
                        Text(event.title)
                            .font(.system(size: 20, weight: .bold))
                            .foregroundStyle(PetTheme.deep)
                    }

                    Text(event.text)
                        .font(.system(size: 13))
                        .foregroundStyle(PetTheme.deep.opacity(0.65))
                        .multilineTextAlignment(.center)
                        .lineSpacing(4)
                        .padding(.horizontal, 6)

                    if let picked {
                        resultCard(picked)
                    } else {
                        VStack(spacing: 9) {
                            Text("你怎么做？")
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundStyle(PetTheme.deep.opacity(0.35))
                                .frame(maxWidth: .infinity, alignment: .leading)

                            ForEach(event.choices) { choice in
                                Button {
                                    withAnimation(.spring(response: 0.32, dampingFraction: 0.82)) {
                                        picked = choice
                                    }
                                } label: {
                                    HStack(spacing: 8) {
                                        Text(choice.label)
                                            .font(.system(size: 13, weight: .semibold))
                                            .foregroundStyle(PetTheme.deep)
                                        Spacer()
                                        Image(systemName: "chevron.right")
                                            .font(.system(size: 9, weight: .bold))
                                            .foregroundStyle(PetTheme.deep.opacity(0.25))
                                    }
                                    .padding(.horizontal, 16)
                                    .padding(.vertical, 14)
                                    .background(
                                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                                            .fill(.white)
                                    )
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }
                }
                .padding(.horizontal, 20)
                .padding(.top, 18)
                .padding(.bottom, 28)
            }
            .background(PetTheme.background.ignoresSafeArea())
            .navigationTitle("今日小事")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("关闭") { dismiss() }
                        .foregroundStyle(PetTheme.mid)
                }
            }
        }
        .presentationDetents([.fraction(0.72), .large])
        .presentationDragIndicator(.visible)
    }

    private func resultCard(_ choice: PetEventChoice) -> some View {
        VStack(spacing: 12) {
            Text(choice.result)
                .font(.system(size: 13))
                .foregroundStyle(PetTheme.deep.opacity(0.75))
                .multilineTextAlignment(.center)
                .lineSpacing(4)
                .padding(.horizontal, 4)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 6) {
                    if choice.affection != 0 { tag("亲密 \(signed(choice.affection))", .pink) }
                    if choice.fullness != 0 { tag("饱食 \(signed(choice.fullness))", .orange) }
                    if choice.clean != 0 { tag("清洁 \(signed(choice.clean))", .teal) }
                    if choice.exp != 0 { tag("经验 \(signed(choice.exp))", PetTheme.mid) }
                    if choice.coins != 0 { tag("金币 \(signed(choice.coins))", .orange) }
                }
            }

            Button {
                onFinish(choice)
                dismiss()
            } label: {
                Text("收下这一刻")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(Capsule().fill(PetTheme.mid))
            }
            .buttonStyle(.plain)
            .padding(.top, 2)
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.white.opacity(0.75))
        )
    }

    private func tag(_ text: String, _ color: Color) -> some View {
        Text(text)
            .font(.system(size: 9, weight: .bold))
            .monospacedDigit()
            .foregroundStyle(color)
            .padding(.horizontal, 7)
            .padding(.vertical, 3)
            .background(Capsule().fill(color.opacity(0.12)))
    }

    private func signed(_ value: Int) -> String {
        value > 0 ? "+\(value)" : "\(value)"
    }
}

// MARK: - 相伴纪念弹层

struct AnniversaryView: View {
    let days: Int
    let name: String
    let onClose: () -> Void

    private var reward: (coins: Int, affection: Int, line: String) {
        PetTogetherStore.reward(for: days)
    }

    var body: some View {
        ZStack {
            Color.black.opacity(0.45)
                .ignoresSafeArea()
                .onTapGesture(perform: onClose)

            VStack(spacing: 10) {
                Text("🎉")
                    .font(.system(size: 52))
                    .padding(.bottom, 2)

                Text("相伴纪念")
                    .font(.system(size: 10, weight: .semibold))
                    .tracking(4)
                    .foregroundStyle(PetTheme.mid)

                Text("第 \(days) 天")
                    .font(.system(size: 30, weight: .black))
                    .foregroundStyle(PetTheme.deep)

                Text("和\(name)一起走过的第 \(days) 天")
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                    .multilineTextAlignment(.center)

                Text(reward.line)
                    .font(.system(size: 11))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 4)

                Text("🪙 +\(reward.coins) 金币  ·  💗 亲密 +\(reward.affection)")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
                    .padding(.top, 2)

                Button(action: onClose) {
                    Text("继续一起走")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 28)
                        .padding(.vertical, 10)
                        .background(Capsule().fill(PetTheme.mid))
                }
                .buttonStyle(.plain)
                .padding(.top, 8)
            }
            .padding(.horizontal, 30)
            .padding(.vertical, 26)
            .background(
                RoundedRectangle(cornerRadius: 28, style: .continuous)
                    .fill(.white)
            )
            .padding(.horizontal, 40)
        }
        .transition(.opacity)
    }
}
