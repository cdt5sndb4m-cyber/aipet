(function(root){
  'use strict'
  const C=BayCity,V=BayView,E=BayWorld,B=BayCatalog
  const P=E.presence,G=E.groceries,S=G.supper
  const $=id=>document.getElementById(id)
  const siteButton=b=>`<button data-site="${b.id}">${b.title}<small>${b.address}</small></button>`
  function roadIndex(query,n,limit=24,neighbors=''){
    const rows=[]
    for(const r of query?C.streets:C.zones[n].roads){
      const list=r.sites.map(k=>C.sites[k]).filter(b=>
        !query||[r.name,r.block,b.title,b.address,...b.rooms.map(x=>x.door)].join(' ').includes(query))
      if(!list.length)continue
      if(rows.length===limit){
        rows.push('<button data-more="'+(limit+24)+'">显示更多街道</button>')
        break
      }
      rows.push(`<details ${query?'open':''}><summary>${r.name}　·　${r.block}</summary><p>${r.note}</p><div class="address-grid">${list.map(siteButton).join('')}</div></details>`)
    }
    return neighbors+rows.join('')||'<small>没有找到门牌或街坊。</small>'
  }
  function streets({state,modal,act,choose,notice,esc,afterTravel,chatInfo}){
    const rain=()=>E.weather(state())==='雨'
    const film=BayFilm.controller({state,modal,act,notice,afterTravel})
    function dinners(){
      const s=state(),all=[]
      for(const z of C.zones.slice(1)){
        const row=s.groceries.rows[z.n]
        for(const v of S.details(row,z,s.now))all.push({...v,z})
      }
      const count=all.filter(v=>v.host>=0).length
      const cards=BayMarket.recent(all,s.now).slice(0,18).map(v=>BayMarket.card(v.z,v,s.now)).join('')
      modal('街坊晚饭',`<div class="visitHead"><b>${E.clock(s.now)}　今天约了 ${count} 桌</b>
        <small>先在集市碰面，熟悉后才会约饭。点开看看他们在哪儿。</small></div>
        <div id="visitList" class="street-index">${cards||'<small>还没人碰面。午后开始，街坊陆续下班赶集。</small>'}</div>
        <button data-action="directory">回到城市地图</button>`)
    }
    function station(n){
      if(!C.zones[n])return
      modal('城市公交',BayBusView.board(state(),n))
    }
    function lineInfo(id,n){
      const l=BayTransit.line(id)
      const stops=l.stops.map(p=>{
        const z=C.zones[p.zone],ref=z.market||'zhonglou1'
        return `<button class="busPair" data-site="${ref}"><b>${z.region} · ${p.title}</b>
          <small>${z.n===n?'所选站点 · ':''}${C.sites[ref].title}　路线 ›</small></button>`
      }).join('')
      modal(l.id+' 路',`<div class="busSchedule"><div class="busHead"><b>${l.stops[0].title} ⇄ ${l.stops[7].title}</b>
        <small>两端 05:10 首发 · 22:46 末发 · 站间 ${l.step-1} 分钟</small></div>
        <button data-platform="${l.axis+n}">看${C.stops[l.axis+n].title}街景</button>
        <small>点门牌查看路线。跨线会自动比较两个换乘站，满座后按到站顺序等下一班。</small>${stops}
        <button data-bus="${n}">返回站牌</button></div>`)
    }
    function directory(){
      const s=state(),here=C.area(P.locate(s).point)
      let n=V.area()
      modal('栖澜市',`<input type="search" id="finder" placeholder="搜索街坊姓名、街道、店名或门牌" aria-label="查门牌和街坊">
        <div id="atlas"></div><div id="roadIndex" class="street-index"></div>`)
      const atlas=$('atlas'),index=$('roadIndex'),finder=$('finder')
      function draw(){
        const z=C.zones[n],entry=z.market||'zhonglou1'
        const from=s.player.site||s.player.trip.to
        const path=C.route(from,entry)
        const trip=s.player.trip?.run?s.player.trip:s.groceries&&!s.player.trip&&BayTransit.plan(from,entry,s.now,rain())
        const routeText=trip?BayBusView.linesOf(trip)+' · '+E.clock(trip.until)+' 到':''
        const blocks=BayAtlas.map(n,here,trip)
        atlas.innerHTML=`<div class="atlasFacts"><b>${C.wards.length} 区　${C.zones.length} 街区</b><span>${C.streets.length} 条街 · ${Object.keys(C.sites).length} 栋楼</span></div>
          <div class="atlasLand"><svg viewBox="0 0 480 232" preserveAspectRatio="none" aria-hidden="true">${blocks}</svg>
          ${BayAtlas.labels(n,here,trip)}</div>
          <div class="atlasFacts"><b>${z.region} · ${z.theme}</b><span class="atlasHere">我在${C.zones[here].name}</span></div>
          <div class="atlasZones">${C.zones.filter(q=>q.ward===z.ward).map(q=>`<button data-zone="${q.n}" aria-pressed="${q.n===n}">${q.name}</button>`).join('')}</div>
          <div class="atlasTrip"><div><b>${C.sites[entry].title}</b><small>${s.player.trip?'抵达后 · ':''}${path.meters?path.meters+' 米 · 步行 '+C.duration(path,rain())+' 分钟':'你就在这里'}</small></div>
          <button data-preview="${n}">看街景</button><button class="primary" data-site="${entry}">路线</button></div>
          ${trip?`<button class="atlasBus" ${s.player.trip?'data-watch="me"':'data-site="'+entry+'"'}>${s.player.trip?'跟随我':'公交'}　${routeText} ›</button>`:''}
          <button class="busEnter" data-bus="${n}">城市公交　${z.name}<span>时刻表与跟车 ›</span></button>
          ${s.groceries?'<button class="dinnerLink" data-dinners>街坊晚饭　<span>看全市今天的约饭 ›</span></button>':''}
          <button class="atlasSketch" data-site="${z.source||entry}">写生 · ${C.sites[z.source||entry].title}　《${E.sketches.views[z.source||entry][0]}》 ›</button>`
        index.innerHTML=roadIndex('',n)
        index.scrollTop=0
      }
      atlas.onclick=e=>{
        const d=e.target.dataset
        if(d.ward!==undefined)n=C.zones.find(q=>q.ward===Number(d.ward)).n
        else if(d.zone!==undefined)n=Number(d.zone)
        else return
        draw()
      }
      index.onclick=e=>{
        const limit=e.target.dataset.more
        if(limit)index.innerHTML=roadIndex(finder.value.trim(),n,Number(limit),BayNeighborStories.search(s,finder.value))
      }
      finder.oninput=()=>{
        const query=finder.value.trim()
        atlas.hidden=!!query
        index.innerHTML=roadIndex(query,n,24,BayNeighborStories.search(s,query))
        index.scrollTop=0
      }
      draw()
    }
    // A familiar face in the same public room can wave back. Never interrupt
    // a shift, a meal, a conversation or a trip to show a different outfit.
    function canWave(s,room,id){
      const person=s.roster[id]
      if(!BayMotion.directional(id)||!person||person.custom||person.picture)return false
      const a=s.actors[id],p=s.player
      if(!a||!room||a.travel||a.place==='home'||!P.known(s,id)||p.busy||p.trip||p.room!==room||
        root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false
      const at=P.locate(s,id)
      if(at.site!==p.site||at.room!==room||at.task||E.daily.actor(s,a).task||
        !['rest','practice','wait','peerWait'].includes(BayMotion.local(s,a).mode))return false
      const suit=E.dressing.current(s,id)?.suit
      const row=BayTailor.signature(id)
      return !suit||BayTailor.slots.every((key,i)=>suit[key]===row[i])
    }
    function inside(b,key){
      const s=state(), room=C.doors[key]||b.rooms[0]
      const offer=room.key===s.player.room?E.dayPlan.firstStop(s):null
      const guest=offer?.kind==='meet'&&!offer.walk?offer.id:null
      const {cast,scene,live,crew,freight,there,desk,used,leftovers,ms}=BayStorefront.interior(s,b,room,rain(),false,guest)
      const tables=b.kind==='home'||b.kind==='neighbor'?
        BayBooth.kitchen(room.key,cast,s.now%1440,rain(),$('dialog'),ms):
        BayBooth.service(b.id,cast,s.now%1440,rain(),used,$('dialog'),leftovers,ms)
      const desc=live.map(id=>{
        const p=s.roster[id],hero=B.star(p),known=P.known(s,id)
        const who=known?p.name:hero?.motif
        if(!who)return '一位还没认识的居民'
        return (hero?hero.label+' · ':'')+who+' · '+(E.daily.actor(s,s.actors[id]).label||s.actors[id].reason)
      }).concat(crew.map(n=>n.name+' · '+E.daily.status(s,n).label))
      for(const p of freight){
        if(p.partner&&p.id>p.partner&&freight.some(q=>q.id===p.partner&&q.partner===p.id))continue
        desc.push(p.name+' · '+p.label)
      }
      if(s.player.room===room.key)desc.unshift(b.id===E.film.shop&&!C.onDuty(b.id,s.now)?'你在橱窗前':'你在这里')
      const pickup=there&&desk?.ready.length&&s.player.room===room.key?
        `<button class="mailDrawer" data-collect-mail aria-label="从取信格取走 ${desk.ready.length} 张明信片"><span>${desk.ready.length}</span></button>`:''
      const greeting=id=>`<button data-meet="${id}" class="primary"${id===guest?' data-first-meet':''}>向${B.star(s.roster[id])?.motif||(s.actors[id].mode==='work'?'值班的居民':'身旁的居民')}打招呼</button>`
      const strangers=there?live.filter(id=>!P.known(s,id)&&P.hint(s,id).publicNow):[]
      const welcome=strangers.includes(guest)?greeting(guest):''
      const greet=strangers.filter(id=>id!==guest).map(greeting).join('')
      const wave=live.filter(id=>canWave(s,room.key,id)).map(id=>
        `<button data-wave="${room.key}" data-wave-id="${id}">向${esc(s.roster[id].name)}挥手</button>`).join('')
      const photos=live.filter(id=>!E.encounters.reason(s,id)).map(id=>
        `<button data-shutter="${id}">和${s.roster[id].name}拍照</button>`).join('')
      const street=b.id===E.film.shop&&!C.onDuty(b.id,s.now)
      const outside=street?BayFilm.window(s):''
      const floor=`<div class="room ${b.kind}${street?' bookOutside':''}">${scene}${pickup}${outside}</div>`
      const moment=BayKitchen.moment(s,room)
      if(moment)return '<div class="liveKitchen">'+tables+'<div class="mealSide">'+moment+
        BayKitchen.conversation(s,chatInfo(s.player.busy.id),esc)+floor+'</div></div>'
      const pastry=room.key===E.bread.room?BayCafe.link(s,'room'):''
      return `${floor}${welcome}${pastry}${BayTogether.hint(s,room.key)}${tables}
        <small>${desc.join('　')||'这里看起来很安静。'}</small>${greet}${wave}${photos}`
    }
    function task(p){
      if(!p.errand)return ''
      const site=C.sites[p.errand.site], loaded=p.errand.loaded
      const dest=loaded?site:C.sites.xingang70
      const freight=E.dayPlan.freightText(state(),site.id)
      return `<div class="prom"><strong>给${site.title}补货 · 5 金币</strong>
        <small>${loaded?'已领货，营业时交给店员':'去新港路 70 号仓库领货 · 06:00–23:00'}</small>
        ${freight?'<small>'+freight+'</small>':''}
        <button data-site="${dest.id}">查看${dest.title}</button></div>`
    }
    function friends(s,z,i,minutes){
      const r=s.groceries.rows[z.n],h=r.homes[i],p=z.locals[i]
      const list=S.friends(r,i,s.now).slice(0,3).map(f=>{
        const q=z.locals[f.j]
        const how=f.score>=5?'常来往':f.score>=2?'相熟':f.score?'见过面':'许久未见'
        return `<button data-room="${q.room}">${q.name}　${how}<small>碰面 ${f.talks} 次 · 同桌 ${f.meals} 次 · 请客 ${f.help} 次</small></button>`
      }).join('')
      const give=!minutes&&s.player.greens&&G.accepts(s.groceries,z.n,i)
      return `${h.parcel?'<small>你留的菜在门口，等街坊回家收下。</small>':''}
        ${give?`<button class="primary" data-give="${p.room}">在门口留一篮菜</button>`:''}
        <div class="visitFriends">${list||'<small>还没在集市和街坊聊过。</small>'}</div>`
    }
    function nextDoor(s,z){
      if(!s.player.greens||s.player.site!==z.market)return ''
      const r=s.groceries.rows[z.n]
      const choices=z.locals.map((p,i)=>({p,i,mins:C.duration(C.route(z.market,p.home),rain())}))
        .filter(q=>G.accepts(s.groceries,z.n,q.i)&&s.now%1440+q.mins<q.p.end)
        .sort((a,b)=>r.homes[b.i].hungry-r.homes[a.i].hungry||a.mins-b.mins)
      if(!choices.length)return ''
      const {p,mins}=choices[0]
      return `<button class="dinnerLink" data-room="${p.room}">给${p.name}捎菜<span>步行 ${mins} 分钟 ›</span>
        <small>家中没有余粮，${E.clock(p.end)} 下班前可以留在门口。</small></button>`
    }
    function visit(ref,key,receipt=''){
      const s=state(), b=C.sites[ref], room=C.doors[key]||b.rooms[0]
      const roomName=r=>{
        const occupant=C.occupied(s,r.key)
        return occupant?(P.known(s,occupant)?s.roster[occupant].name+'家':'邻居'):r.title
      }
      V.unwatch()
      V.focus(b,true)
      const busy=s.player.trip||s.player.busy
      const offer=E.counter(s,ref), path=C.route(s.player.site||s.player.trip.to,ref)
      const minutes=busy?Infinity:C.duration(path,rain())
      const route=C.itinerary(Array.from(new Set(path.points.map(p=>p.street).filter(Boolean))))
      const person=C.occupied(s,room.key)
      const list=b.rooms.map(r=>`<option value="${r.key}" ${r.key===room.key?'selected':''}>${r.kind==='resident'?r.door+' 室':C.roomLabel(r)} · ${roomName(r)}</option>`).join('')
      const jobEnd=s.floor?.jobs[ref]?.[0]?.end
      const seats=E.daily.menu(s,ref)
      const meal=busy?.kind==='dine'&&busy.site===ref?
        `<button data-job="stand" data-ref="${ref}">提前离座 · 不退餐费</button>`:
        !minutes&&offer?.staff&&seats.length?`<strong>堂食 · 选座后用餐 18 分钟</strong>
          <div class="meal-grid">${seats.map(({seat,dirty,taken,served})=>{
            const hint=dirty?'待收桌':taken?'有人':!offer.stock?'售罄':!served?'暂忙':E.clock(served)+' 上菜'
            return `<button data-dine="${seat}" data-expected="${E.quote(offer)}" data-ref="${ref}" ${!served||!offer.stock||s.player.cash<offer.price?'disabled':''}
              ${dirty?'data-dirty':''}>${seat<2?'一':'二'}桌 · ${seat%2?'右':'左'}<small>${hint}</small></button>`
          }).join('')}</div>`:''
      const buy=label=>`<button data-buy="${ref}" data-expected="${E.quote(offer)}" class="primary">${label}</button>`
      const checkout=offer&&ref!=='zhonglou9'?`<div class="prom"><div class="detail"><strong>${offer.item}${offer.taste?' · '+E.bread.name[offer.taste]:''} · ${offer.price} 金币</strong><span>余 ${offer.stock} 份</span></div>
        ${offer.taste?'<small>这一份按你的口感试烤，卖完就换下一份。</small>':''}${BayMarket.tag(offer.supply)}
        ${jobEnd?`<small>${E.clock(jobEnd)} 预计上架 · 在途货物暂不出售</small>`:''}
        ${offer.staff?`<button data-npc="${offer.staff.id}">${offer.staff.name} 当班 · 查看班次</button>`:'<small>已打烊，下个班次再来吧。</small>'}
        <small>累计营业额 ${offer.sales} · 你的零钱 ${s.player.cash}</small>
        ${!minutes&&offer.staff&&offer.stock?buy(seats.length?'外带一份':'买一份'):''}${meal}</div>`:''
      const fitting=ref==='zhonglou9'&&s.tailoring?BayFitting.store(s,offer,!minutes,receipt):''
      const job=s.player.errand
      const canAccept=offer?.staff && b.place && offer.stock<=2 && !job && s.player.lastDelivery!==E.day(s.now)
      const action=canAccept?['acceptJob','接下补货委托 · 5 金币']:
        job && ref==='xingang70' && !job.loaded?['collect','领取店铺货物']:
        job?.loaded && ref===job.site?['deliver','交给店员 · 领取 5 金币']:null
      const routeAlert=!busy?E.dayPlan.warning(s,ref):''
      const pathToStock=canAccept?E.dayPlan.delivery(s,ref):null
      const shipping=E.dayPlan.freightText(s,ref,pathToStock)
      const hold=pathToStock&&pathToStock.arrive!==pathToStock.collect
      const closed=action?.[0]==='collect'&&!BayHandoff.open(s.now)
      const unavailable=action?.[0]==='deliver'&&!offer?.staff
      const request=action&&!minutes?`<button data-job="${action[0]}" data-ref="${ref}" class="${hold?'':'primary'}" ${closed||unavailable?'disabled':''}>${hold?'先接单 · 开仓后再取货':closed?'开仓后再领货':unavailable?'等店员上班':action[1]}</button>`:''
      const blue=ref===BayHandoff.shop?BayCounter.link(s):''
      const nextBox=ref===BayHandoff.shop&&!blue?E.dayPlan.box(s):null
      const boxHint=nextBox?.wait?'23:00 夜班会把空箱放到柜台边，到时可以搭把手。':''
      const warning=line=>line?'<small class="tripNote">'+line+'</small>':''
      const guidance=warning(routeAlert)+warning(boxHint)
      const atMeal=room.key===s.player.room&&['potluck','supper'].includes(busy?.kind)
      const travel=atMeal?'':busy?'<small>'+P.describe(s)+' · 还需 '+(busy.until-s.now)+' 分钟</small><button data-action="finishTask">'+(s.player.trip?'直接到达':'完成这段活动')+'</button>':minutes?`<small>${route} · 约 ${path.meters} 米</small><div class="routeChoices"><button data-depart="${ref}" class="primary">步行直达 · ${minutes} 分钟</button><button data-scenic="${ref}">沿途看看</button></div>`:b.kind==='home'&&room.key!==s.player.room?'<small>你就在这栋楼，可以换房号拜访邻居。</small>':'<small>你现在就在这里。</small>'
      const directions=minutes&&!busy?`<div class="tripChoices"><strong>出发即到 · 只消耗游戏时间</strong>
        ${travel}${BayBusView.option(s,ref)}</div>`:''
      const depot=s.floor?.supply&&['xingang70',...BaySupply.sources.flat()].includes(ref)?
        BayMarket.board(BaySupply.report(s.floor.supply,s.now),s.floor.fund,E.clock):''
      const fair=s.groceries&&(b.bazaar||b.orchard)?BayMarket.fair(E.groceries.report(s.groceries,b.zone),!minutes&&b.bazaar,s.player.cash,false,s.player.greens||0,!!(b.bazaar&&directions)):''
      const z=C.zones[b.zone],i=z.locals.findIndex(p=>p.room===room.key)
      const h=i>=0&&s.groceries?.rows[b.zone].homes[i]
      const today=h&&S.details(s.groceries.rows[z.n],z,s.now,i)[0]
      const link=h&&BayTransit.links.find(l=>l.worker.room===room.key)
      const neighbor=h&&G.resident(s,z.n,i,rain())
      const residentHere=h&&neighbor.site===ref&&neighbor.room===room.key
      const visiting=h&&neighbor.visiting&&C.doors[neighbor.room]
      const current=h&&(residentHere?'在家':visiting?C.sites[neighbor.site].title+' '+visiting.door+' 室':
        neighbor.site?C.sites[neighbor.site].title:'在外')
      const where=h&&(!residentHere&&visiting?'data-room="'+neighbor.room+'"':!residentHere&&neighbor.site?'data-site="'+neighbor.site+'"':'')
      const whereabouts=where?'<button class="visitLocation" '+where+'>'+current+' · '+neighbor.label+' ›</button>':
        h?'<small class="visitLocation">'+current+' · '+neighbor.label+'</small>':''
      const wardrobe=h&&G.wardrobe(z.locals[i].id,h.clothes||0)
      const family=h?`${today?BayMarket.card(z,today,s.now):''}<section class="bayRecipe"><button type="button" class="hostArt" aria-label="近看住户当前动作" data-zoom-art>${BayVenue.portrait(neighbor,neighbor,s.now%1440)}</button>
        <b>${z.locals[i].name}家的厨房 · 余 ${h.pantry} 篮${h.carry?' · 在途 '+h.carry+' 篮':''}</b>
        ${whereabouts}
        <small>下班 ${E.clock(z.locals[i].end)} · 已买 ${h.bought} 篮 · 已吃 ${h.meals} 餐</small>
        <small>现金 ${h.cash} 枚 · 工资 ${h.wages} 枚 · 菜钱 ${h.spent} 枚 · 房租 ${h.rent} 枚</small>
        ${neighbor.dressed?'<small>偏爱'+BayTailor.styles[wardrobe.style]+' · 今日穿搭 '+BayFitting.names({coat:neighbor.coat,...neighbor.look})+'</small><small>代售摊购入 '+(wardrobe.receipts.map(q=>BayTailor.find(q.id).item).join('、')||'暂无')+' · 共 '+G.clothesCost(h.clothes)+' 枚</small>':''}
        <small>请客 ${h.given} 次 · 受邀吃饭 ${h.received} 次 · 你送来 ${h.presents} 篮</small>
        ${link?`<button data-commuter="${link.id}">查看跨区通勤表</button>`:''}
        ${friends(s,z,i,minutes)}
        <button data-site="${z.market}">看看附近的集市</button> <button data-dinners>街坊晚饭</button></section>
        ${BayNeighborStories.render(BayNeighborStories.resident(s,z,i))}`:''
      const kitchen=BayKitchen.home(s,room)
      const social=person&&P.known(s,person)&&!busy?
        '<button data-plan-meal="'+person+'">带菜来'+s.roster[person].name+'家做饭</button>':
        busy?.potluck?.id===person&&person?BayKitchen.journey(s):''
      const personInfo=atMeal?'':person&&!P.known(s,person)?(!minutes?`<button data-meet="${person}" class="primary">敲门 · ${room.door} 室</button>`:''):person?`<button data-person="${person}">找${s.roster[person].name} · ${E.location(s,person)}</button>`:
        room.kind==='vacant'?`<button data-vacant="${room.key}">安排一位新居民入住</button>`:''
      const outside=ref===E.film.shop&&!offer.staff
      const films=BayFilm.nearby(s,ref)+(ref===E.film.shop&&!outside?BayFilm.window(s):'')
      const page=E.sketches.views[ref]
      const draw=!minutes&&page&&!s.player.pages.some(x=>x.site===ref)?
        `<button data-sketch="${ref}">街边速写 · 《${page[0]}》 · ${E.sketches.minutes(s)} 分钟</button>`:''
      const submit=!minutes&&ref===E.sketches.shop&&offer.staff?'<button data-action="publish">交三幅街景 · 8 金币</button>':''
      const mail=ref===C.venues.plaza?E.daily.shifts.mail(s).filter(c=>c.posted!=null&&c.claimed==null):[]
      const mailbox=mail.length&&!minutes?`<button class="primary" data-collect-mail>从钟楼取信格取出 ${mail.length} 张明信片</button>`:''
      const scene=inside(b,room.key)
      modal(b.title,`<small>${C.roads[b.road].block} · ${b.address}</small>
        <select id="door" ${fair||outside?'hidden':''} aria-label="楼层和房号">${list}</select>${ref===E.teaTrail.shop||ref===E.lantern.tower?BayTea.slot(s):''}${mailbox}
        ${directions}${room.key===P.home?scene+BayEntry.link(s,true):''}${kitchen}${blue}${films}${guidance}${room.key===P.home?'':scene}${fitting}
        <p ${fair||h||atMeal?'hidden':''}>${person&&!P.known(s,person)?'这里住着一位邻居。08:00 到 22:00 可以来敲门。':person && room.kind==='vacant'?esc(s.roster[person].bio)||'新搬来的邻居。':ref==='boli66'?'全天营业，三班店员轮流照看货架。':room.detail}</p>
        ${!minutes&&s.player.look&&offer?.staff&&!fitting&&!receipt&&!(ref===E.teaTrail.shop&&E.teaTrail.returnVisit(s))?'<small data-greeting>'+offer.staff.name+'说「'+P.callName(s.player)+'，'+(!offer.stock?'今天这份卖完了，等补货再来吧。':seats.length?'坐下吃，还是带走？':'要来一份'+offer.item+'吗？')+'」</small>':''}
        ${BayLantern.hint(s,ref)}${receipt&&!fitting?'<strong>'+receipt+'</strong>':''}${family}${fair}${fair&&b.bazaar&&!busy&&s.player.greens>=2?BayKitchen.join:''}${fair&&b.bazaar&&!busy?nextDoor(s,z):''}${directions?'':travel}${!atMeal?BayKitchen.noteLink(s,room.key):''}${social}${draw}${submit}${warning(shipping)}${request}${depot}${checkout}${personInfo}${!request?task(s.player):""}
        <div class="actions"><button data-action="directory">其他街道</button><button data-action="bag">我的口袋</button></div>`)
      $('door').onchange=e=>visit(ref,e.target.value)
    }
    function letters(page='stars',top=0){
      const s=state(),stars=Object.keys(B.stars).filter(id=>s.actors[id])
      const folk=B.arrivals.concat(B.sisters).map(p=>p.id).filter(id=>s.actors[id])
      const mail=E.daily.shifts.mail(s),ready=mail.filter(c=>c.posted!=null&&c.claimed==null)
      const tabs=[['stars','AI 娘',stars.length],['locals','街坊',folk.length],['mail','钟楼信箱',ready.length||'']]
      if(!tabs.some(([k])=>k===page))page='stars'
      const nav=tabs.map(([k,title,count])=>`<button data-letters="${k}" aria-pressed="${k===page}">${title} <b>${count}</b></button>`).join('')
      const copy={
        qianqian:['折页修整师','要挑一根丝线吗？我正打算给姐姐的扇子换个穗子。'],
        wenwen:['潮汐观察员','你有没有试过，从望远镜的另一头看码头？'],
        chengxi:['码头观测员','今早的潮水退到第几级台阶了？我留了半页纸，等你来画。'],
        tangli:['面包试烤师','我在试做辫子面包。先吃脆边，还是先揪软心？'],
        wandeng:['夜航灯巡检员','黄围巾，圆眼镜。看见星灯晃两下，就是我在打招呼。']
      }
      function card(id){
        const p=s.roster[id],a=s.actors[id],hero=B.star(p),hint=P.hint(s,id)
        const {site,publicNow,usual}=hint,b=C.sites[site]
        const known=P.known(s,id),off=E.week.isOff(s,id,E.day(s.now))
        const title=hero?.label||copy[id][0],note=hero?.note||copy[id][1]
        const chance=P.chance(s,id)
        const status=chance?(chance.minutes===0?'就在这里':chance.likely?'预计在场至 '+E.clock(chance.until):'此刻在场，步行可能赶不上'):
          publicNow?'此刻在场':!usual?'常去':off?'今日轮休':'通常值班'
        const schedule=usual?E.clock(p.start)+' – '+E.clock(p.end):'在家办公'
        const caption=known?p.name+' · '+(hero?.motif||'已相识'):hero?.motif||'尚未认识'
        return `<button class="letterCard" data-letter="${id}" data-site="${site}">
          <span class="letterArt"><img src="${id}_idle.png" alt="${title}"></span>
          <span class="letterCopy"><b>${title}</b><em>${caption}</em><span>${note}</span>
          <strong>${b.title}　›</strong><small>${status} · ${b.address}</small>
          <small>${schedule}${publicNow&&a.mode==='work'?'　当班中':''}</small></span></button>`
      }
      function inbox(){
        const counter=ready.length?`<button class="mailPickup" data-site="${C.venues.plaza}">去老城钟楼取信 · ${ready.length} 张　›</button>`:''
        const stack=mail.map(c=>{
          const p=s.roster[c.id],hero=B.star(p),claimed=c.claimed!=null
          const stage=claimed?'已签收':c.posted!=null?'等你来取':c.illustrated!=null?'等邮差盖戳':'等图书馆配画'
          const place=B.places[c.place].name
          if(claimed){
            const cover=BayCards.cover(c.id)
            return `<button class="letterCard post mailed" data-letter="${p.id}" data-read-card="${p.id}">
              <span class="tinyPrint">${cardFace(c.id)}</span>
              <span class="letterCopy"><b>${esc(p.name)}<em> · ${cover.title}</em></b>
              <span>${esc(hero.card)}</span><strong>翻开明信片　›</strong></span></button>`
          }
          return `<article class="letterCard post" data-letter="${p.id}"><span class="letterArt"><img src="${p.id}_idle.png" alt=""></span>
            <span class="letterCopy"><b>${p.name}</b><em>${hero.label} · ${stage}</em>
            <span>完成「${p.goal}」的第 ${c.practice} 次练习后写下。</span>
            <strong>${place} · ${E.stamp(c.written)}</strong>
            <small>${c.posted!=null?'钟楼邮戳 · '+E.stamp(c.posted):'还在制作中'}</small></span></article>`
        }).join('')
        return counter+(stack||'<p class="emptyMail">信箱还是空的。和 AI 娘打过招呼后，等她下一次完成自己的练习。</p>')
      }
      const box=page==='mail'
      const instruction=box?'每人一张。图书馆配画，钟楼盖戳，轮休就顺延。取回后可在这里重读。':
        '点纸条看公共门牌，走到她身边打招呼。'+(page==='stars'?'这里是非官方拟人角色，聊天默认在本地运行。':'')
      const rows=box?inbox():(page==='stars'?stars:folk).map(card).join('')
      modal('街角留言板',`<nav class="letterTabs">${nav}</nav><small>${instruction}</small>
        <section class="letterBoard" data-page="${page}">${box?'':BayCircleView.post(s)}${rows}</section>`)
      $('dialog').querySelector('.letterBoard').scrollTop=top
    }
    function cardFace(id){
      const title=BayCards.cover(id)
      return `<svg viewBox="0 0 617 408" role="img" aria-label="${title.alt}">${BayCards.painting(id,0,0,617,408)}</svg>`
    }
    function reader(id){
      const s=state(),received=E.daily.shifts.mail(s).filter(c=>c.claimed!=null)
      const index=received.findIndex(c=>c.id===id)
      if(index===-1)return
      const c=received[index],p=s.roster[id],star=B.star(p)
      if(!star)return
      const name=esc(p.name),cover=BayCards.cover(id)
      const n=received.length,near=d=>received[(index+d+n)%n].id
      const before=$('dialog').querySelector('.letterBoard')?.scrollTop??$('dialog').querySelector('.postReader')?.dataset.top??0
      const seal='<svg viewBox="0 0 100 70" aria-hidden="true">'+BayCards.seal(38,35,30)+
        '<path d="M59 29q8-6 16 0t19 0m-35 8q8-6 16 0t19 0m-35 8q8-6 16 0t19 0" fill="none" stroke="#9e3925" stroke-width="2"/></svg>'
      const from=c.place==='home'?'家中':B.places[c.place].name
      modal(name+'的明信片',`<section class="postReader" data-received="${id}" data-top="${before}">
        <button class="turnCard" data-turn-card aria-pressed="false" aria-label="翻到留言面">
          <span class="souvenir">
            <span class="paintSide" aria-hidden="false">${cardFace(id)}</span>
            <span class="wordSide" aria-hidden="true">
              <span class="noteHeading"><b>致　${esc(s.player.name||'旅人')}</b><span class="postSeal">${seal}</span></span>
              <span class="noteLines">${esc(star.card)}</span>
              <span class="noteBy">${name}　写于${from}</span>
              <span class="noteFoot">老城钟楼盖戳　${E.stamp(c.posted)}</span>
            </span>
          </span>
        </button>
        <div class="postTitle"><b>《${cover.title}》</b><button type="button" data-turn-card>翻到留言面</button></div>
        <div class="postDates"><span>写于 ${E.stamp(c.written)}</span><span>配画 ${E.stamp(c.illustrated)}</span><span>签收 ${E.stamp(c.claimed)}</span></div>
        <nav class="postNav"><button data-mail-list>返回信箱</button>${n>1?
          `<button data-read-card="${near(-1)}">上一张</button><small>${index+1} / ${n}</small><button data-read-card="${near(1)}">下一张</button>`:''}</nav>
      </section>`)
      $('dialog').scrollTop=0
      $('dialog').querySelector('.turnCard').focus({preventScroll:true})
    }
    function turnCard(){
      const face=$('dialog').querySelector('.turnCard')
      if(!face)return
      const reading=face.getAttribute('aria-pressed')!=='true',next=reading?'翻到画面':'翻到留言面'
      face.setAttribute('aria-pressed',String(reading))
      face.setAttribute('aria-label',next)
      face.querySelector('.wordSide').setAttribute('aria-hidden',String(!reading))
      face.querySelector('.paintSide').setAttribute('aria-hidden',String(reading))
      $('dialog').querySelector('.postTitle button').textContent=next
    }
    function neighbors(){
      const s=state()
      const list=C.staff.map(n=>{
        const st=E.daily.status(s,n)
        return `<button data-npc="${n.id}" class="folkCard"><span class="crewPortrait"><img alt="" ${BayScenery.still(C.sites[n.site],s.now%1440,{thumbnail:true})}>${V.citizen(n,st)}</span><span><b>${n.name}</b><small>${C.sites[n.site].title}</small>
          <small>${E.clock(n.start)}–${E.clock(n.end)}</small></span><em>${st.label}</em></button>`
      })
      modal('街坊与店员','<small>老城 · '+E.clock(s.now)+'　点开看班次，听听家里和街坊的故事。</small><div id="crewList">'+list.join('')+BayNeighborStories.crewCards(s)+'</div>'+
        (s.arrivals?'<button data-letters>街角留言板 · AI 娘和街坊　›</button>':''))
    }
    function npc(id){
      const s=state(),n=C.staff.find(n=>n.id===id),st=E.daily.status(s,n),ref=n.site
      const b=C.sites[ref], sale=E.counter(s,ref)
      const plan=s.floor?.plans[id],friend=C.staff.find(p=>p.id===plan?.friend)
      const key=friend&&[friend.id,id].sort().join('/')
      const meals=s.floor?.ties[key]?.meals||0
      const table=plan&&s.now<plan.leave?`<button data-site="${plan.site}">${E.clock(plan.arrive)} · ${C.sites[plan.site].title}
        <small>${friend?'约了'+friend.name+' · 累计同桌 '+meals+' 次':'今天自己吃'} · ${E.clock(plan.leave)} 前离店</small></button>`:''
      const familiar=id===BayHandoff.keeper.id&&s.player.blueBox?.met!=null&&BayHandoff.present(s)&&st.task==='serve'
      const line=familiar?P.callName(s.player)+'，你瞧，提手上的布条还结实着呢。':st.mode==='work'&&ref===BayTailor.site&&s.tailoring?'试衣镜在这边，今天还有 '+Object.values(s.floor.retail[ref].rack).reduce((a,b)=>a+b,0)+' 件衣服和鞋子。':st.mode==='work'?(sale.stock?'今天还有 '+sale.stock+' 份'+sale.item+'，一份 '+sale.price+' 金币。':'今天已经卖完啦。'):
        st.mode==='shop'?'我挑中了这件，试试看合不合身。':
        st.mode==='queue'?'还没空桌，我再等一会儿。':
        st.mode==='meal'?'我在'+C.sites[st.site].title+(plan?.item?'，今天点了'+plan.item+'。':'，今天带了便当。'):
        st.mode==='talk'?'吃好了，在'+C.sites[st.site].title+st.label+'呢。':
        st.mode==='home'&&st.spot?'没等到位子，我回来自己做点吃的。':
        st.mode==='home'?'我下班了。想找我可以等到 '+E.clock(n.start)+' 再来店里。':'我在'+st.point.street+'，还在路上。'
      V.focus(st.point||C.sites[st.site],true)
      const figure=BayVenue.portrait(BayFitting.person(s,n.id)||{id:n.id,...BayFaces.staffLook(C.staff.indexOf(n))},st,s.now%1440)
      modal(n.name,`<section class="clerkPortrait">
        <button type="button" data-zoom-art aria-label="近看店员动作">${figure}</button>
        <div><strong>${st.site?C.sites[st.site].title:st.point.street} · ${st.label}</strong>
          <small>${E.clock(n.start)}–${E.clock(n.end)} · ${b.title}</small>
          <p data-crew="${id}">“${line}”</p></div>
        </section>
        ${BayFitting.summary(s,id)}
        ${s.floor?.wallets?'<small>随身 '+s.floor.wallets[id]+' 枚 · 交班结算工钱与食宿</small>':''}
        ${table}
        ${BayNeighborStories.render(BayNeighborStories.worker(s,id))}
        ${st.partner||st.mode==='meal'||st.mode==='shop'||st.mode==='queue'?`<button data-site="${st.site}" class="primary">看看现场 · ${C.sites[st.site].title}</button>`:
          st.point?'<button data-action="close" class="primary">在街上看</button>':''}
        <button data-site="${ref}">去店里看看</button>
        <button data-room="${n.homeRoom.key}">住处 · ${C.address(n.homeRoom)}</button>
        <button data-action="neighbors">全部街坊</button>`)
    }
    function blueCounter(action='open',data={}){
      const s=state(),dialog=$('dialog'),active=document.activeElement
      const top=action==='refresh'?dialog.scrollTop:0
      if(action!=='open'&&action!=='refresh'){
        act(action,{site:BayHandoff.shop,topic:data.topic})
        afterTravel()
      }
      const progress=action==='turnHandle'?Number(data.start)||0:null
      modal('新港便利店 · 蓝箱',BayCounter.render(s,progress))
      const scene=dialog.querySelector('.crateScene')
      if(scene)BayCrate.grip(scene,progress)
      if(action==='refresh'&&active?.dataset.blue){
        const next=[...dialog.querySelectorAll('[data-blue]')].find(el=>el.dataset.blue===active.dataset.blue&&el.dataset.topic===active.dataset.topic)
        next?.focus({preventScroll:true})
      }
      dialog.scrollTop=top
    }
    function bakery(d={},updating=false){
      const s=state(),box=$('dialog'),old=box.querySelector('.breadPage')
      const focus=old?.contains(document.activeElement)?document.activeElement:null
      const top=updating||d.bakery==='counter'?box.scrollTop:0
      const early=old?.querySelector('.breadEarly[open]')
      let receipt=''
      if(d.bakery==='seat'){
        const v=E.bread.view(s)
        if(!v?.shelf||!v.here)receipt='柜台的情况变了，再看看这份面包吧。'
        else if(d.expected!==E.quote(E.counter(s,E.bread.shop)))receipt='价签刚换过，请看过新价格再点餐。'
      }
      if(d.bakery==='seat'&&!receipt){
        visit(E.bread.shop,E.bread.room)
        const seat=box.querySelector('button[data-dine]:not(:disabled)')||box.querySelector('button[data-buy]')
        if(seat){
          seat.scrollIntoView({block:'center'})
          seat.focus({preventScroll:true})
        }
        return
      }
      const lens=d.bakery==='counter'||d.bakery==='open'?d.lens:old?.dataset.pinned
      if(d.bakery==='choose'||d.bakery==='take'){
        receipt=act('bread',{step:d.bakery,taste:d.taste,room:d.at,rev:Number(d.rev)},'player')
        afterTravel()
      }
      modal('第一口 · 点心台',BayCafe.page(s,lens,receipt))
      const page=box.querySelector('.breadPage')
      if(lens&&page.querySelector('.cafeCounter')?.dataset.who===lens)page.dataset.pinned=lens
      if(updating||d.bakery==='counter'){
        // A public clock refresh may cross a shift boundary. Only keep
        // the early-filing disclosure open for the same unfinished card.
        const disclosure=page.querySelector('.breadEarly')
        if(early&&disclosure&&early.querySelector('[data-rev]').dataset.rev===disclosure.querySelector('[data-rev]').dataset.rev)
          disclosure.open=true
        const key=focus?.dataset
        const match=focus?.tagName==='SUMMARY'?disclosure?.querySelector('summary'):
          key&&[...page.querySelectorAll('button')].find(el=>
          !el.disabled&&Object.keys(key).every(k=>el.dataset[k]===key[k]))
        match?.focus({preventScroll:true})
      }else if(receipt){
        const line=page.querySelector('.breadThanks')
        line.tabIndex=-1
        line.focus({preventScroll:true})
        line.scrollIntoView({block:'nearest'})
        return
      }else box.querySelector('[data-action=close]')?.focus({preventScroll:true})
      box.scrollTop=top
    }
    function openPage(key,refreshing=false){
      const box=$('dialog'),top=box.scrollTop
      const current=refreshing&&$('recipeBook')?.contains(document.activeElement)?document.activeElement:null
      const field=current?.tagName==='BUTTON'?Object.keys(current.dataset)[0]:null
      modal('厨房手记',BayKitchen.cookbook(state(),key))
      if(field){
        const target=Array.from($('recipeBook')?.querySelectorAll('button')||[]).find(el=>el.dataset[field]===current.dataset[field])
        target?.focus({preventScroll:true})
      }else if(!refreshing)$('recipeBook')?.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
      box.scrollTop=refreshing?top:0
    }
    function planMeal(id){
      const s=state()
      if(!id)return modal('带菜去朋友家',BayKitchen.friends(s))
      if(P.known(s,id))modal('和'+s.roster[id].name+'一起下厨',BayKitchen.offer(s,id))
    }
    function bag(){
      const p=state().player
      modal('我的口袋',`<h2 class="pocketAmount">${p.cash} 金币</h2>${BayTea.pocket(state())}${BayLantern.pocket(state())}${BayKitchen.journey(state())}${BayEntry.link(state(),true)}<button data-room="${P.home}">我的厨房 · 时蔬 ${p.greens||0} 篮</button>${BayKitchen.noteLink(state())}${BayCafe.link(state(),'book')}${task(p)}<small>当前位置 · ${P.describe(state())}。从地图点进商店，步行到店后可以向当班店员买东西。</small>
        <button data-site="zhonglou9">逛织岸服装店</button><button data-action="fitting">打开我的衣柜</button>
        <div class="street-index">${p.items.slice().reverse().map(x=>`<button ${x.farm?'data-room="'+P.home+'"':'data-site="'+x.site+'"'} class="entry-row"><span>${x.item}${x.taste?' · '+E.bread.name[x.taste]:''} · ${x.price} 金币<small>${E.stamp(x.time)} · ${x.clerk}${x.clerk===C.sites[x.site].title?'':' · '+C.sites[x.site].title}</small></span></button>`).join('')||'还没有购物记录。'}</div><button data-action="directory">去逛街</button>`)
    }
    function newcomer(key){
      const s=state(),zone=k=>C.sites[C.doors[k].site].zone
      const free=C.vacancies.filter(k=>!C.occupied(s,k)).sort((a,b)=>Number(zone(b)===V.area())-Number(zone(a)===V.area()))
      const options=fn=>Object.keys(B.profiles).map(k=>`<option value="${k}">${fn(B.profiles[k])}</option>`).join('')
      if(!free.length)return modal('新居民','<p>现有公寓都住满了。</p>')
      modal('新居民入住',`<form id="settle" class="guest">
        <div class="guest-preview"><img alt="形象预览" id="preview"><label>名字<input id="fullName" required maxlength="10" placeholder="例如 小禾"></label></div>
        <div class="address-grid"><label>形象<select id="modelId">${options(p=>(B.star(p)?.label||p.name)+'款')}</select></label>
        <label>配色<select id="tint">${[0,45,105,180,250,310].map((n,i)=>`<option value="${n}">${['原色','杏黄','青柠','海蓝','紫藤','蔷薇'][i]}</option>`).join('')}</select></label></div>
        <label>自带立绘（可选，优先使用透明全身图）<input id="portrait" type="file" accept="image/png,image/jpeg,image/webp"></label>
        <label>住址<select id="homeKey">${free.map(k=>`<option value="${k}" ${k===key?'selected':''}>${C.address(C.doors[k])}</option>`).join('')}</select></label>
        <label>职业与作息<select id="job">${options(p=>p.job+' · '+E.clock(p.start)+'–'+E.clock(p.end))}</select></label>
        <label>爱好与周计划<select id="hobby">${options(p=>p.goal+' · '+E.week.plans[p.id][1])}</select></label>
        <label>角色设定<textarea id="bio" rows="2" maxlength="180" placeholder="性格、说话习惯、人物背景"></textarea></label>
        <small>立绘会缩小保存在本机，和角色设定一起随存档导出。使用模型私聊时会发送设定，图片留在本机。</small>
        <button class="primary">确认入住</button></form>`)
      function preview(){
        if($('portrait').dataset.url)return
        $('preview').src=$('modelId').value+'_idle.png'
        $('preview').style.filter='hue-rotate('+$('tint').value+'deg)'
      }
      $('portrait').onchange=async event=>{
        const field=event.target, file=field.files[0], form=$('settle'), submit=form.querySelector('.primary')
        const err=$('error')
        err.textContent='';delete field.dataset.url
        $('tint').disabled=$('modelId').disabled=false
        preview()
        if(!file)return
        submit.disabled=true;field.disabled=true
        try{
          if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024) throw Error()
          const src=await new Promise((resolve,reject)=>{
            const reader=new FileReader()
            reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)
          })
          const img=new Image();img.src=src;await img.decode()
          if(!form.isConnected)return
          const canvas=document.createElement('canvas')
          for(const size of [256,192,144,108]){
            const scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight))
            canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
            canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
            canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
            const data=canvas.toDataURL('image/png')
            if(data.length<72000 && data.startsWith('data:image/png;base64,')){
              field.dataset.url=data
              $('preview').src=data;$('preview').style.filter=''
              $('tint').disabled=$('modelId').disabled=true
              return
            }
          }
          throw Error()
        }catch{
          err.textContent='图片无法读取，请选择 8 MB 以内的 PNG、JPEG 或 WebP。'
          field.value=''
        }finally{submit.disabled=false;field.disabled=false}
      }
      $('modelId').onchange=$('tint').onchange=preview
      preview()
    }
    function settle(){
      const id=act('moveIn',{name:$('fullName').value.trim(),model:$('modelId').value,tint:Number($('tint').value),
        home:$('homeKey').value,job:$('job').value,template:$('hobby').value,bio:$('bio').value.trim(),picture:$('portrait').dataset.url})
      const r=C.roomFor(state(),id,'home')
      visit(r.site,r.key);notice('新居民已入住，有空可以来拜访。')
    }
    function click(d){
      if(film.click(d))return true
      if(d.preview!==undefined){$('dialog').close();V.preview(Number(d.preview))}
      else if(d.bakery)bakery(d)
      else if(d.blue)blueCounter(d.blue,d)
      else if(d.meet){
        const line=act('introduce',{},d.meet)
        choose(d.meet)
        const hello=$('panel').querySelector('.firstWord')
        if(hello)hello.scrollIntoView({block:'nearest',inline:'nearest'})
        else notice(line)
        // A firstWord portrait owns the greeting. Do not superimpose a
        // second wave when the player caught her speaking to someone else.
        if(!hello&&BayMotion.directional(d.meet))
          BayMotion.wave($('panel').querySelector('.heroArt [data-original="'+d.meet+'"]'))
      }
      else if(d.wave){
        const id=d.waveId??'shen',s=state()
        if(canWave(s,d.wave,id)){
          const actor=$('dialog').querySelector('.room [data-person="'+id+'"] svg[data-rig="'+id+'"]')
          actor?.closest('button')?.scrollIntoView({block:'nearest',inline:'nearest'})
          const line=BayMotion.wave(actor)
          if(line){
            const room=actor.closest('.room')
            room.querySelector('.castReply')?.remove()
            const reply=document.createElement('span')
            reply.className='castReply'
            reply.dataset.castReply=id
            reply.setAttribute('role','status')
            reply.textContent=s.roster[id].name+'「'+line+'」'
            room.append(reply)
            reply.addEventListener('animationend',()=>reply.remove(),{once:true})
          }
        }
      }
      else if(d.sketch){
        const line=act('sketch',{site:d.sketch})
        choose(null);notice(line)
      }
      else if(d.depart||d.scenic||d.ride||d.followRide){
        const site=d.depart||d.scenic||d.ride||d.followRide,bus=d.ride||d.followRide
        const door=$('door')?.value,inside=$('dialog').open
        const line=act(bus?'ride':'depart',{site,run:d.run,scenic:!!(d.scenic||d.followRide)})
        if(state().player.trip){
          choose(null)
          if(bus)V.watchBus('me')
          notice(line)
        }else if(inside){
          choose(null)
          visit(site,C.doors[door]?.site===site?door:undefined,line)
          $('dialog').scrollTop=0
        }else{
          afterTravel()
          V.control('focus',state(),null)
          notice(line)
        }
      }
      else if(d.bus!==undefined)station(Number(d.bus))
      else if(d.commuter!==undefined)modal('通勤与串门',BayBusView.detail(state(),BayTransit.riders[Number(d.commuter)]))
      else if(d.line)lineInfo(Number(d.line),Number(d.zone))
      else if(d.platform){$('dialog').close();V.unwatch();V.focus(C.stops[d.platform],true)}
      else if(d.watch){$('dialog').close();V.watchBus(d.watch)}
      else if(d.unfollow!==undefined)V.unwatch()
      else if(d.dinners!==undefined)dinners()
      else if(d.readCard!==undefined)reader(d.readCard)
      else if(d.turnCard!==undefined)turnCard()
      else if(d.mailList!==undefined){
        const view=$('dialog').querySelector('.postReader')
        if(view){
          letters('mail',Number(view.dataset.top))
          $('dialog').querySelector('[data-read-card="'+view.dataset.received+'"]')?.focus({preventScroll:true})
        }
      }
      else if(d.letters!==undefined)letters(d.letters)
      else if(d.collectMail!==undefined){
        const line=act('collectMail',{site:C.venues.plaza})
        afterTravel();letters('mail');notice(line)
      }
      else if(d.give){
        const site=C.doors[d.give].site
        const line=act('leaveGreens',{site,room:d.give})
        afterTravel();visit(site,d.give,line)
      }
      else if(d.site)visit(d.site)
      else if(d.room){
        visit(C.doors[d.room].site,d.room)
        if(d.neighborRef!==undefined)$('dialog').querySelector('[data-neighbor]')?.scrollIntoView({block:'start'})
      }
      else if(d.map)V.control(d.map,state(),d.selected)
      else if(d.npc||d.supplier){
        if(d.npc)npc(d.npc)
        else BayNeighborStories.supplier(state(),d.supplier,modal)
        $('dialog').scrollTop=0
      }
      else if(d.vacant)newcomer(d.vacant)
      else if(d.job){
        const line=act(d.job,{site:d.ref})
        afterTravel();visit(d.ref,null,line)
      }
      else if(d.dine!==undefined){
        const line=act('dine',{site:d.ref,seat:Number(d.dine),expected:d.expected})
        afterTravel();visit(d.ref,null,line)
      }
      else if(d.cookPage!==undefined)openPage(d.cookPage)
      else if(d.practice){
        const site=C.doors[P.home].site
        const line=act('cookNote',{site,key:d.practice})
        afterTravel();visit(site,P.home,line)
        $('dialog').scrollTop=0
      }
      else if(d.planMeal!==undefined)planMeal(d.planMeal)
      else if(d.heat||d.mealTopic||d.raiseCup){
        const p=state().player,top=$('dialog').scrollTop
        if(d.heat)act('heat',{heat:d.heat})
        else if(d.raiseCup)act('raiseCup',{},d.raiseCup)
        else act('mealTalk',{topic:d.mealTopic},p.busy?.id)
        afterTravel()
        refresh()
        if(!d.raiseCup&&p.busy?.id){
          const lines=state().actors[p.busy.id].messages
          BayKitchen.respond($('dialog').querySelector('[data-own-meal][open]'),lines.slice(d.heat?-1:-2))
        }
        $('dialog').querySelector('.mealMoment')?.focus({preventScroll:true})
        $('dialog').scrollTop=top
      }
      else if(d.potluck){
        const line=act('potluck',{recipe:d.recipe,repeat:d.repeat!==undefined?true:undefined},d.potluck)
        afterTravel()
        if(state().player.trip){bag();notice(line)}
        else visit(state().player.site,state().player.room,line)
      }
      else if(d.cancelMeal){
        const line=act('cancelPotluck',{},d.cancelMeal)
        afterTravel();bag();notice(line)
      }
      else if(d.pickup){
        const page=$('recipeBook')?.dataset.page
        const partner=$('dialog').querySelector('[data-meal-offer]')?.dataset.mealOffer
        const line=act('pickup',{site:d.pickup,expected:d.expected})
        afterTravel()
        if(page)openPage(page)
        else if(partner||$('mealFriends'))planMeal(partner)
        else visit(d.pickup,P.home)
        notice(line)
      }
      else if(d.greens||d.supper){
        const site=d.greens||d.supper,key=$('door')?.value
        const line=act(d.greens?'greens':'supper',{site,expected:d.expected,recipe:d.recipe==='wok'?undefined:d.recipe})
        afterTravel();visit(site,key,line)
        if(d.supper)$('dialog').scrollTop=0
      }
      else if(d.showRail!==undefined)$('dialog').querySelector('.tailorShop').scrollIntoView({block:'center'})
      else if(d.tryPiece||d.dressPiece||d.purchasePiece){
        const s=state(),T=BayTailor,site=T.site
        const item=d.tryPiece||d.dressPiece||d.purchasePiece
        const top=$('dialog').scrollTop
        let line=''
        if(d.purchasePiece)line=act('purchase',{site,sku:item==='tote'?undefined:item,expected:d.expected})
        if(d.dressPiece){
          const player=s.player
          const sample=BayFitting.preview(player,item)
          act('avatar',{...sample,name:player.name})
          line='已经穿好了。'
        }
        if(!d.tryPiece){afterTravel();visit(site)}
        $('dialog').querySelector('.tailorShop').outerHTML=BayFitting.store(s,E.counter(s,site),s.player.site===site&&!s.player.trip&&!s.player.busy,line,item)
        $('dialog').scrollTop=top
      }
      else if(d.buy){
        const ref=d.buy
        const line=act('purchase',{site:ref,expected:d.expected})
        afterTravel()
        const receipt=ref===E.teaTrail.shop&&BayTea.served(state())
        if(receipt){
          modal(C.sites[ref].title,receipt)
          $('dialog').scrollTop=0
          $('dialog').querySelector('.teaText .primary')?.focus({preventScroll:true})
        }else visit(ref,$('door')?.value,line)
      } else return false
      return true
    }
    function finishSip(){
      if(!$('dialog').open)return
      const sip=$('dialog').querySelector('.room [data-raising]')
      if(sip&&Number(sip.dataset.raising)+E.real.subminute(state())>=BayCookware.sipDuration)refresh()
    }
    function transcript(event){
      const s=state(),b=s.player.busy,form=$('mealCompose')
      if(!form||b?.kind!=='potluck'||form.dataset.peer!==b.id)return
      const template=document.createElement('template')
      template.innerHTML=BayKitchen.conversation(s,chatInfo(b.id),esc)
      const source=template.content.querySelector('form')
      const lines=form.querySelector('.mealLines'),next=source.querySelector('.mealLines')
      if(lines.innerHTML!==next.innerHTML){
        lines.replaceChildren(...next.childNodes)
        lines.scrollTop=lines.scrollHeight
      }
      form.querySelector('button').replaceWith(source.querySelector('button'))
      $('mealDraft').placeholder=source.querySelector('input').placeholder
      if(event){
        const recent=s.actors[b.id].messages.filter(m=>m.table&&m.time>=b.since)
        BayKitchen.respond($('dialog').querySelector('[data-own-meal][open]'),recent.slice(event==='pair'?-2:-1))
      }
    }
    // The minute tick rebuilds the room, including its occupants and
    // available actions. Keep a wave mid-gesture only when that same person
    // can still wave here. Reattaching the existing SVG keeps its live hand,
    // eyelids and reply clock instead of replaying the beginning.
    function refreshRoom(r){
      const dialog=$('dialog')
      const actors=Array.from(dialog.querySelectorAll('.room svg[data-rig]>[data-greet]'),g=>g.parentNode)
      const reply=dialog.querySelector('.room .castReply')
      const start=reply?.getAnimations?.()[0]?.startTime
      // Narrow rooms pan sideways to show the person being addressed.
      // Preserve that pan, including any swipe after the tap.
      const pan=(actors.length||reply)&&dialog.querySelector('.room .present')?.scrollLeft
      visit(r.site,r.key)
      if(!actors.length&&!reply)return
      const scene=dialog.querySelector('.room')
      if(!scene)return
      const row=scene.querySelector('.present')
      if(pan&&row)row.scrollLeft=pan
      const ready=id=>dialog.querySelector('[data-wave-id="'+id+'"]')?.dataset.wave===r.key
      for(const actor of actors){
        const id=actor.dataset.rig
        if(!ready(id))continue
        const fresh=scene.querySelector('[data-person="'+id+'"] svg[data-rig="'+id+'"]')
        if(fresh?.querySelector('[data-motion="idle"]')&&fresh.dataset.garments===actor.dataset.garments)
          fresh.replaceWith(actor)
      }
      if(reply&&ready(reply.dataset.castReply)){
        scene.append(reply)
        const clock=reply.getAnimations?.()[0]
        if(clock&&Number.isFinite(start))clock.startTime=start
      }
    }
    function refresh(){
      const r=C.doors[$('door')?.value]
      if(!$('dialog').open)return
      const stationPage=$('dialog').querySelector('[data-station]'),roster=$('dialog').querySelector('[data-roster]')
      const board=$('dialog').querySelector('.letterBoard')
      const meal=$('dialog').querySelector('[data-meal-offer]')
      if(film.refresh())return
      if($('dialog').querySelector('.breadPage'))return bakery({},true)
      if($('dialog').querySelector('.blueStory'))blueCounter('refresh')
      else if($('recipeBook'))openPage($('recipeBook').dataset.page,true)
      else if(meal||$('mealFriends'))planMeal(meal?.dataset.mealOffer)
      else if(board)letters(board.dataset.page,board.scrollTop)
      else if(stationPage)station(Number(stationPage.dataset.station))
      else if(roster)modal('通勤与串门',BayBusView.detail(state(),BayTransit.riders[Number(roster.dataset.roster)]))
      else if(r){
        const selected=$('dialog').querySelector('.tailorShop')?.dataset.selection
        const scroll=$('dialog').scrollTop
        const kitchen=$('dialog').querySelector('.liveKitchen')
        const focus=kitchen?.contains(document.activeElement)?document.activeElement.dataset:null
        const fold=kitchen?.querySelector('summary')===document.activeElement
        const here=state().player
        if(kitchen&&here.room===r.key&&['supper','potluck'].includes(here.busy?.kind)){
          // Leave the actual input in place through minute changes. This
          // preserves IME composition, selection and the mobile keyboard.
          const next=document.createElement('template')
          next.innerHTML=inside(C.sites[r.site],r.key)
          for(const key of ['.liveBooth','.mealMoment','.room']){
            const src=next.content.querySelector(key)
            const prior=kitchen.querySelector(key)
            if(!src)prior?.remove()
            else if(prior)prior.replaceWith(src)
            else kitchen.prepend(src)
          }
          transcript()
        }else refreshRoom(r)
        if(kitchen){
          const play=$('dialog').querySelector('.liveKitchen')
          if(focus&&play&&!play.contains(document.activeElement)){
            const match=fold?'summary':focus.heat?'[data-heat="'+focus.heat+'"]':
              focus.mealTopic?'[data-meal-topic="'+focus.mealTopic+'"]':focus.raiseCup?'[data-raise-cup]':''
            const target=match&&play.querySelector(match)
            const lead=target&&!target.disabled?target:play.querySelector('.mealMoment')
            lead?.focus({preventScroll:true})
          }
          $('dialog').scrollTop=scroll
        }
        if(selected){
          const el=$('dialog').querySelector('.tailorShop')
          if(el?.querySelector('[data-try-piece]'))el.outerHTML=BayFitting.store(state(),E.counter(state(),r.site),state().player.site===r.site&&!state().player.busy,'',selected)
          $('dialog').scrollTop=scroll
        }
      }
      else if($('dialog').querySelector('[data-cooking-trip]')&&state().player.busy?.kind==='potluck'){
        visit(state().player.site,state().player.room)
        $('dialog').scrollTop=0
      }
      else if($('dialog').querySelector('[data-cooking-trip],[data-cooking-now]'))bag()
      else if($('visitList')){
        const top=$('visitList').scrollTop
        dinners()
        $('visitList').scrollTop=top
      }
      else if($('crewList')){
        const top=$('crewList').scrollTop
        neighbors()
        $('crewList').scrollTop=top
      }
      else if($('dialog').querySelector('[data-supply-portrait]')){
        const top=$('dialog').scrollTop
        BayNeighborStories.supplier(state(),$('dialog').querySelector('[data-supply-portrait]').dataset.supplyPortrait,modal)
        $('dialog').scrollTop=top
      }
      else if($('dialog').querySelector('[data-crew]'))npc($('dialog').querySelector('[data-crew]').dataset.crew)
    }
    return {directory,newcomer,neighbors,bag,click,settle,refresh,transcript,finishSip}
  }
  root.BayStreets=streets
})(globalThis)
