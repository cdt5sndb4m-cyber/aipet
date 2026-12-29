// 公开街坊和店铺与临时来宾分开，避免把居民当成在线账号。
(function(root){
  'use strict'
  const C=BayCity,D=BayDistrict,$=id=>document.getElementById(id)
  const byId=id=>C.staff.find(n=>n.id===id)
  const siteName=id=>D.valid(id)?C.sites[id].title:'住处'
  const html=`<div id="townTabs" role="group" aria-label="联机街区" hidden>
    <button data-section="street" aria-pressed="true">现场</button>
    <button data-section="people">街坊</button><button data-section="shops">商铺</button>
    <button data-section="paper">镇报</button></div><div id="townPanel" hidden></div>`
  function validate(town){
    if(!Array.isArray(town.people)||town.people.length!==C.staff.length||
      !Array.isArray(town.shops)||town.shops.length>30||!Array.isArray(town.news)||town.news.length>64||
      !Array.isArray(town.purse.goods)||!town.shops.every(s=>D.valid(s.site)))throw Error('街区资料无效')
    for(const shop of town.shops)if(shop.rack){
      if(shop.site!==BayTailor.site||!BayTailor.goods.every(g=>Number.isInteger(shop.rack[g.id])&&shop.rack[g.id]>=0&&shop.rack[g.id]<=3))throw Error('服装店库存无效')
    }
    for(const p of town.people){
      const n=byId(p.id),valid=v=>v===n.home||D.valid(v)
      if(!n||p.name!==n.name||!Number.isInteger(p.coat)||!BayFaces.options.coat[p.coat]||!Array.isArray(p.friends))throw Error('街坊资料无效')
      if(p.trip){
        const {from,to,since,until}=p.trip
        if(p.site!==null||!valid(from)||!valid(to)||from===to||!Number.isSafeInteger(since)||
          until-since!==C.duration(C.route(from,to),false)*60000)throw Error('街坊行程无效')
      }else if(!valid(p.site))throw Error('街坊地点无效')
    }
  }
  function neighbors(area,now,town){
    const ms=v=>(v-480)*60000
    return BayGroceries.people(area,Math.floor(now/60000)+480,false,town?.baskets?.[area],town?.transit).filter(p=>!p.transit&&p.site!==p.home&&!p.visiting).map(p=>{
      if(p.trip)p.trip={...p.trip,since:ms(p.trip.since),until:ms(p.trip.until)}
      return p
    })
  }
  function markers(town,now,counts,track,area=0,windows){
    if(!town)return ''
    let ink=''
    const people=[...town.people,...BayMarket.crew(town.supply?.workers,true),...neighbors(area,now,town)].filter(p=>{
      const t=p.trip
      if(!t&&windows?.has(p.site))return false
      return C.area(t?C.point(C.route(t.from,t.to),(now-t.since)/(t.until-t.since)):C.sites[p.site])===area
    })
    const seats=BayMotion.slots(people,counts,68)
    for(const p of people){
      if(!p.trip&&!D.valid(p.site))continue
      const t=p.trip
      const seat=seats.get(p.id)
      const position=at=>{
        if(t){
          const q=C.point(C.route(t.from,t.to),(at-t.since)/(t.until-t.since))
          return C.project({...q,y:q.y+10},area)
        }
        return C.project(C.geography.forecourt(p.site,seat.dx,seat.dy),area)
      }
      const q=position(now),w=Math.max(56,p.name.length*18+14)
      ink+=`<g ${t?track(position):''} transform="translate(${q.x} ${q.y})">
        <ellipse rx="21" ry="7" fill="#183c4944"/>
        ${BayMotion.draw(p,seat?.state||p).replace('<svg ','<svg x="-33" y="-80" width="66" height="82" ')}
        <rect x="${-w/2}" y="1" width="${w}" height="25" rx="8" fill="#fff0cb"/>
        <text y="20" text-anchor="middle" font-size="18" font-weight="bold" fill="#624530">${p.name}</text></g>`
    }
    return ink
  }

  function stockroom(r,b,guests){
    const minute=Math.floor(r.now/60000+480)%1440
    const shop=r.town?.shops.find(shop=>shop.site===b.id),stock=b.bazaar?r.town?.bazaar?.stock:shop?.stock
    const dirty=[0,1,2,3].filter(i=>shop?.tables?.[i]==='dirty')
    const locals=BayMotion.groups((r.town?.people||[]).filter(p=>p.site===b.id)).flat()
    const cast=[...locals,...neighbors(b.zone,r.now,r.town).filter(p=>p.site===b.id),...BayMarket.crew(r.town?.supply?.workers,true).filter(p=>p.site===b.id),...guests.filter(p=>p.site===b.id)]
    const shipment=b.id==='chaoxi21'?BaySupply.readPier(r.town?.supply?.pier):null
    const key=JSON.stringify([b.id,minute,stock,cast,dirty,shop?.leftovers,shop?.rack,r.town?.sky,shipment])
    return {b,minute,stock,shop,dirty,cast,shipment,key}
  }
  function paintRoom(r,me,{b,minute,stock,shop,dirty,cast,shipment},street=false){
    const room=cast.map(p=>({state:p,name:p.id===me.id?'我':p.name,me:p.id===me.id,
      link:street?'':p.id===me.id?'type="button" data-zoom-art aria-label="查看我的全身造型"':
        /^(npc|city|supply)\d+$/.test(p.id)?'type="button" data-zoom-art="resident" aria-label="近看街坊动作"':'',
      art:st=>'<span class="clerk">'+BayMotion.draw(p,st,true)+'</span>'}))
    const view=BayVenue.render(b,minute,r.town?.sky==='雨',Number.isInteger(stock)?stock:null,
      room,r.now,false,dirty,shop?.rack,shipment,null,shop?.leftovers)
    return {view,room}
  }
  // A shared server supplies its own clerk, seats, stock and current guests.
  // Use only public snapshots here. A personal stove or drawing cannot leak
  // into an online street, even in the same browser.
  function windows(r,guests,target,x,y,layer,svg,near){
    const lit=new Set()
    const items=new Map(Array.from(layer.children,c=>[c.dataset.shop,c]))
    if(near&&r.town)for(const shop of r.town.shops){
      if(!BayArcade.kind(shop.site)||lit.has(shop.site))continue
      if(!shop.clerk&&!r.town.people.some(p=>p.site===shop.site)&&!guests.some(p=>p.site===shop.site&&p.seat!=null))continue
      const b=C.sites[shop.site]
      if(b.x<x-85||b.x>x+1035||b.y<y-40||b.y>y+619)continue
      const ink=svg.querySelector('.front[data-stop="'+b.id+'"]')
      if(!ink)continue
      lit.add(b.id)
      ink.toggleAttribute('data-lit',true)
      const pane=items.get(b.id)||BayStorefront.shell(b,x,y)
      items.delete(b.id)
      pane.style.left=(b.x-x)+'px'
      pane.style.top=(b.y-y+6)+'px'
      const visible=stockroom(r,b,guests)
      const key=JSON.stringify([visible.key,r.self,target.id])
      if(pane.frame!==key){
        const {view}=paintRoom(r,{id:r.self},visible,true)
        const labels=[]
        if(guests.some(p=>p.site===b.id&&p.id===r.self))labels.push('我')
        if(target.site===b.id&&target.id!==r.self)labels.push(target.name)
        pane.innerHTML=BayStorefront.showcase(b,view)
        if(labels.length){
          const name=document.createElement('span')
          name.className='justHere'
          name.textContent=labels.join(' · ')
          pane.append(name)
        }
        pane.frame=key
        if(pane.parentNode!==layer)layer.append(pane)
      }
    }
    for(const el of items.values())el.remove()
    for(const p of svg.querySelectorAll('.front[data-lit]'))if(!lit.has(p.dataset.stop))p.removeAttribute('data-lit')
    return lit
  }
  function closeup(r,me,guests){
    const door=$('atDoor'),stage=$('doorStage'),tables=$('doorTables')
    door.hidden=!me.site
    if(!me.site){stage.replaceChildren();tables.replaceChildren();delete stage.dataset.snapshot;return}
    const b=C.sites[me.site],frame=stockroom(r,b,guests)
    const {minute,shop,dirty,key}=frame
    if(stage.dataset.snapshot===key)return
    stage.dataset.snapshot=key
    const scroll=stage.querySelector('.present')?.scrollLeft||0
    door.querySelector('summary').textContent='近看 · '+b.title
    const {view,room}=paintRoom(r,me,frame)
    stage.innerHTML=view
    tables.innerHTML=BayBooth.service(b.id,room,minute,r.town?.sky==='雨',dirty,tables,shop?.leftovers,r.now)
    stage.querySelector('.present').scrollLeft=scroll
  }
  function household(panel,town,at){
    const holder=panel.querySelector('.townSuppers')
    if(!holder||!Number.isFinite(at))return
    const time=Math.floor(at/60000)+480,ms=Math.floor(at%60000)
    const rain=(town.sky||BayTailor.skyAt(time))==='雨'
    // The community server routes its walkers with its own fixed travel
    // schedule. Weather can change the menu, never the arrival timestamp.
    const choices=BaySupper.serving(town.baskets,time)
    if(!choices.length&&!holder.querySelector('[data-hearth][open]')&&!holder.dataset.finished){
      holder.hidden=true
      holder.replaceChildren()
      return
    }
    holder.hidden=false
    if(!holder.firstElementChild)holder.innerHTML='<label for="supperDoor"></label>'+
      '<select id="supperDoor"></select><small></small><div class="publicDinner"></div>'
    const menu=holder.querySelector('select'),stage=holder.querySelector('.publicDinner')
    holder.querySelector('label').textContent=choices.length?'街坊在家吃饭 · '+choices.length+' 桌':'街坊饭桌'
    const list=choices.map(q=>q.room).join(' ')
    if(menu.dataset.rooms!==list){
      const old=menu.value
      menu.replaceChildren(...choices.map(q=>{
        const label=C.zones[q.zone].name+' · '+q.host.name+'和'+q.guest.name
        return new Option(label,q.room)
      }))
      if(choices.some(q=>q.room===old))menu.value=old
      else if(holder.dataset.finished||old&&stage.querySelector('[data-hearth][open]')){
        holder.dataset.finished='yes'
        menu.prepend(new Option(choices.length?'已散场 · 另选一桌':'这桌已经散场',''))
        menu.value=''
      }
      menu.disabled=!choices.length
      menu.dataset.rooms=list
    }
    const show=()=>{
      const q=choices.find(q=>q.room===menu.value)
      if(!q){
        stage.replaceChildren()
        delete stage.dataset.frame
        holder.querySelector('small').textContent='碗筷收好了，客人也动身回家了。'
        return
      }
      delete holder.dataset.finished
      menu.querySelector('option[value=""]')?.remove()
      const sip=time===q.fire+BayFixtures.servedAt+4&&ms<BayCookware.sipDuration
      const key=[time,q.room,rain,sip].join('/')
      if(stage.dataset.frame===key)return
      const people=BayGroceries.people(q.zone,time,false,town.baskets[q.zone],town.transit,rain)
      const pair=[q.host,q.guest].map(n=>people.find(p=>p.id===n.id&&p.room===q.room&&p.site===q.host.home))
      if(!pair[0]||!pair[1]?.visiting){stage.replaceChildren();delete stage.dataset.frame;holder.hidden=true;return}
      const room=C.doors[q.room],cast=pair.map(p=>({state:p,name:p.name,
        art:st=>'<span class="clerk">'+BayMotion.draw(p,st)+'</span>'}))
      const address=C.address(room),last=BayWorld.clock(q.end)
      holder.querySelector('small').textContent=address+' · '+(q.gift?q.host.name+'请客':'各带一篮')+' · '+last+' 收桌'
      const minute=time%1440
      const floor=BayVenue.render(C.sites[room.site],minute,rain,null,cast,at,false)
      const close=BayBooth.kitchen(q.room,cast,minute,rain,stage,at)
      const focused=stage.querySelector('summary')===document.activeElement
      stage.innerHTML=close+'<div class="room home">'+floor+'</div>'
      if(focused)stage.querySelector('summary')?.focus({preventScroll:true})
      stage.dataset.frame=key
    }
    menu.onchange=show
    show()
  }
  function mount(send,clock,esc,route){
    const tabs=$('townTabs'),panel=$('townPanel')
    let section='street',current,last
    function choose(tab){
      section=tab
      for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.section===tab))
      $('streetPanel').hidden=tab!=='street'
      panel.hidden=tab==='street'
      panel.scrollTop=0
      last=null
      if(current)draw(...current)
    }
    tabs.onclick=e=>{if(e.target.dataset.section)choose(e.target.dataset.section)}
    function interact(e){
      const b=e.target.closest('button')
      if(!b||b.hasAttribute('data-zoom-art'))return
      e.stopPropagation()
      const {stopAt,npc,trade,showShops}=b.dataset
      if(stopAt)route(stopAt)
      if(npc){choose('street');send({action:'greet',npc})}
      if(b.dataset.dine!==undefined){
        const {dine,packed,host}=b.dataset
        choose('street')
        send({action:'dine',seat:Number(dine),packed:packed==='yes',expected:b.dataset.expected,invite:!host,...(host?{with:host}:{})})
      }
      if(trade){choose('street');send({action:trade,expected:b.dataset.expected})}
      if(showShops)choose('shops')
    }
    panel.onclick=$('streetNPC').onclick=interact
    const routeBtn=(site,me,label='路线')=>me.site&&D.valid(site)&&site!==me.site?
      `<button data-stop-at="${site}">${label}</button>`:''
    const greet=p=>`<button data-npc="${p.id}">和${p.name}打招呼</button>`
    function dinner(shop,me,town,members){
      if(!Array.isArray(shop.tables)||shop.site!==me.site)return ''
      if(me.seat!=null)return `<small>用餐至 ${clock(me.until)} · 可以和同桌聊天</small>
        <button data-trade="stand">提前离座 · 不退餐费</button>`
      if(!shop.clerk)return ''
      const own=members.filter(m=>m.site===me.site&&m.seat!=null)
      return `<b>堂食 · 18 分钟</b><small>空桌入座会邀请其他来宾拼桌。自带便当免费。</small>
        <div class="meal-grid">${[0,1,2,3].map(i=>{
          const title=(i<2?'一桌':'二桌')+(i%2?'右':'左')
          const peer=own.find(m=>m.seat===(i^1))
          const reason=shop.tables[i]==='dirty'?'待收桌':shop.tables[i]!=='free'?'有人':peer&&!peer.invite?'未邀请':''
          if(reason)return `<button disabled>${title} · ${reason}</button>`
          const attrs=`data-dine="${i}" data-host="${peer?.id||''}"`
          return `<div><small>${title}${peer?' · 和'+esc(peer.name)+'拼桌':''}</small>
            <button ${attrs} data-packed="yes">带便当</button>
            <button ${attrs} ${shop.supply?'data-expected="'+esc(shop.item+'/'+shop.price)+'"':''} ${!shop.stock||shop.price>town.purse.cash?'disabled':''}>点餐</button></div>`
        }).join('')}</div>`
    }
    function market(shop,me,town,members){
      const {site,clerk,price,stock,until,item}=shop
      const name=byId(clerk)?.name
      const there=site===me.site
      const desc=name?name+'当班至 '+clock(until).slice(0,5):'已打烊'
      return `<article class="townCard">
        <div class="detail"><b>${siteName(site)}</b>${routeBtn(site,me)}</div>
        <small>${C.sites[site].address} · ${desc}</small>
        <div class="wares"><span>${esc(item)} · ${esc(price)} 枚</span>
        <em>${stock?'余 '+esc(stock)+' 份':'售罄'}</em></div>
        ${shop.rack?'<small>联机穿搭 · 到店后点击购买并换上，保留至离开房间</small><div class="clothGrid">'+BayTailor.goods.map(g=>{
          const icon=BayFaces.sample(BayTailor.tryOn(me,g,BayFaces),g.key)
          const count=shop.rack[g.id],owned=town.purse.clothes?.includes(g.id)
          return `<button type="button" data-trade="buy" data-expected="${g.item}/${g.price}" ${!there||!name||!count||me.seat!=null||owned||town.purse.cash<g.price?'disabled':''}>
            ${icon}<b>${g.item}</b><small>${owned?'已买':g.price+' 枚'} · 余 ${count}</small></button>`
        }).join('')+'</div>':''}
        ${BayMarket.tag(shop.supply)}
        ${shop.ready?`<small>${clock(shop.ready)} 预计上架 · 正在备货</small>`:''}
        ${dinner(shop,me,town,members)}
        ${there&&name&&me.seat==null?`<div class="actions">
          <button data-trade="buy" ${shop.supply?'data-expected="'+esc(item+'/'+price)+'"':''} ${!stock||price>town.purse.cash?'disabled':''}>买一份</button>
          <button data-trade="deliver" ${!town.purse.cargo||stock>=3||shop.ready?'disabled':''}>送货领 5 枚</button></div>`:''}
      </article>`
    }
    function dock(me,town){
      const {cash,cargo,goods}=town.purse
      return `<article class="townCard wallet"><b>联机零钱 · ${esc(cash)} 枚${cargo?'　带着一箱物资':''}</b>
        <small>到新港仓库领取周转箱。送去餐厅会用掉一包谷蔬，其他店退回谷蔬。交货赚 5 枚，最多随身带 15 枚。</small>
        ${goods.length?'最近买过 '+goods.map(esc).join('、'):''}
        ${me.site==='xingang70'?`<button class="primary" data-trade="load" ${cargo?'disabled':''}>${cargo?'已经领货':'领一箱周转物资'}</button>`:
          !cargo?routeBtn('xingang70',me,'查看去仓库的路线'):''}
        <small>退出后零钱归还合作社，货物和购买记录清空。</small></article>`
    }
    function bio(p,me,minute){
      const at=me.site&&p.site===me.site
      const status=p.trip?p.label:p.label+' · '+siteName(p.site)
      const names=p.friends.map(id=>byId(id)?.name).filter(Boolean)
      return `<article class="townCard">
        <div class="citizenName"><button type="button" data-zoom-art aria-label="近看街坊动作">${BayVenue.portrait(p,p,minute)}</button><div><strong>${p.name}</strong>
        <small>${esc(status)}</small></div>${at?greet(p):routeBtn(p.site,me)}</div>
        ${p.dressed?'<small>'+esc(p.style)+' · '+BayFitting.names({coat:p.coat,...p.look})+'</small>':''}
        <small>喜欢${esc(p.interest)} · 已交班 ${esc(p.shifts)} 次</small>
        ${names.length?'<small>朋友　'+names.join('、')+'</small>':''}
        ${p.memory?'<p>'+esc(p.memory)+'</p>':p.last?'<p>'+esc(p.last)+'</p>':''}</article>`
    }
    function paper(town){
      const {wages,sales,sold,met,dues,made}=town.today
      const line=(n,k)=>`<div><b>${esc(n)}</b><small>${k}</small></div>`
      const stamp=t=>new Date(t+28800000).toISOString().slice(5,10)+' '+clock(t).slice(0,5)
      return `<div class="townReport"><strong>海湾合作社 · 今日</strong>
        <div>${line(sold,'卖出 / 份')}${line(sales,'营收 / 枚')}${line(wages,'发薪 / 枚')}</div>
        ${town.sky?'<small>'+esc(town.sky)+' · 织岸今天卖出 '+esc(town.today.garments||0)+' 件服装</small>':''}
        <small>周转金 ${esc(town.fund)} 枚 · 补货 ${esc(made)} 份 · 食宿 ${esc(dues)} 枚</small>
        ${town.supply?'<small>采购与运费 '+esc(town.today.sourcing)+' 枚 · 租金回流 '+esc(town.today.rent)+' 枚</small>':''}
        <small>街坊相聚 ${esc(met)} 次 · 已结交 ${esc(town.friendships)} 对朋友</small></div>
        <b>街头见闻</b>
        ${town.news.slice().reverse().map(e=>`<div class="townStory"><small>${stamp(e.at)}　${siteName(e.site)}</small><p>${esc(e.text)}</p></div>`).join('')||'<small>今夜刚开镇，还没有新消息。</small>'}`
    }
    function draw(town,me,members=[],at){
      if(!town)return
      validate(town)
      const minute=Number.isFinite(at)?Math.floor(at/60000+480)%1440:undefined
      current=[town,me,members,at]
      tabs.hidden=false
      const nearby=town.people.filter(p=>me.site&&p.site===me.site)
      const local=town.shops.find(s=>s.site===me.site)
      const fair=me.site&&town.bazaar&&C.zones[town.bazaar.n]?.market===me.site
      const buttons=(me.seat!=null?`<small>${me.seat<2?'一':'二'}桌 · ${me.task==='wait'?'等餐至 '+clock(me.served):'用餐至 '+clock(me.until)}</small><button data-trade="stand">提前离座 · 不退餐费</button>`:'')+nearby.map(greet).join('')+
        (fair||local||me.site==='xingang70'?'<button data-show-shops="yes">'+(fair?'逛便民集市':local?.tables?'堂食与商店':local?'逛店与交货':'去仓库领货')+'</button>':'')
      if($('streetNPC').innerHTML!==buttons)$('streetNPC').innerHTML=buttons
      if(section==='street')return
      if(section==='people'){
        if(!panel.querySelector('.townSuppers'))panel.innerHTML='<section class="townSuppers" hidden></section>'+
          '<div class="townRoll"></div>'
        household(panel,town,at)
        const key=JSON.stringify([town.people,me.site,minute])
        if(last===key)return
        last=key
        const order=p=>me.site&&p.site===me.site?-1:p.mode==='home'?2:p.mode==='work'?1:0
        panel.querySelector('.townRoll').innerHTML='<small>'+town.people.length+' 位常驻街坊 · 金色名字标在地图上</small>'+
          town.people.slice().sort((a,b)=>order(a)-order(b)).map(p=>bio(p,me,minute)).join('')
        return
      }
      const key=JSON.stringify([town,me.site,members,minute])
      if(last===key)return
      last=key
      const before=panel.scrollTop
      if(section==='shops')panel.innerHTML=(town.bazaar?BayMarket.fair(town.bazaar,!!fair,town.purse.cash,true):'')+dock(me,town)+BayMarket.board(town.supply,town.fund,clock,true)+town.shops.slice().sort((a,b)=>
        Number(b.site===me.site)-Number(a.site===me.site)||Number(!!b.clerk)-Number(!!a.clerk)).map(b=>market(b,me,town,members)).join('')
      if(section==='paper')panel.innerHTML=paper(town)
      panel.scrollTop=before
    }
    return draw
  }
  root.BayCommons={mount,html,markers,windows,closeup}
})(globalThis)
