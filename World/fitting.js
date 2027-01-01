// 货架、试衣镜、人物手账复用同一套裁片。试穿只生成临时预览。
(function(root){
  'use strict'
  const F=BayFaces,T=BayTailor,E=BayWorld,C=BayCity
  function person(s,id,snapshot){
    if(!s?.dressers?.[id])return null
    const p=s.roster[id],base=p?BayIdentity.local(p):{id,...F.staffLook(C.staff.findIndex(n=>n.id===id))}
    if(!base)return null
    const current=snapshot||E.dressing.current(s,id)
    return T.fit(base,current.suit,F,current.uniform)
  }
  // The contact rail and the full card are live views. Photographs
  // intentionally use person(s,id,snapshot) instead.
  function portrait(s,p,bust=false){
    const current=E.dressing.current(s,p.id)
    const row=!p.custom&&T.signature(p.id)
    if(row&&(!current||T.slots.every((slot,i)=>current.suit[slot]===row[i]))){
      return BayFolk.illustration(p.id,bust)
    }
    const dressed=person(s,p.id,current)||BayIdentity.local(p)
    return dressed?F.draw(dressed,bust):''
  }
  function names(suit,id,uniform=false){
    const labels=T.names(suit,F,id)
    const work=uniform&&root.BayAtelier.uniformName(id)
    if(work)labels[0]=work
    return labels.join(' · ')
  }
  function summary(s,id){
    const w=s.dressers?.[id]
    if(!w)return ''
    const now=E.dressing.current(s,id)
    const last=w.receipts.at(-1)
    const pieces=w.receipts.slice().reverse().map(r=>{
      const g=T.find(r.id)
      const item=T.tryOn({coat:0,look:F.wardrobe},g,F)
      if(g.style===w.style)item.look[g.tone]=w.tint
      return '<div>'+F.sample(item,g.key)+'<span>'+g.item+'</span><small>'+E.stamp(r.at)+' · '+g.price+' 枚</small></div>'
    }).join('')
    const actor=person(s,id)
    return `<details class="theirClothes">
      <summary>随身衣柜 · ${T.styles[w.style]}<small>${now.sky}天 · ${T.occasions[now.occasion]}　${names(now.suit,id,now.uniform)}</small></summary>
      ${actor?'<button type="button" class="outfitToday" data-zoom-art aria-label="放大今日穿搭">'+F.draw(actor)+'<span>今日穿搭　⤢</span></button>':''}
      ${actor&&(T.signature(id)||C.staff.some(n=>n.id===id))?'<button type="button" class="lookTry" data-actor-fit="'+id+'">试造型</button>':''}
      <div class="tailorHistory">${pieces||'<small>还没有添置新衣，今天穿的是自带款。</small>'}</div>
      <small>偏爱${T.styles[w.style]}和<span style="color:${F.palettes.dye[w.tint]}"> ● </span>${T.dyeNames[w.tint]}。 ${now.trial?'正在试穿，尚未结账。':last?'从织岸买回了 '+w.receipts.length+' 件。':'会留足饭钱再逛店。'}</small>
    </details>`
  }
  // 只读人物当下的穿搭，试衣镜里换款、换发和切动作均不派发购买或换装指令。
  function mirror(s,id,{face=false}={}){
    const row=T.signature(id),staff=C.staff.find(n=>n.id===id)
    if(!staff&&(!row||!E.presence.known(s,id)))return
    const actor=person(s,id)
    if(!actor)return
    const dialog=document.createElement('dialog')
    dialog.className='lookStudio'
    dialog.setAttribute('aria-label','动态试衣镜')
    const action={wait:'站姿',approach:'走路',chat:'交谈',dine:'用餐'}
    const {angles}=root.BayMotion
    const compass=root.BayMotion.directional(id)?'<div class="lookCompass" role="group" aria-label="原装行走方向">'+
      '<button type="button" data-spin>原装走路</button>'+angles.map(([n,arrow,name])=>
        `<button type="button" data-heading="${n}" title="${name}" aria-label="原装走路 · ${name}">${arrow}</button>`).join('')+'</div>':''
    const field=(label,key,options)=>'<label>'+label+'<select name="'+key+'">'+
      options.map(([value,name])=>'<option value="'+value+'">'+name+'</option>').join('')+'</select></label>'
    const original=E.dressing.current(s,id).suit
    const work=actor.uniform&&root.BayAtelier.uniformName(id)
    const clothes=T.slots.map((key,i)=>{
      const base=row?row[i]:original[key]
      const items=[[base,row?row[i+3]:F.options[key][base]]]
      if(key==='coat'&&work)items.unshift([-1,work])
      for(const g of T.goods)if(g.key===key&&g.index!==base)items.push([g.index,g.item])
      return field(['上衣','下装','鞋履'][i],key,items)
    }).join('')
    const hair=['原有发型','银白长卷','海蓝波浪','星云双尾','蜜金双尾','鸢尾侧辫','橘红长卷','墨色双辫','紫色高马尾','海青单辫']
    const pair=s.player.look?'<button type="button" data-pair-preview aria-pressed="false">和我对坐</button>':''
    const express=root.BayExpression?.has(id)?root.BayExpression:null
    const show=express?'<button type="button" class="studioCue" data-cue aria-pressed="false">看表情</button>':''
    const choices=express?'<div class="studioMoods" role="group" aria-label="试试她的表情">'+
      Object.entries(express.buttons).map(([key,name])=>'<button type="button" data-mood="'+key+'">'+name+'</button>').join('')+
      '</div><div class="studioWords" role="status"></div>':''
    dialog.innerHTML='<div class="studioTitle"><strong></strong>'+pair+'<button type="button" data-exit>收起</button></div>'+
      '<div class="lookRoom"><div class="lookStage"></div><div class="lookChoices">'+clothes+
      field('后发','rearHair',hair.map((v,i)=>[i-1,v]))+
      field('发饰','ornament',['无','缎带','星星','花朵'].map((v,i)=>[i,v]))+
      field('取景','crop',[['full','全身'],['neck','肩颈'],['waist','腰身']])+
      '</div></div>'+compass+'<div class="lookActions">'+Object.entries(action).map(([k,v])=>
        '<button type="button" data-pose="'+k+'">'+v+'</button>').join('')+'</div>'+
      choices+'<div class="studioNote"><small>仅预览，不扣金币，保留今日穿搭。</small>'+
      (compass?'<button type="button" data-greet hidden>打招呼</button>':'')+
      show+'<button type="button" data-reset>恢复原样</button></div>'
    dialog.querySelector('strong').textContent=(staff||s.roster[id]).name+' · 动态试衣镜'
    const stage=dialog.querySelector('.lookStage')
    const together=dialog.querySelector('[data-pair-preview]')
    const note=dialog.querySelector('.studioNote small'),hint=note.textContent
    const picks=Object.fromEntries(Array.from(dialog.querySelectorAll('select'),el=>[el.name,el]))
    const spin=dialog.querySelector('[data-spin]')
    let task,heading=2,timer,paired=false
    function stop(){
      if(!timer)return
      clearInterval(timer)
      timer=null
      spin.textContent='原装走路'
    }
    const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)')
    const speak=express?.prepareMirror(dialog,id)
    function selectPose(walking){
      for(const el of dialog.querySelectorAll('[data-pose]'))el.setAttribute('aria-pressed',el.dataset.pose===task)
      if(spin){
        mark(walking)
        dialog.querySelector('button[data-greet]').hidden=!walking||reduced?.matches
      }
    }
    function walk(n,animate=false){
      paired=false
      heading=n
      task='approach'
      const stride=stage.querySelector('[data-stride]')
      if(stride){
        root.BayMotion.orient(stride,n,animate)
        selectPose(true)
        return
      }
      T.slots.forEach((key,i)=>picks[key].value=row[i])
      picks.rearHair.value=-1
      picks.ornament.value=0
      update(true)
    }
    function answer(line,play=true){
      if(paired||!express)return
      const svg=stage.querySelector('svg')
      if(!svg||svg.dataset.reaction||!svg.querySelector('[data-motion=talk] [data-attention]'))return
      const words=line||svg.dataset.mirrorLine||express.mirrorLine(id)
      svg.dataset.mirrorLine=words
      note.textContent='「'+words+'」'
      if(play)speak(svg,words)
    }
    function pose(next){
      if(task===next){
        // Once a phrase has ended, replay just the face on demand.
        if(next==='chat')answer()
        return
      }
      const stride=stage.querySelector('[data-stride]')
      task=next
      if(task!=='dine'&&task!=='chat')paired=false
      if(stride&&next==='approach')return walk(heading,true)
      if(!stride||paired||next==='dine'||reduced?.matches)return update(true)
      // Announce the player's choice now, then finish the turn on the
      // existing gait. A newer direction cancels this particular arrival.
      selectPose(false)
      root.BayMotion.orient(stride,0,true,false,()=>{
        if(dialog.open&&stride.isConnected)update(true)
      })
    }
    function crop(){
      if(!paired)root.BayPuppet.frameFigure(stage.querySelector('svg'),picks.crop.value)
    }
    function mark(active){
      for(const el of dialog.querySelectorAll('[data-heading]'))el.setAttribute('aria-pressed',active&&Number(el.dataset.heading)===heading)
    }
    // Only the same painted joints have a continuous coordinate space.
    // Let each one settle into its new live animation. No duplicate figure
    // or per-frame JS, including when the toe was still off the ground.
    const bones='[data-painting]:not([data-lower-original]) [data-bone]'
    let settling=[],costume
    function carry(){
      if(paired||task==='dine'||reduced?.matches||!stage.animate||
        stage.querySelector('.bay-seated,[data-waving]'))return
      const before=Array.from(stage.querySelectorAll(bones),el=>
        [el.dataset.bone,getComputedStyle(el).transform])
      if(!before.length)return
      const period=()=>parseFloat(stage.querySelector('[data-motion=walk]')?.style.getPropertyValue('--cast-period'))
      const step=period()
      return ()=>{
        const after=stage.querySelectorAll(bones)
        if(before.length!==after.length||before.some(([bone],i)=>bone!==after[i].dataset.bone))return
        const duration=Math.round((step||period()||1080)*.17)
        // Measure before writing. Add the difference to each *moving*
        // joint so the last frame has exactly the live gait underneath it.
        const targets=Array.from(after,part=>getComputedStyle(part).transform)
        const matrix=s=>s==='none'?new DOMMatrix():new DOMMatrix(s)
        const additive=root.DOMMatrix&&root.KeyframeEffect&&'composite' in KeyframeEffect.prototype
        before.forEach(([bone,from],i)=>{
          const to=targets[i]
          if(from===to)return
          const transform=additive?String(matrix(to).inverse().multiply(matrix(from))):from
          settling.push(after[i].animate([{transform},{transform:additive?'none':to}],{
            composite:additive?'add':'replace',
            duration:duration+(bone==='skirt'||bone==='elbow'?48:0),
            easing:'cubic-bezier(.22,.52,.34,1)'
          }))
        })
      }
    }

    // DS has a separate sprite strip. Keep the current pose while its
    // first step and turn load. Re-read the player's latest selection at
    // completion, even if they changed direction or closed the mirror.
    let warming=false
    function prepareStep(){
      selectPose(false)
      mark(true)
      if(warming)return
      warming=true
      const load=src=>{
        const image=new Image()
        image.src=src
        return image.decode()
      }
      const done=ok=>{
        warming=false
        if(!dialog.open||task!=='approach'||paired)return
        if(!ok){stop();task='wait'}
        update(true,ok)
        if(!ok)note.textContent='走路画面暂时没载入，可以再试一次。'
      }
      Promise.all(['shen_stride.png','shen_turn.png','shen_lids.png'].map(load))
        .then(()=>done(true),()=>done(false))
    }
    function update(moving=false,prepared=false){
      const settle=moving&&!(id==='shen'&&task==='approach')&&carry()
      // Sample the previous blend above, then release it before a second
      // tap adds another transform to the same joint.
      for(const animation of settling)animation.cancel()
      settling=[]
      const suit={...original}
      for(const key of T.slots){
        const index=Number(picks[key].value),g=T.product(key,index)
        if(key==='coat'&&work&&index===-1)continue
        suit[key]=index
        if(g&&index!==original[key])suit[g.tone]=g.color
      }
      const p=T.fit(actor,suit,F,!!work&&picks.coat.value==='-1')
      p.rearHair=Number(picks.rearHair.value)
      p.ornament=Number(picks.ornament.value)
      dialog.classList.toggle('together',paired)
      stage.classList.toggle('windowSeat',paired)
      if(together){
        together.setAttribute('aria-pressed',String(paired))
        together.textContent=paired?'回到单人':'和我对坐'
      }
      if(paired){
        const self={...s.player,id:'player'}
        stage.innerHTML=root.BayMotion.windowSeat(p,self,task)
        note.textContent=(staff||s.roster[id]).name+'和'+s.player.name+'的同桌预览，不扣金币。'
      }else{
        const reply=task==='chat'&&express?.mirrorLine(id,!!stage.querySelector('[data-stride]'))
        const key=[...T.slots.map(k=>picks[k].value),p.rearHair,p.ornament].join('/')
        const live=moving&&!reduced?.matches&&task!=='dine'&&key===costume&&stage.querySelector('[data-mirror-cast]')
        if(live){
          const svg=stage.firstElementChild
          express?.stop(svg)
          delete svg.dataset.mirrorLine
          root.BayCastWalk.setPose(live,task)
        }else{
          const frame=root.BayMotion.draw(p,{task,heading:moving&&!reduced?.matches?0:heading,mirror:!reduced?.matches},true)
          if(!prepared&&id==='shen'&&frame.includes('data-stride="shen"')&&Image.prototype.decode)return prepareStep()
          stage.innerHTML=frame
          costume=key
          crop()
        }
        // A pose change starts with both feet down. Reset the gesture,
        // never the independent blink inherited from the document clock.
        const action=stage.querySelector('[data-motion]')
        if(moving&&action&&(task==='chat'&&express||stage.querySelector(bones)))
          action.style.setProperty('--beat','0ms')
        note.textContent=hint
        if(reply)answer(reply,moving)
      }
      const stride=stage.querySelector('[data-stride]')
      selectPose(!!stride)
      if(settle)settle()
      if(moving&&stride&&heading&&!reduced?.matches){
        const aim=heading
        root.requestAnimationFrame(()=>{
          if(stride.isConnected&&task==='approach'&&heading===aim)root.BayMotion.orient(stride,aim,true)
        })
      }
    }
    const cue=dialog.querySelector('[data-cue]')
    let preview
    function showMood(mood){
      const line=mood==='listen'?express.mirrorLine(id):express.sample(id,mood)
      const svg=stage.querySelector('svg')
      express.play(svg,id,mood,line,true)
      for(const b of dialog.querySelectorAll('[data-mood]'))b.setAttribute('aria-pressed',b.dataset.mood===mood)
      dialog.querySelector('.studioWords').textContent=line?'「'+line+'」':'眨一下眼，再看看你。'
    }
    function previewFace(active){
      if(!cue)return
      dialog.classList.toggle('cueMode',active)
      const label=active?'看表情':'动态试衣镜'
      dialog.setAttribute('aria-label',label)
      dialog.querySelector('strong').textContent=(staff||s.roster[id]).name+' · '+label
      cue.setAttribute('aria-pressed',String(active))
      cue.textContent=active?'回到试衣':'看表情'
      if(active){
        preview={task,paired,crop:picks.crop.value}
        task='wait';paired=false;picks.crop.value='neck'
        update()
        const svg=stage.querySelector('svg'),eye=svg.querySelector('[data-attention]')
        if(eye?.getScreenCTM()&&getComputedStyle(eye).display!=='none'){
          // Existing eye and lip anchors also describe the scale of the
          // painted face. Bound the crop so small faces read clearly without
          // losing the silhouette of a larger head. Only the camera changes.
          const {width,height,inset,roots,lips}=root.BayAttention
          const centre=new DOMPoint(width/2,height/2).matrixTransform(svg.getScreenCTM().inverse().multiply(eye.getScreenCTM()))
          const gap=lips[id][1]-roots[id][1]-inset-height/2
          const span=Math.max(27,Math.min(45,Math.round(18+gap*.36)))
          svg.setAttribute('viewBox',[centre.x-span/2,centre.y-span*16/35,span,span].join(' '))
        }
        note.textContent='表情预览，不发送消息。'
        showMood('listen')
      }else if(preview){
        task=preview.task;paired=preview.paired;picks.crop.value=preview.crop
        preview=null
        update()
      }
    }
    function reset(){
      if(preview)previewFace(false)
      paired=false
      for(const key of T.slots)picks[key].value=original[key]
      if(work)picks.coat.value=-1
      picks.rearHair.value=-1
      picks.ornament.value=0
      picks.crop.value='full'
      heading=2
      task='wait'
      update()
    }
    dialog.addEventListener('change',e=>{
      if(e.target===picks.crop){crop();return}
      stop()
      update()
    })
    dialog.addEventListener('click',e=>{
      e.stopPropagation()
      const d=e.target.closest('button')?.dataset
      if(!d)return
      const turning=!!timer
      stop()
      if(d.exit!==undefined)dialog.close()
      else if(d.cue!==undefined)previewFace(!preview)
      else if(d.mood&&preview)showMood(d.mood)
      else if(d.reset!==undefined)reset()
      else if(d.pairPreview!==undefined){
        paired=!paired
        if(paired&&task!=='chat')task='dine'
        update()
      }
      else if(d.greet!==undefined){
        const sprite=stage.querySelector('[data-stride]')
        if(sprite){
          heading=0
          root.BayMotion.orient(sprite,0,true,true)
          mark(true)
        }
      }
      else if(d.heading!==undefined)walk(Number(d.heading),true)
      else if(d.spin!==undefined&&!turning){
        walk(0)
        if(root.matchMedia('(prefers-reduced-motion: reduce)').matches)return
        spin.textContent='停止转向'
        let index=0
        timer=setInterval(()=>{
          index=(index+1)%angles.length
          walk(angles[index][0],true)
          if(index===0)stop()
        },1250)
      }
      else if(d.pose)pose(d.pose)
    })
    dialog.addEventListener('close',()=>{
      stop()
      dialog.remove()
      if(!document.querySelector('.lookStudio[open]'))document.body.classList.remove('inMirror')
    },{once:true})
    reset()
    document.body.append(dialog)
    dialog.showModal()
    document.body.classList.add('inMirror')
    if(face)previewFace(true)
  }
  function preview(player,id){
    return id==='tote'?{coat:player.coat,look:{...F.dress(player.look,player.coat),bag:4}}:T.tryOn(player,T.find(id),F)
  }
  function store(s,offer,here,receipt='',selection){
    const rack=s.floor.retail[T.site].rack,p=s.player
    const all=[...T.goods,{item:offer.item,id:'tote',price:offer.price,detail:'蓝鲸刺绣和绳提手'}]
    const selected=all.find(g=>g.id===selection)||all[E.weather(s)==='雨'?0:1]
    const {id,item,price}=selected
    const stock=g=>g.id==='tote'?offer.stock:rack[g.id]
    const owned=g=>T.owns(p,g)
    const canBuy=offer.staff&&stock(selected)&&p.cash>=price
    const why=owned(selected)?'已收入衣柜':!offer.staff?'打烊了 · 09:30 开门':!stock(selected)?'等待补货':p.cash<price?'零钱不足':'买下 · '+price+' 金币'
    const assortment=all.map(g=>{
      const q=preview(p,g.id)
      const icon=g.id==='tote'?F.draw(q,false,art=>art.tote).replace('0 0 100 122','48 73 28 33'):F.sample(q,g.key)
      return `<button class="fabricChoice" type="button" data-try-piece="${g.id}" aria-pressed="${id===g.id}">
        ${icon}<b>${g.id==='tote'?'鲸鱼帆布包':g.item}</b><small>${owned(g)?'已购 · ':g.price+' 枚 · '}${stock(g)?'余 '+stock(g):'售罄'}</small></button>`
    }).join('')
    const next=s.floor.jobs[T.site]?.find(j=>j.garments)
    return `<section class="tailorShop" data-selection="${id}">
      ${here&&offer.staff&&!receipt?'<small data-greeting>'+offer.staff.name+'说「'+E.presence.callName(p)+'，试试'+item+'怎么样？」</small>':''}
      <div class="railTitle"><button type="button" data-show-rail>试穿全部 7 款 ↓</button><span>零钱 ${p.cash} 枚</span></div>
      <section class="tailor">
        <button type="button" data-zoom-art aria-label="放大试穿效果">${F.draw(preview(p,id))}</button>
        <div><strong>${id==='tote'?'鲸鱼帆布包':item}</strong>
          <small>${receipt||selected.detail+' · '+(selected.sky||'日常')+(selected.occasion?' / '+T.occasions[selected.occasion]:'')}</small>
          ${!here?'<small>到店后可购买，试穿免费。</small>':owned(selected)?
            '<button type="button" class="primary" data-dress-piece="'+id+'">'+(id==='tote'?'背上帆布包':'穿上这件')+'</button>':
            '<button type="button" class="primary" data-purchase-piece="'+id+'" data-expected="'+item+'/'+price+'" '+(canBuy?'':'disabled')+'>'+why+'</button>'}
          ${here?'<button type="button" data-action="fitting">搭配衣服</button>':''}</div>
      </section>
      <div class="clothGrid">${assortment}</div>
      <small>${offer.staff?'<button data-npc="'+offer.staff.id+'">秀姐当班</button>':'营业时间 09:30–19:30'} · 营业额 ${offer.sales} 枚 ${next?' · '+E.clock(next.end)+' 上架新衣':''}</small>
    </section>`
  }
  root.BayFitting={person,portrait,names,store,summary,preview,mirror}
})(globalThis)
