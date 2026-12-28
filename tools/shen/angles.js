// Coordinates in the new 1024px tall turn cels. Separate the calf from the
// ruffles and extend its hidden end behind the front of the skirt.
const views={
  0:{source:'turnleft',limb:[888,992,732,934,889,1009,969]},
  1:{source:'midturn',limb:[443,603,735,503,894,1010,486],cx:441,foot:1010,area:[54,763],
     scallop:'M328 730 L361 722 L381 723 L391 692 L419 695 L414 715 L443 728 L456 725 L489 720 L522 715 L555 736'},
  3:{source:'back',limb:[1130,1270,728,1176,895,1011,1191],cx:1145,foot:1011,area:[781,1490],
     scallop:'M1024 724 L1057 712 L1087 711 L1089 701 L1114 711 L1110 718 L1156 721 L1174 714 L1223 716 L1247 730'},
  4:{source:'back',limb:[214,319,726,269,893,1013,275],cx:318,foot:1013,area:[0,737],
     scallop:'M213 736 L243 713 L270 713 L277 711 L292 715 L315 715 L335 717 L355 713 L365 715 L389 713 L415 732'}
}
function clothesForAngles(r,images){
  for(const [i,v] of Object.entries(views)){
    const source=images[v.source]
    const [l,h,top,ax,ay,foot,kx]=v.limb
    const leg=layer(1536,1024)
    const grad=leg.createLinearGradient(0,top-43,0,top+19)
    grad.addColorStop(0,'#b77269');grad.addColorStop(.65,'#db958c');grad.addColorStop(1,'#f4bdb2')
    const d='M'+(kx-29)+' '+(top+3)+'l-8 -104h73l-8 104Z'
    shape(leg,d,grad);line(leg,d,'#885558',1.26)
    leg.clearRect(l,top,h-l,1024-top);leg.drawImage(source,l,top,h-l,1024-top,l,top,h-l,1024-top)
    r.texture('shin'+i,leg.canvas)
    if(!v.scallop)continue
    const body=layer(1536,1024)
    body.drawImage(source,0,0)
    body.globalCompositeOperation='destination-out'
    shape(body,v.scallop+'L'+v.area[1]+' 783V1024H'+v.area[0]+'V771Z','#000')
    body.globalCompositeOperation='destination-over'
    const a=v.cx
    const edge='M'+(a-143)+' 681h286l-42 35 q-20 16 -43 4 q-22 12 -47 0 q-30 15 -60 0 q-29 14 -53 -4Z'
    shape(body,edge,'#ac9bb0');line(body,edge,'#8b7385',1.4)
    r.texture('tunic'+i,body.canvas)
  }
}
function directionCell(r,fraction,i,project){
  const g=strideAt(fraction)
  if(i===2)return drawStride(r,g,project)
  const v=views[i],yaw=i*PI*.25,dx=sin(yaw),depth=cos(yaw)
  const step=cos(g.phase),spring=sin(g.phase*2-.6)
  const shift=depth*17*sin(g.phase+.06)
  const [l,h,top,ax,ay,foot,kx]=v.limb
  const sc=1519/foot
  const positions=g.feet.map((f,j)=>{
    const side=j===0?-1:1
    const front=depth*(f.x-g.origin)-dx*side*52
    const width=depth*side*67
    const footX=dx*(f.sole[0]-g.origin)+width
    const footY=f.sole[1]-f.lane+.235*front
    const angle=f.pitch*dx
    const ankleX=footX+sin(angle)*(foot-ay)*sc
    const ankleY=footY-cos(angle)*(foot-ay)*sc
    const kneeX=dx*(f.knee[0]-g.origin)+width*.75+shift*.65
    const kneeY=f.knee[1]-f.lane+.145*(depth*(f.knee[0]-g.origin)-dx*side*52)
    return {j,side,front,ankleX,ankleY,kneeX,kneeY,angle,heel:f.pitch}
  }).sort((a,b)=>a.front-b.front)
  const center=project
  function leg(q){
    const {j,side,front,ankleX,ankleY,kneeX,kneeY,angle,heel}=q
    const flip=i===0||i===4?1-2*j:1
    const length=Math.hypot(ankleX-kneeX,ankleY-kneeY)
    const knee=atan2(ankleY-kneeY,ankleX-kneeX)-PI/2
    const footScale=1+front*.00024
    const upperX=depth*side*69+shift
    return (x,y)=>{
      const along=(ay-y)/(ay-top+18)
      const w=smooth(ay-48,ay-1,y)
      const u=(x-mix(ax,kx,clamp(along)))*sc*flip
      const z=smooth(top+12,top-58,y)
      const [px,py]=rot(u,-along*length,knee)
      const raise=max(0,heel)*abs(depth)
      const [fx,fy]=rot((x-ax)*sc*flip*footScale,(y-ay)*sc*(1-.46*raise),angle)
      const X=ankleX+mix(px,fx,w),Y=ankleY+mix(py,fy,w)
      const [sx,sy]=center(mix(X,upperX+u,z*.42),Y)
      return [sx,sy,.92+.08*smooth(-83,47,front)]
    }
  }
  for(const f of positions)r.grid('shin'+i,[l,top-100,h,1024],16,43,leg(f))
  if(i===0){
    const p={up:0,nod:0,notice:0,pitch:0,bob:0,reach:0}
    Object.assign(p,{secondary:1,hipX:0,roll:rad*(9+2.7*step),lean:rad*(-2*step),yaw:.042*sin(g.phase),
      wave:step,hair:10*step,lock:6*spring,fin:.092*step,tailFlex:.12*sin(g.phase-.55),
      shoulder:rad*10*step,fore:rad*(12+14*step),wrist:rad*8*sin(g.phase-.7)})
    p.t=fraction*8
    const a=rig(p,(x,y)=>center((x-618)*1.222+shift,1519+(y-1242)*1.222+g.bob*.88))
    r.grid('tail',[815,404,1110,868],26,34,a.tail)
    r.grid('inner',[437,787,752,986],22,19,a.deform)
    r.grid('top',[180,0,1110,998],83,93,a.deform)
    r.grid('joint',[722,475,850,615],24,24,a.upper)
    r.grid('front',[730,488,972,748],24,32,a.lower)
    return
  }
  function coat(x,y){
    const X=x-v.cx
    const edge=clamp(X/208,-1,1)
    const skirt=smooth(418,658,y)
    const head=smooth(342,224,y)
    const hair=smooth(112,321,y)*smooth(478,349,y)
    const tail=smooth(-105,-242,X)*smooth(380,444,y)*smooth(630,474,y)
    const limb=bell(y,507,88)*smooth(33,133,abs(X))
    const a=head*.033*sin(g.phase+.48)+depth*.022*step*smooth(564,308,y)
    const [u,w]=rot(X,y-363,a)
    const ax=13*hair*sin(g.phase+y*.016)+skirt*(7*sin(g.phase-.8)-6*step*edge)
    const ay=skirt*(9*edge*step+5*sin(g.phase*2+X*.02))
    const x1=u+ax+limb*step*(i===3?27:-17)*edge+5*spring*smooth(140,44,y)
    const y1=w+363+ay+limb*edge*step*14+hair*6*sin(g.phase+X*.025)
    const [tx,ty]=rot(x1+132,y1-590,tail*.15*sin(g.phase-.73))
    return center((tx-132)*sc+shift,(ty+590)*sc+g.bob*.84)
  }
  r.grid('tunic'+i,[v.area[0],0,v.area[1],763],76,85,coat)
}
