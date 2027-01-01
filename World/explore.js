(function(root){
  'use strict'
  const E=BayWorld,C=E.city,P=E.presence
  const skyline=`<svg viewBox="0 0 180 126" aria-hidden="true">
    <circle cx="125" cy="38" r="25" fill="#ffe19a"/>
    <path d="M0 99 Q47 60 86 82 T180 60V128H0Z" fill="#88b2a0"/>
    <path d="M0 117 Q37 75 78 100 T180 86V127H0Z" fill="#3c807e"/>
    <path d="M74 94 L81 42H100L106 94Z" fill="#fff4d6"/>
    <path d="M78 63H102L104 77H76Z M73 42V37H108V42Z M74 22L90 11L107 22Z" fill="#cd7047"/>
    <path d="M80 22H101V37H80Z" fill="#2b5758"/><path d="M84 24H92V35H84Z" fill="#ffde88"/>
    <path d="M35 42Q41 40 44 46Q48 39 55 40M48 27Q52 26 55 30Q58 25 63 26" fill="none" stroke="#356966" stroke-width="2"/>
    <path d="M0 114L70 100L104 104L142 94L180 105V128H0Z" fill="#225c58"/>
    <path d="M22 113l22-36 22 36z M125 104l18-41 18 41z" fill="#2d6963"/>
  </svg>`
  // One local opportunity before the address book has its first entry.
  // Show what is happening now, never promise that a stranger will wait.
  const stopKey=(s,q)=>[s.now,q.kind,q.site,q.walk,q.id||''].join('/')
  function first(s,q){
    if(!q)return ''
    const here=C.sites[q.site],travel=q.kind==='travel'
    const eta=q.arrival==null?'':(E.day(q.arrival)>E.day(s.now)?'明天 ':'')+E.clock(q.arrival)
    const road=travel?'还有 '+q.walk+' 分钟 · '+eta+' 到':q.walk?q.walk+' 分钟 · '+eta+' 到':here.title+' · 就在这里'
    let title,detail,art,kind
    if(q.id){
      kind='stopActor'
      const a=s.actors[q.id],st={id:a.id,site:q.site,...BayMotion.local(s,a),...E.daily.actor(s,a),indoors:true}
      const tag=BayCatalog.star(s.roster[a.id])?.motif
      const who=tag||(a.mode==='work'?'当班的居民':'一位街坊')
      title=travel?'前往'+here.title:q.walk?'步行去'+here.title:'进门打个招呼'
      const what=String(st.label||a.reason||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
      detail=travel?'看看那边，到了再打招呼':!q.walk?who+'就在里面':
        what&&what.length<16?who+' · '+what:who+'在这里，去认识一下？'
      const person=BayFitting.person(s,a.id)||BayIdentity.local(s.roster[a.id])
      art=person?BayMotion.draw(person,st,true):'<img src="'+s.roster[a.id].picture+'" alt="">'
    }else if(q.site===BayHandoff.shop&&q.kind!=='travel'){
      kind='box'
      art='<svg viewBox="21 69 58 35" aria-hidden="true">'+BayCrate.small()+'</svg>'
      if(q.kind==='handle'){
        title=q.walk?'步行去新港便利店':'看看柜台边的空箱'
        detail=q.wait?'23:00 夜班把空箱拿出来':'帮夜班翻个提手，不用接单'
      }else [title,detail]={
        letter:['翻过那只蓝箱的箱签','提手上多了一截布'],
        carried:['小姚提起了那只箱子','这批货正往架子上搬'],
        signed:['小姚在柜台前','跟她说说上次的蓝箱']
      }[q.kind]
    }else if(q.kind==='locker'){
      kind='basket'
      art='<svg viewBox="-50 -43 100 86" aria-hidden="true">'+BayMeals.greens(10,100,86)+'</svg>'
      const locker=BaySupply.locker(s.floor.supply)
      title=q.walk?'走回海湾公寓':'看看楼下的时蔬篮'
      detail='自提柜余 '+locker.stock+' 篮 · 一篮 '+locker.price+' 枚'
    }else{
      kind='street'
      title=travel?'前往'+here.title:'到'+here.title+'了'
      detail=travel?'先看看目的地':q.busy?'刚才那位正忙，先看看这里？':'刚才那位不在了，进门看看？'
      art='<img alt="" '+BayScenery.still(here,s.now%1440,{thumbnail:true})+'>'
    }
    return '<button type="button" class="firstStop" data-first-stop="'+stopKey(s,q)+'" data-stop="'+q.kind+
      '"><span class="stopView '+kind+'" aria-hidden="true">'+art+'</span>'+
      '<span class="stopText"><small>'+road+'</small><b>'+title+'</b><span>'+detail+'</span></span>'+
      '<svg viewBox="0 0 18 22" width="18" height="22" aria-hidden="true"><path d="m5 5 6 6-6 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg></button>'
  }
  function dashboard(s,budget=0){
    const p=s.player,known=Object.keys(p.contacts)
    const going=p.trip||p.busy
    const thumb=site=>'<img alt="" '+BayScenery.still(C.sites[site],s.now%1440,{thumbnail:true})+'>'
    const spot=(ref,title,sub)=>{
      const b=C.sites[ref]
      const time=going?'':p.site===ref?'就在这里':P.plan(s,ref).minutes+' 分钟'
      return `<button class="entry-row" data-site="${ref}">${thumb(ref)}<span><b>${title}</b><small>${b.address} · ${sub}</small></span><i>${time} ›</i></button>`
    }
    const nearby=P.outings(s).map(r=>{
      const at=C.sites[r.site],person=r.known?s.roster[r.id].name:'还没认识的居民'
      const label=r.minutes===0?'就在你身边':p.trip?'你正前往':'预计在场至 '+E.clock(r.until)
      return spot(r.site,at.title,person+' · '+label)
    }).join('')
    const errand=p.errand
    const store=E.counter(s,'boli66')
    const dest=errand?.site||'boli66',route=E.dayPlan.delivery(s,dest)
    const deferred=route&&route.collect!==route.arrive
    const pickup=deferred?'仓库开门后再取货':'去仓库领货'
    const stock=route&&!route.why?(deferred?'缺货 · 可先接单，开仓后再领':'缺货，去问问店员'):
      store.item+'还剩 '+store.stock+' 份'
    const job=errand?spot(errand.loaded?errand.site:'xingang70',errand.loaded?'把货送回店里':pickup,'补货委托 · 5 金币'):
      spot('boli66','新港便利店',stock)
    const home=C.doors[P.home],mail=E.daily.shifts.mail(s).filter(c=>c.posted!=null&&c.claimed==null).length
    const boxRow=E.dayPlan.box(s)
    const warehouse=E.dayPlan.freightText(s,dest,route)
    const lateBox=boxRow?spot('boli66',boxRow.label,boxRow.wait?'23:00 夜班取出空箱':'新港便利店 · 柜台边'):''
    const targets=budget&&!going?E.dayPlan.choices(s,budget):[]
    const unique=new Set()
    const cards=targets.filter(q=>{
      if(unique.has(q.kind))return false
      unique.add(q.kind)
      return true
    }).slice(0,3).map(q=>{
      const ref=q.site
      const action=q.room?'data-room="'+q.room+'"':'data-site="'+ref+'"'
      const info=[q.walk?'走 '+q.walk+' 分钟':'就在这里']
      if(q.wait)info.push('等 '+q.wait+' 分钟')
      if(q.kind==='sketch')info.push('画 '+(q.finish-q.arrival)+' 分钟')
      if(q.kind==='meet')info.push('预计在场至 '+E.clock(q.until))
      if(q.kind==='handle')info.push('不用接单')
      return '<button class="entry-row plannedStop" data-plan-kind="'+q.kind+'" '+action+'>'+thumb(ref)+
        '<span><b>'+q.label+'</b><small>'+C.sites[ref].title+' · '+info.join(' · ')+'</small></span>'+
        '<i>'+(q.minutes?'约 '+q.minutes+' 分钟':'现在')+' ›</i></button>'
    }).join('')
    const limit='<div class="outingLimit" role="group" aria-label="我有多少时间">'+
      [5,15,0].map(n=>'<button data-outing-limit="'+n+'" aria-pressed="'+(n===budget)+'">'+(n?n+' 分钟':'随便逛')+'</button>').join('')+'</div>'
    const outlook=budget&&!going?
      '<small>按步行、等候和活动估算。打招呼、翻提手和取菜各留一分钟。</small>'+
      (cards||'<small class="tripNote">眼下没找到赶得上的短行程，换个时长或自由逛逛吧。</small>'):
      '<small>'+(nearby?'按眼下的行程推荐。点门牌看路线。':'点门牌查看步行、直达和换乘路线。')+'</small>'+
      lateBox+(nearby||spot('zhonglou1','老城钟楼','到广场散步'))+
      ((!lateBox||errand)?job:'')+
      (warehouse&&!going?'<small class="tripNote">补货 · '+warehouse+'</small>':'')+
      '<button class="entry-row" data-room="'+home.key+'">'+thumb(home.site)+'<span><b>海湾公寓 · 我家</b><small>'+
        C.sites[home.site].address+' · '+home.door+' 室，换房号拜访邻居</small></span><i>›</i></button>'
    const offer=!budget||p.trip?E.dayPlan.firstStop(s):null
    return first(s,offer)+`<section class="welcome"><div><small>栖澜市　/　${C.roads[C.sites[p.site||p.trip.from].road].block}</small>
      <h2>${p.name}</h2><button data-action="rename">${p.look?'调整形象':'创建角色'}</button>${p.closet?.length?' <button data-action="outfits">常穿 · '+p.closet.length+'</button>':''}</div>${p.look?'<button type="button" class="portrait-mini" data-zoom-art aria-label="查看我的全身立绘">'+BayFaces.draw(p)+'</button>':skyline}</section>
      <div class="where"><strong>${P.describe(s)}</strong><small>${p.cash} 金币　·　认识了 ${known.length} 位居民</small>
      ${going?'<button class="primary" data-action="finishTask">'+(p.trip?'直接到达':'完成这段活动')+' · '+E.clock(going.until)+'</button>':''}</div>
      ${s.sisters?'':root.BayCircleView?.post(s)||''}
      ${root.BayWhisperView?.home(s)||''}${root.BayHandsView?.home(s)||''}${BayKitchen.doorstep(s)}${BayCafe.link(s,'home')}
      ${s.arrivals?`<button class="letterLink" data-letters>
        <span><b>街角留言板 · AI 娘</b><small>去城里遇见 DS、GPT 和她们的朋友</small></span>
        <span class="letterPeek">${['shen','gpt','yuanbao'].map(id=>BayFolk.illustration(id,true)).join('')}</span>›</button>`:''}
      ${mail?'<button class="mailPickup" data-letters="mail">钟楼有 '+mail+' 张明信片等你来取　›</button>':''}
      <section class="outings"><h3>出门逛逛</h3>${going?'':limit}${outlook}
      </section>
      ${BayFilm.link(s)}
      ${BayAlbum.link(s)}${root.BayEntry?.link(s)||''}
      <button class="story-link" data-action="sketchbook"><span>我的街景手账 · ${p.pages.length} / ${Object.keys(E.sketches.views).length}<small>每幅 ${E.sketches.minutes(s)} 分钟 · 攒够三张给潮汐书屋投稿</small></span><b>翻开 ›</b></button>
      <section class="outings"><h3>通讯录</h3>${known.map(id=>{
        const k=p.contacts[id],a=s.actors[id]
        const memory=k.site?E.stamp(k.since)+' · 初识于'+C.sites[k.site].title:'旧日相识'
        const hero=BayCatalog.star(s.roster[id])
        return `<button class="entry-row" data-person="${id}"><span>${s.roster[id].name}${hero?' · '+hero.label:''}<small>${memory}</small></span><i>${a.kept?'赴约 '+a.kept+' 次':''} ›</i></button>`
      }).join('')||'<small>这里会记住你们初次相遇的时间和地点。</small>'}</section>`
  }
  dashboard.book=s=>{
    const p=s.player,from=p.site||p.trip.to
    const distance=id=>C.route(from,id).meters
    return `<p>老城九处，其他街区各一处。按距当前位置的路程排列，最快每幅 6 分钟。到潮汐书屋交三张新作，可领 8 金币。</p>
      ${BayFilm.book(s)}${BayCafe.link(s,'book')}
      <button data-site="${E.sketches.shop}">潮汐书屋 · 已投稿 ${p.published} 张 / 手中 ${p.pages.length-p.published} 张</button>
      <div class="street-index">${Object.entries(E.sketches.views).sort(([a],[b])=>distance(a)-distance(b)).map(([site,[title]])=>{
        const page=p.pages.find(x=>x.site===site)
        const note=page?E.stamp(page.since)+' · '+page.sky+' · '+page.detail:C.zones[C.sites[site].zone].region+' · '+C.sites[site].title+' · '+distance(site)+' 米 ›'
        return `<button class="entry-row" data-site="${site}"><span>${page?'✓ ':''}${C.sites[site].address} · ${title}<small>${note}</small></span></button>`
      }).join('')}</div>`
  }
  dashboard.action=(s,key)=>{
    const q=E.dayPlan.firstStop(s)
    if(!q||stopKey(s,q)!==key)return null
    if(q.kind==='travel')return {site:q.site}
    if(q.walk)return {depart:q.site}
    if(q.kind==='locker')return {room:P.home}
    if(q.site===BayHandoff.shop&&!['meet','missed'].includes(q.kind)&&!q.wait)return {blue:'open'}
    return {site:q.site}
  }
  root.BayExplore=dashboard
})(globalThis)
