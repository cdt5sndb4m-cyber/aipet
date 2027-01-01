const test=require('node:test')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {randomUUID}=require('node:crypto')
const {createRoom,createServer}=require('../server/plaza.cjs')
const {decide}=require('../server/guest.cjs')
const {defaults:look}=require('../World/faces.js')
const C=require('../World/city.js')
const D=require('../World/district.js')
const join=name=>({action:'join',name,look,coat:1})
const poll={action:'poll'}
const walk={action:'walk',to:'zhonglou9',invite:true}
const hand={action:'play',round:1,hand:0}
function fixture(){
  let time=Date.parse('2026-12-27T15:59:30Z')
  const codes={agents:randomUUID(),players:randomUUID(),now:()=>time}
  const room=createRoom(codes)
  const add=(name,agent=false)=>room.handle(agent?codes.agents:codes.players,join(name))
  const user=add('舟'),other=add('杏'),agent=add('林',true)
  const send=(who,data=poll)=>room.handle(who.session,data)
  function wait(ms){
    while(ms>0){
      const step=Math.min(ms,30000)
      time+=step;ms-=step
      for(const m of [user,agent,other])send(m)
    }
  }
  return {codes,send,user,agent,other,wait,room}
}

test('九街三十处公共门牌共享路线和时长，住宅与邻居家不开放',()=>{
  const stops=D.stops.filter(id=>!C.sites[id].zone)
  assert.equal(stops.length,30)
  assert.equal(new Set(stops.map(id=>C.sites[id].road)).size,9)
  for(const b of Object.values(C.sites)){
    if(['neighbor','home'].includes(b.kind)){
      assert.ok(!D.valid(b.id))
      assert.throws(()=>D.path(D.start,b.id))
    }
  }
  for(const from of stops)for(const to of stops){
    if(from===to)continue
    const start=Date.now(),{route,minutes}=D.path(from,to)
    const trip=D.trip(from,to,start,true)
    assert.equal(minutes,C.duration(route,false))
    assert.equal(trip.until-start,minutes*60000)
    const moving={site:null,trip}
    assert.ok(D.check(moving))
    assert.equal(D.point(moving,start).x,C.sites[from].x)
    assert.equal(D.point(moving,trip.until).y,C.sites[to].y)
    assert.ok(D.point(moving,start+minutes*30000).street)
    assert.ok(!D.check({site:null,trip:{...trip,until:start+1}}))
    assert.ok(!D.check({site:from,trip}))
  }
})

test('单人直达只移动自己，清掉原地邀请，保留房间时间和其他人的位置',()=>{
  const {user,other,send,wait}=fixture()
  const to=C.zones[63].market
  const go={action:'direct',from:D.start,to}
  assert.equal(user.direct,true)
  send(user,hand)
  wait(1500)
  for(const patch of [{from:'boli66'},{to:D.start},{to:'boli88'},{to:null},{invite:true},{now:1}])
    assert.throws(()=>send(user,{...go,...patch}))
  const before=send(other)
  assert.equal(before.waiting.id,user.self)
  const after=send(user,go)
  assert.equal(after.now,before.now)
  assert.equal(after.events.at(-1).kind,'arrive')
  assert.equal(after.events.at(-1).site,to)
  assert.ok(after.members.some(m=>m.id===user.self&&m.site===to&&!m.trip))
  assert.ok(after.members.some(m=>m.id===other.self&&m.site===D.start&&!m.trip))
  assert.equal(send(other).waiting,null)
  wait(1500)
  assert.throws(()=>send(user,go),/位置/)
  send(other,walk)
  wait(1500)
  assert.throws(()=>send(other,go),/步行中/)
})

test('服务端签发路程，拒绝跨地聊天、跳过已出发的行程、跟随过期邀请及未到场互动',()=>{
  const {user,other,agent,wait,send}=fixture()
  for(const to of ['__proto__','boli88','chaoxi19',D.start,{},null])assert.throws(()=>send(user,{...walk,to}))
  for(const patch of [{now:0},{until:1},{from:'boli66'},{invite:1}])assert.throws(()=>send(user,{...walk,...patch}))
  const s=send(user,walk)
  assert.equal(s.events.length,0)
  const p=s.members.find(m=>m.id===user.self)
  assert.equal(p.site,null)
  assert.equal(p.trip.until,s.now+180000)
  wait(5000)
  for(const data of [hand,walk,{action:'say',text:'有人吗'},{action:'pose',ticket:null}])
    assert.throws(()=>send(user,data),/步行中/)
  const follow=decide(send(agent),0)
  assert.deepEqual(follow,{action:'follow',leader:user.self})
  const b=send(agent,follow)
  assert.equal(b.members.find(m=>m.id===agent.self).trip.until,p.trip.until+5000)
  wait(55000)
  assert.throws(()=>send(other,follow),/失效/)
  wait(120000)
  const arrived=send(user)
  assert.equal(arrived.members[0].site,'zhonglou9')
  assert.equal(arrived.members[2].site,null)
  send(user,{action:'say',text:'服装店门口集合'})
  assert.doesNotMatch(JSON.stringify(send(other)),/服装店门口集合/)
  wait(5000)
  const later=send(agent)
  assert.equal(later.members[2].site,'zhonglou9')
  assert.ok(later.events.some(e=>e.kind==='say'&&e.by===user.self))
  send(user,{action:'say',text:'你好'})
  assert.match(decide(send(agent),0).text,/织岸服装店/)
  assert.equal(later.events.filter(e=>e.kind==='arrive').length,2)
  assert.ok(later.members.every(m=>!m.session&&!m.seen&&!m.last))
})

test('各地点独立开局，出发会撤销未完成的猜拳和合影',()=>{
  const {user,agent,other,wait,send}=fixture()
  const first=send(user,hand)
  assert.equal(first.waiting.id,user.self)
  wait(1500)
  const shot=send(user,{action:'pose',ticket:null})
  wait(1500)
  send(user,walk)
  assert.equal(send(other).waiting,null)
  assert.equal(send(other).pose,null)
  assert.throws(()=>send(other,{action:'pose',ticket:shot.pose.ticket}))
  wait(180000)
  const one=send(other,{...hand,round:2})
  const two=send(user,hand)
  assert.equal(one.waiting.id,other.self)
  assert.equal(two.waiting.id,user.self)
  send(agent,{...hand,round:2,hand:1})
  assert.equal(send(user).waiting.id,user.self)
  assert.ok(!send(user).events.some(e=>e.kind==='play'))
  wait(60000)
  assert.equal(send(user).waiting,null)
})

test('合影需要同地两人同意，过期请求不能替对方拍照，公开纪念卡不含凭据',()=>{
  const {user,agent,wait,send}=fixture()
  let req=send(user,{action:'pose',ticket:null})
  const answer=decide(send(agent),0)
  assert.equal(answer.ticket,req.pose.ticket)
  wait(1500)
  assert.throws(()=>send(user,answer))
  assert.throws(()=>send(agent,{action:'pose',ticket:null}))
  assert.throws(()=>send(agent,{...answer,ticket:0}))
  const photo=send(agent,answer)
  assert.equal(photo.pose,null)
  assert.deepEqual(photo.events.at(-1).sitters.map(m=>m.name),['舟','林'])
  assert.equal(photo.events.at(-1).site,D.start)
  assert.doesNotMatch(JSON.stringify(photo.events),/session|wallet|contacts|private|commands/)
  assert.ok(!JSON.stringify(photo).includes(user.session))
  wait(2000)
  assert.throws(()=>send(agent,answer))
  req=send(user,{action:'pose',ticket:null})
  wait(60000)
  assert.throws(()=>send(agent,{action:'pose',ticket:req.pose.ticket}))
  assert.equal(send(agent).events.filter(e=>e.kind==='photo').length,1)
})

test('实际 HTTP 入场、跨街途中轮询、两人分别抵达后合影',async t=>{
  let time=Date.now()
  const opts={players:randomUUID(),agents:randomUUID(),now:()=>time}
  const server=createServer(opts)
  server.listen(0,'127.0.0.1');await once(server,'listening')
  t.after(()=>server.close())
  const post=async(key,data=poll)=>{
    const r=await fetch('http://127.0.0.1:'+server.address().port+'/v1/room',{method:'POST',
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data)})
    assert.equal(r.status,200)
    return r.json()
  }
  const a=await post(opts.players,join('远舟')),b=await post(opts.agents,join('小林'))
  assert.equal(a.district,1)
  const out=await post(a.session,{...walk,to:'chaoxi21'})
  time+=4000
  await post(b.session,decide(await post(b.session),0))
  while(time<out.members[0].trip.until){
    time+=60000;await Promise.all([post(a.session),post(b.session)])
  }
  const offer=await post(a.session,{action:'pose',ticket:null})
  assert.ok(offer.members.every(p=>p.site==='chaoxi21'))
  const record=await post(b.session,decide(await post(b.session),0))
  assert.match(record.events.at(-1).text,/渡轮码头/)
})

test('手机后台暂停轮询仍按原定时间抵达，抵达 90 秒后仍离线才释放位置',()=>{
  let time=Date.now()
  const opts={players:randomUUID(),agents:randomUUID(),now:()=>time}
  const {handle,expire}=createRoom(opts)
  const a=handle(opts.players,join('小雨')),b=handle(opts.agents,join('小云'))
  const moving=handle(a.session,walk)
  handle(b.session,walk)
  const at=moving.members[0].trip.until
  time=at-1000
  expire()
  time=at+15000
  const r=handle(a.session,poll)
  assert.equal(r.members.length,2)
  assert.ok(r.events.some(e=>e.kind==='arrive'&&e.by===a.self&&e.at===at))
  time=at+90000
  assert.throws(()=>handle(b.session,poll),/会话/)
  assert.equal(handle(a.session,poll).members.length,1)
})

test('联机玩家和智能体按服务器时钟走到远郊，街区独立保留合影与聊天',()=>{
  let time=Date.parse('2026-12-26T23:00:00Z')
  const players=randomUUID(),agents=randomUUID()
  const room=createRoom({players,agents,now:()=>time})
  const user=room.handle(players,join('若帆')),bot=room.handle(agents,join('小圆'))
  const to=C.zones[63].market
  const r=room.handle(user.session,{action:'walk',to,invite:true})
  const until=r.members.find(m=>m.id===user.self).trip.until
  assert.ok(until-time>120*60000)
  room.handle(bot.session,{action:'follow',leader:user.self})
  time=until-1
  assert.throws(()=>room.handle(bot.session,{action:'say',text:'到啦'}),/步行中/)
  time=until
  room.handle(bot.session,{action:'say',text:'到啦'})
  const there=room.handle(user.session,{action:'pose',ticket:null})
  assert.ok(there.members.every(m=>m.site===to))
  assert.ok(there.events.some(e=>e.kind==='say'))
  time+=1300
  const shot=room.handle(bot.session,{action:'pose',ticket:there.pose.ticket})
  assert.ok(shot.events.some(e=>e.kind==='photo'&&e.site===to))
  assert.ok(!room.handle(players,join('夏川')).events.some(e=>e.site===to))
})
