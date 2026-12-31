// 约你出门。发起人只看自己的经历。确定约定、赶路和赴约仍由小镇处理。
(function(root){
  'use strict'
  const people=['tangli','kimi','yuanbao','wenxin']
  const live=['thinking','offered','booked','met']
  const privateQuestion=/^(?:(?:你)?(?:还)?记得(?:上次你约我(?:去哪儿|去哪|的事)?|你约我的那次|我们上次应约做了什么|我们一起做的小样)|(?:你上次约我|上次你约我)(?:去哪儿|去哪|做了什么))(?:了)?(?:吗|么|呢)?[？?。！!]*$/
  function create(E,B,book){
    const {DAY,city:C}=E
    const R=E.residents,others=Object.keys(R.dates),all=[...people,...others]
    const known=R.known
    const role=(typeof module==='object'?require('./plan-voices.js'):root.createBayPlanVoices)(E,B)
    const isActive=p=>live.includes(p?.phase)
    function end(p,phase,at){
      p.phase=phase
      p.ended=at
      delete p.after
      delete p.hold
      delete p.options
    }
    // 每人至多一个当前想法和一页上次见面的纪念。后来结识不补发。
    function remember(s,event){
      const {kind,time,who}=event
      const id=kind==='breadInk'?who[1]:who[0]
      if(!known(s,id))return
      const a=s.actors[id],p=a.intention,b=a.cafeLife
      if(kind==='cancel'||kind==='elapsed'){
        if(p?.phase==='booked')end(p,kind,time)
        return
      }
      if(R.extra(id)){
        if(kind!=='pay'&&kind!=='skill'||E.day(time)<=E.day(s.player.contacts[id].since))return
        if(p&&!p.queued&&(isActive(p)||time-p.ended<3*DAY))return
        const source=a.diary?.[kind]?.recent,g=a.lifeGoal
        if(source?.at!==time||g?.at!==time)return
        // 未发出的想法留在本人这里。上一次确实发过的时间用于轮流安排。
        a.intention={...newPlan({...source,path:g.path,reason:g.reason}),queued:true,previous:p?.offered??p?.previous??-1,
          since:p?.queued?p.since:time}
        return
      }
      if(isActive(p)||p&&time-p.ended<DAY)return
      let cause
      if(kind==='bakeNote'&&b?.bake?.at===time)
        cause={kind:'bake',at:time,taste:b.bake.taste}
      if(kind==='breadInk'&&b?.ink?.shared&&b.ink.at===time)
        cause={kind:'ink',at:time,model:b.ink.model}
      if(kind==='potluck'&&s.player.contacts[id].supper?.at===time)
        cause={kind:'meal',at:time,dish:E.potluck.memory(s,id,true).dish}
      if(kind==='post'&&(id==='wenxin'||id==='yuanbao')){
        const art=id==='wenxin',field=art?'illustrated':'posted'
        const count=s.ids.filter(who=>s.actors[who].postcard?.[field]===time).length
        if(count)cause={kind:art?'paint':'stamp',at:time,count}
      }
      if(cause)a.intention=newPlan(cause)
    }
    function newPlan(cause){
      return {cause,phase:'thinking',after:cause.at,until:cause.at+2*DAY,revised:false}
    }
    function obstacle(s,a){
      if(a.date)return 'date'
      if(a.mode==='sleep')return 'sleep'
      if(a.follow?.kind==='miss')return 'space'
      if(['together','coach','wait','host','hosting'].includes(a.mode))return 'busy'
      if(a.favor&&a.day>=a.favor.after)return 'friend'
      const n=E.needs(s,a)
      if(n.energy<23)return 'tired'
      if(n.hunger>=76)return 'hungry'
      return ''
    }
    function playerCan(s,place,at){
      const {trip,busy,site}=s.player
      const start=trip?.to||site,free=trip?.until||busy?.until||s.now
      if(!start||free>at)return false
      const path=C.route(start,C.venues[place])
      return free+C.duration(path,E.weather(s,free)==='雨')<=at
    }
    function price(s,place){
      return B.shops.includes(place)?E.daily.offer(s,C.venues[place]).price*2:0
    }
    function available(s,a,place,at){
      if(a.date||at<s.now+30||E.upcoming(s,at%DAY)!==at||!E.slots.includes(at%DAY))return false
      if(s.ids.some(id=>Math.abs(s.actors[id].date?.at-at)<55))return false
      if(E.availability(s,a.id,place,at)||!playerCan(s,place,at))return false
      if(R.extra(a.id)&&place===R.dates[a.id].place&&E.weather(s,at)==='雨')return false
      if(B.shops.includes(place)&&(s.stores[place].stock<2||a.cash<price(s,place)||!C.onDuty(C.venues[place],at)))return false
      return true
    }
    // 只在世界结算时挑时间。先排除硬冲突，再按本人的作息、上次见面和朋友的来信排序。
    function consider(s,a,p){
      // 已有四人的旧操作按二期原顺序重放。只有明确答应的新约定才会实际占用时间。
      const pool=R.extra(a.id)?all:people
      const reservations=pool.map(id=>s.actors[id]?.intention).filter(q=>q!==p&&q?.phase==='offered')
      const places=role.places(a,p)
      let best
      for(const minute of E.slots){
        const at=E.upcoming(s,minute)
        if(at<s.now+45||at>p.until||at<=(p.notBefore??-1)||at>DAY*3650-45)continue
        if(reservations.some(q=>Math.abs(at-q.at)<55))continue
        const options=[]
        for(const place of places){
          if(B.shops.includes(place)&&options.some(k=>B.shops.includes(k)))continue
          if(available(s,a,place,at))options.push(place)
        }
        if(!options.length)continue
        const same=E.day(s.now)===E.day(at)
        const score=role.score(a,minute)+(same?8:0)+(options.includes(places[0])?3:0)
        if(!best||score>best.score||score===best.score&&at<best.at)best={at,options,score}
      }
      if(!best)return false
      p.phase='offered'
      p.at=best.at
      p.offered=s.now
      p.options=best.options
      p.sky=E.weather(s,best.at)
      delete p.queued
      delete p.previous
      delete p.since
      delete p.hold
      delete p.after
      return true
    }
    function age(p,now){
      if(p.phase==='met'&&p.leave<=now)end(p,'done',p.leave)
      if(p.phase==='offered'&&p.at-30<now)end(p,'expired',p.at-29)
      if(p.phase==='thinking'&&p.until<now)end(p,'expired',p.until+1)
    }
    // tick 只在引擎自身的确定性事件边界运行。单纯打开手机或频繁读档不能多一次决策。
    function pulse(s,tick){
      if(!s.timeline||!s.tailoring)return
      for(const id of people){
        const a=s.actors[id],p=a?.intention
        if(!p)continue
        age(p,s.now)
        if(!tick||p.phase!=='thinking'||s.now<p.after)continue
        pulseOne(s,a,p)
      }
      // 新增朋友一天最多新发两份，不算玩家主动要求的改期。未答复的先留出位置。
      const waiting=[]
      let sent=0
      for(const id of others){
        const a=s.actors[id],p=a?.intention
        if(!p)continue
        age(p,s.now)
        if(!tick)continue
        if(p.offered!=null&&E.day(p.offered)===E.day(s.now))sent++
        if(p.phase!=='thinking'||s.now<p.after)continue
        if(p.queued)waiting.push(a)
        else pulseOne(s,a,p)
      }
      // 晚起的朋友也有机会。上午九点半后发第一份，下午四点后再留一个位置。
      const minute=s.now%DAY,limit=minute<570||minute>1260?0:minute<960?1:2
      if(!waiting.length||sent>=limit)return
      let room=2-all.reduce((n,id)=>n+Number(s.actors[id]?.intention?.phase==='offered'),0)
      if(room<=0)return
      waiting.sort((a,b)=>a.intention.previous-b.intention.previous||a.intention.since-b.intention.since)
      for(const a of waiting){
        pulseOne(s,a,a.intention)
        if(a.intention.phase==='offered'){
          sent++
          room--
          if(!room||sent>=limit)break
        }
      }
    }
    function manual(s,a){
      const p=a.intention
      if(p?.phase==='booked'||p?.phase==='offered')end(p,'changed',s.now)
    }
    function meet(s,a,place,result,paid){
      const p=a.intention
      if(p?.phase!=='booked'||p.place!==place)return
      if(result==='miss'){end(p,'miss',s.now);return}
      p.phase='met'
      p.leave=a.next
      a.planMemory={time:s.now,place,from:p.cause.at,result,paid,count:(a.planMemory?.count||0)+1}
    }
    function together(s,a){
      const b=s.player.busy
      return a.intention?.phase==='met'&&b?.kind==='attend'&&b.id===a.id&&b.until>s.now&&
        a.mode==='together'&&a.next===b.until&&s.player.room===E.presence.locate(s,a.id).room
    }
    function options(s,a,p){
      // 口味只影响本人推荐的顺序。两种可行地点都能手动选，确认后只记实际地点。
      // 即使后来擦除私信或导出普通档，已同意的行程仍能通过原约束回放。
      const valid=p.options.filter(place=>available(s,a,place,p.at))
      const first=E.conversation.prefer(a,valid)||role.prefer(a,valid)
      return first?[first,...valid.filter(place=>place!==first)]:valid
    }
    function view(s,id){
      if(!known(s,id))return
      const a=s.actors[id],p=a.intention
      if(!p||p.queued)return
      const offered=p.phase==='offered'
      const choices=offered?options(s,a,p):[]
      const pick=together(s,a)&&a.planMemory.pick==null
      return {id,phase:p.phase,at:p.at,from:p.cause.at,sky:p.sky,place:p.place,choices,pick,
        revised:p.revised,hasMemory:!!a.planMemory,fees:choices.map(place=>price(s,place)),
        ...role.describe(a,p,choices[0])}
    }
    function list(s){
      return all.filter(id=>known(s,id)&&s.actors[id].intention&&!s.actors[id].intention.queued).sort((l,r)=>{
        const a=s.actors[l].intention,b=s.actors[r].intention
        const rank=p=>({met:0,offered:1,booked:2,thinking:3}[p.phase]??4)
        return rank(a)-rank(b)||(a.at||a.cause.at)-(b.at||b.cause.at)
      })
    }
    function check(s,c){
      const {id,op,from,at}=c,p=s.actors[id]?.intention
      const extra=op==='accept'?['place']:op==='mark'?['pick']:[]
      if(!known(s,id)||!['accept','later','pass','mark'].includes(op)||
        Object.keys(c).some(k=>!['type','id','op','time','from','at',...extra].includes(k))||
        !p||!Number.isSafeInteger(from)||!Number.isSafeInteger(at)||from!==p.cause.at||at!==p.at)
        throw Error('这张邀请已变动，请重新打开。')
      const a=s.actors[id]
      if(op==='mark'){
        if(!together(s,a)||a.planMemory.pick!=null||![0,1].includes(c.pick))throw Error('只能在见面时一起留一笔。')
        return {op,from,at,pick:c.pick}
      }
      if(p.phase!=='offered'||s.now>at-30)throw Error('这份邀请已经结束了。')
      if(op==='later'&&p.revised)throw Error('这次已经换过时间了。')
      if(op==='accept'){
        if(!p.options.includes(c.place)||!available(s,a,c.place,at))throw Error('路程、预算或日程变了，重新看看这次邀请吧。')
        return {op,from,at,place:c.place}
      }
      return {op,from,at}
    }
    function apply(s,a,c){
      const p=a.intention
      if(c.op==='pass'){end(p,'declined',s.now);return '已婉拒，不影响关系'}
      if(c.op==='later'){
        p.phase='thinking'
        p.revised=true
        p.notBefore=p.at
        p.after=s.now
        delete p.options
        delete p.at
        delete p.sky
        pulseOne(s,a,p)
        return p.phase==='offered'?'她换了个时间':'她会再看看日程'
      }
      if(c.op==='mark'){
        a.planMemory.pick=c.pick
        a.planMemory.marked=s.now
        if(R.extra(a.id))a.lifeGoal={at:s.now,kind:'mark',path:c.pick,reason:'sample'}
        return role.keepsake(a)
      }
      const result=book(s,a,c.place,c.at,true)
      p.place=c.place
      p.phase='booked'
      p.booked=s.now
      delete p.options
      return result
    }
    function pulseOne(s,a,p){
      const blocked=obstacle(s,a)
      if(!blocked&&consider(s,a,p))return
      p.hold=blocked||'calendar'
      p.after=s.now+15
    }
    const topic=(s,id,text)=>known(s,id)&&typeof text==='string'&&text.length<=48&&privateQuestion.test(text.trim())
    function reply(s,a){
      if(a.planMemory){
        const p=a.intention
        const recent=!p?.queued&&p?.cause.at!==a.planMemory.from&&['elapsed','cancel','miss','declined','expired','changed'].includes(p?.phase)
        return (recent?'最近那次没约成。再上一次是':'')+role.recall(a)
      }
      return a.intention?.phase==='booked'?'约好了，还没见上呢。':'还没有一次是我约你、咱们又真的见上了的。'
    }
    function message(s,a,text,role){
      E.message(a,s.now,text,role)
      const m=a.messages.at(-1)
      m.planTalk=true
      if(s.player.busy?.kind==='potluck'&&s.player.busy.id===a.id)m.table=true
    }
    function answer(s,a){message(s,a,reply(s,a),'assistant')}
    function ask(s,a,text){
      message(s,a,text,'user')
      if(a.mode==='sleep'){a.inbox=[{planTalk:true}];return '她睡了，醒来再回复'}
      answer(s,a)
      return ''
    }
    return {remember,pulse,manual,meet,view,list,check,apply,topic,reply,answer,ask,recall:role.recall}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayPlans=create
})(globalThis)
