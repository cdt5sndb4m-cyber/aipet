'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {advance}=require('../World/engine')
const E=require('../World/session')
const K=require('../tools/kitchen_samples.cjs')
const X=require('../World/supply')
const cards=require('../World/kitchen')
const home='boli88'
const order=(time,price)=>({type:'pickup',id:'player',site:home,time,expected:'时蔬篮/'+price})
const both=[order(90,3),order(91,4)]
const run=(t,changes=both,version=20)=>E.load(K.take(t,[K.avatar,...changes],version)).state
function balanced(s){
  const x=s.floor.supply,q=X.locker(x)
  assert.equal(X.valid(x,s.now,true),true,'invalid stock at '+s.now)
  const vehicles=x.truck?.lots.filter(l=>l.kind===0).reduce((n,l)=>n+l.units,0)||0
  const shops=Object.values(x.bins).reduce((n,b)=>n+b.stock[0],0)
  assert.equal(x.harvested[0]+3+2,x.origin[0]+x.reserve[0]+vehicles+shops+x.used[0]+x.depot+x.held+q.stock+q.sold)
  assert.ok(q.stock+q.next<=2)
}

test('公寓夜里能取上批菜，不挪仓库的三包谷蔬，取菜按不同存量逐篮计价',()=>{
  const s0=run(92,[]),s=run(92)
  const x=s.floor.supply
  assert.equal(x.depot,3)
  assert.deepEqual(x.harvested,[0,0])
  assert.equal(s.player.greens,2)
  assert.equal(s.player.cash,53)
  assert.equal(s.floor.fund,s0.floor.fund+7)
  assert.deepEqual(s.player.items.map(r=>[r.price,r.farm,r.delivered]),[[3,'yunshang12',null],[4,'yunshang12',null]])
  assert.deepEqual(X.locker(x),{stock:0,sold:2,sales:7,price:0,next:0,loaded:false,until:null,first:null})
  assert.match(cards.doorstep(s0),/楼下菜柜余 2 篮/)
  assert.match(cards.doorstep(s),/随身 2 篮/)
  assert.equal(X.locker(X.fresh(0,false)),null)
  balanced(s0);balanced(s)
  assert.equal(JSON.parse(E.save(s0)).version,18)
  assert.equal(JSON.parse(E.save(s)).version,20)
})

test('不能隔空取菜、拿旧报价购买、拆未卸货物或从旧版偷带取菜指令',()=>{
  assert.throws(()=>run(92,[both[0],order(91,3)]),/价格已变/)
  assert.throws(()=>run(92,[...both,order(92,3)]),/菜柜空/)
  assert.throws(()=>run(210,[K.walk(30,'chaoxi21'),order(210,3)]),/公寓/)
  assert.throws(()=>run(92,[{...both[0],site:'chaoxi21'}]),/公寓/)
  assert.throws(()=>run(92,both,19),/声明/)
  const s=run(92,[]),x=s.floor.supply
  const before=structuredClone(x)
  assert.throws(()=>X.pickup(x,92,2,'时蔬篮/3'),/零钱不足/)
  assert.deepEqual(x,before)
  const q=X.locker(x)
  q.first.farm='unknown'
  assert.deepEqual(x,before)
  x.locker.baskets.push(q.first)
  assert.equal(X.valid(x,92,true),false)
})

test('先供应店铺再进公寓，装车、跨街区到达、两分钟卸货、入柜时刻与读档一致',()=>{
  const s=run(92),x=s.floor.supply
  let eta=null,loaded=false,atDoor=false
  for(let t=93;t<=3*1440;t++){
    advance(s,t)
    balanced(s)
    const q=X.locker(x)
    if(q.stock){
      assert.equal(loaded&&atDoor,true)
      assert.equal(s.now,eta)
      assert.equal(q.first.at,s.now)
      assert.equal(q.first.farm,'yunshang12')
      assert.equal(q.stock,2)
      assert.equal(q.next,0)
      break
    }
    if(!q.next)continue
    if(eta===null){
      eta=q.until
      assert.ok(eta>1440,'first rainy day has no spare crop in this seed')
      assert.equal(q.loaded,false)
    }
    assert.equal(q.until,eta)
    assert.throws(()=>X.pickup(x,t,99,'时蔬篮/3'),/菜柜空/)
    if(q.loaded)loaded=true
    if(x.truck.docked&&x.truck.to===home){
      atDoor=true
      assert.ok(eta-s.now<=2&&eta>s.now)
      assert.equal(X.people(x,t)[3].site,home)
    }
  }
  assert.ok(atDoor&&eta)
  assert.throws(()=>run(eta-1,[...both,order(eta-1,3)]),/菜柜空/)
  const full=run(eta,[...both,order(eta,3)])
  assert.equal(full.player.items.at(-1).delivered,eta)
  assert.equal(full.player.greens,3)
  assert.throws(()=>run(eta,[...both,order(eta,3),order(eta,4)]),/最多携带/)
  for(const at of [eta-2,eta-1,eta,eta+170]){
    const prior=run(at)
    const restored=E.load(E.save(prior)).state
    assert.deepEqual(restored.floor.supply,prior.floor.supply)
    assert.deepEqual(restored.player.items,prior.player.items)
    balanced(restored)
  }
})
test('没有购买行为的旧存档保持原班次和库存，公共世界不接收本机菜柜',()=>{
  const s=run(92,[],18)
  for(let t=92;t<12*1440;t+=47){
    advance(s,t)
    const x=s.floor.supply
    balanced(s)
    assert.ok(!x.truck?.lots.some(l=>l.site===home))
    assert.equal(X.locker(x).stock,2)
  }
  const publicSupply=X.fresh(0,false)
  publicSupply.locker=s.floor.supply.locker
  assert.equal(X.valid(publicSupply,0,false),false)
})
test('买菜、开火、改火候、离线吃完，手中余菜与收支按原顺序恢复',()=>{
  const meal=[...both,{type:'supper',site:home,time:92,id:'player',recipe:'soup'},
    {type:'heat',time:93,id:'player',heat:'low'}]
  const active=run(94,meal)
  assert.match(cards.doorstep(active),/胡萝卜浓汤/)
  assert.match(cards.doorstep(active),/01:46 开饭/)
  assert.throws(()=>run(94,[...meal,order(94,4)]),/吃完/)
  const done=E.load(E.save(run(119,meal),false)).state
  assert.equal(done.player.suppers,1)
  assert.equal(done.player.cash,53)
  assert.equal(done.player.greens,1)
  assert.equal(done.player.busy,null)
  balanced(done)
})
