// 街区平面与门牌目录共用同一坐标。只在缩放、平移时改变相机。
(function(root){
  'use strict'
  const C=BayCity,E=BayWorld, $=id=>document.getElementById(id)
  const gold='#ffdd93', white='#fffcdf', ink='#203e49'
  const count=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const rect=(x,y,w,h,fill,r=0,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`
  const circle=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
  const path=(d,c,extra='')=>`<path d="${d}" fill="${c}" ${extra}/>`
  const group=(x,y,body,more='')=>`<g transform="translate(${x} ${y})" ${more}>${body}</g>`
  const label=(x,y,t,size=17,c=white)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="650" fill="${c}">${t}</text>`
  const svg=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${body}</svg>`
  const palette=[['#c7714a','#ffdc99','#b5805b'],['#427687','#e4e2c1','#96ada9'],['#478271','#f6d7a6','#b09276'],['#92525b','#f1b49a','#ba766a'],['#59749a','#d2e6e7','#7697ae']]
  function tree(x,y,i){
    const c=[['#39735d','#70aa6f','#a8ce7e'],['#427457','#78a955','#c9d875'],['#4b6964','#619785','#8cc4a1']][i%3]
    return group(x,y,rect(-5,-22,10,23,'#845940',3)+circle(3,-32,24,c[0])+circle(-6,-40,21,c[1])+circle(3,-52,14,c[1])+circle(-10,-52,8,c[2]))
  }
  function house(b,i) {
    const tower=b.id==='boli88',light=b.id==='dengshou2',clock=b.id==='zhonglou1'
    const shop=b.kind==='shop', tall=b.id==='tushu1'||tower
    const [roof,wall,shade]=palette[i%palette.length]
    const h=tower?208:tall?156:b.kind==='home'?116:shop?86:100
    let content=rect(-55,-12,122,22,'#1c464c3d',9)
    if(light||clock){
      content+=rect(-32,-166,64,163,light?'#f9edca':'#d79464',4)+rect(20,-166,12,163,'#60424e47')
      if(light)content+=rect(-32,-113,64,32,'#ca5840')+rect(-32,-51,64,28,'#ca5840')+
        rect(-45,-189,90,27,'#245663',4)+rect(-33,-184,66,17,gold)+circle(0,-176,12,white)
      else content+=circle(0,-130,25,ink)+circle(0,-130,21,white)+path('M-12 -134 L0 -130 L0 -147','none','stroke="#744f52" stroke-width="4"')
      content+=path('M-48 -164 L0 -224 L48 -164Z',roof)+rect(-13,-34,26,34,ink,8)
    } else if(b.place==='pier'||b.place==='track') {
      content+=b.place==='track'?rect(-44,-100,88,95,'#b86749',37)+rect(-35,-91,70,77,'#e2bc8f',30)+rect(-28,-84,56,63,'#80ab76',25):
        rect(-44,-94,89,93,'#6bb9be',5)+count(7,n=>rect(-28,-81+n*11,52,9,'#d6a77a',2))+rect(-36,-85,8,84,'#8b644c',2)
    } else {
      content+=path(`M41 0 l13 -14 v-${h} l-13 14Z`,shade)+rect(-46,-h,87,h,wall,2)
      const floors=Math.floor((h-32)/29)
      content+=count(floors,k=>count(3,n=>{
        const x=-38+n*27,y=-h+10+28*k
        return rect(x,y,18,20,shade,2)+rect(x+2,y+2,14,14,(k+n+i)%3===1?'#468098':'var(--glass)',1)+rect(x+8,y,2,16,shade)+rect(x-2,y+17,22,3,white)
      }))
      if(tall)content+=path(`M-48 -${h} l14 -16 h93 l-14 16Z`,'#b9c7b0')+rect(-48,-h,94,6,roof)+rect(-16,-h-24,33,15,shade)
      else content+=rect(-30,-h-36,12,23,shade)+path(`M-55 -${h-4} l27 -35 h65 l19 35Z`,roof)+
        count(6,n=>path(`M${-25+n*11} -${h+28} l${-16+n*5} 31`,'none','stroke="#ffedd5" stroke-opacity=".24" stroke-width="3"'))+rect(-55,-h+2,111,6,shade,2)
      content+=rect(-11,-34,20,34,ink,3)+rect(-7,-30,12,18,'var(--glass)',1)+circle(4,-8,2,white)
      if(shop)content+=rect(-39,-33,23,29,'var(--glass)',2)+rect(16,-33,19,29,'var(--glass)',2)+
        count(8,k=>rect(-48+11*k,-43,12,15,k%2?white:roof,4))
      else content+=rect(-42,-18,19,17,'#ab644e',3)+circle(-32,-20,12,'#619964')+circle(-35,-24,6,'#a4c571')
    }
    if(shop)content+=rect(28,-31,19,7,'#624c3a',1)+rect(34,-24,5,20,'#80624d')+circle(37,-26,7,gold)
    const tag=b.place==='plaza'?'钟楼广场':b.title
    const size=tag.length>5?14:16,tw=Math.max(68,tag.length*size+12)
    content+=group(0,-(light||clock?68:shop?65:48),rect(-tw/2,-15,tw,25,'#203e49ed',5)+label(0,3,tag,size))
    content+=rect(-28,4,56,23,'#fff5d8',5)+label(0,21,b.number+'号',15,ink)
    return group(b.x,b.y,content,`class="front" data-site="${b.id}" role="button" tabindex="0" aria-label="${b.address} ${b.title}"`)
  }
  function landscape(){
    const {width:w,height:h,left,span}=C
    let g=rect(0,0,w,h,'#63adba')+count(280,i=>rect(i*117%w,i*43%h,12+i%18,3,'#d8faff66',2))+
      rect(16,29,w-32,1198,'#efd6a1',88)+rect(26,38,w-52,1171,'#a6c784',76)
    for(let i=0;i<4;i++){
      const x=left+i*span
      g+=rect(x-38,105,76,1054,'#e3d9b9',25)+rect(x-25,116,50,1029,'#738285',17)
      for(let j=0;j<3;j++)g+=group(x,196+385*j,`<g transform="rotate(-90)">${label(0,6,C.lanes[i],17)}</g>`)
    }
    for(const [i,r] of C.streets.entries()){
      const x=r.x,y=r.y
      g+=rect(x+43,y-264,span-86,235,i%2?'#e0d6b6':'#e5dcbf',20)+rect(x+50,y-254,span-100,142,'#93bc7e',16)
      g+=rect(x-25,y-33,span+50,66,'#748188')+rect(x+27,y-3,span-54,5,'#e9d18b',2,'stroke-dasharray="8"')+
        count(12,n=>rect(x+44+n*54,y-2,20,3,'#748188'))
      for (const s of [x+35,x+span-54])g+=count(7,k=>rect(s,y-28+k*9,18,5,'#eee6cb',1))
      g+=rect(x+span/2-75,y-16,150,32,'#47616a',12)+label(x+span/2,y+7,r.name,21)
      g+=count(18,k=>tree(x+72+k*33,y-155-(k*43+i*17)%54,i+k))
      g+=count(5,k=>tree(x+84+k*132,y+94+(i*37+k*9)%29,i+k))
      g+=count(24,k=>circle(x+75+(k*63+i*17)%550,y+54+(k*27)%36,2+k%4,k%3?'#ffe7a3':'#f2947a'))
      g+=group(x+200,y+61,rect(0,0,60,26,['#e79764','#d5dcca','#6698b1'][i%3],8)+rect(10,3,39,20,ink,5)+rect(17,3,23,20,'#c8cccc'))
      for(const [k,ref] of r.sites.entries()) g+=house(C.sites[ref],i*7+k)
      for(const lx of [x+74,x+span-70])g+=rect(lx-2,y-88,5,49,ink,2)+circle(lx,y-87,9,gold)+circle(lx,y-87,27,'var(--glow)')
    }
    g+=count(9,i=>group(120+i*247,1277+(i%3)*26,path('M-34 0H33L20 14H-24Z','#faf4d9')+path('M-4 -53L-4 -5H-29Z',i%2?'#d97158':white)+path('M0 -38V-5H24Z',white)))
    return svg(w,h,g)
  }
  function walker(p){
    if(p.look)return '<span class="clerk">'+BayFaces.draw(p)+'</span>'
    const jacket=['#d96140','#338778','#5365aa','#a45584'][p.coat]
    return `<span class="clerk">${svg(46,66,
      rect(10,46,9,19,ink,3)+rect(27,46,9,19,ink,3)+rect(2,28,42,24,jacket,6)+
      rect(10,27,26,26,jacket,3)+path('M9 28L32 49','none','stroke="#704332" stroke-width="4"')+
      rect(24,40,16,13,'#efb261',3)+rect(7,4,32,27,'#ffcc98',8)+rect(4,3,38,11,'#4e3631',5)+
      rect(9,0,28,10,gold,5)+rect(9,7,36,6,gold,2)+circle(17,20,2,ink)+circle(30,20,2,ink))}</span>`
  }
  function citizen(n){
    const coat=['#de794d','#478895','#c47789','#49785f','#717ea6'][Number(n.id.slice(3))%5]
    return `<span class="clerk">${svg(46,66,rect(10,44,9,21,ink,3)+rect(27,44,9,21,ink,3)+rect(5,27,36,28,coat,8)+rect(15,32,16,21,white,2)+rect(7,4,32,28,'#f7c29a',9)+rect(5,0,36,13,ink,5)+rect(3,4,39,8,coat,4)+circle(16,20,2.2,ink)+circle(30,20,2.2,ink))}</span>`
  }
  function sprite(p,mode,left=false){
    if(p.picture)return '<span class="body-sprite"><img alt="" src="'+p.picture+'"></span>'
    const name=p.model||p.id
    const pose=mode==='sleep'?'_sleep':mode==='eat'?'_eat':''
    const img=mode==='walk'&&name!=='doubao'?`<span class="walking" style="background-image:url('${name}_px_walk.png')"></span>`:
      `<img alt="" src="${name}_px${pose}.png">`
    return `<span class="body-sprite" style="filter:hue-rotate(${p.tint||0}deg);transform:scaleX(${left?-1:1})">${img}</span>`
  }
  let z=0,x=0,y=0,lastId=null,dragged=false,pan=null
  const view=$('viewport'),town=$('town')
  $('terrain').innerHTML=landscape()
  function camera(){
    const w=view.clientWidth,h=view.clientHeight
    z=Math.min(1.7,Math.max(Math.min(w/C.width,h/C.height),z))
    x=w>z*C.width?(w-z*C.width)/2:Math.max(w-z*C.width,Math.min(0,x))
    y=h>z*C.height?(h-z*C.height)/2:Math.max(h-z*C.height,Math.min(0,y))
    town.style.transform=`translate(${x}px,${y}px) scale(${z})`
    view.classList.toggle('far',z<.43)
  }
  function focus(pt,zoom=false){
    if(!z || zoom)z=Math.max(.66,view.clientWidth/1040)
    x=view.clientWidth/2-pt.x*z;y=view.clientHeight*.54-pt.y*z
    camera()
  }
  function zoom(by,mx=view.clientWidth/2,my=view.clientHeight/2){
    const next=Math.min(1.7,Math.max(Math.min(view.clientWidth/C.width,view.clientHeight/C.height),z*by))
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
      const dx=standing?[-32,32,-56,56,0][n%5]:0
      return `left:${pt.x+dx}px;top:${pt.y+(standing?43+Math.floor(n/5)*47:0)}px`
    }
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
    if(s.player.look)out+=`<button ${trip?'data-action="outside"':'data-site="'+s.player.site+'"'} class="pin walker ${trip?'traveling':''}" style="${pos(me,!trip)}">${walker(s.player)}<b>我${trip?' · 步行中':s.player.busy?.kind==='sketch'?' · 写生中':''}</b></button>`
    $('pins').innerHTML=route+out
    camera()
  }
  root.BayView={sprite,citizen,walker,focus,control,render}
})(globalThis)
