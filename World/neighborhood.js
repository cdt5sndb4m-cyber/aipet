// 街区平面与门牌目录共用同一坐标。只在缩放、平移时改变相机。
(function(root){
  'use strict'
  const C=BayCity,E=BayWorld, $=id=>document.getElementById(id)
  const svg=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${body}</svg>`
  function walker(p){
    return '<span class="clerk">'+BayFaces.draw(p.look?p:{...p,look:BayFaces.defaults})+'</span>'
  }
  function citizen(n){
    const i=Number(n.id.slice(3))
    return walker({coat:i%4,look:{...BayFaces.defaults,shape:i%3,hair:(i+1)%4,skin:i%4,color:i*5%6,extra:i%4,eye:(i+1)%3}})
  }
  const frameWidths={claude:136,gemini:172,glm:176,gpt:148,grok:196,kimi:180,qwen:176,shen:184}
  function sprite(p,mode,left=false){
    if(p.picture)return '<span class="body-sprite"><img alt="" src="'+p.picture+'"></span>'
    const name=p.model||p.id
    const pose=mode==='sleep'?'_sleep':mode==='eat'?'_eat':''
    const img=mode==='walk'&&frameWidths[name]?`<span class="walking" style="--frame:${Math.round(frameWidths[name]*65/224)}px;background-image:url('${name}_px_walk.png')"></span>`:
      `<img alt="" src="${name}_px${pose}.png">`
    return `<span class="body-sprite" style="filter:hue-rotate(${p.tint||0}deg);transform:scaleX(${left?-1:1})">${img}</span>`
  }
  let z=0,x=0,y=0,lastId=null,dragged=false,pan=null
  const view=$('viewport'),town=$('town')
  $('terrain').innerHTML='<canvas id="paintedTown"></canvas>'+BayScenery.water()+BayScenery.signs()
  const visible=()=>$('map').clientWidth
  let overview=false
  function layout(){
    const w=visible(),h=view.clientHeight
    return {w,h,min:Math.min(w/C.width,h/C.height)}
  }
  function camera(){
    const {w,h,min}=layout()
    z=overview?min:Math.min(1.88,Math.max(min,z))
    x=w>=z*C.width?(w-z*C.width)/2:Math.max(w-z*C.width,Math.min(0,x))
    y=h>=z*C.height?(h-z*C.height)/2:Math.max(h-z*C.height,Math.min(0,y))
    town.style.transform=`translate(${x}px,${y}px) scale(${z})`
    view.classList.toggle('far',z<.43)
  }
  function focus(pt,zoom=false){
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
    zoom(e.deltaY<0?1.18:1/1.18,e.clientX-b.left,e.clientY-b.top)
  }
  view.onpointerdown=e=>{pan=[e.clientX,e.clientY,x,y];dragged=false}
  view.onpointermove=e=>{
    if(!pan)return
    const dx=e.clientX-pan[0],dy=e.clientY-pan[1]
    if(!dragged && Math.hypot(dx,dy)<5)return
    dragged=true;view.setPointerCapture(e.pointerId)
    x=pan[2]+dx;y=pan[3]+dy;camera()
  }
  view.onpointerup=view.onpointercancel=()=>{pan=null}
  view.addEventListener('click',e=>{if(dragged){e.stopPropagation();dragged=false}},true)
  view.onkeydown=e=>{if(e.key==='Enter' && e.target.dataset.site)e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  function control(cmd,s,id){
    if(cmd==='focus')focus(E.presence.locate(s,id||'player').point,true)
    else if(cmd==='all')zoom(0)
    else zoom(cmd==='plus'?1.4:1/1.4)
  }
  function render(s,selected){
    const a=s.actors[selected],rain=E.weather(s)==='雨'
    const me=E.presence.locate(s).point,trip=s.player.trip
    const target=a?C.position(s,a):me
    BayScenery.paint($('paintedTown'),s.now%1440,rain)
    BayScenery.clock($('terrain'),s.now%1440)
    if(!z||lastId!==selected)focus(target,true)
    else if(trip||a?.travel)focus(trip?me:target)
    lastId=selected
    let out='',coords={},route=''
    if(trip||a?.travel){
      const path=trip?C.route(trip.from,trip.to):C.trip(s,a,a.place,a.travel.dest)
      route=svg(C.width,C.height,`<polyline points="${path.points.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="#ffe78a" stroke-width="8" stroke-linecap="round" stroke-dasharray="11 11"/>`)
    }
    const pos=(pt,standing)=>{
      const n=coords[pt.id]||0
      if(standing)coords[pt.id]=n+1
      const dx=standing?[0,-42,42,-23,23][n%5]:0
      return `left:${pt.x+dx}px;top:${pt.y+(standing?64+Math.floor(n/3)*38:0)}px`
    }
    if(s.player.look&&!trip)coords[me.id]=1
    for(const id of [selected,...s.ids.filter(id=>id!==selected)].filter(Boolean)){
      const actor=s.actors[id],p=s.roster[id],pt=C.position(s,actor)
      const known=E.presence.known(s,id)
      if(!known&&actor.place==='home'&&!actor.travel)continue
      const link=known?'data-person="'+id+'"':actor.travel?'data-action="outside"':'data-site="'+C.venues[actor.place]+'"'
      out+=`<button class="pin resident" ${link} style="${pos(pt,!actor.travel)}" aria-pressed="${id===selected}">${sprite(p,actor.mode,pt.left)}<b>${known?p.name:'路人'}</b></button>`
    }
    for(const n of C.staff){
      const st=C.status(n,s.now,rain)
      if(st.mode==='home')continue
      const pt=st.point||C.sites[st.site]
      out+=`<button class="pin worker" data-npc="${n.id}" style="${pos(pt,!st.point)}">${citizen(n)}<b>${n.name}</b></button>`
    }
    if(!trip)coords[me.id]=0
    if(s.player.look)out+=`<button ${trip?'data-action="outside"':'data-site="'+s.player.site+'"'} class="pin walker ${trip?'traveling':''}" style="${pos(me,!trip)}">${walker(s.player)}<b>我${trip?' · 步行中':s.player.busy?.kind==='sketch'?' · 写生中':''}</b></button>`
    $('pins').innerHTML=route+out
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
  root.BayView={sprite,citizen,walker,focus,control,render}
})(globalThis)
