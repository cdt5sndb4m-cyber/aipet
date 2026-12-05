import SwiftUI
import UIKit
import Combine

// MARK: - 聊天状态

final class ChatViewModel: ObservableObject {
    let characterID: String

    @Published var messages: [ChatMessage] = []
    @Published var draft: String = ""
    @Published var streamingText: String = ""
    @Published var isStreaming: Bool = false
    @Published var errorMessage: String?

    private var streamTask: Task<Void, Never>?
    private var runID = UUID()
    private let store = ChatStore.shared

    init(characterID: String) {
        self.characterID = characterID
        self.messages = ChatStore.shared.messages(for: characterID)
    }

    var profile: CharacterProfile? { CharacterCatalog.profile(characterID) }

    /// 聊天请求里也要带上她此刻在做什么；这个属性属于 ViewModel，不能借用 ChatView 的同名属性。
    private var currentMoment: CharacterMoment { CharacterDay.moment(for: characterID, at: Date()) }

    /// 她的固定闺蜜（小月 ↔ 小谱）。名字跟着用户的自定义走。
    private var bestie: (name: String, awake: Bool)? {
        guard let id = CharacterRhythmCatalog.nightCompanion(of: characterID) else { return nil }
        return (PetStore.load().name(of: id), CharacterDay.isAwake(id))
    }

    /// 睡着被吵醒时，不能只靠提示词求模型“说短点”。
    /// 这里再做一道兜底：最多两句，长句截断并留个省略号，避免她突然长篇大论。
    private func sleepyReply(_ text: String) -> String {
        let flat = text
            .replacingOccurrences(of: "\n", with: " ")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        guard !flat.isEmpty else { return flat }

        var result = ""
        var sentences = 0
        for ch in flat {
            result.append(ch)
            if "。！？!?…".contains(ch) {
                sentences += 1
                if sentences >= 2 { break }
            }
        }
        if result.isEmpty { result = flat }

        if result.count > 46 {
            let head = String(result.prefix(46))
            if let cut = head.lastIndex(where: { "。！？!?…".contains($0) }) {
                result = String(head[...cut])
            } else {
                result = head + "……"
            }
        }
        return result
    }

    func send(name: String, owner: String) {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        start(text: text, name: name, owner: owner, appendUser: true)
    }

    func retry(name: String, owner: String) {
        guard let lastUser = messages.last(where: { $0.isUser }) else { return }
        start(text: lastUser.text, name: name, owner: owner, appendUser: false)
    }

    func reload() {
        messages = store.messages(for: characterID)
    }

    /// 空聊天页不再只摆一张立绘，等半秒让她先开口。
    func greetIfNeeded(name: String, owner: String) {
        guard messages.isEmpty else { return }
        guard CharacterDay.isAwake(characterID) else { return }
        Task { [weak self] in
            try? await Task.sleep(nanoseconds: 1_200_000_000)
            guard let self else { return }
            await MainActor.run {
                guard self.messages.isEmpty else { return }
                let text = ChatLifeScript.opener(for: self.characterID, name: name, owner: owner, at: AppClock.now)
                self.store.append(ChatMessage(role: "assistant", text: text), for: self.characterID)
                self.messages = self.store.messages(for: self.characterID)
            }
        }
    }

    private func start(text: String, name: String, owner: String, appendUser: Bool) {
        guard !isStreaming else { return }
        guard LLMConfigStore.shared.isReady else {
            errorMessage = "还没配置模型，点右上角「模型设置」填一下"
            return
        }

        errorMessage = nil
        if appendUser {
            draft = ""
            let user = ChatMessage(role: "user", text: text)
            store.append(user, for: characterID)
            messages = store.messages(for: characterID)

            let bondCount = ChatBondStore.record()
            _ = PetStore.update { current in
                if bondCount <= ChatBondStore.dailyLimit {
                    current.apply(affection: 1, exp: 2, id: characterID)
                } else {
                    // 聊满今日心意后不再加数值，但每一句都算“理她”，刷新衰减计时。
                    current.touch(characterID)
                }
            }
        }

        streamingText = ""
        isStreaming = true
        let myRun = UUID()
        runID = myRun

        let moment = currentMoment
        let sleeping = !moment.isAwake
        let bondStage = PetStage.stage(for: PetStore.load().state(characterID).affection)

        var turns: [LLMTurn] = [
            LLMTurn(
                role: "system",
                content: PersonaCatalog.systemPrompt(
                    id: characterID,
                    name: name,
                    owner: owner,
                    activity: sleeping ? nil : "\(moment.title)，在\(moment.place)",
                    sleeping: sleeping,
                    companion: bestie?.name,
                    companionAwake: bestie?.awake ?? false,
                    stage: bondStage
                )
            )
        ]
        for message in messages.suffix(20) {
            turns.append(LLMTurn(role: message.role, content: message.text))
        }

        let settings = LLMConfigStore.shared.settings
        let key = LLMConfigStore.shared.apiKey

        streamTask = Task { [weak self] in
            guard let self else { return }
            // 先让“正在输入”停留一会儿，别像接口一按就弹答案。睡着被吵醒时反应更慢。
            let typingDelay = sleeping
                ? Double.random(in: 2.6...4.6)
                : Double.random(in: 0.8...1.7)
            try? await Task.sleep(nanoseconds: UInt64(typingDelay * 1_000_000_000))
            guard !Task.isCancelled else { return }
            do {
                var reply = ""
                for try await piece in LLMClient.shared.stream(turns: turns, settings: settings, apiKey: key) {
                    reply += piece
                    await MainActor.run {
                        guard self.runID == myRun else { return }
                        self.streamingText = reply
                    }
                }
                let trimmed = reply.trimmingCharacters(in: .whitespacesAndNewlines)
                if trimmed.isEmpty {
                    await MainActor.run {
                        guard self.runID == myRun else { return }
                        self.errorMessage = "模型没有返回内容"
                        self.finishStreaming()
                    }
                } else {
                    let finalText = sleeping ? self.sleepyReply(trimmed) : trimmed
                    let assistant = ChatMessage(role: "assistant", text: finalText)
                    await MainActor.run {
                        guard self.runID == myRun else { return }
                        self.store.append(assistant, for: self.characterID)
                        self.messages = self.store.messages(for: self.characterID)
                        self.finishStreaming()
                    }
                }
            } catch {
                await MainActor.run {
                    guard self.runID == myRun else { return }
                    self.errorMessage = (error as? LocalizedError)?.errorDescription
                        ?? error.localizedDescription
                    self.finishStreaming()
                }
            }
        }
    }

    func stop() {
        let partial = streamingText.trimmingCharacters(in: .whitespacesAndNewlines)
        runID = UUID()
        streamTask?.cancel()
        streamTask = nil
        isStreaming = false
        streamingText = ""
        if !partial.isEmpty {
            let assistant = ChatMessage(role: "assistant", text: partial)
            store.append(assistant, for: characterID)
            messages = store.messages(for: characterID)
        }
    }

    func clear() {
        store.clear(characterID)
        messages = []
    }

    func delete(_ id: UUID) {
        store.delete(id, for: characterID)
        messages = store.messages(for: characterID)
    }

    private func finishStreaming() {
        streamingText = ""
        isStreaming = false
        streamTask = nil
    }
}

// MARK: - 聊天页

struct ChatView: View {
    let characterID: String

    @Environment(\.dismiss) private var dismiss
    @StateObject private var vm: ChatViewModel
    @ObservedObject private var config = LLMConfigStore.shared
    @ObservedObject private var store = ChatStore.shared
    @State private var showSettings = false
    @State private var showClearConfirm = false
    @State private var showGroup = false
    @State private var petState = PetStore.load()
    @State private var bondCount = ChatBondStore.count()
    @State private var now = Date()
    /// 她本来睡着，被这条消息吵醒的时间点
    @State private var wokeAt: Date?

    init(characterID: String) {
        self.characterID = characterID
        _vm = StateObject(wrappedValue: ChatViewModel(characterID: characterID))
    }

    private var profile: CharacterProfile? { CharacterCatalog.profile(characterID) }
    private var heroName: String { petState.name(of: characterID) }
    private var ownerName: String { petState.ownerName }
    private var bondStage: PetStage { PetStage.stage(for: petState.state(characterID).affection) }
    private var weeklyChatTarget: Int {
        WeeklyQuestCatalog.all.first { $0.kind == .chat }?.target ?? 12
    }
    private var currentMoment: CharacterMoment { CharacterDay.moment(for: characterID, at: now) }
    private var isJustWoken: Bool {
        guard !currentMoment.isAwake, let wokeAt else { return false }
        return Date().timeIntervalSince(wokeAt) < 600
    }
    private var statusText: String {
        if vm.isStreaming { return "正在输入…" }
        if isJustWoken { return "被你吵醒了" }
        return currentMoment.title
    }
    private var statusDotColor: Color {
        if vm.isStreaming || isJustWoken { return PetTheme.mid }
        return currentMoment.isAwake ? Color(red: 0.32, green: 0.75, blue: 0.48) : Color.gray.opacity(0.55)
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
            .onAppear {
                ChatStore.shared.markRead(characterID)
                if config.isReady {
                    vm.greetIfNeeded(name: heroName, owner: ownerName)
                }
            }
            .onChange(of: vm.messages.count) { _, _ in
                ChatStore.shared.markRead(characterID)
                petState = PetStore.load()
                bondCount = ChatBondStore.count()
            }
            .onChange(of: store.sessions[characterID]?.count) { _, _ in
                vm.reload()
                ChatStore.shared.markRead(characterID)
            }
            .onReceive(Timer.publish(every: 60, on: .main, in: .common).autoconnect()) { date in
                now = date
            }
            .fullScreenCover(isPresented: $showGroup) {
                GroupChatView()
            }
            .confirmationDialog(
                "清空和\(heroName)的聊天记录？",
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
            HStack(spacing: 7) {
                if let profile {
                    Image(profile.asset(for: .happy))
                        .resizable()
                        .scaledToFit()
                        .frame(height: 24)
                }
                VStack(spacing: 0) {
                    Text(heroName)
                        .font(.subheadline.bold())
                        .foregroundStyle(PetTheme.deep)
                    HStack(spacing: 3) {
                        Circle()
                            .fill(statusDotColor)
                            .frame(width: 5, height: 5)
                        Text(statusText)
                            .font(.system(size: 9))
                            .foregroundStyle(PetTheme.deep.opacity(0.5))
                            .lineLimit(1)
                    }
                }
            }
        }

        ToolbarItem(placement: .topBarTrailing) {
            Menu {
                Section {
                    Button { showGroup = true } label: {
                        Label("群聊", systemImage: "person.3")
                    }
                    Button { showSettings = true } label: {
                        Label("模型设置", systemImage: "gearshape")
                    }
                    Button(role: .destructive) { showClearConfirm = true } label: {
                        Label("清空对话", systemImage: "trash")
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

    // MARK: 消息列表

    private var messageList: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(spacing: 10) {
                    if vm.messages.isEmpty && vm.streamingText.isEmpty {
                        emptyState
                            .padding(.top, 24)
                    }

                    ForEach(Array(vm.messages.enumerated()), id: \.element.id) { index, message in
                        if showsTime(at: index) {
                            timeDivider(message.date)
                        }
                        bubble(message)
                            .id(message.id)
                    }

                    if !vm.streamingText.isEmpty {
                        bubble(vm.streamingText, isUser: false)
                            .id("streaming")
                    } else if vm.isStreaming {
                        typingBubble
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
            .onChange(of: vm.streamingText) { _, _ in scrollDown(proxy) }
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
        VStack(spacing: 12) {
            if let profile {
                Image(profile.asset(for: .idle))
                    .resizable()
                    .scaledToFit()
                    .frame(height: 150)
            }

            Text("和\(heroName)说点什么吧")
                .font(.subheadline.weight(.medium))
                .foregroundStyle(PetTheme.deep.opacity(0.7))

            Text("\(bondStage.symbol) \(bondStage.title) · \(bondStage.caption)")
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(PetTheme.mid)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 24)

            Text(openingLine)
                .font(.system(size: 13))
                .foregroundStyle(PetTheme.deep.opacity(0.5))
                .multilineTextAlignment(.center)
                .padding(.horizontal, 28)

            if !config.isReady {
                Button { showSettings = true } label: {
                    Label("先设置模型", systemImage: "gearshape.fill")
                        .font(.system(size: 13, weight: .medium))
                        .padding(.horizontal, 15)
                        .padding(.vertical, 8)
                        .background(Capsule().fill(PetTheme.mid))
                        .foregroundStyle(.white)
                }
                .buttonStyle(.plain)
                .padding(.top, 4)
            }
        }
    }

    private var openingLine: String {
        if !currentMoment.isAwake {
            return "她好像睡着了。手机放在枕边，屏幕还亮着。发消息会把她吵醒。"
        }
        return "\(currentMoment.emoji) \(currentMoment.title)\n\(currentMoment.line)"
    }

    private func bubble(_ message: ChatMessage) -> some View {
        bubble(message.text, isUser: message.isUser, messageID: message.id)
    }

    private func bubble(_ text: String, isUser: Bool, messageID: UUID? = nil) -> some View {
        HStack(alignment: .bottom, spacing: 6) {
            if isUser { Spacer(minLength: 46) }

            if !isUser, let profile {
                Image(profile.asset(for: .happy))
                    .resizable()
                    .scaledToFit()
                    .frame(width: 26, height: 26)
                    .background(Circle().fill(.white.opacity(0.8)))
                    .clipShape(Circle())
            }

            Text(text)
                .font(.system(size: 15))
                .lineSpacing(2)
                .foregroundStyle(isUser ? .white : PetTheme.deep.opacity(0.92))
                .padding(.horizontal, 13)
                .padding(.vertical, 9)
                .background(
                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .fill(isUser ? PetTheme.mid : Color.white.opacity(0.92))
                )
                .textSelection(.enabled)
                .contextMenu {
                    Button {
                        UIPasteboard.general.string = text
                    } label: {
                        Label("复制", systemImage: "doc.on.doc")
                    }
                    if let messageID {
                        Button(role: .destructive) {
                            vm.delete(messageID)
                        } label: {
                            Label("删除", systemImage: "trash")
                        }
                    }
                }

            if !isUser { Spacer(minLength: 46) }
        }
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

    private var typingBubble: some View {
        HStack {
            TypingDots()
                .padding(.horizontal, 15)
                .padding(.vertical, 11)
                .background(
                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .fill(Color.white.opacity(0.92))
                )
            Spacer(minLength: 46)
        }
    }

    private func errorBar(_ text: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: "exclamationmark.triangle.fill")
                .font(.system(size: 10))
            Text(text)
                .font(.system(size: 11))
                .lineLimit(2)
            Spacer(minLength: 0)

            if vm.messages.contains(where: { $0.isUser }) {
                Button("重试") {
                    petState = PetStore.load()
                    vm.retry(name: heroName, owner: ownerName)
                }
                .font(.system(size: 11, weight: .semibold))
                .buttonStyle(.plain)
            }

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

    // MARK: 输入栏

    private var inputBar: some View {
        VStack(spacing: 0) {
            HStack(spacing: 5) {
                Text("\(bondStage.symbol) \(bondStage.title)")
                    .foregroundStyle(PetTheme.mid)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                Text("💗 心意 \(bondCount)/\(ChatBondStore.dailyLimit)")
                    .foregroundStyle(PetTheme.mid)
                    .monospacedDigit()
                Text("· 周 \(min(WeeklyQuestStore.progress(.chat), weeklyChatTarget))/\(weeklyChatTarget)")
                    .foregroundStyle(PetTheme.deep.opacity(0.42))
                    .monospacedDigit()
                Spacer(minLength: 4)
                if bondCount >= ChatBondStore.dailyLimit {
                    Text("明天继续")
                }
            }
            .font(.system(size: 8, weight: .medium))
            .foregroundStyle(PetTheme.deep.opacity(0.4))
            .padding(.horizontal, 16)
            .padding(.top, 6)

            HStack(alignment: .bottom, spacing: 8) {
                TextField(
                    currentMoment.isAwake ? "和\(heroName)说点什么…" : "她睡着了，发消息会吵醒她…",
                    text: $vm.draft,
                    axis: .vertical
                )
                    .lineLimit(1...4)
                    .font(.system(size: 15))
                    .padding(.horizontal, 13)
                    .padding(.vertical, 9)
                    .background(
                        RoundedRectangle(cornerRadius: 18, style: .continuous)
                            .fill(Color.white.opacity(0.95))
                    )

                Button {
                    if vm.isStreaming {
                        vm.stop()
                    } else {
                        send()
                    }
                } label: {
                    Image(systemName: vm.isStreaming ? "stop.circle.fill" : "arrow.up.circle.fill")
                        .font(.system(size: 31))
                        .foregroundStyle(canSend || vm.isStreaming ? PetTheme.mid : PetTheme.mid.opacity(0.28))
                }
                .buttonStyle(.plain)
                .disabled(!vm.isStreaming && !canSend)
            }
            .padding(.horizontal, 14)
            .padding(.top, 6)
            .padding(.bottom, 8)
        }
        .background(.ultraThinMaterial)
    }

    private var canSend: Bool {
        !vm.draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private func send() {
        petState = PetStore.load()
        // 她已经睡了，这条消息就是把她吵醒的那声提示音
        if config.isReady, !CharacterDay.isAwake(characterID) {
            wokeAt = Date()
        }
        vm.send(name: heroName, owner: ownerName)
    }
}

/// 三个点轮流亮，代替一个静止的省略号。
struct TypingDots: View {
    var body: some View {
        TimelineView(.animation(minimumInterval: 0.32)) { context in
            let phase = Int(context.date.timeIntervalSinceReferenceDate * 3.2) % 3
            HStack(spacing: 4) {
                ForEach(0..<3, id: \.self) { index in
                    Circle()
                        .fill(PetTheme.deep.opacity(index == phase ? 0.55 : 0.18))
                        .frame(width: 4.5, height: 4.5)
                }
            }
        }
    }
}
