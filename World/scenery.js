// 九街共用同一块画布，门牌与人物由上层地图定位。只在光照、天气或营业状态改变时重画。
(function(root){
  'use strict'
  const C=BayCity,art=root.BayLandscape
  const {width:W,height:H}=C
  const shops=Object.values(C.sites).filter(b=>b.kind==='shop')
  const phase=(typeof module==='object'?require('./time'):root.BayWorld.real).daylight
  const isOpen=(b,t)=>b.kind!=='shop'||!!C.onDuty(b.id,t)
  const key=(t,rain)=>phase(t)+'/'+rain+'/'+shops.map(b=>+isOpen(b,t)).join('')+(art?.loaded?'/paint':'')
  const level=b=>b.levels?Math.min(b.levels,Math.max(1,Math.floor((b.headroom-110)/32)+1)):(b.id==='boli88'?7:b.kind==='home'?3:b.kind==='neighbor'?1:
    ['boli92','chaoxi11','boli100','zhonglou13','tushu1','tushu16','heishi8'].includes(b.id)?2:1)
  const openAir=b=>b.park||['tushu26','chaoxi21','chaoxi15','dengshou9','yunshang12'].includes(b.id)
  function height(b){
    if(b.id==='zhonglou1')return 253
    if(b.id==='dengshou2')return 222
    if(openAir(b))return 110
    if(b.id==='boli88')return 234
    const w=span(b)
    const ideal=b.kind==='home'?Math.min(244,Math.max(146,100+level(b)*26),w*2.44):
      b.kind==='neighbor'?Math.min(125,w*1.08):
      Math.min(162,Math.max(100,104+level(b)*15),w*1.38)
    return Math.round(Math.min(b.headroom,ideal))
  }
  const span=b=>b.lotWidth
  function paint(canvas,t,rain,n=0){
    if(canvas.dataset.light===key(t,rain)&&Number(canvas.dataset.zone)===n)return
    canvas.dataset.zone=n
    canvas.width=W;canvas.height=H
    // This canvas is a static source for street crops, tracking a bus and
    // snapshots for the journal. Avoid a GPU readback on each new crop.
    const surface=canvas.parentElement?.querySelector(':scope > .sea-light')
    const glints=surface?[]:null
    draw(canvas.getContext('2d',{alpha:false,willReadFrequently:true}),t,rain,n,null,glints)
    if(surface)surface.innerHTML=glints.join('')
    canvas.dataset.light=key(t,rain)
  }
  function draw(g,t,rain,n,clip=null,glints=null){
    const C=BayCity.tile(n),ward=BayCity.zones[n].ward
    const period=phase(t),night=period==='night',sun=period==='day',dim=!sun||rain
    const geom=BayCity.geography,z=BayCity.zones[n]
    const segments=geom.segments(n)
    const top=n>7?100:0,left=n%8?BayCity.left:0
    const right=n%8===7?W:BayCity.zones[1].x+BayCity.left
    const bottom=n>=56?H:BayCity.zones[8].y+100
    // Keep the roots of decorative trees out of the traffic lanes. Only
    // the crown can overhang a sidewalk, and never across a crop boundary.
    function besideRoad(x,y){
      for(const {pts,width} of segments){
        const r=width/2+15
        for(let i=0;i<pts.length;i+=2){
          const dx=pts[i]-x,dy=pts[i+1]-y
          if(dx*dx+dy*dy<r*r)return false
        }
      }
      return true
    }
    const material=(part,fallback)=>art?.surface(g,part,z,fallback)??fallback
    const turf=material(ward===1?'orchard':'grass','#a1bf7b'),sea=material('sea','#529da9')
    const paving=material('stone','#e8cda1'),sand=material('sand','#f5cf92')
    const lane=material('brick','#bc8972'),gravel=material('dirt','#d1b282')
    const asphalt=material('road','#748693'),cream='#fff1d2',ink='#665240'
    const lights=[],apartments=[]
    const outside=(x,y,w,h)=>clip&&(x+w<clip.x-1||x-w>clip.x1+1||y<clip.y-1||y-h>clip.y1+1)
    const native=g.getTransform().a===1
    const stamp=(name,x,y,w,h)=>outside(x,y,w/2,h)||art?.stamp(g,name,x,y,w,h,native)
    // The software street camera redraws adjoining districts from a translated
    // origin. Preserve the same sampling for the cold and warm crop caches.
    g.imageSmoothingEnabled=true
    g.imageSmoothingQuality='medium'
    let seed=1052
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const pick=a=>a[Math.floor(rand()*a.length)]
    const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
    function oval(x,y,w,h,c){
      g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill()
    }
    function path(c,pts,w=0){
      g.beginPath()
      for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
      if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
      else{g.closePath();g.fillStyle=c;g.fill()}
    }
    function grad(x,y,w,h,...colors){
      const a=g.createLinearGradient(x,y,x,y+h)
      colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c))
      box(x,y,w,h,a)
    }
    function glow(x,y,r,c,alpha=.6){
      const a=g.createRadialGradient(x,y,0,x,y,r)
      a.addColorStop(0,c);a.addColorStop(1,c+'00')
      g.save();g.globalCompositeOperation='screen';g.globalAlpha=alpha
      box(x-r,y-r,r*2,r*2,a);g.restore()
    }
    function shadow(x,y,w,h,opacity=.28){
      if(outside(x,y+h,w,2*h))return
      g.save()
      g.translate(x,y);g.scale(w,h)
      const grad=g.createRadialGradient(0,0,.15,0,0,1)
      grad.addColorStop(0,'rgba(69,49,41,'+opacity+')')
      grad.addColorStop(1,'#45312900')
      oval(0,0,1,1,grad)
      g.restore()
    }
    // 以街区和树根定位品种。裁切镜头与全景使用相同散点，沿接缝拍照时不会换树。
    const orchard=['sakura','citrus','jacaranda','sakura','citrus','jacaranda','sakura','citrus'][ward]
    function tree(x,y,h,name){
      const variant=geom.hash(x,y,n+61)
      const cut=variant<.29?orchard:variant<.4?'jacaranda':variant<.51?'citrus':name
      const flowering=cut!==name,w=h*(flowering?1.09:.89)
      if(x-w/2<left||x+w/2>right||y-h<top||y+4>bottom||
         outside(x,y+14,h,h+15)||!besideRoad(x,y))return
      shadow(x+h*.14,y,w*.53,h*.128,.35)
      shadow(x,y+1,w*.28,h*.049,.42)
      if(!stamp(cut,x,y+2,w,h))oval(x,y-h*.5,h*.37,h*.47,'#548363')
      if(flowering){
        const color=cut==='sakura'?'#ffcbdc':cut==='jacaranda'?'#d8c7ff':'#fff3c4'
        for(let j=0;j<9;j++){
          const a=geom.hash(x,j,n),b=geom.hash(j,y,n)
          oval(x+(a-.45)*w*.85,y-3+b*12,.65+a,.47+b*.25,color)
        }
      }
    }
    function planter(x,y,w,kind){
      const name=kind||['hydrangea','roses','meadow','planter'][Math.floor(geom.hash(x,y,ward)*4)]
      const a=w/2+x
      shadow(a+2,y+1,w*.66,w*.14)
      stamp(name,a,y+1,w,w*(name==='hydrangea'?.6:.71))
    }
    // In the rain, pavement carries a short broken reflection toward the
    // viewer. Keep this independent of the building and traffic seeds.
    const wet=[]
    function reflection(x,y,power){
      if(!rain||outside(x,y+54,43,65))return
      g.save()
      g.globalCompositeOperation='screen'
      g.translate(x,y)
      g.scale(.76,1.18)
      const strength=power*(night?.42:sun?.12:.28)
      const halo=g.createRadialGradient(0,9,0,0,9,31)
      halo.addColorStop(0,'#ffc05d');halo.addColorStop(.48,'#f6b45876')
      halo.addColorStop(1,'#dc812800')
      g.globalAlpha=strength*.58
      g.fillStyle=halo
      g.fillRect(-31,-22,62,62)
      for(let i=0;i<9;i++){
        const v=i*3.8+geom.hash(i,y)*2.7
        g.globalAlpha=strength*(1-v/45)*(.34+geom.hash(i,x)*.47)
        oval((geom.hash(x,i)-.5)*10,v,2+geom.hash(y,i)*12,.3+geom.hash(i,y)*.62,'#ffd582')
      }
      g.restore()
    }
    function light(x,y,r=1,onPier=false){
      if(rain&&!onPier)wet.push([x,y+2,.9])
      const pair=!onPier&&geom.hash(x,y,n)>.29,h=(pair?72:82)*r
      shadow(x+1,y,13,4)
      stamp(pair?'lanterns':'lamp',x,y,h*(pair?.676:.27),h)
      if(dim){
        const z=y-h*(pair?.7:.806)
        for(const u of pair?[x-h*.193,x+h*.193]:[x])
          lights.push([u,z,h*.35,'#ffaf44',.56],[u,z,h*.103,'#ffed9c',.94])
        lights.push([x,y,30*r,'#ffc165',.31])
      }
    }
    const coast=[0,7].includes(ward)
    const bank=x=>1156+25*Math.sin((x+z.x)/245)+19*Math.sin((x+z.x)/97+Math.floor(n/8)*.9)+11*Math.sin((x+z.x)/54)
    const inland=n<56
    const opposite=x=>1229+13*Math.sin((x+z.x)/183)+9*Math.cos((x+z.x)/47)
    const tip=x=>ward===0&&n%8===1?Math.min(1,Math.max(0,(2216-x)/204)):
      ward===7&&n%8===6?Math.min(1,Math.max(0,(x-94)/195)):1
    function line(points,color,width,dash=[]){
      g.save()
      g.lineJoin='round';g.lineCap='round'
      if(dash.length){g.setLineDash(dash);g.lineCap='butt'}
      path(color,points,width)
      g.restore()
    }
    // Shared by the full street and the clipped camera. Mirror the
    // painted shoreline, even where the channel tapers into the beach.
    function waterline(x){
      const y=bank(x),south=inland?Math.max(y+38,opposite(x)):H+50,t=tip(x)
      return [y+(1-t)*37,y+37+t*(south-y-37)]
    }
    // Just the live surface moves. Keep the pier lamps in register with
    // their own jetty and skip hulls, traffic lanes and the paving.
    function ripples(boats,piers){
      const rows=['','',''],lamps=[]
      const point=(x,y,w)=>{
        const u=Math.round(x),v=Math.round(y),k=Math.round(w)
        return 'M'+u+' '+v+'q'+(k>>1)+' -1.5 '+k+' -.3q'+(1-k/2)+' 1.6 '+(-k)+' .3Z'
      }
      for(let j=0;j<138;j++){
        const x=Math.round(16+geom.hash(j+171,n+17)*(W-36))
        const [near,far]=waterline(x),end=Math.min(far,H)
        if(end-near<21||boats.some(u=>Math.abs(u-x)<(inland?46:68))||
          piers.some(([u])=>Math.abs(u-x)<45))continue
        const y=Math.round(near+9+(end-near-18)*geom.hash(j+713,n+33))
        if(!besideRoad(x,y))continue
        const w=5+geom.hash(j+94,n)*13
        rows[j%3]+=point(x-w/2,y,w)
        if(j%3===1)rows[2]+=point(x+2,y+3.4,Math.max(4,w*.52))
      }
      if(dim)for(const [x,y] of piers){
        const end=waterline(x)[1]-3
        let reflection=''
        for(let i=0;i<14;i++){
          const v=y+3+i*3
          if(v>=end||v>=H||!besideRoad(x,v))break
          const w=(6+geom.hash(x,i)*13)*(1-i/17)
          reflection+=point(x-w/2+geom.hash(i,x)*7-4,v,w)
        }
        if(reflection)lamps.push(reflection)
      }
      for(const [i,d] of rows.entries())if(d)glints.push('<path d="'+d+'" class="foam'+i+'"/>')
      if(lamps.length)glints.push('<path d="'+lamps.join('')+'" class="gleam"/>')
    }
    function shore(){
      const edge=[],far=[]
      for(let x=-10;x<=W+12;x+=8){
        const [north,south]=waterline(x)
        edge.push(x,north)
        far.unshift(x,south)
      }
      const rim=edge.concat(far)
      if(ward===7)line(edge,sand,112)
      else{
        line(edge,'#826f57',49)
        line(edge,paving,45)
        line(edge,cream,3)
      }
      if(inland){
        line(far,'#826f57',25);line(far,paving,21);line(far,cream,3)
      }
      path(sea,rim)
      g.save();g.clip()
      grad(0,1090,W,270,'#adffda4a','#147dc814','#1944b567')
      if(inland)line(far,'#e2ffed95',7)
      line(edge,'#e2ffed9e',8)
      line(edge,'#fff8d13b',20,[20,11])
      // 岸影、泡沫和水面的短高光跟岸线走，船和栈桥随后盖在水上。
      line(edge,'#21567961',11)
      line(edge,'#fff9cb90',3.3,[17,8,38,19])
      for(let i=0;i<184;i++){
        const x=geom.hash(i,n,82)*W
        const [a,b]=waterline(x),y=a+(b-a)*geom.hash(n,i,84)
        if(outside(x,y+5,12,10))continue
        const size=1.7+3.2*geom.hash(i,n,85)
        oval(x,y,size,.69,'#fffdf3ad')
        if(i%7===1){
          oval(x,y,.66,size*.9,'#fffdf3e3')
          if(dim)glow(x,y,size*1.5,'#93ecff',.38)
        }
      }
      g.restore()
      const boats=[],piers=[]
      for(let j=0;j<8;j++){
        const x=110+j*272+rand()*125,y=bank(x)+(inland?(opposite(x)-bank(x))*.7:72+rand()*94)
        if(tip(x)<1||Math.abs(x-800)<102||inland&&opposite(x)-bank(x)<63)continue
        const boat=pick(['ferry','sails','trawler']),w=inland?57:66+rand()*41
        shadow(x,y,w*.6,w*.07)
        stamp(boat,x,y,w,w*(boat==='sails'?.94:.73))
        boats.push(x)
      }
      for(const anchor of [285,570,1120,1390,1840,2070]){
        const x=Math.round(anchor+rand()*122-61)
        if(tip(x)<1||boats.some(q=>Math.abs(q-x)<60))continue
        const y=bank(x)-14,h=inland?Math.min(84,(opposite(x)-y)*.8):92+rand()*47
        stamp('pier',x,y+h,Math.min(54,h*.56),h)
        light(x-14,y+h-6,.7,true)
        if(glints)piers.push([x-14,y+h])
        if(!inland)stamp('ring',x+11,y+26,25,28)
      }
      if(glints)ripples(boats,piers)
    }
    function field(x,y,size){
      stamp('field',x,y,size,size*.62)
    }
    function fountain(x,y){
      shadow(x,y+3,47,11)
      stamp('fountain',x,y+6,69,75)
      if(dim)lights.push([x,y-12,32,'#95e6f5',.37])
    }
    function courtyard(r){
      const c=r.court
      if(!c)return
      const x=c.x-z.x,y=c.y-z.y,w=Math.min(71,c.size*.46)
      oval(x+4,y-7,w+3,51,'#84686288')
      oval(x+3,y-9,w+2,51,cream)
      oval(x+3,y-9,w,49,paving)
      stamp('picket',x+w*.48,y-30,46,28)
      planter(x-w*.85,y+11,39)
      if(c.kind===0){fountain(x,y);return}
      if(c.kind===1){
        tree(x+6,y-13,97,'elm')
        planter(x-w*.68,y+13,2*w*.68)
      }else if(c.kind===2){
        for(const k of [-1,1]){
          const a=x+k*w*.48,b=y+18*k
          shadow(a,b,31,8)
          stamp('bistro',a,b,58,63)
        }
      }else{
        shadow(x,y+6,46,9)
        stamp('stall',x,y+8,82,78)
        if(dim)lights.push([x,y-30,46,'#ffd696',.42])
      }
    }
    function roadArt(linework){
      // 先铺所有路肩再刷路面，保证十字路口连续。人行巷、堤岸、干道各用一套材质。
      const color=kind=>({path:gravel,garden:sand,lane,quay:lane})[kind]||asphalt
      for(const {pts,width:w,type} of linework){
        if(type==='path'){line(pts,'#66805082',w+6);continue}
        line(pts,'#44315237',w+34)
        line(pts,'#946951',w+29);line(pts,paving,w+26)
        line(pts,'#fff3ce',w+8);line(pts,'#615275',w+3)
      }
      // A narrow alley meets the wider road at its curb.
      for(const {pts,width:w,type} of [...linework].sort((a,b)=>a.width-b.width))line(pts,color(type),w)
      for(const {pts,width:w,type} of linework){
        const main=type==='main',drive=main||type==='street',inner=pts.slice(6,-6)
        if(type==='path'){
          line(inner,'#ffefd290',7,[5,9]);continue
        }
        if(drive){
          line(inner,main?'#ffe1a6cd':'#fff0cfaf',1.65,main?[21,6,3,6]:[9,15])
          for(const start of [true,false]){
            const k=start?6:pts.length-8,x=pts[k],y=pts[k+1],angle=Math.atan2(pts[k+3]-y,pts[k+2]-x)
            g.save();g.translate(x,y);g.rotate(angle)
            for(let a=-w*.36;a<w*.4;a+=7)box(-10,a,20,3.6,'#fff6d8ac')
            box(start?15:-16,-w*.38,2,w*.76,'#f5e4ccaa')
            g.restore()
          }
        }else if(type==='quay')line(inner,'#5b3e2d4c',w-1,[1.25,8])
        if(main)for(let k=10;k<pts.length-12;k+=2){
          const x=pts[k],y=pts[k+1],angle=Math.atan2(pts[k+3]-y,pts[k+2]-x)
          g.save();g.translate(x,y);g.rotate(angle)
          for(const side of [-1,1])box(0,side*(w/2-4),14,1.8,'#fff0d2b0')
          g.restore()
        }
      }
    }
    function ground(){
      seed=158071+n*24973
      box(0,0,W,H,turf)
      if(ward===1)for(let i=0;i<40;i++)field(rand()*W,rand()*H,108+rand()*117)
      // 街心小径、绿地和树丛顺着本街的弯曲程度落在建筑后面。
      for(const [i,r] of C.streets.entries()){
        const a=i%3+n%8*3,b=Math.floor(i/3)+Math.floor(n/8)*3,trail=[]
        const above=(u,d)=>{
          const p=geom.curve(a,b,false,u)
          return [p.x-z.x,p.y-z.y-d]
        }
        const urban=[2,4,5].includes(ward)
        for(let j=0;j<=20;j++)trail.push(...above(j/20,207+Math.sin(j*.35+i)*44))
        line(trail,'#84634052',urban?30:18)
        line(trail,urban?paving:gravel,urban?27:15)
        line(trail,'#fff2c688',urban?20:11)
        for(let j=0;j<5;j++){
          const u=.09+.2*j,v=207+Math.sin(u*7+i)*44
          const [x,y]=above(u,v+(j%2?8:-26))
          if(x<left+42||x>right-42||y<top+34||!besideRoad(x,y))continue
          if(j===2)stamp('arbor',x,y,48,35)
          else if(j===4)stamp('picket',x,y,57,36)
          else planter(x-20,y,40)
        }
        const [cx,cy]=above(.24+rand()*.58,211)
        if(!urban&&i%3===1&&cy-65>top)stamp('pond',cx,cy+48,144,113)
        // Draw far trees first so near trunks meet the ground.
        const grove=[]
        for(let j=0;j<5;j++){
          const [x,y]=above(.1+rand()*.8,174+rand()*109)
          for(let a=0;a<(urban?3:5);a++)grove.push([x-66+rand()*132,y+rand()*56,52+rand()*51,pick(['pine','elm','elm','pine','maple'])])
        }
        grove.sort((a,b)=>a[1]-b[1]).forEach(q=>tree(...q))
      }
      if(coast)shore()
      if([2,3,4,6].includes(ward)){
        const river=[]
        // 河道沿纵街和石桥穿过两侧地块，避免从房屋下方穿出。
        const col=n%8*3+2,row=Math.floor(n/8)*3
        for(let j=Math.max(0,row-1);j<Math.min(23,row+3);j++)for(let k=0;k<=32;k++){
          const p=geom.curve(col,j,true,k/32)
          river.push(p.x-z.x-51-15*Math.sin(p.y/97),p.y-z.y)
        }
        line(river,'#766453',82);line(river,paving,77);line(river,'#beecdf',64)
        line(river,sea,58)
      }
      for(const b of Object.values(C.sites)){
        const y=BayCity.sites[b.id].entrance.y-z.y
        const w=Math.min(span(b)-4,b.park?160:126)
        const plaza=b.id==='zhonglou1'||b.bazaar||b.title.endsWith('公园')
        const apron=plaza?w:36+geom.hash(b.x,b.y)*24
        const steps=b.walkway.flatMap(p=>[p.x-z.x,p.y-z.y])
        line(steps,'#7d603e8c',apron+3);line(steps,plaza?paving:gravel,apron)
        if(!plaza)line(steps,'#684e4726',apron,[1.6,10])
        g.beginPath();g.roundRect(b.x-w/2,b.y-39,w,53,14);g.fillStyle=paving;g.fill()
        g.lineWidth=1.4;g.strokeStyle='#fff4d3ab';g.stroke()
        if(y-b.y>94&&w>104){
          const sign=b.x%2?1:-1
          planter(b.x+sign*41-15,b.y+38,30)
          stamp('arbor',b.x-sign*41,b.y+38,42,31)
        }
      }
      C.streets.forEach(courtyard)
      roadArt(segments)
      for(const [i,r] of C.streets.entries()){
        const a=n%8*3+i%3,b=Math.floor(n/8)*3+Math.floor(i/3)
        for(let k=0;k<4;k++){
          const pt=geom.curve(a,b,false,.18+k*.2+rand()*.08)
          const x=pt.x-z.x,y=pt.y-z.y+geom.widths[r.type]/2+19
          if(k===1&&i===4||coast&&y>bank(x)-4)continue
          if(k%3===0)light(x,y,.92)
          else if(k===1&&r.type!=='main')tree(x,y+18,66+rand()*24,pick(['elm','pine','maple']))
          else planter(x-24,y+5,48)
        }
        if(b===23)continue
        const q=geom.curve(a,b,true,.47)
        if(q.y-z.y<1000&&i!==4&&r.type!=='main'&&geom.hash(a,b,4)>.64)fountain(q.x-z.x+87,q.y-z.y-48)
      }
    }
    function park(b){
      const {x,y,id}=b,w=Math.min(span(b)-5,149)
      if(id==='tushu26'||b.title.endsWith('体育场')){
        stamp('track',x,y+2,w,Math.min(104,w*.91))
      }else if(['chaoxi15','chaoxi21','dengshou9'].includes(id)){
        stamp(id==='chaoxi21'?'landing':'cove',x,y+4,Math.min(118,w),122)
      }else{
        tree(x-w*.23,y-12,102,'pine');tree(x+w*.18,y-19,86,'elm')
        stamp(id==='yunshang12'?'deck':b.title.endsWith('花园')?'gate':'gazebo',x,y+1,w*.95,Math.min(w*.91,92))
        planter(x-w*.47,y+2,36,'roses')
      }
    }
    // Sconces at the painted doorposts, in the same atlas coordinates
    // as the window glass. Keep the pool of light on the pavement small.
    const entrances={
      bay:[[.349,.807],[.661,.807]],rose:[[.409,.835],[.674,.835]],
      sage:[[.303,.811],[.642,.811]],lemon:[[.352,.75],[.64,.75]],
      coral:[[.244,.835],[.76,.835]],ocean:[[.281,.848],[.72,.848]],
      ivory:[[.31,.853],[.757,.853]],hotel:[[.201,.845],[.796,.845]]
    }
    function building(b){
      const {x,y}=b,name=art?.facade(b),h=height(b)
      const w=name==='clock'?100:name==='lighthouse'?77:
        Math.min(span(b)-4,name==='bay'?112:b.kind==='home'?h*.63:b.kind==='neighbor'?132:146)
      // 门前保留供人行走的开口，灌木落在两侧，屋影向右后方延伸。
      shadow(x+w*.18,y-6,w*.68,23,.3)
      shadow(x+3,y+1,w*.66,12,.58)
      const garden=geom.hash(x,y,n+17)
      const side=garden>.5?1:-1
      if(w>=94&&garden>.23){
        stamp('picket',x+side*w*.42,y-5,w*.46,w*.28)
        planter(x-side*w*.43-19,y+6,38)
      }
      if(!stamp(name,x,y+1,w,h)){
        // A small recognizable silhouette while offline assets decode.
        const u=x-w*.42,v=y-h*.74
        box(u,v,.84*w,y-v,'#f6dfb6')
        path('#937260',[x-w*.49,v,x,y-h,x+w*.49,v])
        box(x-w*.085,y-h*.23,w*.17,h*.23,'#876751')
        return
      }
      if(w>=78){
        const size=Math.min(34,w*.29)
        planter(x+side*w*.39-size/2,y+5,size,garden>.6?'hydrangea':'roses')
      }
      if(!dim)return
      if(name==='lighthouse'){
        lights.push([x,y-h*.80,63,'#ffba50',.78],[x,y-h*.80,19,'#fff4a8',.96])
      }else if(name==='clock'){
        lights.push([x,y-126,21,'#fff4a9',.88])
      }else if(entrances[name]){
        apartments.push([name,x,y+1,w,h,native,seed])
        for(const [a,d] of entrances[name]){
          const left=x+(a-.5)*w,top=y+1+(d-1)*h
          lights.push([left,top,16,'#ffae54',.49],[left,top,5,'#fff1ae',.87])
        }
        lights.push([x,y-h*.04,w*.33,'#ffb460',.23])
        if(rain)wet.push([x,y+3,.55])
      }else if(isOpen(b,t)){
        if(rain)wet.push([x-w*.21,y+1,.43],[x+w*.19,y+3,.6])
        lights.push([x+w*.17,y-h*.28,w*.33,'#ffb54d',.65],[x-w*.245,y-h*.28,w*.18,'#ffc871',.59])
      }
    }
    function block(r,i){
      r.sites.forEach((id,k)=>{
        const b=C.sites[id],w=span(b)
        if(outside(b.x,b.y+36,Math.max(184,w+48),348))return
        seed=1881+n*211+i*495+k*371
        if(openAir(b))park(b)
        else building(b)
        if(w>125&&(k===0||k===r.sites.length-1))tree(b.x+(w/2-1)*(k===0?-1:1),b.y+6,66+rand()*37,pick(['elm','maple']))
        if(k<r.sites.length-1&&w>103)light((C.sites[r.sites[k+1]].x+b.x)/2,b.y+13)
      })
    }
    ground()
    C.streets.forEach(block)
    if(dim){
      // The sky affects every material, while lit windows, the clock,
      // sheltered shops and street lamps have their own sources.
      g.save()
      g.globalCompositeOperation='multiply'
      if(night)grad(0,0,W,H,'#8c8dc0','#6d77ab','#787ab4')
      else if(!sun)grad(0,0,W,H,period==='dawn'?'#ffe8ed':'#ffc4a5','#ffecca','#eed2d2')
      if(rain)box(0,0,W,H,night?'#ccd3f7':'#ccdef5')
      g.restore()
      if(night)box(0,0,W,H,'#18195025')
      if(rain)box(0,0,W,H,night?'#47447c14':'#697eca14')
      const strength=night?1:period==='dusk'?.66:sun?.25:.44
      for(const args of apartments)art.illuminate(g,...args,night,strength,glow)
      for(const [x,y,r,c,a] of lights){
        if(outside(x,y+r*2,r*2,r*4))continue
        glow(x,y,r,c,a*(night?1:sun?.38:.65))
      }
    }
    if(rain){
      for(const point of wet)reflection(...point)
      seed=6117+n*193
      for(let i=0;i<3220;i++){
        const x=rand()*W,y=rand()*H
        if(!outside(x,y+11,4,12))path('#e0f5ff58',[x,y,x-3,y+9],.9)
      }
    }
  }
  // At walking distance resolve just the visible rectangle in device pixels.
  // Drawing directly into clipped destination rectangles keeps lines sharp
  // across a seam, without a giant canvas or a second simulated map.
  function detail(canvas,n,x,y,w,h,t,rain){
    const ctx=canvas.getContext('2d',{alpha:false})
    const k=canvas.width/w,j=canvas.height/h
    for(const p of panels(n,x,y,w,h)){
      const a=Math.round(k*p.u),b=Math.round(j*p.v)
      ctx.save()
      ctx.beginPath()
      ctx.rect(a,b,Math.round(k*(p.u+p.w))-a,Math.round(j*(p.v+p.h))-b)
      ctx.clip()
      ctx.setTransform(k,0,0,j,(p.u-p.sx)*k,(p.v-p.sy)*j)
      draw(ctx,t,rain,p.id,{x:p.sx,y:p.sy,x1:p.sx+p.w,y1:p.sy+p.h})
      ctx.restore()
    }
  }
  function clock(svg,t){
    const hands=svg.querySelectorAll('.clock-hands path')
    if(hands.length<2)return
    hands[0].setAttribute('transform','rotate('+t*.5+')')
    hands[1].setAttribute('transform','rotate('+t*6+')')
  }
  function signs(n=0){
    const C=BayCity.tile(n)
    const label=(x,y,text,size,color,more='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle" font-weight="700" ${more}>${text}</text>`
    const road=r=>`<g class="avenue" transform="translate(${r.sign.x-BayCity.zones[n].x+(r===C.streets[4]?132:0)} ${r.sign.y-BayCity.zones[n].y+BayCity.geography.widths[r.type]/2+16})">
      <g class="streetName"><path d="M-48-11H48L59 0 48 11H-48L-59 0Z" fill="#284368" stroke="#ffe1a2" stroke-width="1.4"/>
      <path d="M-49-4L-47-1 -44 0 -47 1 -49 4 -51 1 -54 0 -51-1ZM49-4L51-1 54 0 51 1 49 4 47 1 44 0 47-1Z" fill="#ffd982"/>
      ${label(0,4.7,r.name,Math.min(14,84/r.name.length),'#fff8e1')}</g></g>`
    const front=b=>{
      const w=Math.min(124,span(b)-4),h=height(b)
      const size=Math.min(13.8,(w-11)/b.title.length)
      const plate=Math.min(w,b.title.length*size+17)
      const y=-Math.round(b.kind==='home'?Math.min(66,h*.36):h>200?62:Math.min(h*.44,65))
      const shop=b.kind==='shop',house=b.kind==='home'||b.kind==='neighbor'
      const bg=shop?'#833f50':house?'#1c575a':'#354472'
      const num=w/2-12
      const sign=Math.round(plate/2),end=sign-5
      return `<g class="front" transform="translate(${b.x} ${b.y})" data-site="${b.id}" role="button" tabindex="0" aria-label="${b.address} ${b.title}">
        <rect x="${-w/2}" y="${-h}" width="${w}" height="${h+7}" fill="transparent"/>
        ${b.id==='zhonglou1'?'<g class="clock-hands" transform="translate(0 -126)" stroke="#493321" stroke-linecap="round"><path d="M0 0V-9" stroke-width="2.4"/><path d="M0 0V-13" stroke-width="1.7"/><circle r="2.1" fill="#b77b2f"/></g>':''}
        <g class="awning">
          <g transform="translate(0 ${y})">
            <path d="M-${end}-10H${end}Q${end}-5 ${sign}-5V5Q${end} 5 ${end} 10H-${end}Q-${end} 5 -${sign} 5V-5Q-${end}-5 -${end}-10Z" fill="${bg}" stroke="#623e36" stroke-width="2.5"/>
            <path d="M-${end}-10H${end}Q${end}-5 ${sign}-5V5Q${end} 5 ${end} 10H-${end}Q-${end} 5 -${sign} 5V-5Q-${end}-5 -${end}-10Z" fill="none" stroke="#ffe4a7" stroke-width="1.2"/>
            ${label(0,size*.355,b.title,size,'#fff9de')}
          </g>
          <rect x="${num-12}" y="-19" width="24" height="14.5" rx="6" fill="#fff2d2" stroke="#98633f" stroke-width="1"/>
          ${label(num,-7.5,b.number,11,'#513627')}
        </g></g>`
    }
    return `<svg class="addresses" viewBox="0 0 ${W} ${H}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      ${C.streets.map(road).join('')}${Object.values(C.sites).map(front).join('')}</svg>`
  }
  // 独立于游戏时钟的装饰动画。每条光带只移动几像素。
  function water(n=0){
    if(![0,7].includes(C.zones[n].ward))return ''
    return `<svg class="sea-light" aria-hidden="true" viewBox="0 0 ${W} ${H}"></svg>`
  }
  function view(canvas,source,x,y,w,h){
    const g=canvas.getContext('2d')
    g.drawImage(source,x,y,w,h,0,0,canvas.width,canvas.height)
  }
  // 跟车时以世界坐标裁图。两侧严格按街区边界截断，不重复绘制交叉口。
  function panels(n,x,y,w,h){
    const list=[],z=C.zones[n]
    const wide=C.zones[1].x,tall=C.zones[8].y
    const first=C.area({x:x+z.x,y:y+z.y}),last=C.area({x:x+w+z.x,y:y+h+z.y})
    for(let row=Math.floor(first/8);row<=Math.floor(last/8);row++)for(let col=first%8;col<=last%8;col++){
      const id=col+row*8,dx=C.zones[id].x-z.x,dy=C.zones[id].y-z.y
      const x0=Math.max(x,dx+(col?90:0)),y0=Math.max(y,dy+(row?100:0))
      const x1=Math.min(x+w,dx+(col<7?wide+90:W)),y1=Math.min(y+h,dy+(row<7?tall+100:H))
      if(x1>x0&&y1>y0)list.push({id,sx:x0-dx,sy:y0-dy,u:x0-x,v:y0-y,w:x1-x0,h:y1-y0})
    }
    return list
  }
  const adjoining=new Map()
  function releasePanels(){adjoining.clear()}
  // The apartment is close to a district boundary. A slim strip of the
  // next district should not allocate a second full 2320 × 1390 surface.
  // Extend a crop on a small pan, keep its pixel grid aligned with the map.
  function crop(p,previous,light){
    const {sx,sy,w,h}=p,ex=sx+w,ey=sy+h
    if(previous&&previous.light===light&&sx>=previous.x&&sy>=previous.y&&ex<=previous.x1&&ey<=previous.y1)return previous
    const pad=224
    const x=Math.max(0,Math.floor(sx)-pad),y=Math.max(0,Math.floor(sy)-pad)
    const x1=Math.min(W,Math.ceil(ex)+pad),y1=Math.min(H,Math.ceil(ey)+pad)
    return {x,y,x1,y1,light}
  }
  function panorama(canvas,source,x,y,w,h,t,rain){
    const ctx=canvas.getContext('2d'),n=Number(source.dataset.zone)
    const tiles=panels(n,x,y,w,h)
    for(const [id] of adjoining)if(!tiles.some(p=>p.id===id))adjoining.delete(id)
    const light=key(t,rain)
    for(const p of tiles){
      let image=source,sx=p.sx,sy=p.sy
      if(p.id!==n){
        const last=adjoining.get(p.id),frame=crop(p,last,light)
        if(frame!==last){
          image=frame.image=last?.image||document.createElement('canvas')
          image.width=frame.x1-frame.x;image.height=frame.y1-frame.y
          const pen=image.getContext('2d',{alpha:false,willReadFrequently:true})
          pen.setTransform(1,0,0,1,-frame.x,-frame.y)
          draw(pen,t,rain,p.id,frame)
          adjoining.set(p.id,frame)
        }else image=frame.image
        sx-=frame.x;sy-=frame.y
      }
      const a=Math.round(p.u*canvas.width/w),b=Math.round(p.v*canvas.height/h)
      ctx.drawImage(image,sx,sy,p.w,p.h,a,b,Math.round((p.u+p.w)*canvas.width/w)-a,Math.round((p.v+p.h)*canvas.height/h)-b)
    }
  }
  // 照片截取门牌前的场景，不复用人物或本地地图的天气。
  const prints=new Map()
  let photoBase
  function print(b,t,thumbnail=false,local=false,rain=false){
    const source=document.getElementById('paintedTown')
    const light=(thumbnail||local)&&source?.dataset.light||key(t,rain)
    const stamp=light+b.id+(b.id==='zhonglou1'?t:'')+(thumbnail?'mini':'photo')
    if(prints.has(stamp))return prints.get(stamp)
    let base=source
    if(!source||Number(source.dataset.zone)!==b.zone||source.dataset.light!==light){
      photoBase??=document.createElement('canvas')
      paint(photoBase,t,(thumbnail||local)&&source?.dataset.light?source.dataset.light.includes('/true/'):rain,b.zone)
      base=photoBase
    }
    b=BayCity.project(b,b.zone)
    const card=document.createElement('canvas')
    const w=thumbnail?132:460,h=thumbnail?148:240
    card.width=w;card.height=h
    const zoom=thumbnail?Math.max(1,(height(b)+19)/h):b.id==='zhonglou1'?1.16:1
    const x=Math.max(0,Math.min(W-w*zoom,b.x-(thumbnail?66:284)*zoom))
    const y=Math.max(0,Math.min(H-h*zoom,b.y-(thumbnail?133:203)*zoom))
    view(card,base,x,y,w*zoom,h*zoom)
    if(b.id==='zhonglou1'){
      const g=card.getContext('2d')
      g.scale(1/zoom,1/zoom)
      g.translate(b.x-x,b.y-128-y)
      g.strokeStyle='#172039'
      for(const [degree,len] of [[t*.5,9],[t*6,13]]){
        const a=degree*Math.PI/180
        g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(a)*len,-Math.cos(a)*len);g.lineWidth=len===9?2.4:1.7;g.stroke()
      }
    }
    const url=card.toDataURL('image/png')
    if(prints.size>=72)prints.delete(prints.keys().next().value)
    prints.set(stamp,url)
    return url
  }
  // During a cold start the panel can be mounted before the paint sheets
  // finish decoding. Update the actual photos once, without re-rendering a
  // form or resetting the journal scroll, selected tab or keyboard focus.
  const pending=[]
  function still(b,t,{thumbnail=false,local=false,rain=false,background=false}={}){
    const args=[b,t,thumbnail,local,rain]
    const url=print(...args)
    const attr=background?'style="background-image:url('+url+')"':'src="'+url+'"'
    return !art?.ready||art.loaded?attr:attr+' data-street-photo="'+(pending.push(args)-1)+'"'
  }
  function reveal(){
    if(!pending.length)return
    for(const el of document.querySelectorAll('[data-street-photo]')){
      const args=pending[el.dataset.streetPhoto]
      if(!args)continue
      const url=print(...args)
      if(el.tagName==='IMG')el.src=url
      else el.style.backgroundImage='url('+url+')'
      delete el.dataset.streetPhoto
    }
    pending.length=0
  }
  root.BayScenery={height,clock,paint,signs,water,view,print,still,reveal,phase,key,panels,crop,panorama,detail,releasePanels,ready:art?.ready}
})(globalThis)
