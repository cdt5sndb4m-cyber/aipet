// Steady two-step loop taken from the middle of the walk. Lengths are in profile-painting pixels.
const WALK_PERIOD=10,groundY=1519
const walkCycle=t=>(t%WALK_PERIOD+WALK_PERIOD)%WALK_PERIOD
const band=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t))
const beat=(t,n,a=0)=>sin(t*tau*n/8+a)
const contacts=[-78,78,310,590,870,1150,1306]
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
function stepFoot(u,leg){
  let x=contacts[leg],lift=0,pitch=0,contact='flat'
  const lane=leg===0?9:-9
  for(let j=leg;j<5;j+=2){
    const a=u-j,from=contacts[j],to=contacts[j+2]
    if(a<.025)break
    if(a>=(j===4?1:1.065)){x=to;continue}
    const f=clamp((a-.18)/.72)
    const end=j===4?0.48:1
    const kick=rad*(j===0?15:21)
    pitch=kick*band(a,.025,.25,.39,.69)-rad*11*end*band(a,.57,.83,.9,j===4?1:1.065)
    x=mix(from,to,ease(f))
    const h=sin(PI*f)
    lift=(j===0||j===4?54:72)*h*h
    contact=a<.18?'toe':a>.90?'heel':'air'
    break
  }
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
function strideAt(fraction){
  const u=2+2*fraction,phase=PI*u
  const x=450+(u-2)*280
  const contact=sin(phase-.33)
  const bob=20.8-23.3*contact*contact
  const feet=[stepFoot(u,0),stepFoot(u,1)]
  for(const leg of feet){
    const hipX=x+(leg.leg===0?-1:1)*cos(phase)*12
    leg.hip=[hipX,777+bob+leg.lane]
    leg.knee=kneeAt(leg.hip,leg.ankle)
  }
  return {phase,bob,feet,origin:x,sway:cos(phase),drag:sin(phase-.71)}
}
