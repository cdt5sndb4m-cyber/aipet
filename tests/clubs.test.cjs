'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,all,advance,press,ask,chat,tell}=require('../tools/resident_samples.cjs')
const C=E.clubs
const toggle=(s,op)=>press(s,{type:'friendLife',op,id:'qwen'})
const load=raw=>E.load(raw).state
const copy=s=>load(E.save(s,true))
const prior=['mood','career','giving','buddies','shareDay','inspire']
const money=s=>s.floor.fund+s.player.cash+Object.values(s.actors).reduce((a,p)=>a+p.cash,0)+
  Object.values(s.floor.wallets).reduce((a,b)=>a+b,0)+s.floor.supply.cash.reduce((a,b)=>a+b,0)
function start(seed=1,ops=[...prior,'clubs']){
  const s=all(1100,[],{seed})
  for(const op of ops)toggle(s,op)
  return s
}
test('小圈子独立启用，不打开旧开关。升级分两步，普通与个人 v43 可重开，拒绝错误版本',()=>{
  for(const ops of [[],prior]){
    const s=start(1,ops)
    E.real.resume(s)
    E.real.setPace(s,'pause')
    const before=E.save(s,true),next=E.prepareLife(s,'qwen','clubs')
    assert.equal(next.before,before)
    assert.equal(s.clubs,undefined)
    next.apply();next.apply()
    assert.equal(E.save(s,true),next.after)
    assert.equal(JSON.parse(E.save(s)).version,43)
    assert.throws(()=>load(JSON.stringify({...JSON.parse(before),version:43})))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(next.after),version:42})))
    assert.throws(()=>toggle(s,'clubs'))
    if(!ops.length)assert.equal(s.influence,undefined)
    advance(s,19800)
    assert.ok(s.clubs.log.some(e=>e.type==='done'))
    assert.ok(equal(copy(s),s))
    assert.ok(equal(load(E.save(s)).clubs,s.clubs))
  }
})
test('同好须亲历才发起，邀请不等于入圈，婉拒和换人张罗都有记录',()=>{
  const s=start()
  advance(s,1861)
  assert.equal(s.clubs.groups.play,undefined)
  advance(s,1862)
  const g=s.clubs.groups.play
  assert.deepEqual(g.ids,['qwen','qianqian'])
  const game=s.events.find(e=>e.id===g.origin)
  assert.equal(game.kind,'play')
  assert.deepEqual(game.who,g.ids)
  advance(s,1935)
  assert.equal(g.offer.guest,'wenwen')
  assert.equal(C.belongs(s,'wenwen'),undefined)
  assert.match(C.answer(s,'wenwen'),/邀我.*还在想/)
  assert.ok(equal(s,copy(s)))
  advance(s,2222)
  assert.equal(g.plan.host,'wenwen')
  assert.deepEqual(g.ids,['qwen','qianqian','wenwen'])
  assert.match(ask(s,'wenwen','club'),/我来张罗.*还没跟大家/)
  advance(s,5100)
  assert.ok(s.clubs.log.some(e=>e.type==='pass'&&e.ids[1]==='glm'))
  assert.ok(!s.clubs.groups.pages.ids.includes('glm'))
  assert.throws(()=>ask(s,'wenwen','clubExit'))
  assert.throws(()=>ask(s,'wenwen','club','qwen.s1862'))
  assert.ok(equal(s,copy(s)))
})
test('四名成员只有三人同行。赴约中重开，末人到场前不算开始，35 分钟后只结算一次',()=>{
  const s=start()
  advance(s,10966)
  const t=s.clubs.trip,g=s.clubs.groups.play
  assert.equal(g.ids.length,4)
  assert.deepEqual(t.ids,['wenwen','gpt','shen'])
  assert.equal(t.met,undefined)
  assert.ok(t.rain)
  for(const id of t.ids)assert.equal(s.actors[id].outing,t)
  const replay=copy(s)
  advance(s,t.at)
  assert.equal(t.met,10970)
  assert.equal(t.end-t.met,35)
  assert.notEqual(E.weather(s),'雨')
  for(const id of t.ids){
    assert.equal(s.actors[id].mode,'outing')
    assert.equal(s.actors[id].place,'plaza')
    assert.equal(s.actors[id].next,t.end)
  }
  const key=E.pair('gpt','shen'),old=s.bonds[key]||0
  advance(s,t.end-1)
  assert.equal(g.count,0)
  assert.equal(g.last,undefined)
  advance(s,t.end)
  assert.equal(s.bonds[key],Math.min(100,old+1))
  assert.equal(g.count,1)
  assert.equal(s.clubs.trip,undefined)
  assert.equal(s.events.filter(e=>e.kind==='club').length,1)
  assert.deepEqual(g.last.hands,[0,1,1])
  assert.deepEqual(g.last.ids,t.ids)
  assert.match(g.last.result,/小问问胜出/)
  assert.equal(g.people.qianqian.attended,0)
  assert.match(C.answer(s,'qianqian'),/还没跟大家一起活动/)
  assert.match(C.answer(s,'wenwen'),/出了石头/)
  assert.match(C.answer(s,'gpt'),/出了剪刀/)
  advance(s,11036)
  advance(replay,11036)
  assert.ok(equal(s,replay))
  assert.ok(equal(s,copy(s)))
})
test('性格、未解矛盾、时间冲突和兴趣变化各自有依据。私下回答不写入圈内记录',()=>{
  const s=start()
  for(const [t,id,why,pattern] of [[7680,'qwen','clash',/没说开/],[12000,'qianqian','busy',/没腾出时间/],
    [19200,'shen','shift',/别的爱好/],[49440,'claude','pace',/三两个人/]]){
    advance(s,t-1)
    const g=C.belongs(s,id),m=g.people[id]
    if(why==='pace')assert.ok(m.crowd>=2)
    if(why==='busy')assert.ok(m.busy>=2)
    if(why==='shift')assert.ok(['play','pages','walk'].some(a=>C.interest(s,id,a)>=C.interest(s,id,g.kind)+2))
    if(why==='clash')assert.ok(m.friction!=null)
    advance(s,t)
    assert.equal(C.belongs(s,id),undefined)
    assert.equal(s.clubs.left[id].why,why)
    const event=s.clubs.log.find(e=>e.type==='leave'&&e.ids[0]===id)
    assert.doesNotMatch(C.update(s,event),pattern)
    assert.match(ask(s,id,'clubExit'),pattern)
    assert.ok(!s.clubs.log.some(e=>e.why))
  }
  assert.ok(equal(s,copy(s)))
})
test('暂停招新、筹备或已出发的行程。未出发的取消，已出发的只走完一次',()=>{
  for(const t of [1935,2230,10966]){
    const s=start()
    advance(s,t)
    const g=s.clubs.groups.play
    toggle(s,'pauseClubs')
    assert.equal(g.offer,undefined)
    assert.equal(g.plan,undefined)
    advance(s,t+3000)
    assert.equal(s.clubs.trip,undefined)
    assert.equal(g.count,t===10966?1:0)
    assert.equal(JSON.parse(E.save(s)).version,43)
    assert.ok(equal(s,copy(s)))
    toggle(s,'clubs')
    advance(s,t+5100)
    assert.ok(equal(s,copy(s)))
  }
})
test('玩家留言与私聊不会替居民入圈，公开记录不含玩家原文',()=>{
  const s=start(),b=start()
  advance(s,2020)
  tell(s,'qwen.s1862','沉香色的入圈信','qianqian')
  chat(s,'qwen','我们去月亮背面见')
  advance(s,12050)
  advance(b,s.now)
  assert.ok(equal(s.clubs,b.clubs))
  assert.doesNotMatch(JSON.stringify(s.clubs),/沉香色|月亮背面/)
  assert.doesNotMatch(E.save(s),/沉香色|月亮背面/)
  assert.ok(equal(load(E.save(s)).clubs,s.clubs))
})
test('三种子各 42 天，成员唯一、不能重复邀请、三到五人到齐，活动有凭据且守恒',()=>{
  const participants=new Set(),sizes=new Set(),kinds=new Set(),reasons=new Set()
  for(const seed of [1,8,17]){
    const s=start(seed),total=money(s),proofs=new Set(),seen=new Set()
    for(let d=1;d<=42;d++){
      advance(s,d*E.DAY+239)
      assert.equal(money(s),total)
      const k=s.clubs,groups=Object.values(k.groups),ids=groups.flatMap(g=>g.ids)
      assert.ok(k.log.length<=60&&groups.length<=3)
      for(const g of groups){
        assert.ok(g.ids.length>=2&&g.ids.length<=5)
        assert.deepEqual(Object.keys(g.people).sort(),g.ids.slice().sort())
        if(g.offer){
          assert.ok(g.ids.includes(g.offer.from))
          ids.push(g.offer.guest)
        }
        if(g.plan)assert.ok(g.ids.includes(g.plan.host))
      }
      assert.equal(ids.length,new Set(ids).size)
      for(const x of Object.values(k.left))reasons.add(x.why)
      for(const e of k.log){
        if(seen.has(e)||e.type!=='done')continue
        seen.add(e)
        assert.ok(!proofs.has(e.proof))
        proofs.add(e.proof)
        assert.ok(e.planned<e.met&&e.at===e.met+35&&e.at<=s.now)
        assert.ok(e.ids.length>=3&&e.ids.length<=5)
        assert.equal(e.ids.length,new Set(e.ids).size)
        for(const id of e.ids)participants.add(id)
        kinds.add(e.kind)
        sizes.add(e.ids.length)
      }
    }
    assert.ok(equal(s,load(E.save(s))))
  }
  assert.deepEqual([...sizes].sort(),[3,4,5])
  assert.equal(participants.size,16)
  assert.deepEqual([...kinds].sort(),['pages','play','walk'])
  for(const why of ['busy','clash','shift','pace'])assert.ok(reasons.has(why))
})
