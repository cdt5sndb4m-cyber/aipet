// A street gesture never replaces the journey. The current map can
// discover it, the journal can remember it, neither can replay an input.
(function(root){
  'use strict'
  const E=BayWorld,T=E.teaTrail,C=E.city,A=BayTeaActing,shop=C.sites[T.shop]
  const keeper=T.keeper
  const art=(box,inside)=>'<svg aria-hidden="true" viewBox="'+box+'">'+inside+'</svg>'
  const kettleIcon=()=>art('-24 -5 45 43','<g transform="scale(1 1.28125)">'+A.piece('brass')+'</g>')
  const cup=()=>art('-17 -13 34 26','<g transform="scale(1 1.28125)">'+A.piece('china')+'</g>')
  const button=(step,close,name,what,verb,icon)=>'<button type="button" class="teaPrompt" data-tea="'+step+'" data-close="'+close+'">'+
    icon+'<span>'+name+'<small>'+what+'</small></span><b>'+verb+'</b></button>'
  function prompt(s,ms){
    const encounter=T.wave(s,ms)
    if(encounter){
      const {close,name,counter,street,nod}=encounter
      return {id:'wave-'+close+name+nod+counter,html:()=>button('wave',close,name,counter?'刚收好摊':street+' · 迎面走来',nod?'点点头':'挥挥手',kettleIcon())}
    }
    const r=s.player.tea
    if(T.returnVisit(s))return {id:'meet-'+r.first.close,html:()=>button('meet',r.first.close,keeper.name+'认出了你',
      '那把壶还在','打个招呼',cup())}
    const missed=T.missed(s,ms)
    if(missed)return {id:'passed-'+missed,passed:true,html:()=>'<small class="teaPassed">'+missed+'上，刚有个提茶壶的人从身旁走过。</small>'}
    return BayLantern.prompt(s,ms)
  }
  // Leave a mounted button alone during pointer-down and focus. An
  // expired button is also checked by the engine against its own clock.
  function fill(el,cue){
    const key=cue?.id||''
    if(el.dataset.prompt===key)return
    el.dataset.prompt=key
    el.hidden=!key
    el.innerHTML=cue?cue.html():''
  }
  function slot(s){
    const cue=prompt(s,E.real.subminute(s))
    return '<div class="teaSlot" data-prompt="'+(cue?.id||'')+'"'+(cue?'':' hidden')+'>'+
      (cue?cue.html():'')+'</div>'
  }
  function pocket(s){
    const r=s.player.tea
    if(!r)return ''
    const title=r.met?'周姨的茶壶':T.title(s)
    return '<button type="button" class="story-link teaLink" data-tea="memory"><span>'+title+
      '<small>'+r.first.street+' · 木牌的背面</small></span>'+kettleIcon()+'</button>'
  }
  const where=x=>x.counter?shop.title+'门前':x.street
  const playerLine=x=>x.nod?'你双手都占着，冲她点了点头。':'你朝她挥了挥手。'
  const photo=x=>E.clock(x.at)+'　'+x.sky
  function memory(s){
    const {first:x,met,again}=s.player.tea
    const first=playerLine(x)+(x.sky==='雨'?'雨伞下，她把壶往上一提。':'她拨了一下壶把上的牌子。')
    return '<div class="teaPage teaDiary"><div class="teaStill">'+art('-25 -6 50 49',
      '<g transform="scale(1 1.28125)">'+A.kettle({back:true})+'</g>')+'</div>'+
      '<div class="teaText"><small>'+where(x)+' · '+photo(x)+'</small><h3>木牌的背面</h3>'+
      '<p>'+first+'「收摊了」翻了个面，变成「明天见」。</p>'+
      (met?'<b>'+keeper.name+' · '+shop.title+' '+photo(met)+'</b><p>「'+T.reply(s)+'」</p>':
        '<p>下次去礁石茶摊，认认柜台上的壶吧。</p>')+
      (again?'<small>'+where(again)+' · '+photo(again)+'　又遇见了。她朝你点点头。</small>':'')+
      '<button data-site="'+T.shop+'">看看礁石茶摊</button></div></div>'
  }
  function rain(){
    const strokes=Array.from({length:85},(_,i)=>{
      const x=(i*829+37*i*i)%930-78,y=(i*463+13*i*i)%517-12
      return 'M'+x+' '+y+'l-3 '+(7+i%14)
    }).join('')
    return '<svg class="teaRain" viewBox="0 0 768 512" aria-hidden="true">'+
      '<path stroke="#d3ecff" opacity=".52" fill="none" stroke-linecap="round" d="'+strokes+'"/>'+
      '<path stroke="#fff" opacity=".32" transform="translate(43 -24)" stroke-width="1.75" d="'+strokes+'"/></svg>'
  }
  const host=s=>BayFitting.person(s,keeper.id)||{id:keeper.id,...BayFaces.staffLook(C.staff.indexOf(keeper))}
  function figures(s,x,meet,again,age){
    const rain=x.sky==='雨'&&!meet
    const person=host(s)
    const actor=(model,side,part,basket=false)=>'<div class="teaActor '+side+'">'+
      BayMotion.draw(model,{mode:'talk',basket,teaAct:{part,age,rain,line:part==='meet'?T.reply(s):''}},true)+'</div>'
    return actor({...s.player,id:'player'},'teaMe',meet?'listen':x.nod?'nod':'wave',!!s.player.trip?.potluck)+
      actor(person,'teaHost',meet?'meet':again?'again':'turn')
  }
  const coast=x=>x.street==='滨海步道'?'sea':x.street==='潮汐路'?'lane':'pier'
  function instant(s,step,ms){
    const r=s.player.tea,meet=step==='meet',again=step==='again'
    const x=meet?r.met:again?r.again:r.first
    if(!x)return memory(s)
    const age=Math.max(0,Math.round(T.since(s,x,ms))),rainy=x.sky==='雨'
    const trip=s.player.trip,place=meet?shop.title:where(x)
    const spill=meet?'day':coast(x)
    const first=!again&&!meet
    const heading=meet?keeper.name+'把壶提了起来':again?x.name+'朝你点点头':x.name
    const line=meet?'「'+T.reply(s)+'」':playerLine(x)+(again?'这回没有翻牌，只有壶把上的小木牌轻轻一晃。':
      rainy?'她把伞往肩上一靠，提了提壶。':'她伸出手指，拨了拨壶上的木牌。')
    const button=meet?'<button class="primary" data-site="'+T.shop+'">看看今天的茶</button>':
      '<button class="primary" data-action="close">'+(trip?'继续走 · '+E.clock(trip.until)+' 到'+C.sites[trip.to].title:'回到街上')+'</button>'
    const detail=first?'<div class="teaInsert" aria-hidden="true">'+
      art('-23 -6 51 52','<g transform="scale(1 1.28125)">'+A.kettle({turn:true})+'</g>')+'</div>':''
    return '<div class="teaPage" data-step="'+step+'" style="--tea-age:-'+age+'ms">'+
      '<div class="teaScene" data-sky="'+x.sky+'" data-way="'+spill+'"><div class="teaCut">'+
        '<div class="teaBackground"></div>'+figures(s,x,meet,again,age)+
        (rainy?rain():'')+'</div>'+detail+
        '<button type="button" data-tea="lens" aria-pressed="false">看近景</button></div>'+
      '<div class="teaText"><small>'+place+' · '+photo(x)+'</small><h3>'+heading+'</h3><p>'+line+'</p>'+
        (first?'<div class="teaTwo" aria-label="木牌从收摊了翻到明天见"><strong>收摊了</strong><strong>明天见</strong></div>':'')+
        (meet?'<small>柜台前打了个招呼 · 还没有点茶</small>':
          trip?'<small class="teaJourney">你还在去'+C.sites[trip.to].title+'的路上</small>':'')+
        button+(x.counter?slot(s):'')+'</div></div>'
  }
  // This view follows a successful purchase. There is no separate
  // payment or event on the animation's last frame, or on dismissal.
  function served(s){
    const sale=s.player.items.at(-1)
    if(!T.atStall(s)||sale?.site!==T.shop||sale.time!==s.now||sale.clerk!==keeper.name)return ''
    const rain=E.weather(s)==='雨',line=rain?'趁热，暖暖手。':'慢些喝，先尝尝这点咸。'
    const actor=BayMotion.draw(host(s),{mode:'talk',teaAct:{part:'pour',age:0,line}},true)
    return '<div class="teaPage" data-step="serve" style="--tea-age:0ms">'+
      '<div class="teaScene" data-way="bar"><div class="teaCut">'+
        BayArcade.wall('tea',s.now%1440,rain)+'<div class="teaActor teaHost">'+actor+'</div></div>'+
        '<button data-tea="lens" aria-pressed="false">看手上</button></div>'+
      '<div class="teaText"><small>'+keeper.name+' · '+E.clock(sale.time)+'　'+E.weather(s)+'</small>'+
        '<h3>一杯'+sale.item+'</h3><p>「'+line+'」</p>'+
        '<small>已付 '+sale.price+' 金币 · 还剩 '+s.player.cash+' 金币</small>'+slot(s)+
        '<button data-action="bag" class="primary">查看口袋</button>'+
        '<button data-site="'+T.shop+'">回到柜台</button></div></div>'
  }
  function mount({state,modal,act,render}){
    const dialog=document.getElementById('dialog'),map=document.getElementById('teaMoment')
    function tick(){
      const s=state(),p=s.player
      if(!p?.look||(!p.trip&&!p.teapotPass&&p.site!==T.shop&&p.site!==E.lantern.tower)){
        if(!map.hidden)fill(map,null)
        return
      }
      const cue=prompt(s,E.real.subminute(s))
      // Keep the map clear after passing. Only the journal or the stall
      // holds a brief trace, and no greeting can be claimed from it.
      fill(map,cue?.passed?null:cue)
      for(const slot of document.querySelectorAll('.teaSlot'))fill(slot,cue)
    }
    function show(step){
      const s=state()
      if(!s.player.tea)return
      const html=step==='memory'?memory(s):instant(s,step,E.real.subminute(s))
      modal(step==='memory'?'口袋里的记忆':step==='meet'?'礁石茶摊':'路上见',html)
      dialog.scrollTop=0
      dialog.querySelector('.teaText button')?.focus({preventScroll:true})
    }
    function click(el){
      const {tea,close}=el.dataset
      if(!tea)return false
      if(tea==='lens'){
        const scene=el.closest('.teaScene'),near=scene.dataset.close!=='true'
        scene.dataset.close=String(near)
        el.setAttribute('aria-pressed',String(near))
        el.textContent=near?(scene.dataset.way==='bar'?'看柜台':'看全身'):(scene.dataset.way==='bar'?'看手上':'看近景')
      }else if(tea==='memory')show(tea)
      else{
        const step=tea==='wave'&&state().player.tea?'again':tea
        try{act('teapot',{step:tea,close:Number(close)},'player')}
        catch(err){tick();throw err}
        render()
        show(step)
      }
      return true
    }
    function refresh(){
      const page=dialog.open&&dialog.querySelector('.teaPage')
      if(!page)return false
      if(page.dataset.step){
        // Keep the animation and focus alive through a minute boundary.
        const trip=state().player.trip
        const go=page.querySelector('[data-action="close"]')
        if(go&&!trip){
          go.textContent='回到街上'
          page.querySelector('.teaJourney')?.remove()
        }
      }
      return true
    }
    return {tick,click,refresh}
  }
  root.BayTea={mount,pocket,slot,instant,memory,served,rain,host}
})(globalThis)
