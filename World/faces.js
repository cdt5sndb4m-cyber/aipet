(function(root){
  'use strict'
  const shop=typeof module==='object'?require('./tailor.js'):root.BayTailor
  const outfits=typeof module==='object'?require('./identity.js'):root.BayIdentity
  const locks=typeof module==='object'?require('./hair.js'):root.BayHair
  const atelier=typeof module==='object'?require('./atelier.js'):root.BayAtelier
  const puppet=typeof module==='object'?require('./puppet.js'):root.BayPuppet
  const posture=typeof module==='object'?require('./posture.js'):root.BayPosture
  const playerEyes=typeof module==='object'?require('./gaze.js'):root.BayPlayerEyes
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
  // 五个旧色号继续随存档和来宾协议传递，脸、手、颈、脚踝共用这张色卡。
  const skinNames=['珍珠','月白','樱粉','蜜桃','暖杏']
  const skinTones=[
    ['#924356','#de8988','#ffb9af','#ffe9df','#fff6ef','#ff797f'],
    ['#85506d','#d699a0','#ffc6bd','#fff3f1','#fffcfb','#fa8195'],
    ['#923d5d','#db8093','#ffb0ae','#ffdee0','#fff5f5','#fb6882'],
    ['#984550','#dc7d73','#ffb296','#ffdac4','#fff0df','#f86f70'],
    ['#91484b','#d37e68','#f6ad8c','#f9ceb0','#ffe9cf','#ed6f64']
  ].map(([ink,shadow,shade,base,light,rose])=>({ink,shadow,shade,base,light,rose}))
  const fabrics=[
    ['#562a43','#843142','#c1443e','#ed6846','#ffac65','#314477'],
    ['#182c46','#1c4556','#196966','#2d9983','#83e4c0','#d16348'],
    ['#201d41','#302759','#394998','#536ec0','#86baff','#883653'],
    ['#361d42','#5b204a','#8e3364','#be5384','#fc9da6','#593470']
  ].map(([ink,deep,shade,base,light,tie])=>({ink,deep,shade,base,light,tie}))
  // 旧版十项、v15 分层捏脸、v16 分件穿搭各自完整校验。字段顺序同时用于放大图。
  const defaults={shape:0,hair:0,skin:0,color:0,eye:0,brow:0,mouth:0,extra:0,gap:3,height:3}
  const limits={shape:3,hair:4,skin:5,color:6,eye:3,brow:3,mouth:3,extra:4,gap:7,height:7}
  const layers={...defaults,iris:1,nose:0,clip:0,cheek:0,dye:0,shoes:0,bag:0}
  const wardrobe={...layers,bottom:0,hem:6,sole:0}
  // 旧版没有 frame。新建时选中中性轮廓，身份和称呼不参与绘制。
  const frames=['柔和','硬朗','中性']
  const starter=()=>({coat:2,look:{...wardrobe,frame:2,hair:0,color:0,eye:2,iris:3,brow:0,dye:2,bottom:2,hem:6,sole:6}})
  const options={shape:['圆脸','鹅蛋脸','小尖脸'],hair:['碎短发','齐肩发','双丸子','羊毛卷','侧分短发','长卷发','高马尾','双麻花','飞翘短发'],
    eye:['杏眼','笑眼','圆眼','丹凤眼'],brow:['平眉','弯眉','挑眉','浓眉'],mouth:['微笑','抿嘴','开怀','猫猫嘴'],
    nose:['小巧','翘鼻','圆鼻'],cheek:['自然','雀斑','泪痣','爱心'],extra:['无','金丝圆镜','方框眼镜'],
    clip:['无','星星发夹','绢花','蝴蝶结','交叉发卡'],shoes:['短靴','蝴蝶结','帆布鞋'],bag:['无','邮差包','相机','猫咪包','帆布包'],
    coat:['羊羔外套','灯塔斗篷','领航制服','茶会披肩'],bottom:['翻边短裤','花边裙','工装裤','格纹裙','运动短裤','星河长裙']}
  for(const g of shop.goods)options[g.key][g.index]=g.item
  const palette=shop.palette
  const palettes={skin:skinTones.map(c=>c.base),color:['#382d45','#914f36','#ca4f37','#efb853','#2c6775','#8261ab','#cbccd9','#f699ad'],
    iris:playerEyes.palette,dye:palette,hem:palette,sole:palette,coat:palette.slice(0,4)}
  const ranges=Object.fromEntries(Object.keys(wardrobe).map(k=>[k,(options[k]||palettes[k])?.length||7]))
  const modelBounds={...ranges,frame:frames.length}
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
    return fields(value,value?.frame!==undefined?modelBounds:value?.bottom!==undefined?ranges:value?.iris!==undefined?layerBounds:limits)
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
    delete f.frame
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
  const eyeLine=f=>(f.frame===1?47.15:f.frame===2?48.36:49.18)+(f.height-3)*.61
  const eyeSpan=f=>(f.frame===1?12.54:f.frame===2?12.24:12.32)+(f.gap-3)*.6
  function complexion(b,f,s){
    const {p,o,sun,pair,at,lin}=b
    const y=eyeLine(f),hard=f.frame===1
    // 底稿已经画了脸颊的斜线和高光。保留原有笔触，分开刘海的冷投影和眼下的暖色。
    at(48,34,1,.68,()=>o(0,0,25,25,sun(0,0,25,'#68395576',s.shadow+'37',s.shadow+'00')))
    at(49.5,51,.55,1,()=>o(0,0,6,6,sun(0,0,6,s.light+'e3',s.light+'00')))
    if(f.frame){
      // 鼻梁接住眉骨的亮面，鼻翼的暖色只留在一侧。
      at(49.68,54.65,hard?.84:.65,hard?.91:.67,()=>{
        p('M-.22 -5.1Q.03 -1.9 2.21 .33L.7 1.54L-.47 .25',lin(0,-4.2,0,1.56,s.shade+'00',s.shadow+'27',s.shadow+'64'))
        p('M-.17 -3.27L.38 -.11L-.54 .56L-1.5 -.4Q-.67 -1.42 -.17 -3.27',lin(0,-3,0,.4,'#fffef200','#fffdf5c9','#fffdf8'))
      })
    }else o(49.67,54.84,.54,.37,'#fffdf0f2')
    pair(()=>{
      at(34.6,54.1+.5*(y-49),1,hard?.43:.54,()=>{
        if(hard)o(0,0,8,8,sun(0,0,8,s.base+'b5',s.base+'00'))
        o(0,0,9,9,sun(0,0,9,s.rose+(hard?'24':f.frame?'48':'72'),s.rose+'1c',s.rose+'00'))
        if(!hard){
          p('M-2.17 2.22L-.94 -.76L-1.86 2.2M-.68 2.63L.96 -1.43L-.32 2.53M1 2.12L2.1 -.83L1.33 2',s.ink+'37')
          o(1.7,-.75,.53,.45,'#fff6e3ce')
        }
      })
      // 闭眼时也能看见这层底色，中央保留肤色，靠近眉骨才略微加深。
      at(49-eyeSpan(f),y-3.4,1,.52,()=>o(0,0,11,11,sun(0,0,11,s.shade+'32',s.shadow+(hard?'55':'29'),s.shadow+'00')))
      if(f.frame)at(50-eyeSpan(f),y+2.6,1,.39,()=>o(0,0,9,9,sun(0,0,9,s.shadow+'45',s.shade+'27',s.rose+'00')))
      at(29.7,44,.45,1,()=>o(0,0,11,11,sun(0,0,11,'#70405b67',s.ink+'00')))
      if(f.cheek===1)for(const [x,cy,r] of [[31,54,.46],[32,55.4,.5],[34,54.2,.5],[36,55.7,.37],[39,54.8,.42],[43,55.3,.34]])
        o(x,cy,r*.85,r*.72,s.ink+'9e')
    })
    // 从下睑量起，极低的圆眼也给泪痣、爱心留出空隙。
    const markY=y+(f.extra?5.41:5.91),markX=50+eyeSpan(f)+2.64
    if(f.cheek===2)o(markX,markY,.56,.5,'#512e37')
    if(f.cheek===3)at(markX,markY,f.extra?.388:.55,f.extra?.346:.53,()=>{
      p('M0 0C-3 -4 -6 0 0 3.6C6 0 3 -4 0 0','#dc536a',s.ink,.31)
      o(-1.6,-.1,.45,.45,cream)
    })
  }

  // 底稿以耳根与下巴定位，最外层沿用颈部支点。肤色只调这层，保留瞳孔、牙齿的本色。
  let tintId=0
  function cutout(file,[l,t,r,b],x,y,w,h){
    const path='M'+l+' '+t+'H'+r+'V'+b+'H'+l+'Z'
    return puppet.move('translate('+x+' '+y+') scale('+w/(r-l)+' '+h/(b-t)+') translate('+
      -(l+r)/2+' '+ -(t+b)/2+')',puppet.clip(path,puppet.image(file,1254)))
  }
  const jawlines=[
    [[10,87,412,566],[424,87,824,578],[842,87,1238,581]],
    [[10,656,412,1156],[422,656,824,1167],[840,656,1238,1167]]
  ]
  function foundation(f){
    const row=f.frame===1?1:0,area=jawlines[row][f.shape]
    const h=row?55:57
    const width=row?[65,67,66][f.shape]:(f.frame===2?62.2:63.6)-[0,1.5,.5][f.shape]
    const face=cutout('wear-complexion',area,50,68-h/2,width,h)
    if(row&&f.shape===0){
      // 圆脸沿两颊收口，保留原画的耳根和颈部位置。
      const chin='M27.7 53.9C29.5 59.6 34.5 61.8 43.3 65.55Q50 68.28 56.7 65.55C65.5 61.8 70.5 59.6 72.3 53.9'
      const mask=chin+'H87V5H13V53.9Z'
      return toneSkin(f.skin,puppet.clip(mask,face)+
        '<path d="'+chin+'" stroke="#91384c73" stroke-width=".24" fill="none"/>')
    }
    return toneSkin(f.skin,face)
  }
  function toneSkin(skin,face,source){
    if(!skin&&!source)return face
    const id='bay-skin-'+(++tintId)
    const tint=['R','G','B'].map((channel,i)=>{
      const value=hex=>parseInt(hex.slice(1+i*2,3+i*2),16)
      return '<feFunc'+channel+' type="linear" slope="'+value(skinTones[skin].base)/value(source||skinTones[0].base)+'"/>'
    }).join('')
    return '<defs><filter id="'+id+'" color-interpolation-filters="sRGB"><feComponentTransfer>'+tint+
      '</feComponentTransfer></filter></defs>'+puppet.group('filter="url(#'+id+')"',face)
  }
  // 同一行是闭口表情，第二行是开口与收口，最后一行是鼻尖。末两列为脸部局部尺寸。
  const marks=[
    null,[521,211,734,267,8.6,1.9],[922,194,1166,285,9.3,2.6],
    [78,563,369,728,11.1,5.2],[518,573,734,715,8,4.6],[979,563,1109,704,4.2,3.6],
    [149,980,279,1114,3.8,3.8],[568,992,680,1105,3.2,2.8],[974,970,1108,1097,4.1,3.4]
  ]
  // 以唇心为原点，保留两侧不同的收笔。闭口、说话和用餐共用同一支点。
  function smile(f,y){
    if(f.frame===1){
      const warm=f.eye===1
      return puppet.move('translate(50 '+y+') scale(1 '+(warm?1.54:1)+')',
        '<path d="M-5.92 -.36Q-5.56 -.64 -5.16 -.37C-4.12 -.01 -1.72 .02 -.49 .06C1.72 .09 4.28 -.34 5.72 -.95Q6.02 -.99 6.1 -.81C4.12 .17 1.61 .49 -.41 .42Q-4.53 .31 -5.92 -.36" fill="#874234"/>'+
        '<path d="M-2.27 .83Q-.1 .99 1.82 .7Q.15 1.64 -2.27 .83" fill="#d4796b54"/>')
    }
    const [lip,light]=[
      ['M-4.23 -.68Q-1.87 .22 -.38 .12C.48 .4 2.65 -.06 4.31 -.83Q2.57 .6 .02 .48Q-2.71 .4 -4.23 -.68','M-2.48 .28Q-.45 .94 2.68 .25Q.22 2.37 -2.48 .28'],
      ['M-5.34 -.66C-4.8 -1.03 -4.3 -.1 -1.53 .01Q2 .39 5.27 -.86C4.84 .14 1.28 .62 -.31 .46Q-4.46 .32 -5.34 -.66','M-2.42 .24Q-.35 1.15 2.39 .25Q.24 1.98 -2.42 .24']
    ][f.frame?1:0]
    const warmth=skinTones[f.skin].rose
    return puppet.move('translate(50 '+y+') scale(1 '+(f.eye===1?1.21:1)+')',
      '<path d="'+light+'" fill="'+warmth+'" opacity=".42"/>'+
      '<path d="'+lip+'" fill="#93424af2"/>'+
      '<ellipse cx="-.48" cy=".87" rx=".59" ry=".13" fill="#fff7ef"/>')
  }
  function features(f,action){
    const mark=(i,y)=>{
      const area=marks[i],large=i===3||i===4
      const wide=f.frame===1&&i<6&&i!==5
      const img=cutout('wear-expression',area,50,y,area[4]*(wide?1.27:large?1.04:1),area[5]*(wide?.85:1))
      return i>=3&&i<=5?img:puppet.group('style="filter:contrast(1.09)"',img)
    }
    const speech=action==='talk'||action==='eat'
    const y=lipHeight(f)
    const mouth=(name,i)=>{
      if(i===0)return puppet.group('data-mouth="rest" data-lip="0"',smile(f,y))
      const at=y+(i>=3?marks[i][5]*.4:.55)
      const light='<ellipse cx="50" cy="'+at+'" rx="'+(i===5?1:1.84)+'" ry=".34" fill="'+skinTones[f.skin].rose+'39"/>'
      return puppet.group('data-mouth="'+name+'" data-lip="'+i+'"'+(name==='rest'?'':' opacity="0"'),
        light+mark(i,y-(i>=3?0:.12)))
    }
    // 选了开怀大笑也要能在音节间闭嘴。
    const rest=mouth('rest',speech&&f.mouth===2?0:[0,1,3,2][f.mouth])
    if(action==='mouth')return rest
    const nose=mark([7,6,8][f.nose],55.45)
    return (f.frame?puppet.group('opacity=".58"',nose):nose)+(speech?
      puppet.group('class="player-speech" style="--lip-line:'+y+'px"',rest+mouth('say',f.mouth===2?3:4)+mouth('round',5)):rest)
  }

  // 两端收尖，眉峰和发丝保留一点发色。眉型跟着眼距和镜框让出空间。
  function brows({p,l,pair,at,lin},f,h){
    if(f.frame===1){
      const line=[
        'M-8.9 -.6C-5 -2.13 -.7 -.99 6.68 -.97L5.92 -.62L6.28 -.54Q5.72 .37 3.3 .05C.27 -.15 -4.98 -1.84 -8.9 -.6',
        'M-8.45 -.42C-4.28 -3.03 -.56 -1.32 6.42 -.82Q6.16 -.21 5.43 .02L5.92 .1C2.43 .33 -4.31 -2.44 -8.45 -.42',
        'M-8.18 -2.64Q-6.84 -3.52 -4.53 -2.85L6.49 -.16L5.81 .94Q1.86 .24 -3.21 -1.55Q-6.32 -2.73 -8.18 -2.64',
        'M-8.97 -.86Q-6.18 -2.7 -2.85 -2.19Q2.72 -1.09 6.66 -.84L6.04 -.36L6.5 -.35L5.49 .54Q3.15 .41 -.43 -.45Q-5.23 -1.67 -8.97 -.86'
      ][f.brow]
      pair(side=>at(50-eyeSpan(f),eyeLine(f)-(f.extra?10.29:4.81)+side*.29,1,1,()=>{
        p(line,lin(-8,0,6,0,h.shade+'bb',h.deep+'e3',h.ink+'ce',h.deep+'62'))
        l('M3.6 -.3l1.55 -.55M4.27 -.1l1.34 -.65M4.94 -.02l1.34 -.72',h.deep+'75',.125)
        l(f.brow===2?'M-5 -3.12Q-.73 -1.88 4.06 -.96':'M-6.7 -1.49Q-.54 -1.12 5.02 -.48',h.ink+'7b',.15)
      }))
      return
    }
    const weight=f.frame===2?.76:.63
    const [edge,strand]=[
      ['M-7.5 -8.64Q-3 -11 4.84 -9.04Q5.43 -8.7 5.6 -8.04Q4.15 -8.5 2.9 -8.61Q-2.55 -9.76 -7.5 -8.64','M-5.84 -9.5Q-1.2 -10.56 3.6 -9.4'],
      ['M-7.1 -7.5Q-3.6 -12.8 4.56 -9.9Q5.3 -9.51 5.04 -8.75Q-2.64 -11.44 -7.1 -7.5','M-5.46 -9.43Q-2.66 -11.87 2.32 -10.6'],
      ['M-7.18 -11.52C-4.39 -12.77 .82 -9.78 4.78 -8.38Q5.19 -8.13 5.26 -7.21Q4 -7.29 2.27 -8.31Q-4.4 -11.74 -7.18 -11.52','M-5.66 -11.96Q-2.81 -12.33 1.25 -9.91'],
      ['M-7.8 -9.3C-5.5 -10.69 -1.2 -11.76 5.04 -9.65L5.67 -9.36L5.08 -9.31Q5.64 -8.7 5.6 -7.69Q4.41 -7.78 2.92 -8.35C.7 -9.05 -3.82 -9.85 -7.8 -9.3','M-6.38 -10.23Q-3.68 -11.62 3 -10.24']
    ][f.brow]
    const rise=f.extra?(f.extra===1?2.67:2.45):f.frame===2?-.99:0
    pair(side=>at(50-eyeSpan(f),eyeLine(f)-rise+(weight-.79)*10+(side===1?-.46:.11),1.04,weight,()=>{
      p(edge,lin(-7,-10,5.7,-10,h.deep+'80',h.ink+'c3',h.ink+'b5',h.deep+'46'))
      l(strand,h.shade+'8d',.175)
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

  // 发饰随头转，领花固定在胸前。两者都放在染色层外，保留金线和宝石本色。
  const filigree=[
    [26,16,410,400],[424,10,828,385],[851,19,1236,412],
    [46,438,374,777],[440,415,826,799],[856,424,1226,765],
    [3,797,403,1250],[427,814,818,1232],[833,804,1249,1241]
  ]
  const ornament=(index,x,y,w,h=w)=>'<g data-filigree="'+index+'">'+cutout('wear-filigree',filigree[index],x,y,w,h)+'</g>'
  function barrette(f){
    if(!f.clip)return ''
    const [x,y,w]=[[74,26,24],[74,25,25],[75,21,29],[73,25,17]][f.clip-1]
    return ornament(f.clip-1,x,y,w)
  }
  function lapel(coat,f,town){
    if(coat===0)return f.frame?ornament(4,56,43.5,7.6):ornament(5,55.4,43.4,7.8,7.3)
    if(coat===1)return f.frame?ornament(7,50,43.5,10.5,10.8):ornament(5,55.3,43.5,7,6.5)
    if(coat===2){
      if(!f.frame)return ornament(4,55.4,45,7)
      const jabot=ornament(6,50,43.1,9,10.8)
      return town?jabot:jabot+ornament(8,41.3,47.5,16.8,18.3)
    }
    if(coat===3)return f.frame?ornament(4,56.1,43.5,7.9):ornament(5,55,43.6,7.4,7.1)
    return ''
  }
  function spectacles(b,f){
    const {p,l,o,at,lin}=b
    if(f.extra){
      const span=eyeSpan(f),y=eyeLine(f),r=Math.min(9.15,span-1.7)
      at(50,y,1,1,()=>{
        const gap=span-r
        const metal=lin(0,-8,1.2,8,'#784337','#e9a969','#6c3135','#e4a351','#885337')
        l('M-'+gap+' -.44Q0 -2.55 '+gap+' -.44','#603141',.87)
        l('M-'+gap+' -.67Q0 -2.77 '+gap+' -.67',pearl,.27)
        for(const side of [-1,1])at(span*side,0,r/9,r/9.38,()=>{
          l('M'+8*side+' -2l'+5*side+' -2','#583142',.72)
          if(f.extra===2){
            p('M-9 -5Q-9 -8 -6 -8H6Q9 -8 9 -5L8.55 3Q8.38 7.7 4 7.7H-4Q-8.38 7.7 -8.55 3Z',
              lin(0,-7,0,8,'#9ccbee26','#fffaff00','#8bddff27'),lin(0,-7,1,8,ribbon,'#48394d','#926d67'),.72)
            l('M-8.94 -4.62Q-9.1 -8 -6 -8H6Q9.16 -8 8.94 -4.62',ribbon,.91)
            l('M-7.5 -7.67Q-6.86 -7.94 -4.65 -7.88H4.85M-6 7.36L-4 7.58H2.67','#d8c9ddab',.25)
            l('M-7 -3.5L-4.5 -6.1M-4 -5L-3 -6','#fff9',.49)
            o(side*8.88,-3.74,.46,.42,pearl)
            return
          }
          o(0,0,9,8.8,lin(0,-8,0,8,'#efdbff26','#fffaff00','#91eaff2e'),metal,.64)
          l('M-8.72 1Q-7 11.24 3.33 8M4.5 7.56L6 6.58',pearl,.28)
          l('M-7.12 -2.73Q-6.5 -4.65 -4.38 -5.91M-2.88 -6.62L-2.31 -6.81','#fffb',.68)
          o(side*9,-1.7,.81,.84,pearl,'#653642',.32)
        })
      })
    }
  }

  function neck({p,lin},s){
    // 下巴投影落在颈侧，领尖和丝带盖住颈根。抬头和侧转时仍有连续的轮廓。
    p('M45 54H55Q53.1 62 56 63.6L58 65Q50 69 42 65L44 63.6Q46.9 62 45 54Z',
      lin(49,55,51,65,s.shadow,s.shadow,s.shade,s.base,s.light),s.shadow,.41)
    p('M45 55Q50 57 55 55L54.5 58Q50 60.7 45.5 58Z',s.ink+'41')
  }
  // 挎包跟躯干，放在手臂和动作道具后，坐下也不会留在原地。
  function carry(b,bag,c){
    const {o,p,l,lin}=b,ink='#432335'
    const strap='M31 68Q45 83 60 88'
    l(strap,ink,4.6);l(strap,'#9c5034',3.1);l(strap,'#e5a065',.63)
    if(bag===4){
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
    }
  }
  // 街道上可能同时出现数十人。缓存可复用的发型、表情和衣服层，不为每帧重画或长期保存每位过客。
  const tiles=new Map()
  let raster
  function layer(key,paint,pixel){
    if(pixel&&tiles.has(key))return tiles.get(key)
    if(pixel&&raster===undefined){
      const sheet=root.document.createElement('canvas')
      sheet.width=400
      sheet.height=488
      raster=sheet.getContext('2d',{willReadFrequently:true})
      if(raster){
        raster.lineJoin=raster.lineCap='round'
        raster.scale(4,4)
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
  // 单品图标保留裁片自己的坐标。全身像在同一个 100 × 122 画框里按关节组装。
  const place=(name,transform,content)=>content?'<g class="figure-'+name+'" transform="'+transform+'">'+content+'</g>':''
  const atHead=art=>place('head','translate(50 36) scale(.518) translate(-50 -67)',art)
  const atChest=art=>place('chest','translate(50 39) scale(.64 .82) translate(-50 -64)',art)
  const lipHeight=f=>(f.shape===1?60.1:59.8)+.2*(f.height-3)
  const chin=67.25,headHeight=.91
  // 以嘴唇为转轴，换发型时不挪动杯沿和勺尖。下巴在同一角度下的偏移交给领口。
  function profile(f){
    const width=f.frame===1?.731:f.frame===2?.758:.776
    const tilt=[-4,3,-3,4,-3,-5,4,-4,3][f.hair]
    const lip=lipHeight(f),distance=(67-lip)*headHeight
    const pivot=chin-distance,lipY=36+(pivot-67)*.518
    // 圆脸、鹅蛋脸和尖脸在颈部两侧收窄得不同。领口跟着颌线两端，嘴仍在原处。
    const atNeck=[67,66.56,66.04][f.shape]
    const rad=tilt*Math.PI/180,reach=(atNeck-lip)*headHeight*.518
    return {
      transform:'translate(50 '+pivot+') rotate('+tilt+') scale('+width+' '+headHeight+') translate(-50 -'+lip+')',
      lips:[50,lipY],
      jaw:[-reach*Math.sin(rad),lipY+reach*Math.cos(rad)]
    }
  }
  function draw(player,portrait=false,rig=null,detail=false,grounded=true){
    const resident=!rig&&player.companion&&!player.dressed?null:folk?.design(player,!portrait)
    const look=dress(player.look,player.coat)
    const f=resident?.frame!=null&&look.frame==null?{...look,frame:resident.frame}:look
    const baseSet=shop.signature(resident?.index===player.id?player.id:'')
    const coat=player.dressed?player.coat:baseSet?.[0]??resident?.coat??player.coat
    if(!Number.isInteger(coat)||!options.coat[coat]||coat>=4&&player.look.bottom===undefined)throw Error('外套无效')
    const localActor=typeof resident?.index==='string'&&player.id===resident.index
    const motif=outfits?.style(localActor?{model:player.id,color:0,mark:'gull'}:player.companion)
    if(!player.dressed&&!rig&&motif&&player.companion&&player.companion.model!=='custom'&&root.BayPortrait)
      return root.BayPortrait.draw(player.companion,portrait)
    const skin=resident?.skin??f.skin,s=skinTones[skin]
    const h=motif?dye(hairTones[f.color],motif.hair):hairTones[f.color]
    const tailored=player.dressed||!resident&&!motif
    const layered=tailored||(!resident&&player.look.iris!==undefined)
    const id=localActor?player.id:'',set=baseSet
    const cloth=tailored?palettes.dye[f.dye]:motif?.coat||resident?.color
    const town=typeof resident?.index==='number',kit=town&&shop.local(player.id)
    const bag=set||town?0:tailored?f.bag:+(coat===0)
    const shoes=tailored?f.shoes:set?set[2]:town?kit?.[2]??(f.frame?0:1):coat%2
    const base=fabrics[coat]||fabrics[coat===4?0:2]
    const c=cloth?dye(base,cloth):base
    const bottom=tailored?f.bottom:set?set[1]:town?kit?.[1]??(f.frame?2:[3,1,3,5][coat]):coat%2?1:-1
    const stance=posture.choose(resident?.index,f.hair,coat,bottom,f.frame)
    const trousers=bottom===2||bottom===6
    const uniform=(!player.dressed||player.uniform)&&town?player.id:''
    const finery=!set&&!motif&&!atelier.uniformName(uniform)
    const cloak=finery&&!town&&coat<4
    const model=typeof resident?.index==='string'?resident.index:''
    const custom=resident?null:profile(f)
    const jaw=custom?.jaw||resident.jaw?.(!!rig)||[0,36]
    const outfit=atelier.wardrobe({id,model,set,coat,bottom,shoes,f,uniform,tailored,jaw,skinFilter:(art,source)=>toneSkin(skin,art,source),
      color:player.companion?.color??(resident&&Number.isInteger(resident.index)?resident.tint:null),
      rearHair:player.rearHair,ornament:player.ornament})
    const signatureTop=set&&coat===set[0]&&!(player.rearHair>=0)
    const painted=signatureTop&&bottom===set[1]&&shoes===set[2]
    // 近景保留矢量眉形、镜框和衣领。街景小人继续复用光栅缓存。
    const pixel=!!rig&&!portrait&&!detail&&!!root.document&&!!root.Path2D
    const ink='#312038',paper=cream
    const path=(d,color,more='')=>'<path d="'+d+'" fill="'+color+'" '+more+'/>'
    const dot=(x,y,rx,color,ry=rx)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+color+'"/>'
    const line=(d,color=ink,w=2)=>path(d,'none','stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"')
    const piece=(name,keys,fn)=>layer(name+':'+id+':'+keys.join(':')+(motif?.hair||'')+(cloth||''),fn,pixel)
    const hair=[f.hair,f.color]
    // 玩家画稿的横幅比居民宽。以下巴为支点校正，后发、镜框、表情和聊天口型沿同一条中线移动。
    const headLayer=resident?atHead:art=>atHead(place('profile',custom.transform,art))
    const part={
      trousers,cutout,signatureTop,
      // Contact in the head layer, before the shared neck translation.
      lips:custom?.lips||[50+((resident.mouthX??50)-50)*.518,36+((resident.mouth??67)-67)*.518],
      atHead:headLayer,atChest,ink,paper,dot,line,path,
      prop:(key,paint)=>layer('prop:'+key,paint,pixel),
      fixedMantle:!!outfit.custom,
      get mantle(){return cloak?outfit.mantle:''},
      get back(){return (model?outfit.back:atChest(motif?.back))+part.mantle+(outfit.custom?.lining||'')+outfit.train},
      get hairBack(){
        if(resident?.rear&&!(player.rearHair>=0)){
          const locks=rig&&resident.tilt?puppet.move('rotate('+resident.tilt+' 50 67)',resident.rear):resident.rear
          return '<g data-hair-back="'+atelier.designs[model][4]+'">'+headLayer(locks)+'</g>'
        }
        if(model||resident&&player.rearHair!=null)return outfit.hair
        if(resident)return ''
        if(layered){
          const back=locks.rear(f.hair,f.color)
          return back?headLayer(back):''
        }
        return headLayer(piece('back',[...hair,f.hair===2?coat:0],b=>backHair(b,f,h,c)))
      },
      get head(){return part.headFor('idle')},
      headFor(action){
        if(resident){
          const head=resident.head+outfit.clip+(!localActor&&motif?outfits.pin(player.companion,68,32,7):'')
          return rig&&resident.tilt?puppet.move('rotate('+resident.tilt+' 50 67)',head):head
        }
        const face=foundation(f)+piece('face',[f.skin,f.cheek,f.gap,f.height,f.frame,+!!f.extra],b=>complexion(b,f,s))
        const eyes=playerEyes.draw(f,eyeLine(f),eyeSpan(f),portrait&&!detail)
        const top=layered?locks.draw(f.hair,f.color):piece('front',hair,b=>frontHair(b,f,h))
        const brow=puppet.group('class="player-brows"',piece('brow',[f.color,f.brow,f.gap,f.height,f.extra,f.frame],b=>brows(b,f,h)))
        const extra=(f.extra?piece('glasses',[f.extra,f.gap,f.height,f.frame],b=>spectacles(b,f)):'')+barrette(f)
        return face+features(f,action)+'<g class="bay-eyes">'+eyes+'</g>'+brow+top+extra+(motif?.top||'')
      },
      get train(){return outfit.train},
      get lower(){return trousers?part.pants(0)+part.pants(1)+outfit.hem:outfit.hem},
      flared:bottom>0&&bottom%2===1||id==='doubao',
      get hem(){return outfit.hem},
      get lap(){return outfit.lap},
      get jacket(){
        const straps=bag?atChest(piece('carry',[bag],b=>carry(b,bag,c))):''
        const nape=outfit.custom||outfit.collared?'':atChest(piece('neck',[skin],b=>neck(b,s)))
        return nape+part.upper+(outfit.custom?.apron||'')+straps+
          (bag&&bag<4?atChest(outfit.bag(bag)):'')
      },
      get torso(){return part.hem+part.jacket},
      gesture(key,table){
        const layer=outfit.gesture(key)
        if(!table)return layer
        // Hide the square ends of the sleeve on deep elbow bends.
        return puppet.clip(key==='shoulder'?
          'M30 54H46V67C46 76.4 30 76.4 30 67Z':
          'M30 74V65C30 56.5 46 56.5 46 65V74Z',layer)
      },
      original:painted?()=>puppet.bind(id,outfit.badge):null,
      originalLower:set&&bottom===set[1]&&shoes===set[2]?outfit.originalLower:null,
      rest:()=>painted?part.original():posture.draw(part,stance),
      reach:(x,y)=>posture.reach(part,x,y),
      tableArm:(x,y)=>outfit.custom?outfit.custom.reach(x,y):posture.reach(part,x,y,true),
      rightArm:(path,table,close)=>posture.rightArm(part,path,table,close),
      arms:action=>posture.arms(part,action,stance),
      stanceLegs:()=>posture.legs(part,stance),
      standingPants:()=>[0,1].map(i=>place('foot','translate(0 0)',outfit.step(i).foot)).join('')+outfit.standingPants(),
      get upper(){
        const cloth=outfit.custom||outfit.collared?atChest(outfit.upper):outfit.upper
        return cloth+(finery?lapel(coat,f,town):'')+(!player.dressed&&!localActor?atChest(motif?.front):'')
      },
      get sleeve(){return outfit.sleeve},
      tailoredArm:outfit.custom?.arm,
      reachSleeve:outfit.custom?.reach,
      hand:()=>outfit.hold,
      skin:art=>toneSkin(skin,art),
      get tote(){return piece('whale',[],b=>carry(b,4,c))},
      get footwear(){return outfit.step(0).sample+outfit.step(1).sample},
      pants:i=>outfit.thigh(i)+outfit.calf(i),
      // The stock stride has a trailing heel. At a workbench, plant
      // the support shoe on both sides and keep the two trouser seams.
      planted:()=>part.sideLeg(0,0,0,false,true)+part.sideLeg(1,0,0,false,true)+part.hem,
      sideLeg:(side,knee=0,toe=0,seated=false,planted=false)=>{
        const leg=outfit.step(planted?0:side),cx=planted||trousers?side?56:44:leg.origin
        const stand=body=>planted?puppet.move('translate('+cx+' 0) scale('+(side?1.21:-1.21)+' 1) translate(-43 0)',body):body
        const hip=trousers?(seated?'':outfit.thigh(side)):stand(leg.thigh)
        const shin=trousers?outfit.calf(side):stand(leg.calf)
        const y=trousers?91:leg.joint
        const hinge=(a,py,v)=>'<g transform="rotate('+a+' '+cx+' '+py+')">'+v+'</g>'
        const ankle=place('foot','translate(0 0)',stand(leg.foot))
        const foot='<g class="bay-ankle">'+hinge(toe,trousers?108:leg.bend,ankle)+'</g>'
        const lap=seated&&!trousers?'<g transform="translate('+cx+' '+y+') scale(1.04 .34) translate(-'+cx+' -'+y+')">'+hip+'</g>':hip
        return '<g data-leg="'+side+'" style="--knee:'+cx+'px '+y+'px;--shoe:'+cx+'px '+(trousers?108:leg.bend)+'px">'+lap+
          '<g class="bay-shin">'+hinge(knee,y,trousers?foot+shin:shin+foot)+'</g></g>'
      },
    }
    const twins=key=>part[key]+'<g transform="translate(100 0) scale(-1 1)">'+part[key]+'</g>'
    let body=rig?rig(part):portrait?part.back+part.hairBack+part.sideLeg(0)+part.sideLeg(1)+part.torso+(part.tailoredArm?part.tailoredArm(0)+part.tailoredArm(1):twins('sleeve'))+headLayer(part.head):part.rest()
    if(portrait&&!rig)body=place('portrait','translate(50 0) scale(1.82) translate(-50 0)',body)
    const identity=resident?' data-face="'+resident.index+'"'+(typeof resident.index==='number'?' data-folk="'+player.id+'"':''):''
    const binding=set&&!portrait?' data-rig="'+id+'" data-garments="'+[coat,bottom,shoes].join(',')+'"':''
    const frame=f.frame===undefined?'':' data-frame="'+f.frame+'"'
    const token=player.dressed?' data-wearing="1"'+identity:tailored?' data-look="'+[coat,...Object.keys(wardrobe).map(k=>f[k])].join(',')+'"':identity
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+(portrait?'0 0 100 92':'0 0 100 122')+'"'+token+frame+binding+' aria-hidden="true">'+
      outfit.definitions(body)+(portrait||!grounded?'':dot(50,117.7,21,'#1e203540',3.15))+body+'</svg>'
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
      const pair=k=>p[k]+'<g transform="translate(100 0) scale(-1 1)">'+p[k]+'</g>'
      return key==='coat'?p.mantle+p.upper+(p.tailoredArm?p.tailoredArm(0)+p.tailoredArm(1):pair('sleeve')):key==='bottom'?p.train+p.lower:p.footwear
    })
    const pants=[2,6].includes(person.look.bottom)
    return art.replace('0 0 100 92',({coat:'19 33 62 45',bottom:pants?'30 57 40 58':'20 55 60 59',shoes:'30 94 40 28'})[key])
  }
  // 五官小样与头像共用绘制函数。固定间距和高度，横向比较时只改变一个部位。
  function featureSample(look,key,index){
    const f={...look,gap:3,height:3,extra:0,[key]:index}
    let art,view
    if(key==='eye'){
      art=playerEyes.draw(f,eyeLine(f),eyeSpan(f),true)
      view='25 40 50 18'
    }else if(key==='brow'){
      const pen=brush()
      brows(pen,f,hairTones[f.color])
      art=pen.finish()
      view='26 33 48 16'
    }else if(key==='mouth'){
      art=features(f,'mouth')
      view='40 '+(lipHeight(f)-3.45)+' 20 6.9'
    }else throw Error('五官部位无效')
    return '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="'+view+'" style="background:'+skinTones[f.skin].base+'">'+art+'</svg>'
  }
  const api={draw,atChest,skinNames,frames,starter,basic,sample,featureSample,staffLook,validName,validate,dress,classic,palettes,options,defaults,limits,wardrobe,ranges,layers,previous,suit,closet,maxSuits,tryOn,ownsTote}
  if(typeof module==='object')module.exports=api
  else root.BayFaces=api
})(globalThis)
