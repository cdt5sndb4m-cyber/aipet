import SwiftUI
import Combine

private struct FriendBond: Identifiable {
    let id: String
    let score: Double
}

/// 关系网：不是“一人只有一个闺蜜”，每个人都可以同时和好几个人很要好。
struct BondWebView: View {
    let onClose: () -> Void
    let onOpenEvent: (SocialEvent) -> Void

    @State private var petState = PetStore.load()
    @State private var now = Date()

    private var cast: [String] {
        CharacterCatalog.all.filter { !$0.locked }.map(\.id)
    }

    var body: some View {
        VStack(spacing: 0) {
            statusBar
            header

            ScrollView(showsIndicators: false) {
                LazyVStack(alignment: .leading, spacing: 9) {
                    introCard

                    if !activeEvents.isEmpty {
                        activeStrip
                    }

                    ForEach(cast, id: \.self) { id in
                        characterCard(id)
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

            VStack(alignment: .leading, spacing: 1) {
                HStack(alignment: .firstTextBaseline, spacing: 5) {
                    Text("关系网")
                        .font(.system(size: 23, weight: .bold, design: .rounded))
                        .foregroundStyle(PetTheme.deep)
                    Text("BONDS")
                        .font(.system(size: 6.5, weight: .black))
                        .tracking(1.2)
                        .foregroundStyle(Color(red: 0.22, green: 0.62, blue: 0.62))
                }
                Text("每个人都可以同时和好几个人很要好")
                    .font(.system(size: 8))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))
            }

            Spacer(minLength: 0)

            Text("\(cast.count) 人")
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

    private var introCard: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("不是两个人绑在一起")
                .font(.system(size: 10.5, weight: .bold, design: .rounded))
                .foregroundStyle(PetTheme.deep.opacity(0.78))
            Text("小豆可以同时和小双、小千、小月都很好；小鲸也有自己的圈子。关系越好，越常一起出门、分享日常。")
                .font(.system(size: 8.5))
                .lineSpacing(2)
                .foregroundStyle(PetTheme.deep.opacity(0.5))
        }
        .padding(10)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 13, style: .continuous)
                .fill(.white.opacity(0.72))
        )
    }

    private var activeEvents: [SocialEvent] {
        SocialFeedStore.shared.events.filter { event in
            let age = now.timeIntervalSince(event.date)
            return age >= 0 && age < 3_600
        }
        .prefix(3)
        .map { $0 }
    }

    private var activeStrip: some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 4) {
                Text("此刻在外面")
                    .font(.system(size: 9.5, weight: .bold))
                    .foregroundStyle(PetTheme.deep.opacity(0.62))
                Text("刚刚还在镇街上")
                    .font(.system(size: 7))
                    .foregroundStyle(PetTheme.deep.opacity(0.32))
            }

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 6) {
                    ForEach(activeEvents) { event in
                        Button {
                            onOpenEvent(event)
                        } label: {
                            HStack(spacing: 5) {
                                Text(event.kind.emoji)
                                    .font(.system(size: 15))
                                VStack(alignment: .leading, spacing: 0) {
                                    Text(event.participantIDs.map { name($0) }.joined(separator: " × "))
                                        .font(.system(size: 8, weight: .semibold))
                                        .foregroundStyle(PetTheme.deep.opacity(0.72))
                                    Text(event.place)
                                        .font(.system(size: 6.5))
                                        .foregroundStyle(PetTheme.deep.opacity(0.38))
                                }
                            }
                            .padding(.horizontal, 8)
                            .padding(.vertical, 6)
                            .background(
                                RoundedRectangle(cornerRadius: 10, style: .continuous)
                                    .fill(.white.opacity(0.82))
                            )
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .padding(.bottom, 1)
    }

    private func characterCard(_ id: String) -> some View {
        let friends = CharacterBondStore.shared.closeFriends(of: id, minScore: 55)
            .map { FriendBond(id: $0.id, score: $0.score) }
        return VStack(alignment: .leading, spacing: 7) {
            HStack(spacing: 7) {
                avatar(id, size: 31)

                VStack(alignment: .leading, spacing: 1) {
                    Text(name(id))
                        .font(.system(size: 11.5, weight: .semibold))
                        .foregroundStyle(PetTheme.deep)
                    Text(friendSummary(friends))
                        .font(.system(size: 7.5))
                        .foregroundStyle(PetTheme.deep.opacity(0.4))
                }

                Spacer(minLength: 0)

                Text("\(friends.count)")
                    .font(.system(size: 13, weight: .bold, design: .rounded))
                    .foregroundStyle(PetTheme.mid.opacity(0.8))
                Text("个很要好")
                    .font(.system(size: 7))
                    .foregroundStyle(PetTheme.deep.opacity(0.35))
            }

            if friends.isEmpty {
                Text("还在慢慢熟，暂时没有特别亲近的人。")
                    .font(.system(size: 8.5))
                    .foregroundStyle(PetTheme.deep.opacity(0.38))
            } else {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        ForEach(Array(friends.prefix(5)), id: \.id) { friend in
                            friendChip(friend, owner: id)
                        }
                    }
                }
            }
        }
        .padding(10)
        .background(
            RoundedRectangle(cornerRadius: 15, style: .continuous)
                .fill(.white.opacity(0.88))
                .shadow(color: .black.opacity(0.025), radius: 6, y: 3)
        )
    }

    private func friendChip(_ friend: FriendBond, owner: String) -> some View {
        let event = SocialFeedStore.shared.latestEvent(between: owner, friend.id)
        return Button {
            if let event {
                onOpenEvent(event)
            }
        } label: {
            HStack(spacing: 4) {
                avatar(friend.id, size: 18)
                VStack(alignment: .leading, spacing: 0) {
                    Text(name(friend.id))
                        .font(.system(size: 8, weight: .semibold))
                        .foregroundStyle(PetTheme.deep.opacity(0.75))
                    Text("\(Int(friend.score)) · \(bondLabel(friend.score))")
                        .font(.system(size: 6.5))
                        .foregroundStyle(PetTheme.mid.opacity(0.8))
                }
                if event != nil {
                    Image(systemName: "chevron.right")
                        .font(.system(size: 5.5, weight: .bold))
                        .foregroundStyle(PetTheme.deep.opacity(0.22))
                }
            }
            .padding(.horizontal, 7)
            .padding(.vertical, 5)
            .background(
                RoundedRectangle(cornerRadius: 9, style: .continuous)
                    .fill(Color.black.opacity(0.035))
            )
        }
        .buttonStyle(.plain)
        .disabled(event == nil)
    }

    private func friendSummary(_ friends: [FriendBond]) -> String {
        guard !friends.isEmpty else { return "还没遇到特别合拍的人" }
        let average = friends.reduce(0) { $0 + $1.score } / Double(friends.count)
        return "平均亲密度 \(Int(average)) · 最亲近的是 \(name(friends[0].id))"
    }

    private func bondLabel(_ score: Double) -> String {
        switch score {
        case 90...: return "形影不离"
        case 80..<90: return "很要好"
        case 70..<80: return "常一起出门"
        default: return "聊得来"
        }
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
}
