// 货架、试衣镜、人物手账复用同一套裁片。试穿只生成临时预览。
(function(root){
  'use strict'
  const F=BayFaces,T=BayTailor,E=BayWorld,C=BayCity
  function person(s,id){
    if(!s?.dressers?.[id])return null
    const p=s.roster[id],base=p?BayIdentity.local(p):{id,...F.staffLook(C.staff.findIndex(n=>n.id===id))}
    if(!base)return null
    const current=E.dressing.current(s,id)
    return T.fit(base,current.suit,F,current.uniform)
  }
  const names=suit=>T.slots.map(k=>F.options[k][suit[k]]).join(' · ')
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
    return `<details class="theirClothes">
      <summary>随身衣柜 · ${T.styles[w.style]}<small>${now.sky}天 · ${T.occasions[now.occasion]}　${names(now.suit)}</small></summary>
      <div class="tailorHistory">${pieces||'<small>还没有添置新衣，今天穿的是自带款。</small>'}</div>
      <small>偏爱${T.styles[w.style]}和<span style="color:${F.palettes.dye[w.tint]}"> ● </span>${['朱红','松绿','靛蓝','莓果','葡萄','蜜橘','夜灰','湖蓝'][w.tint]}。 ${now.trial?'正在试穿，尚未结账。':last?'从织岸买回了 '+w.receipts.length+' 件。':'会留足饭钱再逛店。'}</small>
    </details>`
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
  root.BayFitting={person,names,store,summary,preview}
})(globalThis)
