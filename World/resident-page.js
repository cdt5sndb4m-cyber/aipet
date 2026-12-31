// 栖信 · 近况。阅读只取投影，点击私聊才把问题发给选中的一位朋友。
(function(root){
  'use strict'
  function mount({state,esc,to,icon,avatar,go,route,tick,act,note,pending,redraw}){
    const E=root.BayWorld,R=E.residents,C=E.conversation
    function link(s,id,full=false){
      if(!R.known(s,id))return ''
      return '<button class="rsLink" '+to('resident',id)+'>'+(full?'近况和打算'+icon('next'):'聊近况')+'</button>'
    }
    function body(s,id,key,confirm){
      const v=R.view(s,id),a=s.actors[id],name=esc(s.roster[id].name)
      const prompt=key||v.post,row=prompt&&E.moments.view(s,prompt)
      const recent=row?.author===id&&row.key.startsWith(id+'.r')?row:null
      const ask=(kind,label,origin='',cls='')=>'<button type="button" class="'+cls+'" data-rs-ask="'+kind+
        '" data-rs-key="'+origin+'">'+label+'</button>'
      const talk=(kind,label)=>'<button type="button" data-rs-talk="'+kind+'">'+label+'</button>'
      const block=(symbol,label,html)=>'<section><h3>'+icon(symbol)+label+'</h3>'+html+'</section>'
      const text=t=>'<p>'+esc(t)+'</p>'
      const action=E.plans.view(s,id)
      const date=action?'<button class="rsDate" '+to('planCard',id)+'>'+icon('plan')+
        (action.phase==='offered'?'她约你 · '+E.stamp(action.at):action.phase==='booked'?'约好了 · '+E.stamp(action.at):'出门手记')+
        icon('next')+'</button>':''
      const origin=key?'这条动态':'最近的动态'
      const post=recent?block('moments',origin+'<time>'+E.stamp(recent.time)+'</time>',
        text(recent.text)+(recent.difference?'<p class="rsIdea">'+esc(recent.difference)+'</p>':'')+
        ask('post','私聊这件事',recent.key,'rsMain')+
        (recent.comments.some(m=>m.id==='player'&&(!m.to||m.to===id))?ask('comment','问她记不记得我的留言',recent.key):'')):
        key?block('moments',origin,text('这条近况已经翻不到了。')):''
      const days=1+E.day(s.now)-E.day(s.player.contacts[id].since)
      const heading='<div class="rsHead">'+avatar(s.roster[id])+'<span><b>'+name+'</b><i>相识第 '+days+
        ' 天</i><small><i>收工 '+v.work+' 次</i> · <i>练习 '+v.practice+' 次</i></small></span>'+
        root.BayPlanCard.drawing(id,null)+'</div>'
      const last=v.activity&&v.at!==recent?.time?text(v.activity):''
      const agenda=block('album',esc(v.goal),last+(v.aim&&(!recent?.text.includes(v.aim)||v.because==='sample')?
        '<p class="rsIdea">'+(v.because==='sample'?'接着上次那一笔。':v.because==='review'?'和朋友看过草稿了。':'')+esc(v.aim)+'</p>':'')+
        (!v.aim?text('等下一次收工或练习结束，再来看看她的打算。'):'')+
        '<div class="rsPair">'+ask('recent','最近忙什么')+ask('aim','下一步呢')+'</div>'+
        '<div class="rsPair">'+talk('practice','今天练了什么')+talk('work','几点收工')+'</div>'+date+
        (action?.phase==='offered'?talk('plan','聊聊下次去哪儿'):''))
      const relation=v.friend||v.read||v.shared?block('people','一起走过的日子',
        (v.shared?text(v.shared)+(v.sharedCount>1?'<div class="rsPair">'+ask('first','最早的一回')+
          ask('together','最近的一回')+'</div>':ask('together','聊我们一起做过的事')):'')+
        (v.friend?text(v.friend):'')+'<div class="rsPair">'+(v.friend?ask('friend','最近见过谁'):'')+
        (v.read?ask('read','读过谁的近况'):'')+'</div>'):''
      const mail=v.reply||v.mine?block('talk','朋友圈里的回应',
        (v.reply?ask('reply','问问上次的留言'):'')+(v.mine?ask('mine','她给我回过什么'):'') ):''
      const taste=a.meetingTaste,waiting=a.inbox.at(-1)?.localTalk
      const pendingTaste=waiting?.kind==='prefer'||waiting?.kind==='edit'
      const setting=side=>{
        const current=taste?.side===side
        if(current&&taste.count===2)return talk('preference','问她记得吗')
        const label=taste?(current?'直接确认':'改为'):'喜欢'
        return talk((taste?'set-':'')+side,label+C.label(side))
      }
      const chosen=pendingTaste?C.label(waiting.side)+' · 等她醒来再看':
        taste?C.label(taste.side)+(taste.count===2?' · 已记住':' · 只提过一次'):'还没告诉她'
      const prefs='<section class="rsPrivate"><h3>'+icon('talk')+'见面偏好</h3><strong>'+chosen+'</strong>'+
        (confirm?text('清除你告诉'+name+'的地点偏好和相关私聊？约好的见面会保留。')+
          '<div class="rsPair">'+talk('cancel','保留')+talk('forget','确认清除')+'</div>':
          '<small>只告诉她。两次明确表达或直接确认后，优先推荐合适的地点。</small>'+
          '<div class="rsPair">'+setting('inside')+setting('outside')+'</div>'+
          (taste||pendingTaste?talk('confirm','清除这份偏好'):''))+'</section>'
      const hint=pending.has(id)?'等她回完上一句再聊。':a.mode==='sleep'?'她睡了。醒来后只回复最后一条留言。':'点问题发私信，只有她会收到。'
      return '<div class="rsCard" data-who="'+id+'">'+heading+'<small class="rsHint">'+hint+'</small>'+post+
        agenda+prefs+relation+mail+'<div class="rsPair rsNav"><button '+to('thread',id)+'>'+icon('talk')+' 私聊</button>'+
        '<button type="button" data-person-feed="'+id+'">'+icon('moments')+' 朋友圈</button></div></div>'
    }
    function render(s,page,first){
      if(!R.known(s,page.id))return go('home')
      const el=document.getElementById('phList')
      document.getElementById('phTitle').textContent='近况和打算'
      const html=body(s,page.id,page.origin,page.forget)
      if(!first&&html===page.html)return
      const top=first?page.top||0:el.scrollTop
      el.innerHTML=page.html=html
      el.scrollTop=top
    }
    function click(btn){
      const d=btn.dataset
      if(d.go==='resident'){
        go('resident',d.id,{origin:d.rsOrigin})
        return true
      }
      const page=route()
      if((!d.rsAsk&&!d.rsTalk)||page?.screen!=='resident')return false
      tick()
      if(route()!==page||!btn.isConnected){note('近况有变化，再看一眼吧。');return true}
      const id=page.id
      if(pending.has(id)){note('等她回完上一句再聊。');return true}
      const kind=d.rsTalk
      if(kind==='confirm'||kind==='cancel'){
        page.forget=kind==='confirm'
        render(state(),page,false)
        document.querySelector('.rsPrivate')?.scrollIntoView({block:'nearest'})
        return true
      }
      if(kind){
        if(kind==='forget'&&!page.forget)return true
        const text=kind==='set-inside'||kind==='set-outside'?'把我的见面偏好改成'+C.label(kind.slice(4)):C.lines[kind]
        if(!C.topic(state(),id,text))return true
        act('chat',{text},id)
        page.forget=false
      }else{
        const text=R.questions[d.rsAsk],key=d.rsKey
        act('residentTalk',{text,...(key?{key}:{})},id)
      }
      go('thread',id)
      redraw()
      return true
    }
    return {link,render,click}
  }
  root.BayResidentPage={mount}
})(globalThis)
