// 在线街区使用同一份街道几何，独立展示服务器的位置，不借用单机角色。
(function(root){
  'use strict'
  const D=BayDistrict,C=BayCity,$=id=>document.getElementById(id)
  const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
  function face(m){
    if(!m||!BayFaces.validName(m.name)||![0,1,2,3].includes(m.coat))throw Error('无效的公开形象')
    return BayFaces.draw(m)
  }
  function photo(e,clock){
    if(!D.valid(e.site)||!Array.isArray(e.sitters)||e.sitters.length!==2)return ''
    clock(e.at)
    const time=Math.floor(e.at/60000+480)%1440
    const view='<img class="photo-scene" alt="" src="'+BayScenery.print(C.sites[e.site],time)+'">'
    return `<figure class="souvenir"><div>${view}<div class="sitters">${e.sitters.map(face).join('')}</div></div>
      <figcaption>${C.sites[e.site].address} · ${clock(e.at)}<br>${e.sitters.map(m=>m.name).join(' & ')} · ${C.sites[e.site].title}</figcaption></figure>`
  }
  function mount(send,clock,esc){
    const map=$('districtMap'),svg=$('terrain').querySelector('.addresses').cloneNode(true)
    const base=document.createElement('canvas'),crop=document.createElement('canvas')
    crop.width=1140;crop.height=593
    map.append(crop)
    svg.setAttribute('preserveAspectRatio','none')
    const select=$('destination')
    let all=false,last=null,focusId=null,here=null
    for(const g of svg.querySelectorAll('[data-site]')){
      const id=g.dataset.site
      delete g.dataset.site
      if(D.valid(id)){
        g.dataset.stop=id
        const choose=()=>{
          if(!here?.site||here.site===id)return
          select.value=id;focusId=null;draw(last)
        }
        g.onclick=choose
        g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose()}}
      }else{
        g.removeAttribute('tabindex');g.removeAttribute('role')
        g.classList.remove('front');g.style.opacity='.48'
      }
    }
    svg.removeAttribute('width');svg.removeAttribute('height')
    const layer=document.createElementNS('http://www.w3.org/2000/svg','g')
    layer.setAttribute('pointer-events','none')
    svg.append(layer);map.append(svg)
    select.innerHTML=D.stops.map(id=>`<option value="${id}">${C.sites[id].address} · ${C.sites[id].title}</option>`).join('')
    select.value='zhonglou9'
    select.onchange=()=>{focusId=null;draw(last)}
    $('districtView').onclick=()=>{all=!all;focusId=null;draw(last)}
    $('walkAlone').onclick=()=>send({action:'walk',to:select.value})
    $('inviteWalk').onclick=()=>send({action:'walk',to:select.value,invite:true})
    $('pose').onclick=()=>send({action:'pose',ticket:last.pose?.ticket??null})
    $('companions').onclick=e=>{
      const button=e.target.closest('[data-follow]')
      if(button)send({action:'follow',leader:button.dataset.follow})
    }
    $('visitors').onclick=e=>{
      const button=e.target.closest('[data-visitor]')
      if(!button)return
      const m=last.members[Number(button.dataset.visitor)]
      focusId=m.id===here.id?null:m.id
      if(here.site&&m.site&&m.site!==here.site)select.value=m.site
      all=false;draw(last)
    }
    const commons=BayCommons.mount(send,clock,esc,site=>{
      if(!here.site||site===here.site||!D.valid(site))return
      select.value=site;all=true;focusId=null;draw(last)
      if(matchMedia('(max-width:784px)').matches)map.scrollIntoView({block:'center'})
    })
    let received=0
    function scene(r,path,guests){
      const tracks=[]
      // 两次快照之间只平滑位置。断线不继续推演，抵达与业务状态始终等下一次服务端确认。
      const track=position=>{
        tracks.push(()=>position(r.now+Math.min(4000,performance.now()-received)))
        return 'data-route'
      }
      const target=r.members.find(m=>m.id===focusId)||here
      const p=D.point(target,r.now)
      const x=clamp(p.x-475,0,C.width-950),y=clamp(p.y-297,0,C.height-494)
      svg.setAttribute('viewBox',all?`0 0 ${C.width} ${C.height}`:`${x} ${y} 950 494`)
      $('districtView').textContent=all?'回到身边':'查看全镇'
      BayScenery.clock(svg,Math.floor(r.now/60000+480)%1440)
      BayScenery.paint(base,Math.floor(r.now/60000+480)%1440,false)
      BayScenery.view(crop,base,...(all?[0,0,C.width,C.height]:[x,y,950,494]))
      map.classList.toggle('far',all)
      const route=path?.points.map(q=>q.x+','+q.y).join(' ')
      let ink=route?`<polyline points="${route}" stroke="#fef6c4" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <polyline points="${route}" stroke="#d46334" stroke-width="6" stroke-dasharray="10 12" fill="none"/>`:''
      const counts=new Map()
      const visitors=[guests.find(m=>m.id===here.id),...guests.filter(m=>m.id!==here.id)]
      for(const m of visitors){
        const q=D.point(m,r.now),key=m.site||[Math.round(q.x/50),Math.round(q.y/50)].join('/')
        const n=counts.get(key)||0
        counts.set(key,n+1)
        const me=m.id===here.id,fill=me?'#b9492c':m.role==='agent'?'#34587c':'#195b51'
        if(n>2&&!m.trip)continue
        const offset=[0,64,-64][n%3]
        const position=at=>{
          const pt=D.point(m,at)
          return {...pt,x:pt.x+offset,y:pt.y+12}
        }
        const label=me?'我':m.name.length>5?m.name.slice(0,4)+'…':m.name
        const width=Math.max(48,label.length*19+18)
        ink+=`<g ${m.trip?track(position):''} transform="translate(${q.x+offset} ${q.y+(m.trip?12:65)})">
          <ellipse cx="0" cy="0" rx="22" ry="7" fill="#152a394d"/>
          ${BayMotion.draw(m,m).replace('<svg ','<svg x="-37" y="-89" width="74" height="90" ')}
          <rect x="${-width/2}" y="1" width="${width}" height="27" rx="10" fill="${fill}"/>
          <text x="0" y="21" fill="white" font-weight="bold" font-size="19" text-anchor="middle">${label}</text></g>`
      }
      layer.innerHTML=ink+BayCommons.markers(r.town,r.now,counts,track)
      BayMotion.follow(layer,tracks)
    }
    function draw(r){
      if(!r)return
      for(const m of r.members)if(!D.check(m)||typeof m.id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(m.id))throw Error('服务端位置无效')
      const me=r.members.find(m=>m.id===r.self)
      if(!me)throw Error('在线角色不存在')
      if(me.site!==here?.site){focusId=null;$('publicText').value=''}
      if(last!==r)received=performance.now()
      last=r;here=me
      commons(r.town,me,r.members)
      const walking=!!me.trip,site=me.site
      if(!walking&&select.value===site)select.value=site===D.start?'zhonglou9':D.start
      for(const opt of select.options)opt.disabled=opt.value===site
      const nearby=r.members.filter(m=>m.site===site)
      const path=walking?D.path(me.trip.from,me.trip.to):D.path(site,select.value)
      const spot=id=>C.sites[id].title
      const point=D.point(me,r.now)
      $('myStreet').textContent=walking?point.street+' · 前往'+spot(me.trip.to):spot(site)+' · '+C.sites[site].address
      $('eta').textContent=walking?'预计 '+clock(me.trip.until)+' 抵达 · 还需 '+Math.max(1,Math.ceil((me.trip.until-r.now)/60000))+' 分钟':
        path.route.meters+' 米 · 步行 '+path.minutes+' 分钟 · '+path.streets.join(' → ')
      $('chooseRoad').hidden=walking||me.seat!=null
      $('roomActions').hidden=walking
      $('onRoad').hidden=!walking
      $('hereCount').textContent=walking?'同行和街坊':'身边有 '+(nearby.length-1)+' 位来宾'+(r.town?' · '+r.town.people.filter(p=>p.site===site).length+' 位街坊':'')
      const hosts=walking||me.seat!=null?[]:r.members.filter(m=>m.trip?.from===site&&m.trip.inviteUntil>r.now)
      $('companions').innerHTML=hosts.map(m=>`<button type="button" data-follow="${m.id}">跟${m.name}去${spot(m.trip.to)} · ${clock(m.trip.inviteUntil)} 前</button>`).join('')
      const mine=r.pose?.id===r.self
      $('pose').disabled=mine||me.seat!=null
      const owner=r.members.find(m=>m.id===r.pose?.id)
      $('pose').textContent=mine?'合影等候中 · '+clock(r.pose.until)+' 截止':owner?'和'+owner.name+'合影':'邀请合影'
      $('visitors').innerHTML=r.members.map((m,i)=>`<button type="button" data-visitor="${i}" title="定位${m.name}">
        ${face(m)}<b>${m.name}</b><small>${m.id===me.id?'我':m.role==='agent'?'智能体':'玩家'} · ${m.trip?'路上':m.site===site?'身边':spot(m.site)}</small></button>`).join('')
      const guests=r.members.map(m=>{
        const spoke=m.site&&m.site===me.site&&r.events.some(e=>e.by===m.id&&e.kind==='say'&&e.at<=r.now&&r.now-e.at<7000)
        return m.seat!=null?{...m,mode:'meal',task:spoke&&m.task==='dine'?'chat':m.task}:{...m,mode:spoke?'talk':'idle',partner:null}
      })
      BayCommons.closeup(r,me,guests)
      scene(r,path.route,guests)
    }
    return draw
  }
  const html=`<div id="district">
    <div class="detail"><strong id="myStreet"></strong><button type="button" id="districtView">查看全镇</button></div>
    <div id="districtMap"></div>
    <details id="atDoor" open><summary>近看</summary><div id="doorStage" class="room"></div></details>
    <div id="chooseRoad"><label>目的地<select id="destination"></select></label>
    <div class="actions"><button type="button" id="walkAlone">独自出发</button><button class="primary" type="button" id="inviteWalk">出发并邀请同行</button></div></div>
    <small id="eta"></small><div id="companions"></div>
    <div class="detail"><strong id="hereCount"></strong><small>点头像定位</small></div>
  </div>`
  root.BayPromenade={mount,html,photo}
})(globalThis)
