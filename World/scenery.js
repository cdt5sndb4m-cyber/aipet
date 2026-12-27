// 九街共用同一块画布，门牌与人物由上层地图定位。只在光照、天气或营业状态改变时重画。
(function(root){
  'use strict'
  const C=BayCity
  const {width:W,height:H}=C
  const shops=Object.values(C.sites).filter(b=>b.kind==='shop')
  const phase=t=>t<330||t>=1140?'night':t<435?'dawn':t<1010?'day':'dusk'
  const isOpen=(b,t)=>b.kind!=='shop'||!!C.onDuty(b.id,t)
  const key=(t,rain)=>phase(t)+'/'+rain+'/'+shops.map(b=>+isOpen(b,t)).join('')
  const level=b=>b.levels??(b.id==='boli88'?7:b.kind==='home'?3:b.kind==='neighbor'?1:
    ['boli92','chaoxi11','boli100','zhonglou13','tushu1','tushu16','heishi8'].includes(b.id)?2:1)
  const tower=b=>['dengshou2','zhonglou1'].includes(b.id)
  const height=b=>tower(b)?218:level(b)===7?245:110+(level(b)-1)*32
  const span=b=>Math.floor(572/C.tile(b.zone).streets.find(v=>v.id===b.road).sites.length)
  function paint(canvas,t,rain,n=0){
    const C=BayCity.tile(n),ward=BayCity.zones[n].ward
    if(canvas.dataset.light===key(t,rain)&&Number(canvas.dataset.zone)===n)return
    canvas.dataset.zone=n
    canvas.width=W;canvas.height=H
    const g=canvas.getContext('2d',{alpha:false})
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
      for(let k=0;k<n;k++)box(x+rand()*w,y+rand()*h,1+rand()*size,1+rand()*size*.4,pick(colors))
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
    function skyline(x,y,w,h){
      grad(x,y,w,h,tint('#1a284e','#93d5e3','#716794'),sky,tint('#82668c','#fff3c8','#ffe79b'))
      for(let j=0;j<76;j++)if(night)box(x+rand()*w,y+rand()*h*.55,rand()*1.8,1,'#fce2bda1')
      for(let i=0;i<3;i++){
        let u=x
        while(u<x+w){
          const bw=13+Math.floor(rand()*41),bh=Math.floor(h*(.16+rand()*.58-i*.07))
          const top=y+h-bh
          const color=night?['#4c507c','#323e6a','#1e3054'][i]:['#89b6bc','#7197a0','#557688'][i]
          box(u,top,bw,bh,color);box(u+4,top-5,bw*.5,7,color)
          if(rand()>.7){box(u+7,top-21,1,18,color);box(u+6,top-22,3,2,'#ff9776')}
          for(let a=4;a<bw-4;a+=6)for(let b=5;b<bh-7;b+=8)if(rand()<.42)box(u+a,top+b,3,3,
            pick(dim?['#ffa96c99','#a4b8dcaa','#fae098cf']:['#d6ead97d','#2f5b6b55']))
          u+=bw+rand()*7
        }
      }
    }
    function ground(){
      grad(0,0,W,H,sea,tint('#142e56','#4fbfca','#427999'),sea)
      const paving=tint('#4f5772','#e7bc93','#bd8781')
      const road=tint('#273456','#68778a','#594c69')
      box(32,23,W-64,1178,ink)
      box(35,28,W-70,1160,paving)
      for(const r of C.streets){
        const x=r.x,y=r.y
        const width=C.span
        g.save();g.beginPath();g.rect(x+38,y-289,width-76,323);g.clip()
        box(x+38,y-289,width-76,295,tint('#223f4c','#7eab70','#5c7870'))
        seed=14209+x+y+n*617
        if([2,4,5].includes(ward)||['boli','xingang','zhonglou','heishi','tushu'].includes(r.id)){
          skyline(x+39,y-289,width-78,175)
        }else{
          grad(x+39,y-289,width-78,174,sky,tint('#89638a','#fff7bf','#fec995'))
          for(let a=0;a<3;a++){
            const ridge=[x,y-108]
            for(let i=0;i<=width;i+=6)ridge.push(x+i,y-214+a*32+Math.sin(i/51+a*2)*28+rand()*6)
            path((night?['#505784','#294a67','#143753']:['#82a4ad','#539692','#407967'])[a],[...ridge,x+width,y-96])
          }
        }
        for(let k=0;k<21;k++)tree(x+43+k*31,y-94-rand()*36,48+rand()*72,pick([blue,green,green,blue,blue,maple]))
        box(x+36,y-69,width-79,48,ink)
        for(let i=41;i<width-39;i+=26)for(let l=0;l<4;l++)
          box(x+i-(l%2)*13,y-68+l*11,25,10,pick([paving,paving,paving,metal]))
        box(x+38,y-44,width-76,3,cream)
        if(dim)for(let j=0;j<r.sites.length;j++)glow(C.sites[r.sites[j]].x,y-44,43,'#f89956',.36)
        g.restore()
      }
      for(const y of [325,710])for(let x=132;x<2183;x+=28){
        if([800,1510].some(u=>Math.abs(u-x)<54))continue
        crown(x,y+74,16+rand()*7,pick([green,blue,blue]))
      }
      for(const x of [90,800,1510,2220]){
        box(x-37,32,74,1082,ink);box(x-36,32,72,1082,road)
        for(let y=49;y<1092;y+=30)box(x-1,y,2,15,'#f5d39a99')
        for(let j=0;j<3;j++){
          const v=325+j*385
          for(const dir of [-1,1])for(let i=-22;i<=22;i+=7)
            box(x+i-2,v+dir*47-9,4,18,'#edddb496')
          for(let y=v-270;y<v-76;y+=108){light(x-44,y,.85);light(x+45,y+33,.85)}
        }
      }
      for(const y of [325,710,1095]){
        box(54,y-34,W-108,68,road)
        for(const x of [90,800,1510]){
          box(x+36,y-37,638,4,ink)
          box(x+36,y+34,638,4,ink);box(x+36,y+36,638,2,cream)
          for(let i=69;i<660;i+=36)box(x+i,y,19,2,'#ffcc7c88')
          for(const u of [x+54,x+654])for(let j=-22;j<=22;j+=7)box(u-10,y+j,21,4,'#ffefc7a8')
          for(let j=0;j<120;j++)box(x+45+rand()*608,y-29+rand()*58,rand()*10,1,pick(['#c1e1f22e','#00032c41']))
          if(dim)for(let i=100;i<670;i+=148)glow(x+i,y-14,44,'#d98b5a',.13)
        }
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
    function harbor(){
      grad(0,1186,W,H-1186,tint('#10233e','#24738a','#44395e'),tint('#174673','#40b0ba','#595680'),sea)
      for(let k=0;k<4900;k++){
        const x=rand()*W,y=1186+rand()*209
        box(x,y,2+rand()*18,rand()*1.9,pick(['#0c1d414d','#8bdedd38','#69b8e450','#fffbdf50']))
      }
      for(let x=49;x<W-37;x+=32){
        box(x,1175,31,18,metal);box(x,1184,31,9,ink)
        box(x,1174,32,3,cream);box(x,1192,33,4,'#09192baf')
        if(x%64===49){
          box(x-1,1150,4,26,ink);box(x,1150,3,2,gold)
          cable(x,1153,64,6,false)
        }
      }
      for(let i=0;i<14;i++){
        const x=74+161*i
        if(i%2===0){
          for(let j=0;j<6;j++)crown(x+24*j,1153,13,pick([green,blue]))
          planter(x+34,1167,49)
        }else{
          for(let j=0;j<2;j++){
            const u=x+22+j*70
            box(u,1153,47,4,'#522f36');box(u,1146,47,5,'#b16c46');box(u,1151,46,1,gold)
            box(u+4,1157,3,6,ink);box(u+40,1157,3,6,ink)
          }
        }
        light(x,1168,1.4)
        if(i<13)cable(x,1090,161,23,true)
        if(dim){
          for(let j=0;j<95;j++){
            const d=Math.pow(rand(),1.83)
            box(x+(rand()-.5)*(27+d*42),1198+d*167,rand()*18+2,1+rand()*2,
              pick(['#ff9c4866','#ffa353aa','#ffe7a166','#fdca7677']))
          }
          glow(x,1213,59,'#fa9b47',.23)
        }
      }
      // 内陆河岸留出堤道与铁路，港口街区才有栈桥和泊船。
      if(![0,7].includes(ward)){
        box(0,1288,W,102,ink)
        box(0,1292,W,98,tint('#25474b','#83ac63','#68784d'))
        for(let j=0;j<52;j++){
          const x=j*46
          crown(x,1301,18+rand()*10,pick(ward===1?[green,green,blue]:[green,maple]))
          if(j%4===0)light(x,1329,.65)
        }
        if(ward===4||ward===5){
          box(0,1323,W,67,metal)
          for(let j=0;j<W;j+=14)box(j,1329,6,50,ink)
          for(const y of [1333,1369])box(0,y,W,4,cream)
          for(let j=0;j<10;j++){
            const x=88+j*175
            box(x-4,1332,173,40,ink)
            box(x,1322,162,43,pick(['#b45537','#296479','#317760']))
            for(let k=7;k<160;k+=11)box(x+k,1325,3,37,'#ffffff25')
            box(x,1322,162,3,cream)
          }
        }else for(let j=0;j<41;j++)tree(j*56,1400,45+rand()*60,pick([blue,green,maple]))
        return
      }
      for(let i=0;i<5;i++){
        const x=202+481*i
        for(let j=0;j<18;j++){
          box(x,1176+j*7,48,7,ink);box(x+2,1176+j*7,44,6,tint('#7a5360','#ad7253','#965847'))
          box(x,1176+j*7,47,1,'#f9c484a1')
          if(j%5===1)for(const a of [1,43]){
            box(x+a-3,1168+j*7,8,18,ink);box(x+a-3,1168+j*7,8,3,cream)
          }
        }
        skiff(x-55,1260,1);skiff(x+112,1314,.73)
        light(x+9,1294)
      }
      for(let i=0;i<6;i++)skiff(66+i*420,1357-i%2*42,.66)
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
      const y=r.y-60
      r.sites.forEach((id,k)=>{
        const b=C.sites[id],w=span(b)
        g.save();g.translate(b.x,y)
        seed=1881+n*211+i*495+k*371
        oval(6,3,w*.6,11,'#12102d77')
        if(tower(b))landmark(b,true)
        else if(b.park||['tushu26','chaoxi21','chaoxi15','dengshou9','yunshang12'].includes(id))landmarkPark(b,w)
        else facade(b,i*7+k)
        if(k===0||k===r.sites.length-1)tree((w/2+5)*(k===0?-1:1),6,96,pick([green,maple]))
        if(k<r.sites.length-1){
          const d=(C.sites[r.sites[k+1]].x-b.x)/2
          light(d,13)
        }
        g.restore()
      })
    }
    ground()
    C.streets.forEach(block)
    harbor()
    // 相邻街区在路口拼接，纵线跨过沿河步道，再接到下一街区。
    const asphalt=tint('#273456','#68778a','#594c69')
    if(n<56){
      box(756,1130,88,H-1130,ink)
      box(764,1110,72,H-1110,asphalt)
      for(let j=1120;j<H;j+=30)box(799,j,2,15,'#f5d39a99')
      for(let j=1134;j<H;j+=24){
        box(757,j,6,12,gold);box(837,j,6,12,gold)
      }
    }
    if(n>=8)box(764,0,72,33,asphalt)
    if(n%8!==0)box(0,676,55,68,asphalt)
    if(n%8!==7)box(W-55,676,55,68,asphalt)
    if(!sun&&!night)grad(0,0,W,H,'#f7825752','#f5a84716','#70307433')
    if(rain){
      box(0,0,W,H,'#24456442')
      for(let i=0;i<8400;i++){
        const x=rand()*W,y=rand()*H
        path('#b7e9fb4d',[x,y,x-3,y+9],1)
      }
    }
    canvas.dataset.light=key(t,rain)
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
    const road=r=>`<g class="avenue" transform="translate(${r.x+C.span/2} ${r.y+40})">
      <g class="streetName"><rect x="-65" y="-13" width="130" height="26" rx="7" fill="#172339" stroke="#98bcba"/>
      ${label(0,6,r.name,17,'#fff7d9')}</g></g>`
    const front=b=>{
      const w=Math.min(119,span(b)-5),h=height(b)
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
    const depth=[0,7].includes(C.zones[n].ward)?179:81
    let out=''
    for(let j=0;j<96;j++){
      const x=35+(j*193)%2250,y=1200+(j*161)%depth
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
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const col=n%8+i,row=Math.floor(n/8)+j
      if(col<0||col>7||row<0||row>7)continue
      const id=col+row*8,dx=C.zones[id].x-z.x,dy=C.zones[id].y-z.y
      const x0=Math.max(x,dx+(col?90:0)),y0=Math.max(y,dy+(row?100:0))
      const x1=Math.min(x+w,dx+(col<7?wide+90:W)),y1=Math.min(y+h,dy+(row<7?tall+100:H))
      if(x1>x0&&y1>y0)list.push({id,sx:x0-dx,sy:y0-dy,u:x0-x,v:y0-y,w:x1-x0,h:y1-y0})
    }
    return list
  }
  const adjoining=new Map()
  function releasePanels(){adjoining.clear()}
  function panorama(canvas,source,x,y,w,h,t,rain){
    const ctx=canvas.getContext('2d'),n=Number(source.dataset.zone)
    const tiles=panels(n,x,y,w,h)
    for(const [id] of adjoining)if(!tiles.some(p=>p.id===id))adjoining.delete(id)
    for(const p of tiles){
      let image=source
      if(p.id!==n){
        if(!adjoining.has(p.id))adjoining.set(p.id,document.createElement('canvas'))
        image=adjoining.get(p.id)
        paint(image,t,rain,p.id)
      }
      const a=Math.round(p.u*canvas.width/w),b=Math.round(p.v*canvas.height/h)
      ctx.drawImage(image,p.sx,p.sy,p.w,p.h,a,b,Math.round((p.u+p.w)*canvas.width/w)-a,Math.round((p.v+p.h)*canvas.height/h)-b)
    }
  }
  // 照片截取门牌前的场景，不复用人物或本地地图的天气。
  const prints=new Map()
  let photoBase
  function print(b,t,thumbnail=false,local=false){
    const source=document.getElementById('paintedTown')
    const stamp=(thumbnail||local?source.dataset.light:key(t,false))+b.id+(b.id==='zhonglou1'?t:'')+(thumbnail?'mini':'photo')
    if(prints.has(stamp))return prints.get(stamp)
    let base=source
    if(Number(source.dataset.zone)!==b.zone||!thumbnail&&!local&&source.dataset.light!==key(t,false)){
      photoBase??=document.createElement('canvas')
      paint(photoBase,t,(thumbnail||local)&&source.dataset.light.includes('/true/'),b.zone)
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
  root.BayScenery={clock,paint,signs,water,view,print,phase,key,panels,panorama,releasePanels}
})(globalThis)
