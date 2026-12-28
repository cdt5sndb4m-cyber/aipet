// Steady two-step loop taken from the middle of the walk. Lengths are in profile-painting pixels.
const WALK_PERIOD=12,groundY=1519
const walkCycle=t=>(t%WALK_PERIOD+WALK_PERIOD)%WALK_PERIOD
const band=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t))
const beat=(t,n,a=0)=>sin(t*tau*n/8+a)
const STEP=306
// Lower support hull, measured from the opaque outline of the actual Mary Jane.
// Roll around each new point without moving the previous ground contact.
const soleHull=[[-48,-6],[-44,-4],[-36,-2],[-28,-1],[60,2],[96,2],[112,0],[124,-3]]
function rocker(angle){
  const sign=angle<0?-1:1
  let index=angle<0?4:5, prior=0, ox=0,oy=-2
  for(;;){
    const [p,q]=soleHull[index],next=soleHull[index+sign]
    const limit=next?Math.atan((q-next[1])/(next[0]-p)):angle
    const a=sign*angle<=sign*limit?angle:limit
    ox+=p*(cos(prior)-cos(a))+q*(sin(a)-sin(prior))
    oy+=p*(sin(prior)-sin(a))+q*(cos(prior)-cos(a))
    if(a===angle)return {ox,oy,p,q}
    prior=a;index+=sign
  }
}
// Keep the sole fixed in world space from the heel strike to the toe-off.
// One unit of travel is one step. The two feet touch down half a cycle apart.
function stepFoot(u,leg){
  const j=leg+2*Math.floor((u-leg+.91)/2)
  const a=u-j,lane=leg===0?9:-9
  const f=clamp((a-.155)/.763)
  const pitch=rad*(25*band(a,-.025,.231,.314,.732)-8*band(a,.668,.861,.927,1.06))
  const x=(j-.5+2*ease(f))*STEP
  // Most of the early clearance comes from rolling off the toe. A high
  // second arc here would lift the passing foot up towards the other knee.
  const lift=40*sin(PI*f)**2*(1+.25*sin(tau*f))
  const contact=a<0?'flat':a<.155?'toe':a<.918?'air':'heel'
  const {ox,oy,p,q}=rocker(pitch)
  const sole=[x+ox,groundY+lane+oy-lift]
  const ankle=[sole[0]+159*sin(pitch),sole[1]-159*cos(pitch)]
  return {leg,x,contact,pivot:p,edge:q,lane,sole,ankle,pitch,lift}
}
function kneeAt(hip,ankle){
  const a=313,b=Math.hypot(67,273)
  const x=ankle[0]-hip[0],y=ankle[1]-hip[1],d=Math.hypot(x,y)
  const mid=(a*a-b*b+d*d)/(2*d)
  const r=sqrt(max(0,a*a-mid*mid))
  return [hip[0]+(mid*x+r*y)/d,hip[1]+(mid*y-r*x)/d]
}

// Distance drives the limbs. Body mass follows the support foot, then settles
// after each strike. The upper spine absorbs part of that vertical impulse.
function strideAt(fraction,cue={}){
  const phase=tau*fraction,u=2+2*fraction
  const origin=u*STEP,feet=[stepFoot(u,0),stepFoot(u,1)]
  const load=cos(phase*2-.97)
  const bob=13+15*load+2*cos(phase*4-1.45)+1.3*sin(phase-.56)
  const settle=11+10*cos(phase*2-1.28)+1.7*cos(phase*4-1.78)+1.3*sin(phase-.71)
  const sway=sin(phase-.19)+.085*sin(3*phase+.5)
  for(const leg of feet){
    const hipX=origin+(leg.leg===0?-1:1)*cos(phase)*14
    leg.hip=[hipX,777+bob+leg.lane]
    leg.knee=kneeAt(leg.hip,leg.ankle)
  }
  // The free arm goes forward as the near heel leaves the ground. The wrist
  // trails the elbow, and the hair and skirt trail the change of direction.
  const arm=cos(phase-.23)+.084*cos(3*phase-.96)
  // Keep the eyes level. Shoulder roll follows the planted foot, but the
  // inner ear stabilises the head. Looking sideways never rotates it.
  const head=.14*sin(phase-.4)+.10*sin(2*phase-.92)
  const lean=1.38*sin(phase-.65)+.26*cos(2*phase-.83)
  // The hip follows the loaded leg. The neck travels along a much
  // narrower path, displaced slightly later than the weight transfer.
  const hipShift=16*sway
  const neckShift=3.1*sin(phase-.43)
  const between=cue.between||0
  const inhale=cue.inhale??0
  const chest=settle-3.8*inhale+1.6*sin(phase*2-1.9)
  const neckLift=2.6*cos(2*phase-1.28)-2*inhale-(cue.nod||0)
  return {phase,bob,feet,origin,settle:chest,sway,arm,head,lean,neckLift,inhale,between,
    drag:sin(phase-1.21),swing:sin(phase-.8),hipShift,neckShift,lead:cue.lead||0,face:cue.face,
    turn:cue.turn||0,breeze:cue.breeze||0,blink:cue.blink||0}
}
