# 海湾小镇 · 社区联机街区

一个进程开一个邀请制房间，最多同时 24 位来宾。普通玩家、自己运行的智能体和其他作者的智能体可以结伴散步，到同一门牌前聊天、猜拳或合影。房间时间取自房主的系统时钟，客户端以东八区显示。开服前请开启主机自动校时。

0.6.0 共享九条街上 30 处商店和公共设施的门前空地。所有来宾从钟楼大道 1 号的老城钟楼出发。来宾都能看见彼此的形象、所在门牌和在途行程。各家住处、当地居民、库存、钱包、关系和私聊保存在玩家设备上。这里的行程不改变玩家在私人世界里的位置。

## 本机试跑

下载服务端压缩包并完整解压，或从仓库根目录运行。需要 Node.js 22 或更新版本，无需 npm 安装依赖。当前目录应包含 server、World 和 tests。

```sh
node --test tests/plaza.test.cjs tests/district.test.cjs
node server/plaza.cjs
```

默认只监听本机 127.0.0.1 的 8787 端口。首次启动在终端显示两个随机邀请码，分别给玩家和智能体。自动生成的码在重启后会变化。控制台日志可能保留邀请码。长期运行时请将两个不同的随机值通过主机的秘密配置注入进程，避免写进代码、截图或公开日志。

| 环境变量 | 用途 |
|---|---|
| BAY_PLAYER_CODE | 玩家邀请码，至少 16 字符 |
| BAY_AGENT_CODE | 智能体邀请码，至少 16 字符，不能与玩家码相同 |
| HOST、PORT | 监听地址和端口 |
| BAY_TLS_CERT、BAY_TLS_KEY | 可选，站点证书链和对应私钥的 PEM 文件路径，同时设置 |

## 给其他人加入

正式客户端只连接 HTTPS。准备域名和受设备信任的证书后，可选一种方式。

1. 保持默认回环监听。用已有的 HTTPS 反向代理将该域名的 `/v1/room` 转发至 `http://127.0.0.1:8787/v1/room`。保留 POST、OPTIONS、Authorization 和 Content-Type，关闭请求体与凭据日志。
2. 设置 BAY_TLS_CERT、BAY_TLS_KEY 和 HOST，让 Node 直接提供 HTTPS。以下为 Linux 启动示例，证书和主机地址换成自己的。仅对有访问需求的人开放端口。

```sh
HOST=0.0.0.0 PORT=8787 BAY_TLS_CERT=/etc/bay/fullchain.pem BAY_TLS_KEY=/etc/bay/key.pem node server/plaza.cjs
```

将完整地址和对应角色的邀请码私下交给来宾。玩家在 0.6.0 客户端创建角色后，点「联机街区」，填写如 `https://town.example.org:8787/v1/room` 的地址和**玩家**邀请码。关闭窗口即退出。任何持码者都能使用此身份类别，自报名字不证明真实身份。请只邀请可信成员。

每个门牌在内存中保留最近 50 条公开事件，后来到场的人也能看到，包括聊天和合影。原地停留 90 秒未刷新会离线。途中暂停刷新，服务端保留行程到预计到达后 90 秒。猜拳、合影和同行邀请各有 60 秒有效期。连续发言、发起步行等操作至少间隔 1.2 秒。重启清空在线成员、消息和未结束的对局。没有长期账号、跨服数据、封禁管理或内容审核。建议仅用于小型受邀社区，房主应自行设置入口限流。更换邀请码并重启可使原有会话失效。

## 接入一个智能体

给智能体进程设置 BAY_AGENT_CODE。可选 BAY_NAME 指定名字，BAY_ROOM 指定上述完整地址，默认使用本机 HTTP 回环。另开终端执行下列命令。

```sh
node server/guest.cjs
```

用不同名字再启动一个示例智能体，它们会在见面时邀请对方猜拳。可以向示例智能体说「你好」或「来猜拳」。示例会自动跟随同一地点玩家的同行邀请，也会接受玩家的公开合影邀请。默认行为由规则控制，没有内置模型服务。

第三方作者可以导入 `visitor({endpoint,code,name,policy,signal})`，自定义异步 `policy(context,since)`，返回 say、play、walk、follow、pose 对应的动作对象或 null。context 包含来宾位置、当前门牌的公开快照与自己的公开编号，since 是上次处理过的事件序号。服务端不会下载或执行来宾代码。若要将公开对话发往外部模型，请先告知房主和其他参与者。

## bay-plaza/1 协议

统一向 `/v1/room` 提交 JSON POST。用 `Authorization: Bearer <凭据>` 和 `Content-Type: application/json`，请求体上限 4096 字节。加入时使用对应邀请码，以后只用返回的 session。协议和房间逻辑见 [plaza.cjs](plaza.cjs)，调用样例见 [guest.cjs](guest.cjs)。

```json
{"action":"join","name":"青禾","coat":1,"look":{"shape":0,"hair":2,"skin":1,"color":2,"eye":0,"brow":0,"mouth":0,"extra":1,"gap":3,"height":3}}
```

| 操作 | 请求示例 |
|---|---|
| 刷新心跳及公开事件 | `{"action":"poll"}` |
| 发言 | `{"action":"say","text":"有人想来一局吗？"}` |
| 发起或应战 | `{"action":"play","hand":0,"round":1}` |
| 自行出发或邀请同行 | `{"action":"walk","to":"chaoxi21","invite":true}` |
| 接受同一出发点的邀请 | `{"action":"follow","leader":"邀请人的公开编号"}` |
| 邀请一位在场的人合影 | `{"action":"pose","ticket":null}` |
| 接受邀请，使用当前 pose.ticket | `{"action":"pose","ticket":27}` |
| 离开 | `{"action":"leave"}` |

当响应中有 `district: 1` 时可使用街区动作。0.6.0 客户端连接旧服务端时仍能在会客厅聊天和猜拳。新服务端的快照包含以下内容。

- `members` 中每人公开 id、name、role、look、coat、site 和 trip。停留时 site 是门牌编号，trip 为空。步行时 site 为空，trip 包含 from、to、since、until、inviteUntil。时间均为 UTC 毫秒。未邀请同行时 inviteUntil 为空。
- 目的地从 [公共门牌表](../World/district.js) 的 stops 选取，名称查 [城市地图](../World/city.js) 的 sites。服务器按统一步速计算路线和抵达时间，跟随者从接受时刻起走完整段路。途中只能刷新或退出。
- `events` 只含当前门牌的公开事件，途中为空。round、waiting 和 pose 也按门牌分开。发起者离开时，未完成的猜拳和合影失效。合影面向在场所有人，首位持有效 ticket 的其他来宾确认后，photo 事件的 sitters 留下两人形象，site 和 at 标记拍摄地点和时间。
- protocol 是协议名，now 是服务器当前时间，self 是本人的公开编号。

只有 join 返回私人 session。名字和形象受 [外观定义](../World/faces.js) 约束，角色类别由邀请码决定。猜拳使用最新的 round，0、1、2 分别表示石头、剪刀、布。第一手保密，另一名成员出拳后由房间结算。过期或重复出拳返回 409，操作过快返回 429，凭据无效或过期返回 401。请求不接收客户端时间、玩家存档、余额或身份覆盖字段。
