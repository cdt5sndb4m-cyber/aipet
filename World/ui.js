(() => {
  'use strict'
  const E=BayWorld, {places,shops}=BayCatalog
  const P=E.presence, models=new Map(),mealDrafts=new Map()
  const $=id=>document.getElementById(id)
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const ios=window.webkit?.messageHandlers?.bay
  const commitFile=window.webkit?.messageHandlers?.bayCommit
  const android=window.BayAndroid
  const win=window.chrome?.webview
  const key='aipet.bay.v1'
  const before31=key+'.before31'
  const before33=key+'.before33'
  const before46=key+'.before46'
  const before45=key+'.before45'
  const before44=key+'.before44'
  const before43=key+'.before43'
  const before42=key+'.before42'
  const before41=key+'.before41'
  const before40=key+'.before40'
  const before39=key+'.before39'
  const before38=key+'.before38'
  const before37=key+'.before37'
  const before36=key+'.before36'
  const before35=key+'.before35'
  const before34=key+'.before34'
  const pending=new Map(),drafts=new Map()
  let state, selected=null, tab='life', timer, hello=null
  let locked=false, switching=null, journalDay=null, outingLimit=0
  function notify(text) {
    if(handset.note(text))return
    $('notice').textContent=text; $('notice').hidden=false
    clearTimeout(timer)
    timer=setTimeout(()=>{$('notice').hidden=true},3300)
  }
  function persist() {
    if (locked||switching) return
    try {
      const raw=BayLocal.check(E.save(state,true))
      localStorage.setItem(key,raw)
      if (ios) ios.postMessage({kind:'persist',data:raw})
      $('saveAlert').hidden=true
    } catch {
      $('saveAlert').hidden=false
      notify('自动保存失败，请先导出进度。')
    }
  }
  function replace(next,ready) {
    if(switching)return
    E.real.resume(next)
    const raw=E.save(next,true)
    const finish=()=>{
      for(const id of pending.keys())stopReply(id)
      drafts.clear()
      models.clear();mealDrafts.clear();plaza.leave()
      handset.reset()
      state=next;locked=false;hello=null;selected=null;tab='life';journalDay=null;outingLimit=0
      $('saveAlert').hidden=true
      render();dialog.close();ready()
    }
    let undo
    try{
      // Protect the live game, including changes made after a failed
      // autosave. Keep the previous good copy if booting a damaged save.
      undo=BayLocal.stage(localStorage,key,raw,locked?null:E.save(state,true))
      if(ios&&!commitFile)ios.postMessage({kind:'persist',data:raw})
    }catch{
      undo?.()
      throw Error('没有足够空间保存新进度和备份，当前存档未切换。请先导出原进度。')
    }
    if(!commitFile)return finish()
    const buttons=Array.from(dialog.querySelectorAll('button:not(:disabled)'))
    const busy=on=>{
      dialog.setAttribute('aria-busy',String(on))
      for(const button of buttons)button.disabled=on
      $('error').textContent=on?'正在保存，请稍候。':''
    }
    busy(true)
    switching=Promise.resolve().then(()=>commitFile.postMessage(raw)).then(ok=>{
      if(ok!==true)throw Error('保存失败')
    }).then(()=>{
      switching=null;busy(false);finish()
    },()=>{
      switching=null;busy(false)
      try{
        undo()
        error(Error('文件保存失败，仍在原存档中。请检查空间后重试。'))
      }catch{
        $('saveAlert').hidden=false
        error(Error('恢复本机备份失败，请先导出原进度。'))
      }
    })
  }
  function tick() {
    if(!state||locked||switching)return
    try{
      const playing=!document.hidden&&!!state.player.look&&!$('gameTime')?.closest('dialog[open]')
      if(!E.real.tick(state,playing)){
        if(state.player.trip?.stroll&&!$('forecast').hasAttribute('data-meeting')){
          const caption=P.describe(state,state.now+E.real.subminute(state)/60000)
          if($('forecast').textContent!==caption)$('forecast').textContent=caption
        }
        tea.tick()
        return street.finishSip()
      }
      persist();render(keepDraft())
      if(dialog.open&&$('invite'))refreshInvite()
      else if(!hands.refresh()&&!whispers.refresh()&&!lantern.refresh()&&!tea.refresh()&&!hall.refresh()&&!friends.refresh())street.refresh()
    }catch(err){
      if(!$('sync').classList.contains('alert'))notify(err.message)
      $('sync').textContent='游戏时间已暂停'
      E.real.setPace(state,'pause')
      $('sync').classList.add('alert')
    }
  }
  function upgrade(change,backup){
    let undo
    try{
      undo=BayLocal.stage(localStorage,key,change.after,change.before,backup)
      if(ios&&!commitFile)ios.postMessage({kind:'persist',data:change.after})
    }catch{
      undo?.()
      throw Error('无法同时保存升级前的备份和新档，'+(backup===before46?'未开启共同回忆':backup===before45?'未开启朋友口碑':backup===before44?'未开启朋友牵线':backup===before43?'未开启兴趣小圈子':backup===before42?'未开启读帖邀约':backup===before41?'未开启朋友圈接话':backup===before40?'未开启长期友谊':backup===before39?'未开启人情往来':backup===before38?'未开启职业手账':backup===before37?'未开启居民心情':backup===before36?'未开启主动联系':backup===before35?'未开启相处日记':backup===before34?'未开启生活手账':backup===before33?'未开启再约':'未开启练习')+'。请先导出个人存档，检查剩余空间。')
    }
    const finish=()=>{
      change.apply()
      $('saveAlert').hidden=true
      hello=null
      return '已备份升级前的进度。'+change.line
    }
    if(!commitFile)return finish()
    // 与导入共用写入互斥。iOS 确认原生文件写入前，内存仍保持原来的角色和命令。
    switching=Promise.resolve().then(()=>commitFile.postMessage(change.after)).then(ok=>{
      if(ok!==true)throw Error('保存失败')
    }).then(()=>{
      switching=null
      const line=finish()
      handset.refresh()
      notify(line)
    },()=>{
      switching=null
      try{
        undo()
        notify('文件保存失败，仍在升级前的存档中。')
      }catch{
        $('saveAlert').hidden=false
        notify('未能恢复本机备份，请立即导出当前进度。')
      }
    })
    return '正在备份和升级，请稍候。'
  }
  function act(type,opts={},id=selected) {
    if(switching)throw Error('正在切换存档，请稍候。')
    if (locked) throw Error('请先从设置恢复存档')
    if(type==='goal'&&opts.op==='start'&&!E.hasGoals(state))return upgrade(E.prepareGoals(state,id),before31)
    if(type==='friendLife'&&opts.op==='memoir'&&!state.memoir)return upgrade(E.prepareLife(state,id,'memoir'),before46)
    if(type==='friendLife'&&opts.op==='opinions'&&!state.reputation)return upgrade(E.prepareLife(state,id,'opinions'),before45)
    if(type==='friendLife'&&opts.op==='connectFriends'&&!state.network)return upgrade(E.prepareLife(state,id,'connectFriends'),before44)
    if(type==='friendLife'&&opts.op==='clubs'&&!state.clubs)return upgrade(E.prepareLife(state,id,'clubs'),before43)
    if(type==='friendLife'&&opts.op==='inspire'&&!state.influence)return upgrade(E.prepareLife(state,id,'inspire'),before42)
    if(type==='friendLife'&&opts.op==='shareDay'&&!state.chatter)return upgrade(E.prepareLife(state,id,'shareDay'),before41)
    if(type==='friendLife'&&opts.op==='buddies'&&!state.buddies)return upgrade(E.prepareLife(state,id,'buddies'),before40)
    if(type==='friendLife'&&opts.op==='giving'&&!state.giving)return upgrade(E.prepareLife(state,id,'giving'),before39)
    if(type==='friendLife'&&opts.op==='career'&&!state.career)return upgrade(E.prepareLife(state,id,'career'),before38)
    if(type==='friendLife'&&opts.op==='mood'&&!state.moods)return upgrade(E.prepareLife(state,id,'mood'),before37)
    if(type==='friendLife'&&opts.op==='reach'&&!state.checkIns)return upgrade(E.prepareLife(state,id,'reach'),before36)
    if(type==='friendLife'&&opts.op==='feel'&&!state.feelings)return upgrade(E.prepareLife(state,id,'feel'),before35)
    if(type==='friendLife'&&opts.op==='start'&&!state.friendLife)return upgrade(E.prepareLife(state,id),before34)
    if(type==='outing'&&opts.op==='mutual'&&!state.outings?.promises)return upgrade(E.prepareReunion(state),before33)
    const result=E.command(state,{...opts,type,id})
    // React only to a delivered reply. Opening a chat, replaying a save
    // or leaving a message for someone asleep should never act it out.
    if(type==='chat'||type==='answer'){
      const actor=state.actors[id],answer=actor?.messages.at(-1),line=actor?.messages.at(-2)
      if(answer?.role==='assistant'&&line?.role==='user'&&!answer.table)
        queueMicrotask(()=>{
          if(state.actors[id]===actor&&actor.messages.at(-1)===answer)
            BayExpression.reply(id,line.text,answer.text)
        })
    }
    // Only the greeting just delivered at the door belongs on the card.
    // Never promote a later private message or an imported conversation.
    if(type==='introduce'){$('notice').hidden=true;clearTimeout(timer)}
    hello=type==='introduce'?{id,at:Date.now(),line:state.actors[id].messages.at(-1)}:null
    persist()
    return result
  }
  const hands=BayHandsView.mount({state:()=>state,modal,act,render,pending,tick})
  const keepDraft=()=>document.activeElement?.id==='draft'||!!($('compose')&&
    (hands.sheet()||$('handset').open||$('messages').scrollTop+$('messages').clientHeight<$('messages').scrollHeight-20))
  const whispers=BayWhisperView.mount({state:()=>state,modal,act,render,pending})
  const friends=BayTogether.mount({state:()=>state,modal,act,render,gather})
  const lantern=BayLantern.mount({state:()=>state,modal,act,render,notify})
  const tea=BayTea.mount({state:()=>state,modal,act,render})
  const hall=BayEntry.mount({state:()=>state,modal,act,render,choose})
  const street=BayStreets({state:()=>state,modal,act,choose,notice:notify,esc,
    afterTravel:render,chatInfo:id=>({online:models.has(id),draft:mealDrafts.get(id)||'',waiting:pending.has(id)})})
  const circles=BayCircleView.mount({state:()=>state,modal,act,tick,render,notify,
    textFriend:id=>handset.open(id)})
  const handset=BayHandset.mount({state:()=>state,esc,card,drafts,pending,models,quickLines,tick,error,
    act,changeTime,travel:site=>street.click({site}),redraw:()=>{render(true);street.refresh()},
    pick:(group,round,pick)=>act('group',{group,round,pick},'player'),
    post:(id,text)=>send(text,null,id),
    quick:(id,line)=>{
      tick()
      if(!quickLines(state.actors[id]).includes(line))throw Error('这一句暂时不能发了。')
      act('chat',{text:line},id)
      render(keepDraft())
    },
    external:(dest,id,button)=>{
      if(dest==='circle')return circles.show(id)
      if(dest==='family')return circles.letter()
      if(dest==='street')return gather()
      if(dest==='album')return album()
      if(!state.player.look)return actions.rename()
      if(dest==='groupMeet')return street.click({site:E.presence.hint(state,id).site})
      if(dest==='mail'||dest==='meet')return street.click({letters:dest==='mail'?'mail':'stars'})
      if(dest==='aside'){button.dataset.whisper=id;return whispers.click(button)}
      if(dest==='work'){button.dataset.handwork=id;return hands.click(button)}
      choose(id)
      if(['invite','proposal','model'].includes(dest))actions[dest]()
    }
  })
  function fold(hide){
    document.body.classList.toggle('folded',hide)
    $('fold').textContent=hide?'打开手账':'收起手账'
    $('fold').setAttribute('aria-expanded',String(!hide))
    handset.scheduleRead()
  }
  $('fold').onclick=()=>fold(!document.body.classList.contains('folded'))
  function choose(id){
    if(id&&!P.known(state,id)) throw Error('请先认识这位居民')
    if(dialog.open)dialog.close()
    fold(false)
    if(id!==hello?.id)hello=null
    selected=id;tab='life';journalDay=null
    $('journal').scrollTop=0
    render()
    BayView.control('focus',state,id)
  }
  function card(p,pose){
    if(p.picture)return '<img alt="" src="'+p.picture+'">'
    const model=p.model||p.id
    const live=BayFitting.portrait(state,p,pose==='px_head')
    if(live)return live
    return '<img alt="" style="filter:hue-rotate('+(p.tint||0)+'deg)" src="'+model+'_idle.png">'
  }
  function atDoor(a,p,age){
    const person=BayFitting.person(state,a.id)||BayIdentity.local(p)
    if(!person||a.travel)return card(p,'idle')
    const where=P.locate(state,a.id)
    const st={id:a.id,site:where.site,...BayMotion.local(state,a),...E.daily.actor(state,a),indoors:true}
    if(st.partner||st.encounter)return card(p,'idle')
    return BayMotion.greeting(person,st,hello.line.text,age)
  }
  function cover(a,p,chat=false){
    const hero=BayCatalog.star(p)
    const age=hello&&Date.now()-hello.at
    if(!chat&&hello?.id===a.id&&hello.line===a.messages.at(-1)&&age>=0&&age<45000)
      return '<div class="hero storyCover firstWord" role="status"><div><span class="label">'+(hero?.tag||esc(p.job))+
        ' · 初次见面</span><h2>'+esc(p.name)+'</h2><p>'+esc(hello.line.text)+'</p></div>'+
        '<button type="button" class="heroArt" data-zoom-art aria-label="放大查看'+esc(p.name)+'打招呼时的样子">'+atDoor(a,p,age)+'</button></div>'
    return '<div class="hero storyCover'+(chat?' chatting':'')+'"><div><span class="label">'+(hero?hero.label+' · '+hero.motif:p.job)+'</span><h2>'+p.name+'</h2>'+
      (hero&&!chat?'<small>'+p.job+'</small>':'')+'<p>'+esc(E.location(state,a.id))+'</p></div>'+
      '<button type="button" class="heroArt" data-zoom-art aria-label="放大查看'+p.name+'的立绘">'+BayExpression.portrait(card(p,'idle'),a.id,a.mode==='sleep')+'</button></div>'
  }
  function drawMap() {
    $('sync').textContent='游戏时间 · '+E.stamp(state.now)
    $('sync').classList.remove('alert')
    BayView.render(state,selected)
    $('people').innerHTML='<button data-action="outside" class="myself">我 · 出门</button>'+BayEntry.bell(state)+Object.keys(state.player.contacts).map(id=>`<button class="${state.actors[id].date?'booked':''}" aria-pressed="${id===selected}" data-person="${id}">${card(state.roster[id],'px_head')}<span>${state.roster[id].name}</span></button>`).join('')
    const dates=state.ids.filter(id=>state.actors[id].date).sort((a,b)=>state.actors[a].date.at-state.actors[b].date.at)
    const next=dates.length?state.actors[dates[0]]:null
    const forecast=$('forecast')
    forecast.toggleAttribute('data-meeting',!!next)
    if(next){
      const status=next.mode==='wait'?'等到 '+E.clock(next.next):next.date.needsConfirmation?'待确认':E.stamp(next.date.at)
      let link=forecast.querySelector('button')
      if(!link){link=document.createElement('button');forecast.replaceChildren(link)}
      link.dataset.person=next.id
      link.textContent=status+' · '+state.roster[next.id].name+' · '+places[next.date.place].name+' ›'
      link.setAttribute('aria-label','查看约定，'+state.roster[next.id].name+'，'+E.stamp(next.date.at)+'，'+places[next.date.place].name+'，'+status)
    }else forecast.textContent=P.describe(state,state.now+E.real.subminute(state)/60000)
    if(win) win.postMessage(selected?{kind:'pet',id:state.roster[selected].model||selected,picture:state.roster[selected].picture||null,caption:state.roster[selected].name+' · '+E.location(state,selected)}:{kind:'player'})
  }
  function events(rows) {
    return '<div class="events">'+(rows.map(e=>'<div class="event"><time>'+E.stamp(e.time)+'</time><span>'+esc(e.text)+'</span></div>').join('')||'<small>暂时没有新鲜事。</small>')+'</div>'
  }
  function button(action,label,primary=false) {
    return '<button type="button" data-action="'+action+'" class="'+(primary?'primary':'')+'">'+label+'</button>'
  }
  function walkLabel(a,label){
    if(state.player.trip||state.player.busy)return label
    const {minutes}=P.plan(state,P.locate(state,a.id).site)
    return minutes?'步行直达 · '+minutes+' 分钟':label
  }
  function together(kind){
    const a=state.actors[selected],to=P.locate(state,selected).site
    const {minutes,arrival}=P.plan(state,to)
    if(minutes&&arrival>=a.next)throw Error('步行需要 '+minutes+' 分钟，赶不上了。')
    const result=minutes?act('depart',{site:to}):act(kind)
    if(dialog.open)dialog.close()
    notify(minutes?result+'，请再确认活动。':result)
    render()
  }
  function booking(a) {
    if (!a.date) return ''
    const controls=a.mode==='wait'?button('attend',walkLabel(a,'赴约'),true)+button('miss','这次不去'):
      a.travel?.task==='appointment'?'<small>已经出发，等她抵达后就能见面。</small>':
        (a.date.needsConfirmation?button('confirm','确认出发',true):'')+button('invite','改期')+button('cancel','取消约定')
    const to=E.city.venues[a.date.place]
    let route=a.mode==='wait'?'<small>她到了，等到 '+E.clock(a.next)+'。碰面后点「赴约」。</small>':''
    if(!a.date.needsConfirmation&&a.mode!=='wait'&&!state.player.busy&&!state.player.trip&&state.player.site!==to){
      const walk=P.plan(state,to)
      const when=walk.arrival>a.date.at?'现在出发会迟到':'建议最迟 '+E.stamp(P.leaveBy(state,to,a.date.at))+' 出发'
      route='<small>'+when+'</small><button data-depart="'+to+'">前往约定地点 · '+walk.minutes+' 分钟</button>'
    }
    if(!a.date.needsConfirmation&&state.player.site===to&&!state.player.busy&&a.date.at>state.now)
      route+=waitUntil(a.date.at,'等到见面时间')
    return '<div class="prom"><strong>'+E.stamp(a.date.at)+' · '+places[a.date.place].name+'</strong>'+route+'<div class="actions">'+controls+'</div></div>'
  }
  function inviteTimes(){
    return E.slots.map(minute=>({minute,at:E.upcoming(state,minute)})).sort((a,b)=>a.at-b.at)
      .map(({minute,at})=>'<option value="'+minute+'" data-at="'+at+'">'+E.stamp(at)+'</option>').join('')
  }
  function refreshInvite(){
    const when=$('when'),place=$('where').value,slot=when.selectedOptions[0]
    if(!slot?.value)return
    const at=Number(slot.dataset.at)
    if(at!==E.upcoming(state,Number(slot.value))){
      when.innerHTML='<option value="" selected disabled>重新选择时间</option>'+inviteTimes()
      $('inviteRoute').textContent=E.stamp(at)+' 已不足半小时，邀请还没发出。'
      $('invite').querySelector('button').disabled=true
      return
    }
    // A different slot can expire while the selected date remains valid.
    if([...when.options].some(o=>o.value&&Number(o.dataset.at)!==E.upcoming(state,Number(o.value)))){
      const choice=when.value
      when.innerHTML=inviteTimes()
      when.value=choice
    }
    const to=E.city.venues[place],p=state.player
    let hint
    if(p.trip||p.busy)hint='当前行程结束后再看步行路线。'
    else if(p.site===to)hint='你就在这里。'
    else{
      const walk=P.plan(state,to)
      hint='现在步行 '+walk.minutes+' 分钟，'+(walk.arrival>at?'可能迟到。':'最迟 '+E.stamp(P.leaveBy(state,to,at))+' 出发。')
    }
    $('inviteRoute').textContent=E.city.sites[to].address+' · '+hint
    $('invite').querySelector('button').disabled=false
    $('error').textContent=''
  }
  function openInvite(place,minute){
    modal('邀请'+state.roster[selected].name,'<form id="invite"><label>见面地点<select id="where">'+E.safePlace.map(k=>'<option value="'+k+'">'+places[k].name+'</option>').join('')+'</select></label>'+
      '<label>时间<select id="when" required>'+inviteTimes()+'</select></label><div class="prom" id="inviteRoute" role="status"></div>'+
      '<small>至少提前半小时。她会先看自己的工作和作息，再决定能不能来。</small><button class="primary">发出邀请</button></form>')
    if(place)$('where').value=place
    if(minute)$('when').value=String(minute)
    $('invite').onchange=refreshInvite
    refreshInvite()
  }
  function details(a,p) {
    const n=E.needs(state,a)
    const w=E.week.summary(state,a)
    const bar=(label,v)=>'<div class="meter"><span>'+label+'</span><meter min="0" max="100" value="'+v+'"></meter><span>'+v+'</span></div>'
    const friends=state.ids.filter(k=>P.known(state,k)&&k!==selected && state.bonds[E.pair(k,selected)]).sort((x,y)=>state.bonds[E.pair(y,selected)]-state.bonds[E.pair(x,selected)]).slice(0,3)
    return cover(a,p)+BayCircleView.link(state,a.id)+BayHandsView.link(state,a.id)+BayWhisperView.link(state,a.id)+BayCafe.link(state,'person',a.id)+BayTogether.hint(state,state.player.room,a.id)+BayFilm.link(state,a.id)+BayKitchen.doorstep(state,a.id)+
      BayAlbum.link(state,a.id)+BayFitting.summary(state,a.id)+
      '<button data-room="'+E.city.roomFor(state,a.id,'home').key+'" class="home-line">'+E.city.address(E.city.roomFor(state,a.id,'home'))+'　›</button>'+
      (p.bio&&!BayCatalog.sisters.some(v=>v.id===a.id)?'<small>'+esc(p.bio)+'</small>':'')+
      (a.postcard?'<button data-letters="mail" class="mailPickup">'+p.name+'的明信片　›</button>':'')+
      booking(a)+'<div class="actions">'+button('chat','聊一聊',true)+(!a.date?button('invite','约她见面'):'')+
      (!state.player.busy&&!state.player.trip?'<button data-plan-meal="'+a.id+'">带菜下厨</button>':'')+
      (a.mode==='holding'?button('share',walkLabel(a,'一起吃饭')):'')+'</div>'+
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
    const album=BayFolioReader.shelf(state,a)
    return '<div class="detail"><h2>'+p.name+'的周记</h2><small>'+ (w.nextOff===today+1?'今天轮休':'第'+w.nextOff+'天轮休')+
      '</small></div><section class="project"><small>'+(w.done?'已完成':'进行中')+' · 第'+(pr.start+1)+'天开始</small>'+story+
      '<ol>'+traces+'</ol>'+visit+'</section><div><h3>最近七天</h3><div class="days">'+badges+'</div>'+events(entries)+'</div>'+
      (album?'<section class="album"><h3>作品集</h3>'+album+'</section>':'')
  }
  const messageList=a=>a.messages.filter(E.conversation.visible).map(m=>'<div class="bubble '+m.role+'">'+esc(m.text)+'<small>'+E.stamp(m.time)+'</small></div>').join('')||
    '<small>可以问问她在哪、最近做了什么，或约个时间见面。</small>'
  const promptFor=a=>a.mode==='sleep'?'她睡了，给她留言…':'给'+state.roster[a.id].name+'发消息…'
  function proposed(a) {
    const suggestion=a.messages.at(-1)?.proposal
    const lines=quickLines(a)
    const quick=lines.length?'<div class="quickLines" role="group" aria-label="发一句私信">'+lines.map(line=>
      '<button type="button" data-quick-line="'+line+'">'+line+'</button>').join('')+'</div>':''
    const tell=E.lantern.canTell(state,a.id)?'<button data-tell-light="'+a.id+'">说起海堤上的挥手</button>':''
    return quick+tell+(suggestion&&!a.date&&E.upcoming(state,suggestion.minute)===suggestion.at?
      button('proposal','查看建议 · '+E.stamp(suggestion.at)+' '+places[suggestion.place].name):'')
  }
  function quickLines(a){
    if(models.has(a.id)||pending.has(a.id)||a.mode==='sleep')return []
    return [...E.conversation.prompt(state,a),...E.smallTalk.suggestions(a)]
  }
  function refreshChat(){
    const a=state.actors[selected],form=$('compose')
    if(!a||!form||form.dataset.peer!==selected)return
    // Keep the live input (including an IME composition and its selection).
    // A reply or a minute tick can arrive while the next line is being typed.
    const messages=$('messages'),html=messageList(a)
    if(messages.innerHTML!==html){
      const atEnd=messages.scrollHeight-messages.scrollTop<=messages.clientHeight+20
      messages.innerHTML=html
      if(atEnd)messages.scrollTop=messages.scrollHeight
    }
    const suggestion=proposed(a)
    if($('suggestion').innerHTML!==suggestion)$('suggestion').innerHTML=suggestion
    const hand=$('chatTools').querySelector('[data-handwork]')
    if(!E.handwork.today(state,selected))hand?.remove()
    else if(!hand)$('chatTools').insertAdjacentHTML('afterbegin',BayHandsView.link(state,selected,true))
    $('draft').placeholder=promptFor(a)
    const submit=form.querySelector('button')
    submit.disabled=pending.has(selected)
    submit.textContent=submit.disabled?'回复中':'发送'
  }
  function chat(a,p) {
    const model=models.get(selected),waiting=pending.has(selected)
    const hero=BayCatalog.star(p)
    return cover(a,p,true)+BayWhisperView.link(state,a.id)+BayAlbum.link(state,a.id)+
    (hero?'<small>'+(model?'已启用自选接口':'本地对话 · 未连接模型服务')+'</small>':'')+booking(a)+
    '<div class="chat" id="messages" role="log" aria-live="polite">'+messageList(a)+'</div>'+
    '<div id="suggestion">'+proposed(a)+'</div>'+
    '<form id="compose" data-peer="'+a.id+'"><div class="flex"><input id="draft" autocomplete="off" maxlength="600" aria-label="私信" placeholder="'+
    esc(promptFor(a))+'" value="'+esc(drafts.get(a.id)||'')+'"><button class="primary" '+(waiting?'disabled':'')+'>'+(waiting?'回复中':'发送')+'</button></div></form>'+
    '<div class="actions" id="chatTools">'+BayHandsView.link(state,a.id,true)+button('note',a.note?'查看记忆':'让她记住')+(!a.date?button('invite','约她见面'):'')+button('model',model?(model.mode==='agent'?'智能体已配置':'模型已配置'):'接入智能体')+'</div>'
  }
  function market() {
    const counters=Object.values(E.city.sites).filter(b=>b.kind==='shop')
    counters.sort((a,b)=>Number(!!b.place)-Number(!!a.place))
    const supply=state.floor?.supply
    const n=E.city.area(P.locate(state).point)||1
    const fair=E.city.zones[n].market
    return '<div class="subhead"><h2 class="keepsake shop">街坊小店</h2><small>点产地看收成，点餐馆查用料、在途食材和现价。</small></div>'+
      (supply?`<button class="entry-row" data-site="${fair}"><span><b>${E.city.sites[fair].title} · 时蔬 ${state.groceries.rows[n].stock} 篮</b><small>随身 ${state.player.greens||0} 篮 · 买菜后回家做饭</small></span>›</button>`:'')+
      (supply?BayMarket.board(BaySupply.report(supply,state.now),state.floor.fund,E.clock):'')+
      '<div class="street-index storeIndex">'+counters.map(b=>{
        const sale=E.counter(state,b.id)
        return `<button class="entry-row" data-site="${b.id}"><img alt="" ${BayScenery.still(b,state.now%1440,{thumbnail:true})}><span>${b.title} · ${sale.staff?sale.staff.name+'当班':'已打烊'}
           <small>${b.address} · ${sale.item} ${sale.price} 金币${sale.supply?.alt?' · 换菜':''}</small></span>
           <span class="sales">余 ${sale.stock} 份<small>累计收入 ${sale.sales}</small></span></button>`
      }).join('')+'</div><div><h3>最近的交易</h3>'+events(state.events.filter(e=>(e.kind==='sale'||e.kind==='delivery')&&e.who.every(id=>P.known(state,id))).slice(-9).reverse())+'</div>'
  }
  function render(skipPanel=false) {
    drawMap()
    tea.tick()
    handset.refresh()
    if(skipPanel) return refreshChat()
    document.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===tab)))
    const a=state.actors[selected],p=state.roster[selected]
    for(const el of document.querySelectorAll('#tabs [data-tab]')){
      el.hidden=!a&&['week','chat'].includes(el.dataset.tab)
      if(el.dataset.tab==='life')el.textContent=a?'近况':'我的一天'
    }
    $('panel').innerHTML=!state.player.look&&tab==='life'?'<div class="welcome"><h2>欢迎来到栖澜市</h2><p>先创建角色，再出门认识街坊。</p></div>'+button('rename','创建角色',true):tab==='life'?(a?details(a,p):BayTea.slot(state)+BayTogether.hint(state,state.player.room)+BayMomentsView.nearby(state)+BayExplore(state,outingLimit)):tab==='week'?journal(a,p):tab==='chat'?chat(a,p):tab==='market'?market():
      '<div class="subhead"><h2>镇上见闻</h2><small>最近的相遇、工作与生活记录</small></div>'+
      events(state.events.filter(e=>['intro','photo','sketch','publish','meet','review','workpiece','pay','skill','empty','cook','offer','share','kept','supper','potluck','firstBite','bakeNote','breadInk'].includes(e.kind)&&e.who.every(id=>P.known(state,id))).slice(-45).reverse())
    if ($('messages')) $('messages').scrollTop=$('messages').scrollHeight
  }
  const dialog=$('dialog')
  const emblems=new Map([
    ['街坊与店员','crew'],['新居民入住','crew'],['我的口袋','pocket'],['城市公交','mapBook'],
    ['街坊闲聊','chatIcon'],['街角留言板','chatIcon'],['我的街景手账','journalIcon']
  ])
  dialog.addEventListener('cancel',e=>{if(switching)e.preventDefault()})
  function modal(title,body) {
    $('dialogInner').innerHTML='<div class="detail"><h2>'+title+'</h2>'+button('close','关闭')+'</div>'+body+'<div class="warn" role="alert" id="error"></div>'
    if(emblems.has(title))$('dialogInner').querySelector('h2').classList.add('keepsake',emblems.get(title))
    if (!dialog.open) dialog.showModal()
  }
  function error(e) {
    if(dialog.open && $('error')) $('error').textContent=e.message
    else notify(e.message || '操作失败')
  }
  function advancedVersion(){
    if(locked)return 0
    if(state.memoir)return 46
    if(state.reputation)return 45
    if(state.network)return 44
    if(state.clubs)return 43
    if(state.influence)return 42
    if(state.chatter)return 41
    if(state.buddies)return 40
    if(state.giving)return 39
    if(state.career)return 38
    if(state.moods)return 37
    if(state.checkIns)return 36
    if(state.feelings)return 35
    if(state.friendLife)return 34
    if(state.outings?.promises)return 33
    if(E.hasOuting(state)&&E.hasMemory(state))return 32
    return E.hasGoals(state)?31:0
  }
  function settings() {
    const formatVersion=advancedVersion()
    modal('本地存档','<small>游戏时间 · '+E.stamp(state.now)+'。离开游戏时暂停，旧档从保存时刻继续。点左上方时钟可以调速或快进。</small>'+
      (locked?'<p class="warn">旧档读取失败，已暂停保存。请恢复备份或导入有效文件。</p>':
        $('saveAlert').hidden?'':'<p class="warn">最新进度未写入，请先导出存档。</p>')+
      (formatVersion===46?'<p class="warn">当前为 v46。普通导出保留共同经历和老朋友之间的回忆，不含玩家私聊。暂停不能降版，0.21.57 及更早版本无法打开。</p>':
       formatVersion===45?'<p class="warn">当前为 v45。普通导出保留朋友口碑和居民选择，不含玩家私聊和留言。暂停不能降版，0.21.55 及更早版本无法打开。</p>':
       formatVersion===44?'<p class="warn">当前为 v44。普通导出保留朋友牵线、联谊和居民的决定，不含玩家私聊和留言。暂停不能降版，0.21.54 及更早版本无法打开。</p>':
       formatVersion===43?'<p class="warn">当前为 v43。普通导出保留小圈子成员、活动与来往，不含玩家私聊和留言。暂停不能降版，0.21.52 及更早版本无法打开。</p>':
       formatVersion===42?'<p class="warn">当前为 v42。普通导出会保留读帖邀约和行程，不含玩家私聊和留言。暂停不能降版，0.21.51 及更早版本无法打开。</p>':
       formatVersion===41?'<p class="warn">当前为 v41。普通导出保留居民动态与接话，不含玩家私聊和留言。暂停不能降版，0.21.50 及更早版本无法打开。</p>':
       formatVersion===40?'<p class="warn">当前为 v40。普通导出保留友谊、聚会与共同心愿。暂停不能降版，0.21.48 及更早版本无法打开。</p>':
       formatVersion===39?'<p class="warn">当前为 v39。普通导出保留人情往来和已购礼物。暂停不能降版，0.21.47 及更早版本无法打开。</p>':
       formatVersion===38?'<p class="warn">当前为 v38。普通导出保留职业与消费安排。暂停不能降版，0.21.46 及更早版本无法打开。</p>':
       formatVersion===37?'<p class="warn">当前为 v37。普通导出保留居民心情和日程。暂停不能降版，0.21.45 及更早版本无法打开。</p>':
       formatVersion===36?'<p class="warn">当前为 v36。普通导出保留居民主动联系。暂停不能降版，0.21.44 及更早版本无法打开。</p>':
       formatVersion===35?'<p class="warn">当前为 v35。普通导出也保留相处日记。暂停不能降版，0.21.43 及更早版本无法打开。</p>':
       formatVersion===34?'<p class="warn">当前为 v34。生活手账影响大家的日程，普通导出会保留。暂停不能降版，0.21.42 及更早版本无法打开。</p>':
       formatVersion===33?'<p class="warn">当前为 v33。普通导出保留再约日程，关闭再约不能降版。0.21.41 和更早的版本无法读取。</p>':
       formatVersion===32?'<p class="warn">当前为 v32 混合存档，旧版无法读取。普通导出会移除私人记录，已确认的行程和练习记录仍会保留。</p>':
       formatVersion===31?'<p class="warn">当前为 v31。普通导出和暂停练习都不能降版。旧版只能打开它支持的旧档，无法合并后来的进度。</p>':'')+
      (localStorage.getItem(before31)?'<small>本机的升级备份可能来自另一份存档。它保留当时的私聊，不随当前档的删除操作改变。再次升级会替换它，清除应用数据也会丢失。</small>'+
        '<div class="actions">'+button('preGoals','查看升级前的备份')+button('dropGoals','删除升级备份…')+'</div>':'')+
      (localStorage.getItem(before33)?'<small>再约前备份独立保留当时的私聊，可能来自另一份进度。清除当前记忆不会清除此副本。</small>'+
        '<div class="actions">'+button('preReunion','查看再约前备份')+button('dropReunion','删除再约前备份…')+'</div>':'')+
      (localStorage.getItem(before46)?'<small>回忆前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preMemoir','查看回忆前备份')+button('dropMemoir','删除回忆前备份…')+'</div>':'')+
      (localStorage.getItem(before45)?'<small>口碑前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preOpinions','查看口碑前备份')+button('dropOpinions','删除口碑前备份…')+'</div>':'')+
      (localStorage.getItem(before44)?'<small>牵线前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preNetwork','查看牵线前备份')+button('dropNetwork','删除牵线前备份…')+'</div>':'')+
      (localStorage.getItem(before43)?'<small>小圈子前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preClubs','查看小圈子前备份')+button('dropClubs','删除小圈子前备份…')+'</div>':'')+
      (localStorage.getItem(before42)?'<small>读帖邀约前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preIdeas','查看读帖邀约前备份')+button('dropIdeas','删除读帖邀约前备份…')+'</div>':'')+
      (localStorage.getItem(before41)?'<small>接话开启前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preChatter','查看接话前备份')+button('dropChatter','删除接话前备份…')+'</div>':'')+
      (localStorage.getItem(before40)?'<small>长期友谊开启前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preBuddies','查看友谊前备份')+button('dropBuddies','删除友谊前备份…')+'</div>':'')+
      (localStorage.getItem(before39)?'<small>人情往来开启前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preGiving','查看往来前备份')+button('dropGiving','删除往来前备份…')+'</div>':'')+
      (localStorage.getItem(before38)?'<small>职业手账开启前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preCareer','查看职业前备份')+button('dropCareer','删除职业前备份…')+'</div>':'')+
      (localStorage.getItem(before37)?'<small>居民心情开启前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preMood','查看心情前备份')+button('dropMood','删除心情前备份…')+'</div>':'')+
      (localStorage.getItem(before36)?'<small>主动联系前的本机备份含当时的私聊，可能来自另一份进度。删除当前记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preReach','查看联系前备份')+button('dropReach','删除联系前备份…')+'</div>':'')+
      (localStorage.getItem(before35)?'<small>相处日记开启前的本机备份含当时的私聊，可能来自另一份进度。删除记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preHeart','查看日记前备份')+button('dropHeart','删除日记前备份…')+'</div>':'')+
      (localStorage.getItem(before34)?'<small>生活手账开启前的本机备份含当时的私聊，可能来自另一份进度。删除当前记忆不会清除这份副本。</small>'+
        '<div class="actions">'+button('preLife','查看手账前备份')+button('dropLife','删除手账前备份…')+'</div>':'')+
      '<label class="check"><input type="checkbox" id="history"> 同时导出私聊、群聊、朋友圈、结伴纪念品和私人记忆（个人存档）</label>'+
      '<small>可读 v1 至 v46。普通导出保留入住、同款照片、明信片、已确认的行程、邀约决定和练习启停。勾选后还会带上页边悄悄话、搭把手、手机壁纸、结伴便签、接话、拼图、咖啡口味和近况互动。结伴或表情短句和新记忆共存时使用 v32，开启再约至少需要 v33，开启生活手账至少需要 v34，相处日记至少需要 v35，主动联系至少需要 v36，居民心情至少需要 v37，职业手账至少需要 v38，人情往来至少需要 v39，长期友谊至少需要 v40，朋友圈接话至少需要 v41，读帖邀约至少需要 v42，兴趣小圈子至少需要 v43，朋友牵线至少需要 v44，朋友口碑至少需要 v45，共同回忆使用 v46。换档前请导出个人存档。</small>'+
      '<small>导出文件为明文，包含自定义立绘与设定、身份、约定、合照与背面留言、来访、厨房手记、速写、借画、口感卡、路上挥手、同行看灯和介绍朋友的经历。朋友圈只在个人世界显示。模型密钥不会导出。</small>'+
      '<div class="actions">'+button('export','导出存档',true)+button('import','导入存档')+'</div><hr>'+
      '<div class="actions">'+(selected?button('model','智能体设置'):'')+button('new','另开新档')+'</div>'+
      (localStorage.getItem(key+'.previous')?button('restore','查看上次替换前的备份'):''))
  }
  function saveSummary(s,title) {
    const p=s.player
    const where=p.look?P.describe(s):'还没创建角色'
    return '<section class="savePreview"><small>'+title+' · '+E.stamp(s.now)+'</small><b>'+
      (p.look?esc(p.name):'新旅程')+'</b><span>'+esc(where)+'</span><small>认识 '+Object.keys(p.contacts).length+
      ' 人 · 厨房手记 '+(p.recipes?.length||0)+' 道 · '+p.cash+' 金币</small></section>'
  }
  function importData(text,source='导入') {
    if(switching)return
    try {
      const next=E.load(text)
      E.real.resume(next.state)
      const current=advancedVersion()
      const prior=locked?'<p class="warn">本机存档无法读取，已有备份会保留。</p>':saveSummary(state,current?'本机 v'+current:'本机')
      const version=next.version
      const hint=current&&version<current?
        '这是恢复旧档，不能把 v'+current+' 转为旧版。新进度不会合并。当前 v'+current+' 会存入上次换档备份，再次换档会替换它。建议先导出个人存档。':
        version===46&&current!==46?'这份 v46 存档需要 0.21.58 或更新版本，不能合并到原档。':
        version===45&&current!==45?'这份 v45 存档需要 0.21.56 或更新版本，不能合并到原档。':
        version===44&&current!==44?'这份 v44 存档需要 0.21.55 或更新版本，不能合并到原档。':
        version===43&&current!==43?'这份 v43 存档需要 0.21.53 或更新版本，不能合并到原档。':
        version===42&&current!==42?'这份 v42 存档需要 0.21.52 或更新版本，不能合并到原档。':
        version===41&&current!==41?'这份 v41 存档需要 0.21.51 或更新版本，不能合并到原档。':
        version===40&&current!==40?'这份 v40 存档需要 0.21.49 或更新版本，不能合并到原档。':
        version===39&&current!==39?'这份 v39 存档需要 0.21.48 或更新版本，不能合并到原档。':
        version===38&&current!==38?'这份 v38 存档需要 0.21.47 或更新版本，不能合并到原档。':
        version===37&&current!==37?'这份 v37 存档需要 0.21.46 或更新版本，不能合并到原档。':
        version===36&&current!==36?'这份 v36 存档需要 0.21.45 或更新版本，不能合并到原档。':
        version===35&&current!==35?'这份 v35 存档需要 0.21.44 或更新版本，不能合并到原档。':
        version===34&&current!==34?'这份 v34 存档需要 0.21.43 或更新版本，不能合并到原档。':
        version===33&&current!==33?'这份 v33 存档需要 0.21.42 或更新版本，不能合并到原档。':
        version===32&&current!==32?'这份 v32 混合存档旧版无法打开，不能合并到原档。':
        version===31&&!current?'这份 v31 存档旧版无法打开。暂停练习或普通导出也不能降版。':''
      modal('确认更换存档','<div class="saveComparison">'+prior+saveSummary(next.state,source+' v'+version)+'</div>'+
        '<small>从保存的游戏时间继续，离开期间没有补算。</small>'+
        (hint?'<p class="warn">'+hint+'</p>':'')+
        (E.missingTalk(next.state)?'<p class="warn">这份文件里有近况私聊只剩占位提示，无法恢复原话或据此重建偏好。若有重存前的个人备份，请优先使用。</p>':'')+
        '<small>共 '+next.state.commands.length+' 次操作，'+(next.personal?'包含':'不含')+'私人记录。'+
        (locked?'':'确认后保留当前进度为本机最近一份备份。')+'两个档案不会自动合并。</small><button id="accept" class="primary">确认导入</button>')
      dialog.scrollTop=0
      $('accept').onclick=()=>{try{replace(next.state,()=>{
        if(!state.player.look)actions.rename()
        notify('已切换到导入的存档')
      })}catch(e){error(e)}}
    } catch(err){error(Error(/设备时间|时钟/.test(err.message)?err.message:'文件损坏或格式不兼容，原进度未改动。'))}
  }
  window.bayImport=text=>importData(text)
  function exportData() {
    const data=E.save(state,$('history').checked)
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
  function stopReply(id){
    const controller=pending.get(id)
    pending.delete(id)
    controller?.abort()
  }
  async function send(text,peer,id=peer||selected) {
    if(pending.has(id)) throw Error('请等这位朋友回复后再发')
    tick()
    const speaker=state.actors[id],model=models.get(id)
    const active=model&&speaker.mode!=='sleep'&&!E.cafeMemory.intent(state,id,text)&&!E.plans.topic(state,id,text)&&
      !E.residents.topic(state,id,text)&&!E.conversation.topic(state,id,text)
    if(peer){
      const b=state.player.busy
      if(b?.kind!=='potluck'||b.id!==peer)throw Error('已经散场了。消息没有发出。')
    }
    const clear=()=>{
      if(peer){
        mealDrafts.delete(id)
        if($('mealCompose')?.dataset.peer===id)$('mealDraft').value=''
      }else{
        drafts.delete(id)
        handset.clear(id)
        if($('compose')?.dataset.peer===id)$('draft').value=''
      }
    }
    const note=!peer&&text.trim().match(/^记住[，,：: ]*(.+)$/)
    if(note) {notify(act('note',{text:note[1]},id));clear();render();return}
    const place=E.safePlace.find(k=>text.includes(places[k].name) || text.includes(places[k].name.slice(-3)))
    const minute=E.slots.find(m=>text.includes(E.clock(m)))
    if(!peer && place && minute && /见|约|去|一起/.test(text)){
      clear()
      if($('handset').open){handset.close();choose(id)}
      openInvite(place,minute)
      return
    }
    const status=act('chat',{text,online:!!active},id)
    const line=speaker.messages.at(-1)
    clear()
    const redraw=event=>{
      render(keepDraft())
      if($('mealCompose')?.dataset.peer===id)street.transcript(event)
    }
    if(!active||status){redraw('pair');if(status)notify(status);return}
    const controller=new AbortController()
    const current=()=>pending.get(id)===controller&&state.actors[id]===speaker&&speaker.mode!=='sleep'&&speaker.messages.at(-1)===line
    pending.set(id,controller);redraw('line')
    const timeout=setTimeout(()=>controller.abort(),35000)
    let received=false
    try {
      const packet=E.agents.observe(state,id,BayVoices[id])
      const answer=await E.agents.request(packet,model,controller.signal)
      if(switching)await switching
      if(current()){
        tick()
        if(current()){act('answer',answer,id);received=true}
      }
    } catch {
      if(switching)await switching
      if(current()){
        tick()
        if(current()){
          act('answer',{text:E.reply(state,speaker,text)},id)
          received=true
          notify('模型未响应，已使用本地回复。请检查接口与跨域配置。')
        }
      }
    } finally {
      clearTimeout(timeout)
      if(pending.get(id)===controller){pending.delete(id);redraw(received?'line':null)}
    }
  }
  const plaza=BayPlaza({modal,notify,player:()=>state.player,esc})
  function gather(){
    const rows=state.events.filter(e=>['talk','play'].includes(e.kind)||e.kind==='review'&&e.drafts&&e.who.every(k=>P.known(state,k))).slice(-18).reverse()
    const html=rows.map(e=>{
      const person=i=>P.known(state,e.who[i])?state.roster[e.who[i]].name:'居民'+(i?'乙':'甲')
      const lines=e.kind==='review'?'<p>'+esc(e.text)+'</p>':e.lines.map((line,i)=>'<p>'+person(i%2)+'　'+esc(line)+'</p>').join('')
      const game=e.hands?'<strong>'+e.hands.map((h,i)=>person(i)+'出'+E.social.hands[h]).join('，')+' · '+
        (e.winner?person(e.who.indexOf(e.winner))+'赢了':'平手')+'</strong>':''
      const replay=e.who.every(k=>P.known(state,k))?'<button data-recall="'+e.id+'">'+(e.hands?'回看这一局':e.kind==='review'?'看看两本草稿':'听听那一次')+'</button>':''
      return '<article class="exchange"><time>'+E.stamp(e.time)+' · '+places[e.place].name+'</time>'+lines+game+replay+'</article>'
    }).join('')
    modal('街坊闲聊','<small>本地居民在公共场所相遇时的交谈和对局。认识后会显示名字。</small>'+BayTogether.papers(state)+'<div class="street-index">'+(html||'暂时没人碰面，等街坊出门再来看看。')+'</div>')
  }
  function album(id='',index=0){
    const photos=state.player.photos||[],pic=photos.filter(p=>!id||p.id===id).at(-index-1)
    const share=pic?'<button type="button" class="mmSharePhoto" data-moment-photo="'+photos.indexOf(pic)+'">发到朋友圈</button>':''
    modal(id?'和'+state.roster[id].name+'的合照':'双人相册',BayAlbum.view(state,id,index)+share+
      BayMomentsView.huntLink(state,id)+BayGroupView.album(state,id))
    dialog.scrollTop=0
  }
  function waitUntil(at,label){
    return '<button type="button" data-wait-till="'+at+'">'+label+' · '+E.stamp(at)+'</button>'
  }
  const speeds={pause:['暂停','手动推进'],normal:['悠闲','12 秒过 1 分钟'],fast:['快速','3 秒过 1 分钟']}
  function gameTime(){
    if(locked)throw Error('请先从设置恢复存档。')
    if(!state.player.look)return actions.rename()
    const {now,player,timeline}=state,task=player.trip||player.busy
    const morning=E.day(now)*E.DAY+480+(now%E.DAY>=480?E.DAY:0)
    const appointment=state.ids.map(id=>state.actors[id]).filter(a=>a.date&&a.date.at>now)
      .sort((a,b)=>a.date.at-b.date.at)[0]
    let meet=''
    if(appointment){
      const {at,place,needsConfirmation}=appointment.date,to=E.city.venues[place]
      const when=!task&&player.site!==to?P.leaveBy(state,to,at):at
      meet='<p>'+E.stamp(at)+' · '+state.roster[appointment.id].name+'在'+places[place].name+'等你'+
        (needsConfirmation?'，记得确认出发。':'。')+'</p>'
      if(!task&&!needsConfirmation&&when>now)
        meet+=waitUntil(when,player.site===to?'等到见面时间':'等到建议出发时间')
    }
    const skip=task?button('finishTask',(player.trip?'直接到达':'完成这段活动')+' · '+E.stamp(task.until),true):''
    modal('游戏时间','<section id="gameTime"><div class="timePlace"><b>'+E.stamp(now)+'</b><small>'+
      P.describe(state)+'</small></div>'+skip+meet+
      '<h3>时间流速</h3><div class="timeChoices">'+Object.entries(speeds).map(([key,[name,hint]])=>
        '<button type="button" data-pace="'+key+'" aria-pressed="'+(key===timeline.pace)+'">'+name+'<small>'+hint+'</small></button>').join('')+
      '</div><h3>等一会儿</h3><div class="timeChoices">'+[1,10,60].map(n=>
        '<button type="button" data-wait-till="'+(now+n)+'">＋'+(n===60?'1 小时':n+' 分钟')+'<small>'+E.clock(now+n)+'</small></button>').join('')+
      '</div>'+waitUntil(morning,'等到早上')+
      '<small>出门默认直接到达。快进时街坊照常行动，可能错过约定。打开这个面板或离开游戏时暂停。</small></section>')
    E.real.tick(state,false)
  }
  function changeTime({pace,until,finish}){
    if(locked||switching||!state.player.look)throw Error('暂时不能调整时间。')
    const trip=state.player.trip,room=dialog.open&&$('door')?.value
    if(pace)E.real.setPace(state,pace)
    else if(finish)E.real.finish(state)
    else E.real.skip(state,until)
    if(dialog.open)dialog.close()
    persist()
    render(keepDraft())
    if(trip&&!state.player.trip){
      BayView.control('focus',state,null)
      street.click(state.player.room?{room:state.player.room}:{site:state.player.site})
    }else if(room)street.click({room})
    notify((pace?'已切换到'+speeds[pace][0]+' · ':'现在是 ')+E.stamp(state.now))
  }
  const actions={
    gameTime,finishTask:()=>changeTime({finish:true}),
    gather,plaza:()=>state.player.look?plaza.open():actions.rename(),directory:street.directory,neighbors:street.neighbors,newcomer:street.newcomer,bag:street.bag,
    close:()=>dialog.close(),chat:()=>{tab='chat';render()},
    outside:()=>choose(null),
    sketchbook:()=>modal('我的街景手账',BayExplore.book(state)),
    publish:()=>{const line=act('publish');dialog.close();render();notify(line)},
    rename:()=>BayCreator.open(state.player,modal),
    outfits:()=>BayCreator.open(state.player,modal,'suits'),
    fitting:()=>BayCreator.open(state.player,modal,'shop'),
    wearTote:()=>BayCreator.open(state.player,modal,'tote'),
    attend:()=>together('attend'),share:()=>together('share'),
    coach:()=>{
      const reason=E.lessonConflict(state,selected), p=state.roster[selected]
      P.ensureFree(state)
      modal('陪'+p.name+'练习',reason?'<p>'+reason+'</p>':
        '<p>和她一起'+p.lesson+'，需要 '+E.lessonMinutes+' 分钟。到场后才能开始。点时钟可以直接练完。</p>'+button('beginLesson',walkLabel(state.actors[selected],'一起练 '+E.lessonMinutes+' 分钟'),true))
    },
    beginLesson:()=>together('coach'),
    proposal:()=>{
      const v=state.actors[selected].messages.at(-1)?.proposal
      if(!v||v.at!==E.upcoming(state,v.minute))throw Error('建议已过期')
      openInvite(v.place,v.minute)
    },
    invite:openInvite,
    note:()=>modal('只让'+state.roster[selected].name+'记住','<form id="note"><textarea id="memo" rows="4" maxlength="200" placeholder="例如，我明早九点有面试，今晚不想再练了。">'+esc(state.actors[selected].note)+'</textarea><small>留空保存可清除。模型开启后，这条记忆会随你给她发的私聊发送至所选服务。</small><button class="primary">保存</button></form>'),
    model:()=>modal('仅为'+state.roster[selected].name+'配置','<form id="model"><small>只有发私信时才会发送这位居民的设定、近期对话、你们的页边悄悄话、最近一起留的搭把手小样、个人备忘、经历、她自己的性格和家境、她和亲友的往事、玩家名字、称呼、代词、她见过的穿搭、最近一张双人照的文字摘要、一起下厨的菜品和菜钱、她亲眼看过的速写或片尾、她参与的借画答复、你为她介绍的朋友与公共场合的后续往来、她最近的完稿和当时的评语、点心台的口感卡、她看过的门口合照、窗边见闻和你是否告诉过她那次挥手、可约时段。请仅使用可信 HTTPS 服务。配置只留在本次会话，换档会清空。</small><label>协议<select id="protocol"><option value="agent">居民智能体 · bay-agent/1</option><option value="chat">兼容 Chat Completions</option></select></label><label>完整接口地址<input id="endpoint" type="url" required placeholder="https://…/reply"></label><label>模型名（Chat Completions 必填）<input id="modelName" autocomplete="off"></label><label>API Key（可选）<input type="password" id="secret" autocomplete="off"></label><button class="primary">本次启用</button>'+button('offline','切回本地回复')+'</form>'),
    offline:()=>{stopReply(selected);models.delete(selected);dialog.close();render()},
    saveHelp:settings,export:exportData, import:()=>{if(android)android.importFile();else $('importFile').click()},
    restore:()=>importData(localStorage.getItem(key+'.previous'),'上次换档前'),
    preGoals:()=>importData(localStorage.getItem(before31),'升级前'),
    dropGoals:()=>modal('删除升级前的备份','<p>仅删除本机升级前的个人备份。删除后无法撤销，当前进度和上次换档备份会保留。</p>'+
      button('clearGoals','确认删除升级备份',true)+button('saveHelp','保留备份')),
    clearGoals:()=>{localStorage.removeItem(before31);settings()},
    preReunion:()=>importData(localStorage.getItem(before33),'再约前'),
    dropReunion:()=>modal('删除再约前备份','<p>只删除这份含私聊的本机副本，无法撤销。当前进度和其他备份不受影响。</p>'+
      button('clearReunion','确认删除再约前备份',true)+button('saveHelp','保留备份')),
    clearReunion:()=>{localStorage.removeItem(before33);settings()},
    preMemoir:()=>importData(localStorage.getItem(before46),'回忆前'),
    dropMemoir:()=>modal('删除回忆前备份','<p>只删除开启共同回忆前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearMemoir','确认删除回忆前备份',true)+button('saveHelp','保留备份')),
    clearMemoir:()=>{localStorage.removeItem(before46);settings()},
    preOpinions:()=>importData(localStorage.getItem(before45),'口碑前'),
    dropOpinions:()=>modal('删除口碑前备份','<p>只删除开启朋友口碑前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearOpinions','确认删除口碑前备份',true)+button('saveHelp','保留备份')),
    clearOpinions:()=>{localStorage.removeItem(before45);settings()},
    preNetwork:()=>importData(localStorage.getItem(before44),'牵线前'),
    dropNetwork:()=>modal('删除牵线前备份','<p>只删除开启朋友牵线前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearNetwork','确认删除牵线前备份',true)+button('saveHelp','保留备份')),
    clearNetwork:()=>{localStorage.removeItem(before44);settings()},
    preClubs:()=>importData(localStorage.getItem(before43),'小圈子前'),
    dropClubs:()=>modal('删除小圈子前备份','<p>只删除小圈子开启前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearClubs','确认删除小圈子前备份',true)+button('saveHelp','保留备份')),
    clearClubs:()=>{localStorage.removeItem(before43);settings()},
    preIdeas:()=>importData(localStorage.getItem(before42),'读帖邀约前'),
    dropIdeas:()=>modal('删除读帖邀约前备份','<p>只删除读帖邀约开启前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearIdeas','确认删除读帖邀约前备份',true)+button('saveHelp','保留备份')),
    clearIdeas:()=>{localStorage.removeItem(before42);settings()},
    preChatter:()=>importData(localStorage.getItem(before41),'接话前'),
    dropChatter:()=>modal('删除接话前备份','<p>只删除朋友圈接话开启前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearChatter','确认删除接话前备份',true)+button('saveHelp','保留备份')),
    clearChatter:()=>{localStorage.removeItem(before41);settings()},
    preBuddies:()=>importData(localStorage.getItem(before40),'友谊前'),
    dropBuddies:()=>modal('删除友谊前备份','<p>只删除长期友谊开启前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearBuddies','确认删除友谊前备份',true)+button('saveHelp','保留备份')),
    clearBuddies:()=>{localStorage.removeItem(before40);settings()},
    preGiving:()=>importData(localStorage.getItem(before39),'往来前'),
    dropGiving:()=>modal('删除往来前备份','<p>只删除人情往来开启前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearGiving','确认删除往来前备份',true)+button('saveHelp','保留备份')),
    clearGiving:()=>{localStorage.removeItem(before39);settings()},
    preCareer:()=>importData(localStorage.getItem(before38),'职业前'),
    dropCareer:()=>modal('删除职业前备份','<p>只删除职业手账开启前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearCareer','确认删除职业前备份',true)+button('saveHelp','保留备份')),
    clearCareer:()=>{localStorage.removeItem(before38);settings()},
    preMood:()=>importData(localStorage.getItem(before37),'心情前'),
    dropMood:()=>modal('删除心情前备份','<p>只删除居民心情开启前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearMood','确认删除心情前备份',true)+button('saveHelp','保留备份')),
    clearMood:()=>{localStorage.removeItem(before37);settings()},
    preReach:()=>importData(localStorage.getItem(before36),'联系前'),
    dropReach:()=>modal('删除联系前备份','<p>只删除主动联系开启前的个人备份，无法撤销。当前进度和其他备份会保留。</p>'+
      button('clearReach','确认删除联系前备份',true)+button('saveHelp','保留备份')),
    clearReach:()=>{localStorage.removeItem(before36);settings()},
    preHeart:()=>importData(localStorage.getItem(before35),'日记前'),
    dropHeart:()=>modal('删除日记前备份','<p>只删除相处日记开启前的个人备份，无法撤销。当前日记和其他备份会保留。</p>'+
      button('clearHeart','确认删除日记前备份',true)+button('saveHelp','保留备份')),
    clearHeart:()=>{localStorage.removeItem(before35);settings()},
    preLife:()=>importData(localStorage.getItem(before34),'手账前'),
    dropLife:()=>modal('删除手账前备份','<p>只删除生活手账开启前的个人备份，无法撤销。当前手账和其他备份会保留。</p>'+
      button('clearLife','确认删除手账前备份',true)+button('saveHelp','保留备份')),
    clearLife:()=>{localStorage.removeItem(before34);settings()},
    new:()=>modal('另开新档','<p>将重新生成天气和工作安排。本机保留最近一次被替换的存档，如需长期保留请先导出。</p>'+button('reset','确认另开新档',true)),
    reset:()=>replace(E.real.start(1+Math.floor(Math.random()*2147483646)),()=>actions.rename())
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='mealDraft')mealDrafts.set(e.target.form.dataset.peer,e.target.value)
    if(e.target.id==='draft')drafts.set(e.target.form.dataset.peer,e.target.value)
  })
  document.addEventListener('submit',e=>{
    e.preventDefault()
    try {
      switch(e.target.id) {
        case 'avatar':act('avatar',BayCreator.read(e.target));plaza.leave();break
        case 'settle':street.settle();return
        case 'invite':{
          const slot=$('when').selectedOptions[0]
          if(!slot?.value)return
          try{notify(act('invite',{minute:Number(slot.value),expectedAt:Number(slot.dataset.at),place:$('where').value}))}
          catch(err){refreshInvite();throw err}
          break
        }
        case 'compose':send($('draft').value).catch(error);return
        case 'mealCompose':send($('mealDraft').value,e.target.dataset.peer).catch(error);return
        case 'note':notify(act('note',{text:$('memo').value}));break
        case 'model':{
          const url=new URL($('endpoint').value)
          if(url.protocol!=='https:'||url.username||url.password)throw Error('请输入 HTTPS 接口地址')
          const mode=$('protocol').value,name=$('modelName').value.trim()
          if(mode==='chat'&&!name)throw Error('请填写模型名')
          stopReply(selected)
          models.set(selected,{mode,url:url.href,name,secret:$('secret').value.trim()})
          break
        }
      }
      dialog.close();render()
    } catch(err){error(err)}
  })
  document.addEventListener('click',e=>{
    const el=e.target.closest('button,[data-site],[data-watch],[data-bus]')
    if(!el || el.type==='submit'&&el.form) return
    const d=el.dataset
    try {
      if(switching)return
      if(!state.player.look&&el.closest('main')&&el.id!=='settings'&&!d.map&&d.action!=='gather'){
        actions.rename();return
      }
      if(d.pace)return changeTime({pace:d.pace})
      if(d.waitTill)return changeTime({until:Number(d.waitTill)})
      if(circles.click(el)||hands.click(el)||whispers.click(el)||lantern.click(el)||tea.click(el)||hall.click(el)||friends.click(el))return
      if(d.quickLine){
        tick()
        if(!selected||!quickLines(state.actors[selected]).includes(d.quickLine))return
        // Keep the draft and its selection. These are fixed offline lines.
        act('chat',{text:d.quickLine})
        refreshChat()
        handset.refresh()
        $('messages').scrollTop=$('messages').scrollHeight
        return
      }
      if(d.firstStop){
        tick()
        const target=BayExplore.action(state,d.firstStop)
        if(!target)return notify('街上的情况变了，再看一眼吧。')
        return street.click(target)
      }
      if(d.outingLimit!==undefined){
        const next=Number(d.outingLimit)
        if(![0,5,15].includes(next))return
        outingLimit=next
        render()
        $('panel').querySelector('[data-outing-limit="'+next+'"]')?.focus({preventScroll:true})
        return
      }
      if(d.momentHunt!==undefined||d.momentPhoto!==undefined||d.finder){
        if(dialog.open)dialog.close()
        return handset.startFeed({photo:d.momentPhoto,id:d.finder,hunt:d.momentHunt!==undefined})
      }
      if(d.shutter){
        act('photo',{},d.shutter)
        render()
        return album(d.shutter)
      }
      if(d.photos!==undefined)return album(d.photos,Number(d.pageIndex||0))
      if(d.printGroup)return BayGroupView.show(state,d.printGroup)
      if(d.photoCrop!==undefined){
        const sheet=el.closest('.photoSheet'),close=sheet.dataset.close!=='true'
        sheet.dataset.close=String(close)
        el.setAttribute('aria-pressed',String(close))
        el.querySelector('.photoCrop').textContent=(close?'看全身':'看近景')+'　⤢'
        return
      }
      if(d.tellLight){
        const field=$('draft')
        if(!field||d.tellLight!==selected||!E.lantern.canTell(state,selected))return
        if(!field.value){
          field.value=E.lantern.phrase
          drafts.set(selected,field.value)
        }else if(field.value!==E.lantern.phrase)notify('先把手头这句话写完吧。')
        field.focus()
        return
      }
      if(d.askPhoto||d.askLook){
        choose(d.askPhoto||d.askLook);actions.chat()
        $('draft').value=d.askPhoto?'还记得我们上次在哪儿拍的合照吗？':'你看我今天穿了什么？'
        drafts.set(selected,$('draft').value)
        $('draft').focus()
        return
      }
      if(d.actorFit)return BayFitting.mirror(state,d.actorFit)
      if(street.click({...d,selected}))return
      if(d.person){
        choose(d.person)
        if(el.closest('#forecast'))$('panel').querySelector('.prom')?.scrollIntoView({block:'nearest'})
      }
      else if(d.tab){tab=d.tab;journalDay=null;$('journal').scrollTop=0;render()}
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
      else if(el.id==='settings') settings()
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
        if(restored.version<5 && !localStorage.getItem(key+'.previous'))localStorage.setItem(key+'.previous',raw)
        E.real.resume(restored.state)
        state=restored.state
      }else state=E.real.start()
    }catch(err){locked=true;state=E.real.start();notify('读档失败，已暂停保存。'+err.message)}
    render();persist()
    if(!locked&&!state.player.look)actions.rename()
    // The map's ResizeObserver moves the camera and updates visible
    // sprites. Rebuilding every actor here also restarts their gestures.
    if(!window.ResizeObserver)window.addEventListener('resize',drawMap)
    document.addEventListener('visibilitychange',()=>{
      E.real.tick(state,false)
      if(!document.hidden)tick()
    })
    window.addEventListener('pagehide',()=>E.real.tick(state,false))
    window.addEventListener('focus',tick)
    setInterval(tick,1000)
  }
  if(ios) {window.bayBoot=boot;ios.postMessage({kind:'load'})}
  else boot()
})()
