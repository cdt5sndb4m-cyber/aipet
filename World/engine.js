// 海湾生活内核。只接收游戏分钟和玩家指令，不读取设备时间、网络、界面或文件。
(function (root) {
  'use strict'
  const node = typeof module === 'object'
  const catalog = node ? require('./catalog.js') : root.BayCatalog
  const {shops,places}=catalog
  const city=node?require('./city.js'):root.BayCity
  const DAY = 1440, INF = Number.MAX_SAFE_INTEGER
  const day = t => Math.floor(t / DAY)
  const clock = t => String(Math.floor(t % DAY / 60)).padStart(2,'0') + ':' + String(t % 60).padStart(2,'0')
  const stamp = t => '第' + (day(t)+1) + '天 ' + clock(t)
  const own = (object,key) => Object.prototype.hasOwnProperty.call(object,key)
  const bounded = (v,lo,hi) => Math.min(hi,Math.max(lo,v))
  const pair = (a,b) => [a,b].sort().join('/')
  function roll(s, label, n) {
    let x = s.seed
    for (const ch of label) x = Math.imul(x ^ ch.charCodeAt(0), 16777619)
    x ^= x >>> 16
    x = Math.imul(x, 0x45d9f3b)
    return ((x ^ (x >>> 16)) >>> 0) % n
  }
  function weather(s,t=s.now) {
    // 按游戏日生成，凌晨五点换天气。读档或跨端重放不改写历史天气。
    return ['晴','多云','晴','雨','多云','雨'][roll(s,'sky'+day(t-300),6)]
  }
  function open(place,t) {
    const p = places[place]
    return p && !p.private && (p.open == null || t%DAY >= p.open && t%DAY < p.close)
  }
  function log(s,kind,who,text,extra={}) {
    const event = { id: ++s.serial, time:s.now, kind, who, text, ...extra }
    s.events.push(event)
    if (s.events.length>320) s.events.shift()
    for (const id of who) {
      const a = s.actors[id]
      a.memory.push(event)
      if (a.memory.length>24) a.memory.shift()
      if(a.project) {
        a.journal.push(event)
        while(a.journal.length>160 || day(a.journal[0].time)<day(s.now)-6) a.journal.shift()
      }
    }
    if(kind==='meet'||kind==='play'||kind==='talk'||kind==='review')api.friendship.remember(s,event)
    if(s.clubs?.active&&['play','review','meet','stroll'].includes(kind))api.clubs.observe(s,event)
    if(kind==='review')api.friendLife.encounter(s,who,kind,event.place,event.id)
    if(s.reputation?.active&&['review','peerCancel','sale','meet','joint','club'].includes(kind))api.reputation.event(s,event)
    if(kind==='review')api.feelings.review(s,event)
    if(s.chatter?.active&&(kind==='gather'||kind==='play'||kind==='review'||kind==='pay'))api.chatter.remember(s,event)
    if(s.moods&&(kind==='pay'||kind==='workpiece'))api.moods.event(s,event)
    if(kind==='bakeNote'||kind==='breadInk'||kind==='potluck')api.cafeMemory.remember(s,event)
    if(kind==='pay'||kind==='skill'||kind==='kept'||kind==='lesson'||kind==='potluck'||kind==='meet'||kind==='review')
      api.residents.remember(s,event)
    if(kind==='bakeNote'||kind==='breadInk'||kind==='potluck'||kind==='post'||kind==='cancel'||kind==='elapsed'||
      kind==='pay'||kind==='skill')
      api.plans?.remember(s,event)
    return event
  }
  // 同一分钟里可以连续收发，也可能挤掉最早的一条。序号在回放时重建，
  // 不写进居民资料、会话正文、对话服务请求或存档。
  const delivery=new WeakMap()
  let messageOrder=0
  function messageCursor(a){
    return delivery.has(a)?{...delivery.get(a)}:{incoming:a.messages.filter(m=>m.role==='assistant').length,order:0}
  }
  function message(a,t,text,role='assistant') {
    const incoming=messageCursor(a).incoming+Number(role==='assistant')
    delivery.set(a,{incoming,order:++messageOrder})
    a.messages.push({time:t,role,text})
    if (a.messages.length>60) a.messages.shift()
  }
  function needs(s,a) {
    const awake = s.now - a.woke
    return {
      hunger: bounded(Math.floor((s.now-a.ate)/4.5),0,100),
      energy: a.mode==='sleep' ? bounded(Math.floor(100-(a.next-s.now)/6),5,100)
        : bounded(100 - Math.floor(awake/11) - a.effort,0,100)
    }
  }
  function set(a,mode,place,next,reason) {
    a.mode=mode; a.place=place; a.next=next; a.reason=reason
    a.travel=null
  }
  function minutes(s,from,to,a) {
    if (from===to) return 0
    if(a && s.now>=s.cityAt) return city.duration(city.trip(s,a,from,to),weather(s)==='雨')
    return weather(s)==='雨' ? 24 : 12
  }
  const activityMinutes={practice:55,visit:35,meal:22,cook:15,folio:8,cinema:3}
  const duration=(a,task)=>task==='practice' && a.learned ? 40 : activityMinutes[task]
  function freeAt(s,a) {
    // 等人和同行都要占用时段，结束后的下一分钟才能重新安排。
    if(a.outing)return a.outing.end+1
    if (a.mode==='rest') return s.now
    if (a.travel?.task==='work') return a.finish
    return a.next+(duration(a,a.travel?.task) || 0)
  }
  function walk(s,a,dest,task,arrive) {
    const from=a.place
    const duration=minutes(s,from,dest,a)
    if (!duration) return enter(s,a,task)
    set(a,'walk',from,arrive ?? s.now+duration,'去'+places[dest].name)
    a.travel={ from, dest, since:s.now, task }
  }
  function location(s,id) {
    const a=s.actors[id]
    if (s.now>=s.cityAt) {
      if (a.travel) return (city.position(s,a).street||'电梯间')+' · 前往'+places[a.travel.dest].name+'，预计 '+clock(a.next)+' 到'
      const room=city.roomFor(s,id,a.place)
      return places[a.place].name+' · '+city.sites[room.site].address+' · '+a.reason
    }
    if (a.travel) return '去'+places[a.travel.dest].name+'的路上，预计 '+clock(a.next)+' 到'
    return places[a.place].name+' · '+a.reason
  }
  function wake(s,a) {
    const p=s.roster[a.id]
    a.day=day(s.now)
    a.woke=s.now; a.ate=s.now-150; a.effort=0
    a.worked=false; a.practiced=false; a.nightTried=false; a.portions=0
    a.finish=a.day*DAY+p.end+(roll(s,'delay'+a.id+a.day,5)===0 ? 45:0)
    a.salary=8+Math.min(4,Math.floor(a.skill/3))
    a.met=[]
    week.begin(s,a)
    if (a.follow) {
      const f=a.follow
      if (f.kind==='shared') {
        message(a,s.now, a.id==='kimi'?'昨天那会儿挺安静的。今天也一起坐坐吗？':'昨天见到你挺开心的。今天还有空吗？')
      } else if (f.kind==='gave') {
        a.portions=2
        message(a,s.now,'今天多做了一份。够我们两个吃。')
      } else if (f.kind==='miss') {
        message(a,s.now,'我先忙自己的。下回你出门了再叫我吧。')
      } else if (f.kind==='empty') {
        message(a,s.now,'下次去之前，我想先问问店里还有没有。')
      }
      a.follow=null
    }
    set(a,'free','home',s.now+1,'刚起床')
    if(a.handwork)api.handwork.wake(s,a)
    if (s.now>=s.cityAt) for (const id of s.ids) {
      const other=s.actors[id]
      if(other.favor?.id===a.id && ['rest','free'].includes(other.mode)) offerHelp(s,other)
    }
    if (a.inbox.length) {
      const q=a.inbox.at(-1)
      a.inbox=[]
      if(typeof q==='string')message(a,s.now,reply(s,a,q))
      else if(q.localTalk)api.conversation.deliver(s,a,q.localTalk)
      else if(q.planTalk)api.plans.answer(s,a)
      else if(q.resident)api.residents.deliver(s,a,q.resident)
      else api.cafeMemory.deliver(s,a,q)
    }
    choose(s,a)
  }
  function duty(s,a) { return a.day*DAY+s.roster[a.id].start }
  function bedtime(s,a) { return a.day*DAY+s.roster[a.id].sleep }
  function nextWake(s,id,t) {
    const next=day(t)*DAY+s.roster[id].wake
    return next>t ? next : next+DAY
  }
  function supply(s,id,count) {
    const shop=s.stores[id]
    if(s.floor?.supply)return
    if(s.floor){
      const site=city.venues[id],units=Math.min(count,12-shop.stock-api.daily.pending(s,site))
      if(units>0)api.daily.receive(s,site,units)
      return
    }
    const received=Math.max(0,Math.min(count, 12-shop.stock))
    shop.stock+=received; shop.received+=received
    if (received) log(s,'delivery',[],places[id].name+'补了 '+received+' 份'+places[id].item,{place:id,units:received})
  }
  const menu=(s,k)=>s.floor?.supply?{...places[k],...api.daily.offer(s,city.venues[k])}:places[k]
  function buy(s,a,recipient) {
    const shop=s.stores[a.place], item=menu(s,a.place)
    const clerk=city.onDuty(city.venues[a.place],s.now)
    if (s.now>=s.cityAt && !clerk) return false
    if (!shop || !open(a.place,s.now) || a.cash<item.price || shop.stock<1) return false
    const host=s.giving?.active&&recipient===a.id&&a.dining&&api.kindness.host(s,a,item.price)
    shop.stock--; shop.sold++; shop.sales+=item.price; shop.today+=item.price
    if(item.taste){
      api.bread.sale(s,a.id)
      if(a.dining&&recipient===a.id)a.dining.taste=item.taste
    }
    if(s.floor)api.daily.low(s,city.venues[a.place])
    if(s.floor?.supply)s.floor.fund+=item.price
    const buyer=host||a
    buyer.cash-=item.price
    if (recipient!=='player') s.actors[recipient].ate=s.now
    const dest=recipient==='player'?'给你带了一份':recipient===a.id?'买了一份':'给'+s.roster[recipient].name+'带了一份'
    const sale=log(s,'sale',host?[host.id,a.id]:recipient==='player'||recipient===a.id?[a.id]:[a.id,recipient],
      s.roster[buyer.id].name+'在'+item.name+(host?'请'+s.roster[a.id].name+'吃':dest)+item.item,{place:a.place, paid:item.price, recipient,...(s.now>=s.cityAt?{clerk:clerk.id}:{})})
    if(!host&&recipient!=='player'&&recipient!==a.id)api.memoir.take(s,a.id,recipient,'meal',sale.id,a.place,item.item)
    if(host)api.kindness.treat(s,host,a,sale,item.item)
    return true
  }
  // 先共同在场，再按实际互动更新关系。不是每位路人都成为好友。
  function encounter(s,a) {
    if (a.place==='home') return
    const present=s.ids.map(id=>s.actors[id]).filter(b=>b!==a && b.place===a.place &&
      !b.outing&&!['walk','sleep','work'].includes(b.mode) && b.next>s.now && !a.met.includes(b.id))
    present.sort((b,c)=>(s.bonds[pair(a.id,c.id)]||0)-(s.bonds[pair(a.id,b.id)]||0))
    const b=api.friendLife.choose(s,a,present)
    if (!b) return
    const key=pair(a.id,b.id), bond=s.bonds[key]||0
    if (!bond && roll(s,'talk'+a.day+key+a.place,4)===0) return
    connect(s,a,b,undefined,present.length>1)
  }
  // Admission (chance encounter or player introduction) happens before
  // this point. Both routes share one interaction and one planner decision.
  function connect(s,a,b,invitation,selected=false){
    const key=pair(a.id,b.id),bond=s.bonds[key]||0
    const names=s.roster[a.id].name+'和'+s.roster[b.id].name
    const line=invitation?'你在'+places[a.place].name+'介绍'+names+'认识':names+'在'+places[a.place].name+'聊了一会儿'
    const record=log(s,'meet',[a.id,b.id],line,{place:a.place,...invitation})
    if(selected&&api.network.enabled(s))api.network.greeted(s,a.id,b.id,record)
    api.friendLife.encounter(s,record.who,'meet',record.place,record.id,selected)
    s.bonds[key]=Math.min(100,bond+1)
    a.met.push(b.id); b.met.push(a.id)
    const heard=s.timeline&&api.feelings.exchange(s,a,b,record)
    const chat=!heard&&s.timeline&&api.social.exchange(s,a,b,record)
    const plan=!heard&&!api.feelings.holds(s,a,b)&&week.planVisit(s,a,b,record,bond)
    if(chat&&plan)api.social.arrange(chat,plan)
    if(s.giving?.active&&!invitation)api.kindness.meet(s,a,b,record)
    if (bond>=2 && b.missedFood && !a.favor) {
      a.favor={id:b.id,after:a.day+1,source:record.id}
    }
    if (bond>=2 && a.missedFood && !b.favor) {
      b.favor={id:a.id,after:b.day+1,source:record.id}
    }
  }
  function enter(s,a,task) {
    const p=s.roster[a.id]
    a.missedFood=false
    if (task==='work') {
      set(a,'work',p.work,a.finish,p.job)
      if(s.arrivals)api.daily.shifts.start(s,a)
      return
    }
    if (task==='home') {
      if(s.now>=s.cityAt)offerHelp(s,a)
      return choose(s,a)
    }
    if (task==='network')return api.network.arrive(s,a)
    if (task==='club')return api.clubs.arrive(s,a)
    if (task==='influence')return api.influence.arrive(s,a)
    if (task==='gather')return api.buddies.arrive(s,a)
    if (task==='stroll')return api.checkIns.arrive(s,a)
    if (task==='outing')return api.outings.arrive(s,a)
    if (task==='shop')return api.dressing.arrive(s,a)
    if (task==='folio'||task==='cinema')return api.film.arrive(s,a,task)
    if (task==='peer') return a.visit ? week.arrive(s,a) : choose(s,a)
    if (task==='cook') {
      set(a,'cook','home',s.now+activityMinutes.cook,'在厨房做饭')
      return
    }
    if (task==='appointment') {
      if (!a.date) return choose(s,a)
      set(a,'wait',a.place,a.date.at+15,'在等你')
      log(s,'wait',[a.id],p.name+'到了'+places[a.place].name+'，会等到 '+clock(a.next))
      message(a,s.now,'我到了，在'+places[a.place].name+'。')
      encounter(s,a)
      return
    }
    if (task==='meal') {
      if(s.floor){
        const site=city.venues[a.place],friend=api.daily.companion(s,a,site,s.now)
        const seat=api.daily.free(s,site,friend?.id)
        if(seat<0){
          if(a.mode==='queue')return walk(s,a,'home','cook')
          return set(a,'queue',a.place,s.now+2,'在门口等空位')
        }
        a.dining={id:a.id,site,seat,sat:s.now}
      }
      const dish=menu(s,a.place).item,before=a.ate,ok=buy(s,a,a.id)
      if(!ok)delete a.dining
      else if(a.dining)api.daily.book(s,a.dining,s.now+activityMinutes.meal,true,dish)
      if(a.dining?.served)a.ate=before
      set(a,ok?'eat':'empty',a.place,s.now+(ok?activityMinutes.meal:5),a.dining?.served?'正在等餐':ok?'在吃'+dish:'没买到，准备回家')
      a.missedFood=!ok
      if (!ok) log(s,'empty',[a.id],p.name+'没买到'+dish+'，打算回家做饭')
      encounter(s,a)
      return
    }
    const practicing=task==='practice'
    set(a,practicing?'practice':'rest',a.place,s.now+duration(a,task),practicing?p.goal:'歇一会儿')
    if (task==='visit' || practicing) encounter(s,a)
    if (task==='visit' && s.now>=s.cityAt)offerHelp(s,a)
  }
  // A cross-district walk can use every minute before an appointment.
  // Dispatch it now. The next event must always be in the future, even
  // when replaying a save made in the minute the invitation was accepted.
  function scheduleDate(s,a){
    if(a.mode!=='rest')return
    const leave=a.date.at-minutes(s,a.place,a.date.place,a)
    if(leave<=s.now&&!a.date.needsConfirmation)return choose(s,a)
    a.next=Math.min(a.next,Math.max(leave,s.now+1))
  }
  function choose(s,a) {
    const t=s.now, p=s.roster[a.id], base=a.day*DAY
    const {hunger,energy}=needs(s,a)
    // 跨区住宅不能沿用老城的短途预算，往返太远时把空闲时间留在家里。
    const distant=p.home&&(p.custom||catalog.sisters.some(r=>r.id===a.id))&&city.sites[city.doors[p.home].site].zone!==0
    const travel=distant?minutes(s,'home','store',a):minutes(s,'home','store')
    const start=duty(s,a)
    const leaveForWork=start-minutes(s,a.place,p.work,a)
    const leaveForDate=a.date ? a.date.at-minutes(s,a.place,a.date.place,a) : INF
    const leaveForVisit=a.visit ? a.visit.at-minutes(s,a.place,a.visit.place,a) : INF
    if (t>=leaveForVisit) {
      if(t+minutes(s,a.place,a.visit.place,a)>=a.visit.at+10) {
        week.cancelVisit(s,a)
        return choose(s,a)
      }
      return walk(s,a,a.visit.place,'peer')
    }
    if (a.date && t>=leaveForDate) {
      const arrival=t+minutes(s,a.place,a.date.place,a)
      if (arrival>=a.date.at+15 || a.date.needsConfirmation) {
        message(a,t,a.date.needsConfirmation?'这次先不出门了，有空再约。':'我这里耽误了，赶不上了。我们另约吧。')
        log(s,'cancel',[a.id],p.name+(a.date.needsConfirmation?'没收到出发确认':'来不及赶到约定地点'))
        a.date=null
        return choose(s,a)
      }
      if (arrival>a.date.at) message(a,t,'我晚了一点，预计 '+clock(arrival)+' 到。')
      return walk(s,a,a.date.place,'appointment',arrival)
    }
    if (!a.worked && t>=leaveForWork && t<a.finish){
      const arrival=t+minutes(s,a.place,p.work,a)
      if(!distant||arrival<a.finish)
        return walk(s,a,p.work,'work',distant?Math.max(start,arrival):start>t?start:undefined)
      log(s,'miss',[a.id],p.name+'到岗时已经下班，今天没能出勤')
      a.worked=true
    }
    if (t>=bedtime(s,a) || (energy<10 && a.worked && t>=bedtime(s,a)-50 && leaveForDate>bedtime(s,a))) {
      if (a.place!=='home') return walk(s,a,'home','home')
      if(a.goal?.current)api.goals.close(s,a)
      set(a,'sleep','home',nextWake(s,a.id,t),'睡着了')
      return
    }
    if(distant&&t>=a.finish)a.worked=true
    const deadline=Math.min(!a.worked?leaveForWork:INF, leaveForDate, leaveForVisit, bedtime(s,a))
    const room=deadline-t
    // 给玩家留饭是一段有结束时间的实际活动，工作和其他约定仍然优先。
    if (a.portions===2 && a.place==='home' && t<a.woke+105) {
      set(a,'holding','home',Math.min(deadline,a.woke+105),'在厨房给你留了饭')
      return
    }
    const night=p.sleep>DAY+60 && t>=base+1390 && t<base+1430
    if(distant&&a.place==='home'&&hunger>=68&&room>=activityMinutes.cook&&room<travel*2+activityMinutes.meal)
      return enter(s,a,'cook')
    if (room>=travel*2+activityMinutes.meal && (hunger>=68 || (night && !a.nightTried && hunger>=32))) {
      if (night) a.nightTried=true
      const choices=shops.filter(k=>open(k,t+minutes(s,a.place,k,a)) && a.cash>=menu(s,k).price&&(!s.floor?.supply||s.stores[k].stock>0))
      const score=k=>{
        const peer=s.floor&&s.stores[k].stock&&api.daily.companion(s,a,city.venues[k],t+minutes(s,a.place,k,a))
        return (k===(night?'store':p.food)?6:0)+(k===a.place?3:0)-menu(s,k).price/3+
          (peer?8+api.buddies.mealWeight(s,a.id,peer.id):0)
      }
      choices.sort((b,c)=>score(c)-score(b))
      if (!choices.length || (weather(s)==='雨' && a.place==='home' && p.id!=='glm') ||
          (t>=base+1425 && p.sleep>DAY+60) || energy<18)
        return walk(s,a,'home','cook')
      if(!api.career.meal(s,a,choices,k=>menu(s,k).price,room)&&s.moods)
        api.moods.meal(s,a,choices,k=>menu(s,k).price,room)
      return walk(s,a,choices[0],'meal')
    }
    if (energy>=24&&hunger<61&&api.dressing.shopping(s,a,room))return walk(s,a,'boutique','shop')
    // 只在本来就要选择下一项活动的时刻安排。吃饭、工作和已有约定优先。
    const aim=a.goal?.enabled&&!a.practiced&&api.goals.choose(s,a,duration(a,'practice'))
    if(aim?.place)return walk(s,a,aim.place,'practice')
    if(aim?.wait)return set(a,'rest',a.place,Math.min(t+35,deadline,aim.wait),aim.line)
    if (!aim && room>=travel*2+duration(a,'practice') && !a.practiced && energy>=30) {
      const hobby=week.planPractice(s,a)
      const indoors=['cafe','books','canteen','home'].includes(hobby)
      const where=(!indoors && weather(s)==='雨') || t>=base+1320 ||
        (a.project && !open(hobby,t+minutes(s,a.place,hobby,a))) ? 'home' : hobby
      return walk(s,a,where,'practice')
    }
    if(s.moods&&api.moods.leisure(s,a,room,walk))return
    if(s.player.shortFilm){
      const visit=api.film.trip(s,a,room,energy,hunger)
      if(visit)return walk(s,a,'bookshop',visit)
    }
    if (a.place!=='home' && (room>=travel*2||distant&&a.worked&&!a.date&&!a.visit)) return walk(s,a,'home','home')
    if (room>travel*2+activityMinutes.visit && energy>32 && t<base+1290 && weather(s)!=='雨' &&
        roll(s,'walk'+a.id+Math.floor(t/60),4)===0)
      return walk(s,a,roll(s,'spot'+a.id+Math.floor(t/60),2)?'plaza':'pier','visit')
    // 低优先级的空闲时段遇到硬约束随时让路。
    const snack=(!a.nightTried && p.sleep>DAY+60 && t<base+1390) ? base+1390:INF
    set(a,'rest',a.place,Math.min(t+35,deadline,snack),energy<30?'安静休息':a.date && room<40?'准备赴约':'自由时间')
  }
  function finish(s,a) {
    const p=s.roster[a.id], t=s.now
    if(a.mode==='queue')return enter(s,a,'meal')
    if(a.travel?.task==='doorbell'||a.mode==='ring'||a.mode==='signWall')return api.doorstep.tick(s,a)
    if(s.buddies?.active&&a.mode==='eat'&&a.dining)api.buddies.table(s,a)
    delete a.dining
    if (a.mode==='sleep') return wake(s,a)
    if (a.mode==='walk') {
      const {dest, task}=a.travel
      a.effort+=2; a.place=dest; a.travel=null
      return enter(s,a,task)
    }
    if (a.mode==='shop')api.dressing.finish(s,a)
    if(a.mode==='folio'||a.mode==='cinema')api.film.leave(s,a)
    if (a.mode==='peerWait') week.cancelVisit(s,a)
    else if (a.mode==='review') {
      week.finishReview(s,a)
      if(a.goal?.enabled&&a.project?.done)api.goals.close(s,a,true)
    }
    else if (a.mode==='work') {
      const {paid,dues}=api.daily.pay(s,a.cash,a.salary+api.career.bonus(s,a))
      api.career.wage(s,a,paid,dues)
      a.worked=true; a.cash+=paid-dues; a.earned+=paid; a.effort+=12
      log(s,'pay',[a.id],p.name+'完成了「'+p.job+'」，收到 '+paid+' 金币'+(dues?'，分摊食宿 '+dues+' 枚':''),{amount:paid})
    } else if (a.mode==='coach') {
      a.guided=true; a.effort+=4
      log(s,'lesson',[a.id],p.name+'和你一起'+p.lesson)
      message(a,t,'下次我自己试试看。')
    } else if (a.mode==='practice') {
      a.practiced=true; a.skill++; a.effort+=4
      log(s,'skill',[a.id],p.name+'完成了第 '+a.skill+' 次「'+p.goal+'」')
      week.progress(s,a)
      if(a.goal?.current)api.goals.finish(s,a)
      api.whispers.practice(s,a)
      // 卡片只取相识后亲历的一次练习。备忘、聊天和模型回复都不能触发投递。
      if(s.correspondents&&s.actors.yuanbao&&s.actors.wenxin&&!a.postcard&&catalog.star(p)&&api.presence.known(s,a.id)){
        a.postcard={written:t,place:a.place,practice:a.skill}
      }
      if (a.guided && !a.learned) {
        a.learned=true
        log(s,'learned',[a.id],p.name+'独立用上了和你练过的方法，以后每次练习能省下 15 分钟')
        message(a,t,p.followup)
      }
    } else if (a.mode==='holding') {
      a.portions=0
      a.ate=t
    } else if (a.mode==='empty'||(a.mode==='together'&&a.missedFood)) return walk(s,a,'home','cook')
    else if (a.mode==='cook') {
      a.ate=t
      log(s,'cook',[a.id],p.name+'回家给自己做了顿饭')
    } else if (a.mode==='wait') {
      // 没打开游戏只结束等待，不能替玩家决定失约。
      a.date=null
      message(a,t,'我先走了，改天见。')
      log(s,'elapsed',[a.id],p.name+'结束了等待')
    } else if (a.mode==='rest') a.effort=Math.max(0,a.effort-4)
    offerHelp(s,a)
    choose(s,a)
  }
  function offerHelp(s,a) {
    const p=s.roster[a.id]
    if (a.favor && a.day>=a.favor.after) {
      const b=s.actors[a.favor.id]
      if (b.mode!=='sleep') {
        log(s,'offer',[a.id,b.id],p.name+'还记得上回没买到饭的事，问'+s.roster[b.id].name+'今天要不要带一份',{source:a.favor.source})
        if (shops.includes(a.place) && needs(s,b).hunger>=48 && s.stores[a.place].stock && a.cash>=places[a.place].price &&
            b.place===a.place && b.mode!=='walk') buy(s,a,b.id)
        a.favor=null
      }
    }
  }
  function advance(s,until) {
    if (!Number.isSafeInteger(until) || until<s.now || until>DAY*3650) throw Error('目标时间超出范围')
    // 晚间邀约会带来新乘客。即使一次离线数小时，也先更新在途人的预计到达时间。
    if(s.player.trip?.run){
      const g=s.groceries,B=groceries.transit,p=s.player.trip
      const event=B.midnight(p.since)+B.decision
      if(s.now<event&&until>=event&&p.until>event){
        groceries.advance(g,event,t=>weather(s,t)==='雨',t=>weather(s,t))
        s.player.trip=B.resolve(g,B.plan(p.from,p.to,p.since,g.transit.rain),g.transit.tickets.at(-1))
      }
    }
    let crossing=api.lantern.next(s)
    for (;;) {
      const tick=Math.min(crossing,s.outings?.next??INF,s.floor?.events[0]?.at??INF,s.delivery,s.player.trip?.until??INF,s.player.busy?.until??INF,...s.ids.map(id=>s.actors[id].next))
      if (tick>until) break
      if (tick<=s.now) throw Error('日程未向前推进')
      s.now=tick
      if(s.floor)api.daily.settle(s)
      const arriving=s.player.trip?.until===tick
      api.presence.settle(s)
      if(s.network?.trip?.end===tick)api.network.finish(s)
      if(s.clubs?.trip?.end===tick)api.clubs.finish(s)
      if(s.influence?.trip?.end===tick)api.influence.finish(s)
      if(s.buddies?.trip?.end===tick)api.buddies.finish(s)
      if(s.checkIns?.trip?.end===tick)api.checkIns.finish(s)
      if(s.outings?.trip&&s.outings.next===tick)api.outings.finish(s)
      if (tick===s.delivery) {
        if (tick%DAY===300) {
          for (const k of shops) {
            s.stores[k].today=0
            supply(s,k,places[k].supply)
          }
          s.delivery+=1070
        } else {
          supply(s,'store',2)
          s.delivery=day(tick)*DAY+DAY+300
        }
      }
      // encounter 只匹配尚未到期的人，避免把相邻的两次访问当作见面。
      for (const id of s.ids) if(s.actors[id].next===tick){
        finish(s,s.actors[id])
        if(id==='doubao'&&s.player.shortFilm)api.film.consider(s)
        if(!arriving&&s.player.room&&s.player.contacts[id])api.encounters?.remember(s,id)
      }
      if(s.outings?.next===tick)api.outings.schedule(s)
      if(s.checkIns)api.checkIns.pulse(s)
      if(s.buddies?.active)api.buddies.pulse(s)
      if(s.chatter?.active)api.chatter.pulse(s)
      if(s.influence?.active)api.influence.pulse(s)
      if(s.clubs?.active&&!s.network?.trip)api.clubs.pulse(s)
      if(s.network?.active)api.network.pulse(s)
      if(tick===crossing){
        api.lantern.pass(s)
        crossing=api.lantern.next(s)
      }
      if(arriving)api.encounters?.notice(s)
      api.plans?.pulse(s,true)
    }
    if(s.groceries)groceries.advance(s.groceries,until,t=>weather(s,t)==='雨',t=>weather(s,t))
    s.now=until
    api.plans?.pulse(s,false)
    return s
  }
  function actor(id,init) {
    return {id,cash:8,earned:0,skill:0,guided:false,learned:false,ate:240,woke:240,effort:0,memory:[],messages:[],
      journal:[],visit:null,date:null,met:[],favor:null,follow:null,note:'',inbox:[],caution:false,kept:0,portions:0,missedFood:false,...init}
  }
  function moveIn(s,profile) {
    const id=profile.id,p=s.roster[id]=profile
    s.ids.push(id)
    if(s.tailoring)api.dressing.moveIn(s,id)
    const a=s.actors[id]=actor(id,{template:profile.template,ate:s.now-90,woke:s.now})
    if(s.floor?.supply){a.cash=Math.min(a.cash,s.floor.fund);s.floor.fund-=a.cash}
    const t=s.now%DAY
    if(t<p.wake || t>=p.sleep) set(a,'sleep','home',nextWake(s,id,s.now),'搬家后歇下了')
    else {
      a.day=day(s.now);a.finish=a.day*DAY+p.end;a.salary=8
      a.worked=t+24>p.start;a.practiced=false;a.nightTried=false
      week.begin(s,a)
      set(a,'rest','home',s.now+1,'刚搬进来，收拾行李')
    }
    log(s,'move',[id],p.name+'入住了'+city.address(city.doors[p.home]))
    if(p.custom)message(a,s.now,'你好，我是'+p.name+'。刚搬到'+city.sites[city.doors[p.home].site].address+'，以后多关照。')
  }
  function availableName(base,taken){
    let name=base
    for(let n=2;taken.has(name);n++)name=base+'·'+n
    return name
  }
  function placements(s,batch){
    const taken=new Set([s.player.name,...s.ids.map(id=>s.roster[id].name)])
    const planned=[]
    const vacant=k=>!city.occupied(s,k)&&!planned.some(r=>r.home===k)
    for(const p of batch){
      const name=availableName(p.name,taken)
      // 不占用其他新邻居的原定门牌。同楼已满，优先在原街区另找近处。
      const room=city.doors[p.home]
      const home=city.vacancies.includes(p.home)&&vacant(p.home)?p.home:
        city.vacancies.find(k=>city.doors[k].site===room.site&&vacant(k))||
        city.vacancies.find(k=>!batch.some(r=>r.home===k)&&vacant(k))
      if(!home)continue
      taken.add(name)
      planned.push({...p,home,name,...(p.intro?{intro:p.intro.replaceAll(p.name,name)}:{})})
    }
    return planned
  }
  function canWelcomeSisters(s){
    return !!(s.timeline&&s.tailoring&&s.player.look&&!s.sisters&&!catalog.sisters.some(p=>s.actors[p.id])&&
      placements(s,catalog.sisters).length===catalog.sisters.length)
  }
  function welcome(s,group='arrivals'){
    const family=group==='sisters'
    if(family){
      if(s.sisters||catalog.sisters.some(p=>s.actors[p.id]))throw Error('两位妹妹已经搬来了。')
      if(!s.timeline||!s.tailoring||!s.player.look)throw Error('请先创建你的角色，再接她们来住。')
    }else if(s[group]||!['arrivals','correspondents'].includes(group))return
    const batch=catalog[group],planned=placements(s,batch)
    // 先核齐两把钥匙，任一人无房时，住户、衣柜和公共账目都不变。
    if(family&&planned.length!==batch.length)throw Error('需要两间空房，才能接两位妹妹一起入住。')
    for(const p of planned)moveIn(s,p)
    s[group]={start:s.now,count:s.commands.length}
    if(family){
      const [second,youngest]=planned
      for(const [a,b] of [['qwen',second.id],['qwen',youngest.id],[second.id,youngest.id]])s.bonds[pair(a,b)]=5
      return second.name+'和'+youngest.name+'搬来了。见到她们，记得打个招呼。'
    }
  }
  function create(seed=77,weekStart=0,cityAt=0,startAt=1300,savedNames) {
    if (!Number.isInteger(seed) || seed<1 || seed>0x7fffffff) throw Error('世界种子无效')
    if (!Number.isSafeInteger(weekStart) || weekStart<0 || weekStart>3651) throw Error('周计划时间无效')
    const s={seed,weekStart,cityAt,ids:[...catalog.ids],roster:{...catalog.roster},player:api.presence.player(),migration:null,now:Math.min(startAt,240),serial:0,events:[],delivery:300,actors:{},stores:{},bonds:{'glm/kimi':5},commands:[]}
    const dragon=s.roster.gpt
    if(savedNames?.has(dragon.name))
      s.roster.gpt={...dragon,name:availableName(dragon.name,savedNames)}
    for(const k of shops) s.stores[k]={stock:0,received:0,sold:0,sales:0,today:0}
    for(const id of s.ids) {
      const a=s.actors[id]=actor(id)
      set(a,'sleep','home',s.roster[id].wake,'睡着了')
    }
    return advance(s,startAt)
  }
  const groceries=node?require('./groceries.js'):root.BayGroceries
  const api={groceries,create,city,moveIn,welcome,canWelcomeSisters,advance,needs,weather,clock,stamp,day,location,open,minutes,freeAt,scheduleDate,log,message,messageCursor,encounter,buy,set,pair,own,DAY}
  api.dressing=(node?require('./wardrobe.js'):root.createBayWardrobe)(api,roll)
  api.bread=(node?require('./bread-note.js'):root.createBreadNote)(api)
  api.cafeMemory=(node?require('./cafe-memory.js'):root.createBayCafeMemory)(api)
  api.reputation=(node?require('./reputation.js'):root.createBayReputation)(api)
  api.network=(node?require('./network.js'):root.createBayNetwork)(api,catalog,walk)
  api.clubs=(node?require('./clubs.js'):root.createBayClubs)(api,catalog,walk)
  api.influence=(node?require('./influence.js'):root.createBayInfluence)(api,catalog,walk)
  api.chatter=(node?require('./chatter.js'):root.createBayChatter)(api,catalog)
  api.memoir=(node?require('./memoir.js'):root.createBayMemoir)(api,catalog)
  api.buddies=(node?require('./buddies.js'):root.createBayBuddies)(api,catalog,walk)
  api.daily=(node?require('./daily.js'):root.createBayDaily)({...api,roll,places,off:(s,id,d)=>week.isOff(s,id,d)})
  api.circle=(node?require('./circle.js'):root.createBayCircle)(api,catalog,roll)
  api.social=(node?require('./social.js'):root.createBaySocial)({...api,roll},catalog)
  api.presence=(node?require('./presence.js'):root.createBayPresence)(api)
  api.residents=(node?require('./residents.js'):root.createBayResidents)(api,catalog,roll)
  api.groups=(node?require('./groups.js'):root.createBayGroups)(api)
  api.outings=(node?require('./outings.js'):root.createBayOutings)(api,catalog,roll,walk)
  api.finder=(node?require('./viewfinder.js'):root.createBayViewfinder)(api)
  api.moments=(node?require('./moments.js'):root.createBayMoments)(api,roll,places)
  api.whispers=(node?require('./whispers.js'):root.createBayWhispers)(api,catalog)
  api.handwork=(node?require('./hands-on.js'):root.createBayHands)(api,catalog,roll)
  api.teaTrail=(node?require('./tea-trail.js'):root.createTeaTrail)(api)
  api.lantern=(node?require('./lantern.js'):root.createWindowLantern)(api)
  api.doorstep=(node?require('./doorstep.js'):root.createDoorstep)(api)
  api.sketches=(node?require('./sketches.js'):root.createBaySketches)(api)
  api.film=(node?require('./short-film.js'):root.createShortFilm)(api)
  api.friendLife=(node?require('./friend-life.js'):root.createBayFriendLife)(api,catalog)
  api.career=(node?require('./career.js'):root.createBayCareer)(api,catalog)
  api.kindness=(node?require('./kindness.js'):root.createBayKindness)(api,catalog)
  api.moods=(node?require('./moods.js'):root.createBayMoods)(api,catalog)
  api.checkIns=(node?require('./check-ins.js'):root.createBayCheckIns)(api,catalog,walk)
  api.feelings=(node?require('./feelings.js'):root.createBayFeelings)(api,catalog)
  const week=(node?require('./week.js'):root.createBayWeek)({...api,roll},catalog)
  api.week=week
  api.friendship=(node?require('./friendship.js'):root.createBayFriendship)(api,catalog,connect)
  // reply 在下一个模块注册，醒来时只处理确实留在该角色收件箱的消息。
  function reply(s,a,q) { return api.reply(s,a,q,true) }
  if (typeof module==='object') module.exports=api
  else root.BayWorld=api
})(globalThis)
