// The journal opens a finished edition by author and completion minute.
// UI interactions never advance a project or write a world command.
(function(root){
  'use strict'
  const E=BayWorld,P=E.presence,F=E.friendship,art=BayWorkPages
  const svg=body=>'<svg aria-hidden="true" viewBox="-25 -16 50 32">'+body+'</svg>'
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const link=(id,p)=>' data-work="'+esc(id)+'" data-print="'+p.time+'"'
  const page=(a,p)=>art.spread(a.template||a.id,p.route)
  function shelf(s,a){
    return a.album.slice().reverse().map(p=>{
      const name=p.review&&P.known(s,p.review)?esc(s.roster[p.review].name):''
      return '<button type="button" class="workSpine"'+link(a.id,p)+'>'+
        svg(page(a,p))+'<span><small>'+E.stamp(p.time)+'</small><strong>《'+esc(p.title)+'》</strong>'+
        '<small>'+(name?name+'看过草稿':p.suggested?'你选的方向':'翻开看看')+'</small></span><i aria-hidden="true">›</i></button>'
    }).join('')
  }
  function editions(s,e){
    if(e.kind!=='review')return ''
    const buttons=e.who.map(id=>{
      if(!P.known(s,id))return ''
      const piece=s.actors[id].album?.find(p=>p.exchange?.id===e.id)
      return piece?'<button type="button"'+link(id,piece)+' data-return-to="'+e.id+'">翻开《'+esc(piece.title)+'》</button>':''
    }).join('')
    return buttons?'<div class="finishedWorks">'+buttons+'</div>':''
  }
  function tracing(){
    // A translucent overlay, hinged on the spine. Its shoreline is
    // separate from the painted island, including in reduced motion.
    return '<g class="tracing"><path d="M0 -12.7Q11 -15 22 -12.7V13Q11 11.4 0 13.8Z" fill="#fbefce" opacity=".89"/>'+
      '<path d="M.1 -4Q3 -6 7 -4T14 -4T22 -4V13Q11 11.4 0 13.8Z" fill="#83cfcb" opacity=".8"/>'+
      '<path d="M2 -6.7H6M3 -5.8H6M4 3Q7 1 10 3T17 3M1 5Q4 3 7 5M12 6Q15 4 18 6M4 10Q8 8 12 10" stroke="#fffbda" stroke-width=".32" fill="none"/>'+
      '<path d="M2 -4Q8 -3.8 10 -5T20 -4" stroke="#16666a" stroke-dasharray=".58 .6" stroke-width=".25" fill="none"/>'+
      '<path d="M18.9 12.7L22 9.6V13Z" fill="#fff7d1" stroke="#cab77e" stroke-width=".16"/></g>'
  }
  function show(s,id,time,from,modal){
    const a=s.ids.includes(id)&&P.known(s,id)&&s.actors[id]
    const list=a?.album||[],i=list.findIndex(p=>p.time===time),p=list[i]
    if(!p)throw Error('这一册已经收起来了。回周记看看最近的作品吧。')
    const author=esc(s.roster[id].name),name=a.template||id
    const spot=art.plate(name,p.route)
    if(!spot)throw Error('这页暂时没能展开。')
    const {x,y,n}=spot,exchange=F.imprint(s,id,p)
    const island=n===19
    const tip=island?'掀开水位纸':'放大细看'
    const back=from&&exchange&&p.exchange.id===from
    const origin=v=>Math.max(0,Math.min(100,2.25*v-62.5))
    const focus='--pin-x:'+origin(x)+'%;--pin-y:'+origin(y)+'%;--work-ink:'+spot.color
    const pointer='<circle class="workSpot" cx="'+((x-50)*.5)+'" cy="'+((y-50)*.32)+'" r="'+(n===26?2.52:3.65)+'" fill="none" stroke="#fff4ba" stroke-dasharray=".86 .36" stroke-width=".3"/>'
    const note=!exchange?'':'<blockquote class="workNote"><small>'+esc(exchange.reader)+'　'+exchange.when+' · '+esc(exchange.place)+'</small>'+
      '<p>“'+esc(exchange.note)+'”</p><button data-recall="'+p.exchange.id+'">'+(back?'回到互看草稿':'看看当时的两本草稿')+'</button></blockquote>'
    const nav=(j,label)=>list[j]?'<button'+link(id,list[j])+'>'+label+'</button>':'<span></span>'
    modal('《'+esc(p.title)+'》','<section class="workReader" style="'+focus+'" data-edition="'+n+'">'+
      '<div class="workSign"><strong>'+author+'</strong><span>'+E.stamp(time)+' 完稿</span>'+
      (p.suggested?'<small>你选的方向</small>':'')+'</div>'+
      '<button class="workStage" data-work-detail aria-pressed="false" aria-label="'+tip+'">'+
        svg(page(a,p)+(island?tracing():'')+pointer)+'<span>'+tip+'</span></button>'+
      '<p class="workRemark" role="status"><span>'+esc(p.reveal)+'</span><span hidden>'+esc(spot.detail)+'</span></p>'+note+
      '<div class="workNavigation">'+nav(i-1,'‹　前一本')+'<span>'+(i+1)+' / '+list.length+'</span>'+nav(i+1,'后一本　›')+'</div></section>')
    const d=document.getElementById('dialog')
    d.scrollTop=0
    d.querySelector('[data-work-detail]').focus({preventScroll:true})
  }
  function click(el,s,modal){
    const d=el.dataset
    if(d.work){show(s,d.work,Number(d.print),Number(d.returnTo),modal);return true}
    if(d.workDetail===undefined)return false
    const pane=el.closest('.workReader')
    const opening=el.getAttribute('aria-pressed')==='false'
    el.setAttribute('aria-pressed',String(opening))
    const island=pane.dataset.edition==='19'
    const label=island?(opening?'还原水位纸':'掀开水位纸'):(opening?'看整张画':'放大细看')
    el.querySelector('span').textContent=label
    el.setAttribute('aria-label',label)
    const [wide,detail]=pane.querySelectorAll('.workRemark span')
    wide.hidden=opening
    detail.hidden=!opening
    return true
  }
  root.BayFolioReader={shelf,editions,click}
})(globalThis)
