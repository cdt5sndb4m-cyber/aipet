'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const C=require('../World/city')
const G=require('../World/groceries')
const B=G.transit
const site=n=>C.zones[n].market||'zhonglou1'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const dispatch=trips=>B.dispatch(trips.map(trip=>({trip})))
function checkContinuity(trip){
  const times=[trip.since,trip.until]
  for(const leg of trip.legs){
    times.push(leg.wait-.5,leg.wait,leg.leave-1,leg.leave-.5,leg.leave,leg.off,leg.off+1)
    for(let i=1;i<=leg.missed;i++)times.push(leg.leave-i*B.period-1,leg.leave-i*B.period)
  }
  if(trip.walk)times.push(trip.walk.at,trip.walk.wait??trip.walk.at)
  for(const t of times){
    const a=B.phase(trip,t-.00001),b=B.phase(trip,t)
    assert.ok(dist(a,b)<.03,'行程不连续 '+JSON.stringify({trip,t,a,b}))
  }
}

test('遍历全市 4032 个方向，比较两个换乘点的真实到达时间，雨天反推到岗',()=>{
  let direct=0,changes=0,shorter=0
  for(const z of C.zones)for(const y of C.zones){
    if(z.n===y.n)continue
    const a=site(z.n),b=site(y.n),t=480
    const options=[]
    for(const axis of ['h','v']){
      const same=axis==='h',via=same?(z.n&56)+(y.n&7):(y.n&56)+(z.n&7)
      if(via===z.n)continue
      let at=t,from=a
      for(const [cur,n,dest] of [[axis,z.n,via],[same?'v':'h',via,y.n]]){
        if(n===dest)continue
        const on=cur+n,exit=cur+dest
        at+=C.duration(C.route(from,on),false)
        const row=B.upcoming(n,at+1).find(q=>q.stop.id===on&&q.run.dir===Math.sign(dest-n))
        at=row.depart+row.line.step*Math.abs(dest-n)/(cur==='v'?8:1)
        from=exit
      }
      options.push(at+C.duration(C.route(from,b),false))
    }
    const trip=B.plan(a,b,t)
    assert.equal(trip.until,Math.min(...options))
    assert.equal(trip.legs.length,options.length)
    if(options.length===1)direct++
    else{changes++;if(options[1]<options[0])shorter++}
    const wet=B.plan(a,b,900,true,true)
    assert.ok(wet.until<=900)
    assert.equal(wet.legs.length,options.length)
    assert.equal(wet.wait-wet.since,C.duration(C.route(a,wet.on),true))
    assert.equal(wet.until-wet.legs.at(-1).off,1+C.duration(C.route(wet.legs.at(-1).exit,b),true))
  }
  assert.deepEqual([direct,changes],[896,3136])
  assert.ok(shorter>1000)
})

test('中途下车立刻释放座位。下游按真实到站先后排，上游在座的人不会被抢位',()=>{
  const from=site(0),start=480,first=B.plan(from,site(1),start)
  const long=B.plan(from,site(3),start)
  assert.equal(first.run,long.run)
  const reach=C.duration(C.route(site(1),'h1'),false)
  const join=early=>B.plan(site(1),site(4),first.off-early-reach)
  const a=join(1),b=join(5),c=join(6),d=join(2)
  const [later,early,firstIn,secondWait,...upstream]=dispatch([a,b,c,d,first,first,long,long,long,long])
  assert.ok(upstream.every(t=>t.run===first.run))
  assert.equal(firstIn.run,first.run)
  assert.equal(early.run,first.run)
  assert.deepEqual([firstIn.seat,early.seat],[1,2])
  assert.equal(later.leave,early.leave+B.period)
  assert.equal(secondWait.seat,1)
  assert.equal(later.seat,2)
  assert.deepEqual(later.ranks,[3,1])
  assert.equal(B.phase(later,early.leave).full,1)
  assert.equal(B.phase(later,early.leave).position,2)
  for(const trip of [later,early,firstIn,secondWait])checkContinuity(trip)
})

test('整车满员后顺延换乘。原先在第二站排队的乘客先走，刚到的人不能偷占下一程',()=>{
  const route=B.plan(site(0),site(62),480),[a,b]=route.legs
  const via=site(C.stops[b.on].zone)
  const arrive=b.wait-1
  const other=B.plan(via,site(62),arrive-C.duration(C.route(via,b.on),false))
  assert.equal(other.run,b.run)
  const [last,...earlier]=dispatch([route,...Array(B.capacity).fill(other)])
  assert.equal(last.run,a.run)
  assert.equal(last.legs[1].leave,b.leave+B.period)
  assert.equal(last.legs[1].missed,1)
  assert.ok(earlier.every(t=>t.run===b.run))
  const trips=dispatch(Array(B.capacity*2+1).fill(route))
  assert.equal(trips.at(-1).missed,2)
  assert.equal(trips.at(-1).legs[1].leave,b.leave+2*B.period)
  assert.equal(trips.at(-1).until,route.until+2*B.period)
  for(const trip of [...trips,last])checkContinuity(trip)
})

test('赶不上最后一次换乘时从下车处走，末班满座时从排队处走，收班后从剧院门口走',()=>{
  const from=site(0),to=site(63)
  const partial=B.homeward(from,to,1352)
  assert.equal(partial.legs.length,1)
  assert.ok(partial.night&&partial.until>1440)
  const walk=B.homeward(from,to,1415)
  assert.ok(walk.night&&!walk.legs.length)
  const last=B.plan(from,site(7),1361)
  const denied=dispatch(Array(B.capacity+1).fill(last)).at(-1)
  assert.ok(denied.night&&!denied.legs.length)
  assert.equal(denied.walk.stop,last.on)
  assert.equal(denied.walk.at,last.leave)
  assert.equal(B.phase(denied,last.leave-.1).mode,'wait')
  assert.equal(B.phase(denied,last.leave).mode,'night')
  const planned=B.plan(from,to,1325)
  const missed=dispatch(Array(B.capacity+1).fill(planned)).at(-1)
  assert.equal(missed.legs.length,1)
  assert.equal(missed.walk.stop,planned.exit)
  assert.ok(missed.night)
  for(const trip of [partial,walk,denied,missed])checkContinuity(trip)
})

test('真实散场客流有排队、有错过末班。跨日换天气、关服补算与逐分钟走完全程一致',()=>{
  const g=G.fresh(0),jump=structuredClone(g)
  const rain=t=>t>=1440&&t<2880
  let queued=0,denied=0,onFoot=0
  for(let d=0;d<3;d++){
    const base=d*1440
    G.advance(g,base+1439,rain)
    const data=B.snapshot(g),table=B.shifts(rain(base),data)
    const crossing=new Map()
    for(const id of data.shows){
      const l=B.riders[id],{home}=table[id]
      if(home.legs.some(a=>a.missed))queued++
      if(home.walk)denied++
      if(!home.run)onFoot++
      if(home.until<=1440)continue
      const a=B.activity(l,base+1439.99999,rain(base),data)
      crossing.set(id,{a,until:home.until-1440})
    }
    assert.ok(crossing.size)
    G.advance(g,base+1440,rain)
    const after=B.snapshot(g)
    assert.equal(after.trail.length,crossing.size)
    for(const [id,{a,until}] of crossing){
      const l=B.riders[id],t=base+1440
      const b=B.activity(l,t,rain(t),after)
      assert.ok(dist(a.point,b.point)<.01)
      assert.equal(b.point.mode,'night')
      assert.ok(B.activity(l,t+until-.5,rain(t),after))
      assert.equal(B.activity(l,t+until,rain(t),after),null)
      const visible=G.local({now:t,groceries:g},l.from,rain(t)).find(p=>p.id===l.worker.id)
      assert.ok(visible.transit&&!visible.site)
    }
    for(let i=1;i<180;i++)G.advance(g,base+1440+i,rain)
  }
  G.advance(jump,g.at,rain)
  assert.deepEqual(g,jump)
  assert.ok(queued&&denied&&onFoot)
})
