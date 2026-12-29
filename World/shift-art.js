// 工具跟随手腕，左右反转、缩放和动画节拍由公共人偶系统处理。
(function(root){
  'use strict'
  const cards=typeof module==='object'?require('./postcards.js'):root.BayCards
  let brushId=0
  // A contact track is in the card's coordinates (x,y at the tip of
  // the brush or centre of the rubber sole). Solve the other end of
  // that same rigid grip before projecting the two sleeve bones.
  function heldTool(art,kind,seconds,keys,grip,cut,rest=0){
    const name='desk-'+kind+'-'+(++brushId)
    const ms=seconds*1000
    const [wristX,wristY]=grip
    const wrist=keys.map(([t,x,y,degrees=0])=>{
      const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
      return [t,x+wristX*c-wristY*s,y+wristX*s+wristY*c,degrees]
    })
    const part=(bone,pixels,track)=>{
      const id=name+'-'+bone
      const frames=track.map(([t,pose])=>(t*100/seconds).toFixed(5)+'%{transform:'+pose+'}').join('')
      return '<style>@keyframes '+id+'{'+frames+'}</style><g class="desk-joint" data-grip="'+bone+
        '" style="--pose:'+id+';--interval:'+ms+'ms;transform:'+track[rest][1]+'">'+pixels+'</g>'
    }
    const tool=wrist.map(([t,x,y,a])=>[t,'translate('+x.toFixed(3)+'px,'+y.toFixed(3)+'px) rotate('+a+'deg)'])
    const limbs=art.rightArm(wrist).map(layer=>part(...layer)).join('')
    return '<g transform="translate(50 64) scale(-1.5625 1.219512) translate(-50 -39)">'+limbs+'</g>'+
      part('wrist','<g class="bay-'+kind+'">'+cut+'</g>',tool)
  }
  // Contact is at 3.48 s, once, on the second minute of this card.
  const press=[[0,94,92],[.72,94,84,4],[1.04,94,92],[1.34,94,92],
    [1.77,91,81,-5],[2.22,78,76,-8],[2.91,61,80],[3.25,61,80],[3.48,61,88],
    [3.84,61,88],[4.25,61,79],[4.94,74,76,8],[5.72,87,82,5],
    [6.34,94,92],[60,94,92]]
  const paint=[[0,24,89],[60,31,89],[120,40,89],[180,49,89],[240,58,89],[300,67,89],[360,74,89]]
  function tools(action,art,arm,hand,post){
    const {ink,paper,dot,line,path}=art
    const group=(name,html)=>'<g class="bay-'+name+'">'+html+'</g>'
    const trim=(d,c,w=1.3)=>path(d,c,'stroke="'+ink+'" stroke-width="'+w+'" stroke-linejoin="round"')
    const brass='#eea744',gold='#ffe792',teal='#246375',board='#b25c33'
    const gear=(part,x,y,w,h)=>art.cutout('wear-nautical',part,x,y,w,h)
    const book=(x,y,w,h)=>gear([75,118,570,359],x,y,w,h)
    if(post?.stage==='check'||action==='stamp'||action==='brush'){
      const id=post?.author||'bookplate'
      const age=post?.subminute||0
      const printing=post?.stage==='paint'
      const wet=printing?Math.min(1,(post.minute+age/60000)/post.span):1
      const key='post-wash-'+(++brushId)
      const mask=printing?'<defs><clipPath id="'+key+'"><rect class="desk-wash" x="21" y="76" width="56" height="21" transform="translate(21 0) scale('+wet+' 1) translate(-21 0)"/></clipPath></defs>':''
      const postcard=trim('M19 75H79V98H19Z','#fff3d8',1)+mask+
        '<g'+(printing?' clip-path="url(#'+key+')"':'')+'>'+cards.painting(id,21,76,56,21)+'</g>'
      const asset=(area,x,y,w,h)=>art.cutout('wear-correspondence',area,x,y,w,h)
      const holding=()=>asset([54,788,538,1125],22.5,88.2,17.5,10.1)
      const left=()=>arm(15,88.3)+postcard+holding()
      const clock=(body,ms=age)=>'<g data-stationery="'+(post?.stage||action)+'" style="--beat:-'+Math.floor(ms)+'ms">'+body+'</g>'
      if(post?.stage==='check'){
        return clock(left()+arm(85,88.3)+group('check-name','<g transform="translate(100 0) scale(-1 1)">'+holding()+'</g>'))
      }
      if(action==='stamp'){
        const stamp='<defs><clipPath id="'+key+'"><path d="M-17-6H-2L-2-2Q2-1 3 3V21H-17Z"/></clipPath></defs>'+
          '<g clip-path="url(#'+key+')">'+asset([139,45,539,642],-4.2,6,18.8,22.09)+'</g>'
        const imprint='<g class="desk-imprint" opacity="'+(age>=3480?1:0)+'">'+
          dot(61,88,9,'#fff4d6',7.4)+'<g transform="translate(61 88) scale(1 .8)">'+cards.seal(0,0,8.7)+'</g></g>'
        const work=heldTool(art,'postmark',60,press,[6.51,-16.235],stamp,13)
        const sort='<g class="mail-work" opacity="'+(age<7200?1:0)+'">'+
          '<g class="mail-file">'+postcard+imprint+'</g>'+
          '<g class="mail-hand">'+arm(15,88.3)+holding()+'</g>'+work+'</g>'
        const entry='<g class="mail-entry" opacity="'+(age>=7200?1:0)+'">'+tools('write',art,arm,hand)+'</g>'
        return clock(sort+entry)
      }
      const brush=asset([706,33,1230,648],-8.75,5.56,26.2,25.83)
      const stroke=printing?paint:[[0,49,89],[360,49,89]]
      return clock(left()+heldTool(art,'pencil',360,stroke,[21.15,-17.892],brush,printing?post.minute:0),
        printing?post.minute*60000+age:age)
    }
    if(action==='write'){
      const pencil=gear([681,201,1178,262],70,79,32,3.35)
      return arm(32,91)+arm(68,80)+group('pencil','<g transform="rotate(-34 70 79)">'+pencil+'</g>'+hand(68,80,-23))+
        book(50,90,44,17.5)+hand(32,91,12)
    }
    if(action==='scope'){
      const scope=gear([55,538,588,708],78.5,46,44,11)
      return arm(31,90)+book(35,90,32,14)+hand(28,91)+
        group('telescope',arm(76,51)+scope+hand(76,51,29))
    }
    if(action==='light'){
      const lamp=group('wick',dot(81,91,18,'#ffbd355e')+dot(81,91,14,'#ffe67283'))+
        gear([211,838,423,1215],81,83,29,42)+group('wick',dot(81,90,6,'#ffefafa6'))
      return arm(22,89)+hand(22,89)+arm(81,64)+group('lantern',lamp)+hand(81,64)
    }
    const plank=trim('M17 82L79 82L90 92L87 98H14L11 92Z',board)+path('M17 84H79L86 91H15Z','#efae62')+
      line('M14 93H88',gold,1.9)
    if(action==='knead'){
      const dough=trim('M27 88Q27 74 45 77Q52 72 59 76Q74 75 75 87Q63 94 27 88Z','#ffdea1')+
        line('M31 85Q35 77 46 80M50 78Q59 76 62 80',paper,2.3)
      return plank+group('dough',dough)+
        group('knead',arm(40,80)+arm(61,81)+hand(40,80)+hand(61,81))+
        group('flour',dot(22,86,1.1,paper)+dot(24,80,1.4,paper)+dot(74,81,1.1,paper)+dot(77,78,1.2,paper))
    }
    const bread=trim('M22 88Q18 76 31 74Q37 68 46 73Q52 67 61 72Q72 66 79 78Q83 87 72 90L27 91Z','#d8752e')+
      [29,42,55,68].map(x=>line('M'+x+' 77q8 -6 10 4l-8 4',gold,3.4)).join('')+
      line('M26 87Q55 92 74 87','#ac4c28',1.6)
    if(action==='oven'){
      const oven=trim('M15 70H85V98H15Z',teal)+trim('M19 74H72V94H19Z',ink)+
        group('wick',path('M22 78H70V92H22Z','#e58332'))+
        '<g transform="translate(15 32) scale(.62)">'+bread+'</g>'+
        dot(78,78,3,gold)+dot(78,87,3,brass)+line('M25 75H67',paper,2.2)
      return arm(17,85)+arm(83,85)+oven+hand(17,85)+hand(83,85)
    }
    return group('crate',arm(21,94)+arm(79,94)+plank+bread+hand(21,94)+hand(79,94)+
      group('steam',line('M40 70Q35 66 41 61M55 67Q50 64 55 59',paper,1.73)))
  }
  if(typeof module==='object')module.exports=tools
  else root.bayShiftArt=tools
})(globalThis)
