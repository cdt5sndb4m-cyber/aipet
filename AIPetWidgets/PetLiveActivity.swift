import WidgetKit
import SwiftUI

/// 灵动岛 + 锁屏实时活动
struct PetLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PetActivityAttributes.self) { context in
            LockScreenPetView(context: context)
                .activityBackgroundTint(PetTheme.deep.opacity(0.9))
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    PixelPet(characterID: self.heroID(context))
                        .frame(width: 58)
                        .padding(.leading, 4)
                }

                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing, spacing: 3) {
                        Text(context.attributes.title)
                            .font(.caption.bold())
                            .lineLimit(1)
                        Text("Lv.\(context.state.level) · \(context.state.mood.label)")
                            .font(.system(size: 10))
                            .foregroundStyle(.secondary)
                    }
                    .padding(.trailing, 6)
                }

                DynamicIslandExpandedRegion(.center) {
                    Text(context.state.message)
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }

                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 6) {
                        ProgressView(timerInterval: context.state.remaining, countsDown: true) {
                            EmptyView()
                        } currentValueLabel: {
                            EmptyView()
                        }
                        .progressViewStyle(.linear)
                        .tint(PetTheme.sky)

                        HStack(spacing: 6) {
                            ForEach(Array(context.attributes.characterIDs.prefix(3)), id: \.self) { id in
                                PixelBadge(characterID: id, diameter: 22)
                            }
                            Spacer()
                            Text("专注 \(context.state.focusMinutes) 分钟")
                                .font(.system(size: 10))
                                .foregroundStyle(.secondary)

                            Button(intent: PetFeedIntent()) {
                                Image(systemName: "fork.knife")
                                    .font(.system(size: 11, weight: .semibold))
                                    .foregroundStyle(PetTheme.sky)
                                    .padding(.horizontal, 7)
                                    .padding(.vertical, 3)
                                    .background(Capsule().fill(PetTheme.sky.opacity(0.14)))
                            }
                            .buttonStyle(.plain)

                            Button(intent: PetSpeakIntent()) {
                                HStack(spacing: 3) {
                                    Image(systemName: "play.circle.fill")
                                        .font(.system(size: 12))
                                    Text("念一遍")
                                        .font(.system(size: 10, weight: .semibold))
                                }
                                .foregroundStyle(PetTheme.sky)
                                .padding(.horizontal, 7)
                                .padding(.vertical, 3)
                                .background(Capsule().fill(PetTheme.sky.opacity(0.14)))
                            }
                            .buttonStyle(.plain)
                        }
                        .padding(.horizontal, 6)
                    }
                }
            } compactLeading: {
                PixelBadge(characterID: self.heroID(context), diameter: 22)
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
        HStack(spacing: 14) {
            PixelPet(characterID: heroID)
                .frame(width: 72)

            VStack(alignment: .leading, spacing: 6) {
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
                }

                Text(context.state.message)
                    .font(.caption2)
                    .foregroundStyle(.white.opacity(0.65))

                ProgressView(timerInterval: context.state.remaining, countsDown: true) {
                    EmptyView()
                } currentValueLabel: {
                    EmptyView()
                }
                .progressViewStyle(.linear)
                .tint(PetTheme.sky)
            }

            VStack(spacing: 8) {
                Button(intent: PetFeedIntent()) {
                    Image(systemName: "fork.knife.circle.fill")
                        .font(.system(size: 21))
                }
                .buttonStyle(.plain)
                .tint(.white)

                Button(intent: PetPatIntent()) {
                    Image(systemName: "hand.raised.circle.fill")
                        .font(.system(size: 21))
                }
                .buttonStyle(.plain)
                .tint(.white)

                Button(intent: PetSpeakIntent()) {
                    Image(systemName: "play.circle.fill")
                        .font(.system(size: 21))
                }
                .buttonStyle(.plain)
                .tint(.white)
            }
            .foregroundStyle(.white.opacity(0.9))
        }
        .padding(14)
    }
}
