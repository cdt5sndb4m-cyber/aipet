import SwiftUI
import UIKit

// MARK: - 房间几何

/// 固定的房间比例：墙、地板、角色共用同一套基准线，避免各画各的
struct RoomLayout {
    let size: CGSize

    var w: CGFloat { size.width }
    var h: CGFloat { size.height }
    /// 墙和地板的分界线
    var floorY: CGFloat { h * 0.64 }
    /// 角色真正站立的地面线：在墙脚前方，而不是贴着墙脚站成一张贴纸
    var standY: CGFloat { floorY + (h - floorY) * 0.30 }
    var petH: CGFloat { min(h * 0.54, 188) }
    var petW: CGFloat { petH * 0.78 }
    var margin: CGFloat { max(14, w * 0.045) }
    var travel: CGFloat { max(1, w - petW - margin * 2) }

    func left(_ unit: CGFloat) -> CGFloat { margin + unit * travel }
    func centerX(_ unit: CGFloat) -> CGFloat { left(unit) + petW / 2 }
}

// MARK: - 配色

struct RoomPalette {
    let wallTop: Color
    let wallBottom: Color
    let wallStripe: Color
    let crown: Color
    let baseboard: Color
    let wainscot: Color
    let wainscotLine: Color
    let floorTop: Color
    let floorBottom: Color
    let planks: [Color]
    let seam: Color
    let grain: Color
    let trim: Color
    let rug: Color
    let rugBorder: Color
    let rugPattern: Color
    let curtainTop: Color
    let curtainBottom: Color
    let skyTop: Color
    let skyBottom: Color
    let wood: Color
    let woodDark: Color
    let shelfBack: Color
    let bedOuter: Color
    let bedInner: Color
    let bedBlanket: Color
    let clockFace: Color
    let warm: Color
    let cool: Color

    static func of(_ night: Bool) -> RoomPalette { night ? .night : .day }

    static let day = RoomPalette(
        wallTop: Color(red: 0.984, green: 0.967, blue: 0.941),
        wallBottom: Color(red: 0.949, green: 0.906, blue: 0.847),
        wallStripe: Color.white.opacity(0.22),
        crown: Color(red: 1.0, green: 0.992, blue: 0.976),
        baseboard: Color(red: 0.988, green: 0.972, blue: 0.949),
        wainscot: Color(red: 0.929, green: 0.867, blue: 0.788),
        wainscotLine: Color.white.opacity(0.52),
        floorTop: Color(red: 0.867, green: 0.753, blue: 0.627),
        floorBottom: Color(red: 0.804, green: 0.671, blue: 0.533),
        planks: [
            Color(red: 0.906, green: 0.816, blue: 0.706),
            Color(red: 0.878, green: 0.776, blue: 0.655),
            Color(red: 0.925, green: 0.843, blue: 0.737),
            Color(red: 0.847, green: 0.733, blue: 0.604),
            Color(red: 0.894, green: 0.796, blue: 0.682)
        ],
        seam: Color(red: 0.494, green: 0.361, blue: 0.243).opacity(0.22),
        grain: Color(red: 0.529, green: 0.396, blue: 0.278).opacity(0.10),
        trim: Color(red: 1.0, green: 0.992, blue: 0.976),
        rug: Color(red: 0.792, green: 0.824, blue: 0.949),
        rugBorder: Color(red: 0.980, green: 0.953, blue: 0.914),
        rugPattern: Color(red: 0.639, green: 0.686, blue: 0.882).opacity(0.35),
        curtainTop: Color(red: 0.965, green: 0.976, blue: 1.0),
        curtainBottom: Color(red: 0.855, green: 0.894, blue: 0.984),
        skyTop: Color(red: 0.596, green: 0.816, blue: 0.965),
        skyBottom: Color(red: 0.918, green: 0.969, blue: 1.0),
        wood: Color(red: 0.725, green: 0.545, blue: 0.384),
        woodDark: Color(red: 0.565, green: 0.396, blue: 0.271),
        shelfBack: Color(red: 0.945, green: 0.898, blue: 0.831),
        bedOuter: Color(red: 0.933, green: 0.804, blue: 0.831),
        bedInner: Color(red: 0.976, green: 0.906, blue: 0.918),
        bedBlanket: Color(red: 0.780, green: 0.827, blue: 0.945),
        clockFace: Color(red: 1.0, green: 0.992, blue: 0.976),
        warm: Color(red: 1.0, green: 0.86, blue: 0.62),
        cool: Color(red: 0.66, green: 0.78, blue: 1.0)
    )

    static let night = RoomPalette(
        wallTop: Color(red: 0.094, green: 0.114, blue: 0.216),
        wallBottom: Color(red: 0.149, green: 0.173, blue: 0.286),
        wallStripe: Color.white.opacity(0.045),
        crown: Color(red: 0.216, green: 0.243, blue: 0.373),
        baseboard: Color(red: 0.220, green: 0.243, blue: 0.365),
        wainscot: Color(red: 0.125, green: 0.149, blue: 0.247),
        wainscotLine: Color.white.opacity(0.10),
        floorTop: Color(red: 0.243, green: 0.200, blue: 0.200),
        floorBottom: Color(red: 0.165, green: 0.133, blue: 0.141),
        planks: [
            Color(red: 0.290, green: 0.235, blue: 0.231),
            Color(red: 0.267, green: 0.216, blue: 0.212),
            Color(red: 0.318, green: 0.259, blue: 0.251),
            Color(red: 0.251, green: 0.204, blue: 0.200)
        ],
        seam: Color.black.opacity(0.35),
        grain: Color.white.opacity(0.04),
        trim: Color(red: 0.298, green: 0.329, blue: 0.467),
        rug: Color(red: 0.267, green: 0.294, blue: 0.443),
        rugBorder: Color(red: 0.435, green: 0.463, blue: 0.596),
        rugPattern: Color(red: 0.55, green: 0.58, blue: 0.72).opacity(0.35),
        curtainTop: Color(red: 0.235, green: 0.271, blue: 0.416),
        curtainBottom: Color(red: 0.157, green: 0.188, blue: 0.302),
        skyTop: Color(red: 0.071, green: 0.106, blue: 0.235),
        skyBottom: Color(red: 0.145, green: 0.196, blue: 0.337),
        wood: Color(red: 0.353, green: 0.243, blue: 0.196),
        woodDark: Color(red: 0.220, green: 0.149, blue: 0.125),
        shelfBack: Color(red: 0.196, green: 0.157, blue: 0.157),
        bedOuter: Color(red: 0.353, green: 0.263, blue: 0.310),
        bedInner: Color(red: 0.416, green: 0.314, blue: 0.361),
        bedBlanket: Color(red: 0.282, green: 0.329, blue: 0.478),
        clockFace: Color(red: 0.86, green: 0.89, blue: 0.97),
        warm: Color(red: 1.0, green: 0.78, blue: 0.48),
        cool: Color(red: 0.60, green: 0.72, blue: 1.0)
    )
}

// MARK: - 房间背景

struct RoomBackdrop: View {
    let layout: RoomLayout
    let isNight: Bool
    let bedX: CGFloat
    let weatherEmoji: String?
    let temperature: String?
    /// 绿植浇水次数（0…6），浇满会开花
    var plantWater: Int = 0

    private var p: RoomPalette { .of(isNight) }

    var body: some View {
        ZStack(alignment: .topLeading) {
            wall
            wainscot
            floor
            baseboard
            window
            shelf
            wallArt
            clock
            pendant
            rug
            bed
            plant
            lighting
            grain
        }
        .frame(width: layout.w, height: layout.h, alignment: .topLeading)
    }

    private var wall: some View {
        ZStack(alignment: .topLeading) {
            LinearGradient(colors: [p.wallTop, p.wallBottom], startPoint: .top, endPoint: .bottom)
                .frame(width: layout.w, height: layout.floorY)

            Canvas { context, size in
                var x: CGFloat = 12
                while x < size.width {
                    context.fill(
                        Path(CGRect(x: x, y: 0, width: 1, height: size.height)),
                        with: .color(p.wallStripe)
                    )
                    x += 25
                }
            }
            .frame(width: layout.w, height: layout.floorY)

            // 顶角线：让墙有“房间里”的上边界，而不是一张无限延伸的色块
            Rectangle()
                .fill(p.crown)
                .frame(width: layout.w, height: 6)
            LinearGradient(
                colors: [Color.black.opacity(isNight ? 0.30 : 0.10), .clear],
                startPoint: .top,
                endPoint: .bottom
            )
            .frame(width: layout.w, height: 14)

            // 左右墙角的内阴影
            HStack(spacing: 0) {
                LinearGradient(
                    colors: [Color.black.opacity(isNight ? 0.28 : 0.08), .clear],
                    startPoint: .leading,
                    endPoint: .trailing
                )
                .frame(width: 18)
                Spacer(minLength: 0)
                LinearGradient(
                    colors: [.clear, Color.black.opacity(isNight ? 0.28 : 0.08)],
                    startPoint: .leading,
                    endPoint: .trailing
                )
                .frame(width: 18)
            }
            .frame(width: layout.w, height: layout.floorY)
        }
        .frame(width: layout.w, height: layout.floorY, alignment: .topLeading)
    }

    private var floor: some View {
        ZStack(alignment: .top) {
            PerspectiveFloor(
                palette: p,
                night: isNight
            )
            .frame(width: layout.w, height: layout.h - layout.floorY)

            LinearGradient(
                colors: [Color.black.opacity(isNight ? 0.34 : 0.15), .clear],
                startPoint: .top,
                endPoint: .bottom
            )
            .frame(width: layout.w, height: 26)
        }
        .frame(width: layout.w, height: layout.h - layout.floorY)
        .offset(y: layout.floorY)
    }

    private var baseboard: some View {
        ZStack(alignment: .top) {
            Rectangle()
                .fill(p.baseboard)
                .frame(width: layout.w, height: 9)
            Rectangle()
                .fill(Color.white.opacity(isNight ? 0.10 : 0.62))
                .frame(width: layout.w, height: 1.5)
            LinearGradient(
                colors: [Color.black.opacity(isNight ? 0.30 : 0.16), .clear],
                startPoint: .top,
                endPoint: .bottom
            )
            .frame(width: layout.w, height: 9)
            .offset(y: 9)
        }
        .frame(width: layout.w, height: 18, alignment: .top)
        .offset(y: layout.floorY - 9)
    }

    private var wainscot: some View {
        Canvas { context, size in
            let top = size.height - 52
            context.fill(
                Path(CGRect(x: 0, y: top, width: size.width, height: size.height - top)),
                with: .color(p.wainscot)
            )

            // 横向压条 + 下沿阴影，给下半墙一个真实厚度
            context.fill(
                Path(CGRect(x: 0, y: top, width: size.width, height: 3)),
                with: .color(p.trim)
            )
            context.fill(
                Path(CGRect(x: 0, y: top + 3, width: size.width, height: 1.2)),
                with: .color(Color.black.opacity(isNight ? 0.28 : 0.10))
            )

            // 竖向分格：间距按 42pt 走，靠近墙角的格子自然被窗和书架挡住
            var x: CGFloat = 16
            while x < size.width {
                context.fill(
                    Path(CGRect(x: x, y: top + 8, width: 1, height: size.height - top - 18)),
                    with: .color(p.wainscotLine)
                )
                context.fill(
                    Path(CGRect(x: x + 1, y: top + 8, width: 1, height: size.height - top - 18)),
                    with: .color(Color.black.opacity(isNight ? 0.10 : 0.035))
                )
                x += 42
            }
        }
        .frame(width: layout.w, height: layout.floorY)
        .allowsHitTesting(false)
    }

    private var pendant: some View {
        let x = layout.w - 96
        return ZStack(alignment: .top) {
            Rectangle()
                .fill(p.woodDark.opacity(isNight ? 0.8 : 0.55))
                .frame(width: 1.4, height: 27)

            LampShade()
                .fill(
                    LinearGradient(
                        colors: [p.trim, p.wood.opacity(isNight ? 0.72 : 0.55)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: 34, height: 18)
                .offset(y: 27)

            Ellipse()
                .fill(isNight ? p.warm.opacity(0.95) : p.trim.opacity(0.9))
                .frame(width: 6, height: 5)
                .offset(y: 44)
                .shadow(color: p.warm.opacity(isNight ? 0.7 : 0.16), radius: isNight ? 13 : 5)
        }
        .frame(width: 40, height: 50, alignment: .top)
        .position(x: x, y: 25)
        .allowsHitTesting(false)
    }

    private var grain: some View {
        Canvas { context, size in
            var seed: UInt64 = 0x9E3779B97F4A7C15
            func next() -> CGFloat {
                seed = seed &* 6364136223846793005 &+ 1442695040888963407
                return CGFloat((seed >> 33) & 0xFFFF) / 65535
            }

            for _ in 0..<520 {
                let x = next() * size.width
                let y = next() * size.height
                let radius = 0.35 + next() * 0.9
                let dark = next() > 0.42
                context.fill(
                    Path(ellipseIn: CGRect(x: x, y: y, width: radius, height: radius)),
                    with: .color(
                        dark
                            ? Color.black.opacity(isNight ? 0.035 : 0.028)
                            : Color.white.opacity(isNight ? 0.020 : 0.055)
                    )
                )
            }
        }
        .frame(width: layout.w, height: layout.h)
        .allowsHitTesting(false)
    }

    private var window: some View {
        RoomWindow(
            width: min(layout.w * 0.48, 166),
            height: min(layout.floorY * 0.86, 188),
            night: isNight,
            palette: p,
            weatherEmoji: weatherEmoji,
            temperature: temperature
        )
        .offset(x: -2, y: max(26, layout.floorY - min(layout.floorY * 0.86, 188) - 12))
    }

    private var shelf: some View {
        RoomShelf(width: 62, height: 126, night: isNight, palette: p)
            .offset(x: layout.w - 78, y: layout.floorY - 126)
    }

    private var wallArt: some View {
        RoomWallArt(width: 42, height: 34, night: isNight, palette: p)
            .offset(x: layout.w * 0.58, y: layout.floorY * 0.30)
    }

    private var clock: some View {
        RoomClock(diameter: 23, night: isNight, palette: p)
            .offset(x: layout.w - 57, y: layout.floorY - 170)
    }

    private var rug: some View {
        let width = layout.w * 0.62
        let height = (layout.h - layout.floorY) * 0.84
        return ZStack {
            RoomRugShape()
                .fill(
                    LinearGradient(
                        colors: [p.rug.opacity(isNight ? 0.72 : 0.92), p.rug.opacity(isNight ? 0.52 : 0.75)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
            RoomRugShape()
                .stroke(p.rugBorder.opacity(isNight ? 0.55 : 0.9), lineWidth: 2)
                .padding(7)
            RoomRugPattern(color: p.rugPattern)
                .clipShape(RoomRugShape())
                .padding(12)
        }
        .frame(width: width, height: height)
        .position(x: layout.w * 0.52, y: layout.floorY + 2 + height / 2)
        .shadow(color: .black.opacity(isNight ? 0.22 : 0.08), radius: 5, y: 2)
    }

    private var plant: some View {
        RoomFloorPlant(water: plantWater, night: isNight)
            .frame(width: 34, height: 44)
            .position(x: 26, y: layout.standY - 22)
    }

    private var bed: some View {
        let width = min(layout.w * 0.46, layout.petW * 1.04)
        return RoomBed(width: width, night: isNight, palette: p)
            .position(x: layout.centerX(bedX), y: layout.standY - 12 - 18)
    }

    private var lighting: some View {
        ZStack {
            if isNight {
                Path { path in
                    path.move(to: CGPoint(x: 34, y: layout.floorY + 4))
                    path.addLine(to: CGPoint(x: 142, y: layout.floorY + 4))
                    path.addLine(to: CGPoint(x: 180, y: layout.h))
                    path.addLine(to: CGPoint(x: 72, y: layout.h))
                    path.closeSubpath()
                }
                .fill(p.cool.opacity(0.10))
                .blur(radius: 12)

                RadialGradient(
                    colors: [p.warm.opacity(0.34), .clear],
                    center: .center,
                    startRadius: 0,
                    endRadius: 90
                )
                .frame(width: 180, height: 180)
                .position(x: layout.w - 31, y: layout.floorY - 130)

                // 吊灯的光锥和地面光斑：灯不是只亮一个灯泡，而是真的照到房间里
                RadialGradient(
                    colors: [p.warm.opacity(0.22), .clear],
                    center: .center,
                    startRadius: 0,
                    endRadius: 70
                )
                .frame(width: 140, height: 140)
                .position(x: layout.w - 96, y: 55)

                Path { path in
                    path.move(to: CGPoint(x: layout.w - 112, y: 48))
                    path.addLine(to: CGPoint(x: layout.w - 80, y: 48))
                    path.addLine(to: CGPoint(x: layout.w - 54, y: layout.floorY + 12))
                    path.addLine(to: CGPoint(x: layout.w - 138, y: layout.floorY + 12))
                    path.closeSubpath()
                }
                .fill(p.warm.opacity(0.10))
                .blur(radius: 12)

                Ellipse()
                    .fill(p.warm.opacity(0.13))
                    .frame(width: 118, height: 24)
                    .position(x: layout.w - 96, y: layout.floorY + 24)
                    .blur(radius: 9)
            } else {
                RadialGradient(
                    colors: [Color.white.opacity(0.30), .clear],
                    center: .center,
                    startRadius: 0,
                    endRadius: 130
                )
                .frame(width: 260, height: 260)
                .position(x: 76, y: layout.floorY * 0.44)
                .blur(radius: 18)

                Path { path in
                    path.move(to: CGPoint(x: 44, y: layout.floorY + 6))
                    path.addLine(to: CGPoint(x: 156, y: layout.floorY + 6))
                    path.addLine(to: CGPoint(x: 208, y: layout.h - 6))
                    path.addLine(to: CGPoint(x: 68, y: layout.h - 6))
                    path.closeSubpath()
                }
                .fill(p.warm.opacity(0.13))
                .blur(radius: 13)
            }

            RadialGradient(
                colors: [.clear, Color.black.opacity(isNight ? 0.26 : 0.09)],
                center: .center,
                startRadius: min(layout.w, layout.h) * 0.34,
                endRadius: max(layout.w, layout.h) * 0.72
            )
        }
        .frame(width: layout.w, height: layout.h)
        .allowsHitTesting(false)
    }
}

// MARK: - 透视地板

private struct PerspectiveFloor: View {
    let palette: RoomPalette
    let night: Bool

    var body: some View {
        Canvas { context, size in
            let rect = CGRect(origin: .zero, size: size)
            context.fill(
                Path(rect),
                with: .linearGradient(
                    Gradient(colors: [palette.floorTop, palette.floorBottom]),
                    startPoint: .zero,
                    endPoint: CGPoint(x: 0, y: size.height)
                )
            )

            let count = 12
            let vanish = CGPoint(x: size.width * 0.5, y: -size.height * 0.16)
            let spread = size.width * 1.42

            func bottomX(_ index: Int) -> CGFloat {
                -size.width * 0.21 + CGFloat(index) * spread / CGFloat(count)
            }

            func topX(_ x: CGFloat) -> CGFloat {
                let t = (0 - vanish.y) / (size.height - vanish.y)
                return vanish.x + (x - vanish.x) * t
            }

            for index in 0..<count {
                let x0 = bottomX(index)
                let x1 = bottomX(index + 1)
                let t0 = topX(x0)
                let t1 = topX(x1)
                // 最外侧两块一直铺到左右墙脚，避免近大远小在地板两边留下空白三角
                let topStart = index == 0 ? CGFloat(0) : t0
                let topEnd = index == count - 1 ? size.width : t1
                var plank = Path()
                plank.move(to: CGPoint(x: x0, y: size.height))
                plank.addLine(to: CGPoint(x: x1, y: size.height))
                plank.addLine(to: CGPoint(x: topEnd, y: 0))
                plank.addLine(to: CGPoint(x: topStart, y: 0))
                plank.closeSubpath()
                context.fill(plank, with: .color(palette.planks[index % palette.planks.count]))

                if index > 0 {
                    var seam = Path()
                    seam.move(to: CGPoint(x: x0, y: size.height))
                    seam.addLine(to: CGPoint(x: t0, y: 0))
                    context.stroke(seam, with: .color(palette.seam), lineWidth: 1)
                }

                // 木纹：顺着透视方向补两条很淡的纹路
                for t in [CGFloat(0.34), CGFloat(0.68)] {
                    var grain = Path()
                    grain.move(to: CGPoint(x: x0 + (x1 - x0) * t, y: size.height))
                    grain.addLine(to: CGPoint(x: t0 + (t1 - t0) * t, y: 0))
                    context.stroke(grain, with: .color(palette.grain), lineWidth: 0.7)
                }
            }
        }
    }
}

// MARK: - 窗户

private struct RoomWindow: View {
    let width: CGFloat
    let height: CGFloat
    let night: Bool
    let palette: RoomPalette
    let weatherEmoji: String?
    let temperature: String?

    private var glassW: CGFloat { width - 44 }
    private var glassH: CGFloat { height - 32 }

    var body: some View {
        ZStack(alignment: .topLeading) {
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(Color.black.opacity(night ? 0.30 : 0.12))
                .frame(width: glassW + 10, height: glassH + 10)
                .offset(x: 21, y: 19)
                .blur(radius: 10)

            RoundedRectangle(cornerRadius: 9, style: .continuous)
                .fill(palette.trim)
                .frame(width: glassW + 12, height: glassH + 12)
                .offset(x: 16, y: 10)
                .shadow(color: .black.opacity(night ? 0.3 : 0.10), radius: 4, y: 2)

            sky
                .frame(width: glassW, height: glassH)
                .clipShape(RoundedRectangle(cornerRadius: 5, style: .continuous))
                .offset(x: 22, y: 16)

            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .strokeBorder(Color.black.opacity(night ? 0.28 : 0.10), lineWidth: 1)
                .frame(width: glassW, height: glassH)
                .offset(x: 22, y: 16)

            Rectangle()
                .fill(palette.trim)
                .frame(width: 3, height: glassH)
                .offset(x: 22 + glassW / 2 - 1.5, y: 16)
            Rectangle()
                .fill(palette.trim)
                .frame(width: glassW, height: 3)
                .offset(x: 22, y: 16 + glassH * 0.48)

            // 窗台：有厚度，下面带影子，人物站在旁边才有“墙脚”参照
            Capsule()
                .fill(palette.trim)
                .frame(width: glassW + 26, height: 8)
                .offset(x: 9, y: 16 + glassH + 2)
            Capsule()
                .fill(Color.black.opacity(night ? 0.30 : 0.14))
                .frame(width: glassW + 18, height: 5)
                .offset(x: 13, y: 16 + glassH + 9)
                .blur(radius: 3)

            Capsule()
                .fill(palette.wood)
                .frame(width: width - 4, height: 3)
                .offset(x: 2, y: 4)
                .shadow(color: .black.opacity(0.12), radius: 2, y: 1)

            curtain(height: glassH + 10)
                .offset(x: 1, y: 8)
            curtain(height: glassH + 10)
                .offset(x: width - 23, y: 8)
        }
        .frame(width: width, height: height, alignment: .topLeading)
    }

    private var sky: some View {
        ZStack {
            LinearGradient(colors: [palette.skyTop, palette.skyBottom], startPoint: .top, endPoint: .bottom)

            if night {
                Circle()
                    .fill(Color(red: 1.0, green: 0.96, blue: 0.82))
                    .frame(width: glassH * 0.19)
                    .offset(x: glassW * 0.20, y: -glassH * 0.24)
                    .shadow(color: Color(red: 1, green: 0.92, blue: 0.72).opacity(0.55), radius: 10)

                ForEach(Array(Self.stars.enumerated()), id: \.offset) { entry in
                    Circle()
                        .fill(Color.white.opacity(entry.element.opacity))
                        .frame(width: entry.element.size)
                        .offset(
                            x: glassW * (entry.element.x - 0.5),
                            y: glassH * (entry.element.y - 0.5)
                        )
                }
            } else if let emoji = weatherEmoji, !emoji.isEmpty {
                // 窗外按当天真实天气来：晴、云、雨、雪直接用天气符号
                Text(emoji)
                    .font(.system(size: glassH * 0.24))
                    .offset(x: glassW * 0.18, y: -glassH * 0.16)

                Capsule()
                    .fill(Color.white.opacity(0.84))
                    .frame(width: glassW * 0.30, height: 6)
                    .offset(x: -glassW * 0.16, y: glassH * 0.12)
                    .blur(radius: 1)
                Capsule()
                    .fill(Color.white.opacity(0.58))
                    .frame(width: glassW * 0.22, height: 5)
                    .offset(x: glassW * 0.10, y: glassH * 0.24)
                    .blur(radius: 1)
            } else {
                Circle()
                    .fill(Color(red: 1.0, green: 0.88, blue: 0.58))
                    .frame(width: glassH * 0.22)
                    .offset(x: glassW * 0.24, y: -glassH * 0.22)
                    .shadow(color: Color(red: 1, green: 0.88, blue: 0.56).opacity(0.55), radius: 12)

                Capsule()
                    .fill(Color.white.opacity(0.84))
                    .frame(width: glassW * 0.30, height: 6)
                    .offset(x: -glassW * 0.16, y: glassH * 0.12)
                    .blur(radius: 1)
                Capsule()
                    .fill(Color.white.opacity(0.58))
                    .frame(width: glassW * 0.22, height: 5)
                    .offset(x: glassW * 0.10, y: glassH * 0.24)
                    .blur(radius: 1)

                Path { path in
                    path.move(to: CGPoint(x: 0, y: glassH * 0.78))
                    path.addQuadCurve(
                        to: CGPoint(x: glassW, y: glassH * 0.72),
                        control: CGPoint(x: glassW * 0.52, y: glassH * 0.60)
                    )
                    path.addLine(to: CGPoint(x: glassW, y: glassH))
                    path.addLine(to: CGPoint(x: 0, y: glassH))
                    path.closeSubpath()
                }
                .fill(Color(red: 0.53, green: 0.73, blue: 0.66).opacity(0.45))
            }

            skyline

            // 玻璃反光
            Path { path in
                path.move(to: CGPoint(x: glassW * 0.06, y: 0))
                path.addLine(to: CGPoint(x: glassW * 0.30, y: 0))
                path.addLine(to: CGPoint(x: glassW * 0.72, y: glassH))
                path.addLine(to: CGPoint(x: glassW * 0.48, y: glassH))
                path.closeSubpath()
            }
            .fill(Color.white.opacity(night ? 0.045 : 0.14))

            if let temperature {
                Text(temperature)
                    .font(.system(size: 8, weight: .semibold))
                    .foregroundStyle(night ? Color.white.opacity(0.78) : PetTheme.deep.opacity(0.55))
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(
                        Capsule().fill(Color.white.opacity(night ? 0.16 : 0.72))
                    )
                    .position(x: width * 0.30, y: height - 26)
            }
        }
    }

    private var skyline: some View {
        Canvas { context, size in
            let base = size.height * 0.90
            let heights: [CGFloat] = [0.10, 0.18, 0.13, 0.24, 0.16, 0.22, 0.12, 0.20]
            let widths: [CGFloat] = [0.12, 0.09, 0.15, 0.11, 0.13, 0.10, 0.16, 0.14]
            var x: CGFloat = 0

            for index in heights.indices {
                let w = size.width * widths[index]
                let h = size.height * heights[index]
                let rect = CGRect(x: x, y: base - h, width: w + 0.5, height: h + size.height - base)
                context.fill(
                    Path(rect),
                    with: .color(
                        night
                            ? Color(red: 0.05, green: 0.07, blue: 0.15).opacity(0.92)
                            : Color(red: 0.42, green: 0.55, blue: 0.66).opacity(0.30)
                    )
                )

                if night {
                    var wy = base - h + 3
                    while wy < base - 3 {
                        var wx = x + 2
                        while wx < x + w - 2 {
                            context.fill(
                                Path(CGRect(x: wx, y: wy, width: 1, height: 1.4)),
                                with: .color(palette.warm.opacity(0.45))
                            )
                            wx += 4
                        }
                        wy += 4
                    }
                }
                x += w
            }
        }
    }

    private func curtain(height: CGFloat) -> some View {
        RoundedRectangle(cornerRadius: 7, style: .continuous)
            .fill(
                LinearGradient(
                    colors: [palette.curtainTop, palette.curtainBottom],
                    startPoint: .top,
                    endPoint: .bottom
                )
            )
            .frame(width: 22, height: height)
            .overlay(
                HStack(spacing: 5) {
                    Rectangle().fill(Color.white.opacity(night ? 0.05 : 0.24)).frame(width: 1.2)
                    Rectangle().fill(Color.black.opacity(night ? 0.18 : 0.05)).frame(width: 1.2)
                    Rectangle().fill(Color.white.opacity(night ? 0.04 : 0.18)).frame(width: 1.2)
                }
            )
            .overlay(
                RoundedRectangle(cornerRadius: 7, style: .continuous)
                    .strokeBorder(Color.white.opacity(night ? 0.08 : 0.35), lineWidth: 1)
            )
            .shadow(color: .black.opacity(night ? 0.22 : 0.08), radius: 4, y: 2)
    }

    private struct Star {
        let x: CGFloat
        let y: CGFloat
        let size: CGFloat
        let opacity: Double
    }

    private static let stars: [Star] = [
        Star(x: 0.16, y: 0.18, size: 2.0, opacity: 0.8),
        Star(x: 0.32, y: 0.34, size: 1.5, opacity: 0.55),
        Star(x: 0.50, y: 0.13, size: 1.8, opacity: 0.7),
        Star(x: 0.68, y: 0.30, size: 1.4, opacity: 0.5),
        Star(x: 0.84, y: 0.16, size: 2.2, opacity: 0.75),
        Star(x: 0.75, y: 0.46, size: 1.4, opacity: 0.45),
        Star(x: 0.24, y: 0.52, size: 1.6, opacity: 0.4)
    ]
}

// MARK: - 书架

private struct RoomShelf: View {
    let width: CGFloat
    let height: CGFloat
    let night: Bool
    let palette: RoomPalette

    private struct Book {
        let width: CGFloat
        let height: CGFloat
        let color: Color
        let lean: Double
    }

    private var books: [[Book]] {
        [
            [
                Book(width: 7, height: 24, color: Color(red: 0.48, green: 0.57, blue: 0.83), lean: 0),
                Book(width: 5, height: 20, color: Color(red: 0.84, green: 0.57, blue: 0.62), lean: 0),
                Book(width: 8, height: 26, color: Color(red: 0.89, green: 0.76, blue: 0.48), lean: -5)
            ],
            [
                Book(width: 5, height: 19, color: Color(red: 0.56, green: 0.73, blue: 0.64), lean: 4),
                Book(width: 7, height: 23, color: Color(red: 0.70, green: 0.61, blue: 0.82), lean: 0),
                Book(width: 5, height: 17, color: Color(red: 0.91, green: 0.68, blue: 0.52), lean: 0)
            ],
            [
                Book(width: 8, height: 21, color: Color(red: 0.48, green: 0.55, blue: 0.75), lean: 0),
                Book(width: 5, height: 18, color: Color(red: 0.82, green: 0.66, blue: 0.72), lean: 0)
            ]
        ]
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(Color.black.opacity(night ? 0.30 : 0.14))
                .frame(width: width, height: height)
                .offset(x: 5, y: 5)
                .blur(radius: 7)

            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(palette.shelfBack)
                .frame(width: width, height: height)

            // 背板上的木纹
            HStack(spacing: 9) {
                ForEach(0..<4, id: \.self) { _ in
                    Rectangle().fill(palette.wood.opacity(night ? 0.10 : 0.08)).frame(width: 1)
                }
            }
            .frame(width: width, height: height)

            Rectangle().fill(palette.wood).frame(width: 5, height: height).offset(x: -width / 2 + 2.5)
            Rectangle().fill(palette.wood).frame(width: 5, height: height).offset(x: width / 2 - 2.5)
            Rectangle().fill(palette.woodDark).frame(width: width, height: 4).offset(y: height / 2 - 2)

            ForEach(0..<3, id: \.self) { level in
                let compartment = (height - 8) / 3
                let y = 4 - CGFloat(level) * compartment
                HStack(alignment: .bottom, spacing: 2) {
                    ForEach(Array(books[level].enumerated()), id: \.offset) { entry in
                        RoundedRectangle(cornerRadius: 1)
                            .fill(entry.element.color.opacity(night ? 0.78 : 1))
                            .frame(width: entry.element.width, height: entry.element.height)
                            .rotationEffect(.degrees(entry.element.lean), anchor: .bottom)
                    }
                }
                .frame(width: width - 14, height: compartment, alignment: .bottom)
                .offset(y: y)
            }

            ForEach(0..<2, id: \.self) { level in
                let compartment = (height - 8) / 3
                Rectangle()
                    .fill(palette.wood)
                    .frame(width: width - 4, height: 3)
                    .offset(y: 4 - CGFloat(level + 1) * compartment - 1.5)
            }

            RoomLamp(night: night, palette: palette)
                .offset(x: width / 2 - 15, y: -height + 10)
            RoomPlant(night: night, palette: palette)
                .offset(x: -width / 2 + 12, y: -height + 7)
        }
        .frame(width: width, height: height, alignment: .bottom)
    }
}

// 书架顶上的小台灯
private struct RoomLamp: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .bottom) {
            if night {
                Circle()
                    .fill(palette.warm.opacity(0.28))
                    .frame(width: 46, height: 46)
                    .blur(radius: 12)
                    .offset(y: -6)
            }
            Capsule().fill(palette.woodDark).frame(width: 9, height: 2)
            Rectangle().fill(palette.woodDark).frame(width: 2, height: 8).offset(y: -5)
            Trapezoid()
                .fill(palette.warm.opacity(night ? 0.84 : 0.60))
                .frame(width: 15, height: 9)
                .rotationEffect(.degrees(180))
                .offset(y: -12)
            Ellipse()
                .fill(Color.white.opacity(night ? 0.75 : 0.4))
                .frame(width: 7, height: 3)
                .offset(y: -9)
        }
        .frame(width: 20, height: 22, alignment: .bottom)
    }
}

// MARK: - 墙面装饰

private struct RoomPlant: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.24 : 0.10))
                .frame(width: 16, height: 4)
                .offset(y: 2)
                .blur(radius: 1)

            ForEach(0..<4, id: \.self) { index in
                Ellipse()
                    .fill(Color(red: 0.40, green: 0.66, blue: 0.53).opacity(night ? 0.62 : 0.9))
                    .frame(width: 7, height: 17)
                    .rotationEffect(.degrees(Double(index - 1) * 24 + 6), anchor: .bottom)
                    .offset(y: -9)
            }

            Trapezoid()
                .fill(palette.wood)
                .frame(width: 14, height: 9)
                .rotationEffect(.degrees(180))
        }
        .frame(width: 24, height: 28, alignment: .bottom)
    }
}

private struct RoomWallArt: View {
    let width: CGFloat
    let height: CGFloat
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(palette.trim)
                .frame(width: width, height: height)
                .shadow(color: .black.opacity(night ? 0.28 : 0.10), radius: 3, y: 2)

            ZStack {
                LinearGradient(
                    colors: [palette.skyTop.opacity(0.9), palette.skyBottom.opacity(0.9)],
                    startPoint: .top,
                    endPoint: .bottom
                )
                Circle()
                    .fill(palette.warm.opacity(night ? 0.65 : 0.9))
                    .frame(width: 7)
                    .offset(x: 9, y: -7)
                Path { path in
                    path.move(to: CGPoint(x: 0, y: height * 0.62))
                    path.addLine(to: CGPoint(x: width * 0.34, y: height * 0.26))
                    path.addLine(to: CGPoint(x: width * 0.58, y: height * 0.58))
                    path.addLine(to: CGPoint(x: width * 0.78, y: height * 0.40))
                    path.addLine(to: CGPoint(x: width, y: height * 0.70))
                    path.addLine(to: CGPoint(x: width, y: height))
                    path.addLine(to: CGPoint(x: 0, y: height))
                    path.closeSubpath()
                }
                .fill(palette.rug.opacity(0.8))
            }
            .frame(width: width - 8, height: height - 8)
            .clipShape(RoundedRectangle(cornerRadius: 2, style: .continuous))

            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .strokeBorder(Color.white.opacity(night ? 0.15 : 0.55), lineWidth: 1)
                .frame(width: width, height: height)
        }
        .frame(width: width, height: height)
    }
}

private struct RoomClock: View {
    let diameter: CGFloat
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        TimelineView(.periodic(from: .now, by: 20)) { context in
            let comps = Calendar.current.dateComponents([.hour, .minute], from: context.date)
            let hourAngle = Double((comps.hour ?? 0) % 12) * 30 + Double(comps.minute ?? 0) * 0.5
            let minuteAngle = Double(comps.minute ?? 0) * 6

            ZStack {
                Circle()
                    .fill(Color.black.opacity(night ? 0.30 : 0.10))
                    .frame(width: diameter, height: diameter)
                    .offset(x: 2, y: 2)
                    .blur(radius: 2)
                Circle()
                    .fill(palette.clockFace)
                    .frame(width: diameter, height: diameter)
                Circle()
                    .strokeBorder(palette.wood.opacity(night ? 0.55 : 0.7), lineWidth: 2)
                    .frame(width: diameter - 2, height: diameter - 2)

                ForEach(0..<12, id: \.self) { tick in
                    Capsule()
                        .fill(palette.woodDark.opacity(0.55))
                        .frame(width: 0.8, height: tick % 3 == 0 ? 3 : 1.8)
                        .offset(y: -diameter * 0.34)
                        .rotationEffect(.degrees(Double(tick) * 30))
                }

                Capsule()
                    .fill(palette.woodDark.opacity(0.8))
                    .frame(width: 1.3, height: diameter * 0.28)
                    .offset(y: -diameter * 0.14)
                    .rotationEffect(.degrees(hourAngle))
                Capsule()
                    .fill(palette.woodDark.opacity(0.8))
                    .frame(width: 1.1, height: diameter * 0.36)
                    .offset(y: -diameter * 0.18)
                    .rotationEffect(.degrees(minuteAngle))
                Circle()
                    .fill(palette.woodDark.opacity(0.9))
                    .frame(width: 2.2, height: 2.2)
            }
            .frame(width: diameter, height: diameter)
        }
    }
}

// MARK: - 地毯 / 小窝

private struct RoomRugShape: Shape {
    func path(in rect: CGRect) -> Path {
        let r: CGFloat = 10
        let topL = CGPoint(x: rect.minX + rect.width * 0.16, y: rect.minY)
        let topR = CGPoint(x: rect.maxX - rect.width * 0.16, y: rect.minY)
        let bottomL = CGPoint(x: rect.minX + rect.width * 0.04, y: rect.maxY)
        let bottomR = CGPoint(x: rect.maxX - rect.width * 0.04, y: rect.maxY)

        var path = Path()
        path.move(to: CGPoint(x: topL.x + r, y: topL.y))
        path.addLine(to: CGPoint(x: topR.x - r, y: topR.y))
        path.addQuadCurve(to: CGPoint(x: topR.x, y: topR.y + r), control: topR)
        path.addLine(to: CGPoint(x: bottomR.x, y: bottomR.y - r))
        path.addQuadCurve(to: CGPoint(x: bottomR.x - r, y: bottomR.y), control: bottomR)
        path.addLine(to: CGPoint(x: bottomL.x + r, y: bottomL.y))
        path.addQuadCurve(to: CGPoint(x: bottomL.x, y: bottomL.y - r), control: bottomL)
        path.addLine(to: CGPoint(x: topL.x, y: topL.y + r))
        path.addQuadCurve(to: CGPoint(x: topL.x + r, y: topL.y), control: topL)
        path.closeSubpath()
        return path
    }
}

private struct RoomRugPattern: View {
    let color: Color

    var body: some View {
        Canvas { context, size in
            for row in 0..<3 {
                let y = size.height * (0.26 + CGFloat(row) * 0.23)
                let inset = size.width * (0.12 - CGFloat(row) * 0.015)
                let count = 5
                for index in 0..<count {
                    let x = inset + (size.width - inset * 2) * CGFloat(index) / CGFloat(count - 1)
                    var diamond = Path()
                    diamond.move(to: CGPoint(x: x, y: y - 4))
                    diamond.addLine(to: CGPoint(x: x + 4, y: y))
                    diamond.addLine(to: CGPoint(x: x, y: y + 4))
                    diamond.addLine(to: CGPoint(x: x - 4, y: y))
                    diamond.closeSubpath()
                    context.fill(diamond, with: .color(color))
                }
            }
        }
    }
}

private struct RoomBed: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private var height: CGFloat { width * 0.24 }

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.30 : 0.13))
                .frame(width: width * 0.95, height: width * 0.16)
                .offset(y: 6)
                .blur(radius: 5)

            RoundedRectangle(cornerRadius: height * 0.52, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.bedOuter, palette.bedOuter.opacity(night ? 0.65 : 0.82)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: height)
                .overlay(
                    RoundedRectangle(cornerRadius: height * 0.52, style: .continuous)
                        .strokeBorder(Color.white.opacity(night ? 0.10 : 0.50), lineWidth: 1.5)
                        .padding(2)
                )

            Ellipse()
                .fill(palette.bedInner)
                .frame(width: width * 0.82, height: height * 0.55)
                .offset(y: -height * 0.08)

            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(palette.bedBlanket.opacity(night ? 0.75 : 0.9))
                .frame(width: width * 0.34, height: height * 0.46)
                .offset(x: width * 0.26, y: -height * 0.12)
                .rotationEffect(.degrees(-4))

            Capsule()
                .fill(Color.white.opacity(night ? 0.10 : 0.55))
                .frame(width: width * 0.26, height: height * 0.32)
                .offset(x: -width * 0.30, y: -height * 0.12)
                .rotationEffect(.degrees(-12))
        }
        .frame(width: width, height: height + 10, alignment: .bottom)
    }
}

// MARK: - 吊灯罩

private struct LampShade: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.width * 0.18, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.width * 0.82, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}

// MARK: - 角色贴地

/// 按图片真实宽高比缩放，并把图片底边对齐到 frame 底部。
/// 之前用 scaledToFit + 居中 frame，立绘下方会留出一截透明/letterbox，看起来就是悬空。
struct GroundedSprite: View {
    let image: UIImage
    let maxWidth: CGFloat
    let maxHeight: CGFloat
    let pixel: Bool

    var body: some View {
        let aspect = image.size.width / max(1, image.size.height)
        let height = min(maxHeight, maxWidth / max(1, aspect))
        let width = height * aspect

        Image(uiImage: image)
            .resizable()
            .interpolation(pixel ? .none : .high)
            .frame(width: width, height: height)
            .frame(width: maxWidth, height: maxHeight, alignment: .bottom)
    }
}


// MARK: - 小盆栽

/// 角落里的绿植：浇一次水长大一点，浇满六次会开一朵小花
private struct RoomFloorPlant: View {
    let water: Int
    let night: Bool

    private var grow: CGFloat { 1 + CGFloat(min(water, 6)) * 0.055 }
    private var leafTop: Color { night ? Color(red: 0.32, green: 0.50, blue: 0.40) : Color(red: 0.38, green: 0.64, blue: 0.44) }
    private var leafBottom: Color { night ? Color(red: 0.20, green: 0.36, blue: 0.30) : Color(red: 0.22, green: 0.45, blue: 0.32) }

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.26 : 0.13))
                .frame(width: 22, height: 5)
                .offset(y: 2)
                .blur(radius: 1.4)

            // 叶子：四片，围着盆口散开
            ForEach(0..<4, id: \.self) { index in
                let angles: [Double] = [-40, -13, 14, 42]
                let offsets: [CGFloat] = [-8, -3, 3, 8]
                Capsule()
                    .fill(
                        LinearGradient(
                            colors: [leafTop, leafBottom],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                    )
                    .frame(width: 7.5, height: 21)
                    .rotationEffect(.degrees(angles[index]), anchor: .bottom)
                    .offset(x: offsets[index], y: -15)
            }

            if water >= 6 {
                ZStack {
                    ForEach(0..<5, id: \.self) { petal in
                        Circle()
                            .fill(Color(red: 0.96, green: 0.72, blue: 0.78))
                            .frame(width: 5.5, height: 5.5)
                            .offset(y: -3.6)
                            .rotationEffect(.degrees(Double(petal) * 72))
                    }
                    Circle()
                        .fill(Color(red: 0.98, green: 0.84, blue: 0.46))
                        .frame(width: 4, height: 4)
                }
                .offset(y: -38)
            }

            RoundedRectangle(cornerRadius: 1.2, style: .continuous)
                .fill(Color(red: 0.72, green: 0.46, blue: 0.36))
                .frame(width: 25, height: 4)
                .offset(y: -13)

            RoomFloorPotShape()
                .fill(
                    LinearGradient(
                        colors: [
                            Color(red: 0.80, green: 0.52, blue: 0.40),
                            Color(red: 0.66, green: 0.40, blue: 0.31)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: 24, height: 14)
        }
        .scaleEffect(grow, anchor: .bottom)
    }
}

private struct RoomFloorPotShape: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        let topInset = rect.width * 0.05
        let bottomInset = rect.width * 0.17
        path.move(to: CGPoint(x: rect.minX + topInset, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX - topInset, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX - bottomInset, y: rect.maxY))
        path.addLine(to: CGPoint(x: rect.minX + bottomInset, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}
