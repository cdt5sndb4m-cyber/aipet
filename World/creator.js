(function(root){
  'use strict'
  const F=BayFaces
  const labels={shape:'脸型',skin:'肤色',hair:'发型',color:'发色',eye:'眼型',gap:'眼距',height:'眼高',brow:'眉形',mouth:'嘴型',extra:'装饰',coat:'服装'}
  const colors={skin:['杏仁','蜜桃','琥珀','棕榈','可可'],color:['墨黑','栗棕','红茶','亚麻','松青','雾紫'],coat:['橘红','松绿','靛蓝','莓紫']}
  // 预览框的小镇剪影只作衬景，点击放大仍显示完整透明立绘。
  const harbor=`<svg class="harborPrint" viewBox="0 0 320 470" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 306Q22 294 26 295L55 316L85 309L225 318L253 306L273 310L300 297L320 302V400H0Z" fill="#79afa2" opacity=".35"/>
    <path d="M0 320L27 323L41 331L69 332L91 344H219L239 338L256 336L287 318L320 314V410H0Z" fill="#68a39d" opacity=".5"/>
    <path d="M0 344Q55 346 131 344H320V470H0Z" fill="#93c5b6"/>
    <path d="M0 347L103 348M286 357L320 357M10 360H60M276 369H302M0 372H33M26 381H78M244 390H320M0 399H94M275 405H301" stroke="#fef6cf" opacity=".65" stroke-width="2" stroke-linecap="round"/>
    <path d="M0 400Q74 381 134 402T320 399V470H0Z" fill="#388889" opacity=".45"/>
    <path d="M0 435Q93 406 154 423T320 425V470H0Z" fill="#347978" opacity=".7"/>
    <g transform="translate(7 277)">
      <path d="M0 67H69L52 61L38 60L23 55L0 56Z" fill="#538987"/>
      <path d="M8 58L14 16H26L31 58Z" fill="#fff6d3"/>
      <path d="M11 36L12 28L28 26L29 34ZM9 53L10 45L30 43L31 51Z" fill="#d58b60"/>
      <path d="M10 4L20 -4L30 4Z M10 14H30V18H10Z M17 58V51H21V58Z" fill="#3c6a71"/>
      <path d="M14 5H26V13H14Z" fill="#fff9cf" stroke="#5a807e" stroke-width="2"/>
    </g>
    <path d="M272 343H299L293 349H278Z" fill="#488386"/>
    <path d="M285 313V341H271Z M288 320V341H299Z" fill="#fffae6"/>
    <path d="M15 229Q23 228 27 234Q33 226 41 228M278 190Q285 190 288 194Q294 187 299 188" fill="none" stroke="#497a79" stroke-linecap="round" stroke-width="2" opacity=".7"/>
    <path d="M41 78L44 88L53 91L44 93L41 103L38 93L29 91L38 88ZM279 244L281 251L288 253L281 255L279 263L277 255L270 253L277 251Z" fill="#fffbe7"/>
  </svg>`
  function open(player,modal){
    const sets=BayPortrait.sets
    const original=player.look||F.defaults
    const field=key=>{
      const list=F.options[key]||colors[key]
      const palette=F.palettes[key]
      const value=key==='coat'?(player.coat??0):original[key]
      return `<fieldset class="part"><legend>${labels[key]}</legend><div>${list?
        list.map((word,i)=>`<label title="${word}"><input type="radio" name="${key}" aria-label="${word}" value="${i}" ${i===value?'checked':''}>
        <span ${palette?'class="'+(key==='coat'?'outfit':'paint')+'" style="--swatch:'+palette[i]+'"':''}>${word}</span></label>`).join(''):
        `<input type="range" aria-label="${labels[key]}" name="${key}" min="0" max="6" value="${value}">`}</div></fieldset>`
    }
    modal(player.look?'调整形象':'创建你的角色',`<form id="avatar" class="creator">
      <div class="portrait">
        <div class="sitting">
          ${harbor}
          <button type="button" id="facePreview" data-zoom-art aria-label="放大全身立绘"></button>
          <span class="zoomMark" aria-hidden="true"></span>
        </div>
        <div class="previewModes" role="group" aria-label="形象预览">
          <button type="button" data-avatar-view="full">全身</button>
          <button type="button" data-avatar-view="face">头像</button>
          <button type="button" data-avatar-view="walk">行走</button>
        </div>
      </div>
      <div class="identityLine"><label>名字<input id="nick" name="name" placeholder="给自己取个名字" value="${player.name==='新住户'?'':player.name}" required maxlength="10" autocomplete="off"></label>
        <button type="button" id="shuffle"><svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16"><path d="M2 5h2Q7 5 10 10t6 5h2m-3-3 3 3-3 3M2 15h2q2 0 4-3m4-5q2-2 4-2h2m-3-3 3 3-3 3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/></svg>随机形象</button></div>
      <div class="parts">
        <div class="looks" role="group" aria-label="推荐搭配">
          ${sets.map((s,i)=>`<button type="button" data-outfit="${i}" title="搭配发型、发色和服装">
            <svg viewBox="328 -20 606 501" aria-hidden="true"><image href="${s.file}" width="1254" height="1254"/></svg>
            <span>${s.title}</span></button>`).join('')}
        </div>
        ${['coat','hair','color','extra','skin','shape','eye','gap','height','brow','mouth'].map(field).join('')}
      </div>
      <div class="actions"><button type="submit" class="primary">${player.look?'保存形象':'进入小镇'}</button>
      ${player.look?'':'<button type="button" data-action="import">导入存档</button>'}</div></form>`)
    const form=document.getElementById('avatar')
    const frame=document.getElementById('facePreview')
    const views=form.querySelectorAll('[data-avatar-view]')
    const choices=form.querySelectorAll('[data-outfit]')
    function preview(mode=frame.dataset.mode||'full'){
      const avatar=read(form)
      frame.dataset.mode=mode
      frame.disabled=mode==='walk'
      for(const tab of views)tab.setAttribute('aria-pressed',String(tab.dataset.avatarView===mode))
      for(const button of choices){
        const s=sets[button.dataset.outfit]
        const matches=avatar.coat===s.coat&&avatar.look.hair===s.hair&&avatar.look.color===s.color
        button.setAttribute('aria-pressed',String(matches))
      }
      frame.innerHTML=mode==='walk'?BayMotion.draw({...avatar,id:'preview'},{mode:'walk'}):F.draw(avatar,mode==='face')
    }
    for(const tab of views)tab.onclick=()=>preview(tab.dataset.avatarView)
    for(const button of choices)button.onclick=()=>{
      const preset=sets[button.dataset.outfit]
      for(const k of ['hair','color','coat'])form.elements.namedItem(k).value=String(preset[k])
      preview('full')
    }
    form.oninput=e=>{
      if(e.target.name==='name')return
      if(frame.dataset.mode==='walk')return preview()
      if(e.target.name==='coat')return preview('full')
      if(['eye','gap','height','brow','mouth','shape'].includes(e.target.name))return preview('face')
      preview()
    }
    document.getElementById('shuffle').onclick=()=>{
      for(const [k,n] of Object.entries({...F.limits,coat:4}))form.elements.namedItem(k).value=String(Math.floor(Math.random()*n))
      preview('full')
    }
    preview()
  }
  function read(form){
    const data=new FormData(form),look={}
    for(const k of Object.keys(F.defaults))look[k]=Number(data.get(k))
    return {look,name:data.get('name').trim(),coat:Number(data.get('coat'))}
  }
  root.BayCreator={open,read}
})(globalThis)
