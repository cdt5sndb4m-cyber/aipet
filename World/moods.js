// Rebuild feelings from settled events and the resident's own wallet.
// Time decays on read; opening a card or asking again never changes a plan.
(function(root){
  'use strict'
  // strongest concern, preferred way to unwind, first-person voice
  const profiles={
    shen:['budget','pier','出港前总想多留一份余量。'],
    grok:['work','track','有事压着时，我想活动活动。'],
    qwen:['craft','pier','心里装的事，最容易跑到笔尖上。'],
    gemini:['friend','pier','有人陪我发会儿呆，就很开心呀。'],
    claude:['hurt','quiet','我习惯把没说完的话慢慢想一遍。'],
    gpt:['budget','track','把眼前的事理顺了，我才能放松。'],
    kimi:['friend','quiet','……有人惦记着，就算不说话也很好。'],
    glm:['work','quiet','脑子转得太久，我会把题放一放。'],
    doubao:['friend','plaza','我呀，想找个热闹的地方透透气！'],
    chengxi:['craft','pier','我喜欢等心里的潮水慢慢落下去。'],
    tangli:['friend','plaza','心事和面团一样，都得给它一点时间。'],
    wandeng:['work','quiet','忙完一班，我喜欢独自静一静。'],
    yuanbao:['budget','plaza','我想给明天的自己也留一点余裕。'],
    wenxin:['hurt','quiet','有些话说完了，回声还在。'],
    qianqian:['hurt','quiet','一张纸折过，再展开也会有印子。'],
    wenwen:['craft','pier','有了新发现，我就想赶快讲给人听！']
  }
  const reasons={
    difference:['hurt',-2,2],leftOut:['hurt',-3,3],apart:['friend',-2,3],
    compromise:['friend',2,2],included:['friend',3,3],introduced:['friend',3,3],bridge:['friend',2,2],together:['friend',3,3],
    pressure:['work',-3,2],hurt:['hurt',-4,3],care:['friend',3,2],
    repair:['friend',3,3],workpiece:['craft',3,3],volume:['craft',4,3],
    cheer:['friend',2,2],budget:['budget',-2,0]
  }
  function create(E,B){
    const {DAY,day,stamp,minutes}=E
    const enabled=(s,id)=>s.moods?.active&&Object.hasOwn(profiles,id)
    function note(s,id,kind,proof,text,peer){
      if(!enabled(s,id))return
      const row=s.moods.people[id]??={recent:{}}
      if(kind==='compromise'&&row.recent.difference?.peer===peer)delete row.recent.difference
      if(kind==='included')delete row.recent.leftOut
      if(kind==='repair'&&row.recent.hurt?.peer===peer)delete row.recent.hurt
      if(kind==='hurt'&&row.recent.repair?.peer===peer)delete row.recent.repair
      row.recent[kind]={kind,at:s.now,proof,text,peer}
    }
    function event(s,e){
      const id=e.who[0]
      if(!enabled(s,id))return
      const a=s.actors[id]
      if(e.kind==='pay'){
        const late=s.now-a.day*DAY-s.roster[id].end
        if(late>0)note(s,id,'pressure',e.id,'那班比平时晚了 '+late+' 分钟才收工，脑子还绷着。')
      }
      if(e.kind==='workpiece'&&a.album.at(-1)?.time===s.now)
        note(s,id,'workpiece',e.id,'《'+a.album.at(-1).title+'》终于做完了，心里挺踏实。')
    }
    function social(s,kind,lead,peer,proof){
      const save=(key,text)=>note(s,peer,key,proof,text,lead)
      if(kind==='clash')save('hurt','看稿时我还没讲完就被打断了，想起来还是有点失望。')
      if(kind==='repair')save('repair','朋友这次听我把话说完了，心里松快多了。')
      if(kind==='care')save('care','有朋友看出我需要歇一歇，心里暖了一下。')
      if(kind==='check')save('care','朋友还记得上回的事，特意来问我好些没有。')
      if(kind==='stroll')save('care','有人陪我走了一段路，心里轻快了一点。')
      if(kind==='kindness')save('care','朋友记着我的事，心里暖暖的。')
      if(kind==='cheer')save('cheer','合册后收到了朋友的祝贺，真高兴有人记得。')
    }
    function state(s,id){
      const a=s.actors[id],[trait,place,voice]=profiles[id]
      const row=s.moods.people[id],items=[]
      for(const e of Object.values(row?.recent||{})){
        const [key,value,days]=reasons[e.kind]
        const age=Math.floor((s.now-e.at)/DAY)
        if(age>=days)continue
        const weight=Math.sign(value)*(Math.abs(value)+(key===trait?2:0)-age)
        items.push({...e,weight})
      }
      // Never infer a failed purchase from a balance, or publish the amount.
      if(a.cash<=(trait==='budget'?6:4))items.push({kind:'budget',at:s.now,
        text:'手头有点紧，花钱得多想一下。',weight:trait==='budget'?-4:-2})
      items.sort((a,b)=>Math.abs(b.weight)-Math.abs(a.weight)||b.at-a.at)
      const good=items.find(e=>e.weight>0),bad=items.find(e=>e.weight<0)
      const extra=items.filter(e=>e!==good&&e!==bad)
      const score=(good?.weight||0)+(bad?.weight||0)+Math.sign(extra.reduce((n,e)=>n+e.weight,0))
      const mixed=good&&bad&&Math.abs(score)<=1
      const label=mixed?'喜忧参半':score>0?good.kind==='care'||good.kind==='repair'||good.kind==='cheer'||['compromise','included','introduced','bridge','together'].includes(good.kind)?'心里暖暖的':'有成就感':
        score<0?['hurt','difference','leftOut','apart'].includes(bad.kind)?'有点失落':bad.kind==='budget'?'有些挂心':'想缓一缓':'平静'
      const latest=items.filter(e=>e.kind!=='budget').sort((a,b)=>b.at-a.at)[0]
      return {trait,place,voice,label,score,good,bad,items:[...new Set([items[0],good,bad,latest])].filter(Boolean)}
    }
    function view(s,id){
      if(!enabled(s,id)||!E.residents.known(s,id))return
      const v=state(s,id),decision=s.moods.people[id]?.decision
      const change=decision&&s.now-decision.at<2*DAY?stamp(decision.at)+' · '+decision.line:''
      return {label:v.label,voice:v.voice,change,causes:v.items.map(e=>({
        time:e.kind==='budget'?'眼下':stamp(e.at),text:e.text
      }))}
    }
    function answer(s,id,plan){
      const v=view(s,id)
      if(!v)return '我现在想先自己待会儿，晚些再聊吧。'
      if(plan)return v.change?v.change.replace(' · ','，我')+'。':'最近两天没有记下特别的安排。'+v.voice
      const text=v.causes.map(e=>e.text).join('')
      return '我现在'+(v.label==='平静'?'心里挺平静的':v.label)+'。'+(text||'这会儿没什么特别挂心的。')+v.voice
    }
    function decide(s,a,kind,line){
      const row=s.moods.people[a.id]??={recent:{}}
      row.decision={at:s.now,kind,line}
    }
    function meal(s,a,choices,price,room){
      if(!enabled(s,a.id)||choices.length<2||a.cash>7)return
      const cheap=choices.reduce((b,k)=>price(k)<price(b)?k:b)
      const reserve=profiles[a.id][0]==='budget'?2:1
      if(cheap===choices[0]||a.cash-price(choices[0])>reserve)return
      const there=minutes(s,a.place,cheap,a),p=s.roster[a.id]
      const back=Math.max(...['home',p.work,a.date?.place,a.visit?.place].filter(Boolean).map(k=>minutes(s,cheap,k,a)))
      if(room<there+22+back+10||!s.stores[cheap].stock||!E.open(cheap,s.now+there))return
      choices[0]=cheap
      decide(s,a,'save','想留些余钱，选了价钱更低的'+B.places[cheap].name)
    }
    function leisure(s,a,room,walk){
      if(!enabled(s,a.id)||!a.worked||!a.practiced||a.place!=='home'||room<50||
        a.visit||a.date||a.outing||s.now%DAY>=1260||s.now%DAY<480)return
      const row=s.moods.people[a.id]
      if(row?.leisureDay===a.day)return
      const v=state(s,a.id)
      if(!v.score||v.bad?.kind==='budget'&&!v.good)return
      const n=E.needs(s,a)
      if(n.hunger>=56||n.energy<20)return
      const dest=v.place
      const outside=dest!=='quiet'&&(v.score>0||v.trait==='work')
      if(outside){
        if(E.weather(s)==='雨'||n.energy<=36||n.hunger>=48||!E.open(dest,s.now))return
        const there=minutes(s,a.place,dest,a),back=minutes(s,dest,'home',a)
        if(room<there+35+back+10||!E.open(dest,s.now+there+34))return
        decide(s,a,'air',(v.score>0?'心情不错':v.bad?.kind==='pressure'?'忙过一班':'有些心事')+'，动身去'+B.places[dest].name+'透透气')
        walk(s,a,dest,'visit')
      }else{
        const line=v.score<0?'有些心事，给自己留二十分钟安静一下':'心情不错，留二十分钟独享这份开心'
        decide(s,a,'space',line)
        E.set(a,'rest','home',s.now+20,line)
      }
      s.moods.people[a.id].leisureDay=a.day
      return true
    }
    function quiet(s,a){
      const d=s.moods?.people[a.id]?.decision
      return d?.kind==='space'&&a.mode==='rest'&&a.place==='home'&&s.now<d.at+20
    }
    function needsSpace(s,id){
      if(!enabled(s,id))return false
      const v=state(s,id)
      return v.score<=-2&&v.place==='quiet'
    }
    return {enabled,event,social,note,view,answer,meal,leisure,needsSpace,quiet}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayMoods=create
})(globalThis)
