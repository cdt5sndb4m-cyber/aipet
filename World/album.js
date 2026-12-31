// 合影以当时的时钟、天气与两套装扮重新排版。不读取当前房间或试衣镜。
(function(root){
  'use strict'
  const E=BayWorld,F=BayFaces,C=E.city,T=BayTailor
  const camera='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2Z"/><circle cx="12" cy="13" r="4"/><path d="M18 10h2"/></svg>'
  const seal=`<svg width="56" height="56" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" aria-hidden="true">
    <circle cx="28" cy="28" r="25"/><circle cx="28" cy="28" r="22" stroke-dasharray="1 3"/>
    <path d="M11 34q5-3 11 0t11 0t11 0m-29 5q4-2 9 0t9 0t8 0M21 33l3-13h8l3 13M22 20h12m-9-1v-5h6v5m-8-5 5-4 5 4m-9 10h8m-9 4h10M10 22l9-4m-5 7 5-3m17-4 8 3m-8 1 4 2"/>
  </svg>`
  function link(s,id){
    const photos=s.player.photos||[]
    if(!id)return `<button class="story-link photoBook" data-photos=""><span>双人相册 · ${photos.length} 张<small>${photos.length?'上一张在'+C.sites[photos.at(-1).site].title:'当面认识街坊，趁有空一起合影'}</small></span>${camera}</button>`
    const n=photos.filter(p=>p.id===id).length
    const why=E.encounters.reason(s,id)
    const here=E.encounters.visible(s,id)
    const hint=here?why||'现在可以一起拍张照':'见面时再一起拍照吧'
    return `<div class="photoLinks"><button type="button" data-photos="${id}">${camera} 合照 · ${n}</button>
      ${why?'<small>'+hint+'</small>':'<button class="primary" type="button" data-shutter="'+id+'">一起拍照</button>'}</div>`
  }
  function print(s,pic){
    const {id,site,player,sky,time,stock,wall,rack}=pic
    const b=C.sites[site],other=s.roster[id]
    // Rebuild the empty set with the stock as it was at the shutter.
    // Nobody from today's shift should appear behind the two sitters.
    const scene=b.kind==='shop'||b.bazaar||b.orchard?
      BayVenue.render(b,time%1440,sky==='雨',stock,[],wall,false,[],rack):
      BayRoomArt(b,time%1440,sky==='雨',stock,false,wall,rack)
    const body=BayFitting.person(s,id,pic)
    const friend=body?F.draw(body):'<img alt="" src="'+other.picture+'">'
    return {body,html:`<span class="photoScene">${scene}</span>
          <span class="photoPair"><span>${F.draw(player)}</span><span>${friend}</span></span>`}
  }
  function view(s,filter,index=0){
    const pics=(s.player.photos||[]).filter(p=>!filter||p.id===filter).reverse()
    const pic=pics[index],all=filter?'<button data-photos="">全部照片</button>':''
    if(!pic)return `<div class="emptyRoll">${camera}<h3>还没一起拍过照</h3>
      <p>当面打过招呼后，在同一个公共场所打开对方的近况，点「一起拍照」。赴约的时候也能拍。</p>
      <small>忙着吃饭、试衣或赶路时，等一会儿再问吧。值班时只能趁刚认识的空隙拍照。</small>${all}</div>`
    const {id,site,player,sky}=pic
    const b=C.sites[site],other=s.roster[id],{body,html}=print(s,pic)
    const label=player.name+'和'+other.name+'在'+b.title+'的合照'
    const outfit=E.encounters.style(player).wearing.join(' · ')
    const theirs=body?T.names(pic.suit,F,id).join(' · '):'自带立绘'
    const flip=(pos,text)=>`<button type="button" data-photos="${filter}" data-page-index="${pos}" ${!pics[pos]?'disabled':''}>${text}</button>`
    const switcher=filter?all:'<button data-photos="'+id+'">只看和'+other.name+'的</button>'
    const ask=E.encounters.visible(s,id)?'<button data-ask-look="'+id+'">聊聊穿搭</button>':
      pic===E.encounters.latest(s,id)?'<button data-ask-photo="'+id+'">聊聊这张</button>':''
    return `<article class="photoSheet" data-close="false">
      <figure class="photoPrint">
        <button class="photoWindow" type="button" data-photo-crop aria-label="${label}，切换全身和近景" aria-pressed="false">
          ${html}
          <span class="photoCrop">看近景　⤢</span>
        </button>
        <figcaption><div><h3>${b.title}</h3><small>${b.address}　·　${pic.date}　${sky}</small></div>${seal}</figcaption>
      </figure>
      <div class="photoClothes"><div><b>${player.name}</b><small>${outfit}</small></div><div><b>${other.name}</b><small>${theirs}</small></div></div>
      ${root.BayEntry?.album(s,pic)||''}
      <nav class="photoNav" aria-label="翻看合照"><div>${flip(index+1,'‹ 上一张')}<small aria-live="polite">${index+1} / ${pics.length}</small>${flip(index-1,'下一张 ›')}</div><div>${switcher}${ask}</div></nav>
    </article>`
  }
  root.BayAlbum={view,link,print}
})(globalThis)
