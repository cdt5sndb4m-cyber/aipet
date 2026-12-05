import Foundation
import CoreLocation
import CoreFoundation
import EventKit

/// 一条播报
struct Briefing: Codable, Equatable, Sendable {
    var text: String = "点一下刷新，我来给你播报。"
    var speakerID: String = CharacterCatalog.defaultID
    var updatedAt: Date = .distantPast

    // MARK: 环境快照（灵动岛横幅用：当前位置 / 天气 / 温度区间）
    var place: String? = nil
    var weatherEmoji: String? = nil
    var tempLow: Int? = nil
    var tempHigh: Int? = nil

    var isFresh: Bool { Date.now.timeIntervalSince(updatedAt) < 30 * 60 }

    static let empty = Briefing()
}

/// 播报模式，也是卡片上的四个预设
enum BriefingMode: String, CaseIterable, Identifiable {
    case auto, morning, market, todo

    var id: String { rawValue }

    var label: String {
        switch self {
        case .auto: return "自动"
        case .morning: return "早报"
        case .market: return "行情"
        case .todo: return "待办"
        }
    }

    var icon: String {
        switch self {
        case .auto: return "wand.and.stars"
        case .morning: return "sun.horizon"
        case .market: return "chart.line.uptrend.xyaxis"
        case .todo: return "checklist"
        }
    }
}

/// 结构化的事实，文案交给 BriefingVoice 去说
struct WeatherFacts {
    let degree: Int
    let sky: String
    /// 全天的温度区间，横幅上显示成「15-23°」
    var low: Int
    var high: Int
    var emoji: String
    /// 反查出来的城市名，失败时为空
    var place: String
}

struct QuoteFacts {
    let name: String
    let price: Double
    let percent: Double

    var text: String {
        "\(name) \(String(format: "%.2f", price))，\(String(format: "%+.2f", percent))%"
    }
}

struct TodoFacts {
    var dueToday: Int
    var backlog: Int
    var first: String?
}

/// 拼播报：取数 → 选人 → 按这个角色的口吻说
enum BriefingService {
    /// 拿不到定位时用这个坐标（默认上海，改这里就能换城市）
    static let fallbackCoordinate = CLLocationCoordinate2D(latitude: 31.2304, longitude: 121.4737)
    /// 关注的行情，前缀 sh/sz + 代码
    static let watchlist = ["sh000001", "sz399001"]

    enum Segment: Equatable {
        case weather, market, todo
    }

    static func refresh(
        mode: BriefingMode = .auto,
        useAI: Bool = false,
        owner: String = "主人"
    ) async -> Briefing {
        let hour = Calendar.current.component(.hour, from: AppClock.now)
        let segments = segments(for: mode, hour: hour)

        var weatherFacts: WeatherFacts?
        var quotes: [QuoteFacts] = []
        var todos: TodoFacts?

        if segments.contains(.weather) { weatherFacts = await fetchWeather() }
        if segments.contains(.market) { quotes = await fetchQuotes() }
        if segments.contains(.todo) { todos = await fetchTodos() }

        let speaker = speakerID(mode: mode, hour: hour, hasMarket: !quotes.isEmpty)
        var lines: [String] = []

        if mode == .morning, let greeting = BriefingVoice.greeting(speaker, hour: hour) {
            lines.append(greeting)
        }

        for segment in segments {
            switch segment {
            case .weather:
                if let weatherFacts {
                    lines.append(BriefingVoice.weather(speaker, owner: owner, facts: weatherFacts))
                }
            case .market:
                if !quotes.isEmpty {
                    lines.append(BriefingVoice.market(speaker, owner: owner, quotes: quotes))
                }
            case .todo:
                if let todos {
                    lines.append(BriefingVoice.todo(speaker, owner: owner, facts: todos))
                }
            }
        }

        let draft = lines.isEmpty
            ? BriefingVoice.idle(speaker, owner: owner)
            : lines.joined(separator: " ")

        let text = useAI
            ? await BriefingAI.polish(draft, persona: CharacterCatalog.profile(speaker)?.name ?? "小鲸")
            : draft

        return Briefing(
            text: text,
            speakerID: speaker,
            updatedAt: AppClock.now,
            place: weatherFacts?.place,
            weatherEmoji: weatherFacts?.emoji,
            tempLow: weatherFacts?.low,
            tempHigh: weatherFacts?.high
        )
    }

    /// 自动模式下按时段只挑最该说的两件事，避免灵动岛那行被截断
    static func segments(for mode: BriefingMode, hour: Int) -> [Segment] {
        switch mode {
        case .morning:
            return [.weather, .todo]
        case .market:
            return [.market]
        case .todo:
            return [.todo]
        case .auto:
            if (9..<15).contains(hour) { return [.market, .weather] }
            if hour < 11 { return [.weather, .todo] }
            return [.todo, .weather]
        }
    }

    /// 谁来说这段话：深夜小深、盘中或行情小格、待办千问、其余小双
    static func speakerID(mode: BriefingMode, hour: Int, hasMarket: Bool) -> String {
        switch mode {
        case .market:
            return "grok"
        case .todo:
            return "qwen"
        case .morning:
            return "gemini"
        case .auto:
            if hour >= 23 || hour < 6 { return "shen" }
            if hasMarket && (9..<15).contains(hour) { return "grok" }
            return "gemini"
        }
    }

    // MARK: - 天气（Open-Meteo，免费无 key）

    private struct OpenMeteo: Decodable {
        struct Current: Decodable {
            let temperature_2m: Double
            let weather_code: Int
        }
        struct Daily: Decodable {
            let temperature_2m_min: [Double]
            let temperature_2m_max: [Double]
        }
        let current: Current
        let daily: Daily
    }

    static func fetchWeather() async -> WeatherFacts? {
        let coordinate = await OneShotLocation.shared.request() ?? fallbackCoordinate

        var components = URLComponents(string: "https://api.open-meteo.com/v1/forecast")
        components?.queryItems = [
            URLQueryItem(name: "latitude", value: String(format: "%.3f", coordinate.latitude)),
            URLQueryItem(name: "longitude", value: String(format: "%.3f", coordinate.longitude)),
            URLQueryItem(name: "current", value: "temperature_2m,weather_code"),
            URLQueryItem(name: "daily", value: "temperature_2m_min,temperature_2m_max"),
            URLQueryItem(name: "forecast_days", value: "1"),
            URLQueryItem(name: "timezone", value: "auto")
        ]
        guard let url = components?.url else { return nil }

        async let place = placeName(for: coordinate)

        do {
            var request = URLRequest(url: url)
            request.timeoutInterval = 8
            let (data, _) = try await URLSession.shared.data(for: request)
            let decoded = try JSONDecoder().decode(OpenMeteo.self, from: data)
            let degree = Int(decoded.current.temperature_2m.rounded())
            let low = decoded.daily.temperature_2m_min.first.map { Int($0.rounded()) } ?? degree
            let high = decoded.daily.temperature_2m_max.first.map { Int($0.rounded()) } ?? degree
            return WeatherFacts(
                degree: degree,
                sky: weatherText(decoded.current.weather_code),
                low: min(low, high),
                high: max(low, high),
                emoji: weatherEmoji(decoded.current.weather_code),
                place: await place
            )
        } catch {
            return nil
        }
    }

    /// 反查城市名；拿不到就用「上海」兜底（和 fallbackCoordinate 对齐）
    static func placeName(for coordinate: CLLocationCoordinate2D) async -> String {
        let geocoder = CLGeocoder()
        let location = CLLocation(latitude: coordinate.latitude, longitude: coordinate.longitude)
        guard let placemark = try? await geocoder.reverseGeocodeLocation(location).first else {
            return "上海"
        }
        if let city = placemark.locality, !city.isEmpty { return city }
        if let area = placemark.administrativeArea, !area.isEmpty { return area }
        return "上海"
    }

    /// 天气码 → 横幅上的小图标
    static func weatherEmoji(_ code: Int) -> String {
        switch code {
        case 0: return "☀️"
        case 1, 2: return "🌤"
        case 3: return "☁️"
        case 45, 48: return "🌫"
        case 51...57: return "🌦"
        case 61...67: return "🌧"
        case 71...77: return "❄️"
        case 80...82: return "🌦"
        case 85, 86: return "🌨"
        case 95...99: return "⛈"
        default: return "🌤"
        }
    }

    static func weatherText(_ code: Int) -> String {
        switch code {
        case 0: return "大晴天"
        case 1, 2: return "多云"
        case 3: return "阴天"
        case 45, 48: return "有雾"
        case 51...57: return "飘毛毛雨"
        case 61...67: return "在下雨"
        case 71...77: return "下雪了"
        case 80...82: return "阵雨"
        case 85, 86: return "阵雪"
        case 95...99: return "打雷"
        default: return "说不上来的天气"
        }
    }

    // MARK: - 行情（新浪，GBK 编码）

    static func fetchQuotes() async -> [QuoteFacts] {
        guard let url = URL(string: "https://hq.sinajs.cn/list=" + watchlist.joined(separator: ",")) else { return [] }

        var request = URLRequest(url: url)
        request.timeoutInterval = 8
        request.setValue("https://finance.sina.com.cn", forHTTPHeaderField: "Referer")

        do {
            let (data, _) = try await URLSession.shared.data(for: request)
            guard let text = decodeGB18030(data) else { return [] }

            var quotes: [QuoteFacts] = []
            for raw in text.split(separator: "\n") {
                let line = String(raw)
                guard let start = line.firstIndex(of: "\""),
                      let end = line.lastIndex(of: "\""),
                      start < end else { continue }
                let body = line[line.index(after: start)..<end]
                let fields = body.split(separator: ",")
                guard fields.count > 3,
                      let price = Double(fields[3]),
                      let previous = Double(fields[2]),
                      previous > 0, price > 0 else { continue }

                quotes.append(QuoteFacts(
                    name: String(fields[0]),
                    price: price,
                    percent: (price - previous) / previous * 100
                ))
            }
            return quotes
        } catch {
            return []
        }
    }

    private static func decodeGB18030(_ data: Data) -> String? {
        let encoding = CFStringConvertEncodingToNSStringEncoding(
            CFStringEncoding(CFStringEncodings.GB_18030_2000.rawValue)
        )
        return String(data: data, encoding: String.Encoding(rawValue: encoding))
    }

    // MARK: - 提醒事项

    static func fetchTodos() async -> TodoFacts? {
        // 预览/截图时不弹系统权限框，免得挡住小镇
        if ProcessInfo.processInfo.arguments.contains("-AIPetPreviewTown") { return nil }
        let store = EKEventStore()
        do {
            let granted = try await store.requestFullAccessToReminders()
            guard granted else { return nil }

            let all = try await fetchReminders(store)
            let open = all.filter { !$0.isCompleted }

            let calendar = Calendar.current
            let today = calendar.startOfDay(for: .now)
            let tomorrow = today.addingTimeInterval(24 * 60 * 60)
            let dueToday = open
                .filter { reminder in
                    guard let comps = reminder.dueDateComponents,
                          let date = calendar.date(from: comps) else { return false }
                    return date >= today && date < tomorrow
                }
                .sorted { lhs, rhs in
                    let l = lhs.dueDateComponents.flatMap { calendar.date(from: $0) } ?? .distantFuture
                    let r = rhs.dueDateComponents.flatMap { calendar.date(from: $0) } ?? .distantFuture
                    return l < r
                }

            return TodoFacts(
                dueToday: dueToday.count,
                backlog: open.count,
                first: dueToday.first?.title
            )
        } catch {
            return nil
        }
    }

    private static func fetchReminders(_ store: EKEventStore) async throws -> [EKReminder] {
        try await withCheckedThrowingContinuation { continuation in
            store.fetchReminders(matching: store.predicateForReminders(in: nil)) { reminders in
                continuation.resume(returning: reminders ?? [])
            }
        }
    }
}

/// 一次性拿定位，失败就回退到默认坐标
final class OneShotLocation: NSObject, CLLocationManagerDelegate {
    static let shared = OneShotLocation()

    private let manager = CLLocationManager()
    private var continuation: CheckedContinuation<CLLocationCoordinate2D?, Never>?

    func request() async -> CLLocationCoordinate2D? {
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyKilometer

        return await withCheckedContinuation { continuation in
            self.continuation = continuation
            manager.requestWhenInUseAuthorization()
            manager.requestLocation()
            // 定位迟迟不回来就别卡着播报
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: 6_000_000_000)
                self.finish(nil)
            }
        }
    }

    private func finish(_ coordinate: CLLocationCoordinate2D?) {
        guard let continuation else { return }
        self.continuation = nil
        continuation.resume(returning: coordinate)
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        finish(locations.first?.coordinate)
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        finish(nil)
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        switch manager.authorizationStatus {
        case .denied, .restricted:
            finish(nil)
        case .authorizedWhenInUse, .authorizedAlways:
            if continuation != nil { manager.requestLocation() }
        default:
            break
        }
    }
}
