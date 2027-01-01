// 街区平面与门牌目录共用同一坐标。只在缩放、平移时改变相机。
(function(root){
  'use strict'
  const C=BayCity,E=BayWorld, $=id=>document.getElementById(id)
  const svg=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${body}</svg>`
  function walker(p,state){
    if(state)return '<span class="clerk">'+BayMotion.draw(p,state,!!state.indoors)+'</span>'
    return '<span class="clerk">'+BayFaces.draw(p.look?p:{...p,look:BayFaces.defaults})+'</span>'
  }
  function citizen(n,state){
    const i=Number(n.id.slice(3))
    const trail=E.teaTrail
    if(state&&n.id===trail.keeper.id&&sceneState?.timeline&&trail.carrying(state))
      state={...state,kettle:{rain:E.weather(sceneState)==='雨'}}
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
      return '<span class="clerk signatureActor'+(mode==='sleep'?' asleep':'')+'">'+BayMotion.draw(resident,state,!!state.indoors)+'</span>'
    }
    const pose=mode==='sleep'?'_sleep':mode==='eat'?'_eat':''
    const img=p.picture?'<img alt="" src="'+p.picture+'">':mode==='walk'&&frameWidths[name]?`<span class="walking" style="--frame:${Math.round(frameWidths[name]*65/224)}px;background-image:url('${name}_px_walk.png')"></span>`:
      `<img alt="" src="${name}_px${pose}.png">`
    const stroll=mode==='walk'&&(p.picture||!frameWidths[name])
    return `<span class="body-sprite${stroll?' stroll':''}" style="filter:hue-rotate(${p.tint||0}deg);transform:scaleX(${left?-1:1})">${img}${BayMotion.overlay(action)}</span>`
  }
  let z=0,x=0,y=0,lastId=null,dragged=false,pan=null
  const view=$('viewport'),town=$('town')
  const maxZoom=4.6
  let glass=null,showFigures=null
  let area=-1,sceneState,sceneSelected
  function setArea(n){
    area=n
    glass=null
    showFigures=null
    $('streetShops').replaceChildren()
    $('terrain').innerHTML='<canvas id="paintedTown"></canvas>'+BayScenery.water(n)+BayScenery.signs(n)
    $('directory').lastChild.textContent='城市地图 · '+C.zones[n].name
  }
  setArea(0)
  const visible=()=>$('map').clientWidth
  let overview=false,watch=null,ticker,framed=null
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
  let settle,focusTile
  function highResolution(w,h,base){
    clearTimeout(settle)
    if(z*(root.devicePixelRatio||1)<1.2||overview||!sceneState||watch||!base?.dataset.light){
      focusTile?.remove()
      focusTile=null
      return
    }
    const left=-x/z,top=-y/z,scale=z,stamp=area+'/'+base.dataset.light
    if(focusTile){
      const b=focusTile.coverage
      if(b.stamp===stamp&&b.scale===scale&&left>=b.x&&left+w/z<=b.right&&top>=b.y&&top+h/z<=b.bottom)return
      focusTile.remove()
      focusTile=null
    }
    // During a gesture keep the existing surface. At rest, allow some
    // overscan so that a small drag doesn't require another high-res tile.
    settle=setTimeout(()=>{
      if(!base.isConnected||!sceneState||document.hidden)return
      const pad=96/z,zone=C.zones[area],end=C.zones[63]
      const x0=Math.max(-zone.x,left-pad),y0=Math.max(-zone.y,top-pad)
      const right=Math.min(end.x+C.width-zone.x,left+w/z+pad)
      const bottom=Math.min(end.y+C.height-zone.y,top+h/z+pad)
      const width=right-x0,height=bottom-y0
      if(width<=0||height<=0)return
      const dpi=Math.min(z*(root.devicePixelRatio||1),Math.sqrt(3500000/(width*height)),3600/width,3600/height)
      const canvas=document.createElement('canvas')
      canvas.id='streetDetail'
      canvas.width=Math.ceil(width*dpi)
      canvas.height=Math.ceil(height*dpi)
      canvas.coverage={stamp,x:x0,y:y0,right,bottom,scale}
      canvas.style.cssText='position:absolute;pointer-events:none;left:'+x0+'px;top:'+y0+'px;width:'+width+'px;height:'+height+'px'
      BayScenery.detail(canvas,area,x0,y0,width,height,sceneState.now%1440,E.weather(sceneState)==='雨')
      const behind=$('busPan')||base
      behind.after(canvas)
      focusTile=canvas
    },110)
  }
  function camera(){
    const {w,h,min}=layout()
    z=overview?min:Math.min(maxZoom,Math.max(min,z))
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
    highResolution(w,h,base)
    view.classList.toggle('far',z<.6)
    view.classList.toggle('streetOverview',z<.69)
    view.classList.toggle('closeStreet',z>=2)
    glass?.(-x/z,-y/z,w/z,h/z,z)
    showFigures?.(-x/z,-y/z,w/z,h/z,z)
  }
  // Auto framing follows a location through rotation and resizing. Preserve a
  // manually chosen scale and centre separately. The street marker extends
  // below the doorway, so leave room for its feet and label above the address.
  function compose(pt){
    const {w,h,min}=layout()
    z=Math.max(.84,min,Math.min(1.24,w/608,h/390))
    const foot=$('forecast').offsetTop||h-(w<=610?126:108)
    const mid=Math.min(h*.51,Math.max(94+22*z,foot-72*z-6))
    x=w/2-pt.x*z
    y=mid-pt.y*z
  }
  function focus(pt,zoom=false,redraw=true){
    const n=C.area(pt)
    if(area!==n){
      setArea(n)
      if(redraw&&sceneState)render(sceneState,sceneSelected,true)
    }
    pt=C.project(pt,n)
    overview=false
    if(!z||zoom||framed){
      framed=pt
      compose(pt)
    }else{
      x=visible()/2-pt.x*z;y=view.clientHeight*.51-pt.y*z
    }
    // render() calls camera after painting adjacent streets. Clamping
    // against a blank first tile here would put the player at its edge.
    if(redraw)camera()
  }
  function zoom(by,mx=visible()/2,my=view.clientHeight/2,follow=false){
    // At the west edge the whole-street view clamps to the city border.
    // Re-centre on the two speakers as soon as the extra zoom allows it.
    // A drag, pinch or wheel gesture still gives the player full control.
    const pair=follow&&framed?.company&&sceneState?.actors[framed.company]?.mode==='outing'?framed:null
    framed=pair
    overview=by===0
    // Keep two lines of speech clear of both the top controls and the
    // higher of the two heads on a sloping pavement.
    const roomForWords=view.clientHeight>=560?(view.clientHeight/2-92)/83:maxZoom
    const limit=pair?Math.min(maxZoom,(visible()-16)/110,roomForWords):maxZoom
    const next=Math.max(layout().min,Math.min(limit,z*by))
    x=mx-(pair?pair.x:(mx-x)/z)*next
    y=my-(pair?pair.y:(my-y)/z)*next
    z=next;camera()
  }
  view.onwheel=e=>{
    e.preventDefault()
    const b=view.getBoundingClientRect()
    unwatch()
    zoom(e.deltaY<0?1.18:1/1.18,e.clientX-b.left,e.clientY-b.top)
  }
  const fingers=new Map()
  let pinch=null
  function centre(){
    const [a,b]=fingers.values(),rect=view.getBoundingClientRect()
    return {x:(a.x+b.x)/2-rect.left,y:(a.y+b.y)/2-rect.top,span:Math.max(4,Math.hypot(b.x-a.x,b.y-a.y))}
  }
  function recenter(){
    framed=null
    const city=C.zones[area],next=C.area({x:city.x+(visible()/2-x)/z,y:city.y+(view.clientHeight/2-y)/z})
    if(next!==area&&sceneState){
      const dx=C.zones[next].x-city.x,dy=C.zones[next].y-city.y
      if(pan){pan[2]+=dx*z;pan[3]+=dy*z}
      if(pinch){pinch.u-=dx;pinch.v-=dy}
      x+=dx*z;y+=dy*z
      setArea(next)
      render(sceneState,sceneSelected,true)
    }else camera()
  }
  view.onpointerdown=e=>{
    if(fingers.size>=2||e.button!==0)return
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size===1){
      pan=[e.clientX,e.clientY,x,y]
      dragged=false
      return
    }
    unwatch()
    const c=centre()
    pinch={u:(c.x-x)/z,v:(c.y-y)/z,ratio:z/c.span}
    dragged=true;pan=null
    for(const id of fingers.keys())if(e.isTrusted&&!view.hasPointerCapture(id))view.setPointerCapture(id)
  }
  view.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(pinch){
      const c=centre()
      overview=false
      z=Math.min(maxZoom,Math.max(layout().min,pinch.ratio*c.span))
      x=c.x-pinch.u*z;y=c.y-pinch.v*z
      recenter()
      return
    }
    if(!pan)return
    const dx=e.clientX-pan[0],dy=e.clientY-pan[1]
    if(!dragged&&Math.hypot(dx,dy)<5)return
    unwatch()
    dragged=true
    if(e.isTrusted&&!view.hasPointerCapture(e.pointerId))view.setPointerCapture(e.pointerId)
    x=pan[2]+dx;y=pan[3]+dy
    recenter()
  }
  function lift(e){
    if(!fingers.delete(e.pointerId))return
    const remaining=fingers.values().next().value
    pinch=null
    pan=remaining?[remaining.x,remaining.y,x,y]:null
  }
  root.addEventListener('pointerup',lift,true)
  root.addEventListener('pointercancel',lift,true)
  view.addEventListener('lostpointercapture',e=>{if(e.target===view)lift(e)})
  root.addEventListener('blur',()=>{fingers.clear();pinch=null;pan=null})
  view.addEventListener('click',e=>{if(dragged){e.stopPropagation();dragged=false}},true)
  view.onkeydown=e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('.front[data-site]')){
      e.preventDefault()
      e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
    }
  }
  // An outdoor pair is standing on the kerb. The centre of a large
  // building can be more than a screen away when the player zooms in.
  function company(s,id,pt){
    const a=s.actors[id]
    if(a?.mode!=='outing'||!pt.id||BayStorefront.visible(s,pt.id,id)||!BayMotion.local(s,a).partner)return pt
    const {x,y}=C.geography.forecourt(pt.id)
    return {x,y:y-25,company:id}
  }
  function control(cmd,s,id){
    unwatch()
    if(cmd==='focus')focus(company(s,id,E.presence.locate(s,id||'player').point),true)
    else if(cmd==='all'){framed=null;overview=true;x=(visible()-C.width*layout().min)/2;y=(view.clientHeight-C.height*layout().min)/2;camera()}
    else zoom(cmd==='plus'?1.4:1/1.4,undefined,undefined,true)
  }
  function preview(n){
    focus(C.sites[C.zones[n].market||'zhonglou1'],true)
    control('all')
  }
  // A small phone covers the street during a two-person conversation.
  // Keep the header current without rebuilding every hidden shop and
  // pedestrian on each minute. One refresh catches up to the latest state
  // before the street is exposed. Never queue a snapshot or an old route.
  const narrow=root.matchMedia?.('(max-width:430px) and (max-height:940px)')
  let covered
  function behindPair(){
    const phone=$('handset')
    return narrow?.matches&&phone?.open&&phone.dataset.screen==='outingPair'
  }
  function leavingPair(event){
    if(event.newState!=='closed')return
    // Native dialog dismissal lays out the page to restore focus. Skip
    // just the two outgoing layers during that synchronous operation.
    town.classList.add('replacingPins')
    queueMicrotask(()=>town.classList.remove('replacingPins'))
  }
  function uncover(){
    if(covered&&!behindPair())render(sceneState,sceneSelected)
  }
  function render(s,selected,browse=false){
    const a=s.actors[selected],weather=E.weather(s),rain=weather==='雨'
    const map=$('map'),light=BayScenery.phase(s.now%1440)
    $('time').textContent=E.real.label(s)
    $('weather').textContent=weather+' · '+(rain?'雨天慢行':'栖澜市')
    if(!browse&&!watch&&!s.player.trip&&!a?.travel&&sceneState===s&&sceneSelected===selected&&
       behindPair()&&light===map.dataset.light&&rain===map.classList.contains('rain')){
      if(!covered){
        covered=new root.MutationObserver(uncover)
        covered.observe($('handset'),{attributes:true,attributeFilter:['open','data-screen']})
        $('handset').addEventListener('beforetoggle',leavingPair)
        root.addEventListener('resize',uncover)
      }
      return
    }
    if(covered){
      covered.disconnect()
      covered=null
      $('handset').removeEventListener('beforetoggle',leavingPair)
      town.classList.remove('replacingPins')
      root.removeEventListener('resize',uncover)
    }
    sceneState=s;sceneSelected=selected
    glass=null
    showFigures=null
    map.dataset.light=light
    map.classList.toggle('night',light==='night')
    // A body:has() night selector invalidates the scene on every change
    // of direction in the mirror. Reuse the sky we already calculated.
    document.body.classList.toggle('bay-night',light==='night')
    map.classList.toggle('rain',rain)
    const me=E.presence.locate(s).point,trip=s.player.trip
    const target=a?C.position(s,a):me
    if(!browse&&!watch){
      if(!z||lastId!==selected)focus(company(s,selected,target),true,false)
      else if(trip||a?.travel)focus(trip?me:target,false,false)
      else if(framed&&!framed.company&&a?.mode==='outing'){
        const meeting=company(s,selected,target)
        if(meeting.company)focus(meeting,true,false)
      }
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
    // A curved road straddles two administrative tiles. A traveller can
    // enter this tile before the next whole-minute mount. Draw once in
    // city coordinates, with one walking minute of overscan on all sides.
    const inStreet=(point,moving)=>{
      if(C.area(point)===area)return true
      if(!moving)return false
      const {x,y}=C.project(point,area)
      return x>=-160&&x<=C.width+160&&y>=-160&&y<=C.height+160
    }
    const cut=(id,who)=>area===0&&BayStorefront.visible(s,id,who)
    const here=cut(me.id,'player')&&!trip
    const figures=[]
    const body=fn=>'data-figure="'+(figures.push(fn)-1)+'"'
    const local=[]
    if(C.area(me)===area&&s.player.look&&!trip&&!here)local.push({id:'player',site:me.id})
    const residents=[]
    for(const id of [selected,...s.ids.filter(id=>id!==selected)].filter(Boolean)){
      const actor=s.actors[id],pt=C.position(s,actor),known=E.presence.known(s,id)
      if(!inStreet(pt,actor.travel)||!actor.travel&&cut(pt.id,id)||!known&&actor.place==='home'&&!actor.travel)continue
      const st={...BayMotion.local(s,actor),...E.daily.actor(s,actor),id,site:pt.id}
      residents.push({id,actor,pt,known,st})
      local.push(st)
    }
    const workers=C.staff.map(n=>({n,st:{...E.daily.status(s,n,minute),id:n.id}})).filter(w=>w.st.mode!=='home'&&(!cut(w.st.site)||w.st.point)&&inStreet(w.st.point||C.sites[w.st.site],w.st.point))
    const freight=BayMarket.local(s).concat(E.groceries.local(s,area,rain).filter(p=>!p.transit&&p.site!==p.home&&!p.visiting))
    const seats=BayMotion.slots([...local,...workers.map(w=>w.st),...freight.filter(p=>p.trip||!cut(p.site))],new Map(),55)
    const pos=(pt,id)=>{
      const seat=seats.get(id)
      const at=seat?C.geography.forecourt(seat.state.site,seat.dx,seat.dy):pt
      const local=C.project(at,area)
      return `left:${local.x}px;top:${local.y+(seat?3:0)}px`
    }
    if(a?.mode==='outing'){
      const words=root.BayOutingMotion?.street(s,residents,selected,Math.round((now()-minute)*60000))
      if(words)out+='<span class="outingStreet" style="'+pos(C.geography.forecourt(target.id))+'">'+words+'</span>'
    }
    for(const {id,actor,pt,known,st} of residents){
      const p=s.roster[id]
      const link=known?'data-person="'+id+'"':actor.travel?'data-action="outside"':'data-site="'+C.venues[actor.place]+'"'
      const home=actor.place==='home'&&!actor.travel
      out+=`<button class="pin resident${home?' inFlat':''}" ${actor.travel?track(()=>C.position(s,actor,now())):''} ${link} style="${pos(pt,id)}" aria-pressed="${id===selected}" ${body(()=>home?sprite(p,'idle'):sprite(p,st.mode,st.partner?id>st.partner:pt.left,pt.id,st))}><b>${known?p.name+(home?' · 在家':''):BayCatalog.star(p)?.tag||'路人'}</b></button>`
    }
    for(const {n,st} of workers){
      const pt=st.point||C.sites[st.site]
      const kettle=n.id===E.teaTrail.keeper.id&&E.teaTrail.carrying(st)
      const aunt=kettle&&!E.teaTrail.known(s)
      const workerPoint=()=>{
        const pt=E.daily.status(s,n,now()).point
        return trip?.stroll&&kettle?{...pt,strolling:-1}:pt
      }
      out+=`<button class="pin worker" ${st.point?track(workerPoint):''} data-npc="${n.id}" style="${pos(pt,n.id)}" ${body(()=>citizen(n,st))}><b>${aunt?'阿姨':n.name}</b></button>`
    }
    for(const p of freight){
      const t=p.trip
      const position=()=>t?C.point(C.route(t.from,t.to),(now()-t.since)/(t.until-t.since)):C.sites[p.site]
      if(!inStreet(position(),t)||!t&&cut(p.site))continue
      const label=p.name+' · '+p.role
      out+=`<button class="pin worker" title="${label}" aria-label="${label}" ${t?track(position):''} ${p.visitRoom?`data-room="${p.visitRoom}"`:`data-site="${t?t.to:p.site}"`} style="${pos(position(),p.id)}" ${body(()=>walker(p,p))}><b>${p.ix===undefined?label:p.name}</b></button>`
    }
    const playerTrack=()=>{
      const t=now(),pt=E.presence.walkPoint(trip,t)
      return trip.stroll?{...pt,strolling:1,angle:E.lantern.angle(trip,t)}:pt
    }
    if(s.player.look&&!trip?.run&&inStreet(me,trip)&&!here)out+=`<button ${trip?'data-action="outside"':'data-site="'+s.player.site+'"'} ${trip?track(playerTrack):''} class="pin walker ${trip?'traveling':''}" style="${pos(me,'player')}">${walker({...s.player,id:"player"},E.presence.locate(s))}<b>我${trip?.stroll?'':trip?' · 步行中':s.player.busy?.kind==='sketch'?' · 写生中':''}</b></button>`
    // The overview hides cutaways. Keep both destinations usable even if
    // the player and the resident in focus are in different shops.
    const inside=a&&!a.travel&&E.presence.known(s,selected)&&cut(target.id,selected)
    const together=here&&inside&&target.id===me.id
    if(here&&C.area(me)===area){
      const button=C.sites[me.id].kind==='home'?'data-room="'+s.player.room+'"':'data-site="'+me.id+'"'
      out+='<button class="beyondGlass" '+button+' style="'+pos(me)+'">我'+(together?' · '+s.roster[selected].name:'')+'</button>'
    }
    if(inside&&!together&&C.area(target)===area)
      out+='<button class="beyondGlass" data-person="'+selected+'" style="'+pos(target)+'">'+s.roster[selected].name+'</button>'
    $('pins').innerHTML=route+out
    glass=BayStorefront.mount(s,selected,area,rain,$('streetShops'),$('terrain'))
    const art=Array.from($('pins').querySelectorAll('[data-figure]'),el=>({
      el,x:parseFloat(el.style.left),y:parseFloat(el.style.top),moves:el.hasAttribute('data-route')
    }))
    // Only a stationary figure can be left unbuilt. Passing pedestrians
    // have to receive turning poses even on the far side of the viewport.
    showFigures=(x,y,w,h)=>{
      for(const p of art){
        const {el}=p,show=p.moves||p.x>x-102&&p.x<x+w+102&&p.y>y-55&&p.y<y+h+129
        if(p.shown===show)continue
        p.shown=show
        el.classList.toggle('offStage',!show)
        if(show&&!p.drawn){
          p.drawn=true
          el.insertAdjacentHTML('afterbegin',figures[+el.dataset.figure]())
        }
      }
    }
    camera()
    display.mount($('transitMap'),area,now,rain,s.groceries&&{...bus.snapshot(s.groceries),outfits:E.groceries.styles(s.groceries,E.weather(s))},s.player)
    BayMotion.follow($('pins'),tracks.map(fn=>()=>C.project(fn(),area)))
  }
  let lastW=0,lastH=0
  BayScenery.ready?.then(()=>{
    const base=$('paintedTown')
    if(!sceneState||!base)return
    BayScenery.paint(base,sceneState.now%1440,E.weather(sceneState)==='雨',area)
    BayScenery.reveal()
    camera()
  })
  if(root.ResizeObserver)new ResizeObserver(()=>{
    const {w,h}=layout()
    if(framed&&w&&h){
      compose(framed)
      camera()
    }else if(lastW&&z){
      const next=overview?layout().min:Math.max(layout().min,z)
      x=w/2-(lastW/2-x)*next/z
      y=h/2-(lastH/2-y)*next/z
      z=next
      camera()
    }
    lastW=w;lastH=h
  }).observe($('map'))
  root.BayView={sprite,citizen,walker,focus,control,render,area:()=>area,preview,watchBus,unwatch}
})(globalThis)
