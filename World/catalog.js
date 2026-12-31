// 时间以存档内当天的分钟数表示。地点使用归一化坐标，街区和门牌由 city.js 维护。
(function (root) {
  'use strict'
  const places = {
    home:   { name: '家里' },
    foyer:  { name: '海湾公寓', private:true },
    bookshop:{name:'潮汐书屋',open:600,close:1200},
    boutique:{name:'织岸服装店',open:570,close:1170},
    pier:   { name: '码头', x: .705, y: .438 },
    plaza:  { name: '老城广场', x: .322, y: .442 },
    light:  { name: '灯塔', x: .86, y: .372 },
    books:  { name: '大学图书馆', x: .065, y: .785 },
    track:  { name: '操场', x: .205, y: .862 },
    cafe:   { name: '云端咖啡', x: .63, y: .695, item: '热三明治', price: 6, open: 480, close: 1320, supply: 8 },
    canteen:{ name: '学生食堂', x: .28, y: .806, item: '番茄面', price: 3, open: 660, close: 1240, supply: 7 },
    store:  { name: '新港便利店', x: .73, y: .635, item: '关东煮', price: 4, open: 0, close: 1440, supply: 4 }
  }
  // 每个人有一份真正占用时间的工作，及一个可以积累成果的个人项目。
  const people = {
    shen:   ['小鲸',7,23,'pier',540,810,'给渔船清点物资','plaza','收集家常菜谱','canteen','好呀'],
    grok:   ['小格',8,24,'light',605,900,'检修灯塔线路','track','练长跑','store','行'],
    qwen:   ['小千',7,23,'books',525,785,'整理地方志','pier','画海港速写','cafe','那就说定了'],
    gemini: ['小双',9,24,'cafe',665,945,'在咖啡馆值班','light','拍云的照片','canteen','好呀，等我！'],
    claude: ['小克',7,23,'books',570,855,'修补旧书','cafe','写阅读札记','cafe','好，我会准时到'],
    gpt:    ['小谷',6,23,'plaza',475,805,'核对街区账目','track','跑步训练','canteen','已记下'],
    kimi:   ['小月',11,26,'cafe',795,1035,'试做明日甜点','light','记月相','store','嗯，我来'],
    glm:    ['小谱',12,27,'home',1200,1390,'校对出版社的稿子','books','解数独','store','可行'],
    doubao: ['小豆',8,25,'plaza',630,895,'给小店拍宣传片','pier','剪海湾短片','store','好！那说好了哦']
  }
  // 同一种陪练机制，练习方法和独立完成后的回信由角色决定。
  const lessons = {
    shen: ['把菜谱按下锅顺序重排','今天照着咱们排的顺序做，鱼起锅的时候，汤也刚好。'],
    grok: ['给长跑路线标出分段点','试了你上次标的分段。最后那段坡，我居然还有力气冲。'],
    qwen: ['先画港口的明暗大块','先铺阴影真的管用。今天赶在船开走前画完了。'],
    gemini: ['整理相机的曝光预设','我把上次存的那组参数调出来了，云边那圈光也拍到了！'],
    claude: ['给读书笔记做主题索引','今天找到两段隔了好几章的呼应。幸好上次一起做了索引。'],
    gpt: ['按呼吸节奏调整步频','今天我自己试了一遍，跑完最后一圈呼吸还是稳的。'],
    kimi: ['在观测本上画好月相刻度','上次一起画的那圈刻度，我今天自己用上了。空白那页也填好了。'],
    glm: ['把候选数字标进每个小格','今天那盘，我照上次的办法先标候选数。没擦过一次。'],
    doubao: ['给素材按镜头分组','上次咱俩分的那几组镜头，我今天一口气剪完啦。片尾留了海浪声。']
  }
  const ids = Object.keys(people)
  const roster = Object.fromEntries(ids.map(id => {
    const [name,wake,sleep,work,start,end,job,hobby,goal,food,yes] = people[id]
    const [lesson,followup] = lessons[id]
    return [id,{id,name,wake:wake*60,sleep:sleep*60,work,start,end,job,hobby,goal,food,yes,lesson,followup}]
  }))
  // 老版本的九人班表需要原样重放。新邻居只在办理入住之后参与世界。
  const arrivals=[
    {id:'chengxi',name:'澄汐',home:'chaoxi7_306',wake:330,sleep:1290,work:'pier',start:405,end:705,
      job:'在码头读海面水尺',hobby:'books',goal:'绘一本潮间带观察簿',food:'canteen',yes:'好，我收好镜筒就来。',
      lesson:'用同一块礁石标水线',followup:'我把你选的礁石当标尺，水痕一比就知道今天的潮差了。',
      bio:'清晨在码头读水尺。说话轻，喜欢先讲眼前的一件小事。蓝绿色长辫上别着海鸥发夹，口袋里总有一小截铅笔。',
      intro:'我叫澄汐。每天到码头，先看一眼石阶淹到哪一级。要一起记吗？',
      topic:'潮水|水尺|海鸥|望远镜|观测|辫子',answer:'拿望远镜找那根白色的水尺，视线再往下挪一点。看见石缝了吗？退潮时我就去那儿。'},
    {id:'tangli',name:'棠梨',home:'beike22_206',wake:390,sleep:1370,work:'cafe',start:495,end:825,
      job:'在云端咖啡试烤面包',hobby:'plaza',goal:'收集街坊喜欢的面包口味',food:'store',yes:'约好了！我把计时器也带上。',
      lesson:'给每盘面团标上醒发时长',followup:'这次我按你教的标了时间。第一盘最松，最后一盘的边最脆。你会选哪盘？',
      bio:'爱试新口味的面包师。头上有麦穗发夹，穿橙色围裙，紧张时会捋红棕色的条纹尾巴。说话热乎，喜欢问别人偏好。',
      intro:'我是棠梨，云端咖啡里盯着烤箱的那个。你吃面包会先掰脆边，还是先揪软心？',
      topic:'烤箱|面包|烘焙|麦穗|尾巴|脆边|软心',answer:'我喜欢扭辫子面包。每扭一下，就多一块烤得焦焦的边。你喜欢咸的还是甜的？'},
    {id:'wandeng',name:'晚灯',home:'dengshou1_106',wake:690,sleep:1550,work:'light',start:1005,end:1310,
      job:'在灯塔巡检夜航灯',hobby:'pier',goal:'给夜归的人绘一张亮灯地图',food:'store',yes:'可以。我把巡灯的时间错开。',
      lesson:'记下每盏灯两次闪烁的间隔',followup:'我没看表，照上回一起数的节奏走。经过防波堤，刚好轮到第三次亮灯。',
      bio:'晚班巡灯员。戴圆眼镜，穿深紫呢外套和金黄围巾，总带一盏星形手灯。慢热，关心别人回家的路，讲话简短直接。',
      intro:'叫我晚灯就行。晚上要是看见我在塔下提着星灯，就过来打个招呼吧。',
      topic:'巡灯|星灯|夜航|修灯|眼镜|手灯',answer:'从海上望过来，每盏灯都有自己的节奏。等我把间隔标完，你也能认出回家的方向。'}
  ]
  // v14 的两位居民有独立的入住边界。不能插到旧档九人或十二人的班表里。
  const correspondents=[
    {id:'yuanbao',name:'金铃',home:'zhonglou5_506',wake:365,sleep:1330,work:'plaza',start:450,end:725,
      job:'在钟楼分拣信件',hobby:'pier',goal:'收集码头寄来的异形邮戳',food:'canteen',yes:'好呀！听见铃声就招手！',
      lesson:'按邮戳外圈给拓印排版',followup:'照你教的从外圈开始排，小船的桅杆一根也没被挡住！',
      bio:'金发猫耳邮差。喜欢用拟声词，兴奋时铃铛会响。看重寄信人的心意，从不拆看别人的信。'},
    {id:'wenxin',name:'墨羽',home:'tushu9_406',wake:540,sleep:1480,work:'books',start:850,end:1110,
      job:'在图书馆绘制明信片',hobby:'plaza',goal:'用毛笔记下老城的街声',food:'cafe',yes:'好，我洗过笔就来。',
      lesson:'给钟声的余韵留一块空白',followup:'试着在你说的地方停笔了。留白那一段，像是钟声还在水面上走。',
      bio:'戴红梳和白鹤羽的写字人。偏爱水墨，话少，喜欢留意一条街上的声音，再把它画下来。'}
  ]
  // 玩家接来小千的家人后才有这两位住户。她们有独立的周作品，
  // 不加入创建居民的公用模板。
  const sisters=[
    {id:'qianqian',name:'小千千',home:'zhonglou5_505',wake:390,sleep:1365,
      work:'books',start:550,end:810,job:'在图书馆修整地方志的折页',hobby:'plaza',goal:'把街声剪成一册纸艺小样',
      food:'cafe',yes:'好，这一页夹上书签就走',
      lesson:'把每声钟响之间的空隙也标出来',followup:'我照你说的留了空，纸一展开，钟声就有长有短了。留了一张给你。',
      bio:'你是小千的二妹，已经成年。青绿色短发挽着侧髻，扇穗上有亲手剪的纸花。在大学图书馆修整折页，手巧细心，喜欢先动手试一小片。家里在老港开制扇铺，日子小康，旺季全家搭手，淡季精打细算。你习惯把能用的边角纸留下来，给惦记的人做小东西。',
      intro:'我叫小千千，在家排第二。你听，钟响了几下？我想把每一声都剪进这条扇穗里。',
      topic:'扇穗|剪纸|纸艺|折页|街声|纸花|侧髻',answer:'先别剪断，留这么细的一点。嗯，往两边轻轻一拉，整条街的窗子就连起来了。'},
    {id:'wenwen',name:'小问问',home:'chaoxi7_305',wake:335,sleep:1310,
      work:'pier',start:435,end:730,job:'在码头观测潮水',hobby:'books',goal:'研究海潮在石阶上留下的痕迹',
      food:'canteen',yes:'说定啦！我把小望远镜带上',
      lesson:'把同一级石阶涨潮和退潮的样子画在一起',followup:'叠起来看真有用！看这两个小点，退潮时才看得见。你猜是什么？两只小螺！',
      bio:'你是小千的幺妹，已经成年。粉紫色双丸子头，随身带一架折叠小望远镜。在码头做潮汐观察员，外向好奇，爱拿眼前的新发现追问一句，也愿意认真听答案。家里在老港开制扇铺，日子小康，旺季忙，淡季要精打细算。你的第一架望远镜就是淡季自己攒钱买的。',
      intro:'我是小问问，家里最小的。借你我的小望远镜！你看那排石阶，猜猜哪一级最先被浪花碰到？',
      topic:'望远镜|退潮|涨潮|海潮|潮汐|双丸子|螺壳',answer:'望远镜折起来就这么一点大。来，往左看！水退了，石头上那一串小白点会不会是螺呀？'}
  ]
  // 公开的拟人形象与私下交换的昵称分开。顺序只影响留言板，不参与日程或随机数。
  const stars={
    shen:{label:'DeepSeek',tag:'DS',motif:'鲸鲨女仆',aliases:['深度求索'],
      note:'尾巴尖上有一小片白斑。看见我数漏了哪一箱鱼，悄悄提醒我呀。',
      intro:'我叫小鲸。大家也叫我 DS，DeepSeek 那只蓝尾巴的鲸鲨。别急，慢慢说，我在听。',
      topic:/鱼鳍|尾巴|鲸鲨|鱼箱|菜谱|白斑/,answer:'尾巴上的白点？小时候我把它们连成星座。低头数着数着，就忘了自己还在数鱼箱……',
      card:'要是把海浪也写进菜谱，一定是「小火，慢慢熬」。等汤暖了，分你一碗。'},
    gpt:{label:'ChatGPT',tag:'GPT',motif:'银翼白龙',aliases:[roster.gpt.name,'小G'],
      note:'钟楼的账本上，数字从不出格。训练本上嘛，偶尔会画一条很长的龙尾巴。',
      intro:'我叫小谷，ChatGPT 的银翼白龙。钟楼的账归我管。下次去操场，第一圈我陪你。',
      topic:/龙翼|翅膀|白龙|跑步|步频/,answer:'跑步时我会收好龙翼。你定步频，我跑外圈。迎风那段，换我在前面。',
      card:'训练表上多留了一栏，叫「边跑边说话还能笑出来」。这项得两个人才能测。'},
    yuanbao:{label:'腾讯元宝',tag:'元宝',motif:'招财猫邮差',aliases:['Yuanbao'],
      note:'铃一响，钟楼的信就分好啦。看见金色猫耳了吗？',
      intro:'叮铃！我是金铃，元宝家的猫邮差。包里有很多故事，我只看信封哦。',
      topic:/信包|猫耳|邮戳|铃铛|信封/,answer:'我最喜欢船形的邮戳。把两张信封并起来，就像两条小船挤在码头等风！',
      card:'今天挑了一个小小的船锚戳。希望你在城里跑累的时候，也有个喜欢的地方停一停。'},
    wenxin:{label:'文心一言',tag:'文心',motif:'衔墨白鹤',aliases:['ERNIE'],
      note:'白鹤羽，朱漆梳。想听听你会用什么字写雨落在瓦上的声音。',
      intro:'我是墨羽，文心一言的那只白鹤。你刚才叫我的声音，我想用一笔很长的横来写。',
      topic:/毛笔|鹤羽|朱漆|水墨|落笔/,answer:'鹤羽只别在发间。画雨的时候，我把笔尖轻轻抖一抖，让墨自己落下来。',
      card:'画钟楼时，我把最浓的墨留给了檐下。那里正好能站两个人，等一场雨停。'},
    gemini:{label:'Gemini',tag:'双子',motif:'星瞳猫耳娘',
      note:'一只眼睛看海，一只看天。快猜猜我的相机拍到哪边啦？',
      intro:'诶，你在看我的眼睛吗？我是小双，Gemini 的双子猫！要看我拍的云吗～',
      topic:/异色|猫耳|相机|云朵/,answer:'我想拍两朵一模一样的云。每次快对上，风就把它们吹成猫耳朵啦～',
      card:'这朵云像猫，那朵也像猫！把卡片倒过来看看，它们在拿尾巴拉钩呢～'},
    claude:{label:'Claude',tag:'Claude',motif:'向日葵藏书家',
      note:'怀里那本旧书还差一片书签。你会选花瓣，还是一张旧车票？',
      intro:'叫我小克就好。Claude，爱给旧书续上几页的那个。你读到哪儿会舍不得翻页？',
      topic:/向日葵|旧书|书签|花瓣/,answer:'我会选旧车票。读到这里时在往哪儿去，过了许多年也能想起来。',
      card:'一张纸有两面，一面留给故事，另一面留给读故事的人。背面就交给你了。'},
    qwen:{label:'通义千问',tag:'千问',motif:'执扇大小姐',aliases:['Qwen','通义'],
      note:'折扇背面画的是老港。哼，本小姐当然记得每一艘船的位置。',
      intro:'我是小千，通义千问。扇子稍微借你挡挡太阳，别碰到背面的画哦。',
      topic:/折扇|扇子|大小姐|扇面/,answer:'扇面得先画远处的山，再添船。要是先画了船，本小姐总舍不得把船画小。',
      card:'这幅港景我只拓了一张。纸薄，拿稳些。才没有特意挑你会喜欢的颜色。'},
    grok:{label:'Grok',tag:'Grok',motif:'红黑战斧少女',
      note:'白金双马尾，黑红裙。借把螺丝刀，别问我为什么不用斧子。',
      intro:'喂，我是小格，Grok。斧头我自己拿得动。倒是你，走夜路记得带灯。',
      topic:/战斧|斧子|双马尾|螺丝刀/,answer:'用斧头拧螺丝？你想让整座塔的灯都歇一天啊。',
      card:'上坡那段别跟我抢速度。路口我会等，别摔了。'},
    kimi:{label:'Kimi',tag:'Kimi',motif:'月光女仆',
      note:'星空披风上的小月亮，和天上的不总是一个形状。',
      intro:'嗯，我叫小月。Kimi。看见月亮发夹，就知道是我了。',
      topic:/月亮|月相|披风|发夹/,answer:'发夹是弯月。月圆的时候，我把它留给看不见月亮的人。',
      card:'卡片上空了一小角。抬起来，对准今晚的月亮。'},
    glm:{label:'智谱 GLM',tag:'GLM',motif:'飞檐白狐',aliases:['智谱'],
      note:'黑帽檐，白尾巴。若在书架间捡到半张数独，请留最后一格。',
      intro:'小谱。智谱 GLM，那只白狐。最后一格留给你。',
      topic:/白狐|狐狸|数独|尾巴|帽檐/,answer:'尾巴挡住了答案？很好。再试一次。',
      card:'最后一格，填你第一次遇到我的那天。这个题允许有很多解。'},
    doubao:{label:'豆包',tag:'豆包',motif:'紫发放映员',aliases:['Doubao'],
      note:'抱着小电视的是我！想录下全城开店时第一声「早」。',
      intro:'我是小豆，豆包！我跟你讲，海风一吹，我的双马尾就会跑进镜头里！',
      topic:/小电视|玩偶|镜头|短片|双马尾/,answer:'小电视是我的试映观众！我给它看第一遍，第二遍才敢拿给别人看。',
      card:'这一格是片尾彩蛋！把卡片贴在耳边，海浪的声音就拜托你配啦！'}
  }
  const star=p=>p&&!p.custom&&Object.hasOwn(stars,p.id)?stars[p.id]:null
  function introduction(p){
    if(p.custom)return ''
    return star(p)?.intro.replaceAll(profiles[p.id].name,p.name)||p.intro
  }
  const profiles={...roster,...Object.fromEntries([...arrivals,...correspondents].map(p=>[p.id,p]))}
  // The sisters have individual art but are not appearance or job templates.
  const characters={...profiles,...Object.fromEntries(sisters.map(p=>[p.id,p]))}
  const catalog = { places, characters, roster, ids, arrivals, correspondents, sisters, profiles, stars, star, introduction, shops: Object.keys(places).filter(k => places[k].item) }
  if (typeof module === 'object') module.exports = catalog
  else root.BayCatalog = catalog
})(globalThis)
