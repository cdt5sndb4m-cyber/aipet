// The front uses the existing full-size painting and its expression strips.
// Each other camera has its own silhouette and articulated, planted feet.
// The same gait clock survives a turn, a crop or single-frame inspection.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const P=node?require('./puppet.js'):root.BayPuppet
  const A=node?require('./attention.js'):root.BayAttention
  const guides=node?require('./cast-guides.js'):root.BayCastGuides
  // Cycle (ms), half stride, toe clearance and coat follow-through.
  // The last four entries drive the reply: active sleeve, lift, swings, words.
  const actors={
    gpt:    [1180,64,24,.85, 0,-3.8,1,'别急。下一圈，我陪你。'],
    yuanbao:[878,56,32,1.25, 0,5.5,3,'叮铃！这一声是单独给你的。'],
    wenxin: [1310,43,16,.76, 1,-3,1,'别动。就留这个笑，好吗？'],
    gemini: [928,58,30,1.36, 0,5.5,2,'看到你啦！再往镜头这边一点～'],
    claude: [1250,47,21,.91, 1,-3.5,1,'这里，给你留了一枚书签。'],
    qwen:   [1120,56,25,1.08, 0,-3.3,2,'扇子这边还有风，过来呀。'],
    grok:   [868,69,34,1.13, 1,3.2,1,'哟。还以为你没看见我。'],
    kimi:   [1330,49,18,1.02, 0,3.8,1,'嗯，今天也见到你了。'],
    glm:    [1110,54,23,.86, 0,-3,2,'正好，最后一格归你。'],
    doubao: [836,57,36,1.47, 1,4.7,3,'三、二、一。好，这条过啦！'],
    qianqian:[1220,48,20,.57, 0,1.85,1,'线理好啦。看，给你结的扇穗。'],
    wenwen: [808,63,33,1.38, 0,4.8,2,'你猜潮水到哪儿了？走，去看看！']
  }
  const has=id=>typeof id==='string'&&Object.hasOwn(actors,id)&&Object.hasOwn(guides,id)
  const camera=n=>{
    const k=Math.round(Math.abs(n))
    return k===0||k===4?k:n<0?-k:k
  }
  const round=n=>Math.round(n*10000)/10000
  const band=(top,bottom)=>'M0 '+top+'H512V'+bottom+'H0Z'
  const part=(name,src)=>P.group('data-joint="'+name+'"',src)
  const angle=(a,x,y)=>'rotate('+round(a)+' '+x+' '+y+')'
  const translate=(x,y)=>'translate('+round(x)+' '+round(y)+')'

  // Keep an overlap at the roots of the trailing locks and at the base of
  // the tail. A pair of complementary clips would leave a transparent slit.
  let sequence=0
  function seam(d){
    const id='cast-seam-'+(++sequence)
    const cuts=[[0,6],[0,-6],[6,0],[-6,0]].map(([x,y])=>
      '<path transform="translate('+x+' '+y+')" clip-rule="evenodd" d="M-9 -9H530V785H-9Z'+d+'"/>')
    return {
      definition:'<clipPath id="'+id+'">'+cuts.join('')+'</clipPath>',
      keep:src=>P.group('clip-path="url(#'+id+')"',src)
    }
  }
  // The axe is part of the front drawing. A second crop of its handle
  // closes the small part of the shaft behind the fingers. This lets the
  // same weapon travel with the hand painted in each of the four views.
  function axe(cell){
    const [x,y,tilt]=[[230,427,8],[282,426,-1],[399,394,11],[374,417,17]][cell]
    const src='<image href="grok_idle.png" width="1024" height="1536"/>'
    const blade='M8 186L88 171L161 180L118 112L164 43L227 133Q268 150 292 200Q344 260 323 369Q306 320 260 367L251 391L267 409L257 428L260 444L256 454L260 480L228 480L224 452L218 447L220 430L207 420L216 409L215 400L197 383Q132 372 129 462Q122 516 165 558Q37 532 7 442Z'
    const shaft='M236 531L266 528L293 747L300 750L296 766L303 778L298 789L361 1325L368 1338L364 1345L376 1365L366 1373L354 1485L330 1380L318 1370L328 1350L323 1341L328 1330L266 790L258 782L263 768L255 759L262 750Z'
    const lower=P.move('translate(-7 -61)',P.clip('M236 531L266 528L276 610L244 613Z',src))
    const upper=P.clip(blade+shaft,src)
    const grip=P.clip('M209 473L251 472L273 490L273 519L267 530L224 543L211 507Z',src)
    const prop=lower+upper+grip
    return part('axe',P.move(translate(x,y)+' rotate('+tilt+') scale(.302) translate(-245 -508)',prop))
  }
  // A blink covers the painted iris from above. Keep the light in the
  // eye, its gaze and the edge of the bangs from the original angle.
  function lids(id,{marks,palette:[skin,blush,ink]}){
    const key='cast-lid-'+(++sequence)
    // The painted lower rim is 40–55 units below the lid, not at the
    // bottom of its 100-unit local cell. Reach the cheek tone by that rim.
    const tone='<defs><linearGradient id="'+key+'" gradientUnits="userSpaceOnUse" x1="0" y1="-86" x2="0" y2="49">'+
      '<stop stop-color="'+blush+'"/><stop offset=".32" stop-color="'+skin+'"/>'+
      '<stop offset=".56" stop-color="'+skin+'"/><stop offset="1" stop-color="'+blush+'"/>'+
      '</linearGradient></defs>'
    const paint=d=>'<path fill="url(#'+key+')" d="'+d+'"/>'
    const lash=d=>'<path fill="'+ink+'" d="'+d+'"/>'
    const fold='<path d="M10 -19Q39 -32 86 -17Q41 -27 10 -19Z" fill="'+ink+'" opacity=".18"/>'
    const shut=P.group('class="cast-shut"',paint('M-50 -135H150V100H-50Z')+fold+
      lash('M-20 -9Q26 9 102 -2Q67 18 23 12L6 15L11 9L-18 1L0 -1Z'))
    const lower=P.group('class="cast-lowering"',paint('M-50 -135H150V7Q41 -22 -50 4Z')+
      lash('M-18 -12L5 -8Q64 -23 104 0Q64 -9 16 5L-15 0L2 -3Z'))
    const pieces=marks.map(([x,y,u,v,h,rim])=>{
      // Draw in a local frame running along the natural slant of the
      // eyelid. X changes sign on the far eye, keeping lashes outside.
      const axis='matrix('+[(u-x)/100,(v-y)/100,0,h/100,x,y].join(' ')+')'
      return P.clip(rim,P.move(axis,shut+lower))
    })
    return P.group('data-lids="'+id+'" class="cast-lashes"',tone+pieces.join(''))
  }
  function eyelids(id,eyes){
    if(!eyes)return ''
    if(!eyes.film)return lids(id,eyes)
    // Qwen and Claude have a painted closed smile. Reveal their own
    // open eyes between smiles, keeping the forelock above the lash.
    const row=A.roster.indexOf(id),{width,height,columns,roster}=A
    const atlas='<image href="cast_eyes.png" y="'+(-row*height)+'" width="'+(width*columns)+'" height="'+(height*roster.length)+'"/>'
    const patches=eyes.film.map(([[u,v,w,h],[x,y,dx,dy,rim,bed]],i)=>{
      const window='M'+i*width/2+' 0h'+width/2+'v'+height+'h-'+width/2+'Z'
      const map=translate(x,y)+' scale('+round(dx/w)+' '+round(dy/h)+') '+translate(-u,-v)
      // A tilt stretches the distance from tear duct to temple. A clean
      // skin bed under the film hides the painted smile between corners.
      const clean='<path class="cast-bed" d="'+bed+'" fill="'+(id==='claude'?'#ffdfd3':'#ffdbd0')+'"/>'
      return clean+P.clip(rim,P.move(map,P.clip(window,atlas)))
    })
    // Soften the scaled eye strip to match the painted edge. Limit the
    // filter to the two eyes, never allocate a surface for the full atlas.
    const key='cast-film-'+(++sequence)
    const soft='<defs><filter id="'+key+'" filterUnits="userSpaceOnUse" x="225" y="90" width="136" height="74" '+
      'color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation=".36"/></filter></defs>'
    return soft+P.group('data-lids="'+id+'" style="--eye-cell:'+width+'px" filter="url(#'+key+')"',patches.join(''))
  }
  function side(id,n,expression=null){
    const cell=Math.abs(n)-1,q=guides[id]?.[cell]
    if(!q)return ''
    const {x,top,sole,neck,waist,flutter,held,hem,lining,legs,profile,erase,cutoff=768,sweep}=q
    const crop=id==='glm'&&cell===1?8:0
    // Remove the thin lavender backdrop on this sheet *before* overlapping
    // the parts. Applying it to the composite doubles alpha at each seam.
    const matte=id==='gpt'?'cast-matte-'+(++sequence):''
    const filter=matte?'<filter id="'+matte+'" filterUnits="userSpaceOnUse" x="0" y="0" width="512" height="768" color-interpolation-filters="sRGB">'+
      '<feComponentTransfer><feFuncA type="linear" slope="2.5" intercept="-1.42"/></feComponentTransfer></filter>':''
    const image='<image href="'+id+'_angles.png" x="'+(-(cell%2)*512)+'" y="'+(-Math.floor(cell/2)*768)+'" width="1024" height="1536"'+
      (matte?' filter="url(#'+matte+')"':'')+'/>'
    // Share the same cut-outs between the head, sleeves and lower folds.
    // The hand and the object it grips stay together in a single layer.
    const seams=[flutter?.[2],held?.[3]].filter(Boolean).map(seam)
    const definitions='<defs>'+filter+seams.map(s=>s.definition).join('')+'</defs>'
    const base=seams.reduce((body,s)=>s.keep(body),image)
    const face=expression?expression(image):''
    const head=part('head',P.clip(band(0,neck+5),base+face+eyelids(id,q.eyes)))
    const chest=part('chest',P.clip(band(neck-5,waist+7),base))
    const bottom=()=>P.clip(band(waist-6,cutoff),base)
    const cloth=part('cloth',P.clip(hem,bottom()))
    const ends=flutter?part('trail',P.clip(flutter[2],image)):''
    // The underskirt extends behind the tights. Only expose it where
    // moving a foot uncovers a previously occluded piece of fabric.
    const removed=erase?[erase]:legs.map(l=>l[4])
    // A long ribbon can dip below both knees. Keep those outer folds
    // while clearing the original shoe outline between them.
    const cut=sweep?[...removed,sweep]:removed
    const train=P.clip(hem,P.omit(bottom(),cut),true,.996)
    function pleat(d){
      const [,color,fold]=lining
      const base='<path d="'+d+'" fill="'+color+'"/>'
      if(!fold)return base
      const [left,top,width,height,x,y,w,h]=fold
      const map=translate(x,y)+' scale('+round(w/width)+' '+round(h/height)+') '+translate(-left,-top)
      const patch=P.clip('M'+x+' '+y+'h'+w+'v'+h+'h'+(-w)+'Z',P.move(map,image))
      return base+P.clip(d,patch)
    }
    const liningPatch=lining?P.clip(band(waist,lining[0]),removed.map(pleat).join('')):''
    const back=part('back',train+liningPatch)
    function leg(index){
      const [cx,knee,,ay,mask]=legs[index]
      const cuff=q.cuffs?.[index]
      function slice(name,d){
        // A flounce can cover half the shin in the standing painting.
        // Continue a narrow strip of the visible stocking *under* that
        // flounce, so it stays attached when the leg swings past it.
        if(cuff&&name!=='shoe'){
          const [x,at,width,up]=cuff
          const piece='M'+(x-width/2)+' '+at+'h'+width+'v-'+up+'h-'+width+'Z'
          const patch=translate(0,at)+' scale(1 '+round(-up/9)+') '+translate(0,-at)
          const shin=P.clip(mask,P.clip(band(at-1,768),image))
          return part(name+index,P.clip(d,P.clip(piece,P.move(patch,image))+shin))
        }
        if(name==='shoe'&&index===0&&q.boot){
          // Only the heel of the rear sneaker is visible in this camera.
          const [dx,dy]=q.boot
          return part(name+index,P.clip(d,P.move(translate(dx,dy),P.clip(legs[1][4],image))))
        }
        return part(name+index,P.clip(mask,P.clip(d,image)))
      }
      // Curve each stocking around the kneecap. Flat slices would leave
      // a corner sticking out during the bent part of the swing.
      const radius=id==='yuanbao'?31:24
      const cap=(dir,edge)=>'M0 '+edge+'V'+(knee+dir*2)+'H'+(cx-radius)+
        'Q'+(cx-radius+4)+' '+(knee+dir*15)+' '+cx+' '+(knee+dir*15)+
        'T'+(cx+radius)+' '+(knee+dir*2)+'H512V'+edge+'Z'
      const layers=slice('thigh',cap(1,waist))+slice('shin',cap(-1,ay+6))+slice('shoe',band(ay-5,768))
      return P.group('data-limb="'+index+'"'+(profile&&!index?' class="cast-far"':''),layers)
    }
    // Reuse one leg only in a true profile, where the artist drew the
    // near boot over the far one. Keep a separate knee and ankle on each.
    const near=q.near??1,far=1-near
    const step=leg(far)+leg(near)
    const scale=round(116/(sole-top))
    const prop=id==='grok'?axe(cell):held?part('hand',P.clip(held[3],image)):''
    const layers=definitions+back+step+cloth+chest+ends+head+prop
    return P.move('translate(50 117.8) scale('+scale+') translate('+-x+' '+-sole+')',
      crop?P.clip('M'+crop+' 0H512V768H'+crop+'Z',layers):layers)
  }

  // A sagittal two-link leg. During support the sole moves linearly
  // backwards under the pelvis. With the heel raised it swings through
  // on a smooth arc. Project the bent knee into the selected camera.
  function solve(id,camera,phase,index){
    const {legs,waist,sole,profile,neutral,tilt}=guides[id][camera-1]
    const [kx,ky,ax,ay,,ground=sole]=legs[index]
    const [,stride,clearance]=actors[id]
    const theta=camera*Math.PI/4,h=Math.sin(theta),z=Math.cos(theta)
    const t=(phase+index*.5)%1
    const support=.57,r=Math.max(0,(t-support)/(1-support))
    // At toe-off and heel strike the boot still has the velocity of
    // the planted foot. Blend out of that velocity over the first 18%
    // of the swing, including the same short braking arc at the end.
    const ease=u=>u<.18?u*(1-u/.18)**3:0
    const motion=r?2*r*r*(3-2*r)-1+2*(1-support)/support*(ease(1-r)-ease(r)):1-2*t/support
    const forward=stride*motion,lift=clearance*Math.sin(Math.PI*r)**2
    const shift=3*Math.sin(phase*Math.PI*2)*Math.abs(z)
    // An already raised heel in a painted stride needs its own contact
    // angle. Set the boot down on its sole before lifting it again.
    const roll=tilt?.[index]||0
    const pitch=roll+h*(r?17*Math.sin(Math.PI*2*r)*Math.sin(Math.PI*r):0)
    const hipY=Math.min(ky-35,waist+55)
    const D=ay-hipY,L=ky-hipY,S=ay-ky
    const down=1-Math.cos(phase*Math.PI*4)
    const drop=3+stride*stride/(2*D)-down*3.3
    const dy=drop+Math.max(0,sole-ground)*.3
    const reach=Math.min(D-.05,Math.hypot(forward,D-dy-lift))
    const beta=Math.acos(Math.max(-1,Math.min(1,(L*L+reach*reach-S*S)/(2*L*reach))))
    const alpha=Math.atan2(forward,D-dy-lift)+beta
    const axis=neutral?.[index]??kx
    const hip=[axis+shift,hipY+drop]
    const knee=[axis+shift*.5+Math.sin(alpha)*L*h,hipY+drop+Math.cos(alpha)*L+Math.sin(alpha)*L*z*.11]
    // In the still paintings the forward leg is already a half-step
    // ahead. Centre that first stance before adding the moving stride.
    const mid=(legs[0][2]+legs[1][2])*.5
    const bias=neutral?neutral[index]-ax:((kx-ax)*.53+(mid-ax)*.17)*h
    const ankle=[ax+bias+forward*h+(profile&&!index?4:0),
      ay-lift+forward*z*.11-(profile&&!index?5:0)-Math.max(0,sole-ground)*.3-roll*.78]
    return {hip,knee,ankle,hipY,pitch,drop,shift}
  }
  // Map a segment onto the two solved joint positions. Preserve width
  // when a calf foreshortens towards the camera, including in a back view.
  function align(x,y,u,v,[a,b],[p,q]){
    const l=Math.hypot(u-x,v-y),r=Math.hypot(p-a,q-b)
    const c=(u-x)/l,s=(v-y)/l,dx=p-a,dy=q-b
    const m=dx*c/l+dy*s/r,n=dy*c/l-dx*s/r
    const o=dx*s/l-dy*c/r,k=dy*s/l+dx*c/r
    return 'matrix('+[m,n,o,k,a-m*x-o*y,b-n*x-k*y].map(round).join(' ')+')'
  }
  function frame(id,n,t,lean=0){
    const i=Math.abs(n),q=guides[id][i-1]
    const {x,neck,waist,legs,flutter,held}=q
    const cycle=(t+(n<0 ? .5 : 0))%1
    const swing=Math.cos(2*Math.PI*cycle),lag=Math.sin(2*Math.PI*cycle-.66)
    const ripple=actors[id][3]
    const pose={}
    for(let j=0;j<2;j++){
      const {hip,knee,ankle,hipY,pitch,drop,shift}=solve(id,i,cycle,j)
      const [kx,ky,ax,ay]=legs[j]
      pose['thigh'+j]=align(kx,hipY,kx,ky,hip,knee)
      pose['shin'+j]=align(kx,ky,ax,ay,knee,ankle)
      pose['shoe'+j]=translate(ankle[0]-ax,ankle[1]-ay)+' '+angle(pitch,ax,ay)
      if(!j){
        const root=translate(shift,drop)+' '
        pose.chest=root+angle(swing*.58+lean*.35,x,waist)
        pose.head=root+translate(swing*1.5+lean*2,-drop*.12)+' '+angle(-swing*.55+lean*1.5,x,neck)
        pose.cloth=root+angle(-lag*ripple*.7,x,waist)
        pose.back=root+angle(-lag*ripple*.85,x,waist)
        if(id==='grok')pose.axe=root+angle(-lag*.3,x,waist)
        if(held){
          const [u,v,sway]=held
          pose.hand=pose.chest+' '+translate(0,-Math.cos(4*Math.PI*cycle-.5)*ripple*.68)+' '+
            angle(sway*Math.sin(2*Math.PI*cycle-.24),u,v)
        }
        if(flutter)pose.trail=root+angle(ripple*(lag*.82-swing*.36)-lean*.78,flutter[0],flutter[1])
      }
    }
    return pose
  }

  const clockTag='<g class="cast-clock"></g>'
  const sideTag=(id,view,at='')=>'<g class="cast-side" data-cell="'+Math.abs(view)+
    '" style="'+A.blinkTiming(id)+at+'">'+side(id,view)+'</g>'
  function walk(p,front,phase,n,turns){
    const id=p.id,view=camera(n)
    const [period,,lift,follow]=actors[id]
    const [a,b]=P.plates[id].legs
    const route=turns.length?' data-bends="'+JSON.stringify(turns)+'"':''
    const style=phase+';--cast-period:'+period+'ms;--cast-lift:'+round(lift*.35)+'px'+
      ';--cast-flex:'+round(lift*.24)+'deg;--cast-follow:'+follow+'deg'
    const pose=p.mirror?p.action:'walk'
    const stride=pose==='walk'?' data-stride="'+id+'" data-facing="'+n+'" data-camera="'+view+'"'+route+(view?pending():''):''
    return '<g data-motion="'+pose+'" data-task="'+(p.task||'')+'" style="'+style+'">'+
      '<g'+(p.mirror?' data-mirror-cast="'+id+'"':'')+stride+'>'+
      (stride?clockTag:'')+'<g class="cast-front"'+(a[2]>b[2]?' data-swapped=""':'')+'>'+front+'</g>'+
      (stride?sideTag(id,view):'')+'</g></g>'
  }
  // In the mirror only, keep the original painting, its mask IDs and
  // its eyelid clock. A side layer exists only during an actual walk.
  function setPose(el,task){
    if(task==='approach'){
      const id=el.dataset.mirrorCast
      el.dataset.stride=id
      el.dataset.facing='0'
      el.dataset.camera='0'
      el.insertAdjacentHTML('afterbegin',clockTag)
      const time=Math.round(root.document.timeline?.currentTime||0)
      el.insertAdjacentHTML('beforeend',sideTag(id,0,';--eye-time:-'+time+'ms'))
    }else if(el.dataset.stride){
      walkers.delete(el)
      el.querySelector('.cast-clock').remove()
      el.querySelector('.cast-side').remove()
      delete el.dataset.stride
      delete el.dataset.facing
      delete el.dataset.camera
      delete el.dataset.noAngles
    }
    el.parentNode.dataset.motion=task==='wait'?'idle':task==='chat'?'talk':'walk'
    el.parentNode.dataset.task=task
  }

  // One clock per walker. No document scans and no running timer between
  // walks. Reading the CSS clock lets the offline studio pause all moving
  // parts together and pick an arbitrary frame without advancing the town.
  const walkers=new Map()
  let raf=0
  function tick(){
    raf=0
    for(const [el,w] of walkers){
      if(!el.isConnected||w.clock.playState==='idle'||!w.route&&el.dataset.camera==='0'){
        walkers.delete(el)
        continue
      }
      if(w.route){
        const progress=w.route.effect.getComputedTiming().progress
        if(progress!=null){
          // Keep the cursor near the last corner. The studio may seek
          // backwards and some WebViews have no Array.findLast.
          while(w.cursor&&w.turns[w.cursor][0]>progress)w.cursor--
          while(w.turns[w.cursor+1]?.[0]<=progress)w.cursor++
          const [,n,focus]=w.turns[w.cursor]
          if(+el.dataset.facing!==n)setCamera(el,n,focus)
        }
      }
      paint(el,w)
    }
    if(walkers.size)raf=root.requestAnimationFrame(tick)
  }
  function paint(el,w){
    const id=el.dataset.stride,n=+el.dataset.camera
    if(!n)return
    const time=(w.clock.currentTime??0)-w.delay
    // Sample the real clock, including fractions between the studio's
    // 24 inspection stops. A pause still keeps every joint motionless.
    if(w.time===time&&w.n===n&&w.facing===el.dataset.facing)return
    w.time=time
    w.facing=el.dataset.facing
    if(w.n!==n){
      w.n=n
      w.parts=Array.from(el.querySelectorAll('[data-joint]'))
    }
    const lead=(Math.abs(+w.facing)-Math.abs(n))*3
    const at=frame(id,n,(time%w.period+w.period)%w.period/w.period,lead)
    for(const node of w.parts)node.setAttribute('transform',at[node.dataset.joint])
  }
  function attach(el){
    if(walkers.has(el)||el.dataset.camera==='0'&&!el.dataset.bends)return
    const clock=el.querySelector('.cast-clock')?.getAnimations?.()[0]
    if(!clock)return
    const {delay,duration}=clock.effect.getTiming()
    const turns=el.dataset.bends?JSON.parse(el.dataset.bends):[]
    const route=turns.length&&el.closest('.crossing')?.getAnimations().find(a=>a.animationName?.startsWith('bay-route-'))
    const w={clock,delay,period:duration,route,turns,cursor:0}
    walkers.set(el,w)
    paint(el,w)
    if(!raf)raf=root.requestAnimationFrame(tick)
  }
  if(!node){
    root.document?.addEventListener('animationstart',e=>{
      if(e.animationName==='cast-cycle')attach(e.target.parentNode)
    })
    // A broken or unavailable directional atlas should leave a complete
    // figure and the existing forward walk. Avoid swapping to empty clips.
    root.document?.addEventListener('error',e=>{
      if(e.target.localName!=='image')return
      const el=e.target.closest('.cast-side')?.parentNode
      if(el)el.dataset.noAngles=''
    },true)
  }
  // A street walker or outing may start already facing sideways. The
  // client inserts markup synchronously. Resolve the new group by its own
  // id, without observing or scanning the rest of the town.
  // A minute tick can replace the room while the same sheet is already
  // on screen. Do not blank it during the new decode promise. Keep only
  // the last successful node id per actor, never images or detached rooms.
  const shown=new Map()
  function pending(actor,fallback){
    if(node)return ''
    const key='cast-view-'+(++sequence)
    const last=shown.get(actor)
    const state=last&&root.document.getElementById(last)?'warm':'loading'
    queueMicrotask(()=>reveal(root.document.getElementById(key),actor,fallback))
    return ' id="'+key+'" data-no-angles="'+state+'"'
  }
  // Eyes and lining can paint before the heavier side sheet. Keep the
  // moving front until the sheet behind the cut-outs has actually decoded.
  // A later camera may already have replaced the image by then.
  function reveal(el,actor,fallback){
    const state=el?.dataset.noAngles
    if(state!=='loading'&&state!=='warm')return
    const image=el.querySelector('image[href$="_angles.png"]')
    if(!image)return
    const done=ok=>{
      if(!el.isConnected||el.dataset.noAngles!==state||!el.contains(image))return
      if(ok){
        delete el.dataset.noAngles
        if(actor)shown.set(actor,el.id)
      }else{
        el.dataset.noAngles=''
        if(fallback)el.innerHTML=fallback()
      }
    }
    if(image.decode)image.decode().then(()=>done(true),()=>done(false))
    else{
      const sheet=new root.Image()
      sheet.onload=()=>done(true)
      sheet.onerror=()=>done(false)
      sheet.src=image.getAttribute('href')
    }
  }
  function setCamera(el,n,focus){
    const view=camera(n),layer=el.querySelector('.cast-side')
    // Start loading on the anticipatory glance, while the front is
    // still meant to show. Both directions share one sheet.
    const cell=Math.abs(view)||(!+layer.dataset.cell&&focus!=null?1:0)
    if(cell&&+layer.dataset.cell!==cell){
      if(!+layer.dataset.cell)el.dataset.noAngles='loading'
      layer.innerHTML=side(el.dataset.stride,cell)
      layer.dataset.cell=cell
      reveal(el)
    }
    if(+el.dataset.camera!==view)el.dataset.camera=view
    if(+el.dataset.facing!==n)el.dataset.facing=n
    const eye=el.querySelector('.cast-front .eye-film')
    if(!eye)return
    if(focus===null)eye.style.removeProperty('--cast-focus')
    else eye.style.setProperty('--cast-focus',focus)
  }
  function face(el,n,focus){
    setCamera(el,n,focus)
    attach(el)
    const w=walkers.get(el)
    if(w)paint(el,w)
  }

  // Keep both hand-held objects and the mouth from the actual painting.
  // A sleeve starts moving from the shoulder before the cuff follows.
  function response(group,id){
    const [, , , ,side,lift,swings,line]=actors[id]
    const bone=name=>group.querySelector('[data-bone="'+name+'"]')
    const arm=group.querySelectorAll('[data-bone="shoulder"]')[side]
    const cuff=arm.querySelector('[data-bone="elbow"]')
    const chest=bone('spine'),head=bone('neck'),hem=bone('skirt')
    const eyes=group.querySelector('.eye-film'),lips=group.querySelector('.lip-film')
    const rotate=(part,a,y=0)=>{part.style.transform='translateY('+round(y)+'px) rotate('+round(a)+'deg)'}
    const smooth=x=>x<0?0:x>=1?1:x*x*(3-2*x)
    const pulse=(ms,start,length)=>Math.sin(Math.PI*smooth((ms-start)/length))
    const letters=Array.from(line)
    return ms=>{
      // The elder sister straightens a knot before showing it. Her
      // younger sister is already pointing out towards the harbour.
      const knot=id==='qianqian',tide=id==='wenwen'
      const reach=smooth((ms-(knot?435:tide?20:160))/(tide?345:630))-smooth((ms-2010)/690)
      const bow=pulse(ms,30,knot?920:tide?710:1100)
      const flutter=knot?0:Math.sin(2*Math.PI*swings*smooth((ms-410)/1730))
      rotate(chest,(side?-1:1)*bow*1.05,bow*.68)
      rotate(head,(side?1:-1)*(bow*2.4-reach*1.72),bow*2.72-.58*reach)
      rotate(arm,lift*(reach*.8+flutter*.29))
      rotate(cuff,knot?-reach*1.4:lift*(reach*.44+flutter*.35))
      rotate(hem,-lift*.17*pulse(ms,195,1640))
      const front=id==='qwen'||id==='claude'?10:0
      const first=knot?345:tide?110:210
      const laugh=id==='claude'?1640:id==='qwen'?1030:1110
      const until=laugh+(id==='claude'?350:tide?530:435)
      const look=ms<first?side?2:1:ms<first+41?6:ms<first+112?7:ms<first+165?8:
        ms<laugh?front:ms<laugh+43?6:ms<until?9:ms<until+59?8:front
      eyes.style.setProperty('--frame',look)
      const index=Math.floor((ms-375)/144)
      const vowel=!letters[index]||/[，。！？～、！]/.test(letters[index])?0:index%3===1?2:1
      lips.style.setProperty('--vowel',vowel)
    }
  }
  function greet(el,greetings,reduced){
    const {stride,original,rig}=el.dataset
    const id=stride||original||rig
    if(stride?Number(el.dataset.facing)!==0:!original&&!el.querySelector('[data-motion="idle"] [data-painting="'+id+'"]:not([data-lower-original])'))return
    const clock=stride?el.querySelector('.cast-clock')?.getAnimations?.()[0]:null
    if(stride&&!clock)return
    const body=root.document.createElementNS('http://www.w3.org/2000/svg','g')
    body.setAttribute('data-greet',id)
    if(original)body.setAttribute('transform','translate(150 0) scale('+(1/.393)+') translate(-50 -1)')
    body.innerHTML=P.bind(id,'')
    const pose=response(body,id)
    let request,start
    const stop=()=>{
      root.cancelAnimationFrame(request)
      body.remove()
      el.removeAttribute('data-waving')
      greetings.delete(el)
    }
    const step=()=>{
      if(!body.isConnected||reduced?.matches)return stop()
      const now=clock?clock.currentTime:root.performance.now()
      if(now==null)return stop()
      if(start===undefined){
        // Enter on a footfall. Pausing in the studio stops the reply too.
        const half=actors[id][0]/2,delay=clock?.effect.getTiming().delay??0
        start=clock?delay+Math.ceil((now-delay)/half)*half:now
      }
      const elapsed=now-start
      if(elapsed>=2900)return stop()
      if(elapsed>=0){
        pose(elapsed)
        if(!el.hasAttribute('data-waving')){
          el.setAttribute('data-waving','')
          body.style.visibility='visible'
        }
      }
      request=root.requestAnimationFrame(step)
    }
    greetings.set(el,stop)
    body.style.visibility='hidden'
    el.append(body)
    step()
    return actors[id][7]
  }
  const api={has,walk,setPose,face,greet,frame,solve,camera,side,pending}
  if(node)module.exports=api
  else root.BayCastWalk=api
})(globalThis)
