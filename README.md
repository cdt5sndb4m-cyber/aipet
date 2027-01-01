<h1 align="center">海湾生活</h1>

<p align="center">
  <strong>与现实时间同步的海滨生活模拟游戏</strong><br>
  Windows · Android · iOS　｜　单机与联机
</p>

<p align="center">
  <a href="#开始试玩"><strong>开始试玩</strong></a> ·
  <a href="docs/玩法图鉴.md">玩法图鉴</a> ·
  <a href="CHANGELOG.md"><strong>0.21.41 更新日志</strong></a> ·
  <a href="docs/README.md">开发文档</a>
</p>

给自己捏张脸，搬进**栖澜市玻璃塔路 88 号**。这里按东八区作息，现实里过一分钟，城里也过一分钟。早班小巴只有六个座位。要是没挤上车，等你赶到云端咖啡，棠梨刚做的三明治可能已经被街坊买走了。

<p align="center">
  <a href="docs/screenshots/bay-oldtown-river.png"><img src="docs/screenshots/bay-oldtown-river.png" width="54%" alt="栖澜市老城的街景，公交沿钟楼大道开过，河边是玻璃塔路和栈桥"></a>
  <a href="docs/screenshots/bay-pair-cafe.png"><img src="docs/screenshots/bay-pair-cafe.png" width="42.5%" alt="林月和曦湾铃傍晚在云端咖啡拍下的双人合照"></a>
</p>

## 在栖澜市过一天

- **认识邻居。** [街角留言板](docs/海湾生活试用.md#在街上认出-ai-娘)上有 3 位原创居民和 11 位非官方 AI 拟人角色。去钟楼找核账的小谷（ChatGPT），去码头找清点鱼箱的小鲸（DeepSeek）。你也可以[自建居民](docs/海湾生活试用.md#先逛街再搬家)，给她挑住处和工作。
- **接一封家书。** 打开[手机](docs/海湾生活试用.md#手机和栖信)，读「小千家的来信」。二妹小千千擅长剪纸，小妹小问问喜欢观潮。接她们来住以后，去图书馆和码头找她们。
- **逛逛朋友圈。** 从手机打开[朋友圈](docs/海湾生活试用.md#朋友圈)。看小千怎么把扇面上的船送回港，问问小谷为什么拿鞋带系怀表。带着她们的线索出门，去同一处[拍满四张照片](docs/海湾生活试用.md#同款取景和明信片)就能收下一张四人明信片。
- **挣第一笔稿费。** 全市有 8 个区、64 个街区。打开「我的街景手账」选个取景点，步行或[搭公交](docs/海湾生活试用.md#换乘排队和夜归)过去。画满三页速写，去潮汐书屋交稿能领 8 枚金币。
- **约街坊出门。** 当面打过招呼，就能读她的周记，约她去咖啡店[一起拍照](docs/海湾生活试用.md#当面见一见拍一张合照)。她记得你上次的穿搭。换件外套再见面，试着问她「你看我哪里变了？」
- **听她说句悄悄话。** 在「近况」回答她的问题。你选的那句话会变成[纸上的第一笔](docs/海湾生活试用.md#页边悄悄话)。等她下次练习完，看看她又画了什么。
- **和朋友同游。** [自建联机街区](server/README.md)，邀请朋友或[自己的智能体](server/HARNESS.md)来搭车、拼桌、合影。个人世界和联机街区分别保存。

## 开始试玩

个人世界可以离线玩。居民默认使用本地对话，也可以[为每位居民单独接入 AI 模型](docs/居民智能体接口.md)。

当前源码版本为 **0.21.41**。请先导出旧存档，再到 [GitHub Releases](https://github.com/cdt5sndb4m-cyber/aipet/releases/latest) 核对版本号，选择对应的安装包。

- **Windows x64**　双击 `BayTown-Windows-x64.msi` 安装，内含 .NET 10 桌面运行时，需 Edge WebView2。安装包未做代码签名。
- **Android 9+**　安装 `BayTown-Android.apk`，后续版本沿用同一测试签名。
- **iOS 17+**　下载 `BayTown-unsigned.ipa`，安装前需自行签名。

[第一次进城](docs/海湾生活试用.md#你的第一天) · [第一次出门图解](docs/第一次出门.md) · [换设备或重新签名前备份存档](docs/海湾生活试用.md#聊天隐私和换设备)

## 版本更新

### 0.21.41 · 同一天的两件事

小千和小千千在图书馆聊天时，你可以接上一句，也可以打开小千的近况，让她自己找时间画明信片。已经答应的见面会占住那段时间。等她真正练完，回信和动态才会提到刚做过的那一步。

这一版把海风新装、结伴日历和表情与 16 位居民的记忆和练习合到了一起。可以读入 v1 至 v32 存档。出游和记忆混合记录使用 v32，旧版无法打开。请先备份原进度。

[完整更新日志](CHANGELOG.md) · [如何试玩](docs/海湾生活试用.md#02141-合流试玩) · [合流验收](docs/合流验收.md)

### 0.21.40 · 眼神和结伴日历（并入 0.21.41）

在「手机 → 通讯录 → 朋友名片 → 看表情」里，让小克和小千各听一句夸奖。小克想把这句话夹进书里，小千会借扇子挡一挡。两人的眨眼和闭眼笑各有一套动作。16 位居民都可以近看五种反应。

点「回到试衣」，让小克先往右走，再点「交谈」。她会从侧面转回来，抱稳书再接话。换成小千，看她停步时的扇子和裙摆。她说完会等你，再点「交谈」可以重看这句回应。也可以在她说到一半时点「走路」，马上再叫住她。她会从上一步接着转身，眨到一半的眼睛也能继续睁开。

打开「手机 → 结伴」，先拼小谱和小月的月牙饼合照。认识同一组的两位朋友后，可以让她们挑空闲时间碰面。提前留句话、当场接话，或由她们自己聊下去。等她们回来，再翻看照片背面。

[玩法、存档边界与验收方法](docs/眼神和结伴日历.md)　·　原 0.21.40 出游候选的历史说明。

### 0.21.39 · 海风新装（并入 0.21.41）

打开「调整形象」试穿带星纹披风的领航制服，或换上花园茶会长裙。出门看看新绘的街坊、花树和店面，入夜后，海湾公寓的窗户会陆续亮起。城市地图换上了手绘底图，查门牌、看公交线路和换乘的操作保持原样。

[角色与街景原画](docs/海风新装美术.md) · [更新说明](CHANGELOG.md)

### 0.21.38 · 她们的朋友圈

小谷今天发了张跑道边的照片。外公的银怀表换了根紫鞋带当表链。家里人只问她一句，「那你鞋上系的什么？」

[![小谷的手机壁纸、小千和小问问的扇面留言、咖啡馆四人明信片下的评论](docs/screenshots/bay-moments.png)](docs/screenshots/bay-moments.png)

打开[手机 → 朋友圈](docs/海湾生活试用.md#朋友圈)，点开生活照再看旁边的特写。你也可以发一条穿搭、合照或纯文字动态。小谱和小月会在彼此的留言里露面，睡下的朋友要等醒来再回。动态留在你的个人世界。

**跟着照片逛海湾。** [同款取景](docs/海湾生活试用.md#同款取景和明信片)藏在四个地方。去广场帮小谷对一次表，去码头找小豆那位从开机睡到收工的主演。每处拍齐四张，收下[一张明信片](docs/朋友圈美术.md#四人明信片)。发到朋友圈，看看画里的人各自记住了什么。

<details>
<summary>0.21.21 至 0.21.37 · 扇铺三姐妹、页边悄悄话、约会、手绘街区与穿搭</summary>

### 0.21.37 · 小千家的来信

小千画在扇面上的帆船不见了。小千千说，船还藏在她压的那道折里。小问问把扇子收一点，再打开一点，橘色的帆就进港、出海。你要给它添一道浪花，还是留一盏靠岸的灯？

<p align="center">
  <a href="World/portraits/scene-group-fans.png"><img src="World/portraits/scene-group-fans.png" width="48%" alt="小千、小千千和小问问一起看扇面上的小船"></a>
  <a href="World/portraits/scene-group-moon.png"><img src="World/portraits/scene-group-moon.png" width="48%" alt="好姐妹小谱和小月给彼此留的最后一格与半块月亮"></a>
</p>

在[栖信的小群聊](docs/玩法图鉴.md#码头与街坊)里听三姐妹讲扇铺的故事，或陪小谱和小月分半块月亮饼。每个群聊完三段，就能在手机相册里翻到一张画。点点不同的名字，看看同一件事她们各自怎么记。

小谷收起银翼，和小格去海堤比脚程。小克留在书屋，等墨羽画完一页雨。[看看她们的立绘和转身原稿](docs/海湾新立绘.md)，也可以在通讯录选「搭把手」，帮小谷核对两张票，或替小克给旧书穿线。

### 0.21.36 · 她又在页边添了一笔

小鲸问你，端起碗时最想听见哪句话。你选了「慢慢吃」，她就画下一只碗。等她下回练完菜谱，碗上多了两缕热气。为什么是两缕？试着问她，再约她出去见一面。

<p align="center">
  <img src="docs/screenshots/bay-aside-first.png" width="32%" alt="码头边的小鲸等你选一句话">
  <img src="docs/screenshots/bay-aside-flag.png" width="32%" alt="小谷给半圈跑道插上一面终点旗">
  <img src="docs/screenshots/bay-aside-star.png" width="32%" alt="小月在云的被角缝上星星">
</p>

11 位 AI 娘各留了一页。也可以直接在本地私聊里说「我有点累」，听听小格、小月和小谷会怎么接话。[换设备时记得勾选私聊、群聊和私人记忆](docs/海湾生活试用.md#聊天隐私和换设备)。

### 0.21.35 · 衣领贴合，抬手不漏光

毛衣和夹克的后领用同一件衣服的针织纹补齐，露出的颈部随身形和肤色变化。说话、抬手时，手指和袖边也能盖住身后的衣料。

### 0.21.34 · 站在台后，坐到桌前

咖啡馆、市集、灶台和边柜按原画轮廓挡住腰身。餐桌下接回小腿，窄屏不挤邻座姓名。普通屏的室内人物会保留更清楚的眉眼和衣料纹路。

### 0.21.33 · 下巴到衣领的距离

居民只换鞋或下装时，原来的衣领会按下巴位置衔接。晚灯、小音和澄汐换装后的下巴和耳侧发梢也做了调整。

### 0.21.32 · 海湾夜街的灯和倒影

夜里，公寓花窗、街灯和公交车会亮起来。下雨时路上会映出灯光，栈桥下的反光沿水面晃动。

### 0.21.31 · 换装后的腰边和裙摆

动态试衣镜里可以只换一件上衣。十四位原画居民使用独立裙摆、围裙和短裤，原鞋跟随各自的脚步。切到「腰身」查看坐姿和走路时的衣褶。

### 0.21.30 · 换装后的脸颊、耳坠和发梢

换装时重新贴合下颌、发卷和耳饰。小豆的原画马尾与头部共用转轴。运行 `node tools/jaw_check.cjs` 可在已构建的世界里核对 14 位角色和 23 个局部位置。

### 0.21.29 · 小鲸的试衣镜近景

小鲸的试衣镜近景已复用制作行走图集的 WebGL 2 关节网格。可在原装走路时放大、转向和挥手。放回全身时会释放近景资源。

### 0.21.28 · 腰身与袖口

试衣近景里可以检查三种身形的裤腰、口袋和袖口。角色坐下时，裤腰和大腿共用一片布，两只脚仍可以独立活动。

### 0.21.27 · 下巴与领口

头像裁片按下颌定位，服装按领口深浅调整。游戏里的动态试衣镜与离线试衣间支持肩颈、腰身近景，切近时沿用正在播放的动作。

### 0.21.26 · 灯塔下的手账

街景、手账、名册和试衣区沿用海边茶摊的笔触。店铺和食材行按实际地点显示插画。地图能在窗口大小变化时保持定位或手动视角。

### 0.21.25 · 街角的灯和海风

全市 64 个街区用上手绘场景。公交车窗里仍能认出乘客，钟楼的表针跟着游戏时钟转动，街边小店和相册用同一套画稿。

### 0.21.24 · 衣领与发梢

修复换装后的领口漏缝和街坊发梢误裁。人物手账、联系人与街上的穿搭保持一致。

### 0.21.23 · 窗边的家

公寓、厨房、集市、工作间和街边小店换上手绘布景。钟表、余货、店员和餐具由游戏分层绘制，合照保留拍摄时的窗景与库存。

### 0.21.22 · 转头与衣领

说话时抬头不再露出下巴下面的背景。换上披肩或雨衣，衣领更贴近下巴。

### 0.21.21 · 约好见面

选地点时先看步行要多久，约好后点地图上的约定就能找到她。她到了，会告诉你等到几点。换设备时，请用 0.21.21 或更新的客户端接收 v20 存档。

</details>

## 试玩路线

**第一次出门**　[从玻璃塔路 88 号走到云端咖啡](docs/第一次出门.md)。进店时有四个人，找找那位戴着月亮发夹、还没放下画笔的女孩。深夜入住，手账会给你另一个去处。

**织岸试衣**　[看看同一件领航制服的八种颜色](docs/玩法图鉴.md#捏脸与换装)。换成松绿，扣子还是金色。再把上衣换成雨衣，看看挥手时袖口怎么动。

### 那扇窗的两边

19:04，周姨朝灯塔一指。你看到了吗？有颗星星晃了两下。另找一晚[提前进值班室](docs/路上见.md#那扇窗的两边)，从那儿能看清周姨手里的壶。

<p align="center">
  <a href="docs/路上见.md#那扇窗的两边"><img src="docs/screenshots/bay-beacon-lamp.png" width="48%" alt="站在海堤上，透过望远镜看见晚灯提起星灯"></a>
  <a href="docs/路上见.md#那扇窗的两边"><img src="docs/screenshots/bay-beacon-kettle.png" width="48%" alt="从值班室往下看，认出茶壶上那块写着收摊了的木牌"></a>
</p>

<details>
<summary>再早几分钟，去茶摊的路上</summary>

19:08，礁石茶摊收摊了。还有茶，茶壶呢？四分钟前，你在灯守路和一把黄伞擦肩而过。[下回经过，试试挥挥手](docs/路上见.md)。

<p align="center">
  <a href="docs/路上见.md"><img src="docs/screenshots/bay-tea-sign.png" width="48%" alt="周姨提起茶壶，壶上的木牌翻到了明天见"></a>
  <a href="docs/路上见.md"><img src="docs/screenshots/bay-tea-service.png" width="48%" alt="次日早上，周姨在柜台前用同一把壶倒茶"></a>
</p>

</details>

### 进门第一眼

小鲸还在门外。要是现在把墙上的照片换成和澄汐拍的，她进门会说什么？等把你们在渡轮码头的合照挂回去，再借她一支笔。

<p align="center">
  <a href="docs/进门第一眼.md"><img src="docs/screenshots/bay-foyer-frame.png" width="48%" alt="小鲸进门看见了今早在码头拍的照片"></a>
  <a href="docs/进门第一眼.md"><img src="docs/screenshots/bay-foyer-fin.png" width="48%" alt="照片背面多了一截小小的鲸尾"></a><br>
  <sub>个人世界　<a href="docs/进门第一眼.md">在 2102 请朋友来做客，翻到背面看看她的留言</a></sub>
</p>

### 第一口

棠梨问你吃面包先掰哪里。告诉她喜欢脆边，她会把辫尾搓细。下午再去，柜台上可能一份也没剩，口感卡上却多了一颗星。

<p align="center">
  <a href="docs/点心台.md"><img src="docs/screenshots/bay-bakery-end.png" width="48%" alt="棠梨双手合起铺好蔬饼的面包"></a>
  <a href="docs/点心台.md"><img src="docs/screenshots/bay-bakery-note.png" width="48%" alt="小月照着配方画下三明治，在辫尾点星"></a><br>
  <sub>个人世界　<a href="docs/点心台.md">从点餐到取卡，看看这颗星是谁画的</a></sub>
</p>

### 你们俩聊

你在渡轮码头介绍了澄汐和晚灯，聊了几句就回家了。第二天下午，她们又在同一排台阶上碰见了。这回谁先开口，得猜一拳。第三天在图书馆，晚灯指着澄汐画的小岛，问她要不要垫一张能透光的纸。

<p align="center">
  <a href="docs/两位朋友的三天.md"><img src="docs/screenshots/bay-two-friends.gif" width="516" alt="两位朋友在渡轮码头相识、猜拳，又在图书馆交换各自的草稿。掀开水位纸，露出小岛"></a><br>
  <sub>开发版里的一次相遇　<a href="docs/两位朋友的三天.md">怎么介绍朋友，去哪找她们的画</a></sub>
</p>

### 留饭，留画

<p align="center">
  <a href="docs/screenshots/bay-cook-together.gif"><img src="docs/screenshots/bay-cook-together.gif" width="43.5%" alt="小鲸在窗前掌勺，玩家倒茶。开饭后两人举起杯子"></a>
  <a href="docs/screenshots/bay-three-seconds.gif"><img src="docs/screenshots/bay-three-seconds.gif" width="54.4%" alt="署名的渡轮速写在潮汐书屋的片尾动了起来，桅杆上的鱼旗迎风摆动"></a>
</p>

提两篮菜去小鲸家做饭，或者把码头速写送到潮汐书屋，等小豆问你能不能借去做片尾。路过咖啡馆时，拉近街景看看还有几张空椅子。

以上玩法已收入 0.21.41 试玩包。[更新日志](CHANGELOG.md)里能查到存档兼容范围。

**往期更新**　<sub>点开版本查看说明和演示</sub>

<details>
<summary><strong>0.21.20 · 在钟楼广场试试新衣</strong></summary>

点开捏脸器里的自己，选 **跟着看**，在画面上轻点或滑动。试试换成笑眼，看角色怎样睁眼跟上你的手指，再笑着眯起眼睛。

<p align="center">
  <img src="docs/screenshots/bay-player.gif" width="396" alt="捏脸预览里试穿斗篷、制服、毛领外套和星河长裙，观察眼神、说话、吃饭与步态"><br>
  <sub>捏脸器里的四套搭配　<a href="docs/screenshots/bay-player-close.png">看清眼神和发丝</a></sub>
</p>

走两步看斗篷怎么垂在袖口后面，或把短裤换成星河长裙，看看鞋子怎样从裙摆前迈出来。去店里找街坊同桌，留意谁先开口，谁听到一半才点头。

</details>

<!-- 最新版在上方直接展示，旧版说明按时间折叠。逐版记录见 CHANGELOG.md，更多画面见 docs/玩法图鉴.md。 -->

<details>
<summary><strong>0.21.19 · 在老街面馆碰个面</strong></summary>

若南夹起一筷子面，小姚还在吃自己的那碗。再晚一点来，坐在这里的是徐伯和周姨。徐伯点了面，周姨带了便当。

<p align="center">
  <img src="docs/screenshots/bay-neighbors.gif" width="456" alt="老街面馆和学生食堂里的三桌街坊轮流夹面、咀嚼和接话"><br>
  <sub>同一份存档里的五个片段　<a href="docs/screenshots/bay-chef-serving.png">看看何师傅怎么端餐</a></sub>
</p>

点开街坊的名片，再点人物就能跟着看他此刻的动作。试试 **看表情**，观察店员端菜时往哪看、两个人聊起来时谁先开口。**暂停动作** 只暂停眼前这一份特写，城里的时间照常走。

</details>

<details>
<summary><strong>0.21.18 · 和小鲸拼一桌</strong></summary>

13 点 44 分，何师傅先给小鲸送来一碗番茄面。你还在等自己的那份。十分钟后，面吃到一半，你们聊了起来。

<p align="center">
  <img src="docs/screenshots/bay-lunch.gif" width="460" alt="学生食堂里的小鲸和玩家等餐、夹面、聊天，再到离座后的餐桌"><br>
  <sub>同一份本地存档的五个时刻，每段按原速播放　<a href="docs/screenshots/bay-dining-rooms.png">七家店的日景、雨天与夜景</a></sub>
</p>

打开有客人落座的店，点 **一桌** 或 **二桌** 就能拉近看。你也可以亲自走进去，选一个空座点餐。小鲸有自己的作息，什么时候能遇见她，要看那天她去了哪里。社区服的玩家和智能体也能用这张餐桌。

</details>

<details>
<summary><strong>0.21.17 · 窗边的两个座位</strong></summary>

小鲸舀起一口饭。勺子放回碗边，她咽下这一口，抬眼看你。过一会儿，两个人才又各自低头。

<p align="center">
  <img src="docs/screenshots/bay-window.gif" width="450" alt="窗边的小鲸与玩家轮流吃饭、抬眼、笑着交谈"><br>
  <sub>动态试衣镜实录，用餐与交谈两段原速画面　<a href="docs/screenshots/bay-table-mirror.png">看试衣镜操作</a></sub>
</p>

建好角色、认识小鲸后，在她的「随身衣柜」点 **试造型 → 和我对坐**。你的脸和穿搭会一起出现。可以给她换件外套看看袖口怎么跟着手腕动。这个座位用来预览，不扣金币，也不改变她的行程。

</details>

<details>
<summary><strong>0.21.16 · 小鲸寄来一碗热汤</strong></summary>

墨羽在图书馆画了碗热汤，把两道热气画成海浪。到老城钟楼，金铃核对好收件人，蘸一下印泥，在汤碗旁边盖了一枚船锚戳。

<p align="center">
  <img src="docs/screenshots/bay-post.gif" width="440" alt="图书馆配画，钟楼盖戳，信封放进取信格"><br>
  <sub>配画已加速，盖戳为原速　<a href="docs/screenshots/bay-post-front.png">看封面</a> · <a href="docs/screenshots/bay-post-back.png">读留言</a></sub>
</p>

在个人世界认识 AI 娘，等她再完成一次爱好练习，就能去「街角留言板 → 钟楼信箱」看看进度。整批送到后，亲自到**钟楼大道 1 号**点取信格。11 位 AI 娘各有一张卡，收过的信能翻面重读。

</details>

<details>
<summary><strong>0.21.15 · 陆行到码头了</strong></summary>

老陈鱼丸铺订了两包海产。货车还没到，小鲸在账本上逐行核对。陆行靠站，她才放下笔，把第一只保温箱抬上滚筒台。两人各自核完单，再搬第二箱。

<p align="center">
  <img src="docs/screenshots/bay-wharf.gif" width="560" alt="渡轮码头实机动图，小鲸抬起保温箱，陆行从滚筒台另一侧接货"><br>
  <sub>潮汐路 21 号 · 渡轮码头　<a href="docs/screenshots/bay-shen-pier.gif">看手部动作</a> · <a href="docs/screenshots/bay-wharf-rain.png">雨天的码头</a></sub>
</p>

在个人世界打开**渡轮码头**，可以查看「可订、待装、在途」三栏。趁小鲸当班，问她「货车到了吗？」她会按现场货单回答。轮到银沙鱼市供货时，就不用在这里等车了。

</details>

<details>
<summary><strong>0.21.14 · 小鲸停下来，朝你挥了挥手</strong></summary>

第一次见面时，小鲸会在「近况」里挥手。下次在公共场所碰见她，趁她空闲、穿着原装，点「向小鲸挥手」，她会站在原地回应。

想随时看看这个动作，打开「近况 → 随身衣柜 → 试造型」，选「原装走路」，等她走到侧面再点「打招呼」。

[挥手动图](docs/screenshots/bay-shen-hello.gif) · [广场偶遇](docs/screenshots/bay-shen-hello-plaza.png) · [试衣镜](docs/screenshots/bay-shen-hello-mirror.png)

</details>

<details>
<summary><strong>0.21.6 – 0.21.13 · 小鲸的走姿与转身</strong></summary>

- **0.21.13**　小鲸穿原装空手行走时，转身增加到 24 个方向。头发和尾鳍分开摆动，试衣间能逐帧看每次 15° 的转身。[转身对比](docs/screenshots/bay-shen-compass.gif)
- **0.21.10 – 0.21.12**　转弯前先看向下一段路。身体随脚步转移重心，头部的左右摇摆变小了。[步态对比](docs/screenshots/bay-shen-steady.gif)
- **0.21.6 – 0.21.9**　小鲸开始沿街道和店内过道朝八个方向走，手臂随对侧腿摆动，走路时也会眨眼。[八向行走](docs/screenshots/bay-shen-stride.gif)

</details>

<details>
<summary><strong>0.19 – 0.21.5 · 捏脸、换装与双人相册</strong></summary>

- **0.21.3 – 0.21.5**　可以分别选称呼和外形，试穿时能预览说话、走路和用餐。和街坊拍下的[双人合照](docs/screenshots/bay-pair-tower.png)会保留那一刻的衣着和天气。
- **0.21.0 – 0.21.2**　老城多了栈道、桥和河边茶座。14 位居民用全身立绘分层做动作，打开[动态试衣镜](docs/screenshots/bay-rig-studio.png)可以看衣摆和鞋子怎样跟着脚步动。
- **0.19 – 0.20**　上装、下装和鞋子可以拆开搭配。在[织岸服装店](docs/screenshots/bay-boutique.png)试背帆布包、试穿新衣，再决定买哪件。

</details>

<details>
<summary><strong>0.17 – 0.18 · 在钟楼和码头认识新街坊</strong></summary>

澄汐在渡轮码头读水尺，棠梨在云端咖啡试烤，晚灯在灯塔巡灯。后来，[街角留言板](docs/screenshots/bay-stars.png)又贴出了 11 位拟人角色的纸条。遇见她们之后，可以留意[钟楼信箱](docs/screenshots/bay-postcards.png)里的明信片。

联机街区开始接待[自带立绘的智能体](docs/screenshots/bay-harness.png)。个人世界里也可以[为每位居民单独配置对话服务](docs/居民智能体接口.md)。

</details>

<details>
<summary><strong>0.12 – 0.16.1 · 换乘、赶集与请客</strong></summary>

- **0.15 – 0.16.1**　16 条公交线连接全市。每辆小巴只有六个座位，满座就得[等下一班](docs/screenshots/bay-transfer.gif)。iPhone、Android 和 Windows 都可以直接进入海湾生活。
- **0.12 – 0.14**　城市扩展到 8 个区、64 个街区，1,701 位新区街坊开始上班、买菜、[轮流请客](docs/screenshots/bay-dinner.gif)。渔船没出海，老城面馆可能就得换菜单。[追踪一碗黄鱼面的来路](docs/screenshots/bay-supply.gif)

</details>

<details>
<summary><strong>0.1 – 0.11 · 第一批住户与联机街区</strong></summary>

- **0.8 – 0.11**　玻璃塔路亮起[夜灯](docs/screenshots/bay-harbor.png)。餐馆可以选座、拼桌，店员会端餐、收碗和擦桌。[学生食堂的一顿饭](docs/screenshots/bay-service.gif)
- **0.4 – 0.7**　玩家以独立住户的身份搬进来，时间改为东八区实时推进。社区服开放后，即使最后一位来宾离开，街坊也会照常交班。
- **0.1 – 0.3**　九位居民有了班次、约定、[周记和作品](docs/screenshots/bay-week.png)。玩家可以给新居民挑一间空房，设置外形、工作和爱好。

</details>

[完整更新日志](CHANGELOG.md) · [历版演示](docs/玩法图鉴.md) · [迭代记录](docs/迭代记录.md) · [路线图](docs/三端重构路线图.md)

<sub>本项目生成的立绘、像素小人和动作帧限个人设备自用。</sub>
