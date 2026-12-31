// The room, the resident card and the street journal all lead to the
// same public exchange. Replaying it never issues a world command.
(function(root){
  'use strict'
  const E=BayWorld,F=E.friendship,P=E.presence,C=E.city
  const pairName=(s,who)=>who.map(id=>s.roster[id].name).join('和')
  const tag=e=>e.kind==='review'?'互看草稿':e.kind==='play'?'猜拳':e.opening==='steps'?'第六级台阶':e.opening?'你们认识一下？':'聊一会儿'
  const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const stamp=e=>E.stamp(e.time)+' · '+F.location(e)
  const known=(s,e)=>e?.who.length===2&&e.who.every(id=>P.known(s,id))
  const names=(s,q)=>[q.id,q.other].sort().map(id=>s.roster[id].name)
  function hint(s,room,selected=null){
    if(!room)return ''
    const q=F.here(s,room)
    if(!q||selected&&![q.id,q.other].includes(selected))return ''
    const title=names(s,q).join('和')
    if(q.why)return '<small class="peerQuiet">'+esc(q.why)+'</small>'
    const line=q.event?q.event.kind==='review'?'看她们交换画册':q.event.kind==='play'?'看看这一局':'你们刚才聊到哪了？':
      q.shared?'你们怎么认识的？':'介绍你们认识？'
    return '<button type="button" class="peerLink" data-friends="'+room+'"><span><strong>'+line+'</strong>'+
      '<small>'+esc(title)+' · '+C.sites[s.player.site].title+'</small></span><i aria-hidden="true">›</i></button>'
  }
  function papers(s){
    const pairs=Object.values(s.links||{}).filter(r=>known(s,r.introduction)).sort((a,b)=>b.latest.time-a.latest.time)
    if(!pairs.length)return ''
    return '<section class="myIntros"><h3>我介绍的朋友</h3>'+pairs.map(({introduction:q,latest})=>{
      const next=latest.id!==q.id
      return '<button type="button" data-recall="'+latest.id+'"><span>'+pairName(s,q.who)+
        '<small>'+stamp(latest)+' · '+(next?tag(latest):'刚认识的那一次')+'</small></span><i>›</i></button>'
    }).join('')+'</section>'
  }
  function event(s,id){
    const q=s.events.find(e=>e.id===id)
    if(known(s,q)&&['talk','play','review'].includes(q.kind))return q
    for(const r of Object.values(s.links||{}))for(const e of [r.latest,r.introduction,r.review])
      if(e?.id===id&&known(s,e))return e
    for(const k of s.ids){
      const piece=s.actors[k].album?.find(p=>p.exchange?.id===id)
      if(known(s,piece?.exchange))return piece.exchange
    }
    return null
  }
  function water(tide,night){
    // The top of the source crop already contains spray around the steps.
    // Each mark on the painted staff is 19.6 pixels at source scale.
    const y=518-(tide.level-1)*19.6
    const from=night?1146:519
    const wash='<path fill="none" stroke-linecap="round" d="M345 8q29 -11 55 1t55 -2t30 0m28 -1q20 7 49 2t70 1t64 -4m15 -2q22 11 70 4t95 5"/>'
    return '<svg class="stepTide" data-level="'+tide.level+'" style="top:'+(100*y/624)+'%;--tide-height:'+(100*(624-y)/624)+'%" viewBox="0 0 1254 103" preserveAspectRatio="none">'+
      '<image href="scene-tideway.png" y="-'+from+'" width="1254" height="1254"/>'+
      '<g class="stepSpray" stroke="'+(night?'#ffe999':'#fffef2')+'" stroke-width="2.4">'+wash+'</g>'+
      '<g class="stepSpill" transform="translate(113 6) scale(.74 .8)" stroke="#defaff" stroke-width="1.6">'+wash+'</g></svg>'
  }
  function backdrop(s,e){
    const minute=e.time%1440,pitch=E.real.daylight(e.time),night=pitch==='night'
    const place=e.place,sky=E.weather(s,e.time),wet=sky==='雨'
    const ocean=place==='pier'
    const room=place==='books',clock=place==='plaza'
    const art=ocean?'scene-tideway.png':room?'scene-library.png':clock?'scene-square.png':
      place==='bookshop'?'scene-library.png':place==='cafe'||place==='canteen'||place==='store'?'scene-windowseat.png':
      null
    const image=art?'style="background-image:url('+art+')"':
      BayScenery.still(C.sites[C.venues[place]],minute,{rain:wet,background:true})
    let spray=''
    if(ocean){
      const tide=e.tide||createBayShifts.gauge(s.timeline.epochDay*1440+e.time,wet)
      spray=water(tide,night)
    }
    const face=clock?'<svg class="peerClock" viewBox="-12 -12 24 24" stroke="#583d32" stroke-linecap="round">'+
      Array.from({length:12},(_,i)=>'<path d="M0 -9.5V-'+(i%3?8.7:7.4)+'" transform="rotate('+i*30+')"/>').join('')+
      '<path transform="rotate('+minute*.5+')" d="M0 0V-5.6" stroke-width="1.8"/>'+
      '<path transform="rotate('+minute*6+')" d="M0 1V-8" stroke-width="1.3"/><circle r="1" fill="#e8853f"/></svg>':''
    const umbrella=room&&wet?'<svg class="wetUmbrella" viewBox="0 0 153 500">'+BayPeerMotion.object('umbrella',0,0,153,500)+'</svg>':''
    return '<div class="peerView" aria-hidden="true" data-light="'+pitch+'" data-venue="'+place+'" data-sky="'+sky+'">'+
      '<div class="peerLandscape" '+image+'>'+face+spray+(wet?'<i class="peerRain"></i>':'')+'</div>'+
      umbrella+(e.kind==='review'?'<div class="peerDesk"></div>':'')+'</div>'
  }
  function scene(s,e,age=0,offer=false){
    const time=age+(e.ms||0),when=Math.floor(time/60000),sub=time%60000
    const figures=[...e.who].sort().map((id,i)=>{
      const index=e.who.indexOf(id),person=BayFitting.person(s,id,e.outfits?.[index])||BayIdentity.local(s.roster[id])
      if(!person)return '<div class="faceStand side'+i+'"><img src="'+esc(s.roster[id].picture)+'" alt=""></div>'
      const st={mode:offer?'idle':'talk',partner:e.who[1-index],left:!!i,site:C.venues[e.place],indoors:true,
        elapsed:when,subminute:sub,closePeers:true,encounter:offer?null:e}
      let arms=''
      const body=BayMotion.draw(person,st,true,layer=>{arms=layer})
      return '<div class="peerFigure side'+i+'" data-peer-id="'+esc(id)+'">'+body+arms+'</div>'
    }).join('')
    return '<div class="peerScene" data-kind="'+e.kind+'" data-age="'+age+'" aria-hidden="true">'+backdrop(s,e)+figures+'</div>'
  }
  function caption(s,e){
    const who=[...e.who].sort()
    return '<div class="peerByline">'+who.map(id=>{
      const i=e.who.indexOf(id)
      const label=e.hands?'出'+E.social.hands[e.hands[i]]+(e.winner===id?' · 赢了':e.winner?'':' · 平手'):
        e.drafts?e.drafts[1-i].route==null?'看练习稿':'看《'+esc(e.drafts[1-i].title)+'》':
        e.tide?id==='chengxi'?'水尺第 '+e.tide.level+' 格 · '+(e.tide.rising?'涨潮':'退潮'):'提灯看水痕':''
      return '<span><b>'+s.roster[id].name+'</b>'+(label?'<small class="peerResult">'+label+'</small>':'')+'</span>'
    }).join('')+'</div>'
  }
  function liveLines(s,e,age){
    if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return ''
    const turns=BayPeerMotion.cues(e)
    if(!turns.length||age>=turns.at(-1).end)return ''
    const [left]=e.who.slice().sort()
    return '<div class="peerCaption" aria-hidden="true">'+turns.map(({start,end,id,text})=>
      '<p class="turnLine '+(id===left?'speak':'reply')+'" data-voice="'+esc(id)+'" style="--hold:'+(end-start)+'ms;--cue:'+(start-age)+'ms">'+
      '<b>'+esc(s.roster[id].name)+'</b><span>'+esc(text)+'</span></p>').join('')+'</div>'
  }
  function script(s,e){
    const notice=e.invitation?'<p class="playerLine">我　'+esc(e.invitation)+'</p>':''
    const notes=e.lines||[]
    return '<div class="peerScript">'+notice+notes.map((line,i)=>{
      const id=e.who[i%2]
      return '<p class="'+(id===e.who.slice().sort()[1]?'reply':'speak')+'"><b>'+s.roster[id].name+'</b><span>'+esc(line)+'</span></p>'
    }).join('')+'</div>'
  }
  function questions(s,e,id,other){
    const row=s.links?.[E.pair(id,other)]
    const ask=(what,title)=>F.answer(s,id,other,what,e)?'<button type="button" data-friend-ask="'+what+'">'+title+'</button>':''
    return '<div class="peerQuestions">'+(e.previous?ask('earlier','你说的上回，是哪一局？'):'')+
      (e.kind==='review'?ask('draft','这是你们一起画的吗？'):'')+
      (e.opening&&e.time===s.now?'':ask('first','你们怎么认识的？'))+
      ask('after','后来呢？')+'</div><p class="peerAnswer" role="status" hidden></p>'+
      (row?.introduction&&row.introduction.id!==e.id?'<button data-recall="'+row.introduction.id+'">回想当时怎么介绍的</button>':'')
  }
  function mount({state,modal,act,render,gather}){
    const dialog=document.getElementById('dialog')
    const visible=()=>dialog.open&&dialog.querySelector('.peerSheet')
    const close=()=>{dialog.scrollTop=0;dialog.querySelector('.detail button')?.focus({preventScroll:true})}
    function open(s,q){
      if(!q||q.why)throw Error(q?.why||'这会儿她们已经各忙各的了。')
      if(q.event||q.shared)return tell(s,q.event||q.shared,!!q.shared)
      const e={time:s.now,place:s.actors[q.id].place,who:[q.id,q.other],kind:'offer'}
      const buttons=q.options.map(v=>'<button class="primary" data-open-friend="'+v.key+'">'+v.say+'</button>').join('')
      modal('介绍你们认识？','<section class="peerSheet" data-room-key="'+q.room+'" data-speaker="'+q.id+'" data-friend="'+q.other+'">'+
        '<small class="peerStamp">'+C.sites[s.player.site].title+'　·　'+E.clock(s.now)+'</small>'+
        '<div class="peerFramed">'+scene(s,e,0,true)+caption(s,e)+'</div>'+
        (q.note?'<p class="peerNote">'+esc(q.note)+'</p>':'')+
        '<div class="peerOptions">'+buttons+'<button data-action="close">先不打扰</button></div></section>')
      close()
    }
    function tell(s,e,again=false){
      if(!known(s,e))throw Error('她们还没和你讲起这一回。')
      const [id,other]=e.who
      const read=again||F.active(s,id)?.id!==e.id||s.player.room!==C.roomFor(s,id,e.place).key
      // Take one sample for both portraits, the captions and the result.
      // A dialog may open just as the minute rolls over.
      const sub=read?0:Math.max(0,Math.min(59999,Date.now()-E.real.wall(s)))
      const age=read?0:Math.max(0,(s.now-e.time)*60000+sub-(e.ms||0))
      const special=e.hands||e.opening||e.kind==='review'
      const stage=scene(s,e,age),current=liveLines(s,e,age)
      const transcript=current?'<details class="peerText"><summary>完整对话 · '+e.lines.length+' 句</summary>'+script(s,e)+'</details>':script(s,e)
      modal(tag(e),'<section class="peerSheet" data-history-id="'+e.id+'" data-recall-mode="'+(read?'yes':'no')+'">'+
        '<div class="peerStamp"><strong>'+(read?'回想':'此刻')+'</strong><span>'+stamp(e)+'</span></div>'+
        '<div class="peerFramed" style="--reveal:'+Math.max(0,(e.kind==='review'?9000:2350)-age)+'ms">'+stage+current+caption(s,e)+'</div>'+
        transcript+questions(s,e,id,other)+BayFolioReader.editions(s,e)+
        '<div class="peerActions">'+(special?'<button data-recall="'+e.id+'">再看这一段</button>':'')+
        (read?'<button data-peers-back>街坊闲聊</button>':'')+'<button data-action="close">你们聊，我先走了</button></div></section>')
      close()
    }
    function click(el){
      const d=el.dataset,s=state(),page=visible()
      if(BayFolioReader.click(el,s,modal))return true
      if(d.friends)open(s,F.here(s,d.friends))
      else if(d.recall)tell(s,event(s,+d.recall),true)
      else if(d.peersBack!==undefined){gather();close()}
      else if(d.openFriend&&page){
        const {speaker:id,friend:other,roomKey:room}=page.dataset
        act('acquaint',{other,room,opening:d.openFriend},id)
        render()
        tell(s,s.links[E.pair(id,other)].introduction)
      }else if(d.friendAsk&&page){
        const e=event(s,+page.dataset.historyId)
        if(!e)throw Error('这段往事记不清了。')
        const [id,other]=e.who
        const answer=F.answer(s,id,other,d.friendAsk,e)
        if(!answer)return true
        const result=page.querySelector('.peerAnswer')
        result.hidden=false
        result.textContent=s.roster[id].name+'　'+answer
        result.scrollIntoView({block:'nearest'})
      }else return false
      return true
    }
    function refresh(){
      const page=visible()
      if(!page)return false
      const s=state()
      if(page.dataset.historyId){
        const e=event(s,+page.dataset.historyId)
        if(page.dataset.recallMode==='no'&&(!e||F.active(s,e.who[0])?.id!==e.id)){
          page.dataset.recallMode='yes'
          page.querySelector('.peerStamp strong').textContent='刚才'
        }
      }else{
        const {speaker:id,friend:other,roomKey:room}=page.dataset
        const q=s.player.room===room&&F.propose(s,id,other)
        if(!q||q.why){
          const choices=page.querySelector('.peerOptions')
          choices.innerHTML='<small>'+(q?.why||'她们各有事情要做。下次有空再聊吧。')+'</small><button data-action="close">好</button>'
        }else{
          for(const b of page.querySelectorAll('[data-open-friend]'))
            if(!q.options.some(v=>v.key===b.dataset.openFriend))b.remove()
        }
      }
      return true
    }
    return {click,refresh}
  }
  root.BayTogether={hint,papers,mount}
})(globalThis)
