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
  const dark='#3e2729',brass='#deb067',ivory='#fff1cb'
  const types=['coffee','market','noodles','tea']
  function kind(id){
    return id==='boli92'?'coffee':id==='boli66'?'market':F.food.includes(id)?'noodles':
      id==='dengshou5'||id==='yunshang9'?'tea':''
  }
  const palettes={
    coffee:['#522626','#8b402a','#c37947','#9d3738'],
    market:['#16404c','#246b72','#499e8a','#1e746b'],
    noodles:['#4c302c','#804330','#b76b43','#273c6b'],
    tea:['#372d26','#624335','#976343','#24503c']
  }
  const glass={
    coffee:'M154 143V72C155 33 198 32 250 32S342 34 342 72V143Z',
    tea:'M175 85a65 62 0 1 0 130 0a65 62 0 1 0-130 0',
    noodles:'M0 72L73 84V134H0Z'
  }
  const bulbs={coffee:[[105,38],[241,32],[378,36]],noodles:[[105,32],[242,32],[380,32]],
    market:[[101,36],[241,36],[380,36]],tea:[[299,29]]}
  let seq=0
  function wall(theme,minute,rain){
    const name='bay-wall-'+(++seq)+'-',i=types.indexOf(theme)
    const cell=[i%2,Math.floor(i/2)]
    const night=minute<330||minute>=1140,low=minute<435||minute>=1010
    // Register the skirting board behind the standing cashier. Stretch
    // only the vacant floor to the foreground, never a piece of furniture.
    const seam=[337,322,308,305][i],edge=128,scale=edge*466/(256*seam)
    const slice=(top,h,y,height)=>'<svg x="0" y="'+y+'" width="480" height="'+height+'" viewBox="'+
      (cell[0]*836+2)+' '+(cell[1]*471+2+top)+' 832 '+h+'" preserveAspectRatio="none">'+
      '<image width="1672" height="941" href="scene-arcade.png"/></svg>'
    const scene=slice(seam,466-seam,edge-.5,256.5-edge)+slice(0,seam,0,edge)
    const view=glass[theme]
    const bulb=night||low||rain
    const id=k=>'url(#'+name+k+')'
    let exterior=''
    if(view&&bulb){
      const dy=theme==='noodles'?-13:0
      const pane=shape(view,'#fff')
      const town=night?rep(21,j=>{
        const x=theme==='noodles'?(j*79)%72:159+j*8
        return o(x,dy+115+j*67%18,1.1,.7,j%3?ivory:'#ffac4b')
      }):''
      const weather=rain?rep(32,j=>line('M'+(j*79%356)+' '+(j*133%154)+'l-3 8','#deeff375',1.2)):''
      exterior='<defs><clipPath id="'+name+'bay">'+pane+'</clipPath></defs><g clip-path="'+id('bay')+'">'+
        r(0,0,480,166,night?'#061734dc':rain?'#16456760':'#dd65365e')+town+weather+
        (night&&!rain?o(225,73,6,6,'#fffad8'):'')+
        (theme==='coffee'?line('M155 91H345M155 120H345M176 47V142M201 45V142M228 39V142M252 39V142M278 45V142M303 47V142M327 47V142','#461e1ca8',3):'')+'</g>'
    }
    const clock=theme==='coffee'?pos(114.5,58.7*scale,'<g transform="scale(1.11)">'+
      o(0,0,13,12,dark)+o(0,0,11,11,brass)+o(0,0,10,10,dark)+o(0,0,9,9,ivory)+
      rep(12,j=>'<g transform="rotate('+j*30+')">'+line('M0 -7.1V-8',dark,.9)+'</g>')+
      '<g transform="rotate('+minute*.5+')">'+line('M0 0V-4.8',dark,1.6)+'</g>'+
      '<g transform="rotate('+minute*6+')">'+line('M0 0V-7',dark,1.2)+'</g>'+o(0,0,1,1,brass)+'</g>'):''
    const glow=bulb?'<defs><radialGradient id="'+name+'lamp"><stop stop-color="#ffde9a" stop-opacity=".68"/>'+
      '<stop offset="1" stop-color="#ffc16f" stop-opacity="0"/></radialGradient></defs>'+
      bulbs[theme].map(([x,y])=>o(x,y+14,68,62,id('lamp'))+o(x,y,9,3,'#fff2bb')).join(''):''
    return '<svg class="backdrop" viewBox="0 0 480 256" aria-hidden="true" data-wall="'+theme+'">'+
      scene+(bulb?r(0,0,480,256,night?'#100f413d':rain?'#11384a29':'#ea591525'):'')+
      '<g transform="scale(1 '+scale+')">'+exterior+glow+'</g>'+clock+'</svg>'
  }
  // Keep the lip at 121 and the shelf at x=360. The sleeve solver and
  // order delivery path use those two edges even at street scale.
  function rail(theme){
    const [a,b,c]=palettes[theme]
    function strip(x,y,w){
      const n=w>120?4:1,k=(w-7)/n
      return pos(x,y,o(w/2,32,w*.52,4,'#2f181a66')+r(0,0,w,32,a,1)+r(2,2,w-4,24,b)+
        rep(n,i=>pos(4+i*k,5,r(0,0,k-2,19,a)+r(1,1,k-4,17,c)+r(2,3,k-6,15,b)+
          line('M5 14V6H'+(k-8)+'M6 16H'+(k-7),a,.85)+
          line('M5 13V6H'+(k-8),brass,.65)))+
        r(0,26,w,2,brass)+r(-3,-3,w+6,6,a,2)+r(-2,-2,w+4,2.4,c,1)+r(-1,-2,w+2,.9,ivory))
    }
    return strip(31,123,210)+strip(301,129,56)
  }
  function seat(theme,x,i){
    const [a,b,c,cloth]=palettes[theme]
    const slat=rep(5,j=>r(-19+j*9,161,3,27,b,1)+r(-19+j*9,162,1,23,c))
    return '<g data-fixture="seat'+i+'">'+pos(x,0,
      o(0,223,32,4,'#321f3677')+[-1,1].map(m=>r(m*21-2,168,5,56,a,1)+r(m*21-1,170,2,47,c)).join('')+
      slat+r(-25,158,50,9,a,4)+r(-24,159,48,6,b,3)+r(-21,160,42,1,c)+r(-26,196,52,10,a,4)+
      r(-25,195,50,8,cloth,4)+line('M-21 196H21',brass,1.2))+'</g>'
  }
  function top(theme,x){
    const [a]=palettes[theme]
    return pos(x,0,o(0,230,84,6,'#30152a4f')+
      shape('M-77 176H77L85 204H-85Z',a)+shape('M-76 177H76L83 203H-83Z','#d89960')+
      line('M-76 178H76M-80 196H80','#f9c783',1.3)+line('M-76 184H76M-82 197H82','#9a5533',.7)+
      r(-20,177,40,25,'#f2d99b')+line('M-17 177V202M17 177V202','#ab4f33',1))
  }
  function table(theme,x,teal){
    const [a,b,c,base]=palettes[theme],cloth=teal?'#226064':base
    return pos(x,0,[-68,60].map(l=>r(l,210,9,18,a,1)+r(l+2,210,2,15,c)).join('')+
      r(-82,199,164,15,a,4)+r(-80,200,160,11,b,3)+r(-85,198,170,6,a,2)+r(-84,199,168,3,c,1)+r(-82,199,164,1,'#ffe29d')+
      r(-20,198,40,22,cloth,1)+line('M-18 199V217H18V199',brass)+
      o(0,198,13,2,'#46212366')+r(-6,187,12,11,'#184c56',3)+r(-4,184,8,12,'#52a195',2)+
      line('M-3 190V194M-3 185H3','#f5f1b7',1)+
      line('M0 187L-4 174M1 187L6 176','#456648',1.5)+
      shape('M1 184Q-13 185 -11 177Q-4 176 1 184M2 183Q7 175 13 179Q10 184 2 183','#42704c')+
      o(-4,175,4,3.6,'#ffc973')+o(-4,175,1.8,1.8,'#9a5c34')+o(6,176,3.4,3,'#fff9d2')+o(6,176,1.4,1.4,'#f79546'))
  }
  function cabinet(theme,stock){
    const [a,b,c,cloth]=palettes[theme],n=Math.max(0,Math.min(15,stock|0))
    const food=theme==='coffee'||theme==='market'
    const pack=food?o(0,0,6,1.2,'#33201b8a')+
      (theme==='coffee'?shape('M-6 -3Q-7 -9 -2 -8Q1 -12 4 -8Q7 -8 6 -3Z','#e6963b')+
        line('M-4 -6L-2 -4M-1 -7L1 -5M2 -7L4 -5','#ffe2a6',1.25)+r(-6,-3,12,2,'#f7dcaa',1):
        r(-5.8,-9,11.6,9,'#f5f1dc',1)+shape('M-5 -8H5V-3H-5Z','#efa053')+
          r(-5.7,-8,3,6,'#fcda97')+r(-5.7,-3,11.4,2,cloth)) :
      o(0,-1,6,1.5,'#271e2499')+r(-5,-9,10,9,'#e9d9b3',2)+r(-6,-9,12,2,cloth,1)+
        r(-3,-5,6,4,'#c66032',1)+r(-2,-11,4,2,ivory,1)
    const shelves=rep(3,j=>pos(0,142-j*13,r(361,0,84,2.5,b)+r(362,0,82,.75,'#ffd189')))
    const goods=rep(n,i=>pos(373+i%5*15,142-13*Math.floor(i/5),pack))
    const empty=n?'':pos(403,132,r(-16,-7,32,13,ivory,1)+
      '<text y="3" font-size="9" fill="'+a+'" font-weight="bold" text-anchor="middle">售罄</text>')
    return '<g data-fixture="shelf" data-units="'+n+'">'+
      o(403,155,48,5,'#150e454d')+r(359,94,88,63,a,4)+r(361,96,84,56,c,2)+r(363,98,80,48,'#392829')+
      r(364,98,78,45,'#20353b')+r(365,99,76,2,ivory)+shelves+goods+
      shape('M364 99H389L369 145H364ZM411 99H422L401 145H390Z','#e6fff623')+r(402,99,1.5,45,'#d7ebdb69')+
      empty+r(357,144,92,10,a,2)+r(358,144,90,3,brass)+r(360,144,86,.85,ivory)+
      r(360,147,86,4,b)+r(393,148,19,2,c)+'</g>'
  }
  function ledge(){
    return shape('M254 84H304L313 105H246Z',dark)+shape('M255 85H303L311 101H248Z','#d99355')+
      line('M255 86H302M252 91H306M250 98H309','#f5cc89',1.4)+
      line('M269 86L266 98M294 86L297 98','#a85c39',.8)
  }
  function pastry(){
    return '<g data-fixture="pastry">'+pos(279,108,
      o(0,32,34,4,'#30171a55')+[-28,23].map(x=>r(x,15,5,17,dark)+r(x+1,15,2,15,'#af7949')).join('')+r(-29,-5,58,29,dark,3)+r(-26,-3,52,22,'#874631')+
      r(-24,0,48,15,'#c58953')+r(-23,1,46,14,'#85462e')+
      r(-32,-8,64,6,'#3f2427',2)+r(-31,-8,62,3,brass,2)+
      line('M-5 6H5',brass,2))+'</g>'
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
  function bar(){
    return shape('M37 90H120L132 122H28Z','#643728')+
      shape('M38 91H119L130 121H29Z','#e9a862')+
      line('M39 93H118M32 119H126','#ffda8b',1.2)+
      line('M36 99H120M34 110H120M87 92L81 121','#c47947',.65)+lip()
  }
  function lip(){
    // Beyond the kettle the rear edge runs under the barista's elbows.
    return shape('M115 99H237L244 122H101Z','#713d28')+shape('M116 101H236L242 120H103Z','#da975c')+
      line('M117 101H236M108 118H240','#fcd393',1)+
      line('M116 111H237M176 101L179 120M226 101L230 120','#9f5836',.7)+
      line('M124 114h21m32 -8h30m-24 2h14','#ffce9169',.8)
  }
  const api={kind,wall,rail,seat,top,table,cabinet,ledge,pastry,read,draw,lip,bar}
  if(node)module.exports=api
  else root.BayArcade=api
})(globalThis)
