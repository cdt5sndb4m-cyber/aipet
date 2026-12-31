// One isolated fin travels behind the apron when facing us. The separate
// rear flukes and stalk swing past the hem as the path crosses due north.
const rearOutline='M14 377H58L94 428L147 411L177 405L175 459L119 508Q133 572 231 529L258 534L200 576L161 614L118 618L41 582Z'
// The tips of these fins sit level with the lowest curls. Cut on the
// painted contour before either part is animated so they cannot fold
// into each other. Coordinates are local to the source cel.
const fins={
  30:[264,607,'M79 437L116 438L179 472L218 451L238 444L251 475L221 534Q208 594 272 576L281 586L225 645H99Z'],
  45:[259,605,'M91 436L148 459L163 451L181 488L225 469L236 441L249 510Q208 586 274 575L282 589L207 650H92Z'],
  60:[209,604,'M35 424L78 449L113 483L158 456L178 433L199 498L161 552L201 577L233 578L181 638H65Z'],
  75:[970,602,'M792 426L842 457L877 487L913 460L939 439L960 505Q907 590 987 580L992 592L935 652H811Z'],
  90:[294,910,'M42 617L117 675L175 713L245 672L266 651L298 744L242 819L295 864L334 869L264 960H56Z'],
  105:[311,587,'M103 401L147 404L201 455L244 426L268 407L287 479L239 514Q285 566 340 538L346 553L262 631H118Z'],
  120:[1011,580,'M807 387L845 399L891 446L928 432L956 395L981 467L949 516Q973 561 1030 540L1039 550L953 625H828Z']
}
function splitFin(r,body,deg){
  const [bx,by,path]=fins[deg]
  const c=layer(400,400)
  c.translate(400-bx-52,400-by-70)
  const mask=new Path2D(path)
  c.clip(mask)
  c.drawImage(body.canvas,0,0)
  r.texture('fin'+deg,c.canvas)
  erase(body,path)
}
function sideFin(r,g,deg,place){
  const [bx,by]=fins[deg]
  const bend=rad*(4.8*g.drag+2*g.breeze-5*g.turn)
  r.grid('fin'+deg,[0,0,400,400],23,23,(x,y)=>{
    const u=x-348,v=y-330
    const angle=bend*smooth(19,135,Math.hypot(u,v))
    const [dx,dy]=rot(u,v,angle)
    return place(bx+dx,by+dy)
  })
}
function prepareFin(r,images){
  if(images.turnright){
    const c=layer(1536,1024)
    c.clip(new Path2D('M79 437L117 438L178 474L218 453L239 451L249 480L221 535Q205 581 263 578L272 589L246 641H133L135 532L76 477Z'))
    c.drawImage(images.turnright,0,0)
    r.texture('fluke',c.canvas)
  }
  if(!images.back)return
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
// Project a trailing tail along the route. The free end takes longer than
// the shoulders to change direction. Mirror the phase, never the flukes.
function tailSide(g,angle){
  return clamp(1.46*sin(angle)+.092*g.drag,-1,1)
}
function backSweep(r,g,side,place,cx){
  const arc=1-side*side
  const fx=cx-side*231,fy=494+121*arc+5*sin(2*g.phase-.24)
  const rotate=rad*(5*g.swing-8*arc*side)
  const bx=cx-86*side,by=543+15*arc
  // Cubic centreline from flukes to waist. Sweep a tapered, shaded cross
  // section along its normal. The two fins rotate together, never flip.
  const p1=fx+side*12+30*arc,p2=bx-71*side+37*arc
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
function rearClothes(c){
  const path='M471 363Q487 351 520 358L522 410L536 464L530 493L533 527L543 566L536 607L508 609L499 530L485 500L470 481L476 423Z'
  erase(c,path)
  c.save()
  c.globalCompositeOperation='destination-over'
  const silk=c.createLinearGradient(466,526,558,507)
  silk.addColorStop(0,'#463d5e');silk.addColorStop(.45,'#2d243e')
  silk.addColorStop(.8,'#4f4266');silk.addColorStop(1,'#231c36')
  line(c,'M486 398Q509 465 524 553','#514767',4)
  shape(c,'M463 339H531V417L555 513L563 618H459Z',silk)
  line(c,'M482 424Q516 466 528 566','#272139',2.1)
  c.restore()
}
