// Walking routes use the weather at departure on each leg, including the
// 05:00 change. Looking at a plan never reserves food or a resident's time.
(function(root){
  'use strict'
  const H=typeof module==='object'?require('./handoff'):root.BayHandoff
  const X=typeof module==='object'?require('./supply'):root.BaySupply
  function create(E){
    const C=E.city,P=E.presence,{shop,warehouse}=H
    const walk=(s,a,b,t)=>C.duration(C.route(a,b),E.weather(s,t)==='雨')
    const idle=s=>s.player.look&&!s.player.busy&&!s.player.trip
    const clock=(s,t)=>(E.day(t)>E.day(s.now)?'明天 ':'')+E.clock(t)
    function opening(site,t){
      if(C.onDuty(site,t))return t
      const shifts=C.staff.filter(n=>n.site===site)
      if(!shifts.length)return null
      return t+Math.min(...shifts.map(n=>(1440+n.start-t%1440)%1440))
    }
    function counter(s,site){
      if(!idle(s))return null
      const {arrival,minutes}=P.plan(s,site)
      const opens=site===warehouse?(H.open(arrival)?arrival:H.morning(arrival)):opening(site,arrival)
      if(opens==null)return null
      return {arrival,minutes,opens,wait:opens-arrival,closing:opens!==arrival&&
        (site===warehouse?H.open(arrival-1):!!C.onDuty(site,arrival-1))}
    }
    function warning(s,site){
      const q=counter(s,site)
      if(!q||!q.wait)return ''
      const closed=q.closing?'正好关门':'没开门'
      const title=site===warehouse?'仓库':'店铺'
      return (q.minutes?clock(s,q.arrival)+' 到，'+title+closed:title+'已关门')+'。'+
        clock(s,q.opens)+(site===warehouse?' 开始领货。':' 开门。')
    }
    function delivery(s,site){
      if(!idle(s))return null
      const p=s.player,job=p.errand
      if(job&&site!==job.site||!C.sites[site]?.place)return null
      let t=s.now,from=p.site,wait=0,collect=null,arrive=null
      if(!job){
        t+=walk(s,from,site,t)
        if(!C.onDuty(site,t)||p.lastDelivery===E.day(t))return null
        // A batch already being carried to the shelf may end the shortage
        // before we get there. Don't count sales that haven't happened.
        const supply=(s.floor?.jobs[site]||[]).reduce((n,j)=>j.end<=t?n+j.units:n,0)
        if(E.counter(s,site)?.stock+supply>2)return null
        from=site
      }
      if(!job?.loaded){
        arrive=t+walk(s,from,warehouse,t)
        collect=H.open(arrive)?arrive:H.morning(arrive)
        wait+=collect-arrive
        t=collect;from=warehouse
      }
      const back=t+walk(s,from,site,t)
      const finish=opening(site,back)
      if(finish==null)return null
      wait+=finish-back
      const why=!job?.loaded&&s.floor?.supply?.depot<3?'仓库现在不够三包':
        s.floor?.supply&&s.floor.fund<5?'周转金暂时不足':''
      return {site,arrive,collect,back,finish,wait,walk:finish-s.now-wait,minutes:finish-s.now,why}
    }
    function freightText(s,site,d=delivery(s,site)){
      if(!d)return ''
      if(d.arrive!=null&&d.collect!==d.arrive)
        return clock(s,d.arrive)+' 到仓库，'+(d.arrive%1440===1380?'正好关门':'领不到货')+'。'+clock(s,d.collect)+' 才能领货。'
      if(d.why)return d.why+'，晚些再看看。'
      const returnAt=clock(s,d.finish)+(d.back===d.finish?' 交货':' 等到店员接货')
      return d.arrive!=null?'预计 '+clock(s,d.arrive)+' 到仓库，'+returnAt:'预计 '+returnAt
    }
    function box(s,budget=15){
      if(!s.tailoring||!idle(s))return null
      const b=s.player.blueBox,{arrival,minutes}=P.plan(s,shop)
      if(!b){
        const wait=H.open(arrival)?1380-arrival%1440:0
        if(minutes+wait>budget)return null
        return {kind:'handle',site:shop,arrival,wait,finish:arrival+wait,label:'帮夜班翻出箱子提手'}
      }
      if(b.met!=null)return null
      const nextMorning=H.morning(b.turned)+120
      if(b.seen==null&&arrival>=nextMorning)
        return {kind:'box',site:shop,arrival,wait:0,finish:arrival,label:'看看上次的蓝箱'}
      if(b.seen!=null&&C.onDuty(shop,arrival)?.id===H.keeper.id&&
          (minutes||E.daily.status(s,H.keeper).task==='serve'))
        return {kind:'thanks',site:shop,arrival,wait:0,finish:arrival,label:'找小姚聊聊布条'}
      return null
    }
    function choices(s,budget){
      if(!idle(s)||![5,15].includes(budget))return []
      const p=s.player,rows=[]
      const add=q=>{
        if(!q)return false
        // Leave a minute for a greeting, a purchase or an in-store gesture.
        // This is a planning margin, never an advancement of game time.
        const finish=q.finish+Number(q.kind!=='sketch'&&q.kind!=='job')
        if(finish>s.now+budget||finish>3650*1440||!P.keeps(s,q.endAt||q.site,finish))return false
        rows.push({wait:0,walk:q.arrival-s.now,...q,minutes:finish-s.now,finish})
        return true
      }
      add(box(s,budget))
      const addJob=()=>{
        const d=delivery(s,p.errand?.site||shop)
        if(!d||d.why)return
        const site=p.errand&&!p.errand.loaded?warehouse:d.site
        add({kind:'job',site,endAt:d.site,walk:d.walk,wait:d.wait,arrival:P.plan(s,site).arrival,finish:d.finish,
          label:p.errand?'送货给'+C.sites[d.site].title:'去问补货委托 · 含取送'})
      }
      if(p.errand)addJob()
      for(const q of P.outings(s)){
        if(q.known)continue
        add({kind:'meet',id:q.id,site:q.site,arrival:q.arrival,finish:q.arrival,label:'有机会认识新朋友',until:q.until})
      }
      const cost=E.sketches.minutes(s)
      if(cost<=budget){
        const pages=new Set(p.pages.map(r=>r.site))
        const views=Object.keys(E.sketches.views).filter(site=>!pages.has(site)).map(site=>{
          const {arrival}=P.plan(s,site)
          return {kind:'sketch',site,arrival,finish:arrival+cost,label:'速写《'+E.sketches.views[site][0]+'》'}
        }).sort((a,b)=>a.finish-b.finish)
        views.some(add)
      }
      if(!p.errand)addJob()
      const locker=X.locker(s.floor?.supply)
      if(locker?.stock&&!(p.greens>=3)&&p.cash>=locker.price){
        const {arrival}=P.plan(s,X.lockerSite)
        add({kind:'locker',site:X.lockerSite,room:P.home,arrival,finish:arrival,label:'取一篮时蔬 · '+locker.price+' 枚'})
      }
      return rows
    }
    // The first walk is an ordinary plan with a five-minute budget. No
    // actor or time slot is held. On arrival, ask the room again.
    function firstStop(s){
      const p=s.player
      if(!p.look||!s.tailoring||p.busy||p.errand||p.trip?.potluck||Object.keys(p.contacts).length)return null
      const seen=p.firstLook
      const same=seen&&s.now<seen.until&&P.chance(s,seen.id)
      if(p.trip){
        if(p.trip.run||p.trip.until-p.trip.since>4)return null
        const {to:site,until:arrival}=p.trip
        const boxTime=site===shop&&!p.blueBox&&!H.open(arrival)
        const id=!boxTime&&same?.likely&&same.site===site?seen.id:undefined
        return {kind:'travel',site,arrival,walk:arrival-s.now,id}
      }
      if(p.site===shop&&p.blueBox&&p.blueBox.met==null&&H.present(s)){
        const status=H.view(E,s)
        if(['letter','carried'].includes(status.phase)||status.phase==='signed'&&status.ready)
          return {kind:status.phase,site:shop,walk:0}
      }
      if(p.site===shop&&!p.blueBox&&!H.open(s.now))return choices(s,5).find(q=>q.kind==='handle')||null
      if(seen?.site===p.site&&s.now<seen.until){
        if(same?.likely&&P.locate(s,seen.id).room===p.room)
          return {kind:'meet',id:seen.id,site:p.site,walk:0}
        return {kind:'missed',site:p.site,walk:0,busy:P.locate(s,seen.id).room===p.room}
      }
      // Buying again is not the next step if the player already has food.
      return choices(s,5).find(v=>['handle','meet'].includes(v.kind)||v.kind==='locker'&&!p.greens)||null
    }
    return {counter,warning,delivery,freightText,box,choices,firstStop}
  }
  if(typeof module==='object')module.exports=create
  else root.createDayPlan=create
})(globalThis)
