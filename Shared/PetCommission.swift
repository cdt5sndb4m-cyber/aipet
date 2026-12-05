import Foundation

// MARK: - 今日委托

enum CommissionKind: String, Codable {
    case feed
    case pat
    case chat
    case game
    case bath
    case room
    case tasks
    case memory
    case wish
    case checkin
}

struct Commission: Identifiable {
    let id: String
    let kind: CommissionKind
    let title: String
    let icon: String
    let target: Int
    let reward: Int
}

enum CommissionCatalog {
    static let all: [Commission] = [
        Commission(id: "c_feed", kind: .feed, title: "陪她吃口热的", icon: "🍙", target: 2, reward: 30),
        Commission(id: "c_pat", kind: .pat, title: "摸摸她的头", icon: "🤚", target: 3, reward: 25),
        Commission(id: "c_chat", kind: .chat, title: "听她说三句话", icon: "💬", target: 3, reward: 30),
        Commission(id: "c_game", kind: .game, title: "陪她玩一局猜拳", icon: "✊", target: 1, reward: 35),
        Commission(id: "c_bath", kind: .bath, title: "给她放好洗澡水", icon: "🛁", target: 1, reward: 20),
        Commission(id: "c_room", kind: .room, title: "在房间里陪她两回", icon: "🛋️", target: 2, reward: 25),
        Commission(id: "c_tasks", kind: .tasks, title: "清掉两件今日任务", icon: "📋", target: 2, reward: 40),
        Commission(id: "c_memory", kind: .memory, title: "翻开她的收藏盒", icon: "🃏", target: 1, reward: 30),
        Commission(id: "c_wish", kind: .wish, title: "实现今天的心愿", icon: "🎁", target: 1, reward: 35),
        Commission(id: "c_checkin", kind: .checkin, title: "今天也来签到", icon: "📅", target: 1, reward: 20)
    ]

    static func commission(_ id: String) -> Commission? {
        all.first { $0.id == id }
    }
}

struct CommissionState: Codable {
    var day: String = ""
    var ids: [String] = []
    var claimed: [String] = []
}

enum CommissionStore {
    private static let key = "pet.commission.v1"

    static func loadForToday(date: Date = AppClock.now) -> CommissionState {
        var state = load()
        let today = CareProgress.dayKey(date)
        if state.day != today {
            let picked = CommissionCatalog.all.sorted {
                score(today + $0.id) < score(today + $1.id)
            }
            state = CommissionState(
                day: today,
                ids: Array(picked.prefix(2).map(\.id)),
                claimed: []
            )
            save(state)
        }
        return state
    }

    static func isClaimed(_ id: String) -> Bool {
        loadForToday().claimed.contains(id)
    }

    @discardableResult
    static func claim(_ id: String) -> Bool {
        var state = loadForToday()
        guard state.ids.contains(id), !state.claimed.contains(id) else { return false }
        state.claimed.append(id)
        save(state)
        return true
    }

    static func allClaimed(_ state: CommissionState) -> Bool {
        !state.ids.isEmpty && state.ids.allSatisfy { state.claimed.contains($0) }
    }

    private static func load() -> CommissionState {
        guard let data = UserDefaults.standard.data(forKey: key),
              let state = try? JSONDecoder().decode(CommissionState.self, from: data) else {
            return CommissionState()
        }
        return state
    }

    private static func save(_ state: CommissionState) {
        guard let data = try? JSONEncoder().encode(state) else { return }
        UserDefaults.standard.set(data, forKey: key)
    }

    private static func score(_ text: String) -> UInt64 {
        var hash: UInt64 = 1469598103934665603
        for byte in text.utf8 {
            hash ^= UInt64(byte)
            hash = hash &* 1099511628211
        }
        return hash
    }
}
