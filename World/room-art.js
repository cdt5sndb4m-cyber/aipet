// 室内背景与现有房间和在场名单解耦。户外设施直接取本地街景。
(function(root){
  'use strict'
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const box=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
  const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`
  const path=(d,c)=>`<path d="${d}" fill="${c}"/>`
  const group=(x,y,art)=>`<g transform="translate(${x} ${y})">${art}</g>`
  const ink='#34243a',wood='#7f4540',oak='#ba7047',trim='#eca967',ivory='#ffedbe'
  // 织岸后墙的衣杆，前面的帆布包货架由库存驱动。
  function garmentRail(rack){
    if(rack){
      const F=root.BayFaces,T=root.BayTailor
      return box(293,21,172,130,ink,5)+box(297,24,164,122,'#643e42',4)+box(299,29,160,3,trim)+
        box(296,89,166,6,oak)+box(297,126,61,4,trim)+T.goods.map((g,i)=>{
          const shoe=i>=4,x=shoe?300+(i-4)*29:300+i*40,y=shoe?100:33
          const count=rack[g.id]||0
          const hanger=shoe?'':group(x+19,32,'<path d="M-2 0q0 -5 4 -2t-2 5v6l-13 6h26L0 9" stroke="#efcc92" stroke-width="1.4" fill="none"/>')
          const image=F.sample(T.tryOn({coat:0,look:F.wardrobe},g,F),g.key).replace('<svg ','<svg x="'+x+'" y="'+y+'" width="'+(shoe?29:39)+'" height="'+(shoe?21:42)+'" ')
          return '<g data-stock="'+g.id+'" data-units="'+count+'">'+hanger+(count?image:'')+
            repeat(count,j=>box(x+3+j*(shoe?4:6),shoe?121:82,shoe?3:5,4,ivory,1))+'</g>'
        }).join('')
    }
    return box(297,21,163,123,wood,6)+box(302,25,153,111,'#583645',4)+
      box(305,29,147,5,trim)+repeat(6,i=>{
        const c=['#de7454','#508890','#eab760','#b56782','#788bc7','#64b3a1'][i]
        return group(320+i*23,34,`<path d="M-3 0q0 -6 5 -3q4 3 -2 7v4l-11 6h22L0 8" stroke="${ivory}" stroke-width="1.6" fill="none"/>
          <path d="M-6 11L-17 17L-20 39L-12 41L-10 29L-11 58L10 58L9 29L14 39L19 36L15 17L5 11L0 16Z" fill="${c}" stroke="${ink}" stroke-width="1.3"/>
          <path d="M-6 11L0 16L6 11L7 19L4 18L0 25L-6 17L-8 19Z" fill="${ivory}"/>
          <path d="M0 24V56M-11 54L9 54M3 36H8M-14 18L-16 28" stroke="${ivory}" opacity=".7" stroke-width="1.3" fill="none"/>`)
      })+box(301,93,155,5,oak)
  }
  function plant(x,y,k){
    return `<g transform="translate(${x} ${y}) scale(${k})">${
      oval(1,-2,16,4,'#24193477')+
      repeat(11,i=>`<g transform="rotate(${i*14-70} 0 -20)">${oval(0,-29-i%3*6,5+i%3,14+i%3*5,['#1c4848','#28706a','#69a059','#93b353'][i%4])}${box(-1,-46,1,27,'#efd79966')}</g>`)+
      path('M-14 -22H14L11 -2Q0 1 -11 -2Z','#b95941')+box(-15,-24,30,6,trim,2)+box(-9,-17,3,13,'#f8ae70')
    }</g>`
  }
  function windowView(dark,rain){
    return box(28,20,168,106,ink,3)+box(31,23,162,99,'url(#baySky)')+
      oval(152,48,14,14,'#fff1bb')+
      repeat(30,i=>box(35+i*41%151,25+i*13%46,1.5,1.5,'#fff7dd'))+
      path('M32 87L62 61 83 74 133 59 191 83V122H32Z',dark?'#424977':'#7fa4a1')+
      repeat(12,i=>{
        const h=16+(i*47)%31
        return box(32+i*13,111-h,15,h,dark?'#243051':'#4b7a86')+
          repeat(3,j=>box(35+i*13,115-h+5*j,4,3,j===1?trim:ivory))
      })+box(31,103,162,18,dark?'#2d4a73':'#73c3c9')+
      repeat(40,i=>box(33+i*37%151,104+i*43%17,i%6+2,1,i%2?'#fff7c4a1':'#ffbc63ab'))+
      (rain?repeat(35,i=>path(`M${40+i*17%145} ${28+i*27%78}l-3 9h1l3 -9Z`,'#b0e2ff99')):'')+
      repeat(4,i=>box(31+53*i,23,4,101,wood))+box(31,56,161,5,wood)+
      box(21,120,182,9,wood)+box(21,119,182,4,trim)+
      path('M20 18H66Q62 55 45 83L55 127H20Z','#93484b')+
      path('M40 23H58L40 86L47 122H34Z','#c86752')+
      box(21,78,27,6,gold)+box(18,14,185,7,wood,3)
  }
  const gold='#ffcf75'
  function shelf(store,inventory){
    const art=box(310,29,146,131,ink,3)+box(317,36,132,118,'#62363a')+box(304,24,157,8,wood,2)+box(304,24,157,2,trim)
    return art+repeat(4,row=>{
      const y=61+row*30
      const items=repeat(10,j=>{
        const h=10+(row*7+j*13)%13
        const color=['#df7353','#589799','#efb25b','#799679','#be545c'][((row+2)*7+j*3)%5]
        const x=322+j*12
        if(!store)return box(x,y-h,10,h,color,1)+box(x+2,y-h+3,6,2,ivory)+box(x,y-5,10,1,ink)
        if(inventory!==null&&row===0&&j>=inventory)return ''
        return box(x+2,y-h,6,h,color,2)+box(x+1,y-h,8,3,ivory)+box(x,y-h+5,10,h-5,color,2)+box(x+1,y-h+7,8,5,ivory,1)
      })
      return items+box(312,y,140,6,oak)+box(312,y,140,2,trim)+box(312,y+6,140,4,'#160f2038')
    })+box(310,33,5,126,oak)+box(450,33,5,126,oak)
  }
  function bulb(x,h){
    return group(x,0,box(-1,0,3,h,ink)+box(-6,h-9,12,10,'#6c3333',2)+
      oval(0,h+9,11,10,ivory)+path(`M-24 ${h+9}Q-13 ${h-12} 0 ${h-5}Q14 ${h-12} 24 ${h+9}Z`,'#287174')+
      box(-24,h+8,48,4,gold,2)+oval(0,h+13,65,65,'url(#bayLamp)'))
  }
  // 市集摊位有两层木箱，架面上的蔬果数直接取自库存。
  function produce(b,now,rain,stock){
    const dark=BayScenery.phase(now)==='night'
    const canopy=b.bazaar?'#c84d39':'#3a8162'
    const vegetable=i=>{
      const tomato=oval(0,0,6,6,'#9e3527')+oval(0,-2,5,5,'#f45b34')+oval(-2,-3,2,1,'#ffb967')+path('M0 -8l4 3l-8 1Z','#42764a')
      const carrot=path('M-4 -3L0 7L5 -2Z','#fdad39')+oval(2,-5,2,4,'#62984d')+oval(-1,-4,3,2,'#9cba4e')
      const greens=oval(-2,-1,5,6,'#4c8240')+oval(2,-2,5,6,'#80b647')+oval(-2,-4,3,4,'#addd63')+oval(0,1,3,4,'#c4d878')
      return [greens,tomato,carrot][Math.floor((i%12)/4)]
    }
    const crates=repeat(6,i=>group(306+(i%3)*50,66+Math.floor(i/3)*40,
      box(-2,-2,48,39,ink,3)+box(0,0,44,33,wood)+box(0,21,44,12,oak)+box(0,20,44,3,trim)+box(12,26,20,3,wood,1)))
    const goods=repeat(Math.min(46,Math.max(0,stock||0)),i=>group(311+i%12*12.5,73+Math.floor(i/12)*12+Math.floor(i/24)*16,vegetable(i)))
    return `<svg class="backdrop" aria-hidden="true" viewBox="0 0 480 256">
      ${box(0,0,480,256,dark?'#244254':'#67a39b')+windowView(dark,rain)}
      ${repeat(16,i=>box(i*31,0,2,176,'#24313529'))}
      ${box(0,157,480,99,'#af6a48')+repeat(5,i=>repeat(7,j=>box(-50+(i%2)*36+j*81,157+i*20,79,18,(i+j)%2?'#cf8755':'#da9660')))}
      ${box(286,18,185,143,wood,4)+box(292,26,173,124,'#483830')}
      <g data-fixture="vegetables" data-units="${stock||0}">${crates+goods}</g>
      ${box(29,119,212,55,wood,4)+box(300,143,163,29,wood,3)+repeat(11,i=>box(35+i*18,127,16,42,oak))+box(25,119,218,9,trim,3)}
      ${box(50,80,93,33,'#143f37',4)+box(53,83,87,27,'#21594d',3)}
      <text x="96" y="102" text-anchor="middle" font-weight="bold" font-size="14" fill="#ffdf89">${b.bazaar?'今日时蔬':'采摘分装'}</text>
      ${repeat(20,i=>box(i*24,-6,24,38,i%2?ivory:canopy,5)+oval(i*24+12,31,12,8,i%2?ivory:canopy))}
      ${box(0,0,480,6,wood)+box(140,9,200,36,wood,5)+box(143,12,194,30,'#194f49',4)}
      <text x="240" y="33" text-anchor="middle" font-weight="bold" font-size="18" letter-spacing="3" fill="#fff1ba">${b.title}</text>
      ${plant(20,188,1.15)+plant(455,191,1.3)+bulb(265,48)+bulb(158,40)}
      ${dark?box(0,0,480,256,'#3615421e'):''}
    </svg>`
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
  function interior(b,now,rain,stock,local=true,ms=Date.now(),rack=null){
    if(b.id==='zhonglou1'||b.id==='tushu1')return plaza(now,rain,b.id==='tushu1')
    if(b.id==='chaoxi21'||b.id==='dengshou2'){
      const minute=Math.floor(ms/60000)+480
      return root.bayCoast(now,rain,root.createBayShifts.gauge(minute,rain).level,b.id==='dengshou2')
    }
    if(b.bazaar||b.orchard)return produce(b,now,rain,stock)
    if(b.park||['tushu26','chaoxi15','dengshou9','yunshang12','beike30'].includes(b.id)){
      return `<img class="backdrop" src="${BayScenery.print(b,now,false,local,rain)}" alt="">`
    }
    const dark=BayScenery.phase(now)==='night'
    const store=b.kind==='shop',home=b.kind==='home'||b.kind==='neighbor'
    const cafe=b.id==='boli92'||b.id==='zhonglou17'
    const floor=box(0,157,480,103,wood)+repeat(6,i=>repeat(7,j=>{
      const x=-44+(i%2)*42+j*88
      return box(x,161+i*17,86,15,['#945240','#aa6046','#b56947'][(i+j*2)%3])+box(x+7,164+i*17,50,1,'#ffba762b')
    }))
    const sofa=box(41,109,146,68,ink,12)+box(43,111,142,58,'#326574',10)+
      repeat(3,i=>box(48+i*45,114,43,35,'#48878c',6)+box(48+i*45,115,42,3,'#ffedbf61',3))+
      box(46,146,134,17,'#6ba59d',6)+box(46,145,133,4,'#acd7ad',3)+
      box(55,122,28,26,'#f3b354',5)+box(59,125,20,20,'#ffe1a0',6)+box(148,125,26,22,'#d9755c',4)+
      repeat(2,i=>box(34+i*140,138,20,41,ink,6)+box(35+i*140,136,18,38,'#35787d',6))
    const counter=box(35,134,190,47,ink,4)+box(39,139,182,38,wood)+
      repeat(15,i=>box(41+i*12,140,10,35,oak))+box(28,124,204,13,ink,3)+box(29,124,202,7,trim,2)+
      box(52,94,45,30,ink,5)+box(56,98,37,13,'#bdd9bf')+box(69,112,11,10,'#916655')+
      repeat(3,i=>box(125+i*23,106,16,18,ivory,4)+box(124+i*23,105,18,3,'#f2835d')+box(128+i*23,111,10,5,'#48968a'))
    const clock=oval(247,71,24,24,ink)+oval(247,71,21,21,oak)+oval(247,71,18,18,ivory)+
      `<g stroke="${ink}" stroke-linecap="round" stroke-width="2.6">
      <path transform="rotate(${now*.5} 247 71)" d="M247 71V62"/>
      <path transform="rotate(${now*6} 247 71)" d="M247 71V57"/></g>`
    return `<svg class="backdrop" aria-hidden="true" viewBox="0 0 480 256" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="baySky" x2="0" y2="1"><stop stop-color="${dark?'#19315e':'#71c5dc'}"/><stop offset="1" stop-color="${dark?'#d08384':'#fbe0ae'}"/></linearGradient>
      <radialGradient id="bayLamp"><stop stop-color="#ffda75" stop-opacity=".7"/><stop offset="1" stop-color="#ffbe62" stop-opacity="0"/></radialGradient></defs>
      ${box(0,0,480,163,home?'#e4a776':cafe?'#924441':'#367279')}
      ${repeat(20,i=>box(i*25,0,2,162,'#67283c2e')+box(i*25+2,0,1,162,'#fff4d52b'))}
      ${box(0,0,480,12,wood)+box(0,10,480,3,trim)+box(0,132,480,32,wood)+box(0,132,480,5,trim)}
      ${windowView(dark,rain)+clock+floor+oval(223,207,154,35,'#5a293e')+oval(223,207,151,31,'#c56145')+oval(223,207,137,26,'#f1b464')+oval(223,207,130,23,'#b7554e')}
      ${b.id==='zhonglou9'?garmentRail(rack):shelf(store&&b.id!=='chaoxi11',stock)}
      ${plant(439,193,1.8)+plant(179,118,.6)+(home?sofa:counter)+plant(24,190,1.18)}
      ${bulb(285,38)+bulb(93,30)}
      ${dark?box(0,0,480,256,'#3615421e'):''}
    </svg>`
  }
  root.BayRoomArt=interior
})(globalThis)
