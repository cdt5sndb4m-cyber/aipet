const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {randomUUID}=require('node:crypto')
const {once}=require('node:events')
const {createRoom,createServer}=require('../server/plaza.cjs')
const {openWorld,lockWorld}=require('../server/world-store.cjs')
const T=require('../server/town.cjs')
const C=require('../World/city.js')
const {defaults:look}=require('../World/faces.js')
const midnight=Date.parse('2026-12-27T00:00:00+08:00'),day=86400000,minute=60000
const stranger={cash:0,goods:[],cargo:false}
const join=name=>({action:'join',name,look,coat:1})
test('联机交谈只在双方同场时公开，旧档和先行离开的街坊不会留下单人对话',()=>{
  const s=T.fresh(midnight)
  for(let t=0;t<3*1440;t++){
    T.advance(s,midnight+t*minute)
    if(!s.people.some(p=>p.partner&&p.mode==='relax'))continue
    const people=T.snapshot(s,stranger).people
    const a=people.find(p=>p.partner)
    if(!a)continue
    const b=people.find(p=>p.id===a.partner)
    assert.equal(b.partner,a.id)
    assert.equal(b.site,a.site)
    assert.equal(b.mode,'relax')
    const old=structuredClone(s)
    for(const p of old.people)delete p.partner
    assert.ok(!T.snapshot(old,stranger).people.some(p=>p.partner))
    const present=()=>s.people.filter(p=>[a.id,b.id].includes(p.id)&&p.mode==='relax'&&p.site===a.site)
    for(let k=1;k<=60&&present().length===2;k++)T.advance(s,midnight+(t+k)*minute)
    assert.equal(present().length,1)
    const after=T.snapshot(s,stranger).people.filter(p=>[a.id,b.id].includes(p.id))
    assert.ok(after.every(p=>!p.partner&&!p.label.includes('聊天')))
    return
  }
  assert.fail('三天内未出现联机交谈')
})
function temp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bay-test-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  return path.join(dir,'world.json')
}

test('同一台主机上的第二份服务不能打开同一个运行中的世界',t=>{
  const file=temp(t)
  const release=lockWorld(file)
  assert.throws(()=>lockWorld(file),/已经/)
  release()
  lockWorld(file)()
})

test('全年无人来访，所有店员有收支、货架可补充、商铺有顾客，合作社与居民总额守恒',()=>{
  const s=T.fresh(midnight)
  for(let n=1;n<=365;n++){
    const before=s.fund
    const units=()=>Object.values(s.stores).reduce((v,b)=>v+b.stock,0)
    const atStart=units()
    T.advance(s,midnight+n*day-minute)
    const {sales,wages,dues,made,sold,sourcing,rent}=s.today
    assert.ok(wages>=57&&sales>0&&sold>0&&made>0)
    assert.equal(units(),atStart+made-sold)
    assert.equal(s.fund,before+sales+dues+rent-wages-sourcing)
    assert.equal(T.total(s),680)
    assert.ok(s.fund>=120&&s.credit===0)
    assert.ok(Object.values(s.stores).every(b=>b.stock>=0&&b.stock<=3))
    assert.ok(s.people.every(p=>p.cash>=0))
  }
  assert.ok(s.people.every(p=>p.shifts>=364&&p.meals>0&&p.memory))
  assert.ok(Object.values(s.stores).every(b=>b.sold>0))
  assert.equal(s.news.length,64)
  assert.equal(T.snapshot(s,stranger).shops.length,16)
})

test('每分钟查岗与门牌营业时段一致，真实同行路线有时长，凌晨夜班不会漏算或多付',()=>{
  const s=T.fresh(midnight)
  for(let i=0;i<=2880;i++){
    const ms=midnight+i*minute
    T.advance(s,ms)
    for(const [j,p] of s.people.entries()){
      const n=C.staff[j]
      assert.equal(p.mode==='work',C.onDuty(n.site,i)?.id===p.id,n.name+' '+i)
      if(p.mode==='work')assert.equal(p.site,n.site)
      if(p.trip){
        const {from,to,since,until}=p.trip
        assert.equal(p.site,null)
        assert.ok(since<=ms&&until>ms)
        assert.equal(until-since,minute*C.duration(C.route(from,to),false))
      }
    }
    if(i===1440){
      assert.equal(s.people[2].shifts,1)
      assert.equal(s.people[0].mode,'work')
      assert.equal(s.today.sold,0)
    }
  }
  assert.ok(s.people.every(p=>p.shifts===2))
})

test('只有在同一处实际相聚才会交朋友，后来会主动寻找老朋友',()=>{
  const s=T.fresh(midnight)
  let pursued=0,met=0
  for(let i=0;i<21*1440;i++){
    T.advance(s,midnight+i*minute)
    for(const p of s.people)if(p.trip?.since===T.wall(s.minute)&&p.seeking){
      assert.equal(p.plan,'relax')
      const b=s.people.find(b=>b.id===p.seeking)
      assert.ok(s.bonds[[p.id,b.id].sort().join('/')].count>=2)
      assert.equal(p.trip.to,b.site||b.trip.to)
      pursued++
    }
    if(s.news.at(-1)?.at===T.wall(s.minute)){
      for(const [pair,bond] of Object.entries(s.bonds))if(bond.at===T.wall(s.minute)){
        const both=pair.split('/').map(id=>s.people.find(p=>p.id===id))
        assert.ok(both.every(p=>p.site===bond.site&&p.mode==='relax'&&s.minute-p.arrived>=10))
        assert.equal(both[0].memory,both[1].memory)
        met++
      }
    }
  }
  assert.ok(met>20&&pursued>0)
  assert.ok(T.snapshot(s,stranger).friendships>0)
})

test('关闭所有窗口后，服务器定时推进。崩溃重开与持续运行相同，倒退和坏档不覆盖原文件',t=>{
  const file=temp(t)
  let now=midnight+5*minute
  const opts={file,players:randomUUID(),agents:randomUUID(),now:()=>now}
  const first=createRoom(opts)
  const a=first.handle(opts.players,join('小小路人'))
  first.handle(a.session,{action:'say',text:'未持久化的发言'})
  first.handle(a.session,{action:'leave'})
  now+=3*day
  first.expire()
  const data=fs.readFileSync(file,'utf8')
  assert.ok(!data.includes(a.session)&&!data.includes(opts.players)&&!data.includes('小小路人')&&!data.includes('未持久化的发言'))
  assert.ok(JSON.parse(data).people[0].shifts===3)
  now+=6*day+1078*minute
  const restarted=openWorld(file,now)
  const expected=T.fresh(midnight)
  T.advance(expected,now)
  assert.deepEqual(restarted.state,expected)
  assert.deepEqual(openWorld(file,now).state,expected)
  const bytes=fs.readFileSync(file,'utf8')
  assert.throws(()=>openWorld(file,midnight),/时钟/)
  assert.equal(fs.readFileSync(file,'utf8'),bytes)
  fs.writeFileSync(file,'{"version":1}')
  assert.throws(()=>openWorld(file,now))
  assert.equal(fs.readFileSync(file,'utf8'),'{"version":1}')
})

function fixture(t){
  const file=temp(t)
  let now=midnight+8*60*minute
  const opts={players:randomUUID(),agents:randomUUID(),file,now:()=>now}
  const {handle}=createRoom(opts)
  const player=handle(opts.players,join('路人甲'))
  const agent=handle(opts.agents,join('路人乙'))
  const as=(m,action,data={})=>handle(m.session,{action,...data})
  function send(action,data={}){
    now+=1500
    return as(player,action,data)
  }
  function walk(to){
    const start=send('walk',{to})
    assert.throws(()=>send('load'),/步行/)
    now=start.members[0].trip.until
    return send('poll')
  }
  return {file,opts,send,as,walk,player,agent,handle,wait(ms){now+=ms}}
}
test('走到仓库领货再送店，工钱与交易计入公共库存，拒绝越权、重复交货和透支',t=>{
  const {send,walk,handle,opts,file,player,wait}=fixture(t)
  assert.throws(()=>handle(opts.players,join('阿远')))
  assert.throws(()=>send('load'),/仓库/)
  assert.throws(()=>send('greet',{npc:'npc1'}))
  assert.throws(()=>send('deliver',{cash:100}))
  walk('xingang70')
  assert.equal(send('load').town.purse.cargo,true)
  assert.throws(()=>send('load'))
  const before=walk('boli66')
  const store=r=>r.town.shops.find(b=>b.site==='boli66')
  assert.equal(store(before).clerk,'npc1')
  assert.match(send('greet',{npc:'npc1'}).events.at(-1).text,/小姚/)
  assert.throws(()=>send('buy'),/不足/)
  const paid=send('deliver')
  assert.equal(paid.town.purse.cash,5)
  assert.equal(store(paid).stock,store(before).stock)
  const ready=store(paid).ready
  assert.ok(ready>paid.now)
  let last=paid
  while(ready-last.now>60000){wait(30000);last=send('poll')}
  wait(ready-last.now-3000)
  const pending=send('poll')
  assert.equal(store(pending).stock,store(before).stock)
  assert.equal(pending.town.people.find(p=>p.id==='npc1').task,'place')
  const stocked=send('poll')
  assert.equal(store(stocked).stock,store(before).stock+1)
  assert.equal(store(stocked).ready,null)
  assert.throws(()=>send('deliver'))
  assert.throws(()=>send('buy',{price:0}))
  const bought=send('buy')
  assert.deepEqual(bought.town.purse,{cash:2,cargo:false,goods:['饭团']})
  assert.equal(store(bought).stock,store(before).stock)
  assert.equal(bought.town.fund,before.town.fund-2)
  const peek=handle(opts.agents,join('小路'))
  assert.deepEqual(peek.town.purse,stranger)
  const disk=()=>JSON.parse(fs.readFileSync(file))
  assert.equal(T.total(disk()),680)
  assert.equal(disk().credit,2)
  assert.ok(!JSON.stringify(disk()).includes(player.session))
  send('leave')
  assert.equal(disk().credit,0)
  assert.equal(disk().fund,before.town.fund)
})

test('来宾提前一分钟买走最后一个牛角包，在路上的岚姐会改吃便当，不再被扣钱',()=>{
  const s=T.fresh(midnight)
  T.advance(s,midnight+589*minute)
  const visitor={...stranger,goods:[],site:'xingang70'}
  T.trade(s,visitor,'load')
  visitor.site='zhonglou9'
  T.trade(s,visitor,'deliver')
  const original=structuredClone(s)
  const customer=s.people[15],cash=customer.cash
  assert.equal(customer.trip.to,'boli92')
  assert.equal(s.stores.boli92.stock,1)
  visitor.site='boli92'
  T.trade(s,visitor,'buy')
  assert.equal(visitor.cash,0)
  assert.throws(()=>T.trade(s,visitor,'buy'))
  T.advance(s,midnight+590*minute)
  T.advance(original,midnight+590*minute)
  assert.match(customer.last,/售罄.*便当/)
  assert.equal(customer.cash,cash)
  assert.equal(original.people[15].cash,cash-5)
  assert.equal(original.people[15].meals,customer.meals+1)
  assert.equal(s.stores.boli92.stock,0)
  assert.equal(T.total(s),T.total(original))
})

test('意外重启只回收一次未花的来宾工钱，保留已送货物和交易痕迹',t=>{
  const {opts,walk,send,player}=fixture(t)
  walk('xingang70')
  send('load')
  walk('boli66')
  const paid=send('deliver')
  for(let i=0;i<2;i++){
    const {handle}=createRoom(opts)
    assert.throws(()=>handle(player.session,{action:'poll'}))
    const joined=handle(opts.agents,join('小访客'))
    assert.equal(joined.town.fund,paid.town.fund+5)
    assert.deepEqual(joined.town.purse,stranger)
    assert.deepEqual(joined.town.shops,paid.town.shops)
    assert.equal(joined.town.today.loads,1)
  }
})

test('五个人同刻抵达四把餐椅，排队的人没扣钱也没占座，等不到就回家',()=>{
  const s=T.fresh(midnight)
  T.advance(s,midnight+480*minute)
  const diners=s.people.filter(p=>p.mode==='home').slice(0,5)
  for(const p of diners){
    const trip=C.route(p.site,'boli66')
    const until=midnight+481*minute
    Object.assign(p,{trip:{from:p.site,to:'boli66',since:until-C.duration(trip,false)*minute,until},
      site:null,mode:'walk',plan:'meal',next:s.minute+1})
  }
  const last=diners[4],cash=last.cash
  T.advance(s,midnight+481*minute)
  assert.deepEqual(diners.slice(0,4).map(p=>p.seat).sort(),[0,1,2,3])
  assert.equal(last.mode,'queue')
  assert.equal(last.seat,undefined)
  T.advance(s,midnight+487*minute)
  assert.equal(last.plan,'packed')
  assert.equal(last.trip.to,C.staff.find(n=>n.id===last.id).home)
  assert.equal(last.cash,cash)
})
test('无人在线时赴老朋友的饭局，双方真正同桌才记一次，连续运行与中途重启一致',t=>{
  const s=T.fresh(midnight),file=temp(t)
  for(let i=0;i<10*1440;i++){
    const now=midnight+i*minute
    T.advance(s,now)
    const a=s.people.find(p=>p.mode==='meal'&&p.partner)
    if(!a)continue
    const b=s.people.find(p=>p.id===a.partner)
    const key=[a.id,b.id].sort().join('/')
    assert.ok(s.bonds[key].count>=2)
    assert.equal(a.seat^1,b.seat)
    assert.equal(a.site,b.site)
    assert.equal(b.partner,a.id)
    const count=s.bonds[key].dinners||0
    fs.writeFileSync(file,JSON.stringify(s))
    const at=T.wall(Math.min(a.next,b.next))
    T.advance(s,at-minute)
    const pair=T.snapshot(s,stranger).people.filter(p=>p.id===a.id||p.id===b.id)
    assert.ok(pair.every(p=>p.task==='chat'))
    T.advance(s,at)
    assert.equal(s.bonds[key].dinners,count+1)
    assert.deepEqual(openWorld(file,at).state,s)
    return
  }
  assert.fail('没有共同用餐')
})
test('在途货箱重启后继续搬运，上架前不出售，异常工位记录不覆盖原文件',t=>{
  const file=temp(t),s=T.fresh(midnight)
  const shop=s.stores.boli66
  s.supply.opening-=shop.stock // 此测试从便利店空架的开镇库存开始
  shop.stock=0
  const m={...stranger,site:'xingang70',cargo:false,goods:[]}
  T.trade(s,m,'load')
  m.site='boli66'
  T.trade(s,m,'deliver')
  assert.equal(shop.stock,0)
  T.advance(s,midnight+2*minute)
  assert.equal(T.snapshot(s,m).people[0].task,'carry')
  assert.throws(()=>T.trade(s,m,'buy'),/售罄/)
  fs.writeFileSync(file,JSON.stringify(s))
  const restart=openWorld(file,midnight+3*minute)
  assert.equal(restart.state.stores.boli66.stock,0)
  restart.tick(midnight+4*minute)
  assert.equal(restart.state.stores.boli66.stock,1)
  assert.equal(openWorld(file,midnight+5*minute).state.stores.boli66.stock,1)
  s.stores.boli66.job.end++
  const tampered=JSON.stringify(s)
  fs.writeFileSync(file,tampered)
  assert.throws(()=>openWorld(file,midnight+6*minute),/记录无效/)
  assert.equal(fs.readFileSync(file,'utf8'),tampered)
})
test('服务器处于空房间时自行写盘，无需请求。下一位 HTTP 来宾能看见之前的经营和关系',async t=>{
  const file=temp(t)
  let now=midnight
  const opts={file,players:randomUUID(),agents:randomUUID(),now:()=>now}
  t.mock.timers.enable({apis:['setInterval']})
  const server=createServer(opts)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  now+=14*day+21*60*minute
  t.mock.timers.tick(15000)
  const saved=JSON.parse(fs.readFileSync(file))
  assert.ok(saved.people[0].shifts>=14&&saved.today.sold>0)
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/v1/room',{method:'POST',
    headers:{Authorization:'Bearer '+opts.agents,'Content-Type':'application/json'},body:JSON.stringify(join('旅客'))})
  const view=await r.json()
  assert.equal(view.members.length,1)
  assert.equal(view.town.people.length,20)
  assert.equal(view.town.fund,saved.fund)
  assert.ok(view.town.friendships>0)
  assert.equal(view.town.people[0].shifts,saved.people[0].shifts)
  assert.ok(view.town.news.some(n=>n.kind==='meet'))
})

test('玩家和外来智能体同桌需要邀请，不能抢座、改时间、边走边吃，断线会收桌',t=>{
  const {file,player,agent,send,as,wait}=fixture(t)
  const trip=send('walk',{to:'boli66',invite:true})
  as(agent,'follow',{leader:player.self})
  wait(trip.members[0].trip.until-trip.now+100)
  const arrived=send('poll')
  const tables=r=>r.town.shops.find(b=>b.site==='boli66').tables
  const a=as(agent,'poll')
  assert.ok(a.members.every(m=>m.site==='boli66'))
  const seat=tables(arrived).findIndex((v,i,all)=>v==='free'&&all[i^1]==='free')
  assert.ok(seat>=0)
  assert.throws(()=>send('dine',{seat,packed:true,until:0}),/字段/)
  assert.throws(()=>send('dine',{seat}),/不足/)
  const mine=send('dine',{seat,packed:true,invite:true})
  assert.equal(tables(mine)[seat],'taken')
  assert.equal(mine.members[0].task,'approach')
  assert.equal(mine.members[0].dish,'自带便当')
  assert.equal(mine.members[0].portions,null)
  assert.throws(()=>as(agent,'dine',{seat,packed:true}),/座位/)
  assert.throws(()=>as(agent,'dine',{seat:seat^1,packed:true,with:'unknown'}),/失效/)
  const {decide}=require('../server/guest.cjs')
  const choice=decide(as(agent,'poll'),0)
  assert.deepEqual(choice,{action:'dine',seat:seat^1,packed:true,with:player.self})
  const both=as(agent,'dine',choice)
  const welcome=send('say',{text:'你好，来吃饭呀'})
  const hello=decide(as(agent,'poll'),welcome.events.at(-1).seq-1)
  assert.equal(hello.action,'say')
  assert.match(hello.text,/便当/)
  assert.equal(decide(as(agent,'poll'),welcome.events.at(-1).seq),null)
  assert.equal(both.members[1].spot,'seat'+(seat^1))
  assert.throws(()=>send('walk',{to:'zhonglou1'}),/用餐/)
  assert.throws(()=>send('dine',{seat:2,packed:true}),/用餐/)
  const disk=fs.readFileSync(file,'utf8')
  for(const secret of [player.session,agent.self,'路人乙','路人甲'])assert.ok(!disk.includes(secret))
  for(let i=0;i<16;i++){
    wait(minute)
    as(agent,'poll')
    const r=as(player,'poll')
    if(i===0)assert.ok(r.members.every(p=>p.task==='dine'))
    if(i===0||i===8||i===15)assert.ok(r.members.every(p=>p.dish==='自带便当'&&p.portions===(i===0?3:i===8?2:1)))
    if(i===15)assert.ok(r.members.every(p=>p.task==='chat'))
  }
  const left=send('stand')
  assert.equal(tables(left)[seat],'dirty')
  assert.deepEqual(left.town.shops.find(s=>s.site==='boli66').leftovers[seat],{dish:'自带便当',portions:1})
  assert.throws(()=>send('dine',{seat,packed:true,with:agent.self}),/失效/)
  wait(minute)
  send('poll')
  wait(31000)
  const alone=send('poll')
  assert.equal(alone.members.length,1)
  assert.equal(tables(alone)[seat^1],'dirty')
  assert.deepEqual(alone.town.shops.find(s=>s.site==='boli66').leftovers[seat^1],{dish:'自带便当',portions:0})
  assert.equal(T.total(JSON.parse(fs.readFileSync(file))),680)
})
test('来宾挣工钱后在同一家店点餐，先搬运再上菜，重启释放餐位且不二次扣款',t=>{
  const {file,send,walk,wait,opts}=fixture(t)
  walk('xingang70')
  send('load')
  walk('boli66')
  const paid=send('deliver')
  const shop=r=>r.town.shops.find(b=>b.site==='boli66')
  const seat=shop(paid).tables.indexOf('free')
  assert.ok(seat>=0)
  const meal=send('dine',{seat})
  const me=meal.members.find(m=>m.id===meal.self)
  assert.equal(me.served,shop(paid).ready+2*minute)
  assert.equal(me.dish,shop(paid).item)
  assert.equal(shop(meal).stock,shop(paid).stock-1)
  assert.equal(meal.town.purse.cash,paid.town.purse.cash-shop(paid).price)
  assert.deepEqual(meal.town.purse.goods,[])
  let r=meal
  while(r.now<me.served-minute){wait(30000);r=send('poll')}
  assert.equal(r.town.people.find(p=>p.id===shop(r).clerk).spot,'tray'+seat)
  assert.equal(r.town.people.find(p=>p.id===shop(r).clerk).dish,me.dish)
  assert.equal(r.members[0].task,'wait')
  assert.equal(r.members[0].portions,null)
  wait(minute)
  r=send('poll')
  assert.equal(r.members[0].task,'dine')
  assert.equal(r.members[0].portions,3)
  const world=openWorld(file,opts.now())
  assert.equal(world.state.credit,0)
  assert.equal(T.total(world.state),680)
  assert.equal(shop({town:T.snapshot(world.state,stranger)}).tables[seat],'dirty')
  assert.deepEqual(shop({town:T.snapshot(world.state,stranger)}).leftovers[seat],{dish:me.dish,portions:3})
  world.tick(opts.now()+4*minute)
  assert.equal(shop({town:T.snapshot(world.state,stranger)}).tables[seat],'free')
  const bad=JSON.parse(fs.readFileSync(file))
  bad.orders=[{site:'boli66',seat:99}]
  fs.writeFileSync(file,JSON.stringify(bad))
  assert.throws(()=>openWorld(file,opts.now()+4*minute),/记录无效/)
})

test('货车已装两种原料时重启，沿原路线送达，账目不重复。拒绝伪造货量、凭空成品和损坏的线路',t=>{
  const file=temp(t),clock=m=>midnight+minute*m
  const world=openWorld(file,midnight)
  world.tick(clock(290))
  const disk=fs.readFileSync(file,'utf8'),original=JSON.parse(disk)
  assert.deepEqual(original.supply.truck.loaded,[true,true])
  assert.equal(original.supply.truck.to,'boli66')
  const view=T.snapshot(original,stranger)
  assert.equal(view.supply.workers[3].trip.until,clock(298))
  assert.equal(view.shops.find(b=>b.site==='boli66').supply.road,2)
  assert.deepEqual(original.supply.bins.boli66.stock,[0,0])
  const again=openWorld(file,clock(299))
  assert.equal(again.state.supply.paid,original.supply.paid)
  assert.equal(again.state.supply.truck.docked,true)
  again.tick(clock(300))
  assert.deepEqual(again.state.supply.bins.boli66.stock,[2,0])
  again.tick(clock(1850))
  world.tick(clock(1850))
  assert.deepEqual(again.state,world.state)
  for(const mutate of [s=>s.supply.truck.lots[0].units++,s=>s.stores.boli66.stock++,
    s=>s.supply.truck.to='unknown',s=>s.supply.truck.until++,s=>s.supply.cash[0]++,s=>delete s.supply]){
    const changed=JSON.parse(disk)
    mutate(changed)
    const text=JSON.stringify(changed)
    fs.writeFileSync(file,text)
    assert.throws(()=>openWorld(file,clock(291)),/记录无效/)
    assert.equal(fs.readFileSync(file,'utf8'),text)
  }
})
test('旧社区服从存量开账，领走的谷蔬在退出或重启时归仓，重复重启不能多拿',t=>{
  const file=temp(t),s=T.fresh(midnight)
  delete s.supply;delete s.groceries;s.version=1
  delete s.today.sourcing;delete s.today.rent
  fs.writeFileSync(file,JSON.stringify(s))
  const first=openWorld(file,midnight)
  assert.equal(first.state.version,7)
  assert.equal(first.state.supply.opening,14)
  assert.deepEqual(first.state.stores,s.stores)
  const m={...stranger,site:'xingang70'}
  T.trade(first.state,m,'load')
  assert.throws(()=>T.trade(first.state,m,'load'))
  first.save()
  assert.equal(first.state.supply.held,1)
  for(let i=0;i<2;i++){
    const after=openWorld(file,midnight)
    assert.equal(after.state.supply.held,0)
    assert.equal(after.state.supply.depot,3)
    assert.equal(T.total(after.state),680)
  }
})
test('全年无人在线，吃掉的每一份餐都有出处，供应商会消费，缺鱼会切换菜单再恢复',()=>{
  const X=require('../World/supply.js'),s=T.fresh(midnight)
  let replaced=false,returned=false
  for(let d=0;d<365;d++){
    T.advance(s,midnight+(d+1)*day-minute)
    const x=s.supply
    assert.ok(X.valid(x,s.minute))
    const count=X.food.reduce((n,id)=>{
      const b=s.stores[id]
      return n+b.stock+b.sold+(b.job?.units||0)
    },0)
    assert.equal(count,x.opening+x.used[0]+x.used[1])
    const snapshot=T.snapshot(s,stranger)
    assert.deepEqual(X.readPier(snapshot.supply.pier),X.pier(x,s.minute))
    const q=snapshot.shops.filter(b=>b.supply&&b.stock)
    if(q.some(b=>b.supply.alt))replaced=true
    if(replaced&&q.length>=3&&q.every(b=>!b.supply.alt))returned=true
    assert.equal(x.cash.reduce((a,b)=>a+b,0),x.paid-x.returned)
    assert.equal(T.total(s),680)
  }
  assert.ok(s.supply.returned>0&&s.supply.runs>=365)
  assert.ok(replaced&&returned)
})
test('联机购物和堂食遇到旧报价都会拒绝，不能用客户端报价压价',t=>{
  const {send,walk}=fixture(t)
  walk('xingang70');send('load');walk('boli66')
  const paid=send('deliver'),store=r=>r.town.shops.find(b=>b.site==='boli66')
  const seat=store(paid).tables.indexOf('free')
  assert.throws(()=>send('dine',{seat,expected:'饭团/0'}),/菜单/)
  assert.throws(()=>send('buy',{expected:'旧菜单/2'}),/菜单/)
  const after=send('poll')
  assert.equal(after.town.purse.cash,5)
  assert.equal(store(after).stock,store(paid).stock)
  assert.equal(store(after).tables[seat],'free')
})

test('社区 v4 升级不把上班中的人挪走，无人时跨区往来，车上重启后乘客与班次一致',t=>{
  const file=temp(t),s=T.fresh(midnight),B=require('../World/transit')
  T.advance(s,midnight+490*minute)
  s.version=4;delete s.groceries.transit
  fs.writeFileSync(file,JSON.stringify(s))
  const first=openWorld(file,midnight+490*minute)
  assert.equal(first.state.version,7)
  const l=B.links[1]
  assert.equal(B.activity(l,first.state.minute,false,T.snapshot(first.state,stranger).transit),null)
  const now=midnight+day+490*minute
  first.tick(now)
  const snapshot=T.snapshot(first.state,stranger)
  const travel=B.activity(l,first.state.minute,false,snapshot.transit)
  assert.equal(travel.point.mode,'ride')
  const zone=C.area(travel.point)
  const live=T.snapshot(first.state,{...stranger,site:C.zones[zone].market}).transit
  const vehicle=live.vehicles.find(p=>p.run===travel.trip.run)
  assert.deepEqual([vehicle.x,vehicle.y],[travel.point.x,travel.point.y])
  assert.ok(vehicle.passengers.includes(l.worker.id))
  assert.ok(live.arrivals.some(stop=>stop.line===101&&stop.depart>=first.state.minute))
  assert.ok(!JSON.stringify(live).includes(l.worker.room))
  assert.ok(!JSON.stringify(snapshot.transit).includes('records'))
  const copy=openWorld(file,now)
  const again=B.activity(l,copy.state.minute,false,T.snapshot(copy.state,stranger).transit)
  assert.deepEqual(again,travel)
  const baseline=structuredClone(copy.state)
  let guests=0
  for(let d=2;d<8;d++){
    copy.tick(midnight+d*day+1130*minute)
    const records=T.snapshot(copy.state,stranger).transit
    guests+=records.visits.length
    if(!records.visits.length)continue
    const id=records.visits[0],route=B.shifts(false)[id]
    const v=openWorld(file,midnight+d*day+route.visit.leave*minute)
    assert.equal(B.activity(B.links[id],v.state.minute,false,T.snapshot(v.state,stranger).transit).point.mode,'ride')
    copy.tick(midnight+d*day+route.home.until*minute)
  }
  assert.ok(guests>0)
  T.advance(baseline,midnight+8*day)
  const end=openWorld(file,midnight+8*day)
  assert.deepEqual(end.state.groceries.transit,baseline.groceries.transit)
  assert.equal(T.total(end.state),680)
  end.state.groceries.transit.records[0].last=end.state.minute+1
  fs.writeFileSync(file,JSON.stringify(end.state))
  assert.throws(()=>openWorld(file,midnight+8*day),/记录无效/)
})

test('社区 v3 保留逐户收支，升级后无人在线也会交友，赴约中重启不会重复吃饭',t=>{
  const file=temp(t),s=T.fresh(midnight),G=require('../World/groceries')
  T.advance(s,midnight+900*minute)
  delete s.groceries.socialAt
  for(const r of s.groceries.rows.slice(1)){
    delete r.ties;delete r.visits
    for(const p of r.homes)for(const k of ['given','received','presents','parcel'])delete p[k]
  }
  s.version=3
  fs.writeFileSync(file,JSON.stringify(s))
  const first=openWorld(file,midnight+900*minute)
  assert.equal(first.state.version,7)
  assert.equal(first.state.groceries.rows[2].sold,s.groceries.rows[2].sold)
  assert.equal(first.state.groceries.socialAt,s.minute+1)
  const next=structuredClone(first.state)
  T.advance(next,midnight+4*day-minute)
  const n=next.groceries.rows.findIndex(r=>r?.visits.some(v=>v.host>=0))
  assert.ok(n>0)
  const v=next.groceries.rows[n].visits.find(v=>v.host>=0)
  const {leave,fire,end,back}=G.supper.times(C.zones[n],v)
  first.tick(T.wall(leave))
  const again=openWorld(file,T.wall(leave))
  const guest={...stranger,site:C.zones[n].market},view=T.snapshot(again.state,guest)
  assert.ok(view.bazaar.visits.some(x=>x.host===v.host&&x.fire===fire))
  assert.ok(!/pantry|ties|presents/.test(JSON.stringify(view.bazaar)))
  again.tick(T.wall(fire))
  const cooking=openWorld(file,T.wall(fire))
  assert.equal(cooking.state.groceries.rows[n].homes[v.host].lastMeal,fire)
  cooking.tick(T.wall(end))
  const finished=openWorld(file,T.wall(back))
  finished.tick(midnight+4*day-minute)
  assert.deepEqual(finished.state.groceries,next.groceries)
  assert.equal(T.total(finished.state),680)
  const r=finished.state.groceries.rows[n]
  r.visits.push({...v})
  fs.writeFileSync(file,JSON.stringify(finished.state))
  assert.throws(()=>openWorld(file,midnight+4*day),/记录无效/)
  r.visits.pop()
  r.homes[v.host].given++
  fs.writeFileSync(file,JSON.stringify(finished.state))
  assert.throws(()=>openWorld(file,midnight+4*day),/记录无效/)
})

test('社区 v2 原地升级，配送中重启、来宾和街坊共用菜摊；伪造余粮会停止加载',t=>{
  const file=temp(t),s=T.fresh(midnight),G=require('../World/groceries')
  delete s.groceries;s.version=2
  fs.writeFileSync(file,JSON.stringify(s))
  const a=openWorld(file,midnight+minute*660)
  assert.equal(a.state.version,7)
  const z=C.zones[2],run=a.state.groceries.rows[2].run
  const before=openWorld(file,T.wall(run.until)-1)
  assert.deepEqual(before.state.groceries.rows[2].run,run)
  assert.equal(before.state.groceries.rows[2].stock,0)
  const store=openWorld(file,T.wall(run.until))
  const world=store.state,r=world.groceries.rows[2]
  assert.equal(r.stock,run.units)
  const m={site:z.market,goods:[],cash:5}
  world.credit+=5;world.fund-=5
  const snap=T.snapshot(world,m)
  assert.equal(snap.bazaar.stock,r.stock)
  assert.ok(!JSON.stringify(snap).includes('pantry'))
  assert.throws(()=>T.trade(world,m,'buy','时蔬篮/0'),/价格/)
  assert.equal(m.cash,5)
  const cost=G.price(r)
  T.trade(world,m,'buy','时蔬篮/'+cost)
  assert.equal(m.cash,5-cost)
  assert.equal(r.stock,run.units-1)
  assert.equal(T.total(world),680)
  store.save()
  const again=openWorld(file,T.wall(run.until)).state
  assert.equal(again.groceries.rows[2].stock,r.stock)
  assert.equal(T.total(again),680)
  again.groceries.rows[2].homes[0].pantry++
  fs.writeFileSync(file,JSON.stringify(again))
  assert.throws(()=>openWorld(file,T.wall(run.until)),/记录无效/)
})

test('社区服来宾亲自送货再买雨靴，更新库存与穿着，兼容仅认识基础款的旁观者',t=>{
  const F=require('../World/faces')
  let now=midnight+10*60*minute
  const opts={players:randomUUID(),agents:randomUUID(),file:temp(t),now:()=>now}
  const {handle}=createRoom(opts)
  const guest=handle(opts.players,{...join('水手甲'),look:F.wardrobe,fashion:1})
  const send=(action,data={})=>{now+=1500;return handle(guest.session,{action,...data})}
  function go(to){
    const moved=send('walk',{to})
    now=moved.members.find(p=>p.id===guest.self).trip.until
    return send('poll')
  }
  go('xingang70')
  send('load')
  go('boli66')
  assert.equal(send('deliver').town.purse.cash,5)
  const rail=r=>r.town.shops.find(p=>p.site==='zhonglou9').rack
  const before=go('zhonglou9')
  assert.throws(()=>send('buy',{expected:'灯塔雨靴/0'}),/价格|菜单/)
  const expected='灯塔雨靴/4'
  const worn=send('buy',{expected})
  assert.equal(rail(worn).wellies,rail(before).wellies-1)
  assert.equal(worn.town.purse.cash,1)
  assert.deepEqual(worn.town.purse.clothes,['wellies'])
  const self=r=>r.members.find(p=>p.id===guest.self)
  assert.equal(self(worn).look.shoes,3)
  assert.throws(()=>send('buy',{expected}),/买过/)
  const observer=handle(opts.agents,{...join('码头观察员'),look:F.wardrobe})
  assert.equal(rail(observer),undefined)
  assert.equal(self(observer).look.shoes,0)
  assert.equal(self(send('poll')).look.shoes,3)
})

test('世界 v6 原库存及现金不动，空服会购物，重启复原并拒绝改过的衣架',t=>{
  const file=temp(t),s=T.fresh(midnight)
  s.version=6
  delete s.clothes
  delete s.groceries.outlets
  for(const r of s.groceries.rows.slice(1)){
    delete r.rack;delete r.unpacked
    for(const p of r.homes){delete p.clothes;delete p.fitted}
  }
  fs.writeFileSync(file,JSON.stringify(s))
  const w=openWorld(file,midnight)
  assert.equal(w.state.version,7)
  assert.deepEqual(w.state.stores,s.stores)
  assert.equal(T.total(w.state),680)
  w.tick(midnight+8*day)
  assert.equal(T.total(w.state),680)
  assert.ok(Object.values(w.state.clothes.dressers).some(d=>d.receipts.length))
  assert.ok(w.state.groceries.rows.slice(1).some(r=>r.homes.some(p=>p.clothes)))
  const again=openWorld(file,midnight+8*day)
  assert.deepEqual(again.state.clothes,w.state.clothes)
  again.state.clothes.rack.mary++
  const bad=JSON.stringify(again.state)
  fs.writeFileSync(file,bad)
  assert.throws(()=>openWorld(file,midnight+8*day),/无效/)
  assert.equal(fs.readFileSync(file,'utf8'),bad)
})
