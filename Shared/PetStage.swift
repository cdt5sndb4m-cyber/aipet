import SwiftUI
import UIKit

/// 灵动岛上的一整套「舞台动作」：站着、走、跑、吃、睡、招手、生气、晕
enum PetPose: String, Codable, CaseIterable, Sendable {
    case idle, walk, run, eat, sleep, wave, angry, dizzy

    /// 除 idle / walk / run 之外都有专属像素图（{id}_px_{pose}）
    var usesExtraArt: Bool {
        switch self {
        case .eat, .sleep, .wave, .angry, .dizzy: return true
        default: return false
        }
    }

    /// 迈步时上下颠的幅度
    var bounce: CGFloat {
        switch self {
        case .run: return 4
        case .walk: return 2.5
        case .idle: return 1
        default: return 0
        }
    }

    var label: String {
        switch self {
        case .idle: return "发呆"
        case .walk: return "溜达"
        case .run: return "跑两步"
        case .eat: return "吃东西"
        case .sleep: return "打盹"
        case .wave: return "打招呼"
        case .angry: return "生气"
        case .dizzy: return "晕乎乎"
        }
    }
}

/// 身边的小道具
enum PetProp: String, Codable, Sendable {
    case none, bowl, zzz, note, heart, sweat, spark, steam
}

/// 一帧舞台状态。整套都由 App 每秒推一次，灵动岛只负责画
struct StageState: Codable, Hashable, Sendable {
    var poseRaw: String
    var frame: Int
    /// 横向位置 0…1（舞台内归一化）
    var x: Double
    /// 1 面向右，-1 面向左
    var facing: Int
    var propRaw: String

    static let idle = StageState()

    init(pose: PetPose = .idle, frame: Int = 0, x: Double = 0.5, facing: Int = 1, prop: PetProp = .none) {
        self.poseRaw = pose.rawValue
        self.frame = frame
        self.x = x
        self.facing = facing
        self.propRaw = prop.rawValue
    }

    init(poseRaw: String, frame: Int, x: Double, facing: Int, propRaw: String) {
        self.poseRaw = poseRaw
        self.frame = frame
        self.x = x
        self.facing = facing
        self.propRaw = propRaw
    }

    var pose: PetPose { PetPose(rawValue: poseRaw) ?? .idle }
    var prop: PetProp { PetProp(rawValue: propRaw) ?? .none }
}

/// 灵动岛 / 锁屏 / App 内共用的小舞台。
/// 像素画用 .interpolation(.none)，位置变化交给 .animation 做补间，
/// 每秒推进一帧就能看出「走、跑、吃、睡」。
struct PetStageView: View {
    let characterID: String
    var stage: StageState
    var height: CGFloat = 56
    var showsGround: Bool = true

    private var assetName: String {
        stage.pose.usesExtraArt ? "\(characterID)_px_\(stage.pose.rawValue)" : "\(characterID)_px"
    }

    private var petHeight: CGFloat {
        switch stage.pose {
        case .sleep: return height * 0.60
        case .walk, .run: return height * 0.84
        case .eat: return height * 0.82
        default: return height * 0.88
        }
    }

    private var bob: CGFloat {
        guard stage.pose == .walk || stage.pose == .run || stage.pose == .idle else { return 0 }
        return stage.frame == 1 ? -stage.pose.bounce : 0
    }

    /// 有动作素材就用真实动作帧（6 格横条），否则退回像素立绘
    private var hasStrip: Bool {
        UIImage(named: "\(characterID)_\(PetAnimAction.name(for: stage.pose))_strip") != nil
    }

    private var stripIndex: Int {
        switch stage.pose {
        case .walk, .run: return stage.frame == 1 ? 4 : 1
        case .eat: return stage.frame == 1 ? 4 : 1
        case .sleep: return stage.frame == 1 ? 5 : 0
        case .wave: return stage.frame == 1 ? 4 : 1
        default: return stage.frame == 1 ? 3 : 0
        }
    }

    @ViewBuilder
    private var petImage: some View {
        if hasStrip {
            StripPetView(
                characterID: characterID,
                action: PetAnimAction.name(for: stage.pose),
                index: stripIndex,
                height: petHeight
            )
        } else {
            Image(assetName)
                .resizable()
                .interpolation(.none)
                .scaledToFit()
        }
    }

    var body: some View {
        GeometryReader { geo in
            let petW = petHeight * 0.78
            let travel = max(0, geo.size.width - petW - 8)
            let petX = CGFloat(stage.x) * travel

            ZStack(alignment: .bottomLeading) {
                if showsGround {
                    Capsule()
                        .fill(Color.white.opacity(0.12))
                        .frame(height: 1.5)
                        .padding(.horizontal, 4)
                        .padding(.bottom, 2)
                }

                Ellipse()
                    .fill(Color.black.opacity(0.30))
                    .frame(width: petW * 0.62, height: 4)
                    .offset(x: petX + petW * 0.2, y: -1)

                propLayer(.bowl, petX: petX, petW: petW)
                    .offset(x: petX + petW * 0.62, y: -2)

                petImage
                    .frame(height: petHeight)
                    .scaleEffect(x: CGFloat(stage.facing), y: 1)
                    .offset(x: petX, y: bob)
                    .animation(.easeInOut(duration: 0.52), value: stage.x)
                    .animation(.easeInOut(duration: 0.2), value: stage.frame)
                    .animation(.easeInOut(duration: 0.28), value: stage.poseRaw)

                propLayer(.zzz, petX: petX, petW: petW)
                    .offset(x: petX + petW * 0.62, y: -petHeight * 0.82)
                propLayer(.note, petX: petX, petW: petW)
                    .offset(x: petX + petW * 0.66, y: -petHeight * 0.9)
                propLayer(.heart, petX: petX, petW: petW)
                    .offset(x: petX + petW * 0.7, y: -petHeight * 0.8)
                propLayer(.sweat, petX: petX, petW: petW)
                    .offset(x: petX + petW * 0.72, y: -petHeight * 0.86)
                propLayer(.spark, petX: petX, petW: petW)
                    .offset(x: petX + petW * 0.7, y: -petHeight * 0.9)
            }
        }
        .frame(height: height)
        .clipped()
    }

    @ViewBuilder
    private func propLayer(_ kind: PetProp, petX: CGFloat, petW: CGFloat) -> some View {
        if stage.prop == kind {
            PetPropView(kind: kind, frame: stage.frame, scale: max(0.7, height / 56))
                .animation(.easeInOut(duration: 0.32), value: stage.frame)
        }
    }
}

/// 用形状画的像素小道具，不额外增加图片资源
struct PetPropView: View {
    let kind: PetProp
    var frame: Int = 0
    var scale: CGFloat = 1

    var body: some View {
        Group {
            switch kind {
            case .bowl:
                ZStack(alignment: .top) {
                    // 饭
                    Capsule()
                        .fill(Color(red: 1.0, green: 0.94, blue: 0.80))
                        .frame(width: 12 * scale, height: 5 * scale)
                        .offset(y: 1)
                    // 碗
                    Trapezoid()
                        .fill(Color(red: 0.93, green: 0.55, blue: 0.42))
                        .frame(width: 16 * scale, height: 8 * scale)
                        .offset(y: 4 * scale)
                }
                .frame(width: 18 * scale, height: 13 * scale)
            case .zzz:
                HStack(alignment: .top, spacing: 1) {
                    Text("z").font(.system(size: 7 * scale, weight: .black))
                    Text("z").font(.system(size: 9 * scale, weight: .black)).offset(y: -3 * scale)
                    Text("Z").font(.system(size: 11 * scale, weight: .black)).offset(y: -7 * scale)
                }
                .foregroundStyle(.white.opacity(0.85))
                .opacity(frame == 1 ? 0.95 : 0.55)
            case .note:
                Image(systemName: "music.note")
                    .font(.system(size: 10 * scale, weight: .bold))
                    .foregroundStyle(PetTheme.sky)
                    .opacity(frame == 1 ? 1 : 0.6)
            case .heart:
                Image(systemName: "heart.fill")
                    .font(.system(size: 9 * scale, weight: .bold))
                    .foregroundStyle(Color(red: 1.0, green: 0.42, blue: 0.55))
                    .offset(y: frame == 1 ? -2 : 0)
            case .sweat:
                Image(systemName: "drop.fill")
                    .font(.system(size: 8 * scale, weight: .bold))
                    .foregroundStyle(PetTheme.sky)
            case .spark:
                Image(systemName: "sparkle")
                    .font(.system(size: 9 * scale, weight: .bold))
                    .foregroundStyle(Color(red: 1.0, green: 0.85, blue: 0.45))
                    .opacity(frame == 1 ? 1 : 0.6)
            case .steam:
                Image(systemName: "wind")
                    .font(.system(size: 8 * scale, weight: .bold))
                    .foregroundStyle(.white.opacity(0.5))
            case .none:
                EmptyView()
            }
        }
    }
}

/// 小碗用的梯形
struct Trapezoid: Shape {
    func path(in rect: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: rect.minX, y: rect.minY))
        p.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
        p.addLine(to: CGPoint(x: rect.maxX - rect.width * 0.18, y: rect.maxY))
        p.addLine(to: CGPoint(x: rect.minX + rect.width * 0.18, y: rect.maxY))
        p.closeSubpath()
        return p
    }
}
