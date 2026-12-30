// 只在同一段人行道上、行走方向相反、同时经过同一点时打招呼。
// 寻路计时用街网里程。地形投影只在确定相遇后用来摆放人物。
(function(root){
  'use strict'
  const minute=60000
  function leg(nodes,i,start,rate){
    const a=nodes[i-1],b=nodes[i],d=b.d-a.d
    if(!(d>0))return null
    return {x:a.x,y:a.y,length:d,dx:(b.x-a.x)/d,dy:(b.y-a.y)/d,street:b.street,
      begin:start+a.d/rate,end:start+b.d/rate,rate}
  }
  // A and B use the same time unit, including fractional minutes. At the
  // beginning of their common interval take the signed separation along
  // A. Only add the two speeds on an actual head-on segment.
  function crossing(a,b){
    const lo=Math.max(a.begin,b.begin),hi=Math.min(a.end,b.end)
    if(lo>hi||a.street!==b.street||a.dx!==-b.dx||a.dy!==-b.dy)return null
    const u=b.x-a.x,v=b.y-a.y
    if(u*a.dy!==v*a.dx)return null
    const offset=u*a.dx+v*a.dy
    if(offset<=0||offset>=a.length+b.length)return null
    const delta=offset-(lo-a.begin)*a.rate-(lo-b.begin)*b.rate
    const t=lo+delta/(a.rate+b.rate)
    if(t<lo-1e-8||t>hi+1e-8)return null
    return {time:Math.min(hi,Math.max(lo,t)),street:a.street,lo,hi}
  }
  function meet(p,since,until,r,begin,end){
    if(!p.distance||!r.distance||until<=since||end<=begin||until<begin||end<since)return null
    for(let i=1;i<p.nodes.length;i++){
      const a=leg(p.nodes,i,since,p.distance/(until-since))
      if(!a||a.end<begin)continue
      if(a.begin>end)break
      for(let j=1;j<r.nodes.length;j++){
        const b=leg(r.nodes,j,begin,r.distance/(end-begin))
        if(!b)continue
        const event=crossing(a,b)
        if(event)return event
      }
    }
    return null
  }
  function create(E){
    const C=E.city,shop='dengshou5',keeper=C.staff.find(n=>n.site===shop)
    const home=C.route(shop,keeper.home),D=E.DAY
    const enabled=s=>!!(s.timeline&&s.tailoring&&s.player.look)
    const cache=new WeakMap()
    function plan(s,trip){
      if(!trip||trip.run||trip.stroll)return null
      if(cache.has(trip))return cache.get(trip)
      let answer=null
      const {since,until,from,to}=trip
      for(let day=E.day(since);day<=E.day(until);day++){
        const close=day*D+keeper.end,rain=E.weather(s,close)==='雨'
        const arrive=close+C.duration(home,rain)
        if(close>until||arrive<=since)continue
        const cross=meet(C.route(from,to),since,until,home,close,arrive)
        if(!cross||cross.time>=arrive)continue
        const at=Math.round(cross.time*minute)
        // Stop the greeting at a turn. Even when two street names are
        // identical, neither traveller sees around a corner.
        const start=Math.max(Math.ceil(cross.lo*minute),at-10500)
        const end=Math.min(Math.floor(cross.hi*minute),at+9000)
        answer={close,at,start,end,street:cross.street}
        break
      }
      cache.set(trip,answer)
      return answer
    }
    const carrying=st=>st.mode==='walk'&&st.label==='下班回家'
    function walking(s,now){
      return carrying(E.daily.status(s,keeper,now))
    }
    function event(s,ms){
      if(!enabled(s)||s.player.busy)return null
      const p=s.player,t=s.now+ms/minute
      const close=E.day(s.now)*D+keeper.end
      if(s.now<close||s.now>=close+C.duration(home,E.weather(s)==='雨'))return null
      if(!walking(s,t))return null
      if(p.site===shop&&!p.trip&&s.now===close){
        const at=close*minute
        return {close,at,street:C.roads[C.sites[shop].road].name,start:at,end:at+13000,counter:true}
      }
      return plan(s,p.trip)
    }
    const stamp=(s,ms)=>s.now*minute+ms
    const since=(s,o,ms)=>stamp(s,ms)-o.at*minute-o.ms
    const last=r=>r?.again||r?.first
    const known=s=>!!s.player.tea?.met||!!s.player.tea?.walked||!!s.player.ledger[shop]?.sold
    const title=s=>known(s)?keeper.name:'提着茶壶的阿姨'
    const held=p=>!!(p.trip?.potluck||p.errand?.loaded)
    // No input is simulated while the player is away. A passing detail
    // lasts for this walk and briefly after arrival, never into a new trip.
    function arrive(s){
      const p=s.player
      delete p.teapotPass
      if(!enabled(s))return
      const x=plan(s,p.trip)
      if(!x||x.close===last(p.tea)?.close||x.at===stamp(s,0)&&p.trip.to===shop)return
      if(!walking(s,x.at/minute))return
      p.teapotPass={close:x.close,when:x.at,street:x.street,to:p.trip.to,until:s.now+5}
    }
    function missed(s,ms){
      const p=s.player
      if(p.trip){
        const x=plan(s,p.trip)
        if(x&&last(p.tea)?.close!==x.close&&stamp(s,ms)>x.end&&walking(s,x.at/minute))return x.street
      }else if(p.teapotPass?.until>s.now&&p.site===p.teapotPass.to)return p.teapotPass.street
      return ''
    }
    function atStall(s){
      const p=s.player
      return !p.trip&&!p.busy&&p.site===shop&&p.room===C.sites[shop].rooms[0].key
    }
    function returnVisit(s){
      const r=s.player.tea
      if(!enabled(s)||!r||r.met||!atStall(s)||E.day(s.now)<=E.day(r.first.at))return false
      const st=E.daily.status(s,keeper)
      return st.mode==='work'&&st.spot==='till'&&st.task==='serve'
    }
    function wave(s,ms){
      const x=event(s,ms),now=stamp(s,ms)
      if(!x||x.start>now||x.end<now||last(s.player.tea)?.close===x.close)return null
      return {...x,nod:held(s.player),name:title(s)}
    }
    function reply(s){
      const r=s.player.tea
      if(!r?.met)return ''
      const next=E.day(r.met.at)-E.day(r.first.at)===1
      const line=next?'你看，还真让它说中了。':'我这牌子写得急了点。见着就算数。'
      if(r.first.nod)return line+'我还记得你腾不出手，冲我点了点头。'
      if(r.first.counter)return line+'那天刚把摊收了，你就到门口了。'
      return line+'那天'+(r.first.sky==='雨'?'雨那么大，':'')+'你在'+r.first.street+'冲我挥了挥手。'
    }
    function apply(s,c){
      const p=s.player
      if(!enabled(s))throw Error('请先在个人世界创建角色。')
      if(!Number.isInteger(c.ms)||c.ms<0||c.ms>=minute)throw Error('招呼时间无效。')
      const now={at:s.now,ms:c.ms,sky:E.weather(s)}
      if(c.step==='wave'){
        const x=wave(s,c.ms)
        if(!x||c.close!==x.close)throw Error('已经走过去了，照原来的路走吧。')
        const q={...now,close:x.close,street:x.street,nod:x.nod,counter:!!x.counter,name:x.name}
        if(p.tea)p.tea.again=q
        else p.tea={first:q}
        delete p.teapotPass
        return p.tea.again?x.name+'朝你点点头。':x.name+'把壶上的木牌翻了过来。'
      }
      if(c.step==='meet'){
        if(!returnVisit(s)||p.tea.first.close!==c.close)throw Error('等下次在茶摊当面说吧。')
        p.tea.met=now
        return reply(s)
      }
      throw Error('茶摊动作无效。')
    }
    return {shop,keeper,carrying,known,title,returnVisit,reply,arrive,atStall,plan,wave,missed,apply,since,last,meet}
  }
  if(typeof module==='object')module.exports=create
  else root.createTeaTrail=create
})(globalThis)
