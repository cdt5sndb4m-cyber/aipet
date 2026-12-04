import Foundation

/// 桌宠姿态 / 心情
enum PetMood: String, Codable, CaseIterable, Sendable {
    case happy
    case idle
    case sleepy
    case sleeping
    // 只在小深身上有专属立绘，别的角色会自动回退
    case eating
    case angry
    case dizzy

    /// 临时表情，不属于日常四态
    var isExtra: Bool {
        switch self {
        case .eating, .angry, .dizzy: return true
        default: return false
        }
    }

    /// 对应 Asset Catalog 里图片名的后缀
    var pose: String {
        switch self {
        case .happy: return "wave"
        case .idle: return "idle"
        case .sleepy: return "sleepy"
        case .sleeping: return "sleep"
        case .eating: return "eat"
        case .angry: return "angry"
        case .dizzy: return "dizzy"
        }
    }

    var label: String {
        switch self {
        case .happy: return "开心"
        case .idle: return "发呆"
        case .sleepy: return "饿了"
        case .sleeping: return "睡着了"
        case .eating: return "在吃"
        case .angry: return "生气"
        case .dizzy: return "头晕"
        }
    }

    var line: String {
        switch self {
        case .happy: return "今天也一起加油吧～"
        case .idle: return "戳戳我嘛，好无聊"
        case .sleepy: return "肚子有点饿了…"
        case .sleeping: return "晚安，做个好梦"
        case .eating: return "唔……好吃！"
        case .angry: return "别戳了别戳了！"
        case .dizzy: return "眼、眼前在转……"
        }
    }
}

/// 单个角色的养成数据
struct CharacterState: Codable, Equatable, Sendable {
    static var maxAffection: Int { PetStage.maxAffection }

    var level: Int = 1
    var exp: Int = 0
    /// 饱食度 0-100
    var fullness: Int = 72
    /// 亲密度 0-3500
    var affection: Int = 30
    /// 上次结算时间，用来做离线衰减
    var lastTick: Date = .now
    var lastInteraction: Date = .now

    var expToNext: Int { 100 + (level - 1) * 40 }

    /// 当前关系等级内的进度
    var affectionProgress: PetStageProgress { PetStage.progress(for: affection) }
    var affectionInStage: Int { affectionProgress.current }
    var affectionSpan: Int { affectionProgress.span }
    var affectionBarValue: Int { affectionProgress.barValue }
    var affectionBarTotal: Int { affectionProgress.barTotal }

    @discardableResult
    mutating func tick(to date: Date = .now) -> Int {
        let previousTick = lastTick
        let hours = date.timeIntervalSince(previousTick) / 3600
        guard hours > 0 else { return 0 }
        lastTick = date

        let hunger = Int(hours * 7)
        if hunger > 0 { fullness = max(0, fullness - hunger) }

        // 超过两天没理她，之后每半天掉 1 点；一次最多掉 30 点，最低到 0。
        let grace: TimeInterval = 48 * 3600
        let decayStart = max(previousTick, lastInteraction.addingTimeInterval(grace))
        let neglected = date.timeIntervalSince(decayStart)
        guard neglected >= 12 * 3600 else { return 0 }

        let loss = min(30, Int(neglected / (12 * 3600)))
        let actual = min(loss, affection)
        affection -= actual
        return actual
    }

    mutating func addAffection(_ amount: Int) {
        guard amount != 0 else { return }
        if amount < 0 {
            affection = max(0, min(Self.maxAffection, affection + amount))
            return
        }
        let granted = AffectionBudget.grant(amount, for: affection)
        affection = min(Self.maxAffection, affection + granted)
    }

    mutating func feed() {
        fullness = min(100, fullness + 18)
        addAffection(1)
        lastInteraction = .now
        gainExp(12)
    }

    mutating func pat() {
        addAffection(1)
        lastInteraction = .now
        gainExp(4)
    }

    mutating func play() {
        addAffection(1)
        lastInteraction = .now
        gainExp(6)
    }

    mutating func gainExp(_ amount: Int) {
        exp += amount
        while exp >= expToNext {
            exp -= expToNext
            level += 1
        }
    }

    func mood(at date: Date = .now) -> PetMood {
        let hour = Calendar.current.component(.hour, from: date)
        if hour >= 23 || hour < 7 { return .sleeping }
        if fullness < 30 { return .sleepy }
        if date.timeIntervalSince(lastInteraction) < 30 * 60 { return .happy }
        return .idle
    }
}

/// 全局状态，App / 小组件 / 灵动岛三处共用
struct PetState: Codable, Equatable, Sendable {
    /// 她怎么称呼你
    var ownerName: String = "主人"
    /// 站在 C 位的角色
    var selectedID: String = CharacterCatalog.defaultID
    /// 一起出场的角色，最多 3 个，包含 selectedID
    var lineup: [String] = [CharacterCatalog.defaultID]
    /// 每个角色各自的养成数据
    var characters: [String: CharacterState] = [CharacterCatalog.defaultID: CharacterState()]
    /// 自定义名字，留空则用角色默认名
    var customNames: [String: String] = [:]
    /// 每个角色选的皮肤，留空则用默认造型（目前只有小克、小G有旧版女仆皮肤）
    var skins: [String: String] = [:]
    var focusMinutes: Int = 0
    /// 播报模式：auto / morning / market / todo
    var briefingMode: String = BriefingMode.auto.rawValue
    /// 是否让端上模型润色播报（默认关，保留角色台词原味）
    var useOnDeviceAI: Bool = false
    /// 像素小人模式：立绘换成 8-bit 像素画（灵动岛始终是像素版）
    var pixelMode: Bool = false
    /// 最近一次播报
    var briefing: Briefing = Briefing()

    static var initial: PetState {
        var fresh = PetState()
        for profile in CharacterCatalog.all {
            fresh.characters[profile.id] = CharacterState()
        }
        return fresh
    }
    static let maxLineup = 3

    // MARK: 查询

    func state(_ id: String) -> CharacterState {
        characters[id] ?? CharacterState()
    }

    func mood(_ id: String, at date: Date = .now) -> PetMood {
        state(id).mood(at: date)
    }

    func name(of id: String) -> String {
        if let custom = customNames[id], !custom.isEmpty { return custom }
        return CharacterCatalog.profile(id)?.name ?? id
    }

    var hero: CharacterState { state(selectedID) }
    var heroName: String { name(of: selectedID) }

    var lineupProfiles: [CharacterProfile] {
        lineup.compactMap { CharacterCatalog.profile($0) }
    }

    func greeting(_ mood: PetMood) -> String {
        if let profile = CharacterCatalog.profile(selectedID) {
            return profile.line(for: mood, owner: ownerName)
        }
        return "\(ownerName)，\(mood.line)"
    }

    // MARK: 修改

    /// 结算所有角色的离线状态，返回 C 位因为太久没互动掉掉的亲密度。
    @discardableResult
    mutating func tick(to date: Date = .now) -> Int {
        let keys = Array(characters.keys)
        var focusLoss = 0
        for key in keys {
            let loss = characters[key]?.tick(to: date) ?? 0
            if key == selectedID { focusLoss = loss }
        }
        return focusLoss
    }

    mutating func feed(_ id: String) {
        characters[id, default: CharacterState()].feed()
    }

    /// 只刷新「最近理过她」的时间，不加亲密度；家具互动、哄睡、逗她也算陪伴。
    mutating func touch(_ id: String) {
        characters[id, default: CharacterState()].lastInteraction = .now
    }

    mutating func pat(_ id: String) {
        characters[id, default: CharacterState()].pat()
    }

    mutating func play(_ id: String) {
        characters[id, default: CharacterState()].play()
    }

    /// 房间里的陪伴行为给一点经验（不刷新 lastInteraction，避免影响心情判定）
    mutating func gainExp(_ amount: Int, id: String) {
        characters[id, default: CharacterState()].gainExp(amount)
    }

    mutating func rename(_ id: String, to newName: String, owner: String? = nil) {
        let name = newName.trimmingCharacters(in: .whitespacesAndNewlines)
        if name.isEmpty {
            customNames[id] = nil
        } else {
            customNames[id] = String(name.prefix(12))
        }
        if let owner {
            let call = owner.trimmingCharacters(in: .whitespacesAndNewlines)
            ownerName = call.isEmpty ? "主人" : String(call.prefix(12))
        }
    }

    /// 设为主位；不在阵容里就顺手加进去
    mutating func focus(_ id: String) {
        guard !(CharacterCatalog.profile(id)?.locked ?? false) else { return }
        selectedID = id
        // 主位必须排在阵容最前面：灵动岛显示的永远是第一个
        lineup.removeAll { $0 == id }
        lineup.insert(id, at: 0)
        if lineup.count > PetState.maxLineup {
            lineup.removeLast(lineup.count - PetState.maxLineup)
        }
    }

    /// 加入 / 移出阵容。主位不能被移出，移出时自动换人
    mutating func toggleLineup(_ id: String) {
        guard !(CharacterCatalog.profile(id)?.locked ?? false) else { return }
        if let idx = lineup.firstIndex(of: id) {
            guard lineup.count > 1 else { return }
            lineup.remove(at: idx)
            if selectedID == id {
                selectedID = lineup.first ?? CharacterCatalog.defaultID
            }
        } else {
            if lineup.count >= PetState.maxLineup { lineup.removeLast() }
            lineup.append(id)
        }
    }
}

// MARK: - 存档兼容

extension PetState {
    enum CodingKeys: String, CodingKey {
        case ownerName, selectedID, lineup, characters, customNames, focusMinutes, briefingMode, useOnDeviceAI, briefing, pixelMode, skins
        // 旧版单角色存档
        case displayName, level, exp, fullness, affection, lastTick, lastInteraction
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)

        ownerName = try c.decodeIfPresent(String.self, forKey: .ownerName) ?? "主人"
        focusMinutes = try c.decodeIfPresent(Int.self, forKey: .focusMinutes) ?? 0
        briefingMode = try c.decodeIfPresent(String.self, forKey: .briefingMode) ?? BriefingMode.auto.rawValue
        useOnDeviceAI = try c.decodeIfPresent(Bool.self, forKey: .useOnDeviceAI) ?? false
        pixelMode = try c.decodeIfPresent(Bool.self, forKey: .pixelMode) ?? false
        customNames = try c.decodeIfPresent([String: String].self, forKey: .customNames) ?? [:]
        skins = try c.decodeIfPresent([String: String].self, forKey: .skins) ?? [:]
        briefing = try c.decodeIfPresent(Briefing.self, forKey: .briefing) ?? Briefing()

        if let saved = try c.decodeIfPresent([String: CharacterState].self, forKey: .characters) {
            characters = saved
            selectedID = try c.decodeIfPresent(String.self, forKey: .selectedID) ?? CharacterCatalog.defaultID
            lineup = try c.decodeIfPresent([String].self, forKey: .lineup) ?? [selectedID]
        } else {
            var legacy = CharacterState()
            legacy.level = try c.decodeIfPresent(Int.self, forKey: .level) ?? 1
            legacy.exp = try c.decodeIfPresent(Int.self, forKey: .exp) ?? 0
            legacy.fullness = try c.decodeIfPresent(Int.self, forKey: .fullness) ?? 72
            legacy.affection = try c.decodeIfPresent(Int.self, forKey: .affection) ?? 30
            legacy.lastTick = try c.decodeIfPresent(Date.self, forKey: .lastTick) ?? .now
            legacy.lastInteraction = try c.decodeIfPresent(Date.self, forKey: .lastInteraction) ?? .now
            characters = [CharacterCatalog.defaultID: legacy]
            selectedID = CharacterCatalog.defaultID
            lineup = [CharacterCatalog.defaultID]
            if let oldName = try c.decodeIfPresent(String.self, forKey: .displayName), oldName != "小深", oldName != "小鲸" {
                customNames[CharacterCatalog.defaultID] = oldName
            }
        }

        // 关键：每个角色的养成数据都要有独立条目，
        // 否则换了别人再存档时会被判成"角色不存在"，一下跳回小鲸。
        for profile in CharacterCatalog.all where characters[profile.id] == nil {
            characters[profile.id] = CharacterState()
        }
        if characters[selectedID] == nil {
            selectedID = CharacterCatalog.defaultID
        }
        lineup = lineup.filter { characters[$0] != nil }
        if lineup.isEmpty { lineup = [selectedID] }
        if !lineup.contains(selectedID) { lineup.insert(selectedID, at: 0) }
        if lineup.count > PetState.maxLineup {
            lineup.removeLast(lineup.count - PetState.maxLineup)
        }
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(ownerName, forKey: .ownerName)
        try c.encode(selectedID, forKey: .selectedID)
        try c.encode(lineup, forKey: .lineup)
        try c.encode(characters, forKey: .characters)
        try c.encode(customNames, forKey: .customNames)
        try c.encode(skins, forKey: .skins)
        try c.encode(focusMinutes, forKey: .focusMinutes)
        try c.encode(briefingMode, forKey: .briefingMode)
        try c.encode(useOnDeviceAI, forKey: .useOnDeviceAI)
        try c.encode(pixelMode, forKey: .pixelMode)
        try c.encode(briefing, forKey: .briefing)
    }
}
