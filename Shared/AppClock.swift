import Foundation

/// 统一的“现在”。正常运行时就是系统时间；
/// 预览/截图时可以用环境变量 AIPET_FAKE_NOW 把时钟拨到任意时刻（仅 Debug）。
enum AppClock {
    static var now: Date {
        #if DEBUG
        if let raw = ProcessInfo.processInfo.environment["AIPET_FAKE_NOW"],
           let parsed = iso.date(from: raw) {
            return parsed
        }
        #endif
        return Date()
    }

    static var hour: Int {
        Calendar.current.component(.hour, from: now)
    }

    private static let iso: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime]
        return formatter
    }()
}
