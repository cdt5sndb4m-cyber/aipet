(function(root){
  'use strict'
  const F=BayFaces
  const labels={shape:'脸型',skin:'肤色',hair:'发型',color:'发色',eye:'眼型',gap:'眼距',height:'眼高',brow:'眉形',mouth:'嘴型',extra:'装饰',coat:'外套'}
  const colors={skin:['杏仁','蜜桃','琥珀','棕榈','可可'],color:['墨黑','栗棕','红茶','亚麻','松青','雾紫'],coat:['橘红','松绿','靛蓝','莓紫']}
  function open(player,modal){
    const original=player.look||F.defaults
    const field=key=>{
      const list=F.options[key]||colors[key]
      const palette=F.palettes[key]
      const value=key==='coat'?player.coat:original[key]
      return `<fieldset class="part"><legend>${labels[key]}</legend>${list?
        list.map((word,i)=>`<label title="${word}"><input type="radio" name="${key}" value="${i}" ${i===value?'checked':''}>
        <span ${palette?'class="paint" style="--swatch:'+palette[i]+'"':''}>${word}</span></label>`).join(''):
        `<input type="range" aria-label="${labels[key]}" name="${key}" min="0" max="6" value="${value}">`}</fieldset>`
    }
    modal(player.look?'调整形象':'创建你的角色',`<form id="avatar" class="creator">
      <div class="portrait"><div id="facePreview"></div><div><small>栖澜市 · 居民证</small>
      <label>名字<input id="nick" name="name" placeholder="给自己取个名字" value="${player.name==='新住户'?'':player.name}" required maxlength="10" autocomplete="off"></label>
      <button type="button" id="shuffle">随机形象</button></div></div>
      <div class="parts">${['shape','skin','hair','color','eye','gap','height','brow','mouth','extra','coat'].map(field).join('')}</div>
      <div class="actions"><button type="submit" class="primary">${player.look?'保存形象':'进入小镇'}</button>
      ${player.look?'':'<button type="button" data-action="import">导入存档</button>'}</div></form>`)
    const form=document.getElementById('avatar')
    const preview=()=>{document.getElementById('facePreview').innerHTML=F.draw(read(form),true)}
    form.oninput=preview
    document.getElementById('shuffle').onclick=()=>{
      for(const [k,n] of Object.entries({...F.limits,coat:4}))form.elements.namedItem(k).value=String(Math.floor(Math.random()*n))
      preview()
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
