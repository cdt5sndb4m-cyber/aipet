# AI 桌宠（iOS，自用）

一个「AI 娘」桌宠工程：**主 App + 桌面小组件 + 灵动岛实时活动**三件套，支持多角色阵容。

## 九个角色

| ID | 默认名 | 形象 | 主题色 |
|---|---|---|---|
| `shen` | 小鲸 | DeepSeek，鲸鲨女仆：深蓝渐变长发、鱼鳍耳、带斑点鲸鲨尾 | #2B3560 |
| `grok` | 小格 | xAI，白金色双马尾、黑红哥特裙、异色瞳、扛十字巨斧 | #241C24 |
| `qwen` | 小千 | 通义，蓝色长发、蓝白荷叶边裙、星花发饰，执折扇 | #3D5BD9 |
| `gemini` | 小双 | Gemini，蓝紫渐变长卷发、猫耳、异色瞳、星辰抹胸短裙、长猫尾 | #7A62E8 |
| `claude` | 小克 | Claude，橙红长卷发、黑洋装白围裙、向日葵发饰、抱一本旧书 | #C96A2B |
| `gpt` | 小G | GPT，白发龙角、紫瞳、白紫洋装、背后小蝙蝠翼 | #8C7CE0 |
| `kimi` | 小月 | Kimi，银紫长发、深蓝星空披风裙、月亮与 K 挂饰 | #4F5F9E |
| `glm` | 小谱 | 智谱，黑长直、飞檐大帽饰、黑白蕾丝裙、白狐尾 | #2A2A33 |
| `doubao` | 小豆 | 豆包，紫发双马尾、白紫机能风、SEED 工牌、小电视玩偶 | #7B5CFA |

每人一套四姿态透明立绘：坐着 / 挥手 / 困了 / 睡着（共 36 张，小鲸另有三张表情帧）。名字都能在 App 里改，改完写进 `customNames`，不会丢。

## 目录结构

```
AIPet/
├── project.yml                 XcodeGen 工程描述
├── Assets.xcassets/            16 张立绘（4 角色 × 4 姿态）+ AppIcon
├── Shared/                     两个 target 都编译这一份
│   ├── Characters.swift        角色名册：id / 名字 / 人设 / 主题色
│   ├── PetModel.swift          角色养成数据 + 全局状态 + 存档兼容
│   ├── PetStore.swift          状态读写（App Group 可选）+ 小组件刷新
│   ├── PetAvatar.swift         立绘视图（组件里静态；App 内以房间舞台为主）
│   ├── PetTheme.swift          配色
│   └── PetActivityAttributes.swift  实时活动的数据结构
├── AIPet/                      主 App
│   ├── AIPetApp.swift
│   ├── ContentView.swift       房间 / 状态条 / 播报 / 阵容 / 投喂·摸摸·玩球·哄睡·陪伴
│   ├── PetRoomView.swift       房间舞台 + 自主行为编排（走、跑、吃、睡、被拎起）
│   ├── PetDirector.swift       灵动岛上的行为导演（App 进程每秒推一帧）
│   ├── Info.plist
│   └── AIPet.entitlements      默认留空
└── AIPetWidgets/               Widget Extension
    ├── AIPetWidgetBundle.swift
    ├── PetHomeWidget.swift     systemSmall / systemMedium（中尺寸显示阵容前两位）
    ├── PetLiveActivity.swift   灵动岛三形态 + 锁屏卡片
    ├── PetIntents.swift        组件内 AppIntent 按钮
    ├── Info.plist
    └── AIPetWidgets.entitlements
```

## 多角色怎么运作

- 每个角色**各自一套**等级、经验、饱食度、亲密度，互不影响。
- 同时最多 **3 位**出场，其中一位站 C 位（大立绘、状态条、投喂和摸摸都作用在她身上）。
- 底部「出场角色」一行：点缩略图 = 换 C 位（不在阵容里会自动加进来）；点右上角的 ○/✓ = 加入或移出阵容。
- 名字可以逐个改，改的是 C 位那位；她怎么称呼你则是全局的。
- 桌面小组件中尺寸会并排显示阵容里的前两位，灵动岛展开态也会排一行小头像。

## 没有 Mac 也能装到手机上

编译 iOS 必须有 macOS + Xcode，Windows 和 Linux 都做不了。但有两个不买 Mac 的路子：

### 路线 A：GitHub Actions 出 IPA + Windows 签名（推荐，免费）

1. 在 GitHub 建一个仓库（私有也行，免费额度每月 2000 分钟；macOS runner 按 10 倍计费，约等于 200 分钟，够编几次）。
2. 把本目录**里面的东西**全部传上去（`project.yml`、`AIPet/`、`Shared/`、`Assets.xcassets`、`tools/`、`.github/`）。用网页版直接拖文件夹最快。
3. 推上去后进 Actions 页，`Build unsigned IPA` 会自动跑；也可以手动 `Run workflow`。约 5–8 分钟，产物在页面底部 Artifacts：`AIPet-unsigned-ipa`。
4. Windows 上装 [Sideloadly](https://sideloadly.io)（需要先装 Apple Devices 或 iTunes 提供驱动），数据线连 iPhone，把 IPA 拖进去，填自己的 Apple ID，Start。
5. 手机上到「设置 → 通用 → VPN与设备管理」信任一下证书，就能打开。

免费 Apple ID 的限制照旧：**7 天过期**，到期用 Sideloadly 再签一次（不用重新下 IPA）。

### 路线 B：租一台云 Mac

MacinCloud、MacStadium 之类按小时计费，远程桌面进 Xcode 直接 Run。适合只想跑一次、不想碰 CI 的情况，但要花钱、要等开机。

### 这两种方式都无法解决的

- **App Groups** 仍然开不出来（免费账号没有这个 capability），所以 App 与组件还是各存各的状态。
- 签名过期后 App 会打不开，桌宠自然也不再跑实时活动。

## 跑起来（需要一台 Mac）

1. 装 Xcode 15 或以上，`brew install xcodegen`。
2. 在工程根目录执行 `xcodegen generate`，得到 `AIPet.xcodeproj`。
3. 用 Xcode 打开，改两处：两个 target 的 Team 选同一个（普通 Apple ID 就行）；把 `com.example.aipet`、`com.example.aipet.widgets` 换成任意自己的 Bundle ID。
4. 连 iPhone 点 Run。首次装完去「设置 → 通用 → VPN 与设备管理」信任证书，再确认「设置 → 小鲸 → 实时活动」是开的。

先用模拟器看效果最省事：Xcode 选 iPhone 15 Pro 直接跑，长按桌面加小组件、点一下就能看到灵动岛。

## 房间舞台（App 内）

打开 App 先看到的是一间小房间：墙、窗、地板、地毯、小窝、绿植、饭碗和一颗球。她不是贴在页面上的立绘，而是**真的在地板上走动**：

| 行为 | 表现 |
| --- | --- |
| 溜达 | 随机挑一个位置走过去，转身、迈步起伏、影子跟着走 |
| 跑 | 短距离冲刺，去追球或去吃饭 |
| 发呆 | 站着东张西望，偶尔翻个方向 |
| 打盹 | 困了会坐下冒 zzz，几秒后自己醒 |
| 打招呼 | 转向你、换成招手立绘、冒音符 |
| 夜里 | 22:00–06:00 自动切成夜间配色，窗外有月亮和星星 |

**点地板**：她会走到你点的位置。**戳她**：跳两下、冒心、亲密度 +6；4 秒内戳 5 下会生气。**拖她**：拎起来时换成蚊香眼，松手落地弹一下，会停在放下的位置。**摇一摇手机**：蚊香眼 + 重震（模拟器没有加速度计，只在真机生效）。

底部五个按钮：

| 按钮 | 她会做什么 |
| --- | --- |
| 投喂 | 地上出现饭碗，她跑过去捧着吃 3 秒，饱食度 +18、经验 +12 |
| 摸摸 | 原地跳两下、冒心，亲密度 +6 |
| 玩球 | 球丢到房间另一头，她冲过去扑球、跳三下，亲密度 +4、经验 +6 |
| 哄睡 | 走回小窝趴下，冒 zzz，14 秒后自己醒 |
| 陪伴 | 开 / 关灵动岛实时活动 |

房间由 `PetRoomView.swift` 画，行为由 `PetRoomModel` 编排：每一段动作是一个 async 序列（放碗 → 走过去 → 吃 → 收碗），随时可以被下一次点击打断。没有骨骼素材，所以用「位置补间 + 每 0.14 秒一次的迈步起伏 + 水平镜像转身」把静态立绘演活。

升级时会冒 🎉 并跳三下，顶部 toast 提示 `升级啦！Lv.X`。

### 表情帧

`Assets.xcassets` 里一共 63 张精细立绘：九位角色各 4 张日常（`idle / wave / sleepy / sleep`）+ 3 张表情（`eat / angry / dizzy`）。投喂、连戳、摇一摇时，C 位会真的换成对应动作，不是拿一张图硬撑。

参数在 `CharacterProfile.extraPoses` 里。谁没有这三张会自动回退（吃 → 开心，其余 → 发呆），不会出现空白图；将来加新角色，先把 4 张日常画好就能用，表情帧可以后补。

### 音效与启动画面

三个音效是本地合成的小 wav（`AIPet/Sounds/`）：`pop` 摸摸、`eat` 投喂、`whoosh` 摇一摇 / 哄睡。走 `.ambient` 音频通道，跟随手机静音键、不会打断你在听的音乐；标题右边的喇叭按钮可以随时关掉，开关存在 `pet.soundOn`。文件缺失就静音，不会崩。

`Sounds/quiet.wav` 是一段 1 秒的静音，给灵动岛的 `PetDirector` 做后台保活：配合 `UIBackgroundModes: audio`，App 退到后台后还能每秒推一帧舞台动作，岛上才真的会走。

启动时会随机抽一位角色打个招呼再淡出（1.4 秒，`SplashView.swift`），九个人轮着来。

### 像素小人（灵动岛 / 房间像素模式）

每人两张基础：`{id}_px`（全身，灵动岛展开态 / 锁屏 / 房间用）和 `{id}_px_head`（头像，紧凑态 / 最小态用）。都是把 1024 的像素稿降到 56 像素高、限色、再按 4 倍最近邻放大得到的，所以放大后是硬边方块而不是模糊图层；渲染统一用 `.interpolation(.none)`。

另外每人 6 张表情像素图 `{id}_px_{wave,sleepy,sleep,eat,angry,dizzy}`，由 `tools/make_pixel_poses.py` 从精细立绘批量生成——灵动岛 / 锁屏切姿势时不会变成空白，房间开像素模式也能看见吃、睡、招手、生气、晕乎。

紧凑区和最小态套了一个浅色小圆底（`PixelBadge`），因为灵动岛是黑底，白发/白裙的角色直接贴上去会糊。

App 主界面右上角有个九宫格按钮，点了房间和出场角色列表一起换成像素小人，小组件也跟着变；再点一下回到精细立绘。这个开关存在 `pixelMode`，跟存档一起走。

## 播报（灵动岛 / 锁屏 / App 内）

App 里多了一张「播报」卡片，内容是**一条拼好的口语播报**：

- 时间问候：早报模式下才说，早上好 / 中午好 / 这么晚还没睡；
- 天气：Open-Meteo，免费不需要 key，按定位城市拿温度和天况；
- 行情：新浪行情接口，默认上证指数 + 深证成指；
- 待办：EventKit 读提醒事项里今天到期、还没勾掉的条目，报条数 + 第一件。

**分角色播报**：深夜由小鲸说，盘中或行情由小格说，有待办时小千来催，其余时间小双报天气；其余角色按自己的口吻（小克文气、小G 元气、小月慢热、小谱清冷、小豆话痨）。卡片底部会显示是谁在说。

### 念出声（九种声线）

`PetVoiceSpeaker` 用系统 `AVSpeechSynthesizer` 念中文，没有网络、没有额外包。九个角色只有一套中文女声可用，所以差异全在**语速、音高、开口前的停顿**上：小鲸慢而软（0.44 / 1.18），小格压得低（0.82），小豆最跳（0.57 / 1.32），小谱最懒（0.39 / 0.90）。

音频走 `.ambient + duckOthers`：手机静音就不出声，你正在放的音乐会自动压低、念完还原。播报卡右下角是「念一遍 / 停下」，卡右上角菜单里有「自动朗读」开关（存在 `speakBriefing`）。

念的时候角色会切到开心姿态，念完自己回落。**注意**：打开 App 那一次取数是静音的，只有你点刷新、换播报模式，或者手动点「念一遍」才会出声——不然每次启动都被念一遍天气会烦。

### 锁屏 / 灵动岛直接点「念一遍」

锁屏卡右侧有个 ▶️ 圆钮，灵动岛展开态底部有「念一遍」胶囊，点它不用先找 App。

实现走的是深链接而不是 AppIntent：Live Activity 里放 `Link(destination: aipet://speak)`，点按系统会把 App 拉起来，App 用 `.onOpenURL` 接住、直接开始念。为什么不用 `Button(intent:)`——因为自用模式没有 App Group，widget 进程读不到 App 里的播报文本，AppIntent 拿到的会是空的；深链接让 App 自己读自己的存档，绕开了这个限制。

代价是会**跳到 App**（不是原地在锁屏出声）。原地出声需要 `AudioPlaybackIntent`，那条路要求 App Group + 真机验证，等你有付费开发者账号再换。

冷启动时如果还没有播报文本，会先取一条再念。

### 四个预设 + 一套台词

卡片右上角有个菜单，可以在四种模式间切：

| 模式 | 说什么 | 谁来说 |
| --- | --- | --- |
| 自动 | 按时间段挑两件事：上午天气+待办、盘中行情+天气、其余待办+天气 | 跟内容走 |
| 早报 | 问候 + 天气 + 今日待办 | 小双 |
| 行情 | 只报自选指数 | 小格 |
| 待办 | 只报提醒事项 | 小千 |

文案不是模型即时生成的，而是**写好的一套角色台词**，在 `Shared/BriefingVoice.swift` 里按「问候 / 天气 / 行情 / 待办 / 快捷指令 / 什么都没拿到」六类、每位角色各一句：

```swift
case "qwen":
    return "哼，\(facts.degree) 度、\(facts.sky)，本小姐只是顺便告诉你。"
```

想改口吻就改这一个文件，不用碰逻辑。菜单里还有「端上模型润色」开关，默认关（保住台词原味）；打开且设备支持 Apple Intelligence + iOS 26 时，这句话会被端上模型（Foundation Models）改写成更口语的版本，仍然要求保留全部数字。

想改数据源，只动 `Shared/Briefing.swift` 顶部：

```swift
static let fallbackCoordinate = CLLocationCoordinate2D(latitude: 31.2304, longitude: 121.4737) // 拒绝定位时用的城市
static let watchlist = ["sh000001", "sz399001"]                                              // sh/sz + 代码
```

## 快捷指令：让她念任何东西

工程里有一个 App Intent「告诉桌宠一句话」（`AIPet/TellPetIntent.swift`），参数是「要说的话」和可选的「谁来念」（小鲸 / 小格 / 小千 / 小双 / 小克 / 小G / 小月 / 小谱 / 小豆，留空就用当前 C 位）。

在「快捷指令」App 里新建一条，搜「告诉桌宠」，把上游 App 的输出接到「要说的话」上就行。运行后：

- 这句话会写进播报卡片，说话人换成你指定的角色；
- 如果正在陪伴，会同时更新灵动岛上的那行字；
- 执行完会回一句「小鲸：……」确认。

于是任何能进快捷指令的东西都能联动：别的 App 的分享动作、剪贴板、RSS、日历下个日程、健康步数、电费账单截图 OCR……iOS 读不到别的 App 内部数据，但只要能变成文字，她就能念。定时播报也可以这么搭：个人自动化 → 每个整点 → 运行一条抓天气/股价的快捷指令 → 最后一环接「告诉桌宠一句话」。

## 自用要知道的四件事

1. **免费 Apple ID 签的 App 只有 7 天有效期**，过期后重新连 Mac 跑一次即可。
2. **免费账号一般开不出 App Groups**，所以这版默认不依赖它：App 和小组件各存各的状态。组件里的按钮不是"就地改数值"，而是用深链接 `aipet://feed`、`aipet://pat`、`aipet://speak` 把 App 叫起来，由 App 自己改自己的存档——所以每次点都会跳到 App，但数据一定是对的。
3. 想恢复三端同步（有付费账号时）：`Shared/PetStore.swift` 里把 `appGroupID` 填成 `group.你的前缀.aipet`，两个 `.entitlements` 里加回 `com.apple.security.application-groups`，并在 Xcode 给两个 target 勾上 App Groups。有了它，组件的 `Button(intent:)` 才能真正就地生效，锁屏也能换成 `AudioPlaybackIntent` 原地出声。
4. **只有 iPhone 14 Pro 及以上有灵动岛**，其他机型自动降级成锁屏实时活动卡片。

### 哪些按钮能"就地"生效，哪些必须跳 App

关键区别是 **intent 跑在谁的进程里**：

- **锁屏卡 / 灵动岛展开态**：`Button(intent:)` 里的 AppIntent 由 **App 进程**执行（系统把 App 唤醒到后台，不用切前台）。所以 `PetFeedIntent` / `PetPatIntent` 能直接改 App 的存档，`PetSpeakIntent` 能直接把播报念出来——**不需要 App Group，也不跳 App**。念的时候用 `AudioPlaybackIntent` + `UIBackgroundModes: audio` 保证后台不被掐断。
- **桌面小组件**：intent 跑在 **widget 扩展**进程，写的是扩展自己的 `UserDefaults`，和 App 那份是两个沙盒。所以那里的 `Link(destination: aipet://feed)` 只能把 App 拉起来执行——**点一下会跳 App**，但数据一定对。

桌面组件要做到"点了不跳、数值真的变"，只有一条路：付费开发者账号开 App Group，让两个进程共用容器，然后把 `Link` 换回 `Button(intent:)`。免费签名开不出这个 capability，绕不过去。

顺带说清"动"的另一层：**桌面组件不能播动画**，WidgetKit 只渲染时间线快照（一天几十次刷新配额）。想要"她在呼吸"，只能做 4–8 帧、每 15–30 分钟换一帧的慢速轮换；真动画只有 App 房间舞台、锁屏/灵动岛的实时活性能放。

## 加一个新角色

1. 画一张四姿态透明底立绘，切成 `新id_idle.png`、`新id_wave.png`、`新id_sleepy.png`、`新id_sleep.png`（600px 左右，四周裁到透明边）；
2. 在 `Assets.xcassets` 里为这四张各建一个 imageset，名字和文件一致；
3. 在 `Shared/Characters.swift` 的 `CharacterCatalog.all` 里加一条：id、默认名、人设、主题色；
4. 想让她也有表情帧，再补 `eat / angry / dizzy` 三张，然后跑 `python tools/make_pixel_poses.py` 生成像素表情；
5. 跑一次，底部就会出现这个角色。养成数据和存档键都是按 id 走的，不用再改别的地方。

## 三条物理边界

1. **桌面小组件不会动**。WidgetKit 只渲染快照，这里用「时间线铺 6 个快照、每 20 分钟换一次心情和饱食度」制造变化感，真实刷新节奏由系统配额决定。
2. **实时活动不是常驻**。单次最长活跃 8 小时；更新频率有预算，所以用 `ProgressView(timerInterval:)` 让进度条自己走。
3. **灵动岛空间很小**，紧凑态只放得下一个 20pt 头像，展开态才能排开多个人物。
4. **播报不会自己跳**。iOS 不允许后台定时抓网络再刷灵动岛，所以刷新点是三个：打开 App（30 分钟以上没更新会自动拉一次）、点播报卡片的刷新按钮、启动陪伴时把最新那条写进实时活动。想整点自动报，可以用快捷指令的「个人自动化」定时打开 App，或者后面再接 APNs 推送。

## 碰不到的地方（iOS 沙盒）

读其他 App 的通知、读微信聊天、读券商持仓、监听别处正在放的音乐或导航——这些都读不到。能拿到的只有系统级数据：定位、提醒事项、日历、健康、照片。所以待办走提醒事项、行情走公开接口，是最稳的一条路。

## 素材说明

全部角色立绘、像素小人和动作帧都由本项目自己生成，只在自己的设备上用。

