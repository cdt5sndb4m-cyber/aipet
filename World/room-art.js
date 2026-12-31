// 室内背景与现有房间和在场名单解耦。户外设施直接取本地街景。
(function(root){
  'use strict'
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const box=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
  const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`
  const path=(d,c)=>`<path d="${d}" fill="${c}"/>`
  const group=(x,y,art)=>`<g transform="translate(${x} ${y})">${art}</g>`
  const node=typeof module==='object'
  const arcade=node?require('./arcade'):root.BayArcade
  const books=node?require('./bookshop'):root.BayBookshop
  const {prop}=arcade
  // Backgrounds have no actors or permanent stock. All views use the
  // same room key, including a single unit within an apartment building.
  const halls={
    apartment:['residences',0,[195,26,99,91]],
    cottage:['residences',1,[92,42,87,74]],
    tailor:['residences',2,[125,20,96,80]],
    shells:['residences',3,[39,20,141,91]],
    bazaar:['pantries',0,[154,92,181,52]],
    orchard:['pantries',1,[112,57,244,79]],
    kitchen:['pantries',2,[177,28,92,79]],
    fishery:['stalls-evening',2,[105,68,248,69]],
    workshop:['workshops',0,[50,55,101,78]],
    print:['workshops',1,[133,31,157,96]],
    surf:['workshops',2,[112,36,179,89]],
    cinema:['workshops',3],
    office:['civic',0,[189,48,108,93]],
    study:['civic',1,[173,32,129,98]],
    clinic:['civic',2,[34,29,92,82]],
    port:['civic',3,[76,23,231,85]]
  }
  function setting(b,roomKey,cooking){
    if(cooking)return 'kitchen'
    if(b.kind==='home'||b.kind==='neighbor'){
      const key=roomKey||b.rooms?.[0]?.key||b.id
      const door=Number(key.slice(key.lastIndexOf('_')+1))
      return (Number.isInteger(door)?door%2:b.kind==='neighbor')?'cottage':'apartment'
    }
    if(b.bazaar)return 'bazaar'
    if(b.orchard)return 'orchard'
    // District facilities carry a town prefix. Match the actual ending
    // so a district named after a pier doesn't turn its clinic into one.
    const title=b.title||''
    if(b.id==='zhonglou9'||/织坊|制衣所|绣庄/.test(title))return 'tailor'
    if(b.id==='zhonglou13'||/(剧院|影厅)$/.test(title))return 'cinema'
    if(b.id==='tushu12'||/(印坊|纸坊|报社|邮政所)$/.test(title))return 'print'
    if(b.id==='beike6'||/(帆船社|沙滩|游艇会|海钓场|露营地)$/.test(title))return 'surf'
    if(b.id==='tushu16'||/(档案馆|书坊|书局|图书馆|学院|研修院|译社|设计院|天文台)$/.test(title))return 'study'
    if(b.id.startsWith('heishi')||/(修理铺|修造所|钢构厂|机修厂|车库|木工房|农机站)$/.test(title))return 'workshop'
    if(/(鱼市|海鲜行)$/.test(title))return 'fishery'
    if(b.id.startsWith('xingang')||/(码头|航运社|渡运站|客运站|冰库|船具行|船坞|转运站|物流园|货场|集散仓|分拣站)$/.test(title))return 'port'
    if(/(门诊部|药房|实验室)$/.test(title))return 'clinic'
    if(/(咖啡馆|早餐铺|面馆|烘焙坊|幼儿园|酒店)$/.test(title))return 'cottage'
    if(/(果园|茶园|花圃|种苗站|粮仓|稻作社|晒场)$/.test(title))return 'orchard'
    if(/菜场$/.test(title))return 'bazaar'
    if(b.kind==='shop'||/(铺|洗衣房|陶社|瓷坊|漆器行|商行|百货|画室|唱片行|观鲸台)$/.test(title))return 'shells'
    return 'office'
  }
  function painted(name,time,rain,props=''){
    const phase=BayScenery.phase(time),night=phase==='night'
    const [source,i,pane]=halls[name]
    const evening={residences:'residences-dusk',pantries:'stalls-evening',workshops:'venues-evening',civic:'civic-evening'}
    const pair=name==='kitchen'||name==='fishery'
    const atlas=!night||pair||name==='cinema'?source:evening[source]
    const cell=pair&&night?3:i
    const civic=atlas.startsWith('civic')
    const split=civic?512:470,top=cell<2?4:split+5
    const h=(cell<2?split-4:937)-top
    const slice=(v,a,screenY,height)=>'<svg y="'+screenY+'" width="480" height="'+height+'" viewBox="'+
      [cell%2?841:4,top+v,827,a].join(' ')+'" preserveAspectRatio="none" overflow="hidden">'+
      '<image width="'+(civic?1671:1672)+'" height="941" href="scene-'+atlas+'.png"/></svg>'
    // Find the foot of the wall in each illustration. The sale counter
    // always touches the floor, including the service window on the map.
    const seam=({tailor:312,shells:312,bazaar:361,orchard:354,kitchen:337,
      workshop:350,print:350,surf:335})[name]
    const depth=name==='tailor'?143:134
    const scale=seam?depth*h/(256*seam):1
    const scene=seam?slice(seam,h-seam,depth-.5,256.5-depth)+slice(0,seam,0,depth):slice(0,h,0,256)
    const wash=rain?'#26466745':phase==='dawn'?'#af759d32':phase==='dusk'?'#e4763934':''
    let weather=''
    if(pane&&rain){
      const [x,y,w,h]=pane
      weather=box(x,y,w,h,'#45628028',3)+repeat(27,j=>path('M'+(x+4+j*41%(w-5))+' '+(y+j*31%(h-9))+'l-3 8 1 -1Z','#eaf7ff87'))
    }
    return '<svg class="backdrop" viewBox="0 0 480 256" aria-hidden="true" data-wall="'+name+'" data-light="'+phase+'">'+
      scene+'<g transform="scale(1 '+scale+')">'+weather+'</g>'+(wash?box(0,0,480,256,wash):'')+
      (name==='tailor'?'<g transform="scale(1 '+scale+')">'+props+'</g>':props)+'</svg>'
  }
  function garmentRail(rack){
    const F=node?require('./faces'):root.BayFaces,T=node?require('./tailor'):root.BayTailor
    // Two paired hanging rails, shoes above the whale bags in the right bay.
    return T.goods.map((g,i)=>{
      const shoe=i>=4,cx=[297,325,360,388,425,453][i],w=shoe?25:31
      const count=rack?.[g.id]||0
      const hanger=shoe?'':group(cx,43,'<path d="M-2 0q0 -5 4 -2t-2 5v5l-12 6h24L0 8" stroke="#e6bb72" stroke-width="1.1" fill="none"/>')
      const item=count&&F.sample(T.tryOn({coat:0,look:F.wardrobe},g,F),g.key)
        .replace('<svg ','<svg x="'+(cx-w/2)+'" y="45" width="'+w+'" height="'+(shoe?21:59)+'" ')
      const mark=repeat(Math.min(7,count),j=>oval(cx+(j-(Math.min(count,7)-1)/2)*3.5,shoe?69:112,1.15,1.15,'#ffe5a5'))
      return '<g data-stock="'+g.id+'" data-units="'+count+'">'+hanger+(count?item:'')+mark+'</g>'
    }).join('')
  }
  function produce(stock){
    const n=Math.max(0,stock|0)
    const crates=repeat(6,i=>{
      const count=Math.max(0,Math.min(8,n-8*i))
      const goods=repeat(count,k=>prop(['greens','tomato','carrot'][i%3],3+(k%4)*11.5,1+Math.floor(k/4)*10,15,15))
      return group(301+i%3*55,67+Math.floor(i/3)*46,prop('crate',0,8,55,39)+goods)
    })
    return '<g data-fixture="vegetables" data-units="'+n+'">'+oval(383,159,86,6,'#3e233b4d')+
      prop('pine',297,84,173,78)+prop('planks',295,102,175,15)+crates+'</g>'
  }
  function plaza(now,rain,library){
    const period=BayScenery.phase(now),night=period==='night'
    // 钟面中心在原稿 (858,206)。回放和社区房间使用传进来的同一个东八区分钟。
    const clock=library?'':`<g transform="translate(239.8 57.4)" data-clock="${now}">
      <circle r="10.6" fill="#fff6d7" stroke="#874828" stroke-width=".7"/>
      <g fill="none" stroke="#422940" stroke-linecap="round">
        ${repeat(12,i=>`<path transform="rotate(${30*i})" d="M0 -9.6v${i%3?1:1.9}"/>`)}
        <path transform="rotate(${now*.5})" d="M0 1V-5" stroke-width="1.9"/>
        <path transform="rotate(${now*6})" d="M0 1V-8" stroke-width="1.2"/>
      </g><circle r="1.15" fill="#bf493e"/></g>`
    const drops=!library&&rain?repeat(58,i=>path('M'+(i*113%480)+' '+(i*53%240)+'l-4 10 1 -1Z','#ebfcff95')):''
    const shade=night?(library?'#29193873':'#101945af'):rain?'#32486666':period==='dusk'?'#ea66383a':period==='dawn'?'#a77bb53b':''
    const lights=night&&!library?repeat(4,i=>box(57+i*14,71,9,18,'#ffc45885',1)):''
    return `<img class="backdrop" src="scene-${library?'library':'square'}.png" alt="">
      <svg class="backdrop" aria-hidden="true" viewBox="0 0 480 256">${shade?box(0,0,480,256,shade):''}${lights}${clock}${drops}</svg>`
  }
  function interior(b,now,rain,stock,local=true,ms=Date.now(),rack=null,view={}){
    // An album photo uses the recorded minute, weather and inventory.
    // Live shop cutaways add their own interactive foreground in venue.js.
    const theme=arcade.kind(b.id)
    if(theme)return arcade.wall(theme,now,rain,stock)
    if(b.id==='chaoxi11')return books.room(now,rain,stock)
    if(b.id==='zhonglou1'||b.id==='tushu1')return plaza(now,rain,b.id==='tushu1')
    if(b.id==='chaoxi21'||b.id==='dengshou2'){
      const minute=Math.floor(ms/60000)+480
      return root.bayCoast(now,rain,root.createBayShifts.gauge(minute,rain).level,b.id==='dengshou2')
    }
    if(b.park||['tushu26','chaoxi15','dengshou9','yunshang12','beike30'].includes(b.id)){
      return `<img class="backdrop" ${BayScenery.still(b,now,{local,rain})} alt="">`
    }
    const name=setting(b,view.roomKey,view.cooking)
    const produceStand=b.bazaar||b.orchard
    const clock=name==='cottage'?arcade.dial(327,31,now):name==='apartment'?arcade.dial(95,86,now):''
    const rackArt=b.id==='zhonglou9'?garmentRail(rack):''
    const stockArt=produceStand?produce(stock):!view.live&&b.kind==='shop'?arcade.cabinet(arcade.furnishing(b),stock):''
    return painted(name,now,rain,clock+rackArt+stockArt)
  }
  root.BayRoomArt=interior
})(globalThis)
