import SwiftUI
import UIKit

/// 群聊页：所有角色住在一个「客厅」里，用户说一句，会有人接。
struct GroupChatView: View {
    @Environment(\.dismiss) private var dismiss
    @StateObject private var vm = GroupChatViewModel()
    @ObservedObject private var config = LLMConfigStore.shared
    @State private var showSettings = false
    @State private var showClearConfirm = false

    private var rosterNames: String {
        vm.roster.compactMap { CharacterCatalog.profile($0)?.name }.joined(separator: " · ")
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                messageList
                if let error = vm.errorMessage {
                    errorBar(error)
                }
                inputBar
            }
            .background(PetTheme.background.ignoresSafeArea())
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { toolbarContent }
            .sheet(isPresented: $showSettings) {
                ModelSettingsView()
            }
            .confirmationDialog(
                "清空群聊记录？",
                isPresented: $showClearConfirm,
                titleVisibility: .visible
            ) {
                Button("清空", role: .destructive) { vm.clear() }
                Button("取消", role: .cancel) {}
            }
        }
    }

    // MARK: 顶栏

    @ToolbarContentBuilder
    private var toolbarContent: some ToolbarContent {
        ToolbarItem(placement: .topBarLeading) {
            Button { dismiss() } label: {
                Image(systemName: "chevron.left")
                    .font(.system(size: 15, weight: .semibold))
            }
        }

        ToolbarItem(placement: .principal) {
            VStack(spacing: 0) {
                Text("群聊")
                    .font(.subheadline.bold())
                    .foregroundStyle(PetTheme.deep)
                Text(rosterNames)
                    .font(.system(size: 9))
                    .foregroundStyle(PetTheme.deep.opacity(0.5))
                    .lineLimit(1)
            }
        }

        ToolbarItem(placement: .topBarTrailing) {
            Menu {
                Section {
                    Button { showSettings = true } label: {
                        Label("模型设置", systemImage: "gearshape")
                    }
                    Button(role: .destructive) { showClearConfirm = true } label: {
                        Label("清空群聊", systemImage: "trash")
                    }
                } header: {
                    Text(config.isReady ? "当前 \(config.settings.model)" : "还没配置模型")
                }
            } label: {
                Image(systemName: "ellipsis.circle")
                    .font(.system(size: 15, weight: .semibold))
            }
        }
    }

    // MARK: 消息

    private var messageList: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(spacing: 12) {
                    if vm.messages.isEmpty {
                        emptyState
                    }

                    ForEach(Array(vm.messages.enumerated()), id: \.element.id) { index, message in
                        if showsTime(at: index) {
                            timeDivider(message.date)
                        }
                        if message.isUser {
                            userBubble(message.text)
                                .id(message.id)
                        } else {
                            speakerBubble(message)
                                .id(message.id)
                        }
                    }

                    if let typing = vm.typingName {
                        typingRow(typing)
                            .id("typing")
                    }

                    Color.clear
                        .frame(height: 1)
                        .id("bottom")
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
            }
            .scrollDismissesKeyboard(.interactively)
            .onChange(of: vm.messages.count) { _, _ in scrollDown(proxy) }
            .onChange(of: vm.typingName) { _, _ in scrollDown(proxy) }
            .onAppear { scrollDown(proxy, animated: false) }
        }
    }

    private func scrollDown(_ proxy: ScrollViewProxy, animated: Bool = true) {
        if animated {
            withAnimation(.easeOut(duration: 0.18)) {
                proxy.scrollTo("bottom", anchor: .bottom)
            }
        } else {
            proxy.scrollTo("bottom", anchor: .bottom)
        }
    }

    private var emptyState: some View {
        VStack(spacing: 10) {
            Image(systemName: "person.3.fill")
                .font(.system(size: 30))
                .foregroundStyle(PetTheme.mid.opacity(0.35))
            Text("群里还没人说话")
                .font(.subheadline.weight(.medium))
                .foregroundStyle(PetTheme.deep.opacity(0.7))
            Text("她们各自在家，这个群是临时凑的。")
                .font(.system(size: 12))
                .foregroundStyle(PetTheme.deep.opacity(0.45))
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 46)
    }

    private func userBubble(_ text: String) -> some View {
        HStack(alignment: .bottom, spacing: 6) {
            Spacer(minLength: 46)
            Text(text)
                .font(.system(size: 15))
                .lineSpacing(2)
                .foregroundStyle(.white)
                .padding(.horizontal, 13)
                .padding(.vertical, 9)
                .background(
                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .fill(PetTheme.mid)
                )
                .textSelection(.enabled)
                .contextMenu {
                    Button {
                        UIPasteboard.general.string = text
                    } label: {
                        Label("复制", systemImage: "doc.on.doc")
                    }
                }
        }
    }

    private func speakerBubble(_ message: GroupMessage) -> some View {
        let speakerID = message.speakerID ?? ""
        let profile = CharacterCatalog.profile(speakerID)

        return HStack(alignment: .top, spacing: 7) {
            if let profile {
                Image(profile.asset(for: .happy))
                    .resizable()
                    .scaledToFit()
                    .frame(width: 30, height: 30)
                    .background(Circle().fill(.white.opacity(0.85)))
                    .clipShape(Circle())
            }

            VStack(alignment: .leading, spacing: 3) {
                Text(vm.name(of: speakerID))
                    .font(.system(size: 10))
                    .foregroundStyle(PetTheme.deep.opacity(0.45))

                Text(message.text)
                    .font(.system(size: 15))
                    .lineSpacing(2)
                    .foregroundStyle(PetTheme.deep.opacity(0.92))
                    .padding(.horizontal, 13)
                    .padding(.vertical, 9)
                    .background(
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .fill(Color.white.opacity(0.92))
                    )
                    .textSelection(.enabled)
                    .contextMenu {
                        Button {
                            UIPasteboard.general.string = message.text
                        } label: {
                            Label("复制", systemImage: "doc.on.doc")
                        }
                    }
            }

            Spacer(minLength: 40)
        }
    }

    private func typingRow(_ name: String) -> some View {
        HStack(spacing: 6) {
            Text("\(name)正在输入…")
                .font(.system(size: 11))
                .foregroundStyle(PetTheme.deep.opacity(0.4))
            Spacer(minLength: 40)
        }
        .padding(.leading, 37)
    }

    private func timeDivider(_ date: Date) -> some View {
        Text(date, format: .dateTime.hour().minute())
            .font(.system(size: 10))
            .foregroundStyle(PetTheme.deep.opacity(0.35))
            .frame(maxWidth: .infinity)
            .padding(.vertical, 2)
    }

    private func showsTime(at index: Int) -> Bool {
        guard index > 0, index < vm.messages.count else { return true }
        let gap = vm.messages[index].date.timeIntervalSince(vm.messages[index - 1].date)
        return gap > 1800
    }

    private func errorBar(_ text: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: "exclamationmark.triangle.fill")
                .font(.system(size: 10))
            Text(text)
                .font(.system(size: 11))
                .lineLimit(2)
            Spacer(minLength: 0)
            Button {
                vm.errorMessage = nil
            } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 9, weight: .bold))
            }
            .buttonStyle(.plain)
        }
        .foregroundStyle(.red.opacity(0.85))
        .padding(.horizontal, 14)
        .padding(.vertical, 6)
        .background(.red.opacity(0.06))
    }

    // MARK: 输入

    private var inputBar: some View {
        HStack(alignment: .bottom, spacing: 8) {
            TextField("在客厅说点什么…", text: $vm.draft, axis: .vertical)
                .lineLimit(1...4)
                .font(.system(size: 15))
                .padding(.horizontal, 13)
                .padding(.vertical, 9)
                .background(
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .fill(Color.white.opacity(0.95))
                )

            Button {
                if vm.isBusy {
                    vm.stop()
                } else {
                    vm.send()
                }
            } label: {
                Image(systemName: vm.isBusy ? "stop.circle.fill" : "arrow.up.circle.fill")
                    .font(.system(size: 31))
                    .foregroundStyle(canSend || vm.isBusy ? PetTheme.mid : PetTheme.mid.opacity(0.28))
            }
            .buttonStyle(.plain)
            .disabled(!vm.isBusy && !canSend)
        }
        .padding(.horizontal, 14)
        .padding(.top, 8)
        .padding(.bottom, 8)
        .background(.ultraThinMaterial)
    }

    private var canSend: Bool {
        !vm.draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }
}
