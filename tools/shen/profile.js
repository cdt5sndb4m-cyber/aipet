// A leg is a two-link chain. The length of the lower leg is measured directly
// between the knee and the centre of the ruffle in the source profile.
function drawStride(r,g,map){
  const {phase,origin,feet,settle}=g
  const breath=sin(phase-.32)
  const breeze=g.swing+.36*g.breeze
  const head=rad*(g.head-.6*g.lean+g.look*3.2+g.turn*1.8)
  const torso=rad*(2+.82*g.lean+.72*sin(phase*2-.7)+g.turn*1.1)
  function body(x,y){
    const [u,w]=rot(x-610,y-777,torso)
    return map(u,w+777+settle)
  }
  function cloth(x,y){
    let X=x,Y=y
    if(y<573){
      const h=1-smooth(393,462,y)
      const [dx,dy]=rot(x-631,y-407,head*h)
      X=631+dx;Y=407+dy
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
  function nearArm(x,y){
    const swing=rad*(-3-20*g.arm)
    const fore=rad*(-9-7*cos(phase-.61)+2*sin(2*phase))
    const hand=rad*(9*g.wrist-3*g.drag-3)
    const [a,b]=rot(x-520,y-840,hand*smooth(807,862,y))
    const [c,d]=rot(a-43,b+136,fore*smooth(669,743,y))
    const [e,f]=rot(c-24,d+108,swing*smooth(587,650,y))
    return body(e+587,f+596)
  }
  function farArm(x,y){
    const lift=rad*(-6+9*g.arm)
    const [u,w]=rot(x-654,y-505,lift*smooth(469,632,y))
    const [a,b]=rot(u-111,w-170,rad*(-12*g.wrist-5)*smooth(693,806,x))
    return body(744+a,674+b)
  }

  r.grid('far',[590,476,923,761],24,24,farArm,{kind:0})
  for(const f of [feet[1],feet[0]])r.grid('leg',[370,941,622,1536],21,52,shin(f))
  r.grid('dress',[4,0,980,1163],83,99,cloth)

  if(g.blink)drawLids(r,2,g.blink,cloth)
  r.grid('near',[435,562,660,995],20,36,nearArm)
}
