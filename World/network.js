// A shared friend is evidence for an invitation, not a first meeting.
// The two-club roster and private reactions stay separate from the public log.
(function(root){
  'use strict'
  const events={
    play:['plaza','猜拳','三、二、一，大家一起出手！'],
    walk:['pier','散步','沿着岸边走一段吧，步子慢一点。'],
    pages:['books','聊创作','咱们轮流讲讲最喜欢的开头吧。']
  }
  function create(E,B,walk){
    const {day,DAY,pair,stamp,set}=E
    const enabled=s=>s.network?.active&&s.clubs?.active
    const name=(s,id)=>s.roster[id].name
    const known=(s,id)=>E.influence.favourite(id)&&E.residents.known(s,id)
    const linked=(s,a,b)=>a!==b&&(s.bonds[pair(a,b)]>0||E.circle.tied(a,b))
    const strangers=(s,a,b)=>a!==b&&!linked(s,a,b)&&!s.links?.[pair(a,b)]&&
      !s.actors[a].met.includes(b)&&!s.actors[b].met.includes(a)
    const held=(s,a,b)=>E.feelings.holds(s,s.actors[a],s.actors[b])
    const conflict=(s,ids)=>ids.some((x,i)=>ids.slice(i+1).some(y=>held(s,x,y)))
    const free=(s,id)=>{
      const a=s.actors[id]
      return a.mode==='rest'&&!a.travel&&!a.outing&&s.player.busy?.id!==id&&
        !E.moods.quiet(s,a)&&!E.moods.needsSpace(s,id)&&!a.missedFood
    }
    function log(s,type,ids,extra={}){
      const k=s.network
      const e={type,at:s.now,no:++k.serial,ids:ids.slice(),...extra}
      k.log.unshift(e)
      if(k.log.length>36)k.log.pop()
      return e
    }
    function cancel(s){
      const k=s.network
      if(k.plan){
        log(s,'miss',k.plan.hosts,{kinds:k.plan.kinds})
        delete k.plan
        k.nextJoint=s.now+DAY
      }
    }
    function toggle(s,on){
      const k=s.network??={log:[],people:{},active:on,serial:0,next:s.now,nextJoint:s.now,nextIntro:s.now}
      k.active=on
      if(!on)cancel(s)
      return on?'朋友们可以牵线认识，也会商量两圈一起玩。':'已暂停新的牵线和联谊，路上的人会走完这一趟。'
    }
    function feel(s,id,kind,event,text,peer){
      const k=s.network,r=k.people[id]??={}
      const memory={kind,at:s.now,no:event.no,text,peer}
      r.last=memory
      if(kind==='leftOut'||kind==='included'||kind==='difference'||kind==='compromise'||kind==='apart')r.reaction=memory
      if(kind==='leftOut')r.turn={at:s.now,kind:event.kinds[event.hosts.indexOf(peer)],created:E.clubs.belongs(s,id).created}
      if(kind==='introduced'||kind==='apart')r.seek={at:s.now,peer}
      if(kind==='introduced')r.first=memory
      if(kind==='together')r.joint=memory
      E.moods.note(s,id,kind,'network/'+event.no,text,peer)
    }
    function departed(s,g,id){
      if(!enabled(s))return
      const close=g.ids.filter(x=>x!==id&&!held(s,x,id)&&(s.bonds[pair(x,id)]||0)>=3)
      if(!close.length)return
      const e=log(s,'part',[id],{club:g.kind})
      for(const x of close)feel(s,x,'apart',e,name(s,id)+'退出了'+E.clubs.title(g.kind)+'。少了个常见的朋友，有点想她。下次遇见想先和她聊聊。',id)
    }
    function prefer(s,id,others){
      const seek=s.network.people[id]?.seek
      if(!seek||s.now-seek.at>4*DAY||held(s,id,seek.peer))return
      return others.find(b=>b.id===seek.peer)
    }
    function greeted(s,id,peer,record){
      const r=s.network.people[id]
      if(r?.seek?.peer!==peer||s.now-r.seek.at>4*DAY||held(s,id,peer))return
      r.greeted={peer,at:s.now,proof:record.id}
      delete r.seek
    }
    function depart(s,t,slot){
      const k=s.network
      k.trip={...t,...slot,since:s.now,serial:'network/'+s.now}
      for(const id of t.ids)s.actors[id].outing=k.trip
      for(const id of t.ids)walk(s,s.actors[id],t.place,'network')
    }
    function introduce(s){
      const k=s.network
      if(k.nextIntro>s.now)return
      k.nextIntro=s.now+45
      const ids=s.ids.filter(x=>known(s,x)&&free(s,x)&&!E.outings.slot(s,{ids:[x],place:'books'}).why)
      if(ids.length<3)return
      ids.sort((a,b)=>(k.people[a]?.hosted??-1)-(k.people[b]?.hosted??-1))
      for(const host of ids){
        const friends=ids.filter(id=>linked(s,host,id)&&!held(s,host,id))
        rank(s,host,friends)
        for(let i=0;i<friends.length;i++)for(const b of friends.slice(i+1)){
          const a=friends[i]
          if(!strangers(s,a,b)||held(s,a,b))continue
          const t={ids:[host,a,b],place:'books',type:'intro'}
          const slot=E.outings.slot(s,t)
          if(slot.why)continue
          const person=k.people[host]??={}
          person.hosted=s.now
          k.nextIntro=s.now+2*DAY
          depart(s,t,slot)
          return
        }
      }
    }
    function rank(s,host,ids){
      if(E.reputation.enabled(s))ids.sort((a,b)=>E.reputation.weight(s,host,b)-E.reputation.weight(s,host,a))
      return ids
    }
    function propose(s){
      const k=s.network
      const groups=Object.values(s.clubs.groups).filter(g=>g.ids.length>=2)
      groups.sort((a,b)=>(k.lastClub?.[a.kind]??-1)-(k.lastClub?.[b.kind]??-1))
      for(let i=0;i<groups.length;i++)for(const b of groups.slice(i+1)){
        const a=groups[i]
        for(const x of a.ids)for(const y of rank(s,x,b.ids.slice())){
          if(!linked(s,x,y)||held(s,x,y)||!free(s,x)||!free(s,y))continue
          const hosts=[x,y],kinds=[a.kind,b.kind]
          const suggest=E.clubs.interest(s,x,a.kind)>=E.clubs.interest(s,x,b.kind)?a.kind:b.kind
          const other=suggest===a.kind?b.kind:a.kind
          const disagree=E.clubs.interest(s,y,other)>E.clubs.interest(s,y,suggest)
          k.lastClub??={}
          for(const kind of kinds)k.lastClub[kind]=s.now
          k.plan={hosts,kinds,created:[a.created,b.created],at:s.now,signup:[[],[]],
            due:s.now+(disagree?90:30),suggest,other,disagree}
          const e=log(s,'offer',hosts,{kinds,suggest})
          E.reputation.book(s,k.plan,e)
          if(disagree){
            const line='我想'+events[other][1]+'，'+name(s,x)+'却更想'+events[suggest][1]+'。有点扫兴，我想换个两边都能试的玩法。'
            feel(s,y,'difference',e,line,x)
          }
          return
        }
      }
    }
    function chooseGuest(s,p,g,i){
      const host=p.hosts[i]
      const score=id=>{
        const r=s.network.people[id],turn=r?.turn
        const priority=turn?.kind===g.kind&&turn.created===g.created&&s.now-turn.at<=21*DAY
        return (priority?30:0)+E.reputation.weight(s,host,id)+E.clubs.interest(s,id,p.activity)*2+Math.min(6,s.bonds[pair(host,id)]||0)
      }
      return p.signup[i].filter(id=>g.ids.includes(id)&&!conflict(s,[...p.hosts,id]))
        .sort((a,b)=>score(b)-score(a))
    }
    function joint(s,blocked){
      const k=s.network
      if(!k.plan){
        if(s.now>=k.nextJoint)propose(s)
        return
      }
      const p=k.plan,groups=p.kinds.map(kind=>s.clubs.groups[kind])
      if(groups.some((g,i)=>g?.created!==p.created[i]||!g.ids.includes(p.hosts[i]))||
        s.now-p.at>=6*DAY||conflict(s,p.ids||p.hosts))return cancel(s)
      if(s.now<p.due)return
      if(E.reputation.check(s,p,free))return
      if(!p.activity){
        if(!p.hosts.every(x=>free(s,x)))return
        p.activity=p.disagree?Object.keys(events).find(t=>!p.kinds.includes(t)):p.suggest
        p.place=events[p.activity][0]
        p.open=s.now
        const e=log(s,'agree',p.hosts,{kinds:p.kinds,activity:p.activity,changed:p.disagree})
        if(p.disagree)for(const id of p.hosts)feel(s,id,'compromise',e,
          '一开始，一个想'+events[p.suggest][1]+'，一个想'+events[p.other][1]+'。后来决定一起'+events[p.activity][1]+'，心里舒坦多了。',
          p.hosts.find(x=>x!==id))
      }
      if(!p.ids){
        for(let i=0;i<2;i++)for(const id of groups[i].ids){
          if(id===p.hosts[i]||p.signup[i].includes(id)||!free(s,id)||conflict(s,[...p.hosts,id]))continue
          if(E.clubs.interest(s,id,p.activity)||linked(s,id,p.hosts[i]))p.signup[i].push(id)
        }
        if(s.now-p.open<480)return
        const [left,right]=groups.map((g,i)=>chooseGuest(s,p,g,i))
        for(const a of left){
          const b=right.find(b=>!held(s,a,b))
          if(!b)continue
          p.ids=[...p.hosts,a,b]
          const e=log(s,'roster',p.ids,{hosts:p.hosts,kinds:p.kinds,activity:p.activity})
          for(const [i,list] of [left,right].entries())for(const id of list){
            if(p.ids.includes(id)){
              const turn=k.people[id]?.turn
              if(turn?.kind===p.kinds[i]&&turn.created===p.created[i]&&s.now-turn.at<=21*DAY){
                feel(s,id,'included',e,'这回给我留了位置。上次没去成的遗憾，好像淡了些。',p.hosts[i])
                delete k.people[id].turn
              }
            }else feel(s,id,'leftOut',e,'我报了名，每个圈只有一个同行名额，这次没轮到我，有点失落。下次还想争取一下。',p.hosts[i])
          }
          break
        }
        return
      }
      if(groups.some((g,i)=>!g.ids.includes(p.ids[i+2])))return cancel(s)
      if(blocked||p.ids.some(id=>!free(s,id)))return
      const slot=E.outings.slot(s,p)
      if(slot.why)return
      depart(s,{type:'joint',ids:p.ids,kinds:p.kinds,activity:p.activity,place:p.place},slot)
      delete k.plan
    }
    function pulse(s){
      const k=s.network
      if(!enabled(s)||k.trip||k.next>s.now||s.now%DAY<480||s.now%DAY>=1260)return
      k.next=s.now+12
      const blocked=s.outings?.trip||s.checkIns?.trip||s.buddies?.trip||s.influence?.trip||s.clubs.trip
      joint(s,blocked)
      if(!blocked&&!k.trip)introduce(s)
    }
    function arrive(s,a){
      const t=s.network.trip
      if(!t||a.outing!==t||a.place!==t.place)throw Error('集合地点有变。')
      set(a,'outWait',t.place,t.end,'等朋友到齐')
      if(!t.ids.every(id=>s.actors[id].mode==='outWait'&&s.actors[id].outing===t&&!s.actors[id].travel))return
      if(t.at!==s.now)throw Error('朋友抵达时间有变。')
      t.met=s.now
      const [x,y,z]=t.ids
      const lines=t.type==='intro'?['想让你和'+name(s,z)+'认识一下。','你好呀，我是'+name(s,y)+'。']:
        [events[t.activity][2],'好，今天两边的朋友都到齐了。']
      for(const id of t.ids){
        const b=s.actors[id]
        set(b,'outing',t.place,t.end,t.type==='intro'?'给朋友做介绍':'两圈联谊 · '+events[t.activity][1])
        b.scene={kind:'talk',time:s.now,place:t.place,who:[x,y],lines}
      }
    }
    function finish(s){
      const k=s.network,t=k.trip,[host,a,b]=t.ids
      const ok=t.met===t.at&&t.end===s.now&&t.ids.every(id=>{
        const x=s.actors[id]
        return x.outing===t&&x.mode==='outing'&&x.place===t.place&&!x.travel
      })
      if(ok&&t.type==='intro'&&strangers(s,a,b)){
        const e=E.log(s,'meet',[a,b],name(s,host)+'介绍'+name(s,a)+'和'+name(s,b)+'认识',
          {place:t.place,introducedBy:host})
        const info=log(s,'intro',t.ids,{proof:e.id,place:t.place,met:t.met})
        for(const id of [a,b]){
          const peer=id===a?b:a
          feel(s,id,'introduced',info,name(s,host)+'介绍我认识了'+name(s,peer)+'。下回遇见，我想先跟她打招呼。',peer)
        }
        feel(s,host,'bridge',info,'我给'+name(s,a)+'和'+name(s,b)+'牵了线，看到她们聊上了，真开心。')
      }else if(ok&&t.type==='joint'){
        const outcome={}
        if(t.activity==='play'){
          const hands=t.ids.map((id,i)=>E.social.play(s,s.actors[id],s.actors[t.ids[(i+1)%t.ids.length]]))
          const types=[...new Set(hands)]
          const win=types.length===2?types[E.social.result(...types)>0?0:1]:null
          outcome.hands=hands
          outcome.result=win==null?'这一局打平了。':t.ids.filter((id,i)=>hands[i]===win).map(id=>name(s,id)).join('、')+'赢了。'
        }
        const e=E.log(s,'joint',t.ids,t.kinds.map(E.clubs.title).join('和')+'一起'+events[t.activity][1],
          {place:t.place,activity:t.activity,...outcome})
        const info=log(s,'joint',t.ids,{proof:e.id,kinds:t.kinds,place:t.place,activity:t.activity,met:t.met,...outcome})
        for(const id of t.ids){
          const other=t.ids.filter(x=>x!==id).map(x=>name(s,x)).join('、')
          feel(s,id,'together',info,'和'+other+'一起'+events[t.activity][1]+'，两边的朋友总算聚到了一起。'+(outcome.result||''))
        }
      }
      if(ok)for(let i=0;i<t.ids.length;i++)for(const id of t.ids.slice(i+1)){
        const ids=[t.ids[i],id],key=pair(...ids)
        s.bonds[key]=Math.min(100,(s.bonds[key]||0)+1)
        E.friendLife.encounter(s,ids,'outing',t.place,t.serial)
      }
      if(t.type==='joint')k.nextJoint=s.now+4*DAY
      for(const id of t.ids){
        const x=s.actors[id]
        if(x.outing!==t)continue
        delete x.outing
        delete x.scene
        set(x,'rest',x.place,s.now+1,'和朋友道别')
      }
      delete k.trip
    }
    function answer(s,id,topic){
      const k=s.network,r=k.people[id],t=k.trip
      const first=topic==='mutual'
      if(topic==='socialLife'&&t?.ids.includes(id))return (t.met?'我们到齐了，在':'我正赶去')+B.places[t.place].name+'。'
      const e=first?r?.first:topic==='reaction'?r?.reaction:r?.last
      const later=e&&r.greeted?.at>e.at&&r.greeted.peer===e.peer?'后来我真的先去和她打了招呼。':''
      return e?stamp(e.at)+'。'+e.text+later:first?'我还没有经朋友介绍认识的新人。':'最近还没有这样的事。'
    }
    function describe(s,e){
      const [x,y,z]=e.ids.map(id=>name(s,id))
      if(e.type==='intro')return x+'在'+B.places[e.place].name+'介绍'+y+'和'+z+'认识。'
      if(e.type==='part')return x+'离开了'+E.clubs.title(e.club)+'。'
      const circles=e.kinds.map(E.clubs.title).join(' × ')
      if(e.type==='offer')return x+'约'+y+'一起张罗联谊，提议'+events[e.suggest][1]+'。'+(e.call?'约好'+stamp(e.call)+'起半小时内线上碰头。':'')
      if(e.type==='agree')return (e.changed?'商量后改为':'大家商定')+'一起'+events[e.activity][1]+'。'
      if(e.type==='miss')return circles+'这次没聚成。'
      const people=e.ids.map(id=>name(s,id)).join('、')
      if(e.type==='roster')return people+'约好一起'+events[e.activity][1]+'。'
      return circles+'在'+B.places[e.place].name+'联谊。'+people+'一起'+events[e.activity][1]+'。'+(e.result||'')
    }
    return {toggle,cancel,enabled,departed,prefer,greeted,pulse,arrive,finish,answer,describe}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayNetwork=create
})(globalThis)
