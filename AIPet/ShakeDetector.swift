import Foundation
import Combine
import CoreMotion

/// 摇一摇检测。模拟器没有加速度计，自动空转。
final class ShakeDetector: ObservableObject {
    @Published private(set) var shakeCount = 0

    private let manager = CMMotionManager()
    private var lastShake = Date.distantPast
    private var running = false

    func start() {
        guard manager.isAccelerometerAvailable, !running else { return }
        running = true
        manager.accelerometerUpdateInterval = 1.0 / 20.0
        manager.startAccelerometerUpdates(to: .main) { [weak self] data, _ in
            guard let self, let data else { return }

            let a = data.acceleration
            let magnitude = (a.x * a.x + a.y * a.y + a.z * a.z).squareRoot()
            guard magnitude > 2.4 else { return }

            let now = Date()
            guard now.timeIntervalSince(self.lastShake) > 1.0 else { return }
            self.lastShake = now
            self.shakeCount += 1
        }
    }

    func stop() {
        guard running else { return }
        running = false
        manager.stopAccelerometerUpdates()
    }

    deinit {
        manager.stopAccelerometerUpdates()
    }
}
