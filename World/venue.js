// 室内坐标与 room-art 的 480 × 256 场景对齐。位置来自世界分配的工位和餐椅。
(function(root){
  'use strict'
  const F=typeof module==='object'?require('./fixtures'):BayFixtures
  const cook=typeof module==='object'?require('./cookware'):root.BayCookware
  const books=typeof module==='object'?require('./bookshop'):root.BayBookshop
  const arcade=typeof module==='object'?require('./arcade'):root.BayArcade
  const outings=typeof module==='object'?require('./outing-motion'):root.BayOutingMotion
  const marks={pierGoods:[370,210],accounts:[370,204],ink:[364,210],mail:[110,210],bench:[54,133],rail:[117,210],lantern:[342,210],stall0:[126,209],stall1:[241,209],stall2:[356,209],till:[212,149],dock:[111,141],brew:[94,147],stove:[94,147],kettle:[185,147],
    coffee:[152,146],pastry:[279,130],pierTruck:[424,212],shelf:[332,142],entry:[240,231],seat0:[62,222],seat1:[151,222],seat2:[329,222],seat3:[418,222],
    tray0:[98,214],tray1:[115,214],tray2:[365,214],tray3:[382,214]}
  // 以脚底为锚点。柜台背面是操作区，椅背到柜台之间留过道，桌脚挡住前方。
  function floor(shop,seated,second,sideCounter=true){
    const blocks=[]
    if(shop||seated)blocks.push([23,151,250,167])
    if(shop&&sideCounter)blocks.push([293,151,458,167])
    if(seated)for(const x of second?[106,373]:[106]){
      blocks.push([x-91,223,x+91,240])
      for(const dx of [-44,45])blocks.push([x+dx-31,184,x+dx+31,224])
    }
    return blocks
  }
  // 线段在矩形内部有非零长度的交集才算撞上。允许沿已预留人物宽度的边界走。
  function clear(a,b,blocks){
    return !blocks.some(rect=>{
      let low=0,high=1
      for(let axis=0;axis<2;axis++){
        const d=b[axis]-a[axis],lo=rect[axis]-a[axis],hi=rect[axis+2]-a[axis]
        if(!d){if(lo>=0||hi<=0)return false;continue}
        low=Math.max(low,Math.min(lo/d,hi/d))
        high=Math.min(high,Math.max(lo/d,hi/d))
      }
      return high>low
    })
  }
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  function path(from,to,blocks,pointsByName=marks){
    // 从椅背一侧拉开指定座椅，最后一段才入座。其余椅子始终是障碍物。
    const start=pointsByName[from],end=pointsByName[to],chair=to.startsWith('seat')
    const goal=chair?[end[0],181]:end
    const points=[start,goal,...blocks.flatMap(([x,y,r,b])=>[[x,y],[r,y],[r,b],[x,b]])]
    const best=points.map(()=>Infinity),prev=[],seen=new Set()
    best[0]=0
    while(true){
      let k=-1
      for(let i=0;i<points.length;i++)if(!seen.has(i)&&best[i]<(best[k]??Infinity))k=i
      if(k<0)return []
      if(k===1)break
      seen.add(k)
      for(let j=0;j<points.length;j++){
        if(seen.has(j))continue
        const d=best[k]+distance(points[k],points[j])
        if(d<best[j]&&clear(points[k],points[j],blocks)){best[j]=d;prev[j]=k}
      }
    }
    const line=chair?[end]:[]
    for(let k=1;k!=null;k=prev[k])line.unshift(points[k])
    return line
  }
  const box=(x,y,w,h,c,r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
  const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`
  const svg=(name,body)=>`<svg class="furniture ${name}" viewBox="0 0 480 256" aria-hidden="true">${body}</svg>`
  const wood='#70393a',cream='#ffeac0',slate='#35626b'
  function equipment(kind,cooking,theme,tea,bench){
    // The serving edge is at y=121. Let each active cook bring their own
    // pan so an idle stove never shows through a moving one.
    let art=arcade.bar(theme)
    if(kind==='stove'||kind==='brew'){
      if(!cooking&&tea){
        const kettle=typeof module==='object'?require('./tea-acting'):root.BayTeaActing
        if(tea!=='away')art+=kettle.counter(tea==='shown')
      }else if(!cooking&&cook)art+='<g transform="translate(94 147) scale(.84) translate(-50 -122) translate(50 39) scale(.64 .82) translate(-50 -64)">'+
        cook.idle(kind)+'</g>'
      if(theme==='coffee'&&!bench)art+=arcade.prop('espresso',31,63,43,44)
    }else{
      art+=arcade.prop('register',44,73,36,36)
      if(theme==='market')art+=arcade.prop('bag',151,81,25,28)
      if(theme==='tailor')art+=arcade.prop('tote',111,72,32,38)
      if(theme==='print')art+=arcade.prop('books',110,82,37,27)
      if(theme==='surf')art+=arcade.prop('board',130,67,36,44)
      if(theme==='workshop')art+=arcade.prop('parcel',132,90,25,19)
    }
    return `<g data-fixture="${kind}">${art}</g>`
  }
  // 只有固定坐标表内的工位可进入 DOM。来宾和未分配工位的人保持可横向浏览。
  // Match the room's facing even when the visitor opens a separate card.
  function facing(state,x=marks[state.spot]?.[0]){
    const {spot,from}=state
    if(typeof spot!=='string'||!Object.hasOwn(marks,spot)||spot==='entry')return state.left
    if(typeof from==='string'&&Object.hasOwn(marks,from))return marks[from][0]>x
    if(spot.startsWith('stall')&&state.partner)return state.left
    return ['seat1','seat3','tray0','tray2','kettle'].includes(spot)
  }
  function portrait(person,state,minute){
    const motion=typeof module==='object'?require('./motion'):root.BayMotion
    return motion.draw(person,{...state,minute,left:facing(state)},true)
  }
  function render(b,t,rain,stock,cast,ms,local=true,dirty=[],rack=null,shipment=null,desk=null,leftovers={},feature=null,roomKey=null){
    const theme=arcade.kind(b.id)
    const produce=b.bazaar||b.orchard
    const furnishing=arcade.furnishing(b)
    const bookshop=b.id==='chaoxi11'&&!!books
    const home=b.kind==='home'||b.kind==='neighbor',shop=b.kind==='shop'||b.bazaar||b.orchard
    const cooking=home&&cast.some(({state})=>[state.spot,state.from].some(spot=>
      spot==='stove'||spot==='kettle'||spot==='seat0'||spot==='seat1'))
    const seated=F.food.includes(b.id)||cooking
    const kitchen=home?'stove':F.takes(b.id)
    const age=Number.isFinite(ms)?Math.floor(ms%60000):0
    // In the tailor's the wardrobe is against the wall, with bare floor
    // in front of it. Use one foot point for walking in, standing and leaving.
    const rail=furnishing==='tailor'
    const positions=rail?{...marks,shelf:[332,162]}:marks
    const blocks=floor(shop,seated,F.tables(b.id)>1,!rail)
    let back='',front='',actors='',visitors='',css=''
    const exchange=b.id==='chaoxi21'&&shipment?.phase==='load'&&cast.some(p=>p.state.id==='supply3')
    const sender=exchange&&cast.some(p=>p.state.spot==='pierGoods')
    if(b.id==='chaoxi21'&&root.bayCoast?.prop){
      const prop=root.bayCoast.prop
      const fresh=shipment?.stock>0,packed=shipment?.pending>0
      const slots=exchange&&root.BayMotion?.loadingSlots(shipment)
      if(slots?.length){
        // With the truck at the berth, roll the sealed package between
        // two pairs of hands. Rollers and both grips meet at y=156.
        front+='<g data-fixture="rollers">'+oval(380,210,91,7,'#432a4144')+
          '<image x="288" y="136" width="184" height="84" preserveAspectRatio="none" href="scene-rollers.png"/>'
        const key='pier-pass-'+slots.length+(sender?'-crew':'-solo')
        const passed=root.BayMotion.cargoAge(shipment,age)
        const frames=root.BayMotion.cargoWindow(slots,sender?4:0,5,'opacity:1','opacity:0')
        const slide=slots.map(i=>((i*4+4)/1.2)+'%{transform:translateX(0)}'+
          ((i*4+5)/1.2)+'%{transform:translateX(88px)}'+((i*4+5.3)/1.2)+'%{transform:translateX(0)}').join('')
        css+='@keyframes '+key+'{'+frames+'}@keyframes '+key+'-roll{'+slide+'}'
        front+='<g data-freight="packed" class="pier-pass" style="--activity:'+key+';--roll:'+key+'-roll;--beat:-'+passed+'ms"><g>'+
          oval(336,156,15,1.3,'#291f3aaa')+prop('packed',336,156,26)+'</g></g>'
        if(fresh)front+='<g data-freight="fresh">'+oval(445,241,27,4,'#3c26375c')+prop('fresh',445,242,51)+'</g>'
      }else{
        front+='<g data-fixture="cart">'+oval(429,221,38,4,'#3c26375c')+prop('cart',430,221,78)
        if(packed)front+='<g data-freight="packed">'+prop('packed',425,199,53)+'</g>'
        if(fresh)front+='<g data-freight="fresh">'+(packed?oval(428,241,29,4,'#3c26375c')+prop('fresh',428,242,57):
          prop('fresh',425,199,53))+'</g>'
      }
      front+='</g>'
    }
    if(local&&(b.id==='zhonglou1'||b.id==='tushu1')){
      const mail=b.id==='zhonglou1',x=marks[mail?'mail':'ink'][0]
      const cards=typeof module==='object'?require('./postcards.js'):root.BayCards
      front+=cards.furniture(mail,x,desk,age)
    }
    if(bookshop)back=books.stand(stock)
    else if(shop||seated){
      const active=cast.some(({state:p})=>p.spot===kitchen&&(p.task==='cook'||p.task==='pour'))
      const bench=cast.some(({state:p})=>p.spot==='bench'||p.from==='bench')
      if(!seated&&!produce){
        back+=arcade.dressing(furnishing)
        front+=arcade.plant(furnishing)
      }
      back+=produce?arcade.bar(furnishing):equipment(kitchen,active,furnishing,feature?.tea,bench)
      if(shop&&!produce)back+=arcade.cabinet(furnishing,stock)
    }
    const testing=b.id==='boli92'&&cast.some(c=>c.state.spot==='pastry')
    if(testing)back+=arcade.ledge()
    if(seated){
      for(let i=0;i<F.tables(b.id)*2;i++){
        const x=marks['seat'+i][0]
        back+=arcade.seat(theme,x,i)
      }
      for(const x of F.tables(b.id)>1?[106,373]:[106]){
        back+=arcade.top(theme,x)
        front+=arcade.table(theme,x)
      }
      for(let i=0;i<F.tables(b.id)*2;i++){
        const x=marks['seat'+i][0]
        const chatting=home&&cast.find(p=>p.state.spot==='seat'+i&&p.state.task==='chat')
        const tea=home&&cast.find(({state:p})=>p.teaSet)
        if(tea){
          if(cast.some(({state:p})=>p.spot==='seat'+i&&p.teaSet))continue
          const n=i?x-21:x+21
          front+='<g transform="translate('+n+' 190) scale(.54 .69) translate(-90 -88)">'+cook.tableCup()+cook.setting({tool:tea.state.setting})+'</g>'
        }else if(chatting&&chatting.state.mode!=='meal'){
          front+=oval(x,201,13,3,'#78362969')+arcade.prop('cup',x-12,182,24,19)
        }else if(chatting){
          front+='<g data-dish="'+i+'">'+oval(x,202,21,5,'#6e3428')+oval(x,199,19,5,cream)+
            box(x-14,189,28,11,'#22807c',5)+oval(x,189,15,5,cream)+oval(x,189,12,3,'#d4823a')+
            oval(x-5,187,5,3,'#74a745')+oval(x+4,186,5,3,'#ffcf59')+'</g>'
        }
        if(dirty.includes(i)){
          const food=typeof module==='object'?require('./meals'):root.BayMeals
          const rest=leftovers?.[i],item=food?.ticket(rest?.dish,rest?.portions,rest?.taste,rest?.breadTime)
          if(rest===null||item){
            front+='<g data-dirty="'+i+'">'+(item?'<g transform="translate('+(x-50)+' 102)">'+food.plate(item)+'</g>':'')+
              oval(x+21,200,2,2,wood)+oval(x+25,204,2,1,wood)+'</g>'
            continue
          }
          front+=`<g data-dirty="${i}">`+oval(x,202,21,4,'#673a36')+
            oval(x,199,18,4,cream)+box(x-12,190,24,10,slate,5)+oval(x,190,13,4,cream)+
            oval(x,190,10,2,'#b59675')+oval(x+21,200,2,2,wood)+oval(x+25,204,2,1,wood)+'</g>'
        }
      }
    }
    const company=outings?.room(cast,age)
    if(company)visitors+=company.html
    for(const guest of cast){
      if(company?.members.has(guest))continue
      const {state:base,link,art,name}=guest
      const state=exchange&&base.id==='supply3'?{...base,spot:'pierTruck',shipment}:base
      const {spot,from}=state
      const tag=link?'button':'div'
      const placed=typeof spot==='string'&&Object.hasOwn(marks,spot)&&spot!=='entry'
      const draw=(props,p)=>`<${tag} ${link||''} ${props}>${art(p)}<b>${name}</b></${tag}>`
      if(!placed){
        visitors+=draw('',{...state,indoors:true})
        continue
      }
      const [x,y]=exchange&&spot==='pierGoods'?[336,210]:positions[spot],walking=typeof from==='string'&&Object.hasOwn(marks,from)
      const chair=spot.startsWith('seat')||spot.startsWith('stall')
      const left=facing(state,x)
      let style=`--x:${x/4.8}%;--y:${y/2.56}%;--age:-${age}ms`
      if(b.id==='chaoxi21'&&spot==='rail'&&state.task==='scope'&&root.createBayShifts){
        const {level}=root.createBayShifts.gauge(Math.floor(ms/60000)+480,rain)
        // The painted eye is at (122,111). Correct for the nonuniform
        // projection of handheld tools on to the character's chest.
        const sight=Math.atan2((154-8*level-111)*.64,45*.82)
        style+=';--sight:'+sight+'rad'
      }
      let course
      if(walking){
        const line=path(from,spot,blocks,positions)
        const length=[0]
        for(let i=1;i<line.length;i++)length.push(length[i-1]+distance(line[i-1],line[i]))
        if(length.at(-1)>0){
          course={line,length}
          const key=`bay-route-${rail?'rack':shop?1:0}-${seated?F.tables(b.id):0}-${from}-${spot}`
          style+=';--route:'+key
          // Project the back edge of the worktop into the walking actor.
          // The parcel stays above it. At the bend the clipping rectangle
          // leaves through the side of the body, never through the face.
          if((kitchen==='stove'||kitchen==='brew')&&
             (state.basket||state.teaTray||state.task==='serveDish'||state.task==='carry')){
            const scale=chair ? .8448 : .696
            style+=';--pass:'+key+'-pass'
            css+='@keyframes '+key+'-pass{'+line.map(([x,y],i)=>{
              const delta=left?x-241:31-x
              const edge=50+delta/scale,end=edge+210/scale
              const top=122+(87+arcade.rim(furnishing)-y)/scale,base=y>=167?top:122+(153-y)/scale
              const rect=[[edge,top],[end,top],[end,base],[edge,base],[edge,top]]
                .map(p=>p.map(c=>c.toFixed(2)+'px').join(' ')).join(',')
              // At the chair, feet pass behind the table before sitting.
              const limit=chair?Math.min(190,122+(177-y)/scale):190
              return length[i]/length.at(-1)*100+'%{clip-path:polygon(evenodd,-100px -180px,200px -180px,200px '+
                limit+'px,-100px '+limit+'px,-100px -180px,'+rect+') view-box}'
            }).join('')+'}'
          }
          css+='@keyframes '+key+'{'+line.map(([x,y],i)=>
            `${length[i]/length.at(-1)*100}%{left:${x/4.8}%;top:${y/2.56}%;z-index:${y<=151?1:3}}`).join('')+'}'
        }
      }
      const working=!walking&&['stove','brew','kettle'].includes(spot)
      const serving=spot.startsWith('tray')||walking&&from.startsWith('tray')
      const plane=!walking&&!bookshop&&(shop||seated)?arcade.workSurface(furnishing,spot,y):null
      const seatCut=seated&&spot.startsWith('seat')?arcade.tableCut(y):null
      if(plane)style+=';width:'+plane.width+'%'
      actors+=draw(`class="tenant ${chair?'diner':'staffer'} ${walking?'crossing':''} ${serving?'server':''}${working?' working':''}" data-spot="${spot}" style="${style}"`,{...state,site:b.id,minute:t,left,indoors:true,worktop:!!plane,workEdge:plane?.cut,seatCut,course,subminute:age})
    }
    if(bookshop&&(t<600||t>=1200)){
      return books.outside(t,rain,stock,feature)+'<div class="present">'+visitors+'</div>'
    }
    const inset=testing?svg('pastryDesk',arcade.pastry()):''
    const counter=bookshop?svg('worktop',books.counter(t,feature?.sample,cast.some(c=>c.state.mode==='folio'))):
      shop||seated?svg('worktop',arcade.rail(furnishing,shop)):''
    const room=bookshop?books.room(t,rain,stock,feature):theme?arcade.wall(theme,t,rain):BayRoomArt(b,t,rain,stock,local,ms,rack,{roomKey,cooking,live:true})
    return (css?'<style>'+css+'</style>':'')+room+svg('behind',back)+actors+inset+counter+svg('infront',front)+(company?.banner||'')+
      `<div class="present ${cooking?'living':home?'lounge':seated?'aisle':''}">${visitors}</div>`
  }
  const api={render,marks,floor,path,clear,portrait}
  if(typeof module==='object')module.exports=api
  else root.BayVenue=api
})(globalThis)
