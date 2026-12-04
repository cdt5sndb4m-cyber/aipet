import WidgetKit
import SwiftUI

struct PetEntry: TimelineEntry {
    let date: Date
    let state: PetState

    var heroMood: PetMood { state.mood(state.selectedID, at: date) }
    var hero: CharacterState { state.state(state.selectedID) }
    var heroName: String { state.name(of: state.selectedID) }
}

struct PetProvider: TimelineProvider {
    func placeholder(in context: Context) -> PetEntry {
        PetEntry(date: .now, state: .initial)
    }

    func getSnapshot(in context: Context, completion: @escaping (PetEntry) -> Void) {
        var state = PetStore.load()
        state.tick()
        completion(PetEntry(date: .now, state: state))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PetEntry>) -> Void) {
        var state = PetStore.load()
        state.tick()
        PetStore.save(state, reloadWidget: false)

        // 每 20 分钟铺一个快照、一共 2 小时，让饱食度看起来在慢慢掉
        // 真正的刷新节奏仍由系统配额决定
        let now = Date()
        var entries: [PetEntry] = []
        for step in 0..<6 {
            let date = now.addingTimeInterval(TimeInterval(step * 20 * 60))
            var snapshot = state
            snapshot.tick(to: date)
            entries.append(PetEntry(date: date, state: snapshot))
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

struct PetHomeWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: SharedConfig.widgetKind, provider: PetProvider()) { entry in
            PetWidgetView(entry: entry)
                .containerBackground(for: .widget) {
                    PetTheme.cardGradient
                }
        }
        .configurationDisplayName("AI娘")
        .description("把 AI 娘放到桌面，随时投喂和摸摸。")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct PetWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: PetEntry

    var body: some View {
        switch family {
        case .systemMedium:
            medium
        default:
            small
        }
    }

    // MARK: 小尺寸：C 位立绘 + 等级

    private var small: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 4) {
                Text(entry.heroName)
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.deep)
                Spacer(minLength: 0)
                Text("Lv.\(entry.hero.level)")
                    .font(.system(size: 9, weight: .bold))
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(Capsule().fill(.white.opacity(0.7)))
                    .foregroundStyle(PetTheme.mid)
            }

            PetAvatar(characterID: entry.state.selectedID, mood: entry.heroMood, animated: false,
                      pixel: entry.state.pixelMode,
                      skin: entry.state.skins[entry.state.selectedID])
                .frame(maxWidth: .infinity, maxHeight: .infinity)

            HStack(spacing: 4) {
                Circle()
                    .fill(entry.hero.fullness < 30 ? Color.orange : PetTheme.sky)
                    .frame(width: 5, height: 5)
                Text(entry.heroMood.label)
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(PetTheme.deep.opacity(0.6))
                Spacer(minLength: 0)
                if entry.state.lineup.count > 1 {
                    Text("\(entry.state.lineup.count) 位")
                        .font(.system(size: 9))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                }
            }
        }
    }

    // MARK: 中尺寸：阵容 + 状态条 + 交互按钮

    private var medium: some View {
        HStack(spacing: 12) {
            HStack(spacing: -18) {
                ForEach(Array(entry.state.lineup.prefix(2)), id: \.self) { id in
                    PetAvatar(characterID: id, mood: entry.state.mood(id, at: entry.date), animated: false,
                              pixel: entry.state.pixelMode,
                              skin: entry.state.skins[id])
                        .frame(height: id == entry.state.selectedID ? 124 : 96)
                }
            }
            .frame(maxWidth: .infinity)

            VStack(alignment: .leading, spacing: 9) {
                HStack(spacing: 6) {
                    Text(entry.heroName)
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(PetTheme.deep)
                    Text("Lv.\(entry.hero.level)")
                        .font(.system(size: 9, weight: .bold))
                        .padding(.horizontal, 5)
                        .padding(.vertical, 1.5)
                        .background(Capsule().fill(.white.opacity(0.7)))
                        .foregroundStyle(PetTheme.mid)
                    Spacer(minLength: 0)
                }

                WidgetStatBar(title: "饱食", value: entry.hero.fullness, tint: .orange)
                WidgetStatBar(title: "亲密", value: entry.hero.affectionBarValue, tint: .pink,
                              total: entry.hero.affectionBarTotal)

                HStack(spacing: 6) {
                    Link(destination: PetDeepLink.feed) {
                        SmallCapsuleLabel(title: "投喂", icon: "fork.knife")
                    }
                    Link(destination: PetDeepLink.pat) {
                        SmallCapsuleLabel(title: "摸摸", icon: "hand.raised.fill")
                    }
                }
                .padding(.top, 2)
            }
        }
    }
}

private struct SmallCapsuleLabel: View {
    let title: String
    let icon: String

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: icon).font(.system(size: 9, weight: .semibold))
            Text(title).font(.system(size: 10, weight: .medium))
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(Capsule().fill(.white.opacity(0.8)))
        .foregroundStyle(PetTheme.deep.opacity(0.85))
    }
}

private struct WidgetStatBar: View {
    let title: String
    let value: Int
    let tint: Color
    var total: Int = 100

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 4) {
                Text(title)
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
                Spacer(minLength: 0)
                Text("\(value)")
                    .font(.system(size: 9, weight: .medium).monospacedDigit())
                    .foregroundStyle(PetTheme.deep.opacity(0.7))
            }
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(PetTheme.deep.opacity(0.08))
                    Capsule()
                        .fill(tint.opacity(0.75))
                        .frame(width: max(6, geo.size.width * CGFloat(max(0, min(total, value))) / CGFloat(max(1, total))))
                }
            }
            .frame(height: 5)
        }
    }
}

#Preview(as: .systemSmall) {
    PetHomeWidget()
} timeline: {
    PetEntry(date: .now, state: .initial)
}

#Preview(as: .systemMedium) {
    PetHomeWidget()
} timeline: {
    PetEntry(date: .now, state: .initial)
}
