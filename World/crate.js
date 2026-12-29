// Project a folding return-crate handle about its two fixed pins. The
// preview, hand gesture and tiny carried prop share this front elevation.
(function(root){
  'use strict'
  const f=n=>Math.round(n*100)/100
  const path=(d,fill,other='')=>'<path d="'+d+'" fill="'+fill+'" '+other+'/>'
  const line=(d,stroke,w=1,extra='')=>path(d,'none','stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra)
  const rect=(x,y,w,h,r,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
  const ellipse=(x,y,a,b,color)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+color+'"/>'
  const rows=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
  function hinge(progress){
    const t=Math.min(1,Math.max(0,progress))*3.435
    const z=Math.cos(t),y=f(257-48*z-85*Math.sin(t))
    return {y,left:f(176+14*z),right:f(428-2*z),x:f(302+6*z)}
  }
  function cloth(x,y){
    let body=rect(-72,-13,144,26,7,'#623923')+rect(-73,-12,146,23,7,'url(#case-wrap)')
    body+=rows(13,i=>{
      const a=i*10-62
      return line('M'+a+' -11l-6 21','#944638',1.7)+line('M'+(a+2)+' -10l-6 18','#ffedb8',1.7)
    })
    const knot=path('M62 2Q58 17 77 33L81 23L91 27Q80 6 73 -6Z','#c45734','stroke="#673c31" stroke-width="2"')+
      line('M73 6Q74 14 83 22','#ffbb69',2)+
      path('M59 -11Q68 -21 77 -11L74 5Q72 12 57 11Z','url(#case-wrap)','stroke="#873625" stroke-width="1.7"')
    body+=knot+line('M-69 -6H53','#ffefc188',2,'stroke-dasharray="3 5"')
    return '<g data-tape="" transform="translate('+x+' '+y+')">'+body+'</g>'
  }
  function handle(progress,wrapped=false){
    const {x,y,left,right}=hinge(progress)
    const curve='M176 257L'+left+' '+y+'H'+right+'L428 257'
    const rail=line(curve,'#142e48',14)+line(curve,'#728ba0',10)+line(curve,'#e2e4db',5,'transform="translate(-1 -1)"')+
      line(curve,'#fff9d9',1.5,'transform="translate(-2 -2)"')
    const grip=rect(x-70,y-10,140,20,7,'#182f45')+rect(x-68,y-9,136,17,6,'url(#case-rubber)')+
      rows(11,i=>line('M'+f(x-55+i*11)+' '+f(y-7)+'v13','#102e44',1.2)+line('M'+f(x-53+i*11)+' '+f(y-6)+'v11','#678296',1.2))+
      rect(x-61,y-8,120,2,1,'#edfffb99')
    const shade=progress<.13||progress>.86?line(curve,'#081e3266',15,'transform="translate(1 6)"'):''
    return shade+rail+grip+(wrapped?cloth(x,y):'')
  }
  const pins=()=>[176,428].map(x=>ellipse(x,258,14,14,'#12324d')+
    ellipse(x,257,12,12,'url(#case-edge)')+ellipse(x,257,8,8,'#13405f')+
    ellipse(x,257,6,6,'#b3b7ad')+ellipse(x-1,256,4,4,'#eaf3e5')+
    line('M'+(x-2)+' 258l4 -3','#576e7e',1.8)).join('')
  function gradient(id,colors,across=false){
    return '<linearGradient id="case-'+id+'" x2="'+(across?1:0)+'" y2="'+(across?0:1)+'">'+colors.split(' ').map((c,i,all)=>
      '<stop offset="'+f(i/(all.length-1))+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'
  }
  function blueBox(progress,wrapped){
    const defs='<defs>'+
      gradient('side','142f51 2674ab 61b4d8 23739c 16385a',true)+
      gradient('body','22507b 4a99c0 3989b8 2872a4 1e5586')+
      gradient('edge','b8e1df 56a4c6 2975a5 17588d 1c4160')+
      gradient('well','0d2848 20537c 356c8e')+
      gradient('rubber','a5cbd2 356785 1c3d60 163351 29465e')+
      gradient('wrap','ffeec5 f5b764 e98c4a c8663d ad4e32')+
      '</defs>'
    const shade=ellipse(300,352,246,32,'#451c161c')+ellipse(304,353,216,24,'#431d1542')+
      path('M92 317L468 306L507 363L159 371L75 345Z','#391b164d')
    const body=path('M109 248L166 172H465L499 250L483 350Q482 361 464 362H147Q128 361 127 348Z',
      'url(#case-body)','stroke="#18314b" stroke-width="4"')+
      path('M129 347Q176 354 298 352L477 349L478 358H138Z','#132f59ab')+
      line('M147 355H464','#5294b8',2)
    const well=path('M120 246L172 176H459L485 246Z','url(#case-well)')+
      path('M182 220L448 220L465 244H164Z','#3f789c')+
      path('M176 180L184 228L151 244H127Z','#1f466c')+
      path('M456 178L448 221L469 244H484Z','#4792b3')+
      line('M182 220H447','#163959',4)+line('M182 222H446','#5790a9',1.5)+
      rows(12,i=>'<g transform="translate('+(193+i*21.2)+' 192)">'+rect(0,0,14,18,3,'#143353')+
        line('M0 4V14Q0 18 4 18H11Q14 18 14 13','#447b99',1.6)+'</g>')+
      rows(8,i=>line('M'+(186+34*i)+' 222l'+(-7+i*1.3)+' 19','#659ab58c',2))
    const rim=path('M107 244L162 170Q164 167 173 167H458Q466 167 468 172L501 246H482L451 184H181L136 244Z',
      '#519fc7','stroke="#1b4872" stroke-width="3"')+
      line('M112 244L165 172Q167 169 173 169H458Q464 169 466 174L497 244','#b0dae1',3)+
      line('M178 179H453L484 240','#286793',4)+
      line('M144 226L178 181H453L485 241','#85c6db',1.5)
    const slots=rows(12,i=>{
      const x=150+25.7*i
      return '<g transform="translate('+x+' 279) skewX('+(5-i*.9)+')">'+
        rect(-2,-1,21,52,5,'#6fb2d1')+rect(-2,-3,21,51,5,'#26608a')+
        rect(0,-1,17,49,3,'#163958')+rect(2,1,12,44,2,'#1c5073')+
        line('M0 46H17','#73b5d1',1.5)+'</g>'
    })
    const trim=rows(2,i=>'<g transform="'+(i?'translate(609 0) scale(-1 1)':'')+'">'+
      path('M113 262H140L151 355L128 353Z','url(#case-side)')+line('M122 270L136 350','#99d6e6',2)+'</g>')+
      path('M125 328H484L483 342H126Z','url(#case-edge)','stroke="#1b4872" stroke-width="2"')+
      rect(105,241,397,26,7,'url(#case-edge)')+rect(108,244,391,3,2,'#c0e1e5')+
      line('M112 267H495','#153c61',3)+line('M129 331H481','#b7e6ed',2)+
      rect(135,265,337,6,2,'#1236538c')
    const band=path('M210 272H394L392 324H212Z','#276d96','stroke="#65abc2" stroke-width="2"')+
      rect(217,278,170,39,5,'#2c7bab')+line('M223 312H378','#4b99bf',2)
    const stamp=path('M288 294l9 -15 9 15zM300 294l12 -11v11z','#ffedc7')+line('M282 298q5 -4 10 0t10 0t10 0t10 0M288 303q5 -4 10 0t10 0t10 0','#f4ecca',2.4)
    return defs+shade+body+well+rim+slots+trim+band+stamp+
      '<g data-rail="">'+handle(progress,wrapped)+'</g>'+pins()
  }
  // The same crate in the employee's hands. Avoid document-wide gradient
  // ids in crowd shots. The grip sits on the two static outer ridges.
  function small(contents=''){
    const box=path('M27 80H73L69 98H31Z','#367dae','stroke="#173b5e" stroke-width="1.4"')+
      path('M27 80L33 75H67L73 80Z','#1c486a','stroke="#7abac9" stroke-width="1"')+contents+
      rows(7,i=>rect(33+5*i,83,3.4,11,1,'#123d62'))+
      rect(26,79,48,3,1,'#8ac9d8')+rect(30,94,40,2,1,'#5a9abe')+
      line('M36 81l-1 8H65L64 81','#c2d4db',1.7)+rect(42,87,16,4,1.5,'#193d53')
    return '<g data-blue-crate="">'+box+'</g>'
  }
  function bundle(units){
    const n=Math.max(1,Math.min(12,Math.floor(units)||1)),step=18/n
    const body=line('M-4 4V1Q-4 -1 0 -1T4 1V4','#6c523e',1.6)+
      line('M-4 4V1Q-4 -1 0 -1T4 1V4','#f8dd9a',.85)+
      rect(-10,3,20,9,1,'#714938')+rect(-9.6,3.5,19.2,7.7,.8,'#d08949')+
      rows(n,i=>rect(-9+i*step,3.7,step-.38,6.9,.6,i%2?'#edb875':'#ffda90'))+
      rect(-10,4,20,1.7,.3,'#ce522d')+rect(-10,5.5,20,.5,.2,'#fff1c5')+
      rect(-3.2,4.4,6.4,4.8,.4,'#fff8d5')+line('M-1.8 7l1.3 -1.1L1 7l.8 -.7','#396268',.65)
    return '<g data-counter-goods="'+n+'">'+body+'</g>'
  }
  function held(art,rig,task,age,units){
    const place=task==='place'
    const {hand,layer}=rig(art,60,false)
    const hold=(x,y)=>[[0,x,y],[60,x,y]]
    // The left hand supports the crate while the right winds one strip
    // across the handle, pauses to press the end and takes hold again.
    const a=hand(true,hold(30,91),'','steady')
    const pickup=[[3,50,67],[5,55,63],[7,69,62],[9,87,66],[12,87,85]]
    const parcel=place?layer('parcel',bundle(units),[[0,50,67],...pickup,[60,87,85]].map(([t,x,y])=>
      [t,'translate('+x+'px,'+y+'px)'])):'<g transform="translate(50 67)">'+bundle(units)+'</g>'
    const shelf=place?rect(73,96,33,2.3,1,'#ab6a37')+rect(73,96,33,.85,.4,'#ffeeb5')+
      rect(96,98,4,4,.45,'#865936')+rect(79,97,12,3.5,.5,'#ffe7a8')+line('M81 98.5H89','#9e6547',.6):''
    const tape=[[0,0],[18,0],[21,.12],[24,.22],[26,.22],[28,.34],[31,.43],[33,.43],
      [35,.54],[38,.65],[40,.65],[43,.78],[46,.9],[48,.9],[51,1],[60,1]]
    const wrap=place?layer('binding',rect(0,-2.3,17,4.6,1,'#de7a38')+
      rows(7,i=>line('M'+(i*2.3+2)+' -1.8l-1.1 3.6','#ffe9b6',.85)),
      tape.map(([t,w])=>[t,'translate(41.5px,89px) scaleX('+w+')'])):''
    const handPath=[[0,70,91],[1.4,68,70,8],...pickup,[13,87,80,8],[15,65,78,4],[17,43,88,2],
      ...tape.slice(1,-1).map(([t,w],i)=>[t,41.5+17*w,i%3===1?86.7:90,i%3===1?10:-5]),
      [53,58,89,2],[55,64,82,9],[58,70,91],[60,70,91]]
    const b=hand(false,place?handPath:hold(70,91),'',place?'pick':'steady')
    return '<g data-handling="'+task+'" style="--beat:-'+age+'ms">'+a.arm+b.arm+shelf+small(parcel)+wrap+a.grip+b.grip+'</g>'
  }
  function tag(){
    const wave=line('M0 0q6 -6 12 0t12 0t12 0','#437e8f',2)
    return '<g data-crate-note="" transform="translate(531 264) rotate(-8)">'+
      rect(-5,7,175,95,7,'#411d1940')+
      path('M0 0H171V79L154 95H0Z','#ffefcb','stroke="#805134" stroke-width="2"')+
      path('M154 95V78H171Z','#e3b977')+rect(14,15,144,3,1,'#559e9d')+
      rows(3,i=>line('M22 '+(36+i*20)+'H145','#bb9160',1.2))+
      '<g transform="translate(92 60) rotate(-7)">'+wave+'</g>'+
      '<g transform="translate(19 -10) rotate(9)">'+rect(0,0,55,20,1,'#e6ae5fba')+
      rows(5,i=>line('M'+(4+i*10)+' 0l5 20','#fff4c76b',3))+'</g></g>'
  }
  // A pair of handwritten characters on the physical tag. Its readable
  // alternative remains normal text even with fonts or animation disabled.
  function sign(){
    return '<svg class="crateInk" aria-hidden="true" viewBox="0 0 112 55">'+
      line('M27 5Q29 16 25 42Q24 50 16 40M13 18Q11 26 4 33M35 16Q43 24 45 29M63 7L51 29Q64 32 69 40M48 19L69 16Q67 34 48 46M82 4Q86 40 67 48M71 11L77 19M73 30L81 24M91 4Q87 35 91 42Q110 51 107 33M102 11L94 18M94 25L103 33',
      '#26536a',3.1)+'</svg>'
  }
  const frames=new WeakMap()
  function interrupt(layer){
    if(frames.has(layer))cancelAnimationFrame(frames.get(layer))
    frames.delete(layer)
  }
  function animate(handleLayer,from,to){
    interrupt(handleLayer)
    const skip=root.matchMedia?.('(prefers-reduced-motion:reduce)').matches
    const start=performance.now(),duration=skip?0:Math.max(130,620*Math.abs(to-from))
    function move(now){
      frames.delete(handleLayer)
      if(!handleLayer.isConnected)return
      const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
      handleLayer.innerHTML=handle(from+(to-from)*t*t*(3-2*t))
      if(t<1)frames.set(handleLayer,requestAnimationFrame(move))
    }
    move(start)
  }
  function grip(scene,progress){
    const layer=scene.querySelector('[data-rail]')
    if(!layer)return
    if(progress!=null)animate(layer,progress,1)
    const area=scene.querySelector('[data-handle-pad]')
    if(!area)return
    let drag=null,cancel=false
    const amount=e=>Math.max(0,Math.min(1,(e.clientY-drag.y)/drag.span))
    area.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||drag)return
      interrupt(layer)
      cancel=false
      delete area.dataset.start
      drag={y:e.clientY,id:e.pointerId,span:Math.max(30,scene.clientHeight*.26)}
      area.setPointerCapture(e.pointerId)
    })
    area.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return
      drag.last=amount(e)
      layer.innerHTML=handle(drag.last)
    })
    function stop(e){
      if(drag?.id!==e.pointerId)return
      const t=e.type==='pointerup'?amount(e):drag.last||0
      cancel=e.type!=='pointerup'||Math.abs(e.clientY-drag.y)>5&&t<.6
      if(cancel)animate(layer,t,0)
      else area.dataset.start=String(t)
      drag=null
    }
    area.addEventListener('pointerup',stop)
    area.addEventListener('pointercancel',stop)
    area.addEventListener('lostpointercapture',stop)
    area.addEventListener('click',e=>{
      if(e.detail&&cancel){e.stopPropagation();e.preventDefault()}
      else if(!e.detail)area.dataset.start='0'
      cancel=false
    })
  }
  const api={hinge,blueBox,tag,sign,small,grip,held}
  if(typeof module==='object')module.exports=api
  else root.BayCrate=api
})(globalThis)
