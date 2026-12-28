// Coordinates in the new 1024px tall turn cels. Separate the calf from the
// ruffles and extend its hidden end behind the front of the skirt.
const views={
  0:{source:'forward',limb:[249,322,714,284,886,1015,292]},
  3.5:{source:'rearwind',limb:[356,447,722,392,887,1010,389]},
  1:{source:'midturn',limb:[443,603,735,503,894,1010,486],cx:441,foot:1010,area:[54,763],
     scallop:'M328 730 L361 722 L381 723 L391 692 L419 695 L414 715 L443 728 L456 725 L489 720 L522 715 L555 736'},
  3:{source:'back',limb:[1130,1270,728,1176,895,1011,1191],cx:1158,foot:1011,area:[781,1490],
     scallop:'M1024 724 L1057 712 L1087 711 L1089 701 L1114 711 L1110 718 L1156 721 L1174 714 L1223 716 L1247 730'},
  4:{source:'back',limb:[214,319,726,269,893,1013,275],cx:318,foot:1013,area:[0,737],
     scallop:'M213 736 L243 713 L270 713 L277 711 L292 715 L315 715 L335 717 L355 713 L365 715 L389 713 L415 732'}
}
// Align each cel on the crown, not the asymmetric skirt silhouette.
// cx sets its walking line, neck is the local head pivot.
const turns={
  2.5:{cx:463,neck:483,foot:1010,area:[74,709],edge:'M297 726L354 707L370 696L402 712L445 705L461 711L508 698L529 716L586 715'},
  3.5:{cx:372,neck:365,foot:1009,area:[28,677],edge:'M221 738L247 704L265 710L289 707L323 711L360 713L389 707L423 713L475 725'},
  .5:{cx:448,neck:475,foot:1014,area:[38,753],edge:'M321 734L367 731L388 694L417 702L427 700L429 723L485 724L515 719L546 725'},
  1.5:{cx:1146,neck:1194,foot:1014,area:[779,1450],edge:'M1010 745L1085 741L1102 718L1130 728L1163 732L1192 726L1232 730L1255 734'}
}
function clothesForAngles(r,images){
  const sheets={...images}
  for(const name of ['forward','rearwind']){
    const c=layer(684,1024)
    c.imageSmoothingQuality='high'
    c.drawImage(images[name],0,0,1024*2/3,1024)
    sheets[name]=c.canvas
  }
  for(const [key,v] of Object.entries(turns)){
    const body=layer(1536,1024)
    const n=Number(key)
    if(n<2){
      body.drawImage(images.turnright,0,0)
      freeTurn(body,n,images.midturn)
    }else{
      body.drawImage(n===2.5?images.rearturn:sheets.rearwind,0,0)
      rearClothes(body,n)
    }
    body.globalCompositeOperation='destination-out'
    shape(body,v.edge+'L'+v.area[1]+' 763V1024H'+v.area[0]+'V762Z','#000')
    body.globalCompositeOperation='destination-over'
    shape(body,'M'+(v.cx-106)+' 674h210v40q-38 21 -84 10q-46 10 -126 -7Z','#b3a6ba')
    r.texture('pivot'+key,body.canvas)
  }
  for(const [i,v] of Object.entries(views)){
    const source=sheets[v.source]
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
    if(i==='1')freeThreeQuarter(body,source)
    if(i==='3')freeRear(body)
    if(i==='4'){releaseTail(body,source);splitRear(r,body.canvas,body)}
    body.globalCompositeOperation='destination-out'
    shape(body,v.scallop+'L'+v.area[1]+' 783V1024H'+v.area[0]+'V771Z','#000')
    body.globalCompositeOperation='destination-over'
    const a=v.cx
    const edge='M'+(a-143)+' 681h286l-42 35 q-20 16 -43 4 q-22 12 -47 0 q-30 15 -60 0 q-29 14 -53 -4Z'
    shape(body,edge,'#ac9bb0');line(body,edge,'#8b7385',1.4)
    r.texture('tunic'+i,body.canvas)
  }
}
function directionCell(r,fraction,i,project,cue={}){
  const g=strideAt(fraction,cue)
  if(cue?.foot)for(const f of g.feet)f.at=cue.foot(f,g.origin)
  if(i===2)return drawStride(r,g,project)
  const key=cue.key??i,middle=turns[key]
  const legView=middle?(key<2?1:key===3.5?3.5:3):i
  const v=views[legView],yaw=cue.yaw??key*PI*.25,dx=sin(yaw),depth=cos(yaw)
  const shift=depth*g.hipShift
  const [l,h,top,ax,ay,foot,kx]=v.limb
  const sc=1519/foot
  const positions=g.feet.map((f,j)=>{
    const side=j===0?-1:1
    const front=f.at?f.at[1]:depth*(f.x-g.origin)-dx*side*52
    const width=depth*side*54
    const footX=f.at?f.at[0]+dx*(f.sole[0]-f.x):dx*(f.sole[0]-g.origin)+width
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
    const flip=legView===0||legView===4?1-2*j:1
    const length=Math.hypot(ankleX-kneeX,ankleY-kneeY)
    const knee=atan2(ankleY-kneeY,ankleX-kneeX)-PI/2
    const footScale=1+front*.00024
    const upperX=depth*side*61+shift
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
  for(const f of positions)r.grid('shin'+legView,[l,top-100,h,1024],16,43,leg(f))
  if(key===0)return walkFront(r,g,center,cue)
  const {trunk,coat,arm}=upperPose(key,g,center,middle||v)
  if(key===4){
    for(const a of rearSleeves)r.grid(a.name,a.bounds,24,30,arm(a))
  }else if(key!==3.5){
    paintSleeve(r,g,false,yaw,armAnchors[key][1],.66,trunk)
  }
  if(middle)r.grid('pivot'+key,[middle.area[0],0,middle.area[1],763],76,85,coat)
  else r.grid('tunic'+key,[v.area[0],0,v.area[1],763],76,85,coat)
  if(key<=2.5&&g.face)drawFace(r,key,g.face,coat)
  if(key!==4)paintSleeve(r,g,true,yaw,armAnchors[key][0],.66,trunk)
  else backSweep(r,g,cue.tailSide??1,trunk)
}
// The upper body has one rigid transform. Extra motion belongs only to the
// free ends of the hair, the hem and the separated arm layers.
function upperPose(i,g,center,v){
  const sc=1519/v.foot
  const step=g.arm,wave=g.swing
  const depth=cos(i*PI/4)
  const shift=depth*g.neckShift
  const tilt=rad*((i<2?-1:1)*g.lean+.36*wave+.8*g.turn)
  const neck=v.neck??(i===1?477:i===3?1194:317)
  // Register each cel on its own eye line. The two near-front drawings
  // lean into the turn even with the gait stopped. Rotate the cranium as
  // one piece, distributing the correction between chin and collar.
  const correction=i===.5?12.3:i===1?11.9:i===1.5?1.3:0
  const nod=rad*(correction+g.head)-tilt
  const pivot=i===.5?491:i===1?487:neck
  const base=i<1.5?220:256
  function trunk(x,y){
    const [u,w]=rot(x-v.cx,y-base,tilt)
    return center(u*sc+shift,(w+base)*sc+g.settle)
  }
  function coat(x,y){
    const X=x-v.cx
    const edge=clamp(X/208,-1,1)
    // The locks beyond the jaw settle along their length. Keeping the same
    // short neck blend all the way to a loose tip folds it into the collar.
    const offset=abs(x-pivot),strandEnd=smooth(52,110,x-pivot)
    const head=i<1.5?smooth(299+18*smooth(27,58,offset)+130*strandEnd,
      256-92*smooth(32,113,offset),y):smooth(299,256,y)
    const [u,w]=rot(x-pivot,y-base,nod*head)
    const follow=head*(g.lead*2*depth-(i===.5?6:0))
    const level=head*((i===.5?2:i===1?5:i===2.5?6:0)-g.neckLift/sc)
    const hair=smooth(i===4?-94:-129,i===4?-212:-262,X)*smooth(188,355,y)*smooth(447,370,y)
    const hem=smooth(504,677,y)
    const tail=smooth(-127,-240,X)*smooth(412,461,y)*smooth(630,501,y)
    const strand=sin(g.phase-1.76+X*.009+y*.003)
    const ax=(11*g.drag-4*step*edge)*hem+hair*(12*strand+8*g.breeze-9*g.turn-30*g.between)
    const ay=(10*edge*g.swing+6*sin(2*g.phase+X*.011))*hem+hair*(12*g.drag+6*strand)
    const [tx,ty]=rot(pivot+u+follow-v.cx+132+ax,w+base-590+level+ay,tail*(.176*sin(g.phase-1.44)+.055*g.breeze))
    return trunk(tx+v.cx-132,ty+590)
  }
  function arm({pivot:[px,py],swing,wrist}){
    const a=rad*swing*(.68*g.arm+.32*cos(g.phase-.76))
    return (x,y)=>{
      if(wrist){
        const [wx,wy,bend,side]=wrist
        const [dx,dy]=rot(x-wx,y-wy,rad*bend*cos(g.phase-.81)*smooth(-12,16,side?x-wx:y-wy))
        x=wx+dx;y=wy+dy
      }
      const [u,w]=rot(x-px,y-py,a)
      return trunk(px+u,py+w)
    }
  }
  return {trunk,coat,arm}
}
