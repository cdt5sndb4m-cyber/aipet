// Shared experiences are rebuilt from the simulation. No private player
// messages, wall clock or future appointments count as time together.
(function(root){
  'use strict'
  const F=typeof module==='object'?require('./fixtures.js'):root.BayFixtures
  // Fictional birthdays, numbered from 1 in the town's twelve-week calendar.
  const birthdays={shen:4,grok:11,qwen:17,gemini:22,claude:28,gpt:34,kimi:39,glm:44,
    doubao:49,chengxi:54,tangli:60,wandeng:65,yuanbao:70,wenxin:75,qianqian:80,wenwen:83}
  const member=id=>Object.hasOwn(birthdays,id)
  function create(E,B,walk){
    const {DAY,day,pair,stamp}=E
    const activeTime=s=>(s.buddies.paused??s.now)-s.buddies.skipped
    const gap=(s,r)=>Math.max(0,Math.floor((activeTime(s)-r.seen)/DAY))
    const warmth=(s,r)=>Math.max(0,r.warmth-2*Math.floor(gap(s,r)/7))
    const find=(s,a,b)=>s.buddies?.pairs[pair(a,b)]
    const held=(s,a,b)=>E.feelings.holds(s,s.actors[a],s.actors[b])
    const birthday=(id,d)=>birthdays[id]-1+84*Math.floor((d-birthdays[id]+1)/84)
    const regular=r=>r.meals>=2
    const hobby=r=>r.reviews||r.activities>=2
    const close=r=>r.days>=4&&(r.support||r.album||r.parties>=2)
    function switchOn(s,on){
      const k=s.buddies??={pairs:{},birthdays:{},busy:{},history:[],skipped:0}
      if(on&&k.paused!=null){
        k.skipped+=s.now-k.paused
        delete k.paused
      }
      if(!on){
        k.paused=s.now
        delete k.queue
      }
      if(on)k.since=s.now
      k.active=on
      return on?'从今天起，朋友们会记住一起度过的日子。':'暂停新记录和邀约。已经出发的聚会会走完。'
    }
    function preference(s,id,other){
      const r=find(s,id,other)
      if(!r||held(s,id,other))return 0
      const heat=warmth(s,r)
      if(heat<3||gap(s,r)>=7)return -Math.min(12,Math.floor(gap(s,r)/7)*4)
      return heat+(close(r)?4:0)+(hobby(r)?3:0)
    }
    function mealWeight(s,id,peer){
      if(!s.buddies?.active)return 0
      const r=find(s,id,peer)
      return r&&regular(r)&&gap(s,r)<7&&warmth(s,r)>=3&&!held(s,id,peer)?8:0
    }
    function encounter(s,ids,kind,place,proof){
      const k=s.buddies
      if(!k?.active||ids.length!==2||ids[0]===ids[1]||!ids.every(member)||!B.places[place]||
         place==='home'||ids.some(id=>s.actors[id].place!==place||s.actors[id].travel))return
      const key=pair(...ids),d=day(s.now)
      const r=k.pairs[key]??={ids:ids.slice(),first:s.now,firstPlace:place,days:0,seen:activeTime(s),
        warmth:0,meals:0,activities:0,reviews:0,parties:0}
      if(r.lastDay!==d){
        const distance=gap(s,r)
        if(distance>=7){
          r.reunion={at:s.now,days:distance,place}
          if(kind==='meet'&&s.chatter?.active)E.chatter.reunion(s,ids,place,distance,proof)
        }
        r.warmth=Math.min(8,warmth(s,r)+2)
        r.lastDay=d
        r.days++
      }
      r.seen=activeTime(s)
      r.last=s.now
      if(kind==='meal'&&r.mealDay!==d){
        r.mealDay=d
        r.meals++
        r.mealPlace=place
      }
      if(kind==='review'&&r.reviewDay!==d){r.reviewDay=d;r.reviews++}
      if((kind==='outing'||kind==='review'||kind==='meet'&&ids.some(id=>s.actors[id].mode==='practice'))&&r.activityDay!==d){
        r.activityDay=d
        r.activities++
        r.activityPlace=place
      }
      if(kind==='care')r.support={at:s.now,proof}
      if(kind==='party')r.parties++
      if(r.days<2||held(s,...ids))return
      // On a second meeting both share their calendar dates. Only one
      // unfinished joint album per person, with new work on each side.
      r.told??=s.now
      if(s.memoir?.active)E.memoir.encounter(s,r,kind,place,proof)
      if(!r.album&&!r.wish&&!ids.some(id=>k.busy[id])&&(hobby(r)||regular(r)||r.days>=3)){
        r.wish={since:s.now,start:activeTime(s),pages:{},title:hobby(r)?'两个人的小展览':regular(r)?'同桌时光册':'海湾双人手记'}
        for(const id of ids)k.busy[id]=key
      }
    }
    function piece(s,a,record){
      const k=s.buddies,w=k.pairs[k.busy[a.id]]?.wish,p=a.album.at(-1)
      if(!w||p?.time!==s.now||s.now<=w.since)return
      w.pages[a.id]??={at:s.now,title:p.title,proof:record.id}
    }
    // Inspect the overlap when the first customer leaves. A seat or an
    // unpaid order alone can't produce a shared meal.
    function table(s,a){
      const b=Object.values(s.actors).find(x=>x!==a&&x.mode==='eat'&&x.dining&&x.next>=s.now&&F.sameTable(a.dining,x.dining))
      if(!b||!member(a.id)||!member(b.id)||!s.bonds[pair(a.id,b.id)])return
      if(a.ate<a.dining.sat||b.ate<b.dining.sat)return
      if(s.now-Math.max(a.ate,b.ate,a.dining.sat,b.dining.sat,s.buddies.since)<8)return
      encounter(s,[a.id,b.id],'meal',a.place)
    }
    function invite(s){
      const k=s.buddies,d=day(s.now),list=[]
      for(const [key,r] of Object.entries(k.pairs)){
        if(!r.told||held(s,...r.ids))continue
        const [a,b]=r.ids
        for(const id of r.ids){
          const date=birthday(id,d)
          if(date>=day(r.told)&&d-date<=2&&k.birthdays[id]!==date&&warmth(s,r)>=3)
            list.push({kind:'birthday',date,key,ids:[id===a?b:a,id],priority:40+warmth(s,r)})
        }
        const w=r.wish
        if(w&&w.pages[a]&&w.pages[b]&&activeTime(s)-w.start>=7*DAY)
          list.push({kind:'album',key,ids:[a,b],priority:25})
        const weeks=Math.floor((d-day(r.first))/28)
        const date=day(r.first)+weeks*28
        if(weeks&&d-date<=2&&r.mark!==date&&r.days>=3)
          list.push({kind:'anniversary',key,date,ids:[b,a],priority:10+Math.min(8,gap(s,r))})
      }
      return list.sort((a,b)=>b.priority-a.priority)
    }
    function pulse(s){
      const k=s.buddies,d=day(s.now)
      if(k.trip||k.today===d||s.now%DAY<510||s.now%DAY>=1260||s.outings?.trip||s.checkIns?.trip)return
      if(k.queue?.day!==d)k.queue={day:d,items:invite(s),next:s.now}
      if(s.now<k.queue.next||!k.queue.items.length)return
      k.queue.next=s.now+20
      for(const q of k.queue.items){
        if(held(s,...q.ids))continue
        const place=q.kind==='album'||E.weather(s)==='雨'?'books':'plaza'
        const ids=q.ids.slice(),slot=E.outings.slot(s,{ids,place})
        if(slot.why){q.why=slot.why;continue}
        if(q.kind!=='album'){
          const guest=s.ids.find(id=>!ids.includes(id)&&ids.every(peer=>{
            const r=find(s,id,peer)
            return r?.told&&warmth(s,r)>=3&&!held(s,id,peer)
          })&&!E.outings.slot(s,{ids:[...ids,id],place}).why)
          if(guest)ids.push(guest)
        }
        const trip=k.trip={...q,ids,place,...E.outings.slot(s,{ids,place}),since:s.now,serial:'gather/'+s.now}
        delete trip.why
        k.today=d
        delete k.queue
        for(const id of ids)s.actors[id].outing=trip
        for(const id of ids)walk(s,s.actors[id],place,'gather')
        return
      }
    }
    function arrive(s,a){
      const t=s.buddies.trip
      if(a.outing!==t||a.place!==t.place)throw Error('聚会地点有变。')
      E.set(a,'outWait',t.place,t.end,'等朋友来小聚')
      if(!t.ids.every(id=>s.actors[id].mode==='outWait'&&s.actors[id].outing===t))return
      if(s.now!==t.at)throw Error('聚会抵达时间不一致。')
      t.met=s.now
      const [lead,peer]=t.ids
      const lines=t.kind==='birthday'?['生日快乐！这次我来张罗。','你还记得我的生日呀。']:
        t.kind==='album'?['把咱们做的两页放在一起吧。','好，今天就把这一册装订起来。']:
        ['还记得咱们那天在哪儿碰到的吗？','记得，在'+B.places[s.buddies.pairs[t.key].firstPlace].name+'。']
      for(const id of t.ids){
        const x=s.actors[id]
        E.set(x,'outing',t.place,t.end,t.kind==='birthday'?'给'+s.roster[peer].name+'过生日':t.kind==='album'?'和朋友一起装订作品':'和朋友过纪念日')
        x.scene={kind:'talk',time:s.now,place:t.place,who:[lead,peer],lines}
      }
      if(s.memoir?.active)E.memoir.anniversary(s,t,s.buddies.pairs[t.key])
    }
    function finish(s){
      const k=s.buddies,t=k.trip,r=k.pairs[t.key],people=t.ids.map(id=>s.actors[id])
      if(t.met===t.at&&people.every(a=>a.outing===t&&a.mode==='outing'&&!a.travel&&a.place===t.place)){
        const [lead,peer]=t.ids
        let topic
        if(t.kind==='birthday'){
          k.birthdays[peer]=t.date
          topic='给'+s.roster[peer].name+(day(s.now)>t.date?'补过了生日':'过了生日')
        }else if(t.kind==='anniversary'){
          r.mark=t.date
          topic='纪念了第 '+(day(r.first)+1)+' 天在'+B.places[r.firstPlace].name+'的那次相遇'
        }else{
          r.album={...r.wish,at:s.now}
          topic='一起装订了《'+r.album.title+'》'
          for(const id of r.ids)delete k.busy[id]
          delete r.wish
        }
        const withFriends=t.ids.slice(t.kind==='birthday'?2:1).map(id=>s.roster[id].name).join('、')
        const text=s.roster[lead].name+'组织小聚，'+(withFriends?'和'+withFriends:'')+'在'+B.places[t.place].name+topic
        const e=E.log(s,'gather',t.ids,text,{place:t.place,occasion:t.kind})
        k.history.unshift({...t,end:s.now,proof:e.id})
        if(k.history.length>36)k.history.pop()
        for(let i=0;i<t.ids.length;i++)for(const b of t.ids.slice(i+1)){
          const ids=[t.ids[i],b],key=pair(...ids)
          s.bonds[key]=Math.min(100,(s.bonds[key]||0)+1)
          E.friendLife.encounter(s,ids,'party',t.place,e.id)
        }
        if(s.moods)for(const id of t.ids)E.moods.note(s,id,'cheer',e.id,
          t.kind==='album'?'我们一起把作品装订好了，想再翻一遍。':'和朋友聚了一会儿，心里很暖。')
      }
      for(const a of people)if(a.outing===t){
        delete a.outing
        delete a.scene
        E.set(a,'rest',a.place,s.now+1,'刚和朋友道过别')
      }
      delete k.trip
    }
    function view(s,id){
      const k=s.buddies
      if(!k||!member(id)||!E.residents.known(s,id))return
      const name=x=>x===id?'我':E.residents.known(s,x)?s.roster[x].name:'一位朋友'
      const history=t=>{
        const [a,b]=t.ids,r=k.pairs[t.key]
        const topic=t.kind==='album'?'一起装订《'+(r.album||r.wish).title+'》':t.kind==='birthday'?
          '给'+name(b)+(day(t.at)>t.date?'补过生日':'过生日'):'纪念第 '+(day(r.first)+1)+' 天的相遇'
        if(t.kind==='birthday')return name(a)+(t.ids[2]?'约上'+name(t.ids[2]):'')+'在'+B.places[t.place].name+topic
        return name(a)+'约'+t.ids.slice(1).map(name).join('、')+'在'+B.places[t.place].name+topic
      }
      const trip=k.trip?.ids.includes(id)?k.trip:null
      const recent=k.history.find(t=>t.ids.includes(id))
      const next=k.active&&k.queue?.day===day(s.now)&&k.queue.items.find(t=>t.ids.includes(id))
      const waiting=next?(next.kind==='album'?'想一起装订作品':next.kind==='birthday'?'想约一次生日小聚':'想纪念相遇的日子')+'，还在等大家都有空。':''
      const party=trip?(trip.met?'正在小聚':'正在赴约')+'。'+history(trip)+'。':waiting
      const memory=recent?stamp(recent.end)+'，'+history(recent)+'。':''
      const rows=[]
      for(const other of s.ids){
        const r=find(s,id,other)
        if(!r?.told||!E.residents.known(s,other))continue
        const peer=name(other),h=warmth(s,r),days=gap(s,r),roles=[]
        if(regular(r))roles.push('固定饭搭子')
        if(hobby(r))roles.push('兴趣伙伴')
        if(close(r))roles.push('知心朋友')
        const distant=h<3||days>=7,conflict=held(s,id,other)
        const label=conflict?'有些话没说开':distant?'最近疏远了':r.reunion&&day(s.now)-day(r.reunion.at)<7?'重新走近了':'常来往'
        const relation=peer+'和我'+(roles.length?(distant?'以前是':'是')+roles.join('、'):'见过好几回')+'。'+
          (conflict?'还有些话没说开。':days>=7?'有 '+days+' 天没碰面了。':r.reunion?'隔了 '+r.reunion.days+' 天，我们在'+B.places[r.reunion.place].name+'又碰到了。':'')
        const date=birthday(other,day(s.now)-1)+84
        const dates='第 '+(day(r.first)+1)+' 天在'+B.places[r.firstPlace].name+'记下'+(s.memoir?'手账中的第一次相遇。':'第一次相遇。')+'第 '+(date+1)+' 天是'+peer+'的生日。'
        const w=r.wish||r.album
        let wish=''
        if(r.album)wish=stamp(w.at)+'，我和'+peer+'把《'+w.pages[id].title+'》和《'+w.pages[other].title+'》合成了《'+w.title+'》。'
        else if(w)wish='我和'+peer+'想一起做《'+w.title+'》。'+(w.pages[id]?'我的《'+w.pages[id].title+'》做好了。':'我还得完成一件新作品。')+
          (trip?.key===pair(id,other)&&trip.kind==='album'?'今天约好一起装订。':'')
        rows.push({other,peer,relation,label,dates,wish,complete:!!r.album,roles,days:r.days,meals:r.meals,activities:r.activities,
          rank:(r.wish?50:0)+(r.album?12:0)+h+roles.length*5,last:r.last})
      }
      rows.sort((a,b)=>b.rank-a.rank||b.last-a.last)
      return {rows,party,memory}
    }
    function answer(s,id,kind,peer){
      const v=view(s,id)
      if(!v)return '还没记下这样的事。'
      if(kind==='gather')return (v.party+v.memory)||'最近还没聚过。'
      if(kind==='albumWish'&&peer)return v.rows.find(x=>x.peer===peer)?.wish||'还没有约好一起做什么。'
      if(kind==='albumWish')return (v.rows.find(x=>x.complete)||v.rows.find(x=>x.wish))?.wish||'还没有约好一起做什么。'
      const best=v.rows.filter(x=>x.roles.length&&x.label!=='最近疏远了'&&x.label!=='有些话没说开')
        .sort((a,b)=>Number(b.roles.includes('知心朋友'))-Number(a.roles.includes('知心朋友'))||b.days-a.days)[0]
      if(!best)return v.rows[0]?.relation||'慢慢熟悉吧，等多见几次再说。'
      const r=find(s,id,best.other)
      const why=r.support?'她和我之间有过互相照应的时候。':r.album?'我们一起装订过《'+r.album.title+'》。':
        regular(r)?'我们已经有 '+r.meals+' 天坐在同一桌吃饭了。':'我喜欢和她一起做点东西。'
      return best.relation+why
    }
    return {switchOn,preference,mealWeight,encounter,piece,table,pulse,arrive,finish,view,answer}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayBuddies=create
})(globalThis)
