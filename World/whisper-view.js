// Private journal. The backdrop recalls the meeting place, never the player's
// current whereabouts. Flipping between the two layers does not write a command.
(function(root){
  'use strict'
  const E=BayWorld,W=E.whispers,draw=BayMarginArt
  const pen='<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#614732" stroke-width="1.8" stroke-linejoin="round"><path d="M8 7l23 3-4 27-23-4z" fill="#fffaf0"/><path d="M11 16l14 2m-15 5 9 1"/><path d="M30 4l6 5-14 17-8 3 2-8z" fill="#f5b960"/><path d="M26 9l6 5m-16 7 6 5M14 29l4-2"/></svg>'
  const phase=a=>!a.whisper?'question':a.whisper.done==null?'waiting':a.whisper.asked==null?'ready':'kept'
  function link(s,id){
    const page=W.story(s,id)
    if(!page)return ''
    const a=s.actors[id],q=a.whisper,stage=phase(a)
    if(!q&&a.mode==='sleep')return ''
    const here=q?.met!=null&&q.met+15>s.now&&s.player.busy?.kind==='attend'&&s.player.busy.id===id
    const label=here?s.roster[id].name+'对你说':stage==='ready'?s.roster[id].name+'添了一笔':q?page.title:s.roster[id].name+'想问你'
    const hint=here?W.memory(s,id).remark:!q?page.question:stage==='waiting'?'等她练习完，再翻这一页':
      stage==='ready'?'看看她画了什么':'重读页边悄悄话'
    return '<button class="asideLink" data-whisper="'+id+'" data-stage="'+stage+'">'+
      (q?draw(id,q.pick,q.done!=null):pen)+'<span><b>'+label+'</b><small>'+hint+'</small></span><i>›</i></button>'
  }
  function home(s){
    const ids=s.ids.filter(id=>phase(s.actors[id])==='ready')
      .sort((a,b)=>s.actors[b].whisper.done-s.actors[a].whisper.done)
    if(ids.length)return link(s,ids[0])
    // Give returning players one opening, not a list of unstarted stories.
    if(s.ids.some(id=>s.actors[id].whisper))return ''
    const awake=s.ids.filter(id=>W.story(s,id)&&s.actors[id].mode!=='sleep')
    return awake.length?link(s,awake[E.day(s.now)%awake.length]):''
  }
  function mount({state,modal,act,render,pending}){
    const dialog=document.getElementById('dialog')
    const sheet=()=>dialog.open&&dialog.querySelector('[data-aside]')
    function show(id,first=false){
      const s=state(),page=W.story(s,id)
      if(!page)throw Error('请先当面认识她。')
      const a=s.actors[id],q=a.whisper,row=q&&page.choices[q.pick],name=s.roster[id].name
      const asleep=a.mode==='sleep',stage=phase(a),done=q?.done!=null
      const meeting=!first&&q?.met!=null?W.memory(s,id):null
      const line=meeting?meeting.remark:!q?page.question:!done||first?row.answer:q.asked!=null?row.secret:row.later
      const actor=BayFitting.person(s,id)||BayIdentity.local(s.roster[id])
      const figure=BayMotion.greeting(actor,{mode:q?'idle':'rest'},line,0)
      const contact=s.player.contacts[id],when=meeting?q.met:contact.since
      const site=E.city.sites[meeting?E.city.venues[q.where]:contact.site||'zhonglou1']
      const wall=(s.timeline.epochDay*1440+when-480)*60000,rain=E.weather(s,when)==='雨'
      const scene=site.kind==='shop'?BayVenue.render(site,when%1440,rain,0,[],wall,false):
        BayRoomArt(site,when%1440,rain,0,false,wall)
      const caption=meeting?'赴约 · '+site.title:contact.site?'初识于'+site.title:'旧日相识'
      const artwork=!q?'':'<div class="asidePaper">'+draw(id,q.pick,done&&!first)+
        '<b>'+row.label+'</b></div>'
      const reply=meeting?'<small>'+meeting.met+' · 见面时她说</small>':
        q?'<div class="asideReply">我说　'+(q.asked!=null&&!first?row.ask:row.label)+'</div>':''
      const earlier=done?'<button class="asideTurn" data-flip-note>'+ (first?'看看她添的那一笔':'对照第一笔')+'　↺</button>':''
      const action=first||stage==='kept'?'':asleep?'<small>她睡了，等她醒来再聊。</small>':
        !q?'<div class="asidePick">'+page.choices.map((opt,n)=>'<button data-note-pick="'+n+'">'+draw(id,n,false)+'<span>'+opt.label+'</span></button>').join('')+'</div>':
        done?'<button class="primary" data-note-ask>'+row.ask+'</button>':''
      const status=!q?'选一句回她，也可以先合上。':!done?'她下次练习完，会把这页画好发给你。':
        first?E.stamp(q.at)+' · 你选的第一笔':E.stamp(q.done)+' · '+BayCatalog.places[q.place].name+' · 第 '+q.practice+' 次练习'
      const recall=meeting?'<p class="asideLater">'+row.ask+'　'+row.secret+'</p>':
        done&&q.asked!=null&&!first?'<p class="asideLater">'+row.later+'</p>':''
      modal(name+'的悄悄话','<section class="asidePage" data-aside="'+id+'" data-stage="'+stage+'" data-first="'+first+'" data-asleep="'+asleep+'">'+
        '<div class="asideScene"><div class="photoScene">'+scene+'</div><div class="asideActor">'+figure+'</div>'+artwork+
        '<div class="asideTitle"><b>'+page.title+'</b><small>'+caption+'</small></div></div>'+
        '<div class="asideStory" aria-live="polite">'+recall+reply+'<div class="asideVoice"><b>'+name+'</b><p>'+line+'</p></div></div>'+
        action+'<div class="asideFoot"><small>'+status+'</small>'+earlier+'</div></section>')
      dialog.scrollTop=0
      const focus=dialog.querySelector('.asidePage button')||dialog.querySelector('[data-action="close"]')
      focus.focus({preventScroll:true})
    }
    function click(el){
      const d=el.dataset
      if(d.whisper){show(d.whisper);return true}
      if(d.notePick==null&&d.noteAsk==null&&d.flipNote==null)return false
      const page=el.closest('[data-aside]'),id=page.dataset.aside
      if(d.flipNote!=null){show(id,page.dataset.first!=='true');return true}
      if(pending.has(id))throw Error('等她回完这条私信，再和她说吧。')
      act('whisper',d.noteAsk!=null?{step:'ask'}:{step:'choose',pick:Number(d.notePick)},id)
      render()
      show(id)
      return true
    }
    function refresh(){
      const page=sheet()
      if(!page)return false
      const id=page.dataset.aside,a=state().actors[id]
      if(page.dataset.stage!==phase(a)||page.dataset.asleep!==String(a.mode==='sleep'))show(id,page.dataset.first==='true')
      return true
    }
    return {click,refresh}
  }
  root.BayWhisperView={link,home,mount}
})(globalThis)
