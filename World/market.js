// 店铺、门牌和联机商铺共用同一份只读行情。
(function(root){
  'use strict'
  const X=BaySupply,C=BayCity
  const label=site=>Object.hasOwn(C.sites,site)?C.sites[site].title:'途中'
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  function crew(workers,online=false){
    if(!workers)return []
    if(!Array.isArray(workers)||workers.length!==4)throw Error('供货人员无效')
    return workers.map((p,i)=>{
      const [name,role]=X.roles[i]
      if(p.name!==name||p.id!=='supply'+i||!['fetch','write','carry','approach','serve'].includes(p.task))throw Error('供货人员无效')
      if(p.trip){
        const {from,to,since,until}=p.trip
        if(!X.sources.flat().concat('xingang70',X.food).includes(from)||!X.sources.flat().concat('xingang70',X.food).includes(to)||
            from===to||!Number.isSafeInteger(since)||!Number.isSafeInteger(until)||until<=since||
            until-since!==C.duration(C.route(from,to),false)*60000&&online)throw Error('配送行程无效')
      }else if(!Object.hasOwn(C.sites,p.site))throw Error('采购地点无效')
      return {...p,name,role,coat:[2,3,1,0][i],look:{...BayFaces.defaults,shape:i%3,extra:(i+2)%4,hair:(3-i),skin:i%3,color:i}}
    }).filter(p=>p.mode!=='rest')
  }
  function local(s){
    return s.floor?.supply?crew(X.people(s.floor.supply,s.now)):[]
  }
  function tag(s){
    if(!s)return ''
    return `<div class="bayRecipe"><b>${s.alt?'替代菜 · '+esc(s.base)+' 暂停':'当批用料 · '+X.raw[s.kind]}</b>
      <small>后厨　谷蔬 ${esc(s.stock[0])}　海产 ${esc(s.stock[1])}　配送 ${esc(s.road)} 包</small>
      ${s.batch?'<small>已配料 '+esc(s.batch)+' 份 · 等待上架</small>':''}
      ${s.note?'<strong>'+esc(s.note)+'</strong>':''}</div>`
  }
  function scene(sea){
    const sky='<circle cx="107" cy="19" r="11" fill="#ffedab"/><path d="M0 38L30 17L48 28L72 12L120 35L146 19V61H0" fill="#559691"/>'
    const fields='<path d="M0 37Q19 25 54 34T144 30V68H0" fill="#81aa5c"/><path d="M0 45Q39 31 72 42T144 34V70H0" fill="#d4ba57"/><path d="M0 52Q32 38 92 50T144 44V70H0" fill="#3e8656"/><path d="M0 61Q40 49 88 58T145 51" fill="none" stroke="#9ebe58" stroke-width="6"/><path d="M31 22H53V36H31Z" fill="#ffe6ae"/><path d="M25 23L42 10L59 23Z" fill="#b55339"/><path d="M39 27h6v9h-6" fill="#894b36"/>'
    const boat='<path d="M0 34H144V68H0" fill="#307b94"/><path d="M6 44H30M11 56H41M91 43H119M83 58H138" stroke="#8dd3c3" stroke-width="3"/><path d="M58 9V44" stroke="#563948" stroke-width="3"/><path d="M61 11L82 35H61Z" fill="#fff2cb"/><path d="M53 19V35H39Z" fill="#f1b250"/><path d="M28 38H89L77 49H39Z" fill="#b14a34"/><path d="M31 40H85" stroke="#ffe1a0" stroke-width="3"/>'
    return `<svg viewBox="0 0 144 66" aria-hidden="true"><path fill="${sea?'#9cd6d5':'#a9dacc'}" d="M0 0H144V66H0Z"/>${sky}${sea?boat:fields}</svg>`
  }
  function board(report,fund,clock,online=false){
    if(!report)return ''
    const {workers,origin,cargo,history}=report
    const driver=workers[3],trip=driver.trip
    const link=site=>`${online?'data-stop-at':'data-site'}="${site}"`
    const boxes=cargo.reduce((a,b)=>a+b.units,0)
    const loaded=cargo.filter(b=>b.loaded).reduce((a,b)=>a+b.units,0)
    const farms=X.sources[report.source===1?1:0].map((id,i)=>`<button ${link(id)}>${scene(i)}<span>${X.raw[i]} <b>${esc(origin[i])} 包</b></span>
        <small>${X.roles[i][0]} · ${report.source===1?label(id):i?'渡轮码头':'云上梯田'}</small></button>`).join('')
    const log=history.slice(-3).reverse().map(e=>`<small><time>${clock(e.at).slice(0,5)}</time>${esc(e.text)}</small>`).join('')
    return `<section class="baySupply">
      <div class="supplyTitle"><b>海湾食材行</b><span>周转金 ${esc(fund)} 枚</span></div>
      <div class="origins">${farms}</div>
      <div class="freight"><strong>${trip?'陆行 → '+label(trip.to):boxes?'陆行 · '+esc(driver.label):'陆行在新港仓库待命'}</strong>
      <small>${trip?clock(trip.until).slice(0,5)+' 到达 · ':''}${boxes?'已取 '+esc(loaded)+' / '+esc(boxes)+' 包':'采购员苏棠 · 累计 '+esc(report.runs)+' 趟'}</small></div>
      <button class="bayDepot" ${link('xingang70')}>新港仓库 · 可领谷蔬 ${esc(report.depot)} 包 <b>›</b></button>
      <div class="supplyNotes">${log||'<small>清晨 04:05 第一批收成入库。</small>'}</div>
      <details><summary>收支与运单</summary>
        <small>累计采购和运费 ${esc(report.paid)} 枚，租金与餐费回流 ${esc(report.returned)} 枚。</small>
        ${workers.map((p,i)=>`<small>${X.roles[i][0]} · ${X.roles[i][1]} · ${esc(p.label)} · ${esc(p.cash)} 枚</small>`).join('')}
        ${cargo.map(l=>`<small>${l.loaded?'配送中':'待取货'} · ${label(l.site)}　${X.raw[l.kind]} × ${esc(l.units)}</small>`).join('')}
      </details>
    </section>`
  }
  root.BayMarket={board,tag,crew,local}
})(globalThis)
