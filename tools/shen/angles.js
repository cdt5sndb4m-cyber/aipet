// Register the limbs once. All paintings are immutable. Put hidden fabric
// under the articulated hands and the moving hem before uploading textures.
function clothesForAngles(r,images,key=null){
  const sheets={...images}
  for(const name of ['forward','frontturn','sideturn','quarterback']){
    if(!images[name])continue
    const c=layer(684,1024)
    c.imageSmoothingQuality='high'
    c.drawImage(images[name],0,0,1024*2/3,1024)
    sheets[name]=c.canvas
  }
  for(const [deg,v] of Object.entries(calves)){
    if(key!==null&&Number(deg)!==calfAt[key])continue
    const [l,h,top]=v.limb
    const leg=layer(1536,1024)
    // Continue the actual knee cross-section into the hidden thigh. The
    // painted outline, width and lit skin must meet without a horizontal seam.
    leg.drawImage(sheets[v.source],l,top,h-l,1,l,top-100,h-l,100)
    leg.drawImage(sheets[v.source],l,top,h-l,1024-top,l,top,h-l,1024-top)
    const shadow=leg.createLinearGradient(0,top-71,0,top+19)
    shadow.addColorStop(0,'#761d32ab');shadow.addColorStop(1,'#80243d00')
    leg.globalCompositeOperation='source-atop'
    leg.fillStyle=shadow;leg.fillRect(l,top-100,h-l,119)
    if(v.source==='midturn'){
      // A soft cast shadow from the old sleeve is baked into this painting.
      const cut=leg.getImageData(l,top-100,h-l,1124-top)
      for(let p=3;p<cut.data.length;p+=4)if(cut.data[p]<80)cut.data[p]=0
      leg.putImageData(cut,l,top-100)
    }
    r.texture('shin'+deg,leg.canvas)
  }
  for(const [deg,v] of Object.entries(bodices)){
    if(key!==null&&Number(deg)!==key)continue
    const body=layer(1536,1024)
    body.drawImage(sheets[v.source],0,0)
    freeBodice(r,body,sheets,Number(deg))
    if(fins[deg])splitFin(r,body,deg)
    erase(body,v.hem+'L'+v.area[1]+' 783V1024H'+v.area[0]+'V771Z')
    r.texture('tunic'+deg,body.canvas)
  }
}
function directionCell(r,fraction,key,project,cue={}){
  const g=cue.gait||strideAt(fraction,cue)
  if(cue.foot)for(const f of g.feet)f.at=cue.foot(f,g.origin)
  if(key===90)return drawStride(r,g,project)
  const legView=calfAt[key],v=calves[legView]
  const yaw=cue.yaw??key*rad,dx=sin(yaw),depth=cos(yaw)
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
    const flip=legView===0||legView===180?1-2*j:1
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
  const cel=bodices[key]
  const {trunk,coat,arm}=upperPose(key,g,center,cel)
  if(key===15)frontFin(r,g,center,cue.tailSide??.58)
  if(fins[key])sideFin(r,g,key,trunk)
  if(rearSleeves[key]){
    for(const a of rearSleeves[key])r.grid(a.name+key,a.bounds,24,30,arm(a))
  }else if(key!==15&&armAnchors[key][1]){
    paintSleeve(r,g,false,yaw,armAnchors[key][1],.66,trunk)
  }
  r.grid('tunic'+key,[cel.area[0],0,cel.area[1],763],76,85,coat)
  if(key<=105&&g.face)drawFace(r,key,g.face,coat)
  if(key===15)paintSleeve(r,g,false,yaw,armAnchors[key][1],.66,trunk)
  if(!rearSleeves[key])paintSleeve(r,g,true,yaw,armAnchors[key][0],.66,trunk)
  if(key>=135)backSweep(r,g,cue.tailSide??tailSide(g,yaw),trunk,cel.cx)
}
// The upper body has one rigid transform. Extra motion belongs only to the
// free ends of the hair, the hem and the separated arm layers.
function upperPose(i,g,center,v){
  const sc=1519/v.foot
  const step=g.arm,wave=g.swing
  const depth=cos(i*rad)
  const shift=depth*g.neckShift
  const tilt=rad*((i<90?-1:1)*g.lean+.36*wave+.8*g.turn)
  // Register each cel on its own eye line. The two near-front drawings
  // lean into the turn even with the gait stopped. Rotate the cranium as
  // one piece, distributing the correction between chin and collar.
  const nod=rad*((v.roll||0)+g.head)-tilt
  const pivot=v.pivot??v.neck
  const base=i<=45?220:256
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
    const head=i<=45?smooth(299+18*smooth(27,58,offset)+130*strandEnd,
      256-92*smooth(32,113,offset),y):smooth(299,256,y)
    const [u,w]=rot(x-pivot,y-base,nod*head)
    const follow=head*(g.lead*2*depth-(i===30?6:0))
    const level=head*((v.level||0)-g.neckLift/sc)
    const hair=smooth(i>=165?-94:-129,i>=165?-212:-262,X)*smooth(188,355,y)*smooth(447,370,y)
    const hem=smooth(504,677,y)
    const strand=sin(g.phase-1.76+X*.009+y*.003)
    const ax=(11*g.drag-4*step*edge)*hem+hair*(12*strand+8*g.breeze-9*g.turn-30*g.between)
    const ay=(10*edge*g.swing+6*sin(2*g.phase+X*.011))*hem+hair*(12*g.drag+6*strand)
    return trunk(pivot+u+follow+ax,w+base+level+ay)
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
