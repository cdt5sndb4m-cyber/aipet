// A club begins with a witnessed encounter. Offers, membership, attendance
// and a finished activity are separate facts. No player text enters the book.
(function(root){
  'use strict'
  const themes={
    play:['三二一猜拳社','plaza','一起猜拳','这回一块儿出手，谁都不许慢半拍！','那就我来数，三、二、一！'],
    pages:['窗边读稿会','books','一起聊创作','听完开头，先说说你脑子里冒出的画面？','我想从标题开始聊。'],
    walk:['沿岸散步队','pier','一起散步','今天谁走在最前头？','慢慢走吧，等大家一起。']
  }
  const kinds=Object.keys(themes)
  const quiet=['kimi','wenxin','wandeng','claude','chengxi','shen']
  const lively=['grok','doubao','wenwen','tangli','yuanbao']
  const reasons={
    pace:'人一多，大家争着接话，我还是喜欢三两个人慢慢聊。',
    clash:'有些话还没说开，我想先拉开一点距离。',
    busy:'接连两次都没腾出时间，先别让大家等我了。',
    shift:'最近心思转到别的爱好上了，想给它多留些时间。',
    alone:'只剩我一个人了，先歇一阵吧。'
  }
  function create(E,B,walk){
    const {day,DAY,stamp,pair,set}=E
    const title=kind=>themes[kind][0]
    const named=(s,ids)=>ids.map(id=>s.roster[id].name).join('、')
    const known=(s,id)=>E.influence.favourite(id)&&E.residents.known(s,id)
    const held=(s,a,b)=>E.feelings.holds(s,s.actors[a],s.actors[b])
    const available=(s,id)=>{
      const a=s.actors[id]
      return !a.travel&&!a.outing&&s.player.busy?.id!==id&&a.mode==='rest'&&
        !E.moods.needsSpace(s,id)&&!E.moods.quiet(s,a)
    }
    const groups=s=>Object.values(s.clubs.groups)
    const belongs=(s,id)=>groups(s).find(g=>g.ids.includes(id))
    function record(s,g,type,ids,extra={}){
      const k=s.clubs,e={type,kind:g.kind,created:g.created,at:s.now,ids:ids.slice(),...extra}
      k.log.unshift(e)
      if(k.log.length>60)k.log.pop()
      return e
    }
    function toggle(s,on){
      const k=s.clubs??={groups:{},recent:{},left:{},log:[],next:s.now}
      k.active=on
      if(!on&&s.network)E.network.cancel(s)
      if(!on)for(const g of groups(s)){
        if(g.offer)record(s,g,'expire',[g.offer.guest])
        if(g.plan)record(s,g,'miss',[g.plan.host])
        delete g.offer
        delete g.plan
      }
      return on?'朋友们会从一起做过的事里找到同好。':'暂停招新和筹备，已经出发的活动会照常结束。'
    }
    function interest(s,id,kind){
      const recent=s.clubs.recent[id]?.[kind]
      const taste=s.influence?E.influence.interest(s,id,kind):0
      return (E.influence.favourite(id)===kind?2:0)+taste+
        (recent&&s.now-recent.time<8*DAY?Math.min(3,recent.days):0)
    }
    function note(s,id,kind,proof){
      const r=s.clubs.recent[id]??={},old=r[kind]
      const days=!old||s.now-old.time>=8*DAY?1:old.days+Number(day(s.now)!==day(old.time))
      r[kind]={time:s.now,proof,days:Math.min(3,days)}
    }
    function willing(s,id,kind){
      const last=s.clubs.left[id]
      return known(s,id)&&!belongs(s,id)&&!groups(s).some(g=>g.offer?.guest===id)&&
        (!last||s.now-last.at>=(last.kind===kind?14:2)*DAY)
    }
    function observe(s,e){
      if(e.who.length!==2||!e.who.every(id=>known(s,id)))return
      const kind=e.kind==='play'?'play':e.kind==='review'?'pages':
        e.kind==='stroll'||e.kind==='meet'&&['pier','track','light'].includes(e.place)?'walk':null
      if(!kind||!e.who.every(id=>s.actors[id].place===e.place&&!s.actors[id].travel))return
      const k=s.clubs
      for(const id of e.who)note(s,id,kind,e.id)
      if(k.groups[kind]||!e.who.every(id=>willing(s,id,kind))||held(s,...e.who))return
      const ids=e.who.slice().sort((a,b)=>interest(s,b,kind)-interest(s,a,kind))
      if(interest(s,ids[0],kind)<2&&!(s.bonds[pair(...ids)]>=2))return
      const g=k.groups[kind]={kind,created:s.now,ids,founders:ids.slice(),origin:e.id,place:e.place,
        nextOffer:s.now+60,nextMeet:s.now+180,people:{},count:0}
      for(const id of ids)join(g,id,s.now)
      record(s,g,'start',ids,{proof:e.id})
    }
    function join(g,id,at){
      g.people[id]={since:at,attended:0,busy:0,crowd:0}
      if(!g.ids.includes(id))g.ids.push(id)
    }
    function leave(s,g,id,why){
      const k=s.clubs
      k.left[id]={kind:g.kind,at:s.now,why,attended:g.people[id].attended}
      record(s,g,'leave',[id])
      if(s.network?.active)E.network.departed(s,g,id)
      delete g.people[id]
      g.ids=g.ids.filter(x=>x!==id)
      if(g.offer?.from===id){record(s,g,'expire',[g.offer.guest]);delete g.offer}
      if(g.plan&&(g.plan.host===id||g.ids.length<3)){record(s,g,'miss',[g.plan.host]);delete g.plan}
      if(g.ids.length===1){
        const last=g.ids[0]
        k.left[last]={kind:g.kind,at:s.now,why:'alone',attended:g.people[last].attended}
        record(s,g,'end',[last])
        delete k.groups[g.kind]
      }
    }
    function review(s,g){
      for(const id of g.ids.slice()){
        const m=g.people[id]
        const other=kinds.find(t=>t!==g.kind&&interest(s,id,t)>=interest(s,id,g.kind)+2)
        const why=m.crowd>=2?'pace':m.busy>=2?'busy':
          s.now-m.since>=7*DAY&&other?'shift':
          m.friction!=null&&s.now-m.friction>=2*DAY&&g.ids.some(x=>x!==id&&held(s,id,x))?'clash':null
        if(why){
          leave(s,g,id,why)
          if(!s.clubs.groups[g.kind])return
        }else if(g.ids.some(x=>x!==id&&held(s,id,x)))m.friction??=s.now
        else delete m.friction
      }
    }
    function recruit(s,g){
      if(g.offer){
        const {guest,from,at}=g.offer
        if(s.now-at<40)return
        if(s.now-at>2*DAY){
          record(s,g,'expire',[guest])
          delete g.offer
          g.nextOffer=s.now+DAY
          return
        }
        if(!available(s,guest))return
        const reject=g.ids.some(x=>held(s,x,guest))||!interest(s,guest,g.kind)||
          quiet.includes(guest)&&g.ids.length>=4&&g.ids.filter(x=>lively.includes(x)).length>=2
        if(!reject)join(g,guest,s.now)
        record(s,g,reject?'pass':'join',[from,guest])
        g.nextOffer=s.now+(reject?DAY:2*DAY)
        g.previous=guest
        delete g.offer
        return
      }
      if(g.ids.length>=5||s.now<g.nextOffer)return
      g.nextOffer=s.now+90
      let pick
      for(const from of g.ids){
        if(!available(s,from))continue
        for(const guest of s.ids){
          const bond=s.bonds[pair(from,guest)]
          if(!(bond>=2)||!willing(s,guest,g.kind)||held(s,from,guest))continue
          const score=Math.min(5,bond)+E.reputation.weight(s,from,guest)+interest(s,guest,g.kind)*3-(guest===g.previous?20:0)
          if(score>0&&(!pick||score>pick.score))pick={from,guest,score}
        }
      }
      if(!pick)return
      const {from,guest}=pick
      g.offer={from,guest,at:s.now}
      record(s,g,'ask',[from,guest])
    }
    function arrange(s,g){
      if(g.ids.length<3||s.now<g.nextMeet)return
      const place=themes[g.kind][1]
      if(!g.plan){
        const host=g.ids.filter(id=>available(s,id)).sort((a,b)=>
          (g.people[a].hosted??-1)-(g.people[b].hosted??-1))[0]
        if(!host)return
        g.people[host].hosted=s.now
        g.plan={host,at:s.now,due:s.now+60,free:{}}
        record(s,g,'plan',[host])
        return
      }
      const p=g.plan
      if(s.now-p.at>=4*DAY){
        for(const id of g.ids)if(g.people[id].since<=p.at&&!p.free[id]&&p.checked)g.people[id].busy++
        record(s,g,'miss',[p.host])
        delete g.plan
        g.nextMeet=s.now+DAY
        return
      }
      if(s.now<p.due||s.outings?.trip||s.checkIns?.trip||s.buddies?.trip||s.influence?.trip)return
      p.due=s.now+15
      if(place!=='books'&&E.weather(s)==='雨'){p.rain=true;return}
      const free=g.ids.filter(id=>available(s,id)&&!E.outings.slot(s,{ids:[id],place}).why)
      p.checked=true
      for(const id of free)p.free[id]=true
      if(!free.includes(p.host))return
      const ids=[p.host]
      for(const id of free){
        if(id===p.host||ids.some(other=>held(s,other,id)))continue
        if(!E.outings.slot(s,{ids:[...ids,id],place}).why)ids.push(id)
      }
      if(ids.length<3)return
      const t=s.clubs.trip={kind:g.kind,ids,place,...E.outings.slot(s,{ids,place}),
        serial:'club/'+s.now,since:s.now,planned:p.at,rain:!!p.rain}
      delete g.plan
      for(const id of ids)s.actors[id].outing=t
      for(const id of ids)walk(s,s.actors[id],place,'club')
    }
    function pulse(s){
      const k=s.clubs
      if(k.trip||s.now<k.next||s.now%DAY<480||s.now%DAY>=1260)return
      k.next=s.now+12
      for(const g of groups(s)){
        if(g.day!==day(s.now)){
          g.day=day(s.now)
          review(s,g)
          if(!k.groups[g.kind])continue
        }
        recruit(s,g)
        arrange(s,g)
        if(k.trip)return
      }
    }
    function arrive(s,a){
      const t=s.clubs.trip
      if(!t||a.outing!==t||a.place!==t.place)throw Error('小圈子的集合地点变了。')
      set(a,'outWait',t.place,t.end,'等大家到齐')
      const people=t.ids.map(id=>s.actors[id])
      if(!people.every(b=>b.outing===t&&b.mode==='outWait'&&b.place===t.place&&!b.travel))return
      if(t.at!==s.now)throw Error('小圈子的集合时间有变。')
      t.met=s.now
      const [, ,activity,...lines]=themes[t.kind]
      for(const b of people){
        set(b,'outing',t.place,t.end,title(t.kind)+' · '+activity)
        b.scene={kind:'talk',time:s.now,place:t.place,who:t.ids.slice(0,2),lines}
      }
    }
    function finish(s){
      const k=s.clubs,t=k.trip,g=k.groups[t.kind],people=t.ids.map(id=>s.actors[id])
      const ok=t.met===t.at&&s.now===t.end&&people.every(a=>a.outing===t&&a.mode==='outing'&&!a.travel&&a.place===t.place)
      if(ok){
        let result=themes[t.kind][2],hands
        if(t.kind==='play'){
          hands=people.map((a,i)=>E.social.play(s,a,people[(i+1)%people.length]))
          const types=[...new Set(hands)]
          const win=types.length===2?types[E.social.result(...types)>0?0:1]:null
          result=win==null?'这一轮打平了':named(s,t.ids.filter((id,i)=>hands[i]===win))+'胜出'
        }
        const e=E.log(s,'club',t.ids,title(t.kind)+'在'+B.places[t.place].name+'小聚，'+result,
          {place:t.place,club:t.kind,met:t.met,hands})
        g.count++
        g.last=record(s,g,'done',t.ids,{proof:e.id,met:t.met,place:t.place,result,hands,planned:t.planned,rain:t.rain})
        for(const id of g.ids){
          const m=g.people[id]
          if(!t.ids.includes(id)){
            if(m.since<=t.planned)m.busy++
            continue
          }
          m.busy=0
          m.attended++
          m.last=g.last
          if(quiet.includes(id)&&t.ids.length>=4&&t.ids.filter(x=>lively.includes(x)).length>=2)m.crowd++
          note(s,id,g.kind,e.id)
        }
        for(let i=0;i<t.ids.length;i++)for(const id of t.ids.slice(i+1)){
          const ids=[t.ids[i],id],key=pair(...ids)
          s.bonds[key]=Math.min(100,(s.bonds[key]||0)+1)
          E.friendLife.encounter(s,ids,'outing',t.place,e.id)
        }
      }else record(s,g,'miss',[t.ids[0]])
      for(const a of people)if(a.outing===t){
        delete a.outing
        delete a.scene
        set(a,'rest',a.place,s.now+1,'小聚散场')
      }
      g.nextMeet=s.now+3*DAY
      delete k.trip
    }
    function update(s,e){
      const [a,b]=e.ids.map(id=>s.roster[id].name)
      if(e.type==='done')return named(s,e.ids)+'在'+B.places[e.place].name+'小聚，'+e.result+'。'
      if(e.type==='start')return a+'和'+b+'发起了小圈子。'
      if(e.type==='ask')return a+'邀请了'+b+'。'
      if(e.type==='join')return b+'接受了'+a+'的邀请。'
      if(e.type==='pass')return b+'婉拒了'+a+'的邀请。'
      if(e.type==='expire')return '给'+a+'的邀请已失效。'
      if(e.type==='plan')return a+'提议大家聚一聚。'
      if(e.type==='miss')return a+'张罗的活动没能成行。'
      if(e.type==='leave')return a+'退出了小圈子。'
      return '只剩'+a+'一人，暂时散了。'
    }
    function status(s,g){
      const t=s.clubs.trip
      if(t?.kind===g.kind)return named(s,t.ids)+(t.met?'已到齐，正在':'正去')+B.places[t.place].name+(t.met?themes[g.kind][2]:'集合')+'。'
      if(!s.clubs.active)return '已暂停招新和筹备。'
      if(g.plan)return s.roster[g.plan.host].name+'想约大家去'+B.places[themes[g.kind][1]].name+'。'+
        (g.plan.rain&&E.weather(s)==='雨'?'等雨停再出发。':'等至少三人都有空。')
      return g.ids.length<3?'再找一位同好就能约活动了。':'等下次有人张罗。'
    }
    function exitReply(s,id){
      const last=s.clubs.left[id]
      return last?'我离开了'+title(last.kind)+'。'+reasons[last.why]:'我没有退出过小圈子。'
    }
    function answer(s,id){
      const g=belongs(s,id),last=s.clubs.left[id]
      if(!g){
        const offer=groups(s).find(x=>x.offer?.guest===id)
        if(offer)return s.roster[offer.offer.from].name+'邀我去'+title(offer.kind)+'，我还在想呢。'
        return last?exitReply(s,id):'我还没加入小圈子。'
      }
      const m=g.people[id],t=s.clubs.trip
      const intro='我在'+title(g.kind)+'。'
      if(t?.ids.includes(id))return intro+(t.met?'大家到齐了，正在'+B.places[t.place].name+'。':'我正去集合。')
      const plan=g.plan?(g.plan.host===id?'这回我来张罗。':'这回是'+s.roster[g.plan.host].name+'张罗。'):''
      const e=m.last,joint=s.network?.people[id]?.joint
      if(joint&&joint.at>=m.since&&joint.at>(e?.at??-1))
        return intro+plan+stamp(joint.at)+'参加了联谊。'+joint.text
      if(!e)return intro+plan+'我还没跟大家一起活动过。'
      return intro+plan+stamp(e.met)+'，我和'+named(s,e.ids.filter(x=>x!==id))+'在'+B.places[e.place].name+'小聚。'+
        (e.hands?'我出了'+E.social.hands[e.hands[e.ids.indexOf(id)]]+'，'+e.result+'。':'我们'+e.result+'。')
    }
    return {toggle,observe,pulse,arrive,finish,title,answer,belongs,interest,exitReply,update,status}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayClubs=create
})(globalThis)
