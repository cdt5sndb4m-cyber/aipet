// 渡轮码头与灯塔值班室共用同一片海。480 × 256，与 BayVenue 的工位坐标对齐。
(function(root){
  'use strict'
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const g=(x,y,html,c='')=>'<g class="'+c+'" transform="translate('+x+' '+y+')">'+html+'</g>'
  const r=(x,y,w,h,c,b=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+b+'" fill="'+c+'"/>'
  const o=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>'
  const p=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
  const l=(d,c,w=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>'
  const cream='#ffe5aa',gold='#ffb55a',paper='#fffae1',ink='#1c2e42',beam='#743e38',red='#cc513e'
  const daylight=(typeof module==='object'?require('./time'):root.BayWorld.real).daylight
  function sky(t,rain){
    const period=daylight(t),night=period==='night',low=period!=='day'
    const colors=night?['#192643','#343862','#575782','#9f7f8d','#33476b','#254766','#1d3452']:
      rain?['#456c83','#6790a0','#97b1b0','#fbd9b1','#40778b','#347085','#285373']:
      low?['#5e81b4','#8dabc8','#f2bda6','#ffdfab','#48a0ab','#388796','#275a79']:
      ['#488bc3','#72bada','#a8d8e1','#feefca','#3eacc0','#258894','#22657e']
    const [air,haze,mist,sun,wave,sea,deep]=colors
    const star=night?repeat(42,i=>o((i*113)%476,4+(i*17)%57,i%4?.7:1.1,i%4?.7:1.1,paper)):''
    const sunX=t>720?324:135,sunY=low&&!night?52:32
    const windows=repeat(20,i=>{
      const x=i*26-7,h=5+(i*11)%19
      return r(x,90-h,17,h,deep)+r(x+4,87-h,8,4,deep)+repeat(3,k=>r(x+3+k*4,93-h,2,3,(night||low)&&i%3?cream:mist))
    })
    const clouds=repeat(4,i=>g(26+i*125,[22,39,17,31][i],p('M-38 1H-20L-12 -6H7L18 -2H32L39 3H-38Z',rain?'#3447654a':'#fff9d568')+r(-15,5,33,1.5,'#fff8e891')))
    return r(0,0,480,256,air)+r(0,20,480,70,haze)+r(0,48,480,43,mist)+r(0,63,480,29,sun)+
      star+o(sunX,sunY,27,27,'#fff9ca20')+o(sunX,sunY,20,20,'#fff1c53d')+o(sunX,sunY,14,14,paper)+clouds+
      p('M0 47L38 54L80 44L130 69L177 53L200 65L265 48L325 70L378 61L446 43L480 51V99H0Z',haze)+
      p('M0 66L66 57L103 76L190 63L233 78L295 67L361 80L434 52L480 69V100H0Z',sea)+windows+
      r(0,90,480,92,wave)+r(0,111,480,68,sea)+r(0,146,480,33,deep)+
      repeat(46,i=>r(i*107%479,92+i*31%74,5+i*3%25,i%3?1:2,i%3?'#dcfff768':'#19364b44'))+
      '<g class="swell">'+repeat(15,i=>r(sunX-14+(i*33)%29-i,93+i*4,7+i%5*5,1.8,'#fff4cb94'))+
      repeat(23,i=>r((41*i)%464,92+(i*17)%52,5+i%5*4,1.6,'#eaffffd5'))+'</g>'+
      (rain?repeat(44,i=>l('M'+(i*117%482)+' '+(i*33%140)+'l-3 7','#eaf7fc50',1.1)):'')
  }
  function tower(){
    const copper='#c87e40',blue='#274859'
    const brass=r(333,35,102,6,ink,3)+r(333,37,102,2,gold)+r(330,100,108,10,beam,3)+r(327,101,114,4,cream,2)
    const optic=r(342,39,84,62,'#233c49')+r(346,39,76,62,'#749fa2')+
      '<g class="optic">'+o(383,67,68,66,'#ffdd6322')+o(383,68,49,47,'#ffe16251')+o(383,70,35,29,gold)+
      o(383,70,24,23,'#ffe077')+o(383,70,12,20,paper)+'</g>'+
      repeat(7,i=>o(384,45+i*8,37,3,'#fff8bd7c')+r(348,46+i*8,72,1,'#71482588'))+
      [344,356,411,422].map(x=>r(x,40,3,62,ink)+r(x,40,1,62,cream)).join('')+brass
    const chart=r(13,40,104,89,beam,4)+r(17,44,96,81,'#74aba7')+
      p('M17 44H91L68 60L79 69L57 76L53 87L39 86L17 118Z',cream)+
      l('M43 111L56 98L78 99L92 81L82 66L106 49',red,2)+
      o(56,98,3,3,red)+o(78,99,3,3,red)+o(92,81,3,3,red)+o(82,66,3,3,red)+
      l('M95 115V92M87 105H104',paper,2)+p('M90 107L95 96L100 107L95 105Z',ink)
    const radio=r(137,119,70,25,ink,4)+r(141,123,28,14,blue)+r(145,125,21,5,'#9ce0b4')+
      repeat(5,i=>r(174+i*3,124,1,14,cream))+o(197,131,6,6,gold)+o(197,131,3,3,red)+l('M155 120L144 92',ink,2)
    return r(0,0,480,19,ink)+r(0,15,480,5,copper)+r(0,0,131,157,beam)+r(320,0,160,158,beam)+
      repeat(4,i=>r(3+31*i,0,4,138,'#473343'))+repeat(5,i=>r(324+31*i,0,5,148,'#49323e'))+
      r(0,124,480,45,blue)+r(130,13,6,118,ink)+r(217,16,7,110,ink)+r(309,12,11,114,ink)+
      r(130,13,2,118,cream)+r(217,16,2,110,copper)+r(309,12,3,114,cream)+r(126,121,197,6,cream)+
      p('M136 20H175L142 119H136ZM224 21H258L224 93Z','#ffffdf20')+chart+
      r(23,140,230,28,beam)+r(14,139,248,7,copper)+r(14,139,248,2,cream)+radio+
      p('M27 130L86 132L97 141H36Z',paper)+l('M39 134L66 135M42 137H72',beam)+
      r(338,103,94,66,blue)+r(343,113,84,48,ink,5)+r(347,118,75,33,beam,3)+
      repeat(3,i=>o(360+i*24,134,9,9,gold)+o(360+i*24,134,7,7,cream)+l('M'+(360+i*24)+' 138l3 -8',ink,2))+
      p('M334 37L353 19H416L435 37Z',blue)+r(378,4,12,18,copper)+optic+
      r(453,27,13,131,copper,5)+r(458,28,3,122,cream)+r(446,78,28,8,beam)
  }
  // Source plate, 1717 x 916. The water spans y=113..166 in game space.
  // Clip each prop independently, so the tide and delivery state can differ.
  const sheet={ferry:[86,8,1366,562],fresh:[20,697,470,304],
    packed:[510,692,480,308],cart:[1005,614,528,396]}
  function prop(part,x,bottom,width){
    const [u,v,w,h]=sheet[part],height=width*h/w
    return '<svg x="'+(x-width/2)+'" y="'+(bottom-height)+'" width="'+width+'" height="'+height+
      '" viewBox="'+[u,v,w,h].join(' ')+'" overflow="hidden"><image width="1536" height="1024" href="scene-freight.png"/></svg>'
  }
  function pier(t,rain,level){
    const period=daylight(t),night=period==='night',low=period!=='day'
    // A floating marker reads the same tide that the observer reports.
    const gaugeX=167,water=149-.8*(level-4)
    const tick=i=>154-8*i
    const gauge=g(gaugeX,0,o(0,172,10,2.4,'#31243d58')+
      r(-5,80,10,91,'#3c394b',2)+r(-3.8,82,7.6,86,'#fff1cd',1)+
      repeat(9,i=>r(-3.5,tick(i),5,3.3,red)+r(-3.5,tick(i)+5,2,.75,ink))+
      r(-6,80,12,2.6,'#b97b42',1.2)+r(-6,80,12,1,cream)+
      p('M-12 '+(tick(level)-2.5)+'l9 4 -9 4Z','#dc491a')+
      r(-14,tick(level)-3,3,10,gold,1)+r(-6,162,12,9,'#515658',1)+r(-6,162,12,2,'#c2b4a1'))
    const boat=prop('ferry',254,water,144)
    const stripes=repeat(48,i=>{
      const x=54+i*191%346,y=119+i*31%43
      return p('M'+x+' '+y+'l'+(4+i%13)+' -.4 -3 1Z',i%2?'#ffffffbe':'#c5fff492')
    })
    const shade=night?'#101842b9':rain?'#233d5c69':low?t>720?'#e95a3455':'#fb9b6a38':''
    const cabin=night?repeat(9,i=>g(214.6+i*9.29,water-20.8,
      r(-.6,-.6,7,9,'#ffb04a51',1.3)+r(0,0,6.3,7.2,'#ffd78bba',1)+
      r(.5,.2,5.4,1.25,'#fff8ce8f',.6)+r(3,0,.45,7,'#9449318a'))):''
    const lamps=night?
      repeat(26,i=>o(18+i*91%361,13+i*47%53,i%3?.31:.61,.55,'#f2f9ffcc'))+
      '<g class="optic">'+o(64,76,12,12,'#ffd0992e')+o(64,76,4,4,'#fff09c9f')+o(64,76,1.9,1.9,paper)+'</g>'+
      repeat(10,i=>r(345+i*43%70,100+i*19%11,1.7,2.3,'#ffd578cc'))+
      p('M453 92L463 89V113L453 114ZM468 88L479 85V109L468 111Z','#fcd2749e')+
      l('M453 101L463 99M468 98L479 95M458 91V113M474 87V110','#613c3d9c',.87)+
      repeat(9,i=>o(468,100,18+i*1.7,19+i*2,'#ffc96f05')):''
    const drops=rain?'<g class="dock-rain">'+repeat(89,i=>l('M'+(i*139%494)+' '+(i*29%277-18)+'l-2.7 8','#f0fdff99',.87))+'</g>':''
    return '<svg viewBox="0 0 480 256" class="backdrop coast wharf" aria-hidden="true" data-tide="'+level+'">'+
      '<image href="scene-wharf.png" width="480" height="256" preserveAspectRatio="xMidYMid slice"/>'+
      '<g opacity=".24" transform="translate(0 '+(water*1.31)+') scale(1 -.31)">'+boat+'</g>'+
      '<g class="swell">'+stripes+'</g><g class="ferry">'+
      o(254,water-1,72,2.8,'#0e416778')+boat+
      l('M185 '+water+'q22 -1 60 .1t81 -.9','#cff8fcd6',1)+'</g>'+
      gauge+(shade?r(0,0,480,256,shade):'')+lamps+(night?'<g class="ferry">'+cabin+'</g>':'')+drops+'</svg>'
  }
  function coast(t,rain,level,lighthouse){
    if(!lighthouse)return pier(t,rain,level)
    const boardwalk=repeat(7,i=>r(0,163+i*16,480,16,i%2?'#995745':'#b66945')+
      r(0,163+i*16,480,2,'#663e3c')+r(0,165+i*16,480,2,'#faaf697b')+
      repeat(7,j=>r((i%3)*34+j*93-27,163+i*16,2,16,'#55363a')+r(i%3*21+j*85,169+i*16,37,1,'#febb7577')))
    return '<svg viewBox="0 0 480 256" class="backdrop coast beacon" aria-hidden="true">'+
      sky(t,rain)+boardwalk+tower()+
      (daylight(t)==='night'?r(0,157,480,100,'#151d4a45'):'')+
      o(342,210,39,6,'#31213960')+'</svg>'
  }
  coast.prop=prop
  root.bayCoast=coast
})(globalThis)
