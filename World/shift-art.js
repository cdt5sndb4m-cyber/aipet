// 工具跟随手腕，左右反转、缩放和动画节拍由公共人偶系统处理。
(function(root){
  'use strict'
  const cards=typeof module==='object'?require('./postcards.js'):root.BayCards
  const hands=typeof module==='object'?require('./hands.js'):root.BayHands
  const meals=typeof module==='object'?require('./meals.js'):root.BayMeals
  const table=typeof module==='object'?require('./bread-table'):root.BayBreadTable
  let brushId=0
  // A contact track is in the card's coordinates (x,y at the tip of
  // the brush or centre of the rubber sole). Solve the other end of
  // that same rigid grip before projecting the two sleeve bones.
  function heldTool(art,kind,seconds,keys,grip,cut,rest=0,hold=null){
    const name='desk-'+kind+'-'+(++brushId)
    const ms=seconds*1000
    const [wristX,wristY]=grip
    const wrist=keys.map(([t,x,y,degrees=0])=>{
      const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
      return [t,x+wristX*c-wristY*s,y+wristX*s+wristY*c,degrees]
    })
    const part=(bone,pixels,track,end=[38,71])=>{
      const id=name+'-'+bone
      const arm=hold&&(bone==='shoulder'||bone==='cuff')
      const at=arm?track.findIndex(([t])=>t===keys[rest][0]):rest
      const frames=track.map(([t,pose])=>(t*100/seconds).toFixed(5)+'%{transform:'+pose+'}').join('')
      const mark=bone==='cuff'&&kind==='bread'?' data-sleeve-end="'+end.join(' ')+'"':''
      return '<style>@keyframes '+id+'{'+frames+'}</style><g class="desk-joint"'+mark+' data-grip="'+bone+
        '" style="--pose:'+id+';--interval:'+ms+'ms;'+(arm?'animation-timing-function:linear;':'')+
        'transform:'+track[at][1]+'">'+pixels+'</g>'
    }
    const tool=wrist.map(([t,x,y,a])=>[t,'translate('+x.toFixed(3)+'px,'+y.toFixed(3)+'px) rotate('+a+'deg)'])
    const joints=hold?hands.forearm(wrist,hold.wrist):wrist
    if(kind==='bread')for(const j of joints){
      const x=50+(50-j[1])*.64,y=39+(j[2]-64)*.82
      j.push(...hands.tableElbow('bread',x,y))
    }
    const limbs=hold&&art.reachSleeve?art.reachSleeve(74,74,joints,part,true):
      '<g transform="translate(50 64) scale(-1.5625 1.219512) translate(-50 -39)">'+
        art.rightArm(joints,!!hold,!!hold).map(layer=>part(...layer)).join('')+'</g>'
    const object=typeof cut==='function'?cut(part):cut
    return limbs+part('wrist','<g class="bay-'+kind+'">'+object+'</g>',tool)
  }
  // Invert the chest placement to meet the lowered head.
  // The origin of the spoon is the food, not the end of the handle.
  function scoop(art,meal){
    const [lx,ly]=art.lips
    const x=50+(lx-50)/.64,y=64+(ly+1.4-39)/.82
    if(meal?.tear&&!meal.tear.still)return table.eat(art,meal,heldTool,x,y)
    const [sx,sy]=meals.pickup(meal)
    const finger=meal?.tool==='bread'
    const rest=finger?[[2.18,53,74,10],[2.65,55,83,7],[3.1,58.5,89,4],[3.6,59.5,92,4]]:
      [[2.18,58,70,3],[2.65,57,74,-6],[3.1,53,77,-8],[3.6,47,79,-8]]
    const bite=[[0,47,79,-8],[.24,sx,sy,-10],meal?[.5,sx+1,sy-1,-16]:[.5,51,79,-16],[.8,56,73,-7],
      [1.1,x+5,y+5,10],[1.37,x,y,20],[1.66,x,y,18],[1.92,x+6,y+5,14],
      ...rest]
    // Set down an empty hand between bites. The second pause is longer.
    const again=bite.map(([t,...p])=>[t+7.2,...p])
    const path=finger?[...bite,[5.6,60.5,92.5,6],[6.5,57,88,2],...again,
      [12.3,60,92,6],[14.8,60.8,93.3,7],[16.85,60,92,4],[17.46,54,85,0],[18,47,79,-8]]:
      [...bite,[5.1,50,78,-6],...again,[12,52,78,-5],[16,50,77,-5],[18,47,79,-8]]
    const spoon=art.cutout('wear-tableware',[649,242,1218,367],12.8,.68,35.4,6.8)
    const piece=meal&&meals.bite(meal),kind=meal?.tool||'spoon'
    const hold=hands.gripArt(art,false,kind)
    const palm=finger?'<g class="breadFingers"><g class="pinchBread">'+hold.palm+
      '</g><g class="relaxBread">'+hands.aligned(art,false,hold,'ease')+'</g></g>':hold.palm
    const grip=piece?.grip||[24,.8],key='bay-bite-'+(++brushId)
    // Expose the glazed spoon under the rice after a bite. Keep a single
    // handle and one wrist, including at the instant the food disappears.
    const metal=kind==='spoon'?meals.spoonBowl()+(piece?'<g clip-path="url(#'+key+'-stem)">'+spoon+'</g>':''):piece.utensil
    // The food turns with the chopstick tips, but the part hanging
    // underneath has its own pivot and settles in world vertical.
    const ready=draw=>piece?piece.sample+(piece.strands?
      draw('noodles',piece.strands,path.map(([t,,,angle])=>[t,'rotate('+-angle+'deg)'])):''):spoon
    const stem='<rect x="4" y="-5" width="32" height="12"/>'
    const held=draw=>'<defs>'+(piece&&kind==='spoon'?'<clipPath id="'+key+'-stem">'+stem+'</clipPath>':'')+
      '<clipPath id="'+key+'">'+(piece?'':stem)+'<rect class="bay-rice" x="-6" y="-7" width="'+(piece?22:10.15)+'" height="18"/></clipPath>'+
      '</defs><g data-utensil="'+kind+'" transform="translate('+-grip[0]+' '+-grip[1]+')">'+
      metal+'<g clip-path="url(#'+key+')">'+ready(draw)+'</g></g>'+palm
    return '<g class="bay-bite" data-lips="'+lx+' '+ly+'">'+heldTool(art,kind,18,path,grip,held,2,hold)+'</g>'
  }
  // Contact is at 3.48 s, once, on the second minute of this card.
  const press=[[0,94,92],[.72,94,84,4],[1.04,94,92],[1.34,94,92],
    [1.77,91,81,-5],[2.22,78,76,-8],[2.91,61,80],[3.25,61,80],[3.48,61,88],
    [3.84,61,88],[4.25,61,79],[4.94,74,76,8],[5.72,87,82,5],
    [6.34,94,92],[60,94,92]]
  const paint=[[0,24,89],[60,31,89],[120,40,89],[180,49,89],[240,58,89],[300,67,89],[360,74,89]]
  function tools(action,art,arm,hand,post){
    const {ink,dot,path}=art
    const group=(name,html)=>'<g class="bay-'+name+'">'+html+'</g>'
    const trim=(d,c,w=1.3)=>path(d,c,'stroke="'+ink+'" stroke-width="'+w+'" stroke-linejoin="round"')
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
    return ''
  }
  tools.scoop=scoop
  tools.rest=(art,bowl)=>{
    const reach=art.tableArm
    const palm=(x,y,side,angle)=>'<g transform="translate('+x+' '+y+') rotate('+(-side*angle)+') scale('+
      (side*1.23)+' .97) translate(-38.6 -72)">'+art.gesture('hand')+'</g>'
    if(!bowl){
      // Both wrists rest on the tabletop. Only the fingers fidget.
      const rest=(x,y,side,angle)=>'<g transform="translate('+x+' '+y+') scale('+side+' 1) rotate('+angle+')">'+
        '<g class="bay-fingers"><g transform="scale(1.25 1.08) translate(-38.6 -71.7)">'+art.gesture('hand')+'</g></g></g>'
      return '<ellipse cx="50" cy="91.5" rx="15" ry="2.7" fill="#552c193a"/>'+
        reach(42,87)+reach(58,89)+rest(58,89,-1,-67)+rest(42,87,1,-63)
    }
    return reach(30,90)+palm(30,90,1,85)+
      '<g class="bay-answer">'+reach(70,88)+palm(70,88,-1,92)+'</g>'+bowl
  }
  if(typeof module==='object')module.exports=tools
  else root.bayShiftArt=tools
})(globalThis)
