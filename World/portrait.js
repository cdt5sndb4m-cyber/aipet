// 特邀角色使用专属原画。玩家和店员在衣橱、名片与场景里共用 BayFaces。
(function(root){
  'use strict'
  function source(companion){
    if(!root.BayIdentity.valid(companion)||companion.model==='custom')throw Error('专属形象无效')
    return companion.model+'_idle.png'
  }
  function draw(companion,bust=false){
    const src=source(companion)
    const box=root.BayFolk?.frame(companion.model,bust)||[0,0,300,300]
    const [x,y,w,h]=box
    // 小头像的徽章移到肩侧，给角、耳朵和发饰留出位置。
    const pin=root.BayIdentity.pin(companion,x+w*(bust ? .79 : .83),y+h*(bust ? .79 : .17),w*.084)
    return '<svg xmlns="http://www.w3.org/2000/svg" class="paintedPortrait" aria-hidden="true" viewBox="'+box.join(' ')+'">'+
      '<image href="'+src+'" width="300" height="300" preserveAspectRatio="xMidYMin meet"/>'+pin+'</svg>'
  }

  // The room may refresh while its close-up stays open. Give local paint
  // servers and clips their own names even before the source is removed.
  let number=0
  function independent(figure){
    const copy=figure.cloneNode(true)
    const ids=new Map(),prefix='portrait-'+(++number)+'-'
    for(const el of copy.querySelectorAll('[id]')){
      const key=el.id
      el.id=prefix+key
      ids.set(key,el.id)
    }
    if(ids.size)for(const el of copy.querySelectorAll('[clip-path],[filter],[mask],[fill],[stroke],[style],[href]')){
      for(const attr of el.attributes){
        const s=attr.value
        if(!s.includes('#'))continue
        if(attr.localName==='href'&&ids.has(s.slice(1)))attr.value='#'+ids.get(s.slice(1))
        else if(s.includes('url(#'))attr.value=s.replace(/url\(#([^)]+)\)/g,(a,k)=>ids.has(k)?'url(#'+ids.get(k)+')':a)
      }
    }
    return copy
  }
  // Keep the beat of the actual hands, eyes and costume. Animation names
  // can repeat for sleeves. Match the corresponding instance in tree order.
  function align(source,copy){
    if(!source.getAnimations)return
    const clock=new Map()
    for(const a of source.getAnimations({subtree:true})){
      const key=a.animationName
      if(!key)continue
      if(!clock.has(key))clock.set(key,[])
      clock.get(key).push(a)
    }
    for(const a of copy.getAnimations({subtree:true})){
      const src=clock.get(a.animationName)?.shift()
      if(!src)continue
      // A pending CSS animation starts on a later frame. Copying only
      // currentTime would lose the frames spent preparing the new view.
      if(src.timeline===a.timeline&&Number.isFinite(src.startTime))a.startTime=src.startTime
      else if(Number.isFinite(src.currentTime))a.currentTime=src.currentTime
    }
  }
  // 放大一份独立的动作快照。切换视角或停帧不会暂停房间时间。
  function expand(trigger){
    const figure=trigger.querySelector('svg[data-original],svg[data-look],svg[data-folk],svg[data-wearing],svg[data-rig]'),img=trigger.querySelector('img')
    if(!figure&&!img)return
    const dialog=document.createElement('dialog')
    dialog.className='portraitViewer'
    dialog.setAttribute('aria-label',trigger.getAttribute('aria-label')||'全身立绘')
    const close=document.createElement('button')
    close.type='button'
    close.textContent='收起'
    const pose=figure?.querySelector('[data-motion]')
    const editing=trigger.id==='facePreview'
    if(editing)dialog.classList.add('fittingRoom')
    const live=!!pose&&(editing||!!figure.dataset.folk||!!trigger.closest('.room,.cafeCounter')||pose.hasAttribute('data-first-words'))
    const mode=editing?trigger.dataset.mode:pose?.dataset.motion
    const preview=live||figure?.dataset.look&&(editing||['walk','talk','eat'].includes(mode))
    if(live||figure?.dataset.original||figure?.dataset.wearing){
      const copy=independent(figure)
      // A transient greeting belongs to the live view, not the still painting.
      for(const greeting of copy.querySelectorAll('[data-greet]'))greeting.remove()
      copy.removeAttribute('data-waving')
      for(const part of copy.querySelectorAll('[data-waving]'))part.removeAttribute('data-waving')
      dialog.append(copy)
    }else if(figure?.dataset.folk){
      dialog.innerHTML=root.BayFaces.draw({id:figure.dataset.folk,look:root.BayFaces.defaults,coat:0})
    }else if(figure){
      const [coat,...parts]=figure.dataset.look.split(',').map(Number)
      const look=Object.fromEntries(Object.keys(root.BayFaces.wardrobe).map((key,i)=>[key,parts[i]]))
      if(figure.dataset.frame!==undefined)look.frame=Number(figure.dataset.frame)
      dialog.innerHTML=preview&&mode!=='full'&&mode!=='face'?root.BayMotion.draw({look,coat,id:'preview'},{mode},true):root.BayFaces.draw({look,coat})
    }else dialog.append(img.cloneNode(false))
    dialog.append(close)
    if(preview){
      const controls=document.createElement('div'),body=dialog.querySelector('svg')
      controls.className='actionViewer'
      const focus=document.createElement('button'),pause=document.createElement('button')
      focus.textContent='看表情'
      focus.setAttribute('aria-pressed','false')
      pause.textContent='暂停动作'
      pause.setAttribute('aria-pressed','false')
      let gaze
      focus.onclick=()=>{
        gaze?.reset()
        const zoom=focus.getAttribute('aria-pressed')!=='true'
        const seated=mode==='eat'||!!body.querySelector('.bay-seated')
        const face=editing?(seated?'27 15 46 46':'27 0 46 46'):(seated?'19 14 62 56':'19 0 62 56')
        dialog.classList.toggle('closeFace',zoom)
        body.setAttribute('viewBox',zoom?face:'0 0 100 122')
        focus.setAttribute('aria-pressed',String(zoom))
        focus.textContent=zoom?'看全身':'看表情'
      }
      pause.onclick=()=>{
        const stopped=dialog.classList.toggle('paused')
        gaze?.pause(stopped)
        pause.setAttribute('aria-pressed',String(stopped))
        pause.textContent=stopped?'继续动作':'暂停动作'
      }
      controls.append(focus,pause)
      controls.onclick=e=>e.stopPropagation()
      dialog.append(controls)
      const eyes=body.querySelector('.player-focus')
      if(editing&&eyes)gaze=root.BayPlayerEyes.follow(body,eyes,controls)
      if(editing&&mode==='face')focus.click()
    }
    document.body.append(dialog)
    dialog.addEventListener('close',()=>dialog.remove(),{once:true})
    dialog.onclick=e=>{
      if(!dialog.classList.contains('looking')||e.target===close)dialog.close()
    }
    dialog.showModal()
    if(live)align(figure,dialog.querySelector('svg'))
  }
  root.document?.addEventListener('click',e=>{
    const button=e.target.closest('button[data-zoom-art]')
    if(button)expand(button)
  })
  root.BayPortrait={draw,source}
})(globalThis)
