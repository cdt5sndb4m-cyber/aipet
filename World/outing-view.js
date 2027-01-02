// 结伴日历只在玩家选择后排程。翻看邀约、回放、拼图均不会把人传送到场。
(function(root){
  'use strict'
  const E=BayWorld,B=BayCatalog,O=E.outings
  const navs={outings:'结伴日历',outingPair:'一起出门',outingBook:'合照手账'}
  const photo=key=>'scene-outing-'+key+'.png'
  const available=s=>!!(s.timeline&&s.tailoring&&s.player.look)
  const pin=s=>O.wallpaper(s)
  function mount({state,box,to,esc,icon,route,go,tick,act,refresh,redraw,close,travel,note}){
    const who=(s,id)=>esc((s.roster[id]||B.characters[id]).name)
    const names=(s,t)=>t.ids.map(id=>who(s,id)).join('和')
    const place=t=>esc(B.places[t.place].name)
    const book=s=>s.outings?.book||[]
    const done=(s,key)=>s.player.keepsakes?.solved[key]
    const letter=(s,key)=>s.player.keepsakes?.notes[key]
    // The contact strip is 8 × 2. Album thumbnails occupy the last 3 rows.
    // Full-size images are reserved for a feature, a live scene or a puzzle.
    const tile=(index,face=false)=>{
      const cols=face?8:4,w=face?96:192,h=face?96:128
      const view=[index%cols*w,Math.floor(index/cols)*h+(face?0:192),w,h]
      return '<svg class="otTile" aria-hidden="true" viewBox="'+view.join(' ')+'">'+
        '<image href="cast_tiles.png" width="768" height="576"/></svg>'
    }
    const people=t=>'<span class="otFaces" aria-hidden="true">'+t.ids.map(id=>
      '<span class="phFace">'+tile(BayAttention.roster.indexOf(id),true)+'</span>').join('')+'</span>'
    function btn(op,label,key='',cls='',attrs=''){
      return '<button type="button" class="otBtn '+cls+'" data-outing="'+op+'"'+
        (key?' data-key="'+key+'"':'')+attrs+'>'+label+'</button>'
    }
    function shortcut(s){
      return available(s)?'<button type="button" data-outing="open" aria-label="结伴日历">'+
        icon('plan')+'结伴'+(s.outings?.trip?'<i aria-label="有行程"></i>':'')+'</button>':''
    }
    function calendar(s){
      if(!available(s))return ''
      const trip=s.outings?.trip
      return btn('open',icon('plan')+'<span>结伴日历<small>'+
        (trip?names(s,trip)+' · '+O.reason(s,O.story(trip.key)):'听朋友聊天，拼一张合照')+'</small></span>'+icon('next'),'','otEntry')
    }
    function profile(s,id){
      if(!available(s))return ''
      const list=O.stories.filter(t=>t.ids.includes(id))
      return list.map(t=>'<button type="button" data-outing="pair" data-key="'+t.key+'">和'+
        who(s,t.ids.find(p=>p!==id))+'的故事'+icon('next')+'</button>').join('')
    }
    function background(s){
      const key=pin(s)
      return key?'<div class="mmWallpaper mmWall-card otWall" aria-hidden="true"><img src="'+photo(key)+'" alt=""></div>':''
    }
    function walls(s){
      const list=box.querySelector('.mmWalls')
      if(!list||list.querySelector('.otCollection'))return
      const rows=O.stories.filter(t=>done(s,t.key))
      if(!rows.length)return
      const current=pin(s)
      if(current)list.querySelectorAll('[data-wall-choice]').forEach(el=>el.setAttribute('aria-pressed','false'))
      const buttons=rows.map(t=>'<button type="button" data-outing="pin" data-key="'+t.key+'" aria-pressed="'+
        (t.key===current)+'"><span class="mmSample mmSample-card">'+tile(O.stories.indexOf(t))+'</span>'+names(s,t)+'</button>').join('')
      list.insertAdjacentHTML('afterbegin','<h3>结伴合照</h3><div class="mmCards otCollection">'+buttons+'</div>')
    }
    function picture(s,t,gift=false){
      const solved=done(s,t.key),current=pin(s)===t.key
      return '<section class="otPostcard"><img alt="'+names(s,t)+'在'+place(t)+'的合照" src="'+photo(t.key)+'">'+
        '<div class="otInside"><small>'+(gift?'见面礼 · '+names(s,t):names(s,t)+' · '+place(t))+'</small>'+
        '<b>'+esc(t.title)+'</b><div class="otActions">'+
        btn('puzzle',icon('album')+(solved?'再拼一遍':'拼张合照'),t.key,solved?'':'otPrimary')+
        (solved?btn(current?'unpin':'pin',current?'换回原壁纸':'设为壁纸',t.key,'otPrimary'):
          gift?btn('pair','听她俩聊聊',t.key):'')+'</div>'+
        (solved?'<small>已拼好 · '+(solved.easy?'轻松 ':'')+(solved.challenge?'挑战':'')+'</small>':'')+
        '</div></section>'
    }
    function pairRow(s,t){
      const count=O.count(s,t.key),o=s.outings
      const label=o?.trip?.key===t.key?O.reason(s,t):letter(s,t.key)?'已留话':
        o?.focus===t.key?'优先':!O.known(s,t)?'去认识':count===3?'已收齐':'第'+(count+1)+'段'
      return btn('pair',people(t)+'<span><b>'+names(s,t)+'</b><small>'+esc(t.title)+'</small></span>'+
        '<em>'+esc(label)+'</em>'+icon('next'),t.key,'otRow')
    }
    function controls(s,t){
      const o=s.outings,active=o?.active,focus=active&&o.focus!==o.trip?.key&&o.focus
      const ready=t?O.possible(s,t):O.stories.some(x=>O.possible(s,x))
      if(t&&(!ready||o?.trip?.key===t.key))return ''
      const ask=t&&focus!==t.key
      const start=ask?btn('prefer',active?'优先约她俩':'开启日历，先约她俩',t.key,'otPrimary'):
        !active&&ready?btn('start','开启结伴日历','','otPrimary'):''
      const hint=t?O.reason(s,t):o?.trip&&!focus?(active?'这一趟结束后，日历会继续安排':'已暂停，这一趟照常见面'):focus?'优先等'+names(s,O.story(focus))+'都有空':
        active?'日历已开启，等朋友有空就出发':ready?'让认识的朋友在空闲时结伴出门':'先认识同一组里的两位朋友吧'
      return '<section class="otPanel"><b>'+hint+'</b>'+
        (ready||active?'<p>每天最多三趟，每组一天一次。她们先顾好吃饭、工作和约定。'+
          (ask||focus?'优先的两人没空时，其他朋友也能先去。':'')+'</p>':'')+
        (start&&!o&&!s.clubs&&!s.chatter&&!s.buddies&&!s.giving&&!s.career&&!s.friendLife&&!E.hasOuting(s)&&E.hasMemory(s)?
          '<small>开启后会使用 v32 混合存档，旧版无法打开。想保留现在的进度，请先在设置中导出个人存档。</small>':'')+
        '<div class="otActions">'+start+
          (focus&&!ask?btn('start','取消优先'):'')+
          (active&&!t?btn('pause',o.trip?'这趟后暂停':'暂停日历'):'')+
          (active&&t&&focus===t.key?'<small>已优先约她俩</small>':'')+
          (t?btn('open','看日历'):'')+
        '</div></section>'
    }
    function reunion(s){
      const o=s.outings
      if(!o?.active)return ''
      if(!o.mutual)return '<section class="otPanel otReunion"><b>下次，换她来约</b>'+
        '<p>见过一次的搭档会轮流邀约，先试上回出门的时间。工作撞期就另找空档，雨天不约户外。每组仍是三段故事。</p>'+
        (!o.promises?'<small>'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':s.influence?'当前仍用 v42。':s.chatter?'当前仍用 v41。':s.buddies?'当前仍用 v40。':s.giving?'当前仍用 v39。':s.career?'当前仍用 v38。':s.moods?'当前仍用 v37。':s.checkIns?'当前仍用 v36。':s.feelings?'当前仍用 v35。':s.friendLife?'当前仍用 v34。':'首次开启升级为 v33，旧版无法打开，关闭也不能降版。')+'本机将替换再约前备份（含私聊）。请先导出想保留的进度。</small>':'')+
        '<div class="otActions">'+btn('mutual',o.promises?'让她们自己再约':'备份并开启再约','','otPrimary')+'</div></section>'
      const keys=Object.keys(o.promises).sort((a,b)=>o.promises[a].due-o.promises[b].due)
      return '<section class="otPanel otReunion"><b>她们自己约的下一次</b>'+
        (keys.length?'<p>这是想出门的时间。两个人都有空才动身。</p>'+keys.map(key=>{
          const t=O.story(key),p=o.promises[key]
          return btn('pair','<span><b>'+who(s,p.proposer)+'约'+who(s,t.ids.find(id=>id!==p.proposer))+'</b><small>'+
            esc((p.tries?p.why+' · ':'')+(p.due<=s.now?'等下一个空档':E.stamp(p.due))+' · '+B.places[t.place].name)+'</small></span>'+icon('next'),key,'otRow')
        }).join(''):'<p>一趟结束后，有下一段故事的朋友会再约。</p>')+
        '<div class="otActions">'+btn('regular','恢复普通排期')+'</div></section>'
    }
    function invitation(s,t,r,past){
      const p=r?r.promise:s.outings?.promises?.[t.key]
      if(!p)return ''
      const prior=O.record(s,p.from)
      const blocked=p.tries?'<p>'+esc(E.stamp(p.blocked)+'，'+p.why)+'。</p>':''
      const worker=p.tries&&t.ids.find(id=>p.firstReason===s.roster[id].name+'还没下班')
      const status=r?(past?'后来见面了 · ':O.live(s,r)?'已经碰面 · ':'预计碰面 · ')+E.stamp(r.at):
        !s.outings.active?'日历已暂停':p.due<=s.now?'还在等两个人都有空':(p.tries?'改到':'打算')+E.stamp(p.due)+'再看看'
      return '<section class="otPanel otInvite"><b>'+who(s,p.proposer)+'捎来一句</b>'+
        '<p>'+esc(t.again[prior.chapter])+'</p><small>上回出门 · '+esc(E.stamp(prior.since))+'</small>'+
        (worker?'<p>'+who(s,worker)+'说「抱歉，我还没下班。等忙完了咱们再约。」</p>':'')+
        blocked+'<small>'+esc(status)+'</small></section>'
    }
    function index(s){
      const r=s.outings?.trip,entries=book(s),last=entries.at(-1)
      const feature=last?O.story(last.key):O.story('moon')
      const score=t=>s.outings?.focus===t.key?-1:O.possible(s,t)?0:O.known(s,t)?1:2
      const pairs=O.stories.slice().sort((a,b)=>score(a)-score(b))
      return (r?btn('pair',people(r)+'<span><small>'+place(r)+' · '+E.clock(r.at)+' – '+E.clock(r.end)+'</small>'+
        '<b>'+names(s,r)+(O.live(s)?'在聊天':'出门了')+'</b></span>'+icon('next'),r.key,'otNow'):
        picture(s,feature,!last))+
        btn('book',icon('album')+'<span>合照手账</span><small>'+entries.length+' / '+
          O.stories.reduce((n,t)=>n+t.chapters.length,0)+' 段</small>'+icon('next'),'','otEntry')+
        controls(s)+reunion(s)+
        '<h3>她们的邀约</h3><div class="otPairs">'+pairs.map(t=>pairRow(s,t)).join('')+'</div>'+
        (r?picture(s,feature,!last):'')
    }
    function album(s){
      const entries=book(s).slice().reverse()
      return (entries.length?'<div class="otPairs">'+entries.map(r=>{
        const {chapter,answer}=O.view(s,r)
        return btn('pair',people(r)+'<span><small>第'+(E.day(r.at)+1)+'天 · '+names(s,r)+'</small><b>'+
          esc(chapter.title)+'</b></span>'+(answer?'<em>有回信</em>':'')+icon('next'),r.key,'otRow',' data-serial="'+r.serial+'"')
      }).join('')+'</div>':'<p class="phEmpty">等她们聊完回来，合照和回信都会收在这儿。</p>')+
        '<h3>拼图与壁纸</h3>'+O.stories.filter(t=>O.reward(s,t.key)).map(t=>
          '<section class="otPhotoRow">'+tile(O.stories.indexOf(t))+'<div><b>'+names(s,t)+'</b>'+
          '<div class="otActions">'+btn('puzzle',done(s,t.key)?'重拼':'拼合照',t.key)+
          (done(s,t.key)?btn(pin(s)===t.key?'unpin':'pin',pin(s)===t.key?'换回':'用作壁纸',t.key):'')+
          '</div></div></section>').join('')
    }
    const lines=(s,t,words)=>'<div class="otLines">'+words.map((word,i)=>
      '<p><b>'+who(s,t.ids[i%2])+'</b>'+esc(word)+'</p>').join('')+'</div>'
    function meeting(s,t){
      const links=[]
      for(const id of t.ids){
        if(!s.roster[id]){
          if(!links.includes('family'))links.push('family')
        }else if(!E.presence.known(s,id))links.push(id)
      }
      return '<section class="otPanel"><b>先认识她们</b><p>见过两位朋友，才能在日历里约她们出门。</p>'+
        '<div class="otActions">'+links.map(id=>'<button class="otBtn" '+
          (id==='family'?to('family')+'>读小千家的来信':to('groupMeet',id)+'>去找'+who(s,id))+'</button>').join('')+'</div></section>'
    }
    function journey(s,r){
      const site=E.city.venues[r.place],same=s.player.site===site,live=O.live(s)
      const busy=s.player.trip||s.player.busy
      const arrival=busy?null:E.presence.plan(s,site).arrival
      const time=place(r)+' · '+E.clock(r.at)+' – '+E.clock(r.end)
      const link=busy?'':same?'回到现场':arrival<r.end?'赶去见她们':''
      return '<section class="otJourney"><span><b>'+(live?'她们正在聊天':'她们在路上')+'</b><small>'+time+'</small></span>'+
        (link?btn('visit',link,r.key,'',' data-serial="'+r.serial+'"'):'<small>在手机上看</small>')+'</section>'
    }
    function choices(s,t,chapter,r){
      const live=r&&O.live(s,r)
      const c=t.chapters[chapter],saved=letter(s,t.key)
      return '<section class="otPanel otChoices"><b>'+(live?'要跟她们说什么？':'给她俩留张便签')+'</b>'+
        '<p>'+(live?'这一段只能接一句。也可以听她们自己聊。':
          '等两人碰面时再拆。'+(!s.outings?.active&&!r?'别忘了开启日历。':'出发前也能改主意。'))+'</p>'+
        c.choices.map(({say},i)=>btn(live?'reply':'note',esc(say)+(i===saved?.pick?' ✓':''),t.key,'',
          ' data-pick="'+i+'" '+(live?'data-serial="'+r.serial+'"':'data-chapter="'+chapter+
            '" aria-pressed="'+(i===saved?.pick)+'"'+(i===saved?.pick?' disabled':'')))).join('')+
        (saved?btn('erase','收回便签',t.key,'otErase',' data-chapter="'+chapter+'"'):'')+'</section>'
    }
    function pageFor(s,t,serial){
      const record=O.record(s,serial)
      const trip=s.outings?.trip
      return record?.key===t.key?record:trip?.key===t.key?trip:null
    }
    // Keep a playing scene attached while the clock, travel options and
    // keepsake buttons update. Reparenting an SVG resets its CSS clocks.
    const playing=new WeakMap()
    function pair(s,page,list,first){
      const t=O.story(page.key),r=pageFor(s,t,page.serial)
      const history=O.chapters(s,t.key),known=O.known(s,t),past=r&&r!==s.outings?.trip
      const live=r&&O.live(s,r),n=r?r.chapter:history.length
      const chapter=t.chapters[n]
      const head='<div class="otHead"><small>'+place(t)+' · '+esc(t.title)+'</small><b>'+names(s,t)+'</b></div>'
      const entries=history.map(x=>btn('pair','第'+(x.chapter+1)+'段　'+esc(t.chapters[x.chapter].title)+icon('next'),t.key,
        'otPage',' data-serial="'+x.serial+'"')).join('')
      let above=head+invitation(s,t,r,past),scene,content=''
      if(past||live){
        const {answer,choice,ending}=O.view(s,r)
        const respond=answer&&page.part!=='lines'
        scene=O.scene(s,r,respond?'reply':'lines')
        const how=answer&&({here:'你在现场说',phone:'你的消息',note:'你的便签'})[answer.how]
        above+=past?'<small>第'+(E.day(r.at)+1)+'天 · '+E.clock(r.at)+' · 手账回放</small>':journey(s,r)
        content='<section class="otPanel"><b>第'+(n+1)+'段 · '+esc(chapter.title)+'</b>'+
          (answer?'<div class="otActions">'+btn('part','听开头',t.key,'',' data-part="lines" aria-pressed="'+(!respond)+'"')+
            btn('part','听回应',t.key,'',' data-part="reply" aria-pressed="'+!!respond+'"')+'</div>':'')+
          (respond?'<p class="otMine">'+how+'　'+esc(choice.say)+'</p>':'')+lines(s,t,scene.lines)+'</section>'+
          (live&&!answer?choices(s,t,n,r):'')+
          (past?'<section class="otPanel otLetter"><b>照片背面</b>'+lines(s,t,[ending.post,ending.comment])+
            '<b>后来她们还记得</b>'+lines(s,t,ending.recall)+'</section>':'')
      }else if(chapter){
        const words=known?chapter.lines:t.invite
        scene={kind:'outing',key:t.key,who:t.ids,place:t.place,time:s.now,lines:words}
        above+=(r?journey(s,r):'')+
          '<small class="otTag">'+(known?'第'+(n+1)+'段 · 话题预览':'邀约预览')+'</small>'
        content='<section class="otPanel"><b>'+esc(chapter.title)+'</b>'+lines(s,t,words)+'</section>'+
          (known?controls(s,t)+choices(s,t,n,r):meeting(s,t))
      }else content='<p class="phEmpty">三次见面都记在这里了。选一段再听听吧。</p>'
      const below=content+
        (entries?'<h3>她们的手账</h3><div class="otPairs">'+entries+'</div>':'')+
        (past&&O.remaining(s,t)?btn('pair','回到下一段'+icon('next'),t.key,'otEntry'):'')+
        (O.reward(s,t.key)?picture(s,t,!history.length):'')
      // A new chapter, reply, outfit or lighting change needs its own
      // painting. The minute number itself is not a new performance.
      const key=scene&&JSON.stringify([t.key,n,r?.serial,live,past,scene.lines,
        scene.outfits||t.ids.map(id=>s.dressers?.[id]&&E.dressing.current(s,id)),
        E.real.daylight(scene.time),t.place==='track'&&E.weather(s,scene.time)])
      const prior=playing.get(list)
      // Reading scrollTop after the town changed forces a layout. A
      // running scene with identical copy needs no DOM work at all.
      const same=!first&&prior&&prior.key===key
      if(same&&above===prior.above&&below===prior.below)return
      const top=first?page.top||0:list.scrollTop
      if(same){
        const view=list.firstElementChild
        if(above!==prior.above)view.firstElementChild.innerHTML=above
        if(below!==prior.below)view.lastElementChild.innerHTML=below
      }else{
        list.innerHTML='<div class="otView"><div class="otCopy">'+above+'</div>'+
          (scene?BayOutingMotion.scene(s,scene):'')+'<div class="otCopy">'+below+'</div></div>'
      }
      list.scrollTop=top
      playing.set(list,{key,above,below})
    }
    function render(s,page,first){
      const list=box.querySelector('#phList')
      if(page.screen==='outingPair'){
        const trip=s.outings?.trip
        if(!page.serial&&trip?.key===page.key)page.serial=trip.serial
      }
      const stamp=[s.now,s.commands.length,page.key,page.serial,page.part].join('/')
      if(!first&&page.stamp===stamp)return
      if(page.screen==='outingPair')pair(s,page,list,first)
      else{
        const top=first?page.top||0:list.scrollTop
        list.innerHTML='<div class="otView">'+(page.screen==='outings'?index(s):album(s))+'</div>'
        list.scrollTop=top
      }
      page.stamp=stamp
    }
    function click(button){
      const data=button.dataset,op=data.outing,key=data.key
      if(!op){
        if(data.wallChoice!==undefined&&pin(state())&&data.wallChoice===(state().player.moments?.wall||'')){
          tick()
          act('keepsake',{op:'unpin'},'player')
          go('home')
          return true
        }
        return false
      }
      const page=route()
      tick()
      if(page!==route())return true
      const s=state(),serial=Number(data.serial),chapter=Number(data.chapter)
      if(op==='open')go('outings')
      else if(op==='book')go('outingBook')
      else if(op==='pair'){
        const change={key,serial:serial||null,part:null,top:0}
        if(page.screen==='outingPair'){
          Object.assign(page,change)
          refresh(true)
        }else go('outingPair',undefined,change)
      }else if(op==='part'){
        page.part=data.part
        refresh()
      }else if(op==='visit'){
        const r=s.outings?.trip
        if(!r||r.key!==key||r.serial!==serial)return note('这趟已经结束，去手账看看吧。')
        const site=E.city.venues[r.place]
        if(E.presence.plan(s,site).arrival>=r.end)return note('来不及赶到了，在手机上聊吧。')
        close()
        travel(site)
      }else if(op==='puzzle'){
        const t=O.story(key)
        if(!O.reward(s,key))return note('等她们带回合照吧。')
        BayOutingPuzzleView.open({key,title:t.title,image:photo(key),onWin:({level,moves})=>{
          tick()
          if(state()!==s||route()!==page||!box.open)throw Error('请回到原来的结伴日历。')
          if(!done(s,key)?.[level]){
            act('keepsake',{op:'solve',key,level,moves},'player')
            refresh()
          }
        }})
      }else if(op==='pin'||op==='unpin'){
        if(op==='unpin')act('keepsake',{op},'player')
        else if(pin(s)!==key)act('keepsake',{op,key},'player')
        go('home')
      }else{
        const plan=['start','prefer','pause','mutual','regular'].includes(op)
        const fields=plan?op==='prefer'?{key}:{}:op==='reply'?{key,serial,pick:Number(data.pick)}:
          op==='note'?{key,chapter,pick:Number(data.pick)}:{key,chapter}
        const message=act(plan?'outing':'keepsake',{op,...fields},'player')
        if(op==='reply')page.part='reply'
        if(plan||op==='reply')redraw()
        else refresh()
        if(op==='reply'||op==='prefer'||op==='start')box.querySelector('#phList').scrollTop=0
        if(op!=='reply'&&!(plan&&s.outings.trip&&op!=='pause'))note(message)
      }
      return true
    }
    return {shortcut,calendar,profile,background,walls,render,click}
  }
  root.BayOutingView={navs,mount}
})(globalThis)
