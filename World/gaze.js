// 眼睑和睫毛沿用原画，眼眶内的瞳孔、虹膜和反光一起移动。
(function(root){
  'use strict'
  const P=typeof module==='object'?require('./puppet.js'):root.BayPuppet
  const sheets=[
    [
      [185,462,365,299,194,.074,.076],
      [784,1099,380,278,126,.062,.066],
      [185,449,915,285,223,.076,.062],
      [796,1078,928,303,166,.069,.074]
    ],
    [
      [184,458,364,296,124,.076,.091],
      [784,1082,366,280,84,.069,.079],
      [178,447,906,277,168,.077,.069],
      [788,1076,917,297,122,.069,.091]
    ]
  ]
  // Mouth and brow height never enter these contours. Each slot gives
  // the inner lash line, iris centre and radii, then the excursion limits.
  const rims=[
    [
      [
        ['M91 362C118 327 165 314 214 329Q253 342 276 389Q264 409 183 409C128 416 105 401 91 362Z',185,358,56.5,53,16,10],
        ['M367 387Q398 316 466 323Q529 318 555 362C533 400 521 414 464 410Q386 406 367 387Z',461,358,56,54,16,10]
      ],
      null,
      [
        ['M94 923C96 888 133 854 184 856C248 854 270 893 265 940Q257 985 182 986C124 986 102 963 94 923Z',185,922,64,65,16,11],
        ['M374 940C365 883 404 856 451 856C511 856 540 900 539 925Q531 983 456 986Q387 987 374 940Z',451,922,64,65,16,11]
      ],
      [
        ['M699 921C765 875 852 901 892 954Q880 961 794 967C748 972 726 965 699 921Z',795,920,55,50,16,7],
        ['M977 954C1008 902 1081 878 1176 921Q1144 973 1089 967Q997 960 977 954Z',1077,920,55,50,16,7]
      ]
    ],
    [
      [
        ['M82 354C148 333 237 338 283 393Q274 403 169 403Q104 403 82 354Z',184,357,44,44,14,7],
        ['M360 394Q435 317 555 354Q530 402 481 402Q389 403 360 394Z',460,357,44,44,14,7]
      ],
      null,
      [
        ['M92 909C119 854 237 853 256 921C257 958 223 970 179 970C119 970 100 946 92 909Z',180,916,48,48,14,9],
        ['M371 922C404 855 500 853 537 909C520 955 502 970 452 970Q367 968 371 922Z',449,916,48,48,14,9]
      ],
      [
        ['M687 900Q823 884 882 945Q833 955 777 954C737 954 720 945 687 900Z',787,912,43,42,14,6],
        ['M972 945Q1020 891 1168 900C1130 954 1110 959 1073 955Q1036 955 972 945Z',1076,912,43,42,14,6]
      ]
    ]
  ]
  // 旧版六个瞳色的顺序和色卡保持一致。上半部在睫毛阴影里，下缘映出天光。
  const tones=[
    ['#2e213d','#6f45a0','#b28aeb','#f6d8ff'],
    ['#401f2d','#a74234','#f8a353','#fff1a5'],
    ['#1a2c43','#245775','#55c2c3','#ccffd7'],
    ['#252141','#3c448c','#7fb7ef','#e4faff'],
    ['#391f39','#863649','#ed796c','#ffd391'],
    ['#202248','#3846aa','#8691fa','#9eeeff']
  ]
  let ticket=0
  const iris=(tone,side,sheet,eye,anchor)=>{
    const [opening,x,y,w,h,dx,dy]=rims[sheet][eye][side]
    const [ink,mid,base,sky]=tones[tone]
    const id='cornea-'+(++ticket)
    const gradient=(suffix,stops)=>'<linearGradient id="'+id+suffix+'" x2="0" y2="1">'+
      stops.map(([at,c])=>'<stop offset="'+at+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
    const defs='<defs>'+gradient('',[[0,'#a57585'],[.43,'#f6e4e2'],[.8,'#fff9f2'],[1,'#ffddd4']])+
      gradient('-iris',[[0,ink],[.31,ink],[.58,mid],[.81,base],[.94,sky],[1,mid]])+
      gradient('-lid',[[0,'#331830a6'],[.35,'#7430540d'],[.84,'#fff5d900'],[1,'#ec877342']])+'</defs>'
    const sclera='<path d="'+opening+'" fill="url(#'+id+')"/>'
    // 保持上睑压住虹膜。两眼的高光来自同一个方向，不随左右眼镜像。
    const radius=sheet?(eye===2?1.2:1.28):1.04
    const narrow=eye===3||sheet&&eye===0
    // 深色外圈留在下睑以内。把受光面分成几笔冷暖色，不让圆形高光盖住瞳孔。
    const pupil=P.move('translate('+(x+(side?-5:5))+' '+(y+(eye===2?2:-1))+') scale('+(w*radius/50)+' '+(h*(eye===2?1.12:1.04)/50)+')',
      '<circle r="50" fill="url(#'+id+'-iris)" stroke="'+ink+'" stroke-opacity=".78" stroke-width="3.8"/>'+
      '<path d="M-47 5Q-37 22 -21 22L-26 14Q-3 38 25 15L20 24Q36 22 46 0C42 26 29 36 4 39Q-35 36 -47 5" fill="'+base+'" opacity=".52"/>'+
      '<path d="M-43 12L-32 17L-40 5L-21 19L-29 2L-11 14L9 10L21 19L40 3L34 14L42 12Q38 31 19 35L21 28L8 33L4 26L-8 34L-14 25L-21 31Z" fill="'+mid+'" opacity=".53"/>'+
      '<ellipse cy="-5" rx="17.5" ry="24" fill="'+ink+'"/>'+
      '<path d="M-39 25L-22 32L-25 24L-12 32L-5 26L3 34L13 26L11 33L24 27L20 35L34 28Q9 53 -17 42Z" fill="'+sky+'" opacity=".61"/>'+
      '<path d="M-38 -17Q-26 -38 -5 -24L-16 -15L-13 -7Q-27 -4 -38 -17M16 -12Q26 -22 44 -10L31 1L18 -1" fill="'+base+'" opacity=".37"/>'+
      '<path d="M-36 1l11 8-9 -1m2 13 10 4-6 1M-9 37l5 -8 5 11m21 -18 16 -12 -8 12" fill="'+sky+'" opacity=".64"/>'+
      '<ellipse cx="-21" cy="'+(narrow?0:-10)+'" rx="7.8" ry="7.1" fill="#fffefa"/>'+
      '<circle cx="-32" cy="9" r="3" fill="#ffefdb"/><circle cx="27" cy="21" r="4.6" fill="'+sky+'"/>'+
      '<path d="M27 -9L29 -4L36 -2L29 0L27 6L25 0L20 -2L25 -4Z" fill="#fff5d8" opacity=".85"/>')
    const layer=P.group('class="player-iris" style="--across:'+dx+'px;--down:'+dy+'px"',pupil)
    // 睑缘随 --opening 压低，眼球在裁剪框内保持原高。锚点按眼睑的平移量逆推到图集坐标。
    const fixed=P.group('style="transform-origin:0 '+anchor+'px;transform:scaleY(calc(1 / var(--opening,1)))"',layer)
    const shade='<path d="'+opening+'" fill="url(#'+id+'-lid)" stroke="#69304966" stroke-width="3"/>'
    return defs+P.clip(opening,sclera+fixed+shade)
  }
  // 顺原画上睑描深外眼角。坐标以各张画稿的虹膜中心为原点，跟随眼皮闭合。
  const tips=[
    ['M-97 4Q-68 -48 -5 -37Q-68 -36 -89 13Z',null,
      'M-96 1Q-74 -72 -8 -68Q-70 -63 -90 8Z','M-105 -4Q-57 -41 -3 -23Q-65 -32 -94 5Z'],
    ['M-135 -25C-92 -21 14 -59 84 22Q14 -39 -104 0Z',null,
      'M-120 -10C-80 -6 -95 -62 -17 -64Q44 -66 71 -17C27 -65 -53 -62 -88 0Z',
      'M-138 -31Q-4 -39 81 19Q5 -21 -103 -10Z']
  ]
  function lid(sheet,eye,side){
    if(eye===1)return ''
    const [,x,y]=rims[sheet][eye][side]
    return P.move('translate('+x+' '+y+') scale('+(side?-1:1)+' 1)',
      '<path d="'+tips[sheet][eye]+'" fill="#321831" opacity=".82"/>')
  }
  function pair(f,eye,center,span){
    const sheet=Number(!!f.frame),[lx,rx,y,w,h,sx,sy]=sheets[sheet][eye]
    const scale=f.frame===2?.081:sx
    const height=sy*(eye===2?(f.frame===1?.85:.91):eye===1?1:.95)
    const source=P.image(sheet?'wear-gaze':'wear-eyes',1254)
    const half=(x,screen,index)=>{
      const left=[5,632,14,631][eye]+(index?eye===1?310:307:0)
      const base=P.clip('M'+left+' '+(y-h/2)+'h'+(w+5)+'v'+h+'h-'+(w+5)+'Z',source)
      const light=eye===1?'':iris(f.iris,index,sheet,eye,y+3.4/height)
      return P.move('translate('+screen+' '+center+') scale('+scale+' '+height+') translate(-'+x+' -'+y+')',base+light+lid(sheet,eye,index))
    }
    return P.group('data-eye-art="'+eye+'"',half(lx,50-span,0)+half(rx,50+span,1))
  }
  // 第 7 帧落在下睑。保留原画上弯的笑眼给表情和自选的笑眼。
  function closed(f,center,span){
    const lash='<path d="M-8.8 0Q-1 3.3 7.4 .5Q-.9 5.6 -8.8 0" fill="#492637"/>'+
      '<path d="M-6.5 1.4Q-.4 4 6.1 1.4" stroke="#915863" fill="none" stroke-width=".31"/>'+
      (f.frame?'':'<path d="M-6 1.5Q-8.4 2.5 -9.4 1.3Q-7.9 1.9 -7 1" fill="#512d38"/>')
    const shut=P.move('translate('+(50-span)+' '+center+')',lash)+P.move('translate('+(50+span)+' '+center+') scale(-1 1)',lash)
    return P.group('style="--shut:calc(clamp(0,8 - var(--frame,-1),var(--frame,-1) - 6) * var(--engaged,1))"',
      P.group('style="opacity:var(--shut)"',shut)+
      P.group('style="opacity:calc(1 - var(--shut))"',pair(f,1,center,span)))
  }
  function draw(f,center,span,portrait){
    if(portrait)return pair(f,f.eye,center,span)
    const resting=f.eye===1
    const open=pair(f,resting?0:f.eye,center,span)
    const shut=closed(f,center,span)
    const seed=f.hair*37+f.eye*11+f.height*7+f.iris+f.gap*41
    const lid=resting?'smile':'shut'
    const style='--pulse:'+(12.1+seed%28/10).toFixed(1)+'s;--stagger:-'+(seed*347%9601)+'ms;--eye-baseline:'+center+'px'
    const lids=P.group('data-lid="open"'+(resting?' opacity="0"':''),open)+
      P.group('data-lid="'+lid+'"'+(resting?'':' opacity="0"'),shut)
    // 自选笑眼静止时已经闭合。只有看向人、物或跟随手指时才需要自然眨眼，
    // 否则半闭帧反而会闪出一线虹膜。保留父层的动画相位，转移视线时直接接上。
    const hold=resting?';--front:0;--engaged:clamp(0,var(--expression,var(--intent-frame,var(--look,0))),1);--closure:var(--eye-closed,1)':''
    return P.group('class="player-focus" data-rest="'+(resting?'smile':'open')+'" style="'+style+hold+'"',
      resting?P.group('style="--eye-closed:max(1 - var(--engaged),var(--closure))"',lids):lids)
  }
  // Coordinates belong to the eyes, including a mirrored seat, the
  // current neck pose, and any letterboxing around a zoomed portrait.
  function follow(stage,face,controls){
    const dialog=stage.closest('dialog')
    const button=document.createElement('button')
    button.textContent='跟着看'
    button.type='button'
    button.setAttribute('aria-pressed','false')
    button.setAttribute('aria-label','视线跟随手指、鼠标或方向键')
    controls.append(button)
    const hint=document.createElement('span')
    hint.className='gazeHint'
    hint.textContent='在画面里轻点、滑动，或按方向键'
    dialog.append(hint)
    const reduce=root.matchMedia('(prefers-reduced-motion:reduce)')
    const line=Number.parseFloat(face.style.getPropertyValue('--eye-baseline'))
    let release
    function reset(){
      clearTimeout(release)
      face.style.removeProperty('--intent-frame')
      face.style.removeProperty('--aim-x')
      face.style.removeProperty('--aim-y')
    }
    function enable(on){
      const active=on&&!reduce.matches
      dialog.classList.toggle('looking',active)
      button.setAttribute('aria-pressed',String(active))
      reset()
    }
    const frozen=()=>dialog.classList.contains('paused')
    const tracking=()=>!frozen()&&!reduce.matches&&dialog.classList.contains('looking')
    function glance(x,y){
      if(!Number.isFinite(x)||!Number.isFinite(y))return
      face.style.setProperty('--intent-frame','10')
      face.style.setProperty('--aim-x',Math.max(-1,Math.min(1,x)).toFixed(3))
      face.style.setProperty('--aim-y',Math.max(-.55,Math.min(1,y)).toFixed(3))
      clearTimeout(release)
      release=setTimeout(()=>{if(!frozen())reset()},1550)
    }
    function point(e){
      if(!tracking()||e.isPrimary===false||e.target.closest('button,.actionViewer'))return
      const ctm=face.getScreenCTM()
      if(!ctm)return
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(ctm.inverse())
      glance((p.x-50)/39,(p.y-line)/43)
    }
    button.onclick=()=>{
      if(frozen())return
      enable(!tracking())
      if(tracking())glance(0,0)
    }
    dialog.addEventListener('pointerdown',point)
    dialog.addEventListener('pointermove',point)
    dialog.addEventListener('pointercancel',()=>{if(tracking())reset()})
    dialog.addEventListener('pointerleave',e=>{if(tracking()&&e.pointerType==='mouse')reset()})
    const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-.55],ArrowDown:[0,1]}
    dialog.addEventListener('keydown',e=>{
      if(!tracking()||!Object.hasOwn(arrows,e.key))return
      e.preventDefault()
      glance(...arrows[e.key])
    })
    const quiet=()=>{if(reduce.matches)enable(false)}
    reduce.addEventListener('change',quiet)
    dialog.addEventListener('close',()=>{
      clearTimeout(release)
      reduce.removeEventListener('change',quiet)
    },{once:true})
    return {reset,pause(stopped){
      button.disabled=stopped
      if(stopped)clearTimeout(release)
      else reset()
    }}
  }
  const api={draw,follow,palette:tones.map(t=>t[1])}
  if(typeof module==='object')module.exports=api
  else root.BayPlayerEyes=api
})(globalThis)
