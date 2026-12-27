(function(root){
  'use strict'
  const node=typeof module==='object'
  const api=node?require('./engine.js'):root.BayWorld
  const {ids,roster,places,shops}=node?require('./catalog.js'):root.BayCatalog
  const {clock,day,stamp,location,needs,weather,advance,log,message,buy,set,DAY}=api
  const formats='aipet-bay'
  const redacted='（旧备忘已移除）'
  const safePlace=['store','cafe','pier','canteen','books']
  const privateTypes=['note','chat','answer']
  const slots=[480,735,1110,1290,1410]
  const lessonMinutes=25
  function lessonConflict(s,id) {
    const a=s.actors[id], p=roster[id], n=needs(s,a)
    if (a.guided) return '已经一起练过了，留点时间让她自己试。'
    if (a.mode!=='rest' || a.place!=='home') return '等她在家有空的时候再一起练。'
    if (n.hunger>=65) return '她有点饿，想先吃饭。'
    if (n.energy<30) return '她今天有点累，想先歇一会儿。'
    const end=s.now+lessonMinutes
    if(a.visit && end+api.minutes(s,'home',a.visit.place)>a.visit.at) return '她和'+roster[a.visit.id].name+'约好了看草稿，得准备出门了。'
    if (end>a.day*DAY+p.sleep || (!a.worked && end+api.minutes(s,'home',p.work)>a.day*DAY+p.start))
      return '她等会儿要上班或休息，时间不够了。'
    if (ids.some(k=>{
      const b=s.actors[k]
      return b.mode==='coach' || b.mode==='together' || b.date && b.date.at<end+api.minutes(s,'home',b.date.place)
    })) return '时间和已有安排冲突，等结束再试。'
    return ''
  }
  const same=(x,y)=>day(x)===day(y)
  function upcoming(s,minute) {
    const t=day(s.now)*DAY+minute
    return t>=s.now+30?t:t+DAY
  }
  function availability(s,id,place,at) {
    const p=roster[id], a=s.actors[id], t=at%DAY
    if (a.mode==='sleep') return '已经睡下了，醒来后再约吧。'
    if (t<p.wake+25 || t+40>=p.sleep) return '这个点我想休息。换个时间？'
    if (a.visit && Math.abs(a.visit.at-at)<70) return '我和'+roster[a.visit.id].name+'约好 '+clock(a.visit.at)+' 看草稿了，换个时间？'
    if (!api.week.isOff(s,id,day(at)) && t+42>p.start && t-25<(same(at,s.now)?a.finish%DAY:p.end+45)) return '那会儿得'+p.job+'，我走不开。'
    if (!api.open(place,at) || !api.open(place,at+15)) return places[place].name+'那时已经关门了。'
    if (place==='pier' && weather(s,at)==='雨') return '码头下雨，换到室内吧。'
    const dest=a.travel?.dest || a.place
    if (api.freeAt(s,a)+api.minutes(s,dest,place)>at) return '我现在还在忙，算上路程来不及。'
    return ''
  }
  function context(s,id) {
    const a=s.actors[id]
    return {speaker:roster[id].name, time:stamp(s.now), weather:weather(s), where:location(s,id),
      personalGoal:roster[id].goal, practice:a.skill, kept:a.kept,
      week:api.week.summary(s,a),
      lesson:a.guided?{method:roster[id].lesson,usedAlone:a.learned}:null,
      date:a.date ? {when:stamp(a.date.at),where:places[a.date.place].name,confirm:a.date.needsConfirmation}:null,
      note:a.note, experiences:a.memory.slice(-7).map(e=>stamp(e.time)+' '+e.text),
      recent:a.messages.slice(-10).map(({role,text})=>({role,text}))}
  }
  function reply(s,a,text) {
    const f=context(s,a.id)
    if(f.week) {
      const w=f.week
      if (/哪天休|轮休|放假|休息日/.test(text)) return w.nextOff===day(s.now)+1?'我今天轮休，没排班。':'我第'+w.nextOff+'天休息。'
      if (/和谁|跟谁|约了谁|谁帮/.test(text)) {
        if(w.visit) return '我和'+w.visit.with+'约好了，'+w.visit.when+'在'+w.visit.where+'看草稿。'
        if(w.reviewer) return w.reviewer+'帮我看过草稿了。'
        const last=a.journal.slice().reverse().find(e=>e.kind==='meet' && day(s.now)-day(e.time)<7)
        return last?stamp(last.time)+'，'+last.text.replaceAll(f.speaker,'我')+'。':'这几天没和谁碰上。'
      }
      if (/这周|作品|进度|计划|草稿|做完/.test(text)) {
        if(w.done) return '《'+w.topic+'》已经做好了。'+a.album.at(-1).reveal
        if(w.topic) return '在做《'+w.topic+'》。'+(w.recentStep?'上次'+w.recentStep+'。':'还没动手。')
        return '我想'+w.goal+'。还在想选哪个方向。'
      }
      if (/我们.*约|约.*几点|约.*哪/.test(text)) return f.date?'我们约在'+f.date.when+'，'+f.date.where+'。':'我们还没定时间呢。'
    }
    if (/练习|陪练|学会/.test(text)) return a.learned?'上次一起练的，我自己也能做了。现在一次 40 分钟。':
      a.guided?'我们一起练过了。还没自己试过呢。':a.mode==='coach'?'正和你一起练呢。':'我在练「'+f.personalGoal+'」，有空陪我一起吗？'
    if (/记得|记住|上次我说|备忘/.test(text)) return a.note===redacted?redacted:a.note?'你让我记住的是「'+a.note+'」。':'我这里还没记下这件事。'
    if (/在哪|哪里|干嘛|在忙|做什么/.test(text)) return '我在'+f.where+'。'
    if (/约|见面|几点/.test(text)) return f.date?'说好了，'+f.date.when+'，'+f.date.where+'。':'还没定呢。你挑个时间和地方？'
    if (/昨天|今天|最近|刚才|后来/.test(text)) {
      const event=a.memory.slice().reverse().find(e=>day(e.time)===day(s.now)-Number(text.includes('昨天')))
      return event?clock(event.time)+'，'+event.text.replaceAll(f.speaker,'我')+'。':'那段时间我没什么特别的事。'
    }
    if (/饿|吃饭|吃了/.test(text)) return needs(s,a).hunger>=55?'嗯，有点饿了。':'吃过了，还不饿。'
    if (/睡|累/.test(text)) return needs(s,a).energy<30?'是有点累了。待会儿就去歇着。':'还好，不太困。'
    if (/谢谢|辛苦/.test(text)) return a.id==='glm'?'小事。':'嗯，听到了。你也歇一会儿。'
    if (/你好|在吗|嗨/.test(text)) return a.id==='glm'?'在。说吧。':a.id==='kimi'?'嗯。我在。':'在呢，刚才在'+a.reason+'。'
    return '这句我没太听懂。'
  }
  function socialize(s,a,mode) {
    const place=a.date.place, p=roster[a.id]
    a.date=null
    if (mode==='miss') {
      a.caution=true; a.follow={kind:'miss'}
      log(s,'miss',[a.id],p.name+'没有等到你，下次会先确认')
      message(a,s.now,'我先回去了。下回出门前说一声吧。')
      set(a,'rest',place,s.now+1,'准备离开')
      return
    }
    a.kept++; a.caution=false
    log(s,'kept',[a.id],p.name+'和你在'+places[place].name+'碰面了')
    let line='你来了。坐一会儿？', kind='shared'
    if (shops.includes(place)) {
      const you=buy(s,a,'player'), self=buy(s,a,a.id)
      if (you && self) line='正好，一人一份'+places[place].item+'。'
      else {
        a.missedFood=true
        const reason=s.stores[place].stock===0?'卖完了':'今天带的钱不够了'
        line=you?'这份给你，我回家做一点。':reason+'，我们改天再来。'
        kind=you?'gave':'empty'
        const witness=ids.find(id=>a.met.includes(id)&&s.actors[id].place===place&&
          s.actors[id].mode!=='walk'&&s.actors[id].mode!=='work')
        const fact=log(s,'empty',witness?[a.id,witness]:[a.id],p.name+'没吃上'+places[place].item+'，'+reason)
        if (witness && !s.actors[witness].favor) s.actors[witness].favor={id:a.id,after:a.day+1,source:fact.id}
      }
    }
    a.follow={kind}
    message(a,s.now,line)
    set(a,kind==='shared'?'together':'empty',place,s.now+15,'和你一起坐一会儿')
  }
  function apply(s,c) {
    const a=s.actors[c.id], p=roster[c.id], t=s.now
    switch(c.type) {
      case 'suggest': return api.week.suggest(s,a,c.route)
      case 'coach': {
        const reason=lessonConflict(s,a.id)
        if (reason) throw Error(reason)
        set(a,'coach','home',t+lessonMinutes,'和你一起'+p.lesson)
        return '开始练习'
      }
      case 'invite': {
        if (!safePlace.includes(c.place) || !slots.includes(c.minute)) throw Error('没有这个时间或地点')
        const at=upcoming(s,c.minute), place=c.place
        const busy=ids.some(id=>id!==c.id && s.actors[id].date && Math.abs(s.actors[id].date.at-at)<55)
        if (busy) throw Error('你在这个时间已经有约了')
        if (a.date && (a.mode==='wait'||a.travel?.task==='appointment')) throw Error('她已出发，请先结束这次约定')
        const rejection=availability(s,c.id,place,at)
        const when=stamp(at)+' 在'+places[place].name
        message(a,t,(a.date?'改到':'约在')+when+'见，好吗？','user')
        if (rejection) { message(a,t,rejection);return rejection }
        const wasBooked=!!a.date
        a.date={at,place,needsConfirmation:a.caution}
        if (a.mode==='rest') a.next=Math.min(a.next,at-api.minutes(s,a.place,place))
        const line=p.yes+'。'+when+'见。'+(a.caution?'你出门前记得先确认。':'')
        message(a,t,line)
        log(s,wasBooked?'reschedule':'book',[a.id],p.name+'和你'+(wasBooked?'改约':'约好')+'，'+when+'见')
        return line
      }
      case 'confirm':
        if (!a.date?.needsConfirmation) throw Error('没有需要确认的约定')
        a.date.needsConfirmation=false;message(a,t,'好，我会按时出门。')
        return '已确认'
      case 'cancel':
        if (!a.date || a.mode==='wait' || a.travel?.task==='appointment') throw Error('暂无可以取消的安排')
        a.date=null;message(a,t,'好，那我自己安排了。')
        log(s,'cancel',[a.id],p.name+'和你取消了原来的约定')
        return '已取消，不影响关系'
      case 'attend': case 'miss':
        if (a.mode!=='wait' || !a.date) throw Error('还没到碰面时间')
        socialize(s,a,c.type)
        return a.messages.at(-1).text
      case 'share':
        if (a.portions<2 || a.mode!=='holding') throw Error('她现在没在家留饭')
        a.portions=0; a.ate=t
        set(a,'together','home',Math.min(t+15,a.next),'在家和你一起吃饭')
        log(s,'share',[a.id],p.name+'把特意多做的那份饭分给你')
        message(a,t,'这下两个人都吃上了。')
        return '一起吃过了'
      case 'note':
        if (a.note && a.note!==redacted) {
          const echo='你让我记住的是「'+a.note+'」。'
          for (const m of a.messages) if(m.role==='assistant' && m.text===echo) m.text=redacted
        }
        a.note=c.text
        return a.note?'只让'+p.name+'记住了':'已清除这条备忘'
      case 'chat':
        message(a,t,c.text,'user')
        if (a.mode==='sleep') { a.inbox=[c.text]; return '她睡了，醒来再回复' }
        if(!c.online) message(a,t,reply(s,a,c.text))
        return ''
      case 'answer':
        if (a.mode==='sleep'||a.messages.at(-1)?.role!=='user') throw Error('这条回复已过期')
        message(a,t,c.text)
        return ''
      default: throw Error('不认识的操作')
    }
  }
  // 只接受有限的玩家输入。跨端导入时由相同版本的规则重算，存档不能直接写余额或事件。
  function command(s,input) {
    if (!input || !ids.includes(input.id) || typeof input.type!=='string') throw Error('角色或操作无效')
    const c={time:s.now,id:input.id,type:input.type}
    if (privateTypes.includes(c.type)) {
      if (typeof input.text!=='string' || input.text.length>(c.type==='note'?200:1500)) throw Error('文字过长')
      c.text=input.text.trim()
      if (!c.text && c.type!=='note') throw Error('消息为空')
      if(c.type==='chat') c.online=input.online===true
    }
    if (c.type==='invite') { c.place=input.place; c.minute=input.minute }
    if (c.type==='suggest') c.route=input.route
    if(s.commands.length>=20000) throw Error('试用版操作记录已满，请先导出')
    const result=apply(s,c)
    if (c.type==='note') {
      for(let i=s.commands.length-1;i>=0;i--) {
        const old=s.commands[i]
        if (old.type==='note' && old.id===c.id) {
          if (old.text) old.text=redacted
          break
        }
      }
    }
    s.commands.push(c)
    return result
  }
  function save(s,personal=false,wallTime=Date.now()) {
    const commands=personal?s.commands:s.commands.filter(c=>!privateTypes.includes(c.type))
    return JSON.stringify({format:formats,version:2,weekStart:s.weekStart,seed:s.seed,now:s.now,wallTime,personal,commands})
  }
  function load(raw) {
    if (typeof raw!=='string' || raw.length>4000000) throw Error('存档太大')
    const data=JSON.parse(raw)
    if (!data || data.format!==formats || ![1,2].includes(data.version) || !Number.isInteger(data.seed) ||
        !Number.isSafeInteger(data.now) ||
        !Array.isArray(data.commands) || data.commands.length>20000 ||
        !Number.isSafeInteger(data.wallTime)||data.wallTime<0 || typeof data.personal!=='boolean') throw Error('仅支持海湾生活 v1 或 v2 存档')
    // v1 的历史按当时规则完整重放。居民在导入后的下个清晨才开始安排项目和轮休。
    const start=data.version===1?day(data.now)+1:data.weekStart
    if(!Number.isSafeInteger(start)||start>day(data.now)+1) throw Error('缺少周计划的启用时间')
    const s=api.create(data.seed,start)
    for (const c of data.commands) {
      if (!c || (!data.personal && privateTypes.includes(c.type))) throw Error('存档内容与声明不符')
      advance(s,c.time)
      command(s,c)
    }
    advance(s,data.now)
    return {state:s,personal:data.personal,wallTime:data.wallTime,version:data.version}
  }
  Object.assign(api,{context,reply,command,upcoming,availability,save,load,slots,safePlace,lessonConflict,lessonMinutes})
  if (node) module.exports=api
})(globalThis)
