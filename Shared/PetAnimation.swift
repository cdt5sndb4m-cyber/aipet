import SwiftUI
import ImageIO

/// 动作素材索引（由 tools 脚本生成，随 App 一起打包）
struct PetAnimIndex: Decodable {
    struct Anim: Decodable {
        let file: String
        let columns: Int
        let rows: Int
        let count: Int
        let fps: Double
        let cw: Int
        let ch: Int
        /// 宽高比
        var ratio: CGFloat { CGFloat(cw) / CGFloat(max(1, ch)) }
    }

    var animations: [String: Anim]
}

/// 精灵图加载 + 缓存。整套动作来自 aboutme-pets（CC BY-NC-SA 4.0，自用）
final class PetAnimLibrary {
    static let shared = PetAnimLibrary()

    private let index: PetAnimIndex?
    private let cache = NSCache<NSString, UIImage>()

    private init() {
        guard let url = Bundle.main.url(forResource: "index", withExtension: "json", subdirectory: "PetAnims")
                ?? Bundle.main.url(forResource: "index", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let decoded = try? JSONDecoder().decode(PetAnimIndex.self, from: data) else {
            index = nil
            return
        }
        index = decoded
        cache.countLimit = 6
    }

    func anim(_ characterID: String, _ action: String) -> PetAnimIndex.Anim? {
        index?.animations["\(characterID)_\(action)"]
    }

    func hasAnimation(_ characterID: String, _ action: String) -> Bool {
        anim(characterID, action) != nil
    }

    /// 把整张网格按目标高度降采样后加载，避免读入 5120×5400 的原图
    func image(_ characterID: String, _ action: String, targetHeight: CGFloat) -> UIImage? {
        guard let anim = anim(characterID, action) else { return nil }
        let key = "\(anim.file)-\(Int(targetHeight))" as NSString
        if let hit = cache.object(forKey: key) { return hit }

        let name = (anim.file as NSString).deletingPathExtension
        let ext = (anim.file as NSString).pathExtension
        guard let url = Bundle.main.url(forResource: name, withExtension: ext, subdirectory: "PetAnims")
                ?? Bundle.main.url(forResource: name, withExtension: ext) else { return nil }
        guard let src = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }

        let maxPixel = max(240, targetHeight * CGFloat(anim.rows) * 2.2)
        let opts: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: Int(maxPixel),
            kCGImageSourceShouldCacheImmediately: true
        ]
        guard let cg = CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary) else { return nil }
        let img = UIImage(cgImage: cg)
        cache.setObject(img, forKey: key)
        return img
    }
}

/// 在 App 里按 12fps 播放整段动作
struct SpritePetView: View {
    let characterID: String
    let action: String
    var height: CGFloat
    var playing: Bool = true

    @State private var image: UIImage?

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 12.0, paused: !playing)) { timeline in
            let anim = PetAnimLibrary.shared.anim(characterID, action)
            let index: Int = {
                guard let anim, anim.count > 0 else { return 0 }
                let t = timeline.date.timeIntervalSinceReferenceDate
                return Int(t * anim.fps) % anim.count
            }()
            cellView(anim: anim, index: index)
        }
        .task(id: characterID + "|" + action) {
            image = PetAnimLibrary.shared.image(characterID, action, targetHeight: height)
        }
    }

    @ViewBuilder
    private func cellView(anim: PetAnimIndex.Anim?, index: Int) -> some View {
        if let anim, let image {
            let cellH = height
            let cellW = cellH * anim.ratio
            let col = index % anim.columns
            let row = index / anim.columns
            Image(uiImage: image)
                .resizable()
                .interpolation(.high)
                .frame(width: cellW * CGFloat(anim.columns), height: cellH * CGFloat(anim.rows))
                .offset(x: -CGFloat(col) * cellW, y: -CGFloat(row) * cellH)
                .frame(width: cellW, height: cellH, alignment: .topLeading)
                .clipped()
                .frame(width: cellW, height: cellH)
        } else {
            // 没有动作素材的角色，退回像素立绘
            Image("\(characterID)_px")
                .resizable()
                .interpolation(.none)
                .scaledToFit()
                .frame(height: height)
        }
    }
}

/// 灵动岛 / 锁屏用：6 帧横条，只按索引换格，不跑定时器
struct StripPetView: View {
    let characterID: String
    let action: String
    var index: Int
    var height: CGFloat

    private var assetName: String { "\(characterID)_\(action)_strip" }

    var body: some View {
        Image(assetName)
            .resizable()
            .interpolation(.high)
            .frame(width: cellW * 6, height: height)
            .offset(x: -CGFloat(max(0, min(5, index))) * cellW)
            .frame(width: cellW, height: height, alignment: .topLeading)
            .clipped()
    }

    private var cellW: CGFloat { height * 90.0 / 110.0 }
}

/// 把舞台动作映射到素材里的动作名
enum PetAnimAction {
    static func name(for pose: PetPose) -> String {
        switch pose {
        case .idle, .angry, .dizzy: return "idle"
        case .walk, .run: return "walk"
        case .eat: return "eat"
        case .sleep: return "sleep"
        case .wave: return "wave"
        }
    }
}
