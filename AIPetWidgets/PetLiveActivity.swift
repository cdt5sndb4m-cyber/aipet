import WidgetKit
import SwiftUI
import Foundation

/// 灵动岛 + 锁屏实时活动
struct PetLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PetActivityAttributes.self) { context in
            LockScreenPetView(context: context)
                .activityBackgroundTint(Color(red: 0.04, green: 0.06, blue: 0.12))
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                // 长按展开：左边小鲸浮在水里，右边是她的名字、台词和今天的日期天气
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 7) {
                        PetGreetingBanner(
                            characterID: heroID(context),
                            name: heroName(context),
                            stage: context.state.stage,
                            message: context.state.message,
                            place: context.state.place,
                            weatherEmoji: context.state.weatherEmoji,
                            tempLow: context.state.tempLow,
                            tempHigh: context.state.tempHigh,
                            petHeight: 64
                        )

                        PetActionChips(characterID: heroID(context))
                    }
                    .padding(.top, 2)
                    .padding(.horizontal, 2)
                }
            } compactLeading: {
                // 收起来的时候也让她整只待在胶囊里，还会吐小气泡
                CompactPet(characterID: heroID(context), stage: context.state.stage)
            } compactTrailing: {
                HStack(spacing: 2) {
                    Image(systemName: "heart.fill")
                        .font(.system(size: 9))
                    Text("\(context.state.affection)")
                        .font(.system(size: 11, weight: .semibold))
                        .monospacedDigit()
                }
                .foregroundStyle(.pink)
                .frame(width: 40)
            } minimal: {
                CompactPet(characterID: heroID(context), stage: context.state.stage, height: 14, width: 16)
            }
            .keylineTint(heroProfile(context)?.softTint ?? PetTheme.sky)
        }
    }

    private func heroID(_ context: ActivityViewContext<PetActivityAttributes>) -> String {
        context.attributes.characterIDs.first ?? CharacterCatalog.defaultID
    }

    private func heroProfile(_ context: ActivityViewContext<PetActivityAttributes>) -> CharacterProfile? {
        CharacterCatalog.profile(heroID(context))
    }

    /// 优先用活动标题里的第一位（改名后 App 会重启活动，标题跟着变）
    private func heroName(_ context: ActivityViewContext<PetActivityAttributes>) -> String {
        let first = context.attributes.title
            .components(separatedBy: " · ")
            .first?
            .trimmingCharacters(in: .whitespaces) ?? ""
        if !first.isEmpty { return first }
        return heroProfile(context)?.name ?? "小鲸"
    }
}

// MARK: - 收起态的小人

/// 灵动岛胶囊里的小人：整只都在，跟着舞台动作换姿势、迈步、转身，
/// 在水里一样轻轻上下浮，身边偶尔冒两颗气泡
struct CompactPet: View {
    let characterID: String
    let stage: StageState
    var height: CGFloat = 25
    var width: CGFloat = 46

    private var assetName: String {
        stage.pose.usesExtraArt ? "\(characterID)_px_\(stage.pose.rawValue)" : "\(characterID)_px"
    }

    private var tint: Color {
        CharacterCatalog.profile(characterID)?.softTint ?? PetTheme.sky
    }

    var body: some View {
        GeometryReader { geo in
            let petWidth = height * 0.82
            let travel = max(0, geo.size.width - petWidth)

            ZStack(alignment: .bottomLeading) {
                bubbleCluster
                    .frame(width: petWidth, height: height)
                    .offset(x: CGFloat(stage.x) * travel, y: -1)

                Image(assetName)
                    .resizable()
                    .interpolation(.none)
                    .scaledToFit()
                    .frame(width: petWidth, height: height)
                    .scaleEffect(x: stage.facing >= 0 ? 1 : -1, y: 1)
                    .offset(
                        x: CGFloat(stage.x) * travel,
                        y: stage.frame == 1 ? -1.6 : 1.2
                    )
                    .animation(.easeInOut(duration: 0.5), value: stage.x)
                    .animation(.easeInOut(duration: 0.2), value: stage.frame)
            }
        }
        .frame(width: width, height: height)
    }

    private var bubbleCluster: some View {
        ZStack {
            Circle()
                .stroke(tint.opacity(stage.frame == 1 ? 0.55 : 0.3), lineWidth: 0.7)
                .frame(width: 3.4, height: 3.4)
                .offset(x: 2.5, y: 4)
            Circle()
                .stroke(tint.opacity(stage.frame == 0 ? 0.4 : 0.6), lineWidth: 0.7)
                .frame(width: 2.6, height: 2.6)
                .offset(x: 6.2, y: 8.5)
        }
    }
}

// MARK: - 角色横幅

/// 左边小鲸，右边「小鲸 · 鲸鲨女仆」+ 她当下说的话 + 日期/城市/天气。
/// 文案全部走角色自己的语气，不套模板。
struct PetGreetingBanner: View {
    let characterID: String
    let name: String
    let stage: StageState
    let message: String
    let place: String
    let weatherEmoji: String
    let tempLow: Int
    let tempHigh: Int
    var petHeight: CGFloat = 56

    private var profile: CharacterProfile? {
        CharacterCatalog.profile(characterID)
    }

    private var tint: Color {
        profile?.softTint ?? PetTheme.sky
    }

    private var roleTag: String {
        profile?.roleTag ?? "AI 桌宠"
    }

    private static let dayFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "zh_CN")
        formatter.dateFormat = "M月d日 EEE"
        return formatter
    }()

    private var dateText: String {
        Self.dayFormatter.string(from: .now)
    }

    private var line: String {
        let trimmed = message.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? "……才不是特意等你。" : trimmed
    }

    var body: some View {
        HStack(spacing: 10) {
            ZStack {
                // 脚下一小片水光，鲸鲨是浮着的
                Ellipse()
                    .fill(tint.opacity(0.18))
                    .frame(width: petHeight * 0.72, height: 6)
                    .offset(y: petHeight * 0.46)

                PetStageView(
                    characterID: characterID,
                    stage: stage,
                    height: petHeight,
                    showsGround: false
                )
                .frame(width: petHeight * 0.94)

                FloatingBubbles(tint: tint)
                    .frame(width: petHeight * 0.55, height: petHeight * 0.55)
                    .offset(x: petHeight * 0.34, y: -petHeight * 0.28)
            }
            .frame(width: petHeight * 0.94)

            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 6) {
                    Text(name)
                        .font(.system(size: 15, weight: .bold, design: .rounded))
                        .foregroundStyle(.white)
                        .lineLimit(1)
                        .layoutPriority(1)

                    Text(roleTag)
                        .font(.system(size: 8, weight: .medium))
                        .foregroundStyle(tint)
                        .lineLimit(1)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 1.5)
                        .background(Capsule().fill(tint.opacity(0.16)))

                    Spacer(minLength: 2)

                    // 日期 + 周几，做成小徽章，别被挤掉
                    HStack(spacing: 3) {
                        Image(systemName: "calendar")
                            .font(.system(size: 8, weight: .semibold))
                            .foregroundStyle(tint)
                        Text(dateText)
                            .font(.system(size: 9.5, weight: .medium))
                            .foregroundStyle(.white.opacity(0.8))
                            .lineLimit(1)
                    }
                    .padding(.horizontal, 5)
                    .padding(.vertical, 2)
                    .background(Capsule().fill(.white.opacity(0.08)))
                    .fixedSize()
                    .layoutPriority(2)
                }

                Text(line)
                    .font(.system(size: 11.5, weight: .medium))
                    .foregroundStyle(.white.opacity(0.92))
                    .lineLimit(2)
                    .minimumScaleFactor(0.75)
                    .fixedSize(horizontal: false, vertical: true)

                HStack(spacing: 7) {
                    Image(systemName: "location.fill")
                        .font(.system(size: 7, weight: .bold))
                        .foregroundStyle(tint)
                    Text(place)

                    Text("·")
                        .foregroundStyle(.white.opacity(0.2))

                    Text("\(weatherEmoji) \(tempLow)-\(tempHigh)°")
                }
                .font(.system(size: 9.5))
                .foregroundStyle(.white.opacity(0.5))
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            }

            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity)
    }
}

/// 横幅里飘在宠物身边的气泡
private struct FloatingBubbles: View {
    let tint: Color

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            let h = geo.size.height
            ZStack {
                Circle()
                    .stroke(tint.opacity(0.45), lineWidth: 0.8)
                    .frame(width: w * 0.18, height: w * 0.18)
                    .position(x: w * 0.2, y: h * 0.62)
                Circle()
                    .stroke(tint.opacity(0.3), lineWidth: 0.8)
                    .frame(width: w * 0.12, height: w * 0.12)
                    .position(x: w * 0.42, y: h * 0.36)
                Circle()
                    .stroke(tint.opacity(0.18), lineWidth: 0.8)
                    .frame(width: w * 0.08, height: w * 0.08)
                    .position(x: w * 0.68, y: h * 0.18)
            }
        }
    }
}

// MARK: - 三个小按钮

struct PetActionChips: View {
    var characterID: String = CharacterCatalog.defaultID

    private var tint: Color {
        CharacterCatalog.profile(characterID)?.softTint ?? PetTheme.sky
    }

    var body: some View {
        HStack(spacing: 8) {
            Button(intent: PetFeedIntent()) {
                chip("投喂", icon: "fish.fill")
            }
            .buttonStyle(.plain)

            Button(intent: PetPatIntent()) {
                chip("摸摸", icon: "hand.raised.fill")
            }
            .buttonStyle(.plain)

            // 她的老本行：念叨
            Button(intent: PetSpeakIntent()) {
                chip("念叨", icon: "text.bubble.fill")
            }
            .buttonStyle(.plain)
        }
    }

    private func chip(_ title: String, icon: String) -> some View {
        HStack(spacing: 4) {
            Image(systemName: icon)
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(tint.opacity(0.9))
            Text(title)
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(.white.opacity(0.9))
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 4)
        .background(Capsule().fill(.white.opacity(0.12)))
    }
}

// MARK: - 锁屏卡

private struct LockScreenPetView: View {
    let context: ActivityViewContext<PetActivityAttributes>

    private var heroID: String {
        context.attributes.characterIDs.first ?? CharacterCatalog.defaultID
    }

    private var heroProfile: CharacterProfile? {
        CharacterCatalog.profile(heroID)
    }

    private var tint: Color {
        heroProfile?.softTint ?? PetTheme.sky
    }

    private var heroName: String {
        let first = context.attributes.title
            .components(separatedBy: " · ")
            .first?
            .trimmingCharacters(in: .whitespaces) ?? ""
        if !first.isEmpty { return first }
        return heroProfile?.name ?? "小鲸"
    }

    /// 她陪了多久，比冷冰冰的倒计时更像陪伴
    private var companyText: String {
        let minutes = max(0, Int(Date.now.timeIntervalSince(context.state.startedAt) / 60))
        if minutes < 1 { return "刚刚开始陪你" }
        return "已经陪你 \(minutes) 分钟"
    }

    var body: some View {
        VStack(spacing: 8) {
            PetGreetingBanner(
                characterID: heroID,
                name: heroName,
                stage: context.state.stage,
                message: context.state.message,
                place: context.state.place,
                weatherEmoji: context.state.weatherEmoji,
                tempLow: context.state.tempLow,
                tempHigh: context.state.tempHigh,
                petHeight: 64
            )

            HStack(spacing: 14) {
                PetStatusBar(
                    title: "饱食",
                    value: context.state.fullness,
                    tint: Color(red: 1.0, green: 0.64, blue: 0.26)
                )
                PetStatusBar(
                    title: "亲密",
                    value: context.state.affection,
                    tint: Color(red: 1.0, green: 0.38, blue: 0.56)
                )
            }

            HStack(spacing: 8) {
                HStack(spacing: 4) {
                    Circle()
                        .fill(tint.opacity(0.7))
                        .frame(width: 4, height: 4)
                    Text(companyText)
                        .font(.system(size: 9))
                        .foregroundStyle(.white.opacity(0.45))
                }
                Spacer(minLength: 0)
                PetActionChips(characterID: heroID)
            }
        }
        .padding(12)
        .background(
            LinearGradient(
                colors: [
                    Color(red: 0.05, green: 0.08, blue: 0.17),
                    Color(red: 0.03, green: 0.04, blue: 0.09)
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
    }
}

private struct PetStatusBar: View {
    let title: String
    let value: Int
    let tint: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 4) {
                Text(title)
                    .font(.system(size: 9))
                    .foregroundStyle(.white.opacity(0.55))
                Spacer(minLength: 0)
                Text("\(value)")
                    .font(.system(size: 9, weight: .semibold).monospacedDigit())
                    .foregroundStyle(.white.opacity(0.85))
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(.white.opacity(0.16))
                    Capsule()
                        .fill(tint.opacity(0.9))
                        .frame(width: max(6, geo.size.width * CGFloat(value) / 100))
                }
            }
            .frame(height: 5)
        }
        .frame(maxWidth: .infinity)
    }
}
