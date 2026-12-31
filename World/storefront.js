// Both cameras use the same people, meal tickets, stock, clothing and
// in-flight work. A miniature is only a view. It cannot serve another meal,
// admit the player or greet a stranger by opening the map.
(function(root){
  'use strict'
  const C=BayCity,V=BayView,E=BayWorld,B=BayCatalog,P=E.presence
  function interior(s,b,room,rain,street=false,guest=null){
    const own=street&&b.kind==='home'
    const visitors=s.ids.filter(id=>(!own||s.player.busy?.id===id)&&P.locate(s,id).room===room.key&&(b.kind!=='home'||P.known(s,id)))
    const live=BayMotion.groups(visitors.map(id=>({id,site:b.id,...BayMotion.local(s,s.actors[id])}))).flat().map(p=>p.id)
    const here=own?[]:C.staff.map(n=>({...n,...P.locate(s,n.id)})).filter(n=>n.room===room.key)
    const crew=BayMotion.groups(here).flat()
    const freight=own?[]:BayMarket.local(s).concat(E.groceries.local(s,b.zone,rain)).filter(p=>p.site===b.id&&(b.kind!=='home'||p.room===room.key))
    const there=s.player.site===b.id&&!s.player.busy
    const cast=crew.map(n=>({state:n,name:n.name,link:`data-npc="${n.id}"`,art:st=>V.citizen(n,st)}))
    for(const p of freight)cast.push({state:p,name:p.name,
      link:'type="button" data-zoom-art="resident" aria-label="近看街坊动作"',art:st=>V.walker(p,st)})
    if(s.player.look&&s.player.room===room.key)cast.push({state:{...P.locate(s),id:'player'},name:'我',me:true,link:'type="button" data-zoom-art aria-label="查看我的全身造型"',art:st=>V.walker({...s.player,id:'player'},st)})
    for(const id of live){
      const known=P.known(s,id),a=s.actors[id],st={id,site:b.id,...BayMotion.local(s,a),...E.daily.actor(s,a)}
      const link=known?'data-person="'+id+'"':there&&P.hint(s,id).publicNow?
        'data-meet="'+id+'"'+(guest===id?' data-first-face':''):'disabled'
      cast.push({state:st,link,name:known?s.roster[id].name:B.star(s.roster[id])?.tag||(there?'打招呼':'路人'),
        art:p=>V.sprite(s.roster[id],p.mode,p.left??(st.partner?id>st.partner:!!s.player.busy),b.id,p)})
    }
    if(street)for(const c of cast)c.link=''
    const stock=b.bazaar?s.groceries?.rows[b.zone].stock||0:b.kind==='shop'?E.counter(s,b.id).stock:null
    const shipment=b.id==='chaoxi21'&&s.floor?.supply?BaySupply.pier(s.floor.supply,s.now):null
    const spot=b.id===C.venues.plaza?'mail':b.id===C.venues.books?'ink':null
    const desk=spot?E.daily.shifts.desk(s,spot):null
    const used=BayFixtures.dirty(s.floor?.orders||[],b.id,s.now)
    const leftovers=BayFixtures.leftovers(s.floor?.orders||[],b.id,s.now)
    const ms=s.timeline?E.real.wall(s)+Math.max(0,Math.min(59999,Date.now()-E.real.wall(s))):Date.now()
    const hearth=own?BayBooth.kitchen(room.key,cast,s.now%1440,rain,null,ms,true):''
    const trail=E.teaTrail
    const pot=b.id===trail.shop&&s.timeline?{tea:crew.some(n=>n.id===trail.keeper.id&&n.mode==='work')?
      (trail.returnVisit(s)||trail.atStall(s)&&s.player.tea?.met?.at===s.now?'shown':'ready'):'away'}:null
    const scene=hearth||BayVenue.render(b,s.now%1440,rain,stock,cast,ms,
      true,used,s.floor?.retail[b.id]?.rack,shipment,desk,leftovers,b.id===E.film.shop?BayFilm.feature(s):pot,room.key)
    return {cast,hearth,scene,live,crew,freight,there,desk,used,leftovers,ms}
  }
  const streets=Object.values(C.sites).filter(b=>!!BayArcade.kind(b.id))
  // A cutaway of a private apartment only exists during the player's own
  // supper, and only for that unit. Neighbours behind other doors stay out.
  function home(s){
    const p=s.player
    if(!['potluck','supper'].includes(p.busy?.kind)||p.trip||!p.look)return null
    const room=C.doors[p.room]
    return room&&room.site===p.site&&C.sites[p.site]?.kind==='home'?room:null
  }
  function visible(s,id,who){
    if(id&&s.player.site===id&&(who==='player'||who&&who===s.player.busy?.id)&&home(s))return true
    if(!id||!BayArcade.kind(id))return false
    if(C.onDuty(id,s.now))return true
    return !!s.floor?.orders?.some(q=>q.site===id&&q.sat<=s.now&&s.now<q.until)
  }
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  function joinery(){
    const pieces=[]
    const timber='<path d="M2 4V65M118 4V65M3 64H117" stroke="var(--sash)" stroke-width="2"/>'+
      '<path d="M3 3V64M117 3V64M3 63H117" stroke="var(--gloss)" stroke-width=".72"/>'
    for(const side of [1,-1]){
      const mirror=side===1?'':' transform="translate(120 0) scale(-1 1)"'
      pieces.push('<g'+mirror+'><g class="porchLamp">'+
        '<path d="M-1 10L2 5L5 10V16L2 18L-1 16Z" fill="#492826"/>'+
        '<path d="M0 10H4L3.6 15.6H.4Z" fill="#ffdc8d"/>'+
        '<path d="M2 10V16" stroke="#fff6ce" stroke-width="1.5"/></g>'+
        '<path d="M-5 69H12L11 70H-6Z" fill="#33212c66"/>'+
        '<path d="M-2 58H10L9 68H-1Z" fill="#7a4030" stroke="#41242b" stroke-width=".7"/>'+
        '<path d="M-1 60H9L8 66H1Z" fill="#b76c45"/><path d="M-3 58H11V60H-3Z" fill="#ecab65"/>'+
        '<path d="M-2 58Q-6 53 0 52Q-1 47 4 50Q10 46 9 52Q15 53 9 58Z" fill="#295846"/>'+
        '<path d="M-1 55Q-3 50 1 52Q0 48 5 51L5 55Q8 47 9 54L6 57Q11 51 11 55" fill="#7d9d43"/>'+
        '<g fill="#ffbb52"><circle cx="-1" cy="54" r="1.4"/><circle cx="7" cy="51" r="1.35"/></g>'+
        '<circle cx="4" cy="55" r="1.5" fill="#fff1ae"/></g>')
    }
    return '<svg viewBox="0 0 120 70" class="casement" preserveAspectRatio="none" aria-hidden="true">'+
      timber+pieces.join('')+
      '<g class="entryPanes"><path d="M48 64V22H72V64Z" stroke="var(--sash)" stroke-width="1.8" fill="#21555e35"/>'+
      '<path d="M49 63V23H71V63M60 23V63" stroke="var(--gloss)" fill="none"/>'+
      '<path d="M54 26L49 34V39L58 26ZM70 32L61 45V52L70 39Z" fill="#fff4d643"/>'+
      '<path d="M58 44V50M62 44V50" stroke="var(--trim)" stroke-width="1.7" stroke-linecap="round"/>'+
      '<path d="M49 57H71V64H49Z" fill="var(--sash)"/></g>'+
      '<path d="M45 65H75L78 68H42Z" fill="#ffe8b8" stroke="#683d2b" stroke-width=".7"/></svg>'
  }
  function board(s,b){
    const {item,price,stock,staff}=E.counter(s,b.id)
    const available=staff&&stock>0
    const seats=available?E.daily.menu(s,b.id):[]
    const tables=seats.length?seats.map(q=>'<i class="'+(q.taken?'taken':'open')+'"></i>').join(''):''
    const count=seats.filter(q=>!q.taken).length
    const cost=available?price+' 金币':staff?'暂时售罄':'已打烊'
    const caption=item+'，'+cost+(seats.length?'，当前空位 '+count+' 个':'')
    const hint=count?'空'+count:'满座'
    return {caption,html:'<span class="chalkBoard" aria-hidden="true">'+
      '<span>'+esc(item)+'</span><strong>'+cost+'</strong>'+
      (tables?'<span class="freeSeats"><span>'+hint+'</span>'+tables+'</span>':'')+'</span>'}
  }
  function windowView(s,b,rain,selected){
    const unit=b.kind==='home'?home(s):null
    const {scene,cast,hearth}=interior(s,b,unit||b.rooms[0],rain,true)
    const names=cast.map(p=>p.name==='打招呼'?'一位居民':p.name)
    const focus=cast.find(c=>c.state.id===selected&&P.known(s,selected))
    const me=cast.find(c=>c.me)
    const ribbon=me||focus?'<span class="justHere">'+
      (me?'我'+(me.state.spot?.startsWith('seat')?' · 用餐中':''):'')+
      (me&&focus?'　':'')+(focus?esc(focus.name):'')+'</span>':''
    const activity=cast.map((c,i)=>names[i]+(c.state.label?'，'+c.state.label:'')).join('。')
    const offer=unit?null:board(s,b)
    const title=(unit?C.address(unit):b.title+' · '+b.address+'。'+offer.caption)+(activity?'。'+activity:'')
    const link=unit?'data-room="'+unit.key+'"':'data-site="'+b.id+'"'
    return showcase(b,scene,unit,hearth)+
      '<button type="button" class="shopPeek" '+link+' title="'+esc(title)+'" aria-label="'+esc(title)+'">'+
      ribbon+(offer?.html||'')+'<span class="shopRoster">'+esc(names.join(' · '))+'</span></button>'
  }
  function showcase(b,scene,unit=null,hearth=false){
    return '<div class="'+(hearth?'hearthWindow':'room shop underGlass')+'" aria-hidden="true" inert>'+scene+'</div>'+
      '<span class="windowGlint"></span>'+joinery()+'<span class="shopValance"></span>'+
      '<span class="shopTitle"><strong>'+b.title+'</strong><span>'+(unit?unit.door:b.number)+'</span></span>'
  }
  function shell(b,x=0,y=0){
    const w=Math.min(124,b.lotWidth-8)
    const el=document.createElement('div')
    el.className='glassShop '+(b.kind==='home'?'supperPane':BayArcade.kind(b.id))
    el.dataset.shop=b.id
    el.style.cssText='--unit:'+w+'px;--title:'+Math.max(8,Math.min(13,(w-11)/(b.title.length+2.15)))+
      'px;left:'+(b.x-x)+'px;top:'+(b.y-y+6)+'px'
    return el
  }
  function mount(s,selected,area,rain,layer,terrain){
    const list=[]
    layer.replaceChildren()
    for(const front of terrain.querySelectorAll('.front[data-lit]'))front.removeAttribute('data-lit')
    if(area!==0)return ()=>{}
    const unit=home(s)
    for(const b of unit?[...streets,C.sites[unit.site]]:streets){
      const front=terrain.querySelector('.addresses .front[data-site="'+b.id+'"]')
      if(!front)continue
      if(!visible(s,b.id,'player'))continue
      const el=shell(b)
      list.push({el,front,b})
    }
    // Keep the camera independent from the simulated clock. At city scale
    // the original signs remain. Draw a section only near the viewport.
    return (x,y,w,h,zoom)=>{
      for(const q of list){
        const {b,front,el}=q
        const shown=zoom>=.69&&b.x>=x-92&&b.x<=x+w+92&&b.y>=y-46&&b.y<=y+h+135
        if(shown===!!q.mounted)continue
        q.mounted=shown
        front.toggleAttribute('data-lit',shown)
        if(shown){
          if(!el.firstChild)el.innerHTML=windowView(s,b,rain,selected)
          layer.append(el)
        }else el.remove()
      }
    }
  }
  root.BayStorefront={visible,interior,mount,shell,showcase}
})(globalThis)
