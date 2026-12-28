// A leg is a two-link chain. The length of the lower leg is measured directly
// between the knee and the centre of the ruffle in the source profile.
function drawStride(r,g,map){
  const {phase,origin,feet,settle}=g
  const breath=sin(phase-.32)
  const breeze=g.swing+.36*g.breeze
  const swing=.89*cos(phase-.74)+.42*sin(phase*2-.63)+.65*g.turn
  const torso=rad*(1.36+swing)
  const head=rad*(.35+g.head)-torso
  // Keep the resting forward lean, rotate about the neck during a step.
  const rest=rot(0,407-777,1.36*rad)
  function body(x,y){
    const [u,w]=rot(x-610,y-407,torso)
    return map(u+rest[0],w+rest[1]+777+settle)
  }
  function cloth(x,y){
    let X=x,Y=y
    if(y<573){
      const h=1-smooth(393,462,y)
      const [dx,dy]=rot(x-631,y-407,head*h)
      X=631+dx+h*(g.lead*2+1.9*swing);Y=407+dy-h*g.neckLift
      const tuft=smooth(138,32,y)
      X+=tuft*(10*breath+14*g.drag+6*g.breeze)
      Y+=tuft*(7*breeze+10*sin(phase*2-2.1))
      const fin=smooth(583,419,x)*bell(y,310,45)
      Y+=fin*(6*breeze+6*sin(phase*2-.8))
    }
    if(y<755){
      const flow=smooth(499,90,x)*smooth(184,450,y)*smooth(736,631,y)
      const ans=sin(2*phase+x*.009-3.4)
      const hair=sin(phase+x*.009+y*.005-.8)
      X+=flow*(18*hair-18+12*g.sway+13*g.breeze)
      Y+=flow*(22*breeze-18+16*ans+13*hair)
    }
    if(x<370&&y>610){
      const f=smooth(613,714,y)*smooth(328,171,x)*smooth(975,700,y)
      const a=rad*(7*breeze-3.7+6*g.drag)*f
      const [dx,dy]=rot(x-290,y-899,a)
      X+=dx-x+290;Y+=dy-y+899
    }
    const hem=smooth(624,1050,y)
    const edge=clamp((x-607)/360,-1,1)
    X+=hem*(-26+13*breeze+13*g.drag)
    const lift=bell(x,739,155)*(10+16*sin(phase*2-1.22))
    Y+=hem*(edge*(8*breath-12)+11*sin(2*phase+x*.012)-lift)
    const tuck=bell(x,352,114)*bell(y,764,85)
    Y+=tuck*10*(breeze+g.drag)
    return body(X,Y)
  }
  function shin(f){
    const [ax,ay]=f.ankle,[kx,ky]=f.knee
    const lower=atan2(ay-ky,ax-kx)-atan2(273,-67)
    const thigh=atan2(ky-f.hip[1],kx-f.hip[0])-PI/2
    return (x,y)=>{
      const [dx,dy]=rot(x-466,y-1360,mix(lower,f.pitch,smooth(1310,1364,y)))
      let X=ax+dx,Y=ay+dy
      if(y<1129){
        const blend=smooth(1128,1050,y)
        const [u,v]=rot(x-533,y-1087,thigh)
        X=mix(X,kx+u,blend);Y=mix(Y,ky+v,blend)
      }
      const light=(f.leg===1?.86:1)*(.87+.13*smooth(1118,1198,y))
      const w=f.at?smooth(940,1340,y):0
      const point=f.at?map(X-origin+(f.at[0]-f.x+origin)*w,Y+(.235*f.at[1]-f.lane)*w):map(X-origin,Y)
      return [point[0],point[1],light]
    }
  }
  paintSleeve(r,g,false,PI/2,armAnchors[2][1],1,body)
  for(const f of [feet[1],feet[0]])r.grid('leg',[370,941,622,1536],21,52,shin(f))
  r.grid('dress',[4,0,980,1163],83,99,cloth)

  if(g.face)drawFace(r,2,g.face,cloth)
  paintSleeve(r,g,true,PI/2,armAnchors[2][0],1,body)
}
