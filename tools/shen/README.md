# 小鲸的十六向行走

游戏随包读取[主方向](../../World/art/shen_stride.png)、[转身](../../World/art/shen_turn.png)和[眼睑](../../World/art/shen_lids.png)三张透明图集。源稿和 WebGL 预览只在制作动作时使用，正常运行和三端打包都不依赖这个美术工具。

## 看原画和步态

在仓库根目录执行 `node tools/shen/build.cjs`，用支持 WebGL 2 的桌面浏览器打开 `build/Shen.html`。页面内嵌笔刷图和脚本，断网可用。空格暂停，方向键前后移一帧。可以对照站立原画，切到脚步特写看脚跟和鞋尖着地。海滨场景按十二秒一圈设计，独立于游戏时钟。

## 修改动作

- [layers.js](layers.js) 按原画坐标切分手臂、裙边、尾鳍和侧身小腿，补出转动后才露出来的部分。[front.js](front.js) 为[正面走姿](poses/forward.png)准备肩部、衣袖后方的衣料和裙摆。
- [rear.js](rear.js) 处理[侧后](poses/rearturn.png)和[近背面](poses/rearwind.png)的袖下衣料。海滨样片里，转到正背面时用三次贝塞尔曲线绘制尾柄，单独旋转尾鳍。游戏里每个角度按图集播放。
- [gait.js](gait.js) 给左右脚安排支撑和腾空时段，沿鞋底轮廓滚动支点，再从髋和踝反算膝盖。每周期在侧视图走过 612 个原稿像素。髋部先承重，肩膀随后下沉，手腕比手肘晚回摆。
- [profile.js](profile.js) 负责侧面。[angles.js](angles.js) 把同一个步态投影到正面、斜前、斜后和背面，按前后关系绘制两条腿，再覆盖裙摆。换了图的尺寸或身体比例，要重新量锚点和遮罩。
- [sleeves.js](sleeves.js) 用侧面原稿的袖子和垂手姿势构建两条手臂。`sleeveJoints` 标出肩、肘、腕和指尖，`armAnchors` 记录各视角的近侧和远侧肩点。背面单独裁切。用 `node --test tests/shen.test.cjs` 检查手腕高度、手脚配合、面部、肩宽和腰带。
- [eyes.js](eyes.js) 在脸部坐标中绘制眼睑和睫毛。正面、斜前和侧面分别标定，沿用头部变换。
- [stage.js](stage.js) 驱动海滨预览。落脚点沿曲线排列，转身时提前看向下一段路。游戏从[街道](../../World/motion.js)和[室内](../../World/venue.js)取得八个主方向，`turnPath` 沿较短的方向每隔 22.5° 加入一帧。试衣镜的八个方向键仍可直接选定方向。[原稿提示词](ART.md)记录了绘制参考。

## 导出游戏用图

可选的美术依赖是 Playwright、Chromium 和 sharp。本次用 Playwright 1.62.1 和 sharp 0.35.6。在临时工具目录安装依赖也可以，确保 Node 能解析这两个包。使用现有 Chrome 时，把 `CHROME_PATH` 设为可执行文件路径，否则使用 Playwright 安装的 Chromium。

```sh
node tools/shen/export.cjs
```

命令生成 `build/Shen.html`、`build/shen_stride.png`、`build/shen_turn.png` 与 `build/shen_lids.png`，逐格检查步态图是否空白或触边，以及眼睑是否画出。浏览器、显卡或调色板量化版本可能影响边缘像素。确认画面后将三张 PNG 一起复制到 `World/art/`，执行 `python tools/pack_world.py`，打开 [character_studio.html](../character_studio.html) 查看实际游戏效果。

两张步态图每格 280 × 350，横向 12 格，每两行构成一轮 24 帧。主方向图为 3360 × 3500，依次为正面、右前、右侧、右后和背面。转身图为 3360 × 2800，依次为 22.5°、67.5°、112.5° 和 157.5°。左侧七个方向镜像另一侧并交换两行以保持承重脚。图集已经合成了裙装，这套动作只匹配小鲸原装。

游戏中 `--shen-step` 控制单步时长，默认 600 毫秒。两步走完一个周期。试衣间的「下一帧」读取单步动画时长并除以 12。

[眼睑图](../../World/art/shen_lids.png)为 3360 × 280，每格 280 × 140。正面、右前和右侧各占四列。上下两行分别配合步态第 8 至 11 帧和第 20 至 23 帧，从 0 计数。[游戏动画](../../World/motion.css)每四个周期播放一次眨眼。修改步态、帧率或眨眼时机时要同步检查两张图的位置。
