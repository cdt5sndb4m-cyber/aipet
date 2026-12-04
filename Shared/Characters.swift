import SwiftUI

/// 角色设定。名字、人设、主题色，以及图片名前缀
struct CharacterProfile: Identifiable, Hashable {
    let id: String
    /// 默认名字，用户可以在 App 里改
    let name: String
    let subtitle: String
    /// 主题色，十六进制
    let accent: String
    /// 这个角色有专属立绘的临时表情（没有的会自动回退到日常四态）
    var extraPoses: Set<PetMood> = []
    /// 还没做动作素材的角色先锁着
    var locked: Bool = false

    func asset(for mood: PetMood) -> String {
        let resolved: PetMood
        if mood.isExtra && !extraPoses.contains(mood) {
            resolved = mood == .eating ? .happy : .idle
        } else {
            resolved = mood
        }
        return "\(id)_\(resolved.pose)"
    }

    var tint: Color { Color(hex: accent) }

    /// 像素小人全身（灵动岛展开态、锁屏）
    var pixelBody: String { "\(id)_px" }
    /// 像素小人头像（灵动岛紧凑态、最小态）
    var pixelHead: String { "\(id)_px_head" }
}

/// 像素风立绘。用 .interpolation(.none) 保证放大后是硬边像素块
struct PixelPet: View {
    let characterID: String
    var head: Bool = false

    private var assetName: String {
        let profile = CharacterCatalog.profile(characterID)
        return head ? (profile?.pixelHead ?? "\(characterID)_px_head")
                    : (profile?.pixelBody ?? "\(characterID)_px")
    }

    var body: some View {
        Image(assetName)
            .resizable()
            .interpolation(.none)
            .scaledToFit()
    }
}

/// 紧凑态用的圆形小徽章：浅底 + 像素头像，黑色灵动岛上也能看清
struct PixelBadge: View {
    let characterID: String
    var diameter: CGFloat = 22

    var body: some View {
        ZStack {
            Circle().fill(.white.opacity(0.94))
            PixelPet(characterID: characterID, head: true)
                .padding(diameter * 0.07)
        }
        .frame(width: diameter, height: diameter)
        .clipShape(Circle())
    }
}

enum CharacterCatalog {
    static let defaultID = "shen"

    static let all: [CharacterProfile] = [
        CharacterProfile(id: "shen", name: "小鲸", subtitle: "DeepSeek · 鲸鲨女仆", accent: "#2B3560",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "grok", name: "小格", subtitle: "xAI · 黑裙战斧", accent: "#241C24",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "qwen", name: "小千", subtitle: "通义 · 执扇大小姐", accent: "#3D5BD9",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "gemini", name: "小双", subtitle: "Gemini · 猫耳双子", accent: "#7A62E8",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "claude", name: "小克", subtitle: "Claude · 抱书的文学少女", accent: "#C96A2B",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "gpt", name: "小G", subtitle: "GPT · 白龙角", accent: "#8C7CE0",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "kimi", name: "小月", subtitle: "Kimi · 银紫女仆", accent: "#4F5F9E",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "glm", name: "小谱", subtitle: "智谱 · 黑白狐娘", accent: "#2A2A33",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "doubao", name: "小豆", subtitle: "豆包 · 动作制作中", accent: "#7B5CFA",
                         extraPoses: [.eating, .angry, .dizzy], locked: true)
    ]

    static func profile(_ id: String) -> CharacterProfile? {
        all.first { $0.id == id }
    }
}

extension Color {
    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var value: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&value)
        let r = Double((value & 0xFF0000) >> 16) / 255
        let g = Double((value & 0x00FF00) >> 8) / 255
        let b = Double(value & 0x0000FF) / 255
        self.init(red: r, green: g, blue: b)
    }
}
