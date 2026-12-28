(function(root){
  'use strict'
  const B=BayTransit,C=BayCity,clock=BayWorld.clock
  const rect=(x,y,w,h,c,r=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
  const ink='#193843',paper='#fff3cb',gold='#ffc84c',glass='#436780'
  const text=(x,y,s,color=paper,size=14)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="bold" font-family="Microsoft YaHei,sans-serif" text-anchor="middle" fill="${color}">${s}</text>`
  function shelter(l,n){
    const body=l.axis==='h'?'#206f70':'#97502e'
    return `<ellipse cx="0" cy="0" rx="66" ry="9" fill="#16333c66"/>`+
      rect(-58,-70,112,65,ink,4)+rect(-54,-65,104,48,'#b5dbd0')+
      rect(-50,-62,32,39,paper)+rect(-46,-57,24,5,body)+rect(-46,-48,19,3,ink)+rect(-46,-40,21,3,ink)+
      rect(-7,-63,4,43,ink)+rect(-7,-24,54,6,'#c57241')+rect(-8,-16,57,6,'#eaae58')+
      rect(-64,-91,128,26,ink,6)+rect(-60,-88,120,20,body,5)+text(0,-73,l.id+' '+C.zones[n].name)+
      rect(-65,-66,130,6,gold)+rect(53,-55,6,55,ink)+rect(44,-63,26,25,ink,9)+text(57,-45,'站',gold,16)
  }
  function face(w,x,y,size){
    const player=w.dressed||w.ix===undefined?w:{id:'city'+w.ix,...C.appearance(w.ix)}
    return BayFaces.draw(player,true).replace('<svg ',`<svg x="${x}" y="${y}" width="${size}" height="${size}" `)
  }
  function coach(b,aboard){
    const {run,vertical,open}=b,main=vertical?'#c35f36':'#167e78'
    const wheel=x=>`<circle cx="${x}" cy="-6" r="13" fill="#132935"/><circle cx="${x}" cy="-6" r="6" fill="#c0caca"/><circle cx="${x}" cy="-6" r="3" fill="#627d82"/>`
    const light=(x,y)=>rect(x,y,10,6,'#fff6ae')+rect(x-4,y-3,18,13,'#ffe27b38',6)
    const direction=vertical?(run.dir>0?'南':'北'):(run.dir>0?'东':'西')
    const riders=aboard.slice(0,3).map((p,i)=>face(p.who,-66+32*i,-53,30)).join('')
    const sign=run.line+' '+direction
    if(vertical){
      const front=rect(-39,-108,78,110,ink,12)+rect(-36,-105,72,98,main,9)+
        rect(-34,-101,68,30,'#fdd895',7)+rect(-26,-98,52,17,'#97b9b5')+
        rect(-31,-94,62,6,'#cadbd1')+rect(-36,-74,72,56,paper,4)+rect(-32,-70,64,46,ink,4)+
        rect(-30,-54,60,28,glass)+text(0,-57,sign,gold,13)+
        aboard.slice(0,2).map((p,i)=>face(p.who,-29+29*i,-54,28)).join('')+
        rect(-3,-51,3,25,ink)+rect(-39,-7,78,6,'#395061')+light(-28,-18)+light(18,-18)+
        rect(-10,-17,20,8,gold)+rect(-46,-51,8,14,ink)+rect(38,-51,8,14,ink)
      return `<ellipse cx="1" cy="-2" rx="46" ry="10" fill="#15263870"/>`+front+
        (open?rect(36,-36,17,29,ink)+rect(39,-15,13,5,gold):'')
    }
    const body=rect(-80,-68,160,66,ink,10)+rect(-77,-65,154,60,paper,9)+
      rect(-76,-60,151,40,ink,4)+rect(-68,-54,94,29,glass)+rect(52,-53,21,29,glass)+
      (open?rect(30,-51,19,46,'#102631')+rect(31,-15,17,4,gold)+rect(31,-9,17,3,'#fff2b0'):
        rect(30,-52,19,43,'#72959a')+rect(38,-53,3,45,ink))+
      rect(-76,-20,103,13,main)+rect(52,-20,24,13,main)+rect(-75,-20,101,3,gold)+
      rect(-47,-73,80,7,ink)+rect(-44,-73,74,4,'#ccd8c9')+rect(-26,-13,31,3,paper)+
      rect(-82,-8,11,6,ink)+rect(70,-8,13,6,ink)+light(66,-18)+rect(-77,-18,6,6,'#f2613a')+
      rect(75,-55,9,16,ink)+wheel(-50)+wheel(50)+rect(52,-51,19,4,'#b2d9da')+
      rect(-40,-54,4,30,ink)+rect(-8,-54,4,30,ink)
    return `<ellipse cx="0" cy="-1" rx="87" ry="11" fill="#10253966"/><g transform="scale(${run.dir} 1)">${body}</g>`+
      `<g transform="translate(${b.left?42:0} 0)">${riders}</g>`+
      rect(-34,-84,68,22,ink,5)+text(0,-68,sign,gold,16)
  }
  const badge=(s,top,active=false)=>{
    const w=Math.max(52,s.length*15+14)
    return rect(-w/2,top,w,22,active?'#9e3f29':ink,7)+text(0,top+16,s,paper,14)
  }
  function entities(n,t,rain,network,player,guests=[]){
    const moving=B.movement(t,rain,network,player,guests),items=[]
    if(network?.outfits)for(const p of moving)if(p.who.ix!==undefined)p.who=BayGroceries.dress(B.actor(p.who),network.outfits)
    const own=p=>p.id===-1||p.guest&&p.who.me
    const nameOf=p=>own(p)?'我':p.who.name
    for(const axis of ['h','v']){
      const l=B.lineFor(n,axis),stop=C.stops[axis+n]
      items.push({key:axis+n,x:stop.x+(axis==='h'?-87:66),y:stop.y+(axis==='h'?82:9),
        click:`data-bus="${n}"`,art:()=>'<g transform="scale(.69)">'+shelter(l,n)+'</g>'})
    }
    for(const b of B.buses(t,n,360)){
      const list=moving.filter(p=>p.point.run===b.run.id)
      list.sort((a,b)=>Number(own(b))-Number(own(a))||a.point.seat-b.point.seat)
      const used=list.length+moving.filter(p=>p.point.boarding===b.run.id).length
      const tag=list.map(nameOf)
      const name=tag.length?tag.slice(0,2).join(' · ')+(tag.length>2?' 等'+tag.length+'人':''):''
      const load=used===B.capacity?'满座':used+'/'+B.capacity
      const top=b.vertical?-136:-109
      const key=b.run.id+'/'+Number(b.open)+'/'+name+'/'+load+'/'+list.map(a=>a.id).join('.')
      items.push({...b,key,click:`data-watch="b${b.run.id}" data-load="${used}"`,
        art:()=>coach(b,list)+(name?badge(name+'　'+load,top,true):used?badge('上车 · '+load,top):'')})
    }
    // 同行的人在同一路口并肩走，共用一条姓名牌，保留每个人自己的点击区域。
    const clusters=[]
    for(const p of moving){
      const q=p.point
      if(q.mode==='ride'||!B.visible(q,n,360))continue
      const group=!['board','wait'].includes(q.mode)&&clusters.find(g=>
        g.mode===q.mode&&Math.abs(g.x-q.x)<65&&Math.abs(g.y-q.y)<45)
      if(group)group.list.push(p)
      else clusters.push({mode:q.mode,x:q.x,y:q.y,list:[p]})
    }
    for(const {list,x,y} of clusters)for(const [i,p] of list.entries()){
      const q=p.point
      const mine=own(p),who=p.guest||p.who.dressed?p.who:p.id===-1?{...p.who,id:'player'}:B.actor(p.who)
      const standing=q.mode==='wait',line=standing&&q.total>1,tag=nameOf(p)
      const title={wait:q.full?'等下一班':'等车',board:'上车',alight:'下车',transfer:'换乘',night:'夜归'}[q.mode]
      const compact=line||q.mode==='board'&&!mine
      const names=list.length>1?list.slice(0,2).map(nameOf).join(' · ')+(list.length>2?' 等'+list.length+'人':''):tag
      const sign=compact?standing?(mine?'我 ':'排 ')+q.position:'上车':names+(title?' · '+title:'')
      const dx=(i%6-(Math.min(6,list.length)-1)/2)*53
      const last=i===list.length-1
      items.push({x:x+dx,y:y+Math.floor(i/6)*92,key:'p'+p.id+q.mode+!!q.left+sign+dx+last,
        click:p.guest?'':`data-watch="${mine?'me':'r'+p.id}"`,
        art:()=>BayMotion.draw(who,{task:standing?'wait':'approach',left:!!q.left}).replace('<svg ','<svg x="-31" y="-71" width="62" height="76" ')+
          (compact?rect(-24,2,48,20,q.full?'#9e3f29':ink,6)+text(0,17,sign,paper,13):
            last?`<g transform="translate(${-dx} 0)">${badge(sign,3,list.some(own))}</g>`:'')})
    }
    return items
  }
  const transform=(p,n)=>{const q=C.project(p,n);return 'translate('+q.x+' '+q.y+')'}
  const paint=items=>items.map(p=>`<g ${p.click} class="busItem">${p.art()}</g>`).join('')
  function draw(el,n,items,cache){
    const key=items.map(p=>p.key).join('|')
    if(key!==cache.key){
      el.innerHTML=paint(items)
      cache.key=key
    }
    for(const [i,p] of items.entries())el.children[i].setAttribute('transform',transform(p,n))
  }
  const scenes=new Map()
  let timer
  function mount(el,n,now,rain,data,player,guests,camera){
    const cache={}
    const update=()=>{
      const t=now()
      if(camera)camera(t)
      draw(el,n,entities(n,t,rain,data,player,guests),cache)
    }
    scenes.set(el,update)
    update()
    if(!timer)timer=setInterval(()=>{
      for(const [node,fn] of scenes){
        if(!node.isConnected){scenes.delete(node);continue}
        if(!document.hidden)fn()
      }
    },125)
  }
  function target(value,s,t,rain){
    if(value==='me'&&s.player.trip?.run)return {point:B.phase(s.player.trip,t),text:B.label(s.player.trip,t)}
    if(value[0]==='b'){
      const run=B.byRun.get(value.slice(1)),p=run&&B.vehicle(run,t%1440)
      if(p)return {point:p,text:run.vehicle+' 号车 · '+(p.open?p.station.title:p.target.title+' 方向')}
    }
    if(value[0]==='r'){
      const l=B.riders[Number(value.slice(1))]
      if(!l||!s.groceries)return
      const a=B.activity(l,t,rain,B.snapshot(s.groceries))
      if(a)return {point:a.point||C.sites[a.site],text:l.worker.name+' · '+a.label}
    }
  }
  const linesOf=trip=>trip.legs.map(a=>B.byRun.get(a.run).line+' 路').join(' → ')||'步行'
  function when(trip,t){
    return (B.midnight(t)>B.midnight(trip.since)?'次日 ':'')+clock(Math.floor(t))
  }
  // 一条线上的圆点与实际停靠站一一对应。换乘点使用双环。
  function diagram(trip,now){
    if(!trip.legs.length)return ''
    const color=a=>a.on[0]==='h'?'#198373':'#c45327'
    const pos=i=>25+i*270/trip.legs.length
    const y=24,path=[],stops=[],names=[]
    let dot
    for(const [i,a] of trip.legs.entries()){
      const x=pos(i),end=pos(i+1),l=B.line(B.byRun.get(a.run).line)
      const count=Math.abs(C.stops[a.on].zone-C.stops[a.exit].zone)/(l.axis==='h'?1:8)
      path.push(`<path d="M${x} ${y}H${end}" stroke="${color(a)}" stroke-width="5" stroke-linecap="round"/>`)
      for(let k=1;k<count;k++){
        stops.push(`<circle cx="${x+(end-x)*k/count}" cy="${y}" r="2.7" fill="#fff8db"/>`)
      }
      const name=n=>C.zones[C.stops[n].zone].name
      stops.push(`<circle cx="${x}" cy="${y}" r="${i?8:6}" fill="#fff8ed" stroke="${i?ink:color(a)}" stroke-width="3"/>`)
      if(i)stops.push(`<circle cx="${x}" cy="${y}" r="4" fill="${ink}"/>`)
      names.push(text(x,49,name(a.on)+(i?'换乘':''),ink,12),text((x+end)/2,14,l.id+' 路',color(a),12))
      if(i+1===trip.legs.length){
        stops.push(`<circle cx="${end}" cy="${y}" r="6" fill="#fff8ed" stroke="${color(a)}" stroke-width="3"/>`)
        names.push(text(end,49,name(a.exit),ink,12))
      }
      if(now>=trip.since){
        if(dot===undefined)dot=x
        if(now>=a.leave){
          const elapsed=now-a.leave,k=Math.floor(elapsed/l.step)
          dot=x+(end-x)*Math.min(1,(k+Math.min(1,(elapsed-k*l.step)/(l.step-1)))/count)
        }
      }
    }
    if(dot!==undefined)stops.push(`<circle cx="${dot}" cy="${y}" r="6" fill="#ffca46" stroke="#533422" stroke-width="2"/>`)
    return `<svg class="busDiagram" viewBox="0 0 320 55" role="img" aria-label="${linesOf(trip)}">${path.join('')+stops.join('')+names.join('')}</svg>`
  }
  function overlay(trip){
    if(!trip?.legs?.length)return ''
    const pos=p=>BayAtlas.project(p.x,p.y)
    const ink=[],dots=[]
    for(const [i,a] of trip.legs.entries()){
      const [x,y]=pos(C.stops[a.on]),[dx,dy]=pos(C.stops[a.exit])
      const d='M'+C.route(a.on,a.exit).points.map(pos).join('L')
      ink.push(`<path d="${d}" stroke="#fffae2" stroke-width="9"/><path d="${d}" stroke="${a.on[0]==='h'?'#006a62':'#b94620'}" stroke-width="5"/>`)
      dots.push(`<circle cx="${x}" cy="${y}" r="${i?7:6}" fill="${i?'#ffdf68':'#d04028'}" stroke="#fff6de" stroke-width="3"/>`)
      if(i+1===trip.legs.length)dots.push(`<circle cx="${dx}" cy="${dy}" r="7" fill="#18374a" stroke="#fff6de" stroke-width="3"/>`)
    }
    return ink.concat(dots).join('')
  }
  function itinerary(trip,now,withDiagram=true){
    const lines=[]
    let start=trip.since
    for(const [i,a] of trip.legs.entries()){
      const run=B.byRun.get(a.run),line=B.line(run.line)
      const dest=C.zones[line.stops[run.dir>0?7:0].zone].name
      const minutes=Math.round(a.wait-start)
      const full=a.missed?'<em>'+a.missed+' 班满座 · 多等 '+a.missed*B.period+' 分钟</em>':''
      const aboard=now!==undefined&&now>=a.leave-1&&now<a.off
      const seat=aboard&&a.seat?' · '+a.seat+' 号座':''
      const selected=now>=start&&now<a.off+1
      lines.push(`<div class="rideStep ${line.axis} ${selected?'current':''}">
        <small class="stepInfo"><span>${when(trip,a.wait)}　${C.stops[a.on].title}</span><span>${i?'换乘':'步行'} ${minutes} 分</span></small>
        <div><strong>${run.line}</strong><b>${when(trip,a.leave)} 发车</b> 往${dest}${seat}</div>
        ${full}<small>${when(trip,a.off)}　${C.stops[a.exit].title}下车</small>
      </div>`)
      start=a.off+1
    }
    if(trip.walk?.missed){
      const a=trip.walk
      lines.push(`<div class="rideStep walk"><small>${when(trip,a.wait)} 到${C.stops[a.stop].title}</small><em>${when(trip,a.at)} 末班满座</em></div>`)
      start=a.at
    }
    const distance=Math.round(trip.until-start)
    lines.push(`<div class="rideEnd">${trip.night?'末班已过 · ':''}步行 ${distance} 分钟 · ${when(trip,trip.until)} 到${C.sites[trip.to].title}</div>`)
    return (withDiagram?diagram(trip,now):'')+'<div class="rideSteps">'+lines.join('')+'</div>'
  }
  function option(s,to){
    const p=s.player
    if(p.trip||p.busy||!s.groceries||C.sites[to]?.zone===C.sites[p.site]?.zone)return ''
    const route=B.plan(p.site,to,s.now,BayWorld.weather(s)==='雨')
    if(!route)return '<small class="lastRun">今天已赶不上全程公交，可以沿路步行。</small>'
    const trip=B.predict(s.groceries,route)
    return `<div class="busOffer">
      <div class="rideTitle"><b>${trip.legs.length>1?'换乘一次':trip.legs.length?'直达公交':'末班满座'}</b><span>预计 ${when(trip,trip.until)} 到</span></div>
      <button data-ride="${to}" data-run="${B.code(route)}">乘公交出发 · 约 ${trip.until-s.now} 分钟</button>
      ${itinerary(trip)}</div>`
  }
  function detail(s,l){
    const data=B.snapshot(s.groceries),rain=BayWorld.weather(s)==='雨',now=s.now
    const {there,back,visit,home}=B.shifts(rain,data)[l.id]
    const a=B.activity(l,now,rain,data),r=s.groceries.transit.records[l.id]
    const track=a?.trip?`<button class="primary" data-watch="r${l.id}">跟随${l.worker.name} · ${a.kind}</button>`:''
    const row=(name,trip)=>`<div class="busLeg"><b>${trip.since<0?'昨晚 ':''}${clock((trip.since+1440)%1440)}　${name}　·　${linesOf(trip)}</b>
      ${itinerary(trip,now%1440,false)}</div>`
    const schedule=l.show?
      `<button data-site="${l.show}">${C.sites[l.show].title}　·　${clock(l.end)} 散场</button>
       ${data.shows.includes(l.id)?row('看戏',visit)+row('回家',home):a?.trip?row('夜归',a.trip):'<small>今天还没有约好看戏。</small>'}`:
      `${row('上班',there)}${row('回单位交班',back)}
      <button data-site="${l.friend.site}">工作地点 · ${C.sites[l.friend.site].title}</button>
      <b>搭班同事 · ${l.friend.name}　串门 ${r.count} 次</b>
      ${l.late?'<small>晚班结束太晚，今天不安排串门。</small>':data.visits.includes(l.id)?row('串门',visit)+row('回家',home):'<small>今天还没有约好串门。</small>'}
      <button data-room="${l.friend.room}">看${l.friend.name}家 · ${C.doors[l.friend.room].door} 室</button>`
    return `<section data-roster="${l.id}" class="busSchedule"><div class="busHead"><b>${l.worker.name}　·　${a?.label||'本街区活动'}</b>
      <small>${C.zones[l.from].region} ${C.zones[l.from].name} → ${C.zones[l.to].region} ${C.zones[l.to].name}</small></div>
      ${track}${schedule}
      <button data-bus="${l.from}">返回公交站</button></section>`
  }
  function board(s,n){
    const z=C.zones[n],rows=B.upcoming(n,s.now),rain=BayWorld.weather(s)==='雨'
    const data=B.snapshot(s.groceries),moving=B.movement(s.now,rain,data,s.player)
    const queue=moving.filter(a=>a.point.mode==='wait'&&C.area(a.point)===n)
    const priority=p=>(p.point.full?10:0)+(p.point.mode==='transfer'?7:0)+(C.area(p.point)===n?6:0)+
      (p.point.mode==='wait'?4:0)+(p.kind==='串门'?3:0)+(B.riders[p.id]?.from===n?1:0)
    const live=moving.filter(p=>p.id!==-1).sort((a,b)=>priority(b)-priority(a))
    const riders=live.slice(0,5).map(p=>`<button class="busPair" data-watch="r${p.id}">
      <b>跟随${p.who.name} · ${p.kind}</b><small>${p.label}</small></button>`).join('')
    const cars=B.buses(s.now,n).map(p=>{
      const used=moving.filter(a=>(a.point.run||a.point.boarding)===p.run.id).length
      return `<button class="busPair" data-watch="b${p.run.id}"><b>跟车 · ${p.run.vehicle}</b>　${p.open?'停靠中':'开往'+p.target.title}
        <span class="busLoad">${used===B.capacity?'满座':'余 '+(B.capacity-used)+' 座'}</span></button>`
    }).join('')
    const locals=B.near[n].filter(l=>!l.show&&l.from===n&&(data.extended||l.id<B.directCount))
    const shows=[...new Set(data.shows.map(id=>B.riders[id].show))]
    return `<section class="busSchedule" data-station="${n}"><div class="busHead"><b>${z.name}　${clock(s.now)}</b>
      <small>免费 · 每车 ${B.capacity} 座 · 每 12 分钟一班 · 停站 1 分钟</small></div>
      ${s.player.trip?.run?'<button data-watch="me" class="primary">跟随我的行程</button>'+itinerary(s.player.trip,s.now):''}
      <div class="busGrid">${rows.map(({line,stop,end,depart,last,run})=>{
        const waiting=queue.filter(p=>p.point.on===stop.id&&(!run||p.point.direction===run.dir)).length
        return `<button data-line="${line.id}" data-zone="${n}">
        <b>${line.id} 往${C.zones[end.zone].name}</b>
        <strong>${depart===null?'已收班':clock(depart)}</strong>
        <small>${stop.title}<br>末班 ${clock(last)}${waiting?' · '+waiting+' 人等':''}</small></button>`
      }).join('')}</div>
      ${cars}<b>正在路上的街坊 · ${live.length} 人</b>
      ${riders||'<small>这会儿没人赶车。可以先看看通勤表。</small>'}
      ${shows.map(site=>{
        const id=data.shows.find(i=>B.riders[i].show===site),l=B.riders[id]
        const ids=data.shows.filter(i=>B.riders[i].show===site)
        const table=B.shifts(rain,data)
        const focus=ids.find(i=>table[i].home.night||table[i].home.legs.some(a=>a.missed))??id
        return `<button data-commuter="${focus}" class="busPair">${C.sites[site].title} · ${clock(l.end)} 散场
        <small>${ids.length} 人结伴看戏 · 看${B.riders[focus].worker.name}怎么回家 ›</small></button>`
      }).join('')}
      <b>跨区通勤表</b>
      ${(locals.length?locals:[B.links[0],B.links[1],B.links[B.directCount]]).map(l=>`<button class="busPair" data-commuter="${l.id}">${l.worker.name}
        <small>${C.zones[l.from].name} → ${C.zones[l.to].name}　${l.axis==='hv'?'换乘一次':'直达'} ›</small></button>`).join('')}
      <button data-action="directory">换个街区</button></section>`
  }
  root.BayBusView={mount,entities,draw,target,board,detail,option,itinerary,linesOf,diagram,overlay}
})(globalThis)
