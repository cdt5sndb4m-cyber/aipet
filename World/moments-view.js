// 朋友圈复用栖信的返回栈。发帖草稿与私信输入框互相独立，仅当前档在内存里保留。
(function(root){
  'use strict'
  const E=BayWorld,M=E.moments,I=BayMomentMedia,F=E.finder
  const $=id=>document.getElementById(id)
  const knownCards=s=>M.contacts(s).map(id=>F.card(s,id)).filter(Boolean)
  const navs={moments:'朋友圈',wallpaper:'手机壁纸',hunt:'同款取景',publishMoment:'发动态',replyMoment:'写评论',personMoments:'朋友的动态'}
  const recentMark='aipet.bay.moments.read'
  const tools={
    heart:'M12 20S2 14.6 2 8.3A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.3C22 14.6 12 20 12 20Z',
    chat:'M6 18l-2 3 .3-4.2C.5 13 .9 5 8 4c8-2 14 1.5 14 7.4C22 17 16 21 6 18ZM8 11.5h.2m3.6 0h.2m3.6 0h.2',
    photo:'M3 6h4l2-3h6l2 3h4q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 1-2Zm13.2 6.5a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 1 1 8.4 0ZM19 9h.2',
    focus:'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4m13-3a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
    plus:'M5 12h14M12 5v14',
    pin:'M12 22S4.5 14 4.5 9a7.5 7.5 0 1 1 15 0c0 5-7.5 13-7.5 13Zm3-13a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z'
  }
  const draw=k=>'<svg class="mmIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+tools[k]+'"/></svg>'
  const huntLink=(s,id)=>{
    const cards=knownCards(s).filter(c=>!id||c.id===id)
    if(!cards.length)return ''
    return '<button type="button" data-moment-hunt class="mmAlbumLink">'+draw('focus')+'同款取景 · '+
      cards.filter(c=>c.found).length+' / '+cards.length+'<span>去看看 ›</span></button>'
  }
  function nearby(s){
    if(!s.player.look||s.player.trip||s.player.busy)return ''
    const hits=knownCards(s).filter(v=>v.ready)
    if(!hits.length)return ''
    return '<button type="button" class="mmNearby" data-finder="'+hits[0].id+'">'+draw('focus')+
      '<span>这里能拍'+hits[0].name+'的同款<small>'+hits[0].title+(hits.length>1?' · 还有 '+(hits.length-1)+' 条线索':'')+'</small></span><i>›</i></button>'
  }
  function mount({state,box,to,esc,avatar,icon,route,go,tick,act,refresh,close,travel}){
    let draft={text:'',media:''},last=null,stamp=null,saved=null
    const edits=new Map()
    const finder=BayFinderView.mount({state,tick,capture:(id,x,y)=>{
      const result=act('finder',{x,y},id)
      refresh()
      return result
    },travel:(id,site)=>{close();travel(site)},share:id=>compose('find.'+id),postcard})
    function postcard(place){
      const s=state(),media='card.'+place
      I.show(s,M.picture(s,media),'',()=>{if(s===state())compose(media)})
    }
    function reset(){
      finder.close()
      for(const dlg of document.querySelectorAll('dialog.mmViewer[open]'))dlg.close()
      last=null;stamp=null;saved=null;draft={text:'',media:''};edits.clear()
      try{localStorage.removeItem(recentMark)}catch{}
    }
    function fresh(s,read=false){
      if(!s.player.look)return false
      const cache=[s.seed,s.timeline.epochDay,s.now,s.serial,M.current(s)].join('.')
      if(!last||stamp!==cache||last.s!==s){
        const first=M.list(s,'all',0,1).rows[0],reply=M.list(s,'interactions',0,1).rows[0]
        const mark=[s.seed,s.timeline.epochDay,Object.keys(s.player.contacts).length,first?.time??-1,reply?.activity??-1].join('.')
        stamp=cache
        last={s,mark,exists:!!(first||reply)}
      }
      if(saved==null)try{saved=localStorage.getItem(recentMark)||''}catch{saved=''}
      if(read&&saved!==last.mark){
        saved=last.mark
        try{localStorage.setItem(recentMark,saved)}catch{}
      }
      return last.exists&&saved!==last.mark
    }
    const who=(s,id)=>esc(id==='player'?s.player.name:s.roster[id].name)
    const face=(s,id)=>id==='player'?'<span class="phFace">'+BayFaces.draw(s.player,true)+'</span>':avatar(s.roster[id])
    const person=(s,id)=>'<button type="button" class="mmBy" data-person-feed="'+id+'">'+who(s,id)+'</button>'
    const tag=(s,time)=>{
      const n=E.day(s.now)-E.day(time)
      if(s.now===time)return '刚刚'
      if(s.now-time<60)return (s.now-time)+' 分钟前'
      if(n<2)return (n?'昨天 ':'')+E.clock(time)
      return E.real.label({timeline:s.timeline,now:time})
    }
    function wallpapers(s){
      const wall=s.player.moments?.wall||'',cards=F.collection(s)
      const option=(code,title)=>{
        const v=M.wallpaper(s,code)
        return '<button type="button" data-wall-choice="'+code+'" aria-pressed="'+(code===wall)+'">'+
          I.thumbnail(s,v)+'<span>'+esc(title)+'</span></button>'
      }
      return '<section class="mmWalls"><h3>灯塔和朋友</h3><p>轻点一张换上壁纸。当面认识朋友后，这里会多出她的生活照。</p>'+
        '<div>'+option('','海湾灯塔')+M.contacts(s).filter(I.hasLife).map(id=>option('life.'+id,s.roster[id].name)).join('')+'</div>'+
        '<h3>四人明信片</h3><p>在同一处拍齐四张同款，解锁一张明信片。</p><div class="mmCards">'+
        cards.map(v=>option('card.'+v.place,v.title)).join('')+'</div>'+
        '<button type="button" data-moment-hunt>'+draw('focus')+' 去找同款</button></section>'
    }
    function cover(s,id){
      const mine=id==='player'
      const portrait=I.hasLife(id)?'<button type="button" class="mmPrint" data-life="'+id+'" aria-label="看'+who(s,id)+'的生活照">'+
        I.thumbnail(s,{kind:'life',id})+'</button>':''
      return '<div class="mmCover"><div class="mmSky">'+I.bay(s.now,E.weather(s))+'</div>'+
        portrait+'<button type="button" class="mmOwner" '+(mine?'data-tab-feed="mine"':to('profile',id))+'>'+
        '<strong>'+who(s,id)+'</strong>'+face(s,id)+'</button></div>'
    }
    function network(s,page,button,panel){
      const k=s.network,N=E.network
      const back=button('clubList','回小圈子')
      if(!k)return panel('<div><b>朋友牵线</b>'+back+'</div>'+
        '<p>两位朋友还不认识？共同的熟人会约她们见面。不同圈子也会各来两人，商量一起做什么。</p>'+
        '<p>这会影响居民的关系和日程。开启居民心情后，还会影响心情与休闲选择。</p>'+
        '<small>'+(s.memoir?'当前仍用 v46。':'备份并升级至 v44，0.21.54 及更早版本不能读取。')+'暂停不能降版。将替换本机牵线前备份（含私聊）。请先导出个人档。</small>'+
        '<div>'+button('connectFriends','备份并开启牵线')+'</div>')
      const header=panel('<div><b>朋友牵线</b>'+back+'</div><div>'+
        (s.clubs.active?k.active?'两圈一起玩'+button('pauseNetwork','暂停牵线'):'已暂停'+button('connectFriends','继续牵线'):'先回小圈子继续活动')+'</div>')
      const t=k.trip
      const list=t?t.ids.map(id=>who(s,id)).join('、'):''
      const progress=t?list+(t.met?'已到齐':'在路上')+' · '+(t.type==='intro'?'朋友介绍':'两圈联谊'):
        k.plan?k.plan.ids?'已定下人选，等四人都有空。':k.plan.open?'正在报名，每圈一位召集人和一位同行者。':'两位召集人还在商量活动。':''
      const live=progress?'<p class="mmLive">'+progress+'</p>':''
      const names=s.ids.filter(id=>E.residents.known(s,id)).sort((a,b)=>
        (k.people[b]?.last?.at||0)-(k.people[a]?.last?.at||0))
      const id=names.includes(page.contact)?page.contact:names[0]
      const rep=s.reputation
      const opinions=rep?panel('<div><b>朋友口碑</b>'+(N.enabled(s)?rep.active?button('pauseOpinions','暂停口碑'):button('opinions','继续口碑'):'随牵线暂停')+'</div>'+
        '<small>私下问两个人对同一位朋友的印象，听听她们怎么说。</small>'):
        N.enabled(s)?panel('<div><b>朋友口碑</b>'+button('opinionsPreview',page.opinions?'收起':'了解口碑')+'</div>'+
          (page.opinions?'<p>守约、帮忙、和解会改变各自的信任和邀约选择。只记录开启后的经历。</p>'+
            '<small>'+(s.memoir?'当前仍用 v46。':'备份并升级至 v45，0.21.55 及更早版本无法读取。')+'暂停不能降版。将替换口碑前备份（含私聊），请先导出个人档。</small>'+
            '<div>'+button('opinions','备份并开启口碑')+'</div>':'')):''
      const question=rep&&names.length>1?'<div class="mmOpinion"><label>聊起<select id="mmPeer">'+names.map(x=>
        '<option value="'+x+'"'+(page.peer===x?' selected':'')+'>'+who(s,x)+'</option>').join('')+'</select></label>'+
        '<div class="mmAsk"><button type="button" data-net-ask="opinion">问问她的看法</button></div></div>':''
      const contact='<section class="mmClub mmNetwork"><b>私聊问问她</b>'+
        '<select aria-label="选择朋友" id="mmContact">'+names.map(x=>'<option value="'+x+'"'+(x===id?' selected':'')+'>'+who(s,x)+'</option>').join('')+'</select>'+
        '<div class="mmAsk">'+[['socialLife','聊近况'],['mutual','谁牵的线？'],['reaction','最近有心事吗？']].map(([key,label])=>
          '<button type="button" data-net-ask="'+key+'">'+label+'</button>').join('')+'</div>'+question+'</section>'
      const rows=k.log.slice(0,page.netCount||8).map(e=>{
        const line=esc(N.describe(s,e))
        const label={intro:'新朋友',part:'圈子变动',joint:'联谊散场',roster:'定下人选',offer:'发起联谊',agree:'商量好了',miss:'没能成行'}[e.type]
        const faces=['intro','joint'].includes(e.type)?'<div class="mmClubPeople">'+e.ids.map(x=>
          '<button type="button" data-net-person="'+x+'">'+face(s,x)+who(s,x)+'</button>').join('')+'</div>':''
        return '<li data-net-row="'+e.type+'"><small>'+E.stamp(e.at)+' · '+label+'</small>'+line+faces+'</li>'
      })
      return header+live+opinions+contact+(rows.length?'<section class="mmClubLog"><b>朋友间的来往</b><ol>'+rows.join('')+'</ol>'+
        (rows.length<k.log.length?button('moreFriends','再看几条'):'')+'</section>':
        '<p class="mmFoot">等熟人牵线，或等两个圈子的朋友商量联谊。</p>')
    }
    function clubs(s,page){
      const k=s.clubs,C=E.clubs
      const button=(op,label)=>'<button type="button" data-mm-club="'+op+'">'+label+'</button>'
      const panel=body=>'<section class="mmShared">'+body+'</section>'
      if(!s.ids.some(id=>E.residents.known(s,id)))return panel('先认识几位常住的朋友吧。')
      if(!k)return panel(page.confirmClubs?
        '<b>开启兴趣小圈子？</b><p>居民会自己找同好、邀人入圈，占用空闲时间去小聚。普通导出保留成员与活动，不含玩家私聊。</p>'+
        '<small>'+(s.memoir?'当前仍用 v46。':'升级为 v43，0.21.52 及更早版本无法打开。')+'暂停不能降版。会替换本机小圈子前备份（含私聊），请先导出个人档。</small>'+
        '<div>'+button('back','先不改')+button('clubs','备份并开启')+'</div>':
        '<b>找到一起玩的人</b><p>从一局猜拳、一次看稿或岸边的一次碰面开始。朋友会自己邀请熟人，也可能婉拒或离开。</p>'+
        button('preview','了解兴趣小圈子'))
      if(page.network)return network(s,page,button,panel)
      const list=Object.values(k.groups)
      const head=panel('<div><b>'+(k.active?'点头像，私聊问近况':'暂停招新和筹备')+'</b>'+
        (k.active?button('pauseClubs','暂停小圈子'):button('clubs','继续小圈子'))+'</div>'+
        (k.active||s.network?'<div><b>跨圈联谊</b>'+button('network','朋友牵线')+'</div>':''))
      const card=g=>{
        const e=g.last
        const recap=e?'<div class="mmClubLast"><small>上次小聚 · '+E.stamp(e.met)+'</small>'+
          esc(C.update(s,e))+'</div>':''
        const offer=g.offer?'<small>'+who(s,g.offer.from)+'邀请了'+who(s,g.offer.guest)+'，等她答复。</small>':''
        return '<article class="mmClub" data-club-kind="'+g.kind+'"><div class="mmClubHead"><b>'+C.title(g.kind)+'</b><span>'+g.ids.length+' 人 · 已聚 '+g.count+' 次</span></div>'+
          '<div class="mmClubPeople">'+g.ids.map(id=>'<button type="button" data-club-person="'+id+'">'+face(s,id)+who(s,id)+'</button>').join('')+
          '</div><p>'+esc(C.status(s,g))+'</p>'+offer+recap+'</article>'
      }
      const entries=k.log.slice(0,page.shown||10).map(e=>{
        const id=e.ids[0],ask=e.type==='leave'&&k.left[id]?.at===e.at?
          '<button type="button" data-club-exit="'+id+'">私聊问问</button>':''
        return '<li><small>'+E.stamp(e.at)+' · '+C.title(e.kind)+'</small>'+esc(C.update(s,e))+ask+'</li>'
      })
      return head+list.map(card).join('')+(!list.length?'<p class="mmFoot">多认识几位朋友，等她们在城里碰面吧。</p>':'')+
        (entries.length?'<section class="mmClubLog"><b>圈里发生的事</b><ol>'+entries.join('')+'</ol>'+
          (entries.length<k.log.length?button('more','再看几条'):'')+'</section>':'')
    }
    function sharePanel(s,page){
      const id=s.ids.find(x=>E.residents.known(s,x))
      const button=(op,label)=>'<button type="button" data-mm-share="'+op+'">'+label+'</button>'
      const panel=body=>'<section class="mmShared">'+body+'</section>'
      if(!id)return panel('先去认识一位常住的朋友，再来听大家聊天。')
      if(!s.chatter)return panel(page.confirmShare?
        '<b>开启朋友圈接话？</b><p>全镇主要居民从现在开始记录。普通导出保留居民往来，玩家留言和私聊只随个人档导出。</p>'+
        '<small>'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':'升级为 v41，0.21.50 及更早版本无法打开。暂停不能降版。')+'将替换本机接话前备份（含私聊）。请先导出个人档。</small>'+
        '<div>'+button('back','先不改')+button('shareDay','备份并开启')+'</div>':
        '<b>听听大家怎么说</b><p>猜拳、看稿、晚收工，朋友们有空才发。开启长期友谊后，也能聊起生日和重逢。</p>'+button('preview','了解朋友圈接话'))
      if(!s.chatter.active)return panel('<div><b>新动态、接话和读帖邀约已暂停</b>'+button('shareDay','继续接话')+'</div>')
      const k=s.influence
      const header='<div><b>最近七天的接话</b>'+button('quietDay','暂停接话')+'</div>'
      if(!k)return panel(header+(page.confirmIdeas?
        '<b>让朋友约着试一试？</b><p>读到朋友的动态后，居民会调整空闲时间。赴约后可能回来留言。普通导出保留安排，不公开玩家私聊。</p>'+
        '<small>'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':'升级为 v42，0.21.51 及更早版本无法读取。暂停不能降版。')+'会替换本机邀约前备份（含私聊），请先导出个人档。</small>'+
        '<div>'+button('back','先不改')+button('inspire','备份并开启邀约')+'</div>':
        '<p>朋友读了动态，会不会约作者一起试试？</p>'+button('ideas','了解读帖邀约')))
      const recent=k.book.slice().sort((a,b)=>(b.end||b.invited||b.seen)-(a.end||a.invited||a.seen)).slice(0,4)
      return panel(header+'<div><b>读帖邀约</b>'+
        (k.active?button('pauseIdeas','暂停新邀约'):button('inspire','继续邀约'))+'</div>'+
        (recent.length?'<small>私聊问问读帖的朋友</small>'+recent.map(q=>ideaLink(s,q,true)).join(''):
          '<small>等朋友读到动态、留了言，再来看看她的打算。</small>'))
    }
    function ideaLink(s,q,full){
      if(!q)return ''
      const label=full?who(s,q.ids[1])+'的动态 · '+esc(q.about):'私聊问问她'
      return '<button type="button" class="mmIdea" data-mm-idea="'+q.source+'"><span>'+
        esc(E.influence.summary(s,q))+'<small>'+label+'</small></span>'+draw('chat')+'</button>'
    }
    function privateLinks(s,row){
      if(!row.shared)return ''
      const ids=[...new Set([row.author,...row.comments.filter(m=>m.id!=='player'&&m.to!=='player').map(m=>m.id)])]
      return '<div class="mmAsk"><span>私聊这条</span>'+ids.map(id=>'<button type="button" data-mm-ask="'+id+'">'+who(s,id)+'</button>').join('')+
        '<button type="button" data-mm-follow="'+row.author+'">后来呢？</button></div>'+ideaLink(s,E.influence.find(s,row.key))
    }
    function stream(s,row){
      const {key,author,liked,mine,time,text,media,likes,comments}=row
      const likeHtml=likes.length?'<div class="mmLikes">'+draw('heart')+'<div>'+likes.map(id=>person(s,id)).join('、')+'</div></div>':''
      const notes=comments.map(m=>{
        const q=m.id==='player'?'data-mm-remove="'+m.no+'"':'data-reply="'+m.id+'"'
        const tail=m.waiting?'<small>等她醒来再看</small>':''
        return '<div class="mmLine">'+person(s,m.id)+(m.to?' 回复 '+person(s,m.to):'')+
          '<span class="mmPhrase">'+esc(m.text)+'</span>'+tail+'<button type="button" class="mmHit" '+q+
          ' title="'+(m.id==='player'?'删除这条评论':'回复'+who(s,m.id))+'" aria-label="'+
          (m.id==='player'?'删除这条评论':'回复'+who(s,m.id))+'"></button></div>'
      }).join('')
      const area=likeHtml||notes?'<div class="mmNotes">'+likeHtml+notes+'</div>':''
      const v=mine?null:F.card(s,author)
      const find=v&&!v.found&&row.first?'<button type="button" class="mmAt" data-finder="'+author+'">'+draw('focus')+esc(v.title)+' · 找同款</button>':''
      const trash=mine?'<button type="button" data-mm-remove="post">删除</button>':''
      const cafe=key.includes('.b')?'<button class="mmAt" '+to('cafe',author)+'>'+draw('chat')+'翻开咖啡小记</button>':''
      const resident=key.includes('.r')?'<button class="mmAt" '+to('resident',author)+' data-rs-origin="'+key+'">'+draw('chat')+'聊这条近况</button>':''
      return '<article class="mmPost" data-post-key="'+key+'"><button type="button" class="mmWho" '+
        (mine?'data-tab-feed="mine"':to('profile',author))+' aria-label="'+who(s,author)+(mine?'的动态':'的名片')+'">'+face(s,author)+'</button>'+
        '<div class="mmContent">'+person(s,author)+(text?'<p>'+esc(text)+'</p>':'')+
        (row.difference?'<p class="rsChange">'+esc(row.difference)+'</p>':'')+
        (media?I.gallery(s,media):'')+find+cafe+resident+
        '<div class="mmPostBar"><time>'+esc(tag(s,time))+'</time>'+trash+
        '<div><button type="button" data-mm-like aria-pressed="'+liked+'" aria-label="'+(liked?'取消赞':'点赞')+'">'+draw('heart')+
        (liked?'已赞':'赞')+'</button><button type="button" data-reply="">'+draw('chat')+'评论</button></div></div>'+area+privateLinks(s,row)+
        '<div class="mmConfirm" hidden></div></div></article>'
    }
    const writeButton=()=>'<button type="button" data-moment-write class="mmPen" aria-label="发动态">'+draw('photo')+'</button>'
    const pageKey=(s,page)=>[s.now,s.commands.length,page.tab,page.count].join('/')
    function tail(filter,shown,total){
      if(shown<total)return '<button type="button" class="mmMore" data-mm-more>再看几条 '+icon('next')+'</button>'
      const text=filter==='mine'?'以上是我发过的动态':filter==='interactions'?'已经翻到最早的互动了':'朋友最近七天的动态'
      return shown?'<p class="mmFoot">'+text+'</p>':''
    }
    function nextPage(s,page,button){
      const filter=page.id||page.tab||'all'
      const count=page.count||6
      const {rows,total}=M.list(s,filter,count,6)
      const list=$('phList'),top=list.scrollTop
      // 旧的合照可能含有大段 SVG。翻页只追加新行，已有头像和照片不必重新解码。
      page.count=count+rows.length
      page.stamp=pageKey(s,page)
      button.outerHTML=rows.map(row=>stream(s,row)).join('')+tail(filter,page.count,total)
      list.scrollTop=top
      if(rows.length)list.querySelector('[data-post-key="'+rows[0].key+'"] .mmWho')?.focus({preventScroll:true})
    }
    function home(s,page){
      if(!s.player.look)return '<div class="mmBlank"><h3>搬来海湾，认识新朋友</h3><button '+to('create')+'>创建角色</button></div>'
      const filter=page.id||page.tab||'all',mine=filter==='mine'
      const {rows,total}=M.list(s,filter,0,page.count||6)
      const tabs=page.id?'<div class="mmShort"><button '+to('thread',page.id)+'>发消息</button>'+
        (F.card(s,page.id)?'<button type="button" data-finder="'+page.id+'">'+draw('focus')+'同款取景</button>':'')+'</div>':
        '<div class="mmTabs" role="group" aria-label="筛选动态">'+[['all','全部'],['shared','接话'],['clubs','小圈子'],['interactions','互动'],['mine','我的']].map(([id,label])=>
          '<button type="button" data-tab-feed="'+id+'" aria-pressed="'+(id===filter)+'">'+label+'</button>').join('')+
          '<button type="button" data-moment-hunt>'+draw('focus')+'同款取景</button></div>'
      const empty=mine?'你的第一条动态，想留给什么？':filter==='interactions'?'赞过、评论过和收到回应的动态会留在这里。':
        page.id?'还没有新的动态。':'和街坊打过招呼，就能看到她们的日常了。'
      if(filter==='clubs')return cover(s,'player')+tabs+clubs(s,page)
      if(filter==='shared')return cover(s,'player')+tabs+sharePanel(s,page)+rows.map(r=>stream(s,r)).join('')+
        (rows.length?tail(filter,rows.length,total):s.chatter?.active?'<p class="mmFoot">还没有新鲜事。让朋友们先过一会儿自己的日子吧。</p>':'')
      const tip=rows.length?'':'<section class="mmBlank"><p>'+empty+'</p>'+
        (!page.id&&filter==='all'?'<button '+to('meet')+'>去认识朋友</button>':'')+
        (mine?'<button type="button" data-moment-write>发一条动态</button>':'')+'</section>'
      return cover(s,page.id||'player')+tabs+tip+rows.map(r=>stream(s,r)).join('')+tail(filter,rows.length,total)
    }
    function hunts(s){
      const cards=knownCards(s)
      if(!cards.length)return '<div class="mmBlank"><p>先去当面认识朋友，她们会把取景线索留在这里。</p><button '+to('meet')+'>去街角看看</button></div>'
      const n=cards.filter(c=>c.found).length
      const places=[...new Set(cards.map(c=>c.place))]
      places.sort((a,b)=>Number(cards.some(c=>c.place===b&&c.ready))-Number(cards.some(c=>c.place===a&&c.ready)))
      return '<div class="mmHunt"><h3>跟朋友拍同一处风景</h3><p>已拍到 '+n+' / '+cards.length+' 处。到现场后，按朋友的线索在画里点一下。</p>'+
        '<p>同一处拍满四张，收一张朋友们的明信片。</p>'+places.map(k=>{
          const subset=cards.filter(c=>c.place===k),first=subset[0],v=F.edition(s,k)
          const reward=v.ready?'<button type="button" class="mmReward" data-mm-card="'+k+'">'+
            '<img alt="" src="'+v.image+'"><span>四人明信片<b>《'+v.title+'》</b></span>'+icon('next')+'</button>':
            (!s.sisters&&(k==='books'||k==='pier')?'<button '+to('family')+' class="mmLetter">还有新朋友，读读小千家的来信 '+icon('next')+'</button>':'')
          return '<section><div><img alt="" loading="lazy" src="'+first.image+'"><b>'+draw('pin')+first.where+
            '<span>'+v.count+' / '+v.total+'</span></b></div>'+reward+
            subset.map(c=>'<button type="button" data-finder="'+c.id+'">'+face(s,c.id)+'<span><b>'+who(s,c.id)+'</b><span class="phCut">'+esc(c.title)+'</span></span>'+
              '<small class="'+(c.ready?'ready':'')+'">'+(c.found?'看照片':c.ready?'在这里拍':'看线索')+'</small>'+icon('next')+'</button>').join('')+'</section>'
        }).join('')+'</div>'
    }
    const launch=(filter)=>go('moments',null,{tab:filter})
    function compose(media){
      if(!state().player.look)return
      if(media)draft.media=media
      go('publishMoment')
    }
    function form(s,page){
      const post=page.screen==='publishMoment',data=post?draft:edits.get(page.draft)
      const v=post?null:M.view(s,page.id)
      if(!post&&!v)return '<div class="mmBlank">找不到这条动态。</div>'
      const toName=post?'':who(s,page.target||v.author)
      const max=post?M.limit:M.shortLimit,t=post?'分享这一刻…':page.target?'回复'+toName+'…':'写下你的评论…'
      const title=post?'<div class="mmCurrent">'+face(s,'player')+'<strong>'+who(s,'player')+'</strong></div>':
        '<div class="mmQuoted">'+face(s,page.target||v.author)+'<span><strong>'+toName+'</strong><span>'+esc(page.quote||v.text||I.label(s,v.media))+'</span></span></div>'
      const picks=post?[]:M.suggestions(s,page.id,page.target)
      const suggestions=picks.length?'<div class="mmSuggest">'+picks.map((c,i)=>
        '<button type="button" data-mm-pick="'+i+'">'+esc(c)+'</button>').join('')+'</div>':''
      return '<form id="mmForm">'+title+'<textarea id="mmDraft" rows="'+(post?'4':'3')+'" aria-label="'+
        (post?'动态内容':'评论内容')+'" placeholder="'+t+'" maxlength="'+max*2+'">'+esc(data.text)+'</textarea>'+
        '<div class="mmCount"><small id="mmLength"></small></div>'+suggestions+(post?'<div id="mmAttach"></div>':'')+
        '<div class="mmSubmit"><small>仅个人世界可见</small><button type="submit">'+(post?'发表':'发送评论')+'</button></div></form>'
    }
    function mediaChoices(s,page){
      const choices=[['self','今日穿搭'],['self.close','近景自拍']]
      for(const v of F.collection(s))choices.push(['card.'+v.place,v.title])
      for(const [id,pic] of Object.entries(s.player.finder||{}).reverse())choices.push(['find.'+id,pic.title])
      for(let i=(s.player.photos?.length||0)-1;i>=0;i--){
        const q=s.player.photos[i]
        choices.push(['pair.'+i,'和'+s.roster[q.id].name+' · '+E.clock(q.time)])
      }
      const shown=choices.slice(0,page.pics||5)
      if(draft.media&&!shown.some(c=>c[0]===draft.media))shown.unshift(choices.find(c=>c[0]===draft.media))
      return '<div class="mmChoice">'+(draft.media?'<div class="mmSelected">'+I.render(s,M.picture(s,draft.media),'data-mm-zoom-draft')+
        '<button type="button" data-mm-image="" aria-label="移除配图">×</button></div>':'')+
        '<strong>'+(draft.media?'换张照片':'配一张照片')+'</strong><div class="mmStrip">'+shown.map(([key,name])=>
          '<button type="button" data-mm-image="'+key+'" aria-pressed="'+(draft.media===key)+'">'+I.render(s,M.picture(s,key))+
            '<span class="phCut">'+esc(name)+'</span></button>').join('')+
        (shown.length<choices.length?'<button type="button" data-mm-photos>更多<br>照片 ›</button>':'')+'</div></div>'
    }
    function count(){
      const field=$('mmDraft'),post=route().screen==='publishMoment',n=Array.from(field.value).length,limit=post?M.limit:M.shortLimit
      $('mmLength').textContent=n+' / '+limit
      $('mmLength').classList.toggle('mmLong',n>limit)
      $('mmForm').querySelector('[type=submit]').disabled=n>limit||(!field.value.trim()&&!(post&&draft.media))
    }
    function input(target){
      if(target.id!=='mmDraft')return
      const page=route()
      const d=page.screen==='publishMoment'?draft:edits.get(page.draft)
      d.text=target.value
      count()
    }
    function chooseMedia(s,page){
      const box=$('mmAttach'),old=box.querySelector('.mmStrip')?.scrollLeft||0
      box.innerHTML=mediaChoices(s,page)
      box.querySelector('.mmStrip').scrollLeft=old
      count()
    }
    function render(s,page,first){
      const list=$('phList'),screen=page.screen
      if(screen==='replyMoment'||screen==='publishMoment'){
        if(!first)return
        list.innerHTML=form(s,page)
        if($('mmForm')){
          if(screen==='publishMoment')chooseMedia(s,page)
          count()
        }
        return
      }
      const top=first?page.top||0:list.scrollTop
      if(first&&s.player.look&&screen!=='hunt'&&screen!=='wallpaper'){
        const bar=box.querySelector('.phBar')
        bar.insertBefore(Object.assign(document.createElement('span'),{innerHTML:writeButton()}).firstChild,bar.querySelector('[data-go=home]'))
      }
      if(screen==='personMoments')$('phTitle').textContent=s.roster[page.id].name+'的动态'
      if(screen==='moments')fresh(s,true)
      // 造型 SVG 每次绘制都有新的裁片编号。页面栈只存滚动位置和查询条件。
      const stamp=pageKey(s,page)
      if(!first&&page.stamp===stamp)return
      list.innerHTML=screen==='hunt'?hunts(s):screen==='wallpaper'?wallpapers(s):home(s,page)
      if($('mmContact')){
        page.contact=$('mmContact').value
        const peer=$('mmPeer')
        function syncPeer(){
          if(!peer)return
          for(const option of peer.options)option.disabled=option.value===page.contact
          if(peer.value===page.contact)peer.value=Array.from(peer.options).find(o=>!o.disabled).value
          page.peer=peer.value
        }
        syncPeer()
        if(peer)peer.onchange=syncPeer
        $('mmContact').onchange=e=>{page.contact=e.target.value;syncPeer()}
      }
      page.stamp=stamp
      list.scrollTop=top
    }
    function send(action){
      const s=state()
      return act('moment',{...action,rev:M.current(s)},'player')
    }
    function submit(){
      const page=route()
      tick()
      if(route()!==page)return
      if(page.screen==='publishMoment'){
        send({op:'post',...draft})
        draft={text:'',media:''}
        go('back')
        if(route()?.screen!=='moments')launch('mine')
        else{
          Object.assign(route(),{tab:route().tab==='mine'?'mine':'all',count:6})
          refresh()
          $('phList').scrollTop=0
        }
        $('phList').querySelector('.mmPost')?.classList.add('mmSent')
      }else{
        const data=edits.get(page.draft)
        send({op:'comment',key:page.id,text:data.text,to:page.target})
        edits.delete(page.draft)
        go('back')
        const posted=$('phList').querySelector('[data-post-key="'+page.id+'"] .mmNotes')
        if(posted)posted.scrollIntoView({block:'nearest'})
      }
    }
    function click(btn){
      const d=btn.dataset,page=route(),s=state()
      const area=btn.closest('[data-post-key]'),key=area?.dataset.postKey
      if(d.mmClub){
        const op=d.mmClub,id=s.ids.find(x=>E.residents.known(s,x))
        if(!id||op==='clubs'&&!s.clubs&&!page.confirmClubs)return true
        if(op==='connectFriends'&&!s.network&&!page.network)return true
        if(op==='opinions'&&!s.reputation&&!page.opinions)return true
        page.opinions=op==='opinionsPreview'&&!page.opinions
        if(op==='network'||op==='clubList')page.network=op==='network'
        if(op==='moreFriends')page.netCount=(page.netCount||8)+8
        if(['clubs','pauseClubs','connectFriends','pauseNetwork','opinions','pauseOpinions'].includes(op))act('friendLife',{op},id)
        if(op==='more')page.shown=(page.shown||10)+10
        page.confirmClubs=op==='preview'
        page.stamp=null
        refresh()
      }else if(d.netAsk||d.netPerson){
        const id=d.netPerson||$('mmContact').value
        const topic=d.netAsk||'socialLife'
        act('residentTalk',{text:topic==='opinion'?'你怎么看'+s.roster[$('mmPeer').value].name+'？':E.residents.questions[topic]},id)
        go('thread',id)
      }else if(d.clubPerson||d.clubExit){
        const id=d.clubPerson||d.clubExit
        act('residentTalk',{text:E.residents.questions[d.clubExit?'clubExit':'club']},id)
        go('thread',id)
      }else if(d.mmShare){
        const op=d.mmShare,id=s.ids.find(x=>E.residents.known(s,x))
        if(!id||op==='shareDay'&&!s.chatter&&!page.confirmShare)return true
        if(op==='inspire'&&!s.influence&&!page.confirmIdeas)return true
        if(['shareDay','quietDay','inspire','pauseIdeas'].includes(op))act('friendLife',{op},id)
        page.confirmIdeas=op==='ideas'
        page.confirmShare=op==='preview'
        page.stamp=null
        refresh()
      }else if(d.mmIdea){
        const q=E.influence.find(s,d.mmIdea)
        if(q){
          act('residentTalk',{key:q.source,text:E.residents.questions.inspired},q.ids[0])
          go('thread',q.ids[0])
        }
      }else if(d.mmAsk||d.mmFollow){
        const id=d.mmAsk||d.mmFollow
        act('residentTalk',{key,text:E.residents.questions[d.mmFollow?'sharedThread':'sharedPost']},id)
        go('thread',id)
      }else if(d.mmWallpaper!==undefined)go('wallpaper')
      else if(d.wallChoice!==undefined){
        if(d.wallChoice!==(s.player.moments?.wall||''))send({op:'wall',media:d.wallChoice})
        go('home')
      }else if(d.life)I.show(s,{kind:'object',id:d.life,life:true},'life')
      else if(d.finder)finder.open(d.finder)
      else if(d.mmCard)postcard(d.mmCard)
      else if(d.momentHunt!==undefined)go('hunt')
      else if(d.momentWrite!==undefined)compose()
      else if(d.personFeed)d.personFeed==='player'?launch('mine'):go('personMoments',d.personFeed)
      else if(d.tabFeed){
        if(page.screen!=='moments')launch(d.tabFeed)
        else{page.tab=d.tabFeed;page.count=6;refresh();$('phList').scrollTop=0}
      }else if(d.mmMore!==undefined){
        nextPage(s,page,btn)
      }else if(d.mmPhoto!==undefined)I.show(s,M.view(s,key).media,d.mmPhoto)
      else if(d.mmLike!==undefined){
        send({op:'like',key,on:btn.getAttribute('aria-pressed')!=='true'})
        refresh()
        const el=$('phList').querySelector('[data-post-key="'+key+'"] [data-mm-like]')
        el?.classList.add('mmPulse')
        el?.focus({preventScroll:true})
      }else if(d.reply!==undefined){
        const target=d.reply,slot=key+'/'+target
        if(!edits.has(slot))edits.set(slot,{text:''})
        go('replyMoment',key,{target,draft:slot,quote:target?btn.closest('.mmLine').querySelector('.mmPhrase').textContent:''})
      }else if(d.mmPick!==undefined){
        const field=$('mmDraft')
        field.value=M.suggestions(s,page.id,page.target)[Number(d.mmPick)]
        input(field)
        field.focus()
      }else if(d.mmRemove!==undefined){
        const div=area.querySelector('.mmConfirm')
        div.hidden=false
        div.innerHTML='<span>删除这条'+(d.mmRemove==='post'?'动态及留言':'评论和回复')+'？</span>'+
          '<button type="button" data-mm-no>取消</button><button type="button" data-mm-yes="'+d.mmRemove+'">删除</button>'
        div.scrollIntoView({block:'nearest'})
        div.querySelector('button').focus({preventScroll:true})
      }else if(d.mmNo!==undefined)area.querySelector('.mmConfirm').hidden=true
      else if(d.mmYes!==undefined){
        send(d.mmYes==='post'?{op:'drop',key}:{op:'remove',key,no:Number(d.mmYes)})
        if(d.mmYes==='post')for(const k of edits.keys())if(k.startsWith(key+'/'))edits.delete(k)
        refresh()
      }else if(d.mmImage!==undefined){draft.media=d.mmImage;chooseMedia(s,page)}
      else if(d.mmZoomDraft!==undefined)I.show(s,M.picture(s,draft.media))
      else if(d.mmPhotos!==undefined){page.pics=(page.pics||5)+6;chooseMedia(s,page)}
      else return false
      return true
    }
    return {render,click,submit,input,compose,fresh,reset,refresh:finder.refresh,open:finder.open}
  }
  root.BayMomentsView={mount,navs,huntLink,nearby}
})(globalThis)
