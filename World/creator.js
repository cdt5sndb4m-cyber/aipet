(function(root){
  'use strict'
  const F=BayFaces,P=BayWorld.presence
  const labels={shape:'脸型',skin:'肤色',hair:'发型',color:'发色',eye:'眼型',gap:'眼距',height:'眼高',brow:'眉形',mouth:'嘴型',
    extra:'眼镜',coat:'上装',bottom:'下装',hem:'下装色',sole:'鞋色',iris:'瞳色',nose:'鼻子',cheek:'脸颊',clip:'发饰',dye:'上装色',shoes:'鞋子',bag:'挎包'}
  const colors={skin:F.skinNames,color:['墨黑','栗棕','红茶','亚麻','松青','雾紫','月白','樱粉'],
    iris:['紫藤','琥珀','碧海','靛蓝','石榴','星空'],dye:BayTailor.dyeNames}
  colors.hem=colors.sole=colors.dye
  const drafts=new WeakMap()
  // 只更新脸和发型，保留衣服、配饰及肤色。身份不会隐式选择任何一套。
  const faces=[
    {title:'清爽短发',look:{frame:1,hair:8,color:0,shape:1,eye:0,iris:3,brow:3,nose:0,mouth:0,gap:3,height:3}},
    {title:'暖棕侧分',look:{frame:1,hair:4,color:1,shape:0,eye:2,iris:1,brow:1,nose:1,mouth:0,gap:3,height:3}}
  ]
  const pages=[
    ['搭配',[]],['发型',['color','hair']],['五官',['shape','skin','eye','iris','brow','nose','mouth','cheek','gap','height']],
    ['服装',[]],['配饰',['extra','clip','bag']],['常穿',[]],['身份',[]]
  ]
  const set=(title,coat,look)=>({title,coat,look:{...F.wardrobe,bottom:coat%2,hem:coat%2?look.dye:6,sole:look.dye,...look}})
  const sets=[
    set('潮汐邮差',0,{hair:8,color:1,bag:1,dye:0,brow:1,clip:4,eye:0,iris:1,bottom:2,hem:6,sole:6}),
    set('林间写生',1,{hair:1,color:1,iris:2,extra:1,clip:2,dye:1,shoes:1,eye:0,brow:1,bottom:1}),
    set('远洋领航',2,{hair:4,color:0,iris:3,skin:1,brow:1,eye:3,clip:1,cheek:1,dye:2,bottom:2,hem:6,sole:6}),
    set('花园茶会',3,{hair:5,color:6,iris:0,clip:2,dye:4,shoes:1,shape:1,eye:0,brow:1,bottom:5,skin:2}),
    set('晚风漫游',0,{hair:6,color:4,iris:5,dye:6,skin:3,clip:1,shoes:2,eye:2,bottom:4,hem:2,sole:2}),
    set('星夜来信',2,{hair:7,color:5,iris:0,eye:2,clip:3,cheek:2,dye:2,brow:1,shoes:1,bottom:3,hem:4,sole:2})
  ]

  function open(player,modal,start='normal'){
    const unlocked=F.ownsTote(player)
    const available=(key,index)=>{
      const g=BayTailor.product(key,index)
      return !g||BayTailor.owns(player,g)
    }
    const original=player.look?{look:F.dress(player.look,player.coat),coat:player.coat}:F.starter()
    const initial=player.identity||{gender:'unspecified',mode:'auto'}
    const radio=(key,value,title,checked,art='')=>`<label><input type="radio" name="${key}" value="${value}" ${checked?'checked':''}><span>${art}${title}</span></label>`
    const identity=`<fieldset class="part identityChoice"><legend>性别</legend><div>
        ${Object.entries(P.genders).map(([k,label])=>radio('gender',k,label,k===initial.gender)).join('')}
      </div></fieldset>
      <div class="addressChoice"><label for="addressMode">称呼</label><select name="addressMode" id="addressMode">
        <option value="auto">随性别</option><option value="name">只叫名字</option><option value="custom">自定义</option>
      </select><input id="nickname" name="nickname" aria-label="自定义称呼" placeholder="如 舟哥" maxlength="10" autocomplete="off" hidden></div>
      <div class="addressSample"><b>初次见面</b><output id="addressLine" aria-live="polite"></output></div>
      <fieldset class="part frameChoice"><legend>外形</legend><div>
        ${[1,2,0].map(i=>radio('frame',i,F.frames[i],i===(original.look.frame??0),'<i aria-hidden="true"></i>')).join('')}
      </div></fieldset>
      <div class="faceStyles" role="group" aria-label="试试短发造型">
        ${faces.map(({title},i)=>`<button type="button" data-face-style="${i}"><i aria-hidden="true"></i>${title}</button>`).join('')}
      </div>
      <small>外形与性别分开选。试短发只换轮廓、头发和五官。</small>`
    const field=key=>{
      const list=key==='bag'&&!unlocked?F.options.bag.slice(0,4):F.options[key]||colors[key]
      const palette=colors[key]&&F.palettes[key]
      const value=key==='coat'?original.coat:original.look[key]
      const gallery=['hair','coat','bottom','shoes'].includes(key)
      const feature=['eye','brow','mouth'].includes(key)
      return `<fieldset class="part ${gallery?'sampleGrid '+key:feature?'features':''}"><legend>${labels[key]}</legend><div>${list?
        list.map((word,i)=>!available(key,i)?'':`<label title="${word}"><input type="radio" name="${key}" aria-label="${word}" value="${i}" ${i===value?'checked':''}>
        <span ${palette?'class="paint" style="--swatch:'+palette[i]+'"':''}>${gallery||feature?'<i aria-hidden="true"></i>':''}${word}</span></label>`).join(''):
        `<input type="range" aria-label="${labels[key]}" name="${key}" min="0" max="6" value="${value}">`}</div></fieldset>`
    }
    const rack=`<div class="looks" role="group" aria-label="推荐搭配">
      ${sets.map((s,i)=>`<button type="button" data-outfit="${i}" title="试穿整套造型"><span>${s.title}</span></button>`).join('')}
      </div><small>选一套试穿，再到其他分类里单独搭配。</small>`
    const clothes=['上装','下装','鞋子']
    const dressing=`<div class="garmentTabs" role="group" aria-label="选择服装部位">
      ${clothes.map((name,i)=>`<button type="button" data-garment="${i}">${name}</button>`).join('')}</div>
      ${[['dye','coat'],['hem','bottom'],['sole','shoes']].map(([tone,part],i)=>
        `<div data-rail="${i}" hidden>${field(tone)}${field(part)}</div>`).join('')}`
    const saved=`<div class="suitTitle"><b>我的常穿 <span id="suitCount"></span></b><button type="button" id="hang">收藏当前穿搭</button></div>
      <small id="suitHint" role="status"></small><div class="suitRack" id="suitRack"></div>
      <small>常穿只记录衣服、鞋包、眼镜和发饰。点「${player.look?'保存形象':'进入小镇'}」一起保存，关闭窗口会放弃本次修改。</small>`
    const tote=unlocked?`<small class="toteTip">已从织岸服装店购入鲸鱼帆布包。</small>`:
      `<small class="toteTip">想背鲸鱼帆布包？到钟楼大道 9 号的织岸服装店购买。</small>`
    const bought=BayTailor.goods.filter(g=>BayTailor.owns(player,g)).length
    const info='<small class="toteTip">织岸购入 '+bought+' / 6 款 · 到钟楼大道 9 号试穿新衣和鞋子。</small>'
    const contents=[rack,field('color')+field('hair'),pages[2][1].map(field).join(''),dressing+info,pages[4][1].map(field).join('')+tote,saved,identity]
    modal(player.look?'调整形象':'创建你的角色',`<form id="avatar" class="creator">
      <div class="portrait">
        <div class="sitting">
          <button type="button" id="facePreview" data-zoom-art aria-label="放大全身立绘"></button>
          <span class="zoomMark" aria-hidden="true"></span>
        </div>
        <div class="previewModes" role="group" aria-label="形象预览">
          <button type="button" data-avatar-view="full">全身</button>
          <button type="button" data-avatar-view="face">头像</button>
          <button type="button" data-avatar-view="walk">行走</button>
          <button type="button" data-avatar-view="talk">交谈</button>
          <button type="button" data-avatar-view="eat">用餐</button>
        </div>
      </div>
      <div class="identityLine"><label>名字<input id="nick" name="name" placeholder="给自己取个名字" value="${player.name==='新住户'?'':player.name}" required maxlength="10" autocomplete="off"></label>
        <button type="button" id="shuffle"><svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16"><path d="M2 5h2Q7 5 10 10t6 5h2m-3-3 3 3-3 3M2 15h2q2 0 4-3m4-5q2-2 4-2h2m-3-3 3 3-3 3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/></svg>随机形象</button></div>
      <div class="wardrobe">
        <div class="categories" role="group" aria-label="搭配分类">
          ${[6,0,1,2,3,4,5].map(i=>`<button type="button" data-page="${i}" aria-controls="rack${i}">${pages[i][0]}</button>`).join('')}
        </div>
        <div class="parts">${pages.map(([title],i)=>`<section id="rack${i}" aria-label="${title}" hidden>${contents[i]}</section>`).join('')}</div>
      </div>
      <div class="actions"><button type="button" id="restore">还原</button><button type="submit" class="primary">${player.look?'保存形象':'进入小镇'}</button>
      ${player.look?'':'<button type="button" data-action="import">导入存档</button>'}</div></form>`)
    const form=document.getElementById('avatar')
    const frame=document.getElementById('facePreview')
    const views=form.querySelectorAll('[data-avatar-view]')
    const choices=form.querySelectorAll('[data-outfit]')
    const tabs=form.querySelectorAll('[data-page]')
    const rails=form.querySelectorAll('[data-rail]')
    const hang=form.querySelector('#hang'),rackList=form.querySelector('#suitRack')
    const rows=F.closet(player.closet||[])
    drafts.set(form,{rows,before:JSON.stringify(rows),legacy:!!player.look&&original.look.frame===undefined,identity:!!player.identity})
    const mode=form.querySelector('#addressMode'),nickname=form.querySelector('#nickname')
    function greeting(){
      const custom=mode.value==='custom'
      nickname.hidden=nickname.disabled=!custom
      nickname.required=custom
      const {name,identity}=read(form)
      const address=P.callName({name:name||'远舟',identity})
      form.querySelector('#addressLine').textContent=address?'「'+address+'，你好呀！」'+(!name&&!custom?'（示例）':''):'填入想听到的称呼'
    }
    function restoreIdentity(){
      form.elements.namedItem('gender').value=initial.gender
      form.elements.namedItem('frame').value=String(original.look.frame??0)
      mode.value=initial.mode
      nickname.value=initial.nickname||''
      greeting()
    }
    restoreIdentity()
    nickname.oninvalid=()=>show(6)
    let page=0,garment=0
    function displayRack(avatar){
      const active=JSON.stringify(F.suit(avatar))
      const index=rows.findIndex(row=>JSON.stringify(row)===active)
      form.querySelector('#suitCount').textContent=rows.length+' / '+F.maxSuits
      hang.disabled=index>=0||rows.length>=F.maxSuits
      hang.textContent=index>=0?'已经收藏':rows.length===F.maxSuits?'衣架已满':'收藏当前穿搭'
      form.querySelector('#suitHint').textContent=rows.length?'点一套试穿，保留现在的发型和五官。':'把喜欢的搭配挂在这里，以后换装就能直接穿上。'
      rackList.innerHTML=rows.map((row,i)=>`<div class="suitCard">
        <button type="button" data-wear="${i}" aria-pressed="${i===index}">
          ${F.draw(F.tryOn(avatar,row))}<span>${F.options.coat[row.coat]} · ${F.options.bottom[row.bottom]}</span>
        </button>
        <button type="button" data-take="${i}" aria-label="取消收藏第 ${i+1} 套">移出</button></div>`).join('')
    }
    hang.onclick=()=>{
      if(hang.disabled)return
      const avatar=read(form)
      rows.push(F.suit(avatar))
      displayRack(avatar)
      rackList.lastElementChild.scrollIntoView({block:'nearest'})
    }
    rackList.onclick=e=>{
      const button=e.target.closest('button')
      if(!button)return
      if(button.dataset.wear!==undefined)apply(F.tryOn(read(form),rows[button.dataset.wear]))
      else if(button.dataset.take!==undefined){
        rows.splice(Number(button.dataset.take),1)
        displayRack(read(form))
      }
    }
    function rail(i){
      garment=i
      for(const tab of form.querySelectorAll('[data-garment]'))
        tab.setAttribute('aria-pressed',String(Number(tab.dataset.garment)===i))
      rails.forEach((r,n)=>r.hidden=n!==i)
    }
    for(const tab of form.querySelectorAll('[data-garment]'))tab.onclick=()=>{
      rail(Number(tab.dataset.garment))
      form.querySelector('.parts').scrollTop=0
      preview(keepAction('full'))
    }
    rail(0)
    // 调整五官、切换衣橱时继续预览正在试的动作。
    function moving(mode){return ['walk','talk','eat'].includes(mode)}
    function keepAction(otherwise){return moving(frame.dataset.mode)?frame.dataset.mode:otherwise}
    let featureKey
    function preview(mode=frame.dataset.mode||'full',refresh=true){
      const avatar=read(form)
      frame.dataset.mode=mode
      frame.setAttribute('aria-label','放大看动作、表情与视线跟随')
      for(const tab of views)tab.setAttribute('aria-pressed',String(tab.dataset.avatarView===mode))
      for(const button of choices){
        const s=sets[button.dataset.outfit]
        if(page===0&&button.dataset.frame!==String(avatar.look.frame)){
          button.querySelector('svg')?.remove()
          button.insertAdjacentHTML('afterbegin',F.draw({...s,look:{...s.look,...(avatar.look.frame===undefined?{}:{frame:avatar.look.frame})}}))
          button.dataset.frame=String(avatar.look.frame)
        }
        const matches=avatar.coat===s.coat&&Object.keys(s.look).every(k=>avatar.look[k]===s.look[k])
        button.setAttribute('aria-pressed',String(matches))
      }
      frame.innerHTML=moving(mode)?BayMotion.draw({...avatar,id:'preview'},{mode},true):F.draw(avatar,mode==='face',null,true)
      if(mode==='face'){
        const face=frame.querySelector('svg')
        face.setAttribute('viewBox','0 0 100 84')
        face.setAttribute('data-portrait-face','')
      }
      if(page===5)displayRack(avatar)
      if(page===6){
        for(const button of form.querySelectorAll('[data-face-style]')){
          const style=faces[button.dataset.faceStyle].look
          button.setAttribute('aria-pressed',String(Object.keys(style).every(k=>avatar.look[k]===style[k])))
          if(refresh)button.querySelector('i').innerHTML=F.draw({...avatar,look:{...avatar.look,...style}},true)
            .replace('0 0 100 92','18 3 64 64')
        }
        if(refresh)for(const i of form.querySelectorAll('.frameChoice i')){
          const frame=Number(i.closest('label').querySelector('input').value)
          // 三种外形同机位比较脸颊、睫毛和衣领，左侧仍保留当前全身或动作。
          i.innerHTML=F.draw({...avatar,look:{...avatar.look,frame}},true)
            .replace('viewBox="0 0 100 92"','viewBox="5 3 90 98" preserveAspectRatio="xMidYMax meet"')
        }
      }
      if(page===2){
        // 只在小样用到的色号或轮廓变化时重画，拖动眼距与眼高不重建列表。
        const {frame,skin,iris,color,eye}=avatar.look
        const key=[frame,skin,iris,color,eye===1].join(':')
        if(key!==featureKey){
          for(const input of form.querySelectorAll('.features input')){
            input.nextElementSibling.querySelector('i').innerHTML=F.featureSample(avatar.look,input.name,+input.value)
          }
          featureKey=key
        }
      }
      if(!refresh)return
      // 衣架只生成当前分类。所有小图用正在试穿的脸和颜色，换发型时不重置五官。
      const key=page===1?'hair':page===3?['coat','bottom','shoes'][garment]:null
      if(key)form.querySelectorAll('.sampleGrid.'+key+' i').forEach(node=>{
        const i=Number(node.closest('label').querySelector('input').value)
        if(key==='hair'){
          node.innerHTML=F.draw({...avatar,look:{...avatar.look,hair:i}},true,art=>art.hairBack+art.atHead(art.head))
            .replace('0 0 100 92','22 -1 56 49')
          return
        }
        const sample={coat:key==='coat'?i:avatar.coat,look:{...avatar.look,bag:0}}
        if(key!=='coat')sample.look[key]=i
        node.innerHTML=F.sample(sample,key)
      })
    }
    function show(i){
      page=i
      tabs.forEach(t=>{
        const n=Number(t.dataset.page)
        t.setAttribute('aria-pressed',String(n===i))
        form.querySelector('#rack'+n).hidden=n!==i
      })
      form.querySelector('.parts').scrollTop=0
      preview(keepAction([1,2].includes(i)?'face':'full'))
    }
    function apply({coat,look}){
      for(const [key,v] of Object.entries({...look,coat}))form.elements.namedItem(key).value=String(v)
      preview(keepAction('full'))
    }
    for(const tab of views)tab.onclick=()=>preview(tab.dataset.avatarView,false)
    for(const button of form.querySelectorAll('[data-face-style]'))button.onclick=()=>{
      const style=faces[button.dataset.faceStyle].look
      for(const [key,value] of Object.entries(style))form.elements.namedItem(key).value=String(value)
      preview(keepAction('face'))
    }
    for(const button of choices)button.onclick=()=>apply(sets[button.dataset.outfit])
    for(const tab of tabs)tab.onclick=()=>show(Number(tab.dataset.page))
    form.oninput=e=>{
      const key=e.target.name
      if(['name','gender','addressMode','nickname'].includes(key))return greeting()
      if(key==='frame')return preview(keepAction('face'),false)
      const mode=['coat','bottom','hem','sole','shoes','dye','bag'].includes(key)?'full':'face'
      preview(keepAction(mode),['dye','color','hem','sole'].includes(key))
    }
    document.getElementById('restore').onclick=()=>{restoreIdentity();apply(original)}
    document.getElementById('shuffle').onclick=()=>{
      const pick=n=>Math.floor(Math.random()*n)
      const random=(key,n)=>{
        const values=Array.from({length:n},(_,i)=>i).filter(i=>available(key,i))
        return values[pick(values.length)]
      }
      const coat=random('coat',F.options.coat.length)
      const look=Object.fromEntries(Object.entries(F.ranges).map(([k,n])=>[k,random(k,k==='bag'&&!unlocked?n-1:n)]))
      // 随机也按配色成套试穿。手调依然可以自由混搭所有染料和五官位置。
      const accent=[3,7,4,0,2,0,2,1][look.dye]
      look.hem=[0,2,4,6].includes(look.bottom)?[6,2,6][pick(3)]:[accent,look.dye,look.dye][pick(3)]
      look.sole=look.shoes===1?look.hem:6
      look.gap=2+pick(3)
      look.height=2+pick(3)
      if(pick(3))look.extra=0
      if(pick(2))look.bag=0
      apply({coat,look})
    }
    if(start==='tote'&&unlocked)form.elements.namedItem('bag').value='4'
    show(start==='suits'?5:start==='shop'?3:start==='tote'?4:6)
  }
  function read(form){
    const data=new FormData(form),look={}
    for(const k of Object.keys(F.wardrobe))look[k]=Number(data.get(k))
    const draft=drafts.get(form)
    const changed=draft&&JSON.stringify(draft.rows)!==draft.before
    const frame=Number(data.get('frame'))
    if(frame||!draft?.legacy)look.frame=frame
    const gender=data.get('gender'),mode=data.get('addressMode')
    const identity={gender,mode,...(mode==='custom'?{nickname:(data.get('nickname')||'').trim()}:{})}
    const keep=draft?.identity||gender!=='unspecified'||mode!=='auto'
    return {look,...(keep?{identity}:{}),...(changed?{closet:draft.rows}:{}),name:data.get('name').trim(),coat:Number(data.get('coat'))}
  }
  root.BayCreator={open,read}
})(globalThis)
