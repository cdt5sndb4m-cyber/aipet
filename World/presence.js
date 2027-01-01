// 所有端用同一套到场条件。查看地图和联系朋友本身不会移动玩家。
(function(root){
  'use strict'
  const catalog=typeof module==='object'?require('./catalog.js'):root.BayCatalog
  const F=typeof module==='object'?require('./fixtures'):root.BayFixtures
  function createPresence(api){
    const {city:C,clock,weather,log,message}=api
    const home='boli88_2102'
    function player(){
      return {name:'新住户',site:C.doors[home].site,room:home,trip:null,busy:null,contacts:{},
        cash:60,items:[],ledger:{},pages:[],published:0,coat:0}
    }
    // 身份仅由玩家本人设置，称呼不会从脸、穿着或玩家名推断。
    const genders={unspecified:'不说明',male:'男',female:'女',nonbinary:'非二元'}
    function identity(value){
      if(!value||typeof value!=='object'||Array.isArray(value))throw Error('请检查身份设置')
      const {gender,mode,nickname}=value
      if(typeof gender!=='string'||!Object.hasOwn(genders,gender)||!['auto','name','custom'].includes(mode)||
        !Object.hasOwn(value,'gender')||!Object.hasOwn(value,'mode')||Object.keys(value).length!==(mode==='custom'?3:2))
        throw Error('请检查性别和称呼')
      if(mode==='custom'){
        if(!Object.hasOwn(value,'nickname')||typeof nickname!=='string'||!/^[\p{L}\p{N}·]{1,10}$/u.test(nickname))
          throw Error('请用 1 到 10 个汉字、字母或数字填写称呼')
        return {gender,mode,nickname}
      }
      return {gender,mode}
    }
    function callName({identity:i,name}){
      if(i?.mode==='custom')return i.nickname
      if(i?.mode==='auto')return name+({male:'先生',female:'女士'}[i.gender]||'')
      return name
    }
    function pronoun(player){
      return {male:'他',female:'她',nonbinary:'TA'}[player.identity?.gender]||null
    }
    function locate(s,id='player'){
      if(id==='player'){
        const {site,room,trip,busy}=s.player
        if(trip?.run){
          const point=api.groceries.transit.phase(trip,s.now)
          return {mode:point.mode,site:null,room:null,point}
        }
        if(trip){
          return {mode:'walk',site:null,room:null,point:walkPoint(trip,s.now),
            ...(trip.potluck?{basket:true}:{})}
        }
        if(busy?.kind==='supper'||busy?.kind==='potluck')
          return {...F.atHome(s.now-busy.since,busy),site,room,point:C.sites[site]}
        return {mode:busy?.kind||'free',site,room,point:C.sites[site],...(busy?.kind==='dine'?api.daily.diner(s,busy):busy?.kind==='share'?{spot:'seat0',task:'dine'}:{})}
      }
      const a=s.actors[id]
      if(a){
        const door=a.travel?null:C.roomFor(s,id,a.place)
        return {mode:a.mode,site:door?.site||null,room:a.mode==='ring'?null:door?.key||null,point:C.position(s,a),...api.daily.actor(s,a)}
      }
      const n=C.staff.find(n=>n.id===id)
      if(!n)throw Error('没有这位居民')
      const st=api.daily.status(s,n)
      const door=st.mode==='home'?n.homeRoom:st.site?C.sites[st.site].rooms[0]:null
      return {...st,site:door?.site||null,room:door?.key||null,point:st.point||C.sites[st.site]}
    }
    function walkPoint(trip,t){
      if(trip.stroll)return api.lantern.point(trip,t)
      return C.point(C.route(trip.from,trip.to),(t-trip.since)/(trip.until-trip.since))
    }
    function describe(s,t=s.now){
      const p=s.player
      if(api.lantern.waiting(s))return '在礁石茶摊等周姨，'+clock(p.busy.until)+' 一起出发'
      if(p.trip?.stroll){
        const road=walkPoint(p.trip,t).street
        return api.lantern.pair(s,t)?road+' · 和周姨走一段，'+clock(p.trip.until)+' 到渡轮码头':
          road+' · 前往渡轮码头，'+clock(p.trip.until)+' 到'
      }
      if(p.trip?.potluck)return '带菜去'+s.roster[p.trip.potluck.id].name+'家 · '+locate(s).point.street+'，'+clock(p.trip.until)+' 到'
      if(p.trip?.run)return api.groceries.transit.label(p.trip,s.now)+' · '+clock(p.trip.until)+' 到'+C.sites[p.trip.to].title
      if(p.trip)return locate(s).point.street+' · 前往'+C.sites[p.trip.to].title+'，'+clock(p.trip.until)+' 到'
      const here=p.site===C.venues.bookshop&&!C.onDuty(p.site,s.now)?C.sites[p.site].address+' · 书屋橱窗前':
        p.room?C.address(C.doors[p.room]):C.sites[p.site].address+' · 楼下'
      if(!p.busy)return here
      if(p.busy.kind==='supper'||p.busy.kind==='potluck')return here+' · '+locate(s).label+'，'+clock(p.busy.until)+' 吃完'
      if(p.busy.kind==='dine')return here+' · '+(p.busy.seat<2?'一':'二')+'桌 · '+api.daily.diner(s,p.busy).label+
        (s.now<p.busy.served?'，'+clock(p.busy.served)+' 上菜':'，'+clock(p.busy.until)+' 吃完')
      if(p.busy.kind==='sketch')return here+' · 正在画《'+api.sketches.views[p.site][0]+'》，'+clock(p.busy.until)+' 完成'
      return here+' · 和'+s.roster[p.busy.id].name+({coach:'练习',share:'吃饭',attend:'见面',host:'看合照'})[p.busy.kind]+'到 '+clock(p.busy.until)
    }
    function ensureFree(s){
      if(s.player.trip||s.player.busy)throw Error(describe(s))
    }
    function plan(s,to){
      ensureFree(s)
      if(typeof to!=='string'||!Object.hasOwn(C.sites,to))throw Error('门牌无效')
      const path=C.route(s.player.site,to),minutes=C.duration(path,weather(s)==='雨')
      return {path,minutes,arrival:s.now+minutes}
    }
    const late=(s,site,until,date)=>until+C.duration(C.route(site,C.venues[date.place]),weather(s,until)==='雨')>date.at
    const keeps=(s,site,until)=>s.ids.every(id=>!s.actors[id].date||!late(s,site,until,s.actors[id].date))
    function leaveBy(s,to,at){
      const {path}=plan(s,to)
      // 凌晨五点可能换天气，按实际出发时的路况倒推。
      const slow=C.duration(path,true)
      for(let t=at;t>=Math.max(s.now,at-slow);t--){
        if(t+C.duration(path,weather(s,t)==='雨')<=at)return t
      }
      return s.now
    }
    function arrive(p,to){
      const b=C.sites[to]
      p.site=to
      p.room=b.kind==='home'?null:b.rooms[0].key
      p.trip=null
    }
    function depart(s,to,fast){
      if(s.timeline&&fast)throw Error('请通过游戏时钟结算行程')
      const p=s.player,{minutes,arrival}=plan(s,to)
      if(!minutes)return '已经到达'+C.sites[to].address
      if(arrival>api.DAY*3650)throw Error('行程超出世界时间范围')
      p.trip={from:p.site,to,since:s.now,until:arrival}
      p.site=p.room=null
      // Remember the face visible when the player set out. Derive it
      // during replay as well, without reserving a seat or an encounter.
      delete p.firstLook
      if(s.tailoring&&minutes<5&&!p.errand&&!Object.keys(p.contacts).length){
        const peer=outings(s)[0]
        if(peer)p.firstLook={id:peer.id,site:to,until:peer.until+2}
      }
      if(!fast)return '预计 '+clock(arrival)+' 到达'
      api.advance(s,arrival)
      return '已到达'+C.sites[to].address
    }
    function settle(s){
      const p=s.player
      if(p.firstLook&&(s.now>=p.firstLook.until||p.firstLook.site!==(p.trip?.to||p.site)))delete p.firstLook
      if(p.trip?.until===s.now){
        const {to,potluck}=p.trip
        api.teaTrail.arrive(s)
        arrive(p,to)
        if(potluck)api.potluck.start(s,potluck)
      }
      if(p.busy?.until===s.now){
        if(api.lantern.waiting(s))api.lantern.depart(s)
        else if(p.busy.kind==='host')api.doorstep.finish(s)
        else if(p.busy.kind==='sketch')api.sketches.finish(s,p.busy)
        else if(p.busy.kind==='potluck')api.potluck.finish(s,p.busy)
        else if(p.busy.kind==='supper'){
          if(p.busy.note)api.potluck.practiced(s,p.busy)
          p.suppers=(p.suppers||0)+1
          log(s,'supper',[],p.name+'在 2102 室做了一份'+F.course(p.busy).dish+'，吃完收好了碗筷。',{site:p.site})
        }
        else if(C.sites[p.site].kind==='home')p.room=null
        p.busy=null
      }
    }
    const known=(s,id)=>Object.hasOwn(s.player.contacts,id)
    // 公开纸条永远不指向私人住址。出门、赶路、回家时只显示平常去的公共门牌。
    const publicActivity=mode=>['rest','practice','work','eat','folio','cinema'].includes(mode)
    function hint(s,id){
      const p=s.roster[id],a=s.actors[id],usual=p.work!=='home'
      const publicNow=!!(!a.travel&&a.place!=='home'&&publicActivity(a.mode)&&api.open(a.place,s.now))
      return {site:C.venues[publicNow?a.place:usual?p.work:p.hobby],publicNow,usual}
    }
    // Only advertise an encounter at a public venue. It is an estimate,
    // never a reservation: the resident and player keep their own plans.
    function chance(s,id){
      const {site,publicNow}=hint(s,id),p=s.player,a=s.actors[id]
      if(!publicNow||p.busy||p.trip&&p.trip.to!==site)return null
      const arrival=p.trip?.until??plan(s,site).arrival
      const closes=catalog.places[a.place].close
      const until=closes!=null&&closes<api.DAY?
        Math.min(a.next,s.now-s.now%api.DAY+closes):a.next
      return {site,arrival,until,minutes:arrival-s.now,likely:arrival<until&&!!api.open(a.place,arrival)}
    }
    function outings(s){
      if(s.player.busy)return []
      const rows=new Map()
      for(const id of s.ids){
        const r=chance(s,id)
        if(!r?.likely)continue
        const peer={...r,id,known:known(s,id)},other=rows.get(r.site)
        if(!other||!peer.known&&other.known||peer.known===other.known&&peer.until>other.until)
          rows.set(r.site,peer)
      }
      return [...rows.values()].sort((a,b)=>Number(a.known)-Number(b.known)||a.minutes-b.minutes||b.until-a.until)
    }
    function requireHere(s,id){
      ensureFree(s)
      const at=locate(s,id),p=s.player
      if(!at.room||p.site!==at.site)throw Error('需要亲自到场，先走到对方所在的门牌。')
      // 住宅只能在门口认识，进入房间由居民的具体活动授权。
      if(C.sites[at.site].kind!=='home' && p.room!==at.room)throw Error('请先到同一个房间')
      return at
    }
    function introduce(s,id){
      if(known(s,id))throw Error('已经认识了')
      const {site,room,mode}=requireHere(s,id)
      const a=s.actors[id],resident=s.roster[id]
      if(!a)throw Error('没有这位居民')
      const atHome=a.place==='home'
      if(atHome?mode!=='rest'||s.now%1440<480||s.now%1440>=1320:
        !publicActivity(mode)||!api.open(a.place,s.now))
        throw Error(atHome?'没有人应门。白天有空时再来敲门吧。':'对方正忙，过会儿再打招呼吧。')
      const where=atHome?C.sites[site].address+'的门口':C.sites[site].title
      const event=log(s,'intro',[id],'你和'+resident.name+'在'+where+'交换了联系方式',{site,room})
      delete s.player.firstLook
      s.player.contacts[id]={since:s.now,site,source:event.id}
      const page=s.player.pages.find(x=>x.who.includes(id))
      const greeting=page?'我看过你画《'+page.title+'》，还记得吗？':atHome?'原来你也住这附近。':
        mode==='folio'?'我想先把这本样册翻完，一会儿再聊。':mode==='cinema'?'等我把片尾看完呀。':
        mode==='work'?'我还在忙，收工后再聊。':'很高兴碰到你。'
      const first=api.lantern.hello(s,id)||catalog.introduction(resident)
      const name=callName(s.player)
      message(a,s.now,first?name+'，'+first+(page?' '+greeting:''):name+'，你好，我是'+resident.name+'。'+greeting)
      return '认识了'+resident.name
    }
    function engage(s,a,kind){
      const r=C.roomFor(s,a.id,a.place)
      s.player.site=r.site
      s.player.room=r.key
      s.player.busy={id:a.id,kind,until:a.next}
    }
    // 历史档可能在异地完成过互动，保留历史结果，仅接续还在进行的活动。
    function migrate(s){
      for(const c of s.commands){
        if(s.ids.includes(c.id)&&c.type!=='moveIn'&&!known(s,c.id))
          s.player.contacts[c.id]={since:c.time,site:null,source:null}
      }
      const a=s.ids.map(id=>s.actors[id]).find(a=>a.mode==='coach'||a.mode==='together'||(a.mode==='empty'&&a.follow))
      if(a)engage(s,a,a.mode==='coach'?'coach':a.place==='home'?'share':'attend')
    }
    return {player,genders,identity,callName,pronoun,locate,walkPoint,describe,ensureFree,plan,late,keeps,leaveBy,depart,settle,known,hint,chance,outings,requireHere,introduce,engage,migrate,home}
  }
  if(typeof module==='object')module.exports=createPresence
  else root.createBayPresence=createPresence
})(globalThis)
