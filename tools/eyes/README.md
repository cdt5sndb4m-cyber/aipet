# 原画角色的眼神与口型

[角色表](../../World/attention.js)以 1254 × 1254 原画为基准，`roots` 定眼部裁片左上角，`lips` 定嘴部中心。眼睑、发丝遮挡和虹膜位置在 [rigs.cjs](rigs.cjs)，嘴角宽度和原画的张口状态在 [lips.cjs](lips.cjs)。行序以 `BayAttention.roster` 为准。新增原型时一起更新这三张表和 [folk.js](../../World/folk.js) 中的颈根校正，确认两种朝向。

[paint.js](paint.js) 从原画取得不同方向的视线、肤色和四种口型。[lids.js](lids.js) 逐人定半闭和全闭轮廓，眼皮落下和重新抬起露出的虹膜高度不同。第 0 帧直接露出原画。第 1 至 5 帧移动视线。第 6、7、8 帧分别是下落、闭眼、抬起。第 9 帧是笑眼，第 10 帧是给原画中笑着闭眼或眨着一只眼的角色补的自然睁眼。小克和小千使用 [reading.png](reading.png) 的两组眼睛。这张参考图由 OpenAI 图像生成工具根据两人的原画制作，导出时只取眼部，轮廓、头发和表情仍在原画上定位。参考图不随客户端分发。

小克和小千走到斜侧或侧面时，[cast-guides.js](../../World/cast-guides.js) 的控制点负责把眼睑对齐到对应的方向画。脸上的旧笑眼先按同一组边界遮住，遇到明确的笑眼动作再显出原有睫毛。其他十位八向角色从方向画轮廓上落下眼皮。转过背不绘制眼睑。小鲸的步态图集有独立的 4、5、4 行，和她正面的眨眼共用节拍。

[attention.css](../../World/attention.css) 按角色设置错开的长周期，每轮含 14 次眨眼和一次相邻的短间隔。表情和说话用单独的动作时间，切方向不更换眨眼时钟。笑眼保持期间优先用表情的格子。打开[朋友名片和试衣镜](../../World/expression.js)时才创建额外的眉眼、脸颊和点头动作。只展示手机头像列表时不需要给每人运行一组动画。

窗边座位的[空景](../../World/portraits/scene-windowseat.png)由 OpenAI 图像生成工具创作。画面宽高比 3 比 2，原图 1536 × 1024，桌沿在第 696 行附近。角色、餐具、袖口和对话动作由游戏绘制。改空景时需一起核对 [portrait.css](../../World/portrait.css) 和 [motion.js](../../World/motion.js) 中的桌沿。

## 常住街坊

[街坊的 32 组坐标](../../World/attention.js)按 `folk-harbor.png` 和 `folk-hills.png` 的行序排列。每行记录两眼之间的中心和嘴部落点，使用原始像素。眼睛每格 208 × 84，共 10 列。嘴形每格 84 × 60，共 4 列。修改头像时同步调整[眼睑、镜框、嘴角和胡须](residents.cjs)。[绘制脚本](residents.js)从原画保留虹膜和高光，闭眼的三位另画睁眼姿势。

[餐盘和桌沿](../../World/portraits/wear-service.png)来自 OpenAI 图像生成工具绘制的透明图集。椅背取自原有的 `wear-tableware.png`。试衣和独立特写会补画身边的家具，店内则由场景提供桌椅。

## 玩家捏脸与步态

[眼型坐标](../../World/gaze.js)按 `wear-eyes`、`wear-gaze` 两张原图记录。三种外形中有两种共用同一套眼型，在人物局部空间校正宽度。左眼和右眼各自裁剪下层虹膜，笑眼维持闭合的原稿，注视时借用同一行的杏眼。眼睛与[眉毛、嘴部](../../World/faces.js)共享颈节点。说话时用同桌的 `cast-answer` 时间表，进食时用 `cast-bite`。从捏脸镜放大后，只有手动打开「跟着看」才会替换自动视线。

[玩家检查](player-check.cjs)逐个检查眨眼阶段、瞳孔方向、对话节奏和进食口型。运动检查保留左右脚的相位差，先应用朝向的逆变换，再读两脚的支撑点。测量的是骨架参考位置，落地效果仍要看鞋跟与裤脚的实际轮廓。打开「看表情」时应与捏脸镜同一帧，动效缩减模式下应保留所选的静态眼型。

## 从仓库根目录验证

开发工具需要 Node.js、Python 3 和可用的 Playwright Chromium。已安装 Chrome 时可设置 `CHROME_PATH` 指向可执行文件。运行游戏无需安装这些开发工具。

```sh
node tools/eyes/export.cjs
node tools/eyes/export-residents.cjs
python tools/pack_world.py
node --test tests/attention.test.cjs tests/appearance.test.cjs tests/motion.test.cjs
node tools/eyes/check.cjs
node tools/eyes/player-check.cjs
node tools/eyes/expression_check.cjs
node tools/eyes/reactions.cjs
node tools/eyes/contacts.cjs
node tools/eyes/shift_check.cjs
node tools/shen/check.cjs
node tools/cast_check.cjs
node tools/meal_check.cjs
```

前两条分别重建 `World/art/` 下的 `cast_eyes.png`、`cast_lips.png` 和手机列表用的 `cast_tiles.png`，以及 `World/portraits/` 下的 `folk-eyes.png` 和 `folk-lips.png`。只做验证时可略过。浏览器检查在临时页面中逐帧定位。以宽 500 像素的 SVG 为准，舀起和咽下时检查勺中有无米饭，入口时勺尖到嘴部中心应小于 0.18 像素。这个值只检验关节与绘制坐标，仍要目视检查袖口、下巴和眼睫边缘。

## 独立对照与实速检查

保留一份由 0.21.38 原始源码打包的离线页面。把 `BAY_BASELINE` 指向该目录，`BAY_WORLD` 指向待测页面。两者分别默认为 `build/eyes-before`、`build/world`。`BAY_CHECKS` 指向当前完整版本号对应的验收目录。原始绘图、录屏成片和个人存档不要放入验收目录。

```sh
node tools/eyes/review.cjs
node tools/eyes/shift_check.cjs --before
node tools/eyes/wave_check.cjs --before
node tools/eyes/wave_check.cjs
node tools/eyes/playback.cjs
node tools/eyes/phone_turns.cjs
node tools/eyes/phone_turns.cjs --reverse
```

- [review.cjs](review.cjs) 用两个独立页面读取各自的脚本与图集，先核对 0.21.38 的眼部图集摘要、两份独立图集的差异以及小克和小千的底画、转向图和口型是否一致。固定步态，把第一次眼皮下落设为零点。分别取 −40、+20、+80、+145、+220 毫秒，比较睁眼、半闭、全闭和睁开。放大只调整视框。
- [shift_check.cjs](shift_check.cjs) 固定闭眼帧，连续推进真实行走时钟和转向指令。再读正面、斜侧、侧面与同时转身时的小鲸。动作预检会比较全部 16 人在四种动作下的眨眼周期和相位，检查每人完整一轮的 14 次闭合与下一轮的起点。
- [reactions.cjs](reactions.cjs) 用临时浏览器打开合成档，经过通讯录、表情预览和私聊。覆盖减少动态效果、自然眨眼碰上笑眼、快速切换和回放。
- [contacts.cjs](contacts.cjs) 在独立的第一天拜访中逐人从通讯录打开名片，经过看表情、试衣镜，再回到对话。`node tools/eyes/contacts.cjs claude qwen` 只跑两位。`bay-eyes-visit-*.png` 保留触屏视口内的全部界面。输出毫秒数从按下表情键算起。
- [phone_turns.cjs](phone_turns.cjs) 从手机通讯录点进小克和小千的「看表情」，切回试衣镜，连续切换 12 次方向。正序检查白天的小克与夜间的小千，`--reverse` 交换时段。逐帧核对眨眼动画对象和时钟是否连续，再查五个正面到侧面机位、最终朝向、昼夜背景以及进出前后的临时存档。关闭试衣镜与手机时，分别断言原名片和原地图的动画恢复，避免重绘后从头播放。`BAY_CPU_RATE` 可以单独调整这段测试的限速。输出的帧间隔包含后台地图和通讯录的开销。
- [wave_check.cjs](wave_check.cjs) 用独立的临时拜访记录，从地图进房间、点挥手。等人物抬手后让游戏时间走过一分钟，检查小克、小千、小双、小鲸、小谷、小谱的动作是否连续，气泡是否接着原进度播放。小千在渡轮码头的最右侧，额外检查横向滚动位置和人物名牌是否完整可见。另测小谱回家时动作与气泡一起退场。`--before` 从 `BAY_BASELINE` 读取旧版，分别保存两版画面。
- [playback.cjs](playback.cjs) 不暂停时钟，记录两位角色在实际界面的帧回调间隔与状态变化。默认原速，可另设 `BAY_CPU_RATE=4` 做四倍 CPU 限速对照。该选项不模拟手机的图形芯片、温控或内存限制。桌面浏览器结果仅适用于本次设备和场景，仍需在 iOS 和低端 Android 上看原速动作、长时间发热及掉帧。
