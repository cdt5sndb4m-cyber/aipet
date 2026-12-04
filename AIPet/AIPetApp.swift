import SwiftUI

@main
struct AIPetApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .onAppear {
                    GroupBackgroundLife.shared.start()
                }
        }
    }
}
