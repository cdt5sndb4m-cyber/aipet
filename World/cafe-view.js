// One counter under the same clock as the room. No private time slider.
// The baker and the pastry artist appear only for their actual shifts.
(function(root){
  'use strict'
  const E=BayWorld,P=E.presence,B=E.bread,A=BayBakery
  const hands=[B.baker,B.artist,'gemini']
  const loc=s=>s.player.room===B.room&&!s.player.trip
  const staff=s=>hands.filter(id=>B.atBench(s,id))
  const title={ask:'第一口，想从哪儿掰？',next:'等下一盘面团',mix:'揉面',braid:'编辫子',proof:'醒发',
    oven:'烘烤',plate:'装盘',ready:'口感卡留在店里',drawing:'添一幅小画',signed:'两人的口感卡',kept:'已收进街景手账'}
  const nickname=(s,id)=>P.known(s,id)?s.roster[id].name:BayCatalog.star(s.roster[id])?.motif||'试烤面包的姑娘'
  const dayTime=(s,t)=>E.day(s.now)===E.day(t)?E.clock(t):E.stamp(t)
  function rota(s,duo){
    const cooks=duo?hands.slice(0,2):[B.baker]
    const start=Math.max(...cooks.map(k=>s.roster[k].start))
    const end=Math.min(...cooks.map(k=>s.roster[k].end))
    for(let d=E.day(s.now);d<=E.day(s.now)+7;d++){
      const t=d*1440+start
      if(t<=s.now||cooks.some(id=>E.week.isOff(s,id,d)))continue
      return dayTime(s,t)+'–'+E.clock(end)
    }
    return ''
  }
  const svg=(bounds,art)=>'<svg aria-hidden="true" viewBox="'+bounds+'">'+art+'</svg>'
  const piece=taste=>svg('-3 -2 106 104',A.part(taste,0,0,100,100))
  function headline(s,v){
    const r=s.player.breadCard
    if(!r)return title.ask
    const b=r.batch
    if(v.stage==='ready'&&v.shelf)return '柜台上还有你喜欢的'+B.name[r.taste]
    if(r.drawing)return title.drawing+' · '+E.clock(r.drawing.end)+' 画完'
    if(b&&!r.number)return title[v.stage]+' · '+E.clock(b.until)+' 出炉'
    return title[v.stage]
  }
  // Keep a single unobtrusive way back to an unfinished suggestion.
  // A filed card lives in the sketchbook and the two artists' profiles.
  function link(s,from,id){
    if(from==='person'&&![B.baker,B.artist].includes(id))return ''
    const r=s.player.breadCard,v=B.view(s)
    const counter=from==='room'&&loc(s)&&E.open('cafe',s.now)&&s.arrivals
    if(!v&&!counter||from==='book'&&r?.taken==null||from==='home'&&r?.taken!=null||
      id===B.artist&&!r?.ink&&!r?.drawing)return ''
    const only=counter&&(!v||v.stage==='kept')
    const top=only?'云端咖啡 · 点心台':from==='book'?'夹页 · 第一口':'第一口 · '+(r?B.name[r.taste]:'棠梨的面包手册')
    const bottom=only?(staff(s).map(k=>nickname(s,k)).join('、')||'看看台上留下了什么'):headline(s,v)
    const icon=r?.ink&&!only?svg('28 75 43 23',A.illustration(r.ink.model,r.taste)):
      r&&!only?piece(r.taste):svg('0 0 100 74',A.part('loaf',1,13,98,49))
    return '<button class="breadLink" data-bakery="open" data-lens="'+(id||'')+'">'+icon+
      '<span><b>'+top+'</b><small>'+bottom+'</small></span><i aria-hidden="true">›</i></button>'
  }
  let sequence=0
  function wall(s){
    const t=s.now%1440,phase=E.real.daylight(t),night=phase==='night',low=phase!=='day',rain=E.weather(s)==='雨'
    const glass='patisserie-'+(++sequence)
    const hour=width=>'<path d="M0 9V-'+(width===9?44:60)+'" stroke="#3e2922" stroke-width="'+width+'" stroke-linecap="round" transform="rotate('+
      (width===9?t*.5:t*6)+')"/>'
    const sky=night?'#091838ea':rain?'#13456463':phase==='dawn'?'#9c759c37':low?'#ff743635':'none'
    const ms=E.real.subminute(s)
    const drops=rain?Array.from({length:58},(_,j)=>'<path d="M'+(j*47%404)+' '+(j*157%713-135)+'l-9 '+(19+10*(j%3))+
      '" stroke="#ecf9ff9c" stroke-width="'+(2+j%2)+'" stroke-linecap="round" style="--rain:-'+
      ((j*673+ms)%1500)+'ms"/>').join(''):''
    const town=night?Array.from({length:18},(_,j)=>'<circle cx="'+(j*51%365)+'" cy="'+(511+j*47%57)+
      '" r="'+(j%3+2)+'" fill="#ffdd8b"/>').join(''):''
    const pane='<defs><clipPath id="'+glass+'"><path d="M0 0H100Q356 7 356 211V571L0 584Z"/></clipPath>'+
      '<radialGradient id="'+glass+'-lamp"><stop stop-color="#ffe2a4" stop-opacity=".75"/>'+
      '<stop offset="1" stop-color="#ffbf5e" stop-opacity="0"/></radialGradient></defs>'
    const light=low||rain?'<ellipse cx="397" cy="236" rx="243" ry="215" fill="url(#'+glass+'-lamp)"/>':''
    return '<svg class="cafeWall" aria-hidden="true" viewBox="0 0 1536 1024" data-sky="'+(rain&&!night?'rain':phase)+'">'+
      '<image width="1536" height="1024" href="scene-patisserie.png"/>'+pane+
      '<g clip-path="url(#'+glass+')"><rect width="372" height="589" fill="'+sky+'"/>'+town+
      '<g class="bakeryRain">'+drops+'</g><path d="M155 0L147 580M265 51L259 575M0 264L363 264M0 381L363 381" stroke="#294443af" stroke-width="10"/></g>'+
      light+'<g data-wall-time="'+E.clock(t)+'" transform="translate(1418 106)">'+hour(9)+hour(6)+
      '<circle r="10" fill="#46271a"/><circle r="5" fill="#cc8047"/></g></svg>'
  }
  function scene(s,lens){
    if(!loc(s)||!E.open('cafe',s.now))return ''
    const people=staff(s)
    const r=s.player.breadCard
    const live=r?.drawing?B.artist:r?.batch&&!r.number?B.baker:''
    const id=[lens,live,...people].find(k=>people.includes(k))
    const where=id&&P.locate(s,id)
    const focus=id?nickname(s,id):'点心台'
    const tabs=people.length>1?'<div class="cafeHands">'+people.map(k=>
      '<button data-bakery="counter" data-lens="'+k+'" aria-pressed="'+(id===k)+'">'+nickname(s,k)+'</button>').join('')+'</div>':''
    const greet=id&&!P.known(s,id)&&!s.player.busy&&P.hint(s,id).publicNow?
      '<button class="cafeHello" data-meet="'+id+'">向'+focus+'打招呼</button>':''
    const art=id?'<button type="button" data-zoom-art aria-label="近看'+focus+'的动作">'+
      BayMotion.draw(BayFitting.person(s,id),{...where,id,indoors:true,counter:true,minute:s.now%1440},true)+'</button>':
      svg('0 0 150 100',A.part('pad',55,64,42,29)+A.part('pencil',97,77,31,3))
    return '<section class="cafeCounter" data-who="'+(id||'')+'"><div class="cafeStage">'+wall(s)+
      art+'</div><div class="cafeCaption"><b>'+E.clock(s.now)+'</b><span>'+(id?focus+' · '+where.label:'这会儿没人当班，点心簿还摊着。')+
      '</span></div>'+tabs+greet+'</section>'
  }
  function choices(s,v){
    if(!v.canChoose)return ''
    const r=s.player.breadCard
    const tasteNote=s.actors[B.baker].cafeTaste
    const hint=!r&&tasteNote?.count===2?'棠梨说「'+E.cafeMemory.recommend(s.actors[B.baker])+'」':''
    const possible=['crust','crumb'].map(taste=>{
      const selected=taste===r?.taste
      return '<button data-bakery="choose" data-taste="'+taste+'" data-rev="'+v.rev+'" data-at="'+s.player.room+
        '" aria-pressed="'+selected+'"'+(selected?' disabled':'')+'>'+piece(taste)+
        '<b>'+B.want[taste]+'</b><small>'+(selected?'已经写下了':taste==='crust'?'辫尾搓得细一些':'中间留一点空隙')+'</small></button>'
    }).join('')
    return '<div class="breadAsk"><b>'+(r?'还想改一笔吗？':hint||'棠梨问「吃面包时，你先掰哪儿？」')+'</b>'+
      '<div class="breadChoices">'+possible+'</div><small>编辫子前都能改口。说说你的口味就好，不收钱，也不留餐。</small></div>'
  }
  function paper(s,r){
    const ink=r.ink
    const art=ink?svg('28 75 43 23',A.illustration(ink.model,r.taste)):piece(r.taste)
    const source=ink?'<small>'+E.stamp(ink.at)+'<br>小月 · '+(ink.model==='loaf'?'照着面包画':'照着配方画')+'</small>':''
    return '<div class="breadPaper" data-flavour="'+r.taste+'"><div><small>'+E.stamp(r.told)+'　你说</small>'+
      '<h3>「'+B.want[r.taste]+'」</h3><p>'+(r.number?B.note[r.taste]:'我想试试'+B.method[r.taste]+'。')+
      '</p><small>棠梨'+(r.number?' · '+E.stamp(r.batch.until)+' 出炉':'')+'</small></div>'+
      '<div class="breadDrawing">'+art+source+'</div></div>'
  }
  function shelf(s,v,r){
    if(!r?.number)return ''
    if(r.sale){
      const {buyer,at}=r.sale
      const name=buyer==='player'?'你':E.city.staff.find(n=>n.id===buyer)?.name||
        (s.roster[buyer]&&P.known(s,buyer)?s.roster[buyer].name:'一位客人')
      return '<small>'+dayTime(s,at)+'　'+name+'买了这一份。</small>'
    }
    if(!v.shelf)return '<small>前面还有一份辫子面包，卖完才轮到这份。</small>'
    const offer=E.counter(s,B.shop)
    return '<div class="breadShelf">'+svg('0 0 100 60',A.bread('sandwich',r.taste,6,10,88,45))+
      '<span><b>'+B.name[r.taste]+' · '+offer.price+' 金币</b><small>柜台上只有这份是这个口感，谁来都可以买。</small></span>'+
      (v.here?'<button data-bakery="seat" data-expected="'+E.quote(offer)+'">点这一份</button>':'')+'</div>'
  }
  function progress(s,v,r){
    if(!r)return ''
    if(v.stage==='kept')return '<small class="breadFiled">'+E.stamp(r.taken)+'　夹进街景手账。'+
      (!r.ink?'这张卡保留着棠梨一个人的字。':'')+'</small>'
    if(v.stage==='next'){
      const t=rota(s,false)
      return '<small>等棠梨值班，店里还有谷蔬和空货位时，她会再试一盘。'+(t?'下次排班 '+t+'。':'')+'</small>'
    }
    if(!r.number){
      const b=r.batch
      const stops=[['揉面',b.start],['编辫',b.start+6],['醒发',b.start+10],['烘烤',b.until-12],['装盘',b.until-2],['出炉',b.until]]
      return '<ol class="breadStages">'+stops.map(([label,time],i)=>'<li'+(time<=s.now?
        stops[i+1]?.[1]>s.now?' aria-current="step"':' class="done"':'')+'>'+label+'<small>'+E.clock(time)+'</small></li>').join('')+'</ol>'
    }
    if(r.drawing)return '<small>她正在照着'+(r.drawing.model==='loaf'?'柜台上的面包':'棠梨的配方')+'画。等她收笔再拿吧。</small>'
    const take=v.canTake?'<button class="primary" data-bakery="take" data-at="'+B.room+'" data-rev="'+r.rev+'">'+
      (r.ink?'收进手账':'只收棠梨的字')+'</button>':''
    if(r.ink)return take||'<small>营业时到店取卡，夹进街景手账。</small>'
    const t=rota(s,true)
    const early=take?'<details class="breadEarly"><summary>想先带走这张卡？</summary>'+
      '<small>现在夹进手账就不再添画。想等等的话，把卡留在这里就好。</small>'+take+'</details>':''
    return '<div class="breadWait"><small>卡留在店里，等两人同班，画甜点的姑娘就能添上一幅画。'+
      (t?'<strong>预计下次同班 '+t+'</strong>':'')+'</small>'+early+'</div>'
  }
  function page(s,lens,receipt=''){
    const r=s.player.breadCard,v=B.view(s)
    const table=scene(s,lens)
    const thanks=receipt?'<p class="breadThanks" role="status">'+receipt+'</p>':''
    const header=v&&r?'<b class="breadTitle">'+headline(s,v)+'</b>':''
    const detail=v?header+thanks+(r?paper(s,r):'')+choices(s,v)+shelf(s,v,r)+progress(s,v,r):
      '<small>'+(P.known(s,B.baker)?'等能当面说话时，再和棠梨聊聊第一口。':'认识试烤面包的姑娘以后，可以聊聊你喜欢的口感。')+'</small>'
    const action='<button data-site="'+B.shop+'">'+(loc(s)?'回到店里':E.city.sites[B.shop].address+' · 看路线')+' ›</button>'
    return '<div class="breadPage" data-stage="'+(v?.stage||'counter')+'">'+table+
      '<section class="breadStory">'+detail+action+'</section></div>'
  }
  root.BayCafe={link,page}
})(globalThis)
