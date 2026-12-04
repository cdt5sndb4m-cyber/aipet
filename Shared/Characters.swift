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

    func asset(for mood: PetMood, skin: String? = nil) -> String {
        let resolved: PetMood
        if mood.isExtra && !extraPoses.contains(mood) {
            resolved = mood == .eating ? .happy : .idle
        } else {
            resolved = mood
        }
        return "\(PetSkinCatalog.base(id, skin: skin))_\(resolved.pose)"
    }

    var tint: Color { Color(hex: accent) }

    /// 像素小人全身（灵动岛展开态、锁屏）
    var pixelBody: String { pixelBodyName(skin: nil) }
    /// 像素小人头像（灵动岛紧凑态、最小态）
    var pixelHead: String { pixelHeadName(skin: nil) }

    func pixelBodyName(skin: String?) -> String {
        "\(PetSkinCatalog.base(id, skin: skin))_px"
    }

    func pixelHeadName(skin: String?) -> String {
        "\(PetSkinCatalog.base(id, skin: skin))_px_head"
    }

    /// 按心情说的一句话。九个角色各说各的，不再共用一句问候。
    func line(for mood: PetMood, owner: String) -> String {
        switch mood {
        case .happy:
            switch id {
            case "shen": return "\(owner) 摸头的时候，尾巴会自己摇。"
            case "grok": return "哼，勉强让你摸一下。"
            case "qwen": return "谁、谁准你摸了！……再来一下也不是不行。"
            case "gemini": return "嘿嘿，最喜欢 \(owner) 了～"
            case "claude": return "谢谢。今天也会是好天气。"
            case "gpt": return "收到摸摸！亲密度 +6，心情满分～"
            case "kimi": return "……嗯。很暖。"
            case "glm": return "……手拿开。再放一会儿也行。"
            case "doubao": return "哇哇哇好开心！再来再来！"
            default: return "\(owner)，今天也一起加油吧～"
            }

        case .idle:
            switch id {
            case "shen": return "\(owner)，我在。慢慢来就好。"
            case "grok": return "站着呢。有事说事。"
            case "qwen": return "……才不是在等你，只是刚好站在这。"
            case "gemini": return "\(owner)～陪我玩一会儿嘛！"
            case "claude": return "\(owner)，今天想读点什么？"
            case "gpt": return "待机中！随时可以开工～"
            case "kimi": return "……我在这里，不吵你。"
            case "glm": return "无事。"
            case "doubao": return "在在在！我一直在等你说话呀～"
            default: return "\(owner)，戳戳我嘛，好无聊。"
            }

        case .sleepy:
            switch id {
            case "shen": return "\(owner)，肚子有点空……可以吃饭了吗？"
            case "grok": return "饿了。别装没听见。"
            case "qwen": return "本小姐饿了。快去准备。"
            case "gemini": return "肚子咕咕叫啦，想吃小饼干～"
            case "claude": return "有点饿，不过还能再撑一会儿。"
            case "gpt": return "能量不足，建议立即投喂！"
            case "kimi": return "……有点饿。"
            case "glm": return "饿了。"
            case "doubao": return "饿饿饿！饭饭饭！"
            default: return "\(owner)，肚子有点饿了…"
            }

        case .sleeping:
            switch id {
            case "shen": return "晚安，\(owner)。做个好梦。"
            case "grok": return "睡了。别吵。"
            case "qwen": return "……不许偷看。"
            case "gemini": return "呼……梦里也要一起玩……"
            case "claude": return "晚安。书签夹在第 42 页。"
            case "gpt": return "休眠模式启动……晚安～"
            case "kimi": return "晚安……"
            case "glm": return "熄灯。"
            case "doubao": return "呼噜……呼噜……"
            default: return "\(owner)，晚安，做个好梦。"
            }

        case .eating:
            return "唔……好吃！"
        case .angry:
            return "别戳了别戳了！"
        case .dizzy:
            return "眼、眼前在转……"
        }
    }

    /// 灵动岛用的主题色：保留角色色相，提亮、降饱和，黑底上也看得清
    var softTint: Color {
        let cleaned = accent.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        let value = UInt64(cleaned, radix: 16) ?? 0x4D6BFE
        let r = Double((value & 0xFF0000) >> 16) / 255
        let g = Double((value & 0x00FF00) >> 8) / 255
        let b = Double(value & 0x0000FF) / 255

        let maxV = max(r, g, b)
        let minV = min(r, g, b)
        let delta = maxV - minV

        var hue = 0.0
        if delta > 0.0001 {
            if maxV == r {
                hue = ((g - b) / delta).truncatingRemainder(dividingBy: 6)
            } else if maxV == g {
                hue = (b - r) / delta + 2
            } else {
                hue = (r - g) / delta + 4
            }
            hue /= 6
            if hue < 0 { hue += 1 }
        }

        let saturation = maxV == 0 ? 0 : delta / maxV
        let softSaturation = min(0.52, max(0.18, saturation * 0.75))
        return Color(hue: hue, saturation: softSaturation, brightness: 0.93)
    }

    /// 「DeepSeek · 鲸鲨女仆」里取后半段，做灵动岛上的小标签
    var roleTag: String {
        let parts = subtitle.split(separator: "·", maxSplits: 1).map {
            $0.trimmingCharacters(in: .whitespaces)
        }
        return parts.count > 1 ? parts[1] : subtitle
    }
}

/// 像素风立绘。用 .interpolation(.none) 保证放大后是硬边像素块
struct PixelPet: View {
    let characterID: String
    var head: Bool = false
    var skin: String? = nil

    private var assetName: String {
        let profile = CharacterCatalog.profile(characterID)
        if head {
            return profile?.pixelHeadName(skin: skin) ?? "\(PetSkinCatalog.base(characterID, skin: skin))_px_head"
        }
        return profile?.pixelBodyName(skin: skin) ?? "\(PetSkinCatalog.base(characterID, skin: skin))_px"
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
    var skin: String? = nil

    var body: some View {
        ZStack {
            Circle().fill(.white.opacity(0.94))
            PixelPet(characterID: characterID, head: true, skin: skin)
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
        CharacterProfile(id: "claude", name: "小克", subtitle: "Claude · 橘白礼服大小姐", accent: "#C96A2B",
                         extraPoses: [.eating, .angry, .dizzy]),
        CharacterProfile(id: "gpt", name: "小G", subtitle: "GPT · 白龙娘", accent: "#8C7CE0",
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
