// 同一个集市的街坊先碰面，再决定晚饭。只保存当日约定和每对街坊的往来次数。
(function(root){
  'use strict'
  const C=typeof module==='object'?require('./city'):root.BayCity
  const F=typeof module==='object'?require('./fixtures'):root.BayFixtures
  const day=1440,chat=3,meal=F.homeDuration,size=27
  const code=(a,b)=>Math.min(a,b)*size+Math.max(a,b)
  const base=t=>t-t%day
  const travel=(from,to,rain)=>C.duration(C.route(from,to),rain)
  function enable(g,at){
    g.socialAt=at
    for(const r of g.rows.slice(1)){
      r.ties={}
      r.visits=[]
      for(const p of r.homes)Object.assign(p,{given:0,received:0,presents:0,parcel:0})
    }
  }
  // 只考虑在同一摊位结过账，且双方都还能停留三分钟的街坊。
  const candidates=[]
  function options(z,rain){
    const k=2*z.n+Number(rain)
    if(candidates[k])return candidates[k]
    const pay=z.locals.map(p=>p.end+travel(p.site,z.market,rain)+2)
    return candidates[k]=pay.map((at,i)=>({at,others:pay.flatMap((other,j)=>
      (other<at||other===at&&j<i)&&at+1+chat<=Math.min(z.locals[i].end,z.locals[j].end)+34?[j]:[])}))
  }
  const paired=(r,i)=>r.visits.find(v=>v.a===i||v.b===i)
  const food=p=>p.pantry+p.carry+p.parcel
  // 同一日期、街区和居民在各端做同一个选择。想独处的人有时也会因为缺菜而停步。
  function sociable(n,i,today){
    let x=Math.imul(today+3,0x9e3779b1)^Math.imul(n*size+i+1,0x85ebca6b)
    x=Math.imul(x^x>>>16,0xc2b2ae35)
    return (x>>>0)%5!==0
  }
  const familiarity=(tie,t)=>tie?Math.max(0,Math.min(9,tie.talks+2*tie.meals)-Math.floor((t-tie.at)/(7*day))):0
  function times(z,v){
    const host=v.host,guest=host===v.a?v.b:v.a
    const h=z.locals[host],p=z.locals[guest]
    const ready=q=>base(v.at)+q.end+36+travel(z.market,q.home,v.rain)
    const walk=travel(p.home,h.home,v.rain)||2 // 同楼也要走楼梯
    const fire=Math.max(ready(h),ready(p)+walk)
    const leave=fire-walk,end=fire+meal
    return {host,guest,leave,fire,end,back:end+walk}
  }
  // 分钟队列是派生索引。重启时按约定和当前时刻重建，不重复扣菜或记人情。
  const cache=new WeakMap()
  function schedule(q,n,v,t,after=-1){
    if(t<=after)return
    if(!q.has(t))q.set(t,[])
    q.get(t).push({n,v})
  }
  function pending(g){
    if(cache.has(g))return cache.get(g)
    const q=new Map()
    g.rows.forEach((r,n)=>{
      if(!r)return
      for(const v of r.visits){
        schedule(q,n,v,v.at+chat,g.at)
        if(v.host<0)continue
        const {leave,fire}=times(C.zones[n],v)
        schedule(q,n,v,leave,g.at)
        schedule(q,n,v,fire,g.at)
        schedule(q,n,v,fire+10,g.at)
      }
    })
    cache.set(g,q)
    return q
  }
  function meet(q,r,n,i,t,rain,rushed){
    const z=C.zones[n],today=Math.floor(t/day)
    if(rushed?.[i]||paired(r,i))return
    let best=-1,score=-1
    for(const j of options(z,rain)[i].others){
      if(rushed?.[j]||paired(r,j))continue
      const tie=r.ties[code(i,j)],known=familiarity(tie,t)
      const a=food(r.homes[i]),b=food(r.homes[j])
      const need=(!a&&b===2)||(!b&&a===2)
      if(!(known&&need)&&(!sociable(n,i,today)||!sociable(n,j,today)))continue
      // 熟人中优先照顾今天没菜的人。偶尔也停下来和新面孔聊聊。
      const weight=(known&&need?20:0)+Math.min(known,5)+((today*11+i*5+j*7+n)%13)
      if(weight>score){score=weight;best=j}
    }
    if(best<0)return
    const v={at:t+1,a:i,b:best,rain,host:-1,gift:false}
    r.visits.push(v)
    schedule(q,n,v,v.at+chat)
  }
  function invite(q,r,n,v,t){
    const {a,b}=v,key=code(a,b)
    const tie=r.ties[key]??={talks:0,at:t,meals:0,last:-1,host:-1,help:0}
    const known=familiarity(tie,t)
    tie.at=t;tie.talks++
    if(!known)return
    const l=food(r.homes[a]),m=food(r.homes[b])
    if(l+m<2)return
    const gift=!l||!m
    const rest=1+(code(a,b)+n)%4
    if(!gift&&(known<2||tie.last>=0&&t-tie.last<rest*day))return
    // 有菜时轮流做东。若有一家断炊，另一家需负担两份。
    const host=gift?(l?a:b):tie.host===a?b:tie.host===b?a:l>=m?a:b
    const {leave,fire,back}=times(C.zones[n],{...v,host})
    if(back>=base(t)+day)return
    v.host=host;v.gift=gift
    for(const at of [leave,fire,fire+10])schedule(q,n,v,at)
  }
  function settle(q,g,t){
    const events=q.get(t)
    if(!events)return false
    q.delete(t)
    for(const {n,v} of events){
      const r=g.rows[n]
      if(t===v.at+chat){invite(q,r,n,v,t);continue}
      const {host,guest,leave,fire}=times(C.zones[n],v)
      const h=r.homes[host],p=r.homes[guest]
      if(t===leave){
        if(!v.gift){p.pantry--;p.carry++}
      }else if(t===fire){
        h.pantry--
        if(v.gift){h.pantry--;h.given++;p.received++}
        else p.carry--
        h.lastMeal=p.lastMeal=t
        h.meals++;p.meals++;r.cooked+=2
      }else{
        const tie=r.ties[code(host,guest)]
        tie.meals++;tie.last=t;tie.host=host
        if(v.gift)tie.help++
      }
    }
    return true
  }
  function flags(r,t){
    return r.visits.filter(v=>t<v.at+chat||v.host>=0&&t<v.at+150)
      .map(v=>[v.a,v.b,v.at%day,v.host,Number(v.gift)])
  }
  // Only public, simulated households appear here. Derive their time and
  // address from the same visit records as the walk and the seated actors.
  // Room ids, names and roles never come from remote display strings.
  function serving(masks,t,rain=false){
    if(!Array.isArray(masks)||!Number.isSafeInteger(t)||t<0)return []
    const active=new Map()
    for(const z of C.zones.slice(1)){
      const visits=masks[z.n]?.[5]
      if(!Array.isArray(visits))continue
      for(const record of visits.slice(0,13)){
        if(!Array.isArray(record)||record.length!==5||!record.every(Number.isInteger))continue
        const [a,b,m,host,gift]=record
        if(a===b||!z.locals[a]||!z.locals[b]||m<0||m>t%day||host!==a&&host!==b||gift!==0&&gift!==1)continue
        const at=base(t)+m
        const {fire,end,guest}=times(z,{a,b,host,at,rain})
        if(t<fire||t>=end)continue
        const h=z.locals[host]
        if(!active.has(h.room))active.set(h.room,{zone:z.n,room:h.room,host:h,guest:z.locals[guest],fire,end,gift:!!gift})
      }
    }
    return [...active.values()].sort((a,b)=>b.fire-a.fire||a.zone-b.zone)
  }
  function pose(cast,z,t,rain,visits,soup=rain){
    if(!Array.isArray(visits))return
    for(const row of visits.slice(0,13)){
      if(!Array.isArray(row)||row.length!==5||!row.every(Number.isInteger))continue
      const [a,b,m,host,gift]=row
      if(!cast[a]||!cast[b]||a===b||m<0||m>t%day)continue
      const at=base(t)+m
      if(t<at+chat){
        if(cast[a].site!==z.market||cast[b].site!==z.market)continue
        for(const [i,j] of [[a,b],[b,a]])Object.assign(cast[i],{partner:cast[j].id,task:'chat',basket:false,
          label:'在摊前和'+cast[j].name+'聊晚饭',left:i>j})
        continue
      }
      if(host!==a&&host!==b)continue
      const {guest,leave,fire,end,back}=times(z,{a,b,at,host,rain})
      if(t>=back)continue
      const h=cast[host],p=cast[guest]
      // The shared appointment replaces each person's preliminary solo
      // supper. Never carry a solo dish or its serving path into a visit.
      for(const actor of [h,p])if(actor.mode==='meal'||actor.mode==='cook'){
        actor.mode='home'
        for(const k of ['task','spot','from','dish','prep','portions','label','shared','teaTray','teaSet','setting','sipMs'])delete actor[k]
      }
      if(t<fire){
        if(h.site===h.home)Object.assign(h,{task:'wait',label:'等'+p.name+'来吃饭',basket:false})
        if(t<leave){
          if(p.site===p.home)Object.assign(p,{task:'wait',label:'准备去'+h.name+'家吃饭',basket:false})
          continue
        }
      }
      if(t<fire||t>=end){
        const out=t<fire,carry=out&&!gift
        const role=out?(carry?'带菜赴约':'去吃晚饭'):'饭后回家'
        Object.assign(p,{mode:'walk',site:null,task:carry?'carry':'approach',basket:carry,role,visitRoom:out?h.room:p.room,
          label:out?'去'+h.name+'家吃晚饭':role,trip:out?{from:p.home,to:h.home,since:leave,until:fire}:
            {from:h.home,to:p.home,since:end,until:back}})
        continue
      }
      const age=t-fire,menu={kind:'potluck',id:h.id,guest:p.id,lead:h.id,gift,recipe:soup?'soup':'wok'}
      Object.assign(p,{site:h.home,room:h.room,visiting:true,basket:false},F.atHome(age,menu,p.id))
      Object.assign(h,F.atHome(age,menu,h.id))
      if(age<2)h.label=gift?'用家中余粮请'+p.name+'吃饭':'和'+p.name+'凑了两篮菜下锅'
      if(age>=F.servedAt)for(const [self,other] of [[h,p],[p,h]])
        self.label='和'+other.name+(self.task==='chat'?'聊起了今天的事':'一起吃晚饭')
    }
    return cast
  }
  function details(r,z,t,i){
    const rows=[]
    for(const v of r.visits){
      if(t<v.at)continue
      if(i!=null&&v.a!==i&&v.b!==i)continue
      const tie=r.ties[code(v.a,v.b)]
      const trip=v.host<0?{}:times(z,v)
      rows.push({a:v.a,b:v.b,host:v.host,at:v.at,gift:v.gift,...trip,talks:tie?.talks||0,meals:tie?.meals||0})
    }
    return rows
  }
  function friends(r,i,t){
    const list=[]
    for(let j=0;j<size;j++){
      const tie=r.ties[code(i,j)]
      if(tie)list.push({j,...tie,score:familiarity(tie,t)})
    }
    return list.sort((a,b)=>b.score-a.score||b.at-a.at)
  }
  function valid(r,z,t,socialAt,rainOnly){
    const nat=x=>Number.isSafeInteger(x)&&x>=0
    if(!r.ties||typeof r.ties!=='object'||Array.isArray(r.ties)||!Array.isArray(r.visits)||r.visits.length>13)return false
    let help=0,given=0,received=0
    for(const [key,f] of Object.entries(r.ties)){
      const a=Math.floor(+key/size),b=+key%size
      if(!nat(+key)||String(+key)!==key||a>=b||!f||![f.talks,f.at,f.meals,f.help].every(nat)||
        !f.talks||f.meals>=f.talks||f.help>f.meals||f.at>t||f.at<socialAt||
        (f.meals?(!nat(f.last)||f.last>t||f.last<socialAt||![a,b].includes(f.host)):f.last!==-1||f.host!==-1))return false
      help+=f.help
    }
    const busy=new Set(),carrying=new Set()
    for(const v of r.visits){
      if(!v||![v.a,v.b].every(i=>nat(i)&&i<size&&!busy.has(i))||v.a===v.b||
        !nat(v.at)||v.at<=socialAt||v.at>t+1||base(v.at)!==base(t)||typeof v.rain!=='boolean'||
        rainOnly!==undefined&&v.rain!==rainOnly||typeof v.gift!=='boolean')return false
      const possible=options(z,v.rain)[v.a]
      if(possible.at+1!==v.at%day||!possible.others.includes(v.b))return false
      busy.add(v.a);busy.add(v.b)
      const tie=r.ties[code(v.a,v.b)]
      if(t>=v.at+chat&&tie?.at!==v.at+chat)return false
      if(v.host===-1){if(v.gift)return false;continue}
      if(![v.a,v.b].includes(v.host)||t<v.at+chat||tie.talks<2)return false
      const {host,guest,leave,fire,back}=times(z,v)
      const h=r.homes[host],p=r.homes[guest]
      if(back>=base(t)+day)return false
      if(t<fire){
        if(food(h)<(v.gift?2:1)||(v.gift?food(p)!==0:food(p)<1))return false
        if(t>=leave&&!v.gift){
          if(p.carry!==1)return false
          carrying.add(guest)
        }
      }else{
        if(h.lastMeal!==fire||p.lastMeal!==fire)return false
        if(t<fire+10){if(v.gift)help++}
        else if(tie.last!==fire+10||tie.host!==host)return false
      }
    }
    for(const [i,p] of r.homes.entries()){
      if(p.carry&&!carrying.has(i)&&(p.lastBuy<0||t-p.lastBuy>=60))return false
      given+=p.given;received+=p.received
    }
    return given===received&&received===help
  }
  const api={enable,paired,pending,meet,settle,flags,pose,serving,details,friends,times,valid}
  if(typeof module==='object')module.exports=api
  else root.BaySupper=api
})(globalThis)
