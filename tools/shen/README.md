# 小鲸的八向行走

游戏随包读取[透明图集](../../World/art/shen_stride.png)，正常运行和三端打包都不依赖这个美术工具。源稿和 WebGL 预览只在制作动作时使用。

## 看原画和步态

在仓库根目录执行 `node tools/shen/build.cjs`，用支持 WebGL 2 的桌面浏览器打开 `build/Shen.html`。页面内嵌笔刷图和脚本，断网可用。空格暂停，方向键前后移一帧。可以对照站立原画，切到脚步特写看脚跟和鞋尖着地。海滨场景按十秒一圈设计，独立于游戏时钟。

## 修改动作

- [layers.js](layers.js) 按原画坐标切分手臂、裙边、尾鳍和侧身小腿，补出转动后才露出来的部分。[front.js](front.js) 在衣领和下颌之间逐渐分配颈部转角。
- [gait.js](gait.js) 给左右脚安排支撑和腾空时段，沿鞋底轮廓滚动支点，再从髋和踝反算膝盖。每周期在侧视图走过 560 个原稿像素。
- [profile.js](profile.js) 负责侧面。[angles.js](angles.js) 把同一个步态投影到正面、斜前、斜后和背面，按前后关系绘制两条腿，再覆盖裙摆。换了图的尺寸或身体比例，要重新量锚点和遮罩。
- [sleeves.js](sleeves.js) 逐个视角划出活动的手臂，随肘部转动。领结、胸口和腰带共用一个刚体变换，头围绕颈部轻微转动。用 `node --test tests/shen.test.cjs` 检查面部、肩宽、腰带及胸前斜线的长度，并确认手臂仍有独立位移。
- [stage.js](stage.js) 驱动海滨预览。正式游戏从[街道](../../World/motion.js)和[室内](../../World/venue.js)取得朝向。[原稿提示词](ART.md)记录了绘制参考。

## 导出游戏用图

可选的美术依赖是 Playwright、Chromium 和 sharp。本次用 Playwright 1.62.1 和 sharp 0.35.6。在临时工具目录安装依赖也可以，确保 Node 能解析这两个包。使用现有 Chrome 时，把 `CHROME_PATH` 设为可执行文件路径，否则使用 Playwright 安装的 Chromium。

```sh
node tools/shen/export.cjs
```

命令生成 `build/Shen.html` 与 `build/shen_stride.png`，逐格检查空白和触边。浏览器、显卡或调色板量化版本可能影响边缘像素。确认画面后将 PNG 复制到 `World/art/shen_stride.png`，执行 `python tools/pack_world.py`，打开 [character_studio.html](../character_studio.html) 查看实际游戏效果。

整图为 3360 × 3500。每格 280 × 350，横向 12 格，纵向 10 行。每两行构成一轮 24 帧，依次为正面、右前、右侧、右后和背面。左侧方向镜像另一侧并交换两行以保持承重脚。图集已经合成了裙装，这套动作只匹配小鲸原装。
