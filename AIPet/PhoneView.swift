import SwiftUI
import UIKit

/// 手机：聊天、群聊、好友都装在里面，像平时用手机一样。
struct PhoneView: View {
    @Environment(\.dismiss) private var dismiss
    @ObservedObject private var config = LLMConfigStore.shared
    @ObservedObject private var chats = ChatStore.shared
    @ObservedObject private var groups = GroupChatStore.shared
    @State private var petState = PetStore.load()

    private enum Screen {
        case home
        case chats
        case friends
    }

    @State private var screen: Screen = .home
    @State private var chatWith: String?
    @State private var showGroup = false
    @State private var showModelSettings = false

    private var cast: [CharacterProfile] {
        CharacterCatalog.all.filter { !$0.locked }
    }

    var body: some View {
        ZStack(alignment: .topTrailing) {
            Color(red: 0.05, green: 0.06, blue: 0.09)
                .ignoresSafeArea()

            GeometryReader { geo in
                let width = min(geo.size.width - 24, (geo.size.height - 40) * 0.47)
                phone(width: width)
                    .frame(width: width, height: width * 2.06)
                    .position(x: geo.size.width / 2, y: geo.size.height / 2)
            }

            Button {
                dismiss()
            } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(.white.opacity(0.85))
                    .padding(9)
                    .background(Circle().fill(.white.opacity(0.14)))
            }
            .padding(.trailing, 18)
            .padding(.top, 6)
        }
        .fullScreenCover(isPresented: Binding(
            get: { chatWith != nil },
            set: { if !$0 { chatWith = nil } }
        )) {
            if let id = chatWith {
                ChatView(characterID: id)
            }
        }
        .fullScreenCover(isPresented: $showGroup) {
            GroupChatView()
        }
        .sheet(isPresented: $showModelSettings) {
            ModelSettingsView()
        }
    }

    // MARK: - 机身

    private func phone(width: CGFloat) -> some View {
        ZStack {
            RoundedRectangle(cornerRadius: width * 0.14, style: .continuous)
                .fill(Color(red: 0.09, green: 0.10, blue: 0.13))
                .overlay(
                    RoundedRectangle(cornerRadius: width * 0.14, style: .continuous)
                        .stroke(.white.opacity(0.12), lineWidth: 1)
                )

            screenContent
                .clipShape(RoundedRectangle(cornerRadius: width * 0.115, style: .continuous))
                .padding(width * 0.022)

            Capsule()
                .fill(.black)
                .frame(width: width * 0.29, height: width * 0.062)
                .offset(y: -width * 2.06 / 2 + width * 0.085)
        }
    }

    @ViewBuilder
    private var screenContent: some View {
        ZStack {
            LinearGradient(
                colors: [
                    Color(red: 0.99, green: 0.95, blue: 0.96),
                    Color(red: 0.90, green: 0.93, blue: 0.99)
                ],
                startPoint: .top,
                endPoint: .bottom
            )

            switch screen {
            case .home:
                homeScreen
            case .chats:
                chatScreen
            case .friends:
                friendScreen
            }
        }
    }

    // MARK: - 主屏

    private var homeScreen: some View {
        VStack(spacing: 0) {
            statusBar

            HStack(spacing: 16) {
                phoneApp("聊天", icon: "bubble.left.fill", color: PetTheme.mid) {
                    screen = .chats
                }
                phoneApp("群聊", icon: "person.3.fill", color: Color(red: 0.36, green: 0.72, blue: 0.53)) {
                    showGroup = true
                }
                phoneApp("好友", icon: "heart.fill", color: Color(red: 0.95, green: 0.45, blue: 0.55)) {
                    screen = .friends
                }
                phoneApp("设置", icon: "gearshape.fill", color: Color(red: 0.55, green: 0.56, blue: 0.60)) {
                    showModelSettings = true
                }
            }
            .padding(.top, 34)

            Spacer()

            VStack(spacing: 6) {
                Text(greeting)
                    .font(.system(size: 11))
                    .foregroundStyle(PetTheme.deep.opacity(0.55))
                Text("今天也在这里")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.8))
            }

            Spacer()

            Text("上滑回到房间")
                .font(.system(size: 8))
                .foregroundStyle(PetTheme.deep.opacity(0.25))
                .padding(.bottom, 12)
        }
    }

    private var greeting: String {
        let hour = Calendar.current.component(.hour, from: .now)
        if hour < 6 { return "凌晨了" }
        if hour < 11 { return "早上好" }
        if hour < 14 { return "中午好" }
        if hour < 18 { return "下午好" }
        return "晚上好"
    }

    private func phoneApp(_ title: String, icon: String, color: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 5) {
                RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .fill(color)
                    .frame(width: 44, height: 44)
                    .overlay(
                        Image(systemName: icon)
                            .font(.system(size: 19, weight: .semibold))
                            .foregroundStyle(.white)
                    )
                Text(title)
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.7))
            }
        }
        .buttonStyle(.plain)
    }

    // MARK: - 状态栏 / 导航条

    private var statusBar: some View {
        TimelineView(.periodic(from: .now, by: 30)) { context in
            HStack {
                Text(context.date, format: .dateTime.hour().minute())
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(PetTheme.deep.opacity(0.8))
                Spacer()
                HStack(spacing: 5) {
                    Image(systemName: "cellularbars")
                    Image(systemName: "wifi")
                    Image(systemName: "battery.75")
                }
                .font(.system(size: 9))
                .foregroundStyle(PetTheme.deep.opacity(0.65))
            }
            .padding(.horizontal, 18)
            .padding(.top, 11)
        }
    }

    private func navBar(_ title: String, back: @escaping () -> Void) -> some View {
        HStack(spacing: 8) {
            Button(action: back) {
                Image(systemName: "chevron.left")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(PetTheme.mid)
            }
            .buttonStyle(.plain)

            Text(title)
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(PetTheme.deep)

            Spacer()
        }
        .padding(.horizontal, 16)
        .padding(.top, 12)
        .padding(.bottom, 8)
    }

    // MARK: - 聊天列表

    private var chatScreen: some View {
        VStack(spacing: 0) {
            statusBar
            navBar("聊天", back: { screen = .home })

            ScrollView {
                VStack(spacing: 3) {
                    groupRow

                    ForEach(cast) { profile in
                        chatRow(profile)
                    }
                }
                .padding(.horizontal, 10)
                .padding(.bottom, 12)
            }
        }
    }

    private var groupRow: some View {
        Button {
            showGroup = true
        } label: {
            HStack(spacing: 9) {
                ZStack {
                    Circle()
                        .fill(Color(red: 0.36, green: 0.72, blue: 0.53))
                        .frame(width: 36, height: 36)
                    Image(systemName: "person.3.fill")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(.white)
                }

                VStack(alignment: .leading, spacing: 2) {
                    Text("群聊")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(PetTheme.deep)
                    Text(groupPreview)
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                        .lineLimit(1)
                }

                Spacer(minLength: 0)
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 8)
            .background(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(.white.opacity(0.78))
            )
        }
        .buttonStyle(.plain)
    }

    private var groupPreview: String {
        guard let last = groups.messages.last else { return "还没人说话" }
        let who = last.isUser ? "你" : petState.name(of: last.speakerID ?? "")
        return "\(who)：\(last.text)"
    }

    private func chatRow(_ profile: CharacterProfile) -> some View {
        Button {
            chatWith = profile.id
        } label: {
            HStack(spacing: 9) {
                Image(profile.asset(for: .happy))
                    .resizable()
                    .scaledToFit()
                    .frame(width: 36, height: 36)
                    .background(Circle().fill(.white.opacity(0.85)))
                    .clipShape(Circle())

                VStack(alignment: .leading, spacing: 2) {
                    Text(petState.name(of: profile.id))
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(PetTheme.deep)
                    Text(preview(for: profile.id))
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.45))
                        .lineLimit(1)
                }

                Spacer(minLength: 0)
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 8)
            .background(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(.white.opacity(0.7))
            )
        }
        .buttonStyle(.plain)
    }

    private func preview(for id: String) -> String {
        guard let last = chats.messages(for: id).last else { return "还没聊过" }
        return (last.isUser ? "你：" : "") + last.text
    }

    // MARK: - 好友

    private var friendScreen: some View {
        VStack(spacing: 0) {
            statusBar
            navBar("好友", back: { screen = .home })

            ScrollView {
                VStack(spacing: 8) {
                    ForEach(cast) { profile in
                        friendCard(profile)
                    }
                }
                .padding(.horizontal, 10)
                .padding(.bottom, 12)
            }
        }
    }

    private func friendCard(_ profile: CharacterProfile) -> some View {
        Button {
            chatWith = profile.id
        } label: {
            HStack(alignment: .top, spacing: 10) {
                Image(profile.asset(for: .happy))
                    .resizable()
                    .scaledToFit()
                    .frame(width: 44, height: 44)
                    .background(Circle().fill(.white.opacity(0.85)))
                    .clipShape(Circle())

                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 5) {
                        Text(petState.name(of: profile.id))
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(PetTheme.deep)
                        Text(profile.subtitle)
                            .font(.system(size: 9))
                            .foregroundStyle(PetTheme.deep.opacity(0.4))
                            .lineLimit(1)
                    }
                    Text(profile.line(for: .happy, owner: petState.ownerName))
                        .font(.system(size: 10))
                        .foregroundStyle(PetTheme.deep.opacity(0.55))
                        .lineLimit(2)
                }

                Spacer(minLength: 0)
            }
            .padding(10)
            .background(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(.white.opacity(0.7))
            )
        }
        .buttonStyle(.plain)
    }
}
