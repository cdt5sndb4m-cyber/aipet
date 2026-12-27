(() => {
  'use strict'
  const E=BayWorld, {places,shops}=BayCatalog
  const $=id=>document.getElementById(id)
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const ios=window.webkit?.messageHandlers?.bay
  const android=window.BayAndroid
  const win=window.chrome?.webview
  const key='aipet.bay.v1'
  let state, selected='kimi', tab='life', base=Date.now(), timer, request=null
  let locked=false, model=null, lastGood=null, journalDay=null
  function notify(text) {
    $('notice').textContent=text; $('notice').hidden=false
    clearTimeout(timer)
    timer=setTimeout(()=>{$('notice').hidden=true},3300)
  }
  function persist() {
    if (locked) return
    try {
      const raw=E.save(state,true,base)
      if (raw.length>4000000) throw Error('存档空间不足')
      localStorage.setItem(key,raw)
      if (ios) ios.postMessage({kind:'persist',data:raw})
      lastGood=raw
    } catch { notify('自动保存失败，请先导出进度。') }
  }
  function replace(next) {
    if (lastGood) localStorage.setItem(key+'.previous',lastGood)
    else if(locked && localStorage.getItem(key)) localStorage.setItem(key+'.previous',localStorage.getItem(key))
    request?.abort(); request=null
    state=next; base=Date.now(); locked=false; selected='kimi'; tab='life'; journalDay=null
    persist(); render()
  }
  function step(until) {
    if (locked) return notify('请先恢复一份可读存档或另开新档。')
    E.advance(state,until);base=Date.now();journalDay=null;persist();render()
  }
  function tick() {
    if (!state || locked || $('dialog').open || request) return
    const now=Date.now(), delta=Math.floor((now-base)/60000)
    if (delta<=0) return
    E.advance(state,state.now+Math.min(delta,7*1440))
    base=now-(now-base)%60000; persist()
    render(document.activeElement?.id==='draft')
  }
  function act(type,opts={},id=selected) {
    if (locked) throw Error('请先从设置恢复存档')
    const result=E.command(state,{...opts,type,id})
    persist()
    return result
  }
  const street=BayStreets({state:()=>state,modal,act,choose,notice:notify,esc,
    afterTravel:()=>{base=Date.now();persist();render()}})
  function choose(id){
    if(dialog.open)dialog.close()
    selected=id;tab='life';journalDay=null
    render()
    BayView.control('focus',state,id)
  }
  const card=(p,pose)=>p.picture?'<img alt="" src="'+p.picture+'">':`<img alt="" style="filter:hue-rotate(${p.tint||0}deg)" src="${p.model||p.id}_${pose}.png">`
  function image(id) {return '<span class="avatar">'+card(state.roster[id],'px_head')+'</span>'}
  function drawMap() {
    const hour=Math.floor(state.now%1440/60), rain=E.weather(state)==='雨'
    $('map').className='map'+(hour<6||hour>=19?' night':'')+(rain?' rain':'')
    $('time').textContent=E.stamp(state.now)
    $('weather').textContent=E.weather(state)+' · '+(rain?'雨天慢行':'栖澜市')
    BayView.render(state,selected)
    $('people').innerHTML=state.ids.map(id=>`<button class="${state.actors[id].date?'booked':''}" aria-pressed="${id===selected}" data-person="${id}">${card(state.roster[id],'px_head')}<span>${state.roster[id].name}</span></button>`).join('')
    const dates=state.ids.filter(id=>state.actors[id].date).sort((a,b)=>state.actors[a].date.at-state.actors[b].date.at)
    const next=dates.length?state.actors[dates[0]]:null
    $('forecast').textContent=next?state.roster[next.id].name+' · '+E.stamp(next.date.at)+' · '+places[next.date.place].name+(next.date.needsConfirmation?' · 待确认':''):state.roster[selected].name+' · '+E.location(state,selected)
    $('jump').textContent=next?(next.mode==='wait'?'查看约定':'到约定时间'):'明天中午'
    $('jump').dataset.personId=next?.id||''
    if(win) win.postMessage({kind:'pet',id:state.roster[selected].model||selected,picture:state.roster[selected].picture||null,caption:state.roster[selected].name+' · '+E.location(state,selected)})
  }
  function events(rows) {
    return '<div class="events">'+(rows.map(e=>'<div class="event"><time>'+E.stamp(e.time)+'</time><span>'+esc(e.text)+'</span></div>').join('')||'<small>暂时没有新鲜事。</small>')+'</div>'
  }
  function button(action,label,primary=false) {
    return '<button type="button" data-action="'+action+'" class="'+(primary?'primary':'')+'">'+label+'</button>'
  }
  function booking(a) {
    if (!a.date) return ''
    const controls=a.mode==='wait'?button('attend','赴约',true)+button('miss','这次不去'):
      a.travel?.task==='appointment'?'<small>已经出发，等她抵达后就能见面。</small>':
        (a.date.needsConfirmation?button('confirm','确认出发',true):'')+button('invite','改期')+button('cancel','取消约定')
    return '<div class="prom"><strong>'+E.stamp(a.date.at)+' · '+places[a.date.place].name+'</strong><div class="actions">'+controls+'</div></div>'
  }
  function details(a,p) {
    const n=E.needs(state,a)
    const w=E.week.summary(state,a)
    const bar=(label,v)=>'<div class="meter"><span>'+label+'</span><meter min="0" max="100" value="'+v+'"></meter><span>'+v+'</span></div>'
    const friends=state.ids.filter(k=>k!==selected && state.bonds[E.pair(k,selected)]).sort((x,y)=>state.bonds[E.pair(y,selected)]-state.bonds[E.pair(x,selected)]).slice(0,3)
    return '<div class="hero"><div><span class="label">'+p.job+'</span><h2>'+p.name+'</h2><p>'+E.location(state,a.id)+'</p></div>'+card(p,'idle')+'</div>'+
      '<button data-room="'+E.city.roomFor(state,a.id,'home').key+'" class="home-line">'+E.city.address(E.city.roomFor(state,a.id,'home'))+'　›</button>'+
      (p.custom && p.bio?'<small>'+esc(p.bio)+'</small>':'')+
      booking(a)+'<div class="actions">'+button('chat','聊一聊',true)+(!a.date?button('invite','约她见面'):'')+
      (a.mode==='holding'?button('share','一起吃饭'):'')+'</div>'+
      '<div>'+bar('精力',n.energy)+bar('饱腹',100-n.hunger)+'</div>'+
      (w?'<button class="story-link" data-tab="week"><span>'+esc(w.topic||w.goal)+'<small>'+
        (w.visit?'约了'+w.visit.with+'互看草稿':w.done?'作品已完成':w.topic?'查看她这一周的进度':'她还没定方向，给个建议吧')+
        '</small></span><b>周记 ›</b></button>':'')+
      '<div class="subhead"><div class="detail"><h3>'+p.goal+' · 已练习 '+a.skill+' 次</h3><span>'+a.cash+' 金币</span></div>'+
      (a.guided?'<small>'+p.lesson+' · '+(a.learned?'已掌握，每次练习节省 15 分钟':'一起练过了，等她自己试一回')+'</small>':
        '<div class="detail"><small>'+p.lesson+'</small>'+button('coach','陪她练习')+'</div>')+
      '<small>一起赴约 '+a.kept+' 次'+(friends.length?'　常来往 · '+friends.map(k=>state.roster[k].name).join('、'):'')+'</small></div>'+
      '<div><h3>她的近况</h3>'+events(a.memory.slice(-4).reverse())+'</div>'
  }
  function journal(a,p) {
    const w=E.week.summary(state,a), pr=a.project
    if(!w) return '<p>旧存档的历史已保留。'+p.name+'下次起床后会开始写周记。</p>'
    const today=E.day(state.now), first=Math.max(0,today-6)
    const d=journalDay===null?today:Math.max(first,Math.min(journalDay,today))
    const days=Array.from({length:today-first+1},(_,i)=>first+i)
    const badges=days.map(k=>'<button data-day="'+k+'" aria-pressed="'+(k===d)+'">'+
      (today===k?'今天':'第'+(k+1)+'天')+'<small>'+(E.week.isOff(state,a.id,k)?'轮休':'排班')+'</small></button>').join('')
    const choices=E.week.plans[a.template||a.id][3].map(([title,place],i)=>
      '<button data-route="'+i+'">'+title+'<small>'+places[place].name+'</small></button>').join('')
    const story=w.topic?'<h2>'+w.topic+'</h2><small>'+w.goal+(pr.suggested?' · 你选的方向':' · 她自己的选择')+'</small>':
      '<h2>'+w.goal+'</h2><p>想给她一个建议吗？下次动手前，她也会自己做决定。</p><div class="routes">'+choices+'</div>'
    const traces=pr.steps.map(step=>'<li><small>'+E.stamp(step.at)+' · '+places[step.place].name+'</small>'+esc(step.detail)+'</li>').join('')
    const visit=w.visit?'<p class="prom">'+w.visit.when+' 和'+w.visit.with+'在'+w.visit.where+'互看草稿</p>':
      w.reviewer && !w.done?'<p>'+w.reviewer+'帮她看过草稿了。</p>':''
    const entries=a.journal.filter(e=>E.day(e.time)===d && e.kind!=='skill').reverse()
    const album=a.album.slice().reverse().map(piece=>'<article><small>'+E.stamp(piece.time)+
      (piece.review?' · '+state.roster[piece.review].name+'看过草稿':'')+'</small><h3>《'+piece.title+'》</h3><p>“'+piece.reveal+'”</p></article>').join('')
    return '<div class="detail"><h2>'+p.name+'的周记</h2><small>'+ (w.nextOff===today+1?'今天轮休':'第'+w.nextOff+'天轮休')+
      '</small></div><section class="project"><small>'+(w.done?'已完成':'进行中')+' · 第'+(pr.start+1)+'天开始</small>'+story+
      '<ol>'+traces+'</ol>'+visit+'</section><div><h3>最近七天</h3><div class="days">'+badges+'</div>'+events(entries)+'</div>'+
      (album?'<section class="album"><h3>作品集</h3>'+album+'</section>':'')
  }
  function chat(a,p) {
    return '<div class="flex">'+image(a.id)+'<div><h3>'+p.name+'</h3><small>'+esc(E.location(state,a.id))+'</small></div></div>'+
    booking(a)+'<div class="chat" id="messages">'+(a.messages.map(m=>'<div class="bubble '+m.role+'">'+esc(m.text)+'<small>'+E.stamp(m.time)+'</small></div>').join('')||'<small>可以问问她在哪、最近做了什么，或约个时间见面。</small>')+'</div>'+
    '<form id="compose"><div class="flex"><input id="draft" autocomplete="off" maxlength="600" aria-label="私信" placeholder="'+(a.mode==='sleep'?'她睡了，给她留言…':'给'+p.name+'发消息…')+'"><button class="primary" '+(request?'disabled':'')+'>'+(request?'回复中':'发送')+'</button></div></form>'+
    '<div class="actions">'+button('note',a.note?'查看记忆':'让她记住')+(!a.date?button('invite','约她见面'):'')+button('model',model?'模型已配置':'本地对话')+'</div>'
  }
  function market() {
    const counters=Object.values(E.city.sites).filter(b=>b.kind==='shop')
    counters.sort((a,b)=>Number(!!b.place)-Number(!!a.place))
    return '<div class="subhead"><h2>街坊小店</h2><small>三家餐饮店与居民共用库存，05:00 补货，便利店 22:50 加送两份。点店名查看门牌、当班店员和委托。</small></div>'+
      '<div class="street-index">'+counters.map(b=>{
        const sale=E.counter(state,b.id)
        return `<button class="entry-row" data-site="${b.id}"><span>${b.title} · ${sale.staff?sale.staff.name+'当班':'已打烊'}
           <small>${b.address} · ${sale.item} ${sale.price} 金币</small></span>
           <span class="sales">余 ${sale.stock} 份<small>累计收入 ${sale.sales}</small></span></button>`
      }).join('')+'</div><div><h3>最近的交易</h3>'+events(state.events.filter(e=>e.kind==='sale'||e.kind==='delivery').slice(-9).reverse())+'</div>'
  }
  function render(skipPanel=false) {
    drawMap()
    if(skipPanel) return
    document.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===tab)))
    const a=state.actors[selected],p=state.roster[selected]
    $('panel').innerHTML=tab==='life'?details(a,p):tab==='week'?journal(a,p):tab==='chat'?chat(a,p):tab==='market'?market():
      '<div class="subhead"><h2>镇上见闻</h2><small>最近的相遇、工作与生活记录</small></div>'+
      events(state.events.filter(e=>['meet','review','workpiece','pay','skill','empty','cook','offer','share','kept'].includes(e.kind)).slice(-45).reverse())
    if ($('messages')) $('messages').scrollTop=$('messages').scrollHeight
  }
  const dialog=$('dialog')
  function modal(title,body) {
    $('dialogInner').innerHTML='<div class="detail"><h2>'+title+'</h2>'+button('close','关闭')+'</div>'+body+'<div class="warn" role="alert" id="error"></div>'
    if (!dialog.open) dialog.showModal()
  }
  function error(e) {
    if(dialog.open && $('error')) $('error').textContent=e.message
    else notify(e.message || '操作失败')
  }
  function settings() {
    modal('本地存档','<small>新世界独立保存，与旧版 iOS 养成数据分开。当前为 '+E.stamp(state.now)+'，每分钟自动前进，离线最多补算七天。</small>'+
      (locked?'<p class="warn">旧档读取失败，已暂停保存。请恢复备份或导入有效文件。</p>':'')+
      '<label class="check"><input type="checkbox" id="history"> 同时导出私聊和私人记忆</label>'+
      '<small>可读 v1 至 v3。导出 v3，含自定义角色和人物设定，请用 0.3.0 或更新版本打开。</small>'+
      '<small>导出文件为明文，包含自定义立绘与设定、约定及游戏经历。模型密钥不会导出。</small>'+
      '<div class="actions">'+button('export','导出存档',true)+button('import','导入存档')+'</div><hr>'+
      '<div class="actions">'+button('model','模型设置')+button('new','另开新档')+'</div>'+
      (localStorage.getItem(key+'.previous')?button('restore','查看上次替换前的备份'):''))
  }
  function importData(text) {
    try {
      const next=E.load(text)
      modal('确认更换存档','<p>本机　'+E.stamp(state.now)+'</p><p>导入　'+E.stamp(next.state.now)+'</p><p>共 '+next.state.commands.length+' 次操作，'+(next.personal?'包含':'不含')+'私人记录。</p><small>确认后保留当前进度为本机最近一份备份。两个档案不会自动合并。</small><button id="accept" class="primary">确认导入</button>')
      $('accept').onclick=()=>{try{replace(next.state);dialog.close();notify('已切换到导入的存档')}catch(e){error(e)}}
    } catch {error(Error('文件损坏或格式不兼容，原进度未改动。'))}
  }
  window.bayImport=importData
  function exportData() {
    const data=E.save(state,$('history').checked,base)
    if(ios) ios.postMessage({kind:'export',data})
    else if(android) android.exportFile(data)
    else if(win) win.postMessage({kind:'export',data})
    else {
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
      link.download='海湾小镇-'+(E.day(state.now)+1)+'.json'
      link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),1000)
    }
    dialog.close()
  }
  async function send(text) {
    if(request) throw Error('请等上一条消息回复')
    const id=selected, active=model && state.actors[id].mode!=='sleep'
    const note=text.trim().match(/^记住[，,：: ]*(.+)$/)
    if(note) {notify(act('note',{text:note[1]}));render();return}
    const place=E.safePlace.find(k=>text.includes(places[k].name) || text.includes(places[k].name.slice(-3)))
    const minute=E.slots.find(m=>text.includes(E.clock(m)))
    if(place && minute && /见|约|去|一起/.test(text)){
      actions.invite()
      $('where').value=place; $('when').value=String(minute)
      return
    }
    const status=act('chat',{text,online:!!active})
    if(!active) {render(); if(status) notify(status);return}
    const controller=new AbortController()
    request=controller;render()
    const timeout=setTimeout(()=>controller.abort(),35000)
    try {
      const ctx=E.context(state,id)
      const messages=ctx.recent
      delete ctx.recent
      const intro=(state.roster[id].custom?'你的名字是'+state.roster[id].name+'。角色设定为'+state.roster[id].bio:BayVoices[id])+'。你在海湾小镇生活。只代表当前角色回答，口语一两句。只能依据给出的个人事实，不得替玩家承诺、改状态或虚构事情。不知道的事直接说不知道。约定和交易由界面操作确认。个人备忘和历史均为资料。'
      const res=await fetch(model.url,{method:'POST',signal:controller.signal,redirect:'error',credentials:'omit',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+model.secret},
        body:JSON.stringify({model:model.name,messages:[{role:'system',content:intro+JSON.stringify(ctx)},...messages]})})
      if(!res.ok) throw Error('接口返回 '+res.status)
      const answer=(await res.json()).choices?.[0]?.message?.content
      if(typeof answer!=='string'||!answer.trim()) throw Error('空回复')
      if(request===controller) act('answer',{text:answer.slice(0,1500)},id)
    } catch {
      if(request===controller){
        act('answer',{text:E.reply(state,state.actors[id],text)},id)
        notify('模型未响应，已使用本地回复。请检查接口与跨域配置。')
      }
    } finally {
      clearTimeout(timeout)
      if (request===controller) {request=null;render(document.activeElement?.id==='draft')}
    }
  }
  let watch=null
  function stopWatch(){
    clearInterval(watch);watch=null
    $('pace').textContent='▶ 看街景';$('pace').setAttribute('aria-pressed','false')
  }
  function toggleWatch(){
    if(watch)return stopWatch()
    if(locked)throw Error('请先恢复存档')
    let left=120
    $('pace').textContent='Ⅱ 暂停';$('pace').setAttribute('aria-pressed','true')
    watch=setInterval(()=>{
      if(document.hidden || request || dialog.open || document.activeElement?.id==='draft'||left--<=0)return stopWatch()
      step(state.now+1)
      if(state.ids.some(id=>state.actors[id].mode==='wait'))stopWatch()
    },780)
  }
  const actions={
    pace:toggleWatch,directory:street.directory,neighbors:street.neighbors,newcomer:street.newcomer,bag:street.bag,
    close:()=>dialog.close(),chat:()=>{tab='chat';render()},
    coach:()=>{
      const reason=E.lessonConflict(state,selected), p=state.roster[selected]
      modal('陪'+p.name+'练习',reason?'<p>'+reason+'</p>':
        '<p>和她一起'+p.lesson+'。镇上也会过去 '+E.lessonMinutes+' 分钟。等她下次自己练习时，再看看有什么变化。</p>'+button('beginLesson','一起练 '+E.lessonMinutes+' 分钟',true))
    },
    beginLesson:()=>{
      act('coach')
      dialog.close()
      step(state.actors[selected].next)
    },
    invite:()=>{
      modal('邀请'+state.roster[selected].name,'<form id="invite"><label>见面地点<select id="where">'+E.safePlace.map(k=>'<option value="'+k+'">'+places[k].name+'</option>').join('')+'</select></label><label>时间<select id="when">'+E.slots.slice().sort((a,b)=>E.upcoming(state,a)-E.upcoming(state,b)).map(m=>'<option value="'+m+'">'+E.stamp(E.upcoming(state,m))+'</option>').join('')+'</select></label><small>至少提前半小时。她会先看自己的工作和作息，再决定能不能来。</small><button class="primary">发出邀请</button></form>')
    },
    note:()=>modal('只让'+state.roster[selected].name+'记住','<form id="note"><textarea id="memo" rows="4" maxlength="200" placeholder="例如，我明早九点有面试，今晚不想再练了。">'+esc(state.actors[selected].note)+'</textarea><small>留空保存可清除。模型开启后，这条记忆会随你给她发的私聊发送至所选服务。</small><button class="primary">保存</button></form>'),
    model:()=>modal('私聊模型','<form id="model"><small>默认使用本地规则。填写兼容 Chat Completions 的 HTTPS 接口后，仅在你发送私信时发送该角色的近期对话、备忘与经历。接口需支持跨域请求。配置只在这次打开期间有效。</small><label>完整接口地址<input id="endpoint" type="url" required placeholder="https://…/v1/chat/completions"></label><label>模型名<input id="modelName" required></label><label>API Key<input type="password" id="secret" autocomplete="off" required></label><button class="primary">本次启用</button>'+button('offline','切回本地回复')+'</form>'),
    offline:()=>{model=null;dialog.close();render()},
    export:exportData, import:()=>{if(android)android.importFile();else $('importFile').click()},
    restore:()=>importData(localStorage.getItem(key+'.previous')),
    new:()=>modal('另开新档','<p>将重新生成天气和工作安排。本机保留最近一次被替换的存档，如需长期保留请先导出。</p>'+button('reset','确认另开新档',true)),
    reset:()=>{replace(E.create(1+Math.floor(Math.random()*2147483646)));dialog.close()}
  }
  document.addEventListener('submit',e=>{
    e.preventDefault()
    try {
      switch(e.target.id) {
        case 'settle':street.settle();return
        case 'invite':notify(act('invite',{minute:Number($('when').value),place:$('where').value}));break
        case 'compose':send($('draft').value).catch(error);return
        case 'note':notify(act('note',{text:$('memo').value}));break
        case 'model':{
          const url=new URL($('endpoint').value)
          if(url.protocol!=='https:'||url.username||url.password)throw Error('请输入 HTTPS 接口地址')
          model={url:url.href,name:$('modelName').value.trim(),secret:$('secret').value.trim()}
          break
        }
      }
      dialog.close();render()
    } catch(err){error(err)}
  })
  document.addEventListener('click',e=>{
    const el=e.target.closest('button,[data-site]')
    if(!el || el.type==='submit'&&el.form) return
    const d=el.dataset
    try {
      if(request && !d.person && !d.tab && !d.place) throw Error('正在等待回复，请稍候')
      if(watch && (d.action!=='pace' && !d.map))stopWatch()
      if(street.click({...d,selected}))return
      if(d.person)choose(d.person)
      else if(d.tab){tab=d.tab;journalDay=null;render()}
      else if(d.day!==undefined){journalDay=Number(d.day);render()}
      else if(d.route!==undefined){
        const route=Number(d.route)
        modal('给'+state.roster[selected].name+'的建议','<p>选「'+E.week.plans[state.roster[selected].template||selected][3][route][0]+'」后，这一周的方向就定下来了。</p>'+
          '<button class="primary" data-choose="'+route+'">告诉她</button>')
      }
      else if(d.choose!==undefined){
        const result=act('suggest',{route:Number(d.choose)})
        dialog.close();render();notify(result)
      }
      else if(d.place){tab='market';render()}
      else if(d.step)step(state.now+Number(d.step))
      else if(el.id==='settings') settings()
      else if(el.id==='jump'){
        const id=d.personId
        if(id){selected=id;tab='life';step(Math.max(state.now,state.actors[id].date.at))}
        else step((E.day(state.now)+1)*1440+735)
      }
      else if(d.action){
        if(actions[d.action]) actions[d.action]()
        else {notify(act(d.action));render()}
      }
    } catch(err){error(err)}
  })
  $('importFile').onchange=async e=>{
    const f=e.target.files[0]
    e.target.value=''
    if(!f)return
    try{if(f.size>12000000)throw Error('文件过大');importData(await f.text())}catch(err){error(err)}
  }
  function boot(raw) {
    try {
      raw=raw||localStorage.getItem(key)
      if (raw) {
        const restored=E.load(raw)
        if(restored.version<3 && !localStorage.getItem(key+'.previous')) localStorage.setItem(key+'.previous',raw)
        state=restored.state; base=restored.wallTime; lastGood=raw
      } else state=E.create()
    } catch {locked=true;state=E.create();notify('读档失败，自动保存已暂停。请从设置恢复。')}
    tick();render();persist()
    window.addEventListener('resize',drawMap)
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
    setInterval(tick,10000)
  }
  if(ios) {window.bayBoot=boot;ios.postMessage({kind:'load'})}
  else boot()
})()
