import Foundation

// MARK: - 她的小课桌

struct HobbyWork: Identifiable {
    let id: String
    let title: String
    let icon: String
    let sessions: Int
    let coins: Int
    let exp: Int
    let line: String
}

struct Hobby: Identifiable {
    let id: String
    let name: String
    let icon: String
    let blurb: String
    let works: [HobbyWork]
}

enum HobbyCatalog {
    static let all: [Hobby] = [
        Hobby(
            id: "cook",
            name: "料理",
            icon: "🍳",
            blurb: "她想学会做一桌像样的饭",
            works: [
                HobbyWork(id: "cook_1", title: "第一碗蛋炒饭", icon: "🍚", sessions: 3, coins: 40, exp: 10, line: "蛋炒饭有点咸，她还是把碗刮得很干净。"),
                HobbyWork(id: "cook_2", title: "给邻居的便当", icon: "🍱", sessions: 7, coins: 80, exp: 18, line: "便当盒里摆得很认真，连小番茄都朝着同一个方向。"),
                HobbyWork(id: "cook_3", title: "一桌完整的晚饭", icon: "🍲", sessions: 12, coins: 160, exp: 30, line: "她端上最后一道汤，说“今天这桌，是我请你的”。")
            ]
        ),
        Hobby(
            id: "draw",
            name: "绘画",
            icon: "🎨",
            blurb: "她想把看见的东西留下来",
            works: [
                HobbyWork(id: "draw_1", title: "窗边速写", icon: "🖼️", sessions: 3, coins: 40, exp: 10, line: "速写本上是一扇窗，窗台边还留着你坐过的位置。"),
                HobbyWork(id: "draw_2", title: "你的侧脸", icon: "👤", sessions: 7, coins: 80, exp: 18, line: "她画得很慢，最后把那张纸夹进了最里面。"),
                HobbyWork(id: "draw_3", title: "小屋的春天", icon: "🌷", sessions: 12, coins: 160, exp: 30, line: "画里的小屋亮着灯，门口站着两个很小的人。")
            ]
        ),
        Hobby(
            id: "music",
            name: "音乐",
            icon: "🎵",
            blurb: "她想学会一首能弹给你听的曲子",
            works: [
                HobbyWork(id: "music_1", title: "一首练习曲", icon: "🎹", sessions: 3, coins: 40, exp: 10, line: "练习曲断断续续，她还是坚持弹到了最后一个音。"),
                HobbyWork(id: "music_2", title: "写给你的歌", icon: "🎼", sessions: 7, coins: 80, exp: 18, line: "歌词本上改了很多遍，副歌只有一句“你在这里”。"),
                HobbyWork(id: "music_3", title: "阳台上的小型演出", icon: "🎤", sessions: 12, coins: 160, exp: 30, line: "她把阳台当成舞台，唱完以后只看着你等掌声。")
            ]
        )
    ]

    static func hobby(_ id: String?) -> Hobby? {
        guard let id else { return nil }
        return all.first { $0.id == id }
    }

    static func nextWork(_ hobby: Hobby, sessions: Int) -> HobbyWork? {
        hobby.works.first { $0.sessions > sessions }
    }
}

struct HobbyProgress: Codable {
    var hobbyID: String?
    /// 累计陪她练过的天数。
    var sessions: Int = 0
    var unlockedWorks: [String] = []
    var lastPracticedDay: String = ""
}

enum HobbyStore {
    private static func key(_ characterID: String) -> String {
        "pet.hobby.\(characterID)"
    }

    static func load(characterID: String) -> HobbyProgress {
        guard let data = UserDefaults.standard.data(forKey: key(characterID)),
              let value = try? JSONDecoder().decode(HobbyProgress.self, from: data) else {
            return HobbyProgress()
        }
        return value
    }

    static func save(_ progress: HobbyProgress, characterID: String) {
        guard let data = try? JSONEncoder().encode(progress) else { return }
        UserDefaults.standard.set(data, forKey: key(characterID))
    }
}
