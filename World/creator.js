(function(root){
  'use strict'
  const F=BayFaces
  const labels={shape:'脸型',skin:'肤色',hair:'发型',color:'发色',eye:'眼型',gap:'眼距',height:'眼高',brow:'眉形',mouth:'嘴型',
    extra:'眼镜',coat:'款式',iris:'瞳色',nose:'鼻子',cheek:'脸颊',clip:'发饰',dye:'衣色',shoes:'鞋子',bag:'挎包'}
  const colors={skin:['杏仁','蜜桃','琥珀','棕榈','可可'],color:['墨黑','栗棕','红茶','亚麻','松青','雾紫','月白','樱粉'],
    iris:['紫藤','琥珀','碧海','靛蓝','石榴','星空'],dye:['朱红','松绿','靛蓝','莓果','葡萄','蜜橘','夜灰','湖蓝']}
  const pages=[
    ['搭配',[]],['发型',['color','hair']],['五官',['shape','skin','eye','iris','brow','nose','mouth','cheek','gap','height']],
    ['服装',['dye','coat','shoes']],['配饰',['extra','clip','bag']]
  ]
  const set=(title,coat,look)=>({title,coat,look:{...F.wardrobe,...look}})
  const sets=[
    set('潮汐邮差',0,{hair:0,color:0,clip:4,bag:1,dye:0,brow:3}),
    set('林间写生',1,{hair:1,color:1,iris:2,extra:1,clip:3,dye:1,shoes:1,eye:2,brow:1}),
    set('远洋领航',2,{hair:4,color:2,iris:3,skin:1,brow:3,eye:3,cheek:1,dye:2,bag:2}),
    set('花园茶会',3,{hair:2,color:4,iris:1,clip:2,dye:4,shoes:1,shape:1,mouth:3}),
    set('晚风漫游',0,{hair:8,color:6,iris:5,dye:6,skin:2,extra:2,shoes:2,mouth:2}),
    set('星夜来信',1,{hair:7,color:5,iris:0,eye:2,clip:1,bag:3,cheek:2,dye:3,brow:1,shoes:1})
  ]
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
    const original=player.look?{look:F.dress(player.look,player.coat),coat:player.coat}:sets[player.coat]||sets[0]
    const field=key=>{
      const list=F.options[key]||colors[key]
      const palette=colors[key]&&F.palettes[key]
      const value=key==='coat'?original.coat:original.look[key]
      const gallery=key==='hair'||key==='coat'
      return `<fieldset class="part ${gallery?'sampleGrid '+key:''}"><legend>${labels[key]}</legend><div>${list?
        list.map((word,i)=>`<label title="${word}"><input type="radio" name="${key}" aria-label="${word}" value="${i}" ${i===value?'checked':''}>
        <span ${palette?'class="paint" style="--swatch:'+palette[i]+'"':''}>${gallery?'<i aria-hidden="true"></i>':''}${word}</span></label>`).join(''):
        `<input type="range" aria-label="${labels[key]}" name="${key}" min="0" max="6" value="${value}">`}</div></fieldset>`
    }
    const rack=`<div class="looks" role="group" aria-label="推荐搭配">
      ${sets.map((s,i)=>`<button type="button" data-outfit="${i}" title="试穿整套造型">${F.draw(s)}<span>${s.title}</span></button>`).join('')}
      </div><small>选一套试穿，再到其他分类里单独搭配。</small>`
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
      <div class="wardrobe">
        <div class="categories" role="group" aria-label="搭配分类">
          ${pages.map(([title],i)=>`<button type="button" data-page="${i}" aria-controls="rack${i}">${title}</button>`).join('')}
        </div>
        <div class="parts">${pages.map(([title,keys],i)=>`<section id="rack${i}" aria-label="${title}" hidden>${i?keys.map(field).join(''):rack}</section>`).join('')}</div>
      </div>
      <div class="actions"><button type="button" id="restore">还原</button><button type="submit" class="primary">${player.look?'保存形象':'进入小镇'}</button>
      ${player.look?'':'<button type="button" data-action="import">导入存档</button>'}</div></form>`)
    const form=document.getElementById('avatar')
    const frame=document.getElementById('facePreview')
    const views=form.querySelectorAll('[data-avatar-view]')
    const choices=form.querySelectorAll('[data-outfit]')
    const tabs=form.querySelectorAll('[data-page]')
    let page=0
    function preview(mode=frame.dataset.mode||'full',refresh=true){
      const avatar=read(form)
      frame.dataset.mode=mode
      frame.disabled=mode==='walk'
      for(const tab of views)tab.setAttribute('aria-pressed',String(tab.dataset.avatarView===mode))
      for(const button of choices){
        const s=sets[button.dataset.outfit]
        const matches=avatar.coat===s.coat&&Object.keys(s.look).every(k=>avatar.look[k]===s.look[k])
        button.setAttribute('aria-pressed',String(matches))
      }
      frame.innerHTML=mode==='walk'?BayMotion.draw({...avatar,id:'preview'},{mode:'walk'}):F.draw(avatar,mode==='face')
      if(mode==='face')frame.querySelector('svg').setAttribute('viewBox','0 0 100 84')
      if(!refresh)return
      // 衣架只生成当前分类。所有小图用正在试穿的脸和颜色，换发型时不重置五官。
      const key=page===1?'hair':page===3?'coat':null
      if(key)form.querySelectorAll('.sampleGrid.'+key+' i').forEach((node,i)=>{
        const sample=key==='hair'?{...avatar,look:{...avatar.look,hair:i}}:{...avatar,coat:i}
        node.innerHTML=key==='hair'?F.draw(sample,true,art=>art.head):F.draw(sample)
      })
    }
    function show(i){
      page=i
      tabs.forEach((t,n)=>{
        t.setAttribute('aria-pressed',String(n===i))
        form.querySelector('#rack'+n).hidden=n!==i
      })
      form.querySelector('.parts').scrollTop=0
      preview(frame.dataset.mode==='walk'?'walk':[1,2].includes(i)?'face':'full')
    }
    function apply({coat,look}){
      for(const [key,v] of Object.entries({...look,coat}))form.elements.namedItem(key).value=String(v)
      preview('full')
    }
    for(const tab of views)tab.onclick=()=>preview(tab.dataset.avatarView,false)
    for(const button of choices)button.onclick=()=>apply(sets[button.dataset.outfit])
    for(const tab of tabs)tab.onclick=()=>show(Number(tab.dataset.page))
    form.oninput=e=>{
      const key=e.target.name
      if(key==='name')return
      const mode=['coat','shoes','dye','bag'].includes(key)?'full':'face'
      preview(frame.dataset.mode==='walk'?'walk':mode,['dye','color','shoes'].includes(key))
    }
    document.getElementById('restore').onclick=()=>apply(original)
    document.getElementById('shuffle').onclick=()=>{
      const pick=n=>Math.floor(Math.random()*n)
      apply({coat:pick(F.options.coat.length),look:Object.fromEntries(Object.entries(F.ranges).map(([k,n])=>[k,pick(n)]))})
    }
    show(0)
  }
  function read(form){
    const data=new FormData(form),look={}
    for(const k of Object.keys(F.wardrobe))look[k]=Number(data.get(k))
    return {look,name:data.get('name').trim(),coat:Number(data.get('coat'))}
  }
  root.BayCreator={open,read}
})(globalThis)
