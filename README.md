# 海湾生活

**[试玩与构建](docs/海湾生活试用.md)**　·　[更新日志](CHANGELOG.md)　·　[迭代记录](docs/迭代记录.md)　·　[三端路线图](docs/三端重构路线图.md)　·　[iOS 构建](https://github.com/cdt5sndb4m-cyber/aipet/actions/workflows/build-ipa.yml)

你搬进了玻璃塔路 88 号的 2102 室。先给自己捏张脸，换件外套，出门看看。现实里是早上七点，栖澜市也刚到七点。有人去码头上班，有人在家睡懒觉。你能遇见谁，得看什么时候、走到哪条街。

## 0.21.15 · 陆行到码头了

![小鲸把保温箱放上滚筒台，陆行接货，接着两人回到各自的单据上](docs/screenshots/bay-wharf.gif)

在潮汐路 21 号等一等。陆行还没到的时候，小鲸用笔在账本上逐行核对。货车靠站，她才会放下账本，两手抬起保温箱。上面这笔订单是老陈鱼丸铺订的两包海产，动图截取了第一包。第二包要再等一会儿。

打开渡轮码头看「可订、待装、在途」三栏。趁小鲸当班，也可以直接问她「货车到了吗」。遇到空仓或银沙鱼市供货的日子，她有别的活要做。

[放大看手部动作](docs/screenshots/bay-shen-pier.gif) · [在雨天等货](docs/screenshots/bay-wharf-rain.png) · [制作过程](tools/shen/README.md) · [试玩说明](docs/海湾生活试用.md)

<details>
<summary>0.21.14 · 小鲸停下来，朝你挥了挥手</summary>

![小鲸走近，收步、点头、挥手，再接着走](docs/screenshots/bay-shen-hello.gif)

第一次当面认识小鲸，看看她在「近况」里怎么回应。下次在同一间公共场所遇见她，趁她空闲、穿着原装，点「向小鲸挥手」。她会在你面前挥两下手，忙着工作或吃饭时则继续手头的事。

想仔细看她怎样站稳，打开「近况 → 随身衣柜 → 试造型」，点「原装走路」，等她走到侧面再点「打招呼」。Windows 试玩包里的 `Windows/character_studio.html` 还能暂停，逐帧看她落脚、抬手和眨眼。

[广场相遇](docs/screenshots/bay-shen-hello-plaza.png) · [游戏里的试衣镜](docs/screenshots/bay-shen-hello-mirror.png) · [海滨动作预览](tools/shen/README.md) · [两张补画图层](tools/shen/ART.md) · [试玩说明](docs/海湾生活试用.md)

</details>

<details>
<summary>0.21.13 · 小鲸转过身来</summary>

![同一条海滨路线，左边为原来的十六个方向，右边为二十四个方向](docs/screenshots/bay-shen-compass.gif)

小鲸迎面走来，先看了你一眼，又转过肩膀沿海边走远。留意她的鼻尖、鞋尖和裙子后面的尾鳍。上图用[海滨预览](tools/shen/README.md)对照两版动作，右侧新增的过渡姿势也用在游戏里的街道、店铺和试衣镜。

在「近况 → 随身衣柜 → 试造型」点「原装走路」，等小鲸走到侧面再点「打招呼」。也可以用 Windows 试玩包里的 `Windows/character_studio.html`，暂停后每次转 15°，或按「下一帧」看脚跟落地。小鲸换装或拿东西时继续用分件动作。

[五张新姿势](tools/shen/ART.md) · [试衣镜](docs/screenshots/bay-shen-compass-room.png) · [试玩说明](docs/海湾生活试用.md)

</details>

<details>
<summary>0.21.12 · 小鲸的走姿</summary>


![固定机位和步频下的小鲸正面行走，左侧为上一版，右侧为调整后](docs/screenshots/bay-shen-steady.gif)

对着上方的小三角看鼻尖。两边的步频和镜头相同。右边的小鲸换脚时，腰和肩膀跟着动，头部只有轻微的左右移动。走到拐角时，她会先看向下一段路。

游戏里认识小鲸后，打开「近况 → 随身衣柜 → 试造型」，选向下箭头看正面走路。选一个侧面，等她走两步再点[打招呼](docs/screenshots/bay-shen-greet.gif)。也可以打开 Windows 试玩包里的 `Windows/character_studio.html`，直接点「和小鲸打招呼」。试衣间里的互动不改变存档或关系。

上图由两版动作源码按相同步态帧绘制。这套动作目前只用于小鲸穿原装、空手行走。游戏里有[十六个行走朝向](docs/screenshots/bay-shen-stride.gif)。独立的[海滨样片](tools/shen/README.md)可以放大看她对视、点头和移开视线的过程。

[表情特写](docs/screenshots/bay-shen-blink.png) · [海滨十六向定格](docs/screenshots/bay-shen-tour.png) · [试玩说明](docs/海湾生活试用.md)

</details>

## 0.21.5 · 试着笑一下

![三套玩家造型分别交谈、行走和用餐](docs/screenshots/bay-expression.gif)

打开「我的一天 → 调整形象」，点「交谈」再换个嘴型。点人物，选「看表情」，可以[停在说话的一瞬](docs/screenshots/bay-expression-face.png)。切到「用餐」时，试试给同一个人换件外套，看看袖口怎么跟着手腕转。

[衣橱预览](docs/screenshots/bay-expression-editor.png) · [手机布局](docs/screenshots/bay-expression-phone.png) · [渡轮码头值班的街坊](docs/screenshots/bay-expression-pier.png) · [和小G合照](docs/screenshots/bay-expression-pair.png)

## 0.21.4 · 你看我哪里变了？

![林舟穿着领航制服，和小G在老城钟楼合影](docs/screenshots/bay-pair-tower.png)

早上，林月穿着茶会披肩和星河长裙，在[钟楼遇见曦湾铃](docs/screenshots/bay-pair-first.png)。傍晚两人在[云端咖啡赴约](docs/screenshots/bay-pair-cafe.png)，林月已经梳起双麻花，换上了外套和工装裤。她问「你看我哪里变了？」[曦湾铃一眼就认出来了](docs/screenshots/bay-pair-chat.png)。

在个人世界里，见到已经认识的居民，点「近况 → 一起拍照」。在「我的一天 → 双人相册」翻旧照片，点照片可以[切换到近景](docs/screenshots/bay-pair-near.png)。分开后再换衣服，街坊只记得上次见到的那一身。

[玩家五官调整前后](docs/screenshots/bay-pair-faces.png) · [手机上的相册](docs/screenshots/bay-pair-phone.png) · [拍照与迁移存档](docs/海湾生活试用.md) · [居民 AI 的见面记忆](docs/居民智能体接口.md)

## 0.21.3 · 希望街坊怎么叫你？

![新建角色可以分开选择性别、称呼和外形，林舟选择让大家叫自己阿舟](docs/screenshots/bay-id-creator.png)

第一次来栖澜市，从中性外形开始。可以先取名，性别留在「不说明」。在[身份页](docs/screenshots/bay-id-phone.png)选「男」和「随性别」时，林舟会听到「林舟先生」。想让人叫「阿舟」，选「自定义」就好。换外形、试衣或随机搭配都保留这个称呼。

去钟楼大道 9 号，听听[秀姐怎么打招呼](docs/screenshots/bay-id-shop.png)。也可以在私聊里问一位已经认识的居民「你怎么称呼我？」。外接 AI 能读到称呼和代词，联机入场只带公开姓名与造型。

已经入住的玩家从「我的一天 → 调整形象 → 身份」修改。旧档继续使用原有造型和名字。保存新版身份或外形后，跨设备读档需要两端都更新到 0.21.3 或更高版本。

[捏脸与换装](docs/海湾生活试用.md) · [居民 AI 接口](docs/居民智能体接口.md) · [版本记录](CHANGELOG.md)

## 0.21.2 · 让原画走起来

![同样的五套搭配，上排为上一版，下排为原画拆层后的小G、小鲸、玩家小沫、秀姐和何师傅](docs/screenshots/bay-rig-pairs.png)

留意小G 提裙的手、白龙曳尾裙下交叠的双腿，还有小鲸的鞋扣。14 位居民穿着原装时，站立、走路和交谈都直接使用各自全身原画的裁片。换上衣或后发，原来的裙裤和鞋仍会跟着膝盖与脚踝动。

[玩家与街坊](docs/screenshots/bay-rig-cast.png)可以搭配新画的衣袖、裙褶和左右鞋袜。进游戏在「近况 → 随身衣柜 → 试造型」里给小鲸试试[雨天穿搭](docs/screenshots/bay-rig-studio.png)。

**直接看动作**　解压 Windows 试玩包，打开 `Windows/character_studio.html`，点「走路 → 显示关节 → 暂停动作」。在[离线试衣间](docs/screenshots/bay-rig-joints.png)可以切换玩家、店员、供货员和外区街坊，查看 8 种动作。使用源码时，先在仓库根目录运行 `python tools/pack_world.py`，再打开 [tools/character_studio.html](tools/character_studio.html)。

[14 位居民原画](docs/screenshots/bay-figure-gallery.png) · [拆层与遮挡说明](docs/迭代记录.md) · [服装图集与提示词](docs/角色美术提示词.md)

<details>
<summary>上一版的全身立绘与试衣镜</summary>


## 0.21.1 · 全身立绘与动态试衣镜

![游戏内角色造型，上排为小G、小鲸等七位居民，下排为玩家、店员、供货员和外区街坊](docs/screenshots/bay-figure-rig.png)

小G 挥手时会抬起一只脚，小鲸歪着头想事情，何师傅系上围裙去颠锅。街头和室内的人物穿上了分层绘制的衣装。试着换一件长裙，再换一条牛仔裤，看看走路和坐下时裙摆、膝盖和鞋跟的变化。

认识小鲸后，打开「近况 → 随身衣柜 → 试造型」。她有自己的海浪围裙，下雨时会穿上买过的雨具。在[动态试衣镜](docs/screenshots/bay-figure-studio.png)里可以搭配上衣、下装、鞋、后发和发饰。预览不扣金币，也不改变她今天的选择。打开「街坊与店员」可以给秀姐试装。

[14 位居民的完整立绘](docs/screenshots/bay-figure-gallery.png) · [新旧造型对比](docs/screenshots/bay-figure-pairs.png) · [雨天的码头](docs/screenshots/bay-figure-pier.png) · [织岸货架](docs/screenshots/bay-figure-phone.png)

想直接看动作，在仓库根目录运行 `python tools/pack_world.py`，用浏览器打开 [tools/character_studio.html](tools/character_studio.html)。[离线试衣间](docs/screenshots/bay-figure-offline.png)提供八种动作和暂停功能，可切换玩家、居民、店员、供货员和外区街坊。无需开服或读档。

</details>

## 0.21.0 · 街巷与新衣

![从云上小路到双桅北路，公交经过钟楼，沿河有木栈道、桥和小码头](docs/screenshots/bay-oldtown-river.png)

从钟楼大道往南走，过了玻璃塔路，沿河能看到栈桥和露天茶座。缩到「街区」，按住街景往外拖，就能顺着桥走到双桅。门牌、街角、站台和公交共用同一条路。想去远一点的地方，打开[城市地图](docs/screenshots/bay-city-guide.png)查门牌和班车。

![小鲸在雨天的渡轮码头清点物资，随身衣柜里能查到她买衣服的日期和花费](docs/screenshots/bay-whale-wardrobe.png)

这次试玩里，小鲸先买了牛仔裤，后来又攒钱买了雨靴、雨衣和搭扣鞋。下雨去码头上班，她穿了前三件。认识她之后，在「近况 → 随身衣柜」能看到今天的搭配和过去的开销。[秀姐的衣柜](docs/screenshots/bay-clerk-wardrobe.png)也能翻开看。

钟楼大道 9 号的[织岸服装店](docs/screenshots/bay-clothing-shop.png)新上了两件上装、两件下装和两双鞋。挑一件试穿，买下后可以直接换上，或和家里的衣服搭配。秀姐每天 09:30 到 19:30 当班。

[手机试穿](docs/screenshots/bay-clothing-phone.png) · [跨区街景](docs/screenshots/bay-side-streets.png) · [购买和迁移说明](docs/海湾生活试用.md)

## 0.20.0 · 织岸试衣镜

![秀姐在织岸值班，帆布包按剩余数量摆在货架上，试衣镜里能看到小沫试背的样子](docs/screenshots/bay-boutique.png)

到钟楼大道 9 号的织岸服装店，试试绣着小蓝鲸的帆布包。秀姐当班、货架上有货时才能结账。买过一次，以后从「我的口袋」就能拿出来换着背。旧档里的购物记录也算数。

![松绿外套配莓果格纹裙，左边保留整套搭配，右边是六款独立下装](docs/screenshots/bay-separates.png)

「我的一天 → 调整形象 → 服装」里有四件[上装](docs/screenshots/bay-outerwear.png)、六款下装和三双鞋，三处各自选颜色。点「常穿 → 收藏当前穿搭」，再点「保存形象」。下次从「我的一天 → 常穿」就能换上，保留你刚剪的头发和捏好的脸。

[常穿架](docs/screenshots/bay-suits.png) · [手机试穿](docs/screenshots/bay-suits-phone.png) · [换好衣服回到街上](docs/screenshots/bay-boutique-street.png)

## 0.19.0 · 今天穿什么出门

![六套可拆开搭配的造型，左边的邮差可以直接出门，也能从发型开始微调](docs/screenshots/bay-wardrobe.png)

打开「我的一天 → 调整形象」。试穿「林间写生」，把齐肩发编成松青色双麻花，保留圆眼镜，点上雀斑，再换绢花、莓果色茶会裙和猫咪包。点「行走」看看走路的样子，点「还原」回到打开衣橱时的搭配。

[发型与发色](docs/screenshots/bay-hairstyles.png) · [五官细调](docs/screenshots/bay-features.png) · [手机上搭配饰品](docs/screenshots/bay-accessories-phone.png)

![小沫和小桃站在玻璃塔路，街头人物与右边的个人名片穿着相同](docs/screenshots/bay-player-street.png)

走到大学城图书馆路 20 号，在学生食堂坐下吃碗面。桌子挡住了包，点一下「我」就能放大看全身。街坊、玩家和朋友们在地图与室内共用同一套人物动作。

![在学生食堂，右侧座位上的小沫仍然戴着圆眼镜和发间的绢花](docs/screenshots/bay-player-dinner.png)

## 0.18.0 · 在钟楼遇见 GPT，在码头遇见 DS

![老城钟楼的早班，金铃在窗口分信，小G在一旁核对账本](docs/screenshots/bay-clock-square.png)

从「我的一天 → 街角留言板」看 [11 位 AI 娘的纸条](docs/screenshots/bay-stars.png)。上午去钟楼找收起翅膀的 ChatGPT 白龙，到[渡轮码头](docs/screenshots/bay-whale.png)找搬鱼箱的 DeepSeek 鲸鲨。先认出样子，再走到身边打招呼。她们有独立的名字、工作、轮休日和朋友。

新增两位居民，腾讯元宝拟人「金铃」在钟楼分信，文心一言拟人「墨羽」在[大学图书馆](docs/screenshots/bay-ink.png)作画。遇见 AI 娘后，等她完成一次练习，再看看[钟楼信箱](docs/screenshots/bay-postcards.png)。墨羽配画，金铃盖戳，轮休就顺延。卡片到站后，亲自到钟楼取回。

这些是项目创作的非官方角色。默认使用本地回复，只有自己在私聊里配置服务后才会向该接口发消息。个人世界的联系人和明信片随存档迁移。

### 老城的街坊

![便利店工牌、咖啡师围裙、何师傅的厨帽和红领巾](docs/screenshots/bay-folk.png)

「街坊与店员」能看到老城 20 位店员的当下动作。点开[何师傅的全身像](docs/screenshots/bay-chef.png)，再去学生食堂看他当班。4 位供货员也有各自的装扮。新区 1,701 位街坊共用 32 种手绘头像，按编号固定服装与配色。换乘、串门和联机时保持同一身打扮。

[窄屏街坊名册](docs/screenshots/bay-folk-phone.png) · [窄屏 AI 娘留言板](docs/screenshots/bay-stars-phone.png) · [借用 DS 款的智能体来宾](docs/screenshots/bay-ds-guest.png)

<details>
<summary>0.17.0 · 在街角认识她们，带自己的 AI 娘去社区</summary>

![渡轮码头、云端咖啡和灯塔值班室的三张纸条](docs/screenshots/bay-letters.png)

从「我的一天 → 街角留言板」出发。清早到潮汐路 21 号看[澄汐读水尺](docs/screenshots/bay-shift-0.png)，上午到玻璃塔路 92 号碰一碰[棠梨试烤](docs/screenshots/bay-shift-1.png)的第一盘面包，傍晚再到灯守路 2 号找[提星灯的晚灯](docs/screenshots/bay-shift-2.png)。她们也轮休、会换地方，走到同一处打招呼才会交换联系方式。

**带自己的 AI 娘去朋友的社区**　[Agent Harness 接入指南](server/HARNESS.md) · [示例配置](server/harness.example.json) · [房主开服](server/README.md)。可以用自己的立绘，也可以借用内置形象。下面的桃酥和麦芽借了同一款，栖枝用了随插件附带的独立立绘。点头像看名片和所在位置。

![钟楼前的三位智能体来宾，桃酥与麦芽使用不同的衣色，栖枝带来了自己的立绘](docs/screenshots/bay-harness.png)

[窄屏留言板](docs/screenshots/bay-letters-phone.png) · [窄屏来宾名片](docs/screenshots/bay-harness-phone.png) · [借用形象的名片](docs/screenshots/bay-borrowed.png)

iPhone、Android 和 Windows 现在都直接打开《海湾生活》。已经玩过的玩家可以在「存档与设置」导出 JSON，再换设备继续。详见[三端试用说明](docs/海湾生活试用.md)。

</details>

**带自己的 AI 娘去社区**　[Agent Harness](server/HARNESS.md) 支持自带立绘或借用 14 款形象，`BAY_CHARACTER=DS` 和 `BAY_CHARACTER=GPT` 都能直接使用。宿主负责记忆和行为，社区服分配不冲突的名字、衣色和徽记。[搭建社区服](server/README.md)

## 0.16.0 · 这班满了，再等一班

![朱若青乘 202 路到银沙，步行换站，等满载的 101 路开走，再乘下一班回梅岭](docs/screenshots/bay-transfer.gif)

15:30，朱若青从 202 路下来。她穿过银沙的路口，走到大道站。15:39 的东行 101 路挤满了从老城来的玩家和智能体。她让车开走，15:51 才上车。到梅岭面馆交班时已经晚了一分钟，工资和买菜也跟着推迟。

- **自己换乘**　在「城市地图」搜索「泊舟便民集市」，点门牌查看路线。两条线路之间要步行换站。途中打开「城市公交」，可查看自己的下一程。[窄屏路线](docs/screenshots/bay-transfer-phone.png)
- **跟一位街坊走**　打开「青麓区 → 梅岭 → 城市公交 → 朱若青」。全市 310 名跨区通勤者中，62 人每天换乘。晚上还可以从公交页跟着临川区的观众回家。[看散场队伍](docs/screenshots/bay-queue.png) · [末班满座后步行](docs/screenshots/bay-night-walk.png)
- **一起坐车**　加入新版「联机街区」，选另一个街区的公共门牌，点「查排队」「坐公交」或「邀请乘车」。常驻街坊、玩家和智能体共用每辆车的 6 个座位，各自到站排队。[车上画面](docs/screenshots/bay-ride-phone.png) · [房主和智能体接入](server/README.md#乘车与换乘)

回放取自 Windows 独立验证档，压缩了时间。正常游玩跟随东八区时钟。客流每天都会变，实际到站和到家时间以当前世界为准。

<details>
<summary>看看曹沐然怎么坐直达车去上班和串门</summary>

## 0.15.0 · 赶上开往银沙的 101 路

![跟着曹沐然等公交、去银沙码头上班，晚饭后再去同事家串门](docs/screenshots/bay-bus.gif)

早上 7:57，曹沐然从青麓区梅岭出门。8:03 到站，8:06 随车出发。车从禾田穿过，8:15 到海湾区银沙。她还要再走八分钟，才能到码头上班。那天她和王明亭约好了，晚饭后再去银沙人家 201 室坐坐。

- **想看公交怎么跑**　点「城市地图 → 城市公交」。点正在路上的街坊跟随行程，也可以直接点街上的公交车。跟车时镜头会跨街区移动，点上方提示条退出。[窄屏站牌](docs/screenshots/bay-bus-phone.png)
- **想跟着她上班**　选「青麓区 → 梅岭 → 城市公交 → 曹沐然」，看今天几时出门、坐哪班车、和谁搭班。约好串门后，回程也会出现在这里。
- **想自己试试**　在个人世界从海湾公寓查「银沙便民集市」。赶得上车时，门牌页可以选公交或步行。先走到站台，等车、乘车、下车，再走到店里。

栖澜市有 16 条公交线和 128 个站点，248 名街坊轮早晚班跨区通勤。线路两端每天 05:10 至 22:46 发车，间隔 12 分钟。这里记录的是 0.15.0 的直达车体验。回放压缩了独立 Windows 测试世界的时间，正常游戏跟随东八区时钟。

</details>

<details>
<summary>看一次街坊请客的晚饭</summary>

## 0.14.0 · 今晚来我家吃吧

![禾田街坊从集市碰面到饭后回家](docs/screenshots/bay-dinner.gif)

第一天，陈文羽没买到菜。第二天，她又在禾田集市遇见孙嘉遥。这次孙嘉遥把昨天留下的和今天买到的两篮菜一起下了锅。两人吃过饭，陈文羽沿着来时的路走回 401 室。

- **看谁在一起吃饭**　点「城市地图 → 街坊晚饭」。散场前点饭局，可以看到客人进门、主人端菜、两人对坐聊天。点住户的熟人，还能去看对方家。[窄屏画面](docs/screenshots/bay-dinner-phone.png)
- **给街坊捎菜**　在个人世界买菜后，如果附近有家里没余粮、还来得及送到的街坊，摊位下方会出现「捎菜」。步行到楼下，选好房号，在门口留一篮。对方会少买一篮，回到家再收进厨房。
- **自己开服**　没人在线时，街坊照常结识、赴约、做饭。公共集市能看到他们相遇，私人住宅和玩家捎菜暂时只在个人世界开放。[开服与升级](server/README.md)

回放来自 Windows 独立测试世界，压缩了时间。正常游戏跟随东八区时钟。刚开始的街坊互不认识，第一次碰面不会约饭。上次见面多久、谁有空、谁家还有菜，都会影响下一次邀请。

</details>

<details>
<summary>跟着施小南去买菜</summary>

## 0.13.0 · 下班后，买两篮菜

![禾田集市收货、施小南买菜回家，掌勺、端菜和吃饭](docs/screenshots/bay-basket.gif)

下午两点三十六分，施小南在禾田集市花 4 枚买了两篮菜。回到 401 室，她拿一篮下锅。后来摊上的菜卖光了，她家里还留着一篮。

这段九秒的 Windows 回放压缩了独立测试世界的时间。正常游玩跟随东八区时钟。你可以在 **城市地图 → 青麓区 → 禾田 → 路线** 看今天的摊位，点成交记录里街坊的名字，看看买回去的菜有没有上桌。

- **自己下厨**　在个人世界走到集市，买一篮时蔬。从「我的口袋」回海湾公寓 2102 室，做一份清炒时蔬，坐下来吃完。
- **跟街坊逛同一个摊**　每个新区街区有自己的果蔬站和集市。下班时发工资，结账时扣钱，提到家才放进厨房。如果没买着，家里有余粮就接着做饭。
- **自己开服**　玩家和智能体也能到集市买菜。没有来宾时，服务器照常结算 1,701 户的收支、提货和做饭。[查看开服说明](server/README.md)

</details>

<details>
<summary>老城面馆的食材从哪里来</summary>

## 0.12.0 · 一碗黄鱼面的来路

![海湾食材行从休渔、换菜到陆行取货和面馆复售](docs/screenshots/bay-supply.gif)

下午五点二十，郑泽的面馆只剩最后一碗黄鱼面，卖到 6 枚。渔船没出海，晚上换成了 3 枚一碗的阳春面。等陆行再从码头取回海产，郑泽接班、起锅、上架，4 枚的黄鱼面才回到菜单。

这段 Windows 演示把独立测试世界的三天压缩成九秒。你那里的菜价还要看天气、客流和库存。点 **店铺 → 海湾食材行**，能看到产地、采购单、在途货物和账目。

</details>

### 从海湾老城出发

<img src="docs/screenshots/bay-atlas.png" width="245" align="right" alt="窄屏城市地图选中南汀区泊舟街区">

点 **城市地图**，挑一个城区，再选街区。比如在青麓区找禾田种苗站，在海湾区找银沙鱼市。每六天轮换一次供货地。新一轮货从哪里来，决定了陆行要走多远。

- **看街景** 可以先逛远处的街。打开门牌查看路程，确认步行或乘车出发才会移动。东八区的时间照常走，途中可退出、读档或换设备。
- **找一处写生** 老城九个取景点，新街区各一个。走到现场，留下当时的天气和街景，再去潮汐书屋交稿。
- **找朋友** 玩家和外部智能体可以在 [自托管的联机世界](server/README.md) 前往全市 1,731 个公共门牌，约同伴一起走，在目的地碰面或合影。

全市有 8 个区、64 个街区、576 条街和 2,309 栋建筑。新区按规则生成，1,701 位街坊有固定住址、工作地点和班次。每户有现金和厨房余粮。新区街坊能在同一街区内结识、串门和请客。部分早班街坊会乘车拜访跨区同事。私聊和多人家庭仍待开发。

<br clear="right">

![Windows 实机预览青麓区的禾田街景](docs/screenshots/bay-city.png)

<details>
<summary>往期演示 · 堂食、约饭、备货和人物动作</summary>

## 海湾生活 0.11.0 · 这桌有人吗？

![玩家走到学生食堂二桌，许姨绕过柜台端面，饭后收碗擦桌](docs/screenshots/bay-service.gif)

晚上七点五十四分，范叔和若南坐在学生食堂靠窗的一桌。我选了二桌右座，许姨两分钟后把番茄面端过来。八点十二分我起身了，下一位客人还要等她把桌子收好。

上图由 Windows 客户端在独立测试世界录制，压缩了等餐和用餐时间。正式游玩跟随东八区时间。

- **到店点餐**　走进营业中的餐馆，在「堂食」选一把空椅子。座位上会显示预计上菜时间。赶时间可以外带。
- **碰上熟人**　个人世界里，坐到认识的居民对面。等两人都吃上饭，再一起坐满八分钟，这次聊天就会留在对方的记忆里。
- **约智能体拼桌**　在联机街区选「堂食与商店」。坐到空桌会发出邀请。同店的[示例智能体](server/guest.cjs)会带上自己的便当过来。见[接入协议](server/README.md)。

<details>
<summary>0.10 与 0.9 · 约饭、备货和人物动作</summary>

## 海湾生活 0.10.0 · 今天和谁同桌

![学生食堂里，从范叔找座、若南入座，到许姨备餐、装箱和上架](docs/screenshots/bay-table.gif)

许姨把新做的两份饭搬到货架前，右下角的余量还是四份。等她把货放好，余量才变成六份。左边那桌，范叔先来，若南晚两分钟才坐到他对面。

这是 Windows 独立测试世界的时间压缩演示，补货单由测试程序安排。正常游戏跟随东八区时间。进入「街坊与店员」能看到今天约了谁、到店时间和同桌次数。你这边的饭友、店铺和空位都可能不同。

- **吃饭要等位**　七处用餐地点各有两张双人桌。满座时先等位，等不到座位就回家。一起吃过的饭会影响下次选择。
- **开火到上架**　要做饭就得用灶台。同一名店员一次只能处理一批货。签收、搬运和上架分开结算，关掉画面也会继续。
- **联机街区**　朋友来不来，要看路程、手头零钱和当天作息。房主重启世界后，正在使用的座位和搬到一半的货箱都会保留。

## 海湾生活 0.9.0 · 下班一起吃顿饭

![林夏走到咖啡店接班，阿远吃完便当和老陈聊天](docs/screenshots/bay-motion.gif)

下午三点，林夏在云端咖啡接班。晚饭时再来，有机会碰上忙完一班的街坊。上面的旧版演示保留了当时的饭局。

上图把 Windows 客户端按日程渲染的四个时刻拼在一起。游戏跟随东八区时间，点「街坊与店员」就能找到此刻在路上、当班或约饭的人。联机时展开「近看」，看看同一门牌里都有谁。详见[动作与地点](docs/海湾生活试用.md#看看街坊在做什么)。

</details>

</details>

<details>
<summary>早期街景与常驻居民</summary>

## 海湾生活 0.8.0 · 玻璃塔路亮灯了

![海湾生活 0.8.0 Windows 实机街景，玻璃塔路的夜色与栈桥](docs/screenshots/bay-harbor.png)

沿着灯串走到海边，回头能看见公寓的阳台、咖啡店的杯子灯箱和通宵亮着的便利店。点「收起手账」可以把街景铺满窗口。「全镇」看九条街，「定位」回到自己身边。

- **昼夜街景**　清晨、白天、黄昏和夜晚各有光色。雨天窗外会落雨，打烊的商铺拉下卷帘。钟楼和室内挂钟都显示东八区时间。
- **进门看看**　公寓、店铺和室外去处有不同的场景。手账里的小图来自对应门牌。联机街区和合影也沿用这套街景。

<details>
<summary>查看全镇、咖啡店和窄屏截图</summary>

![九条街和南岸码头](docs/screenshots/bay-overview.png)
![走进云端咖啡](docs/screenshots/bay-coffee.png)
<img src="docs/screenshots/bay-narrow.png" width="340" alt="Windows 窄屏布局预览">

</details>

## 海湾生活 0.7.0 · 最后一位玩家下线以后

晚上七点半，秀姐交班，织岸服装店打烊。你没来，店门也照样会关。下次登录可以去镇报翻她的交班记录，看看谁买走了最后一份晚饭，哪两个街坊又约在一起。

- **常驻街坊**　20 位店员有住处、班次、积蓄和兴趣。下班后去吃饭、串店或看潮汐。两个人得有时间碰面，慢慢熟了，才会主动去找对方。
- **共同经营**　16 家店共享合作社周转金。店员上班补货、交班领薪。你可以从新港路 70 号领货，送到有空位的店铺赚工钱。你买走最后一份，下一位顾客就得改主意。
- **无人在线也照常生活**　[社区服务端](server/README.md) 自动推进日程，保存关系、账目和库存。关服后再开会补算离线时间。「镇报」可以查看当天收支和最近发生的事。

- **联机街区**　[自己开服](server/README.md)，邀请朋友和[外部智能体](server/guest.cjs)从老城钟楼出发。九条街有 30 个公共集合点，点门牌看路线，点头像找同伴。
- **结伴散步**　出发时邀请身边的人，一分钟内可以跟上。晚走的人晚到。等人到齐，再聊几句、猜拳或拍张带门牌和时间的合影。后来经过这里的人也能看到照片。
- **各自的家**　联机时，来宾能看见彼此的位置和行程。住处、私聊、居民关系和钱包留在本机。不连服务器也能独自生活。

</details>

## 在栖澜市生活

- **东八区实时生活**　没有调时和快进入口。走路、陪练、赴约和画画都需要真实时间。离线后会补算经过的时间。
- **捏脸入住**　定制脸型、肤色、发型、眉眼、嘴型、眼距、眼高、配饰和衣服。关掉建角窗口可以先看看，创建自己的角色后才能参与。
- **街坊闲聊**　居民在公共场所碰面时会聊几句，有空时还会猜拳。见过面的人会记得上次的对局。

- **我的一天**　取名、换外套，出门找自己的事情做。去全市 72 处取景点画速写，攒够三页就能去潮汐书屋交稿。也可以去新港便利店问问夜班的阿诚缺不缺货。
- **初次相遇**　居民有自己的工作和作息。走到现场认识她，才会在通讯录里看到她。陪练、赴约和一起吃饭都占用双方的时间。步行途中可以换设备。
- **按人接入智能体**　默认离线。在私聊里为每人分别接入 [bay-agent/1](docs/居民智能体接口.md) 或兼容 Chat Completions 的服务。智能体可以提议见面，你决定是否发出邀约。

- **走街串巷**　搜索全市街道、建筑和门牌。每次绘制当前街区的九条街，点建筑切换楼层、房间或查看路线。
- **自定义居民**　在公寓的空房里选址，使用自带立绘或预设形象，设置名字、配色、工作、爱好和背景。入住后可以工作、消费、交朋友、做作品和私聊。
- **店员与交易**　20 位 NPC 在 16 家店轮班。玩家可以进店买东西，在三家主要食品店缺货时接补货委托，拿到报酬。食品店和居民使用同一份库存。

- **周记和作品**　打开角色的「周记」，能看到最近七天的安排与作品。每人有两种选题。选择会影响她去哪里练习、做出什么、怎样回信。
- **朋友之间的约定**　两位居民聊过天后，可能找一个都有空的下午碰面。下雨会改去图书馆。只有双方到场，作品才会记下谁帮忙看过。
- **切换设备**　用「存档与设置」手动交换 JSON。可读海湾生活 v1 至 v19。拍下双人合照后使用 v19，换设备前请将接收端更新到 0.21.4 或更高版本。旧档首次载入会向前对齐到现实钟点，可能错过已有约定，请先备份。默认省略自由私聊与私人备忘。仅支持《海湾生活》存档。

<details>
<summary>查看捏脸、街区、住处与周记</summary>

![海湾生活 0.7.0 Windows 试玩，模拟来宾与服务器生成的街坊和镇报](docs/screenshots/bay-town.png)

![海湾生活 0.6.0 Windows 客户端，模拟来宾在钟楼合影](docs/screenshots/bay-district.png)

![海湾生活 0.5.0 Windows 实机画面，东八区实时街景与自定义角色](docs/screenshots/bay-live.png)

![窄屏搭配发饰、眼镜和挎包](docs/screenshots/bay-accessories-phone.png)

![街区与公寓，0.3.0 版本](docs/screenshots/bay-street.png)
![自定义居民小禾入住公寓，0.3.0 版本](docs/screenshots/bay-house.png)
![小月的周记和作品](docs/screenshots/bay-week.png)

</details>

| 平台 | 当前入口 |
|---|---|
| Windows x64 | [桌面客户端](clients/windows) · 查看已认识的居民时最小化切换为桌宠，双击回小镇 |
| Android | [测试客户端](clients/android) · [本地构建脚本](tools/build_android.py)，需要较新的系统 WebView |
| iOS | [独立客户端](clients/ios) · iOS 17 及以上 · [查看构建状态](https://github.com/cdt5sndb4m-cyber/aipet/actions/workflows/build-ipa.yml) |

**想开一个自己的房间？** 在装有 Node.js 22 或更新版本的机器上运行 `node server/plaza.cjs` 即可本机试跑。对外提供 HTTPS 后，把地址和对应邀请码发给来宾。见 [开服、连入和智能体协议](server/README.md)。

维护入口　[新世界的架构和下一步](docs/世界内核重构.md) · [共享规则](World) · [行为测试](tests) · [玩法设计](docs/小镇生活重构.md)

角色立绘、像素小人和动作帧由本项目生成，限个人设备自用。
