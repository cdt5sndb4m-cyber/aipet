// 在线街区使用同一份街道几何，独立展示服务器的位置，不借用单机角色。
(function(root){
  'use strict'
  const D=BayDistrict,C=BayCity,B=BayTransit,$=id=>document.getElementById(id)
  const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
  function face(m){
    if(!m||!BayFaces.validName(m.name)||!Number.isInteger(m.coat)||!BayFaces.options.coat[m.coat])throw Error('无效的公开形象')
    return BayFaces.draw(m)
  }
  function photo(e,clock){
    if(!D.valid(e.site)||!Array.isArray(e.sitters)||e.sitters.length!==2)return ''
    clock(e.at)
    const time=Math.floor(e.at/60000+480)%1440
    const view='<img class="photo-scene" alt="" '+BayScenery.still(C.sites[e.site],time)+'>'
    return `<figure class="souvenir"><div>${view}<div class="sitters">${e.sitters.map(face).join('')}</div></div>
      <figcaption>${C.sites[e.site].address} · ${clock(e.at)}<br>${e.sitters.map(m=>m.name).join(' & ')} · ${C.sites[e.site].title}</figcaption></figure>`
  }
  function mount(send,clock,esc,portrait){
    const map=$('districtMap')
    let area=-1,svg,layer
    const base=document.createElement('canvas'),crop=document.createElement('canvas')
    crop.width=1140;crop.height=593
    const panes=document.createElement('div')
    panes.className='publicPanes'
    panes.setAttribute('aria-hidden','true')
    panes.inert=true
    map.append(crop,panes)
    const measure=()=>{
      const w=map.clientWidth,h=map.clientHeight
      if(w&&h)panes.style.transform='scale('+w/950+','+h/494+')'
    }
    if(root.ResizeObserver)new ResizeObserver(measure).observe(map)
    const select=$('destination')
    let all=false,last=null,focusId=null,here=null
    const card=$('visitorDetail'),W=BayIdentity
    let active
    function showVisitor(m){
      if(!card)return
      const c=m?.companion
      if(!W.valid(c)){
        card.hidden=true;card.replaceChildren();active=null
        return
      }
      const key=m.id+'/'+c.model+'/'+W.signature(c)
      if(active===key)return
      active=key
      const custom=c.model==='custom'
      const source=custom?'自带立绘':'借用 '+(BayCatalog.stars[c.model]?.label||BayCatalog.profiles[c.model].name)+' 款'
      card.hidden=false
      card.style.setProperty('--uniform',W.colors[c.color])
      card.innerHTML=`<button class="guestArt" type="button" aria-label="放大${esc(m.name)}的立绘" disabled>${BayMotion.draw(m,{mode:'idle'})}</button>
        <div class="guestInfo"><small>来访的 AI 娘</small><h3>${esc(m.name)}</h3>
          <strong>${W.title(c)}</strong><small class="origin">${source}</small>
          <button type="button">回到身边</button></div>`
      card.querySelector('.guestInfo button').onclick=()=>{focusId=null;draw(last)}
      const frame=card.querySelector('.guestArt'),img=new Image()
      img.alt=m.name+'的立绘'
      const failed=()=>{if(active===key)card.querySelector('.origin').textContent='立绘暂不可用'}
      img.onerror=failed
      img.onload=()=>{
        if(active!==key||!card.isConnected||!img.naturalWidth||!img.naturalHeight)return
        if(custom&&(img.naturalWidth>2048||img.naturalHeight>2048)){failed();return}
        frame.replaceChildren(img)
        frame.insertAdjacentHTML('beforeend','<svg viewBox="0 0 36 36" class="guestPin">'+W.pin(c,18,18,15)+'</svg>')
        frame.disabled=false
        frame.onclick=()=>{
          if(!card.isConnected||active!==key)return
          const viewer=document.createElement('dialog')
          viewer.className='guestViewer'
          viewer.setAttribute('aria-label',img.alt)
          viewer.style.setProperty('--uniform',W.colors[c.color])
          viewer.innerHTML=`<button type="button" aria-label="收起立绘"><span>${esc(m.name)}　${W.title(c)} · ${source}　×</span></button>`
          viewer.querySelector('button').prepend(img.cloneNode(),frame.querySelector('svg').cloneNode(true))
          document.body.append(viewer)
          viewer.addEventListener('close',()=>viewer.remove(),{once:true})
          viewer.onclick=()=>viewer.close()
          viewer.showModal()
        }
      }
      if(!custom){
        // 窄屏卡片原本会额外放大方图。竖版原画已经接近满高，保持整张等比可见。
        img.style.transform='none'
        img.src=BayPortrait.source(c)
      }
      else if(portrait)portrait(m.id).then(url=>{if(active===key)img.src=url}).catch(failed)
      else failed()
    }
    function mountArea(n){
      if(area===n)return
      area=n
      svg?.remove()
      const host=document.createElement('div')
      host.innerHTML=BayScenery.signs(n)
      svg=host.firstElementChild
      svg.setAttribute('preserveAspectRatio','none')
      for(const g of svg.querySelectorAll('[data-site]')){
        const id=g.dataset.site
        delete g.dataset.site
        if(D.valid(id)){
          g.dataset.stop=id
          const choose=()=>{
            if(!here?.site||here.site===id)return
            select.value=id;focusId=null;draw(last)
          }
          g.onclick=choose
          g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose()}}
        }else{
          g.removeAttribute('tabindex');g.removeAttribute('role')
          g.classList.remove('front');g.style.opacity='.48'
        }
      }
      svg.removeAttribute('width');svg.removeAttribute('height')
      layer=document.createElementNS('http://www.w3.org/2000/svg','g')
      layer.setAttribute('pointer-events','none')
      svg.append(layer);map.append(svg)
    }
    select.innerHTML=D.stops.map(id=>`<option value="${id}">${C.sites[id].address} · ${C.sites[id].title}</option>`).join('')
    select.value='zhonglou9'
    const search=$('stopSearch')
    const options=Array.from(select.options)
    function allowWalk(enabled){
      $('goDirect').disabled=$('walkAlone').disabled=$('inviteWalk').disabled=!enabled
      select.hidden=!enabled
    }
    function filter(){
      const text=search.value.trim()
      let first=null
      for(const opt of options){
        opt.hidden=!opt.textContent.includes(text)
        if(!opt.hidden&&!opt.disabled&&!first)first=opt.value
      }
      allowWalk(!!first)
      search.setCustomValidity(!first?'未找到其他公共门牌':'')
      if(first){select.value=first;focusId=null;draw(last)}
      else search.reportValidity()
    }
    search.oninput=filter
    select.onchange=()=>{focusId=null;draw(last)}
    $('districtView').onclick=()=>{all=!all;focusId=null;draw(last)}
    $('goDirect').onclick=()=>send({action:'direct',from:here.site,to:select.value})
    $('walkAlone').onclick=()=>send({action:'walk',to:select.value})
    $('inviteWalk').onclick=()=>send({action:'walk',to:select.value,invite:true})
    let estimate=null
    const proposal=$('busProposal')
    proposal.onclick=e=>{
      const b=e.target.closest('[data-transit]')
      if(!b||!here?.site||here.seat!=null)return
      const to=select.value
      if(b.dataset.transit==='check')send({action:'route',to})
      else send({action:'ride',to,expected:b.dataset.expect,invite:b.dataset.transit==='invite'})
    }
    function buses(r,me){
      const bus=me.trip?.bus,t=D.minutes(r.now),to=select.value
      const current=$('currentBus')
      current.hidden=!bus
      if(bus){
        const place=r.town.transit.queue?.find(a=>a.id===r.self)
        const text=place?' · 排第 '+place.position+' / '+place.waiting+' 位':''
        current.innerHTML=BayBusView.diagram(bus,t)
        $('onRoad').innerHTML=`<div class="busOffer"><b>我的行程${text}</b>
          ${BayBusView.itinerary(bus,t,false)}<small>按到站时间排队 · 满座自动等下一班</small></div>`
        return
      }
      $('onRoad').textContent='正在步行。保持在线，抵达后可以聊天、猜拳或合影。'
      if(!me.site||!r.town?.transit?.capacity||me.seat!=null||!D.valid(to)||
         !search.validity.valid||C.sites[to].zone===C.sites[me.site].zone){
        proposal.replaceChildren()
        return
      }
      const plan=B.plan(me.site,to,t)
      if(!plan){
        proposal.innerHTML='<small class="lastRun">今天已赶不上全程公交，可以步行前往。</small>'
        return
      }
      const token=B.code(plan)
      if(r.preview?.trip?.bus&&D.check({site:null,trip:r.preview.trip})&&r.preview.trip.since===r.now)estimate=r.preview
      const known=estimate?.expected===token&&estimate.trip.to===to&&estimate.trip.from===me.site&&
        r.now-estimate.trip.since>=0&&r.now-estimate.trip.since<30000
      const route=known?estimate.trip.bus:plan
      const buttons=`<div class="actions">
        <button type="button" data-transit="ride" data-expect="${token}">坐公交</button>
        <button type="button" data-transit="invite" data-expect="${token}">邀请乘车</button>
        <button type="button" data-transit="check">${known?'重新估算':'查排队'}</button></div>`
      const html=`<div class="busOffer"><div class="rideTitle"><b>${route.legs.length>1?'换乘一次':route.legs.length?'直达公交':'末班满座'}</b><span>约 ${Math.ceil(route.until-route.since)} 分钟</span></div>
        ${BayBusView.itinerary(route)}
        <small>${known?'已计入当前排队人数，出发后仍可能变化':'按时刻表估算，到站后排队，满座等下一班'}</small>${buttons}</div>`
      if(proposal.innerHTML!==html)proposal.innerHTML=html
    }
    function outline(trip,n){
      let from=trip.from,ink=''
      const draw=(points,color,dash='')=>{
        const path=points.map(p=>C.project(p,n)).map(p=>p.x+','+p.y).join(' ')
        ink+=`<polyline points="${path}" stroke="#fff3c3" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <polyline points="${path}" stroke="${color}" stroke-width="6" stroke-dasharray="${dash}" fill="none"/>`
      }
      for(const leg of trip.legs){
        draw(C.route(from,leg.on).points,'#844425','10 12')
        draw(C.route(leg.on,leg.exit).points,leg.on[0]==='h'?'#006a62':'#bb431f')
        from=leg.exit
      }
      if(trip.walk&&trip.walk.stop!==from){draw(C.route(from,trip.walk.stop).points,'#844425','10 12');from=trip.walk.stop}
      draw(C.route(from,trip.to).points,'#844425','10 12')
      return ink
    }
    $('pose').onclick=()=>send({action:'pose',ticket:last.pose?.ticket??null})
    $('companions').onclick=e=>{
      const button=e.target.closest('[data-follow]')
      if(button)send({action:'follow',leader:button.dataset.follow})
    }
    $('visitors').onclick=e=>{
      const button=e.target.closest('[data-visitor]')
      if(!button)return
      const m=last.members[Number(button.dataset.visitor)]
      focusId=m.id===here.id?null:m.id
      if(here.site&&m.site&&m.site!==here.site)select.value=m.site
      all=false;draw(last)
      if(!card?.hidden&&m.companion)card?.scrollIntoView({block:'nearest'})
    }
    const commons=BayCommons.mount(send,clock,esc,site=>{
      if(!here.site||site===here.site||!D.valid(site))return
      select.value=site;all=true;focusId=null;draw(last)
      if(matchMedia('(max-width:784px)').matches)map.scrollIntoView({block:'center'})
    })
    let received=0
    function scene(r,path,guests){
      const tracks=[]
      // 两次快照之间只平滑位置。断线不继续推演，抵达与业务状态始终等下一次服务端确认。
      const track=position=>{
        tracks.push(()=>position(r.now+Math.min(4000,performance.now()-received)))
        return 'data-route'
      }
      const target=r.members.find(m=>m.id===focusId)||here
      const global=D.point(target,r.now)
      mountArea(C.area(global))
      const p=C.project(global,area)
      const x=clamp(p.x-475,0,C.width-950),y=clamp(p.y-297,0,C.height-494)
      const rain=r.town?.sky==='雨'
      const follow=!all&&target.trip?.bus
      let camera
      if(follow){
        const minute=Math.floor(r.now/60000+480)%1440
        const w=map.clientWidth<390?465:630,h=w*494/950
        const z=C.zones[area],end=C.zones[63]
        let prev
        camera=t=>{
          const q=BayTransit.phase(target.trip.bus,t)
          const left=clamp(q.x-w/2,0,end.x+C.width-w)-z.x
          const top=clamp(q.y-h*.66,0,end.y+C.height-h)-z.y
          if(prev&&Math.abs(left-prev.left)+Math.abs(top-prev.top)<.3)return
          prev={left,top}
          svg.setAttribute('viewBox',`${left} ${top} ${w} ${h}`)
          BayScenery.panorama(crop,base,left,top,w,h,minute,rain)
        }
      }else svg.setAttribute('viewBox',all?`0 0 ${C.width} ${C.height}`:`${x} ${y} 950 494`)
      $('districtView').textContent=all?'回到身边':'查看街区'
      BayScenery.clock(svg,Math.floor(r.now/60000+480)%1440)
      BayScenery.paint(base,Math.floor(r.now/60000+480)%1440,rain,area)
      if(!follow)BayScenery.view(crop,base,...(all?[0,0,C.width,C.height]:[x,y,950,494]))
      map.classList.toggle('far',all)
      const route=path?.points.map(q=>C.project(q,area)).map(q=>q.x+','+q.y).join(' ')
      let ink=route?`<polyline points="${route}" stroke="#fef6c4" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <polyline points="${route}" stroke="#d46334" stroke-width="6" stroke-dasharray="10 12" fill="none"/>`:''
      if(target.trip?.bus)ink=outline(target.trip.bus,area)
      measure()
      const windows=BayCommons.windows(r,guests,target,x,y,panes,svg,!area&&!all&&!follow)
      const counts=new Map()
      // 同一扇门前优先显示自己和当前关注的那位，点第四个以后的来宾也能在图上找到她。
      const visitors=[guests.find(m=>m.id===here.id),...guests.filter(m=>m.id!==here.id)
        .sort((a,b)=>Number(b.id===focusId)-Number(a.id===focusId))]
      for(const m of visitors){
        if(m.trip?.bus||!m.trip&&windows.has(m.site))continue
        const global=D.point(m,r.now)
        if(C.area(global)!==area)continue
        const q=C.project(global,area),key=m.site||[Math.round(q.x/50),Math.round(q.y/50)].join('/')
        const n=counts.get(key)||0
        counts.set(key,n+1)
        const me=m.id===here.id,fill=me?'#b9492c':W.valid(m.companion)?W.colors[m.companion.color]:m.role==='agent'?'#34587c':'#195b51'
        if(n>2&&!m.trip)continue
        const offset=[0,64,-64][n%3]
        const position=at=>{
          const pt=C.project(D.point(m,at),area)
          return {...pt,x:pt.x+offset,y:pt.y+12}
        }
        const label=me?'我':Array.from(m.name).length>5?Array.from(m.name).slice(0,4).join('')+'…':m.name
        const width=Math.max(48,label.length*19+18)
        const at=m.trip?position(r.now):C.project(C.geography.forecourt(m.site,offset),area)
        ink+=`<g ${m.trip?track(position):''} transform="translate(${at.x} ${at.y})">
          <ellipse cx="0" cy="0" rx="22" ry="7" fill="#152a394d"/>
          ${BayMotion.draw(m,m).replace('<svg ','<svg x="-37" y="-89" width="74" height="90" ')}
          <rect x="${-width/2}" y="1" width="${width}" height="27" rx="10" fill="${fill}"/>
          <text x="0" y="21" fill="white" font-weight="bold" font-size="19" text-anchor="middle">${label}</text></g>`
      }
      layer.innerHTML=ink+BayCommons.markers(r.town,r.now,counts,track,area,windows)
      BayMotion.follow(layer,tracks)
      if(r.town?.transit){
        const street=document.createElementNS('http://www.w3.org/2000/svg','g')
        street.style.pointerEvents='none'
        layer.append(street)
        BayBusView.mount(street,area,()=>480+(r.now+Math.min(4000,performance.now()-received))/60000,false,r.town.transit,null,guests,camera)
      }
    }
    BayScenery.ready?.then(()=>{if(last&&map.isConnected)draw(last)})
    function draw(r){
      if(!r)return
      for(const m of r.members)if(!D.check(m)||typeof m.id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(m.id))throw Error('服务端位置无效')
      const me=r.members.find(m=>m.id===r.self)
      if(!me)throw Error('在线角色不存在')
      if(me.site!==here?.site){
        for(const opt of options){opt.disabled=opt.value===me.site;opt.hidden=false}
        search.value='';search.setCustomValidity('')
        focusId=null;$('publicText').value=''}
      if(last!==r)received=performance.now()
      last=r;here=me
      if(!r.members.some(m=>m.id===focusId))focusId=null
      showVisitor(r.members.find(m=>m.id===focusId))
      commons(r.town,me,r.members,r.now)
      const walking=!!me.trip,site=me.site
      if(!walking&&select.value===site)select.value=site===D.start?'zhonglou9':D.start
      if(select.selectedOptions[0]?.hidden&&search.validity.valid){
        search.value=''
        for(const opt of options)opt.hidden=false
      }
      $('goDirect').hidden=r.direct!==true
      allowWalk(search.validity.valid)
      const nearby=r.members.filter(m=>m.site===site)
      const path=me.trip?.bus?null:walking?D.path(me.trip.from,me.trip.to):D.path(site,select.value)
      const spot=id=>C.sites[id].title
      const point=D.point(me,r.now)
      $('myStreet').textContent=me.trip?.bus?point.mode==='ride'?
        B.byRun.get(point.run).line+' 路 · '+point.seat+' 号座':B.label(me.trip.bus,D.minutes(r.now),point):
        walking?point.street+' · 前往'+spot(me.trip.to):spot(site)+' · '+C.sites[site].address
      $('eta').textContent=walking?'预计 '+clock(me.trip.until)+' 抵达 · 还需 '+Math.max(1,Math.ceil((me.trip.until-r.now)/60000))+' 分钟':
        path.route.meters+' 米 · 步行 '+path.minutes+' 分钟 · '+C.itinerary(path.streets)
      $('chooseRoad').hidden=walking||me.seat!=null
      $('roomActions').hidden=walking
      $('onRoad').hidden=!walking
      buses(r,me)
      $('hereCount').textContent=walking?'同行和街坊':'身边有 '+(nearby.length-1)+' 位来宾'+(r.town?' · '+(r.town.people.filter(p=>p.site===site).length+BayGroceries.people(C.sites[site].zone,Math.floor(r.now/60000)+480,false,r.town.baskets?.[C.sites[site].zone],r.town.transit).filter(p=>p.site===site).length)+' 位街坊':'')
      const hosts=walking||me.seat!=null?[]:r.members.filter(m=>m.trip?.from===site&&m.trip.inviteUntil>r.now)
      $('companions').innerHTML=hosts.map(m=>`<button type="button" data-follow="${m.id}">跟${m.name}${m.trip.bus?'乘车':''}去${spot(m.trip.to)} · ${clock(m.trip.inviteUntil)} 前</button>`).join('')
      const mine=r.pose?.id===r.self
      $('pose').disabled=mine||me.seat!=null
      const owner=r.members.find(m=>m.id===r.pose?.id)
      $('pose').textContent=mine?'合影等候中 · '+clock(r.pose.until)+' 截止':owner?'和'+owner.name+'合影':'邀请合影'
      $('visitors').innerHTML=r.members.map((m,i)=>`<button type="button" data-visitor="${i}" aria-pressed="${focusId===m.id}" title="定位${m.name}"
        ${W.valid(m.companion)?'class="guestLook" style="--uniform:'+W.colors[m.companion.color]+'"':''}>
        ${W.valid(m.companion)?BayMotion.draw(m,{mode:'idle'}):face(m)}<b>${m.name}</b><small>${m.id===me.id?'我':m.companion?'AI 娘':m.role==='agent'?'智能体':'玩家'} · ${m.trip?.bus?'公交行程':m.trip?'路上':m.site===site?'身边':spot(m.site)}</small></button>`).join('')
      const guests=r.members.map(m=>{
        const spoke=m.site&&m.site===me.site&&r.events.some(e=>e.by===m.id&&e.kind==='say'&&e.at<=r.now&&r.now-e.at<7000)
        if(m.trip?.bus)return {...m,me:m.id===me.id}
        return m.seat!=null?{...m,mode:'meal',task:spoke&&m.task==='dine'?'chat':m.task}:{...m,mode:spoke?'talk':'idle',partner:null}
      })
      BayCommons.closeup(r,me,guests)
      scene(r,path?.route,guests)
    }
    return draw
  }
  const html=`<div id="district">
    <div class="detail"><strong id="myStreet"></strong><button type="button" id="districtView">查看街区</button></div>
    <div id="districtMap"></div><div id="currentBus" hidden></div>
    <div class="detail"><strong id="hereCount"></strong><small>点头像定位、看名片</small></div>
    <div class="visitors" id="visitors"></div>
    <div id="visitorDetail" hidden></div>
    <details id="atDoor" open><summary>近看</summary><div id="doorStage" class="room"></div><div id="doorTables"></div></details>
    <div id="chooseRoad"><input id="stopSearch" type="search" placeholder="搜索全市公共门牌" aria-label="搜索全市公共门牌"><label>目的地<select id="destination"></select></label>
    <button type="button" class="primary" id="goDirect" hidden>直接到达</button>
    <div class="actions"><button type="button" id="walkAlone">沿途步行</button><button type="button" id="inviteWalk">邀请步行同行</button></div>
    <div id="busProposal"></div></div>
    <small id="eta"></small><div id="companions"></div>
  </div>`
  root.BayPromenade={mount,html,photo}
})(globalThis)
