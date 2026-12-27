// 一年客流回归。使用独立内存世界，不读存档、不调设备时钟。
'use strict'
const assert=require('node:assert/strict')
const G=require('../World/groceries')
const B=G.transit
const rain=t=>Math.floor(t/1440)%5===1
const g=G.fresh(0,rain)
const counts={commutes:0,rides:0,changes:0,denials:0,nextBus:0,walk:0,midnight:0,
  shows:0,visits:0,maxQueue:0,delayed:0}
for(let day=0;day<365;day++){
  const base=day*1440
  G.advance(g,base+1439,rain)
  const data=B.snapshot(g),table=B.shifts(rain(base),data),seats=new Map()
  let later=0
  for(const l of B.riders){
    const {there,back,visit,home}=table[l.id]
    const trips=l.show?[]:[there,back]
    if(!l.show){
      counts.commutes++
      if(there.until>l.worker.start||back.until>l.worker.end)counts.delayed++
      assert.ok(there.until<back.since)
    }
    if(data.visits.includes(l.id)||data.shows.includes(l.id)){
      trips.push(visit,home)
      if(l.show)counts.shows++
      else counts.visits++
      assert.ok(visit.until<home.since)
    }
    for(const trip of trips){
      counts.rides+=trip.legs.length
      if(trip.legs.length===2)counts.changes++
      if(trip.night)counts.walk++
      if(trip.until>1440)later++
      if(trip.walk?.missed)counts.denials+=trip.walk.missed
      for(const a of trip.legs){
        assert.ok(a.seat>0&&a.seat<=B.capacity)
        const key=a.run+'/'+a.seat,slots=seats.get(key)||[]
        for(const [on,off] of slots)assert.ok(off<a.leave||a.off<on,'座位重叠 '+key)
        slots.push([a.leave,a.off])
        seats.set(key,slots)
        counts.maxQueue=Math.max(counts.maxQueue,Math.max(...a.ranks)+1)
        if(a.missed){counts.denials+=a.missed;counts.nextBus++}
      }
    }
  }
  G.advance(g,base+1440,rain)
  assert.equal(g.transit.trail.length,later)
  counts.midnight+=later
  if(day%30===0)assert.ok(G.valid(g,g.at))
}
assert.equal(counts.visits,g.transit.records.reduce((n,r)=>n+r.count,0))
assert.ok(counts.rides>0&&counts.changes>0&&counts.nextBus>0&&counts.midnight>0)
console.table(counts)

// 独立重开满员房间，比较客户端重建和服务端结果，再比较分段与整日补算。
const D=require('../World/district')
const C=require('../World/city')
const base=1440*21700
const stress={departures:0,transfers:0,denied:0,delayed:0,walks:0,legs:0}
for(const start of [304,420,462,480,810,930,1100,1129,1140,1154,1190,1280,1290,1310,1322,1331,1340,1351,1356,1360]){
  const town=G.fresh(base+start)
  const from=start===1356?C.zones[15].source:D.start
  const to=C.zones[start===1356?9:start===930?3:start===462||start>1335?7:63].market
  const plan=B.plan(from,to,base+start+.2)
  const tickets=plan?Array.from({length:24},()=>B.book(town,plan)):[]
  const stepped=structuredClone(town)
  G.advance(town,base+1439)
  for(let t=base+start+7;t<base+1439;t+=7)G.advance(stepped,t)
  G.advance(stepped,base+1439)
  assert.deepEqual(town,stepped,'离线结算有差异，出发分钟 '+start)
  const data=B.snapshot(town),table=B.shifts(false,data)
  const wire=B.shifts(false,JSON.parse(JSON.stringify(data)))
  const seats=new Set()
  function occupy(trip){
    for(const leg of trip.legs){
      for(let t=leg.leave-1;t<leg.off;t++){
        const key=[leg.run,leg.seat,t%1440].join('/')
        assert.ok(!seats.has(key),'座位重叠 '+key)
        seats.add(key)
      }
      stress.legs++
    }
  }
  for(const [id,q] of table.entries()){
    assert.deepEqual(wire[id],q,'客户端班表有差异 '+start+' / '+id)
    if(q.back?.until>B.links[id]?.worker.end)stress.delayed++
    if(q.there){occupy(q.there);occupy(q.back)}
    if(data.visits.includes(id)||data.shows.includes(id)){occupy(q.visit);occupy(q.home)}
  }
  for(const claim of tickets){
    const trip=B.resolve(town,plan,claim)
    assert.ok(D.check({trip:D.ride(trip,Math.round((trip.since-480)*60000)),site:null}))
    occupy(trip)
    stress.departures++
    if(trip.legs.length>1)stress.transfers++
    if(trip.legs.some(l=>l.missed))stress.denied++
    if(trip.night)stress.walks++
  }
  assert.ok(G.valid(town,town.at,false))
  G.advance(town,base+1440)
  assert.ok(G.valid(town,town.at,false))
  assert.equal(town.transit.tickets.length,0)
}
assert.ok(stress.transfers&&stress.denied&&stress.walks&&stress.delayed)
console.table(stress)
