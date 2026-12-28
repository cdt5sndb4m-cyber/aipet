'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {once}=require('node:events')
const {randomUUID}=require('node:crypto')
const C=require('../World/city')
const B=require('../World/transit')
const G=require('../World/groceries')
const D=require('../World/district')
const T=require('../server/town.cjs')
const {openWorld}=require('../server/world-store.cjs')
const {createServer,createRoom}=require('../server/plaza.cjs')
const {decide}=require('../server/guest.cjs')
const {defaults:look}=require('../World/faces')
const base=B.midnight(T.minute(Date.parse('2026-12-28T00:00:00Z')))
const ms=t=>T.wall(base+t)
const join=name=>({action:'join',name,coat:1,look})
const poll={action:'poll'}
const to=C.zones[63].market
const self=r=>r.members.find(m=>m.id===r.self)
const temp=t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bay-ride-'))
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
  return path.join(dir,'town.json')
}
function room(at,file){
  let now=ms(at)
  const players=randomUUID(),agents=randomUUID()
  const r=createRoom({players,agents,file,now:()=>now})
  const add=(name,bot=false)=>r.handle(bot?agents:players,join(name))
  const send=(p,data=poll)=>r.handle(p.session,data)
  return {add,send,clock:t=>{now=t}}
}

test('真实 HTTP 上的玩家和智能体同乘换乘，查询不占座，断线到站前仍在车上',async t=>{
  let now=ms(480)+23043
  const players=randomUUID(),agents=randomUUID()
  const server=createServer({players,agents,now:()=>now})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const post=async(key,data=poll,status=200)=>{
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/v1/room',{
      method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data)})
    const result=await response.json()
    assert.equal(response.status,status,result.error)
    return result
  }
  const a=await post(players,join('旅人')),b=await post(agents,join('旅伴'))
  for(const patch of [{until:1},{run:'201-E15'},{from:D.start},{seat:1},{now:1},{to:'boli88'},{to:'__proto__'}])
    await post(a.session,{action:'ride',to,...patch},400)
  await post(a.session,{action:'ride',to:'zhonglou9'},409)
  await post(a.session,{action:'ride',to,expected:'101-E10'},409)
  const request={action:'route',to}
  const {preview}=await post(a.session,request)
  assert.ok(D.check({site:null,trip:preview.trip}))
  assert.equal(self(await post(a.session,request)).trip,null)
  const first=await post(a.session,{action:'ride',to,invite:true,expected:preview.expected})
  assert.equal(self(first).site,null)
  const action=decide(await post(b.session),0)
  assert.deepEqual(action,{action:'follow',leader:a.self})
  const joined=await post(b.session,action)
  const [user,agent]=joined.members
  const {bus}=user.trip
  assert.equal(bus.legs.length,2)
  assert.equal(agent.role,'agent')
  assert.ok(joined.members.every(D.check))
  const invalid=structuredClone(user)
  invalid.trip.bus.legs[1].leave--
  assert.ok(!D.check(invalid))
  for(const [i,leg] of bus.legs.entries()){
    assert.equal(leg.run,agent.trip.bus.legs[i].run)
    assert.notEqual(leg.seat,agent.trip.bus.legs[i].seat)
    now=Math.ceil(T.wall(leg.wait))
    const waiting=await post(a.session)
    const line=waiting.town.transit.queue.filter(q=>[a.self,b.self].includes(q.id))
    assert.deepEqual(line.map(q=>q.position),[1,2])
    now=T.wall(leg.leave)
    const on=await post(a.session)
    const busNow=on.town.transit.vehicles.find(v=>v.run===leg.run)
    assert.ok(busNow.passengers.includes(b.self))
    assert.equal(busNow.free,B.capacity-busNow.passengers.length)
    const pos=D.point(self(on),now)
    assert.deepEqual([pos.x,pos.y],[busNow.x,busNow.y])
    assert.equal(on.town.transit.zone,C.area(pos))
    assert.doesNotMatch(JSON.stringify(on),/claim|tickets|session|private|contacts|password/)
    await post(a.session,{action:'say',text:'越站互动'},409)
    await post(b.session,{action:'ride',to},409)
    now=T.wall(leg.off+1)
    assert.equal(D.point(self(await post(b.session)),now).mode,i?'egress':'transfer')
  }
  now=user.trip.until-1
  assert.equal(self(await post(a.session)).site,null)
  now++
  const end=await post(b.session)
  assert.ok(end.members.every(m=>m.site===to&&!m.trip))
  assert.equal(end.events.filter(e=>e.kind==='arrive').length,2)
  assert.equal((await post(a.session)).events.filter(e=>e.kind==='arrive').length,2)
})

test('智能体可以自己查公共门牌并发起乘车邀请，无车时留在原地',()=>{
  const {add,send}=room(501)
  const player=add('舟客'),agent=add('乘客',true)
  const say={action:'say',text:'坐公交去'+C.sites[to].title}
  send(player,say)
  const choice=decide(send(agent),0)
  assert.deepEqual(choice,{action:'ride',to,invite:true})
  const r=send(agent,choice)
  assert.equal(self(r).trip.bus.legs.length,2)
  const closed=room(1430)
  const p=closed.add('舟客'),b=closed.add('乘客',true)
  closed.send(p,say)
  assert.equal(decide(closed.send(b),0).action,'say')
  assert.throws(()=>closed.send(b,choice),/赶不上/)
  assert.equal(self(closed.send(b)).site,D.start)
})

test('联机来宾赶到末站时车已满，次日零点仍在步行，不按最初预估误判为离线',()=>{
  const {add,send,clock}=room(1100)
  const m=add('晚归人',true)
  const theatre=C.zones[15].source,target=C.zones[9].market
  const out=self(send(m,{action:'ride',to:theatre})).trip
  clock(out.until)
  assert.equal(self(send(m)).site,theatre)
  for(let at=out.until+60000;at<ms(1358);at+=60000){clock(at);send(m)}
  clock(ms(1358))
  const back=self(send(m,{action:'ride',to:target}))
  assert.ok(back.trip.bus.walk?.missed&&back.trip.until>ms(1440))
  assert.ok(D.check(back))
  for(const now of [ms(1366),ms(1439),ms(1440),back.trip.until-1]){
    clock(now)
    const actor=self(send(m))
    assert.equal(actor.site,null)
    assert.equal(actor.trip.until,back.trip.until)
    assert.equal(D.point(actor,now).mode,'night')
  }
  clock(back.trip.until)
  assert.equal(self(send(m)).site,target)
})

test('来宾先排队再上车，前排退出让位，晚到的人不能挤走已登车的乘客',()=>{
  const {add,send,clock}=room(480)
  const members=[]
  for(let i=0;i<9;i++){
    const m=add('队员'+i,i%2)
    members.push(m);send(m,{action:'ride',to})
  }
  const frame=()=>send(members.at(-1))
  const start=frame().members
  assert.equal(start[5].trip.bus.missed,0)
  assert.equal(start[6].trip.bus.missed,1)
  const first=start[0].trip.bus
  clock(T.wall(first.wait))
  assert.equal(frame().town.transit.queue.length,9)
  send(members[0],{action:'leave'})
  assert.equal(self(send(members[6])).trip.bus.missed,0)
  clock(T.wall(first.leave))
  const on=frame(),car=on.town.transit.vehicles.find(v=>v.run===first.run)
  assert.equal(new Set(car.seats).size,B.capacity)
  assert.equal(car.free,0)
  assert.equal(on.town.transit.queue.length,2)
  assert.deepEqual(on.town.transit.queue.map(a=>a.missed),[1,1])
  send(members[2],{action:'leave'})
  assert.equal(self(frame()).trip.bus.leave,first.leave+B.period)
  clock(T.wall(first.leave+B.period))
  assert.equal(D.point(self(frame()),T.wall(first.leave+B.period)).mode,'ride')
})

test('房间满员时按申请顺序同刻排队，四班车逐一发出，换乘后地图、排号和座号一致',()=>{
  const {add,send,clock}=room(480)
  const riders=Array.from({length:24},(_,i)=>add('同游'+i,i%2)).reverse()
  for(const m of riders)send(m,{action:'ride',to})
  const frame=(m,t)=>{
    clock(T.wall(t))
    const r=JSON.parse(JSON.stringify(send(m)))
    assert.ok(r.members.every(D.check))
    return r
  }
  const initial=send(riders[0])
  const plans=riders.map(m=>initial.members.find(p=>p.id===m.self).trip.bus)
  const times=new Set()
  for(const [i,bus] of plans.entries()){
    assert.equal(bus.legs.length,2)
    assert.equal(bus.missed,Math.floor(i/B.capacity))
    assert.equal(bus.leave,plans[0].leave+bus.missed*B.period)
    for(const a of bus.legs)for(const t of [a.wait,a.leave-.8,a.leave,a.off,a.off+1])times.add(t)
  }
  for(const t of [...times].sort((a,b)=>a-b)){
    const r=frame(riders.at(-1),t),data=r.town.transit
    const people=B.movement(t,false,data,null,r.members)
    const seats=new Set()
    for(const {point:q} of people){
      assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.y))
      if(!q.run&&!q.boarding)continue
      const seat=[q.run||q.boarding,q.seat].join('/')
      assert.ok(!seats.has(seat),seat)
      seats.add(seat)
    }
    const line=data.queue.filter(q=>q.stop===plans[0].on)
    const expected=riders.filter((m,i)=>t>=plans[i].wait&&t<plans[i].leave-1)
    assert.deepEqual(line.map(q=>q.id),expected.map(m=>m.self))
    for(const [i,q] of line.entries()){
      assert.equal(q.position,i+1)
      assert.equal(q.waiting,line.length)
      assert.equal(people.find(a=>a.id===q.id).point.position,q.position)
    }
    for(const {id,point:q} of people.filter(a=>a.guest&&a.point.mode==='wait'&&a.point.leg===1)){
      const batch=riders.filter((m,i)=>t>=plans[i].legs[1].wait&&t<plans[i].legs[1].leave-1)
      assert.equal(q.position,batch.findIndex(m=>m.self===id)+1)
    }
  }
  assert.ok(frame(riders.at(-1),plans.at(-1).until).members.every(m=>m.site===to))
})

test('满载来宾经过知行，钱清川只能改乘下一班，重启保留已经错过的车次',t=>{
  const file=temp(t),{add,send,clock}=room(462,file),l=B.links[267]
  const group=Array.from({length:B.capacity},(_,i)=>add('街坊'+i,i%2))
  const baseline=B.shifts(false)[l.id].there
  for(const m of group)send(m,{action:'ride',to:C.zones[7].market})
  const original=baseline.legs[1]
  assert.equal(original.on,'h5')
  clock(ms(original.leave))
  const r=send(group[0]),data=r.town.transit
  const trip=B.shifts(false,data)[l.id].there
  assert.equal(trip.legs[0].run,baseline.run)
  assert.equal(trip.legs[1].leave,original.leave+B.period)
  assert.equal(B.activity(l,base+original.leave,false,data).point.full,1)
  const raw=fs.readFileSync(file,'utf8')
  for(const p of group)assert.ok(!raw.includes(p.session)&&!raw.includes(p.self))
  assert.doesNotMatch(JSON.stringify(data),/tickets|claims|_201|records/)
  const snap=openWorld(file,ms(original.leave))
  const again=B.shifts(false,B.snapshot(snap.state.groceries))[l.id].there
  assert.deepEqual(again,trip)
  snap.tick(ms(1440))
  assert.equal(snap.state.groceries.transit.tickets.length,0)
})

test('来宾挤满剧院末班车，远程街景与服务器对夜归、座号和整支队伍的判断相同',()=>{
  const g=G.fresh(1356),from=C.zones[15].source,to=C.zones[9].market
  const plan=B.plan(from,to,1356.2)
  const before=B.shifts(false,B.snapshot(g))
  for(let i=0;i<B.capacity;i++)B.book(g,plan)
  const data=B.snapshot(g),server=B.shifts(false,data)
  const wire=JSON.parse(JSON.stringify(data)),remote=B.shifts(false,wire)
  const missed=data.shows.filter(i=>before[i].home.seat&&!server[i].home.legs.length)
  assert.ok(missed.length)
  for(const id of data.shows){
    assert.deepEqual(remote[id].home,server[id].home)
    if(missed.includes(id)){
      assert.equal(remote[id].home.seat,undefined)
      assert.equal(B.activity(B.riders[id],plan.leave,false,wire).point.mode,'night')
    }
  }
  assert.ok(!('tickets' in wire))
})

test('社区 v5 保留搭班记录，新增岗位从次日开放，伪造调度记录时拒绝覆盖文件',t=>{
  const file=temp(t),s=T.fresh(ms(0))
  T.advance(s,ms(1440+1150))
  const d=s.groceries.transit
  s.version=5
  s.groceries.transit={start:d.start,records:d.records.slice(0,B.directCount)}
  fs.writeFileSync(file,JSON.stringify(s))
  const out=openWorld(file,ms(1440+1150))
  const g=out.state.groceries
  assert.equal(out.state.version,7)
  assert.equal(g.transit.routesAt,base+2880)
  assert.deepEqual(g.transit.records.slice(0,B.directCount),s.groceries.transit.records)
  assert.equal(B.snapshot(g).extended,false)
  out.tick(ms(2880+455))
  assert.equal(B.snapshot(g).extended,true)
  assert.ok(B.activity(B.links[248],g.at,false,B.snapshot(g)))
  g.transit.tickets.push({on:'v0',exit:'h3',wait:455})
  const corrupt=JSON.stringify(out.state)
  fs.writeFileSync(file,corrupt)
  assert.throws(()=>openWorld(file,ms(2880+456)),/记录无效/)
  assert.equal(fs.readFileSync(file,'utf8'),corrupt)
})

test('回单位交班遇到满座，工资、赶集、结账和做饭全部等实际到场，离线补算相同',()=>{
  const g=G.fresh(930),l=B.links[250],w=l.worker,i=w.ix%27
  for(let j=0;j<B.capacity;j++)B.book(g,B.plan(D.start,C.zones[3].market,930))
  const old=structuredClone(g),due=B.shifts(false,B.snapshot(g))[l.id].back.until
  assert.ok(due>w.end)
  const purse=g.rows[l.from].homes[i]
  const see=t=>{
    G.advance(g,t)
    return G.local({groceries:g,now:t},l.from,false)[i]
  }
  assert.equal(see(w.end).mode,'egress')
  assert.equal(purse.wages,0)
  const z=C.zones[l.from]
  assert.equal(see(due).trip.from,w.site)
  assert.ok(purse.wages)
  const market=due+C.duration(C.route(w.site,z.market),false)
  assert.equal(see(market).site,z.market)
  assert.equal(purse.lastTry,-1)
  see(market+2)
  assert.equal(purse.lastTry,market+2)
  const home=due+34+C.duration(C.route(z.market,w.home),false)
  assert.equal(see(home-1).trip.to,w.home)
  assert.equal(see(home).site,w.home)
  see(1439);G.advance(old,1439)
  assert.deepEqual(old,g)
  assert.ok(G.valid(g,g.at,false))
})
