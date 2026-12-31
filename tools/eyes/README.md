# 原画角色的眼神与口型

[角色表](../../World/attention.js)以 1254 × 1254 原画为基准，`roots` 定眼部裁片左上角，`lips` 定嘴部中心。眼睑、发丝遮挡和虹膜位置在 [rigs.cjs](rigs.cjs)，嘴角宽度和原画的张口状态在 [lips.cjs](lips.cjs)。行序以 `BayAttention.roster` 为准。新增原型时一起更新这三张表和 [folk.js](../../World/folk.js) 中的颈根校正，确认两种朝向。

[paint.js](paint.js) 在画布上按原图采样虹膜和嘴边的肤色，补画闭眼、笑眼和不同开合的口型。原画中笑着闭眼的三位使用单独的虹膜配色。小双的原画眨着右眼，动起来时第 10 帧给她补上蓝色虹膜，和左边的红眼一起追随杯子。第 0 帧眼睛直接露出原图。说话和吃饭时嘴部用四种状态，原画原有的张嘴或微笑会保留在其中一帧。工作台、试衣镜和街道共用同一套 [CSS](../../World/attention.css)。未开启动画或查看静态照片时隐藏局部裁片。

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
node tools/meal_check.cjs
```

前两条分别重建 `World/art/` 下的 `cast_eyes.png` 和 `cast_lips.png`，以及 `World/portraits/` 下的 `folk-eyes.png` 和 `folk-lips.png`。只做验证时可略过。浏览器检查在临时页面中逐帧定位。以宽 500 像素的 SVG 为准，舀起和咽下时检查勺中有无米饭，入口时勺尖到嘴部中心应小于 0.18 像素。这个值只检验关节与绘制坐标，仍要目视检查袖口、下巴和眼睫边缘。
