// The same room is visible through the shop window and at the door. Only
// the wall and floor are painted. The clock, light, glass, shelf contents,
// tables and occupied workstations are independent of the background.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const F=node?require('./fixtures'):root.BayFixtures
  const bake=node?require('./bakery'):root.BayBakery
  const r=(x,y,w,h,c,a=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+a+'" fill="'+c+'"/>'
  const o=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>'
  const line=(d,c,w=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>'
  const shape=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
  const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  const pos=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
  const dark='#3e2729',ivory='#fff1cb'
  const types=['coffee','market','noodles','tea']
  function kind(id){
    return id==='boli92'?'coffee':id==='boli66'?'market':F.food.includes(id)?'noodles':
      id==='dengshou5'||id==='yunshang9'?'tea':''
  }

  function furnishing(b){
    if(b.bazaar||b.orchard)return 'produce'
    if(b.kind==='home'||b.kind==='neighbor')return 'kitchen'
    if(b.id==='zhonglou9')return 'tailor'
    if(b.id==='tushu12')return 'print'
    if(b.id==='beike6')return 'surf'
    return kind(b.id)||'workshop'
  }
  const glass={
    coffee:'M154 143V72C155 33 198 32 250 32S342 34 342 72V143Z',
    tea:'M175 85a65 62 0 1 0 130 0a65 62 0 1 0-130 0',
    noodles:'M0 72L73 84V134H0Z'
  }

  let seq=0
  function wall(theme,minute,rain,inventory){
    const name='bay-wall-'+(++seq)+'-',i=types.indexOf(theme)
    const cell=[i%2,Math.floor(i/2)]
    const phase=(node?require('./time'):root.createBayTime).daylight(minute),night=phase==='night'
    // Register the skirting board behind the standing cashier. Stretch
    // only the vacant floor to the foreground, never a piece of furniture.
    const seam=[337,322,308,305][i],edge=128,scale=edge*466/(256*seam)
    const slice=(top,h,y,height)=>'<svg x="0" y="'+y+'" width="480" height="'+height+'" viewBox="'+
      (cell[0]*836+2)+' '+(cell[1]*471+2+top)+' 832 '+h+'" preserveAspectRatio="none">'+
      '<image width="1672" height="941" href="scene-arcade'+(night?'-evening':'')+'.png"/></svg>'
    const scene=slice(seam,466-seam,edge-.5,256.5-edge)+slice(0,seam,0,edge)
    const view=glass[theme]
    const wash=rain?'#1d41613a':phase==='dawn'?'#a777a728':phase==='dusk'?'#db744629':''
    let exterior=''
    if(view&&rain){
      const drops=rep(52,j=>line('M'+(j*79%356)+' '+(j*133%154)+'l-3 8','#deeff398',1.2))
      exterior='<defs><clipPath id="'+name+'bay">'+shape(view,'#fff')+'</clipPath></defs>'+
        '<g transform="scale(1 '+scale+')" clip-path="url(#'+name+'bay)">'+
        r(0,0,480,166,'#23456650')+drops+'</g>'
    }
    const clock=theme==='coffee'?dial(114.5,58.7*scale,minute):''
    return '<svg class="backdrop" viewBox="0 0 480 256" aria-hidden="true" data-wall="'+theme+'" data-light="'+phase+'">'+
      scene+(wash?r(0,0,480,256,wash):'')+exterior+clock+
      (Number.isInteger(inventory)?cabinet(theme,inventory):'')+'</svg>'
  }
  function dial(x,y,minute){
    return pos(x,y,prop('dial',-15,-15,30,30)+
      '<g data-clock="'+minute+'" transform="rotate('+minute*.5+')">'+line('M0 1V-6',dark,1.65)+'</g>'+
      '<g transform="rotate('+minute*6+')">'+line('M0 1V-9',dark,1.1)+'</g>'+o(0,0,1.3,1.3,'#ac4937'))
  }
  // The same original watercolours furnish homes, service windows and full
  // rooms. Separate slices keep the edge of each worktop in front of a
  // standing figure while cups, tools and hands stay above the top.
  const parts={
    counter:['joinery',18,52,1218,51],rail:['joinery',18,100,1218,262],
    oak:['joinery',14,421,1226,84],table:['joinery',14,502,1226,232],
    green:['joinery',35,771,233,455],rose:['joinery',327,771,236,455],
    vase:['joinery',591,860,230,370],lemon:['joinery',844,741,398,489],
    case:['provisions',26,54,389,330],crate:['provisions',433,100,395,276],
    drawer:['provisions',861,55,368,333],bread:['provisions',17,471,391,303],
    parcel:['provisions',443,490,367,282],tin:['provisions',892,445,307,353],
    greens:['provisions',14,850,394,366],tomato:['provisions',453,875,344,325],
    carrot:['provisions',849,836,381,408],
    register:['sundries',25,7,392,401],tote:['sundries',447,9,351,396],
    espresso:['sundries',860,25,380,380],books:['sundries',9,441,402,367],
    pot:['sundries',418,430,420,363],cup:['sundries',857,474,388,304],
    board:['sundries',24,830,370,415],bag:['sundries',442,838,376,400],
    dial:['sundries',851,844,380,386],
    walnut:['bars',16,77,1222,71],mahogany:['bars',16,145,1222,249],
    planks:['bars',15,463,1224,90],pine:['bars',15,549,1224,250],
    marble:['bars',15,860,1224,78],jade:['bars',15,935,1224,249],
    shellRug:['rugs',17,108,1220,308],starRug:['rugs',17,472,1222,322],
    runner:['rugs',13,861,1228,326]
  }
  function prop(name,x,y,w,h){
    const [sheet,u,v,a,b]=parts[name]
    return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+[u,v,a,b].join(' ')+
      '" overflow="hidden" preserveAspectRatio="none"><image href="scene-'+sheet+'.png" width="1254" height="1254"/></svg>'
  }
  const counters={
    coffee:['walnut','mahogany'],tea:['walnut','mahogany'],print:['walnut','mahogany'],
    produce:['planks','pine'],workshop:['planks','pine'],surf:['planks','pine'],
    kitchen:['marble','jade'],market:['marble','jade'],noodles:['marble','jade']
  }
  // Heights measured on the painted back lip of each top. The first
  // few rows of every cut are transparent, including the pastry ledge.
  // The tailor's case is a wall fixture. A visitor browsing that rail
  // stands on the floor in front of it and keeps both feet visible.
  function rim(theme){
    const board=counters[theme]?.[0]||'counter'
    return {walnut:3.95,planks:3.9,marble:5.4,counter:5.5}[board]
  }
  function tableCut(foot){
    // The oak surface and front apron overlap at y=198..199.3. End
    // the mask inside the apron (visible to 207.2) so shins reappear
    // under the rail. A diner occupies 17.6% of the 480-unit room.
    const scale=480*.176/100
    return [177.8,201.75].map(y=>+(122+(y-foot)/scale).toFixed(3))
  }
  function workSurface(theme,spot,foot){
    const lip=rim(theme)
    const cooking=['stove','brew','kettle'].includes(spot)
    let top
    if(spot==='shelf'){
      if(theme==='tailor'||theme==='produce')return null
      top=104+lip*24/35
    }else if(spot==='pastry')top=84+5.5*20/35
    else if(cooking||['till','dock','bench','coffee'].includes(spot))top=87+lip
    else return null
    // Keep tools a hand's breadth above the board, without moving
    // the path endpoint. Body masking uses the same scale as layout.
    const scale=cooking ? .84 : Math.max(.744,Math.min(.855,(foot-top)/61))
    return {width:scale/.048,cut:+(122+(top+.25-foot)/scale).toFixed(3)}
  }
  function rail(theme,shop){
    const extension=shop&&theme!=='tailor'&&theme!=='produce'
    const front=counters[theme]?.[1]||'rail'
    return o(136,155,111,5,'#2916214d')+prop(front,26,119,220,39)+
      (extension?o(375,157,84,4,'#2916214d')+prop(front,294,125,162,34):'')
  }
  function dressing(theme){
    const rug=theme==='tailor'||theme==='workshop'?'starRug':theme==='tea'||theme==='print'?'shellRug':'runner'
    return prop(rug,93,173,294,64)
  }
  function plant(theme){
    return ['tea','tailor','surf'].includes(theme)?
      o(437,216,26,4,'#341a2952')+prop('lemon',402,128,72,90):''
  }
  function seat(theme,x,i){
    return '<g data-fixture="seat'+i+'">'+o(x,222,25,4,'#341a2947')+
      prop(i<2?'rose':'green',x-21,152,42,73)+'</g>'
  }
  function top(theme,x){
    return o(x,231,81,6,'#32152646')+prop('oak',x-86,175,172,24.3)
  }
  function table(theme,x){
    return prop('table',x-86,198,172,36)+o(x,196,12,2.1,'#4c2a2459')+prop('vase',x-12,157,24,40)
  }
  function cabinet(theme,stock){
    const n=Math.max(0,stock|0),tailor=theme==='tailor'
    const unit=theme==='coffee'?'bread':tailor?'tote':['tea','noodles'].includes(theme)?'tin':'parcel'
    const pack=tailor?prop(unit,-5,-10,10,11):unit==='tin'?prop(unit,-4,-9.5,8,10):prop(unit,-6,-9.5,12,10)
    const empty=n?'':pos(403,132,r(-16,-7,32,13,ivory,1)+
      '<text y="3" font-size="9" fill="'+dark+'" font-weight="bold" text-anchor="middle">售罄</text>')
    const goods=rep(Math.min(n,15),i=>pos(373+i%5*15,141-12*Math.floor(i/5),pack))
    const caseArt=prop('case',355,82,96,76)+goods+empty
    return '<g data-fixture="shelf" data-units="'+n+'">'+(tailor?
      '<g transform="translate(166 5) scale(.67 .69)">'+caseArt+'</g>':
      prop(counters[theme]?.[0]||'counter',294,104,162,24)+o(403,124,48,4,'#150e454d')+
      '<g transform="translate(0 -32)">'+caseArt+'</g>')+'</g>'
  }
  function ledge(){
    return prop('counter',245,84,68,20)
  }
  function pastry(){
    return '<g data-fixture="pastry">'+o(279,136,32,4,'#30171a55')+prop('drawer',245,91,68,48)+'</g>'
  }
  function cups(hand){
    const hold=[[0,32,91],[1.5,32,91],[3,39,76],[4.5,42,76],[5.7,37,78],[7.2,42,76],
      [9,38,78],[10.8,38,78],[12,40,73],[13.2,39,73],[14.8,32,91],[18,32,91]]
    const handle='<g data-cup-handle="">'+bake.part('cup',-2.6,-8,26.4,16.5)+'</g>'
    const cloth='<g data-cup-cloth="">'+bake.part('cloth',-10,-6,21,13)+'</g>'
    const b=hand(false,[[0,72,90,4],[1.5,72,90,4],[3,58,77,8],[4.5,52,76,-10],[5.7,54,80,4],
      [7.2,52,76,12],[9,54,80,-6],[10.8,56,74],[12,69,87],[13.2,71,90],[14.8,72,90],[18,72,90]],cloth,'sort')
    const a=hand(true,hold,handle,'steady')
    return o(45,99,19,3,'#70312966')+bake.part('saucer',27,90,36,11)+a.arm+b.arm+a.grip+b.grip
  }
  function stencil(hand,type,seat){
    const order=type==='ticket',empty=type==='empty',tasting=type==='tasting',ledger=type==='ledger'
    const work=order||empty
    const base=work?'#38635d':'#80452e'
    const sheet=o(50,99,30,3,'#62341455')+bake.part('pad',20,73,60,28)
    const notes=rep(3,i=>line('M'+(tasting?54:37)+' '+(83+i*3.4)+'q2 -2 3 .1t3 0t3 0h2',base,.65))
    const mark=tasting?bake.part('study',31,82,21,10)+notes:
      ledger?notes+rep(3,i=>line('M53 '+(83+i*3.4)+'h5m3 0h4',base,.65)):work?empty?
      line('M41 82L57 91M41 91L57 82','#b83b29',2.7):
      [0,1].map(i=>r(35+13*i,81,10,10,'#e4c089',1)+r(36+13*i,82,8,8,(seat>>1)===i?'#287d70':ivory,1)).join('')+
        line('M62 83H68M62 86H68M62 89H68',base,1):
      type==='braid'?'<g data-braid="">'+bake.part('study',31,80,36,14)+'</g>':
        '<g data-crescent="">'+bake.part('moons',31,80,36,14)+'</g>'
    // The tip is the moving origin. A fixed offset on the pencil is
    // gripped throughout the trace and while the hand hovers in review.
    const trace=[[0,61,80],[2,61,80],[3,38,84],[4,42,91],[5,45,84],
      [6,49,90],[7,52,84],[8,56,90],[9,59,83],[10,65,80],
      [11,61,88],[12,64,91],[13,69,84],[15,61,80],[18,61,80]]
    const off=[8,-8]
    const a=hand(true,[[0,28,91],[2,28,91],[4,30,85],[8,30,85],[10,28,91],[18,28,91]],'','steady')
    const b=hand(false,trace.map(([t,x,y])=>[t,x+off[0],y+off[1]]),
      '<g data-pencil-tip="">'+bake.pencil()+'</g>','pick')
    return sheet+mark+a.arm+b.arm+a.grip+b.grip
  }
  function sketch(art,rig,{taste,model,minute}){
    const {hand}=rig(art,60,false)
    const sheet=o(50,99,30,3,'#62341455')+bake.part('pad',20,73,60,28)
    const left=hand(true,[[0,27,91],[7,28,93],[19,29,88],[31,28,91],[44,27,94],[57,27,91],[60,27,91]],'','steady')
    const trace=[]
    if(minute<3){
      const reverse=minute===1
      const x=i=>reverse?67-i*3:31+i*3
      const y=80+minute*5
      trace.push([0,x(0),minute===0?85:y])
      for(let j=0;j<12;j++){
        const t=j*5
        trace.push([t+1.5,x(j)+.9,y+3.4],[t+2.55,x(j+.7),y+.5+j%3*.4],
          [t+3.5,x(j+.4),y+2],[t+5,x(j+1),y+(minute===2?4:5)])
      }
    }else{
      // Each stroke reaches its corner at the instant its ink appears.
      const {points}=bake.star(taste),[x,y]=points[0]
      trace.push([0,67,94],[2,69,91],[5,55,76])
      for(let j=0;j<=5;j++)trace.push([8+5*j,...points[j%5]])
      trace.push([34,x,y],[35.6,x+4,y-2],[37,x+7,y-2],[41,65,80],[46,72,89],[55,72,90],[60,72,89])
    }
    const right=hand(false,trace.map(([t,x,y])=>[t,x+8,y-8]),
      '<g data-pencil-tip="">'+bake.pencil()+'</g>','pick')
    return sheet+bake.illustration(model,taste,minute)+left.arm+right.arm+left.grip+right.grip
  }
  function read(state){
    if(state.task!=='write'||state.site!=='boli92')return null
    const type=state.desk
    if(state.spot==='bench'&&['tasting','ledger'].includes(type))return {type}
    if(state.spot==='pastry'&&type==='crumbNote'){
      const {model,taste,minuteOnCard:minute}=state
      if(!['recipe','loaf'].includes(model)||!['crust','crumb'].includes(taste)||
        !Number.isInteger(minute)||minute<0||minute>3)return null
      return {type,taste,model,minute}
    }
    if(state.spot==='pastry'&&['braid','crescent'].includes(type))return {type}
    if(state.spot==='coffee'&&['empty','cup','ticket'].includes(type)){
      if(type==='ticket'&&(!Number.isInteger(state.seat)||state.seat<0||state.seat>3))return null
      return {type,seat:state.seat}
    }
    return null
  }
  function draw(art,rig,task){
    const {type,seat}=task
    if(type==='crumbNote')return '<g data-cafe-work="crumbNote">'+sketch(art,rig,task)+'</g>'
    const {hand}=rig(art,18)
    return '<g data-cafe-work="'+type+'"'+(type==='ticket'?' data-check-seat="'+seat+'"':'')+'>'+
      (type==='cup'?cups(hand):stencil(hand,type,seat))+'</g>'
  }
  function bar(theme){
    return prop(counters[theme]?.[0]||'counter',26,87,220,35)
  }
  const api={kind,furnishing,wall,workSurface,rim,tableCut,rail,dressing,plant,seat,top,table,cabinet,ledge,pastry,read,draw,bar,prop,dial}
  if(node)module.exports=api
  else root.BayArcade=api
})(globalThis)
