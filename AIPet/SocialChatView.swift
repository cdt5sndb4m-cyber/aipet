import SwiftUI
import Combine

/// 偷看她们俩当时到底聊了什么。这里不给输入框：用户不在这个聊天里。
struct SocialChatPage: View {
    let event: SocialEvent
    let onBack: () -> Void

    @State private var petState = PetStore.load()
    @State private var now = Date()

    private var lines: [SocialChatLine] {
        SocialChatScript.conversation(for: event)
    }

    var body: some View {
        VStack(spacing: 0) {
            statusBar
            header

            ScrollView(showsIndicators: false) {
                LazyVStack(spacing: 7) {
                    datePill
                    relationPill

                    ForEach(lines) { line in
                        bubble(line)
                    }

                    HStack(spacing: 5) {
                        Image(systemName: "eye.slash")
                        Text("这是她们的聊天，你只是路过")
                    }
                    .font(.system(size: 8))
                    .foregroundStyle(PetTheme.deep.opacity(0.35))
                    .padding(.top, 12)
                }
                .padding(.horizontal, 12)
                .padding(.top, 6)
                .padding(.bottom, 18)
            }

            bottomBar
        }
        .background(Color(red: 0.955, green: 0.945, blue: 0.935))
        .onReceive(Timer.publish(every: 30, on: .main, in: .common).autoconnect()) { date in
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
        HStack(spacing: 8) {
            Button(action: onBack) {
                Image(systemName: "chevron.left")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundStyle(PetTheme.mid)
                    .frame(width: 30, height: 30)
                    .background(Circle().fill(.white.opacity(0.9)))
            }
            .buttonStyle(.plain)

            HStack(spacing: -8) {
                ForEach(event.participantIDs.prefix(3), id: \.self) { participant in
                    avatar(participant, size: 30)
                }
            }

            VStack(alignment: .leading, spacing: 1) {
                Text(event.participantIDs.map { name($0) }.joined(separator: " × "))
                    .font(.system(size: 13, weight: .bold, design: .rounded))
                    .foregroundStyle(PetTheme.deep)
                    .lineLimit(1)
                    .minimumScaleFactor(0.72)
                Text("\(bondLabel(bondScore)) · \(event.kind.title)")
                    .font(.system(size: 8))
                    .foregroundStyle(PetTheme.deep.opacity(0.42))
            }

            Spacer(minLength: 0)

            Image(systemName: "lock.fill")
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.25))
        }
        .padding(.horizontal, 14)
        .padding(.top, 3)
        .padding(.bottom, 8)
    }

    private var datePill: some View {
        Text(dateLabel(event.date))
            .font(.system(size: 7.5, weight: .medium))
            .foregroundStyle(PetTheme.deep.opacity(0.38))
            .padding(.horizontal, 9)
            .padding(.vertical, 3)
            .background(Capsule().fill(.white.opacity(0.7)))
            .frame(maxWidth: .infinity)
            .padding(.bottom, 1)
    }

    private var relationPill: some View {
        HStack(spacing: 4) {
            Image(systemName: "heart.fill")
                .font(.system(size: 6.5))
            Text("亲密度 \(Int(bondScore))")
            Text("·")
            Text(bondLabel(bondScore))
        }
        .font(.system(size: 7.5, weight: .medium))
        .foregroundStyle(PetTheme.mid.opacity(0.85))
        .padding(.horizontal, 9)
        .padding(.vertical, 4)
        .background(Capsule().fill(PetTheme.mid.opacity(0.08)))
        .frame(maxWidth: .infinity)
        .padding(.bottom, 3)
    }

    private func bubble(_ line: SocialChatLine) -> some View {
        let isPoster = line.speakerID == event.posterID
        return HStack(alignment: .bottom, spacing: 5) {
            if !isPoster {
                avatar(line.speakerID, size: 18)
            } else {
                Spacer(minLength: 38)
            }

            VStack(alignment: isPoster ? .trailing : .leading, spacing: 2) {
                Text(line.text)
                    .font(.system(size: 10.5))
                    .lineSpacing(2)
                    .foregroundStyle(isPoster ? .white.opacity(0.96) : PetTheme.deep.opacity(0.88))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 7)
                    .background(
                        RoundedRectangle(cornerRadius: 11, style: .continuous)
                            .fill(isPoster ? accent : .white.opacity(0.94))
                    )
                    .shadow(color: .black.opacity(isPoster ? 0 : 0.03), radius: 3, y: 1)

                if line.isRead {
                    Text("已读 · \(timeLabel(line.date))")
                        .font(.system(size: 6.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.28))
                }
            }

            if isPoster {
                avatar(event.posterID, size: 18)
            } else {
                Spacer(minLength: 38)
            }
        }
    }

    private var bottomBar: some View {
        HStack(spacing: 6) {
            Image(systemName: "lock.fill")
                .font(.system(size: 8))
            Text("她们的聊天 · 你不在这个聊天里")
                .font(.system(size: 8.5, weight: .medium))
            Spacer()
            Button(action: onBack) {
                Text("回到动态")
                    .font(.system(size: 8.5, weight: .semibold))
                    .foregroundStyle(PetTheme.mid)
            }
            .buttonStyle(.plain)
        }
        .foregroundStyle(PetTheme.deep.opacity(0.38))
        .padding(.horizontal, 14)
        .padding(.vertical, 9)
        .background(.white.opacity(0.82))
    }

    private func avatar(_ id: String, size: CGFloat) -> some View {
        Group {
            if let profile = CharacterCatalog.profile(id) {
                Image(profile.asset(for: .happy))
                    .resizable()
                    .scaledToFit()
                    .padding(1.5)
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

    private var bondScore: Double {
        CharacterBondStore.shared.score(event.posterID, event.partnerID)
    }

    private func bondLabel(_ score: Double) -> String {
        switch score {
        case 90...: return "形影不离"
        case 80..<90: return "很要好"
        case 70..<80: return "常一起出门"
        default: return "聊得来"
        }
    }

    private var accent: Color {
        switch event.kind {
        case .walk: return Color(red: 0.28, green: 0.58, blue: 0.52)
        case .snack: return Color(red: 0.86, green: 0.52, blue: 0.24)
        case .shopping: return Color(red: 0.72, green: 0.42, blue: 0.66)
        case .coffee: return Color(red: 0.58, green: 0.40, blue: 0.28)
        case .cooking: return Color(red: 0.78, green: 0.50, blue: 0.28)
        case .game: return Color(red: 0.35, green: 0.40, blue: 0.72)
        case .chat: return Color(red: 0.24, green: 0.56, blue: 0.60)
        case .help: return Color(red: 0.45, green: 0.48, blue: 0.54)
        case .sea: return Color(red: 0.20, green: 0.48, blue: 0.72)
        }
    }

    private func dateLabel(_ date: Date) -> String {
        let calendar = Calendar.current
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "zh_CN")
        if calendar.isDateInToday(date) {
            formatter.dateFormat = "今天 HH:mm"
        } else if calendar.isDateInYesterday(date) {
            formatter.dateFormat = "昨天 HH:mm"
        } else {
            formatter.dateFormat = "M月d日 HH:mm"
        }
        return formatter.string(from: date)
    }

    private func timeLabel(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "zh_CN")
        formatter.dateFormat = "HH:mm"
        return formatter.string(from: date)
    }
}
