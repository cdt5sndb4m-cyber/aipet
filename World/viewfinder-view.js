// 取景进度只在弹窗里。图上坐标与缩放无关，放大、找提示和点错都不写指令。
(function(root){
  'use strict'
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
  function mount({state,tick,capture,travel,share,postcard}){
    const E=root.BayWorld,F=E.finder
    let current
    function close(){
      if(!current)return
      const {box}=current
      current=null
      box.close()
      box.remove()
    }
    function refresh(){
      if(!current)return false
      const {s,id,update}=current
      const v=s===state()&&F.card(s,id)
      if(!v){close();return false}
      update(v)
      return true
    }
    function open(id){
      const s=state()
      let v=F.card(s,id)
      if(!v)return false
      close()
      const box=document.createElement('dialog')
      box.id='viewfinder'
      box.setAttribute('aria-labelledby','vfTitle')
      box.innerHTML=`
        <div class="vfHead">
          <svg class="vfLens" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M3 14q0-4 4-4h5l2-4h12l2 4h5q4 0 4 4v15q0 4-4 4H7q-4 0-4-4Z"/>
            <circle cx="20" cy="21" r="8"/><circle cx="31" cy="15" r="1"/>
            <path d="M16 21q0-4 4-4"/>
          </svg>
          <div><small class="vfWhere"></small><h2 id="vfTitle"></h2></div>
          <button type="button" data-vf="close" aria-label="关闭取景" autofocus>×</button>
        </div>
        <div class="vfPane">
          <div class="vfStage" tabindex="0" role="application" aria-describedby="vfKeys vfNote">
            <img draggable="false" alt="">
            <span class="vfMark" hidden aria-hidden="true"></span>
          </div>
          <span id="vfKeys">加减号缩放，方向键移动取景圈，按住 Shift 微调，回车拍照。按 H 看提示。</span>
        </div>
        <div class="vfBody">
          <div class="vfTools">
            <button type="button" data-vf="out" aria-label="缩小">−</button>
            <button type="button" data-vf="reset" aria-label="还原全图">100%</button>
            <button type="button" data-vf="in" aria-label="放大">＋</button>
            <button type="button" data-vf="hint">给个提示</button>
          </div>
          <div class="vfMessage">
            <div class="vfPortrait" aria-hidden="true"></div>
            <div><b class="vfName"></b><p class="vfLine"></p></div>
          </div>
          <p id="vfNote" role="status" aria-live="polite"></p>
          <div class="vfActions">
            <button type="button" data-vf="card" hidden>看明信片</button>
            <button type="button" data-vf="go"></button>
          </div>
        </div>`
      const el=sel=>box.querySelector(sel),button=name=>el('[data-vf="'+name+'"]')
      const stage=el('.vfStage'),image=el('img'),mark=el('.vfMark'),note=el('#vfNote')
      const action=button('go'),hint=button('hint'),points=new Map()
      const session=current={s,id,box,update}
      const live=()=>current===session&&s===state()
      let z=1,left=0,top=0,level=0,gesture,spot,pending=false,loaded=false
      const focus=()=>stage.focus({preventScroll:true})
      const place=(x,y)=>({x:(x+.5)/F.width,y:(y+.5)/F.height})
      const center=()=>({x:(.5-left)/z,y:(.5-top)/z})
      function draw(){
        // 百分比相对于整幅画，横竖屏切换时保持同一取景中心。
        left=clamp(left,1-z,0)
        top=clamp(top,1-z,0)
        image.style.transform='translate('+left*100+'%,'+top*100+'%) scale('+z+')'
        button('out').disabled=z<=1
        button('in').disabled=z>=5
        button('reset').textContent=Math.round(z*100)+'%'
        if(v.found)hint.textContent=z===1?'看细节':'看全图'
        mark.hidden=!spot
        if(spot){
          mark.dataset.kind=spot.kind
          mark.style.left=(left+spot.x*z)*100+'%'
          mark.style.top=(top+spot.y*z)*100+'%'
          if(spot.kind==='guide'){
            mark.style.setProperty('--vf-w',spot.rx*z*200/F.width+'%')
            mark.style.setProperty('--vf-h',spot.ry*z*200/F.height+'%')
          }
        }
      }
      function frame(scale,anchor=center(),u=.5,w=.5){
        z=clamp(scale,1,5)
        left=u-anchor.x*z
        top=w-anchor.y*z
        draw()
      }
      function inspect(scale){
        const p=place(v.x,v.y)
        spot={...p,kind:'kept'}
        frame(scale,p)
      }
      function update(next,force=false){
        const same=v.found===next.found&&v.ready===next.ready&&v.reason===next.reason
        v=next
        if(same&&!force)return
        level=0
        box.dataset.mode=v.found?'kept':v.ready?'seek':'preview'
        el('.vfWhere').textContent=(v.found?'纪念照片':'同款取景')+' · '+v.where
        el('#vfTitle').textContent=v.title
        el('.vfName').textContent=v.name+(v.found?' 的落款':' 的线索')
        el('.vfLine').textContent=v.found?v.signature:v.clue
        stage.setAttribute('aria-label',v.where+'，'+v.title+(v.ready?'。点中线索里的细节拍照。':'，可缩放查看。'))
        action.hidden=!(v.found?share:v.travel&&travel)
        action.textContent=v.found?'发到朋友圈':'带线索去'+v.where
        hint.hidden=!v.found&&!v.ready
        hint.textContent=v.found?'看细节':'给个提示'
        const card=F.edition(s,v.place)
        button('card').hidden=!(v.found&&card.ready&&postcard)
        if(v.found){
          note.textContent=E.stamp(v.at)+' · 已收进相册 · '+(card.ready?'明信片已解锁':'此地 '+card.count+' / '+card.total)
          inspect(1)
        }else{
          note.textContent=v.reason||'点中细节就能拍照。放大后可以拖动。'
          spot=null
          draw()
        }
      }
      function guide(){
        if(!loaded||!live()||pending)return
        if(v.found){inspect(z===1?3:1);return}
        const tip=F.hint(s,id,Math.min(3,level+1))
        if(!tip)return
        level=Math.min(3,level+1)
        hint.textContent=level===1?'放大这一区':level===2?'圈给我看':'再圈一次'
        note.textContent=tip.text
        spot=null
        if(tip.scale){
          const p=place(tip.x,tip.y)
          if(tip.guide)spot={...p,kind:'guide',rx:tip.rx,ry:tip.ry}
          frame(tip.scale,p)
        }else draw()
        focus()
      }
      async function shoot(p){
        if(!live()||pending||!loaded||!v.ready)return
        const x=clamp(Math.floor(p.x*F.width),0,F.width-1),y=clamp(Math.floor(p.y*F.height),0,F.height-1)
        try{
          tick?.()
          if(!live()||!refresh()||!v.ready)return
          F.capture(s,id,x,y) // 先本地试点，只有命中才提交，提交时由内核再验一次。
          pending=true
          const photo=await capture(id,x,y)
          if(!live())return
          if(photo)update({...v,...photo,found:true,ready:false,travel:false},true)
          else refresh()
        }catch(e){
          if(!live()||!refresh()||!v.ready)return
          spot={...p,kind:'miss'}
          note.textContent=e.message
          draw()
        }finally{pending=false}
      }
      async function leave(){
        try{
          tick?.()
          if(!live()||!refresh()||action.hidden||pending)return
          const kept=v.found
          close()
          if(kept)await share(id)
          else await travel(id,v.site)
        }catch(e){
          if(live())note.textContent=e.message
          else if(!current&&s===state()&&open(id))current.box.querySelector('#vfNote').textContent=e.message
        }
      }
      box.addEventListener('click',e=>{
        e.stopPropagation()
        const cmd=e.target.closest('button')?.dataset.vf
        if(cmd==='close')return close()
        if(cmd==='go')return leave()
        if(cmd==='card'&&!button('card').hidden&&live()&&refresh()){
          const place=v.place
          close()
          return postcard(place)
        }
        if(cmd==='hint')return guide()
        if(cmd==='reset')return frame(1)
        if(cmd==='in'||cmd==='out')frame(z*(cmd==='in'?1.5:1/1.5))
      })
      // 双指拖动后，移动端可能吞掉第一次合成 click。只替取景工具栏接管
      // 手指原地轻点，同时取消合成事件，避免一次放大或提示被执行两遍。
      const tools=el('.vfTools')
      let touch
      tools.addEventListener('touchstart',e=>{
        touch=e.touches.length===1?e.touches[0]:null
      },{passive:true})
      tools.addEventListener('touchcancel',()=>{touch=null})
      tools.addEventListener('touchend',e=>{
        const start=touch,end=e.changedTouches[0]
        touch=null
        if(!start||!e.cancelable||e.touches.length||start.identifier!==end.identifier||
          Math.hypot(start.clientX-end.clientX,start.clientY-end.clientY)>7)return
        const btn=e.target.closest('button')
        if(!btn||btn.disabled)return
        e.preventDefault()
        btn.click()
      },{passive:false})
      box.addEventListener('close',()=>{if(current===session)close()})
      box.addEventListener('cancel',e=>{e.preventDefault();close()})
      function point(e){
        const b=stage.getBoundingClientRect()
        return {x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height,u:e.clientX,v:e.clientY}
      }
      const onFilm=({x,y})=>({x:(x-left)/z,y:(y-top)/z})
      const distance=(a,b)=>Math.hypot(a.u-b.u,a.v-b.v)
      const middle=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
      function begin(allowTap){
        const [a,b]=points.values()
        gesture=a&&{a,z,time:performance.now(),anchor:onFilm(b?middle(a,b):a),
          span:b?Math.max(1,distance(a,b)):0,tap:allowTap&&!b&&v.ready}
      }
      stage.addEventListener('pointerdown',e=>{
        if(e.button!==0||!loaded||pending)return
        focus()
        stage.setPointerCapture(e.pointerId)
        points.set(e.pointerId,point(e))
        begin(points.size===1)
      })
      function move(e){
        if(!points.has(e.pointerId))return
        points.set(e.pointerId,point(e))
        const [a,b]=points.values(),g=gesture
        if(!b&&distance(a,g.a)<7&&g.tap)return
        g.tap=false
        const mid=b?middle(a,b):a
        frame(b?g.z*distance(a,b)/g.span:g.z,g.anchor,mid.x,mid.y)
      }
      stage.addEventListener('pointermove',move)
      function end(e){
        if(!points.has(e.pointerId))return
        const up=e.type==='pointerup'
        if(up)move(e)
        const {tap,time}=gesture,p=points.get(e.pointerId)
        points.delete(e.pointerId)
        begin(false) // 双指松开后的单指、取消触摸和拖动均不能变成拍照。
        if(up&&tap&&performance.now()-time<650&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)shoot(onFilm(p))
      }
      for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,end)
      stage.addEventListener('contextmenu',e=>e.preventDefault())
      stage.addEventListener('wheel',e=>{
        e.preventDefault()
        const p=point(e)
        frame(z*Math.exp(-e.deltaY*(e.deltaMode ? 0.1 : 0.002)),onFilm(p),p.x,p.y)
      },{passive:false})
      const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
      box.addEventListener('keydown',e=>{
        if(e.altKey||e.ctrlKey||e.metaKey)return
        const key=e.key
        if(Object.hasOwn(arrows,key)){
          focus()
          const [dx,dy]=arrows[key],u=spot||center(),step=(e.shiftKey?8:42)/z
          const x=clamp(u.x+dx*step/F.width,0,1),y=clamp(u.y+dy*step/F.height,0,1)
          spot={x,y,kind:'cursor'}
          if(left+x*z<.05||left+x*z>.95||top+y*z<.05||top+y*z>.95)frame(z,spot)
          else draw()
          if(v.ready)note.textContent='横向 '+Math.round(x*100)+'% · 纵向 '+Math.round(y*100)+'%　回车拍照'
        }else if(key==='+'||key==='=')frame(z*1.5,spot||center())
        else if(key==='-')frame(z/1.5,spot||center())
        else if(key==='0'||key==='Home')frame(1)
        else if(key==='h'||key==='H')guide()
        else if((key==='Enter'||key===' ')&&e.target===stage){
          if(!e.repeat&&v.ready){
            if(spot&&left+spot.x*z>=0&&left+spot.x*z<=1&&top+spot.y*z>=0&&top+spot.y*z<=1)shoot(spot)
            else{
              spot={...center(),kind:'cursor'}
              note.textContent='方向键移动取景圈，回车拍照。'
              draw()
            }
          }
        }else return
        e.stopPropagation()
        e.preventDefault()
      })
      image.onload=()=>{loaded=true}
      image.onerror=()=>{note.textContent='这张图没有载入，请关闭后重试。'}
      image.src=v.image
      el('.vfPortrait').innerHTML=root.BayFitting.portrait(s,s.roster[id],true)
      update(v,true)
      document.body.append(box)
      box.showModal()
      return true
    }
    return {open,close,refresh}
  }
  root.BayFinderView={mount}
})(globalThis)
