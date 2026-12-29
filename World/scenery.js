// 九街共用同一块画布，门牌与人物由上层地图定位。只在光照、天气或营业状态改变时重画。
(function(root){
  'use strict'
  const C=BayCity
  const {width:W,height:H}=C
  const shops=Object.values(C.sites).filter(b=>b.kind==='shop')
  const phase=t=>t<330||t>=1140?'night':t<435?'dawn':t<1010?'day':'dusk'
  const isOpen=(b,t)=>b.kind!=='shop'||!!C.onDuty(b.id,t)
  const key=(t,rain)=>phase(t)+'/'+rain+'/'+shops.map(b=>+isOpen(b,t)).join('')
  const level=b=>b.levels?Math.min(b.levels,Math.max(1,Math.floor((b.headroom-110)/32)+1)):(b.id==='boli88'?7:b.kind==='home'?3:b.kind==='neighbor'?1:
    ['boli92','chaoxi11','boli100','zhonglou13','tushu1','tushu16','heishi8'].includes(b.id)?2:1)
  const tower=b=>['dengshou2','zhonglou1'].includes(b.id)
  const height=b=>tower(b)?218:level(b)===7?245:110+(level(b)-1)*32
  const span=b=>b.lotWidth
  function paint(canvas,t,rain,n=0){
    if(canvas.dataset.light===key(t,rain)&&Number(canvas.dataset.zone)===n)return
    canvas.dataset.zone=n
    canvas.width=W;canvas.height=H
    // This canvas is a static source for street crops, tracking a bus and
    // snapshots for the journal. Avoid a GPU readback on each new crop.
    draw(canvas.getContext('2d',{alpha:false,willReadFrequently:true}),t,rain,n)
    canvas.dataset.light=key(t,rain)
  }
  function draw(g,t,rain,n,clip=null){
    const C=BayCity.tile(n),ward=BayCity.zones[n].ward
    const period=phase(t),night=period==='night',sun=period==='day',dim=!sun||rain
    const ink=night?'#131d36':'#3e4859',gold='#ffce78',lamp='#fff3bc',sea=night?'#142f56':'#248dab'
    const sky=night?'#344372':sun?'#9edcdd':period==='dawn'?'#fdc798':'#f19b86'
    const tint=(a,b,c=b)=>night?a:sun?b:c
    const metal=tint('#39486a','#788e91','#776b88')
    const cream=tint('#b8b4c4','#fff2cb','#ffd497')
    const glass=tint('#273960','#6ca8b4','#715e86')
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
    function flecks(x,y,w,h,n,colors,size=3){
      const local=w===W&&h===H&&clip
      for(let k=0;k<n;k++){
        // Consume the same sequence in every crop. Never seed trees or
        // buildings from the size or position of the viewport.
        const a=x+rand()*w,b=y+rand()*h,c=1+rand()*size,d=1+rand()*size*.4,color=pick(colors)
        if(!local||a+c>=local.x-2&&a<=local.x1+1&&b+d>=local.y-2&&b<=local.y1+1)box(a,b,c,d,color)
      }
    }
    function crown(x,y,r,pal){
      oval(x,y,r,r*.88,pal[0])
      for(let j=0;j<12;j++){
        const a=j*2.4,l=r*(.5+rand()*.28)
        const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l*.82
        oval(u,v,r*.34,r*.31,pal[v>y?0:1])
      }
      for(let j=0;j<32;j++){
        const a=rand()*6.28,l=Math.sqrt(rand())*r*.93
        const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l*.72
        const k=v<y-r*.32?2:v<y+r*.3?1:0
        oval(u,v,r*.23,r*.17,pal[k])
        box(u-1,v-2,3,2,pal[k+1])
      }
    }
    const green=night?['#132b42','#174253','#266161','#508570']:['#236061','#3b8770','#69ab71','#c1d878']
    const blue=night?['#151f3e','#26385b','#365675','#637fa5']:['#264959','#367375','#539788','#97c474']
    const maple=night?['#452840','#803d4a','#c55846','#ff9e57']:['#843e44','#c85640','#ed883f','#ffcd65']
    function tree(x,y,h,colors){
      const r=h*.32
      oval(x+6,y,r*1.06,r*.24,'#0c143d66')
      box(x-4,y-h*.69,8,h*.7,ink);box(x-3,y-h*.65,2,h*.62,'#855e56')
      path(ink,[x-11,y-h*.55,x,y-h*.27,x+14,y-h*.57],3)
      crown(x-r*.42,y-h*.55,r*.81,colors)
      crown(x+r*.53,y-h*.57,r*.75,colors)
      crown(x,y-h*.84,r*.87,colors)
    }
    function planter(x,y,w){
      box(x-2,y-11,w+4,12,ink);box(x,y-10,w,9,'#a56049');box(x-1,y-10,w+2,3,'#efaa72')
      for(let i=3;i<w;i+=7)crown(x+i,y-13-rand()*3,5,green)
      flecks(x,y-20,w,7,Math.floor(w*.55),['#ffc566','#ff8593','#f69e57','#fae5b8'],1.5)
    }
    function light(x,y,r=1){
      box(x-5,y-4,11,6,ink);box(x-2,y-65,5,64,ink);box(x-1,y-60,1,59,metal)
      box(x-5,y-75,11,16,ink)
      box(x-4,y-74,8,12,dim?lamp:cream)
      box(x-1,y-74,1,12,'#c47843')
      path(ink,[x-9,y-75,x,y-84,x+9,y-75])
      box(x-7,y-77,14,2,gold)
      if(dim){
        path('#ffd67b16',[x-4,y-60,x-25,y,x+25,y,x+4,y-60])
        oval(x,y,28,9,'#ffa74738')
        glow(x,y,40*r,'#ffad41',.34);glow(x,y-67,32*r,'#ff993a',.69)
        glow(x,y-69,12,'#ffe68c',.95)
      }
    }
    function cable(x,y,w,sag,bulbs){
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w/2,y+sag*2,x+w,y)
      g.strokeStyle=ink;g.lineWidth=1.4;g.stroke()
      if(bulbs)for(let i=9;i<w;i+=14){
        const v=y+sag*4*(i/w)*(1-i/w)
        box(x+i-1,v,2,5,ink);box(x+i-2,v+4,4,4,i%3?lamp:'#ff965c')
        if(dim)glow(x+i,v+6,10,'#ffae50',.62)
      }
    }
    const geom=BayCity.geography,z=BayCity.zones[n]
    const coast=[0,7].includes(ward)
    const bank=x=>1156+25*Math.sin((x+z.x)/245)+19*Math.sin((x+z.x)/97+Math.floor(n/8)*.9)+11*Math.sin((x+z.x)/54)
    const inland=n<56
    const opposite=x=>1229+13*Math.sin((x+z.x)/183)+9*Math.cos((x+z.x)/47)
    const tip=x=>ward===0&&n%8===1?Math.min(1,Math.max(0,(2216-x)/204)):
      ward===7&&n%8===6?Math.min(1,Math.max(0,(x-94)/195)):1
    const turf=tint('#283f4f',ward===1?'#9cb760':'#86b477','#7b9262')
    const gravel=tint('#625975','#dec69b','#c99880')
    const paving=tint('#514c68','#e9d4a7','#ca9984')
    const asphalt=tint('#293456','#6c7984','#594c69')
    function line(points,color,width,dash=[]){
      g.save()
      g.lineJoin='round';g.lineCap='round'
      if(dash.length){g.setLineDash(dash);g.lineCap='butt'}
      path(color,points,width)
      g.restore()
    }
    function shore(){
      const edge=[],far=[]
      for(let x=-10;x<=W+12;x+=8){
        const y=bank(x),south=inland?Math.max(y+38,opposite(x)):H+50
        edge.push(x,y+(1-tip(x))*37)
        far.unshift(x,y+37+tip(x)*(south-y-37))
      }
      const rim=edge.concat(far)
      if(ward===7)line(edge,tint('#6e566e','#ffd890','#eeb779'),112)
      else{
        line(edge,ink,49)
        line(edge,gravel,44)
        line(edge,cream,3)
      }
      if(inland){
        line(far,ink,25);line(far,paving,21);line(far,cream,3)
      }
      path(sea,rim)
      g.save();g.clip()
      grad(0,1090,W,320,tint('#2e6080','#75d1c9','#69bdb5'),sea,tint('#112446','#187399','#2d6484'))
      for(let i=0;i<3300;i++){
        const x=rand()*W,y=1100+rand()*300
        box(x,y,rand()*31,rand()*3,pick(['#edfff757','#17547855','#173c6545','#a0f8fa52']))
      }
      if(inland)line(far,'#e2ffedb0',9)
      line(edge,'#e2ffedb0',10)
      line(edge,'#fff8d15c',29,[20,11])
      for(let j=0;j<9;j++){
        const x=50+rand()*(W-100)
        const y=bank(x)+(inland?Math.max(22,(opposite(x)-bank(x))*.62):57+rand()*104)
        if(Math.abs(x-800)>110&&(!inland||opposite(x)-bank(x)>68))skiff(x,y,inland?.56:.62+rand()*.59)
      }
      g.restore()
      for(const anchor of [285,570,1120,1390,1840,2070]){
        const x=Math.round(anchor+rand()*122-61)
        if(tip(x)<1||rand()<.23)continue
        const y=bank(x)-14,h=inland?Math.floor(Math.max(31,(opposite(x)-y)*.63)):68+Math.floor(rand()*99)
        box(x-19,y,52,h+9,'#132c4866')
        box(x-18,y,36,h,ink)
        for(let dy=1;dy<h-5;dy+=7)box(x-16,y+dy,32,6,pick([gravel,'#b97850','#c89062']))
        for(let k=0;k<h;k+=29)for(const side of [-15,15]){
          box(x+side-3,y+k-6,7,14,ink);oval(x+side,y+k-6,4,2,cream)
        }
        light(x-15,y+h-6,.76)
      }
    }
    function field(x,y,w,h){
      g.save();g.translate(x,y);g.rotate((rand()-.5)*.64)
      box(-5,-5,w+10,h+10,tint('#344452','#bfd171','#ad9d57'))
      for(let j=0;j<h;j+=11){
        box(0,j,w,9,pick(night?['#273443','#2e424f']:['#94b450','#aac853','#849e4c']))
        for(let a=0;a<w;a+=11)box(a,j,6,3,night?'#424f5a':'#dee872')
      }
      g.restore()
    }
    function fountain(x,y){
      oval(x+4,y+5,42,23,'#192d3d55')
      oval(x,y,41,23,ink);oval(x,y-4,39,21,cream);oval(x,y-4,35,17,sea)
      oval(x,y-4,28,14,'#79d2cb')
      for(const d of [-1,1]){
        for(let t=0;t<=1;t+=.1)oval(x+d*26*t,y-19-64*t*(1-t)+14*t,1.75,2,'#edffef')
      }
      box(x-4,y-29,8,27,cream);oval(x,y-28,15,6,ink);oval(x,y-30,15,6,cream)
      oval(x,y-31,12,4,'#8de2d4');oval(x,y-39,5,10,cream)
      if(dim)glow(x,y-12,45,'#a4fff5',.44)
    }
    function courtyard(r){
      const c=r.court
      if(!c)return
      const x=c.x-z.x,y=c.y-z.y,w=Math.min(71,c.size*.46)
      oval(x+3,y-9,w,49,paving);oval(x+2,y-10,w-5,44,gravel)
      if(c.kind===0){fountain(x,y);return}
      if(c.kind===1){
        tree(x+6,y-13,97,green)
        planter(x-w*.68,y+13,2*w*.68)
        return
      }
      // 院内有遮阳伞、露天茶座或果蔬摊，留出通往旁边门牌的路。
      const color=c.kind===2?'#e55b4a':'#308b89'
      if(c.kind===2){
        for(const k of [-1,1]){
          const a=x+k*w*.48,b=y+18*k
          oval(a+5,b+4,24,12,'#362d404d')
          for(const side of [-1,1]){
            oval(a+side*18,b-1,6,4,ink);oval(a+side*18,b-3,6,4,'#b57441')
          }
          oval(a,b-5,14,8,ink);oval(a,b-7,13,7,cream);box(a-1.5,b-33,3,29,ink)
          oval(a,b-31,24,14,ink);oval(a,b-32,23,13,color)
          for(const d of [-1,1])path(cream,[a,b-36,a+d*20,b-39,a+d*22,b-29,a,b-36,a+d*13,b-21,a+d*4,b-19])
        }
      }else{
        box(x-32,y-41,64,49,ink);box(x-29,y-31,58,37,'#a65e3f')
        for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)
          oval(x-24+i*19+j*5,y-18+k*5,3,3,['#ffa42e','#98bc41','#ef6551'][i])
        box(x-38,y-69,76,41,ink)
        for(let i=0;i<8;i++){
          const a=x-36+i*9
          box(a,y-67,9,36,i%2?cream:color)
          oval(a+4,y-32,5,5,i%2?cream:color)
        }
        box(x-34,y-47,68,4,'#40354f45')
      }
      if(dim)glow(x,y-30,46,lamp,.42)
    }
    function roadArt(linework){
      // 先铺所有路肩再刷路面，保证十字路口连续。人行巷、堤岸、干道各用一套材质。
      const color=kind=>kind==='path'?gravel:kind==='garden'?tint('#766385','#e3c185','#dfac74'):
        kind==='lane'?tint('#625571','#bb9782','#af8777'):kind==='quay'?tint('#575575','#c08a61','#b87155'):asphalt
      for(const {pts,width:w,type} of linework){
        if(type==='path'){line(pts,'#718247',w+7);continue}
        line(pts,'#2438404d',w+36);line(pts,ink,w+30);line(pts,paving,w+26);line(pts,cream,w+7);line(pts,ink,w+4)
      }
      for(const {pts,width:w,type} of linework)line(pts,color(type),w)
      for(const {pts,width:w,type} of linework){
        const main=type==='main',drive=main||type==='street',inner=pts.slice(6,-6)
        if(type==='path'){
          line(inner,cream,9,[4,7]);continue
        }
        if(drive){
          line(inner,main?'#ffd27db8':'#fce7bc99',2,main?[22,16]:[8,18])
          for(const start of [true,false]){
            const k=start?6:pts.length-8,x=pts[k],y=pts[k+1],angle=Math.atan2(pts[k+3]-y,pts[k+2]-x)
            g.save();g.translate(x,y);g.rotate(angle)
            for(let a=-w*.36;a<w*.4;a+=7)box(-10,a,20,3.6,'#fff6d8ac')
            box(start?15:-16,-w*.38,2,w*.76,'#f5e4ccaa')
            g.restore()
          }
        }else if(type==='quay')line(inner,'#45253355',w-1,[1.75,8])
        else if(type==='lane'){
          line(inner,'#ffedbe40',w-3,[1,9])
          line(inner,'#49293933',1)
        }
        for(let k=4;k<pts.length-6;k+=2){
          const x=pts[k],y=pts[k+1],angle=Math.atan2(pts[k+3]-y,pts[k+2]-x)
          if(x< -70||y< -70||x>W+70||y>H+70)continue
          g.save();g.translate(x,y);g.rotate(angle)
          for(let a=0;a<6;a++)box(rand()*16,(rand()-.5)*w*.9,1+rand()*7,1.3,pick(['#fef6c73b','#27213940','#fff2df26']))
          if(main&&k>=10&&k<pts.length-12)for(const side of [-1,1])
            box(0,side*(w/2-4),14,1.8,'#fff0d2b0')
          g.restore()
        }
      }
    }
    function ground(){
      seed=158071+n*24973
      box(0,0,W,H,turf)
      const segments=geom.segments(n)
      for(let i=0;i<480;i++){
        const x=rand()*W,y=rand()*H
        oval(x,y,23+rand()*104,14+rand()*42,pick(['#fae88b27','#174e5330','#8ec56122','#74d1b122']))
      }
      flecks(0,0,W,H,13000,['#174e4538','#f7ffe437','#f6de8727'],6)
      if(ward===1)for(let i=0;i<63;i++)field(rand()*W,rand()*H,88+rand()*242,54+rand()*92)
      // 街心小径、绿地和树丛顺着本街的弯曲程度落在建筑后面。
      for(const [i,r] of C.streets.entries()){
        const a=i%3+n%8*3,b=Math.floor(i/3)+Math.floor(n/8)*3,trail=[]
        const above=(u,d)=>{
          const p=geom.curve(a,b,false,u)
          return [p.x-z.x,p.y-z.y-d]
        }
        const urban=[2,4,5].includes(ward)
        for(let j=0;j<=20;j++)trail.push(...above(j/20,207+Math.sin(j*.35+i)*44))
        line(trail,urban?gravel:tint('#585471','#cfca88','#ca9d73'),urban?29:15)
        if(urban)line(trail,cream,1.7,[11,16])
        const [cx,cy]=above(.24+rand()*.58,211)
        if(!urban&&i%3===1){
          oval(cx,cy,104,44,gravel);oval(cx,cy,97,40,sea)
          oval(cx-9,cy+2,70,29,tint('#264f6c','#52bdb8','#5bb5ab'))
          flecks(cx-60,cy-18,120,32,38,['#a6e3c687'],12)
        }
        for(let j=0;j<6;j++){
          const [x,y]=above(.1+rand()*.8,168+rand()*119)
          for(let a=0;a<(urban?3:7);a++)tree(x-49+rand()*98,y+rand()*47,41+rand()*61,pick([blue,green,green,blue,maple]))
        }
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
        line(river,ink,82);line(river,gravel,77);line(river,'#91d7bc',64)
        line(river,sea,58);line(river,'#f2ffdf35',36,[3,24])
      }
      for(const b of Object.values(C.sites)){
        const y=BayCity.sites[b.id].entrance.y-z.y
        const w=Math.min(span(b)-4,b.park?160:126)
        const plaza=b.id==='zhonglou1'||b.bazaar||b.title.endsWith('公园')
        const apron=plaza?w:36+geom.hash(b.x,b.y)*24
        const steps=b.walkway.flatMap(p=>[p.x-z.x,p.y-z.y])
        line(steps,ink,apron+3);line(steps,plaza?paving:gravel,apron)
        line(steps,'#684e4726',apron,[1.6,10])
        box(b.x-w/2,b.y-41,w,59,paving)
        box(b.x-w/2,b.y+14,w,3,'#7d544c80')
        if(y-b.y>94&&w>104){
          const sign=b.x%2?1:-1
          planter(b.x+sign*41-15,b.y+38,30)
          box(b.x-sign*41-14,b.y+27,29,10,ink)
          box(b.x-sign*41-13,b.y+26,27,4,'#c47844')
          box(b.x-sign*41-13,b.y+32,27,3,'#db9959')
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
          else if(k===1&&r.type!=='main')tree(x,y+18,66+rand()*24,pick([green,blue,maple]))
          else planter(x-24,y+5,48)
        }
        if(b===23)continue
        const q=geom.curve(a,b,true,.47)
        if(q.y-z.y<1000&&i!==4&&r.type!=='main'&&geom.hash(a,b,4)>.64)fountain(q.x-z.x+87,q.y-z.y-48)
      }
    }
    function skiff(x,y,k){
      g.save();g.translate(x,y);g.scale(k,k)
      oval(3,3,54,6,'#061a3c80')
      path(ink,[-49,-20,56,-20,39,1,-35,1])
      path(cream,[-48,-19,54,-19,37,-6,-35,-6])
      box(-33,-8,72,4,'#b85446')
      for(let i=-26;i<=30;i+=13)oval(i,-13,3,3,ink)
      box(-29,-35,46,15,cream);box(-21,-44,26,10,cream);box(-32,-36,55,3,'#ad4946')
      for(let i=-24;i<=11;i+=10)box(i,-31,7,7,dim?gold:glass)
      box(-12,-69,2,26,cream);box(-21,-56,19,2,cream)
      box(-12,-69,14,7,'#e26152');box(26,-58,1,39,cream)
      path(cream,[28,-54,28,-24,46,-24])
      if(dim)glow(-5,-29,21,'#feaa42',.6)
      g.restore()
    }
    function windows(x,y,w,h,on){
      box(x-2,y-3,w+4,h+6,ink)
      grad(x,y,w,h,...(on?[lamp,'#ffc269','#ee7c42']:[glass,tint('#465580','#b3ddd9','#947585')]))
      box(x,y,w,3,'#6b2d3744')
      box(x+w*.47,y,2,h,ink);box(x,y+h*.33,w,1.3,ink)
      path('#ffffff42',[x,y+1,x+w*.48,y+1,x+1,y+h*.76])
      box(x-3,y+h+1,w+6,2,cream)
      if(on&&dim)glow(x+w*.5,y+h*.5,w*.95,'#ff8f36',.44)
    }
    function tileRoof(x,y,w,h,c){
      path(ink,[x-4,y+2,x+8,y-h-2,x+w-8,y-h-2,x+w+5,y+3])
      for(let i=h;i>0;i-=5){
        const off=i/h*11
        box(x+off,y-i,w-2*off,5,c);box(x+off,y-i,w-2*off,1,'#fff1ce77')
        for(let u=x+off;u<x+w-off;u+=7)box(u,y-i,1,4,'#171c3966')
      }
      box(x-4,y,w+8,4,ink);box(x-4,y,w+8,1,cream)
      box(x+6,y-h-3,w-12,3,c)
    }
    function landmark(b,on){
      const light=b.id==='dengshou2'
      const wall=light?cream:tint('#ad6652','#e09255','#de7755')
      const top=light?'#af413b':tint('#287285','#267779','#457988')
      path(ink,[-42,0,-25,-172,25,-172,42,0])
      path(wall,[-38,-1,-23,-171,23,-171,38,-1])
      if(light)for(const y of [-120,-56])path('#d74c40',[-30,y,30,y,33,y+25,-33,y+25])
      for(const y of [-98,-64,-30])windows(-7,y,14,17,on)
      path('#14214366',[13,-166,23,-166,38,0,16,0])
      for(let k=0;k<4;k++){
        const v=-k*40-3
        box(-38+k*3,v,76-k*6,6,ink);box(-39+k*3,v,78-k*6,2,cream)
      }
      box(-29,-177,58,30,ink);windows(-23,-174,46,24,true)
      path(ink,[-43,-177,0,-218,43,-177]);path(top,[-37,-179,0,-215,37,-179])
      for(let i=-24;i<=24;i+=8)path('#ffead680',[0,-214,i,-179],1.5)
      box(-1,-230,2,22,gold);oval(0,-231,3,3,gold)
      if(light){
        if(dim){
          path('#ffe7a538',[-10,-164,-161,-196,-161,-135,-10,-157])
          glow(-3,-160,56,'#ffd776',.83)
        }
      }else{
        oval(0,-128,30,30,ink);oval(0,-128,27,27,gold);oval(0,-128,23,23,lamp)
        for(let i=0;i<12;i++)oval(Math.cos(i*Math.PI/6)*20,-128+Math.sin(i*Math.PI/6)*20,1.6,1.6,ink)
      }
    }
    function landmarkPark(b,w){
      const track=b.id==='tushu26'||b.title.endsWith('体育场')
      const pier=b.id==='chaoxi21'
      const water=['chaoxi15','chaoxi21','dengshou9'].includes(b.id)
      if(track){
        for(const [i,c] of [ink,'#cb684c',cream,'#bb5e51',cream,'#ac5148',green[2]].entries())
          oval(0,-53,w*.49-i*3,52-i*4,c)
        box(-18,-75,36,42,green[1]);box(-17,-54,34,1,cream)
      }else{
        if(water){
          box(-w/2,-118,w,122,sea)
          flecks(-w/2,-117,w-5,115,76,['#6ecbd599','#b6dbc990'],8)
          if(pier)skiff(2,-82,.69)
        }else for(let i=0;i<6;i++)crown(-w/2+12+i*w/6,-81+rand()*13,22,green)
        for(let i=0;i<12;i++){
          box(-w/2+6,-58+i*5,w-12,5,ink)
          box(-w/2+6,-58+i*5,w-12,4,tint('#95635b','#cf8957','#bb7656'))
        }
        for(const d of [-1,1]){
          const u=(w/2-14)*d
          box(u-4,-85,8,85,ink);box(u-4,-84,3,85,'#cc8351')
          windows(u-5,-90,10,13,dim)
        }
        if(!pier)tileRoof(-w/2,-86,w,25,tint('#336b7a','#467c78','#576979'))
      }
    }
    function facade(b,i){
      const w=Math.min(116,span(b)-13),x=-Math.floor(w/2),levels=level(b)
      const wallH=levels===7?210:77+(levels-1)*32
      const c=pick([0,1,2,3])
      const theme=({
        boli66:0,boli88:4,boli92:2,boli100:3,zhonglou9:1,zhonglou13:5,zhonglou17:1,
        chaoxi11:3,tushu1:4,tushu16:4,xingang70:3,beike6:2,heishi2:5
      })[b.id]??(n&&b.style===1?[3,0,4,2,5,3,1,0][ward]:c)
      const [wall,roof]=[
        [tint('#8faaa8','#ffefca','#f6cc99'),'#228a85'],
        [tint('#c5765a','#ffc07b','#f9ae77'),'#be4144'],
        [tint('#ad807d','#ecb58c','#e59574'),'#a83f54'],
        [tint('#7287a6','#90babc','#92abb6'),'#36537e'],
        [tint('#9389a0','#eed2ac','#d59475'),'#365874'],
        [tint('#95545e','#cf8370','#cd665a'),'#774468']
      ][theme]
      const home=b.kind==='home'||b.kind==='neighbor'
      const modern=[2,4,5].includes(ward)||['boli88','boli66','boli100','zhonglou13','tushu1','xingang70'].includes(b.id)
      const on=isOpen(b,t)
      box(x-3,-wallH-2,w+6,wallH+8,ink)
      box(x,-wallH,w,wallH,wall)
      path(ink,[x+w+1,-wallH-2,x+w+11,-wallH-12,x+w+11,-7,x+w+1,6])
      box(x+w+3,-wallH,6,wallH-6,metal)
      for(let j=-wallH+3;j<-6;j+=6)for(let k=x+(j%4?2:7);k<x+w-10;k+=12)
        if(rand()<.24)box(k,j,10,3,pick(['#ffd4994a','#441c3944']))
      box(x,-wallH,w,8,'#18203983');box(x,-4,w,5,ink)
      for(const u of [x,x+w-6]){box(u,-wallH,6,wallH,roof);box(u,-wallH,1,wallH,cream)}
      // 檐瓦、烟囱及天台水箱
      if(modern){
        path(metal,[x-3,-wallH-3,x+8,-wallH-18,x+w+10,-wallH-18,x+w+3,-wallH])
        box(x+6,-wallH-27,26,21,ink);box(x+8,-wallH-25,22,18,wall)
        for(let j=0;j<4;j++)box(x+11,-wallH-22+j*3,16,2,metal)
        box(x+w-28,-wallH-31,19,23,ink);box(x+w-26,-wallH-29,14,16,roof)
        box(x+w-26,-wallH-22,14,2,cream)
        box(x+w-43,-wallH-44,2,42,ink);box(x+w-48,-wallH-38,18,2,metal)
        if(dim){box(x+w-43,-wallH-46,3,3,'#ff7055');glow(x+w-42,-wallH-46,7,'#ff5857')}
        box(x-4,-wallH-6,w+8,12,ink);box(x-4,-wallH-6,w+8,6,roof)
        box(x-4,-wallH-6,w+8,2,cream)
      }else{
        box(x+15,-wallH-43,14,35,ink);box(x+17,-wallH-40,9,31,'#aa5a4b')
        box(x+12,-wallH-44,19,4,cream)
        tileRoof(x,-wallH,w,26+i%2*6,roof)
        if(i%2){tileRoof(-17,-wallH-8,34,25,wall); windows(-6,-wallH-22,12,13,dim&&on)}
      }
      // 楼上逐户分窗，阳台、遮雨板与绿植
      const rows=levels===7?5:levels-1
      for(let j=0;j<rows;j++){
        const v=-wallH+11+j*(levels===7?27:32)
        const total=w>94?4:3,span=(w-12)/total
        for(let k=0;k<total;k++){
          const u=Math.floor(x+10+k*span),lit=rand()>(night?.29:.58)
          windows(u,v,span-9,16,lit&&on)
          if(lit&&dim)box(u+1,v+12,5,4,'#964045')
          if(k===0&&j%2)planter(u,v+21,span-8)
        }
        box(x,v+19,w,4,ink);box(x,v+18,w,2,cream)
        if(home&&j%2===0){
          box(x+2,v+8,w-4,2,ink)
          for(let k=x+2;k<x+w;k+=6)box(k,v+9,1,12,ink)
        }
      }
      // 临街铺面
      box(x+5,-51,w-10,51,ink)
      const cols=Math.floor((w-46)/2)
      for(const side of [-1,1]){
        const u=side<0?x+9:17
        windows(u,-42,cols,33,dim&&on)
        if(home){
          box(u+2,-42,4,32,roof);box(u+cols-6,-42,4,32,roof)
          crown(u+cols*.5,-17,8,green)
          box(u+cols*.5-4,-14,9,6,'#be6949')
        }else if(on){
          for(let j=0;j<3;j++){
            for(let k=2;k<cols-4;k+=5)box(u+k,-14-j*8-rand()*3,4,6,
              pick(['#9d4846','#4e777a','#ec9748','#663943','#fbe6a5']))
            box(u,-10-j*8,cols,2,ink)
          }
        }else for(let k=0;k<10;k++)box(u,-40+k*3,cols,2,metal)
      }
      box(-12,-44,24,44,roof);windows(-9,-40,18,26,on)
      box(5,-16,3,7,gold)
      box(-16,-1,32,5,metal);box(-19,3,38,3,cream)
      if(!home){
        for(let j=0;j<12;j++){
          const u=x+w*j/12,strip=j%2?cream:roof
          box(u,-51,w/12+1,9,strip)
          oval(u+w/24,-42,w/24,4,strip)
        }
        if(!on)box(x-2,-53,w+4,59,'#10204767')
        if(on&&dim)glow(0,-33,65,'#ff8639',.29)
      }else{
        box(x+3,-47,w-6,5,roof);box(x+3,-48,w-6,2,cream)
        box(-6,-47,12,3,lamp)
      }
      if(b.id==='boli92'||b.id==='dengshou5'||b.id==='chaoxi3'){
        oval(x+6,-26,10,13,'#ca4549');box(x-1,-40,14,4,ink);box(x-1,-14,14,3,ink)
        box(x+2,-33,3,15,gold);if(dim&&on)glow(x+5,-26,22,'#ff6335',.95)
      }
      if(b.id==='boli66'||b.id==='zhonglou13'){
        box(x,-wallH-1,w,5,roof);box(x,-wallH+4,w,2,gold)
        for(let j=0;j<w;j+=8)box(x+2+j,-wallH+1,3,2,on?lamp:ink)
      }
      if(b.id==='xingang74'){
        box(-6,-211,9,105,ink);box(-4,-211,4,105,gold)
        box(-80,-201,135,7,ink);box(-80,-200,135,3,gold)
        path(gold,[-78,-201,-2,-222,52,-201],2);box(-69,-197,1,74,ink)
      }
      if(b.id==='boli92'){
        // 屋顶咖啡杯灯箱
        const v=-wallH-33
        box(-3,v-19,5,24,ink);oval(0,v-16,21,21,ink);oval(0,v-16,19,19,roof)
        const neon=on?lamp:metal
        oval(8,v-14,6,5,neon);oval(8,v-14,4,3,roof)
        path(neon,[-11,v-20,8,v-20,5,v-10,-8,v-10])
        box(-11,v-8,23,2,neon)
        for(let j=0;j<2;j++)path(neon,[-6+7*j,v-23,-8+7*j,v-26,-5+7*j,v-30],1.8)
        if(dim&&on)glow(0,v-16,27,'#fb8b43',.52)
      }
      if(b.id==='boli66'){
        box(0,-wallH-27,37,21,ink);box(2,-wallH-25,33,17,roof)
        g.font='bold 13px sans-serif';g.fillStyle=lamp;g.fillText('24 h',5,-wallH-12)
      }
      if(b.id==='zhonglou13'){
        for(let k=0;k<4;k++){
          box(x+8+25*k,-wallH-22,22,27,ink)
          box(x+10+25*k,-wallH-19,18,21,[roof,'#ea8b47','#e3cf96',metal][k])
        }
        g.fillStyle=lamp;g.font='bold 13px sans-serif';g.fillText('C I N E M A',x+20,-wallH+25)
      }
      planter(x,-1,23);planter(x+w-22,3,22)
    }
    function block(r,i){
      r.sites.forEach((id,k)=>{
        const b=C.sites[id],w=span(b)
        // Each lot has a separate seed. Rain continues from the final one.
        if(clip&&!(rain&&i===C.streets.length-1&&k===r.sites.length-1)){
          const reach=Math.max(164,w*.75+115)
          if(b.x+reach<clip.x||b.x-reach>clip.x1||b.y+115<clip.y||b.y-Math.max(330,height(b)+96)>clip.y1)return
        }
        g.save();g.translate(b.x,b.y)
        seed=1881+n*211+i*495+k*371
        const foot=Math.min(116,w-13)/2
        path('#15243850',[-foot,2,-foot+23,-22,foot+33,-22,foot+3,7])
        oval(4,3,foot+6,9,'#12102d63')
        if(!b.levels&&!tower(b)&&height(b)>b.headroom)g.scale(1,Math.max(.68,b.headroom/height(b)))
        if(tower(b))landmark(b,true)
        else if(b.park||['tushu26','chaoxi21','chaoxi15','dengshou9','yunshang12'].includes(id))landmarkPark(b,w)
        else facade(b,i*7+k)
        if(w>121&&(k===0||k===r.sites.length-1))tree((w/2-1)*(k===0?-1:1),6,70+rand()*42,pick([green,maple]))
        if(k<r.sites.length-1){
          const d=(C.sites[r.sites[k+1]].x-b.x)/2
          if(w>103)light(d,13)
        }
        g.restore()
      })
    }
    ground()
    C.streets.forEach(block)
    if(!sun&&!night)grad(0,0,W,H,'#f7825752','#f5a84716','#70307433')
    if(rain){
      box(0,0,W,H,'#24456442')
      for(let i=0;i<8400;i++){
        const x=rand()*W,y=rand()*H
        if(!clip||x>=clip.x-2&&x<clip.x1+6&&y>=clip.y-12&&y<=clip.y1+1)path('#b7e9fb4d',[x,y,x-3,y+9],1)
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
      <g class="streetName"><rect x="-65" y="-13" width="130" height="26" rx="7" fill="#172339" stroke="#98bcba"/>
      ${label(0,6,r.name,17,'#fff7d9')}</g></g>`
    const front=b=>{
      const w=Math.min(119,span(b)-5),h=tower(b)?height(b):Math.min(height(b),b.headroom)
      const size=Math.min(16,Math.floor((w-8)/b.title.length))
      const plate=Math.min(w,b.title.length*size+16)
      return `<g class="front" transform="translate(${b.x} ${b.y})" data-site="${b.id}" role="button" tabindex="0" aria-label="${b.address} ${b.title}">
        <rect x="${-w/2}" y="${-h}" width="${w}" height="${h+7}" fill="transparent"/>
        ${b.id==='zhonglou1'?'<g class="clock-hands" transform="translate(0 -128)" stroke="#192336" stroke-linecap="round"><path d="M0 0V-11" stroke-width="3"/><path d="M0 0V-16" stroke-width="2"/></g>':''}
        <g class="awning">
          <rect x="${-plate/2}" y="-75" width="${plate}" height="23" rx="4" fill="#243049" stroke="#f2c783" stroke-width="1.4"/>
          ${label(0,-58,b.title,size,'#fff2c2')}
          <rect x="${w/2-30}" y="-35" width="29" height="18" rx="4" fill="#fff0c7" stroke="#482b39"/>
          ${label(w/2-15,-21,b.number,14,'#502f3a')}
        </g></g>`
    }
    return `<svg class="addresses" viewBox="0 0 ${W} ${H}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      ${C.streets.map(road).join('')}${Object.values(C.sites).map(front).join('')}</svg>`
  }
  // 独立于游戏时钟的装饰动画。每条光带只移动几像素。
  function water(n=0){
    if(![0,7].includes(C.zones[n].ward))return ''
    const depth=n<56?19:134
    let out=''
    for(let j=0;j<96;j++){
      const x=35+(j*193)%2250,y=(n<56?1189:1252)+(j*161)%depth
      out+=`<path d="M${x} ${y}h${4+j%14}" stroke="#ffedc2" stroke-width="2"/>`
    }
    return `<svg class="sea-light" aria-hidden="true" viewBox="0 0 ${W} ${H}">${out}</svg>`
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
    const light=thumbnail||local?source.dataset.light:key(t,rain)
    const stamp=light+b.id+(b.id==='zhonglou1'?t:'')+(thumbnail?'mini':'photo')
    if(prints.has(stamp))return prints.get(stamp)
    let base=source
    if(Number(source.dataset.zone)!==b.zone||source.dataset.light!==light){
      photoBase??=document.createElement('canvas')
      paint(photoBase,t,thumbnail||local?source.dataset.light.includes('/true/'):rain,b.zone)
      base=photoBase
    }
    b=BayCity.project(b,b.zone)
    const card=document.createElement('canvas')
    const w=thumbnail?132:460,h=thumbnail?148:240
    card.width=w;card.height=h
    const x=b.x-(thumbnail?66:284),y=b.y-(thumbnail?133:203)
    view(card,base,Math.max(0,Math.min(W-w,x)),y,w,h)
    if(b.id==='zhonglou1'){
      const g=card.getContext('2d')
      g.translate(b.x-x,b.y-128-y)
      g.strokeStyle='#172039'
      for(const [degree,len] of [[t*.5,11],[t*6,16]]){
        const a=degree*Math.PI/180
        g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(a)*len,-Math.cos(a)*len);g.lineWidth=len===11?3:2;g.stroke()
      }
    }
    const url=card.toDataURL('image/png')
    if(prints.size>=72)prints.delete(prints.keys().next().value)
    prints.set(stamp,url)
    return url
  }
  root.BayScenery={clock,paint,signs,water,view,print,phase,key,panels,crop,panorama,detail,releasePanels}
})(globalThis)
