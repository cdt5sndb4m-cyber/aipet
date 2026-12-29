// Draw, lend and project are distinct surfaces. Reopening a page is a
// query. The only writes are the same finite commands used by replay.
(function(root){
  'use strict'
  const E=BayWorld,F=E.film,A=BayProjection
  const free=s=>!s.player.trip&&!s.player.busy
  const rOf=s=>s.player.shortFilm
  const atPier=s=>s.player.site===F.pier&&free(s)
  const atDesk=s=>F.atShop(s)&&F.clerk(s)
  const date=(s,t)=>E.real.label({timeline:s.timeline,now:t})
  const ready=r=>r.asked!=null&&F.heard(r)
  const clips=s=>rOf(s)?.done!=null||s.actors[F.director]?.album?.some(piece=>piece.title===F.title)
  const thumbnail='<img alt="" src="scene-sketch.png">'
  const entry=(action,title,hint)=>'<button class="filmEntry" '+action+'>'+thumbnail+
    '<span><b>'+title+'</b><small>'+hint+'</small></span><i>›</i></button>'
  const site=(ref,text)=>'<button data-site="'+ref+'">'+text+'　›</button>'
  const writing=s=>s.player.busy?.kind==='sketch'&&s.player.busy.mark!==undefined
  function link(s,who){
    const r=rOf(s)
    if(who&&who!==F.director)return ''
    if(!who&&writing(s))return entry('data-film-page="draw"','正在画《渡轮靠岸》',
      E.clock(s.player.busy.until)+' 收笔 · '+F.marks[s.player.busy.mark])
    if(!r)return ''
    if(r.asked!=null&&!F.heard(r))return !who?entry('data-site="'+F.shop+'"',
      '书屋给你留了口信','带上手账，营业时找店员 · 10:00–20:00'):''
    if(F.heard(r)&&!r.choice)return entry('data-film-page="edit"','小豆想借你的画',
      (r.done==null?'她刚剪好一版':'成片已交，还能办一场特别放映')+' · 看片尾')
    if(F.canShow(s))return entry('data-film-page="page"','小豆就在旁边','可以翻开《渡轮靠岸》给她看')
    if(F.screening(r))return entry('data-film-page="edit"','《码头的一天》','小豆和'+r.credit+' · 三秒片尾')
    if(who&&(!r.seen||!F.heard(r)))return ''
    const caption=F.agreed(r)?'等小豆剪完 · 可以收回放映许可':r.sample?'书屋留样中 · 可以撤下':
      r.choice?'原稿保留在手账里':'翻开看看，或当面给朋友看'
    return entry('data-film-page="page"','《渡轮靠岸》 · '+F.marks[r.mark],caption)
  }
  function book(s){
    const page=F.drawing(s)
    if(writing(s)||rOf(s))return link(s)
    if(!s.tailoring)return ''
    return entry('data-site="'+F.pier+'"','《渡轮靠岸》 · 给船添一笔',page?
      '带着旧稿回码头装裱 · 保留原画':'风向鱼、燕尾旗，或是一串彩旗')
  }
  function feature(s){
    const r=rOf(s),full=F.screening(r)&&r.choice==='keep'
    return {
      sample:r?.sample?r.mark:null,mark:full?r.mark:'plain',
      cut:!clips(s)?null:!F.screening(r)?'original':full?'wide':'tight',
      light:F.screening(r)?A.light(s):'day'
    }
  }
  function window(s){
    if(!F.atShop(s)||!clips(s))return ''
    const r=rOf(s),shared=F.screening(r),{cut}=feature(s)
    if(!atDesk(s))return '<button class="streetScreen" data-film-page="window" aria-label="站在橱窗前，看《码头的一天》最后三秒"><span>看最后三秒　▶</span></button>'
    const night=s.now%1440<420||s.now%1440>=1140
    return '<button class="shopScreen" data-film-page="window" data-night="'+night+'">'+
      '<span class="glassIntro"><b>潮汐书屋</b><small>橱窗放映</small></span>'+
      A.still(s,cut,shared?r.credit:null)+'<span class="glassEnd">《码头的一天》<small>看最后三秒　▶</small></span></button>'
  }
  function nearby(s,ref){
    if(!s.tailoring)return ''
    const r=rOf(s),paper=F.drawing(s)
    const here=s.player.site===ref
    if(!here)return ''
    if(!r)return ref===F.pier&&paper&&free(s)?entry('data-film-page="draw"',
      '把《渡轮靠岸》装裱成新页','原稿和最初看到它的人不会改动'):''
    if(F.canShow(s))return entry('data-film-step="show"','小豆也在这里','翻给她看《渡轮靠岸》')
    if(ref===F.pier||!free(s)&&ref===F.shop)return link(s)
    if(ref!==F.shop)return ''
    if(r.relay&&!F.heard(r)&&atDesk(s))return entry('data-film-step="collect"',
      '有人给你留了样片','找'+F.clerk(s).name+'取捎话')
    if(F.published(s)||ready(r))return entry('data-film-page="page"',
      '样册 · 《渡轮靠岸》',r.sample?'查看留样和放映许可':!ready(r)&&atDesk(s)?
        '已付稿费，可以另留一页样稿':'查看原稿')
    return ''
  }
  const step=(action,label,accent=false,other='')=>'<button data-film-step="'+action+'"'+
    (accent?' class="primary"':'')+other+'>'+label+'</button>'
  const note=(title,body)=>'<div class="editLetter"><b>'+title+'</b><span>'+body+'</span></div>'
  function draw(s,selected){
    const busy=writing(s)?s.player.busy:null,old=F.drawing(s)
    if(!busy&&rOf(s))return page(s)
    if(!busy&&!atPier(s))return site(F.pier,'走到渡轮码头再动笔')
    const mark=busy?.mark||selected
    const picture='<div class="pierPaper" role="img" aria-label="《渡轮靠岸》 · '+F.marks[mark]+'">'+A.print(s,mark)+'</div>'
    if(busy){
      const percent=(s.now-busy.since)/(busy.until-busy.since)
      return '<div class="drawingNow" style="--sheet:'+Math.round(percent*100)+'%">'+picture+'</div>'+
        '<b>铅笔落在纸上 · '+F.marks[mark]+'</b><small>'+E.clock(busy.until)+' 收笔。现在合上手账，离线也能画完。</small>'
    }
    const choices=Object.entries(F.marks).map(([key,label])=>'<button data-film-ink="'+key+
      '" aria-pressed="'+(mark===key)+'">'+label+'</button>').join('')
    return '<small>'+(old?'给旧画另装一页，不改变原稿和当时的目击记录。':'潮汐路 · 渡轮码头　/　桅杆上想留什么？')+'</small>'+picture+
      '<div class="pierMarks" role="group" aria-label="桅杆上的记号">'+choices+'</div>'+
      '<button class="primary" data-film-start="'+mark+'">'+(old?'装裱这张副本':'开始速写 · '+E.sketches.minutes(s)+' 分钟')+'</button>'+
      '<small>这一笔选定后会留在手账里。公开留样和放映都要另行同意。</small>'
  }
  function sample(s){
    const r=rOf(s)
    if(r.sample)return note('潮汐书屋 · 样册',date(s,r.sample.at)+'　落款 '+r.sample.credit+
      '。只展示这一页，任何人看到它都不能直接拿去放映。')+
      (free(s)?step('takeBack','撤下书屋样稿'):'')
    if(r.asked!=null)return ''
    if(!F.published(s))return site(F.shop,'攒三张交稿 · 留样另选')
    if(!atDesk(s))return site(F.shop,'到潮汐书屋留样 · 10:00–20:00')
    return note('要给书屋留一份样稿吗？','只公开《渡轮靠岸》和你的署名「'+s.player.name+'」。可能会有人托店员捎话。')+
      step('display','把这一页放进样册')+'<small>不放进样册也能保留稿费，原画仍在手账里。</small>'
  }
  function page(s){
    const r=rOf(s),paper=F.drawing(s)
    if(!r)return book(s)
    const sharing=ready(r)?'<button data-film-page="edit" class="primary">'+
      (!r.choice?'查看小豆的借画请求':F.agreed(r)?'查看片尾与放映许可':'回看这次答复')+'</button>':
      r.relay?(atDesk(s)?step('collect','取走书屋捎话',true):site(F.shop,'营业时到书屋取捎话')):''
    return '<div class="sheetTop"><b>渡轮靠岸</b><small>'+date(s,paper.finished)+' · '+paper.sky+'</small></div>'+
      '<div class="pierPaper">'+A.print(s,r.mark)+'</div>'+
      '<small>'+(r.mounted!=null?date(s,r.mounted)+' 装裱副本 · ':'')+F.marks[r.mark]+'　'+paper.detail+'</small>'+
      (F.canShow(s)?step('show','把这一页翻给小豆看',true):'')+sharing+sample(s)+
      '<button data-action="sketchbook">回到街景手账</button>'
  }
  function request(r){
    const saw={
      pier:'那天你在码头收笔的时候，我还在旁边。',
      show:'上回你翻给我看的那艘渡轮，我回去又想了好久。',
      sample:'我在潮汐书屋翻到一张画。画上那艘船，正好和我的机位对得上。'
    }
    return saw[r.seen.how]+'船走了，片尾还剩三秒海浪声。能借《渡轮靠岸》放在那儿吗？'
  }
  function opening(s,r){
    return '<div class="reelAsk">'+BayFolk.illustration(F.director,true)+
      '<span><small>'+date(s,r.asked)+'　小豆'+(r.relay?' · 书屋转交':'')+'</small>'+
      '<span>'+request(r)+'</span></span></div>'
  }
  const row=(key,active,label)=>'<button data-film-cut="'+key+'" aria-pressed="'+(active===key)+'">'+label+'</button>'
  function edit(s,cut){
    const r=rOf(s)
    if(!r||!ready(r))return page(s)
    const finished=r.done!=null
    const edition=' data-edition="'+r.asked+'"'
    const back='<button class="paperBack" data-film-page="page">翻看我的原稿</button>'
    if(!r.choice){
      const wide=r.mark!=='plain'&&cut==='wide',view=wide?'wide':'tight'
      const compare=r.mark==='plain'?'':'<div class="printCuts" role="group" aria-label="片尾构图">'+
        row('tight',view,'小豆的近景')+row('wide',view,'留下'+F.marks[r.mark])+'</div>'
      const text=wide?'小豆把名字挪到了画面下边，整根桅杆都留了下来。':
        r.mark==='plain'?'这一版保留船舷和甲板。':'这一版只留下船身，桅杆上的'+F.marks[r.mark]+'会被裁掉。'
      const name=s.player.name
      const accept=step(wide?'keep':'allow','同意署名放映这一版',true,edition)
      return opening(s,r)+A.player(s,view)+compare+'<small>'+text+'</small>'+
        note(finished?'特别放映 · 原片已经交了':'片尾样片 · 尚未公开',
          '只在潮汐书屋橱窗使用这一版，署名「'+name+'」。以后可以收回。'+
          (finished?'原版会保留。':'没答复时，小豆照常交自己的版本。'))+
        (free(s)?'<div class="cutDecision">'+accept+step('decline','这次先不借',false,edition)+'</div>':
          '<small>等手上的事忙完再答复吧。</small>')+back
    }
    if(!F.agreed(r)){
      const removed=r.removed!=null
      return note(removed?'已收回放映许可':'这一次没借画',
        (removed?'小豆撤下了你的画。':'小豆收到了答复。')+'片尾留给了海浪。')+
        (finished?A.player(s,'original'):'<small>等她完成《码头的一天》，可以再回来看片尾。</small>')+back
    }
    const deliberate=r.choice==='keep'
    const text=deliberate?'我把名字往下挪了一点。你看，'+F.marks[r.mark]+'还在！':
      '水里那道白光和船舷正好接在一起，我就停在这里了。'
    return '<div class="sheetTop"><b>码头的一天</b><small>'+date(s,r.done??r.replied)+' · '+(finished?'成片':'样片')+'</small></div>'+
      A.player(s,deliberate?'wide':'tight',r.credit)+note('小豆',text)+
      '<small>署名「'+r.credit+'」 · '+(finished?'只在潮汐书屋橱窗放映，夜间也能看。':'小豆还在剪。交片后会在潮汐书屋橱窗放映。')+'</small>'+
      (finished?site(F.shop,'去橱窗看看'):'')+back+
      (free(s)?step('withdraw','收回这一版放映许可',false,edition):'')
  }
  function view(s){
    if(!F.atShop(s)||!clips(s))return site(F.shop,'到书屋橱窗前观看')
    const r=rOf(s),lent=F.screening(r)
    const pic=A.player(s,lent?(r.choice==='keep'?'wide':'tight'):'original',lent?r.credit:null)
    return '<div class="sheetTop"><b>码头的一天</b><small>潮汐书屋 · 今晚也放映</small></div>'+pic+
      (lent?'<small>'+date(s,r.done)+'　小豆交片 · 速写《渡轮靠岸》</small>':'')+
      site(F.shop,'回到橱窗前')
  }
  function controller({state,modal,act,notice,afterTravel}){
    const box=()=>document.getElementById('dialog')
    const find=q=>box().querySelector(q)
    function open(section='page',mark='plain',cut='tight',preserve=false){
      const s=state(),r=rOf(s),prior=box().scrollTop,focused=document.activeElement
      if(!Object.hasOwn(F.marks,mark))mark='plain'
      if(!['wide','tight'].includes(cut))cut='tight'
      if(section==='draw'&&r)section='page'
      const name={edit:'借我三秒',draw:'渡轮靠岸',page:'街景手账',window:'书屋橱窗'}[section]
      const content=section==='draw'?draw(s,mark):section==='edit'?edit(s,cut):section==='window'?view(s):page(s)
      A.end()
      modal(name,'<div class="filmRoom" data-section="'+section+'" data-mark="'+mark+'" data-shoot="'+cut+'"'+(r?.done!=null?' data-cut-ready':'')+(free(s)?' data-free':'')+'>'+content+'</div>')
      if(preserve){
        const key=['filmInk','filmCut','reelPlay','filmStep'].find(k=>focused?.dataset[k])
        if(key)[...find('.filmRoom').querySelectorAll('button')].find(b=>b.dataset[key]===focused.dataset[key])?.focus({preventScroll:true})
      }
      box().scrollTop=preserve?prior:0
      const frame=find('.reelFrame')
      if(frame)A.play(frame)
    }
    function refresh(){
      const room=find('.filmRoom')
      if(!room)return false
      const {section,mark,shoot}=room.dataset
      const s=state(),r=rOf(s)
      // Keep playback, keyboard focus and the selected composition intact
      // when the clock rolls over in the middle of three seconds.
      const unchanged=section==='edit'&&r&&(r.done!=null)===room.hasAttribute('data-cut-ready')&&
        (free(s)===room.hasAttribute('data-free'))
      if(!unchanged&&section!=='window')open(section,mark,shoot,true)
      return true
    }
    function click(d){
      const s=state()
      if(d.filmPage)open(d.filmPage)
      else if(d.filmInk)open('draw',d.filmInk,'tight',true)
      else if(d.filmCut)open('edit','plain',d.filmCut,true)
      else if(d.reelPlay)A.play(find('.reelFrame'),d.reelPlay==='sound')
      else if(d.filmStart){
        const line=F.drawing(s)?act('film',{step:'mount',mark:d.filmStart}):
          act('sketch',{site:F.pier,mark:d.filmStart})
        afterTravel()
        open(writing(s)?'draw':'page')
        notice(line)
      }else if(d.filmStep){
        const line=act('film',{step:d.filmStep,edition:Number(d.edition)})
        afterTravel()
        const go=['collect','allow','keep','decline','withdraw'].includes(d.filmStep)
        open(go?'edit':'page')
        notice(line)
      }else if(d.sketch===F.pier&&s.tailoring)open('draw')
      else return false
      return true
    }
    return {click,refresh}
  }
  root.BayFilm={controller,link,book,nearby,window,feature}
})(globalThis)
