import WidgetKit
import SwiftUI

/// 灵动岛 + 锁屏实时活动
struct PetLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PetActivityAttributes.self) { context in
            LockScreenPetView(context: context)
                .activityBackgroundTint(Color.black.opacity(0.92))
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                // 长按展开：一整条横幅，左边小人在动，右边是 hello + 日期 + 位置天气
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 7) {
                        PetGreetingBanner(
                            characterID: heroID(context),
                            stage: context.state.stage,
                            place: context.state.place,
                            weatherEmoji: context.state.weatherEmoji,
                            tempLow: context.state.tempLow,
                            tempHigh: context.state.tempHigh,
                            petHeight: 64
                        )

                        PetActionChips()
                    }
                    .padding(.top, 2)
                    .padding(.horizontal, 2)
                }
            } compactLeading: {
                // 收起来的时候也让她在胶囊里走，而不是一个圆形头像
                CompactPet(characterID: heroID(context), stage: context.state.stage)
            } compactTrailing: {
                Text(timerInterval: context.state.remaining, countsDown: true)
                    .monospacedDigit()
                    .font(.system(size: 12, weight: .semibold))
                    .frame(width: 40)
            } minimal: {
                CompactPet(characterID: heroID(context), stage: context.state.stage, height: 14, width: 16)
            }
            .keylineTint(PetTheme.sky)
        }
    }

    private func heroID(_ context: ActivityViewContext<PetActivityAttributes>) -> String {
        context.attributes.characterIDs.first ?? CharacterCatalog.defaultID
    }
}

// MARK: - 收起态的小人

/// 灵动岛胶囊里的小人：整只都在，跟着舞台动作换姿势、迈步、转身，
/// 还会在胶囊里左右溜达一小段，而不是缩成圆形头像
struct CompactPet: View {
    let characterID: String
    let stage: StageState
    var height: CGFloat = 25
    var width: CGFloat = 46

    private var assetName: String {
        stage.pose.usesExtraArt ? "\(characterID)_px_\(stage.pose.rawValue)" : "\(characterID)_px"
    }

    var body: some View {
        GeometryReader { geo in
            let petWidth = height * 0.82
            let travel = max(0, geo.size.width - petWidth)

            Image(assetName)
                .resizable()
                .interpolation(.none)
                .scaledToFit()
                .frame(width: petWidth, height: height)
                .scaleEffect(x: stage.facing >= 0 ? 1 : -1, y: 1)
                .offset(
                    x: CGFloat(stage.x) * travel,
                    y: stage.frame == 1 ? -1.2 : 1.2
                )
                .animation(.easeInOut(duration: 0.5), value: stage.x)
                .animation(.easeInOut(duration: 0.2), value: stage.frame)
        }
        .frame(width: width, height: height)
    }
}

// MARK: - hello 横幅

/// 「hello 今天是 12月4日 / 当前位置 上海 天气 ☀️15-23°」
struct PetGreetingBanner: View {
    let characterID: String
    let stage: StageState
    let place: String
    let weatherEmoji: String
    let tempLow: Int
    let tempHigh: Int
    var petHeight: CGFloat = 56

    private var dateText: String {
        Date.now.formatted(.dateTime.month().day())
    }

    var body: some View {
        HStack(spacing: 10) {
            PetStageView(
                characterID: characterID,
                stage: stage,
                height: petHeight,
                showsGround: false
            )
            .frame(width: petHeight * 0.92)

            VStack(alignment: .leading, spacing: 5) {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("hello")
                        .font(.custom("SnellRoundhand-Bold", size: petHeight > 60 ? 30 : 26))
                        .foregroundStyle(.white)

                    Text("今天是 📅 \(dateText)")
                        .font(.system(size: petHeight > 60 ? 14 : 13, weight: .semibold))
                        .foregroundStyle(.white)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                }

                HStack(spacing: 9) {
                    Text("当前位置")
                        .foregroundStyle(.white.opacity(0.45))

                    HStack(spacing: 3) {
                        Image(systemName: "location.fill")
                            .font(.system(size: 8, weight: .bold))
                            .foregroundStyle(Color(red: 0.36, green: 0.9, blue: 0.62))
                        Text(place)
                            .foregroundStyle(.white.opacity(0.85))
                    }

                    Text("天气")
                        .foregroundStyle(.white.opacity(0.45))

                    Text("\(weatherEmoji) \(tempLow)-\(tempHigh)°")
                        .foregroundStyle(.white.opacity(0.85))
                }
                .font(.system(size: 10.5))
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            }

            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity)
    }
}

// MARK: - 三个小按钮

struct PetActionChips: View {
    var body: some View {
        HStack(spacing: 8) {
            Button(intent: PetFeedIntent()) {
                chip("投喂", icon: "fork.knife")
            }
            .buttonStyle(.plain)

            Button(intent: PetPatIntent()) {
                chip("摸摸", icon: "hand.raised.fill")
            }
            .buttonStyle(.plain)

            Button(intent: PetSpeakIntent()) {
                chip("念", icon: "play.circle.fill")
            }
            .buttonStyle(.plain)
        }
    }

    private func chip(_ title: String, icon: String) -> some View {
        HStack(spacing: 4) {
            Image(systemName: icon)
                .font(.system(size: 9, weight: .semibold))
            Text(title)
                .font(.system(size: 10, weight: .medium))
        }
        .foregroundStyle(.white.opacity(0.9))
        .padding(.horizontal, 9)
        .padding(.vertical, 4)
        .background(Capsule().fill(.white.opacity(0.14)))
    }
}

// MARK: - 锁屏卡

private struct LockScreenPetView: View {
    let context: ActivityViewContext<PetActivityAttributes>

    private var heroID: String {
        context.attributes.characterIDs.first ?? CharacterCatalog.defaultID
    }

    var body: some View {
        VStack(spacing: 9) {
            PetGreetingBanner(
                characterID: heroID,
                stage: context.state.stage,
                place: context.state.place,
                weatherEmoji: context.state.weatherEmoji,
                tempLow: context.state.tempLow,
                tempHigh: context.state.tempHigh,
                petHeight: 66
            )

            Text(context.state.message)
                .font(.system(size: 10))
                .foregroundStyle(.white.opacity(0.55))
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)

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
                ForEach(Array(context.attributes.characterIDs.prefix(3)), id: \.self) { id in
                    PixelBadge(characterID: id, diameter: 20)
                }
                Spacer(minLength: 0)
                PetActionChips()
            }
        }
        .padding(12)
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
