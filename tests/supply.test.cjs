const test=require('node:test')
const assert=require('node:assert/strict')
const X=require('../World/supply')
const E=require('../World/session')
const C=E.city

function local(seed=1){
  const s=E.create(seed,0,0,0)
  E.daily.setup(s)
  return s
}
const balance=s=>s.floor.fund+s.player.cash+Object.values(s.actors).reduce((a,p)=>a+p.cash,0)+
  Object.values(s.floor.wallets).reduce((a,b)=>a+b,0)+s.floor.supply.cash.reduce((a,b)=>a+b,0)

test('码头的库存、订单、司机、当班和对话跟同一张出库单，重复进屋不改钱货',()=>{
  const s=local(77),a=s.actors.shen,x=s.floor.supply,bank=balance(s)
  for(const [minute,phase,stock,pending,road,left] of [
    [540,'empty',0,0,0,0],[1980,'count',3,0,0,0],[2040,'pack',1,2,0,0],
    [2064,'load',1,2,0,2],[2065,'load',1,2,0,1],[2066,'count',1,0,2,0],[2099,'count',1,0,0,0]
  ]){
    E.advance(s,minute)
    const before=JSON.stringify(x)
    const q=X.pier(x,minute),role=E.daily.actor(s,a)
    const remote=X.report(x,minute,n=>n*60000)
    assert.deepEqual([q.phase,q.stock,q.pending,q.road,q.minutesLeft],[phase,stock,pending,road,left])
    assert.deepEqual(role.shipment,X.readPier(remote.pier))
    assert.equal(role.spot,'pierGoods')
    assert.equal(role.task,left?'fetch':'write')
    assert.equal(remote.workers[3].site==='chaoxi21',!!left)
    assert.equal(stock,remote.origin[1])
    assert.equal(pending+road,remote.cargo.filter(l=>l.kind===1).reduce((n,l)=>n+l.units,0))
    const facts=E.context(s,'shen').wharf
    assert.deepEqual(facts.orders,pending+road?[{to:'老陈鱼丸铺',units:2}]:[])
    const answer=E.reply(s,a,'货车到了没，库存怎么样')
    assert.equal(answer.includes('老陈鱼丸铺'),!!(pending+road))
    if(pending)assert.ok(answer.includes(left?left+' 分钟':'等陆行'))
    if(road)assert.match(answer,/已经开走/)
    assert.equal(JSON.stringify(x),before)
    assert.equal(balance(s),bank)
    assert.ok(X.valid(x,minute,true))
  }
})

test('休渔仍可交接冷库存货，轮供不动封存货，下班和路上不报库存',()=>{
  const s=local(77),a=s.actors.shen,x=s.floor.supply
  E.advance(s,4626)
  const q=X.pier(x,s.now)
  assert.deepEqual([q.phase,q.closed,q.stock,q.pending],['load',true,9,3])
  assert.ok(!E.daily.actor(s,a).shipment)
  assert.match(E.reply(s,a,'海产几包？'),/没在码头/)
  assert.equal(E.context(s,'shen').wharf,undefined)
  assert.equal(E.daily.shifts.activity(s,{...a,mode:'work',place:'pier',travel:{}}),undefined)
  assert.equal(E.daily.shifts.activity(s,{...a,mode:'work',place:'home',travel:null}),undefined)
  const role=E.daily.shifts.activity(s,{...a,mode:'work',place:'pier',travel:null})
  assert.equal(role.task,'fetch')
  assert.deepEqual(role.shipment,q)
  const dry={...x,truck:null,origin:[0,0]}
  assert.equal(X.pier(dry,s.now).phase,'closed')
  E.advance(s,6300)
  assert.match(E.reply(s,a,'休渔还有鱼吗？'),/休渔.*3 包/)
  E.advance(s,9180)
  const alt=X.pier(x,s.now)
  assert.deepEqual([alt.phase,alt.stock,alt.pending,alt.road],['market',0,0,0])
  assert.match(E.reply(s,a,'现在库存多少？'),/银沙鱼市/)
  assert.equal(E.daily.actor(s,a).task,'write')
  assert.ok(X.valid(x,s.now,true))
})

test('旧社区服没有出库单时不报空仓，异常明细不能显示成出库单',()=>{
  const s=local(77)
  E.advance(s,2064)
  const q=X.report(s.floor.supply,s.now).pier
  assert.equal(X.readPier(q),q)
  for(const wrong of [undefined,{},null,{...q,phase:'market'},{...q,minutesLeft:0},
    {...q,minutesLeft:-1},{...q,stock:'1'},{...q,closed:0},{...q,orders:[]},
    {...q,pending:1},{...q,road:2},{...q,orders:[{site:'<bad>',units:2}]}])
    assert.equal(X.readPier(wrong),null)
})

test('先生产再采购，陆行按实际道路取货。未到店的付费货物不能变成饭',()=>{
  const s=local(),x=s.floor.supply,bank=balance(s)
  E.advance(s,244)
  assert.deepEqual(x.harvested,[0,0])
  assert.equal(E.daily.receive(s,'tushu20',8),null)
  assert.equal(E.counter(s,'tushu20').stock,0)
  E.advance(s,245)
  assert.ok(x.origin.every(n=>n>0))
  assert.equal(x.truck,null)
  E.advance(s,260)
  assert.ok(x.cash.every(n=>n>0))
  assert.equal(x.truck.to,'yunshang12')
  assert.ok(X.report(x,s.now).cargo.every(l=>!l.loaded))
  const r=x.truck
  assert.equal(r.until-r.since,C.duration(C.route(r.from,r.to),r.rain))
  E.advance(s,r.until)
  assert.equal(x.truck.docked,true)
  assert.equal(x.truck.loaded[0],false)
  E.advance(s,r.until)
  assert.equal(x.truck.loaded[0],true)
  assert.equal(x.truck.to,'chaoxi21')
  while(!x.truck.docked||x.truck.to!=='tushu20')E.advance(s,x.truck.until)
  assert.ok(E.counter(s,'tushu20').supply.road)
  assert.equal(E.daily.pending(s,'tushu20'),0)
  E.advance(s,x.truck.until)
  const j=s.floor.jobs.tushu20[0]
  assert.equal(j.at,660)
  E.advance(s,j.end-1)
  assert.equal(E.counter(s,'tushu20').stock,0)
  E.advance(s,j.end)
  assert.equal(E.counter(s,'tushu20').stock,j.units)
  assert.equal(balance(s),bank)
})
test('休渔和复产会改变老街面馆的实际成交菜名与价格，旧报价失效时不扣钱',()=>{
  const s=local(),site='zhonglou17',initial=balance(s)
  const quote=t=>{E.advance(s,t);return E.counter(s,site)}
  const original=quote(5360)
  assert.deepEqual([original.item,original.price,original.stock],['黄鱼面',6,1])
  const sub=quote(5521)
  assert.deepEqual([sub.item,sub.price,sub.stock],['阳春面',3,3])
  const visit=structuredClone(s)
  Object.assign(visit.player,{site,room:C.sites[site].rooms[0].key})
  assert.throws(()=>E.command(visit,{type:'purchase',site,expected:'黄鱼面/6'}),/菜单/)
  assert.equal(visit.player.cash,60)
  assert.equal(E.counter(visit,site).stock,3)
  E.command(visit,{type:'purchase',site,expected:'阳春面/3'})
  assert.equal(visit.player.items[0].item,'阳春面')
  assert.equal(visit.player.cash,57)
  assert.equal(balance(visit),initial)
  assert.equal(quote(7522).stock,0)
  const back=quote(7869)
  assert.deepEqual([back.item,back.price,back.stock],['黄鱼面',4,3])
})
test('本地世界无人操作百日，每日原料、所有居民和合作社账目守恒，跨日跳算与逐事件结算相同',()=>{
  const s=local(8),initial=balance(s)
  for(let i=1;i<=100;i++){
    E.advance(s,i*1440)
    assert.equal(balance(s),initial)
    assert.ok(s.floor.fund>=35)
    assert.ok(X.valid(s.floor.supply,s.now,true))
    assert.ok(Object.values(s.floor.wallets).every(v=>v>=0))
  }
  assert.ok(s.floor.supply.used.every(n=>n>100))
  const copy=local(8)
  E.advance(copy,s.now)
  assert.deepEqual(copy.floor,s.floor)
  assert.deepEqual(copy.stores,s.stores)
})
test('货源和资金都是有限的，不能用玩家交货、排单或反复查价刷库存',()=>{
  const x=X.fresh(0),bank={fund:120}
  const options={level:()=>0,receive:()=>assert.fail(),shop:()=>null}
  X.load(x,3)
  assert.throws(()=>X.load(x,1),/仓库/)
  X.release(x,3,'boli66')
  assert.throws(()=>X.release(x,1,'boli66'),/领货/)
  assert.equal(X.cook(x,'boli66',0,5),3)
  assert.equal(X.cook(x,'boli66',0,1),0)
  X.tick(x,bank,245,options)
  const origin=x.origin.slice()
  X.tick(x,bank,260,options)
  assert.deepEqual(x.origin,origin)
  assert.equal(x.truck,null)
  assert.equal(bank.fund,120)
  assert.ok(X.valid(x,260))
})
