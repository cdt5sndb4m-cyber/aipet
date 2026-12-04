import SwiftUI
import Combine

/// 汐信里的“动态”：她们之间去了哪、聊了什么、谁在评论区接话。
struct SocialFeedView: View {
    let onClose: () -> Void

    @ObservedObject private var feed = SocialFeedStore.shared
    @State private var petState = PetStore.load()
    @State private var now = Date()

    private var lineup: [String] {
        CharacterCatalog.all.filter { !$0.locked }.map(\.id)
    }

    var body: some View {
        VStack(spacing: 0) {
            statusBar
            header

            ScrollView(showsIndicators: false) {
                LazyVStack(alignment: .leading, spacing: 10) {
                    relationStrip

                    if feed.events.isEmpty {
                        emptyState
                    } else {
                        ForEach(feed.events) { event in
                            eventCard(event)
                        }
                    }
                }
                .padding(.horizontal, 14)
                .padding(.bottom, 24)
            }
        }
        .background(Color(red: 0.968, green: 0.955, blue: 0.945))
        .onReceive(Timer.publish(every: 60, on: .main, in: .common).autoconnect()) { date in
            now = date
        }
    }

    private var statusBar: some View {
        HStack {
            Text(now, format: .dateTime.hour().minute())
                .font(.system(size: 9, weight: .semibold))
            Spacer()
            HStack(spacing: 4) {
                Image(systemName: "cellularbars")
                Image(systemName: "wifi")
                Image(systemName: "battery.100")
            }
            .font(.system(size: 8, weight: .semibold))
        }
        .foregroundStyle(PetTheme.deep.opacity(0.75))
        .padding(.horizontal, 18)
        .padding(.top, 7)
        .padding(.bottom, 4)
    }

    private var header: some View {
        HStack(spacing: 9) {
            Button(action: onClose) {
                Image(systemName: "chevron.left")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundStyle(PetTheme.mid)
                    .frame(width: 30, height: 30)
                    .background(Circle().fill(.white.opacity(0.9)))
            }
            .buttonStyle(.plain)

            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .firstTextBaseline, spacing: 5) {
                    Text("动态")
                        .font(.system(size: 23, weight: .bold, design: .rounded))
                        .foregroundStyle(PetTheme.deep)
                    Text("MOMENTS")
                        .font(.system(size: 6.5, weight: .black))
                        .tracking(1.2)
                        .foregroundStyle(Color(red: 0.22, green: 0.62, blue: 0.62))
                }
                Text("栖澜市 · 她们在不同镇街过日子")
                    .font(.system(size: 8))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
            }

            Spacer()

            Text("\(feed.events.count)")
                .font(.system(size: 9, weight: .bold, design: .rounded))
                .foregroundStyle(PetTheme.mid)
                .padding(.horizontal, 7)
                .padding(.vertical, 4)
                .background(Capsule().fill(PetTheme.mid.opacity(0.1)))
        }
        .padding(.horizontal, 14)
        .padding(.top, 4)
        .padding(.bottom, 8)
    }

    @ViewBuilder
    private var relationStrip: some View {
        let pairs = CharacterBondStore.shared.topPairs(limit: 3)
        if !pairs.isEmpty {
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 4) {
                    Text("最近走得近")
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.7))
                    Text("关系越好，越常一起出门")
                        .font(.system(size: 7.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.35))
                }

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 7) {
                        ForEach(pairs) { pair in
                            bondCard(pair)
                        }
                    }
                }
            }
            .padding(.bottom, 2)
        }
    }

    private func bondCard(_ pair: BondPair) -> some View {
        HStack(spacing: 5) {
            HStack(spacing: -7) {
                avatar(pair.a, size: 24)
                avatar(pair.b, size: 24)
            }

            VStack(alignment: .leading, spacing: 1) {
                Text("\(name(pair.a)) & \(name(pair.b))")
                    .font(.system(size: 8.5, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.8))
                    .lineLimit(1)
                Text(bondLabel(pair.score))
                    .font(.system(size: 7))
                    .foregroundStyle(PetTheme.mid.opacity(0.9))
            }
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 7)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(.white.opacity(0.86))
        )
    }

    private func eventCard(_ event: SocialEvent) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 7) {
                avatar(event.posterID, size: 32)

                VStack(alignment: .leading, spacing: 1) {
                    Text(name(event.posterID))
                        .font(.system(size: 11.5, weight: .semibold))
                        .foregroundStyle(PetTheme.deep)
                    Text("\(timeLabel(event.date)) · \(event.townName ?? "海湾小镇") · \(event.place)")
                        .font(.system(size: 7.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.4))
                }

                Spacer(minLength: 0)

                Text(event.kind.emoji)
                    .font(.system(size: 15))
            }

            ZStack(alignment: .bottomLeading) {
                RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: cardColors(for: event.kind),
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )

                HStack(spacing: 9) {
                    Text(event.kind.emoji)
                        .font(.system(size: 33))
                    VStack(alignment: .leading, spacing: 2) {
                        Text(event.kind.title)
                            .font(.system(size: 12, weight: .bold, design: .rounded))
                            .foregroundStyle(.white.opacity(0.95))
                        Text("和 \(name(event.partnerID))")
                            .font(.system(size: 8.5, weight: .medium))
                            .foregroundStyle(.white.opacity(0.7))
                    }
                    Spacer()
                }
                .padding(.horizontal, 13)
                .padding(.bottom, 11)
            }
            .frame(height: 76)

            Text(event.text)
                .font(.system(size: 11.5))
                .lineSpacing(3)
                .foregroundStyle(PetTheme.deep.opacity(0.88))

            HStack(spacing: 4) {
                Image(systemName: "heart.fill")
                    .font(.system(size: 7))
                    .foregroundStyle(Color(red: 0.85, green: 0.35, blue: 0.40))
                Text(likeNames(event.likes))
                    .font(.system(size: 8))
                    .foregroundStyle(PetTheme.deep.opacity(0.48))
                    .lineLimit(1)
            }

            if !event.comments.isEmpty {
                VStack(alignment: .leading, spacing: 5) {
                    ForEach(event.comments) { comment in
                        HStack(alignment: .top, spacing: 5) {
                            avatar(comment.authorID, size: 17)
                            Text("\(name(comment.authorID))：\(comment.text)")
                                .font(.system(size: 9))
                                .lineSpacing(1.5)
                                .foregroundStyle(PetTheme.deep.opacity(0.72))
                        }
                    }
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 6)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(
                    RoundedRectangle(cornerRadius: 9, style: .continuous)
                        .fill(Color.black.opacity(0.035))
                )
            }
        }
        .padding(11)
        .background(
            RoundedRectangle(cornerRadius: 17, style: .continuous)
                .fill(.white.opacity(0.9))
                .shadow(color: .black.opacity(0.035), radius: 8, y: 4)
        )
    }

    private var emptyState: some View {
        VStack(spacing: 6) {
            Text("🌙")
                .font(.system(size: 28))
            Text("这个点大家都回去了")
                .font(.system(size: 11, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.6))
            Text("等她们醒着，动态里就会热闹起来。")
                .font(.system(size: 8.5))
                .foregroundStyle(PetTheme.deep.opacity(0.4))
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 36)
    }

    private func avatar(_ id: String, size: CGFloat) -> some View {
        Group {
            if let profile = CharacterCatalog.profile(id) {
                Image(profile.asset(for: .happy))
                    .resizable()
                    .scaledToFit()
                    .padding(2)
                    .background(Circle().fill(.white))
                    .clipShape(Circle())
            } else {
                Circle().fill(PetTheme.mid.opacity(0.2))
            }
        }
        .frame(width: size, height: size)
    }

    private func name(_ id: String) -> String {
        petState.name(of: id)
    }

    private func likeNames(_ ids: [String]) -> String {
        let names = ids.filter { lineup.contains($0) }.map { name($0) }
        guard !names.isEmpty else { return "有人觉得很赞" }
        return names.joined(separator: "、") + " 觉得很赞"
    }

    private func bondLabel(_ score: Double) -> String {
        switch score {
        case 90...: return "形影不离"
        case 80..<90: return "很要好"
        case 70..<80: return "常一起出门"
        default: return "聊得来"
        }
    }

    private func timeLabel(_ date: Date) -> String {
        let delta = max(0, now.timeIntervalSince(date))
        if delta < 60 { return "刚刚" }
        if delta < 3_600 { return "\(max(1, Int(delta / 60))) 分钟前" }
        if delta < 86_400 { return "\(max(1, Int(delta / 3_600))) 小时前" }
        if delta < 172_800 { return "昨天" }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "zh_CN")
        formatter.dateFormat = "M月d日"
        return formatter.string(from: date)
    }

    private func cardColors(for kind: SocialEventKind) -> [Color] {
        switch kind {
        case .walk:
            return [Color(red: 0.28, green: 0.58, blue: 0.52), Color(red: 0.16, green: 0.38, blue: 0.42)]
        case .snack:
            return [Color(red: 0.86, green: 0.52, blue: 0.24), Color(red: 0.72, green: 0.30, blue: 0.22)]
        case .shopping:
            return [Color(red: 0.72, green: 0.42, blue: 0.66), Color(red: 0.42, green: 0.28, blue: 0.58)]
        case .coffee:
            return [Color(red: 0.58, green: 0.40, blue: 0.28), Color(red: 0.34, green: 0.24, blue: 0.20)]
        case .cooking:
            return [Color(red: 0.78, green: 0.50, blue: 0.28), Color(red: 0.52, green: 0.26, blue: 0.20)]
        case .game:
            return [Color(red: 0.35, green: 0.40, blue: 0.72), Color(red: 0.20, green: 0.22, blue: 0.46)]
        case .chat:
            return [Color(red: 0.24, green: 0.56, blue: 0.60), Color(red: 0.16, green: 0.34, blue: 0.42)]
        case .help:
            return [Color(red: 0.45, green: 0.48, blue: 0.54), Color(red: 0.22, green: 0.24, blue: 0.30)]
        case .sea:
            return [Color(red: 0.20, green: 0.48, blue: 0.72), Color(red: 0.10, green: 0.24, blue: 0.46)]
        }
    }
}
