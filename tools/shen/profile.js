// A leg is a two-link chain. The length of the lower leg is measured directly
// between the knee and the centre of the ruffle in the source profile.
function drawStride(r,g,map){
  const {phase,origin,bob,feet}=g
  const breath=sin(phase)
  const breeze=sin(phase-.5)
  const armWave=cos(phase-.55)
  const foreWave=cos(phase-1.02)
  const head=rad*(1.6*breath+1.5*sin(phase*2-1.4))
  const torso=rad*(1.1*breath+2+1.3*armWave)
  function body(x,y){
    const localX=x-610,localY=y-777
    const [a,b]=rot(localX,localY,torso*smooth(896,552,y))
    return map(a,y+b-localY+bob)
  }
  function cloth(x,y){
    let X=x,Y=y
    if(y<573){
      const h=1-smooth(382,548,y)
      const [dx,dy]=rot(x-631,y-407,head*h)
      X=631+dx;Y=407+dy
      const tuft=smooth(138,32,y)
      X+=tuft*(8*breath+11*g.drag)
      Y+=tuft*(7*breeze+10*sin(phase*2-2.1))
      const fin=smooth(583,419,x)*bell(y,310,45)
      Y+=fin*(6*breeze+6*sin(phase*2-.8))
      const lock=bell(x,607,32)*bell(y,423,53)
      X+=lock*(6*breeze+5*g.drag)
    }
    if(y<755){
      const flow=smooth(550,90,x)*smooth(184,450,y)*smooth(736,631,y)
      const ans=sin(2*phase+x*.009-3.4)
      const hair=sin(phase+x*.012+y*.01)
      X+=flow*(12*hair-19+9*g.sway)
      Y+=flow*(16*breeze-20+13*ans+10*hair)
    }
    if(x<370&&y>610){
      const f=smooth(613,714,y)*smooth(328,171,x)*smooth(975,700,y)
      const a=rad*(6.8*breeze-4.3+5*sin(phase-.56))*f
      const [dx,dy]=rot(x-290,y-899,a)
      X+=dx-x+290;Y+=dy-y+899
    }
    const hem=smooth(624,1050,y)
    const edge=clamp((x-607)/360,-1,1)
    X+=hem*(-26+9*breeze+8*sin(phase-.9))
    const lift=bell(x,739,155)*(10+16*sin(phase*2-1.22))
    Y+=hem*(edge*(8*breath-12)+8*sin(2*phase+x*.012)-lift)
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
      const point=map((X-origin),Y)
      return [point[0],point[1],light]
    }
  }
  function nearArm(x,y){
    const swing=rad*(-5-22*armWave+2*breath)
    const fore=rad*(-6+5*foreWave)
    const hand=rad*(3*foreWave-3*g.drag-3)
    const [a,b]=rot(x-520,y-840,hand*smooth(807,862,y))
    const [c,d]=rot(a-43,b+136,fore*smooth(669,743,y))
    const [e,f]=rot(c-24,d+108,swing*smooth(587,650,y))
    return body(e+587,f+596)
  }
  function farArm(x,y){
    const lift=rad*(-3-12*armWave+3*breeze)
    const [a,b]=rot(x-654,y-505,lift*smooth(469,632,y))
    return body(654+a-16,505+b)
  }

  r.grid('far',[590,476,923,761],24,24,farArm,{kind:0})
  for(const f of [feet[1],feet[0]])r.grid('leg',[370,941,622,1536],21,52,shin(f))
  r.grid('dress',[4,0,980,1163],83,99,cloth)

  r.grid('near',[435,562,660,995],20,36,nearArm)
}
