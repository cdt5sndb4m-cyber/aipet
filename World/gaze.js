// Each eye keeps the painted lashes and highlights. A second cut of the
// original iris moves behind its own opening, below hair and spectacles.
(function(root){
  'use strict'
  const P=typeof module==='object'?require('./puppet.js'):root.BayPuppet
  const sheets=[
    [
      [185,462,365,299,194,.066,.071],
      [784,1099,380,278,126,.062,.066],
      [185,449,921,285,223,.068,.069],
      [796,1078,928,303,166,.069,.074]
    ],
    [
      [184,458,364,296,124,.069,.087],
      [784,1082,366,280,84,.069,.079],
      [178,447,910,277,168,.069,.08],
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
  const tint=[226,0,148,197,297,183]
  let ticket=0
  const iris=(tone,side,sheet,eye,source)=>{
    const [opening,x,y,w,h,dx,dy]=rims[sheet][eye][side]
    const id='cornea-'+(++ticket)
    const inside='<defs><linearGradient id="'+id+'" x2="0" y2="1">'+
      '<stop stop-color="#a7838a"/><stop offset=".36" stop-color="#e7d5d5"/>'+
      '<stop offset=".85" stop-color="#fff6f1"/><stop offset="1" stop-color="#f3dcda"/></linearGradient></defs>'+
      '<path d="'+opening+'" fill="url(#'+id+')"/>'
    const cut='M'+(x-w)+' '+y+'a'+w+' '+h+' 0 1 0 '+(2*w)+' 0a'+w+' '+h+' 0 1 0 '+(-2*w)+' 0'
    const layer=P.group('class="player-iris" style="--across:'+dx+'px;--down:'+dy+'px"',P.clip(cut,source))
    // The reflection already belongs to the iris. The shadow belongs to
    // the upper lid, so it stays in place even when the pupil looks down.
    const shade='<defs><linearGradient id="'+id+'-lid" x2="0" y2="1">'+
      '<stop stop-color="#3c1e39" stop-opacity=".36"/><stop offset=".43" stop-color="#73304b" stop-opacity="0"/>'+
      '<stop offset=".88" stop-color="#ffebd5" stop-opacity="0"/><stop offset="1" stop-color="#e6927a" stop-opacity=".13"/></linearGradient></defs>'+
      '<path d="'+opening+'" fill="url(#'+id+'-lid)" stroke="#7136494a" stroke-width="2.9"/>'
    const color=tone?P.group('style="filter:hue-rotate('+tone+'deg)"',layer):layer
    return P.clip(opening,inside+color+shade)
  }
  function pair(f,eye,center,span){
    const sheet=Number(!!f.frame),[lx,rx,y,w,h,sx,sy]=sheets[sheet][eye]
    const scale=f.frame===2?.075:sx
    const source=P.image(sheet?'wear-gaze':'wear-eyes',1254)
    const half=(x,screen,index)=>{
      const left=[5,632,14,631][eye]+(index?eye===1?310:307:0)
      const base=P.clip('M'+left+' '+(y-h/2)+'h'+(w+5)+'v'+h+'h-'+(w+5)+'Z',source)
      const lash=f.skin?P.group('style="filter:brightness('+(1-f.skin*.086)+')"',base):base
      const light=eye===1?'':iris(tint[f.iris],index,sheet,eye,source)
      return P.move('translate('+screen+' '+center+') scale('+scale+' '+sy+') translate(-'+x+' -'+y+')',lash+light)
    }
    return P.group('data-eye-art="'+eye+'"',half(lx,50-span,0)+half(rx,50+span,1))
  }
  function draw(f,center,span,portrait){
    if(portrait)return pair(f,f.eye,center,span)
    const resting=f.eye===1
    const open=pair(f,resting?0:f.eye,center,span)
    const shut=pair(f,1,center,span)
    const seed=f.hair*37+f.eye*11+f.height*7+f.iris+f.gap*41
    const lid=resting?'smile':'shut'
    const style='--pulse:'+(12.1+seed%28/10).toFixed(1)+'s;--stagger:-'+(seed*347%9601)+'ms;--eye-baseline:'+center+'px'
    return P.group('class="player-focus" data-rest="'+(resting?'smile':'open')+'" style="'+style+'"',
      P.group('data-lid="open"'+(resting?' opacity="0"':''),open)+
      P.group('data-lid="'+lid+'"'+(resting?'':' opacity="0"'),shut))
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
  const api={draw,follow}
  if(typeof module==='object')module.exports=api
  else root.BayPlayerEyes=api
})(globalThis)
