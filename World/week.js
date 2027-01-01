// 每个人从实际练习和相遇中推进计划。时间、日志和随机选择均由主模拟提供。
(function(root) {
  'use strict'
  const plans = {
    shen:[3,'给码头的早班做早餐单','抄下船员的出港时间',[
      ['一锅海鲜粥','pier','问渔船什么时候靠岸','对照潮汐改开火时间','我把熬粥的时间写在潮汐表旁边了。'],
      ['带上船的饭团','canteen','在食堂试两种馅','试了包饭团的折法','饭团包成三角形，单手也好拿。']]],
    grok:[5,'标一条海边跑步路线','量了一段平路的步数',[
      ['灯塔折返跑','light','记下上坡的路口','给最后一段标出缓坡','跑到灯塔再往回看，刚好能看见起点。'],
      ['操场间歇跑','track','量了直道和弯道','在每圈之间插入慢走','最后半圈留给慢走，膝盖舒服多了。']]],
    qwen:[4,'画一张海湾明信片','调出海水的底色',[
      ['渔船速写','pier','勾出船舷的弧线','补上水里的倒影','那艘船只画了半边，剩下半边在水里。'],
      ['老城屋顶','plaza','排出屋脊的高低','留出一线天空','最矮那栋房子的烟囱，我特意没抹掉。']]],
    qianqian:[1,'把老街的声音剪成能展开的纸景','把两声短响和一声长响折进纸条',[
      ['开窗的老街','plaza','照着沿街开窗的次序折出一排屋檐','沿窗框剪开三条边，留下一道能推开的折痕',
        '捏住两头，轻轻拉一下。听见纸响了吗？整条街的窗子都开了。','好，我留一截纸边。剪完一拉，就能从街头走到街尾。'],
      ['钟声扇穗','books','翻出旧钟谱，把钟声的长短标在纸上','把长短不同的纸穗系在一把小折扇上',
        '收起扇子再打开，最短的那条纸穗先停。最长的一条，还在替钟声收尾。','我去找一把旧折扇。要让纸穗晃得跟钟声一样久。']]],
    wenwen:[5,'用小望远镜找出潮水藏起来的东西','记下水面刚刚漫过的那道刻痕',[
      ['浮标去哪儿了','pier','对准木桩，记下红浮标早晚的位置','把两次水位对齐，沿着红绳找到绳结',
        '我以为红浮标偷偷跑了！把两道水线一对，原来它一直拴在同一根桩上。','我也想知道！这回就盯牢那根木桩，看看谁先挪地方。'],
      ['石缝里的星星','light','趁退潮找出灯塔下还留着水的小石池','沿石缝找出五个角，画下旁边的小螺',
        '原来星星白天也能看见！它趴在水底，我等了半天，才看清第五个角。','好呀！我带上小望远镜，去找退潮以后还亮着的地方。']]],
    gemini:[2,'选一组云的照片','挑出三张光线不同的底片',[
      ['灯塔和云','light','对比灯塔顶上的光','把同一片云排成三格','三张放在一起，云真的在往海那边跑！'],
      ['玻璃里的云','cafe','找了块能拍到倒影的窗','调暗室内的反光','窗上的云旁边还有一只咖啡杯，你找到了吗？']]],
    claude:[6,'做一枚有故事的书签','挑出两页想再读的文字',[
      ['旧书页边','books','查了旧版的页码','比对两版的旁注','书签翻个面，刚好接上另一版的最后一句。'],
      ['午后的座位','cafe','量了窗台影子的长度','把光影画到纸背','这枚书签放在窗下，影子会和纸上的线合在一起。']]],
    gpt:[4,'给初跑的人做一张节奏卡','记了一组慢跑的呼吸次数',[
      ['操场四圈','track','测了每圈的恢复时间','按圈数安排配速','第二圈故意放慢一点，后两圈反而跑得齐。'],
      ['广场短跑','plaza','标记能停下来喝水的地方','给每段留出休息时间','卡片背面有三个休息点，随时可以停。']]],
    kimi:[5,'装订一本月相小册','在纸上排好日期',[
      ['灯塔旁的月亮','light','比对塔尖和月亮的位置','补齐观测图上的刻度','我在每一页都留了一小截塔尖。翻动的时候，月亮会走。'],
      ['窗边的月历','home','把窗框描到纸上','按日期剪出月牙','没看见月亮的那天，我留了一扇空窗。']]],
    glm:[2,'编一道让人愿意做完的数独','搭好九宫格的底稿',[
      ['图书馆挑战题','books','检查数字的对称性','复核最后一格的唯一解','最后一个数不需要猜。你找找左下角。'],
      ['口袋入门题','home','删去重复的提示','把第一步提示折在背面','背面只写了第一步。剩下的给你。']]],
    doubao:[6,'剪一支海湾短片','听完了几段环境声',[
      ['码头的一天','pier','找出船笛响起的片段','把片尾对上海浪声','船都开走了，我还多留了三秒海浪声。'],
      ['广场的脚步','plaza','对齐脚步声和镜头','把慢镜头放回人群里','最后那一下踩水的声音，我听了好几遍！']]],
    chengxi:[2,'把退潮露出的海岸画进观察簿','选定一块每天都能看见的礁石',[
      ['台阶上的潮线','pier','拓下石阶的水痕','叠上另一张退潮时的拓片','重叠的蓝线中间，刚好藏下一只招潮蟹。'],
      ['消失的小岛','books','对照地方志上的岸线','用半透明纸补上水位','把这页翻过去，那座小岛就会露出来。']]],
    tangli:[3,'给常来店里的街坊编一本面包手册','画好一张口味记录卡',[
      ['赶早班的面包','cafe','比较两种面团的松软度','改成单手能掰开的形状','沿这条缝掰开，走到站台也不掉面包屑。'],
      ['广场试吃笔记','plaza','整理街坊说的口感','把咸甜口味排成两列','最后一页是空的，留给你写喜欢的味道。']]],
    yuanbao:[4,'做一本海港邮戳册','沿着外圈拓下第一个印记',[
      ['小船靠岸','pier','拓下船形邮戳','补齐缺了一角的船帆','两枚戳挨在一起，就像小船在碰鼻子。'],
      ['钟声与邮袋','plaza','按班次分好到件的戳记','把最早的戳放在钟面顶端','转一圈，是一整天从四面八方来的信。']]],
    wenxin:[2,'用笔墨给栖澜市做一本声音地图','试着给钟声找一个笔画',[
      ['檐下听雨','books','抄两笔旧谱的节奏','用浓淡不同的墨点写雨','檐下那两点浓墨，一点是雨，一点是茶。'],
      ['钟楼余音','plaza','用长横写下第一声钟响','把最后一笔收在留白处','墨停在纸上，钟声还在往前走。']]],
    wandeng:[1,'给夜归人标一条亮灯的路','画出从码头回城的路口',[
      ['海堤的三次闪光','light','数过灯塔的闪烁间隔','把每次闪光标到图边','对着这三个金点数，就知道下一闪什么时候来。'],
      ['路灯下的归途','pier','找到码头转角的暗处','给岔路补上反光路牌','把图折到这一角，刚好露出回老城的路。']]]
  }
  function createWeek(api,catalog) {
    const {DAY,day,stamp,log,message,set,roll,weather,pair}=api
    const {places}=catalog
    const isOff=(s,id,d)=>d>=s.weekStart && (d-s.weekStart)%7===plans[s.roster[id].template||id][0]
    const round=(s,d)=>Math.floor((d-s.weekStart)/7)
    const option=(a)=>plans[a.template || a.id][3][a.project.route]
    function begin(s,a) {
      if (a.day<s.weekStart) return
      const week=round(s,a.day)
      if (!a.project || a.project.done && a.project.week<week) {
        a.project={week,start:a.day,route:null,suggested:false,done:false,steps:[],review:null}
        a.album ??= []
      }
      if (isOff(s,a.id,a.day)) {
        a.worked=true
        log(s,'off',[a.id],s.roster[a.id].name+'今天轮休，空出了原来的班次')
      }
      if (a.project.done && (!a.guided || a.learned)) a.practiced=true
    }
    function nextRoute(s,a) {
      const pr=a.project,last=a.album.at(-1)
      return pr.route??api.friendLife.route(s,a)?.index??(last?1-last.route:roll(s,'topic/'+a.id+'/'+pr.week,2))
    }
    function planPractice(s,a) {
      const pr=a.project
      if(!pr || !pr.steps.length || pr.done) return s.roster[a.id].hobby
      if(pr.route===null)pr.route=nextRoute(s,a)
      return option(a)[1]
    }
    function suggest(s,a,route) {
      const pr=a.project
      if (!pr || pr.route!==null || ![0,1].includes(route)) throw Error('她已经选好了，等下一次吧。')
      if (a.mode==='sleep'||a.mode==='work') throw Error('等她有空时再商量吧。')
      pr.route=route
      pr.suggested=true
      const [name,,,,,answer]=option(a)
      message(a,s.now,'我想看你做「'+name+'」。','user')
      message(a,s.now,answer||'好，我试试看。做完先拿给你看。')
      log(s,'idea',[a.id],s.roster[a.id].name+'采纳了你的建议，准备做「'+name+'」')
      return '约好做「'+name+'」'
    }
    function progress(s,a) {
      const pr=a.project
      if (!pr || pr.done) return
      const name=s.roster[a.id].name, index=pr.steps.length
      const complete=index>=3 || index>=2 && pr.review
      let line
      if (!index) line=plans[a.template || a.id][2]
      else {
        const [title,place,second,third,reveal]=option(a)
        if (complete) {
          pr.done=true
          const help=pr.review ? '，'+s.roster[pr.review.id].name+'帮忙看过草稿' : ''
          line='完成了《'+title+'》'+help
          const piece={title,time:s.now,route:pr.route,review:pr.review?.id||null,suggested:pr.suggested,reveal}
          // A later review with the same person must never replace the
          // conversation attached to this specific edition of a project.
          if(pr.review?.exchange)piece.exchange=pr.review.exchange
          a.album.push(piece)
          if(a.album.length>6) a.album.shift()
          if(pr.suggested || a.guided || a.kept) message(a,s.now,(pr.suggested?'你挑的':'我做的')+'《'+title+'》好了。'+reveal)
        } else {
          line=a.place!==place && a.place==='home'?'在家整理「'+title+'」的资料':index===1?second:third
        }
      }
      const record=log(s,complete?'workpiece':'progress',[a.id],name+line,{place:a.place})
      pr.steps.push({at:s.now,place:a.place,detail:line,event:record.id})
      if(complete){
        api.friendLife.piece(s,a,record)
        api.career.piece(s,a)
        if(s.buddies?.active)api.buddies.piece(s,a,record)
      }
    }
    // 只有实际聊过天的两个人能约下一次。预留最慢的往返路程和可能的加班。
    function planVisit(s,a,b,source,priorBond) {
      const d=day(s.now)+1
      const canJoin=(x,t)=>{
        const p=s.roster[x.id]
        return x.project && !x.project.done && x.project.steps.length && x.project.steps.length<3 &&
          !x.project.review && !x.visit && x.mode!=='review' &&
          (!x.date || Math.abs(x.date.at-(d*DAY+t))>=70) &&
          (isOff(s,x.id,d) || p.end+45+24<=t || p.start>=t+20+24)
      }
      if(!priorBond || !a.project || !b.project) return
      const free=[960,1005,1110,1130,1150,1190].filter(t=>canJoin(a,t)&&canJoin(b,t))
      if(!free.length)return
      const label=pair(a.id,b.id)+'/'+d
      const at=d*DAY+free[roll(s,'meetTime/'+label,free.length)]
      const place=weather(s,at)==='雨'?'books':roll(s,'spot/'+label,2)?'plaza':'pier'
      const description=s.roster[a.id].name+'和'+s.roster[b.id].name+'约好'+stamp(at)+'在'+places[place].name+'互看草稿'
      const booking=log(s,'peerPlan',[a.id,b.id],description,{source:source.id,place,at})
      a.visit={id:b.id,at,place,booking:booking.id}
      b.visit={id:a.id,at,place,booking:booking.id}
      return booking
    }
    function finishReview(s,a) {
      if (a.project.review && !a.project.done && a.project.steps.length>=3) progress(s,a)
    }
    function cancelVisit(s,a) {
      if (!a.visit) return
      const b=s.actors[a.visit.id]
      log(s,'peerCancel',[a.id,b.id],s.roster[a.id].name+'和'+s.roster[b.id].name+'没能碰面，草稿下次再看',{source:a.visit.booking})
      a.visit=null; b.visit=null
    }
    function arrive(s,a) {
      const v=a.visit, b=s.actors[v.id]
      set(a,'peerWait',a.place,v.at+10,'在等'+s.roster[b.id].name+'带草稿过来')
      if (b.mode!=='peerWait' || b.place!==a.place || b.visit?.id!==a.id) return
      const record=log(s,'review',[a.id,b.id],s.roster[a.id].name+'和'+s.roster[b.id].name+'在'+places[v.place].name+'互看了草稿',{source:v.booking,place:v.place})
      for (const [x,y] of [[a,b],[b,a]]) {
        x.visit=null
        if (!x.project.done) {
          x.project.review={id:y.id,event:record.id}
          if(record.drafts)x.project.review.exchange=record
        }
        x.met.push(y.id)
        set(x,'review',v.place,s.now+20,'和'+s.roster[y.id].name+'交换修改意见')
      }
      const key=pair(a.id,b.id)
      s.bonds[key]=Math.min(100,(s.bonds[key]||0)+1)
    }
    function summary(s,a) {
      const pr=a.project
      if (!pr) return null
      let nextOff=day(s.now)
      while(!isOff(s,a.id,nextOff)) nextOff++
      return {goal:plans[a.template || a.id][1],topic:pr.route===null?null:option(a)[0],done:pr.done,
        recentStep:pr.steps.at(-1)?.detail,reviewer:pr.review?s.roster[pr.review.id].name:null,
        nextOff:nextOff+1,visit:a.visit?{with:s.roster[a.visit.id].name,when:stamp(a.visit.at),where:places[a.visit.place].name}:null}
    }
    return {plans,isOff,begin,nextRoute,planPractice,progress,suggest,planVisit,cancelVisit,arrive,finishReview,summary}
  }
  if(typeof module==='object') module.exports=createWeek
  else root.createBayWeek=createWeek
})(globalThis)
