// 一个正在做的小目标，上一次结果，一条有日期的经验。周作品仍由 week.progress 唯一结算。
(function(root){
  'use strict'
  const outdoor=new Set(['pier','light','plaza','track'])
  const choices={
    gpt:[0,0,'你在路线图上标了起跑点，我想去操场试试。'],
    qwen:[0,0,'你给扇面铺了船影，我还想看看码头的船。'],
    claude:[1,0,'你把两页连起来了，我想拿旧版的页码对照一下。'],
    shen:[0,0,'你画了一只汤碗，我想从一锅热粥开始。']
  }
  function create(E,B){
    const {DAY,day,stamp,clock}=E
    const site=id=>B.places[id].name
    const projects=a=>E.week.plans[a.id]
    const routes=a=>projects(a)[3]
    function check(s,c){
      if(!E.residents.known(s,c.id)||!['start','pause'].includes(c.op)||
        (c.op==='start')===!!s.actors[c.id].goal?.enabled||
        Object.keys(c).some(k=>!['type','id','time','op'].includes(k)))
        throw Error('请先认识她，再从近况页确认当前的练习安排。')
      return c.op
    }
    function apply(s,a,c){
      const g=a.goal??={since:s.now}
      g.enabled=c.op==='start'
      if(g.enabled)return '她会从下一段空闲时间开始安排练习'
      if(g.current?.phase==='started')return '这次练完后，按原来的日程走'
      releaseWait(s,a)
      delete g.current
      return '已恢复原来的练习安排，先前的经历保留'
    }
    function releaseWait(s,a){
      if(a.mode!=='rest'||a.goal.current?.phase!=='opening')return
      a.reason='自由时间'
      a.next=Math.min(a.next,s.now+1)
    }
    function suggest(s,a){
      const c=a.goal.current
      // 题目在动身时锁定。第 1 次是准备阶段，这时仍可接受玩家选题。
      if(c.phase==='started'||!c.index)return
      releaseWait(s,a)
      delete a.goal.current
    }
    function appointment(s,a){
      const c=a.goal?.current
      if(!c||a.mode!=='rest'||!(c.phase==='opening'||c.phase==='later'&&c.why==='date'))return
      const slot=windowFor(s,a,c.site,c.length)
      if(slot.why==='date'){
        change(c,'date',s.now)
        c.phase='later'
        delete c.leave
        a.reason='先留出赴约的时间'
      }else if(c.why==='date'){
        // 赴约前取消或改到别的时段，重新看空档，不把已取消的约定当作见过面。
        delete c.why
        delete c.changed
        if(slot.leave>s.now){
          change(c,'opening',s.now)
          c.phase='opening'
          c.leave=slot.leave
          a.next=Math.min(a.next,slot.leave)
          a.reason='等'+site(c.site)+'开门再练习'
        }else{
          delete a.goal.current
          a.next=Math.min(a.next,s.now+1)
          a.reason='自由时间'
        }
      }
    }
    function blocked(a){
      return !!a.outing||a.mode==='outWait'||a.mode==='outing'||a.travel?.task==='outing'
    }
    // 不读私聊、室内外偏好或咖啡口味。玩家已公开选定的周作品方向优先。
    function decide(s,a){
      const p=a.project,g=a.goal,prev=g.last
      const c={week:p.week,index:p.steps.length,day:a.day,at:s.now,phase:'ready',site:s.roster[a.id].hobby}
      if(!c.index)return c
      const mark=a.planMemory,hint=choices[a.id]
      const retry=prev?.status==='missed'&&prev.day===a.day-1&&prev.week===p.week&&prev.index===c.index
      let route=E.week.nextRoute(s,a)
      if(p.route!=null)c.from=p.suggested?'suggested':'fixed'
      else if(retry){
        route=prev.route
        c.from='retry'
      }else if(hint&&mark?.pick===hint[0]&&s.now-mark.marked<14*DAY){
        route=hint[1]
        c.from='mark'
        c.marked=mark.marked
      }else{
        c.from=E.friendLife.route(s,a)?.why||(a.album.length?'alternate':'self')
        const alternative=routes(a)[1-route][1]
        if(E.weather(s)==='雨'&&outdoor.has(routes(a)[route][1])&&!outdoor.has(alternative)){
          c.from='indoor'
          route=1-route
        }
      }
      c.route=route
      c.site=routes(a)[route][1]
      if(retry&&prev.route===route){
        c.retry={at:prev.at,why:prev.why}
        if(c.from==='retry'&&prev.marked!==undefined)c.marked=prev.marked
      }
      const old=g.lesson
      if(!a.worked&&old?.site===c.site&&s.now-old.at<=7*DAY)c.afterShift=old.at
      return c
    }
    // 从实际位置出发，按所选地点重算下一段赶路。可到达不等于能把整次练习做完。
    function windowFor(s,a,place,length){
      const p=s.roster[a.id],base=a.day*DAY
      const ride=E.minutes(s,a.place,place,a)
      const start=Math.max(s.now+ride,base+(B.places[place].open||0)),end=start+length
      const home=end+E.minutes(s,place,'home',a)
      const late=(dest,at)=>end+E.minutes(s,place,dest,a)>at
      if(a.date&&late(a.date.place,a.date.at))return {why:'date'}
      if(a.visit&&late(a.visit.place,a.visit.at))return {why:'visit'}
      if(!a.worked&&late(p.work,base+p.start))return {why:start>s.now+ride?'opening':'work'}
      if(home>base+p.sleep||start>=base+1320&&place!=='home')return {why:'late'}
      if(place!=='home'&&(!E.open(place,start)||!E.open(place,end-1)))return {why:'closing'}
      return {leave:start-ride,end}
    }
    function change(c,why,now){
      if(!c.why||why==='date'||why==='visit'||why==='rain'){
        if(c.why!==why)c.changed=now
        c.why=why
      }
    }
    function choose(s,a,length){
      const g=a.goal,p=a.project
      if(!g?.enabled||a.practiced||!p||p.done)return
      if(blocked(a))return {}
      const c=g.current??=decide(s,a)
      c.length=length
      if(c.phase==='started')return {}
      const priority=a.guided&&!a.learned
      if(c.phase==='tomorrow'&&!priority)return {}
      const n=E.needs(s,a)
      if(n.energy<30||n.hunger>=65){
        change(c,n.energy<30?'energy':'food',s.now)
        return {}
      }
      const rain=outdoor.has(c.site)&&E.weather(s)==='雨'
      if(rain)change(c,'rain',s.now)
      // 第 2 步才需要外出取材。最多让一次雨，次日再下雨就在家做原有的整理步骤。
      if(rain&&c.index===1&&!c.retry&&!p.review&&!priority&&a.day<(s.weekStart+(p.week+1)*7-1)){
        c.phase='tomorrow'
        return {}
      }
      if(c.afterShift&&!a.worked&&!priority){
        c.phase='shift'
        return {}
      }
      let place=rain?'home':c.site
      let slot=windowFor(s,a,place,length)
      if(slot.why){
        change(c,slot.why,s.now)
        if(!['late','closing'].includes(slot.why)&&!priority){
          c.phase='later'
          return {}
        }
        place='home'
        slot=windowFor(s,a,place,length)
        if(slot.why){c.phase='later';return {}}
      }
      if(slot.leave>s.now){
        change(c,'opening',s.now)
        c.phase='opening'
        c.leave=slot.leave
        return {wait:slot.leave,line:'等'+site(place)+'开门再练习'}
      }
      // 还没决定选题时才写入。完成次数、薪资、周进度和作品均不在这里修改。
      if(c.index&&p.route===null)p.route=c.route
      c.place=place
      c.left=s.now
      c.due=slot.end
      c.phase='started'
      delete c.leave
      return {place}
    }
    function close(s,a,review=false){
      const g=a.goal,c=g.current
      const step=a.project.steps.at(-1)
      if(review){
        if(step?.at!==s.now||!a.project.done||!a.project.review)return
        // 早上练过，晚上互看草稿才完成。保留两条凭据，不能把收尾计成第二次练习。
        const result={at:s.now,proof:step.event,title:a.album.at(-1).title}
        if(g.last?.status==='done'&&g.last.day===a.day&&g.last.week===a.project.week)
          g.last.review=result
        else g.last={status:'review',...result}
      }else if(c){
        g.last={status:'missed',day:c.day,week:c.week,index:c.index,route:c.route,at:c.changed??c.at,
          ended:s.now,why:c.why||'late',site:c.site}
        if(c.marked!==undefined)g.last.marked=c.marked
      }
      delete g.current
    }
    function finish(s,a){
      const g=a.goal,c=g.current,p=a.project,step=p.steps.at(-1)
      if(c.phase!=='started'||c.due!==s.now||step?.at!==s.now||step.place!==c.place||
        p.week!==c.week||p.steps.length!==c.index+1)return
      const r=g.last={status:'done',at:s.now,day:c.day,week:c.week,proof:step.event,detail:step.detail,
        place:c.place,site:c.site,skill:a.skill,step:p.steps.length,finished:p.done}
      if(p.done)r.title=a.album.at(-1).title
      if(c.place==='home'&&c.index===0&&c.site!=='home')r.prep=projects(a)[1]
      // 只给这一分钟已经结算的练习和原本会发的动态补上作品动作，不增加帖子。
      // 公开动作来自周作品，不包括约了谁、私人笔记、选题人、约会经过或改期原因。
      for(const e of [a.diary?.skill?.recent,a.diary?.posts?.[r.at]]){
        if(e?.kind==='skill'&&e.at===r.at&&e.number===r.skill)e.practiceStep=action(r)
      }
      if(c.from)r.from=c.from
      if(c.from==='alternate')r.previous=a.album.at(-1).title
      if(c.marked!==undefined)r.marked=c.marked
      if(c.retry)r.retry=c.retry
      if(c.why){r.why=c.why;r.changed=c.changed}
      if(c.afterShift)r.afterShift=c.afterShift
      const pay=a.diary?.pay?.recent
      if(c.why==='opening'&&c.site===c.place&&pay&&pay.at>=c.at&&pay.at<=c.left&&day(pay.at)===c.day)
        g.lesson={at:s.now,site:c.place}
      delete g.current
      // 有调整才主动回信，每件周作品最多一次。不抢剧情回信和用户正等待的回复。
      if((c.retry||c.why||c.afterShift)&&g.notified!==p.week&&g.enabled&&!p.done&&!(a.guided&&!a.learned)){
        // 是否让位给私信只影响此刻的显示，不能改变下次实践和普通档的回放。
        g.notified=p.week
        if(a.whisper&&a.whisper.done==null||a.messages.at(-1)?.role==='user')return
        E.message(a,s.now,letter(r))
        a.messages.at(-1).resident=true
        a.messages.at(-1).focus={type:'practiceResult',at:r.at}
      }
    }
    function cause(why,place){
      switch(why){
        case 'opening':return '我能出门的时候，'+site(place)+'还没开。'
        case 'closing':return site(place)+'关门前来不及练完。'
        case 'work':return '得把上班路上的时间算进去。'
        case 'date':return '我把见面和路上的时间都留出来了。'
        case 'visit':return '还要赶去和朋友看草稿。'
        case 'food':return '肚子饿了，得先吃点东西。'
        case 'energy':return '有点累，先缓一缓。'
        case 'rain':return '下雨了，去'+site(place)+'不合适。'
        default:return '睡前不够跑一趟了。'
      }
    }
    function mark(a,c){
      return c.marked===undefined?'':stamp(c.marked)+'，'+choices[a.id][2]
    }
    function why(a,c){
      if(c.why==='date'||c.why==='visit')return cause(c.why,c.site)
      if(c.afterShift&&c.why!=='rain')return stamp(c.afterShift)+' 那回，下班后才在'+site(c.site)+'练完。这次我打算把练习排在班后。'
      if(c.retry)return mark(a,c)+stamp(c.retry.at)+' 那次没练成。'+(c.why==='rain'?'这次又下雨了，先在家整理。':'想再试一次。')
      if(c.from==='mark')return mark(a,c)+(c.why?cause(c.why,c.site):'')
      if(c.why)return cause(c.why,c.site)
      if(c.from==='indoor')return '另一条路得去露天的地方，下雨天我选了室内。'
      if(c.from==='career')return '这道题跟我的职业心愿有关，想多练几次。'
      if(c.from==='breadth')return '另一种选题做得少，我想补上这一页。'
      if(c.from==='nearby')return '上次晚下了班，这次选离家近的地方。'
      if(c.from==='collection')return '生活手账里还差这一页，我想先把它补齐。'
      if(c.from==='company')return '这几天和朋友在那儿碰过面，我想把那个地方放进作品里。'
      if(c.from==='suggested')return '这是你帮我选的题，我想接着做。'
      if(c.from==='alternate')return '上次做过《'+a.album.at(-1).title+'》，这次想换个角度。'
      if(c.from==='fixed')return '前面已经起了头，想顺着它接着做。'
      return E.residents.voice.thought(a.id)
    }
    function purpose(a,c){
      const p=a.project
      if(!c.index)return '先做「'+projects(a)[1]+'」的准备。'
      const [title,,second,third]=routes(a)[c.route]
      if(c.index>=3||c.index>=2&&p.review)return '想把《'+title+'》收尾。'
      if(c.phase==='started'&&c.place==='home'&&c.site!=='home')return '先整理《'+title+'》的资料。'
      // 周作品保存的是完成时的原句。这里只把本次尚未完成的动作改成打算。
      const next=(c.index===1?second:third).replace(/^([量测试查找])了/,'$1').replace(/^数过/,'数一数')
      return '我在做《'+title+'》。这次想'+next+'。'
    }
    function intention(a,c){
      if(c.phase==='tomorrow')return '今天先不去'+site(c.site)+'，明天再看。'
      if(c.phase==='opening')return '打算 '+clock(c.leave)+' 出发去'+site(c.site)+'。'
      if(c.phase==='shift')return '今天先上班，收工后再去'+site(c.site)+'。'
      if(c.phase==='later')return '先把眼前的事忙完，再看有没有空去'+site(c.site)+'。'
      if(c.phase==='started')return (a.travel?'正往'+site(c.place)+'走':'正在'+site(c.place)+'练习')+'，预计 '+clock(c.due)+' 结束。'
      return '空下来再看时间。'
    }
    function action(r){
      if(r.prep)return '为「'+r.prep+'」做了准备'
      return r.finished?'完成了《'+r.title+'》':r.detail.replace(/^在家整理/,'整理了').replace(/^在食堂试/,'试了')
    }
    // 先报个信，追问时再说具体做了哪一步，避免把同一条消息原样重发。
    function letter(r){
      const time=clock(r.at)
      if(r.retry)return '上回没练成的那一步，今天 '+time+(r.place==='home'?' 在家整理好了资料。':' 在'+site(r.place)+'补上了。')
      if(r.why==='date')return '练习换了个时间，'+time+' 在'+site(r.place)+'练完了。'
      if(r.why==='opening'&&r.site===r.place)return '等到'+site(r.site)+'开门，'+time+' 顺利练完啦。'
      if(r.place==='home'&&r.site!=='home')return '这回没去'+site(r.site)+'，'+time+' 在家做完了手头这一步。'
      return time+' 在'+site(r.place)+'练完了。下一步我再找个合适的时间。'
    }
    function reflection(r){
      if(!r)return '还没有按新安排做完的练习。'
      if(r.status==='missed')return stamp(r.at)+'，'+cause(r.why,r.site)+'那天没有练成。'
      if(r.status==='review')return stamp(r.at)+'，看完草稿，《'+r.title+'》也收尾了。这次没有另算练习。'
      let change=''
      if(r.retry)change=stamp(r.retry.at)+' 那次没练成。'
      if(r.why==='rain')change+=r.retry?.why==='rain'?'这回又下雨了，没去'+site(r.site)+'。':'下雨了，没去'+site(r.site)+'。'
      else if(r.why==='opening'&&r.site===r.place)change+='等到'+site(r.site)+'开了门。'
      else if(r.why==='date')change+='把见面的时间空出来，练习往后挪了。'
      else if(r.why==='work')change+='上班前赶不及，换了个空档。'
      else if(r.why==='visit')change+='给看草稿留出了时间。'
      else if(r.afterShift)change+='照上次的办法，把练习放在了班后。'
      const result=action(r)
      const review=r.review?'后来在 '+clock(r.review.at)+' 看完草稿，《'+r.review.title+'》也收尾了。':''
      return change+stamp(r.at)+'，我在'+site(r.place)+result+'。'+review
    }
    function lookedBack(a,r){
      if(r.status!=='done')return reflection(r)
      if(r.afterShift)return stamp(r.afterShift)+' 那回下班后才在'+site(r.site)+'练完，所以这次也留到了班后。'
      if(r.retry)return mark(a,r)+stamp(r.retry.at)+' 那回没练成。'+(r.why==='rain'?'这次又下雨了，就在家整理资料。':'我想先把落下的那一步补上。')
      if(r.why)return cause(r.why,r.site)
      if(r.from==='mark')return mark(a,r)
      if(r.from==='suggested')return '你帮我选过这个题，我想把它做好。'
      if(r.from==='indoor')return '那天下雨，我换了一个在室内就能做的题。'
      if(r.from==='career')return '这次练的是我想做的那份工作用得上的本事。'
      if(r.from==='breadth')return '这次补的是之前做得少的那种题。'
      if(r.from==='nearby')return '那次我想少赶一点路，选了离家近的地方。'
      if(r.from==='collection')return '这一页是当时手账里缺的那一页。'
      if(r.from==='company')return '选这个地方，是因为那几天和朋友在那儿碰过面。'
      if(r.from==='alternate')return '上一件是《'+r.previous+'》，这回我想换个角度。'
      return E.residents.voice.thought(a.id)
    }
    function view(s,id){
      if(!E.residents.known(s,id))return
      const a=s.actors[id],p=a.project,g=a.goal
      if(!g)return
      const c=g.current
      const state=c?({tomorrow:'明天再试',shift:'班后再练',later:'另找时间',opening:'等开门',started:a.travel?'在路上':'练习中'})[c.phase]||'找空档':
        !g.enabled?'已暂停':p?.done?'作品已完成':a.practiced?'等下一次练习':'等空档'
      const goal=c?purpose(a,c)+intention(a,c):!g.enabled?'我先按原来的作息来。':
        p?.done?'《'+a.album.at(-1).title+'》已经完成了。下一件等新一周再想。':
        a.practiced?(a.mode==='sleep'?'睡醒再接着做。':'这一回已经练过了，明天再接着做。'):
        a.mode==='practice'||a.travel?.task==='practice'?'这次已经开始了，我从下一回再排。':
        '想'+projects(a)[1]+'。等空下来，我会把路程和班表一起算一算。'
      const reason=c?why(a,c):''
      return {enabled:g.enabled,goal,reason,state,summary:projects(a)[1],step:p?.steps.length||0,
        result:g.last?reflection(g.last):'',at:g.last?.at,proof:g.last?.proof}
    }
    function reply(s,a,q){
      const v=view(s,a.id),c=a.goal.current,r=a.goal.last
      if(q.kind==='goalResult')return {text:(c?'这回还没练完。':'')+(v.result||'还没有能回顾的上一次练习。'),
        focus:r?{type:'practiceResult',at:r.at}:undefined}
      if(q.kind==='goalWhy'){
        if(q.focus?.type==='practiceResult'){
          if(r?.at!==q.focus.at)return {text:'刚才那次已经不是最近一次了。'+v.result}
          return {text:lookedBack(a,r)}
        }
        if(q.focus&&q.focus.at!==c?.at)return {text:'刚才那一步已经有变化了。'+(v.result||v.goal)}
        if(!c&&r&&!q.focus)return {text:lookedBack(a,r)}
        return {text:v.reason||'现在还没有另排的练习。'+v.goal}
      }
      return {text:v.goal,focus:{type:'practicePlan',at:c?.at}}
    }
    return {check,apply,choose,finish,close,view,suggest,appointment,reply,blocked}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayGoals=create
})(globalThis)
