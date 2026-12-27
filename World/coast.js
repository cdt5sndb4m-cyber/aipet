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
  function sky(t,rain){
    const night=t<335||t>=1155,low=t<460||t>1000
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
  function pier(level){
    const boat=p('M185 121H332L315 136H208Z',ink)+p('M188 120H329L323 126H196Z',red)+
      r(193,117,133,4,cream)+r(204,100,97,17,paper,2)+r(222,88,61,13,cream)+r(217,86,71,4,red)+
      repeat(8,i=>r(210+i*11,104,7,7,'#216079',1))+repeat(4,i=>r(228+i*13,91,9,6,ink,1))+
      r(254,66,2,20,ink)+p('M256 66L273 69L256 74Z',red)+r(294,91,9,10,ink)+r(294,89,9,4,red)+
      l('M197 117V112H204M304 117V110H317V117',cream,1.5)
    const gauge=r(349,53,15,110,ink,2)+r(351,56,11,106,paper)+
      repeat(9,i=>r(351,58+i*11,6,5,red)+r(351,64+i*11,3,1,ink))+
      p('M337 '+(148-11*level)+'l11 5 -11 5Z',gold)+r(327,152-11*level,12,2,gold)
    const hut=r(398,49,82,106,'#c8633c')+repeat(8,i=>r(400+i*12,50,2,99,'#ee9050'))+
      p('M384 53L425 21H480V53Z',ink)+p('M393 49L427 25H480V49Z','#327473')+r(386,49,94,4,cream)+
      r(409,64,45,46,ink)+r(414,69,35,34,'#ffbb64')+r(429,67,3,39,beam)+r(410,82,41,4,beam)+r(402,107,58,6,ink)
    const ring=o(45,143,26,26,ink)+o(45,143,24,24,paper)+r(39,119,12,47,red)+r(21,137,48,12,red)+o(45,143,13,13,'#365267')
    return '<g class="ferry">'+boat+'</g>'+hut+g(-143,0,gauge)+
      r(0,139,480,6,beam)+r(0,139,480,2,cream)+r(0,152,480,4,'#743e38')+
      repeat(7,i=>r(10+i*76,130,10,48,beam)+r(9+i*76,129,12,6,cream,1)+r(11+i*76,136,2,38,gold))+
      r(0,8,7,153,ink)+p('M7 8L70 17L7 33Z',paper)+p('M7 8L18 10V30L7 33ZM28 11L43 13V24L28 27Z',red)+ring+
      repeat(3,i=>l('M'+(229+i*39)+' '+(21+i%2*14)+'q6 -4 10 2q5 -7 11 -5',paper,2))
  }
  function coast(t,rain,level,lighthouse){
    const boardwalk=repeat(7,i=>r(0,163+i*16,480,16,i%2?'#995745':'#b66945')+
      r(0,163+i*16,480,2,'#663e3c')+r(0,165+i*16,480,2,'#faaf697b')+
      repeat(7,j=>r((i%3)*34+j*93-27,163+i*16,2,16,'#55363a')+r(i%3*21+j*85,169+i*16,37,1,'#febb7577')))
    return '<svg viewBox="0 0 480 256" class="backdrop coast '+(lighthouse?'beacon':'wharf')+'" aria-hidden="true">'+
      sky(t,rain)+boardwalk+(lighthouse?tower():pier(level))+
      (t<335||t>=1155?r(0,157,480,100,'#151d4a45'):'')+
      o(lighthouse?342:117,210,39,6,'#31213960')+'</svg>'
  }
  root.bayCoast=coast
})(globalThis)
