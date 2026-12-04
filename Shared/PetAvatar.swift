import SwiftUI

/// 角色立绘。widget 里必须关掉动画（静态快照），App 里用呼吸浮动模拟“活着”
struct PetAvatar: View {
    var characterID: String
    var mood: PetMood
    var animated: Bool = true
    /// 换成像素小人立绘（和灵动岛一致的风格）
    var pixel: Bool = false

    @State private var floating = false

    private var imageName: String {
        if pixel {
            return CharacterCatalog.profile(characterID)?.pixelBody ?? "\(characterID)_px"
        }
        if let profile = CharacterCatalog.profile(characterID) {
            return profile.asset(for: mood)
        }
        return "\(characterID)_\(mood.pose)"
    }

    var body: some View {
        Image(imageName)
            .resizable()
            .interpolation(pixel ? .none : .medium)
            .scaledToFit()
            .offset(y: animated ? (floating ? -6 : 4) : 0)
            .scaleEffect(animated && floating ? 1.0 : 0.985, anchor: .bottom)
            .animation(
                animated ? .easeInOut(duration: 1.8).repeatForever(autoreverses: true) : nil,
                value: floating
            )
            .onAppear {
                guard animated else { return }
                floating = true
            }
            .accessibilityLabel(Text("桌宠"))
    }
}
