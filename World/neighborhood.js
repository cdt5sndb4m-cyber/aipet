// 街区平面与门牌目录共用同一坐标。只在缩放、平移时改变相机。
(function(root){
  'use strict'
  const C=BayCity,E=BayWorld, $=id=>document.getElementById(id)
  const svg=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${body}</svg>`
  function walker(p,state){
    if(state)return '<span class="clerk">'+BayMotion.draw(p,state)+'</span>'
    return '<span class="clerk">'+BayFaces.draw(p.look?p:{...p,look:BayFaces.defaults})+'</span>'
  }
  function citizen(n,state){
    const i=Number(n.id.slice(3))
    return walker(BayFitting.person(sceneState,n.id)||{id:n.id,...BayFaces.staffLook(i)},state)
  }
  const frameWidths={claude:136,gemini:172,glm:176,gpt:148,grok:196,kimi:180,qwen:176,shen:184}
  function sprite(p,mode,left=false,site=null,st={}){
    const action=BayMotion.pose({mode,site,...st},p.id)
    if(action.action==='walk'||action.action==='eat')mode=action.action
    if(action.action==='talk')action.left=left
    if(action.task==='wait')mode='idle'
    const name=p.model||p.id
    const resident=BayFitting.person(sceneState,p.id)||BayIdentity.local(p)
    if(resident){
      const state={site,mode,...st,left:!!left}
      return '<span class="clerk signatureActor'+(mode==='sleep'?' asleep':'')+'">'+BayMotion.draw(resident,state)+'</span>'
    }
    const pose=mode==='sleep'?'_sleep':mode==='eat'?'_eat':''
    const img=p.picture?'<img alt="" src="'+p.picture+'">':mode==='walk'&&frameWidths[name]?`<span class="walking" style="--frame:${Math.round(frameWidths[name]*65/224)}px;background-image:url('${name}_px_walk.png')"></span>`:
      `<img alt="" src="${name}_px${pose}.png">`
    const stroll=mode==='walk'&&(p.picture||!frameWidths[name])
    return `<span class="body-sprite${stroll?' stroll':''}" style="filter:hue-rotate(${p.tint||0}deg);transform:scaleX(${left?-1:1})">${img}${BayMotion.overlay(action)}</span>`
  }
  let z=0,x=0,y=0,lastId=null,dragged=false,pan=null
  const view=$('viewport'),town=$('town')
  let area=-1,sceneState,sceneSelected
  function setArea(n){
    area=n
    $('terrain').innerHTML='<canvas id="paintedTown"></canvas>'+BayScenery.water(n)+BayScenery.signs(n)
    $('directory').lastChild.textContent='城市地图 · '+C.zones[n].name
  }
  setArea(0)
  const visible=()=>$('map').clientWidth
  let overview=false,watch=null,ticker
  const bus=BayTransit,display=BayBusView
  function unwatch(){
    watch=null
    $('following').hidden=true
    if(ticker){clearInterval(ticker);ticker=null;camera()}
  }
  function watchBus(value){
    unwatch()
    watch=value
    const move=()=>{
      if(document.hidden||!sceneState)return
      const s=sceneState,t=worldTime(s),rain=E.weather(s)==='雨'
      const current=display.target(value,s,t,rain)
      if(!current){unwatch();return}
      focus(current.point,!ticker)
      $('following').textContent=current.text+'　×'
      $('following').hidden=false
    }
    move()
    if(watch)ticker=setInterval(move,125)
  }
  function worldTime(s){
    return s.now+Math.max(0,Math.min(.99999,(Date.now()-E.real.wall(s))/60000))
  }
  function layout(){
    const w=visible(),h=view.clientHeight
    return {w,h,min:Math.max(Math.min(w/C.width,h/C.height),w/(C.width*1.48),h/(C.height*1.57))}
  }
  function sideStreets(tiles,zone){
    const ids=tiles.filter(t=>t.id!==area).map(t=>t.id)
    const current=new Map([...$('terrain').querySelectorAll('.adjacent')].map(el=>[+el.dataset.area,el]))
    for(const [id,el] of current)if(!ids.includes(id))el.remove()
    for(const id of ids)if(!current.has(id)){
      const other=C.zones[id],el=document.createElement('div')
      el.className='adjacent'
      el.dataset.area=id
      el.style.cssText='position:absolute;width:100%;height:100%;left:'+(other.x-zone.x)+'px;top:'+(other.y-zone.y)+'px'
      el.innerHTML=BayScenery.signs(id)
      BayScenery.clock(el,sceneState.now%1440)
      $('terrain').append(el)
    }
  }
  function camera(){
    const {w,h,min}=layout()
    z=overview?min:Math.min(1.88,Math.max(min,z))
    const mosaic=$('busPan')
    const base=$('paintedTown')
    const seam=x>-(area%8?C.left:0)*z||y>-(area>7?100:0)*z||
      w-x>z*(area%8===7?C.width:C.zones[1].x+C.left)||h-y>z*(area>=56?C.height:C.zones[8].y+100)
    if(sceneState&&base?.dataset.light&&(watch||seam)){
      const zone=C.zones[area],width=w
      x=Math.max(w-(C.zones[63].x+C.width-zone.x)*z,Math.min(zone.x*z,x))
      y=Math.max(h-(C.zones[63].y+C.height-zone.y)*z,Math.min(zone.y*z,y))
      const left=-x/z,top=-y/z
      const pan=mosaic||document.createElement('canvas')
      if(!mosaic){pan.id='busPan';base.after(pan)}
      if(pan.width!==width||pan.height!==h){pan.width=width;pan.height=h}
      pan.style.cssText='position:absolute;pointer-events:none;left:'+left+'px;top:'+top+'px;width:'+width/z+'px;height:'+h/z+'px'
      const key=[area,left,top,z,width,h,base.dataset.light].join('/')
      if(pan.dataset.crop!==key){
        BayScenery.panorama(pan,base,left,top,width/z,h/z,sceneState.now%1440,E.weather(sceneState)==='雨')
        pan.dataset.crop=key
        sideStreets(BayScenery.panels(area,left,top,width/z,h/z),zone)
      }
    }else{
      if(mosaic){mosaic.remove();sideStreets([]);BayScenery.releasePanels()}
      x=w>=z*C.width?(w-z*C.width)/2:Math.max(w-z*C.width,Math.min(0,x))
      y=h>=z*C.height?(h-z*C.height)/2:Math.max(h-z*C.height,Math.min(0,y))
    }
    town.style.transform=`translate(${x}px,${y}px) scale(${z})`
    view.classList.toggle('far',z<.43)
  }
  function focus(pt,zoom=false,redraw=true){
    const n=C.area(pt)
    if(area!==n){
      setArea(n)
      if(redraw&&sceneState)render(sceneState,sceneSelected,true)
    }
    pt=C.project(pt,n)
    overview=false
    if(!z || zoom)z=Math.max(.84,Math.min(1.24,visible()/608))
    x=visible()/2-pt.x*z;y=view.clientHeight*.51-pt.y*z
    camera()
  }
  function zoom(by,mx=visible()/2,my=view.clientHeight/2){
    overview=by===0
    const next=Math.min(1.88,Math.max(layout().min,z*by))
    x=mx-(mx-x)*next/z;y=my-(my-y)*next/z;z=next;camera()
  }
  view.onwheel=e=>{
    e.preventDefault()
    const b=view.getBoundingClientRect()
    unwatch()
    zoom(e.deltaY<0?1.18:1/1.18,e.clientX-b.left,e.clientY-b.top)
  }
  view.onpointerdown=e=>{pan=[e.clientX,e.clientY,x,y];dragged=false}
  view.onpointermove=e=>{
    if(!pan)return
    const dx=e.clientX-pan[0],dy=e.clientY-pan[1]
    if(!dragged && Math.hypot(dx,dy)<5)return
    unwatch()
    dragged=true;view.setPointerCapture(e.pointerId)
    x=pan[2]+dx;y=pan[3]+dy
    const city=C.zones[area],next=C.area({x:city.x+(visible()/2-x)/z,y:city.y+(view.clientHeight/2-y)/z})
    if(next!==area&&sceneState){
      const deltaX=(C.zones[next].x-city.x)*z,deltaY=(C.zones[next].y-city.y)*z
      pan[2]+=deltaX;pan[3]+=deltaY;x+=deltaX;y+=deltaY
      setArea(next)
      render(sceneState,sceneSelected,true)
    }else camera()
  }
  view.onpointerup=view.onpointercancel=()=>{pan=null}
  view.addEventListener('click',e=>{if(dragged){e.stopPropagation();dragged=false}},true)
  view.onkeydown=e=>{if(e.key==='Enter' && e.target.dataset.site)e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  function control(cmd,s,id){
    unwatch()
    if(cmd==='focus')focus(E.presence.locate(s,id||'player').point,true)
    else if(cmd==='all'){overview=true;x=(visible()-C.width*layout().min)/2;y=(view.clientHeight-C.height*layout().min)/2;camera()}
    else zoom(cmd==='plus'?1.4:1/1.4)
  }
  function preview(n){
    focus(C.sites[C.zones[n].market||'zhonglou1'],true)
    control('all')
  }
  function render(s,selected,browse=false){
    sceneState=s;sceneSelected=selected
    const a=s.actors[selected],rain=E.weather(s)==='雨'
    const me=E.presence.locate(s).point,trip=s.player.trip
    const target=a?C.position(s,a):me
    if(!browse&&!watch){
      if(!z||lastId!==selected)focus(target,true,false)
      else if(trip||a?.travel)focus(trip?me:target,false,false)
    }
    BayScenery.paint($('paintedTown'),s.now%1440,rain,area)
    BayScenery.clock($('terrain'),s.now%1440)
    if(!area)BayBookshop.street($('terrain'),BayFilm.feature(s))
    lastId=selected
    let out='',route=''
    if(trip&&!trip.run||a?.travel){
      const path=trip&&!trip.run?C.route(trip.from,trip.to):C.trip(s,a,a.place,a.travel.dest)
      route=svg(C.width,C.height,`<polyline points="${path.points.map(p=>C.project(p,area)).map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="#ffe78a" stroke-width="8" stroke-linecap="round" stroke-dasharray="11 11"/>`)
    }
    const tracks=[],minute=s.now,wall=E.real.wall(s)
    const now=()=>minute+Math.max(0,Math.min(.99999,(Date.now()-wall)/60000))
    const track=fn=>{tracks.push(fn);return 'data-route'}
    const local=[]
    if(C.area(me)===area&&s.player.look&&!trip)local.push({id:'player',site:me.id})
    const residents=[]
    for(const id of [selected,...s.ids.filter(id=>id!==selected)].filter(Boolean)){
      const actor=s.actors[id],pt=C.position(s,actor),known=E.presence.known(s,id)
      if(C.area(pt)!==area||!known&&actor.place==='home'&&!actor.travel)continue
      const st={...BayMotion.local(s,actor),...E.daily.actor(s,actor),id,site:pt.id}
      residents.push({id,actor,pt,known,st})
      local.push(st)
    }
    const workers=C.staff.map(n=>({n,st:{...E.daily.status(s,n,minute),id:n.id}})).filter(w=>w.st.mode!=='home'&&C.area(w.st.point||C.sites[w.st.site])===area)
    const freight=BayMarket.local(s).concat(E.groceries.local(s,area,rain).filter(p=>!p.transit&&p.site!==p.home&&!p.visiting))
    const seats=BayMotion.slots([...local,...workers.map(w=>w.st),...freight],new Map(),55)
    const pos=(pt,id)=>{
      const seat=seats.get(id)
      const at=seat?C.geography.forecourt(seat.state.site,seat.dx,seat.dy):pt
      const local=C.project(at,area)
      return `left:${local.x}px;top:${local.y-(seat?19:0)}px`
    }
    for(const {id,actor,pt,known,st} of residents){
      const p=s.roster[id]
      const link=known?'data-person="'+id+'"':actor.travel?'data-action="outside"':'data-site="'+C.venues[actor.place]+'"'
      out+=`<button class="pin resident" ${actor.travel?track(()=>C.position(s,actor,now())):''} ${link} style="${pos(pt,id)}" aria-pressed="${id===selected}">${sprite(p,st.mode,st.partner?id>st.partner:pt.left,pt.id,st)}<b>${known?p.name:BayCatalog.star(p)?.tag||'路人'}</b></button>`
    }
    for(const {n,st} of workers){
      const pt=st.point||C.sites[st.site]
      out+=`<button class="pin worker" ${st.point?track(()=>E.daily.status(s,n,now()).point):''} data-npc="${n.id}" style="${pos(pt,n.id)}">${citizen(n,st)}<b>${n.name}</b></button>`
    }
    for(const p of freight){
      const t=p.trip
      const position=()=>t?C.point(C.route(t.from,t.to),(now()-t.since)/(t.until-t.since)):C.sites[p.site]
      if(C.area(position())!==area)continue
      const label=p.name+' · '+p.role
      out+=`<button class="pin worker" title="${label}" aria-label="${label}" ${t?track(position):''} ${p.visitRoom?`data-room="${p.visitRoom}"`:`data-site="${t?t.to:p.site}"`} style="${pos(position(),p.id)}">${walker(p,p)}<b>${p.ix===undefined?label:p.name}</b></button>`
    }
    const playerTrack=trip?()=>C.point(C.route(trip.from,trip.to),(now()-trip.since)/(trip.until-trip.since)):null
    if(s.player.look&&!trip?.run&&C.area(me)===area)out+=`<button ${trip?'data-action="outside"':'data-site="'+s.player.site+'"'} ${trip?track(playerTrack):''} class="pin walker ${trip?'traveling':''}" style="${pos(me,'player')}">${walker({...s.player,id:"player"},E.presence.locate(s))}<b>我${trip?' · 步行中':s.player.busy?.kind==='sketch'?' · 写生中':''}</b></button>`
    $('pins').innerHTML=route+out
    display.mount($('transitMap'),area,now,rain,s.groceries&&{...bus.snapshot(s.groceries),outfits:E.groceries.styles(s.groceries,E.weather(s))},s.player)
    BayMotion.follow($('pins'),tracks.map(fn=>()=>C.project(fn(),area)))
    camera()
  }
  let lastW=0,lastH=0
  if(root.ResizeObserver)new ResizeObserver(()=>{
    const {w,h}=layout()
    if(lastW&&z){
      x+=(w-lastW)/2;y+=(h-lastH)/2
      camera()
    }
    lastW=w;lastH=h
  }).observe($('map'))
  root.BayView={sprite,citizen,walker,focus,control,render,area:()=>area,preview,watchBus,unwatch}
})(globalThis)
