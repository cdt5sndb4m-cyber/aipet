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
  const iris=(tone,side,sheet,eye,anchor,unskew)=>{
    const [opening,x,y,w,h,dx,dy]=rims[sheet][eye][side]
    const [ink,mid,base,sky]=tones[tone]
    const id='cornea-'+(++ticket)
    const gradient=(suffix,stops)=>'<linearGradient id="'+id+suffix+'" x2="0" y2="1">'+
      stops.map(([at,c])=>'<stop offset="'+at+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
    const defs='<defs>'+gradient('',[[0,'#8a6075'],[.42,'#f8e4e6'],[.81,'#fffaf5'],[1,'#ffd5cd']])+
      '<radialGradient id="'+id+'-iris" cx=".42" cy=".91" r=".76">'+
      '<stop stop-color="'+sky+'"/><stop offset=".23" stop-color="'+base+'"/>'+
      '<stop offset=".6" stop-color="'+mid+'"/><stop offset="1" stop-color="'+ink+'"/></radialGradient>'+
      gradient('-lid',[[0,'#231528bf'],[.41,'#74305408'],[.8,'#fff5d900'],[1,'#ef807647']])+'</defs>'
    const sclera='<path d="'+opening+'" fill="url(#'+id+')"/>'
    // 保持上睑压住虹膜。两眼的高光来自同一个方向，不随左右眼镜像。
    const radius=sheet?(eye===2?1.23:1.3):1.07
    const narrow=eye===3||sheet&&eye===0
    // 上部的瞳孔融进睑影，下面用透光弧和暖反光留出层次。窄眼的主光点略低。
    const pupil=P.move('translate('+(x+(side?-6:6))+' '+(y+(eye===2?0:-1))+') scale('+(w*radius/50)+' '+(h*(eye===2?1.15:1.07)/50)+')',
      '<circle r="50" fill="url(#'+id+'-iris)" stroke="'+ink+'" stroke-opacity=".88" stroke-width="3.6"/>'+
      '<path d="M-49 -4Q-13 34 46 -14Q30 28 7 25C-24 22 -36 31 -49 -4" fill="'+mid+'" opacity=".64"/>'+
      '<path d="M-42 11C-29 21 -25 26 -6 27Q-19 29 -24 32Q-39 26 -42 11M15 27Q36 16 44 -2Q41 17 30 26Q28 23 15 27" fill="'+base+'" opacity=".74"/>'+
      '<path d="M-21 -17C-21 -40 20 -44 20 -13C21 7 14 18 1 18C-13 18 -22 7 -21 -17" fill="'+ink+'"/>'+
      '<path d="M-43 -14Q-29 -36 -2 -28Q-13 -23 -15 -11Q-32 -6 -43 -14M17 -12Q34 -22 45 -11Q36 -1 23 -3" fill="'+base+'" opacity=".32"/>'+
      '<path d="M-33 30Q-18 37 -8 33L-4 35Q6 36 12 31L11 36Q29 28 33 22C26 38 -6 53 -33 30" fill="'+sky+'" opacity=".57"/>'+
      '<path d="M-31 23l8 3-2 3M-19 38l-3 -7 7 8M-5 25l4 -2 1 6M19 34l4 -7 2 2M30 -2l6 -3-2 6" fill="'+sky+'" opacity=".72"/>'+
      '<path d="M-42 4q6 2 10 9q-7 -3 -10 -9M-25 23l6 3-1 2M18 15l5 -8-2 9M37 8l6 -10-2 10" fill="'+sky+'" opacity=".7"/>'+
      '<ellipse cx="-23" cy="'+(narrow?0:-11)+'" rx="9.3" ry="7.8" fill="#fffdfa"/>'+
      '<circle cx="-34" cy="6" r="2.6" fill="#fff4ec"/><circle cx="28" cy="17" r="4.8" fill="#fff2d0"/>'+
      '<path d="M21 -11Q33 -15 38 -7Q27 -1 21 -11M-10 -4l5 -3 -2 5" fill="#ffdace" opacity=".69"/>')
    const layer=P.group('class="player-iris" style="--across:'+dx+'px;--down:'+dy+'px"',pupil)
    // 睑缘随 --opening 压低，眼球在裁剪框内保持原高。锚点按眼睑的平移量逆推到图集坐标。
    const fixed=P.group('style="transform-origin:0 '+anchor+'px;transform:scaleY(calc(1 / var(--opening,1)))"',layer)
    const shade='<path d="'+opening+'" fill="url(#'+id+'-lid)" stroke="#69304966" stroke-width="3"/>'
    return defs+P.clip(opening,sclera+P.move(unskew,fixed)+shade)
  }
  // 顺原画上睑描深外眼角。坐标以各张画稿的虹膜中心为原点，跟随眼皮闭合。
  const tips=[
    ['M-97 4Q-68 -48 -5 -37Q-68 -36 -89 13Z',null,
      'M-96 1Q-74 -72 -8 -68Q-70 -63 -90 8Z','M-105 -4Q-57 -41 -3 -23Q-65 -32 -94 5Z'],
    ['M-135 -25C-92 -21 14 -59 84 22Q14 -39 -104 0Z',null,
      'M-125 -21C-88 2 -99 -58 -17 -64Q45 -67 76 -11C44 -52 -33 -61 -81 -4Q-105 1 -125 -21M-85 -25Q-102 -29 -109 -45Q-94 -33 -77 -33Z',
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
    // 硬朗的睑缘平直、外眼角略提。笑眼仍用原稿的弧线，单独校正开合高度。
    const hard=f.frame===1
    const height=sy*(eye===1?1:hard?(eye===2?.77:.84):eye===2?(sheet?.96:.89):.95)
    const source=P.image(sheet?'wear-gaze':'wear-eyes',1254)
    const half=(x,screen,index)=>{
      const left=[5,632,14,631][eye]+(index?eye===1?310:307:0)
      const base=P.clip('M'+left+' '+(y-h/2)+'h'+(w+5)+'v'+h+'h-'+(w+5)+'Z',source)
      // 只提眼尾。眼球在裁剪内抵消倾角，半眨眼和左右看时仍在原来的水平线上。
      const angle=eye===1?0:(index?-1:1)*(hard?4:sheet?1.6:-1)
      const undo='translate('+x+' 0) skewY('+(-angle)+') translate(-'+x+' 0)'
      const light=eye===1?'':iris(f.iris,index,sheet,eye,y+3.4/height,undo)
      return P.move('translate('+screen+' '+center+') scale('+scale+' '+height+') skewY('+angle+') translate(-'+x+' -'+y+')',base+light+lid(sheet,eye,index))
    }
    return P.group('data-eye-art="'+eye+'"',half(lx,50-span,0)+half(rx,50+span,1))
  }
  // 第 7 帧落在下睑。保留原画上弯的笑眼给表情和自选的笑眼。
  function closed(f,center,span){
    const lash='<path d="M-8.8 0Q-2 3.1 7.4 .5Q-.9 5.6 -8.8 0" fill="#492637"/>'+
      '<path d="M-6.5 1.4Q-.4 4 6.1 1.4" stroke="#915863" fill="none" stroke-width=".31"/>'+
      '<path d="M-6.4 -.26Q-.6 1.67 5 -.16Q1.04 1.08 -6.4 -.26" fill="#ad646445"/>'+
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
