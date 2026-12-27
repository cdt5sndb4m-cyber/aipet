// 个人世界的班次、约饭和收货。事件只由内核消费，关窗或读档不影响结算。
(function(root){
  'use strict'
  const F=typeof module==='object'?require('./fixtures.js'):root.BayFixtures
  function daily({city:C,day,weather,log,roll}){
    const staff=C.staff, byId=id=>staff.find(n=>n.id===id)
    const bond=(a,b)=>[a,b].sort().join('/')
    const retail=staff.filter(n=>C.sites[n.site].goods)
    const step=(n,site,rain)=>C.duration(C.route(n.home,site),rain)
    const stock=(s,id)=>s.floor.retail[id]||s.stores[C.sites[id].place]
    function schedule(s,at,kind,id){
      const q=s.floor.events
      q.push({at,kind,id})
      // 同一分钟先让已在排队的客人选座，不能被新到的人插队。
      const order=e=>e.kind==='seat'?s.floor.plans[e.id]?.arrive||e.at:0
      q.sort((a,b)=>a.at-b.at||order(a)-order(b))
    }
    function plan(s){
      const f=s.floor,d=day(s.now),base=d*1440,rain=weather(s,base+720)==='雨'
      const noise=(name,n)=>roll(s,'meal'+d+'/'+name,n)
      const windows=staff.map(n=>{
        const commute=step(n,n.site,rain)
        const morning=n.end>=1320
        const start=morning?505:Math.max(n.end+commute+5,1010)
        const end=morning?n.start-commute-5:Math.min(1380,1440-commute-5)
        return {n,start:Math.max(start,s.now-base),end,priority:noise(n.id,100)}
      }).sort((a,b)=>a.end-b.end||a.priority-b.priority)
      const plans=f.plans={}
      // 没有交集的两班人不能约饭。按共同经历、上次同桌的时间和本日偏好选择。
      function option(a,b){
        const both=b?[a,b]:[a]
        const choices=[]
        for(const site of F.food){
          const first=Math.max(...both.map(w=>w.start+step(w.n,site,rain)))
          const last=Math.min(...both.map(w=>w.end-step(w.n,site,rain)-32))
          if(first>last)continue
          const start=first+noise(a.n.id+site,Math.min(61,last-first+1))
          if(!C.onDuty(site,start)||!C.onDuty(site,start+31))continue
          const cost=both.reduce((sum,w)=>sum+step(w.n,site,rain),0)
          choices.push({site,start:base+start,cost:cost+noise(site+a.n.name,22)})
        }
        const best=choices.sort((u,v)=>u.cost-v.cost)[0]
        if(!best)return
        const key=b&&bond(a.n.id,b.n.id),tie=f.ties[key]
        const affinity=tie?Math.min(4,tie.meals)*7-(tie.day===d-1?20:0):0
        return {...best,b,score:affinity+noise(key||a.n.id,27)-best.cost*.3}
      }
      for(const a of windows){
        if(plans[a.n.id])continue
        const options=windows.filter(w=>w!==a&&!plans[w.n.id]).map(w=>option(a,w)).filter(Boolean)
        const choice=options.sort((u,v)=>v.score-u.score)[0]||option(a)
        if(!choice)continue
        const {site,start,b}=choice
        for(const w of b?[a,b]:[a]){
          const id=w.n.id,travel=step(w.n,site,rain),arrive=start+(w===b?2:0)
          const p=plans[id]={id,site,arrive,travel,leave:start+32,friend:b?(w===b?a:b).n.id:null}
          schedule(s,arrive,'seat',id)
          schedule(s,p.leave,'leave',id)
        }
      }
      schedule(s,base+1440,'day','')
    }
    function pending(s,site){
      return (s.floor.jobs[site]||[]).reduce((v,j)=>v+j.units,0)
    }
    function receive(s,site,units,delivered=false){
      const jobs=s.floor.jobs[site]??=[]
      const at=jobs.length?jobs.at(-1).end+1:s.now
      const starts=[at,...staff.filter(n=>n.site===site).map(n=>at+(n.start-at%1440+1440)%1440)]
      starts.push(at+1440-at%1440+staff.find(n=>n.site===site).start)
      for(const when of starts.sort((a,b)=>a-b)){
        const clerk=C.onDuty(site,when)
        if(!clerk)continue
        const job=F.shift(site,clerk.id,when,units,delivered)
        if(!job)continue
        jobs.push(job)
        schedule(s,job.end,'shelf',site)
        return job
      }
      throw Error('找不到可用班次')
    }
    function setup(s){
      const f=s.floor={start:s.now,count:s.commands.length,events:[],retail:{},jobs:{},ties:{},plans:{},returns:{},extra:{}}
      for(const n of retail){
        const row=s.player.ledger[n.site]
        const left=6-(row?.day===day(s.now)?row.sold:0)
        f.retail[n.site]={stock:s.now===0?0:left}
      }
      // 升级旧存档时已结账的客人保留原餐食。
      for(const a of Object.values(s.actors))if(a.mode==='eat'&&!a.travel){
        const site=C.venues[a.place],seat=free(s,site)
        if(seat>=0)a.dining={id:a.id,site,seat,sat:s.now-1}
      }
      midnight(s)
    }
    function midnight(s){
      plan(s)
      for(const n of retail){
        const missing=6-stock(s,n.site).stock-pending(s,n.site)
        if(missing>0)receive(s,n.site,missing)
      }
    }
    function free(s,site,friend){
      const guests=Object.values(s.actors).filter(a=>a.mode==='eat'&&a.dining&&a.next>s.now).map(a=>a.dining)
      const diners=Object.values(s.floor.plans).filter(p=>p.leave>s.now)
      return F.seat([...guests,...diners],site,friend)
    }
    function companion(s,a,site,eta){
      // 走到时至少还有一段共同用餐时间，且老朋友的对座没有被占。
      const affinity=b=>s.bonds[[a.id,b.id].sort().join('/')]||0
      return Object.values(s.actors).filter(b=>b!==a&&b.mode==='eat'&&b.dining?.site===site&&
        b.next>=eta+8&&affinity(b)>0&&free(s,site,b.id)===F.opposite(b.dining.seat))
        .sort((b,c)=>affinity(c)-affinity(b))[0]
    }
    function low(s,site){
      // 每日只可用一次小批备用原料，不能靠反复打开商店无限补货。
      if(stock(s,site).stock>1||pending(s,site)||s.floor.extra[site]===day(s.now))return
      const clerk=C.onDuty(site,s.now)
      if(!clerk||!F.shift(site,clerk.id,s.now,2))return
      s.floor.extra[site]=day(s.now)
      receive(s,site,2)
    }
    function sit(s,id){
      const f=s.floor,p=f.plans[id]
      const seat=free(s,p.site,p.friend)
      if(seat<0){
        if(s.now<p.arrive+6)schedule(s,s.now+2,'seat',id)
        else {p.leave=s.now;p.missed=true}
        return
      }
      p.seat=seat;p.sat=s.now
      const q=f.plans[p.friend]
      if(q&&F.sameTable(p,q))schedule(s,s.now+16,'meet',id)
    }
    function settle(s){
      const f=s.floor
      while(f.events[0]?.at===s.now){
        const {id,kind}=f.events.shift()
        if(kind==='day')midnight(s)
        if(kind==='seat')sit(s,id)
        if(kind==='leave')delete f.plans[id].seat
        if(kind==='meet'){
          const p=f.plans[id],q=f.plans[p.friend]
          if(!q||!F.sameTable(p,q)||Math.min(p.leave,q.leave)<=s.now)continue
          const key=bond(id,q.id),count=1+(f.ties[key]?.meals||0)
          f.ties[key]={meals:count,day:day(s.now)}
          log(s,'table',[],byId(id).name+'和'+byId(q.id).name+'在'+C.sites[p.site].title+'第 '+count+' 次同桌吃饭',{place:p.site})
        }
        if(kind==='shelf'){
          const j=f.jobs[id].shift(),store=stock(s,id)
          f.returns[j.worker]=s.now
          store.stock+=j.units
          if(!f.retail[id])store.received+=j.units
          log(s,'delivery',[],byId(j.worker).name+'在'+C.sites[id].title+'上架了 '+j.units+' 份货物',
            {place:C.sites[id].place||id,clerk:j.worker,units:j.units})
        }
      }
    }
    function status(s,n,t=s.now){
      const st=C.status(n,t,weather(s,t)==='雨'),f=s.floor
      if(!f)return st
      if(st.mode==='work'){
        const job=f.jobs[n.site]?.[0]
        if(f.returns[n.id]===Math.floor(t)&&(!job||job.at>t))return {...st,...F.returning}
        return {...st,...F.work(job?.worker===n.id?job:null,t)}
      }
      const p=f.plans[n.id]
      if(p?.missed&&t>=p.leave+p.travel&&t<p.leave+p.travel+15)
        return {...st,...F.kitchen(p.leave+p.travel,t),label:'等不到座位，回家做饭'}
      if(!p||t<p.arrive-p.travel||t>=p.leave+p.travel)return st
      const {site,arrive,travel,leave}=p
      if(t<arrive)return {mode:'walk',label:'去吃饭',point:C.point(C.route(n.home,site),1-(arrive-t)/travel)}
      if(t>=leave)return {mode:'walk',label:p.missed?'没等到座，回家做饭':'饭后回家',point:C.point(C.route(site,n.home),(t-leave)/travel)}
      if(p.seat==null)return {site,mode:'queue',spot:'entry',task:'wait',label:'等空位'}
      const dining=F.dining(p,t,f.plans[p.friend])
      if(dining.partner)dining.label='和'+byId(dining.partner).name+'聊天'
      return {site,mode:'meal',seat:p.seat,...dining}
    }
    function actor(s,a){
      if(!s.floor||a.travel)return {}
      if(a.mode==='work'&&['home','books','plaza'].includes(a.place))return {task:'write'}
      if(a.mode==='cook')return F.kitchen(a.next-15,s.now)
      if(a.mode==='eat'&&a.dining){
        const other=Object.values(s.actors).find(b=>b.mode==='eat'&&b.dining&&
          F.sameTable(a.dining,b.dining)&&s.bonds[[a.id,b.id].sort().join('/')])
        return F.dining(a.dining,s.now,other?.dining)
      }
      if(a.mode==='queue')return {spot:'entry',task:'wait'}
      if(s.player.busy?.kind==='share'&&s.player.busy.id===a.id)return {spot:'seat1',task:'dine'}
      return {}
    }
    return {setup,status,actor,settle,free,pending,receive,plan,low,companion}
  }
  if(typeof module==='object')module.exports=daily
  else root.createBayDaily=daily
})(globalThis)
