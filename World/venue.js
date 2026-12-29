// 室内坐标与 room-art 的 480 × 256 场景对齐。位置来自世界分配的工位和餐椅。
(function(root){
  'use strict'
  const F=typeof module==='object'?require('./fixtures'):BayFixtures
  const marks={pierGoods:[370,210],accounts:[370,204],ink:[364,210],mail:[110,210],bench:[54,133],rail:[117,210],lantern:[342,210],stall0:[126,209],stall1:[241,209],stall2:[356,209],till:[212,149],dock:[111,141],brew:[127,141],stove:[116,133],
    pierTruck:[424,212],shelf:[332,142],entry:[240,231],seat0:[62,222],seat1:[151,222],seat2:[329,222],seat3:[418,222],
    tray0:[98,214],tray1:[115,214],tray2:[365,214],tray3:[382,214]}
  // 以脚底为锚点。柜台背面是操作区，椅背到柜台之间留过道，桌脚挡住前方。
  function floor(shop,seated,second){
    const blocks=[]
    if(shop||seated)blocks.push([23,151,250,167])
    if(shop)blocks.push([293,151,458,167])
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
  function path(from,to,blocks){
    // 从椅背一侧拉开指定座椅，最后一段才入座。其余椅子始终是障碍物。
    const start=marks[from],end=marks[to],chair=to.startsWith('seat')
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
  const wood='#70393a',gold='#ffc274',ink='#302638',cream='#ffeac0',slate='#35626b'
  function equipment(kind,cooking){
    let art=''
    if(kind==='stove'){
      art=box(32,114,88,43,ink,3)+box(34,122,84,32,'#457584')+
        box(40,127,51,22,ink,2)+box(44,130,43,16,'#623847')+
        box(37,117,77,3,'#91c7bf')+box(47,132,36,2,gold)+
        oval(102,133,6,6,ink)+oval(102,133,4,4,'#ec8051')+oval(102,144,4,4,cream)+
        oval(73,114,33,6,ink)+oval(73,112,28,4,cooking?'#ff973b':'#655464')+
        (cooking?'':box(53,88,39,3,wood)+box(67,84,11,4,ink)+box(45,93,54,13,'#d66c47',5)+
        box(42,91,60,4,'#ffd49d')+box(40,96,8,3,ink)+box(98,96,8,3,ink))
      if(cooking)art+=`<g class="burner">${[51,62,73,84,95].map(x=>`<path d="M${x} 114q-6 -5 1 -12q9 9 3 12" fill="#ffce50"/>`).join('')}</g>
        <path class="simmer" d="M54 83q-7 -7 0 -13t0 -12M71 78q-6 -7 0 -13t0 -12M86 83q-7 -7 0 -13" stroke="#fffae2" stroke-width="3" stroke-linecap="round" fill="none"/>`
    }else if(kind==='brew'){
      art=box(30,90,70,45,ink,5)+box(33,94,64,13,'#56a9a0',3)+box(40,107,49,24,'#623442')+
        box(51,109,16,6,gold)+box(56,115,6,4,ink)+box(50,120,18,11,cream,3)+oval(59,119,9,2,wood)+
        box(31,131,67,5,slate)+oval(83,100,4,4,cream)
    }else{
      art=box(31,145,82,7,ink)+oval(42,156,5,5,ink)+oval(103,156,5,5,ink)+box(33,107,6,43,'#93beba')+
        box(41,115,55,30,wood)+box(43,117,51,26,'#de9256')+box(62,117,12,15,cream)+box(48,137,13,3,wood)
    }
    return `<g data-fixture="${kind}">${art}</g>`
  }
  function shelf(stock,bags){
    const count=Math.max(0,Math.min(15,stock))
    let goods=''
    for(let i=0;i<count;i++){
      const x=366+i%5*15,y=142-14*Math.floor(i/5)
      if(bags){
        goods+=oval(x+7,y-10,4,4,cream)+oval(x+7,y-10,2.6,2.6,ink)+box(x,y-10,14,11,'#ffedc9',1)+box(x,y-1,14,2,'#2f9494')+
          oval(x+6,y-5,3.5,2.3,'#395f90')+box(x+9,y-7,2,2,'#395f90')+oval(x+5,y-5,.65,.65,cream)
        continue
      }
      goods+=box(x,y-12,14,13,wood)+box(x+1,y-11,12,11,['#ed9256','#f1bd66','#65a79e'][i%3])+box(x+5,y-11,4,5,cream)
    }
    return `<g data-fixture="shelf" data-units="${count}">${box(360,97,86,55,wood,3)+box(363,100,80,46,ink)+
      box(356,145,94,7,gold)+goods+box(358,149,91,4,'#aa6645')}</g>`
  }
  function worktop(kind,shop){
    const start=kind==='stove'?119:31
    const strip=(x,y,w)=>box(x,y,w,30,wood,2)+box(x+3,y+3,w-6,25,'#a25a40')+
      Array.from({length:Math.floor((w-6)/15)},(_,i)=>box(x+4+15*i,y+5,12,22,'#bd7346')).join('')+
      box(x-3,y-2,w+6,6,gold,2)+box(x-3,y-2,w+6,2,cream)
    return strip(start,123,241-start)+(shop?strip(301,129,56):'')+
      (kind==='stove'?box(102,120,18,4,'#8db8ba'):'')
  }
  function chair(x,i){
    return `<g data-fixture="seat${i}">${oval(x,223,32,5,'#321f3655')+box(x-26,167,52,52,wood,6)+
      box(x-22,171,44,30,'#d58d4d',4)+box(x-23,196,46,10,'#347176',3)+box(x-24,203,6,22,wood)+box(x+18,203,6,22,wood)}</g>`
  }
  function table(x,teal){
    const cloth=teal?'#247074':'#ae4240'
    return box(x-69,212,10,14,wood)+box(x+59,212,10,14,wood)+
      box(x-84,200,168,17,wood,5)+box(x-84,198,168,10,gold,4)+box(x-78,201,156,4,'#e39156')+
      box(x-23,198,46,23,cloth,2)+box(x-23,215,46,2,cream)+
      oval(x,200,15,3,'#692a38')+box(x-7,188,14,12,'#7dd0b6',4)+box(x-5,184,10,5,slate)+
      oval(x-5,183,6,4,'#89b655')+oval(x+4,182,5,6,'#568c58')+oval(x,179,4,4,'#ffbd52')
  }
  // 只有固定坐标表内的工位可进入 DOM。来宾和未分配工位的人保持可横向浏览。
  // Match the room's facing even when the visitor opens a separate card.
  function facing(state,x=marks[state.spot]?.[0]){
    const {spot,from}=state
    if(typeof spot!=='string'||!Object.hasOwn(marks,spot)||spot==='entry')return state.left
    if(typeof from==='string'&&Object.hasOwn(marks,from))return marks[from][0]>x
    if(spot.startsWith('stall')&&state.partner)return state.left
    return ['seat1','seat3','tray0','tray2','stove','brew'].includes(spot)
  }
  function portrait(person,state,minute){
    const motion=typeof module==='object'?require('./motion'):root.BayMotion
    return motion.draw(person,{...state,minute,left:facing(state)},true)
  }
  function render(b,t,rain,stock,cast,ms,local=true,dirty=[],rack=null,shipment=null,desk=null,leftovers={}){
    const home=b.kind==='home'||b.kind==='neighbor',shop=b.kind==='shop'||b.bazaar||b.orchard
    const seated=F.food.includes(b.id)||home
    const kitchen=home?'stove':F.takes(b.id)
    const age=Number.isFinite(ms)?Math.floor(ms%60000):0
    const blocks=floor(shop,seated,F.tables(b.id)>1)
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
    if(shop||seated){
      if(!b.bazaar&&!b.orchard)back=equipment(kitchen,cast.some(p=>p.state.task==='cook'))
      if(shop&&!b.bazaar&&!b.orchard)back+=shelf(stock||0,b.id==='zhonglou9')
    }
    if(seated){
      for(let i=0;i<F.tables(b.id)*2;i++)back+=chair(marks['seat'+i][0],i)
      for(const x of F.tables(b.id)>1?[106,373]:[106])back+=oval(x,233,84,6,'#34162a55')
      front=table(106,false)+(F.tables(b.id)>1?table(373,true):'')
      for(let i=0;i<F.tables(b.id)*2;i++){
        const x=marks['seat'+i][0]
        const chatting=home&&cast.find(p=>p.state.spot==='seat'+i&&p.state.task==='chat')
        if(chatting&&chatting.state.mode!=='meal'){
          front+=oval(x,201,13,3,'#783629')+box(x-8,186,16,15,cream,4)+
            oval(x,186,8,3,cream)+oval(x,186,6,2,'#b16331')+box(x-8,195,16,3,'#258581')
        }else if(chatting){
          front+='<g data-dish="'+i+'">'+oval(x,202,21,5,'#6e3428')+oval(x,199,19,5,cream)+
            box(x-14,189,28,11,'#22807c',5)+oval(x,189,15,5,cream)+oval(x,189,12,3,'#d4823a')+
            oval(x-5,187,5,3,'#74a745')+oval(x+4,186,5,3,'#ffcf59')+'</g>'
        }
        if(dirty.includes(i)){
          const food=typeof module==='object'?require('./meals'):root.BayMeals
          const rest=leftovers?.[i],item=food?.ticket(rest?.dish,rest?.portions)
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
    for(const {state:base,link,art,name} of cast){
      const state=exchange&&base.id==='supply3'?{...base,spot:'pierTruck',shipment}:base
      const {spot,from}=state
      const tag=link?'button':'div'
      const placed=typeof spot==='string'&&Object.hasOwn(marks,spot)&&spot!=='entry'
      const draw=(props,p)=>`<${tag} ${link||''} ${props}>${art(p)}<b>${name}</b></${tag}>`
      if(!placed){
        visitors+=draw('',state)
        continue
      }
      const [x,y]=exchange&&spot==='pierGoods'?[336,210]:marks[spot],walking=typeof from==='string'&&Object.hasOwn(marks,from)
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
        const line=path(from,spot,blocks)
        const length=[0]
        for(let i=1;i<line.length;i++)length.push(length[i-1]+distance(line[i-1],line[i]))
        if(length.at(-1)>0){
          course={line,length}
          const key=`bay-route-${shop?1:0}-${seated?F.tables(b.id):0}-${from}-${spot}`
          style+=';--route:'+key
          css+='@keyframes '+key+'{'+line.map(([x,y],i)=>
            `${length[i]/length.at(-1)*100}%{left:${x/4.8}%;top:${y/2.56}%;z-index:${y<=151?1:3}}`).join('')+'}'
        }
      }
      const serving=spot.startsWith('tray')||walking&&from.startsWith('tray')
      actors+=draw(`class="tenant ${chair?'diner':'staffer'} ${walking?'crossing':''} ${serving?'server':''}" data-spot="${spot}" style="${style}"`,{...state,site:b.id,minute:t,left,indoors:true,course,subminute:age})
    }
    const counter=shop||seated?svg('worktop',worktop(kitchen,shop)):''
    return (css?'<style>'+css+'</style>':'')+BayRoomArt(b,t,rain,stock,local,ms,rack)+svg('behind',back)+actors+counter+svg('infront',front)+
      `<div class="present ${home?'living':seated?'aisle':''}">${visitors}</div>`
  }
  const api={render,marks,floor,path,clear,portrait}
  if(typeof module==='object')module.exports=api
  else root.BayVenue=api
})(globalThis)
