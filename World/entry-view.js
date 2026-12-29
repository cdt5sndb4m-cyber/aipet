// 从相册、家门和门铃进入同一间玄关。读图和看背面均不移动玩家。
(function(root){
  'use strict'
  const E=BayWorld,P=E.presence,C=E.city,D=E.doorstep,site=C.doors[P.home].site
  const q=(s,key)=>s.player.wall?.[key]
  const rev=s=>q(s,'rev')||0
  const name=(s,id)=>s.roster[id].name
  const data=(s,step)=>'data-hall="'+step+'" data-hall-rev="'+rev(s)+'"'
  const svg=(body,w=24,h=w)=>'<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>'
  const frame=svg('<path d="M6 6l5-4q1-1 2 0l5 4M2 7h20v14H2zM3 18l6-6 5 5 3-3 5 5"/><circle cx="16" cy="11" r="1.4"/>')
  const sound=svg('<path d="M10 5a2 2 0 0 1 4 0M4 17q2-2 2-6a6 6 0 1 1 12 0q0 4 2 6zM10 20q2 3 4 0M5 4Q2 6 2 10m17-6q3 2 3 6"/>')
  const tag=(text,attrs,primary=false)=>'<button type="button" '+attrs+(primary?' class="primary"':'')+'>'+text+'</button>'
  const next=(s,step,label,extra='')=>tag(label,data(s,step)+extra,true)
  const near=(s,v)=>v.phase==='walking'?E.clock(v.at)+' 到家门口':v.phase==='ring'?'等你开门 · '+E.clock(v.until)+' 前':
    v.pen?'正在写字 · '+E.clock(v.pen.until)+' 写完':'在你家 · '+E.clock(v.until)+' 回去'
  function link(s,always=false){
    if(!always&&!s.player.photos?.length)return ''
    const v=q(s,'visit'),pic=D.hung(s),last=q(s,'last')
    const hint=v?name(s,v.id)+' · '+near(s,v):last&&last.outcome==='miss'&&s.now-last.at<1440?
      name(s,last.id)+'来过，没等到开门':pic?'和'+name(s,pic.id)+'在'+C.sites[pic.site].title+'拍的合照':
      s.player.photos?.length?'挑一张合照，请朋友来坐坐':'认识街坊，带一张合照回来'
    return '<button type="button" class="story-link hallLink" data-hall="view"><span>2102 · 我家的玄关<small>'+hint+'</small></span>'+(v?sound:frame)+'</button>'
  }
  function bell(s){
    const v=q(s,'visit')
    if(!v)return ''
    const title=name(s,v.id)+(v.phase==='walking'?'在路上':v.phase==='ring'?'按门铃':'在家里')
    return '<button class="hallBell" data-hall="view" data-phase="'+v.phase+'" aria-label="'+title+'，看看玄关">'+sound+'<span>'+title+'</span></button>'
  }
  function album(s,pic){
    const here=D.home(s),chosen=pic===D.hung(s),writing=q(s,'visit')?.pen
    const label=chosen?'已挂在 2102 · 去看看':'看看玄关'
    const pin=!chosen&&here&&!writing?next(s,'pin','挂到我家',' data-peer="'+pic.id+'" data-photo="'+pic.time+'"'):''
    return '<div class="hallPin">'+(pic.back?note(s,pic):'')+
      '<div>'+frame+'<span>'+(chosen?'进门第一眼就是这张':here?(writing?'等写完再换照片':'2102 · 玄关相框'):'回家可以把这张挂起来')+'</span>'+
      tag(label,'data-hall="view"')+pin+'</div></div>'
  }
  function note(s,pic){
    const by=name(s,pic.back.by)
    return '<details class="hallNote"><summary>翻看背面 · '+by+'的留言</summary>'+
      '<div class="hallSigned">'+BayHallActing.souvenir(pic)+'<blockquote>'+pic.back.text+
      '<cite>'+by+'　'+E.clock(pic.back.at)+'</cite></blockquote></div></details>'
  }
  // The green door covers the corridor even before image decode. Each prop
  // is cropped from the same transparent sheet without resampling the file.
  function prop(cls,box){
    return '<svg class="'+cls+'" viewBox="'+box+'" preserveAspectRatio="none" aria-hidden="true"><image href="scene-foyer.png" width="1536" height="1024"/></svg>'
  }
  const door=prop('greenDoor','77 24 531 981')
  const bellArt=prop('ribbonBell','759 26 192 470')
  const plaque=prop('doorPlate','1086 188 414 152')
  const bouquet=prop('doorFlower','1153 492 328 465')
  const empty=frame+'<span>留一张我们的合照</span>'
  const elapsed=(s,t,ms=0)=>Math.max(0,(s.now-t)*60000+Date.now()%60000-ms)
  // Enter with four full steps, then plant the trailing foot. On leaving,
  // let the first half-step land before she turns towards the corridor.
  const wayIn={line:[[0,0],[0,1],[-1,2],[-1,3]],length:[0,1.04,2.22,3.46],seconds:3.46,halfStep:'stop'}
  const wayOut={line:[[0,0],[0,1],[1,2],[2,2],[3,1],[3,0]],length:[0,.85,1.12,1.38,2.06,3.75],seconds:3.75,halfStep:'start'}
  const arrival=person=>BayMotion.draw(person,{mode:'walk',left:true,heading:-1,course:wayIn},true)
  function penTime(s,v){
    const pen=v?.pen
    if(!pen)return null
    const began=(pen.since-v.opened)*60000+pen.ms-v.ms
    const wait=Math.max(0,3380-Math.max(0,began))
    return {age:elapsed(s,pen.since,pen.ms)-wait,span:(pen.until-pen.since)*60000-pen.ms-wait}
  }
  function guest(s,v,pic,age,writing){
    if(v?.phase!=='inside')return ''
    const id=v.id,profile=s.roster[id],person=BayFitting.person(s,id)||BayIdentity.local(profile)
    const custom=profile.picture?'<img src="'+profile.picture+'" alt="">':''
    const showing=pic?.id===id
    const pen=v.pen
    const returned=showing&&pic.back?.at>=v.opened&&pic.back.at>=v.seenAt
    const mode=pen?'sign':returned?'sail':showing?'see':'visit'
    const look=showing?v.line:'谢谢你请我来坐坐。'
    const walking=age<3800&&person
    const since=showing?elapsed(s,v.seenAt,v.seenMs):age
    // A change of frame can attract her attention again, without making
    // her walk through the door or re-read a line on every page refresh.
    const phase=returned?elapsed(s,pic.back.at):Math.max(0,Math.min(age-3380,since))
    const stand=person?BayMotion.draw(person,{mode:'talk',indoors:true,
      hall:{mode,age:writing?Math.max(0,writing.age):phase,delay:pen?0:Math.max(0,3380-age),topic:pen?.topic,
        seconds:writing?writing.span/1000:0,sky:pic?.sky,date:pic?.date,look}},true):custom
    const steps=walking?arrival(person):''
    return '<div class="hallGuest hallActor peerFigure" data-guest="'+id+'" data-gesture="'+mode+'">'+
      '<i></i>'+(steps?'<div class="doorSteps">'+steps+'</div>':'')+'<div class="doorPause">'+stand+'</div></div>'
  }
  // Manual and scheduled departures use the same real timestamp. A quick
  // goodbye can follow a half-finished entrance without rewinding the feet.
  function departure(s,last){
    if(!last?.entrance||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
    const t=elapsed(s,last.at,last.ms)
    const entry=Math.max(0,(last.at-last.entrance.at)*60000+last.ms-last.entrance.ms)
    const age=t-Math.max(0,3380-entry)
    if(age>10000)return
    const {id}=last,profile=s.roster[id]
    const person=BayFitting.person(s,id,last.outfit)||BayIdentity.local(profile)
    const custom=profile.picture?'<img src="'+profile.picture+'" alt="">':''
    const arriving=age<0&&person
    const hall={mode:'bye',age:Math.max(0,age),look:D.farewell(last.outcome)}
    const wave=person?BayMotion.draw(person,{mode:'talk',indoors:true,hall},true):custom
    const steps=person?BayMotion.draw(person,{mode:'walk',left:false,heading:0,course:wayOut},true):custom
    return {age,door:t+entry,html:'<div class="hallExit hallActor peerFigure" aria-hidden="true"><i></i>'+
      (arriving?'<div class="doorSteps">'+arrival(person)+'</div>':'')+
      '<div class="doorPause"><div class="hallWave">'+wave+'</div></div>'+
      '<div class="hallAway">'+steps+'</div></div>'}
  }
  function scene(s,v,pic){
    const rain=E.weather(s)==='雨',night=s.now%1440>=1120||s.now%1440<360
    const exit=(!v||v.phase==='walking')&&departure(s,q(s,'last'))
    const age=v?.phase==='inside'?elapsed(s,v.opened,v.ms):exit?.door||0
    const out=exit?' data-exit="" style="--leave-age:'+(-exit.age)+'ms;':' style="'
    const ring=v?.phase==='ring'&&D.home(s)
    const pen=penTime(s,v)
    const pace=pen?';--ink-age:'+(-pen.age)+'ms;--pen-span:'+pen.span+'ms':''
    const print=pic?BayAlbum.print(s,pic).html:empty
    const visual=pen?'<span class="hallAwait" aria-hidden="true"></span>':print
    const p=pic?s.player.photos.length-1-s.player.photos.indexOf(pic):0
    const plate='<div class="hallDoor">'+door+plaque+'<b>2102</b>'+bellArt+'</div>'
    const glow=ring?'<button class="knockHere" type="button" '+data(s,'open')+' aria-label="开门请'+name(s,v.id)+'进来"></button>':''
    return '<div class="hallScene" data-sky="'+(night?'night':rain?'rain':'day')+'" data-phase="'+(v?.phase||'quiet')+
      '"'+out+'--door-age:-'+age+'ms'+pace+'">'+
      '<div class="hallLight"></div>'+
      '<button type="button" data-photos="" data-page-index="'+p+'" class="hallFrame'+(pic?'':' blank')+
      '" aria-label="'+(pic?'在相册里看这张合照':'打开双人相册')+'">'+visual+'</button>'+
      (pen?BayHallActing.lift(print):'')+(pic?.back?bouquet:'')+(exit?.html||guest(s,v,pic,age,pen))+plate+glow+'</div>'
  }
  function panel(s,v,pic){
    const who=v?name(s,v.id):pic?name(s,pic.id):'',p=s.player
    const here=D.home(s),travel=!here&&!p.busy&&!p.trip?P.plan(s,site):null
    const route=here?'':travel?.minutes?next(s,'return','步行回家 · '+travel.minutes+' 分钟'):
      '<small>'+P.describe(s)+'</small>'
    const bye=tag('送到门口',data(s,'bye'))
    const last=q(s,'last')
    let title='',words='',timer='',actions='',extra=''
    if(v?.phase==='walking'){
      const where=P.locate(s,v.id).point
      title=who+'在路上'
      words='「我快到的时候按铃，你听着点。」'
      timer=(where.street||'电梯间')+' · '+E.clock(v.at)+' 到，等到 '+E.clock(v.until)
      actions=route+tag('去地图看行程','data-hall="follow"')
    }else if(v?.phase==='ring'){
      title='叮铃，'+who+'到了'
      words='「我在门外。现在方便吗？」'
      timer=E.clock(v.until)+' 前开门 · 还等 '+(v.until-s.now)+' 分钟'
      actions=(here?next(s,'open','请进'):route)+tag('今天先改约',data(s,'later'))
    }else if(v){
      const shown=v.id===pic?.id
      title=v.pen?who+'正在写留言':shown&&pic.back?.at>=v.opened?who+'把照片挂回来了':shown?who+'认出合照了':who+'来做客'
      words=v.pen?'「借支笔，我在这儿留句话。」':shown?'「'+v.line+'」':'「谢谢招待，你家里真暖和。」'
      timer=(v.pen?E.clock(v.pen.until)+' 写完 · ':'')+E.clock(v.until)+' 出门回家'
      if(D.canWrite(s)){
        extra='<small>请'+who+'在背面写点什么？一张照片只能留一笔。</small>'
        actions=next(s,'inscribe','那天的天气',' data-topic="weather"')+tag('那身衣服',data(s,'inscribe')+' data-topic="outfit"')+bye
      }else if(!v.pen){
        if(!shown)extra='<small>可以换一张你们俩的合照。</small>'
        else if(!pic.back)extra='<small>快到回家的时间了，下次再写吧。</small>'
        actions=bye
      }
    }else if(pic&&last?.id===pic.id&&last.back>s.now&&last.entrance){
      title=who+'在回家的路上'
      words='「'+D.farewell(last.outcome)+'」'
      timer='预计 '+E.clock(last.back)+' 到家'
      actions=route+tag('去地图看行程','data-hall="follow"')
    }else if(pic){
      const offer=D.plan(s)
      title='请'+who+'来坐坐'
      words=offer.why||'邀请发出去，'+who+'就会往这儿走。听到门铃，记得开门。'
      timer=offer.why?'':E.clock(offer.at)+' 到 · 等门 5 分钟 · 做客 6 分钟'
      actions=offer.why?route:next(s,'invite','请'+who+'来我家')
    }else{
      title=p.photos?.length?'给相框挑一张照片':'等第一张合照'
      words=p.photos?.length?'在相册里选一张你喜欢的合照，挂好后就能请照片里的朋友来家里了。':
        '当面认识一位街坊，趁两个人都有空时拍一张。下次回家把它挂起来吧。'
      actions=route+(p.photos?.length&&here?tag('从相册里挑','data-photos=""',true):'')
    }
    const trace=!v&&last&&s.now-last.at<1440?
      '<small class="hallTrace">'+E.clock(last.at)+'　'+name(s,last.id)+({miss:'来过，没等到开门。',later:'和你说好改天再来。',saw:'看完合照回去了。',bye:'来坐了一会儿。'})[last.outcome]+'</small>':''
    const choices=pic?tag(here?'换一张':'相册','data-photos=""')+(here?tag('收回相册',data(s,'clear')):''):''
    const foot=pic?'<footer><div><b>'+C.sites[pic.site].title+' · '+name(s,pic.id)+'</b><small>'+pic.date+'　'+pic.sky+'</small></div>'+
      (!v?.pen?'<div class="hallTools">'+choices+'</div>':'')+'</footer>':''
    return '<section class="hallPanel"><div class="hallTalk" aria-live="polite"><h3 tabindex="-1">'+title+'</h3><p>'+words+'</p>'+
      (timer?'<small class="hallTime">'+timer+'</small>':'')+'</div>'+extra+
      (actions?'<div class="hallActions">'+actions+'</div>':'')+
      (pic?.back?note(s,pic):'')+trace+foot+'</section>'
  }
  function view(s,near=false){
    const v=q(s,'visit'),pic=D.hung(s)
    const inside=v?.phase==='inside'
    const lens=inside?'<button type="button" class="hallLens" data-hall="lens" aria-pressed="'+near+'">'+(near?'看全身':'看近景')+'</button>':''
    return '<article class="doorPage"><div class="hallViewport" data-close="'+(inside&&near)+'">'+
      scene(s,v,pic)+lens+'</div>'+panel(s,v,pic)+'</article>'
  }
  function mount({state,modal,act,render,choose}){
    const dialog=document.getElementById('dialog')
    const page=()=>dialog.open&&dialog.querySelector('.doorPage')
    function show(refresh=false){
      const prior=page()
      const y=prior?dialog.scrollTop:0,focus=prior&&prior.contains(document.activeElement)?document.activeElement.dataset:null
      const noteOpen=refresh&&prior?prior.querySelector('details')?.open:null
      const near=!!(prior&&prior.querySelector('.hallViewport[data-close=true]'))
      modal('2102 · 我家的玄关',view(state(),near))
      const next=page()
      if(noteOpen!=null&&next.querySelector('details'))next.querySelector('details').open=noteOpen
      const list=next.querySelectorAll('button')
      const restore=focus&&Array.from(list).find(b=>b.dataset.hall===focus.hall&&b.dataset.topic===focus.topic&&b.dataset.photos===focus.photos)
      if(restore)restore.focus({preventScroll:true})
      else if(!refresh||focus){
        const target=next.querySelector('.primary')||next.querySelector('.hallPanel button,summary')||next.querySelector('h3')
        target.focus({preventScroll:true})
      }
      dialog.scrollTop=y
    }
    function click(el){
      const d=el.dataset
      if(!d.hall)return false
      if(d.hall==='lens'){
        const view=el.closest('.hallViewport'),near=view.dataset.close!=='true'
        view.dataset.close=String(near)
        el.setAttribute('aria-pressed',String(near))
        el.textContent=near?'看全身':'看近景'
        return true
      }
      if(d.hall==='follow'){
        const s=state(),v=q(s,'visit')||q(s,'last')
        if(v){choose(v.id);return true}
      }else if(d.hall==='return'){
        if(d.hallRev!==String(rev(state()))){show();return true}
        act('depart',{site},'player')
        render()
      }else if(d.hall!=='view'){
        try{
          act('door',{step:d.hall,rev:Number(d.hallRev),peer:d.peer,photo:Number(d.photo),topic:d.topic},'player')
        }catch(err){
          show()
          throw err
        }
        render()
      }
      show()
      return true
    }
    function refresh(){
      if(!page())return false
      show(true)
      return true
    }
    return {click,refresh}
  }
  root.BayEntry={mount,view,bell,link,album}
})(globalThis)
