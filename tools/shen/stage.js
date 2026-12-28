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
// Orbit at the measured step length. The source and the game export use the same draw call.
function orbit(r,time,close,still){
  const t=walkCycle(time),part=t*8/WALK_PERIOD,n=Math.floor(part)
  const root=1+sqrt(2),unit=.474,length=560*unit*WALK_PERIOD/8
  const z=.235
  let cx=768-length*root/2,cy=872-length*z/2
  for(let j=0;j<=n;j++){
    cx+=min(1,part-j)*length*sin(PI*j/4)
    cy+=min(1,part-j)*length*z*cos(PI*j/4)
  }
  const dir=n>4?-1:1,i=n>4?8-n:n
  const fraction=(t+(dir<0?.5:0))%1
  const map=(x,y)=>[cx+x*unit*dir,cy+(y-groundY)*unit]
  const zoom=1+1.45*close
  r.begin(zoom,mix(768,cx,close),mix(512,min(813,cy-133),close))
  r.time(t*tau/WALK_PERIOD)
  r.quad('promenade',[0,0,1774,887],(x,y)=>[-256+x*1024/887,y*1024/887],{kind:2})
  petals(r,t,false)
  function shade(x,y,w,h,o){
    r.quad('shade',[0,0,700,132],(u,v)=>[x+(u-350)*w/700,y+(v-66)*h/132],{opacity:o})
  }
  shade(cx+45,cy+2,435,70,.47)
  shade(cx+81,cy+6,534,116,.17)
  const g=strideAt(fraction)
  for(const a of g.feet){
    const d=i*PI/4,dx=sin(d),depth=cos(d),side=a.leg===0?-1:1
    const f=a.x-g.origin
    const [x,y]=map(dx*f+depth*side*67,groundY+z*(depth*f-dx*side*52))
    if(!still){
      shade(x+dir*dx*19,y,115+78*dx,32,.50-.33*clamp(a.lift/65))
      shade(x+dir*dx*11,y+1,62+52*dx,16,.92-.86*clamp(a.lift/25))
    }
  }
  if(still)r.quad('original',[0,0,1254,1254],(x,y)=>[cx+(x-618)*1.222*unit,cy+(y-1242)*1.222*unit])
  else directionCell(r,fraction,i,map)
  petals(r,t,true)
  return {time:t,dir,view:i,center:cx,y:cy,unit}
}
