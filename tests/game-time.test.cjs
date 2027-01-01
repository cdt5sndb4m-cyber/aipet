'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const K=require('../tools/kitchen_samples.cjs')
const C=E.real
function player(seed=77){
  const s=C.start(seed)
  E.command(s,K.avatar)
  return s
}
function replay(s){
  const copy=E.load(E.save(s,true)).state
  assert.deepEqual(copy,s)
  return C.resume(copy)
}

test('本地新档固定八点，旧档保留保存分钟、日期和在途进度，切时区不改日程',t=>{
  let device=Date.parse('2025-10-10T17:55:00Z')
  t.mock.method(Date,'now',()=>device)
  const s=player()
  assert.equal(s.now,480)
  assert.equal(C.label(s),'01月01日 08:00')
  device-=86400000*500
  assert.deepEqual(s,player())
  const file=K.take(482,[K.avatar,K.walk(480,'zhonglou1')])
  const saved=E.load(file).state
  C.resume(saved)
  assert.equal(saved.now,482)
  assert.equal(C.label(saved),'12月27日 08:02')
  device+=86400000*3000
  assert.equal(C.sync(saved),false)
  assert.equal(saved.now,482)
  assert.equal(saved.player.trip.until,487)
  const reloaded=replay(saved)
  C.finish(reloaded)
  assert.equal(reloaded.player.site,'zhonglou1')
  assert.equal(reloaded.now,487)
  replay(reloaded)
  const legacy=E.create()
  E.command(legacy,{type:'go',site:'zhonglou1'})
  const old=E.load(E.save(legacy,true)).state
  C.resume(old)
  assert.equal(old.now,legacy.now)
  E.command(old,K.avatar)
  replay(old)
})

test('前台计时使用单调时间，暂停、切后台、系统休眠和读档不补算',t=>{
  let ms=0
  t.mock.method(performance,'now',()=>ms)
  const s=player()
  const tick=(delta=1000,running=true)=>{ms+=delta;return C.tick(s,running)}
  tick(0)
  for(let i=0;i<6;i++)assert.equal(tick(),false)
  assert.equal(C.subminute(s),30000)
  C.setPace(s,'pause')
  tick(0)
  tick(3600000)
  assert.equal(s.now,480)
  assert.equal(C.subminute(s),30000)
  assert.equal(replay(s).timeline.pace,'pause')
  C.setPace(s,'fast')
  tick(0)
  assert.equal(tick(1500),true)
  assert.equal(s.now,481)
  tick(0,false)
  tick(50000,false)
  tick(3600000)
  tick(10000)
  assert.equal(s.now,481)
  assert.equal(C.subminute(s),0)
  assert.equal(tick(3000),true)
  assert.equal(s.now,482)
  const next=replay(s)
  assert.equal(next.timeline.pace,'fast')
  for(const pace of ['constructor','abc',null,1]){
    assert.throws(()=>C.setPace(s,pace))
    const data=JSON.parse(E.save(s))
    data.timeline.pace=pace
    assert.throws(()=>E.load(JSON.stringify(data)))
  }
  for(const at of [s.now-1,s.now,s.now+1441,1.5,Infinity,NaN])assert.throws(()=>C.skip(s,at))
  assert.equal(s.now,482)
})

test('步行即达、沿途走和重放得出同一个到场时刻、营业状态与居民位置',()=>{
  const s=player(),slow=player()
  const site='z2r0b20',to=E.presence.plan(s,site).arrival
  assert.ok(to-s.now>30)
  const walk={type:'depart',site}
  E.command(s,walk)
  assert.equal(s.now,to)
  assert.equal(s.player.site,site)
  assert.equal(s.player.trip,null)
  E.command(slow,{...walk,scenic:true})
  assert.ok(slow.player.trip)
  while(slow.now<to)C.skip(slow,slow.now+1)
  assert.deepEqual(s,slow)
  const copy=replay(s)
  E.command(copy,{type:'depart',site:'zhonglou1'})
  E.command(copy,{type:'sketch',site:'zhonglou1'})
  const end=copy.player.busy.until
  C.finish(copy)
  assert.equal(copy.now,end)
  assert.equal(copy.player.pages.length,1)
  assert.throws(()=>C.finish(copy))
  replay(copy)
})

test('转乘穿过晚高峰，按实际席位到站，错过末班走到次日仍可回放',()=>{
  const s=player(5),B=E.groceries.transit
  function ride(site){
    const route=B.plan(s.player.site,site,s.now,E.weather(s)==='雨')
    const slow=replay(s),go={type:'ride',run:B.code(route),site}
    E.command(slow,{...go,scenic:true})
    assert.ok(slow.player.trip)
    E.command(s,go)
    while(slow.player.trip)C.skip(slow,slow.now+1)
    assert.equal(s.player.site,site)
    assert.deepEqual(s,slow)
    replay(s)
  }
  C.skip(s,1080)
  ride(E.city.zones[15].source)
  assert.ok(s.now>=B.decision)
  C.skip(s,1358)
  ride(E.city.zones[9].market)
  assert.ok(s.now>1440)
})

test('长期友谊升级后的 v40 进度跨日仍按游戏分钟回放，前一份备份可单独恢复',()=>{
  const s=C.resume(require('../tools/resident_samples.cjs').all(1100))
  C.setPace(s,'pause')
  const change=E.prepareLife(s,'qwen','buddies')
  change.apply()
  C.skip(s,1440+480)
  assert.equal(JSON.parse(E.save(s,true)).version,40)
  assert.ok(replay(s).buddies)
  const old=C.resume(E.load(change.before).state)
  assert.equal(old.now,1100)
  assert.equal(old.timeline.pace,'pause')
  assert.equal(old.buddies,undefined)
})

test('带菜上门先到厨房，留出调火和饭桌时间，快进结算一次',()=>{
  const s=C.resume(E.load(K.pair(1068)).state)
  assert.ok(s.player.trip.potluck)
  const at=s.player.trip.until
  C.finish(s)
  assert.equal(s.now,at)
  assert.equal(s.player.busy.kind,'potluck')
  E.command(s,{type:'heat',heat:'low'})
  const end=s.player.busy.until
  C.finish(s)
  assert.equal(s.now,end)
  assert.equal(s.player.busy,null)
  replay(s)
})
