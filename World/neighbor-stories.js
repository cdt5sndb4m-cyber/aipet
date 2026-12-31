// 街坊自己讲的旧事，与游戏内真实发生的同桌和串门分开。
// 名册只取本地的固定职工和楼房住户，不访问玩家、可联系居民或私聊。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const C=node?require('./city.js'):root.BayCity
  const X=node?require('./supply.js'):root.BaySupply
  const T=node?require('./transit.js'):root.BayTransit
  const people=[
    ['阿远','慢热，爱读长篇','半夜买东西的人怕把我叫醒。其实我在等那艘船靠岸。书里的船。','父母在山里养蜂，收成看天气。夜班的收入够自己租房，还能存点夜校的学费。'],
    ['小姚','手巧，见不得人吃亏','提过一次勒手的箱子，往后看见细提手就想给它缠块布。','小时候常在小姨的裁缝铺做功课。家里过得节省，姐弟俩的书包都用布头拼过。'],
    ['阿诚','好胜，肯服输','谁能在关上冰柜前报出缺了哪一格？上回我漏了最底下的豆奶。','父母以前在海边摆摊，旺季的收入得留一半过冬。和姐姐各自开伙，逢节仍回老家帮忙。'],
    ['若南','有耐心，喜欢认脸','来露台的人我都眼熟。糖放几颗得重新问，口味会变嘛。','父母合开一间洗车铺，家里有辆用了多年的小货车。自己和哥哥都有收入，日子渐渐宽松。'],
    ['林夏','健谈，闲不住','从露台看，塔吊像根长长的秒针。今晚我想拍它跟月亮碰头。','家里靠母亲教画攒下积蓄。房租不用发愁，胶卷钱要靠自己攒。'],
    ['何师傅','讲规矩，护短','端出去的第一盘菜，我得先尝一口。锅是我管的，有事找我。','家里三代做厨子，留下几口熟铁锅。孩子在外地读书，两份工钱刚够应付学费和生活。'],
    ['许姨','爽快，记性好','端着空碗站半天的，多半还没吃饱。过来，我听得见。','和老伴都有固定收入。家里餐桌是折叠的，外甥外甥女一来就得拉开。'],
    ['老陈','性急，做鱼丸却慢','第一锅七点出。鱼浆打没打到火候，手腕知道。','小铺撑了家里三十年。房租年年涨，孩子们各有工作，过年还会回来帮着剔鱼刺。'],
    ['书屋阿青','怕吵，爱追根究底','三花踩过的那张旧海图，我查了好久才知道，爪印压着个旧港名。','父亲跑船带回来一箱海图，后来成了书屋的第一批藏品。铺子租金不低，家里添家具多买旧的。'],
    ['方师傅','嘴硬，耳朵灵','两只门铃都说是一个音？再听一遍，后头这只收得快。','兄弟俩分了父亲留下的工具，铺面是租的。春耕前订单多，淡季靠修补农具贴家用。'],
    ['阿洛','好奇，舍不得扔东西','柜台底下那半张地图别卖。万一哪天有人拿着另一半找来呢？','家里搬过几次，行李总装不下。现在旧货铺能养活自己，攒下的钱想给父母换张轻便床。'],
    ['徐伯','稳当，做事留余地','修完的表得自己走上两夜。第三天你来，咱们一块儿听。','和老伴都有退休金，摆摊图个手不生。孙女寄来的画，张张都压在台灯底下。'],
    ['秀姐','眼光准，爱替人打算','袖口多折半寸，明年孩子蹿个头，拆一道线还能穿。','早年借了姐姐的钱盘下店面，已经还清。家里宽裕了，旧缝纫机还是舍不得换。'],
    ['郑泽','较真，怕辜负熟客','雪菜切多细，我练了一冬天。晚上排到最后那碗也得一样。','开面馆时母亲押上了积蓄。眼下够付租金和工钱，还在慢慢还家里的本钱。'],
    ['海哥','胆大，教人却仔细','半小时不收钱。头一回站上板，摔进海里之前还得学会笑。','家里做过帆布生意，旧料够缝好多板套。租板看季节，淡季全家接补帆的活。'],
    ['岚姐','嗓门大，心细','灯泡底下那张凳子最稳。带老人来的，我总先指给他们看。','接过父母的海边摊。夏天多挣些，冬天好换炉子。弟弟在便利店上晚班。'],
    ['杜叔','爱聊天，怕别人白跑','听学院名字就知道哪种封皮。要赶早班车的，装订前先看一眼页码。','家里靠两台打印机过日子，毕业季才有余钱。女儿学装帧，试样摆满了书柜。'],
    ['周姨','念旧，喜欢照应人','茶里有一点咸味。看了那么多年灯塔，连手里的壶都沾了海风。','退休后有固定收入，住在潮汐路的老房子里。家人寄来的蒲扇，每把都要用到秋凉。'],
    ['老李','寡言，认准了就不改','手上的青洗不掉了。采了四十年，一摸就知道新芽够不够嫩。','一家人守着山上的茶田。好年景会攒钱修坡，雨多的年头就得紧着过。'],
    ['范叔','豪爽，善于张罗','工地上端盒饭的那只手还要拎工具。袋口替人松一松，省得解不开。','从前跟着工地四处搬家。现在夫妻俩守着食堂，除了日常开销，还能给老家添点家电。'],
    ['岑禾','起得早，做事有条理','第一筐菜我爱翻过来看。底下那层叶子精神，整筐才放心。','家里租了两块地，农忙时亲戚轮流帮工。收成好的月份，先留够来年的种苗钱。'],
    ['阿汐','好强，也坐得住','休渔那几天，补网能坐一下午。漏一个结，手指摸得出来。','父女俩合养一条小船。扣掉油钱和修船钱，剩下的要留一份给休渔的日子。'],
    ['苏棠','精打细算，愿意听人说完','两张单子都写着急。先问清谁家的架子空了，再看哪一车装得下。','父母在外地做小生意，读书时住过小姨家。眼下工资稳定，能独自负担房租。'],
    ['陆行','话少，很守时','到仓库先把车头朝外。天没亮就出发，倒车那声响容易吵醒人。','小时候在父母的洗车铺搭手。老车还留在家里，兄妹俩攒着钱想换台省水的机器。']
  ]
  const roster=new Map([...C.staff,...X.roles.map(([name],i)=>({name,id:'supply'+i}))].map(p=>[p.name,p]))
  const workers=new Map()
  for(const [name,temper,voice,family] of people){
    const p=roster.get(name)
    if(p)workers.set(p.id,{id:p.id,name,temper,voice,family,links:[]})
  }
  // Each shared story has two tellers. The relation is read from the
  // current speaker's side, so a niece points back to the same aunt.
  const pair=(a,b,an,bn,said,heard)=>{
    const left=workers.get(roster.get(a)?.id),right=workers.get(roster.get(b)?.id)
    if(!left||!right)return
    left.links.push({id:right.id,name:b,role:an,line:said})
    right.links.push({id:left.id,name:a,role:bn,line:heard})
  }
  pair('阿远','书屋阿青','书友','夜班读者','我借的航海记里，书签总夹在风暴前一页。','怕他一口气读完，特意在风暴前留了张「明晚再看」。')
  pair('阿远','阿诚','午夜交班的同事','午夜交班的同事','零点接班，听他背冰柜库存，比看单子还快。','我漏报豆奶那回，就是他从书后头提醒的。')
  pair('阿诚','小姚','白班搭档','晚班搭档','她会把明天最早要补的那排写在便签上。','交班单上有个歪歪扭扭的月亮，是他说收到啦。')
  pair('小姚','秀姐','小姨','外甥女','我的第一盒碎布是小姨给的。橘色那块最软。','她小时候就爱给篮子包提手，专挑我柜里的橘色布。')
  pair('阿诚','岚姐','姐姐','弟弟','姐姐领我认海虾，考我比考冰柜还严格。','他闭眼都能摸出哪张凳子跛脚，在摊上练的。')
  pair('若南','林夏','晚班搭档','早班搭档','她爱拍露台，我擦玻璃时总多擦一遍西边那扇。','照片上连一点水痕都找不到，多亏她收班前那一遍。')
  pair('若南','陆行','哥哥','妹妹','哥哥开车听见老歌就跟着哼，进隧道还会唱大声点。','妹妹说我五音不全。她小时候倒是听着我的歌睡的。')
  pair('林夏','阿洛','摄影搭子','摄影搭子','我的旧相机是他挑的，头一卷拍了十二张塔吊。','十二张塔吊可不一样。最后一张里头有个月亮。')
  pair('何师傅','许姨','食堂搭档','食堂搭档','她一眼就看得出哪个孩子还饿着。','他端着勺子挺凶，遇见想家的学生就问老家怎么炒。')
  pair('何师傅','范叔','同门师兄','同门师弟','我们跟着一个师父学切土豆丝，他总比我细一根。','当年切坏的土豆全让师弟炖了，连汤都没剩。')
  pair('何师傅','郑泽','徒弟','师父','他刚来学厨那冬天，我见天吃雪菜。','师父教我练刀，切完一盆，先挑出最粗的那根。')
  pair('许姨','苏棠','外甥女','小姨','她念书时就帮我算菜钱，算完还把零钱排成小花。','小姨家的饭桌一拉开，我就知道又能多坐两个。')
  pair('老陈','郑泽','外甥','舅舅','他第一次来学挑黄鱼，捧着鱼跟我问了半个钟头。','舅舅说鱼要用眼看，用手试。到现在我还记着。')
  pair('老陈','阿汐','老相识','认鱼的老师','她小时候趴在案板边，一条条问鱼的名字。','头一回分清两种黄鱼，是他把鱼鳍摊开给我看。')
  pair('书屋阿青','杜叔','装帧老搭档','老书友','他帮我给海图配衬纸，猫爪印那一角特意没裁。','那张图比桌面长一截，我们俩在地上趴着量的。')
  pair('方师傅','徐伯','棋友','棋友','下棋时一听到表走慢了，他就让我等着，先去调表。','他说我借调表想棋。我是想了，表也确实慢了。')
  pair('方师傅','老李','老主顾','老手艺人','年年带同一把茶剪来磨。换过三回木柄了。','木柄磨合了才好用。我认他的手艺。')
  pair('阿洛','徐伯','修表师父','半个徒弟','师父肯教我拆表，头一个月只让我捡弹簧。','我只掉过一根弹簧，剩下几根都是他自己弄飞的。')
  pair('海哥','岚姐','海滩老邻居','海滩老邻居','她摊上那盏白灯，天黑了在水里也认得出来。','总有个湿漉漉的人帮我摞凳子。最上面那张他一伸手就够着。')
  pair('海哥','阿汐','发小','发小','她在岸上指哪儿有浪，十回能中九回。','他教我站板，我教他在船上打绳结。')
  pair('杜叔','秀姐','手艺搭档','手艺搭档','她拿碎布试包书皮，我给她割硬纸板。','硬纸板的圆角是他磨的。包上布，摸着软乎乎。')
  pair('周姨','老李','老茶友','老茶友','第一杯得请他尝。每回都说，水里又多了点海味儿。','她喝第一口就能猜到叶子采在哪面坡上。')
  pair('周姨','许姨','老街坊','老街坊','她送我的蒲扇上头有只鸟，扇起来像在飞。','她说要只海鸥。我画完有点像麻雀，她还是夸好看。')
  pair('范叔','陆行','送货老熟人','食堂老熟人','倒车进院，他总留一段给工友们推小车。','他把院墙角刷了白漆，起雾的日子也看得清。')
  pair('老李','岑禾','种菜的邻家姑娘','山上的长辈','她种的菜一排排齐整，像拿线绷过。','真拿线绷过。拉线的另一头就是他。')
  pair('岑禾','苏棠','采购搭档','种植搭档','她会问雨下了多久，知道地里能出多少菜。','筐底也码得那么仔细，我一看就知道是她的菜。')
  pair('阿汐','陆行','码头搭档','码头搭档','他装车前总先绕一圈，看看鱼箱绳头收没收好。','她打的结，手套戴着也好解。')
  pair('苏棠','陆行','送货搭档','采购搭档','他报路线爱说地标，我在单子边给他画了座小钟楼。','那座小钟楼画得挺像。往东的岔口也标出来了。')
  function worker(s,id){
    const row=workers.get(id)
    if(!row||id.startsWith('supply')&&!s.floor?.supply)return
    const links=row.links.filter(q=>s.floor?.supply||!q.id.startsWith('supply')).map(q=>({...q}))
    // Same-table totals count only meetings which actually happened.
    // A reservation, overlapping shifts or a remembered anecdote is not a meal.
    const shared=[]
    for(const n of C.staff){
      const tie=s.floor?.ties?.[[n.id,id].sort().join('/')]
      if(!tie?.meals)continue
      const link=links.find(q=>q.id===n.id)
      if(link)link.meals=tie.meals
      else shared.push({id:n.id,name:n.name,role:'饭友',meals:tie.meals,day:tie.day})
    }
    shared.sort((a,b)=>b.day-a.day||b.meals-a.meals)
    return {...row,links:links.concat(shared.slice(0,2))}
  }
  // Each workplace is a real door in the city, including the co-worker's
  // workplace on a transfer. Never use a nearby building to guess a job.
  const habits={
    渔具铺:'试鱼竿时喜欢在竿梢系一片叶子',公园:'巡园时记得哪张长椅最先晒到太阳',
    面馆:'用筷子在面团上点个小窝，认出哪一团醒得最早',航运社:'在航线图边夹一张手绘的潮汐表',
    幼儿园:'收玩具时喜欢给最后一块积木编个回家的故事',烘焙坊:'听着面包出炉的脆响，才肯摘围裙',
    渡运站:'能把末班船的时刻倒背出来',体育场:'捡到跑道上的号码布，会按号码排好等人来找',
    修理铺:'听空转声就能认出哪台风扇又送回来了',船具行:'顺手把短绳头打成小小的水手结',
    花园:'给每种新开的花补一张手写名牌',药房:'排货架时连盒盖上的字也要朝同一边',
    码头:'对着进港的船认旗子，认准了才去翻单子',客运站:'给来问路的人画换乘图，转弯处画个圈',
    果蔬站:'认菜看叶梗，一把拿起就知道是谁捆的',冰库:'交班前把挂钩上的手套一双双配好',
    社区中心:'在活动室的日历背面收集大家想开的课',便民集市:'爱把歪瓜排成一列，看谁先挑中最弯的',
    鱼市:'一听竹筐落地，就知道今天到的鱼有多大',消防站:'把每条背街小巷都画在值班本的扉页',
    咖啡馆:'听到老客的脚步声就先取下常用的杯子',海鲜行:'试着给每种贝壳找一个最贴切的颜色名',
    邮政所:'记得整条街的旧门牌，常能认出写错的地址',早餐铺:'记得赶头班车的人爱把豆浆装在哪种杯子里',
    潮汐馆:'看见小潮，就在值班本上画一道很浅的线',门诊部:'爱给问路的人指那条避雨的走廊',
    洗衣房:'给落单的袜子留一整排夹子',农机站:'听着发动机的节奏在桌上敲拍子',
    菜场:'爱拿秤试两颗看起来一样大的番茄',果园:'每到花期就找找去年最先挂果的那根枝',
    茶园:'看芽尖朝向猜昨夜的风从哪面坡来',种苗站:'在苗盆侧边标上第一片叶子张开的日子',
    粮仓:'爱把麻袋上的旧印记拓到小本里',稻作社:'连稻穗垂下来的弧度也记进田间笔记',
    晒场:'一见云影爬上山头就开始估摸收晒的时间',花圃:'喜欢把香味最轻的花留在过道边',
    档案馆:'看见老字迹，会停下来猜一猜用的哪种笔',设计院:'把草图折成小模型，换个角度再看一遍',
    天文台:'在交班簿旁边留一张当晚的星图',书坊:'闻一闻纸页就能猜出是新印还是旧藏',
    工学院:'随手用废纸折一座能托住笔的桥',实验室:'喜欢把标签剪成不同形状，戴着手套也好认',
    图书馆:'把读者遗落的书签留在借阅台等人认领',研修院:'把每场讨论里最有意思的问题抄在手边',
    译社:'碰到难翻的词，总爱先用家乡话念一遍',唱片行:'给旧唱片做索引时先看封套上的手写字',
    排练厅:'试过每排椅子，知道哪一张坐下会响',书局:'在新书架旁给第一次来的人留张小地图',
    博物馆:'换班前喜欢再看一眼展柜里的旧钥匙',展馆:'闭馆时会去找找哪幅画前的地板最亮',
    剧院:'对着空座位练习报幕，把最后一排也当成满座',影厅:'散场后爱绕着座位找遗落的票根',
    画室:'把调色盘上最后一点颜料涂在日历上',琴房:'听到走廊尽头的琴响就知道哪扇门没关好',
    机修厂:'习惯按拆下来的顺序摆螺帽',集散仓:'能用两笔画清楚哪条通道离卸货口近',
    物流园:'看车牌就知道今天哪一班先到',转运站:'在纸箱四角都贴上能认出方向的小标记',
    分拣站:'顺手把卷起的运单边角捋平',修造所:'常在图纸背面记下师傅们管零件的老叫法',
    车库:'分得清几辆老车各自的喇叭声',货场:'一看绳结就知道是哪一班装的车',
    钢构厂:'把边角料的形状画进速写本',报社:'看到漂亮的短标题，会抄在当天的日历上',
    商行:'爱用不同颜色的线把每月的单据扎起来',百货:'记得换柜台前后两套楼层图',
    商厦:'习惯给匆忙的客人指那部不太挤的电梯',银行:'在排队区留一支粗笔，方便老人填单子',
    会展馆:'布展前总先从参观者的入口走一遍',国际中心:'认楼层靠窗外那几幢屋顶的高低',
    交易所:'把换下来的旧日历纸裁成一摞便签',酒店:'听行李箱轮子的声响，就知道门垫该放在哪儿',
    瓷坊:'轻轻敲两只杯子，挑声音最像的一对',陶社:'每回拉坯都留一点泥捏小鸟',
    漆器行:'喜欢逆着光看漆面映出来的窗格',木工房:'把长木刨花卷成一朵朵小花',
    制衣所:'用布头试针脚，试过的排成一条色带',印坊:'爱拿试印的废纸折小册子',
    纸坊:'抄完纸要迎着光看一看纤维的走向',绣庄:'能分清一整排只差一点儿的青线',
    织坊:'听到梭子慢半拍就知道哪台机子在换线',游艇会:'给新来的客人画一张认泊位的小图',
    海钓场:'见到大鱼先伸手比画，再找尺量一回',灯塔:'值班时用铅笔描远处的海平线',
    观鲸台:'看到水面一串白沫，会多守一会儿望远镜',船坞:'看船底的旧漆猜它去过几片海',
    露营地:'记得哪几棵树底下天亮最迟',帆船社:'进门先看风向袋，再和大家打招呼',
    沙滩:'收工时把最好看的贝壳留在沙堡旁边',水族馆:'盯着鱼群转弯，能认出那条总慢半拍的'
  }
  const ways=['话少，观察仔细','做事麻利，喜欢抢先','认生，熟了话很多','手巧，坐不住','耐心，爱教人','坦率，认错也快',
    '喜欢琢磨新办法','爽朗，笑声很响','好胜，凡事想比一比','慢性子，做事有始有终','爱热闹，最怕冷场','健忘，什么都记下来',
    '有主见，肯听不同意见','惜物，擅长修补','心软，怕麻烦别人','讲究条理，喜欢独处','好奇，常追着人问','爱开玩笑，守信用',
    '耳朵灵，偏爱安静','随和，好商量','讲究细节，爱漂亮','外冷内热，记得人情','做事谨慎，爱留后手','乐观，善于自得其乐',
    '直性子，藏不住高兴','嘴硬，乐意帮忙','记性好，喜欢讲旧事']
  const families=[
    '家里靠父母两份退休金过日子，自己负担房租，偶尔还能存下一点。',
    '父母在老家经营小摊，收入随季节起伏。出门工作后，房租和吃饭都靠自己。',
    '从小跟着外婆长大，家里开销不大，逢年过节会攒一笔回家的路费。',
    '和妹妹分担老家的开支。父亲的手艺活有淡旺季，家里总留一笔应急钱。',
    '父母有固定工作，家境宽裕。第一次独自租房，正学着把一个月的开销排好。',
    '家里的房贷刚还清。哥哥留在老家照看双亲，自己在城里攒钱读夜校。',
    '老家有个果园，碰上坏天气就得省着过。亲戚来城里总要带一袋应季水果。',
    '双亲都在学校做事，家里最不缺旧书。每年能匀出一笔钱供全家出去走走。',
    '家人合开一间小店，生意刚有起色。租住的小屋里还留了张折叠床给亲人。',
    '家里兄弟姐妹多，从小穿接手的衣裳。如今能负担房租，也在给家人攒新衣钱。',
    '父母有积蓄，家里习惯把大钱花在学手艺上。搬出来住也是为了离师傅近些。',
    '弟弟还在念书，家里的余钱大多付了学费。自己租房后，日常用品常在旧货摊淘。',
    '家人跟着工程搬过几次家。现在全家都有稳定收入，正慢慢添置耐用的家具。',
    '父亲跑长途，母亲管着家里的积蓄。日子安稳，最难的是凑齐一家人吃饭。',
    '父母在乡里种菜，手头不算宽裕。每回探亲，都带一把自家晒干的菜回来。',
    '家中长辈靠手艺接活，生意好的月份先留够淡季的生活费。自己习惯月初就算好房租。',
    '两代人一起供出了家里头一个大学生。如今能自己养活自己，家里终于宽松了些。',
    '老家的铺面有租金收入，家用富余。家人喜欢把多出来的东西送给街坊。',
    '小时候家里只靠母亲一份收入，凡事能修就修。现在手头宽松，习惯却一直没改。',
    '家人做小批发生意，钱常压在货上。自己更喜欢每月有一份能算准的收入。',
    '父母退休后回了乡下，菜园收成够吃。城里的小家靠自己的工钱维持。',
    '一家人都靠轮班挣钱，开销分得清楚。月底若有结余，就约着去吃顿好的。',
    '亲戚多，早年搬家靠大家搭手。如今有份稳定工作，家里有事也能出一份力。',
    '父母守着老宅，日常花费不多。每年最要紧的一笔开销是修屋顶。',
    '家里有船，收入看潮汛。兄妹几人分头工作，休渔的时候也够家用。',
    '姐姐开了家小工作室，家里前几年都在帮忙还借款。现在终于能攒自己的钱了。',
    '家中有固定的退休收入，父母替孩子们攒了安家的钱。自己想先住几年小房子。'
  ]
  // Notes on both ends describe the same object. The lower floor speaks
  // first, even when opening the upstairs neighbour's door first.
  const landing=[
    ['合种薄荷','我管浇水，花盆上刻名字的是楼上那位。','楼下管浇水，我在盆沿刻了两片小叶子。'],
    ['共用书架','我把书架搬到楼梯口，楼上负责给书贴号。','书架是楼下搬来的，我的第一张标签贴反了。'],
    ['雨天搭把手','门口那把长伞是我的，伞套是楼上缝的。','我缝了个伞套，套上楼下那把公用长伞正好。'],
    ['合养一盆花','花开时我敲两下栏杆，楼上就知道了。','听见楼下敲两下栏杆，就知道花又开了。'],
    ['门口的棋局','我先走一手，留张纸让楼上接着下。','轮到我落子，就在楼下那张纸上画个圈。'],
    ['窗前看天','我记雨停的时刻，楼上补一道彩虹。','我负责画虹，雨停的时刻楼下已经写好了。'],
    ['搭手修凳子','我扶住断腿的凳子，楼上来拧螺丝。','修好那张凳子，我还和楼下争着坐上去试。'],
    ['楼道里的画','门口那条小鱼是我画的，楼上添了一串泡泡。','我给楼下画的小鱼添了泡泡，一直冒到门牌上。'],
    ['一起认鸟','楼上听鸟叫，我看羽毛，合起来认得准。','哪只鸟叫我知道。羽毛什么色，得问楼下。']
  ]
  function resident(s,z,i){
    const p=z?.locals?.[i]
    if(!p||!s.groceries?.rows[z.n]?.homes?.[i])return
    const links=[]
    const transit=s.groceries.transit
    const ride=transit&&T.near[z.n].find(l=>l.friend&&
      (p.id===l.worker.id||p.id===l.friend.id)&&transit.records[l.id]&&
      (l.id<T.directCount||T.midnight(s.now)>=transit.routesAt))
    let workplace=p.site
    if(ride){
      const travelling=p.id===ride.worker.id
      const other=travelling?ride.friend:ride.worker
      workplace=ride.friend.site
      const unit=C.sites[workplace].title,from=C.zones[ride.from].name
      const outgoing='我们在'+unit+'搭班。'+(ride.late?'下班晚，得赶车回去。':'我还得留出回单位交班的时间。')
      const local='从'+from+'来和我搭班，'+(ride.axis==='hv'?'路上要换一趟车。':ride.late?'收班时天已经黑了。':'坐直达车就能到。')
      links.push({id:other.id,name:other.name,room:other.room,role:'搭班同事',visits:transit.records[ride.id].count,
        line:travelling?outgoing:local})
    }
    const here=C.doors[p.room]
    for(const other of z.locals){
      if(other.home!==p.home||other.id===p.id)continue
      const there=C.doors[other.room],up=here.floor<there.floor
      const ix=Math.floor(p.ix/3),low=Math.min(here.floor,there.floor),high=Math.max(here.floor,there.floor)
      const [topic,first,second]=landing[(ix*7+low*3+high)%landing.length]
      links.push({id:other.id,name:other.name,room:other.room,role:there.door+' 室邻居',topic,line:up?first:second})
    }
    const site=C.sites[p.site],place=site.title.slice(z.name.length)
    const temper=ways[(i*17+z.n*7)%ways.length]
    const family=families[(i*13+z.n*16)%families.length]
    const intro=p.site===workplace?'在'+site.title+'，我':'我在'+site.title+'交班。平时我'
    return {id:p.id,name:p.name,temper,family,workplace,voice:intro+habits[place]+'。',links}
  }
  function destination(q){
    return q.room?'data-room="'+q.room+'" data-neighbor-ref':q.id.startsWith('supply')?
      'data-supplier="'+q.id+'"':'data-npc="'+q.id+'"'
  }
  function search(s,input){
    const term=input.normalize('NFKC').replace(/\s/g,'')
    if(term.length<2)return ''
    const hits=[]
    function add(q,detail){
      if(q.name.includes(term))hits.push('<button type="button" '+destination(q)+'><b>'+q.name+'</b><small>'+detail+'</small></button>')
    }
    for(const n of C.staff)add(n,C.sites[n.site].title)
    if(s.floor?.supply)X.roles.forEach(([name,role],i)=>add({id:'supply'+i,name},'食材行 · '+role))
    if(s.groceries)for(const z of C.zones)for(const p of z.locals)add(p,z.region+' · '+z.name)
    return hits.length?'<div class="neighborMatches"><b>街坊 · '+hits.length+' 人</b>'+hits.join('')+'</div>':''
  }
  // Only the fixed city rosters and audited numerical counts reach this
  // view. A relationship opens another public profile, never a private chat.
  function render(q){
    if(!q)return ''
    const link=r=>{
      const record=r.meals?'同桌 '+r.meals+' 次':r.visits!=null?'串门 '+r.visits+' 次':r.topic
      const line=r.line?'“'+r.line+'”':'最近一次同桌是在第 '+(r.day+1)+' 天。'
      return '<button type="button" '+destination(r)+' data-neighbor-to="'+r.id+'">'+
        '<span><b>'+r.name+'</b><em>'+r.role+'</em>'+(record?'<i>'+record+'</i>':'')+'</span>'+
        '<small>'+line+'</small></button>'
    }
    return '<section class="neighborStory" data-neighbor="'+q.id+'" aria-label="'+q.name+'的街坊小记">'+
      '<h3><span>性格</span>'+q.temper+'</h3><p>“'+q.voice+'”</p>'+
      '<p><b>家里</b>'+q.family+'</p><h4>'+q.name+'说起街坊</h4><div>'+q.links.map(link).join('')+'</div></section>'
  }
  function suppliers(s){
    const supply=s.floor?.supply
    return supply?root.BayMarket.crew(X.people(supply,s.now),false,true):[]
  }
  function crewCards(s){
    return suppliers(s).map(p=>{
      const site=C.sites[p.trip?.to||p.site]
      return '<button type="button" data-supplier="'+p.id+'" class="folkCard"><span class="crewPortrait"><img alt="" '+
        root.BayScenery.still(site,s.now%1440,{thumbnail:true})+'>'+root.BayView.walker(p,p)+'</span>'+
        '<span><b>'+p.name+'</b><small>食材行 · '+p.role+'</small><small>'+site.title+'</small></span><em>'+p.label+'</em></button>'
    }).join('')
  }
  function freightLinks(){
    return '<div class="neighborSuppliers" role="group" aria-label="食材行的街坊">'+X.roles.map(([name,role],i)=>
      '<button type="button" data-supplier="supply'+i+'"><b>'+name+'</b>'+role+'</button>').join('')+'</div>'
  }
  function supplier(s,id,modal){
    const p=suppliers(s).find(p=>p.id===id),q=worker(s,id)
    if(!p||!q)return
    const site=C.sites[p.trip?.to||p.site]
    const at=p.trip?p.label+' · '+root.BayWorld.clock(p.trip.until)+' 到达':site.title+' · '+p.label
    const figure=root.BayVenue.portrait(p,p,s.now%1440)
    modal(p.name,'<section class="clerkPortrait" data-supply-portrait="'+id+'">'+
      '<button type="button" data-zoom-art aria-label="近看'+p.name+'的动作">'+figure+'</button>'+
      '<div><strong>食材行 · '+p.role+'</strong><small>'+at+'</small><p>随身 '+p.cash+' 枚</p></div></section>'+
      render(q)+'<button data-site="'+site.id+'">看看'+site.title+'</button>'+
      '<button data-action="neighbors">全部街坊</button>')
  }
  const api={worker,resident,render,crewCards,freightLinks,supplier,search}
  if(node)module.exports=api
  else root.BayNeighborStories=api
})(globalThis)
