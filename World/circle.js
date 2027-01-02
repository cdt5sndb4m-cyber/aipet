// Each line belongs to its speaker. These are shared family stories, never
// a way to read someone else's messages, notes, wallet, whereabouts or plans.
(function(root){
  'use strict'
  // Public description, how she describes herself, and what she tells a friend about home.
  const people={
    qwen:['嘴硬心软，爱漂亮，也爱逞强','大姐总得有点派头吧？问问一喊我，我就顾不上摆了。','老港的扇铺是我们家的。夏天的单子能排到巷口，过冬的钱，得趁那会儿存好。家里过得挺宽裕，纸可不许白糟蹋。'],
    qianqian:['仔细，心里有数，手比嘴快','我喜欢先把线理好再开口。着急的时候，摸到一个打得平整的结，就定下来了。','我在家里排第二。扇铺旺季忙，淡季就靠存下的钱过日子。边角纸都由我收着，裁小了还能做书签。'],
    wenwen:['好奇，胆大，凡事要亲眼看','有时候我问到一半就跑掉了。因为想到了一个能亲自试一试的办法！','我是老幺。家里做扇子，日子过得去，冬天要省着花。望远镜是我攒了两季在铺子里帮工的钱买的。'],
    glm:['慢热，喜欢把话说准，笑点很低','不爱猜别人话里的意思。你直说，我就能接住。冷笑话除外，我会先笑。','我爸妈都在印刷厂做过工。家里有间旧屋，日子安稳。校稿费按页结，买新书得等旧的那摞校完。'],
    kimi:['安静，念旧，会把关心藏进小事','我有时候隔好久才回话。刚才那句，其实还想再听一遍。','我跟外婆在点心摊旁长大。摊子赚得不多，收摊吃一块卖剩的边角，倒是最喜欢的事。现在我也能给她买好黄油了。'],
    gpt:['沉着，有主见，好胜也肯认输','我习惯先想好下一步。有时你只想坐一会儿，提醒我一声，我把表收起来。','家里在钟楼后街修表。收入够用，碰上贵零件得慢慢攒。我用第一份工钱买了根游丝，亲手把外公那块怀表修好了。'],
    claude:['温和，有耐心，遇到喜欢的事很执着','别人想把话讲完，我就多坐一阵。轮到我聊旧书，你可能也得多坐一阵。','父母教书，薪水稳定。我家最舍得花钱的是书架。搬家那年只添了两把椅子，书架却添了五只。'],
    shen:['温吞，体贴，干起活来格外认真','我得先听完，才知道是该搭把手，还是给你盛碗汤。','我家靠一条小渔船过活。风大出不了海就得省着点。码头这份工有固定的薪水，家里现在踏实多了。'],
    yuanbao:['热心，守口如瓶，等不及听好消息','别人说秘密，我就把铃铛攥紧。这样连我点过头都听不见！','家里开杂货小铺，赚的都是零钱。日子不紧不慢，我第一次送信挣到钱，给爸妈各寄了一张卡。'],
    wenxin:['含蓄，敏锐，做事讲究留白','我不太会抢话。等人群静下来，才听得见最后那一点回音。','祖父留下间装裱铺，房租省下来了，纸墨得挑好时节买。接到长卷的活，全家能宽松两个月。'],
    gemini:['活泼，爱分享，看见好看的东西就走不动','一只耳朵听你说话，一只耳朵追快门。嗯，听见你笑了！','家里开过照相馆，后来改成了冲印柜台。日子算安稳啦，旧相机传给我，镜头就得自己攒钱买。'],
    grok:['爽快，讲义气，有点怕人当面道谢','有事叫我。修好就走，谢个没完我都不知道手搁哪儿。','家里做维修，得看这月接了多少活。钱不算多，工具倒是齐。我爸管借出去没回来的扳手叫人情。'],
    doubao:['爱热闹，点子多，舍不得剪掉别人的笑场','我说最后一条的时候，你最好再留五分钟。收工那声笑才最像你！','我们家以前跑乡镇放电影。旺季能攒下钱，天一凉就得接点别的活。我的第一台小电视，是拿两台坏的拼的！'],
    chengxi:['慢条斯理，做判断前爱再看一眼','我说「再等一会儿」，多半是还没等到第二朵浪花。','家里有人在港务站值班。日子安稳，几口人挤在一间老房子里。我小时候的书桌是朝海的窗台。'],
    tangli:['热乎，爱张罗，偶尔有点心急','我一紧张，就想问每个人爱吃甜的还是咸的。你呢？','家里在早市卖面点。赶上雨天容易剩，挣的刚够开销。我在咖啡馆有了底薪，爸妈能轮流睡个懒觉了。'],
    wandeng:['独立，稳重，习惯替人多走一段','路灯一亮，我就想再走一圈。总怕有个拐角没照到。','父母轮着跑夜船，收入看船期。家里一直留着一笔应急的钱，还有一盏不会熄的灯。']
  }
  // Each side has a different name for the tie and a different memory of it.
  // Lines alternate, starting with the person on the left.
  const ties=[
    ['glm','kimi','好姐妹','好姐妹',
      '小月是我的好姐妹。她会把饼烤成半月。说这样我校到半夜，也记得抬头看一眼。','小谱是我的好姐妹。每次做数独，她都会留一格。铅笔也削好，放在我这边。',
      ['最后一格，给你留着。','那我留半块月亮给你。','你烤的？','嗯。少放了一勺糖。']],
    ['qwen','qianqian','二妹','大姐',
      '小千千是我二妹。她连扇穗都打得比我好。……这句在家里可不许说。','大姐小千挑颜色很准。她说「随便吧」的时候，我知道该拿出第三盒蓝线了。',
      ['我那把扇子的穗子呢？','换了根蓝线。','你怎么知道我要蓝的？','大姐，你把蓝线摆在最上面了。']],
    ['qwen','wenwen','小妹','大姐',
      '小问问是我小妹。她能把一把扇子问到只剩扇骨。每回画新样，我还真想先给她看。','我大姐小千画的船，连缆绳上的结都对！她还不肯承认偷偷跟我去过码头。',
      ['我画的船，怎么又少了一条？','在扇子的折缝里呀。','怎么找到的？','把扇子慢慢打开。看，它靠岸了！']],
    ['qianqian','wenwen','小妹','二姐',
      '小问问是我小妹。她总把口袋装满贝壳，我给她多缝了一层里子。','小千千是我二姐。她闭着眼都能打好绳结。我这副望远镜，还挂着她编的绳子呢。',
      ['今天又捡了几颗？','五颗。只有一颗有洞。','那颗正好能穿绳。','二姐，给你做个会响的扇坠吧！']],
    ['gpt','grok','跑友','跑友',
      '我跟小格跑过同一段坡。她从来不喊开始，所以我现在连系鞋带都盯着她。','小谷说好陪跑，最后一百米还是要跟我比。行啊，我就等她这句话。',
      ['上次那段坡，你抢跑了半步。','拿怀表的那位也没少跑半步。','今天换你发令？','行。等你把翅膀收好啊。']],
    ['claude','wenxin','装帧搭档','装帧搭档',
      '墨羽和我合做过一本小书。我给她留了一整页，她只画了两滴雨。我到现在还很喜欢。','小克总能挑到合适的纸。她修的旧书，连我画上去的风都吹不散。',
      ['有一页要不要换张厚纸？','透一点好。','想让人先看见下一页的雨？','嗯。像云里藏着水。']],
    ['shen','chengxi','早班搭档','早班搭档',
      '澄汐报潮位的时候，我就知道该备几份早饭了。她那份少放葱。','小鲸总给我留碗热粥。我在水尺上画的小鱼，是她教我画的。',
      ['今天那碗没放葱。','我还给你带了张潮表。','画着鱼的那张？','对。鱼头指着涨潮的时辰。']],
    ['gemini','doubao','取景搭档','取景搭档',
      '小豆拍短片，我负责找会跑的云。有一回把她的双马尾也拍进去啦。','小双替我找镜头。她的照片里有两朵云，我的片子里能看见它们撞在一起！',
      ['云又跑啦！','我在录，接着追！','你对着我干嘛呀？','拍你追云，肯定比拍云有趣！']],
    ['yuanbao','wandeng','夜路上的熟人','夜路上的熟人',
      '晚灯教我认路灯的暗号。我一晃铃铛，她就知道末班信已经送到啦。','金铃送完末班信，总摇两声铃铛。我就把灯放低一点，替她照台阶。',
      ['听得见吗？叮、叮。','两声，收工了。','你那边呢？','我再巡一圈。你先回。']],
    ['kimi','tangli','烤箱搭档','烤箱搭档',
      '棠梨会把第一块脆边掰给我。我要是多咬一口，她就把配方留下了。','小月替我试味，从来不敷衍。她要是捧着盘子不肯走，我就知道这次成啦！',
      ['脆边今天留了吗？','当然！给你留了两块。','另一块你吃。','行，咱俩同时咬。']],
    ['gpt','yuanbao','钟楼同事','钟楼同事',
      '金铃分信比我翻账还快。她摇两下铃，我就知道该放下笔吃早饭了。','小谷看起来严，其实听见我打喷嚏，隔天桌上就多了杯热水。',
      ['这张寄费单我核完了。','那我敲两声铃？','知道了，该吃饭了。','今天学得真快！']]
  ]
  // A second scene starts with the other speaker. The two origin stories
  // can be told before a first public encounter is recorded in town.
  const past={
    'glm/kimi':[
      ['今天没留最后一格吗？','留了。这次在背面。','咦，画了只兔子。','正面是题，背面是给你的。'],
      '她往我手里的校样上放了块饼。半圆，刚好把一处漏印的句号补齐了。后来我天天去那个摊子。','那天收摊，她还站着看稿。我递了半块饼。第二天，她带了张只有一道题的纸来找我。'],
    'qwen/qianqian':[
      ['大姐，左手借我。','怎么，又要量扇绳？','这条给你戴手上。','……那可得打个解不开的结。'],
      '二妹头回抓住我手指的时候，我才知道，原来小小的手也能有那么大力气。','从我记事起，大姐就坐在窗下画扇面。我坐在她脚边，捡落下来的彩线。'],
    'qwen/wenwen':[
      ['大姐，船能画在扇背吗？','你又想出什么了？','起风一翻，船就开出港了！','……纸拿来。我试试。'],
      '小妹到家那天，连扇铺的客人说话都轻了。她自己倒好，哭得整条巷子都听得见。','我回家总能先看见大姐。铺门口那张最高的凳子，就是她给我看她画扇子搬来的！'],
    'qianqian/wenwen':[
      ['二姐，能不能给海浪打个结？','试过了，会松开。','你真的试过呀？','嗯。还湿了一双鞋。'],
      '小妹刚会翻身，我把彩纸折成鱼逗她。她一把抓住，往嘴里一塞。我那会儿可吓坏了。','我小时候总认错床铺。后来二姐在我的床头系了个粉色的结，一眼就认出来了！'],
    'gpt/grok':[
      ['今天不比快。','怕输？','你鞋带松了。','……好。等我十秒，十秒以后这话再问一遍。'],
      '第一次在坡顶碰见，她正拿扳手紧路牌。我跑了三圈，她修了三回。第四圈她跟上来问我，敢不敢比一段。','那天在坡上修路牌，她每回经过都盯着表。第四回我跟上去，嘿，头一回见有人连下坡都数着步子跑。'],
    'claude/wenxin':[
      ['这张纸有点皱。','我正想留着。','因为像水纹？','因为翻到这儿，船就该下水了。'],
      '我带了本受潮的旧书去装裱铺。她替我揭开两页粘在一起的纸，里面薄薄一层，是幅画。','小克第一次进铺子，怀里抱着一本湿透的书。我揭开书页，书里的墨还没散。'],
    'shen/chengxi':[
      ['今天潮水来得早。','那……早饭也得早一点。','别急，我带了两只饭团。','那我去倒两碗热汤！'],
      '有天早上雾很浓，我差点从栈桥边踩空。有人轻轻拉住我尾巴。回头一看，是澄汐。','起雾那天，先看见几点白，接着才看见她。她差一步就踩空了，我只来得及拉住她尾巴。'],
    'gemini/doubao':[
      ['这回你别动，我拍张照！','一、二……啊嚏！','正好！耳朵尖都翘起来了。','这张发给我～'],
      '我们俩同时蹲下拍一只猫，头撞在一起了。猫跑了，她的小电视倒是把那一声咚录下来了～','第一次见小双就撞了个满怀！我俩都在拍猫，最后只录到一声咚，还有两个人在笑。'],
    'yuanbao/wandeng':[
      ['最后一封，送到了？','送到啦！还收到了一封。','谁写的？','你呀！灯下那张「台阶滑，慢走」。'],
      '有一回送信晚了，看不清门牌。前面忽然亮了一盏灯。她就那样提着灯，陪我把整条街送完。','她手里那封信都快贴到门牌上了。我提灯过去，她头一句话是问我，铃声有没有吵着人。'],
    'kimi/tangli':[
      ['这一炉怎么样？','嗯……','别光点头呀。','再给我一块。'],
      '我在她店门口闻了很久。她推开门，塞给我一小袋烤得脆脆的边角。','她总在面包出炉的时候路过。我拿了袋脆边给她，隔天门把上挂了个小月饼。'],
    'gpt/yuanbao':[
      ['今天少了一声。','哪一声？','你合上账本，啪的那声！','听好了。啪。走，吃饭。'],
      '我到钟楼的第一天，案上有两摞信，分得整整齐齐。上面压着个铃铛，一碰，她就从架子后面探出头来了。','那天我蹲在架子后面捡邮票，听见铃响。抬头就看见新来的白龙，两只手捧着铃铛，一脸严肃！']
  }
  // A custom resident keeps her own description. Do not inherit the
  // memories or family of the character whose clothes were borrowed.
  const neighbors=[
    ['不爱抢话，熟了以后很健谈','我得多见几次面，才敢跟人讲小时候的糗事。','家里做点小生意，收入有忙有闲。我习惯月初就把房钱留出来。'],
    ['爽朗，愿意带头试新东西','先试一回，再决定喜不喜欢。这是我的老习惯。','父母都有固定工作，家里过得安稳。搬出来以后，我答应自己靠工资把小屋慢慢布置好。'],
    ['随和，对小事很上心','记路不太行，记别人爱吃什么倒是在行。','我跟祖父母长大。家里不宽裕，一顿饭多双筷子却从没难过。'],
    ['要强，喜欢独自琢磨','给我一点时间，我想先自己试试。','家里是做手艺的，生意好的时候能存下一笔。我搬家的路费是自己接活攒的。']
  ]
  function create(E,B,roll){
    const sisterIds=['qwen','qianqian','wenwen']
    const sisterNames=['大姐','二姐','小妹']
    const templates=B.characters
    const name=(s,id)=>s.roster[id]?.name||templates[id]?.name
    const byName=new Map(Object.keys(people).map(id=>[templates[id].name,id]))
    const names=new RegExp([...byName.keys()].sort((a,b)=>b.length-a.length).join('|'),'g')
    const story=(s,text)=>text.replace(names,n=>name(s,byName.get(n)))
    const tiesByPair=new Map(ties.map(row=>[E.pair(row[0],row[1]),row]))
    const tied=(id,peer)=>tiesByPair.has(E.pair(id,peer))
    function first(s,id,peer){
      const row=tiesByPair.get(E.pair(id,peer))
      if(!row||s.links?.[E.pair(id,peer)]?.introduction)return
      return story(s,past[row[0]+'/'+row[1]][row[0]===id?1:2])
    }
    function role(s,id){
      const p=s.roster[id]
      if(!p)return
      const row=p.custom?neighbors[roll(s,'new-neighbor/'+id,neighbors.length)]:people[id]
      if(!row)return
      const [trait,intro,family]=row
      const bio=p.custom&&p.bio?.trim()
      const home=bio&&/家庭|家境|家里|父母|孤儿|富裕|贫穷|长大|出身|爸妈|外婆/.test(bio)
      return {trait:bio||trait,intro:bio||story(s,intro),family:home?bio:family}
    }
    function links(s,id){
      if(!s.roster[id])return []
      const rows=[]
      for(const [left,right,a,b,first,second] of ties){
        if(left!==id&&right!==id)continue
        const peer=left===id?right:left
        rows.push({id:peer,name:name(s,peer),label:left===id?a:b,line:story(s,left===id?first:second)})
      }
      // Player-made introductions and subsequent exchanges can grow into
      // further contacts, but only a mutual acquaintance may be named.
      for(const peer of s.ids){
        if(id===peer||!E.presence.known(s,peer)||rows.some(r=>r.id===peer))continue
        const k=E.pair(id,peer)
        const invitation=s.links?.[k]?.introduction
        if(!s.bonds[k]&&!invitation)continue
        const host=s.links?.[k]?.first?.introducedBy
        const label=host?name(s,host)+'介绍的朋友':invitation?'你介绍的朋友':s.bonds[k]>=4?'老熟人':'街坊'
        const n=name(s,peer)
        rows.push({id:peer,name:n,label,line:host?name(s,host)+'介绍我认识了'+n+'。':invitation?n+'是你介绍给我认识的呀。':n+'？我们在镇上碰过面。',made:true})
      }
      return rows
    }
    function scene(s,id,peer){
      const row=tiesByPair.get(E.pair(id,peer))
      if(!row)return
      const lines=row[0]===id?row[6]:past[row[0]+'/'+row[1]][0]
      return lines.map(line=>story(s,line))
    }
    function persona(s,id){
      const r=role(s,id)
      if(!r)return ''
      const list=links(s,id).filter(v=>!v.made).map(v=>v.name+'（'+v.label+'）'+v.line+(first(s,id,v.id)||''))
      const custom=s.roster[id].custom
      if(custom&&r.intro===r.family)return ''
      return '\n你平时的脾气和家里情况，聊到才提。'+(custom?'':r.trait+'。'+r.intro)+r.family+
        (list.length?'\n你和亲友的往事。'+list.join(' ')+' 这些往事不代表玩家见过她们，也不能推断她们现在在哪。':'')
    }
    function reply(s,a,text){
      const id=a.id,r=role(s,id)
      if(!r)return
      const t=text.normalize('NFKC').replace(/[，,。！!～~？?\s]/g,'')
      if(/你.{0,9}(性格|脾气)|你觉得自己是(个)?什么样|你是(个)?什么样的人|^性格|^脾气|说说你自己/.test(t))return r.intro
      if(/家境|家庭条件|家庭情况|家庭背景|你(的)?家庭|家里(人|是|做|开|有钱|宽裕|富|穷|情况|怎么样)|你(的)?父母|你爸妈|你家(干|做|有钱|富|穷|条件|开|靠|怎么样)|小时候家|说说你家/.test(t)&&
        !/^我家|姐姐|妹妹|几个姐妹/.test(t))return r.family
      if(!/关系|亲|熟|朋友|姐妹|闺蜜|是你|你和|你跟|喜欢她|聊聊|怎么样|认识|初次见|第一次见|介绍|姐姐|妹妹|家里.{0,2}几|要好|谁|你俩|你们俩/.test(t))return
      const rows=links(s,id)
      const lookup=v=>{
        const tag=B.stars[v.id]
        const names=[v.name,templates[v.id]?.name,...(tag?[tag.tag,tag.label,...(tag.aliases||[])]:[])]
        return names.filter(Boolean).some(n=>t.toLowerCase().includes(n.toLowerCase()))
      }
      const other=rows.filter(lookup).sort((x,y)=>y.name.length-x.name.length)[0]
      if(other&&!other.made&&/怎么认识|如何认识|初次见|第一次见|谁介绍/.test(t))return first(s,id,other.id)
      if(other&&/关系|亲吗|亲近|熟吗|好朋友|好姐妹|闺蜜|是你|你和|你跟|喜欢她|聊聊|是你什么人|怎么样/.test(t)&&
          !/上回|上次|哪里|在哪|怎么认识|第一次|遇到|介绍|猜拳|输|赢|互看|草稿|见面|约|后来|之后|一起做/.test(t))return other.line
      if(sisterIds.includes(id)&&/姐姐|妹妹|三姐妹|家里几|姐妹几|几个姐妹|姐妹吗/.test(t)){
        const [older,middle,little]=sisterIds.map(k=>name(s,k))
        if(id==='qwen')return '我有两个妹妹。二妹叫'+middle+'，最小的叫'+little+'。她俩一左一右挽住我，连扇子都没地方打。'
        if(id==='qianqian')return '我是老二，大姐是'+older+'，小妹是'+little+'。我们三个一人捏住一股线，正好能编一根扇绳。'
        return '我有两个姐姐哦！大姐'+older+'，二姐'+middle+'。她们说我学会的第一句话就是「为什么」。'
      }
      if(/好姐妹|闺蜜|好朋友|最好的朋友|最要好|[跟和]谁(关系|最)?(亲|熟|好)|你(的)?朋友(是|有)谁|你(都有|有)哪些朋友/.test(t)){
        return rows[0]?.line||'我还在认街坊。等哪天有机会，介绍个朋友给我吧。'
      }
    }
    return {role,links,scene,tied,first,reply,persona,sisterIds,sisterNames}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayCircle=create
})(globalThis)
