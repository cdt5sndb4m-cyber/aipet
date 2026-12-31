// The standing portrait leans over and crosses her legs. This forward-facing
// walk cel has its own level collar, shoulder sockets and eye coordinates.
function prepareFront(r,{forward,bodice},work=true){
  const c=layer(1024,1536)
  c.drawImage(forward,0,0)
  // Use the unobstructed sash, skirt pleats and embroidery under either
  // hand. Both layers register at the brooch and the two waist buttons.
  c.save()
  c.clip(new Path2D('M329 495L440 511L456 559H568L589 515L700 495L818 703L901 903L699 998H328L143 919L196 754Z'))
  c.clearRect(0,0,1024,1536)
  c.drawImage(bodice,0,0)
  c.restore()
  erase(c,'M349 1094L390 1047L425 1055L450 1050L484 1054L513 1060L539 1053L583 1053L607 1068L629 1068L657 1070L686 1110V1536H338Z')
  r.texture('top',c.canvas)
  if(!work)return
  // A second registration at the belt lets the wardrobe own everything
  // below it. Keep the side locks clear of the removed apron bows.
  const tunic=layer(1024,1536)
  tunic.drawImage(c.canvas,0,0)
  erase(tunic,'M90 763L261 728L336 685Q310 618 317 608Q380 598 447 613L447 624Q512 632 582 624L582 613Q655 598 709 609L691 685L777 735L941 765V1123H90Z')
  r.texture('workTop',tunic.canvas)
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
    const wave=sin((g.wind??g.phase)+x*.008+y*.004)
    return trunk(514+a+h*g.lead*2.5+free*(14*wave+12*g.breeze+10*g.drag-21*g.between-13*g.turn)+hem*(12*g.drag-18*g.between),
      396+b-h*g.neckLift+free*(11*g.swing+10*wave)+hem*(8*sin((g.wind??g.phase)*2+x*.013)+.038*(x-514)*g.swing))
  }
  frontFin(r,g,project,cue.tailSide??(.09*g.drag))
  r.grid('top',[90,0,930,1100],81,99,pose)
  if(g.face)drawFace(r,0,g.face,pose)
  if(g.work){
    cue.beforeHands?.()
    return paintWork(r,g,trunk)
  }
  paintSleeve(r,g,false,0,armAnchors[0][1],.96,trunk)
  if(g.wave?.palm)paintGreeting(r,g,trunk)
  else paintSleeve(r,g,true,0,g.wave?saluteMount(g):armAnchors[0][0],.96,trunk)
}
