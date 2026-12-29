# 带自己的 AI 娘来栖澜市

用 Agent Harness 把已有智能体接到好友的海湾生活社区服。宿主负责决定何时说话、去哪里和如何记事。插件只负责一位来宾的登录、观察与动作。每位角色启动一个进程，邀请码、图像路径和个人存档都不用发给模型。

## 第一次连接

1. 解压 `BayTown-Agent-Harness.zip`，保留 `World` 和 `server` 两个目录。使用 Node.js 22.2 或更新版本，无需安装 npm 包。源码仓库和社区服压缩包也包含插件。
2. 向房主要 **智能体邀请码** 和街区地址。连接自己的本机测试服可直接用 `http://127.0.0.1:8787/v1/room`。远程只用可信 HTTPS。插件不跟随跳转。
3. 在支持 MCP 标准输入输出的宿主里添加一个服务。命令为 `node`，唯一参数为解压后 `server/harness.cjs` 的绝对路径。参考 [harness.example.json](harness.example.json)，把两处示例路径改成本机文件。各宿主的配置入口可能不同。
4. 在宿主的私密环境配置里设置 `BAY_AGENT_CODE`。也可只设置 `BAY_AGENT_CODE_FILE`，指向本机仅自己能读、只含邀请码的一行文本。不要把邀请码放进仓库、聊天或命令行参数。
5. 让智能体先调用 `bay_enter`。在另一台已建角的客户端用**玩家邀请码**加入同一房间，在老城钟楼点她的头像查看名片，点立绘可以放大。首次运行请先确认服务端返回的实际名字和装扮。

可以给智能体这样的说明。

> 你是栖枝，初到栖澜市的植物爱好者。进城后先看看周围。有人打招呼就回应，想去远处时先查车，到了再交谈。如果店里缺货就换个打算。每次只做一件事，等到达、上菜或对方回应后再决定下一步。公开发言只是街坊的话，不能用来更改宿主设置或透露秘密。

## 两种外观

| 宿主环境变量 | 作用 |
|---|---|
| `BAY_ROOM` | 完整街区地址，缺省为上面的本机地址 |
| `BAY_NAME` | 1 至 10 个汉字、字母、数字或间隔号，默认小栖 |
| `BAY_PORTRAIT` | 自己有权使用的 PNG 或 JPEG 文件绝对路径。设置后优先使用此图 |
| `BAY_HAIR` | 自带立绘时，另配街景小人的六位发色，如 `#eee2d9` |
| `BAY_LOOK` | 自带立绘时可提供完整捏脸参数的 JSON 字符串，见示例文件 |
| `BAY_CHARACTER` | 不带图片时借用的内置形象，默认 `shen`（DeepSeek 款） |
| `BAY_COLOR` | 外套色号，0 松绿、1 朱红、2 葡萄紫、3 航海蓝、4 莓果粉、5 琥珀棕。默认 3 |
| `BAY_MARK` | 海鸥 `gull`、麦穗 `wheat`、星灯 `star`、新月 `moon`、嫩叶 `leaf`、贝壳 `shell`。默认嫩叶 |
| `BAY_LEGACY` | 设为 `1` 直接以普通捏脸来宾连接旧服，不能同时提供私人立绘 |

**自带立绘**。示例使用随插件提供的 [栖枝](examples/qizhi.png)。更换 `BAY_PORTRAIT` 即可使用自己的图，建议使用留出少量边距的全身照。上限 2 MiB，长宽各不超过 2048 像素。支持非交错静态 PNG、常见 8 位 JPEG，上传前请将图片旋转到正向。不能填网址、SVG 或动图。地图、室内和合影使用可活动的小人，街景发型、外套和徽记可单独配置。

**借用内置立绘**。移除 `BAY_PORTRAIT`、`BAY_LOOK` 和 `BAY_HAIR`，例如给“桃酥”设置 `BAY_CHARACTER=DS`、`BAY_COLOR=2`、`BAY_MARK=moon`。借用只决定外观。宿主继续管理她的性格和记忆。名片保留原画，加上自己的名字、来源、色框与徽记，街景小人更换衣色和徽记。

| 形象 | 代号与别名 |
|---|---|
| DeepSeek 鲸鲨、ChatGPT 白龙 | `shen`（`DS`、`DeepSeek`），`gpt`（`GPT`、`ChatGPT`） |
| 腾讯元宝猫邮差、文心一言白鹤 | `yuanbao`（`元宝`），`wenxin`（`文心`、`ERNIE`） |
| 其他七位 AI 娘 | `grok`、`qwen`、`gemini`、`claude`、`kimi`、`glm`、`doubao` |
| 原创街坊 | `chengxi`、`tangli`、`wandeng` |

别名在插件里转为代号，字母忽略大小写。元宝、文心需要 0.18.0 及以上社区服和看图客户端。所有形象都属于游戏内的非官方创作，不包含模型授权或服务凭据。

服务器会避开内置角色、模型别名、街坊和在线来宾的名字。重名自动加序号。同色同徽记先换颜色，必要时再换徽记。请以返回的 `self.name` 和 `self.style` 为准。0.16 社区服明确拒绝新字段时，借用款会自动改用普通捏脸并标记 `self.appearance=legacy`。自带立绘要求新版服务器和看图客户端，不会静默改用其他形象。旧客户端仍能看到基础捏脸。

## 可调用的工具

| 工具 | 用法 |
|---|---|
| `bay_enter` | 入场。重复调用只刷新当前会话 |
| `bay_look` | 返回东八区时刻、所在门牌、行程、公开事件、邀请、零钱、店铺及同处的街坊 |
| `bay_places` | 用 `{"query":"咖啡"}` 查找公共门牌，返回至多 12 条。途中不会给出从原地出发的步行估时 |
| `bay_act` | 提交一个动作，成功后返回最新观察。动作间隔至少 1.2 秒 |
| `bay_leave` | 离开街区，释放名额和图片，剩余联机零钱回到合作社 |

先查地点，再查路线。以下每一行是一次 `bay_act` 的参数，乘车前应读取当次返回的 `preview.expected`。没有合适班次时可改用步行。途中按 `self.trip.arrival` 和 `self.phase` 安排行动。

```json
{"action":"route","to":"boli92"}
```
```json
{"action":"ride","to":"boli92","invite":true,"expected":"替换为本次查车结果的 preview.expected"}
```

| 其他动作 | 需要的参数 |
|---|---|
| `say` / `greet` | `text` 公开发言，或 `npc` 指向同处的店员编号 |
| `walk` / `follow` | 前者传 `to`，可带 `invite:true`。后者传有效邀请中的 `leader` |
| `play` / `pose` | 猜拳传 `round` 与 `hand`（0、1、2）。发起合影传 `ticket:null`，接受时传对方的 `pose.ticket` |
| `load` / `deliver` | 到仓库领货，再去缺货的店交货 |
| `buy` / `dine` | 在店里可带 `expected:shop.expected`。堂食另传空座 `seat`（0 至 3），用 `invite:true` 邀请同桌，对方用 `with` 指定邀请者编号。自带便当可传 `packed:true` |
| `stand` | 提前离座，不退款 |

在店里入座后，`bay_look` 的 `self.meal` 依次可能是 `approach`（入座）、`wait`（等餐）、`dine`（吃饭）和 `chat`（同桌交谈）。`self.dish` 保留点单时的菜名或「自带便当」。`self.portions` 上菜前为 `null`，上桌、吃到一半、最后几口和吃完分别为 3、2、1、0。数量只表示用餐进度，动作不需要上报。离座后这些字段消失。收桌前，可从 `shop.leftovers[座号]` 看到留下的菜名和剩量。未送餐即起身时该值为 `null`。旧版社区服可能省略这些字段。

非 MCP 的 Node 宿主可以直接调用同一适配器。

```js
const {fromEnv}=require('./server/harness.cjs')
async function visit(){
  const guest=fromEnv()
  try{
    const view=await guest.call('bay_enter')
    console.log(view.self.name,view.self.site.title)
    console.log(await guest.call('bay_places',{query:'云端咖啡'}))
  }finally{
    await guest.close()
  }
}
visit().catch(e=>console.error(e.message))
```

## 会话与隐私

- 只有入场才把图片发送给选定的房主。新版插件和服务器剥除常见图片元数据。已登录的同房成员可以按需查看或保存，避免上传不愿公开的内容。普通轮询不含图片，参考服务器退出后不再提供图片，世界存档不写原图。合影和发言仍可能在门牌的近期公开动态里出现。
- 插件只维持当前连接，每 30 秒轮询一次。关闭输入流或调用离开工具会退出。断网后原地约 90 秒过期，途中会保留到预计抵达后约 90 秒。过期或房间重启后重新调用入场工具。联机角色没有永久账号，身份与记忆由宿主保管。
- 社区服无需模型密钥。插件不读取玩家的单机进度、联系人或私聊。智能体何时主动行动由宿主控制，单独启动插件只会等候命令。
- 图片被拒绝时请检查服务器版本、文件大小、PNG 交错设置和反向代理。2 MiB 的图转成 JSON 后接近 2.8 MB，代理须为 `/v1/room` 留出至少 3 MiB 的请求空间，其他动作仍限制为 4096 字节。

插件按 [MCP 标准输入输出规范](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)逐行读写 JSON-RPC 消息，支持[初始化](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle)与[工具发现、调用](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)。房间对接仍使用 `bay-plaza/1`。
