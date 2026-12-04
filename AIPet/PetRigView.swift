import SwiftUI
import UIKit
import Foundation

// MARK: - 2D 分层骨骼

/// 小鲸的 2D 分层骨骼。所有层共用 627×941 的画布，
/// 每个部件按自己的关节锚点旋转，叠出呼吸、眨眼、摆尾、抬手。
enum PetRigAssets {
    /// 2D 分层骨骼收益太低，先关掉入口；代码和素材保留，以后想开再改回 true。
    static let isEnabled = false

    static func hasRig(_ base: String) -> Bool {
        UIImage(named: "\(base)_rig_body") != nil
    }
}

enum PetRigMetrics {
    static let canvas = CGSize(width: 627, height: 941)
    static var aspect: CGFloat { canvas.width / canvas.height }

    static let hips = unit(300, 675)
    static let neck = unit(300, 360)
    static let head = unit(300, 240)
    static let forearmL = unit(150, 520)
    static let forearmR = unit(450, 520)
    static let wristL = unit(125, 552.5)
    static let wristR = unit(475, 552.5)
    static let legL = unit(235, 695)
    static let legR = unit(315, 695)
    static let tail = unit(431, 689)
    static let ahoge = unit(235, 60)

    private static func unit(_ x: CGFloat, _ y: CGFloat) -> UnitPoint {
        UnitPoint(x: x / canvas.width, y: y / canvas.height)
    }
}

struct PetRigView: View {
    let base: String
    let mood: PetMood
    let walking: Bool
    let facing: Int
    let lift: CGFloat
    let patAt: TimeInterval
    let height: CGFloat

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0, paused: false)) { context in
            let pose = PetRigPose(
                base: base,
                mood: mood,
                walking: walking,
                facing: facing,
                patAt: patAt,
                t: context.date.timeIntervalSinceReferenceDate
            )
            PetRigCanvas(base: base, pose: pose, scale: height / PetRigMetrics.canvas.height)
                .frame(width: PetRigMetrics.canvas.width * height / PetRigMetrics.canvas.height, height: height)
        }
    }
}

struct PetRigPose {
    let expression: String
    let rootAngle: Double
    let bodyAngle: Double
    let headAngle: Double
    let hairLAngle: Double
    let hairRAngle: Double
    let tailAngle: Double
    let legLAngle: Double
    let legRAngle: Double
    let foreLAngle: Double
    let foreRAngle: Double
    let handLAngle: Double
    let handRAngle: Double
    let ahogeAngle: Double

    let bodySX: CGFloat
    let bodySY: CGFloat
    let headSX: CGFloat
    let headSY: CGFloat
    let rootDX: CGFloat
    let rootDY: CGFloat
    let headDX: CGFloat
    let headDY: CGFloat

    init(base: String, mood: PetMood, walking: Bool, facing: Int,
         patAt: TimeInterval, t: TimeInterval) {
        let tau = Double.pi * 2
        let breath = sin(tau * 0.27 * t)
        let happy = mood == .happy ? 1.0 : 0.0

        // 摸头冲量：只在刚被摸到的一小段时间里生效
        let sincePat = patAt > 0 ? max(0, t - patAt) : 99
        let pat = exp(-pow(sincePat / 0.12, 2))
        // 开心时挥手，1.8 秒后慢慢收回来
        let wave = happy * max(0, min(1, 1 - max(0, sincePat - 1.8) / 0.8))

        let walkingF = walking ? 1.0 : 0.0
        let step = sin(t * 6.8)
        let face = Double(facing)

        // 根：重心左右换脚 + 走路起伏
        rootAngle = 0.35 * sin(tau * 0.14 * t) + 0.8 * happy + walkingF * face * 0.8
        rootDX = CGFloat(1.2 * sin(tau * 0.12 * t) + walkingF * 0.6 * step)
        rootDY = CGFloat(0.45 * breath - 1.2 * happy - walkingF * 1.5 * abs(step))

        // 身体：呼吸时胸口和裙摆一起轻轻起伏
        bodyAngle = 0.4 * happy
        bodySX = CGFloat(1 - 0.0025 * breath + 0.006 * pat)
        bodySY = CGFloat(1 + 0.007 * breath - 0.018 * pat)

        // 头：呼吸点头、开心歪头、被摸时缩一下
        let idleHead = 0.9 * sin(tau * 0.17 * t + 0.5)
        headAngle = idleHead + 4.2 * happy + 1.4 * pat + face * 0.9
        headSX = CGFloat(1 + 0.006 * happy)
        headSY = CGFloat(1 - 0.004 * happy - 0.05 * pat)
        headDX = CGFloat(1.6 * happy + face * 1.2)
        headDY = CGFloat(-1.1 * breath - 1.6 * happy + 1.5 * pat)

        // 后发和呆毛：比头慢半拍，才有“余动”
        hairLAngle = 0.55 * headAngle + 1.0 * sin(tau * 0.20 * t + 1.2)
        hairRAngle = 0.55 * headAngle + 1.0 * sin(tau * 0.20 * t + 1.9)
        ahogeAngle = -0.75 * headAngle + 2.2 * sin(tau * 0.33 * t + 0.6) + 8 * pat

        // 尾巴：慢慢摆，被摸时快摆
        tailAngle = 3.4 * sin(tau * 0.22 * t)
            + 7.5 * happy * sin(tau * 2.6 * t)
            + 10 * pat

        // 腿：站着轻微换重心，走路时交替迈步
        legLAngle = walkingF * 4.5 * step + (1 - walkingF) * 0.55 * sin(tau * 0.14 * t)
        legRAngle = -walkingF * 4.5 * step - (1 - walkingF) * 0.55 * sin(tau * 0.14 * t)

        // 前臂：袖口只微抬；手在手腕上单独挥
        foreLAngle = 1.3 * sin(tau * 0.22 * t + 1.0) + 4.0 * wave + walkingF * 6 * step
        foreRAngle = -1.3 * sin(tau * 0.22 * t) - 12.0 * wave - 2.0 * pat - walkingF * 6 * step
        handLAngle = 1.0 * sin(tau * 0.30 * t + 0.8) + 3.0 * wave
        handRAngle = -1.0 * sin(tau * 0.30 * t)
            - 8.0 * wave
            - 20.0 * wave * sin(tau * 3.1 * t)
            - 5 * pat

        // 表情：开心闭眼笑，平时按节奏眨；不用逐帧换整张图
        if happy > 0.5 {
            expression = "happy"
        } else if PetRigPose.blinking(t: t, seed: base) {
            expression = "blink"
        } else {
            expression = "open"
        }
    }

    private static func blinking(t: TimeInterval, seed: String) -> Bool {
        let offset = Double(abs(seed.unicodeScalars.reduce(0) { $0 &+ Int($1.value) } % 97)) / 97.0
        let a = (t + offset * 1.7).truncatingRemainder(dividingBy: 4.4)
        let b = (t + offset * 2.9).truncatingRemainder(dividingBy: 6.3)
        return a < 0.12 || b < 0.10
    }
}

private struct PetRigCanvas: View {
    let base: String
    let pose: PetRigPose
    let scale: CGFloat

    private var c: CGSize { PetRigMetrics.canvas }
    private var w: CGFloat { c.width * scale }
    private var h: CGFloat { c.height * scale }

    var body: some View {
        ZStack {
            layer("hair_back_l")
                .rotationEffect(.degrees(pose.hairLAngle), anchor: PetRigMetrics.head)
                .rotationEffect(.degrees(pose.headAngle * 0.55), anchor: PetRigMetrics.neck)
                .offset(x: pose.headDX * scale, y: pose.headDY * scale)
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("hair_back_r")
                .rotationEffect(.degrees(pose.hairRAngle), anchor: PetRigMetrics.head)
                .rotationEffect(.degrees(pose.headAngle * 0.55), anchor: PetRigMetrics.neck)
                .offset(x: pose.headDX * scale, y: pose.headDY * scale)
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("tail")
                .rotationEffect(.degrees(pose.tailAngle), anchor: PetRigMetrics.tail)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("leg_l")
                .rotationEffect(.degrees(pose.legLAngle), anchor: PetRigMetrics.legL)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("leg_r")
                .rotationEffect(.degrees(pose.legRAngle), anchor: PetRigMetrics.legR)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("body")
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("head_\(pose.expression)")
                .rotationEffect(.degrees(pose.headAngle), anchor: PetRigMetrics.neck)
                .scaleEffect(x: pose.headSX, y: pose.headSY, anchor: PetRigMetrics.neck)
                .offset(x: pose.headDX * scale, y: pose.headDY * scale)
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("collar")
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("forearm_l")
                .rotationEffect(.degrees(pose.foreLAngle), anchor: PetRigMetrics.forearmL)
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("forearm_r")
                .rotationEffect(.degrees(pose.foreRAngle), anchor: PetRigMetrics.forearmR)
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("hand_l")
                .rotationEffect(.degrees(pose.handLAngle), anchor: PetRigMetrics.wristL)
                .rotationEffect(.degrees(pose.foreLAngle), anchor: PetRigMetrics.forearmL)
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("hand_r")
                .rotationEffect(.degrees(pose.handRAngle), anchor: PetRigMetrics.wristR)
                .rotationEffect(.degrees(pose.foreRAngle), anchor: PetRigMetrics.forearmR)
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)

            layer("ahoge")
                .rotationEffect(.degrees(pose.ahogeAngle), anchor: PetRigMetrics.ahoge)
                .rotationEffect(.degrees(pose.headAngle), anchor: PetRigMetrics.neck)
                .scaleEffect(x: pose.headSX, y: pose.headSY, anchor: PetRigMetrics.neck)
                .offset(x: pose.headDX * scale, y: pose.headDY * scale)
                .rotationEffect(.degrees(pose.bodyAngle), anchor: PetRigMetrics.hips)
                .scaleEffect(x: pose.bodySX, y: pose.bodySY, anchor: PetRigMetrics.hips)
                .rotationEffect(.degrees(pose.rootAngle), anchor: PetRigMetrics.hips)
                .offset(x: pose.rootDX * scale, y: pose.rootDY * scale)
        }
        .frame(width: w, height: h)
    }

    private func layer(_ suffix: String) -> some View {
        Image("\(base)_rig_\(suffix)")
            .resizable()
            .interpolation(.high)
            .frame(width: w, height: h)
    }
}
