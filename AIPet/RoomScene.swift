import SwiftUI
import UIKit

// MARK: - 房间几何

/// 固定的房间比例：墙、地板、角色共用同一套基准线，避免各画各的
struct RoomLayout {
    let size: CGSize

    var w: CGFloat { size.width }
    var h: CGFloat { size.height }
    /// 墙和地板的分界线
    var floorY: CGFloat { h * 0.56 }
    /// 角色真正站立的地面线：在墙脚前方，而不是贴着墙脚站成一张贴纸
    var standY: CGFloat { floorY + (h - floorY) * 0.34 }
    var petH: CGFloat { min(h * 0.38, 180) }
    var petW: CGFloat { petH * 0.78 }
    var margin: CGFloat { max(14, w * 0.045) }
    var travel: CGFloat { max(1, w - petW - margin * 2) }
    /// 大门永远在房间最右侧；点击区和背景共用同一个坐标
    var doorCenterX: CGFloat { w * 0.95 }

    func left(_ unit: CGFloat) -> CGFloat { margin + unit * travel }
    func centerX(_ unit: CGFloat) -> CGFloat { left(unit) + petW / 2 }
}

/// 房间画布尺寸：屏幕只看到一屏，左右滑动能看完整间屋子。
/// 以后加新区域只需要继续加宽画布，不用重做页面结构。
enum RoomCanvas {
    static let minWidth: CGFloat = 1180
    static let height: CGFloat = 600
}

/// 房间里的几个落脚点。滑动之外再给一排小按钮，
/// 想直接去卧室、餐厨或玄关时不用盲滑。
enum RoomZone: String, CaseIterable, Identifiable {
    case bathroom
    case bedroom
    case balcony
    case living
    case dining
    case entry

    var id: String { rawValue }

    var title: String {
        switch self {
        case .bathroom: return "浴室"
        case .bedroom: return "卧室"
        case .balcony: return "阳台"
        case .living: return "客厅"
        case .dining: return "餐厨"
        case .entry: return "玄关"
        }
    }

    var icon: String {
        switch self {
        case .bathroom: return "drop.fill"
        case .bedroom: return "bed.double.fill"
        case .balcony: return "sun.max.fill"
        case .living: return "sofa.fill"
        case .dining: return "fork.knife"
        case .entry: return "door.left.hand.open"
        }
    }

    var anchor: CGFloat {
        switch self {
        case .bathroom: return 0.075
        case .bedroom: return 0.23
        case .balcony: return 0.43
        case .living: return 0.62
        case .dining: return 0.755
        case .entry: return 0.93
        }
    }
}

/// 可横向滑动的房间容器。默认把镜头放在屋子中间，
/// 这样一打开先看到客厅，往左是浴室和卧室，往右是餐厨和玄关。
struct RoomViewport<Content: View>: View {
    let height: CGFloat
    let minCanvasWidth: CGFloat
    private let content: (RoomLayout) -> Content

    init(height: CGFloat,
         minCanvasWidth: CGFloat,
         @ViewBuilder content: @escaping (RoomLayout) -> Content) {
        self.height = height
        self.minCanvasWidth = minCanvasWidth
        self.content = content
    }

    var body: some View {
        GeometryReader { geo in
            let width = max(geo.size.width, minCanvasWidth)
            let layout = RoomLayout(size: CGSize(width: width, height: height))
            ScrollViewReader { proxy in
                ZStack(alignment: .bottom) {
                    ScrollView(.horizontal, showsIndicators: false) {
                        ZStack(alignment: .topLeading) {
                            content(layout)

                            // 每个区域放一个隐形锚点，下面的小按钮靠它跳转
                            ForEach(RoomZone.allCases) { zone in
                                Color.clear
                                    .frame(width: 1, height: 1)
                                    .position(x: layout.w * zone.anchor, y: layout.floorY - 60)
                                    .id(zone.id)
                            }
                        }
                        .frame(width: width, height: height, alignment: .topLeading)
                    }
                    .defaultScrollAnchor(.center)
                    .scrollBounceBehavior(.basedOnSize)

                    RoomZoneBar { zone in
                        withAnimation(.easeInOut(duration: 0.36)) {
                            proxy.scrollTo(zone.id, anchor: .center)
                        }
                    }
                }
            }
        }
        .frame(height: height)
    }
}

/// 房间底部的区域跳转条：比纯手势更好找门，也让房间以后继续加宽时有导航。
private struct RoomZoneBar: View {
    var onSelect: (RoomZone) -> Void

    var body: some View {
        HStack(spacing: 2) {
            Image(systemName: "hand.draw.fill")
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(.white.opacity(0.55))
                .padding(.leading, 2)
                .padding(.trailing, 1)

            ForEach(RoomZone.allCases) { zone in
                Button {
                    onSelect(zone)
                } label: {
                    HStack(spacing: 3) {
                        Image(systemName: zone.icon)
                            .font(.system(size: 8.5, weight: .semibold))
                        Text(zone.title)
                            .font(.system(size: 9.5, weight: .semibold))
                    }
                    .foregroundStyle(.white.opacity(0.92))
                    .padding(.horizontal, 7)
                    .padding(.vertical, 5)
                    .background(Capsule().fill(.white.opacity(0.14)))
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 7)
        .padding(.vertical, 5)
        .background(
            Capsule()
                .fill(.black.opacity(0.34))
                .overlay(Capsule().strokeBorder(.white.opacity(0.18), lineWidth: 0.6))
        )
        .shadow(color: .black.opacity(0.16), radius: 8, y: 3)
        .padding(.bottom, 8)
        .accessibilityElement(children: .contain)
    }
}

/// 门是房间和外部世界的唯一出口：点它才算出家门。
struct RoomDoorHitArea: View {
    let layout: RoomLayout
    var action: () -> Void

    var body: some View {
        let width = min(layout.w * 0.17, 64)
        let height = layout.floorY * 0.76
        ZStack {
            Color.clear

            VStack(spacing: 2) {
                Image(systemName: "door.left.hand.open")
                    .font(.system(size: 11, weight: .semibold))
                Text("出门")
                    .font(.system(size: 8.5, weight: .semibold))
            }
            .foregroundStyle(.white.opacity(0.92))
            .padding(.horizontal, 8)
            .padding(.vertical, 5)
            .background(Capsule().fill(Color.black.opacity(0.30)))
            .offset(y: -height * 0.18)
            .allowsHitTesting(false)
        }
        .frame(width: width * 1.15, height: height)
        .contentShape(Rectangle())
        .onTapGesture { action() }
        .position(x: layout.doorCenterX, y: layout.floorY - height / 2)
        .accessibilityLabel(Text("出门"))
    }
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
    let weatherEmoji: String?
    let temperature: String?
    /// 绿植浇水次数（0…6），浇满会开花
    var plantWater: Int = 0
    /// 门牌号，例如「302」
    var doorPlate: String = "302"
    /// 门是否正在打开：回家和出门时让门有开合
    var doorOpen: Bool = false

    private var p: RoomPalette { .of(isNight) }

    private var isWetWeather: Bool {
        let key = (weatherEmoji ?? "").lowercased()
        return key.contains("雨") || key.contains("🌧") || key.contains("🌦") || key.contains("⛈") || key.contains("rain")
            || key.contains("雪") || key.contains("❄") || key.contains("🌨") || key.contains("snow")
    }

    var body: some View {
        ZStack(alignment: .topLeading) {
            wall
            wainscot
            floor
            baseboard
            window
            bedroomWindow
            bathroom
            bathroomPartition
            balcony
            door
            kitchen
            shelf
            tv
            wallArt
            clock
            pendant
            rug
            bed
            sofa
            coffeeTable
            diningSet
            desk
            entryCabinet
            if isWetWeather {
                RoomUmbrellaStand(night: isNight, palette: p)
                    .position(x: layout.w * 0.915, y: layout.standY - 27)
            }
            floorLamp
            plant
            doormat
            slippers
            laundry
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
        let x = layout.w * 0.755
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

    private var windowWidth: CGFloat { min(layout.w * 0.062, 74) }
    private var windowHeight: CGFloat { min(layout.floorY * 0.30, 66) }

    private var window: some View {
        RoomWindow(
            width: windowWidth,
            height: windowHeight,
            night: isNight,
            palette: p,
            weatherEmoji: weatherEmoji,
            temperature: temperature
        )
        .offset(x: layout.w * 0.03, y: max(36, layout.floorY - windowHeight - 104))
    }

    /// 卧室窗：床上方也要有一扇见光的窗
    private var bedroomWindow: some View {
        let w = min(layout.w * 0.095, 108)
        let h = min(layout.floorY * 0.64, 138)
        return RoomWindow(
            width: w,
            height: h,
            night: isNight,
            palette: p,
            weatherEmoji: weatherEmoji,
            temperature: temperature
        )
        .position(x: layout.w * 0.23, y: layout.floorY - h / 2 - 12)
    }

    private var bathroom: some View {
        RoomBathroom(width: min(layout.w * 0.11, 128), night: isNight, palette: p)
            .position(x: layout.w * 0.075, y: layout.floorY - 82)
    }

    private var bathroomPartition: some View {
        RoomBathroomPartition(height: layout.floorY, night: isNight, palette: p)
            .position(x: layout.w * 0.155, y: layout.floorY / 2)
    }

    /// 客厅和卧室之间隔出来的小阳台，直接做成落地玻璃和一段瓷砖地面
    private var balcony: some View {
        RoomBalcony(width: min(layout.w * 0.16, 190), night: isNight, palette: p)
            .position(x: layout.w * 0.43, y: layout.floorY - 110)
    }

    private var doorWidth: CGFloat { min(layout.w * 0.17, 64) }
    private var doorHeight: CGFloat { layout.floorY * 0.76 }
    private var doorCenterX: CGFloat { layout.doorCenterX }

    private var door: some View {
        RoomDoor(
            width: doorWidth,
            height: doorHeight,
            night: isNight,
            palette: p,
            plate: doorPlate,
            open: doorOpen
        )
        .position(x: doorCenterX, y: layout.floorY - doorHeight / 2)
    }

    private var kitchenWidth: CGFloat { min(layout.w * 0.14, 58) }
    private var kitchenCenterX: CGFloat { layout.w * 0.845 }

    private var kitchen: some View {
        RoomKitchen(width: kitchenWidth, night: isNight, palette: p)
            .position(x: kitchenCenterX, y: layout.floorY - 40)
    }

    private var shelfWidth: CGFloat { min(layout.w * 0.15, 54) }

    private var shelf: some View {
        RoomShelf(width: shelfWidth, height: 84, night: isNight, palette: p)
            .position(x: layout.w * 0.62, y: layout.floorY - 130)
    }

    private var tv: some View {
        RoomTV(
            width: min(layout.w * 0.11, 40),
            height: 24,
            night: isNight,
            palette: p
        )
        .position(x: layout.w * 0.82, y: layout.floorY - 195)
    }

    private var wallArt: some View {
        RoomWallArt(width: min(layout.w * 0.11, 40), height: 30, night: isNight, palette: p)
            .position(x: layout.w * 0.57, y: layout.floorY * 0.28)
    }

    private var clock: some View {
        RoomClock(diameter: 23, night: isNight, palette: p)
            .position(x: layout.w * 0.65, y: layout.floorY - 250)
    }

    private var rug: some View {
        let width = min(layout.w * 0.30, 230)
        let height = (layout.h - layout.floorY) * 0.80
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
        .position(x: layout.w * 0.62, y: layout.floorY + 2 + height / 2)
        .shadow(color: .black.opacity(isNight ? 0.22 : 0.08), radius: 5, y: 2)
    }

    private var plant: some View {
        RoomFloorPlant(water: plantWater, night: isNight)
            .frame(width: 34, height: 44)
            .position(x: layout.w * 0.04, y: layout.standY + 10)
    }

    private var bed: some View {
        let width = min(layout.w * 0.37, 130)
        return RoomBed(width: width, night: isNight, palette: p)
            .position(x: layout.w * 0.23, y: layout.standY - 12 - 18)
    }

    private var sofa: some View {
        RoomSofa(
            width: min(layout.w * 0.24, 85),
            night: isNight,
            palette: p
        )
        .position(x: layout.w * 0.62, y: layout.standY - 8)
    }

    private var coffeeTable: some View {
        RoomCoffeeTable(
            width: min(layout.w * 0.13, 46),
            night: isNight,
            palette: p
        )
        .position(x: layout.w * 0.62, y: layout.standY + 42)
    }

    /// 卧室和客厅之间的梳妆台，补上“正常住人”的生活痕迹
    private var desk: some View {
        RoomDesk(
            width: min(layout.w * 0.062, 72),
            night: isNight,
            palette: p
        )
        .position(x: layout.w * 0.315, y: layout.standY - 26)
    }

    /// 沙发和厨房之间的小餐桌；一个人住也够两个人挤一挤
    private var diningSet: some View {
        RoomDiningSet(
            width: min(layout.w * 0.10, 86),
            night: isNight,
            palette: p
        )
        .position(x: layout.w * 0.755, y: layout.standY - 8)
    }

    /// 门边的鞋柜和挂钩，让玄关不再只是一块空地
    private var entryCabinet: some View {
        RoomEntryCabinet(
            width: min(layout.w * 0.055, 36),
            night: isNight,
            palette: p
        )
        .position(x: layout.w * 0.89, y: layout.standY - 30)
    }

    private var floorLamp: some View {
        RoomFloorLamp(night: isNight, palette: p)
            .position(x: layout.w * 0.69, y: layout.standY + 6)
    }

    private var doormat: some View {
        RoomDoormat(night: isNight, palette: p)
            .frame(width: min(layout.w * 0.14, 48), height: 16)
            .position(x: doorCenterX, y: layout.floorY + 24)
    }

    private var slippers: some View {
        RoomSlippers(night: isNight, palette: p)
            .position(x: layout.w * 0.20, y: layout.standY + 52)
    }

    private var laundry: some View {
        RoomLaundryBasket(night: isNight, palette: p)
            .position(x: layout.w * 0.43, y: layout.standY + 52)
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
                .position(x: layout.w * 0.69, y: layout.floorY - 130)

                // 吊灯的光锥和地面光斑：灯不是只亮一个灯泡，而是真的照到房间里
                RadialGradient(
                    colors: [p.warm.opacity(0.22), .clear],
                    center: .center,
                    startRadius: 0,
                    endRadius: 70
                )
                .frame(width: 140, height: 140)
                .position(x: layout.w * 0.69, y: 55)

                Path { path in
                    path.move(to: CGPoint(x: layout.w * 0.69 - 16, y: 48))
                    path.addLine(to: CGPoint(x: layout.w * 0.69 + 16, y: 48))
                    path.addLine(to: CGPoint(x: layout.w * 0.69 + 42, y: layout.floorY + 12))
                    path.addLine(to: CGPoint(x: layout.w * 0.69 - 42, y: layout.floorY + 12))
                    path.closeSubpath()
                }
                .fill(p.warm.opacity(0.10))
                .blur(radius: 12)

                Ellipse()
                    .fill(p.warm.opacity(0.13))
                    .frame(width: 118, height: 24)
                    .position(x: layout.w * 0.69, y: layout.floorY + 24)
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

            if isRainy {
                rainGlass
            }
            if isSnowy {
                snowGlass
            }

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

    private var weatherKey: String { weatherEmoji ?? "" }

    private var isRainy: Bool {
        let key = weatherKey.lowercased()
        return key.contains("雨") || key.contains("🌧") || key.contains("🌦") || key.contains("⛈") || key.contains("rain")
    }

    private var isSnowy: Bool {
        let key = weatherKey.lowercased()
        return key.contains("雪") || key.contains("❄") || key.contains("🌨") || key.contains("snow")
    }

    /// 下雨时玻璃上会往下滑水痕
    private var rainGlass: some View {
        TimelineView(.animation(minimumInterval: 0.08)) { timeline in
            Canvas { context, size in
                let t = timeline.date.timeIntervalSinceReferenceDate
                for i in 0..<16 {
                    let x = size.width * CGFloat(0.04 + 0.92 * ((Double(i) * 0.173).truncatingRemainder(dividingBy: 1)))
                    let speed = 0.45 + Double(i % 5) * 0.09
                    let phase = (t * speed + Double(i) * 0.31).truncatingRemainder(dividingBy: 1)
                    let y = size.height * CGFloat(phase)
                    var drop = Path()
                    drop.move(to: CGPoint(x: x, y: y))
                    drop.addLine(to: CGPoint(x: x - 1.1, y: y + 8))
                    context.stroke(drop, with: .color(.white.opacity(night ? 0.26 : 0.42)), lineWidth: 0.7)
                }
            }
        }
        .allowsHitTesting(false)
    }

    /// 下雪时玻璃前会有慢慢飘的雪点
    private var snowGlass: some View {
        TimelineView(.animation(minimumInterval: 0.12)) { timeline in
            Canvas { context, size in
                let t = timeline.date.timeIntervalSinceReferenceDate
                for i in 0..<14 {
                    let baseX = Double(i) * 0.213
                    let sway = 0.03 * sin(t * 0.6 + Double(i))
                    let x = size.width * CGFloat((baseX + sway).truncatingRemainder(dividingBy: 1))
                    let speed = 0.10 + Double(i % 4) * 0.025
                    let phase = (t * speed + Double(i) * 0.19).truncatingRemainder(dividingBy: 1)
                    let y = size.height * CGFloat(phase)
                    let radius = CGFloat(0.7 + Double(i % 3) * 0.35)
                    context.fill(
                        Path(ellipseIn: CGRect(x: x, y: y, width: radius * 2, height: radius * 2)),
                        with: .color(.white.opacity(night ? 0.50 : 0.72))
                    )
                }
            }
        }
        .allowsHitTesting(false)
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
        TimelineView(.periodic(from: AppClock.now, by: 20)) { context in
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

// MARK: - 客厅

/// 双人小沙发：奶油色坐垫 + 雾蓝靠背，和房间的蓝白底色是一套
private struct RoomSofa: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private var h: CGFloat { max(46, width * 0.64) }

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.30 : 0.14))
                .frame(width: width * 0.96, height: 10)
                .offset(y: 7)
                .blur(radius: 5)

            // 木脚
            HStack(spacing: width * 0.58) {
                Capsule().fill(palette.woodDark.opacity(0.85)).frame(width: 4, height: 9)
                Capsule().fill(palette.woodDark.opacity(0.85)).frame(width: 4, height: 9)
            }
            .offset(y: -2)

            // 靠背
            RoundedRectangle(cornerRadius: h * 0.22, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [
                            palette.curtainBottom.opacity(night ? 0.60 : 0.96),
                            palette.rug.opacity(night ? 0.52 : 0.86)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: h * 0.78)
                .overlay(
                    RoundedRectangle(cornerRadius: h * 0.22, style: .continuous)
                        .strokeBorder(Color.white.opacity(night ? 0.10 : 0.46), lineWidth: 1.2)
                )
                .offset(y: -h * 0.12)

            // 两个靠垫
            HStack(spacing: width * 0.05) {
                RoundedRectangle(cornerRadius: 6, style: .continuous)
                    .fill(palette.trim.opacity(night ? 0.28 : 0.82))
                    .frame(width: width * 0.34, height: h * 0.34)
                RoundedRectangle(cornerRadius: 6, style: .continuous)
                    .fill(palette.bedOuter.opacity(night ? 0.50 : 0.78))
                    .frame(width: width * 0.30, height: h * 0.32)
            }
            .offset(y: -h * 0.48)

            // 坐垫
            RoundedRectangle(cornerRadius: h * 0.20, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.trim, palette.curtainTop.opacity(night ? 0.55 : 0.92)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width * 0.88, height: h * 0.30)
                .overlay(
                    RoundedRectangle(cornerRadius: h * 0.20, style: .continuous)
                        .strokeBorder(Color.white.opacity(night ? 0.08 : 0.55), lineWidth: 1)
                )
                .offset(y: -h * 0.18)

            // 扶手
            HStack(spacing: width * 0.78) {
                RoundedRectangle(cornerRadius: 5, style: .continuous)
                    .fill(palette.curtainBottom.opacity(night ? 0.62 : 0.94))
                    .frame(width: width * 0.11, height: h * 0.48)
                RoundedRectangle(cornerRadius: 5, style: .continuous)
                    .fill(palette.curtainBottom.opacity(night ? 0.62 : 0.94))
                    .frame(width: width * 0.11, height: h * 0.48)
            }
            .offset(y: -h * 0.28)

            // 搭在扶手上的小毯子
            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(palette.bedBlanket.opacity(night ? 0.52 : 0.82))
                .frame(width: width * 0.18, height: h * 0.30)
                .rotationEffect(.degrees(5))
                .offset(x: -width * 0.36, y: -h * 0.24)
        }
        .frame(width: width, height: h + 10, alignment: .bottom)
    }
}

/// 浴室：最左边的一小块干湿区，窗下放洗手台和马桶
private struct RoomBathroom: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private var porcelain: Color {
        Color.white.opacity(night ? 0.52 : 0.94)
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            // 防滑垫
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(palette.cool.opacity(night ? 0.22 : 0.34))
                .frame(width: width * 1.02, height: 12)
                .overlay(
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .strokeBorder(Color.white.opacity(night ? 0.10 : 0.38), lineWidth: 1)
                )

            // 马桶：水箱、坐圈、底座
            VStack(spacing: -2) {
                RoundedRectangle(cornerRadius: 4, style: .continuous)
                    .fill(porcelain)
                    .frame(width: width * 0.24, height: 17)
                    .overlay(
                        Capsule().fill(palette.trim.opacity(0.7)).frame(width: 7, height: 2).offset(y: -5)
                    )
                Ellipse()
                    .fill(porcelain)
                    .frame(width: width * 0.30, height: 12)
                    .overlay(Ellipse().fill(palette.cool.opacity(night ? 0.22 : 0.30)).padding(3))
                RoundedRectangle(cornerRadius: 3, style: .continuous)
                    .fill(porcelain.opacity(0.88))
                    .frame(width: width * 0.17, height: 9)
            }
            .offset(x: -width * 0.19, y: -3)

            // 洗手台：镜子、盆、柱脚
            VStack(spacing: 2) {
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [
                                Color.white.opacity(night ? 0.20 : 0.72),
                                palette.cool.opacity(night ? 0.26 : 0.48)
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .frame(width: width * 0.27, height: 30)
                    .overlay(
                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                            .strokeBorder(palette.trim.opacity(0.8), lineWidth: 2)
                    )
                Ellipse()
                    .fill(porcelain)
                    .frame(width: width * 0.29, height: 9)
                RoundedRectangle(cornerRadius: 3, style: .continuous)
                    .fill(porcelain.opacity(0.86))
                    .frame(width: width * 0.10, height: 23)
            }
            .offset(x: width * 0.24, y: -3)

            // 挂在墙上的毛巾
            RoundedRectangle(cornerRadius: 2, style: .continuous)
                .fill(palette.bedBlanket.opacity(night ? 0.44 : 0.78))
                .frame(width: 13, height: 24)
                .overlay(
                    Capsule().fill(palette.woodDark.opacity(0.7)).frame(width: 19, height: 2).offset(y: -14)
                )
                .offset(x: width * 0.45, y: -64)

            // 淋浴头
            Capsule()
                .fill(palette.trim.opacity(night ? 0.55 : 0.86))
                .frame(width: 2, height: 26)
                .offset(x: -width * 0.44, y: -104)
            Circle()
                .fill(palette.trim.opacity(night ? 0.62 : 0.92))
                .frame(width: 12, height: 5)
                .offset(x: -width * 0.44, y: -91)
        }
        .frame(width: width, height: 170, alignment: .bottom)
    }
}

/// 客厅和卧室之间的封闭小阳台：落地玻璃、海景、洗衣机和晾衣架。
/// 不放角色，只当背景；小鲸可以走到玻璃前吹风。
private struct RoomBalcony: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private let height: CGFloat = 220

    private var skyTop: Color {
        night ? Color(red: 0.05, green: 0.09, blue: 0.19)
              : Color(red: 0.67, green: 0.85, blue: 0.94)
    }
    private var skyBottom: Color {
        night ? Color(red: 0.16, green: 0.21, blue: 0.33)
              : Color(red: 0.98, green: 0.87, blue: 0.73)
    }
    private var seaTop: Color {
        night ? Color(red: 0.10, green: 0.22, blue: 0.36)
              : Color(red: 0.44, green: 0.73, blue: 0.80)
    }
    private var seaBottom: Color {
        night ? Color(red: 0.06, green: 0.14, blue: 0.25)
              : Color(red: 0.30, green: 0.57, blue: 0.66)
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            // 窗外：天空、海平线和远处的小岛
            VStack(spacing: 0) {
                LinearGradient(colors: [skyTop, skyBottom], startPoint: .top, endPoint: .bottom)
                    .frame(height: height * 0.64)
                ZStack(alignment: .top) {
                    LinearGradient(colors: [seaTop, seaBottom], startPoint: .top, endPoint: .bottom)
                    Rectangle()
                        .fill(Color.white.opacity(night ? 0.25 : 0.52))
                        .frame(height: 1)
                }
                .frame(height: height * 0.36)
            }
            .frame(width: width, height: height)
            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))

            Capsule()
                .fill(night ? Color.black.opacity(0.28) : Color(red: 0.34, green: 0.52, blue: 0.52).opacity(0.55))
                .frame(width: width * 0.30, height: 7)
                .offset(x: width * 0.22, y: -height * 0.33)

            // 玻璃分格
            ForEach(1..<3, id: \.self) { index in
                Rectangle()
                    .fill(Color.white.opacity(night ? 0.20 : 0.58))
                    .frame(width: 1.2, height: height)
                    .position(x: width * CGFloat(index) / 3, y: height / 2)
            }
            Rectangle()
                .fill(Color.white.opacity(night ? 0.16 : 0.44))
                .frame(width: width, height: 1)
                .position(x: width / 2, y: height * 0.58)

            // 阳台地砖
            Rectangle()
                .fill(
                    LinearGradient(
                        colors: [
                            night ? palette.cool.opacity(0.34) : Color(red: 0.82, green: 0.88, blue: 0.87),
                            night ? palette.cool.opacity(0.20) : Color(red: 0.68, green: 0.79, blue: 0.79)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: 24)
                .overlay(
                    Canvas { context, size in
                        var x: CGFloat = 0
                        while x < size.width {
                            context.fill(
                                Path(CGRect(x: x, y: 0, width: 0.7, height: size.height)),
                                with: .color(Color.white.opacity(night ? 0.08 : 0.32))
                            )
                            x += 18
                        }
                        var y: CGFloat = 0
                        while y < size.height {
                            context.fill(
                                Path(CGRect(x: 0, y: y, width: size.width, height: 0.7)),
                                with: .color(Color.white.opacity(night ? 0.06 : 0.26))
                            )
                            y += 10
                        }
                    }
                )
                .overlay(alignment: .top) {
                    Rectangle().fill(Color.white.opacity(night ? 0.12 : 0.48)).frame(height: 1.5)
                }

            // 洗衣机：圆门、旋钮和一点点洗衣液
            ZStack(alignment: .top) {
                RoundedRectangle(cornerRadius: 5, style: .continuous)
                    .fill(night ? palette.trim.opacity(0.34) : Color.white.opacity(0.92))
                    .frame(width: 44, height: 56)
                    .overlay(
                        RoundedRectangle(cornerRadius: 5, style: .continuous)
                            .strokeBorder(Color.white.opacity(night ? 0.14 : 0.65), lineWidth: 1)
                    )
                Circle()
                    .fill(night ? palette.cool.opacity(0.22) : Color(red: 0.62, green: 0.80, blue: 0.82))
                    .frame(width: 25, height: 25)
                    .overlay(Circle().strokeBorder(Color.white.opacity(night ? 0.20 : 0.62), lineWidth: 2))
                    .offset(y: 17)
                Capsule()
                    .fill(palette.woodDark.opacity(0.70))
                    .frame(width: 14, height: 2)
                    .offset(y: 6)
                HStack(spacing: 3) {
                    Circle().fill(palette.warm.opacity(0.75)).frame(width: 3.5, height: 3.5)
                    Circle().fill(palette.cool.opacity(0.75)).frame(width: 3.5, height: 3.5)
                }
                .offset(y: 5)
            }
            .frame(width: 44, height: 56)
            .offset(x: -width * 0.30, y: -4)

            // 晾衣架：两根杆子和两件小衣服
            ZStack(alignment: .top) {
                Capsule()
                    .fill(palette.trim.opacity(night ? 0.52 : 0.88))
                    .frame(width: width * 0.34, height: 1.6)
                Capsule()
                    .fill(palette.trim.opacity(night ? 0.52 : 0.88))
                    .frame(width: 1.4, height: 54)
                    .offset(x: -width * 0.15, y: 27)
                Capsule()
                    .fill(palette.trim.opacity(night ? 0.52 : 0.88))
                    .frame(width: 1.4, height: 54)
                    .offset(x: width * 0.15, y: 27)
                RoundedRectangle(cornerRadius: 2, style: .continuous)
                    .fill(palette.bedBlanket.opacity(night ? 0.36 : 0.80))
                    .frame(width: 17, height: 27)
                    .offset(x: -width * 0.08, y: 9)
                RoundedRectangle(cornerRadius: 2, style: .continuous)
                    .fill(Color.white.opacity(night ? 0.26 : 0.82))
                    .frame(width: 13, height: 21)
                    .offset(x: width * 0.05, y: 10)
            }
            .frame(width: width * 0.34, height: 56, alignment: .top)
            .offset(x: width * 0.25, y: -4)

            // 阳台上的两盆小绿植
            HStack(alignment: .bottom, spacing: 7) {
                balconyPot(leaf: Color(red: 0.36, green: 0.58, blue: 0.40), pot: palette.warm)
                balconyPot(leaf: Color(red: 0.42, green: 0.66, blue: 0.48), pot: palette.cool)
            }
            .offset(x: width * 0.05, y: -26)

            // 窗框：最后压一层，让玻璃和墙有明确边界
            RoundedRectangle(cornerRadius: 8, style: .continuous)
                .strokeBorder(Color.white.opacity(night ? 0.18 : 0.72), lineWidth: 4)
        }
        .frame(width: width, height: height, alignment: .bottom)
        .shadow(color: .black.opacity(night ? 0.26 : 0.10), radius: 7, y: 3)
    }

    private func balconyPot(leaf: Color, pot: Color) -> some View {
        VStack(spacing: -2) {
            HStack(spacing: 2) {
                Capsule().fill(leaf.opacity(night ? 0.58 : 0.92)).frame(width: 7, height: 17).rotationEffect(.degrees(-18))
                Capsule().fill(leaf.opacity(night ? 0.50 : 0.84)).frame(width: 6, height: 14).rotationEffect(.degrees(15))
            }
            RoomPlantPotShape()
                .fill(pot.opacity(night ? 0.48 : 0.86))
                .frame(width: 16, height: 13)
        }
    }
}

private struct RoomPlantPotShape: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.minX + rect.width * 0.14, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX - rect.width * 0.14, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}

/// 浴室和卧室之间的隔断，顺便挡住马桶视线
private struct RoomBathroomPartition: View {
    let height: CGFloat
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .top) {
            Rectangle()
                .fill(
                    LinearGradient(
                        colors: [
                            palette.wallBottom.opacity(night ? 0.72 : 0.96),
                            palette.wainscot.opacity(night ? 0.72 : 0.96)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: 12, height: height)
                .overlay(
                    Rectangle()
                        .fill(Color.black.opacity(night ? 0.22 : 0.08))
                        .frame(width: 2, height: height)
                        .offset(x: 5)
                )

            Rectangle()
                .fill(palette.trim.opacity(0.9))
                .frame(width: 16, height: 5)

            Text("浴室")
                .font(.system(size: 8, weight: .semibold))
                .foregroundStyle(PetTheme.deep.opacity(0.55))
                .padding(.horizontal, 5)
                .padding(.vertical, 3)
                .background(Capsule().fill(Color.white.opacity(night ? 0.22 : 0.72)))
                .offset(y: 62)
        }
        .frame(width: 16, height: height, alignment: .top)
    }
}

/// 梳妆台：卧室和客厅的过渡，也让房间更像有人长期住
private struct RoomDesk: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private var h: CGFloat { 58 }

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.24 : 0.10))
                .frame(width: width * 1.05, height: 7)
                .offset(y: 4)
                .blur(radius: 4)

            HStack(spacing: width * 0.68) {
                Capsule().fill(palette.woodDark.opacity(0.82)).frame(width: 3, height: h * 0.52)
                Capsule().fill(palette.woodDark.opacity(0.82)).frame(width: 3, height: h * 0.52)
            }
            .offset(y: -h * 0.16)

            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.wood, palette.woodDark.opacity(night ? 0.72 : 0.88)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: 6)
                .offset(y: -h * 0.54)

            // 小镜子
            RoundedRectangle(cornerRadius: 8, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [
                            Color.white.opacity(night ? 0.22 : 0.74),
                            palette.cool.opacity(night ? 0.28 : 0.48)
                        ],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .frame(width: width * 0.34, height: 28)
                .overlay(
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .strokeBorder(palette.wood.opacity(0.85), lineWidth: 2)
                )
                .offset(y: -h * 1.16)

            // 桌上一只小瓶和一支口红
            Capsule()
                .fill(palette.cool.opacity(0.85))
                .frame(width: 5, height: 13)
                .offset(x: -width * 0.22, y: -h * 0.58)
            Capsule()
                .fill(palette.bedBlanket.opacity(0.9))
                .frame(width: 3, height: 8)
                .offset(x: width * 0.18, y: -h * 0.57)
        }
        .frame(width: width, height: h + 10, alignment: .bottom)
    }
}

/// 小餐桌：一个人吃饭，也给来串门的人留个位置
private struct RoomDiningSet: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private var h: CGFloat { 52 }

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.24 : 0.10))
                .frame(width: width * 1.28, height: 8)
                .offset(y: 4)
                .blur(radius: 4)

            // 两把小圆凳
            HStack(spacing: width * 0.82) {
                Circle()
                    .fill(palette.bedOuter.opacity(night ? 0.50 : 0.88))
                    .frame(width: width * 0.23, height: 7)
                    .overlay(
                        Capsule().fill(palette.woodDark.opacity(0.8)).frame(width: 3, height: 14).offset(y: 8)
                    )
                Circle()
                    .fill(palette.bedOuter.opacity(night ? 0.50 : 0.88))
                    .frame(width: width * 0.23, height: 7)
                    .overlay(
                        Capsule().fill(palette.woodDark.opacity(0.8)).frame(width: 3, height: 14).offset(y: 8)
                    )
            }
            .offset(y: -2)

            // 桌腿
            HStack(spacing: width * 0.50) {
                Capsule().fill(palette.woodDark.opacity(0.85)).frame(width: 3, height: h * 0.50)
                Capsule().fill(palette.woodDark.opacity(0.85)).frame(width: 3, height: h * 0.50)
            }
            .offset(y: -h * 0.18)

            // 桌面
            Ellipse()
                .fill(
                    LinearGradient(
                        colors: [palette.wood, palette.woodDark.opacity(night ? 0.68 : 0.88)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: 9)
                .offset(y: -h * 0.52)
                .shadow(color: .black.opacity(night ? 0.25 : 0.10), radius: 4, y: 2)

            // 一只碗和一杯水
            Circle()
                .fill(palette.trim.opacity(night ? 0.52 : 0.92))
                .frame(width: width * 0.18, height: 5)
                .offset(x: -width * 0.18, y: -h * 0.58)
            RoundedRectangle(cornerRadius: 2, style: .continuous)
                .fill(Color.white.opacity(night ? 0.36 : 0.90))
                .frame(width: 6, height: 8)
                .offset(x: width * 0.18, y: -h * 0.60)
        }
        .frame(width: width * 1.35, height: h + 10, alignment: .bottom)
    }
}

/// 玄关鞋柜：门边有放鞋、挂包的地方，才像真的从这扇门进出
/// 雨雪天放在门边的伞桶：让天气不只停在窗外
private struct RoomUmbrellaStand: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.26 : 0.10))
                .frame(width: 28, height: 5)
                .offset(y: 3)
                .blur(radius: 3)

            // 伞桶
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.trim, palette.trim.opacity(night ? 0.58 : 0.76)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: 18, height: 25)
                .overlay(
                    Capsule()
                        .fill(Color.white.opacity(night ? 0.14 : 0.32))
                        .frame(width: 13, height: 2)
                        .offset(y: -5)
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .strokeBorder(palette.woodDark.opacity(0.16), lineWidth: 0.8)
                )

            // 收好的伞：深蓝伞面、白束带、木柄
            ZStack(alignment: .bottom) {
                Capsule()
                    .fill(palette.woodDark.opacity(0.85))
                    .frame(width: 2, height: 43)
                    .offset(y: -5)

                RoundedRectangle(cornerRadius: 4, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [
                                palette.bedBlanket.opacity(night ? 0.62 : 0.92),
                                palette.bedBlanket.opacity(night ? 0.38 : 0.68)
                            ],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                    )
                    .frame(width: 11, height: 35)
                    .offset(y: -9)

                Capsule()
                    .fill(Color.white.opacity(night ? 0.30 : 0.62))
                    .frame(width: 12, height: 2)
                    .offset(y: -20)

                // 弯手柄
                Circle()
                    .trim(from: 0.05, to: 0.72)
                    .stroke(palette.woodDark.opacity(0.9), style: StrokeStyle(lineWidth: 2, lineCap: .round))
                    .frame(width: 9, height: 9)
                    .rotationEffect(.degrees(18))
                    .offset(y: -48)
            }
            .rotationEffect(.degrees(11), anchor: .bottom)
            .offset(x: 3, y: -17)
        }
        .frame(width: 32, height: 58, alignment: .bottom)
    }
}

private struct RoomEntryCabinet: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private var h: CGFloat { 66 }

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.24 : 0.10))
                .frame(width: width * 1.12, height: 6)
                .offset(y: 3)
                .blur(radius: 3)

            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.wood, palette.woodDark.opacity(night ? 0.70 : 0.86)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: h)
                .overlay(
                    VStack(spacing: 12) {
                        Capsule().fill(palette.woodDark.opacity(0.45)).frame(width: width * 0.78, height: 1)
                        Capsule().fill(palette.woodDark.opacity(0.45)).frame(width: width * 0.78, height: 1)
                    }
                )
                .overlay(
                    VStack(spacing: 2) {
                        Circle().fill(palette.trim.opacity(0.9)).frame(width: 3, height: 3)
                        Spacer(minLength: 0)
                        Circle().fill(palette.trim.opacity(0.9)).frame(width: 3, height: 3)
                    }
                    .padding(.vertical, 12)
                )

            // 挂钩上的帆布包
            RoundedRectangle(cornerRadius: 3, style: .continuous)
                .fill(palette.bedBlanket.opacity(night ? 0.54 : 0.84))
                .frame(width: width * 0.44, height: 22)
                .overlay(
                    Capsule().fill(palette.woodDark.opacity(0.75)).frame(width: 2, height: 12).offset(y: -14)
                )
                .offset(x: width * 0.55, y: -h * 0.58)
        }
        .frame(width: width * 1.25, height: h + 10, alignment: .bottom)
    }
}

/// 茶几：矮木桌，上面放杯子和一本书
private struct RoomCoffeeTable: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private var h: CGFloat { max(20, width * 0.52) }

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.26 : 0.12))
                .frame(width: width, height: 7)
                .offset(y: 5)
                .blur(radius: 4)

            HStack(spacing: width * 0.62) {
                Capsule().fill(palette.woodDark.opacity(0.8)).frame(width: 3, height: h * 0.58)
                Capsule().fill(palette.woodDark.opacity(0.8)).frame(width: 3, height: h * 0.58)
            }
            .offset(y: -h * 0.12)

            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.wood, palette.woodDark.opacity(night ? 0.68 : 0.86)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: 6)
                .offset(y: -h * 0.50)

            // 杯子
            RoundedRectangle(cornerRadius: 2, style: .continuous)
                .fill(Color.white.opacity(night ? 0.38 : 0.92))
                .frame(width: 8, height: 8)
                .offset(x: -width * 0.18, y: -h * 0.50 - 5)
            // 书
            RoundedRectangle(cornerRadius: 1.5, style: .continuous)
                .fill(palette.bedBlanket.opacity(night ? 0.48 : 0.9))
                .frame(width: 15, height: 4)
                .rotationEffect(.degrees(-3))
                .offset(x: width * 0.18, y: -h * 0.50 - 3)
        }
        .frame(width: width, height: h, alignment: .bottom)
    }
}

/// 沙发边的落地灯：夜里会给客厅一小圈暖光
private struct RoomFloorLamp: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .bottom) {
            if night {
                Circle()
                    .fill(palette.warm.opacity(0.18))
                    .frame(width: 62, height: 62)
                    .blur(radius: 18)
                    .offset(y: -48)
            }

            Ellipse()
                .fill(Color.black.opacity(night ? 0.28 : 0.12))
                .frame(width: 24, height: 6)
                .offset(y: 4)
                .blur(radius: 3)

            Capsule()
                .fill(palette.woodDark.opacity(0.9))
                .frame(width: 2, height: 54)
                .offset(y: -27)

            Ellipse()
                .fill(palette.woodDark.opacity(0.9))
                .frame(width: 18, height: 5)

            // 灯罩
            RoomLampShadeShape()
                .fill(
                    LinearGradient(
                        colors: [
                            palette.warm.opacity(night ? 0.92 : 0.80),
                            palette.warm.opacity(night ? 0.58 : 0.48)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: 22, height: 16)
                .overlay(
                    RoomLampShadeShape()
                        .stroke(Color.white.opacity(0.40), lineWidth: 0.8)
                )
                .offset(y: -58)
        }
        .frame(width: 64, height: 78, alignment: .bottom)
    }
}

private struct RoomLampShadeShape: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.minX + rect.width * 0.22, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX - rect.width * 0.22, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}

/// 壁挂电视：给沙发一个朝向，客厅才成立
private struct RoomTV: View {
    let width: CGFloat
    let height: CGFloat
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 2, style: .continuous)
                .fill(Color.black.opacity(night ? 0.36 : 0.16))
                .frame(width: width + 5, height: height + 5)
                .offset(x: 2, y: 3)
                .blur(radius: 3)

            RoundedRectangle(cornerRadius: 2.5, style: .continuous)
                .fill(Color(red: 0.13, green: 0.14, blue: 0.17))
                .frame(width: width, height: height)
                .overlay(
                    RoundedRectangle(cornerRadius: 2, style: .continuous)
                        .fill(
                            LinearGradient(
                                colors: [
                                    Color(red: 0.30, green: 0.42, blue: 0.53).opacity(night ? 0.55 : 0.78),
                                    Color(red: 0.10, green: 0.14, blue: 0.19)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        .padding(2.2)
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 2.5, style: .continuous)
                        .stroke(Color.white.opacity(0.18), lineWidth: 0.7)
                )

            // 电视里的微光
            Capsule()
                .fill(Color.white.opacity(night ? 0.24 : 0.38))
                .frame(width: width * 0.22, height: 1.2)
                .offset(x: -width * 0.16, y: height * 0.24)
        }
        .frame(width: width, height: height)
    }
}

// MARK: - 玄关与厨房

/// 家里真正的一扇门：门套、门板、门把手、猫眼、门牌和门缝光。
private struct RoomDoor: View {
    let width: CGFloat
    let height: CGFloat
    let night: Bool
    let palette: RoomPalette
    let plate: String
    let open: Bool

    var body: some View {
        ZStack(alignment: .bottom) {
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill(Color.black.opacity(night ? 0.34 : 0.16))
                .frame(width: width + 8, height: height + 8)
                .offset(x: 5, y: 5)
                .blur(radius: 7)

            // 门套
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.trim, palette.trim.opacity(night ? 0.72 : 0.92)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: height)

            // 门洞：门打开时露出的屋里暗部
            RoundedRectangle(cornerRadius: 3, style: .continuous)
                .fill(Color.black.opacity(open ? 0.58 : 0.18))
                .frame(width: width - 10, height: height - 10)

            // 门缝里漏进来的暖光
            LinearGradient(
                colors: [palette.warm.opacity(open ? 0.42 : 0), .clear],
                startPoint: .leading,
                endPoint: .trailing
            )
            .frame(width: width - 10, height: height - 10)
            .blur(radius: 8)
            .opacity(open ? 1 : 0)

            // 门扇：把手、猫眼和门牌都跟着门一起绕左边门轴转开
            ZStack(alignment: .bottom) {
                // 门板
                RoundedRectangle(cornerRadius: 3, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [palette.wood.opacity(night ? 0.72 : 1), palette.woodDark.opacity(night ? 0.82 : 1)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .frame(width: width - 10, height: height - 10)

                // 两块凹板
                VStack(spacing: 10) {
                    ForEach(0..<2, id: \.self) { _ in
                        RoundedRectangle(cornerRadius: 3, style: .continuous)
                            .stroke(Color.black.opacity(night ? 0.22 : 0.12), lineWidth: 1.2)
                            .background(
                                RoundedRectangle(cornerRadius: 3, style: .continuous)
                                    .fill(Color.white.opacity(night ? 0.02 : 0.06))
                            )
                            .frame(width: width - 30, height: height * 0.29)
                    }
                }
                .offset(y: -height * 0.06)

                // 门把手
                Capsule()
                    .fill(
                        LinearGradient(
                            colors: [Color(red: 0.86, green: 0.75, blue: 0.55), Color(red: 0.63, green: 0.50, blue: 0.34)],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                    )
                    .frame(width: 4, height: 15)
                    .offset(x: width * 0.32, y: -height * 0.46)
                Circle()
                    .fill(Color.white.opacity(0.55))
                    .frame(width: 1.6, height: 1.6)
                    .offset(x: width * 0.32, y: -height * 0.49)

                // 猫眼
                Circle()
                    .fill(Color(red: 0.24, green: 0.22, blue: 0.24))
                    .frame(width: 5, height: 5)
                    .overlay(Circle().stroke(Color.white.opacity(0.35), lineWidth: 0.8))
                    .offset(y: -height * 0.84)

                // 门牌：让这扇门真的属于某个人家
                Text(plate)
                    .font(.system(size: 7, weight: .bold, design: .rounded))
                    .foregroundStyle(night ? Color.white.opacity(0.8) : palette.woodDark)
                    .padding(.horizontal, 5)
                    .padding(.vertical, 2)
                    .background(
                        Capsule().fill(night ? Color.black.opacity(0.34) : Color.white.opacity(0.82))
                    )
                    .overlay(Capsule().stroke(Color.black.opacity(0.10), lineWidth: 0.6))
                    .offset(y: -height * 0.72)

                // 门底缝里漏出来的一线光
                Capsule()
                    .fill(palette.warm.opacity(night ? 0.28 : 0.10))
                    .frame(width: width - 18, height: 2)
                    .blur(radius: 1.5)
                    .offset(y: -1)
            }
            .frame(width: width, height: height, alignment: .bottom)
            .rotation3DEffect(
                .degrees(open ? -68 : 0),
                axis: (x: 0, y: 1, z: 0),
                anchor: .leading,
                perspective: 0.55
            )
            .shadow(color: .black.opacity(open ? 0.24 : 0), radius: 9, x: -4, y: 0)
        }
        .frame(width: width, height: height, alignment: .bottom)
    }
}

/// 门边挂钥匙的小木条：两把钥匙，一把家门一把小窝。
private struct RoomKeyHook: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .top) {
            Capsule()
                .fill(palette.woodDark.opacity(night ? 0.62 : 0.8))
                .frame(width: 28, height: 3)

            ForEach(0..<2, id: \.self) { index in
                let x = CGFloat(index) * 9 - 4.5
                Capsule()
                    .fill(palette.woodDark.opacity(0.7))
                    .frame(width: 1.4, height: 4)
                    .offset(x: x, y: 3)
                Circle()
                    .stroke(
                        index == 0
                            ? Color(red: 0.82, green: 0.66, blue: 0.36)
                            : Color(red: 0.64, green: 0.72, blue: 0.84),
                        lineWidth: 1.4
                    )
                    .frame(width: 5.5, height: 5.5)
                    .offset(x: x, y: 8)
                Rectangle()
                    .fill(
                        index == 0
                            ? Color(red: 0.82, green: 0.66, blue: 0.36)
                            : Color(red: 0.64, green: 0.72, blue: 0.84)
                    )
                    .frame(width: 1.6, height: 4)
                    .offset(x: x, y: 12)
            }
        }
        .frame(width: 30, height: 18)
    }
}

/// 右侧一字型小厨房：下柜、台面、挡水板、水槽、灶眼、砧板和挂杆。
private struct RoomKitchen: View {
    let width: CGFloat
    let night: Bool
    let palette: RoomPalette

    private let counterHeight: CGFloat = 58
    private let backsplashHeight: CGFloat = 22

    var body: some View {
        let totalHeight = counterHeight + backsplashHeight
        return ZStack(alignment: .bottom) {
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(Color.black.opacity(night ? 0.28 : 0.14))
                .frame(width: width + 4, height: totalHeight)
                .offset(x: 4, y: 4)
                .blur(radius: 6)

            // 挡水板
            Rectangle()
                .fill(night ? palette.wainscot : Color.white.opacity(0.72))
                .frame(width: width, height: backsplashHeight)
                .overlay(
                    Canvas { context, size in
                        var x: CGFloat = 0
                        while x < size.width {
                            context.fill(
                                Path(CGRect(x: x, y: 0, width: 0.8, height: size.height)),
                                with: .color(Color.black.opacity(night ? 0.12 : 0.05))
                            )
                            var y: CGFloat = 0
                            while y < size.height {
                                context.fill(
                                    Path(CGRect(x: x, y: y, width: 12, height: 0.7)),
                                    with: .color(Color.black.opacity(night ? 0.10 : 0.04))
                                )
                                y += 11
                            }
                            x += 12
                        }
                    }
                )
                .offset(y: -counterHeight)

            // 下柜
            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.shelfBack, palette.shelfBack.opacity(night ? 0.64 : 0.9)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: counterHeight)

            // 柜门缝和把手
            Rectangle()
                .fill(Color.black.opacity(night ? 0.20 : 0.08))
                .frame(width: 1, height: counterHeight - 10)
                .offset(y: 2)
            HStack(spacing: width * 0.28) {
                Capsule().fill(palette.woodDark.opacity(0.75)).frame(width: 10, height: 2)
                Capsule().fill(palette.woodDark.opacity(0.75)).frame(width: 10, height: 2)
            }
            .offset(y: -counterHeight * 0.52)

            // 台下小冰箱：小户型厨房也有冷藏
            if width > 46 {
                RoundedRectangle(cornerRadius: 3, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [
                                Color(red: 0.73, green: 0.77, blue: 0.80).opacity(night ? 0.52 : 0.88),
                                Color(red: 0.56, green: 0.60, blue: 0.64).opacity(night ? 0.44 : 0.78)
                            ],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                    )
                    .frame(width: width * 0.34, height: counterHeight * 0.72)
                    .overlay(
                        RoundedRectangle(cornerRadius: 3, style: .continuous)
                            .stroke(Color.white.opacity(0.34), lineWidth: 0.8)
                    )
                    .offset(x: width * 0.25, y: -counterHeight * 0.40)

                Capsule()
                    .fill(Color.white.opacity(night ? 0.32 : 0.62))
                    .frame(width: 1.6, height: 12)
                    .offset(x: width * 0.19, y: -counterHeight * 0.42)
            }

            // 台面
            RoundedRectangle(cornerRadius: 2, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.trim, palette.trim.opacity(night ? 0.72 : 0.88)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width + 4, height: 5)
                .offset(y: -counterHeight)

            // 水槽
            RoundedRectangle(cornerRadius: 3, style: .continuous)
                .fill(Color(red: 0.62, green: 0.66, blue: 0.70).opacity(night ? 0.5 : 0.72))
                .frame(width: 22, height: 9)
                .overlay(
                    RoundedRectangle(cornerRadius: 2, style: .continuous)
                        .stroke(Color.white.opacity(0.55), lineWidth: 0.8)
                )
                .offset(x: -width * 0.24, y: -counterHeight - 1)

            // 水龙头
            Capsule()
                .fill(Color(red: 0.52, green: 0.55, blue: 0.58))
                .frame(width: 2, height: 10)
                .offset(x: -width * 0.24, y: -counterHeight - 6)
            Capsule()
                .fill(Color(red: 0.52, green: 0.55, blue: 0.58))
                .frame(width: 9, height: 2)
                .offset(x: -width * 0.24 + 4, y: -counterHeight - 10)

            // 灶眼
            RoundedRectangle(cornerRadius: 3, style: .continuous)
                .fill(Color(red: 0.24, green: 0.23, blue: 0.25).opacity(night ? 0.7 : 0.85))
                .frame(width: 23, height: 10)
                .offset(x: width * 0.23, y: -counterHeight - 1)
            HStack(spacing: 7) {
                Circle().stroke(Color.white.opacity(0.45), lineWidth: 1).frame(width: 7, height: 7)
                Circle().stroke(Color.white.opacity(0.45), lineWidth: 1).frame(width: 7, height: 7)
            }
            .offset(x: width * 0.23, y: -counterHeight - 1)

            // 水壶：小厨房里最像“有人住”的东西
            Ellipse()
                .fill(Color(red: 0.84, green: 0.44, blue: 0.35).opacity(night ? 0.66 : 0.94))
                .frame(width: 10, height: 8)
                .offset(x: width * 0.23 - 7, y: -counterHeight - 5)
            Capsule()
                .fill(Color(red: 0.84, green: 0.44, blue: 0.35).opacity(night ? 0.66 : 0.94))
                .frame(width: 2, height: 4)
                .offset(x: width * 0.23 - 7, y: -counterHeight - 10)

            // 斜靠的砧板
            RoundedRectangle(cornerRadius: 2, style: .continuous)
                .fill(palette.wood.opacity(night ? 0.6 : 0.88))
                .frame(width: 13, height: 19)
                .rotationEffect(.degrees(-9))
                .offset(x: -width * 0.02, y: -counterHeight - 7)

            // 墙面挂杆 + 小锅
            Capsule()
                .fill(palette.woodDark.opacity(0.8))
                .frame(width: width * 0.56, height: 2)
                .offset(y: -counterHeight - 15)
            ForEach(0..<3, id: \.self) { index in
                Capsule()
                    .fill(palette.woodDark.opacity(0.7))
                    .frame(width: 1.4, height: 4)
                    .offset(x: -width * 0.18 + CGFloat(index) * width * 0.18, y: -counterHeight - 12)
            }
            RoundedRectangle(cornerRadius: 3, style: .continuous)
                .fill(Color(red: 0.58, green: 0.60, blue: 0.63).opacity(night ? 0.55 : 0.82))
                .frame(width: 12, height: 8)
                .offset(x: width * 0.12, y: -counterHeight - 8)
        }
        .frame(width: width, height: totalHeight, alignment: .bottom)
    }
}

/// 小冰箱：上下两门、把手、磁贴和一张便签。
private struct RoomFridge: View {
    let width: CGFloat
    let height: CGFloat
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .bottom) {
            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(Color.black.opacity(night ? 0.28 : 0.13))
                .frame(width: width + 4, height: height)
                .offset(x: 4, y: 4)
                .blur(radius: 5)

            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [
                            night ? palette.trim : Color(red: 0.94, green: 0.95, blue: 0.95),
                            night ? palette.trim.opacity(0.72) : Color(red: 0.82, green: 0.85, blue: 0.86)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: width, height: height)
                .overlay(
                    RoundedRectangle(cornerRadius: 4, style: .continuous)
                        .stroke(Color.white.opacity(night ? 0.10 : 0.5), lineWidth: 1)
                )

            Rectangle()
                .fill(Color.black.opacity(night ? 0.24 : 0.10))
                .frame(width: width, height: 1)
                .offset(y: -height * 0.68)
            Capsule()
                .fill(palette.woodDark.opacity(0.75))
                .frame(width: 2, height: height * 0.18)
                .offset(x: width * 0.32, y: -height * 0.78)
            Capsule()
                .fill(palette.woodDark.opacity(0.75))
                .frame(width: 2, height: height * 0.24)
                .offset(x: width * 0.32, y: -height * 0.38)

            // 磁贴和便签
            Circle().fill(Color(red: 0.94, green: 0.62, blue: 0.54)).frame(width: 4, height: 4)
                .offset(x: -width * 0.18, y: -height * 0.52)
            Circle().fill(Color(red: 0.55, green: 0.72, blue: 0.88)).frame(width: 3.6, height: 3.6)
                .offset(x: -width * 0.02, y: -height * 0.48)
            RoundedRectangle(cornerRadius: 1, style: .continuous)
                .fill(Color.white.opacity(night ? 0.55 : 0.92))
                .frame(width: 10, height: 12)
                .rotationEffect(.degrees(4))
                .offset(x: width * 0.04, y: -height * 0.36)
            Rectangle()
                .fill(palette.wood.opacity(0.55))
                .frame(width: 7, height: 0.8)
                .offset(x: width * 0.04, y: -height * 0.34)
        }
        .frame(width: width, height: height, alignment: .bottom)
    }
}

/// 厨房吧台前的小圆凳。
private struct RoomStool: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.24 : 0.10))
                .frame(width: 24, height: 5)
                .offset(y: 1)
                .blur(radius: 2)
            Capsule().fill(palette.woodDark).frame(width: 2, height: 18).offset(x: -6, y: 2)
            Capsule().fill(palette.woodDark).frame(width: 2, height: 18).offset(x: 6, y: 2)
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [palette.wood, palette.woodDark],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: 23, height: 6)
                .offset(y: -13)
        }
        .frame(width: 26, height: 32, alignment: .bottom)
    }
}

/// 门口的地垫。
private struct RoomDoormat: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(palette.rug.opacity(night ? 0.56 : 0.78))
            RoundedRectangle(cornerRadius: 3, style: .continuous)
                .stroke(palette.rugBorder.opacity(night ? 0.45 : 0.85), lineWidth: 1)
                .padding(2.5)
            HStack(spacing: 4) {
                ForEach(0..<3, id: \.self) { _ in
                    Capsule()
                        .fill(palette.rugBorder.opacity(night ? 0.30 : 0.55))
                        .frame(width: 2, height: 7)
                }
            }
        }
    }
}

/// 床边/or 门口随便一蹬的拖鞋。
private struct RoomSlippers: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack {
            ForEach(0..<2, id: \.self) { index in
                ZStack {
                    RoundedRectangle(cornerRadius: 7, style: .continuous)
                        .fill(palette.bedBlanket.opacity(night ? 0.58 : 0.88))
                        .frame(width: 17, height: 11)
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .fill(Color.white.opacity(night ? 0.12 : 0.48))
                        .frame(width: 12, height: 6)
                        .offset(x: -1, y: -1)
                }
                .rotationEffect(.degrees(index == 0 ? -12 : 10))
                .offset(x: CGFloat(index) * 13 - 6, y: CGFloat(index) * 2)
            }
        }
        .frame(width: 34, height: 20)
    }
}

/// 洗衣篮：露出两件没叠的衣服，房间才像有人生活。
private struct RoomLaundryBasket: View {
    let night: Bool
    let palette: RoomPalette

    var body: some View {
        ZStack(alignment: .bottom) {
            Ellipse()
                .fill(Color.black.opacity(night ? 0.22 : 0.10))
                .frame(width: 26, height: 5)
                .offset(y: 1)
                .blur(radius: 2)

            // 洗衣篮里的衣服
            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(Color(red: 0.80, green: 0.71, blue: 0.86).opacity(night ? 0.55 : 0.88))
                .frame(width: 17, height: 12)
                .rotationEffect(.degrees(-9))
                .offset(x: -4, y: -22)
            RoundedRectangle(cornerRadius: 3, style: .continuous)
                .fill(Color(red: 0.95, green: 0.80, blue: 0.66).opacity(night ? 0.55 : 0.9))
                .frame(width: 13, height: 9)
                .rotationEffect(.degrees(12))
                .offset(x: 5, y: -20)

            // 篮子
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(palette.wood.opacity(night ? 0.66 : 0.92))
                .frame(width: 25, height: 22)
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .stroke(palette.woodDark.opacity(0.55), lineWidth: 1)
                .frame(width: 21, height: 18)
            HStack(spacing: 3) {
                ForEach(0..<4, id: \.self) { _ in
                    Rectangle().fill(Color.white.opacity(night ? 0.04 : 0.14)).frame(width: 1)
                }
            }
            .frame(width: 22, height: 12)
        }
        .frame(width: 28, height: 38, alignment: .bottom)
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

