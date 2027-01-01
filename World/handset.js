// 栖信只展示居民已经拥有的对话和约定。发信仍走手账的同一条指令。
(function(root){
  'use strict'
  const E=BayWorld,B=BayCatalog
  const followups=new Set(Object.values(E.conversation.lines))
  const paths={
    close:'M6 6l12 12M6 18L18 6',
    back:'M15 5l-7 7 7 7',
    next:'M9 5l7 7-7 7',
    home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
    talk:'M11 3C5 3 2 6 2 11c0 3 1 5 4 6l-1 4 5-2c7 1 12-3 12-8 0-4-4-8-11-8ZM6 12q2-3 6-1t6-1',
    people:'M7 3h11q2 0 2 2v14q0 2-2 2H7q-2 0-2-2V5q0-2 2-2ZM3 8h3m-3 8h3m9-7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm-7 8q.7-3.6 4.5-3.6T17 17',
    plan:'M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM8 3v4m8-4v4M4 10h16M8 15l3 3 5-5',
    album:'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM3 17l6-6 5 6m-2-2 4-4 5 5M14 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
    mail:'M2 7q0-2 2-2h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2ZM3 6l9 8 9-8M3 18l6-6m6 0 6 6',
    street:'M3 15V9l16-6v18ZM3 9q-2 3 0 6m3 1 2 5h3l-2-4M22 10v4',
    moments:'M12 8c6-9-6-9 0 0m3 2c11 1 5-10 0 0m0 4c5 10 11-1 0 0m-3 2c-6 9 6 9 0 0m-3-2c-11-1-5 10 0 0m0-4c-5-10-11 1 0 0m5 2a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    send:'M3 4l18 8-18 8 3-8ZM6 12h14',
    star:'M12 2q0 10-10 10 10 0 10 10 0-10 10-10-10 0-10-10Z'
  }
  const icon=k=>'<svg class="phIcon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
  const count=n=>n>99?'99+':String(n)
  const dot=n=>n?'<b class="phDot">'+count(n)+'</b>':''
  const clip=(v,n)=>Array.from(v).slice(0,n).join('')
  const key=v=>v.normalize('NFKC').toLowerCase().replace(/\s/g,'')
  const nearEnd=el=>el.scrollHeight-el.scrollTop-el.clientHeight<18
  const shortcuts={...BayMomentsView.navs,...BayOutingView.navs,talk:'栖信',people:'通讯录',plan:'日程',album:'相册',mail:'信箱',street:'街坊闲聊',groups:'小群聊',group:'群聊回放'}
  const $=id=>document.getElementById(id)
  function mount({state,esc,card,drafts,pending,models,post,quickLines,quick,pick,external,tick,error,act,travel,redraw,changeTime}){
    const box=$('handset'),launcher=$('phone'),phone=BayPhone.create()
    const route=()=>stack.at(-1)
    let stack=[],toastTimer,frame
    const avatar=p=>'<span class="phFace">'+card(p,'px_head')+'</span>'
    const to=(page,id='')=>'type="button" data-go="'+page+'"'+(id?' data-id="'+id+'"':'')
    const groups=BayGroupView.mount({esc,to,icon,avatar})
    const cafe=BayCafePage.mount({state,esc,to,icon,avatar,act,tick,pending,go,route,refresh,note})
    const plans=BayPlanCard.mount({state,esc,to,icon,avatar,act,tick,pending,go,route,note,redraw,changeTime})
    const residents=BayResidentPage.mount({state,esc,to,icon,avatar,act,tick,pending,go,route,note,redraw})
    const moments=BayMomentsView.mount({state,box,to,esc,avatar,icon,route,go,tick,act,refresh,close,travel})
    const outings=BayOutingView.mount({state,box,to,esc,icon,route,go,tick,act,refresh,redraw,close,travel,note})
    const shortcut=(k,n)=>'<button '+to(k)+'><i>'+icon(k)+dot(n)+'</i>'+shortcuts[k]+'</button>'
    function when(s,t){
      const age=E.day(s.now)-E.day(t)
      return age===0?E.clock(t):age===1?'昨天':'第'+(E.day(t)+1)+'天'
    }
    function badge(info){
      const invites=plans.active(state()).length
      const n=info.unread+info.ready+invites,b=launcher.querySelector('b')
      b.hidden=!n
      b.textContent=n?count(n):''
      const title='手机'+(info.unread?'，'+info.unread+' 条未读':'')+(info.ready?'，'+info.ready+' 封待取':'')+(invites?'，'+invites+' 份邀约':'')
      launcher.setAttribute('aria-label',title)
      launcher.title=title
    }
    function note(text){
      let el=$('phNote')
      if(!box.open||!el)return false
      clearTimeout(toastTimer)
      el.textContent=text
      el.hidden=false
      toastTimer=setTimeout(()=>{el.hidden=true},3400)
      return true
    }
    function read(){
      frame=0
      if(document.hidden||!state())return
      const log=box.open?$('phLog'):$('messages')
      if(!log||!log.clientHeight||!nearEnd(log))return
      if(document.querySelector('dialog[open]:not(#handset)'))return
      const id=box.open?route()?.id:$('compose')?.dataset.peer
      if(!id||!box.open&&document.body.classList.contains('folded'))return
      const rect=log.getBoundingClientRect()
      const vv=root.visualViewport,bottom=vv?vv.height+vv.offsetTop:innerHeight
      if(rect.bottom>bottom+1||rect.bottom<24)return
      if(!box.open){
        const journal=$('journal').getBoundingClientRect()
        if(rect.bottom>journal.bottom+1||rect.bottom<journal.top+24)return
      }
      const s=state()
      if(!phone.list(s).rows.find(r=>r.id===id)?.unread)return
      if(phone.read(s,id))badge(phone.list(s))
    }
    function scheduleRead(){
      if(!frame)frame=requestAnimationFrame(read)
    }
    function close(){
      BayOutingPuzzleView.close()
      if(box.open)box.close()
      document.querySelector('main')?.classList.remove('behindPhone')
      box.replaceChildren()
      stack=[]
      clearTimeout(toastTimer)
      scheduleRead()
    }
    function savePlace(){
      const page=route()
      if(!page)return
      const list=$('phList')||$('phLog')
      if(list)page.top=page.screen==='thread'&&nearEnd(list)?null:list.scrollTop
      if($('phSearch'))page.term=$('phSearch').value
    }
    function go(screen,id,data={}){
      savePlace()
      if(screen==='back')stack.pop()
      else if(screen==='home')stack=[{screen}]
      else stack.push({screen,id,...data})
      refresh(true)
    }
    function layout(){
      if(!box.open)return
      const vv=root.visualViewport
      box.style.setProperty('--usable',Math.floor(vv?.height||innerHeight)+'px')
      box.style.setProperty('--vp-top',(vv?.offsetTop||0)+'px')
      scheduleRead()
    }
    function open(id){
      tick()
      go('home')
      box.showModal()
      document.querySelector('main')?.classList.add('behindPhone')
      layout()
      if(id&&E.presence.known(state(),id)){
        stack.push({screen:'talk'})
        go('thread',id)
      }
    }
    function nav(title){
      const wallpaper=state().player.look?'<button type="button" data-mm-wallpaper aria-label="换手机壁纸">'+icon('album')+'壁纸</button>':''
      return '<div class="phBar">'+(route().screen==='home'?'<strong>栖澜市</strong>'+wallpaper:
        '<button '+to('back')+' aria-label="返回">'+icon('back')+'</button><strong id="phTitle">'+esc(title)+'</strong>'+
        '<button '+to('home')+' aria-label="手机桌面">'+icon('home')+'</button>')+
        '<button '+to('close')+' aria-label="收起手机" autofocus>'+icon('close')+'</button></div>'
    }
    function dates(s,rows){
      return rows.map(({id})=>s.actors[id]).filter(a=>a.date).sort((a,b)=>a.date.at-b.date.at)
    }
    function desk(s,{rows,unread,ready}){
      const latest=rows.find(r=>r.unread)||rows[0],datesSoon=dates(s,rows)
      const now=E.stamp(s.now)
      let preview
      if(latest){
        const r=latest,sub=r.unread?r.unread+' 条新消息':pending.has(r.id)?'正在回复…':r.queued?'已留言':r.asleep?'休息中':'继续聊天'
        preview='<button class="phAlert" '+to('thread',r.id)+'>'+avatar(s.roster[r.id])+
          '<span><span class="phLine"><b>'+esc(r.name)+'</b><small>'+sub+'</small></span>'+
          '<span class="phCut">'+esc(clip(r.text||'和她打招呼',75))+'</span></span>'+icon('next')+'</button>'
      }else preview='<button class="phAlert" '+to('meet')+'>'+icon('star')+
        '<span><b>认识新朋友</b><span class="phCut">到街角留言板看看谁在附近</span></span>'+icon('next')+'</button>'
      return (outings.background(s)||BayMomentMedia.background(s))+'<div class="phTime"><b>'+now.slice(-5)+'</b><span>'+now.slice(0,-6)+'　·　'+esc(E.weather(s))+'</span></div>'+
        (!s.sisters?'<button class="phLetter" '+to('family')+'>'+icon('mail')+'小千家的来信'+icon('next')+'</button>':'')+
        '<div class="phSky"></div>'+BayMomentsView.nearby(s)+plans.desk(s)+preview+
        '<div class="phDock">'+shortcut('talk',unread)+shortcut('people')+
          '<button '+to('moments')+'><i>'+icon('moments')+(moments.fresh(s)?'<b class="mmNew" aria-label="有新动态"></b>':'')+'</i>朋友圈</button>'+
          shortcut('plan',datesSoon.length+plans.active(s).length)+shortcut('album')+'</div>'+
        '<div class="phLinks"><button '+to('mail')+'>'+icon('mail')+'钟楼信箱'+dot(ready)+'</button>'+
        outings.shortcut(s)+'<button '+to('street')+'>'+icon('street')+'街坊闲聊</button></div>'
    }
    function row(s,r,contacts){
      const p=s.roster[r.id],tag=B.star(p),draft=drafts.get(r.id)
      const hint=contacts?(tag?tag.label+' · '+tag.motif:p.job):
        pending.has(r.id)?'正在回复…':draft?'[草稿] '+draft:
          (r.queued?'[已留言] ':r.role==='user'?'我：':'')+(r.text||'和她打个招呼')
      const sub=contacts?r.asleep?'休息中':'':when(s,r.at)
      return '<button class="phRow" '+to(contacts?'profile':'thread',r.id)+'>'+avatar(p)+
        '<span><b>'+esc(p.name)+'</b><span class="phCut">'+esc(clip(hint||'',85))+'</span></span>'+
        '<span class="phMeta"><small>'+sub+'</small>'+(contacts?icon('next'):dot(r.unread))+'</span></button>'
    }
    function list(s,info){
      const contacts=route().screen==='people'
      const query=key($('phSearch').value)
      const rows=info.rows.filter(r=>{
        const tag=B.star(s.roster[r.id])
        const names=[r.name,...(tag?[r.id,tag.tag,tag.label,tag.motif,...(tag.aliases||[])]:[])]
        return names.some(name=>key(name).includes(query))
      })
      if(contacts)rows.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'))
      const empty=info.rows.length?'没有找到这位朋友':'和街坊当面打过招呼后，就能给她发消息。'
      const showFamily=contacts&&(!query||E.circle.sisterIds.some(k=>key(B.characters[k].name).includes(query)))
      return (!contacts&&!query?'<button class="mmLaunch" '+to('moments')+'>'+icon('moments')+'朋友圈'+
        (moments.fresh(s)?'<b class="mmNew" aria-label="有新动态"></b>':'')+icon('next')+'</button>'+groups.entry(s):'')+
        (rows.map(r=>row(s,r,contacts)).join('')||'<p class="phEmpty">'+empty+'</p>')+
        (showFamily?'<button '+to('family')+' class="phMeet">'+icon('mail')+(s.sisters?'扇铺三姐妹':'小千家的来信')+'</button>':'')+
        '<button class="phMeet" '+to('meet')+'>'+icon('star')+' 去街角认识新朋友</button>'
    }
    function appointment(s,a){
      const d=a.date
      return a.mode==='wait'?'等你到 '+E.clock(a.next):
        (d.needsConfirmation?'待确认 · ':'')+E.stamp(d.at)
    }
    function calendar(s,info){
      const items=dates(s,info.rows).map(a=>'<button '+to('life',a.id)+' class="phRow">'+avatar(s.roster[a.id])+
        '<span><b>'+esc(s.roster[a.id].name)+' · '+B.places[a.date.place].name+'</b><span class="phCut">'+
        appointment(s,a)+'</span></span>'+icon('next')+'</button>').join('')
      const letters=info.letters.slice(0,4).map(c=>'<button '+to('mail')+' class="phRow">'+avatar(s.roster[c.id])+
        '<span><b>'+esc(c.name)+'</b><span class="phCut">'+c.stage+'</span></span>'+icon('next')+'</button>').join('')
      return plans.calendar(s)+outings.calendar(s)+'<h3>见面约定</h3>'+(items||'<p class="phEmpty">还没有约定。挑个朋友，约她见面吧。</p>')+
        '<button '+to('people')+' class="phMeet">'+icon('people')+' 打开通讯录</button>'+
        '<h3>钟楼信箱</h3>'+(letters||'<p class="phEmpty">还没有寄往钟楼的信。</p>')+
        '<button '+to('mail')+' class="phMeet">'+icon('mail')+' 去看信箱</button>'
    }
    function profile(s,p,a){
      const id=p.id,tag=B.star(p),work=E.handwork.today(s,id)
      const pose=tag||E.circle.sisterIds.includes(id)?BayFolk.illustration(id):card(p,'idle')
      const live=BayExpression.portrait(pose,id,a.mode==='sleep')
      const mirror=BayExpression.has(id)?'<button type="button" class="phFaceCue" data-watch="'+id+'">看表情</button>':''
      return '<div class="phProfile"><div class="phPortrait">'+live+mirror+'</div><h2>'+esc(p.name)+'</h2>'+
        (tag?'<small>'+esc(tag.label)+'　·　'+esc(tag.motif)+'</small><p>'+esc(tag.note)+'</p>':'')+
        '<div class="phStatus">'+esc(E.location(s,id))+'</div>'+
        '<div class="phPair"><button '+to('thread',id)+'>'+icon('talk')+' 发消息</button><button '+to('life',id)+'>'+icon('home')+' 看近况</button></div>'+
        BayCircleView.phone(s,id)+'<div class="phChoices"><button '+to(a.date?'life':'invite',id)+'>'+(a.date?appointment(s,a):'约她见面')+icon('next')+'</button>'+
        '<button type="button" data-person-feed="'+id+'">朋友圈'+icon('next')+'</button>'+
        cafe.link(s,id,true)+
        plans.link(s,id,true)+
        residents.link(s,id,true)+
        outings.profile(s,id)+groups.profile(s,id)+(work?'<button '+to('work',id)+'>搭把手'+icon('next')+'</button>':'')+
        (E.whispers.story(s,id)&&(a.whisper||a.mode!=='sleep')?'<button '+to('aside',id)+'>页边悄悄话'+icon('next')+'</button>':'')+
        '<button '+to('model',id)+'>'+(models.has(id)?'管理对话接口':'接入智能体')+icon('next')+'</button></div></div>'
    }
    function thread(s,p,a){
      const id=a.id
      const face=BayExpression.has(id)?'<span class="phFace">'+BayExpression.portrait(BayFolk.illustration(id,true),id,a.mode==='sleep')+'</span>':avatar(p)
      return '<button class="phWho" '+to('profile',id)+'>'+face+'<span><b>'+esc(p.name)+
        '</b><span id="phState" class="phCut"></span></span>'+icon('next')+'</button>'+
        '<div id="phLog" role="log" aria-live="polite" aria-label="对话记录" tabindex="0"></div>'+
        '<button id="phLatest" hidden '+to('latest')+'>回到最新消息 ↓</button>'+
        '<div id="phQuick" aria-label="快捷操作"></div>'+
        '<form id="phCompose" data-peer="'+id+'"><input id="phDraft" autocomplete="off" aria-label="发送私信" maxlength="600">'+
        '<button aria-label="发送">'+icon('send')+'</button></form>'
    }
    function transcript(s,a){
      let html='',last=-1
      for(const m of a.messages){
        if(!E.conversation.visible(m))continue
        const me=m.role==='user'
        if(m.time-last>=5||last===-1||E.day(last)!==E.day(m.time)){
          html+='<time>'+(E.day(s.now)===E.day(m.time)?E.clock(m.time):E.stamp(m.time))+'</time>'
        }
        html+='<div class="phBubble'+(me?' phMe':'')+'"><span class="phForReader">'+
          (me?'我':esc(s.roster[a.id].name))+'说 </span>'+esc(m.text)+'</div>'
        last=m.time
      }
      return html||'<p class="phEmpty">和她打个招呼吧。</p>'
    }
    function controls(s,a){
      const id=a.id,v=a.messages.at(-1)?.proposal
      const proposed=v&&!a.date&&E.upcoming(s,v.minute)===v.at
      const choices=quickLines(a),next=choices.filter(line=>followups.has(line))
      const chip=(line,follow)=>'<button type="button" '+(follow?'data-rs-follow ':'')+'data-line="'+esc(line)+'">'+esc(line)+'</button>'
      const lines=choices.filter(line=>!next.includes(line)).map(line=>chip(line,false)).join('')
      const work=E.handwork.today(s,id)
      return (proposed?'<button '+to('proposal',id)+'>她提议 · '+E.clock(v.at)+' '+B.places[v.place].name+'</button>':'')+
        next.map(line=>chip(line,true)).join('')+cafe.link(s,id)+
        plans.link(s,id)+
        residents.link(s,id)+
        (work?'<button '+to('work',id)+'>'+(work.at==null?'搭把手':'一起留的小样')+'</button>':'')+
        lines+'<button '+to(a.date?'life':'invite',id)+'>'+(a.date?appointment(s,a):'约她见面')+'</button>'
    }
    // Keep the input node, composition, caret and scrollback across live replies.
    function updateThread(s,a,first){
      const log=$('phLog'),form=$('phCompose'),submit=form.querySelector('button')
      const end=first?route().top==null:nearEnd(log),top=first?route().top:log.scrollTop
      const id=a.id,waiting=pending.has(id),sleeping=a.mode==='sleep'
      const mode=waiting?'正在回复…':sleeping?(a.inbox.length?'已留言，醒后再看':'休息中 · 可留言'):
        models.has(id)?'自选接口':'本地对话'
      $('phState').textContent=mode+' · '+E.location(s,id)
      const html=transcript(s,a)
      if(log.innerHTML!==html)log.innerHTML=html
      const actions=controls(s,a)
      if($('phQuick').innerHTML!==actions)$('phQuick').innerHTML=actions
      if(first)$('phDraft').value=drafts.get(id)||''
      $('phDraft').placeholder=sleeping?'她睡了，给她留言…':'发消息…'
      submit.disabled=waiting
      submit.setAttribute('aria-label',waiting?'回复中':sleeping?'留言':'发送')
      log.scrollTop=end?log.scrollHeight:top
      $('phLatest').hidden=nearEnd(log)
    }
    function refresh(first=false){
      const s=state()
      if(!s)return
      const info=phone.list(s)
      badge(info)
      moments.refresh()
      scheduleRead()
      if(!first&&!box.open)return
      const page=route()
      const {screen,id}=page
      const group=screen==='group',feed=Object.hasOwn(BayMomentsView.navs,screen)
      if(id&&!feed&&!(group?E.groups.catalog():info.rows).some(r=>r.id===id))return go('home')
      const p=s.roster[id],a=s.actors[id],chat=screen==='thread',listPage=screen==='talk'||screen==='people'
      if(first){
        box.dataset.screen=screen
        const body=screen==='home'?'<div class="phDesk"></div>':chat?thread(s,p,a):
          (listPage?'<label class="phFind">'+icon('search')+
            '<input type="search" id="phSearch" aria-label="搜索朋友" placeholder="搜索名字或 AI 名称" autocomplete="off" maxlength="50"></label>':'')+
          '<div id="phList" tabindex="-1"></div>'+(group?'<div id="phReplies"></div>':'')
        box.innerHTML=nav(shortcuts[screen]||(chat?'栖信':'朋友名片'))+body+'<div id="phNote" hidden role="status"></div>'
        if(listPage)$('phSearch').value=page.term||''
        if(box.open)box.querySelector('.phBar button').focus({preventScroll:true})
      }
      if(feed){
        moments.render(s,page,first)
        if(screen==='wallpaper')outings.walls(s)
      }
      else if(Object.hasOwn(BayOutingView.navs,screen))outings.render(s,page,first)
      else if(chat)updateThread(s,a,first)
      else if(screen==='cafe')cafe.render(s,page,first)
      else if(screen==='planCard')plans.render(s,page,first)
      else if(screen==='resident')residents.render(s,page,first)
      else if(group){
        const el=$('phList'),foot=$('phReplies'),v=groups.chat(s,id)
        const top=first?page.top:el.scrollTop
        $('phTitle').textContent=v.title
        if(first||page.html!==v.body){el.innerHTML=v.body;page.html=v.body}
        if(first||page.controls!==v.actions){foot.innerHTML=v.actions;page.controls=v.actions}
        el.scrollTop=top??el.scrollHeight
      }
      else{
        const el=$('phList')||box.querySelector('.phDesk')
        const top=first?page.top||0:el.scrollTop
        if(listPage)$('phTitle').textContent=screen==='talk'?('栖信'+(info.unread?' ('+info.unread+')':'')):'通讯录 ('+info.rows.length+')'
        el.innerHTML=screen==='home'?desk(s,info):listPage?list(s,info):screen==='plan'?calendar(s,info):
          screen==='groups'?groups.index(s):profile(s,p,a)
        el.scrollTop=top
      }
      scheduleRead()
    }
    function clear(id){
      if($('phCompose')?.dataset.peer===id){
        $('phDraft').value=''
        const log=$('phLog')
        log.scrollTop=log.scrollHeight
      }
    }
    function latest(){
      const log=$('phLog')
      log.scrollTop=log.scrollHeight
      $('phLatest').hidden=true
      scheduleRead()
    }
    launcher.addEventListener('click',e=>{
      e.stopPropagation()
      try{open()}catch(ex){error(ex)}
    })
    box.addEventListener('input',e=>{
      e.stopPropagation()
      if(e.target.id==='mmDraft')return moments.input(e.target)
      if(e.target.id==='phSearch'){
        $('phList').scrollTop=0
        refresh()
      }
      if(e.target.id==='phDraft'){
        const {id}=route()
        drafts.set(id,e.target.value)
        if($('compose')?.dataset.peer===id)$('draft').value=e.target.value
      }
    })
    box.addEventListener('submit',e=>{
      e.preventDefault()
      e.stopPropagation()
      if(e.target.id==='mmForm'){
        try{moments.submit()}catch(ex){error(ex)}
        return
      }
      if(e.target.id!=='phCompose')return
      post(route().id,$('phDraft').value).catch(error)
    })
    box.addEventListener('click',e=>{
      e.stopPropagation()
      const button=e.target.closest('button')
      if(!button||button.type==='submit')return
      const {go:dest,id,line}=button.dataset
      try{
        if(outings.click(button)||moments.click(button))return
        if(button.dataset.watch&&route().screen==='profile'){
          BayFitting.mirror(state(),button.dataset.watch,{face:true})
          return
        }
        if(cafe.click(button))return
        if(plans.click(button))return
        if(residents.click(button))return
        if(button.dataset.printGroup){
          BayGroupView.show(state(),button.dataset.printGroup)
        }else if(button.dataset.pick!==undefined&&route()?.screen==='group'){
          const {pick:value,round}=button.dataset
          const here=route()
          tick()
          if(route()!==here)return
          pick(here.id,Number(round),value==='next'?value:Number(value))
          refresh()
          const history=$('phList')
          history.scrollTop=history.scrollHeight
          $('phReplies').scrollTop=0
        }else if(line){
          quick(route().id,line)
          latest()
        }else if(dest==='close')close()
        else if(dest==='latest')latest()
        else if(['home','back','talk','people','plan','profile','thread','groups','group','moments'].includes(dest)){
          const prev=stack.at(-2)
          if(dest==='thread'&&prev?.screen===dest&&id===prev.id)go('back')
          else go(dest,id)
        }else{
          tick()
          close()
          external(dest,id,button)
        }
      }catch(ex){error(ex)}
    })
    box.addEventListener('cancel',e=>{
      e.preventDefault()
      if(stack.length>1)go('back')
      else close()
    })
    box.addEventListener('close',()=>{if(!box.open&&stack.length)close()})
    document.addEventListener('visibilitychange',scheduleRead)
    document.addEventListener('close',scheduleRead,true)
    document.addEventListener('scroll',e=>{
      if(e.target.id==='phLog')$('phLatest').hidden=nearEnd(e.target)
      if(e.target===document||['phLog','messages','journal'].includes(e.target.id))scheduleRead()
    },true)
    root.addEventListener('resize',()=>{layout();scheduleRead()})
    root.visualViewport?.addEventListener('resize',layout)
    root.visualViewport?.addEventListener('scroll',layout)
    function startFeed({photo,id,hunt}){
      open()
      if(photo!=null)moments.compose('pair.'+photo)
      else if(hunt)go('hunt')
      else if(id){go('hunt');moments.open(id)}
      else go('moments')
    }
    return {open,close,clear,note,refresh,scheduleRead,startFeed,reset(){moments.reset();close();phone.reset()}}
  }
  root.BayHandset={mount}
})(globalThis)
