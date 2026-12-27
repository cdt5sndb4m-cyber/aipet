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
    const player=w.ix===undefined?w:C.appearance(w.ix)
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
  function entities(n,t,rain,network,player){
    const moving=B.movement(t,rain,network,player),items=[]
    for(const axis of ['h','v']){
      const l=B.lineFor(n,axis),stop=C.stops[axis+n]
      items.push({key:axis+n,x:stop.x+(axis==='h'?78:108),y:stop.y+(axis==='h'?77:36),
        click:`data-bus="${n}"`,art:()=>shelter(l,n)})
    }
    for(const b of B.buses(t,n)){
      const list=moving.filter(p=>p.point.run===b.run.id)
      const tag=list.map(p=>p.who.ix===undefined?'我':p.who.name)
      const name=tag.length?tag.slice(0,2).join(' · ')+(tag.length>2?' 等'+tag.length+'人':''):''
      items.push({...b,key:b.run.id+'/'+Number(b.open)+'/'+name,click:`data-watch="b${b.run.id}"`,
        art:()=>coach(b,list)+(name?badge(name,b.vertical?-136:-109,true):'')})
    }
    const queues=new Map()
    for(const p of moving){
      const q=p.point
      if(q.mode==='ride'||C.area(q)!==n)continue
      const who=p.id===-1?{...p.who,id:'player'}:B.actor(p.who)
      const standing=q.mode==='wait'
      const lane=queues.get(p.trip.on)||0
      if(standing)queues.set(p.trip.on,lane+1)
      const tag=p.id===-1?'我':who.name
      const title={wait:'等车',board:'上车',alight:'下车'}[q.mode]
      items.push({x:q.x-(standing?lane*62:0),y:q.y,key:'npc'+p.id+q.mode+!!q.left,
        click:`data-watch="${p.id===-1?'me':'r'+p.id}"`,
        art:()=>BayMotion.draw(who,{task:standing?'wait':'approach',left:!!q.left}).replace('<svg ','<svg x="-31" y="-71" width="62" height="76" ')+
          badge(tag+(title?' · '+title:''),3,p.id===-1)})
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
  function mount(el,n,now,rain,data,player){
    const cache={}
    const update=()=>draw(el,n,entities(n,now(),rain,data,player),cache)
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
      const l=B.links[Number(value.slice(1))]
      if(!l||!s.groceries)return
      const a=B.activity(l,t,rain,B.snapshot(s.groceries))
      if(a)return {point:a.point||C.sites[a.site],text:l.worker.name+' · '+a.label}
    }
  }
  function option(s,to){
    const p=s.player
    if(p.trip||p.busy||!s.groceries)return ''
    const trip=B.plan(p.site,to,s.now,BayWorld.weather(s)==='雨')
    if(!trip)return ''
    const road=B.byRun.get(trip.run)
    return `<div class="busOffer">
      <b>${road.line} 路 · ${clock(trip.until)} 到达</b>
      <small>走 ${trip.wait-s.now} 分钟到${C.stops[trip.on].title}，${clock(trip.leave)} 发车</small>
      <small>${clock(trip.off)} 在${C.stops[trip.exit].title}下车，再走 ${trip.until-trip.off-1} 分钟</small>
      <button data-ride="${to}" data-run="${trip.run}">乘公交出发 · 共 ${trip.until-s.now} 分钟</button></div>`
  }
  function detail(s,l){
    const data=B.snapshot(s.groceries),rain=BayWorld.weather(s)==='雨',now=s.now
    const {there,back,visit,home}=B.shifts(rain)[l.id]
    const a=B.activity(l,now,rain,data),r=s.groceries.transit.records[l.id]
    const track=a?.trip?`<button class="primary" data-watch="r${l.id}">跟随${l.worker.name} · ${a.kind}</button>`:''
    const row=(name,trip)=>`<div class="busLeg"><b>${clock(trip.since)}　${name}　·　${B.byRun.get(trip.run).line} 路</b>
      <small>${clock(trip.wait)} 到${C.stops[trip.on].title} → ${clock(trip.leave)} 发车</small>
      <small>${clock(trip.off)} 在${C.stops[trip.exit].title}下车 · ${clock(trip.until)} 到${C.sites[trip.to].title}</small></div>`
    return `<section data-roster="${l.id}" class="busSchedule"><div class="busHead"><b>${l.worker.name}　·　${a?.label||'本街区活动'}</b>
      <small>${C.zones[l.from].region} ${C.zones[l.from].name} → ${C.zones[l.to].region} ${C.zones[l.to].name}</small></div>
      ${track}${row('上班',there)}${row('回单位交班',back)}
      <button data-site="${l.friend.site}">工作地点 · ${C.sites[l.friend.site].title}</button>
      <b>搭班同事 · ${l.friend.name}　串门 ${r.count} 次</b>
      ${l.late?'<small>晚班结束太晚，今天不安排串门。</small>':data.visits.includes(l.id)?row('串门',visit)+row('回家',home):'<small>今天还没有约好串门。</small>'}
      <button data-room="${l.friend.room}">看${l.friend.name}家 · ${C.doors[l.friend.room].door} 室</button>
      <button data-bus="${l.from}">返回公交站</button></section>`
  }
  function board(s,n){
    const z=C.zones[n],rows=B.upcoming(n,s.now),rain=BayWorld.weather(s)==='雨'
    const data=B.snapshot(s.groceries),moving=B.movement(s.now,rain,data)
    const live=moving.sort((a,b)=>Number(b.kind==='串门')-Number(a.kind==='串门')||
      Number(B.links[b.id].from===n)-Number(B.links[a.id].from===n))
    const riders=live.slice(0,4).map(p=>`<button class="busPair" data-watch="r${p.id}">
      <b>跟随${p.who.name} · ${p.kind}</b><small>${p.label}</small></button>`).join('')
    const cars=B.buses(s.now,n).map(p=>`<button data-watch="b${p.run.id}">跟车 · ${p.run.vehicle}　${p.open?'停靠中':'开往'+p.target.title}</button>`).join('')
    const locals=B.near[n].filter(l=>l.from===n)
    return `<section class="busSchedule" data-station="${n}"><div class="busHead"><b>${z.name}　${clock(s.now)}</b>
      <small>免费 · 每 12 分钟一班 · 停站 1 分钟</small></div>
      ${s.player.trip?.run?'<button data-watch="me" class="primary">跟随我的行程</button>':''}
      <div class="busGrid">${rows.map(({line,stop,end,depart,last})=>`<button data-line="${line.id}" data-zone="${n}">
        <b>${line.id} 往${C.zones[end.zone].name}</b>
        <strong>${depart===null?'已收班':clock(depart)}</strong>
        <small>${stop.title}<br>末班 ${clock(last)}</small></button>`).join('')}</div>
      ${cars}<b>正在路上的街坊 · ${live.length} 人</b>
      ${riders||'<small>这会儿没人赶车。可以先看看通勤表。</small>'}
      <b>跨区通勤表</b>
      ${(locals.length?locals:[B.links[0],B.links[1]]).map(l=>`<button class="busPair" data-commuter="${l.id}">${l.worker.name}
        <small>${C.zones[l.from].name} → ${C.zones[l.to].name}　查看班次 ›</small></button>`).join('')}
      <button data-action="directory">换个街区</button></section>`
  }
  root.BayBusView={mount,entities,draw,target,board,detail,option}
})(globalThis)
