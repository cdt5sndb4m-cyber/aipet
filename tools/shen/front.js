// The standing portrait leans over and crosses her legs. This forward-facing
// walk cel has its own level collar, shoulder sockets and eye coordinates.
function prepareFront(r,source){
  const c=layer(1024,1536)
  c.drawImage(source,0,0)
  const edge='M370 568Q398 555 433 573Q418 635 394 683Q359 749 347 771L320 815L310 844L285 888L279 885L283 856L267 915L250 916L246 869L254 840L279 794L274 788L295 743Q285 717 298 701L338 665L354 629L365 620Z'
  for(const right of [false,true]){
    c.save()
    if(right){c.translate(1026,0);c.scale(-1,1)}
    const clip=new Path2D(edge)
    c.clip(clip)
    const textile=c.createLinearGradient(286,700,395,771)
    textile.addColorStop(0,'#332947');textile.addColorStop(.45,'#50486b')
    textile.addColorStop(.57,'#302944');textile.addColorStop(1,'#241d39')
    c.fillStyle=textile;c.fillRect(232,548,231,394)
    const ribbon=c.createLinearGradient(305,611,372,696)
    ribbon.addColorStop(0,'#ffeddf');ribbon.addColorStop(.68,'#d3babe');ribbon.addColorStop(1,'#8d7794')
    shape(c,'M340 602Q384 609 454 624L276 798L219 780Z',ribbon)
    shape(c,'M358 593L398 569L389 625L322 697Z','#6585ad')
    shape(c,'M272 775L423 646L246 891Z','#413657')
    line(c,'M240 896Q281 868 328 916','#deac65',3)
    c.restore()
  }
  erase(c,'M349 1094L390 1047L425 1055L450 1050L484 1054L513 1060L539 1053L583 1053L607 1068L629 1068L657 1070L686 1110V1536H338Z')
  r.texture('top',c.canvas)
}
// Behind the skirt the fluke recedes edge first. It stays full width on
// screen even while the waist moves between the two mirrored poses.
function frontFin(r,g,project,side){
  const angle=rad*(7*g.drag+9*side)
  r.grid('fluke',[75,407,331,646],26,36,(x,y)=>{
    const [u,v]=rot((x-174)*1.48,(y-466)*1.48,angle)
    return project(-464*side+u+g.neckShift,747+v+g.settle+9*g.swing)
  })
}
function walkFront(r,g,project,cue){
  const tilt=rad*(-g.lean+.85*g.turn),nod=rad*g.head-tilt
  // Rotation about the base of the neck keeps the head over the
  // walking line while leaving the shoulders and waist free to roll.
  function trunk(x,y){
    const [a,b]=rot(x-514,y-396,tilt)
    return project(a+g.neckShift,393+b+g.settle)
  }
  function pose(x,y){
    const h=smooth(435,390,y)
    const [a,b]=rot(x-514,y-396,nod*h)
    const free=smooth(133,295,abs(x-514))*smooth(300,492,y)*smooth(722,610,y)
    const hem=smooth(662,1000,y)
    const wave=sin(g.phase+x*.008+y*.004)
    return trunk(514+a+h*g.lead*2.5+free*(14*wave+12*g.breeze+10*g.drag-21*g.between-13*g.turn)+hem*(12*g.drag-18*g.between),
      396+b-h*g.neckLift+free*(11*g.swing+10*wave)+hem*(8*sin(g.phase*2+x*.013)+.038*(x-514)*g.swing))
  }
  frontFin(r,g,project,cue.tailSide??(.09*g.drag))
  r.grid('top',[90,0,930,1100],81,99,pose)
  if(g.face)drawFace(r,0,g.face,pose)
  for(const near of [false,true])paintSleeve(r,g,near,0,armAnchors[0][near?0:1],.96,trunk)
}
