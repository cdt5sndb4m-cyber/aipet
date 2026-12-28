// 特邀角色使用专属原画。玩家和店员在衣橱、名片与场景里共用 BayFaces。
(function(root){
  'use strict'
  function draw(companion,bust=false){
    if(!root.BayIdentity.valid(companion)||companion.model==='custom')throw Error('专属形象无效')
    const model=companion.model
    let box=['chengxi','tangli','wandeng'].includes(model)?'300 -6 670 1266':'0 0 1254 1254'
    if(bust)box=({chengxi:'250 -4 664 565',tangli:'229 -4 677 587',wandeng:'323 -6 615 533',yuanbao:'213 -8 760 628',wenxin:'211 -4 728 634'})[model]||'200 32 854 712'
    const [x,y,w,h]=box.split(' ').map(Number)
    return '<svg xmlns="http://www.w3.org/2000/svg" class="paintedPortrait" aria-hidden="true" viewBox="'+box+'">'+
      '<image href="'+model+'_idle.png" width="1254" height="1254"/>'+root.BayIdentity.pin(companion,x+w*.8,y+h*.22,w*.096)+'</svg>'
  }

  // 放大时重绘一份独立的全身像，避免原图所在的面板刷新后影响灯箱或更改表单。
  function expand(trigger){
    const figure=trigger.querySelector('svg[data-original],svg[data-look],svg[data-folk],svg[data-wearing]'),img=trigger.querySelector('img')
    if(!figure&&!img)return
    const dialog=document.createElement('dialog')
    dialog.className='portraitViewer'
    dialog.setAttribute('aria-label',trigger.getAttribute('aria-label')||'全身立绘')
    const close=document.createElement('button')
    close.type='button'
    close.textContent='收起'
    if(figure?.dataset.original||figure?.dataset.wearing){
      dialog.append(figure.cloneNode(true))
    }else if(figure?.dataset.folk){
      dialog.innerHTML=root.BayFaces.draw({id:figure.dataset.folk,look:root.BayFaces.defaults,coat:0})
    }else if(figure){
      const [coat,...parts]=figure.dataset.look.split(',').map(Number)
      const look=Object.fromEntries(Object.keys(root.BayFaces.wardrobe).map((key,i)=>[key,parts[i]]))
      if(figure.dataset.frame!==undefined)look.frame=Number(figure.dataset.frame)
      dialog.innerHTML=root.BayFaces.draw({look,coat})
    }else dialog.append(img.cloneNode(false))
    dialog.append(close)
    document.body.append(dialog)
    dialog.addEventListener('close',()=>dialog.remove(),{once:true})
    dialog.onclick=()=>dialog.close()
    dialog.showModal()
  }
  root.document?.addEventListener('click',e=>{
    const button=e.target.closest('button[data-zoom-art]')
    if(button)expand(button)
  })
  root.BayPortrait={draw}
})(globalThis)
