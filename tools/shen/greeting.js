// A half-step to close, a quiet stance, then a half-step to leave.
// Both entries meet the same pose, regardless of which heel just landed.
const HELLO_PERIOD=3.6
function greetingAt(time,otherFoot=false){
  const t=clamp(time,0,HELLO_PERIOD)
  const side=otherFoot?-1:1
  const start=t<.6,leaving=t>3
  const p=clamp((start?t:leaving?HELLO_PERIOD-t:.6)/.6)
  const rest=smooth(.11,1,p)
  const fraction=(otherFoot?.5:0)+(start?p*.5:1-p*.5)
  const g=strideAt(fraction,{face:{}})
  // Advance by exactly half a step. The derivative is the incoming walk
  // speed at contact and zero at rest. Give only the free shoe a new target.
  const travel=STEP*(p-.5*p*p)
  const depth=start?travel:STEP-travel
  const lead=otherFoot?0:1
  const shift=side*(start?1:-1)*8*bell(p,.56,.21)*(1-rest)*smooth(0,.2,p)
  const inhale=sin((t-.56)*tau/2.92)
  const dip=band(t,.84,1.085,1.12,1.44)-.18*band(t,1.28,1.5,1.64,1.87)
  const lift=band(t,.41,1.03,2.28,2.91)
  const relax=sin(t*3.7-.65)
  const close=max(band(t,.22,.285,.315,.417),band(t,.97,1.064,1.17,1.34))
  const smile=band(t,.18,.87,2.33,3.29)*(.89+.10*cos((t-1.16)*4))
  g.face={close,smile,x:-.42*band(t,0,.09,.12,.32)+.23*band(t,2.65,2.82,3,3.25),
    y:.52*band(t,2.85,3.05,3.17,3.45)-.18*lift}
  g.rest=rest
  g.inhale=rest*inhale
  g.bob=mix(g.bob,13,rest)
  g.settle=mix(g.settle,11-4.2*inhale+5*dip+1.7*relax,rest)
  g.neckLift=mix(g.neckLift,-10*dip+1.9*inhale,rest)
  g.head=mix(g.head,-.12*lift,rest)
  g.lean=mix(g.lean,1.36*lift+.28*relax,rest)
  g.neckShift=mix(g.neckShift,.72*relax-1.1*lift,rest)
  g.hipShift=mix(g.hipShift,4*lift+2*relax,rest)+shift
  // A small breeze outlasts the braking impulse. Do not keep walking the
  // hands, hair, tail or skirt around an invisible gait clock at rest.
  g.wind=mix(PI+atan2(sin(g.phase-PI),cos(g.phase-PI)),PI+.47*relax,rest)
  g.breeze=rest*(.63*sin(3.45*t-.64)+.39*sin(6*t))
  g.swing=mix(g.swing,.21*relax+.49*bell(t,.68,.15),rest)
  g.drag=mix(g.drag,.48*sin(3.66*t-1.32)+.34*bell(t,.81,.21),rest)
  for(const foot of g.feet){
    if(p===0)continue
    const planted=foot.leg===(start?lead:1-lead)
    const flight=clamp(((start?p:1-p)-.155)/.763)
    const freeTravel=(start?-.5:.5)+ease(flight)
    const front=STEP*(planted?.5:freeTravel)-depth
    const sole=groundY-2+foot.lane
    foot.lift=planted?0:foot.lift*.72
    if(planted||rest===1)foot.contact='flat'
    // The continuous cycle already starts rolling a toe on the final
    // contact frame. Unroll it completely before going into the hold.
    foot.pitch=planted?0:foot.pitch*.72*smooth(1,.94,p)
    foot.hip[0]=mix(foot.hip[0],g.origin,rest)
    foot.hip[1]=777+g.bob+foot.lane
    foot.at=[foot.leg?54:-54,front]
    foot.x=g.origin+front
    foot.sole=[foot.x,sole-foot.lift]
    foot.ankle=[foot.x+159*sin(foot.pitch),foot.sole[1]-159*cos(foot.pitch)]
    foot.knee=kneeAt(foot.hip,foot.ankle)
  }
  g.wave=waveAt(t)
  return {gait:g,fraction,depth}
}
// The elbow clears the bodice first. Forearm supination exposes the
// palm. The second little arc has a shorter reach and a later wrist.
function waveAt(t){
  const up=band(t,.43,.94,2.38,2.85)
  const fore=band(t,.55,1.04,2.29,2.78)
  const beat=(at,w)=>bell(t,at,w)
  const swing=beat(1.26,.143)-.94*beat(1.52,.139)+.78*beat(1.795,.148)-.63*beat(2.065,.145)+.31*beat(2.255,.12)
  const trail=beat(1.314,.123)-.92*beat(1.578,.125)+.78*beat(1.856,.136)-.57*beat(2.122,.132)+.22*beat(2.305,.15)
  const turn=band(t,.53,1.14,2.26,2.86)
  const palm=fore>.26?fore>.8?2:1:0
  return {palm,up,fore,upper:rad*(18+43*up+2.4*swing),elbow:rad*(18+143*fore+8*swing),
    wrist:rad*(-12*turn+17*trail-19*(fore-turn)),extension:1-.4*sin(PI*fore)**2}
}
function restArm(g,near,axes){
  const {upper,elbow,wrist,extension}=g.wave
  const a=.035*sin(g.wind*3)
  const angles=near?[upper,elbow,elbow+wrist]:[-.29-a,-.34-a,-.18-2*a]
  return axes.map(([x,y],i)=>{
    const l=near&&i?extension:1
    return [mix(x,-l*sin(angles[i]),g.rest),mix(y,l*cos(angles[i]),g.rest)]
  })
}
function saluteMount(g){
  const [x,y]=armAnchors[0][0]
  return [x-24*g.wave.up,y-33*g.wave.up]
}
function paintGreeting(r,g,trunk){
  const mount=saluteMount(g)
  const outer=sleevePose(g,true,0,mount,.96,trunk)
  const {palm,elbow,wrist,extension}=g.wave
  const [upper]=reach(g,true,0)
  const [sx,sy]=shoulderTravel(g,0,true,.96)
  const link=.96*Math.hypot(26,108)
  const ex=mount[0]+link*upper[0]+sx,ey=mount[1]+link*upper[1]+sy
  r.grid('sleeve',[480,580,636,714],22,24,outer)
  // Align the painted elbow, cuff opening and wrist. The hand pivots
  // above the stiff cuff. Its knuckles and fingertips keep their lengths.
  const cx=palm===2?1166:561
  const twist=elbow-PI
  const reachY=139*extension
  const [dx,dy]=rot(0,-reachY,twist)
  function pose(x,y){
    const w=smooth(350,278,y)
    const [a,b]=rot((x-cx)*.42,(y-745)*reachY/435,twist)
    const [u,v]=rot((x-cx)*.39,(y-310)*.397*(.6+.4*extension),twist+wrist)
    return trunk(ex+mix(a,dx+u,w),ey+mix(b,dy+v,w))
  }
  r.grid('salute',[cx-162,0,cx+176,887],21,57,pose)
}
