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
  function manifest(pier){
    const q=X.readPier(pier)
    if(!q)return ''
    const dock=q.phase==='market'?'银沙鱼市轮供':q.minutesLeft?'装车中 · 约 '+q.minutesLeft+' 分钟后发车':
      q.pending?'等车来取':q.road?'送货途中':q.stock?'冷库在售':'暂无现货'
    const lines=q.orders.map(l=>label(l.site)+' '+l.units+' 包').join('、')
    return `<div class="wharfBill"><b>渡轮码头 · ${dock}</b>
      ${q.closed?'<small>今天休渔，只送前期存货</small>':''}
      ${q.phase==='market'?'':`<small>可订 ${q.stock} 包　待装 ${q.pending} 包　在途 ${q.road} 包</small>`}
      ${lines?'<small>送往 '+esc(lines)+'</small>':''}</div>`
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
        ${manifest(report.pier)}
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
  function card(z,v,t,online=false){
    const clock=root.BayWorld.clock
    const {a,b,host,guest,at,leave,fire,end,back,talks,meals}=v
    const dinner=host!==-1
    if(![a,b,host,at,talks,meals,t].every(Number.isSafeInteger)||!z.locals[a]||!z.locals[b]||
      dinner&&(![a,b].includes(host)||![a,b].includes(guest)||![leave,fire,end,back].every(Number.isSafeInteger)))return ''
    const h=z.locals[dinner?host:a],p=z.locals[dinner?guest:b]
    const tag=online?'div':'button'
    const live=dinner?t>=leave&&t<back:t<at+3
    const note=!dinner?t<at+3?'在集市聊天':'在集市碰了面':
      t<leave?'约好晚饭':t<fire?'正在赴约':t<fire+9?'在炒菜':t<fire+10?'上菜了':
      t<end?'同桌吃饭':t<back?'饭后回家':'吃过晚饭'
    const why=dinner?(v.gift?h.name+'请客':'各带一篮')+' · 同桌 '+meals+' 次':'见面 '+talks+' 次'
    const link=!dinner&&live?'data-site="'+z.market+'"':'data-room="'+h.room+'"'
    const face=p=>BayFaces.draw({id:'city'+p.ix,...C.appearance(p.ix)},true)
    return `<${tag} class="visitCard" ${online?'':link} ${live?'data-live':''}>
      <span class="twoFaces">${face(h)}${face(p)}</span>
      <span><b>${h.name} · ${p.name}</b><small>${z.name}　${clock(dinner?fire:at)}<i> · </i><span>${why}</span></small></span>
      <strong>${note}</strong></${tag}>`
  }
  function recent(rows,t){
    const active=v=>v.host<0?t<v.at+3:t>=v.leave&&t<v.back
    return rows.sort((a,b)=>Number(active(b))-Number(active(a))||Number(b.host>=0)-Number(a.host>=0)||b.at-a.at)
  }
  function fair(q,here,cash,online=false,held=0,walk=null){
    const z=C.zones[q.n]
    if(!z?.n||!Number.isInteger(q.stock)||q.stock<0||q.stock>46||![1,2,3].includes(q.price))throw Error('集市报价无效')
    const time=t=>String(Math.floor(t%1440/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
    const link=online?'data-stop-at':'data-site'
    const info=q.run?`${esc(q.run.units)} 篮在途 · ${time(q.run.until)} 上架`:'11:00、16:50 从果蔬站发货'
    const price=q.stock===0?'暂时售罄':q.price===1?'丰收价':q.price===3?'余货紧张':'今日菜价'
    const entries=q.history.slice().reverse().map(e=>{
      const name=e.who===-1?C.sites[z.orchard].title:e.who===-2?'顾客':z.locals[e.who]?.name
      const who=!online&&z.locals[e.who]?`<button data-room="${z.locals[e.who].room}">${esc(name)}</button>`:esc(name)
      return `<small><time>${time(e.at)}</time>${who}${e.who===-1?'送来':('花 '+esc(e.cost)+' 枚买走')} ${esc(e.units)} 篮</small>`
    }).join('')
    const disabled=!q.stock||cash<q.price||held>=3
    const now=q.now,visits=Array.isArray(q.visits)?recent(q.visits.slice(0,13),now):[]
    return `<section class="baySupply fair" data-fair="${z.n}">
      <div class="supplyTitle"><b>${C.sites[z.market].title}</b><span>自助结账</span></div>
      <div class="fairPrice"><div><strong>时蔬篮</strong><small>${price}${q.stock?' · '+q.price+' 枚':''}</small></div><b>${q.stock} <small>篮</small></b></div>
      <small class="fairRoute">${info}</small>
      ${q.rack?`<details class="theirClothes"><summary>织岸代售摊 · 本区街坊已购 ${esc(q.garments)} 件</summary>
        <small>午班车到货，街坊买好菜后挑衣服。完整试衣镜在钟楼大道 9 号。</small>
        <div class="tailorHistory">${BayTailor.goods.map(g=>'<div>'+BayFaces.sample(BayTailor.tryOn({look:BayFaces.wardrobe,coat:0},g,BayFaces),g.key)+'<span>'+g.item+'</span><small>余 '+esc(q.rack[g.id])+' 件</small></div>').join('')}</div>
        <button ${link}="zhonglou9">去织岸总店</button></details>`:''}
      ${q.short?'<small>缺货 '+esc(q.short)+' 户 · 下一趟增配</small>':''}
      <div class="supplyNotes">${entries||'<small>等今天的第一车菜。</small>'}</div>
      <div class="fairTotals"><span>售出 ${esc(q.sold)} 篮</span><span>街坊备餐 ${esc(q.cooked)} 份</span></div>
      <div class="fairLinks"><button ${link}="${z.orchard}">看果蔬站</button>
        ${walk?`<button class="primary" data-depart="${z.market}">步行 ${walk} 分钟</button>`:here?`<button class="primary" ${online?'data-trade="buy"':'data-greens="'+z.market+'"'} data-expected="时蔬篮/${q.price}" ${disabled?'disabled':''}>${!q.stock?'等补货':held>=3?'菜篮已满':cash<q.price?'零钱不足':'买一篮 · '+q.price+' 枚'}</button>`:
          `<button ${link}="${z.market}">集市路线</button>`}</div>
      ${online?'':held?`<button class="bayDepot" data-room="boli88_2102">随身 ${held} / 3 篮 · 回家做饭 <b>›</b></button>`:'<small>买菜后可以回海湾公寓 2102 室做饭</small>'}
      ${visits.length?card(z,visits[0],now,online):''}
    </section>`
  }
  root.BayMarket={fair,board,tag,crew,local,card,recent,manifest}
})(globalThis)
