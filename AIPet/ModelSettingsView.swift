import SwiftUI

struct ModelSettingsView: View {
    @Environment(\.dismiss) private var dismiss
    @ObservedObject private var store = LLMConfigStore.shared
    @State private var testing = false
    @State private var testResult: String?
    @State private var testOK = false

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Picker("服务商", selection: providerBinding) {
                        ForEach(LLMProvider.allCases) { provider in
                            Text(provider.label).tag(provider)
                        }
                    }
                    Text(store.settings.providerKind.note)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                } header: {
                    Text("模型服务")
                }

                Section {
                    TextField("Base URL", text: $store.settings.baseURL)
                        .keyboardType(.URL)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                    TextField("模型名", text: $store.settings.model)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                    SecureField("API Key", text: $store.apiKey)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                } header: {
                    Text("接口")
                } footer: {
                    Text("Key 只存在这台手机的钥匙串里，不会发到别处。")
                }

                Section {
                    HStack {
                        Text("温度")
                        Slider(value: $store.settings.temperature, in: 0...1.5, step: 0.1)
                        Text(String(format: "%.1f", store.settings.temperature))
                            .monospacedDigit()
                            .foregroundStyle(.secondary)
                    }
                } footer: {
                    Text("越高越活泼，0.7～0.9 比较像日常聊天。")
                }

                Section {
                    Button {
                        test()
                    } label: {
                        HStack {
                            Text(testing ? "测试中…" : "测试连接")
                            Spacer()
                            if testing { ProgressView() }
                        }
                    }
                    .disabled(testing)

                    if let testResult {
                        Text(testResult)
                            .font(.caption)
                            .foregroundStyle(testOK ? .green : .red)
                    }
                }
            }
            .navigationTitle("模型设置")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("关闭") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("保存") {
                        store.save()
                        dismiss()
                    }
                    .fontWeight(.semibold)
                }
            }
        }
    }

    private var providerBinding: Binding<LLMProvider> {
        Binding(
            get: { store.settings.providerKind },
            set: { store.applyProvider($0) }
        )
    }

    private func test() {
        testing = true
        testResult = nil
        store.save()
        let settings = store.settings
        let key = store.apiKey

        Task {
            do {
                let reply = try await LLMClient.shared.complete(
                    turns: [LLMTurn(role: "user", content: "只回复两个字：你好")],
                    settings: settings,
                    apiKey: key
                )
                testResult = "连上了：" + String(reply.prefix(40))
                testOK = true
            } catch {
                testResult = (error as? LocalizedError)?.errorDescription ?? error.localizedDescription
                testOK = false
            }
            testing = false
        }
    }
}
