import SwiftUI
import WebKit
import UniformTypeIdentifiers

@main
struct BayTownApp: App {
    var body: some Scene {
        WindowGroup {
            BayWorldScreen()
        }
    }
}

private struct BaySaveDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }
    var data: Data

    init(_ text: String) { data = Data(text.utf8) }
    init(configuration: ReadConfiguration) throws {
        guard let contents = configuration.file.regularFileContents else {
            throw CocoaError(.fileReadCorruptFile)
        }
        data = contents
    }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: data)
    }
}

private struct BayWorldScreen: View {
    @State private var document: BaySaveDocument?
    @State private var exporting = false
    @State private var errorMessage: String?

    var body: some View {
        Group {
            if let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "BayWorld") {
                LocalWorld(url: url, onExport: { raw in
                    document = BaySaveDocument(raw)
                    exporting = true
                }, onError: { errorMessage = $0 })
            } else {
                ContentUnavailableView("缺少小镇资源", systemImage: "map")
            }
        }
        .fileExporter(isPresented: $exporting, document: document, contentType: .json, defaultFilename: "海湾生活") { result in
            if case .failure(let error) = result { errorMessage = error.localizedDescription }
        }
        .alert("存档提示", isPresented: Binding(get: { errorMessage != nil }, set: { if !$0 { errorMessage = nil } })) {
            Button("好") { errorMessage = nil }
        } message: { Text(errorMessage ?? "") }
    }
}

private struct LocalWorld: UIViewRepresentable {
    let url: URL
    let onExport: (String) -> Void
    let onError: (String) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.userContentController.add(context.coordinator, name: "bay")
        config.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "bayCommit")
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = context.coordinator
        web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        return web
    }
    func updateUIView(_ web: WKWebView, context: Context) {}
    static func dismantleUIView(_ web: WKWebView, coordinator: Coordinator) {
        web.configuration.userContentController.removeScriptMessageHandler(forName: "bay")
        web.configuration.userContentController.removeScriptMessageHandler(forName: "bayCommit", contentWorld: .page)
        web.navigationDelegate = nil
    }

    final class Coordinator: NSObject, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
        private let owner: LocalWorld
        init(_ owner: LocalWorld) { self.owner = owner }
        private var saveURL: URL {
            get throws {
                let directory = try FileManager.default.url(for: .applicationSupportDirectory,
                    in: .userDomainMask, appropriateFor: nil, create: true)
                return directory.appendingPathComponent("BayWorld-v1.json")
            }
        }
        // An explicit import or reset is not complete until the same file
        // used by the next cold start has been replaced atomically.
        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage,
                                   replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
            guard message.name == "bayCommit", message.frameInfo.isMainFrame,
                  message.webView?.url?.standardizedFileURL == owner.url.standardizedFileURL,
                  let text = message.body as? String, text.utf8.count <= 12_000_000 else {
                replyHandler(nil, "存档无效")
                return
            }
            do {
                try Data(text.utf8).write(to: saveURL, options: .atomic)
                replyHandler(true, nil)
            } catch {
                replyHandler(nil, "文件保存失败")
            }
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            let allowed = action.request.url?.standardizedFileURL == owner.url.standardizedFileURL
            decisionHandler(allowed ? .allow : .cancel)
        }
        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame, let web = message.webView,
                  web.url?.standardizedFileURL == owner.url.standardizedFileURL,
                  let body = message.body as? [String: Any], let kind = body["kind"] as? String else { return }
            do {
                if kind == "load" {
                    let file = try saveURL
                    let text = FileManager.default.fileExists(atPath: file.path)
                        ? try String(contentsOf: file, encoding: .utf8) : ""
                    web.callAsyncJavaScript("window.bayBoot(raw)", arguments: ["raw": text],
                                            in: nil, in: .page, completionHandler: nil)
                } else if let text = body["data"] as? String, text.utf8.count <= 12_000_000 {
                    if kind == "export" { owner.onExport(text) }
                    if kind == "persist" { try Data(text.utf8).write(to: saveURL, options: .atomic) }
                }
            } catch {
                owner.onError(error.localizedDescription)
                if kind == "load" {
                    web.evaluateJavaScript("window.bayBoot('invalid')", completionHandler: nil)
                }
            }
        }
    }
}
