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
  function dashboard(s){
    const p=s.player,known=Object.keys(p.contacts)
    const going=p.trip||p.busy
    const thumb=site=>'<img alt="" src="'+BayScenery.print(C.sites[site],s.now%1440,true)+'">'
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
    const job=errand?spot(errand.loaded?errand.site:'xingang70',errand.loaded?'把货送回店里':'去仓库领货','补货委托 · 5 金币'):
      spot('boli66','新港便利店',store.stock<=2&&p.lastDelivery!==E.day(s.now)?'缺货，去问问店员':store.item+'还剩 '+store.stock+' 份')
    const home=C.doors[P.home],mail=E.daily.shifts.mail(s).filter(c=>c.posted!=null&&c.claimed==null).length
    return `<section class="welcome"><div><small>栖澜市　/　${C.roads[C.sites[p.site||p.trip.from].road].block}</small>
      <h2>${p.name}</h2><button data-action="rename">${p.look?'调整形象':'创建角色'}</button>${p.closet?.length?' <button data-action="outfits">常穿 · '+p.closet.length+'</button>':''}</div>${p.look?'<button type="button" class="portrait-mini" data-zoom-art aria-label="查看我的全身立绘">'+BayFaces.draw(p)+'</button>':skyline}</section>
      <div class="where"><strong>${P.describe(s)}</strong><small>${p.cash} 金币　·　认识了 ${known.length} 位居民</small>
      ${going?'<small>还需 '+(going.until-s.now)+' 分钟 · 离线期间继续</small>':''}</div>
      ${BayKitchen.doorstep(s)}
      ${s.arrivals?`<button class="letterLink" data-letters>
        <span><b>街角留言板 · AI 娘</b><small>去城里遇见 DS、GPT 和她们的朋友</small></span>
        <span class="letterPeek">${['shen','gpt','yuanbao'].map(id=>BayFolk.illustration(id,true)).join('')}</span>›</button>`:''}
      ${mail?'<button class="mailPickup" data-letters="mail">钟楼有 '+mail+' 张明信片等你来取　›</button>':''}
      <section class="outings"><h3>出门逛逛</h3><small>${nearby?'按眼下的行程推荐。点门牌看路线。':'点门牌查看步行、直达和换乘路线。'}</small>
      ${nearby||spot('zhonglou1','老城钟楼','到广场散步')}
      ${job}<button class="entry-row" data-room="${home.key}">${thumb(home.site)}<span><b>海湾公寓 · 我家</b><small>${C.sites[home.site].address} · ${home.door} 室，换房号拜访邻居</small></span><i>›</i></button>
      </section>
      ${BayAlbum.link(s)}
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
      <button data-site="${E.sketches.shop}">潮汐书屋 · 已投稿 ${p.published} 张 / 手中 ${p.pages.length-p.published} 张</button>
      <div class="street-index">${Object.entries(E.sketches.views).sort(([a],[b])=>distance(a)-distance(b)).map(([site,[title]])=>{
        const page=p.pages.find(x=>x.site===site)
        const note=page?E.stamp(page.since)+' · '+page.sky+' · '+page.detail:C.zones[C.sites[site].zone].region+' · '+C.sites[site].title+' · '+distance(site)+' 米 ›'
        return `<button class="entry-row" data-site="${site}"><span>${page?'✓ ':''}${C.sites[site].address} · ${title}<small>${note}</small></span></button>`
      }).join('')}</div>`
  }
  root.BayExplore=dashboard
})(globalThis)
