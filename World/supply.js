// 两个世界共用的食材账。按世界分钟执行事件，画面和查询都不会推进生产。
(function(root){
  'use strict'
  const C=typeof module==='object'?require('./city.js'):root.BayCity
  const lockerSite='boli88',lockerCapacity=2
  const hub='xingang70',sites=['yunshang12','chaoxi21'],raw=['谷蔬','海产']
  const sources=[sites,[C.zones[2].source,C.zones[1].source]]
  const contract=(x,t)=>Math.floor((day(t)-day(x.start))/6)%2
  const roles=[['岑禾','种植',sites[0]],['阿汐','捕捞',sites[1]],['苏棠','采购',hub],['陆行','运输',hub]]
  // 一包按一份分装。常规食材断供时才会采购替代品，已上架的菜不会随报价变名。
  const recipes={
    boli66:[0,'鱼丸串'],boli92:[0,'鲜虾沙拉'],tushu20:[0,'清蒸鱼'],
    chaoxi3:[1,'萝卜汤'],zhonglou17:[1,'阳春面'],beike26:[1,'烤玉米'],xingang55:[0,'海鲜拼盘']
  }
  const food=Object.keys(recipes)
  const kitchen=id=>Object.hasOwn(recipes,id)
  const sum=pair=>pair[0]+pair[1]
  const day=t=>Math.floor(t/1440)
  const shift=[245,260,600,905,920,1150,1305]
  const nextShift=t=>day(t)*1440+(shift.find(n=>n>t%1440)??1440+shift[0])
  function fresh(now,local=false){
    const bins={}
    for(const id of food)bins[id]={stock:[0,0],dish:recipes[id][0]}
    // 开镇结转三包仓库谷蔬，用于新手送货。此后所有原料都要经过生产与采购。
    // The two chilled baskets are opening inventory from the preceding
    // delivery, separate from the three packs reserved for depot work.
    const locker=local?{baskets:Array.from({length:lockerCapacity},()=>({farm:sites[0],at:null})),sold:0,sales:0}:null
    return {start:now,local,...(locker?{locker}:{}),next:nextShift(now),bins,origin:[0,0],reserve:[0,0],source:0,depot:3,held:0,
      harvested:[0,0],used:[0,0],cash:[0,0,0,0],paid:0,returned:0,runs:0,truck:null,history:[]}
  }
  const next=x=>Math.min(x.next,x.truck?.until??Infinity)
  function record(x,t,text){
    x.history.push({at:t,text})
    if(x.history.length>10)x.history.shift()
  }
  function move(x,bank,i,money){
    bank.fund-=money
    x.cash[i]+=money
    if(money>0)x.paid+=money
    else x.returned-=money
  }
  // Ordering moves fish from origin to a reserved lot, not onto the van.
  // Source 1 is the fish market. Sealed reserves from the previous contract
  // cannot be sold or loaded from the pier until the contract changes back.
  const closedDay=(x,t)=>[3,4].includes((day(t)-day(x.start))%6)
  const workAtPier=(stock,pending,road,loading,closed)=>
    loading?'load':pending?'pack':stock?'count':road?'sent':closed?'closed':'empty'
  function pier(x,t){
    const r=x.truck,away=x.source!==0,closed=closedDay(x,t)
    const stock=away?0:x.origin[1]
    const lots=away||!r?[]:r.lots.filter(l=>l.kind===1)
    const units=lots.reduce((total,l)=>total+l.units,0)
    const loaded=!!r?.loaded[1]
    const pending=loaded?0:units,road=loaded?units:0
    const loading=!!pending&&r.to===sites[1]&&r.docked
    const phase=away?'market':workAtPier(stock,pending,road,loading,closed)
    return {phase,closed,stock,pending,road,minutesLeft:loading?r.until-t:0,
      orders:lots.map(({site,units})=>({site,units}))}
  }
  // Optional in community snapshots. Omit an incomplete manifest rather
  // than inventing an empty wharf when the server has not sent one.
  function readPier(q){
    const amount=n=>Number.isInteger(n)&&n>=0&&n<=14
    if(!q||![q.stock,q.pending,q.road].every(amount)||typeof q.closed!=='boolean'||
      ![0,1,2].includes(q.minutesLeft)||!Array.isArray(q.orders)||q.orders.length>food.length||
      q.pending&&q.road||!q.orders.every(l=>l&&food.includes(l.site)&&amount(l.units)&&l.units>0)||
      q.orders.reduce((n,l)=>n+l.units,0)!==q.pending+q.road)return null
    if(q.phase==='market')return !q.stock&&!q.pending&&!q.road&&!q.minutesLeft?q:null
    const phase=workAtPier(q.stock,q.pending,q.road,q.minutesLeft,q.closed)
    return q.phase===phase&&(phase!=='load'||q.pending)?q:null
  }
  function yieldAt(x,t,rain){
    const early=t%1440===245
    // 六日轮换产地。未售存货封存在原产地，已出发的运单始终按原地址送达。
    if(!x.truck&&x.source!==contract(x,t)){
      x.source=contract(x,t)
      const prev=x.origin
      x.origin=x.reserve
      x.reserve=prev
      record(x,t,'本期供货 · '+sources[x.source].map(id=>C.sites[id].title).join('、'))
    }
    const fish=closedDay(x,t)?0:early?8:5
    const amount=[early?26:14,fish]
    for(let i=0;i<2;i++){
      const n=Math.min((i?14:35)-x.origin[i],rain?Math.floor(amount[i]*.75):amount[i])
      x.harvested[i]+=n
      x.origin[i]+=n
      record(x,t,roles[i][0]+(i&&!fish?'休渔，码头今日没有新货':(i?'卸鱼':'收菜')+'，入库 '+n+' 包'+raw[i]+(rain?' · 雨天减产':'')))
    }
  }
  function plan(x,bank,t,level,rain){
    if(x.truck)return
    const lots=[],need=food.map((site,i)=>{
      const target=x.local?({boli66:7,boli92:9,tushu20:8}[site]||3):4
      const have=level(site)+sum(x.bins[site].stock)
      return {site,have,need:target-have,rank:(i+x.runs)%food.length}
    }).sort((a,b)=>a.have-b.have||a.rank-b.rank)
    const floor=x.local?6:120
    let room=30
    function buy(site,k){
      const cost=x.origin[k]<=2?2:1
      if(!room||!x.origin[k]||bank.fund<floor+cost+2)return false
      move(x,bank,k,cost)
      x.origin[k]--;room--
      let lot=lots.find(l=>l.site===site&&l.kind===k)
      if(!lot){lot={site,kind:k,units:0};lots.push(lot)}
      lot.units++
      return true
    }
    // 逐轮分货，短缺时先帮空架。先满足主料，再用剩余产量采购替代食材。
    for(let pass=0;pass<2;pass++){
      for(let n=0;n<9;n++)for(const q of need){
        if(q.need>0&&buy(q.site,recipes[q.site][0]^pass))q.need--
      }
    }
    // Shops first. Refill only sold slots, through the same procurement,
    // wage reserve, cargo limit and road itinerary as other produce.
    if(x.locker)for(let n=x.locker.baskets.length;n<lockerCapacity;n++)if(!buy(lockerSite,0))break
    for(let n=x.held+x.depot;n<6;n++)if(!buy(hub,0))break
    if(!lots.length){
      if(need.some(q=>q.need>0))record(x,t,bank.fund<=floor+3?'采购暂停，预留工资不足':'产地缺货，等下一批收成')
      return
    }
    move(x,bank,2,1)
    move(x,bank,3,1)
    const stops=[...sources[x.source].filter((_,i)=>lots.some(l=>l.kind===i)),...need.filter(q=>lots.some(l=>l.site===q.site)).map(q=>q.site)]
    if(lots.some(l=>l.site===lockerSite)){
      // Insert a stop along the van's route, after the last pickup.
      const cost=(a,b)=>C.duration(C.route(a,b),rain)
      let best=stops.length,extra=Infinity
      for(let i=stops.filter(k=>sources[x.source].includes(k)).length;i<=stops.length;i++){
        const a=stops[i-1],b=stops[i]||hub
        const more=cost(a,lockerSite)+cost(lockerSite,b)-cost(a,b)
        if(more<extra){best=i;extra=more}
      }
      stops.splice(best,0,lockerSite)
    }
    stops.push(hub)
    x.runs++
    x.truck={lots,stops,loaded:[false,false],rain,from:hub}
    depart(x,t)
    record(x,t,'苏棠采购 '+(30-room)+' 包，陆行出发取货')
  }
  function depart(x,t){
    const r=x.truck
    r.to=r.stops.shift()
    r.since=t
    r.until=t+C.duration(C.route(r.from,r.to),r.rain)
    r.docked=false
  }
  function arrive(x,t,receive){
    const r=x.truck
    if(!r.docked){r.docked=true;r.until=t+2;return}
    const i=sources[x.source].indexOf(r.to)
    if(i>=0){
      r.loaded[i]=true
      record(x,t,'陆行在'+C.sites[r.to].title+'取货 · '+raw[i])
    }else{
      const lots=r.lots.filter(l=>l.site===r.to)
      for(const l of lots){
        if(!r.loaded[l.kind])throw Error('食材还未取走')
        if(r.to===hub)x.depot+=l.units
        else if(r.to===lockerSite){
          for(let i=0;i<l.units;i++)x.locker.baskets.push({farm:sources[x.source][0],at:t})
        }else x.bins[r.to].stock[l.kind]+=l.units
      }
      r.lots=r.lots.filter(l=>l.site!==r.to)
      if(lots.length){
        record(x,t,C.sites[r.to].title+'签收 '+lots.map(l=>raw[l.kind]+' × '+l.units).join('、'))
        if(r.to!==hub&&r.to!==lockerSite)receive(r.to)
      }
    }
    if(r.to===hub)x.truck=null
    else {r.from=r.to;depart(x,t)}
  }
  function tick(x,bank,t,{level,receive,shop,rain=false}){
    if(x.truck?.until===t)arrive(x,t,receive)
    if(x.next!==t)return
    x.next=nextShift(t)
    const m=t%1440
    if(m===245||m===905){
      if(m===245)for(let i=0;i<4;i++){
        // 使用合作社的土地、船、仓库和周转箱，按昨日结余交租。留够下一顿饭的钱。
        move(x,bank,i,-Math.max(0,x.cash[i]-6))
      }
      yieldAt(x,t,rain)
    }else if(m===1305){
      for(let i=0;i<4;i++){
        const bought=shop(i,x.cash[i])
        if(bought){
          x.cash[i]-=bought.price
          x.returned+=bought.price
          record(x,t,roles[i][0]+'花 '+bought.price+' 枚买了'+bought.item)
        }
      }
    }else plan(x,bank,t,level,rain)
  }
  function select(x,site,ready){
    const b=x.bins[site],base=recipes[site][0]
    return ready?b.dish:b.stock[base]?base:b.stock[1-base]?1-base:base
  }
  function cook(x,site,ready,max){
    const b=x.bins[site],k=select(x,site,ready)
    const units=Math.min(b.stock[k],max)
    if(units<=0)return 0
    b.dish=k;b.stock[k]-=units;x.used[k]+=units
    return units
  }
  function quote(x,site,goods,stock,online=false,batch=0){
    if(!x||!kitchen(site))return {item:goods.item,price:goods.price+(online&&stock===1?1:0)}
    const b=x.bins[site],k=b.dish,base=recipes[site][0],alt=k!==base
    const scarce=!x.origin[k]&&!b.stock[k]&&x.harvested[k]>0
    const low=stock===1,cut=alt&&!k
    const price=Math.max(1,goods.price+Number(low)+Number(scarce)+(alt?(cut?-1:1):0))
    const item=alt?recipes[site][1]:goods.item
    const road=x.truck?.lots.filter(l=>l.site===site).reduce((a,l)=>a+l.units,0)||0
    const note=[alt?raw[base]+'短缺 · 换菜 '+(cut?'-1':'+1'):'',scarce?raw[k]+'紧缺 +1':'',low?'余一份 +1':'',
      !stock&&!batch&&!sum(b.stock)?'暂无现货':''].filter(Boolean).join(' · ')
    return {item,price,supply:{alt,note,batch,stock:b.stock.slice(),road,kind:k,base:goods.item,basePrice:goods.price}}
  }
  function locker(x){
    if(!x?.locker)return null
    const {baskets,sold,sales}=x.locker,r=x.truck
    const lot=r?.lots.find(l=>l.site===lockerSite)
    let until=null
    if(lot){
      let from=r.to
      until=r.until+(r.docked?0:2)
      for(const to of r.stops){
        if(from===lockerSite)break
        until+=C.duration(C.route(from,to),r.rain)+2
        from=to
      }
    }
    const stock=baskets.length
    return {stock,sold,sales,price:stock===2?3:stock===1?4:0,
      next:lot?.units||0,loaded:!!lot&&r.loaded[0],until,
      first:stock?{...baskets[0]}:null}
  }
  function pickup(x,t,cash,expected){
    const q=locker(x)
    if(!q?.stock)throw Error('公寓菜柜空了，等陆行补货或去集市看看。')
    if(expected!=='时蔬篮/'+q.price)throw Error('菜柜价格已变，请再看一眼。')
    if(cash<q.price)throw Error('零钱不足')
    const basket=x.locker.baskets.shift()
    x.locker.sold++;x.locker.sales+=q.price
    record(x,t,'海湾公寓自提 1 篮 · '+q.price+' 枚')
    return {...basket,price:q.price}
  }
  function load(x,n){
    if(x.depot<n)throw Object.assign(Error('新港仓库谷蔬不足，请等运输员回仓'),{status:409})
    x.depot-=n;x.held+=n
  }
  function release(x,n,site){
    if(x.held<n)throw Error('缺少领货记录')
    x.held-=n
    if(site&&kitchen(site))x.bins[site].stock[0]+=n
    else x.depot+=n
  }
  function people(x,t,time=v=>v){
    const m=t%1440,r=x.truck
    return roles.map(([name,role,site],i)=>{
      if(i<2)site=sources[m>=180&&!r?contract(x,t):x.source][i]
      let trip=null,task='serve',label='休息'
      if(i<2&&((m>=180&&m<245)||(m>=840&&m<905))){
        const closed=i===1&&closedDay(x,t)
        label=closed?'休渔 · 补网':i?'靠岸理货':'收割谷蔬'
        task=closed?'write':'fetch'
      }
      if(i<2&&((m>=245&&m<260)||(m>=905&&m<920))){
        task='write';label='登记入库'
      }
      if(i===2&&shift.some(v=>[260,600,920,1150].includes(v)&&m>=v-15&&m<v+12)){task='write';label='核对采购单'}
      if(i===3&&r){
        site=r.docked?r.to:null
        if(!site)trip={from:r.from,to:r.to,since:time(r.since),until:time(r.until)}
        task=r.docked?'fetch':r.loaded.some(Boolean)?'carry':'approach'
        label=(r.docked?'装卸 · ':'前往')+C.sites[r.to].title
      }
      return {id:'supply'+i,name,role,site,trip,task,label,mode:trip?'walk':label==='休息'?'rest':'work',cash:x.cash[i]}
    })
  }
  function report(x,t,time=v=>v){
    const r=x.truck
    return {source:x.source,pier:pier(x,t),workers:people(x,t,time),origin:x.origin.slice(),depot:x.depot,held:x.held,paid:x.paid,returned:x.returned,
      used:x.used.slice(),harvested:x.harvested.slice(),runs:x.runs,
      cargo:r?r.lots.map(l=>({...l,loaded:r.loaded[l.kind]})):[],
      history:x.history.slice(-6).map(e=>({...e,at:time(e.at)}))}
  }
  function valid(x,t,local=false){
    const nat=n=>Number.isSafeInteger(n)&&n>=0
    const pair=a=>Array.isArray(a)&&a.length===2&&a.every(nat)
    if(!x||!Number.isSafeInteger(x.start)||x.start>t||x.local!==local||x.next!==nextShift(t)||
      ![x.held,x.depot,x.paid,x.returned,x.runs].every(nat)||x.held+x.depot>6||
      ![0,1].includes(x.source)||![x.harvested,x.used,x.origin,x.reserve].every(pair)||x.reserve[0]>35||x.reserve[1]>14||!Array.isArray(x.cash)||x.cash.length!==4||
      x.origin[0]>35||x.origin[1]>14||!x.cash.every(nat)||x.paid-x.returned!==x.cash.reduce((a,b)=>a+b,0)||
      !Array.isArray(x.history)||x.history.length>10||x.history.some(e=>!Number.isSafeInteger(e?.at)||typeof e.text!=='string')||
      !food.every(id=>pair(x.bins?.[id]?.stock)&&[0,1].includes(x.bins[id].dish)))return false
    const box=x.locker
    if(local?(!box||!Array.isArray(box.baskets)||box.baskets.length>lockerCapacity||
      !box.baskets.every(b=>b&&sources.some(pair=>pair[0]===b.farm)&&(b.at===null||nat(b.at)&&b.at<=t))||
      !nat(box.sold)||!nat(box.sales)||box.sales<3*box.sold||box.sales>4*box.sold):box!==undefined)return false
    const destinations=[...food,hub,...(box?[lockerSite]:[])]
    const r=x.truck
    if(r){
      if(!Array.isArray(r.lots)||r.lots.length>(box?17:16)||!r.lots.every(l=>l&&destinations.includes(l.site)&&nat(l.units)&&l.units>0&&
        [0,1].includes(l.kind)&&(kitchen(l.site)||l.kind===0))||
        r.lots.reduce((n,l)=>n+l.units,0)>30||!Array.isArray(r.loaded)||r.loaded.length!==2||!r.loaded.every(v=>typeof v==='boolean')||
        !Array.isArray(r.stops)||r.stops.length>(box?11:10)||!Number.isSafeInteger(r.since)||r.since>t||r.until<=t||
        typeof r.rain!=='boolean'||typeof r.docked!=='boolean')return false
      const sites=sources[x.source]
      const route=[r.from,r.to,...r.stops],allowed=[...sites,...destinations]
      if(box&&r.lots.reduce((n,l)=>n+(l.site===lockerSite?l.units:0),box.baskets.length)>lockerCapacity)return false
      if(route.at(-1)!==hub||!route.every((id,i)=>allowed.includes(id)&&(!i||route[i-1]!==id))||
        new Set(route.slice(1)).size!==route.length-1||!r.lots.every(l=>route.slice(1).includes(l.site)&&
          (r.loaded[l.kind]||route.slice(1).indexOf(sites[l.kind])>=0&&route.indexOf(sites[l.kind],1)<route.indexOf(l.site,1))))return false
      const arrival=r.since+C.duration(C.route(r.from,r.to),r.rain)
      if(r.until!==arrival+(r.docked?2:0)||r.docked&&t<arrival)return false
    }
    return [0,1].every(i=>{
      const onRoad=(r?.lots||[]).reduce((a,l)=>a+(l.kind===i?l.units:0),0)
      const shops=food.reduce((a,id)=>a+x.bins[id].stock[i],0)
      const packed=box&&!i?box.baskets.length+box.sold-lockerCapacity:0
      return packed>=0&&x.harvested[i]+(i?0:3)===x.origin[i]+x.reserve[i]+shops+onRoad+x.used[i]+packed+(i?0:x.depot+x.held)
    })
  }
  const substitute=site=>kitchen(site)?recipes[site][1]:null
  const api={roles,sites,sources,raw,food,kitchen,fresh,next,tick,select,cook,quote,lockerSite,locker,pickup,load,release,people,pier,readPier,report,valid,substitute}
  if(typeof module==='object')module.exports=api
  else root.BaySupply=api
})(globalThis)
