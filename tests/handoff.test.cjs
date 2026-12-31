'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {advance}=require('../World/engine')
const E=require('../World/session')
const K=require('../tools/kitchen_samples.cjs')
const H=require('../World/handoff')
const crate=require('../World/crate')
const M=require('../World/motion')
const F=require('../World/faces')
const plan=E.dayPlan,C=E.city
const shop='boli66',warehouse='xingang70'
const route=K.walk(1410,shop)
const job=(type,time,topic)=>({type,time,id:'player',site:shop,...(topic?{topic}:{})})
const turn=job('turnHandle',1414),handle=[route,turn]
const signed=[...handle,job('readTag',2088)]
const world=(t,actions=[],seed=77,version=20)=>
  E.load(JSON.stringify({...JSON.parse(K.take(t,[K.avatar,...actions],version)),seed})).state

test('五分钟只推荐走得到并留出操作时间的地点，十五分钟允许从公寓写生',()=>{
  const town=world(800),before=E.save(town,true)
  const short=plan.choices(town,5),long=plan.choices(town,15)
  assert.equal(short.find(r=>r.kind==='meet').site,'boli92')
  assert.ok(!short.some(r=>r.kind==='sketch'))
  const page=long.find(q=>q.kind==='sketch')
  assert.deepEqual([page.site,page.walk,page.minutes],['boli88',0,12])
  assert.equal(E.save(town,true),before)
  assert.deepEqual(plan.choices(world(1411,[route]),5),[])
  assert.deepEqual(plan.choices(E.load(K.pair(1090)).state,15),[])
  const night=world(1410)
  const trip=plan.choices(night,5).find(q=>q.kind==='handle')
  assert.equal(trip.site,shop)
  assert.equal(trip.walk,2)
  assert.equal(trip.minutes,3)
  const waiting=plan.choices(world(1376),5).find(q=>q.kind==='handle')
  assert.deepEqual([waiting.walk,waiting.wait,waiting.minutes],[2,2,5])
  assert.ok(!plan.choices(world(358),5).some(q=>q.kind==='handle'))
  assert.match(plan.freightText(night,shop),/明天 06:00/)
  assert.ok(!plan.choices(night,15).some(q=>q.kind==='job'))
})

test('去便利店的两分钟里店员就会把这一批补足，短行程不让人白跑',()=>{
  const s=world(984,[],73)
  assert.ok(E.counter(s,shop).stock<=2)
  const arrival=E.presence.plan(s,shop).arrival
  assert.equal(arrival,986)
  assert.equal(s.floor.jobs[shop][0].end,arrival)
  assert.equal(plan.delivery(s,shop),null)
  assert.ok(!plan.choices(s,15).some(q=>q.kind==='job'))
  advance(s,arrival)
  assert.equal(E.counter(s,shop).stock,6)
})

test('19:00 抵达茶摊正好收摊，23:00 抵达仓库正好关门，一分钟之前仍可领货',()=>{
  const coast=world(1132,[K.walk(1050,'chaoxi15')])
  assert.match(plan.warning(coast,'dengshou5'),/19:00.*正好关门.*明天 09:00/)
  const ready=world(1375,[K.walk(1290,shop)])
  assert.equal(plan.warning(ready,warehouse),'')
  assert.equal(plan.delivery(ready,shop).collect,1379)
  const late=world(1376,[K.walk(1290,shop)])
  const q=plan.delivery(late,shop)
  assert.equal(q.arrive,1380)
  assert.equal(q.collect,1800)
  assert.equal(q.wait,420)
  assert.match(plan.warning(late,warehouse),/23:00.*正好关门/)
  assert.match(plan.freightText(late,shop),/23:00.*正好关门.*明天 06:00/)
  assert.equal(plan.counter(late,shop).wait,0)
  const before=world(1375,[K.walk(1290,shop),job('acceptJob',1375)])
  const offer=plan.choices(before,15).find(q=>q.kind==='job')
  assert.equal(offer.site,warehouse)
  assert.equal(offer.endAt,shop)
  assert.equal(offer.walk,8)
  const acts=[...before.commands.slice(1),K.walk(1375,warehouse),{type:'collect',site:warehouse,time:1379,id:'player'},K.walk(1379,shop),job('deliver',offer.finish)]
  assert.equal(world(offer.finish,acts).player.cash,65)
})
test('提手只在夜间到柜台时可翻，接单、箱子和货物各自结算',()=>{
  assert.throws(()=>world(1414,[turn]),/柜台/)
  assert.throws(()=>world(1414,[route,{...turn,site:warehouse}]),/柜台/)
  assert.throws(()=>world(1414,[...handle,turn]),/已经/)
  assert.throws(()=>world(1414,handle,77,19),/声明/)
  assert.throws(()=>world(1414,[route,job('readTag',1414)]),/字迹/)
  assert.throws(()=>world(1810,[route,job('turnHandle',1810)]),/收工/)
  assert.throws(()=>world(1411,[route,job('turnHandle',1411)]),/前往/)
  const twinned=world(1414,[route,job('acceptJob',1413),turn])
  assert.equal(twinned.player.errand.site,shop)
  assert.equal(twinned.player.errand.loaded,false)
  assert.equal(twinned.player.cash,60)
  assert.equal(twinned.floor.supply.held,0)
  assert.equal(twinned.player.blueBox.witness,C.onDuty(shop,1414).id)
  const afterMidnight=world(78,[K.walk(39,shop),job('turnHandle',78)])
  assert.equal(afterMidnight.player.blueBox.witness,C.onDuty(shop,78).id)
})
test('同一开局只有实际经手的蓝箱留下回音，不影响货架、周转金和店员工资',()=>{
  const a=world(1414,handle),b=world(1414,[route])
  for(const t of [1440,1800,1920,2084,2086,2087,2088,2089,2900,9*1440]){
    advance(a,t);advance(b,t)
    assert.deepEqual(a.floor,b.floor)
    assert.deepEqual(a.stores,b.stores)
    assert.deepEqual(a.events,b.events)
    assert.equal(a.player.cash,b.player.cash)
    assert.equal(b.player.blueBox,undefined)
    assert.equal(!!a.player.blueBox.wrapped,t>=2088)
    const phase=H.view(E,a).phase
    assert.equal(phase,t<2086?'waiting':t<2088?'carried':'letter')
    if(phase==='carried'){
      const status=E.daily.status(a,H.keeper)
      assert.equal(status.blueBox,true)
      assert.equal(status.task,t===2086?'carry':'place')
      const st={id:H.keeper.id,...F.staffLook(C.staff.indexOf(H.keeper))}
      const pixels=M.draw(st,{...status,indoors:true,subminute:22000})
      assert.match(pixels,/data-blue-crate/)
      assert.match(pixels,/data-counter-goods="2"/)
      assert.equal(pixels.includes('data-kitchen-joint="parcel"'),status.task==='place')
      assert.equal(pixels.includes('data-kitchen-joint="binding"'),status.task==='place')
      assert.ok(!E.daily.status(b,H.keeper).blueBox)
    }
  }
  assert.deepEqual(a.player.blueBox,{turned:1414,witness:'npc2',by:'npc1',batch:2084,units:2,wrapped:2088})
  assert.deepEqual(E.load(E.save(a,true)).state.player.blueBox,a.player.blueBox)
  const none=world(2300,handle,75)
  assert.equal(H.view(E,none).phase,'waiting')
  assert.throws(()=>world(2300,[...handle,job('readTag',2300)],75),/字迹/)
})
test('箱签可隔日再读，认人要本人回到柜台，迟到或看店铺信息不代替当面交谈',()=>{
  assert.throws(()=>world(2089,[...handle,job('boxThanks',2089,'cloth')]),/读读箱签/)
  assert.throws(()=>world(2088,[...signed,job('boxThanks',2088,'cloth')]),/忙完/)
  assert.throws(()=>world(2089,[...signed,job('boxThanks',2089,'other')]),/选择/)
  assert.throws(()=>world(2401,[...signed,job('boxThanks',2401,'cloth')]),/小姚在店里/)
  assert.throws(()=>world(2120,[...handle,K.walk(2090,'boli88'),job('readTag',2120)]),/柜台/)
  for(const topic of ['cloth','handle']){
    const path=[...signed,job('boxThanks',2089,topic)]
    const s=world(8*1440,path)
    for(const privacy of [true,false]){
      const b=E.load(E.save(s,privacy)).state.player.blueBox
      assert.deepEqual([b.wrapped,b.seen,b.met,b.topic],[2088,2088,2089,topic])
    }
    assert.throws(()=>world(2091,[...path,job('boxThanks',2091,topic)]),/已经/)
  }
  const later=world(7*1440,[...handle,job('readTag',7*1440)])
  assert.equal(later.player.blueBox.wrapped,2088)
  assert.equal(later.player.blueBox.seen,7*1440)
})
test('提手绕两颗固定铆钉翻转，在内外收起之间有抬起阶段',()=>{
  const start=crate.hinge(0),up=crate.hinge(.4),end=crate.hinge(1)
  assert.ok(start.y<257&&up.y<start.y-30&&end.y>290)
  assert.ok(start.left>end.left)
  assert.equal(crate.blueBox(0,false).includes('data-tape'),false)
  assert.equal(crate.blueBox(1,true).includes('data-tape'),true)
})
