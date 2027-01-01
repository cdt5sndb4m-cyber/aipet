// 个人世界的班次、约饭和收货。事件只由内核消费，关窗或读档不影响结算。
(function(root){
  'use strict'
  const F=typeof module==='object'?require('./fixtures.js'):root.BayFixtures
  const G=typeof module==='object'?require('./groceries.js'):root.BayGroceries
  const X=typeof module==='object'?require('./supply.js'):root.BaySupply
  const H=typeof module==='object'?require('./handoff.js'):root.BayHandoff
  const createShifts=typeof module==='object'?require('./shifts.js'):root.createBayShifts
  function daily({city:C,dressing,buddies,day,weather,log,roll,places,clock,off,bread}){
    const staff=C.staff, byId=id=>staff.find(n=>n.id===id)
    const bond=(a,b)=>[a,b].sort().join('/')
    const retail=staff.filter(n=>C.sites[n.site].goods)
    const step=(n,site,rain)=>C.duration(C.route(n.home,site),rain)
    const stock=(s,id)=>s.floor.retail[id]||s.stores[C.sites[id].place]
    const shifts=createShifts({day,weather,off,clock,log,stock,schedule,receive,pending,bread})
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
      return (s.floor.jobs[site]||[]).reduce((v,j)=>v+j.units,site==='boli92'?shifts.baking(s):0)
    }
    function receive(s,site,units,delivered=false){
      const x=s.floor.supply
      if(x&&X.kitchen(site)){
        delivered=false // 来自仓库的谷蔬仍须按本店工序加工。
        const ready=stock(s,site).stock+pending(s,site)
        const limit=shifts.reserve(s,site,ready,Math.min(units,12-ready))
        units=X.cook(x,site,ready,limit)
        if(!units)return null
      }
      const jobs=s.floor.jobs[site]??=[]
      const at=jobs.length?jobs.at(-1).end+1:s.now
      if(s.floor.orders){
        const duration=F.batch(site,null,0,units,delivered).end
        const start=F.slot(site,at,duration+1,at+2880,F.windows(s.floor.orders,site))
        if(start===null)throw Error('店员没有空闲班次')
        const job=F.shift(site,C.onDuty(site,start).id,start,units,delivered)
        jobs.push(job)
        schedule(s,job.end,'shelf',site)
        return job
      }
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
    function enableService(s){
      s.floor.service={start:s.now,count:s.commands.length}
      s.floor.orders=[]
    }
    function startSupply(s){
      const f=s.floor
      s.groceries=G.fresh(s.now,t=>weather(s,t)==='雨',s.socialAt,s.routesAt)
      f.supply=X.fresh(s.now,true)
      f.supply.count=s.commands.length
      f.fund=620
      f.wages=0;f.dues=0
      f.wallets={}
      for(const n of staff){
        f.wallets[n.id]=7
        const delta=(n.end-s.now%1440+1440)%1440||1440
        schedule(s,s.now+delta,'wage',n.id)
      }
      if(s.player.errand?.loaded)X.load(f.supply,3)
      schedule(s,X.next(f.supply),'supply','')
    }
    function pay(s,cash,salary){
      const f=s.floor
      if(!f?.supply)return {paid:salary,dues:0}
      const paid=Math.min(salary,Math.max(0,f.fund-35))
      const dues=Math.max(0,Math.ceil((cash+paid-12)/2))
      f.fund+=dues-paid;f.wages+=paid;f.dues+=dues
      return {paid,dues}
    }
    function retailSale(s,id,price){
      const f=s.floor,store=stock(s,id)
      store.stock--
      if(!f.retail[id]){store.sold++;store.sales+=price;store.today+=price}
      else store.sales=(store.sales||0)+price
      f.fund+=price
      low(s,id)
    }
    // A special on the shelf (e.g. the braided loaf) can be sold
    // while the next ordinary batch is being prepared in the back.
    function batchOffer(s,id){
      const b=C.sites[id]
      return X.quote(s.floor?.supply,id,b.goods||places[b.place],s.floor?stock(s,id).stock:0,false,s.floor?pending(s,id):0)
    }
    const offer=(s,id)=>shifts.label(s,id,batchOffer(s,id))
    function provision(s){
      const f=s.floor,x=f.supply
      X.tick(x,f,s.now,{
        rain:weather(s)==='雨',
        level:id=>stock(s,id).stock+pending(s,id),
        receive:id=>receive(s,id,12),
        shop:(i,cash)=>{
          const id=X.food.filter(id=>C.onDuty(id,s.now)&&stock(s,id).stock&&offer(s,id).price<=cash)
            .sort((a,b)=>stock(s,b).stock-stock(s,a).stock)[0]
          if(!id)return
          const sale=offer(s,id)
          retailSale(s,id,sale.price)
          if(sale.taste)bread.sale(s,'supply'+i)
          return sale
        }
      })
      schedule(s,X.next(x),'supply','')
    }
    function setup(s,service=true,supply=service){
      const f=s.floor={start:s.now,count:s.commands.length,events:[],retail:{},jobs:{},ties:{},plans:{},returns:{},extra:{}}
      if(service)enableService(s)
      if(supply)startSupply(s)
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
        if(s.floor.supply&&X.kitchen(n.site))continue
        const missing=6-stock(s,n.site).stock-pending(s,n.site)
        if(missing>0)receive(s,n.site,missing)
      }
    }
    function free(s,site,friend){
      const guests=Object.values(s.actors).filter(a=>a.mode==='eat'&&a.dining&&a.next>s.now).map(a=>a.dining)
      const diners=Object.values(s.floor.plans).filter(p=>p.leave>s.now)
      return F.seat([...F.blocked(s.floor.orders||[],s.now),...guests,...diners],site,friend)
    }
    function preview(s,site,seat,until,hot=true){
      const f=s.floor
      if(!f?.orders)return null
      const jobs=[...(f.jobs[site]||[])]
      const worker=C.onDuty(site,s.now)
      if(worker&&f.returns[worker.id]===s.now)jobs.push({at:s.now,end:s.now})
      return F.order(f.orders,jobs,site,seat,s.now,until,hot)
    }
    function book(s,p,until,hot=true,dish=p.item){
      const o=preview(s,p.site,p.seat,until,hot)
      if(!o)return
      if(dish||!hot)o.dish=hot?dish:F.packedLunch
      if(p.taste&&hot&&dish===bread.special)o.taste=p.taste
      s.floor.orders.push(o)
      if(o.send!=null){
        p.served=o.send+1
        if(s.actors[p.id])schedule(s,p.served,'served',p.id)
      }
      // 两个人都吃上饭后才开始计时。临走搭一句话不会成为共同经历。
      const me=s.player.busy
      if(me?.kind!=='dine'||me!==p&&!F.sameTable(me,p))return
      const friend=Object.values(s.actors).find(a=>a.dining&&F.sameTable(me,a.dining)&&
        Object.hasOwn(s.player.contacts,a.id))
      if(!friend)return
      const when=Math.max(me.served,friend.dining.served??friend.dining.sat+1)+8
      if(when>s.now&&when<Math.min(me.until,friend.id===p.id?until:friend.next))schedule(s,when,'tableTalk',friend.id)
    }
    function stand(s){
      const p=s.player.busy
      if(p?.kind!=='dine')throw Error('没有正在进行的堂食')
      const o=s.floor.orders.find(o=>o.site===p.site&&o.seat===p.seat&&o.sat===p.sat)
      F.vacate(s.floor.orders,s.floor.jobs[p.site]||[],o,s.now)
      s.player.busy=null
      return '已经离座，店员会来收桌'
    }
    function menu(s,site){
      if(!s.floor?.orders||!F.food.includes(site))return []
      const all=F.blocked(s.floor.orders,s.now)
      for(const a of Object.values(s.actors))if(a.dining&&a.next>s.now)all.push(a.dining)
      for(const n of Object.values(s.floor.plans))if(n.leave>s.now)all.push(n)
      const dirty=F.dirty(s.floor.orders,site,s.now)
      return [0,1,2,3].map(seat=>{
        const taken=all.some(p=>p.site===site&&p.seat===seat)
        const o=!taken&&preview(s,site,seat,s.now+18)
        return {seat,taken,dirty:dirty.includes(seat),served:o?.send!=null?o.send+1:null}
      })
    }
    function companion(s,a,site,eta){
      // 走到时至少还有一段共同用餐时间，且老朋友的对座没有被占。
      const affinity=b=>s.bonds[[a.id,b.id].sort().join('/')]||0
      return Object.values(s.actors).filter(b=>b!==a&&b.mode==='eat'&&b.dining?.site===site&&
        b.next>=eta+8&&affinity(b)>0&&free(s,site,b.id)===F.opposite(b.dining.seat))
        .sort((b,c)=>buddies.mealWeight(s,a.id,c.id)-buddies.mealWeight(s,a.id,b.id)||affinity(c)-affinity(b))[0]
    }
    function low(s,site){
      if(s.floor.supply&&X.kitchen(site)){
        if(!stock(s,site).stock&&!pending(s,site))receive(s,site,12)
        return
      }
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
      if(f.supply&&stock(s,p.site).stock&&C.onDuty(p.site,s.now)){
        const sale=offer(s,p.site)
        if(f.wallets[id]>=sale.price){
          p.item=sale.item
          f.wallets[id]-=sale.price
          retailSale(s,p.site,sale.price)
          if(sale.taste){
            p.taste=sale.taste
            bread.sale(s,id)
          }
          log(s,'sale',[],byId(id).name+'花 '+sale.price+' 枚买了'+sale.item,{place:p.site,paid:sale.price})
        }
      }
      book(s,p,p.leave,!!p.item)
      const q=f.plans[p.friend]
      if(q&&F.sameTable(p,q))schedule(s,s.now+16,'meet',id)
    }
    function settle(s){
      const f=s.floor
      if(f.orders)f.orders=F.active(f.orders,s.now)
      while(f.events[0]?.at===s.now){
        const {id,kind}=f.events.shift()
        if(kind==='day'){
          midnight(s)
          if(s.tailoring)dressing.plan(s)
        }
        if(kind==='browse'||kind==='reserve'||kind==='checkout')dressing.staffEvent(s,kind,id)
        if(kind==='supply')provision(s)
        if(kind==='wage'){
          const {paid,dues}=pay(s,f.wallets[id],5)
          f.wallets[id]+=paid-dues
          schedule(s,s.now+1440,'wage',id)
        }
        if(kind==='homeFood'){
          const me=s.player.busy,a=s.actors[id]
          if(me?.kind==='potluck'&&me.id===id&&me.since+F.course(me).served===s.now){
            a.ate=s.now
            a.missedFood=false
            a.reason='和你一起吃'+F.course(me).dish
          }
        }
        if(kind==='served'){
          const a=s.actors[id]
          if(a.mode==='eat'&&a.dining?.served===s.now){a.ate=s.now;a.reason='正在吃饭'}
        }
        if(kind==='tableTalk'){
          const me=s.player.busy,a=s.actors[id]
          if(me?.kind!=='dine'||me.until<=s.now||!a.dining||a.next<=s.now||!F.sameTable(me,a.dining)||
              Math.max(me.served,a.dining.served??a.dining.sat+1)+8!==s.now||me.chat)continue
          me.chat=id
          if(s.player.contacts[id])s.player.contacts[id].tableAt=s.now
          log(s,'table',[id],s.roster[id].name+'和你在'+C.sites[me.site].title+'同桌吃饭，聊了会儿天',{place:a.place})
        }
        if(kind==='seat')sit(s,id)
        if(kind==='leave')delete f.plans[id].seat
        if(kind==='meet'){
          const p=f.plans[id],q=f.plans[p.friend]
          if(!q||!F.sameTable(p,q)||Math.min(p.leave,q.leave)<=s.now)continue
          const key=bond(id,q.id),count=1+(f.ties[key]?.meals||0)
          f.ties[key]={meals:count,day:day(s.now)}
          log(s,'table',[],byId(id).name+'和'+byId(q.id).name+'在'+C.sites[p.site].title+'第 '+count+' 次同桌吃饭',{place:p.site})
        }
        if(kind==='breadInk')bread.sign(s)
        if(['inspection','loaf','releaseFlour','post'].includes(kind))shifts.handle(s,kind,id)
        if(kind==='shelf'){
          const j=f.jobs[id].shift(),store=stock(s,id)
          f.returns[j.worker]=s.now
          if(j.garments)dressing.hang(s,j.garments)
          if(!j.units)continue
          H.returned(s,j)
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
      const visit=dressing?.staffStatus(s,n,t)
      if(visit)return visit
      if(st.mode==='work'){
        const serving=F.service(f.orders||[],n.site,t)
        if(serving)return {...st,...serving}
        const job=f.jobs[n.site]?.[0]
        if(f.returns[n.id]===Math.floor(t)&&(!job||job.at>t))return {...st,...F.returning}
        const work=F.work(job?.worker===n.id?job:null,t,job&&batchOffer(s,n.site).item)
        if(n.id===H.keeper.id&&H.carrying(s,job,t)){
          work.blueBox=true
          work.label=work.task==='carry'?'提着蓝箱去货架':'理好货，给提手缠布'
        }
        return {...st,...work}
      }
      const p=f.plans[n.id]
      if(p?.missed&&t>=p.leave+p.travel&&t<p.leave+p.travel+15)
        return {...st,...F.kitchen(p.leave+p.travel,t),label:'等不到座位，回家做饭'}
      if(!p||t<p.arrive-p.travel||t>=p.leave+p.travel)return st
      const {site,arrive,travel,leave}=p
      if(t<arrive)return {mode:'walk',label:'去吃饭',point:C.point(C.route(n.home,site),1-(arrive-t)/travel)}
      if(t>=leave)return {mode:'walk',label:p.missed?'没等到座，回家做饭':'饭后回家',point:C.point(C.route(site,n.home),(t-leave)/travel)}
      if(p.seat==null)return {site,mode:'queue',spot:'entry',task:'wait',label:'等空位'}
      const dining=F.dining(p,t,f.plans[p.friend],f.orders)
      if(dining.partner)dining.label='和'+byId(dining.partner).name+'聊天'
      return {site,mode:'meal',seat:p.seat,...dining}
    }
    function actor(s,a){
      if(!s.floor||a.travel)return {}
      if(a.mode==='folio'){
        const r=s.player.shortFilm
        return {task:'write',sample:true,label:a.reason,
          mark:r?.sample&&r.sample.id===a.sampleId?r.mark:'binder'}
      }
      if(a.mode==='cinema')return {task:'watch',label:a.reason}
      const meal=s.player.busy
      if(meal?.kind==='potluck'&&meal.id===a.id)return F.atHome(s.now-meal.since,meal,a.id)
      const shift=shifts.activity(s,a)
      const light=s.floor.lantern
      if(a.id==='wandeng'&&light?.at===s.now&&light.kind==='signal'&&shift?.task==='write'){
        return {...shift,task:'light',beacon:true,label:'在窗边晃两下星灯，向海堤打招呼'}
      }
      if(shift)return shift
      if(a.mode==='work'&&['home','books','plaza'].includes(a.place))return {task:'write'}
      if(a.mode==='cook')return F.kitchen(a.next-15,s.now)
      if(a.mode==='eat'&&a.dining){
        const me=s.player.busy
        if(me?.kind==='dine'&&me.chat===a.id&&F.sameTable(me,a.dining))
          return {...F.dining(a.dining,s.now,null,s.floor.orders),task:'chat',partner:'player',label:'和你聊起了天'}
        const other=Object.values(s.actors).find(b=>b.mode==='eat'&&b.dining&&
          F.sameTable(a.dining,b.dining)&&s.bonds[[a.id,b.id].sort().join('/')])
        return F.dining(a.dining,s.now,other?.dining,s.floor.orders)
      }
      if(a.mode==='shop')return {spot:'shelf',task:'wait'}
      if(a.mode==='queue')return {spot:'entry',task:'wait'}
      if(s.player.busy?.kind==='share'&&s.player.busy.id===a.id)return {spot:'seat1',task:'dine'}
      return {}
    }
    function diner(s,p){
      const st=F.dining(p,s.now,null,s.floor.orders),a=s.actors[p.chat]
      return a?.dining&&F.sameTable(p,a.dining)?{...st,task:'chat',partner:a.id,label:'和'+s.roster[a.id].name+'聊天'}:st
    }
    return {schedule,shifts,setup,pay,startSupply,offer,enableService,stand,menu,book,diner,status,actor,settle,free,pending,receive,plan,low,companion}
  }
  if(typeof module==='object')module.exports=daily
  else root.createBayDaily=daily
})(globalThis)
