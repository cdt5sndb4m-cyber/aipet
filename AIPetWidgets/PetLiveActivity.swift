import WidgetKit
import SwiftUI

/// 灵动岛 + 锁屏实时活动
struct PetLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PetActivityAttributes.self) { context in
            LockScreenPetView(context: context)
                .activityBackgroundTint(PetTheme.deep.opacity(0.92))
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing, spacing: 2) {
                        Text(context.attributes.title)
                            .font(.caption.bold())
                            .lineLimit(1)
                        Text("Lv.\(context.state.level) · \(context.state.stage.pose.label)")
                            .font(.system(size: 9))
                            .foregroundStyle(.secondary)
                    }
                    .padding(.trailing, 4)
                }

                DynamicIslandExpandedRegion(.center) {
                    Text(context.state.message)
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }

                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 3) {
                        PetStageView(
                            characterID: self.heroID(context),
                            stage: context.state.stage,
                            height: 64
                        )
                        .padding(.horizontal, 2)

                        HStack(spacing: 7) {
                            Text(timerInterval: context.state.remaining, countsDown: true)
                                .monospacedDigit()
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(.white.opacity(0.9))
                                .frame(width: 42, alignment: .leading)

                            Text("专注 \(context.state.focusMinutes) 分钟")
                                .font(.system(size: 9))
                                .foregroundStyle(.secondary)
                                .lineLimit(1)

                            Spacer(minLength: 2)

                            Button(intent: PetFeedIntent()) {
                                Image(systemName: "fork.knife")
                                    .font(.system(size: 11, weight: .semibold))
                                    .foregroundStyle(PetTheme.sky)
                                    .padding(.horizontal, 7)
                                    .padding(.vertical, 3)
                                    .background(Capsule().fill(PetTheme.sky.opacity(0.16)))
                            }
                            .buttonStyle(.plain)

                            Button(intent: PetPatIntent()) {
                                Image(systemName: "hand.raised.fill")
                                    .font(.system(size: 11, weight: .semibold))
                                    .foregroundStyle(PetTheme.sky)
                                    .padding(.horizontal, 7)
                                    .padding(.vertical, 3)
                                    .background(Capsule().fill(PetTheme.sky.opacity(0.16)))
                            }
                            .buttonStyle(.plain)

                            Button(intent: PetSpeakIntent()) {
                                HStack(spacing: 3) {
                                    Image(systemName: "play.circle.fill")
                                        .font(.system(size: 12))
                                    Text("念一遍")
                                        .font(.system(size: 9, weight: .semibold))
                                }
                                .foregroundStyle(PetTheme.sky)
                                .padding(.horizontal, 7)
                                .padding(.vertical, 3)
                                .background(Capsule().fill(PetTheme.sky.opacity(0.16)))
                            }
                            .buttonStyle(.plain)
                        }
                        .padding(.horizontal, 2)
                    }
                }
            } compactLeading: {
                PixelBadge(characterID: self.heroID(context), diameter: 22)
                    .offset(y: context.state.frame == 1 ? -1 : 1)
                    .animation(.easeInOut(duration: 0.35), value: context.state.frame)
                    .padding(.leading, 1)
            } compactTrailing: {
                Text(timerInterval: context.state.remaining, countsDown: true)
                    .monospacedDigit()
                    .font(.system(size: 12, weight: .semibold))
                    .frame(width: 42)
            } minimal: {
                PixelBadge(characterID: self.heroID(context), diameter: 18)
            }
            .keylineTint(PetTheme.sky)
        }
    }

    private func heroID(_ context: ActivityViewContext<PetActivityAttributes>) -> String {
        context.attributes.characterIDs.first ?? CharacterCatalog.defaultID
    }
}

private struct LockScreenPetView: View {
    let context: ActivityViewContext<PetActivityAttributes>

    private var heroID: String {
        context.attributes.characterIDs.first ?? CharacterCatalog.defaultID
    }

    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 10) {
                VStack(alignment: .leading, spacing: 4) {
                    HStack(spacing: 6) {
                        Text(context.attributes.title)
                            .font(.subheadline.bold())
                            .foregroundStyle(.white)
                        Text("Lv.\(context.state.level)")
                            .font(.system(size: 9, weight: .bold))
                            .padding(.horizontal, 5)
                            .padding(.vertical, 1)
                            .background(Capsule().fill(.white.opacity(0.18)))
                            .foregroundStyle(.white.opacity(0.85))
                        Spacer(minLength: 0)
                        Text(context.state.stage.pose.label)
                            .font(.system(size: 9))
                            .foregroundStyle(.white.opacity(0.55))
                    }
                    Text(context.state.message)
                        .font(.caption2)
                        .foregroundStyle(.white.opacity(0.65))
                        .lineLimit(2)
                }

                ProgressView(timerInterval: context.state.remaining, countsDown: true) {
                    EmptyView()
                } currentValueLabel: {
                    EmptyView()
                }
                .progressViewStyle(.circular)
                .tint(PetTheme.sky)
                .frame(width: 26, height: 26)
            }

            // 锁屏地方大，让她自己在地上溜达
            PetStageView(
                characterID: heroID,
                stage: context.state.stage,
                height: 96
            )
            .padding(.horizontal, 2)

            HStack(spacing: 10) {
                ForEach(Array(context.attributes.characterIDs.prefix(3)), id: \.self) { id in
                    PixelBadge(characterID: id, diameter: 22)
                }
                Spacer()

                Button(intent: PetFeedIntent()) {
                    Label("投喂", systemImage: "fork.knife")
                        .font(.system(size: 11, weight: .semibold))
                }
                .buttonStyle(.plain)
                .tint(.white)

                Button(intent: PetPatIntent()) {
                    Label("摸摸", systemImage: "hand.raised.fill")
                        .font(.system(size: 11, weight: .semibold))
                }
                .buttonStyle(.plain)
                .tint(.white)

                Button(intent: PetSpeakIntent()) {
                    Label("念一遍", systemImage: "play.circle.fill")
                        .font(.system(size: 11, weight: .semibold))
                }
                .buttonStyle(.plain)
                .tint(.white)
            }
            .foregroundStyle(.white.opacity(0.9))
        }
        .padding(12)
    }
}
