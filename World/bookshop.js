// The nautical bookstore sells the old charts in its right-hand stand.
// All geometry uses the room's existing 480 × 256 floor coordinates.
(function(root){
  'use strict'
  const daylight=(typeof module==='object'?require('./time'):root.createBayTime).daylight
  const ferry=typeof module==='object'?require('./ferry'):root.BayFerry
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const path=(d,fill,w=0,c='#482f26')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'"/>'
  const trace=(d,c,w=1)=>path(d,'none',w,c)
  const box=(x,y,w,h,c,r=.6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>'
  const spot=(x,y,rx,ry,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"/>'
  const pose=(at,body,attr='')=>'<g transform="'+at+'" '+attr+'>'+body+'</g>'
  function colors(key,list,side=false){
    return '<linearGradient id="shop-'+key+'" x2="'+(side?1:0)+'" y2="'+(side?0:1)+'">'+
      list.split(' ').map((c,i,all)=>'<stop offset="'+i/(all.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'
  }
  const tint=key=>'url(#shop-'+key+')'
  function defs(){
    return '<defs>'+colors('wood','5a392b 915330 69351e 48261d 663225')+
      colors('steel','f9d27b d19a48 87582b d39c51')+
      colors('panels','254642 407163 25504c 1d393a')+
      colors('lid','fbd287 d69a60 975636 75412b')+
      colors('roll','cc8d4e ffdda4 fff0c3 e1ab60 9b673e',true)+'</defs>'
  }
  function panel(x,y,w,h){
    return box(x,y,w,h,'#33281c')+box(x+1,y+1,w-2,h-2,tint('wood'))+
      box(x+3,y+3,w-6,h-6,'#e1ab64')+box(x+4,y+4,w-8,h-8,tint('panels'))+
      trace('M'+(x+6)+' '+(y+6)+'h'+(w-12)+'v'+(h-12),'#142e30',1.2)
  }
  function stand(stock){
    const count=Math.max(0,Math.min(15,Math.floor(stock)||0))
    const charts=repeat(count,i=>{
      const j=i%8
      const paper=box(-4,0,8,26,tint('roll'))+box(-4.1,10,8.2,4,i%2?'#ab4430':'#26576a')+
        box(-4.1,10,8.2,.7,'#ffcb74')+spot(0,.2,4,1.5,'#c49b58')+spot(0,0,3.8,1.3,'#ffeaba')+
        spot(-.3,.1,2.6,1,'#a76e42')+spot(.4,.3,1.7,.58,'#f5ce84')+
        trace('M.1 1V8L-1 11','#b57f55',.55)
      return '<g data-chart-roll="">'+pose('translate('+(363+j*11+(i>7?5:0))+' '+(104+i*7%9+(i>7?13:0))+') rotate('+(j*1.8-7)+')',paper)+'</g>'
    })
    return '<g data-fixture="shelf" data-units="'+count+'">'+
      spot(382,165,84,6,'#331f1773')+panel(351,105,97,56)+box(354,109,91,22,'#341e18')+charts+
      panel(351,130,97,33)+box(348,128,103,4,tint('lid'))+
      repeat(2,i=>box(359+i*73,161,9,5,'#47251f'))+
      box(376,136,48,20,'#523323',2)+box(377,137,46,18,'#ffe1a1',2)+
      '<text x="400" y="150" font-size="10" text-anchor="middle" fill="#523123">旧海图</text>'+
      panel(301,132,51,28)+box(298,128,57,5,tint('lid'))+box(305,160,39,5,'#402621')+'</g>'
  }
  function kitten(busy,night){
    const paper='#fff6d8',ginger='#e49249',charcoal='#564346'
    const ear=pose('translate(0 0)',path('M-8 -10L-9 -20Q-9 -23 -7 -22L-1 -15Z',charcoal,.8)+
      path('M-7 -15L-8 -20L-4 -16Z','#ea9b80'))
    const gold=path('M3 -14L9 -22Q10 -23 10 -20L9 -9Z',ginger,.8)+path('M4 -15L9 -20L8 -14Z','#e88875')
    const face=path('M-9 -10Q-8 -18 0 -17Q8 -18 10 -10Q13 -2 1 -2Q-11 -2 -9 -10Z',paper,.85)+
      path('M-8 -9Q-8 -17 -1 -17L0 -13Q-4 -6 -8 -9Z',charcoal)+path('M2 -17Q10 -17 10 -9Q6 -6 4 -11Z',ginger)+
      '<g class="shopCatEyes">'+[-3.5,5].map(x=>night?trace('M'+(x-1.8)+' -9q1.8 1.7 3.6 0',charcoal,1):
        spot(x,-9,1.42,1.98,'#423336')+spot(x-.3,-9.7,.58,.67,'#ffecd1')).join('')+'</g>'+
      path('M-.5 -7H2L1 -5Z','#c96051')+trace('M1 -5Q0 -4 -1 -5M1 -5Q2 -4 3 -5','#523536',.68)+
      trace('M-7 -6l-5 -1M-6 -5l-5 1M9 -6l5 -1M8 -5l5 1','#4b3832',.6)
    return '<g class="chartCat" data-asleep="'+night+'">'+spot(8,0,22,3,'#45272466')+
      '<g class="shopTail">'+trace('M22 -5Q35 -3 30 7Q26 16 32 14',charcoal,4.8)+
      trace('M22 -5Q35 -3 30 7Q27 12 30 14',ginger,3.6)+trace('M29.5 8Q27 12 30 14',paper,3.8)+'</g>'+
      '<g class="shopCatBreath">'+path('M-4 -3Q1 -15 15 -14Q29 -14 25 -2Q22 1 1 0Z',paper,.9)+
      path('M8 -13Q19 -16 22 -11Q21 -4 15 -6Q10 -6 8 -13Z',ginger)+
      path('M20 -13Q28 -10 25 -4Q18 -3 20 -13Z',charcoal)+'</g>'+
      pose(busy?'translate(1 1) rotate(7)':night?'translate(-2 4) rotate(-7)':'translate(0 0)',
        '<g class="shopEar">'+ear+'</g>'+gold+face)+
      spot(-3,-1,5,1.8,paper)+spot(6,-1,5,1.8,paper)+trace('M-4 -.8v1M5 -1v1','#bd927c',.65)+'</g>'
  }
  function counter(t,issue,busy){
    const top=panel(32,123,208,41)+box(29,159,214,6,tint('wood'))+
      repeat(4,i=>panel(37+49*i,129,51,30))+box(26,120,218,8,tint('wood'))+
      box(24,117,222,7,tint('lid'))+box(26,117,218,1.6,'#ffd394')+
      repeat(8,i=>spot(39+i*27.5,122,.7,.74,'#fde294'))+
      pose('translate(137 143)',spot(0,0,12,12,'#572c20')+spot(0,0,10.7,10.7,tint('steel'))+
        spot(0,0,8.7,8.7,'#2c4846')+path('M-6 2H6L3 5H-4ZM-5 1L0 -6V1ZM1 -4L5 1H1Z','#ffe0a6'))
    const books=repeat(3,i=>pose('translate('+(43+(i%2)*3)+' '+(112-i*5)+')',box(0,0,31,5,['#352d48','#277871','#ac4636'][i])+
      box(4,.6,26.4,3.5,'#ffdc9d')+trace('M5 2H29','#c6986d',.6)))
    const sample=issue&&!busy?pose('translate(120 106) rotate(-5) scale(.92)',
      box(-21,-14,42,28,tint('wood'))+box(-19,-13,38,26,'#f6d19e')+ferry.card(issue),'data-folio-copy=""'):''
    return '<g data-fixture="book-counter">'+defs()+spot(133,166,117,8,'#42241655')+
      top+books+sample+pose('translate(82 116)',kitten(busy,t<480||t>=1200))+
      box(171,114,16,3,'#563924')+spot(179,113,6,3,tint('steel'))+spot(179,110,1.5,1.8,'#ffce79')+'</g>'
  }
  function room(t,rain,stock,feature){
    const phase=daylight(t),night=phase==='night'
    const sheet='<image width="480" height="512" y="'+(night?-256:0)+'" href="scene-bookshop.png" preserveAspectRatio="none"/>'
    const tone=rain?'#2632572e':phase==='dawn'?'#af759d32':phase==='dusk'?'#ec7d2721':''
    const drops=rain?repeat(32,i=>trace('M'+(111+(i*29)%91)+' '+(34+i*11%87)+'l-2 5','#fbf6e48f',.75)):''
    const panel=feature?.cut?'<g class="bookProjector">'+
      box(338,22,83,65,'#172929')+box(339,23,81,63,'#1d3336')+
      '<svg x="340" y="33" width="79" height="42" viewBox="0 0 960 512">'+
      ferry.art(feature.mark,feature.cut,feature.light)+'</svg>'+
      repeat(2,i=>repeat(14,j=>box(341+5.6*j,25+i*55,3.7,3,'#ffe5a799')))+'</g>':''
    return '<svg class="backdrop bookInterior" viewBox="0 0 480 256" aria-hidden="true">'+
      sheet+(tone?box(0,0,480,256,tone):'')+drops+panel+'</svg>'
  }
  // A tiny lit rectangle on the physical street façade, aligned below
  // the shop sign, not over the door number. Only the licensed edit is shown.
  function street(terrain,feature){
    const facade=terrain.querySelector('.front[data-site="chaoxi11"]')
    if(!facade)return
    const prior=facade.querySelector('.pictureWindow')
    if(!feature?.cut){prior?.remove();return}
    const state=[feature.cut,feature.mark].join('-')
    if(prior?.dataset.show===state)return
    prior?.remove()
    const plate=box(-17,-11,34,22,'#2d2525')+box(-16,-10,32,20,'#f9e8a0')+
      box(-15,-9,30,18,'#86d1d9')+path('M-15 0L-9 -5L0 1L9 -4L15 -3V9H-15Z','#507e83')+
      box(-15,1,30,6,'#39a8b8')+trace('M-14 3H12M-7 5H15','#a4efed',.7)
    const film=feature.cut==='original'?'':pose('scale(.87)',ferry.card(feature.cut==='wide'?feature.mark:'plain'),'class="paperWash"')
    facade.insertAdjacentHTML('beforeend',pose('translate(-16 -32)',plate+film,
      'class="pictureWindow" aria-hidden="true" data-show="'+state+'"'))
  }
  function outside(t,rain,stock,feature){
    const night=daylight(t)==='night',show=feature?.cut
    const trim=(x,w)=>box(x,0,w,204,tint('panels'))+
      box(x+1,1,1.2,202,'#f6c6877a')+box(x+w-2,1,2,204,'#11182e73')
    const wall=box(0,0,480,256,night?'#1c2736':'#c9ab7d')+
      box(8,29,464,174,'#472819')+box(12,33,456,164,'#b38956')+
      '<svg x="15" y="34" width="450" height="154" viewBox="0 0 480 164">'+
      '<image width="480" height="512" y="'+(night?-256:0)+'" href="scene-bookshop.png" preserveAspectRatio="none"/></svg>'+
      box(15,34,450,153,night?'#191a4357':'#7b999221')+
      box(15,34,450,5,'#50271d66')+box(14,183,452,5,tint('steel'))+
      pose('translate(66 182) scale(1.06)',kitten(false,true))+
      trim(0,17)+trim(198,15)+trim(464,16)+
      box(113,32,85,160,'#482d25')+box(115,36,81,157,tint('panels'))+
      '<svg x="122" y="45" width="67" height="93" viewBox="240 0 141 195">'+
      '<image width="480" height="512" y="'+(night?-256:0)+'" href="scene-bookshop.png" preserveAspectRatio="none"/></svg>'+
      box(154,44,3,98,'#2f4340')+box(121,95,69,3,'#2f4340')+
      panel(120,143,71,43)+box(184,114,3.5,19,tint('steel'))+
      box(108,190,96,7,tint('wood'))+box(104,196,104,6,tint('lid'))+
      box(0,188,104,15,tint('wood'))+box(208,188,272,15,tint('wood'))+
      box(0,188,104,3,tint('steel'))+box(208,188,272,3,tint('steel'))
    const sidewalk=box(0,202,480,54,night?'#252938':'#9a8269')+
      repeat(6,i=>repeat(11,j=>{
        const x=(i%2?-27:0)+j*51,y=203+i*10
        return box(x,y,50,9,(night?['#404455','#383c4e','#353c45']:['#baa389','#bca795','#d7b996'])[(i+j*4)%3],1.8)+
          trace('M'+(x+1)+' '+(y+1)+'h46',night?'#7a819855':'#fff2db99',1)
      }))+spot(105,221,164,16,'#e4995321')+spot(337,216,133,16,'#ffcf823d')+
      repeat(24,i=>spot(239+(i*31)%197,203+(i*13)%45,3+(i*5)%27,.8,i%3?'#eec47457':'#57b8d44a'))
    const name=box(49,7,190,47,'#301c17ad',5)+box(49,5,190,45,'#70422c',5)+
      box(51,6,186,41,tint('steel'),4)+box(53,8,182,37,'#1e423e',3)+
      '<text x="144" y="35" font-size="22" font-weight="bold" fill="#ffdf99" text-anchor="middle" letter-spacing="5">潮汐书屋</text>'+
      repeat(2,i=>spot(65+i*156,26,2.7,2.7,'#ebbf68'))+
      box(137,106,37,17,'#4c301e',1.4)+box(138,106,35,15,'#ffdea2',1)+
      '<text x="155" y="117" font-size="8.4" font-weight="bold" fill="#503a2b" text-anchor="middle">已打烊</text>'
    const canopy=box(0,0,480,42,'#152a3066')+repeat(24,i=>{
      const x=i*20
      return path('M'+x+' 0h20v30q-10 11 -20 0Z',i%2?'#ebe1b2':'#1f5957',.9,'#342719')+
        box(x+.4,20,19,3,'#9f554b')+box(x+.4,25,19,1.4,'#cb8355')
    })+box(0,0,480,24,night?'#201b423a':'#ffac481a')+name
    const light=repeat(2,i=>pose('translate('+(i?453:21)+' 56)',trace('M0 -20V-6','#5a3621',2.2)+
      box(-10,-6,20,27,'#503126',3)+box(-7,-3,14,21,'#ffd780')+
      box(-4,-2,8,18,'#fff8c8')+spot(0,7,37,37,'url(#shop-glow)')))
    const wet=rain?repeat(90,i=>trace('M'+(i*43%480)+' '+(i*59%252)+'l-3 9','#d5e2fd55',.9)):''
    const reel=show?'<g class="bookProjector">'+
      box(222,49,228,130,'#22161b',3)+box(223,49,226,129,tint('steel'),2)+
      box(225,51,222,125,'#192629')+
      '<svg x="227" y="55" width="218" height="116.27" viewBox="0 0 960 512">'+
      ferry.art(feature.mark,show,feature.light)+'</svg>'+
      path('M227 55H282L233 171H227ZM299 55H310L260 171H249Z','#ffffff15')+'</g>':
      pose('translate(25 14)',stand(stock))
    return '<svg class="backdrop streetShelf" viewBox="0 0 480 256" aria-hidden="true">'+defs()+
      '<defs><radialGradient id="shop-glow"><stop stop-color="#ffde89a1"/><stop offset="1" stop-color="#ff9f4600"/></radialGradient></defs>'+
      wall+sidewalk+canopy+reel+light+wet+'</svg>'
  }
  const api={room,counter,stand,street,outside}
  if(typeof module==='object')module.exports=api
  else root.BayBookshop=api
})(globalThis)
