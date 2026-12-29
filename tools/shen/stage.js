function paintWind(r){
  const petal=layer(80,64)
  const g=petal.createLinearGradient(9,5,70,39)
  g.addColorStop(0,'#fff7ed')
  g.addColorStop(.42,'#ffdae0')
  g.addColorStop(1,'#f397a8')
  shape(petal,'M7 18C10 3 35 5 47 16Q62 24 73 46C53 57 10 55 5 26L16 23Z',g)
  line(petal,'M8 27 Q27 44 60 42','#fff4ebc9',2.2)
  r.texture('petal',petal.canvas)
}
function petals(r,t,near){
  const loop=t*tau/WALK_PERIOD
  for(let j=near?13:0;j<(near?19:13);j++){
    const f=(t/WALK_PERIOD*(1+j%2)+.38197*j+.15)%1
    const p=loop*(2+j%3)+j*4.164
    const cx=((j*733)%1725)-330+f*620+cos(p)*120
    const cy=-45+f*1140+sin(p)*47
    const s=(near?.35:.15)*(.84+.26*sin(j))
    const fade=smooth(0,.14,f)*smooth(1,.82,f)
    const depth=near?1-smooth(304,469,cx)*smooth(1264,1110,cx)*smooth(803,672,cy):1
    r.quad('petal',[0,0,80,64],(x,y)=>{
      const [a,b]=rot((x-40)*s,(y-30)*s*sin(p*2+j),.5+sin(p+j)*1.65)
      return [cx+a,cy+b]
    },{opacity:depth*fade*(near?.78:.85)})
  }
}
// The clock advances distance, not frame numbers. Round the corners with
// parabolic blends so the tangent is continuous, including at the loop seam.
const stridesPerLoop=10 // count in full strides
function routePoint(cycle){
  const span=stridesPerLoop/8,bend=.41
  const part=((cycle%stridesPerLoop)+stridesPerLoop)%stridesPerLoop/span
  const corner=Math.round(part),d=(part-corner)*span
  const a=PI/4*(corner-1),b=PI/4*corner
  let x=-span*(1+sqrt(2))/2,y=-span/2
  for(let j=0;j<corner;j++){
    x+=span*sin(j*PI/4)
    y+=span*cos(j*PI/4)
  }
  const t=clamp((d+bend)/(2*bend))
  const q=d>=bend?d:bend*t*t
  x+=sin(a)*(d-q)+sin(b)*q
  y+=cos(a)*(d-q)+cos(b)*q
  const angle=atan2(mix(sin(a),sin(b),t),mix(cos(a),cos(b),t))
  return {x:x*2*STEP,y:y*2*STEP,angle}
}
// A single encounter spans the loop seam. Notice the viewer on the way
// in, meet their eyes, smile and acknowledge, then check the next corner.
// Eye targets settle sooner than the head. Angles stay in the cel's space.
function attention(t,dir,key,turn){
  const beat=t>6?t-WALK_PERIOD:t
  const meet=band(beat,-1.36,-1.24,.28,.43)
  const smile=band(beat,-.96,-.48,.41,1.10)
  const notice=band(beat,-1.28,-.98,.36,.65)
  const nod=band(beat,-.66,-.45,-.4,-.11)-.31*band(beat,-.28,-.07,.03,.25)
  const glance=band(t,1.88,2.03,2.37,2.56)
  const blink=max(
    band(beat,-1.08,-1.01,-.976,-.83),
    band(beat,-.55,-.45,-.36,-.17),
    band(t,2.31,2.385,2.41,2.55),
    band(t,9.59,9.65,9.69,9.83))
  const aim=clamp(turn*1.37-.58*glance+dir*.11*sin(3.1*beat),-1,1)
  const x=mix(aim,-clamp(key/27),meet)
  const y=.76*glance-.21*meet+.15*nod+.08*sin(beat*2)
  return {face:{x,y,smile,close:blink},nod:9*nod,blink,
    lead:clamp(turn*.95-notice*min(1,key/45)*.94,-1,1)}
}
function routeCue(time){
  const t=walkCycle(time)*stridesPerLoop/WALK_PERIOD,u=t*tau/stridesPerLoop
  const cycle=t+.29+.056*sin(2*u-.8)+.031*sin(3*u+1)+.019*sin(4*u-.62)
    -.45*sin(u)*exp(6*(cos(u)-1))
  const root=routePoint(cycle)
  const looking=routePoint(cycle+.085)
  const key=15*Math.round(abs(looking.angle)/(15*rad))
  const dir=(key===0||key===180||looking.angle>=0)?1:-1
  const view=key
  const between=sin(looking.angle*dir-key*rad)
  const fraction=(cycle+(dir<0?.5:0))%1
  const anticipation=routePoint(cycle+.34)
  const turn=dir*sin(anticipation.angle-root.angle)*2
  const gaze=attention(walkCycle(time),dir,key,turn)
  const inhale=.82*sin(3*u+1.37)+.18*sin(6*u+1.84)
  const breeze=.42*sin(5*u)+.74*sin(3*u-.65)
  const yaw=root.angle*dir
  // A planted foot is attached to its own station on the curve, even when
  // the body has already begun to steer around it.
  function foot(f,origin){
    const at=routePoint(cycle+(f.x-origin)/(2*STEP))
    const side=(f.leg===0?-1:1)*dir*52
    return [(at.x-root.x+cos(at.angle)*side)*dir,at.y-root.y-sin(at.angle)*side]
  }
  const trailing=routePoint(cycle-.125).angle*dir
  const tailSide=clamp((key<=15?2.05:1.54)*sin(trailing)+.092*sin(tau*fraction-1.21),-1,1)
  return {view,key,dir,fraction,turn,inhale,between,...gaze,breeze,yaw,foot,root,cycle,tailSide}
}
// A fixed camera watches two normal steps on each side of the stop.
// The walking and braking curves share a world position and velocity.
const VISIT_PERIOD=HELLO_PERIOD+2.4
function visitCue(t){
  const local=t-1.2
  const greeting=greetingAt(local)
  const before=local<0,after=local>HELLO_PERIOD
  const extra=before?local:after?local-HELLO_PERIOD:0
  const {fraction,gait}=!extra?greeting:{fraction:extra/1.2,gait:strideAt(extra/1.2,{face:{}})}
  const root={x:0,y:greeting.depth-STEP/2+extra*STEP/.6}
  return {root,fraction,gait,view:0,key:0,dir:1,yaw:0,blink:gait.face.close||0,
    foot:(f,origin)=>f.at??[f.leg?54:-54,f.x-origin]}
}
function orbit(r,time,close,still,visit=false){
  const t=walkCycle(time),cue=visit?visitCue(t):routeCue(t)
  const {root,dir,view:i,fraction}=cue
  const unit=.46,z=.235,cx=768+root.x*unit,cy=870+root.y*unit*z
  const map=(x,y)=>[cx+x*unit*dir,cy+(y-groundY)*unit]
  const face=close<0,k=abs(close)
  const zoom=1+(face?1.86:1.45)*k
  r.begin(zoom,mix(768,cx,k),mix(512,face?cy-546:min(813,cy-133),k))
  r.time(t*tau/WALK_PERIOD)
  r.quad('promenade',[0,0,1774,887],(x,y)=>[-256+x*1024/887,y*1024/887],{kind:2})
  petals(r,t,false)
  function shade(x,y,w,h,o){
    r.quad('shade',[0,0,700,132],(u,v)=>[x+(u-350)*w/700,y+(v-66)*h/132],{opacity:o})
  }
  shade(cx+45,cy+2,435,70,.47)
  shade(cx+81,cy+6,534,116,.17)
  const g=cue.gait||strideAt(fraction)
  for(const a of g.feet){
    const [along,depth]=cue.foot(a,g.origin)
    const [x,y]=map(along,groundY+z*depth)
    const dx=sin(cue.yaw)
    if(!still){
      shade(x+dir*dx*19,y,115+78*dx,32,.50-.33*clamp(a.lift/65))
      shade(x+dir*dx*11,y+1,62+52*dx,16,.92-.86*clamp(a.lift/25))
    }
  }
  if(still)r.quad('original',[0,0,1254,1254],(x,y)=>[cx+(x-618)*1.222*unit,cy+(y-1242)*1.222*unit])
  else directionCell(r,fraction,i,map,cue)
  petals(r,t,true)
  return {time:t,dir,view:i,key:cue.key,center:cx,y:cy,unit,blink:cue.blink}
}

// One isolated handoff between two entries in the log. The game chooses
// which four-second slots are active from a real two-minute shipping order.
const PIER_PERIOD=12
function harbor(r,t,z,still){
  const active=t>=4&&t<8,phase=t*tau/PIER_PERIOD
  const cue=active?dutyAt((t-4)*LIFT_PERIOD/4,true):t>=3&&t<9?ledgerChange(t):dutyAt(t%4*LOG_PERIOD/4,false)
  const cx=768,cy=897,unit=.51
  const point=(x,y)=>[cx+x*unit,cy+(y-groundY)*unit]
  const focus=z<0?259:465
  r.begin(1+abs(z)*(z<0?1.17:1.73),cx,mix(512,focus,abs(z)))
  r.time(phase)
  r.quad('wharf',[0,0,1717,916],(x,y)=>[-58+x*1024/916,y*1024/916],{kind:2})
  const swell=3.6*sin(3*phase)
  r.quad('freight',[86,8,1452,570],(x,y)=>{
    const [u,v]=rot((x-769)*.393,(y-560)*.393,rad*.62*cos(3*phase))
    return [326+u,593+v+swell]
  })
  const shadow=(x,y,w,h,a)=>r.quad('shade',[0,0,700,132],(u,v)=>
    [x+(u-350)*w/700,y+(v-66)*h/132],{opacity:a})
  shadow(cx+25,cy+2,408,78,.53)
  if(still)r.quad('original',[0,0,1254,1254],(x,y)=>[cx+(x-618)*1.222*unit,cy+(y-1242)*1.222*unit])
  else{
    for(const i of [-1,1])shadow(cx+27*i,cy-1,83,21,.83)
    function belt(){
      shadow(979,954,1030,106,.43)
      r.quad('rollers',[0,0,1942,809],(x,y)=>[453+x*.713,420+y*.69])
    }
    if(active||cue.gait.work.over)cue.beforeHands=belt
    directionCell(r,cue.fraction,0,point,cue)
    if(!cue.beforeHands)belt()
    if(t<4||t>=8){
      // The next sealed parcel waits at the input until both hands are free.
      const out=t>=8&&t<9
      const x=out?cx+1080*ease(t-8):cx-195*(1-smooth(3.31,4,t))
      const opacity=out||t<4?1:smooth(9.28,10,t)
      shadow(x,560,200,19,.82*opacity)
      r.quad('load',[310,512,948,869],(u,v)=>[x+(u-627)*unit*.47,558+(v-858)*unit*.47],{opacity})
    }
  }
  return {time:t,center:cx,y:cy,unit,blink:cue.gait.face.close,active}
}
