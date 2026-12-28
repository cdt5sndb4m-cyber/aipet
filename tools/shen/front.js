// Work in painting coordinates, projecting onto the scene only after posing.
// Anatomical anchors: hips (649,558), nape (660,340), shoulder (760,482),
// elbow (779,549), wrist (865,641). Feet stay planted in the full view.
function rig(p,map){
  const hipX=p.hipX
  const cost=cos(p.lean),sint=sin(p.lean),cosh=cos(p.roll),sinh=sin(p.roll)
  function trunk(x,y){
    const h=1-smooth(524,1036,y),w=1-smooth(393,750,y)
    const u=x-649,v=y-558
    return [x+hipX*h+w*(u*(cost-1)-v*sint),y+p.bob*(.36*h+.64*w)+w*(v*(cost-1)+u*sint)]
  }
  function deform(x,y,tail=false){
    let X=x,Y=y
    if(y<515&&!tail){
      // The nape, base of skull and collar share weights, keeping the jaw on the neck.
      const side=smooth(67,204,abs(x-650))
      const h=1-smooth(319-64*side,422+87*side,y)
      const u=x-660,v=y-340
      const depth=exp(-((x-636)**2/22900+(y-254)**2/17270))
      X+=h*((cosh-1)*u-sinh*v+sin(p.yaw)*depth*107)
      Y+=h*((cosh-1)*v+sinh*u+sin(p.pitch)*depth*87)
      const tuft=smooth(588,443,x)*smooth(135,32,y)
      X+=tuft*(p.lock*.82+5*p.wave)
      Y+=tuft*(-p.lock-3.5*p.wave)
      const left=smooth(518,399,x)*bell(y,320,64)
      const right=smooth(748,901,x)*bell(y,213,62)
      Y+=(right*(x-747)+left*(514-x))*p.fin
      X+=3*(left+right)*p.fin
      const curl=smooth(301,405,y)*smooth(495,430,y)*(bell(x,600,29)+bell(x,741,27))
      X+=curl*p.lock*.55
      Y+=curl*p.lock*.16
    }
    if(y>265&&y<696&&!tail){
      const left=smooth(550,296,x)*smooth(268,558,y)*(1-smooth(571,682,y))
      const right=smooth(777,871,x)*smooth(249,416,y)*smooth(555,440,y)
      const follow=left+right
      X+=follow*(p.hair*.84+p.lock*sin(y*.031))
      Y+=follow*(-p.hair*.45+p.lock*cos(x*.029))
      const fingers=bell(x,639,45)*bell(y,407,53)
      X+=fingers*(-4.4*p.notice-2.2*p.wave)
      Y+=fingers*(-5*p.up-1.65*p.wave+4*p.nod)
    }
    if(tail||x>864&&y>633){
      const w=(tail?1:smooth(879,942,x))*smooth(774,556,y)
      const [u,v]=rot(x-943,y-717,p.tailFlex*w)
      const fishtail=w*bell(y,510,85)*sin(p.tailFlex*4)
      X+=943+u-x
      Y+=717+v-y+fishtail*(x-956)*.18
    }
    if(y>565&&y<1066){
      const edge=clamp(abs(x-624)/280)
      const w=smooth(560,807,y)*smooth(1003,860,y)*smooth(954,861,x)
      const flutter=w*p.secondary*(6.6*beat(p.t,3,-.006*x)+2.6*beat(p.t,5,.022*x))
      X+=edge*w*p.hair*.32+flutter*.55
      Y+=(.15+edge)*flutter*.65+edge*w*(4.3*p.up-5.2*p.nod)
    }
    return map(...trunk(X,Y))
  }
  const [sx,sy]=rot(19,67,p.shoulder)
  const ex=760+sx+8*p.reach,ey=482+sy+5*p.reach
  function upper(x,y){
    const [dx,dy]=rot(x-779,y-549,p.shoulder)
    const w=smooth(506,556,y+(x-768)*.33)
    return map(...trunk(mix(x,ex+dx,w),mix(y,ey+dy,w)))
  }
  function lower(x,y){
    const w=smooth(91,145,(x-779)*.684+(y-549)*.729)
    const [wx,wy]=rot(x-865,y-641,w*p.wrist)
    const [u,v]=rot(86+wx,92+wy,p.fore)
    return map(...trunk(ex+u,ey+v))
  }
  return {upper,lower,deform:(x,y)=>deform(x,y),tail:(x,y)=>deform(x,y,true),map}
}
