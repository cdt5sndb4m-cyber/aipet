// A light in the watch-room window. The navigation beacon never changes.
// Only the public part of the two routes is shared. The keeper's existing
// shift, journey home and dinner plans remain authoritative.
(function(root){
  'use strict'
  const minute=60000
  function create(E){
    const C=E.city,T=E.teaTrail,P=E.presence,N=T.keeper,shop=T.shop
    const tower=C.venues.light,pier=C.venues.pier,watch='wandeng',D=E.DAY
    const home=C.route(shop,N.home),path=C.route(shop,pier)
    const fork=path.nodes.at(-2).d
    const coast=home.nodes.find(n=>n.street==='滨海步道')
    // Sightline halfway down the sea wall, not halfway through a bus ride.
    const bend=home.nodes[home.nodes.indexOf(coast)-1].d
    const shore=(bend+coast.d)/2
    const closeAt=t=>E.day(t)*D+N.end
    const enabled=s=>!!(s.timeline&&s.tailoring&&s.floor&&s.actors[watch])
    function route(s,close){
      const rain=E.weather(s,close)==='雨'
      const span=C.duration(home,rain),pace=home.distance/span
      return {close,rain,pace,at:close+Math.round(shore/pace),split:close+fork/pace,
        until:close+Math.ceil(path.distance/pace)}
    }
    // One visit to the window per evening, even if the screen is closed.
    // Retain the latest observation, never a simulated player response.
    function next(s){
      if(!enabled(s))return Infinity
      const close=closeAt(s.now)
      const at=route(s,close).at
      return at>s.now?at:route(s,close+D).at
    }
    function pass(s){
      const n=E.daily.status(s,N)
      if(!T.carrying(n)||n.point?.street!==coast.street)return
      const a=s.actors[watch],day=route(s,closeAt(s.now))
      const inside=a.mode==='work'&&a.place==='light'&&!a.travel
      const hand=inside&&E.daily.shifts.activity(s,a)
      const free=hand?.spot==='lantern'&&hand.task==='write'&&a.finish>s.now
      const kind=day.rain?'rain':!inside?'away':free?'signal':'rounds'
      s.floor.lantern={close:day.close,at:s.now,kind,inside,sky:E.weather(s),street:n.point.street}
    }
    function present(s){
      const x=s.floor?.lantern
      return x?.at===s.now?x:null
    }
    const waiting=s=>s.player.busy?.kind==='stroll'
    const offered=(s,close)=>T.known(s)||T.last(s.player.tea)?.close===close&&T.last(s.player.tea).counter
    function invitation(s,ms){
      const p=s.player
      if(!enabled(s)||!p.look||!T.atStall(s)||p.errand)return null
      const close=closeAt(s.now),left=close-s.now
      if(left<0||left>10||left===0&&ms>13000||!offered(s,close))return null
      if(left){
        const n=E.daily.status(s,N)
        if(n.mode!=='work'||n.task!=='serve'||n.spot!=='till')return null
      }
      const plan=route(s,close)
      if(plan.until>D*3650||!P.keeps(s,pier,plan.until))return null
      if(!T.carrying(E.daily.status(s,N,close))||
        !T.carrying(E.daily.status(s,N,plan.split)))return null
      return plan
    }
    function depart(s,ms=0){
      const p=s.player,x=route(s,s.now)
      if(p.site!==shop||p.room!==C.sites[shop].rooms[0].key||p.trip||
        !T.carrying(E.daily.status(s,N))||!P.keeps(s,pier,x.until))return false
      p.trip={from:shop,to:pier,since:s.now,until:x.until,stroll:{ms,pace:x.pace}}
      delete p.firstLook
      if(p.tea)p.tea.walked=true
      delete p.teapotPass
      p.room=p.site=null
      return true
    }
    function along(trip,t){
      const {stroll:g,since,until}=trip
      if(g.part&&t>=g.part.at){
        const {at,d}=g.part
        const left=path.distance-d
        const progress=Math.min(1,(t-at)/(until-at))
        // Find a little space after saying goodbye, then ease back to
        // walking pace along the pier. Don't change either endpoint.
        const lead=Math.min(left*.2,94)*Math.sin(Math.PI*progress)**2
        return d+left*progress+lead
      }
      const elapsed=Math.max(0,t-since),turn=fork/g.pace
      if(elapsed>=turn)return fork+(path.distance-fork)*Math.min(1,(elapsed-turn)/(until-since-turn))
      // If we stepped out a few seconds after her, catch up gradually.
      // The slope and position meet her pace at the end of the first minute.
      const late=g.ms/minute
      const d=elapsed<=late?0:elapsed<1?elapsed-late*((1-elapsed)/(1-late))**2:elapsed
      return g.pace*d
    }
    const point=(trip,t)=>C.point(path,along(trip,t)/path.distance)
    function angle(trip,t){
      const d=along(trip,t)
      const a=C.point(path,(d-44)/path.distance),b=C.point(path,(d+44)/path.distance)
      const tilt=.61*(b.x-a.x)/Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))
      // If a faster walker went ahead, the line between them turns from
      // east to south, west and finally north. Follow that continuous arc
      // rather than reversing sides at the westbound bend.
      const {part,pace}=trip.stroll
      if(!part||trip.until-trip.since>=Math.ceil(path.distance/pace))return tilt
      const start=Math.max(bend-32,part.d)
      const u=Math.max(0,Math.min(1,(d-start)/(fork+27-start)))
      return tilt+Math.PI*1.5*u*u*(3-2*u)
    }
    function pair(s,t){
      const p=s.player.trip
      if(!p?.stroll||p.stroll.part||along(p,t)>=fork)return false
      return T.carrying(E.daily.status(s,N,t))
    }
    function view(s,ms){
      const x=present(s),p=s.player
      if(!x||!p.look||p.busy)return null
      const t=s.now+ms/minute
      if(pair(s,t))return 'road'
      if(!p.trip&&p.site===tower&&p.room===C.sites[tower].rooms[0].key)return 'window'
      return null
    }
    function memory(s){
      const book=s.player.lantern
      if(!book)return null
      return (book.road?.at??-1)>(book.window?.at??-1)?book.road:book.window
    }
    function canWave(s,ms){
      const r=memory(s),x=present(s)
      if(!x||x.kind!=='signal'||r?.at!==s.now||r.side!==view(s,ms)||r.wave!=null||ms<r.ms)return false
      const a=s.actors[watch]
      return a.mode==='work'&&a.place==='light'&&!a.travel&&T.carrying(E.daily.status(s,N))
    }
    function label(s,ref){
      if(!enabled(s)||!s.player.look)return ''
      const p=s.player
      if(p.trip||p.site!==ref||p.room!==C.sites[ref]?.rooms[0].key)return ''
      if(ref===shop&&s.now<closeAt(s.now)&&T.known(s)){
        return '「我晚上七点收摊，顺着海堤回家。要去渡轮码头的话，差十分钟来等我吧。」'
      }
      if(ref===tower){
        const x=s.floor.lantern
        if(!x)return '窗台留着一个星形的印子。便签上画了把茶壶，旁边写着「等她收摊，再过几分钟」。'
        return ({rain:'雨点敲了一晚上。今天没看清海堤。',away:'窗台上空空的。',rounds:'核对闪光间隔。来不及到窗边。',
          signal:'一把壶。海堤上。画了两颗小星星。'})[x.kind]
      }
      return ''
    }
    // This is a draft. Only a sent, unambiguous first-person message
    // can connect the silhouette to this player. Replaying a save without
    // private messages leaves the same distant wave anonymous.
    const phrase='那天在海堤上挥手的是我。'
    function hello(s,id){
      const a=s.player.lantern?.answer
      if(id===watch&&a?.side==='window'&&a.at===s.now)
        return '叫我晚灯就行。你看，你一挥手，周姨就把壶举高了。'
    }
    function canTell(s,id){
      const a=s.player.lantern?.answer
      return id===watch&&a?.side==='road'&&a.told==null&&P.known(s,id)
    }
    function disclosure(text){
      return /^(?:那天|那晚|刚刚|刚才|今天|昨天|昨晚|今晚)?(?:在)?(?:海堤上?|周姨旁边)(?:朝你|向你|跟你|对你)?挥(?:了挥|了)?手的(?:那个|那个人|人)?(?:就)?是我[呀啊啦哦呢]?[。！!~～]*$/.test(text.replace(/[，, \t]/g,''))
    }
    function tell(s,id,text){
      if(canTell(s,id)&&disclosure(text))s.player.lantern.answer.told=s.now
    }
    // Only the on-duty watchkeeper knows what was visible from her
    // window. A figure down on the sea wall cannot be identified by name.
    function witness(s,id){
      if(id!==watch||!enabled(s))return
      const x=s.floor.lantern,a=s.player.lantern?.answer
      const latest=x?.inside?{when:E.stamp(x.at),view:x.kind}:null
      const c=s.player.contacts[watch]
      const response=a?{when:E.stamp(a.at),from:a.side,
        recognized:a.side==='window'&&!!c&&(c.since<a.at||c.since===a.at&&c.site===tower),
        ...(a.told!=null?{told:E.stamp(a.told)}:{})}:null
      if(!latest&&!response)return
      return {...(latest?{latest}:{}),...(response?{response}:{})}
    }
    function reply(s,id,text){
      if(id!==watch||!s.player.lantern||!/海堤|周姨|茶壶|小窗|那扇窗|星灯|挥手|晃了两下/.test(text)&&!disclosure(text))return
      const f=witness(s,id),wave=f?.response,duty=f?.latest
      if(/谁教|怎么学|为什么晃|周姨以前/.test(text))
        return '周姨教我的。我刚上班那会儿，她怕我把手灯举太高，指给我看哪扇窗对着海堤。'
      if(wave&&(/挥手|认出|看清|上次|那天/.test(text)||disclosure(text)||wave.when===duty?.when)){
        if(wave.from==='road'){
          if(wave.told){
            if(disclosure(text)&&wave.told===E.stamp(s.now))return '原来是你！那天只看清了周姨的壶，旁边那只手倒是挥得好起劲。'
            return '你后来告诉我，那只朝我挥的手是你的。那天离得远，我只认得周姨的壶。'
          }
          return '那天我认得周姨的壶。她旁边有人朝我挥手，隔得远，没看清脸。'
        }
        return wave.recognized?'你就站在我旁边呀。你一挥手，周姨就把茶壶举高了点。':
          '有人在我身边，朝海堤挥了挥手。那会儿还没来得及问名字。'
      }
      if(duty?.view==='rain')return '那晚只听见雨打在玻璃上。我没看清海堤上有谁。'
      if(duty?.view==='rounds')return '那会儿正对着表数闪光，没来得及到窗边。'
      if(duty?.view==='signal')return '窗边那盏星灯是我晃的。周姨走到海堤总要抬头看一眼。'
      return '那会儿我不在值班室，没看见。'
    }
    function apply(s,c){
      const p=s.player,{step,ms,close}=c
      if(!enabled(s)||!p.look)throw Error('请先在个人世界创建角色。')
      if(!Number.isInteger(ms)||ms<0||ms>=minute||close!==closeAt(s.now))throw Error('那一晚已经过去了。')
      if(step==='join'){
        const x=invitation(s,ms)
        if(!x)throw Error('这会儿不方便同行了。下次在茶摊碰面再问吧。')
        if(close>s.now){
          p.busy={kind:'stroll',since:s.now,until:close}
          return '等到 '+E.clock(close)+' 收摊，一起出门。'
        }
        const first=!T.known(s)
        if(!depart(s,ms))throw Error('追不上了，改天再一起走吧。')
        return first?'「叫我周姨就好，咱们顺路。」':'一起走到潮汐路。'
      }
      if(step==='cancel'){
        if(!waiting(s)||p.busy.until!==close)throw Error('现在没有在等她收摊。')
        p.busy=null
        return '你说临时有点事。周姨让你先忙。'
      }
      if(step==='part'){
        const t=s.now+ms/minute,r=p.trip
        if(!pair(s,t)||r.since!==close||t<close+r.stroll.ms/minute)throw Error('已经在路口分开了。')
        const d=along(r,t)
        r.stroll.part={at:t,d}
        r.until=Math.min(r.until,Math.ceil(t+(path.distance-d)/(r.stroll.pace*1.18)))
        return '你先往渡轮码头走，'+E.clock(r.until)+' 到。'
      }
      if(step==='look'){
        const side=view(s,ms),x=present(s)
        if(!side||x.close!==close||p.lantern?.[side]?.close===close)throw Error('已经错过那一眼了。')
        const book=p.lantern??={}
        const other=book[side==='road'?'window':'road']
        book[side]={...x,side,ms,knowsLamp:P.known(s,watch),knowsKeeper:T.known(s),
          other:!!other&&other.kind==='signal',turned:p.tea?.first?.close===close}
        return side==='road'?'周姨抬起了头。':'从窗边望向海堤。'
      }
      if(step==='wave'){
        if(!canWave(s,ms))throw Error('已经看不到彼此了。')
        const r=memory(s)
        r.wave=ms
        p.lantern.answer={at:r.at,side:r.side}
        return r.side==='road'?'你替周姨挥了挥手。':'你朝海堤挥了挥手。'
      }
      throw Error('同行动作无效。')
    }
    return {tower,pier,watch,fork,route,closeAt,next,pass,present,waiting,invitation,
      depart,along,point,angle,pair,view,memory,canWave,label,witness,hello,canTell,phrase,tell,reply,apply}
  }
  if(typeof module==='object')module.exports=create
  else root.createWindowLantern=create
})(globalThis)
