// One isolated fin travels behind the apron when facing us. The separate
// rear flukes and stalk swing past the hem as the path crosses due north.
const rearOutline='M14 377H58L94 428L147 411L177 405L175 459L119 508Q133 572 231 529L258 534L200 576L161 614L118 618L41 582Z'
function prepareFin(r,images){
  const c=layer(1536,1024)
  c.clip(new Path2D('M79 437L117 438L178 474L218 453L239 451L249 480L221 535Q205 581 263 578L272 589L246 641H133L135 532L76 477Z'))
  c.drawImage(images.turnright,0,0)
  r.texture('fluke',c.canvas)
  const rear=layer(1536,1024)
  rear.clip(new Path2D(rearOutline))
  rear.drawImage(images.back,0,0)
  r.texture('rearFin',rear.canvas)
  const stalk=layer(96,288)
  const ink=stalk.createLinearGradient(0,0,96,0)
  for(const [p,color] of [[0,'#201b34'],[.04,'#7876a8'],[.13,'#545789'],[.54,'#494d7b'],
      [.7,'#696fa0'],[.72,'#9eadd3'],[.92,'#adbcde'],[.97,'#939abc'],[1,'#30264b']])ink.addColorStop(p,color)
  stalk.fillStyle=ink;stalk.fillRect(0,0,96,288)
  for(let i=1;i<14;i++){
    stalk.fillStyle='#c7dcff66'
    stalk.beginPath();stalk.arc(44+9*sin(i*7),14*i,i%3+1,0,tau);stalk.fill()
  }
  r.texture('stalk',stalk.canvas)
}
function releaseTail(c,art){
  c.save()
  c.clip(new Path2D(rearOutline))
  c.clearRect(0,0,255,640)
  c.translate(637,0);c.scale(-1,1)
  c.drawImage(art,322,0,326,721,322,0,326,721)
  c.restore()
}
function backSweep(r,g,side,place){
  const arc=1-side*side
  const fx=318-side*224,fy=494+129*arc+6*g.drag
  const rotate=rad*(4*g.swing+8*(side-1))
  const bx=318-80*side,by=543+15*arc
  // Cubic centreline from flukes to waist. Sweep a tapered, shaded cross
  // section along its normal. The two fins rotate together, never flip.
  const p1=fx+side*12+23*arc,p2=bx-71*side+31*arc
  const q1=fy+74-34*arc,q2=by+75+28*arc
  r.grid('stalk',[0,0,96,288],12,48,(x,y,s,t)=>{
    const m=1-t
    const px=fx*m**3+3*p1*m*m*t+3*p2*m*t*t+bx*t**3
    const py=fy*m**3+3*q1*m*m*t+3*q2*m*t*t+by*t**3
    const dx=(p1-fx)*m*m+2*(p2-p1)*m*t+(bx-p2)*t*t
    const dy=(q1-fy)*m*m+2*(q2-q1)*m*t+(by-q2)*t*t
    const radius=(2*s-1)*(14+13*sin(PI*t)-6*t)/(Math.hypot(dx,dy)||1)
    return place(px-radius*dy,py+radius*dx)
  })
  r.grid('rearFin',[13,373,176,503],12,12,(x,y)=>{
    const [u,v]=rot(x-94,y-496,rotate)
    return place(fx+u,fy+v)
  })
}
// Fill the dress underneath the moving near sleeve. The old fingers should
// never be visible between the newly articulated wrist and the skirt.
function rearClothes(c,key){
  const half=key===2.5
  const path=half?
    'M471 363Q487 351 520 358L522 410L536 464L530 493L533 527L543 566L536 607L508 609L499 530L485 500L470 481L476 423Z':
    'M429 390L472 378L480 423L502 461L514 513L532 549L526 592L501 582L475 523L451 481L434 423Z'
  erase(c,path)
  c.save()
  c.globalCompositeOperation='destination-over'
  const x=half?466:424
  const silk=c.createLinearGradient(x,526,x+92,507)
  silk.addColorStop(0,'#463d5e');silk.addColorStop(.45,'#2d243e')
  silk.addColorStop(.8,'#4f4266');silk.addColorStop(1,'#231c36')
  if(half){
    line(c,'M486 398Q509 465 524 553','#514767',4)
    shape(c,'M463 339H531V417L555 513L563 618H459Z',silk)
    line(c,'M482 424Q516 466 528 566','#272139',2.1)
  }else{
    shape(c,'M415 357L459 370L474 441L501 515L534 601H424L422 427Z',silk)
  }
  c.restore()
}
