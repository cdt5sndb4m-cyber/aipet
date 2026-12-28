const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session'),C=E.city,G=E.groceries,B=G.transit
const at=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
test('16 条线路逐车验站，车辆在路面连续移动，停足一分钟才出发，折返不换车号',()=>{
  assert.equal(B.lines.length,16)
  assert.equal(Object.keys(C.stops).length,128)
  for(const l of B.lines)for(const r of l.runs){
    const seen=new Set()
    for(let j=0;j<8;j++){
      const k=r.dir>0?j:7-j,d=B.departure(r,k)
      const a=B.vehicle(r,d-1),b=B.vehicle(r,d-.25)
      assert.ok(a.open&&b.open)
      assert.equal(a.k,k)
      assert.equal(C.area(a),l.stops[k].zone)
      assert.equal(at(a,l.stops[k]),19)
      seen.add(a.station.id)
      const buses=B.buses(d-1,a.station.zone)
      assert.ok(buses.some(bus=>bus.run.id===r.id))
      assert.equal(new Set(buses.map(b=>b.run.vehicle)).size,buses.length)
      if(j<7){
        assert.equal(at(a,b),0)
        const p=B.vehicle(r,d+1)
        assert.ok(!p.open&&at(p,a)>100)
        const center=C.geography.between(a.station,a.target,1/(l.step-1))
        assert.equal(at(p,center),19)
      }
    }
    assert.equal(seen.size,8)
    if(r.next){
      const other=l.runs.find(q=>q.start===r.next&&q.dir===-r.dir)
      assert.equal(r.vehicle,other.vehicle)
      assert.ok(at(B.vehicle(r,r.next-1.0001),B.vehicle(other,r.next-1))<.01)
    }
  }
})
test('全市 310 名跨区街坊在晴雨两种路况下均能按时通勤、见到同事和返家',()=>{
  assert.equal(B.links.length,310)
  assert.equal(B.links.filter(l=>B.shifts(false)[l.id].there.legs.length===2).length,62)
  assert.equal(new Set(B.links.flatMap(l=>[l.worker.id,l.friend.id])).size,B.links.length*2)
  for(const rain of [true,false])for(const l of B.links){
    const {there,back,visit,home}=B.shifts(rain)[l.id]
    assert.notEqual(C.zones[l.from].ward,C.zones[l.to].ward)
    assert.ok(there.until<=l.worker.start&&back.until<=l.worker.end)
    assert.equal(there.from,l.worker.home)
    assert.equal(there.to,l.friend.site)
    assert.equal(back.from,there.to)
    assert.equal(back.to,l.worker.site)
    assert.ok(there.since<=l.worker.start-C.duration(C.route(l.worker.home,l.worker.site),rain))
    if(!l.late){
      assert.equal(visit.to,l.friend.home)
      assert.equal(visit.until+28,home.since)
      assert.equal(home.to,l.worker.home)
      assert.ok(home.until<1440)
    }else assert.equal(visit,null)
    for(const trip of [there,back,visit,home].filter(Boolean)){
      const {since,wait,leave,off,until}=trip
      assert.ok(since<wait&&wait<=leave-1&&leave<off&&off<until)
      const run=B.byRun.get(trip.run)
      assert.equal(B.phase(trip,since).mode,'access')
      assert.equal(B.phase(trip,leave-1).mode,'board')
      assert.equal(B.phase(trip,off).mode,'alight')
      assert.equal(B.phase(trip,off+1).mode,trip.legs.length>1?'transfer':'egress')
      for(const [i,a] of trip.legs.entries()){
        assert.ok(a.wait<=a.leave-1)
        if(i){
          const prev=trip.legs[i-1]
          assert.equal(a.on,B.change(prev.exit))
          assert.equal(a.wait-prev.off-1,C.duration(C.route(prev.exit,a.on),rain))
        }
        for(const t of [a.wait-.5,a.wait,a.leave-1,a.leave-.5,a.off,a.off+1]){
          assert.ok(at(B.phase(trip,t-.00001),B.phase(trip,t))<.01,'换乘跳点 '+a.run+' '+t)
        }
      }
      assert.equal(B.phase(trip,until).mode,'arrived')
      for(let t=leave-.5;t<off;t+=.25){
        const p=B.phase(trip,t),bus=B.vehicle(run,t)
        assert.equal(p.run,trip.run)
        assert.equal(at(p,bus),0)
      }
      for(const t of [since,wait-.5,wait,leave-1,leave-.5,leave,off,off+1,until])
        assert.ok(at(B.phase(trip,t-.00001),B.phase(trip,t))<.01,'换段不能跳过路程 '+trip.run+' '+t)
    }
  }
})
test('同一天跟拍曹沐然，单位交班、串门、回家都只有一个门牌。首日没见过同事不会去串门',()=>{
  const s=E.create(1,0,0,0)
  E.daily.setup(s)
  const l=B.links[1],w=l.worker,f=l.friend
  E.advance(s,1439)
  assert.deepEqual(B.snapshot(s.groceries).visits,[])
  function track(t){
    E.advance(s,1440+t)
    const q=B.snapshot(s.groceries),a=B.activity(l,s.now,false,q)
    const people=[...G.local(s,l.from,false),...G.local(s,l.to,false)]
    const bodies=people.filter(p=>p.id===w.id&&!p.transit)
    const travel=B.movement(s.now,false,q).filter(p=>p.who.id===w.id)
    assert.equal(bodies.length+travel.length,1)
    return {a,p:bodies[0],friend:people.find(p=>p.id===f.id)}
  }
  assert.equal(track(476).p.site,w.home)
  assert.equal(track(483).a.point.mode,'wait')
  assert.equal(track(485).a.point.mode,'board')
  assert.equal(track(490).a.point.mode,'ride')
  assert.equal(track(495).a.point.mode,'alight')
  assert.equal(track(496).a.point.mode,'egress')
  assert.equal(track(504).p.site,f.site)
  assert.equal(track(952).a.kind,'回单位交班')
  assert.equal(track(980).p.site,w.site)
  assert.equal(track(990).p.trip.to,C.zones[l.from].market)
  assert.equal(track(1143).a.point.mode,'wait')
  assert.equal(track(1146).a.kind,'串门')
  const {p,friend}=track(1158)
  assert.equal(p.room,f.room)
  assert.equal(friend.room,p.room)
  assert.equal(p.partner,friend.id)
  assert.equal(friend.partner,p.id)
  const r=s.groceries.transit.records[l.id]
  assert.equal(r.count,0)
  track(1168)
  assert.equal(r.count,1)
  assert.equal(track(1186).a.trip.from,f.home)
  assert.equal(track(1207).p.site,w.home)
  assert.equal(r.count,1)
})
test('错过关门时刻要候下一班，末班后无车，不同线不能伪造直达',()=>{
  const {worker:w,friend:f}=B.links[1]
  const trip=B.plan(w.home,f.site,477)
  assert.equal(trip.leave,486)
  const lastChance=B.plan(w.home,f.site,479)
  assert.equal(lastChance.run,trip.run)
  assert.equal(B.plan(w.home,f.site,480).leave,trip.leave+12)
  assert.equal(B.plan(w.home,f.site,1430),null)
  const across=B.plan('boli88',C.zones[9].market,480)
  assert.equal(across.legs.length,2)
  assert.notEqual(across.legs[0].run,across.legs[1].run)
  assert.equal(B.plan(w.home,w.site,480),null)
  assert.equal(B.buses(300,0).length,0)
  assert.ok(B.upcoming(1,1439).every(x=>x.depart===null))
})
test('街坊进食及两班车都满足才串门，缺餐取消，按分钟或跳日补算一致',()=>{
  const a=G.fresh(0),b=G.fresh(0)
  const until=1440*8+1200
  for(let t=1;t<=until;t+=11)G.advance(a,t)
  G.advance(a,until);G.advance(b,until)
  assert.deepEqual(a,b)
  const g=G.fresh(0)
  G.advance(g,1440+B.decision-1)
  const copy=structuredClone(g)
  G.advance(g,g.at+1)
  const l=B.links[B.snapshot(g).visits[0]]
  assert.ok(l)
  copy.rows[l.from].homes[l.worker.ix%27].lastMeal=-1
  G.advance(copy,copy.at+1)
  assert.ok(!B.snapshot(copy).visits.includes(l.id))
})
