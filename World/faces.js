(function(root){
  'use strict'
  const shop=typeof module==='object'?require('./tailor.js'):root.BayTailor
  const outfits=typeof module==='object'?require('./identity.js'):root.BayIdentity
  const locks=typeof module==='object'?require('./hair.js'):root.BayHair
  const folk=typeof module==='object'?require('./folk.js'):root.BayFolk

  // 色卡按暗部、固有色、受光面、反光分别选色。保持存档中各个色号的顺序。
  const hairTones=[
    ['#211b38','#302444','#423762','#514977','#7771a4','#b8b8e5','#887ac1','#f2e9ff'],
    ['#442438','#643448','#894450','#aa6056','#da8970','#ffb987','#e59074','#fff2cc'],
    ['#6f3043','#a53f3e','#ce5743','#ea7951','#ff9962','#ffd498','#ffac81','#fff7de'],
    ['#764153','#ac6457','#d5925b','#f1b966','#ffdc86','#fff3c5','#ffb488','#fffff2'],
    ['#132a47','#203d5a','#315675','#397991','#66b3b4','#b0eee1','#59bcd1','#e2fffa'],
    ['#392964','#584496','#775eb7','#9981d9','#c1a5f6','#edd6ff','#eeacdf','#fff5ff'],
    ['#55435f','#776285','#94869e','#bbaec8','#c5c3d8','#e0e0ee','#e8bcd8','#fffff9'],
    ['#773348','#984155','#c76172','#e58191','#f9a1b3','#ffc7c9','#ffac96','#fff5f4']
  ].map(([ink,deep,shade,base,light,shine,bounce,rim])=>({ink,deep,shade,base,light,shine,bounce,rim}))
  const skinTones=[
    ['#944558','#df887d','#ffb7a1','#ffe4d5','#fff5ed','#ff7779'],
    ['#883e50','#cc6e62','#f59a77','#ffc29c','#ffdfbd','#f45d63'],
    ['#733445','#ad5049','#d07551','#e99a6b','#ffc28c','#f35059'],
    ['#512436','#80333b','#a74e3f','#b96c4d','#e99260','#fc6065'],
    ['#391c34','#552539','#72373b','#874839','#b9654b','#db4d64']
  ].map(([ink,shadow,shade,base,light,rose])=>({ink,shadow,shade,base,light,rose}))
  const fabrics=[
    ['#562a43','#843142','#c1443e','#ed6846','#ffac65','#314477'],
    ['#182c46','#1c4556','#196966','#2d9983','#83e4c0','#d16348'],
    ['#201d41','#302759','#394998','#536ec0','#86baff','#883653'],
    ['#361d42','#5b204a','#8e3364','#be5384','#fc9da6','#593470']
  ].map(([ink,deep,shade,base,light,tie])=>({ink,deep,shade,base,light,tie}))
  const irisTones=[
    ['#2a1b47','#6f45a0','#ab84f9','#86ecff'],
    ['#42162b','#a74234','#fd9844','#ffe972'],
    ['#1a254b','#245775','#36baba','#bcffbd'],
    ['#271e4a','#51459e','#769eff','#ffb4fa'],
    ['#332043','#863649','#f66958','#ffcf78'],
    ['#202058','#3846aa','#858eff','#70f1ff']
  ]
  // 旧版十项、v15 分层捏脸、v16 分件穿搭各自完整校验。字段顺序同时用于放大图。
  const defaults={shape:0,hair:0,skin:0,color:0,eye:0,brow:0,mouth:0,extra:0,gap:3,height:3}
  const limits={shape:3,hair:4,skin:5,color:6,eye:3,brow:3,mouth:3,extra:4,gap:7,height:7}
  const layers={...defaults,iris:1,nose:0,clip:0,cheek:0,dye:0,shoes:0,bag:0}
  const wardrobe={...layers,bottom:0,hem:6,sole:0}
  const options={shape:['圆脸','鹅蛋脸','小尖脸'],hair:['碎短发','齐肩发','双丸子','羊毛卷','侧分短发','长卷发','高马尾','双麻花','飞翘短发'],
    eye:['杏眼','笑眼','圆眼','丹凤眼'],brow:['平眉','弯眉','挑眉','浓眉'],mouth:['微笑','抿嘴','开怀','猫猫嘴'],
    nose:['小巧','翘鼻','圆鼻'],cheek:['自然','雀斑','泪痣','爱心'],extra:['无','金丝圆镜','方框眼镜'],
    clip:['无','星星发夹','绢花','蝴蝶结','交叉发卡'],shoes:['短靴','蝴蝶结','帆布鞋'],bag:['无','邮差包','相机','猫咪包','帆布包'],
    coat:['羊羔外套','灯塔斗篷','领航制服','茶会披肩'],bottom:['翻边短裤','花边裙','工装裤','格纹裙','运动短裤','星河长裙']}
  for(const g of shop.goods)options[g.key][g.index]=g.item
  const palette=['#bc4539','#27866d','#415d9f','#a54575','#794f9b','#de8c32','#364054','#56aabb']
  const palettes={skin:skinTones.map(c=>c.base),color:['#382d45','#914f36','#ca4f37','#efb853','#2c6775','#8261ab','#cbccd9','#f699ad'],
    iris:irisTones.map(c=>c[1]),dye:palette,hem:palette,sole:palette,coat:palette.slice(0,4)}
  const ranges=Object.fromEntries(Object.keys(wardrobe).map(k=>[k,(options[k]||palettes[k])?.length||7]))
  const layerBounds=Object.fromEntries(Object.keys(layers).map(k=>[k,k==='bag'?4:k==='shoes'?3:ranges[k]]))
  const validName=name=>typeof name==='string'&&/^[\p{L}\p{N}·]{1,10}$/u.test(name)
  function fields(value,bounds){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==Object.keys(bounds).length)
      throw Error('请完整设置角色外观')
    const look={}
    for(const [key,count] of Object.entries(bounds)){
      const v=value[key]
      if(!Object.hasOwn(value,key)||!Number.isInteger(v)||v<0||v>=count)throw Error('角色外观无效')
      look[key]=v
    }
    return look
  }
  function validate(value){
    return fields(value,value?.bottom!==undefined?ranges:value?.iris!==undefined?layerBounds:limits)
  }
  // 只在穿戴或打开衣橱时换算。旧档联动的裙装、鞋色和配饰保留原搭配。
  function dress(look,coat){
    const f=validate(look)
    if(f.bottom!==undefined)return f
    const v=f.iris!==undefined?f:{...f,iris:[0,2,1,3][f.hair],nose:0,extra:+(f.extra===1),cheek:+(f.extra===2),
      clip:+(f.extra===3),dye:coat,shoes:coat%2,bag:+(coat===0)}
    return {...v,bottom:coat%2,hem:coat%2?v.dye:6,sole:v.dye}
  }
  function basic({coat,look}){
    const f={...look}
    if(f.shoes>=3)f.shoes=f.shoes===3?0:1
    if(f.bottom>=6)f.bottom=f.bottom===6?2:3
    return {coat:coat===4?1:coat===5?2:coat,look:f}
  }
  function previous(look){
    const f=validate(look)
    if(f.bottom===undefined)return f
    const {bottom,hem,sole,...v}=basic({look:f}).look
    if(v.bag===4)v.bag=1
    return v
  }
  const ownsTote=player=>!!player.items?.some(p=>p.site==='zhonglou9'&&p.item==='帆布包')
  // 常穿架只保留穿戴。取用时眼睛、肤色、发型、雀斑等一律跟当前试衣者。
  const pieces=['extra','clip','dye','shoes','bag','bottom','hem','sole']
  const suitBounds={coat:options.coat.length,...Object.fromEntries(pieces.map(k=>[k,ranges[k]]))}
  const maxSuits=6
  function suit({look,coat}){
    const f=dress(look,coat)
    return {coat,...Object.fromEntries(pieces.map(k=>[k,f[k]]))}
  }
  function tryOn(person,outfit){
    const {coat,...parts}=fields(outfit,suitBounds)
    return {coat,look:{...dress(person.look,person.coat),...parts}}
  }
  function closet(list){
    if(!Array.isArray(list)||list.length>maxSuits)throw Error('常穿搭配数量无效')
    const rows=Array.from(list,item=>fields(item,suitBounds))
    if(new Set(rows.map(row=>JSON.stringify(row))).size!==rows.length)throw Error('常穿搭配不能重复')
    return rows
  }
  function classic(look){
    const f=validate(look)
    if(f.iris===undefined)return f
    const {shape,hair,skin,color,eye,brow,mouth,extra,gap,height,cheek,clip}=f
    return {shape,hair:[0,1,2,3,0,1,2,2,0][hair],skin,color:[0,1,2,3,4,5,0,5][color],
      eye:eye===3?0:eye,brow:brow===3?0:brow,mouth:mouth===3?0:mouth,extra:extra?1:clip?3:cheek?2:0,gap,height}
  }

  // 关节交给 motion 驱动，衣服和道具缓存为双倍分辨率的独立部件。
  let drawing=0
  function brush(ctx){
    const prefix=ctx?'':'bay-paint-'+(++drawing)+'-'
    let n=0,defs='',body=''
    const gradient=(radial,points,colors)=>{
      if(ctx){
        const color=radial?ctx.createRadialGradient(points[0],points[1],0,...points):ctx.createLinearGradient(...points)
        colors.forEach((c,i)=>color.addColorStop(i/(colors.length-1),c))
        return color
      }
      const tag=radial?'radialGradient':'linearGradient',id=prefix+(n++)
      const axes=radial?['cx','cy','r']:['x1','y1','x2','y2']
      defs+='<'+tag+' id="'+id+'" gradientUnits="userSpaceOnUse"'+axes.map((k,i)=>' '+k+'="'+points[i]+'"').join('')+'>'+
        colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</'+tag+'>'
      return 'url(#'+id+')'
    }
    const lin=(x,y,u,v,...colors)=>gradient(false,[x,y,u,v],colors)
    const sun=(x,y,r,...colors)=>gradient(true,[x,y,r],colors)
    function paint(geometry,fill,stroke,width){
      if(ctx){
        if(fill){ctx.fillStyle=fill;ctx.fill(geometry)}
        if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(geometry)}
      }else{
        body+='<'+geometry+' fill="'+(fill||'none')+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+width+'"':'')+'/>'
      }
    }
    const p=(d,fill,stroke,w=.62)=>paint(ctx?new Path2D(d):'path d="'+d+'"',fill,stroke,w)
    const l=(d,stroke,w=.5)=>p(d,null,stroke,w)
    function o(x,y,rx,ry,fill,stroke,w=.62){
      if(ctx){
        const shape=new Path2D()
        shape.ellipse(x,y,rx,ry,0,0,Math.PI*2)
        paint(shape,fill,stroke,w)
      }else paint('ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"',fill,stroke,w)
    }
    function at(x,y,sx,sy,fn){
      if(ctx){ctx.save();ctx.translate(x,y);ctx.scale(sx,sy)}
      else body+='<g transform="translate('+x+' '+y+') scale('+sx+' '+sy+')">'
      fn()
      if(ctx)ctx.restore()
      else body+='</g>'
    }
    const pair=fn=>{fn(-1);at(100,0,-1,1,()=>fn(1))}
    const star=(x,y,size,c='#fffdf0')=>at(x,y,size,size,()=>p('M0 -1Q.1 -.13 .83 0Q.1 .1 0 1Q-.1 .1 -.83 0Q-.1 -.13 0 -1',c))
    const finish=()=>'<defs>'+defs+'</defs><g stroke-linejoin="round" stroke-linecap="round">'+body+'</g>'
    return {p,l,o,at,pair,star,lin,sun,finish}
  }

  const ribbon='#382640',gold='#edaa51',pearl='#fff1bc',cream='#fffaf0'
  function gem(b,x,y,r,c){
    const {p,l,o,at,star,lin}=b
    at(x,y,r,r,()=>{
      p('M0 -1.28L.43 -.5 1.05 0 .42 .52 0 1.27 -.44 .49 -1.05 0 -.44 -.53Z',lin(-.6,-1,.5,1,pearl,gold,'#be6847',pearl),ribbon,.16)
      p('M0 -.9L.64 0 0 .9 -.64 0Z',lin(0,-.95,0,.95,c.deep,c.base,c.light),c.ink,.09)
      p('M0 -.9L0 0H-.64ZM0 .9V0H.64Z','#ffffff66')
      l('M-.72 -.22L-.45 -.51M.42 .45L.69 .17',cream,.1)
      o(-.17,-.4,.115,.12,cream)
      star(.27,.07,.18)
    })
  }

  const eyeLine=f=>47+(f.height-3)*.8
  const eyeSpan=f=>13.5+(f.gap-3)*.82
  function complexion(b,f,s){
    const {p,l,o,sun,pair,at}=b
    const chin=[
      'Q80 54 71 60C59 68.5 41 68.5 29 60Q20 54 21 40',
      'Q78 55 67 62Q50 74 33 62Q22 55 21 40',
      'C78 54 70 59 55 66Q50 68.5 45 66C30 59 22 54 21 40'
    ][f.shape]
    pair(()=>{
      p('M24 47C15 39 14 54 22 55Q27 56 26 51Z',s.base,s.ink,.76)
      p('M21 51Q16 46 20 51Q18 48 22 49Z',s.shadow)
      l('M19.8 53Q21 54 22 53',s.light,.6)
    })
    p('M21 40Q22 15 50 16Q78 15 79 40'+chin+'Z',sun(49,50,30,s.light,s.base,s.shade,s.shadow),s.ink,.9)
    // 靠近发际线的暖投影和颧骨的透光。
    pair(()=>{
      o(30.8,54,7,5.7,sun(31,54,6.6,s.rose+'73',s.rose+'35',s.rose+'00'))
      l('M28.6 54.3l-.7 1.5m2.7-1.3l-.7 1.44m2.6-1.28l-.69 1.3m2.5-1.42l-.6 1.14',s.shadow+'9c',.48)
      l('M28 52.6l1.3 .13',s.light,.73)
      if(f.cheek===1){
        for(const [x,y,r] of [[29,53,.62],[32,54,.68],[34,52,.62],[36,54.7,.52],[39,53.6,.48],[43,54.2,.39]])
          o(x,y,r,r*.86,s.ink+'cb')
      }
    })
    if(f.cheek===2)o(65,55,.95,.9,'#512e37')
    if(f.cheek===3){
      p('M67 54C64 50 61 54 67 57.6C73 54 70 50 67 54','#d73e59',s.ink,.33)
      o(65.4,53.9,.45,.45,cream)
    }
    if(f.nose===1){
      p('M50 50.5L48.6 53.8L51.9 53.6L50 54.8Z',s.shadow)
      l('M49.5 51.5L49 53',s.light,.92)
    }else if(f.nose===2){
      o(50,53.1,2.1,1.63,sun(50,52.45,2,s.light,s.shade,s.shadow))
      o(49.6,52.65,.65,.45,cream)
    }else p('M49 53.4Q50 54.2 51 53.5L50 54.6Z',s.shadow+'a6')
    o(49.6,52.8,.64,.48,s.light)
    const lip=f.shape===1?.7:0
    at(50,58+lip,1,1,()=>{
      if(f.mouth===0){
        l('M-4.1 -.4Q-1 2.8 2.9 .32L4 -.58',s.ink,.79)
        p('M2.65 .4Q4 -1 4.5 -1Q4.2 .2 2.65 .4',s.ink)
      }else if(f.mouth===1){
        l('M-2.45 .32Q-.42 -.68 1.75 .1',s.ink,.84)
        o(2.7,.34,.38,.31,s.ink)
      }else if(f.mouth===3){
        l('M-4 -.42C-3 2.3 -.7 2.05 0 .01C.52 2.2 3 2.3 4 -.42',s.ink,.88)
      }else{
        p('M-4.9 -1Q-.9 -.11 4.9 -1.3Q4.4 4 .54 4.1Q-3.7 4 -4.9 -1Z','#9b354c','#672238',.56)
        p('M-3.65 1.22Q.3 -.23 3.93 1Q.67 6.8 -3.65 1.22Z','#ff8781')
        p('M-4.4 -.88Q0 -.19 4.47 -1.14L3.74 -.09Q-.2 .61 -4 -.1Z',cream)
      }
      l(f.mouth===2?'M-.97 5.07l1.41 -.1':'M-.93 2.49l1.65 -.1',s.light,.58)
    })
  }

  // 刘海前留出一层淡眉，调高眼睛时也能看清眉形。
  function brows({p,pair,at},f,h){
    pair(()=>at(50-eyeSpan(f),eyeLine(f)-(f.extra?2.4:.7),1,1,()=>{
      p(['M-6 -8.9Q-.9 -10.5 5 -9.2L5.13 -8Q-1 -9.6 -6 -8.9',
         'M-6.1 -8Q-2.45 -12.49 4.8 -9.54L4.6 -8.55Q-1.9 -11 -6.1 -8',
         'M-6.34 -11.8Q-2 -11.7 5.2 -8L4.68 -6.72Q-1 -10.4 -6.34 -11.8',
         'M-7.2 -9.7Q-2 -12 5.7 -9.3L5 -7.3Q-1.5 -9.3 -7.2 -9.7'][f.brow],
        h.ink+'ca',h.shine+'77',.24)
    }))
  }

  function expression(b,f,s){
    const {p,l,o,at,pair,star,lin,sun}=b
    const [edge,iris,glow,spark]=irisTones[f.iris]
    const lash='#361b32',wide=f.eye===2
    pair(side=>at(50-eyeSpan(f),eyeLine(f),1,f.eye===3?.74:1,()=>{
      if(f.eye===1){
        l('M-6 -1.3Q-.7 -6.3 4 -2',s.shadow+'99',.56)
        p('M-9.7 -1.6L-6.3 -.5Q1 -6.6 6.5 2Q.1 -3.2 -6.6 2L-6.2 .62L-8.3 .98L-7.4 .08Z',lash,lash,.44)
        p('M-5.3 -.94L-7.45 -3.79Q-5 -.92 -3.89 -1.76L-4.1 -3.12L-2.7 -1.26Z',lash)
        l('M-5.8 2.37l1.46 -.79',s.shadow,.52)
        return
      }
      if(f.eye===3)p('M-11.5 -7L-5 -4.8L-4.3 -3.2L-6.5 .5Z',lash)
      const opening=wide?'M-7.36 -.7Q-7.36 -6.85 .1 -7Q5.64 -7 6.44 -.8Q6.53 6.75 .37 6.88Q-7.67 6.48 -7.36 -.7':
        'M-7.6 -2.2Q-5.3 -6.2 .15 -5.94Q5.71 -5.53 6.34 -1Q5.84 5.67 .7 5.92Q-6.34 5.88 -7.6 -2.2'
      l(wide?'M-6 -6.3Q-.5 -11 5 -6.43':'M-6.3 -5.93Q-1 -9 4 -5.94',s.shadow+'a6',.44)
      p(opening,lin(0,-6,0,2,'#986476','#ece1ef','#fff9f4'))
      at(.41,0,wide?1:.93,wide?1:.87,()=>{
        o(0,-.05,5.36,6.66,lin(0,-6,0,6,lash,edge,iris,glow),edge,.46)
        p('M-5.18 -1.7Q-4.57 -7.44 .04 -6.7Q4.13 -6.71 5.31 -1.73Q1.07 -4.35 -5.18 -1.7',lash+'b0')
        o(0,.28,2.65,4.12,lin(0,-2,0,4,'#211329',edge,iris))
        p('M-4 1.15Q-1.34 6.25 4 1.98Q1.53 7.65 -2.58 5.22Z',sun(-.3,5,4,spark,glow+'6b'))
        l('M-3.94 1.95l-.34 .41M-3.03 3.17l-.44 .53M-1.95 4.06l-.13 .51M1.84 4.08l.11 .6M3 3.44l.45 .45',spark+'cc',.45)
        // 两眼都从左上进光，不能把光斑随眼眶一起翻转。
        at(0,0,-side,1,()=>{
          o(-2.47,-2.94,1.76,1.86,'#fffffd')
          o(-.45,-4.11,.64,.55,'#fff')
          o(3.36,1.84,1.07,1.13,spark)
          o(3.38,1.48,.7,.68,cream)
          star(-1.86,2.2,1.13,'#fff9df')
        })
      })
      p(wide?'M-10 -5.31L-7.54 -4.4Q-3.52 -9.65 2.99 -7.3Q6.86 -5.71 6.76 -1Q4.56 -7.2 -.3 -6.42Q-6.1 -6.03 -7.3 .95L-7.93 -2.35L-9.87 -2.3L-8.22 -3.05Z':
        'M-10.11 -4.91L-7.48 -4.14Q-2.12 -8.53 3.39 -5.65Q6.18 -4.16 6.71 -1Q4.12 -5.53 .01 -5.21Q-4.94 -5.1 -7.38 -.22L-7.82 -2.23L-10.15 -2.51L-8.42 -3.1Z',lash,lash,.5)
      p(wide?'M-6.89 -5.29L-7.72 -7.46Q-5.94 -5.57 -4.64 -6.49L-5.32 -8.51L-2.86 -6.97Z':'M-6.47 -4.41L-7.12 -6.81Q-5.7 -5.36 -4.1 -5.57L-4.81 -7.74L-2.46 -5.95Z',lash)
      l(wide?'M-6.34 3.48Q-5.4 5.33 -3.52 5.85':'M-5.89 3.11Q-5.12 4.15 -3.39 4.83',lash,.54)
    }))
  }

  function backHair(b,f,h,c){
    const {p,l,o,pair,lin,sun,star}=b
    const {ink,deep,shade,base,light,shine,bounce,rim}=h
    p('M15 40Q12 8 49 7Q87 8 85 42Q84 66 65 70L49 74Q13 70 15 40',lin(50,30,50,74,base,deep,ink),ink,1)
    pair(side=>{
      if(f.hair===0){
        p('M14 33Q12 38 15 47Q11 48 10 45Q10 53 19 55Q16 57 13 55Q16 61 23 61L21 64Q26 64 30 62L29 67Q35 66 38 63L31 54L21 29Z',
          lin(12,36,22,64,shade,deep,base,deep),ink,.95)
        p('M13 50Q17 54 20 53L19 54Q16 55 13 50M16 57L22 58L21 59L24 59Q19 60 16 57',light)
        l('M13 36Q8 40 10 45M18 54Q12 55 10 51M20 61Q25 63 26 61',shade,.62)
      }
      if(f.hair===1){
        p('M15 32C9 49 19 57 6 70Q9 71 14 68Q13 73 6 76Q9 84 22 84L19 87C33 89 40 85 43 78L43 48Z',
          lin(15,47,32,84,deep,base,bounce,deep),ink,1)
        p('M17 37C12 51 22 66 9 76Q20 76 23 62Q22 75 13 78Q18 86 30 79L25 84Q36 83 39 74L28 48Z',
          lin(14,50,30,81,shade,base,shade,deep),ink,.48)
        p('M22 50Q23 66 35 75L33 72L42 77L39 58Z',ink+'a8')
        p('M11 77Q22 78 24 63Q23 73 17 78L20 77L16 81Z',light)
        p('M10 69Q16 62 14 54Q18 64 10 69M24 77L27 72L27 76L29 75L29 77Z',shine+'a6')
        l('M13 46C14 62 7 60 5 67Q3 72 8 73M13 80Q17 83 23 82M26 86Q34 85 36 82',light,.53)
        l('M12 78Q17 80 21 75M8 70L10 68',rim,.66)
      }
      if(f.hair===2){
        // 双髻下的飘带，在肩膀和袖子后面。
        p('M18 27C10 43 12 60 3 65L9 64L11 69Q20 59 20 28Z',lin(8,33,16,68,c.deep,c.shade,c.base,c.light),c.ink,.9)
        l('M18 33Q14 58 8 62',pearl,.74)
        p('M15 33C14 48 2 48 5 55L6 51L11 53Q10 50 19 44Z',c.tie,ribbon,.6)
        o(18.6,19.2,15.6,15.6,sun(13,12,21,light,base,shade,deep),ink,1.1)
        p('M29 8C18 1 5 14 10 28Q3 21 8 12Q15 1 29 8M13 32C6 25 14 12 22 11Q12 19 13 26Q16 20 23 21Q16 24 13 32',deep+'c9')
        p('M7 19Q7 12 14 8L11 13L14 11L11 17L9 16L9 20ZM16 10Q22 6 27 10L23 10L22 12L20 11L16 14Z',shine+'d4')
        l('M5 21Q5 8 18 5M10 10L8 13M9 26Q9 30 15 31',rim,.72)
        l('M12 31Q19 33 26 9M8 26Q13 30 21 26',ink,.69)
        l('M11 28Q13 19 29 16M14 30Q18 19 27 20',gold,1.16)
        l('M11 26Q13 21 18 19',pearl,.54)
        star(11,23,1.9)
        o(12.7,28.6,2,2,gold,ink,.45)
        o(12.3,27.9,.85,.85,pearl)
      }
      if(f.hair===3){
        p('M15 31C4 42 15 52 8 59C-2 69 9 79 16 76C9 80 6 76 6 74C1 88 19 89 24 83Q21 88 15 90C25 96 44 87 40 71L34 38Z',
          lin(14,38,17,91,deep,base,shade,base,bounce),ink,1)
        p('M13 44C7 60 18 59 16 65C13 74 5 68 10 65Q4 68 9 74C16 81 30 68 18 56Q24 60 23 64C25 52 17 52 13 44',
          lin(9,54,18,76,base,light,bounce,shade),deep,.63)
        p('M24 53Q17 60 25 67C36 78 12 81 8 77Q10 86 23 82Q30 80 30 74C35 85 17 86 21 90Q31 85 40 84L42 58Z',
          lin(17,61,32,84,deep,shade,deep,ink),deep,.7)
        p('M9 61Q8 65 13 63L12 65L15 63L13 67Q8 68 9 61M12 79Q19 82 26 75L23 79L26 78Q19 84 12 79',shine+'ae')
        l('M13 45Q3 51 9 58C1 63 3 71 7 74M13 74C20 71 20 66 18 63M16 85Q25 84 29 79',light,.6)
        l('M7 64Q5 72 13 72M14 81L18 81M20 88L23 87',rim,.72)
        if(side===1)l('M8 61C-3 71 13 88 20 75',bounce,.67)
      }
    })
  }

  // 发梢与整片刘海共用一道轮廓，避免缩到街景尺寸时细碎的描线发黑。
  const fringe=[
    'M22 52Q14 50 13 40L10 44Q8 35 15 26L11 28Q14 19 26 14L22 13Q32 6 45 8C58 3 78 13 82 26L87 25L84 31Q90 36 89 44L85 41Q86 52 76 56L78 51L74 53Q78 44 70 34Q68 38 64 39Q66 34 62 29Q55 39 44 42L48 36L38 39Q44 32 43 26Q37 35 29 37L31 32Q22 39 25 49L21 46Z',
    'M25 54Q12 54 13 36C14 17 27 6 49 6C71 5 85 19 86 38Q87 54 73 56Q80 47 71 35Q62 38 55 37L52 32L52 38Q45 39 38 37Q36 34 37 30L34 36L29 36Q23 42 27 52L23 49Z',
    'M24 56C13 51 10 37 15 27C20 15 30 6 49 7C68 5 84 21 86 35Q87 49 74 55Q77 48 73 39Q63 37 57 30Q59 34 62 37Q54 36 50 27Q48 37 39 40L42 35Q32 43 26 38Q30 37 33 34L26 36Q21 46 27 53L22 51Z',
    'M23 56Q12 54 13 44Q6 40 12 30Q11 22 19 20Q19 12 30 12Q36 4 49 7Q59 3 67 10Q78 10 80 22Q92 27 86 40Q90 52 76 56L78 50Q73 45 73 39Q63 39 60 30C61 37 50 43 44 40Q51 37 51 32Q40 42 31 36Q34 36 34 32Q27 39 25 38Q21 45 25 51L21 49Z'
  ]
  function frontHair(b,f,h){
    const {p,l,o,at,pair,lin,sun,star}=b
    const {ink,deep,shade,base,light,shine,bounce,rim}=h
    const contour=fringe[f.hair]
    at(0,1.22,1,1,()=>p(contour,'#85254136'))
    p(contour,sun(43,21,37,light,base,shade,deep),ink,1.04)
    const gleam=lin(22,22,72,30,shine+'bf',shine+'9b',shine+'56')
    const tip=lin(40,18,49,42,base,base,light,bounce)
    if(f.hair===0){
      p('M45 12Q39 10 30 17Q35 11 42 12Q33 9 25 17Q36 5 48 10L46 12M49 10Q63 6 74 22Q63 10 49 12',deep)
      p('M38 15Q27 21 25 34L20 37L22 29Q18 35 17 41Q15 21 38 15M51 13Q65 12 76 37L71 32L73 38Q62 19 51 13',shade+'af')
      p('M47 12Q39 29 31 35L34 29L29 35Q34 23 47 12M49 13Q64 20 65 36L62 28Q56 38 46 41L50 34L39 38Q47 30 43 23Z',tip)
      p('M46 16Q50 32 41 37Q47 34 51 28Q50 35 47 38Q59 29 55 20C58 26 56 32 54 34Q62 28 57 21L64 30Q61 16 46 16',base+'9c')
      l('M48 13Q32 17 27 33M45 17Q46 30 39 38M47 14Q53 25 50 32M48 35L46 39M54 15Q68 23 68 35M72 21Q80 31 78 40',deep+'bd',.58)
      p('M14 37L22 25L19 33L23 29L20 41L17 40L17 44L14 42ZM77 24Q87 34 81 47L81 39L78 39L79 36Z',base)
      p('M22 29L27 20L27 23L32 19L29 23L28 25L26 25L24 29ZM32 24L38 19L37 22L41 21L37 25L34 25L31 29ZM45 21L47 23L53 21L55 23L57 21L57 24L55 26L52 25L51 27L48 26L47 28L45 26ZM63 21L68 24L68 22L72 28L67 27L66 25Z',gleam)
      p('M46 11C42 6 49 -1 58 3Q50 2.8 49.4 11Q48 13 46 11',lin(49,2,49,11,light,base,shade),deep,.6)
      l('M47 7Q48 3 54 2M18 28Q21 22 25 20M21 34L19 37M33 27L34 25M49 26L50 24',shine,.63)
      l('M19 25Q23 15 36 12M56 9.6Q64 10 69 14M12 39L13 34',rim,.77)
      l('M19 23Q11 27 10 33M71 17Q83 20 86 32M66 17Q76 26 76 33M42 10Q36 4 29 9',shade,.65)
    }
    if(f.hair===1){
      p('M45 11Q35 12 26 25Q29 13 45 11M47 12Q58 8 72 25Q64 11 51 10Q72 9 79 26C77 9 50 2 42 10Z',shade)
      p('M47 11C41 14 25 29 26 39L28 34L34 35L37 26L38 33L39 36Q44 37 51 37L52 28L56 36Q63 37 70 34C65 19 55 15 47 11',tip)
      p('M48 12Q37 17 34 32L34 28L30 35Q28 16 48 12M48 11Q65 16 66 35L63 30L63 35L60 34Q57 16 48 11',base+'8c')
      l('M46 11Q32 19 30 33M47 10Q36 19 37 31M47 13Q40 25 43 34M47 12Q51 19 52 31M51 12Q62 19 61 32M49 10Q66 13 71 35',deep+'b0',.56)
      p('M24 29L28 21L28 24L34 20L32 26L29 27L29 29ZM37 20L39 22L41 20L42 23L46 22L48 23L50 21L50 25L46 26L44 28L42 26L38 27L36 24ZM54 23L60 22L59 20L64 22L64 25L61 24L58 26L55 25ZM69 22L71 24L73 23L77 29L74 27L72 28Z',gleam)
      l('M23 20Q28 12 39 10M19 27L21 23M31 24L32 23M43 25L44 24M54 8Q62 8 68 13',rim,.78)
      l('M24 26Q27 18 32 16M46 14Q44 22 45 25M57 17L59 21M63 32L64 35M31 31L30 36',shine,.46)
      l('M45 8C38 1 29 8 25 14M48 8Q51 3 59 5M73 15Q88 22 88 37',shade,.63)
    }
    if(f.hair===2){
      p('M48 13Q31 13 24 30C25 13 41 11 46 11Q32 10 23 19Q31 7 48 10L51 13Q61 7 76 23Q61 13 55 15L50 17Z',shade)
      p('M50 15Q38 19 34 33L37 32Q33 38 28 38Q36 39 44 32L41 38Q48 34 50 25C52 31 57 35 60 36L56 27Q62 35 72 38Q68 19 50 15',tip)
      p('M47 17Q37 19 33 30Q44 26 47 17M51 15Q62 25 70 32Q68 22 51 15M50 22Q44 30 44 32Q49 28 50 22',base+'af')
      l('M49 14Q32 19 28 34M48 17Q40 28 34 34M49 20Q45 32 38 36M51 17Q54 24 58 31M53 15Q67 22 72 36M65 16Q79 27 77 42',deep+'bd',.56)
      p('M21 26L26 22L26 24L32 22L27 29L25 28L23 31ZM31 24L40 20L38 23L40 23L37 27L34 26L31 28ZM43 22L46 21L45 25L41 27ZM53 21L56 23L56 21L61 23L64 28L59 26L59 28ZM66 21L71 25L72 23L76 30L72 28L71 30Z',gleam)
      p('M51 14Q43 1 36 6Q34 10 40 13Q36 9 39 8Q43 7 49 15M51 14Q55 6 61 5Q55 4 51 8Z',base,deep,.56)
      l('M38 6Q41 5 44 8M22 24Q28 17 32 15M34 24L36 23M55 23L58 25M70 23L75 27',shine,.72)
      l('M23 21Q28 14 34 13M19 31L20 27M56 9L60 10',rim,.85)
      l('M27 18Q16 22 14 36M47 14Q43 12 42 9M76 19Q88 29 84 40',shade,.55)
    }
    if(f.hair===3){
      p('M15 35Q8 26 27 20Q35 11 50 13C63 5 80 17 81 27Q74 19 65 21L68 26Q53 21 44 25Q32 19 25 27Q19 29 15 35',shade)
      p('M32 13Q40 6 49 12Q34 10 23 22Q22 16 32 13M53 12Q64 6 72 14Q63 12 60 15Z',light)
      p('M18 37Q21 23 35 22Q30 20 28 23Q33 17 44 17C63 7 73 29 79 34Q68 40 61 30L57 26Q60 35 48 39Q55 32 49 25Q51 34 34 36L38 33Q31 31 26 37L26 34Z',tip)
      p('M26 29C34 21 41 31 45 22Q39 36 30 32Q42 33 45 28Q36 41 33 36C40 31 29 33 26 36ZM56 19C64 19 64 36 77 33C71 37 63 32 61 27Z',shade+'cb')
      l('M29 19Q38 13 46 17M22 27Q29 19 40 24Q45 26 48 21M33 35C39 35 36 32 33 32M38 35Q51 32 48 24M50 21Q57 27 51 35M56 18Q66 19 62 28Q60 33 71 37M69 19C80 22 71 33 81 34',deep+'ba',.63)
      p('M17 30L21 24L22 27L27 24L24 29L21 29L20 32ZM29 20L33 18L33 20L41 19L40 21L44 20L42 23L39 23L37 25L36 22L32 24ZM47 17L51 18L54 16L55 19L59 20L56 22L51 21L50 23ZM67 20L71 21L71 18L75 22L75 25L71 24L68 27Z',gleam)
      l('M18 24Q20 21 24 21M26 17L29 15M37 10Q43 7 49 10M61 9L64 10M33 21L35 21',rim,.97)
      l('M32 16Q37 13 42 15M25 32Q29 28 35 30M53 32L51 36M65 30L69 33M73 17L75 19',shine,.62)
      l('M29 14Q21 9 18 18Q17 23 23 23M56 8Q66 3 69 14M74 17Q87 17 85 28M13 35C4 43 11 49 16 50',shade,.71)
    }
    sideLocks(b,f,h)
  }

  function sideLocks(b,f,h){
    const {p,l,pair,lin}=b
    const {ink,deep,shade,base,light,shine,bounce,rim}=h
    const lock=lin(16,21,23,65,shade,base,light,bounce,deep)
    pair(side=>{
      if(f.hair===0){
        p('M25 23Q16 32 17 44L13 40Q13 49 24 55Q20 51 22 47L26 51Q21 39 29 31L26 34Q27 28 31 24',
          lin(15,34,24,53,base,light,bounce,shade))
        l('M26 24Q15 38 22 48M17 40Q15 34 22 26M29 26L26 33M16 46Q18 51 23 54',deep+'c9',.54)
        p('M17 32L20 28L18 37L16 36L15 40ZM19 43L20 47L17 44Z',shine+'ac')
        l('M19 32L18 36M15 43L16 46',side<0?rim:light,.55)
      }else if(f.hair===3){
        p('M26 24C12 27 12 37 19 42Q9 47 16 54C20 58 26 59 19 64Q28 64 27 57C26 52 15 51 22 45Q26 44 27 40Q19 39 24 34Q30 32 26 24',lock,deep,.61)
        p('M19 31Q15 36 20 40L21 37L21 35L24 33ZM16 47Q13 51 19 54L17 51L20 51L18 49L19 46Z',shine+'a6')
        l('M22 27Q10 32 18 41M20 43Q10 49 21 55Q27 58 23 62M18 36Q17 33 22 32',shade,.55)
        l('M15 49Q15 52 18 53M17 33L18 31M20 55L23 57',side<0?rim:shine,.83)
        l('M26 40Q18 43 16 38M22 52Q29 54 28 60Q26 66 19 65',deep,.52)
      }else{
        const long=f.hair===1
        p(long?'M25 22C9 33 17 65 26 64Q24 64 22 61Q29 67 32 59C18 58 26 38 25 33L29 24':
          'M23 22C14 33 15 51 21 57Q26 62 22 67Q31 64 24 54Q21 44 24 36L28 27',lock)
        l(long?'M25 22C9 33 17 65 26 64Q24 64 22 61Q29 67 32 59C18 58 26 38 25 33L29 24':
          'M23 22C14 33 15 51 21 57Q26 62 22 67Q31 64 24 54Q21 44 24 36L28 27',deep,.58)
        p('M17 35L20 30L19 35L22 33L20 40L18 38L17 42ZM18 48L20 49L20 45L22 51L20 50L21 53Z',shine+'b4')
        l(long?'M22 29Q15 56 25 60M23 41Q20 56 28 57':'M22 29Q17 49 23 58M25 38Q20 46 25 52',shade,.53)
        l('M16 34Q14 41 16 47M18 51L19 54M20 36L21 32',side<0?rim:shine,.61)
      }
    })
  }

  function ornaments(b,f,c){
    const {p,l,o,at,pair,star,lin}=b
    if(f.extra){
      const span=eyeSpan(f),y=eyeLine(f),r=Math.min(9.15,span-1.7)
      at(50,y,1,1,()=>{
        const gap=span-r
        l('M-'+gap+' -.44Q0 -2.55 '+gap+' -.44',ribbon,1.46)
        l('M-'+gap+' -.86Q0 -2.65 '+gap+' -.86',gold,.5)
        for(const side of [-1,1])at(span*side,0,r/9,r/9,()=>{
          l('M'+8*side+' -2l'+5*side+' -2',ribbon,1.52)
          if(f.extra===2){
            p('M-9 -5Q-9 -8 -6 -8H6Q9 -8 9 -5V3Q9 7.7 5 7.7H-5Q-9 7.7 -9 3Z',lin(0,-7,0,8,'#9ccbee66','#fffaff09','#8bddff56'),ribbon,1.72)
            l('M-7 -6H6M-7 5L-6 6H4','#7d84a5',.68)
            l('M-6 -2L-3 -5M-2 -3L0 -5','#fff9',.96)
            return
          }
          o(0,0,9,8.8,lin(0,-8,0,8,'#efdbff26','#fffaff04','#91eaff47'),ribbon,1.32)
          l('M-8.68 1Q-6.48 11.53 3.33 8M4.5 7.56L6 6.58',gold,.74)
          l('M-7.12 -2.73Q-6.5 -4.65 -4.38 -5.91M-2.88 -6.62L-2.31 -6.81','#fff9',1.01)
          o(side*9,-1.7,1.16,1.16,pearl,ribbon,.47)
        })
      })
    }
    if(f.clip===2){
      for(let i=0;i<5;i++){
        const a=2*Math.PI*i/5-.3,x=74+5.85*Math.cos(a),y=25+5.85*Math.sin(a)
        o(x,y,4,4,lin(x,y-3,x,y+4,cream,'#ffefdc','#ecb3ab'),ribbon,.5)
        o(x-.95,y-1.4,1.65,.8,'#fffef4')
      }
      o(74,25,3.48,3.48,lin(72,22,76,27,pearl,gold,'#c95d2a'),ribbon,.45)
      star(72,23.3,1.86)
    }else if(f.clip===3){
      at(74,20,1,1,()=>{
        for(const d of [-1,1])at(0,0,d,1,()=>{
          p('M0 0L7 2L11 13L6 11L3 14Z',c.shade,ribbon,.75)
          p('M0 0Q10 -12 12 -5Q15 0 12 7Q8 9 0 2Z',lin(8,-7,10,8,c.deep,c.light,c.base,c.shade),ribbon,.85)
          l('M1 0L8 -2L4 1L7 3',c.deep,.73)
          l('M9 -6.2Q12 -4 12 -1',pearl,.66)
        })
        gem(b,0,.65,3.56,c)
      })
    }else if(f.clip===4){
      for(const d of ['M67 21L79 30','M67 30L78 19']){
        l(d,ribbon,3.3);l(d,'#de4255',2.2);l(d,'#ffbd93',.62)
      }
    }
    if(f.clip===1){
      p('M72 23L85 18L83 26L88 30L77 31L81 39L69 34Z',c.deep,ribbon,.71)
      l('M73 26L83 22L81 27L85 29L74 30',gold,.64)
      p('M74 16L76.8 22L84 23L79 27.4L80 34L74 31L68 34L69.2 27L64 23L71.2 22Z',lin(70,16,77,35,cream,gold,pearl,gold),ribbon,.8)
      p('M74 25L74 16L77 22L84 23L74 25L80 34L74 31L68 34L74 25L69 27L64 23Z','#b45646a8')
      gem(b,74,25.6,3.65,c)
      star(70,21,2.5)
      star(80,18,2.02,pearl)
      star(67,37,1.8,pearl)
      o(83,34,1.23,1.23,pearl,ribbon,.52)
    }
  }

  function lower(b,c,style){
    const {p,l,o,lin,pair,star}=b
    const {ink,deep,shade,base,light}=c
    const metal=lin(32,93,66,92,'#ab5935',gold,pearl,gold,'#b86639')
    const pleat=lin(35,91,70,101,ink,deep,shade,deep,ink)
    if(style===6){
      p('M31 87H69L70 104L53 106L50 100L47 106L30 104Z',lin(31,99,69,99,deep,base,shade,light,base,deep),ink,1)
      pair(()=>{
        p('M30 100L47 102V106L30 104Z',light,ink,.82)
        l('M34 94Q35 98 41 98M32 102L45 104',cream,.68)
        p('M38 96L44 95L45 100L38 101Z',shade,ink,.6)
        l('M39 97L43 96M40 100L44 99',gold,.64)
      })
      return
    }
    if(style===7){
      p('M33 82H67Q69 94 81 103Q77 107 69 106Q62 111 50 108Q39 111 31 106Q24 108 19 103Q31 94 33 82Z',lin(24,93,76,103,shade,light,base,deep),ink,1)
      p('M21 101Q50 111 79 101L76 105Q50 114 24 105Z',cream,ink,.54)
      for(const x of [26,35,45,55,65,74]){
        const y=103-Math.abs(50-x)*.15
        p('M'+x+' '+y+'L'+(50+(x-50)*.59)+' 87L'+(x+4)+' '+y+'Z',pleat)
        l('M'+(x-1)+' '+y+'l-1 -5',gold,.68)
        o(x-2,y-3,1.4,1.2,cream,ink,.36)
        o(x,y-1,1.1,1.1,cream)
      }
      return
    }
    if(style===-1){
      p('M34 89H66L68 103L53 105L50 100L47 105L32 103Z',lin(31,99,68,99,'#242036','#514564','#261a36','#443858','#262038'),ink,1)
      l('M33 101L46 103M54 103L67 101','#ab89a0',.82)
      p('M38 99L42 96L41 101ZM56 98L63 100L58 98Z','#f4bdd54a')
    }else if(style===1){
      p('M34 80L66 80Q70 93 79 98Q80 102 75 102Q74 106 68 104Q65 108 59 105Q55 109 50 106Q45 109 41 105Q34 108 32 104Q24 106 24 102Q18 101 21 98Q33 87 34 80Z',
        lin(24,95,74,97,'#b17d8b',cream,'#e1bbbe',cream,'#c493a4'),ink,.94)
      pair(()=>{
        p('M28 95L25 102L31 98L31 104L39 100L41 105L45 99Z','#976181b3')
        l('M24 100L25 101M34 103L36 104M43 104L45 105',cream,1)
      })
      p('M37 80H63Q68 88 79 97Q55 109 21 97Q31 90 37 80Z',pleat,ink,.84)
      pair(()=>{
        p('M39 82Q36 92 28 99L34 101L40 93L38 101L46 102L46 82Z',lin(38,87,40,103,shade,base,shade),ink,.42)
        p('M34 93L38 89L34 98L31 99ZM43 95L45 91L44 101L40 100Z',light+'98')
      })
      l('M24 96Q50 107 76 96',metal,1.01)
    }
    if(style===-1||style===1)return
    const belt=lin(30,93,70,104,deep,base,light,base,shade)
    if(style===0){
      p('M34 87H66L69 103L53 105L50 100L47 105L31 103Z',lin(31,99,68,99,deep,base,shade,base,deep),ink,.95)
      pair(()=>{
        p('M31 100L47 101L46 105L30 103Z',light,ink,.72)
        l('M32 101L45 102.4',pearl,.54)
        p('M35 95L42 94L34 100Z',shade)
        l('M45 94L46 100',deep,.66)
      })
    }else if(style===2){
      p('M32 86H68L70 102L67 106L52 106L50 101L48 106L33 106L30 102Z',belt,ink,.9)
      pair(()=>{
        p('M29 95L41 96L40 104L28 103Z',shade,ink,.75)
        p('M29 95L41 96L40 99L35 100L28 98Z',base,ink,.68)
        o(35,98,1,1,gold,ink,.3)
        l('M43 100L46 101M42 101.5L45 102.5',pearl,.55)
      })
    }else if(style===3){
      p('M35 83H65L78 102Q50 111 22 102Z',belt,ink,1.07)
      pair(()=>{
        p('M38 87L34 104L27 103L36 96L34 95Z M46 89L47 106L40 105Z',deep+'ad')
        l('M38 90L32 104M45 89L43 105',cream+'c2',1.35)
        l('M39.5 90L34 104M47 90L45 105',gold,.56)
      })
      l('M26 97Q50 104 74 97M24 101Q50 109 76 101',cream+'c9',1.3)
      l('M25 99Q50 106 75 99',deep,.75)
    }else if(style===4){
      p('M33 88H67L72 101Q62 106 53 104L50 99L47 104Q37 106 28 101Z',belt,ink,1)
      pair(()=>{
        l('M30 100Q35 105 46 102M32 94L29 100',cream,1.85)
        l('M36 94L34 99M39 94L37 99',light,1.2)
      })
      p('M54 97L62 97L55 101L57 99L53 99Z',pearl)
    }else if(style===5){
      p('M34 84H66Q70 96 78 106Q63 113 50 111Q37 113 22 106Q30 96 34 84Z',lin(37,89,34,113,shade,base,deep,ink),ink,.95)
      pair(()=>{
        p('M37 91L35 108L28 106L32 104Z M44 96L45 110L39 108Z',light+'78')
        l('M26 105Q39 109 50 109',gold,.84)
        star(34,103,2.55,cream);star(43,100,1.8,pearl)
        o(39,105,1,1,pearl)
        o(29,102,.7,.7,pearl)
      })
      gem(b,50,103,2.56,c)
    }
  }
  function uniform(b,s,c,style,bag){
    const {p,l,o,lin,sun,pair,star}=b
    const {ink,deep,shade,base,light,tie}=c
    const silk=lin(38,66,47,100,'#9e7181','#e3bfbc',cream,'#e9c8c1')
    const cloth=lin(30,86,70,78,deep,base,light,base,shade)
    const metal=lin(32,93,66,92,'#ab5935',gold,pearl,gold,'#b86639')
    const button=(x,y,r=1.34)=>{
      o(x,y,r,r,gold,ink,.54)
      o(x-.32*r,y-.33*r,.46*r,.41*r,pearl)
    }
    p('M41 60H59L58 74H42Z',s.shade,s.ink,.56)
    p('M32 70L42 64L50 69L58 64L68 70L63 92Q50 96 37 92Z',silk,ink,.93)
    p('M40 68L50 71L60 68L57 77L54 74L53 85L47 85L45 75L42 77Z','#bc82945c')
    if(style===4){
      p('M32 66Q39 62 50 71Q62 62 68 66L69 81L75 97Q50 104 25 97L31 81Z',cloth,ink,1.1)
      p('M33 64Q50 68 67 64L70 72Q50 84 30 72Z',lin(29,70,69,76,base,light,cream,light,shade),ink,.98)
      l('M47 77V99M28 94Q50 99 72 94',cream,1.65)
      pair(()=>{
        p('M32 84L40 86L39 92L30 90Z',shade,ink,.78)
        l('M32 85L40 87',pearl,1)
        button(44,81);button(44,88);button(44,94)
      })
      l('M52 77L52 96',deep,.75)
    }
    if(style===5){
      pair(()=>{
        p('M33 68L41 63L49 81L50 91L39 97L28 94L32 82Z',cloth,ink,1)
        p('M39 64L32 73L38 75L34 78L49 87Z',deep,ink,.8)
        l('M39 64L32 73L38 75L34 78L49 87M31 92L39 94L47 90',gold,1)
        l('M33 86L40 87',cream,.78)
        button(45,87)
      })
      p('M41 68L50 71L59 68V76L50 73L41 76Z','#9e3447',ink,.8)
      gem(b,50,72,2.4,c)
      star(62,81,2.8,gold)
    }
    if(style===0){
      // 海湾邮差，羊羔领、斜挎皮包。
      pair(()=>{
        p('M29 72L39 64L46 69L45 85L48 97Q37 100 26 95L32 82Z',cloth,ink,1.04)
        p('M30 74L41 77L39 81L44 80L37 85L44 88L36 89L41 96L29 94L33 82Z',shade+'ac')
        p('M33 73L40 79L38 76L42 76L39 87L39 83L35 85Z',light+'ac')
        l('M45 77L43 89L45 96M28 93Q35 96 46 95',pearl,.9)
        p('M33 83L42 87L41 90L32 87Z',deep,ink,.56)
        l('M34 84L41 87',gold,.79)
      })
      l('M49 73L49 93M51 74L51 93','#b78887',.68)
      p('M47 70L53 70L54 83L50 87L46 82Z',tie,ink,.8)
      l('M47 80L53 77M47 82L53 79',pearl,.62)
      if(bag===1){
        p('M31 70Q46 84 65 90L68 85Q49 79 37 66Z',lin(34,69,67,86,'#65404a','#965036','#784139'),ink,.87)
        l('M34 70Q48 82 64 87','#ffbd73',.64)
        p('M41 73L46 77L44 80L39 76Z',metal,ink,.5)
        p('M41 74L45 77L44 79L40 76Z','#583147')
      }
      pair(()=>{
        p('M43 63L50 70L45 76L41 74Q38 75 37 72Q32 73 30 69Q28 65 32 64Q34 60 39 62Z',silk,ink,.81)
        p('M32 65L38 68L35 67L40 71L41 69L45 73L48 70L45 75L41 73Q36 73 32 70Z','#be898eab')
        l('M32 66L36 68M40 70L41 71',cream,1.1)
      })
      gem(b,50,71.1,3.12,c)
      if(bag===1){
        p('M54 84L71 82L74 96Q74 99 69 99L54 100Q51 99 51 95L50 87Q51 84 54 84Z',
          lin(52,86,64,101,'#6d3942','#b9633f','#813639'),ink,1.03)
        p('M51 85L70 82L73 88L64 94Q62 95 60 94L50 90Z',lin(57,84,61,94,'#ffe394','#ffaf5b','#d88040'),ink,.87)
        l('M53 91V96L55 98L70 97L71 91M54 85L65 84',gold,.64)
        button(62,93,1.95)
        star(68.4,86.3,1.8)
      }
    }
    if(style===1){
      // 灯塔斗篷，象牙色围襟和绳结。
      pair(()=>{
        p('M36 71L45 73L47 91L43 99Q28 98 23 95Q36 88 36 71Z',cloth,ink,.94)
        p('M37 82Q38 86 31 94L41 97L40 95L44 92L43 84Z',shade)
        l('M27 94L41 97L43 94',pearl,.85)
      })
      p('M42 80H58L61 92L65 98Q50 104 35 98L39 92Z',lin(36,91,65,91,'#c79a98',cream,'#ffefda','#d6a6a2'),ink,.84)
      p('M41 88L44 91L41 98L46 98L45 96L48 91L53 92L56 99L61 97L59 89Z','#c48e8d66')
      l('M40 97Q49 100 60 97',base,.93)
      p('M34 84Q50 88 66 84L65 89Q50 92 35 89Z',deep,ink,.78)
      p('M45 85H55V90H45Z',metal,ink,.54)
      p('M47 86H53V89H47Z',ink)
      l('M51 87.5h3',gold,.8)
      p('M40 62Q50 71 60 62L74 72L68 82L62 80L59 84L50 77L41 84L38 80L32 82L26 72Z',
        sun(48,63,23,deep,base,shade,deep),ink,.99)
      pair(()=>{
        p('M29 72L39 67L47 73L41 79L36 77L33 80Z',lin(35,69,36,79,base,light,base))
        l('M30 76L33 80L38 78L41 81L49 75',pearl,1.1)
        p('M35 63Q40 61 43 63L50 68L50 72L46 73L35 68Z',silk,ink,.67)
        l('M38 66L45 70',base,.89)
        p('M50 71Q40 70 39 76L44 75L41 84L46 82L48 84Z',tie,ink,.63)
        p('M49 72L44 73L42 76L46 74L44 81Z','#ffb169')
      })
      gem(b,50,73,3.86,c)
      star(50,94.2,2.19,gold)
    }

    if(style===2){
      // 双排扣领航服，金链和分片下摆。
      p('M29 70L39 65L50 78L61 65L71 70L64 83L75 101L64 99L61 103L50 94L39 103L36 99L25 101L36 83Z',
        lin(25,93,71,87,ink,shade,base,shade,deep),ink,1.04)
      pair(()=>{
        p('M36 80L44 83L37 98L28 99L36 87Z',deep)
        p('M39 88L46 83L43 93L39 97Z',base)
        l('M28 99L37 97L40 100L50 92M34 91L40 92',gold,.84)
        p('M36 65L42 64L50 73L49 86L35 73L40 72L34 70Z',silk,ink,.71)
        p('M40 73L45 76L43 70L49 80L48 83Z','#95789687')
        l('M38 74L48 83',base,.69)
        l('M45 83L42 94',ink,.6)
      })
      p('M41 65L50 68L59 65L55 72L52 72L54 78L50 81L46 78L48 72L44 72Z',tie,ink,.78)
      l('M46 69L48 70M52 70L56 68M49 74L48 77','#ef8287',.86)
      gem(b,50,71.7,2.71,c)
      l('M50 83V93M44 85Q50 87 56 85M43 90Q50 92 57 90',gold,.65)
      l('M57 84Q67 88 69 74M57 84Q67 85 69 74',ink,1.26)
      l('M57 84Q67 88 69 74M57 84Q67 85 69 74',pearl,.79)
      pair(()=>{
        button(44,84)
        button(43,89)
        p('M37 65L28 70L33 74L40 69Z',metal,ink,.78)
        l('M32 71L36 68',cream,.7)
        star(39,96,1.73,pearl)
      })
    }
    if(style===3){
      // 莓紫短披肩和缎带，奶油色扇褶露出一层花边。
      p('M34 71L49 74L66 72L64 86L72 92L67 96L59 93L50 97L41 93L32 96L28 92L36 86Z',silk,ink,.86)
      pair(()=>{
        p('M31 69L39 63L46 70L48 84L42 92L27 96L35 83Z',cloth,ink,.98)
        p('M37 77L45 77L44 84L38 91L32 93Z',shade+'db')
        l('M32 93L40 90L47 81',pearl,1)
        p('M48 73L39 81L34 90L41 88L45 92L49 79Z',tie,ink,.82)
        l('M46 77L37 88',light,.9)
        p('M36 64L30 70Q34 75 38 73Q40 78 46 74L48 67Z',silk,ink,.66)
        p('M48 71L39 67L38 72L41 78L49 74Z',lin(39,66,45,77,deep,base,deep),ink,.87)
        l('M41 70L46 72L41 73',light,.64)
        star(36,89,1.66,pearl)
        o(43,95,.84,.89,c.tie)
      })
      l('M46 80L54 86L46 90M54 80L46 86L54 90',deep,.72)
      l('M47 92L50 94L53 92',gold,.92)
      gem(b,50,73.2,4.48,c)
      o(50,78.6,1.39,2,pearl,ink,.48)
      star(48,71,1.5)
    }
  }

  // 挎包跟躯干，放在手臂和动作道具后，坐下也不会留在原地。
  function carry(b,bag,c){
    const {o,p,l,lin,sun,star}=b
    const ink='#432335',leather=lin(46,80,54,98,'#a65c39','#f6a653','#89412a')
    const strap='M31 68Q45 83 60 88'
    l(strap,ink,4.6);l(strap,'#9c5034',3.1);l(strap,'#e5a065',.63)
    if(bag===1){
      p('M50 84L71 82L73 98L52 100Z',leather,ink,1)
      p('M50 84L71 82L73 89L62 94L51 91Z','#f1a955',ink,.8)
      o(62,93,1.8,1.8,gold,ink)
      l('M54 94L55 98L70 96',pearl,.65)
    }else if(bag===2){
      p('M47 83H54L56 80H62L64 83H69Q72 83 72 86V96Q72 99 69 99H49Q46 99 46 96V86Z',lin(47,83,70,98,'#d7c5ab',cream,'#aa8582'),ink,.89)
      p('M46 87H72V96H46Z',c.deep,ink,.6)
      o(59,91,7,7,gold,ink,.7)
      o(59,91,5.7,5.7,sun(61,94,8,'#52d9da','#3c4a68','#221b37'),ink,.8)
      o(56.6,88.6,1.42,1.54,cream)
      star(61.7,94,1.5)
      l('M48 85H51',ink,1.77)
    }else if(bag===4){
      // 织岸的鲸鱼帆布包，绳提手、帆布包边、蓝鲸刺绣。
      l('M53 86C52 71 68 70 68 85',ink,3.2)
      l('M53 86C52 71 68 70 68 85',cream,1.72)
      p('M48 82L72 80L74 100L50 103Z',lin(47,85,72,100,'#c69b81',cream,'#fff1cf','#dcb493'),ink,1)
      p('M48 83L72 80L72 84L49 86ZM50 99L74 96L74 100L50 103Z','#137e88',ink,.55)
      l('M51 85L53 98M69 83L71 96',gold,.67)
      p('M55 90Q64 88 64 93L68 90L67 94Q63 100 57 96Q53 94 55 90Z','#3d78aa','#234667',.47)
      p('M55 94Q59 96 63 94Q59 99 55 94Z',cream)
      o(57.2,92,.88,.92,ink)
      l('M59 89Q59 86 56 87M60 89Q60 86 62 86','#43a3b8',.91)
    }else{
      p('M51 87L51 80L58 84H64L70 80L71 88C78 105 44 105 51 87Z',lin(53,83,62,100,pearl,cream,'#efb681'),ink,.96)
      for(const x of [56,66])o(x,91,.97,1.56,ink)
      l('M58 94Q60 96 61 93Q62 96 64 94M53 93L50 92M69 93L72 92',ink,.74)
      o(61,92.3,1.15,.8,'#c75f56')
    }
  }
  function boot(b,c,style,shoes,legs,sample=false){
    const {p,l,o,lin}=b
    const short=style!==1&&style!==3&&style!==5&&style!==7
    const shoe=short?'#342139':'#402541'
    if(!sample){
      p('M33 91L47 94L45 113H34Z',lin(33,106,45,106,'#735570',short?'#383051':'#fff9ec',short?'#1d1d3a':'#d9bac4'),shoe,.96)
      p('M33 100L46 100L45 105L34 107Z','#39193368')
      if(legs){
        p('M32 99L47 100L46 110L32 109Z',lin(32,104,47,104,legs.deep,legs.base,legs.shade),shoe,.89)
        l('M33 107L45 108',legs.light,.7)
      }
    }
    if(shoes===3){
      p('M32 103L47 104L46 118H27Q25 113 33 110Z',lin(30,111,47,115,c.base,c.light,c.base,c.shade),shoe,1)
      p('M31 103L47 104V107L31 106Z',cream,shoe,.7)
      p('M27 115Q36 117 46 115V119H27Z',shoe)
      l('M29 117H44M36 108L36 111M30 113L33 112',pearl,.85)
      return
    }
    if(shoes===4){
      p('M34 104H45L44 114H33Z',cream,shoe,.55)
      p('M29 113Q33 110 39 113L43 109H46V118Q36 120 27 118Z',lin(33,111,41,119,c.light,c.base,c.deep),shoe,1)
      l('M34 108L44 110',c.base,2.2)
      p('M34 107H38V111H34Z',gold,shoe,.61)
      l('M29 117Q37 118 45 116M31 114L34 113',pearl,.83)
      return
    }
    if(shoes===2){
      p('M34 106H46V118H29Q27 112 34 111Z',lin(34,106,43,117,cream,'#e1e7fa','#e6c6b8'),shoe,1)
      p('M42 107H46V115H35L35 112L41 112Z',c.base,shoe,.5)
      l('M29 116H45M36 108H40M35 110H39',c.deep,.9)
      return
    }
    p('M32.8 105.3L46 105.8L45.2 115.4Q46.5 119.5 39 119L30 118.8Q27 118 29 113Q30.1 111 34 110Z',
      lin(34,105,38,118,c.shade,shoe,'#362033'),shoe,1.05)
    p('M29 116Q37 117.5 45 115.4V118Q40 120 29 118Z','#241b30',shoe,.57)
    l('M33 107L45.5 107.6M29.7 116.5Q36 117.85 44.8 116.3',gold,.83)
    p('M30 113Q34 109 38 113L34 113L31 115Z','#f5897959')
    l('M31 113.3Q32 112.1 34 112.3M36 112.7h.4',pearl,.76)
    if(shoes===0){
      p('M41 108L44 108.4L43 116L41 116Z',c.base)
      o(41.7,110,1,1,gold,shoe,.37)
    }else{
      p('M39 110L34 107L35 112L38 111L42 112L43 107Z',c.base,shoe,.59)
      o(38.3,110,1.1,1.1,pearl,shoe,.3)
    }
  }


  function hand(b,s,open=false){
    const {p,l,sun}=b
    const color=sun(22,94,6,s.light,s.base,s.shade)
    if(open){
      p('M19 89Q14 94 15 96Q16 97 19 95L17 99Q18 101 21 97L21 101Q23 103 24 98L26 100Q28 101 27 95Q31 96 30 93Q29 91 26 90Z',color,s.ink,.95)
    }else{
      p('M20 88C16 92 17 96 20 98Q25 101 27 96L27 94Q30 94 28 90Z',color,s.ink,.89)
      l('M21.4 96.8l.3 1M23.6 96.4l.4 1M26 94l-1.1 -.86',s.shadow,.52)
    }
  }

  function sleeve(b,c,style){
    const {p,l,o,lin}=b
    const lined=style===1||style===3
    const cloth=lined?['#a57082','#dcbac7',cream,'#f8dfd2']:[c.deep,c.base,c.light,c.shade]
    p('M34 68Q28 66 24 74L21 77L21 80Q16 83 17 87L29 93L31 88Q35 87 35 82L39 75Z',
      lin(33,85,19,77,...cloth),c.ink,1)
    p('M21 79Q24 81 29 78L26 81Q24 83 19 82ZM30 83L33 79L32 83L28 86Z',c.deep+'5e')
    if(style>=4){
      p('M17 82L31 88L28 94L15 88Z',c.base,c.ink,.9)
      l('M17 84L29 89M17 87L28 92',style===4?cream:gold,style===4?1.9:.93)
      if(style===5)o(26,89,1,1,pearl)
      return
    }
    if(style===0){
      p('M24 74L31 77L29 82L23 79Z',c.tie,c.ink,.74)
      l('M25 76L28 78M24 78L26 79',pearl,.81)
      p('M17 84Q23 86 30 89L28 94L16 89Z',lin(17,85,28,91,'#c38e94',cream,'#e8bdb2'),c.ink,.96)
      l('M17 88L27 92',c.shade,.81)
    }else if(style===1){
      p('M35 64Q24 65 17 79Q23 78 28 83L37 74Z',lin(23,67,30,80,c.light,c.base,c.shade),c.ink,.9)
      l('M20 77Q24 76 28 80L34 74',pearl,.78)
      p('M17 85L30 89L28 94L16 89Z',c.shade,c.ink,.7)
      l('M18 87L28 91',c.light,1.12)
      o(20.7,87.9,1.22,1.22,pearl,c.ink,.41)
    }else if(style===2){
      p('M32 68Q27 68 23 76Q23 80 34 81L38 73Z',lin(25,72,35,79,c.light,c.base,c.shade),c.ink,.75)
      l('M24 76Q28 79 34 79M26 73L28 71',pearl,.85)
      p('M17 84Q23 86 30 89L28 94L16 89Z',lin(17,85,28,91,c.shade,c.base,c.deep),c.ink,.96)
      l('M17 88L28 92M18 85L28 89',gold,.76)
      o(20.7,87.9,1.3,1.3,pearl,c.ink,.41)
    }else{
      p('M34 66C23 64 18 80 26 80Q31 85 37 76Q40 70 34 66Z',lin(23,73,36,79,c.base,c.light,c.base,c.deep),c.ink,.89)
      l('M32 67Q23 74 26 80M34 69Q31 80 28 80',c.shade,.66)
      p('M17 83Q10 89 17 90Q16 94 22 92Q25 96 27 93Q32 96 30 90L28 86Z',lin(20,84,19,93,'#ba8793',cream,'#eacecc'),c.ink,.82)
      p('M18 81L31 87L29 92L15 85Z',c.tie,c.ink,.62)
      l('M17 85L28 90',gold,.84)
      o(21,86,1.55,1.6,pearl,c.ink,.49)
    }
    l('M19 82L22 80M23 84L25 83',cream+'aa',.83)
  }

  // 街道上可能同时出现数十人。缓存可复用的发型、表情和衣服层，不为每帧重画或长期保存每位过客。
  const tiles=new Map()
  let raster
  function layer(key,paint,pixel){
    if(pixel&&tiles.has(key))return tiles.get(key)
    if(pixel&&raster===undefined){
      const sheet=root.document.createElement('canvas')
      sheet.width=200
      sheet.height=244
      raster=sheet.getContext('2d',{willReadFrequently:true})
      if(raster){
        raster.lineJoin=raster.lineCap='round'
        raster.scale(2,2)
      }
    }
    const ctx=pixel&&raster,pen=brush(ctx)
    if(ctx)ctx.clearRect(0,0,100,122)
    paint(pen)
    if(!ctx)return pen.finish()
    const tile='<image width="100" height="122" href="'+ctx.canvas.toDataURL()+'"/>'
    if(tiles.size>=384)tiles.delete(tiles.keys().next().value)
    tiles.set(key,tile)
    return tile
  }

  // 来访者保留自己的发色、制服和徽章，按原画的明暗关系生成配色。
  function dye(tones,color){
    const tint=(target,amount)=>'#'+[1,3,5].map(i=>{
      const from=parseInt(color.slice(i,i+2),16),to=parseInt(target.slice(i,i+2),16)
      return Math.round(from+(to-from)*amount).toString(16).padStart(2,'0')
    }).join('')
    return {...tones,base:color,deep:tint('#241c39',.58),shade:tint('#311834',.3),
      light:tint('#ffebce',.35),shine:tint('#fff1df',.68),bounce:tint('#f39bc0',.33)}
  }
  function draw(player,portrait=false,rig=null){
    const f=dress(player.look,player.coat)
    const resident=!rig&&player.companion&&!player.dressed?null:folk?.design(player)
    const coat=player.dressed?player.coat:resident?.coat??player.coat
    if(!Number.isInteger(coat)||!options.coat[coat]||coat>=4&&player.look.bottom===undefined)throw Error('外套无效')
    const localActor=typeof resident?.index==='string'&&player.id===resident.index
    const motif=outfits?.style(localActor?{model:player.id,color:0,mark:'gull'}:player.companion)
    if(!player.dressed&&!rig&&motif&&player.companion&&player.companion.model!=='custom'&&root.BayPortrait)
      return root.BayPortrait.draw(player.companion,portrait)
    const skin=resident?.skin??f.skin,s=skinTones[skin]
    const h=motif?dye(hairTones[f.color],motif.hair):hairTones[f.color]
    const tailored=player.dressed||!resident&&!motif
    const layered=tailored||(!resident&&player.look.iris!==undefined)
    const cloth=tailored?palettes.dye[f.dye]:localActor?resident.color:motif?.coat||resident?.color
    const bag=tailored?f.bag:+(coat===0),shoes=tailored?f.shoes:coat%2
    const base=fabrics[coat]||fabrics[coat===4?0:2]
    const c=cloth?dye(base,cloth):base
    const bottom=tailored?f.bottom:coat%2?1:-1
    const trim=tailored?dye(fabrics[2],palette[f.hem]):c
    const leather=tailored?dye(fabrics[2],palette[f.sole]):c
    const pixel=!!rig&&!!root.document&&!!root.Path2D
    const ink='#312038',paper=cream
    const path=(d,color,more='')=>'<path d="'+d+'" fill="'+color+'" '+more+'/>'
    const dot=(x,y,rx,color,ry=rx)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+color+'"/>'
    const line=(d,color=ink,w=2)=>path(d,'none','stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"')
    const piece=(name,keys,fn)=>layer(name+keys.join(':')+(motif?.hair||'')+(cloth||''),fn,pixel)
    const hair=[f.hair,f.color],look=[f.skin,f.hair,f.gap,f.height]
    const part={
      ink,paper,dot,line,path,mouthY:resident?.mouth??(f.shape===1?58.7:58),
      prop:(key,paint)=>layer('prop:'+key,paint,pixel),
      get hairBack(){return (motif?.back||'')+(resident||layered?'':piece('back',[...hair,f.hair===2?coat:0],b=>backHair(b,f,h,c)))},
      get head(){
        if(resident)return resident.head+(!localActor&&motif?outfits.pin(player.companion,79,25,11):'')
        const face=piece('face',[f.skin,f.shape,f.mouth,f.nose,f.cheek],b=>complexion(b,f,s))
        const eyes=piece('eyes',[...look,f.eye,f.iris],b=>expression(b,f,s))
        const top=layered?locks.draw(f.hair,f.color):piece('front',hair,b=>frontHair(b,f,h))
        const brow=piece('brow',[f.color,f.brow,f.gap,f.height,+!!f.extra],b=>brows(b,f,h))
        const extra=f.extra||f.clip?piece('extra',[f.extra,f.clip,f.gap,f.height,coat],b=>ornaments(b,f,c)):''
        return face+'<g class="bay-eyes" style="transform-origin:50px '+eyeLine(f)+'px">'+eyes+'</g>'+top+brow+extra+(motif?.top||'')
      },
      get lower(){return piece('lower',[bottom,trim.base],b=>lower(b,trim,bottom))},
      get torso(){return part.lower+part.upper},
      get upper(){
        const key=(!player.dressed||player.uniform)&&resident&&typeof resident.index==='number'&&!player.id.startsWith('city')?player.id:''
        return piece('coat',[coat,skin,bag,key],b=>{
          uniform(b,s,c,coat,bag)
          if(bag&&!(coat===0&&bag===1))carry(b,bag,c)
          if(key)folk.uniform(key,b,c)
        })+(player.dressed?'':localActor?motif.costume:motif?.front||'')
      },
      get sleeve(){return piece('arm',[coat],b=>sleeve(b,c,coat))},
      hand:(open=false)=>piece('hand',[skin,+open],b=>hand(b,s,open)),
      get arm(){return part.hand()+part.sleeve},
      get tote(){return piece('whale',[],b=>carry(b,4,c))},
      get footwear(){return piece('footwear',[shoes,leather.base],b=>boot(b,leather,0,shoes,null,true))},
      get leg(){return piece('shoe',[bottom,shoes,leather.base,trim.base],b=>boot(b,leather,bottom,shoes,bottom===2||bottom===6?trim:null))}
    }
    const twins=key=>part[key]+'<g transform="translate(100 0) scale(-1 1)">'+part[key]+'</g>'
    const body=rig?rig(part):part.hairBack+twins('leg')+part.torso+twins('arm')+part.head
    const identity=resident?' data-face="'+resident.index+'"'+(typeof resident.index==='number'?' data-folk="'+player.id+'"':''):''
    const token=player.dressed?' data-wearing="1"'+identity:tailored?' data-look="'+[coat,...Object.keys(wardrobe).map(k=>f[k])].join(',')+'"':identity
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+(portrait?'0 0 100 92':'0 0 100 122')+'"'+token+' aria-hidden="true">'+
      (portrait?'':dot(50,117.6,29,'#1e203540',3.9))+body+'</svg>'
  }

  // 老城店员的外套、装饰、眉形、嘴型。独立世界和社区服以同一份名册配装。
  const uniforms=[
    [0,0,1,0], [1,1,0,0], [2,2,2,0], // 阿远、小姚、阿诚
    [3,3,1,2], [1,0,1,0], [0,1,2,1], [1,2,1,0], // 若南、林夏、何师傅、许姨
    [0,0,0,2], [2,1,1,0], [2,0,0,0], [3,2,1,2], [2,1,0,1], // 老陈、阿青、方师傅、阿洛、徐伯
    [3,3,1,0], [0,2,0,2], [0,0,2,1], [1,2,0,0], // 秀姐、郑泽、海哥、岚姐
    [2,1,0,1], [3,3,1,0], [2,1,1,2], [2,2,0,0] // 杜叔、周姨、老李、范叔
  ]
  function staffLook(i){
    const [coat,extra,brow,mouth]=uniforms[i]||[i%4,0,0,0]
    return {coat,look:{...defaults,shape:i%3,hair:(i+1)%4,skin:i%4,color:i*5%6,eye:(i+1)%3,extra,brow,mouth}}
  }
  function sample(person,key){
    const art=draw({...person,look:{...person.look,bag:0}},true,p=>{
      const pair=x=>x+'<g transform="translate(100 0) scale(-1 1)">'+x+'</g>'
      return key==='coat'?p.upper+pair(p.sleeve):key==='bottom'?p.lower:pair(p.footwear)
    })
    return art.replace('0 0 100 92',({coat:'12 59 76 46',bottom:'16 77 68 38',shoes:'23 100 54 22'})[key])
  }
  const api={draw,basic,sample,staffLook,validName,validate,dress,classic,palettes,options,defaults,limits,wardrobe,ranges,layers,previous,suit,closet,maxSuits,tryOn,ownsTote}
  if(typeof module==='object')module.exports=api
  else root.BayFaces=api
})(globalThis)
