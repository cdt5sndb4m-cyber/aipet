import Foundation

/// 地图上的“她此刻在哪”：
/// 玩家手动放的位置最优先；其次是刚发的生活动态（动态写了在哪家店，
/// 人就会在那家店待一阵）；最后才是白天轮换出门。
enum LivePresence {
    static func regionID(for characterID: String, at date: Date = AppClock.now) -> String {
        // 睡着或已经到夜里，就先回海湾小镇的家里；手动位置和出门都让位给作息。
        if CharacterRhythmCatalog.isAtHome(characterID, at: date) {
            return WorldCatalog.bayTownID
        }
        if let saved = CharacterPresenceStore.savedRegionID(for: characterID) {
            return saved
        }
        if let social = SocialFeedStore.shared.activeTown(for: characterID, at: date),
           social != WorldCatalog.bayTownID {
            return social
        }
        if let outing = CharacterOuting.townID(for: characterID, at: date) {
            return outing
        }
        return WorldCatalog.bayTownID
    }

    static var unlockedIDs: [String] {
        CharacterCatalog.all.filter { !$0.locked }.map(\.id)
    }

    static func characters(in townID: String, at date: Date = AppClock.now) -> [String] {
        unlockedIDs.filter { regionID(for: $0, at: date) == townID }
    }

    static func characters(inSubtree rootID: String, at date: Date = AppClock.now) -> [String] {
        unlockedIDs.filter {
            WorldCatalog.isDescendant(regionID(for: $0, at: date), of: rootID)
        }
    }

    static func locationName(of characterID: String, at date: Date = AppClock.now) -> String {
        WorldCatalog.region(regionID(for: characterID, at: date))?.name ?? "海湾小镇"
    }

    static func awayCount(at date: Date = AppClock.now) -> Int {
        unlockedIDs.filter { regionID(for: $0, at: date) != WorldCatalog.bayTownID }.count
    }

    /// 她正在这个镇街参加的活动；不在这个镇街就返回 nil。
    static func activeEvent(for characterID: String, in townID: String? = nil, at date: Date = AppClock.now) -> SocialEvent? {
        guard !CharacterRhythmCatalog.isAtHome(characterID, at: date) else { return nil }
        guard let event = SocialFeedStore.shared.activeEvent(for: characterID, at: date) else { return nil }
        if let townID, event.townID != townID { return nil }
        return event
    }

    static func activityText(for characterID: String, in townID: String? = nil, at date: Date = AppClock.now) -> String? {
        guard let event = activeEvent(for: characterID, in: townID, at: date) else { return nil }
        return "\(event.kind.title) · \(event.place)"
    }
}
