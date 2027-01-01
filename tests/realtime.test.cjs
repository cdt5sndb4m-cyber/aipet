const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const F=require('../World/faces')
const character={type:'avatar',name:'远舟',look:{...F.defaults,extra:3,shape:2,color:5,eye:1,skin:3},coat:3}
const load=s=>E.load(E.save(s,true)).state
function worldAt(utc){
  let millis=Date.parse(utc),monotonic=0
  // 构造受控设备时间，只用于单元测试。以独立虚拟设备加载同一套引擎。
  const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
  const machine=vm.createContext({Date:class extends Date{static now(){return millis}},
    performance:{now:()=>monotonic},URL,atob})
  // 使用实际客户端的加载次序，避免下一次拆分引擎时漏装依赖。
  const dir=path.resolve(__dirname,'../World')
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8')
  for(const [,file] of html.matchAll(/<script src="([a-z0-9-]+\.js)"><\/script>/g)){
    vm.runInContext(fs.readFileSync(path.join(dir,file),'utf8'),machine,{filename:file})
    if(file==='session.js')break
  }
  assert.ok(machine.BayWorld,'index.html did not load the world engine')
  return {api:machine.BayWorld,wait:m=>{millis+=m*60000;monotonic+=m*60000},moveSystem:m=>{millis+=m*60000}}
}

test('东八区跨年切日，禁止游戏内前进、快走和改名绕过建角，设备突变不推进',()=>{
  const {api:e,wait,moveSystem}=worldAt('2026-12-31T15:59:45Z')
  const s=e.real.fresh(77)
  assert.equal(e.real.label(s),'12月31日 23:59')
  assert.equal(s.now,1439)
  assert.throws(()=>e.command(s,{type:'name',name:'路人'}))
  assert.throws(()=>e.command(s,{type:'depart',site:'boli66'}),/创建/)
  assert.throws(()=>e.command(s,{...character,look:{...character.look,skin:8}}))
  assert.throws(()=>e.command(s,{...character,name:'<svg>'}))
  e.command(s,character)
  assert.throws(()=>e.command(s,{type:'go',site:'boli66'}))
  assert.throws(()=>e.advance(s,s.now+1))
  assert.throws(()=>e.presence.depart(s,'boli66',true))
  assert.equal(s.now,1439)
  e.command(s,{type:'depart',site:'boli66'})
  wait(1);e.real.sync(s)
  assert.equal(e.real.label(s),'01月01日 00:00')
  assert.equal(s.player.site,null)
  const other=e.load(e.save(s)).state
  wait(1);e.real.sync(other)
  assert.equal(other.player.site,'boli66')
  moveSystem(480)
  assert.throws(()=>e.real.sync(other),/时钟/)
  assert.equal(other.now,1441)
  moveSystem(-500)
  assert.throws(()=>e.real.sync(other),/时钟/)
})

test('新建角色五官和外套跨端还原，拒绝未来档、非法形象与被篡改的时钟字段',()=>{
  const s=E.real.fresh()
  E.command(s,character)
  assert.equal(s.player.coat,3)
  assert.deepEqual(s.player.look,character.look)
  assert.deepEqual(load(s),s)
  assert.notEqual(F.draw(s.player),F.draw({...s.player,look:F.defaults}))
  for(const [k,n] of Object.entries(F.limits)){
    assert.throws(()=>F.validate({...character.look,[k]:n}))
    assert.throws(()=>F.validate({...character.look,[k]:'0'}))
  }
  const v=JSON.parse(E.save(s))
  assert.equal(v.version,17)
  for(const x of [{timeline:null},{wallTime:0},{timeline:{...v.timeline,count:2}},{timeline:{...v.timeline,epochDay:-1}}])
    assert.throws(()=>E.load(JSON.stringify({...v,...x})))
  const ahead=worldAt('2037-06-05T12:15:00Z').api
  const copy=E.load(ahead.save(ahead.real.fresh())).state
  assert.throws(()=>E.real.sync(copy),/早于存档/)
})

test('存档离线超过七天仍完整同步，作息、结识和正在进行的活动经重放一致',()=>{
  const {api:e,wait}=worldAt('2026-12-27T13:40:00Z')
  const s=e.real.fresh()
  e.command(s,character)
  e.command(s,{type:'depart',site:'zhonglou1'})
  wait(7);e.real.sync(s)
  e.command(s,{type:'introduce',id:'kimi'})
  e.command(s,{type:'coach',id:'kimi'})
  assert.equal(s.now,1307)
  assert.equal(s.player.busy.until,1332)
  wait(24);e.real.sync(s)
  assert.equal(s.actors.kimi.guided,false)
  const copy=e.load(e.save(s)).state
  wait(1);e.real.sync(s)
  assert.equal(s.actors.kimi.guided,true)
  wait(11*1440);e.real.sync(s);e.real.sync(copy)
  assert.equal(s.now,1332+11*1440)
  assert.deepEqual(copy,s)
  assert.deepEqual(e.load(e.save(s)).state,s)
})

test('旧档快走按当时规则回放，首次向前对齐东八区，过滤私聊后迁移边界仍正确',()=>{
  const {api:e}=worldAt('2026-12-27T05:50:00Z')
  const old=e.create()
  e.command(old,{type:'go',site:'zhonglou1'})
  e.command(old,{type:'introduce',id:'kimi'})
  e.command(old,{type:'chat',id:'kimi',text:'保密信件'})
  const s=e.load(e.save(old,true)).state
  e.real.sync(s)
  assert.equal(s.now,1440+830)
  assert.ok(s.player.contacts.kimi)
  e.command(s,character)
  const safe=e.save(s)
  assert.doesNotMatch(safe,/保密信件/)
  const t=e.load(safe).state
  assert.equal(t.timeline.count,2)
  assert.equal(t.player.name,character.name)
  assert.equal(e.real.sync(t),false)
  assert.deepEqual(e.load(e.save(s,true)).state,s)
})

test('公共场所本地居民能独立交流猜拳，只有参与方记得结果，事件与真实相遇关联',()=>{
  const {api:e}=worldAt('2026-12-27T15:59:00Z')
  const s=e.real.fresh(77)
  const games=s.events.filter(ev=>ev.kind==='play')
  assert.ok(games.length>0)
  for(const g of games){
    const meet=s.events.find(ev=>ev.id===g.source)
    assert.equal(meet.kind,'meet')
    assert.deepEqual(meet.who,g.who)
    assert.equal(g.time,meet.time)
    assert.notEqual(g.place,'home')
    assert.equal(g.lines.length,4)
    const outcome=e.social.result(...g.hands)
    assert.equal(g.winner,outcome===0?null:g.who[outcome===1?0:1])
    for(const id of s.ids)if(!g.who.includes(id))assert.ok(!s.actors[id].memory.some(x=>x.id===g.id))
  }
  assert.deepEqual(e.load(e.save(s)).state,s)
})

test('本地玩家走到食堂选座，餐费与库存只结一次，等餐时跨端读档接着送餐，收桌后才开放',()=>{
  const {api:e,wait}=worldAt('2026-12-27T11:10:00Z')
  // 十二位居民中，这一天两次点单都有库存，可以单独检验清桌时间。
  const s=e.real.fresh(13),site='tushu20'
  e.command(s,character)
  assert.throws(()=>e.command(s,{type:'dine',site,seat:3}),/先走到/)
  e.command(s,{type:'depart',site})
  wait(45);e.real.sync(s)
  const initial=e.counter(s,site),cash=s.player.cash
  for(const seat of [0,1,'2',-1,5])assert.throws(()=>e.command(s,{type:'dine',site,seat}))
  assert.equal(s.player.cash,cash)
  e.command(s,{type:'dine',site,seat:3})
  assert.equal(s.player.cash,cash-initial.price)
  assert.equal(e.counter(s,site).stock,initial.stock-1)
  assert.equal(s.player.items.length,0)
  assert.throws(()=>e.command(s,{type:'depart',site:'boli66'}))
  assert.throws(()=>e.command(s,{type:'dine',site,seat:2}))
  wait(1);e.real.sync(s)
  assert.equal(e.presence.locate(s).task,'wait')
  const saved=e.save(s),copy=e.load(saved).state
  assert.equal(e.save(copy),saved)
  assert.equal(e.presence.locate(copy,'npc6').task,'serveDish')
  wait(1);e.real.sync(copy)
  assert.equal(e.presence.locate(copy).task,'dine')
  wait(16);e.real.sync(copy)
  assert.equal(copy.player.busy,null)
  assert.equal(e.daily.menu(copy,site)[3].dirty,true)
  assert.ok(e.counter(copy,site).stock>0)
  assert.throws(()=>e.command(copy,{type:'dine',site,seat:3}),/收拾/)
  wait(1);e.real.sync(copy)
  assert.equal(e.presence.locate(copy,'npc6').task,'wipe')
  wait(1);e.real.sync(copy)
  assert.equal(e.daily.menu(copy,site)[3].taken,false)
  assert.equal(e.presence.locate(copy,'npc6').task,'clear')
  e.command(copy,{type:'dine',site,seat:3})
  e.command(copy,{type:'stand',site})
  assert.equal(copy.player.busy,null)
  assert.equal(e.daily.menu(copy,site)[3].dirty,true)
  assert.equal(e.save(e.load(e.save(copy)).state),e.save(copy))
})
test('v6 先按旧规则重算到最后一条指令，再启用堂食，v7 不接受倒退边界',()=>{
  const {api:e,wait}=worldAt('2026-12-27T11:10:00Z')
  const s=e.real.fresh(7)
  e.command(s,character)
  e.command(s,{type:'depart',site:'boli66'})
  wait(34);e.real.sync(s)
  const old={...JSON.parse(e.save(s)),version:6}
  delete old.service
  const converted=e.load(JSON.stringify(old)).state
  assert.equal(converted.floor.service.start,converted.now)
  assert.equal(converted.floor.service.count,2)
  assert.equal(converted.floor.orders.length,0)
  e.command(converted,{type:'purchase',site:'boli66'})
  const raw=e.save(converted)
  assert.equal(e.save(e.load(raw).state),raw)
  for(const service of [null,{start:0,count:10},{start:converted.now+1,count:2},{start:-1,count:2}])
    assert.throws(()=>e.load(JSON.stringify({...JSON.parse(raw),service})),/启用时间/)
})

test('v7 结算过的购物和余额原样带入，v9 可在采购途中重放并拒绝伪造的启用点',()=>{
  const {api:e,wait}=worldAt('2026-12-26T16:00:00Z')
  const s=e.create(1,0,0,0)
  s.timeline={...e.real.fresh(1).timeline}
  e.daily.setup(s,true,false)
  e.command(s,character)
  e.command(s,{type:'depart',site:'boli66'})
  wait(550);e.real.sync(s)
  e.command(s,{type:'purchase',site:'boli66'})
  const old={...JSON.parse(e.save(s)),version:7}
  const copy=e.load(JSON.stringify(old)).state
  assert.deepEqual(copy.stores,s.stores)
  assert.deepEqual(copy.player,s.player)
  assert.equal(copy.floor.supply.start,550)
  wait(380);e.real.sync(copy)
  assert.ok(copy.floor.supply.truck)
  const raw=e.save(copy),data=JSON.parse(raw)
  assert.equal(data.version,17)
  assert.equal(e.save(e.load(raw).state),raw)
  for(const chain of [null,{count:4,start:550},{count:3,start:-1},{count:3,start:931}])
    assert.throws(()=>e.load(JSON.stringify({...data,chain})),/启用时间/)
})

test('乘车须赶上真实班次，途中站点、车内和下车后存档重放不能把人直接送到目的地',()=>{
  const {api:e,wait}=worldAt('2026-12-28T00:00:00Z')
  let s=e.real.fresh(1)
  const B=e.groceries.transit,site=e.city.zones[2].market
  const trip=B.plan(s.player.site,site,s.now,e.weather(s)==='雨')
  const ride={type:'ride',site,run:trip.run}
  assert.throws(()=>e.command(s,ride),/创建/)
  e.command(s,character)
  assert.throws(()=>e.command(s,{...ride,run:'101-E999'}),/直达/)
  assert.throws(()=>e.command(s,{...ride,site:e.city.zones[9].market}),/直达/)
  e.command(s,{...ride,until:s.now})
  const clean=value=>JSON.parse(JSON.stringify(value))
  assert.deepEqual(clean(s.player.trip),clean({...trip,seat:1,missed:0,ranks:[0],legs:[{...trip.legs[0],seat:1,missed:0,ranks:[0]}]}))
  const raw=JSON.parse(e.save(s))
  assert.equal(raw.version,17)
  assert.throws(()=>e.load(JSON.stringify({...raw,version:10})),/不符/)
  for(const moment of [trip.wait,trip.leave,trip.off,trip.off+1]){
    wait(moment-s.now);e.real.sync(s)
    const here=e.presence.locate(s)
    assert.equal(here.site,null)
    assert.equal(s.player.room,null)
    assert.throws(()=>e.command(s,ride))
    assert.throws(()=>e.command(s,{type:'greens',site,expected:'时蔬篮/1'}))
    s=e.load(e.save(s)).state
    assert.deepEqual(e.presence.locate(s),here)
    assert.equal(s.player.trip.until,trip.until)
  }
  wait(trip.until-s.now);e.real.sync(s)
  assert.equal(s.player.site,site)
  assert.equal(s.player.trip,null)
  assert.equal(e.load(e.save(s)).state.player.site,site)
})

test('从家去剧院换乘，回程被真实散场队伍挤下末班车，跨午夜换机沿街走完',()=>{
  const {api:e,wait}=worldAt('2026-12-28T10:00:00Z'),B=e.groceries.transit
  let s=e.real.fresh(5)
  e.command(s,character)
  const theatre=e.city.zones[15].source,to=e.city.zones[9].market
  const take=site=>{
    const plan=B.plan(s.player.site,site,s.now,e.weather(s)==='雨')
    e.command(s,{type:'ride',site,run:B.code(plan)})
    return s.player.trip
  }
  const check=(at,mode)=>{
    wait(at-s.now);e.real.sync(s)
    const p=e.presence.locate(s)
    assert.equal(p.mode,mode)
    const raw=e.save(s,true)
    assert.ok(!raw.includes('"tickets"')&&!raw.includes('"seat"'))
    s=e.load(raw).state
    assert.deepEqual(e.presence.locate(s),p)
    assert.equal(e.save(s,true),raw)
  }
  const out=take(theatre)
  assert.equal(out.legs.length,2)
  check(out.off+1,'transfer')
  check(out.legs[1].leave,'ride')
  check(out.until,'free')
  check(1358,'free')
  assert.equal(s.player.site,theatre)
  const back=take(to)
  assert.ok(back.walk?.missed&&back.until>1440)
  check(back.wait,'wait')
  check(back.walk.at,'night')
  check(1440,'night')
  check(back.until-1,'night')
  check(back.until,'free')
  assert.equal(s.player.site,to)
})

test('v11 在途直达档维持原时刻表，换乘客流在次日启用，拒绝篡改启用日',()=>{
  const {api:e,wait}=worldAt('2026-12-28T00:00:00Z')
  const s=e.real.fresh(5),B=e.groceries.transit
  e.command(s,character)
  const site=e.city.zones[3].market,t=B.plan(s.player.site,site,s.now)
  e.command(s,{type:'ride',site,run:t.run})
  wait(t.leave-s.now);e.real.sync(s)
  const old={...JSON.parse(e.save(s)),version:11}
  delete old.routesAt
  const copy=e.load(JSON.stringify(old)).state
  assert.equal(copy.player.trip.until,t.until)
  assert.equal(B.snapshot(copy.groceries).extended,false)
  const next=JSON.parse(e.save(copy))
  assert.equal(next.routesAt,1440)
  for(const routesAt of [-1440,1439,2880,null])assert.throws(()=>e.load(JSON.stringify({...next,routesAt})),/启用时间/)
  wait(1440-copy.now);e.real.sync(copy)
  assert.ok(B.snapshot(copy.groceries).extended)
  assert.equal(copy.player.site,site)
})

test('捎菜要亲自到门牌，送达后留在门口，居民按余粮采购，回家收取，不得重复赠送',()=>{
  const {api:e,wait}=worldAt('2026-12-28T03:20:00Z'),s=e.real.fresh(1)
  e.command(s,character)
  const z=e.city.zones[1],p=z.locals[0],h=s.groceries.rows[1].homes[0]
  const drop={type:'leaveGreens',site:p.home,room:p.room}
  const walk=site=>{
    e.command(s,{type:'depart',site})
    wait(s.player.trip.until-s.now)
    e.real.sync(s)
  }
  walk(z.market)
  for(let i=0;i<2;i++){
    const price=e.groceries.price(s.groceries.rows[1])
    e.command(s,{type:'greens',site:z.market,expected:'时蔬篮/'+price})
  }
  assert.throws(()=>e.command(s,drop),/楼下/)
  walk(p.home)
  assert.throws(()=>e.command(s,{...drop,room:z.locals[4].room}),/楼下/)
  e.command(s,drop)
  assert.equal(s.player.greens,1)
  assert.deepEqual([h.pantry,h.parcel,h.presents],[0,1,1])
  assert.throws(()=>e.command(s,drop),/存粮/)
  const data=JSON.parse(e.save(s)),copy=e.load(JSON.stringify(data)).state
  assert.equal(copy.groceries.rows[1].homes[0].parcel,1)
  assert.throws(()=>e.load(JSON.stringify({...data,version:9})),/不符/)
  wait(p.end-s.now+80)
  e.real.sync(s);e.real.sync(copy)
  assert.equal(h.parcel,0)
  assert.ok(h.bought<=1)
  assert.equal(h.meals,1)
  assert.throws(()=>e.command(s,drop),/下班/)
  assert.deepEqual(s.groceries,copy.groceries)
  assert.ok(e.groceries.valid(s.groceries,s.now))
})

test('本地玩家走到集市共用库存，在家炒菜吃饭，旧版不能伪造新指令，途中换机只吃一份',()=>{
  const {api:e,wait}=worldAt('2026-12-28T03:20:00Z')
  const s=e.real.fresh(1)
  e.command(s,character)
  const old=JSON.parse(e.save(s))
  old.version=8
  const copy=e.load(JSON.stringify(old)).state
  const site=e.city.zones[1].market
  const travel=(game,to)=>{
    e.command(game,{type:'depart',site:to})
    wait(game.player.trip.until-game.now)
    e.real.sync(game)
  }
  assert.throws(()=>e.command(copy,{type:'greens',site}),/先走到/)
  travel(copy,site)
  const market=copy.groceries.rows[1],stock=market.stock,price=e.groceries.price(market)
  assert.ok(stock>0)
  assert.throws(()=>e.command(copy,{type:'greens',site,expected:'时蔬篮/0'}),/价格/)
  assert.equal(copy.player.cash,60)
  e.command(copy,{type:'greens',site,expected:'时蔬篮/'+price})
  assert.equal(market.stock,stock-1)
  assert.equal(copy.player.cash,60-price)
  const dinner={type:'supper',site:'boli88'}
  assert.throws(()=>e.command(copy,dinner),/先回到/)
  travel(copy,'boli88')
  e.command(copy,dinner)
  assert.equal(e.presence.locate(copy).spot,'stove')
  assert.equal(copy.player.greens,0)
  assert.throws(()=>e.command(copy,dinner))
  const data=JSON.parse(e.save(copy))
  assert.equal(data.version,17)
  const other=e.load(JSON.stringify(data)).state
  data.version=8
  assert.throws(()=>e.load(JSON.stringify(data)),/不符/)
  wait(10);e.real.sync(other)
  assert.equal(e.presence.locate(other).task,'dine')
  wait(12);e.real.sync(other)
  assert.equal(other.player.suppers,1)
  assert.throws(()=>e.command(other,dinner),/买/)
  assert.equal(e.load(e.save(other)).state.player.suppers,1)
})

test('十四位居民自然相识。早班观潮、咖啡店试烤、晚班巡灯都有作息、私聊和独立周作品',()=>{
  const {api:e,wait}=worldAt('2026-12-27T00:00:00Z'),s=e.real.fresh(1)
  e.command(s,character)
  assert.equal(s.ids.length,14)
  assert.equal(new Set(s.ids.map(id=>s.roster[id].name)).size,14)
  const shifts=[['chengxi','chaoxi21','水尺'],['tangli','boli92','面包'],['wandeng','dengshou2','夜航']]
  for(const [id,site,topic] of shifts){
    const p=s.roster[id],a=s.actors[id]
    assert.equal(a.messages.length,0)
    const chat={type:'chat',id,text:topic}
    assert.throws(()=>e.command(s,chat),/还不认识/)
    const meet={type:'introduce',id}
    assert.throws(()=>e.command(s,meet))
    wait(Math.max(0,p.start-s.now))
    e.real.sync(s)
    e.command(s,{type:'depart',site})
    wait(s.player.trip.until-s.now)
    e.real.sync(s)
    assert.equal(e.presence.locate(s,id).site,site)
    assert.equal(a.mode,'work')
    e.command(s,meet)
    assert.equal(s.player.contacts[id].site,site)
    assert.ok(a.messages.at(-1).text.includes(p.intro))
    assert.throws(()=>e.command(s,meet),/已经认识/)
    e.command(s,chat)
    assert.equal(a.messages.at(-1).text,p.answer)
    assert.equal(e.load(e.save(s,true)).state.actors[id].messages.at(-1).text,p.answer)
    assert.ok(!e.save(s).includes(p.answer))
  }
  wait(14*1440)
  e.real.sync(s)
  for(const [id] of shifts){
    const a=s.actors[id]
    assert.ok(a.earned>0&&a.skill>0)
    assert.equal(a.album.length,2)
  }
  assert.equal(new Set(shifts.map(([id])=>s.actors[id].album[0].title)).size,3)
  assert.equal(e.save(e.load(e.save(s,true)).state,true),e.save(s,true))
})

test('v12 进城时才安排新邻居，不覆写旧名、地址、联系人或私聊，过滤私聊后仍只入住一次',()=>{
  const {api:e,wait}=worldAt('2026-12-27T02:00:00Z')
  const old=JSON.parse(e.save(e.real.fresh(1),true))
  delete old.arrivals
  delete old.correspondents
  old.version=12
  const resident={type:'moveIn',name:'澄汐',home:'chaoxi7_306',model:'kimi',tint:0,template:'doubao',job:'gpt',bio:'老邻居'}
  old.commands=[{...character,id:'player',time:0},{...resident,id:'guest1',time:1},
    {type:'depart',id:'player',site:'chaoxi21',time:500},{type:'introduce',id:'shen',time:550},
    {type:'note',id:'shen',time:551,text:'私密备忘'},{type:'chat',id:'shen',time:552,text:'私密来信',online:false}]
  const s=e.load(JSON.stringify(old)).state
  assert.equal(s.ids.length,10)
  assert.equal(JSON.parse(e.save(s)).version,12)
  const before=JSON.stringify([s.actors.shen,s.player,s.stores,s.roster.guest1]),fund=s.floor.fund
  assert.equal(e.real.sync(s),true)
  assert.equal(e.real.sync(s),false)
  assert.equal(s.ids.length,15)
  assert.equal(s.arrivals.start,600)
  assert.equal(s.arrivals.count,6)
  assert.equal(s.floor.fund,fund-40)
  assert.equal(JSON.stringify([s.actors.shen,s.player,s.stores,s.roster.guest1]),before)
  assert.equal(s.roster.guest1.home,'chaoxi7_306')
  assert.equal(s.roster.chengxi.name,'澄汐·2')
  assert.ok(s.roster.chengxi.intro.includes('澄汐·2'))
  assert.equal(s.roster.chengxi.home,'chaoxi7_305')
  assert.equal(s.actors.shen.note,'私密备忘')
  assert.equal(e.command(s,{...resident,home:'boli88_2105',name:'小苗',model:'tangli',template:'chengxi',job:'wandeng'}),'guest2')
  wait(32);e.real.sync(s)
  for(const privateData of [true,false]){
    const save=e.save(s,privateData),data=JSON.parse(save)
    assert.equal(data.version,17)
    assert.equal(data.arrivals.count,privateData?6:4)
    assert.equal(save.includes('私密'),privateData)
    const copy=e.load(save).state
    assert.equal(copy.ids.length,16)
    assert.equal(copy.player.contacts.shen.since,550)
    assert.equal(copy.roster.guest2.model,'tangli')
    assert.equal(copy.floor.fund,s.floor.fund)
    assert.equal(e.save(copy,privateData),save)
    for(const x of [{start:0,count:2},{start:633,count:2},{start:600,count:91},{start:450,count:-1}])
      assert.throws(()=>e.load(JSON.stringify({...data,arrivals:x})))
  }
})

test('模型拟人形象有独立介绍。公共线索不暴露住宅、路上位置或提前添加联系人',()=>{
  const {api:e,wait}=worldAt('2026-12-26T16:00:00Z'),s=e.real.fresh(1),B=require('../World/catalog')
  e.command(s,character)
  assert.equal(Object.keys(B.stars).length,11)
  assert.equal(new Set(Object.values(B.stars).map(p=>p.card)).size,11)
  for(const id of Object.keys(B.stars)){
    const p=s.roster[id],hint=e.presence.hint(s,id)
    assert.equal(hint.publicNow,false)
    assert.ok(Object.values(e.city.venues).includes(hint.site))
    assert.notEqual(hint.site,e.city.roomFor(s,id,'home').site)
    assert.ok(B.introduction(p).includes(p.name))
    assert.throws(()=>e.command(s,{type:'chat',text:'你好',id}),/还不认识/)
  }
  assert.equal(e.presence.hint(s,'glm').site,e.city.venues.books)
  assert.equal(Object.keys(s.player.contacts).length,0)
  wait(550);e.real.sync(s)
  assert.ok(e.presence.hint(s,'shen').publicNow)
  e.command(s,{type:'depart',site:'chaoxi21'})
  wait(s.player.trip.until-s.now);e.real.sync(s)
  e.command(s,{type:'introduce',id:'shen'})
  assert.match(s.actors.shen.messages.at(-1).text,/小鲸.*DeepSeek/)
  assert.match(e.reply(s,s.actors.shen,'尾巴上是什么？'),/星座/)
  assert.match(e.reply(s,s.actors.shen,'我们怎么认识的'),/渡轮码头/)
  assert.match(e.reply(s,s.actors.shen,'你在忙什么'),/鱼箱/)
  assert.match(e.reply(s,s.actors.shen,'现在在哪里'),/潮汐路/)
  e.command(s,{type:'chat',id:'shen',text:'早',online:true})
  const packet=e.agents.observe(s,'shen','喜欢看海')
  assert.match(packet.persona,/小鲸.*DeepSeek.*喜欢看海/)
  assert.match(packet.facts.occupation,/物资/)
  assert.ok(!packet.facts.postcard)
  assert.ok(!s.player.contacts.gpt)
  assert.throws(()=>e.agents.observe(s,'gpt'))
})

test('跨天明信片由练习、实际到岗、配画和盖戳触发。可中途换设备，须到钟楼才能取一次',()=>{
  const {api:e,wait}=worldAt('2026-12-26T16:00:00Z')
  let s=e.real.fresh(1)
  e.command(s,character)
  const until=t=>{assert.ok(t>=s.now);wait(t-s.now);e.real.sync(s)}
  const go=site=>{e.command(s,{type:'depart',site});until(s.player.trip.until)}
  const meet=id=>e.command(s,{type:'introduce',id})
  const collect=()=>e.command(s,{type:'collectMail',site:'zhonglou1'})
  until(490);go('zhonglou1');meet('yuanbao');meet('gpt')
  assert.match(s.actors.gpt.messages.at(-1).text,/小谷.*ChatGPT/)
  assert.match(e.reply(s,s.actors.gpt,'跑步的时候呢'),/龙翼/)
  assert.match(e.reply(s,s.actors.gpt,'现在在忙吗'),/账本/)
  assert.throws(collect,/取信格/)
  until(550);go('chaoxi21');meet('shen')
  until(895);go('tushu1');meet('wenxin')
  assert.equal(e.presence.locate(s,'wenxin').task,'brush')
  until(1200)
  assert.ok(s.actors.yuanbao.postcard.illustrated)
  assert.ok(!s.actors.gpt.postcard.illustrated,'到岗之后写的信等下一班')
  const save=e.save(s,true)
  until(2300)
  assert.equal(s.actors.wenxin.batch.cards.length,3)
  const intermediate=e.save(s)
  s=e.load(intermediate).state
  assert.equal(e.save(s),intermediate)
  until(3370)
  const cards=e.daily.shifts.mail(s)
  assert.equal(cards.length,4)
  for(const c of cards){
    assert.ok(s.player.contacts[c.id].since<=c.written&&c.written<c.illustrated&&c.illustrated<c.posted)
    assert.equal(e.week.isOff(s,'wenxin',e.day(c.illustrated)),false)
    assert.equal(e.week.isOff(s,'yuanbao',e.day(c.posted)),false)
    assert.equal(c.claimed,undefined)
  }
  const offline=e.load(save).state
  e.real.sync(offline)
  assert.deepEqual(e.daily.shifts.mail(offline),cards)
  assert.throws(collect,/走到/)
  assert.throws(()=>e.command(s,{type:'collectMail',site:'tushu1'}),/钟楼/)
  go('zhonglou1')
  assert.match(collect(),/4 张/)
  assert.throws(collect,/取信格/)
  assert.match(e.context(s,'shen').postcard,/取走/)
  const claimed=s.now
  until(9*1440)
  for(const personal of [true,false]){
    const v=e.save(s,personal),copy=e.load(v).state
    assert.equal(e.save(copy,personal),v)
    assert.equal(e.daily.shifts.mail(copy).length,4)
    assert.ok(e.daily.shifts.mail(copy).every(c=>c.claimed===claimed))
    assert.ok(copy.actors.yuanbao.earned>0&&copy.actors.wenxin.earned>0)
    assert.ok(copy.actors.yuanbao.album.length&&copy.actors.wenxin.album.length)
  }
})

test('v13 先回放原班表，v14 再入住。自建邻居借用形象和职业后仍保留自己的身份',()=>{
  const {api:e}=worldAt('2026-12-27T02:00:00Z')
  const old=JSON.parse(e.save(e.real.fresh(1),true))
  old.version=13
  delete old.correspondents
  const guest={type:'moveIn',name:'金铃',home:'zhonglou5_506',model:'shen',tint:45,template:'gpt',job:'gpt',bio:'我叫金铃'}
  old.commands=[{...character,id:'player',time:0},{...guest,id:'guest1',time:1},
    {type:'depart',id:'player',site:'chaoxi21',time:500},{type:'introduce',id:'shen',time:550},
    {type:'chat',id:'shen',time:551,text:'私人记录',online:false}]
  const open=()=>e.load(JSON.stringify(old)).state
  const s=open()
  assert.equal(s.ids.length,13)
  assert.equal(s.actors.wenxin,undefined)
  assert.equal(JSON.parse(e.save(s)).version,13)
  const tooEarly={...guest,id:'guest2',time:552,home:'boli88_2105',name:'旧班',model:'wenxin'}
  assert.throws(()=>e.load(JSON.stringify({...old,commands:[...old.commands,tooEarly]})),/外观/)
  const cash=s.floor.fund,store=JSON.stringify(s.stores)
  assert.ok(e.real.sync(s))
  assert.equal(s.floor.fund,cash-16)
  assert.equal(JSON.stringify(s.stores),store)
  assert.equal(s.roster.yuanbao.name,'金铃·2')
  assert.notEqual(s.roster.yuanbao.home,guest.home)
  assert.equal(s.roster.guest1.home,guest.home)
  assert.equal(s.actors.shen.postcard,undefined)
  assert.equal(e.real.sync(s),false)
  assert.ok(!e.context(s,'guest1').character)
  assert.doesNotMatch(e.reply(s,s.actors.guest1,'你是谁'),/白龙|鲸鲨/)
  assert.equal(e.command(s,{...guest,name:'铃芽',model:'wenxin',job:'wenxin',template:'yuanbao',home:'boli88_2105'}),'guest2')
  for(const personal of [true,false]){
    const raw=e.save(s,personal),data=JSON.parse(raw)
    assert.equal(data.correspondents.count,personal?5:4)
    assert.equal(data.correspondents.start,600)
    assert.equal(raw.includes('私人记录'),personal)
    assert.equal(e.save(e.load(raw).state,personal),raw)
    for(const marker of [null,{count:-1,start:600},{count:8,start:600},{count:2,start:602},{count:3,start:0}])
      assert.throws(()=>e.load(JSON.stringify({...data,correspondents:marker})))
  }
})

test('居民和玩家消耗同一批晚餐。最后一份售出后，收桌也不会凭空补回库存',()=>{
  const {api:e,wait}=worldAt('2026-12-27T11:10:00Z')
  const s=e.real.fresh(1),site='tushu20',order={type:'dine',site,seat:3}
  e.command(s,character)
  e.command(s,{type:'depart',site})
  wait(45);e.real.sync(s)
  assert.equal(e.counter(s,site).stock,1)
  e.command(s,order)
  wait(20);e.real.sync(s)
  assert.equal(e.counter(s,site).stock,0)
  assert.equal(e.daily.menu(s,site)[3].taken,false)
  const cash=s.player.cash
  assert.throws(()=>e.command(s,order),/售罄/)
  assert.equal(s.player.cash,cash)
  assert.equal(e.counter(e.load(e.save(s)).state,site).stock,0)
})

test('试烤从实收原料预留一份，面板、库存与动作同步，售出不再出现。轮休不留料',()=>{
  const {api:e,wait}=worldAt('2026-12-26T16:00:00Z')
  let s=e.real.fresh(1)
  const M=require('../World/motion'),W=require('../World/identity'),X=require('../World/supply')
  e.command(s,character)
  const until=at=>{wait(at-s.now);e.real.sync(s)}
  const inspect=(id,spot,task,prop)=>{
    const loc=e.presence.locate(s,id)
    assert.equal(loc.spot,spot)
    assert.equal(loc.task,task)
    const html=M.draw(W.local(s.roster[id]),loc)
    assert.ok(html.includes('data-task="'+task+'"')&&html.includes(prop))
    return html
  }
  const site='boli92',store=()=>e.counter(s,site),flour=()=>s.floor.supply.bins[site].stock[0]
  until(411)
  inspect('chengxi','rail','scope','bay-telescope')
  until(425)
  assert.match(s.actors.chengxi.shiftNote.text,/石阶第 [1-7] 级/)
  until(480)
  e.command(s,{type:'depart',site})
  until(494)
  const available=store().stock,used=s.floor.supply.used[0]
  assert.equal(flour(),1)
  assert.ok(available>0)
  assert.equal(s.floor.bake.start,undefined)
  until(495)
  inspect('tangli','bench','knead','bay-dough')
  assert.equal(flour(),0)
  assert.equal(s.floor.supply.used[0],used+1)
  assert.equal(store().supply.batch,1)
  assert.equal(store().stock,available)
  until(510)
  assert.match(e.presence.locate(s,'tangli').label,/醒发/)
  const raw=e.save(s)
  s=e.load(raw).state
  assert.equal(e.save(s),raw)
  until(529)
  inspect('tangli','bench','oven','bay-wick')
  until(533)
  const board=inspect('tangli','bench','plate','data-sandwich="assembly"')
  for(const layer of ['blade','heel','lettuce','vegetable','crown'])
    assert.ok(board.includes('data-bakery-part="'+layer+'"'),layer)
  assert.equal(store().stock,available)
  until(534)
  const closing=inspect('tangli','bench','plate','data-bread-board')
  assert.doesNotMatch(closing,/class="bay-crate/)
  assert.equal(store().stock,available)
  assert.equal(store().item,'热三明治')
  until(535)
  assert.equal(store().stock,available+1)
  assert.equal(store().item,'辫子面包三明治')
  const cash=s.player.cash,price=store().price
  assert.throws(()=>e.command(s,{type:'purchase',site,expected:'热三明治/'+price}),/菜单/)
  e.command(s,{type:'purchase',site,expected:store().item+'/'+price})
  assert.equal(s.player.cash,cash-price)
  assert.equal(s.player.items.at(-1).item,'辫子面包三明治')
  assert.equal(store().item,'热三明治')
  assert.equal(store().stock,available)
  until(1010)
  inspect('wandeng','lantern','light','bay-lantern')
  until(1020)
  assert.match(s.actors.wandeng.shiftNote.text,/防波堤/)
  until(1440*3+810)
  assert.ok(e.week.isOff(s,'tangli',3))
  assert.notEqual(s.floor.bake.day,3)
  assert.notEqual(s.actors.tangli.mode,'work')
  assert.equal(s.stores.cafe.stock+s.stores.cafe.sold,s.stores.cafe.received)
  assert.ok(X.valid(s.floor.supply,s.now,true))
  assert.equal(e.save(e.load(e.save(s)).state),e.save(s))
})

test('分层衣橱随存档跨端迁移，v14 旧档启用居民衣柜后不能伪称旧版',()=>{
  const {api:e}=worldAt('2026-12-28T02:00:00Z'),s=e.real.fresh(94)
  e.command(s,character)
  const old=JSON.parse(e.save(s))
  assert.equal(old.version,17)
  old.version=14;delete old.tailoring
  const upgraded=e.load(JSON.stringify(old)).state
  assert.equal(JSON.parse(e.save(upgraded)).version,14)
  const look={...F.layers,hair:8,color:7,extra:2,iris:5,brow:3,cheek:1,clip:4,dye:7,bag:3,shoes:2,nose:2}
  e.command(upgraded,{...character,look})
  for(const personal of [false,true]){
    const raw=JSON.parse(e.save(upgraded,personal))
    assert.equal(raw.version,17)
    assert.deepEqual(raw.commands[0].look,old.commands[0].look)
    const copy=e.load(JSON.stringify(raw)).state
    assert.deepEqual({...copy.player.look},look)
    assert.equal(copy.player.coat,character.coat)
    assert.throws(()=>e.load(JSON.stringify({...raw,version:14})),/不符/)
    raw.commands.at(-1).look.clip=90
    assert.throws(()=>e.load(JSON.stringify(raw)),/外观/)
  }
})

test('织岸试背不等于拥有，按真实班次付款扣库存，旧档购物记录和常穿架一起迁移',()=>{
  const {api:e,wait}=worldAt('2026-12-28T02:00:00Z'),s=e.real.fresh(77),site='zhonglou9'
  const look={...F.wardrobe,bag:4,bottom:3,hem:2,sole:4,clip:1,extra:2}
  const style={...character,look},row=F.suit(style)
  e.command(s,character)
  const start=e.save(s)
  assert.throws(()=>e.command(s,style),/帆布包/)
  assert.throws(()=>e.command(s,{...style,look:F.wardrobe,closet:[row]}),/帆布包/)
  assert.equal(e.save(s),start)
  assert.throws(()=>e.command(s,{type:'purchase',site}),/先走到/)
  e.command(s,{type:'depart',site})
  wait(55);e.real.sync(s)
  const offer=e.counter(s,site),money=s.player.cash
  assert.equal(offer.item,'帆布包')
  e.command(s,{type:'purchase',site,expected:offer.item+'/'+offer.price})
  assert.equal(e.counter(s,site).stock,offer.stock-1)
  assert.equal(s.player.cash,money-offer.price)
  const old=JSON.parse(e.save(s))
  assert.equal(old.version,17)
  const live=e.load(JSON.stringify(old)).state
  assert.ok(F.ownsTote(live.player))
  const list=[row]
  e.command(live,{...style,closet:list})
  row.bag=2
  assert.equal(live.player.closet[0].bag,4)
  assert.equal(live.commands.at(-1).closet[0].bag,4)
  e.command(live,{...style,look:F.wardrobe})
  for(const personal of [true,false]){
    const data=JSON.parse(e.save(live,personal))
    assert.equal(data.version,17)
    assert.throws(()=>e.load(JSON.stringify({...data,version:15})),/不符/)
    const copy=e.load(JSON.stringify(data)).state
    assert.equal(copy.player.closet[0].bag,4)
    assert.equal(copy.player.look.bag,0)
    e.command(copy,{...style,closet:[]})
    assert.equal(copy.player.closet.length,0)
    assert.equal(copy.player.cash,money-offer.price)
    assert.equal(copy.player.items.length,1)
    assert.equal(e.load(e.save(copy)).state.player.closet.length,0)
    data.commands.find(c=>c.closet).closet[0].hem=8
    assert.throws(()=>e.load(JSON.stringify(data)),/外观/)
  }
})

test('织岸六款按款结算，试衣、伪造收藏、乱价、异地购买和重复扣款均不改变余额与库存',()=>{
  const T=require('../World/tailor')
  const {api:e,wait}=worldAt('2026-12-28T02:00:00Z'),s=e.real.fresh(77)
  const checkout=g=>({type:'purchase',site:T.site,sku:g.id,expected:g.item+'/'+g.price})
  e.command(s,character)
  assert.throws(()=>e.command(s,checkout(T.goods[0])),/先走到/)
  e.command(s,{type:'depart',site:T.site})
  wait(60);e.real.sync(s)
  const b=s.floor.retail[T.site],ledger=()=>JSON.stringify([s.player,s.floor.fund,b,s.commands])
  for(const g of T.goods){
    const before=ledger(),cash=s.player.cash,stock=b.rack[g.id],fund=s.floor.fund
    const style={...character,...T.tryOn(s.player,g,F)}
    const sale=checkout(g)
    assert.throws(()=>e.command(s,style),/织岸/)
    assert.throws(()=>e.command(s,{...style,look:F.wardrobe,coat:0,closet:[F.suit(style)]}),/织岸/)
    for(const patch of [{expected:g.item+'/1'},{sku:'__proto__'},{sku:3},{expected:undefined}])
      assert.throws(()=>e.command(s,{...sale,...patch}))
    assert.equal(ledger(),before)
    assert.ok(stock>0)
    e.command(s,sale)
    assert.equal(s.player.cash,cash-g.price)
    assert.equal(s.floor.fund,fund+g.price)
    assert.equal(b.rack[g.id],stock-1)
    e.command(s,{...style,closet:[F.suit(style)]})
    const after=ledger()
    assert.throws(()=>e.command(s,sale),/衣柜/)
    assert.equal(ledger(),after)
  }
  assert.equal(s.player.cash,25)
  for(const personal of [false,true]){
    const raw=JSON.parse(e.save(s,personal)),copy=e.load(JSON.stringify(raw)).state
    assert.deepEqual(copy.player,s.player)
    assert.deepEqual(copy.floor.retail[T.site],b)
    assert.throws(()=>e.load(JSON.stringify({...raw,version:16})),/不符/)
    assert.throws(()=>e.load(JSON.stringify({...raw,tailoring:{count:0,start:raw.now+5}})),/衣柜/)
  }
  wait(530);e.real.sync(s)
  assert.throws(()=>e.command(s,checkout(T.goods[0])),/下班/)
})

test('街坊按各自日程出发，现场试穿才结账。雨天穿雨靴，回家换下，试衣中断档仍能重放',()=>{
  const T=require('../World/tailor')
  const {api:e,wait}=worldAt('2026-12-27T16:00:00Z'),s=e.real.fresh(77)
  const until=t=>{wait(t-s.now);e.real.sync(s)}
  let fitting,worker,rainboots,home,pickup
  const road=new Set()
  for(let t=550;t<4*1440;t++){
    until(t)
    for(const id of s.ids){
      const a=s.actors[id],w=s.dressers[id]
      if(a.travel?.task==='shop')road.add(id)
      if(a.mode==='shop'&&!fitting){
        assert.ok(road.has(id))
        assert.equal(e.presence.locate(s,id).site,T.site)
        assert.ok(!w.receipts.some(r=>r.id===w.fitting))
        assert.equal(e.dressing.current(s,id).trial.id,w.fitting)
        fitting=e.load(e.save(s)).state
        assert.equal(e.dressing.current(fitting,id).trial.id,w.fitting)
      }
      if(w.receipts.some(r=>r.id==='wellies')&&e.weather(s)==='雨'){
        const style=e.dressing.current(s,id)
        if(style.occasion==='home')home||=style.suit.shoes!==3
        if(style.occasion==='out')rainboots||=style.suit.shoes===3
      }
    }
    for(const n of e.city.staff){
      const trip=s.dressers[n.id].trip
      if(!trip||trip.leave!==s.now)continue
      if(trip.paid){
        assert.equal(e.city.status(n,t,e.weather(s)==='雨').mode,'home')
        if(trip.held)pickup=true
        else worker=true
      }
    }
  }
  assert.ok(fitting&&worker&&pickup&&rainboots&&home)
  e.real.sync(fitting)
  assert.deepEqual(fitting.dressers,s.dressers)
  assert.deepEqual(fitting.floor.retail[T.site],s.floor.retail[T.site])
  for(const [id,w] of Object.entries(s.dressers)){
    assert.equal(w.receipts.length,new Set(w.receipts.map(r=>r.id)).size)
    assert.ok((s.actors[id]?.cash??s.floor.wallets[id])>=0)
  }
  assert.ok(s.dressers.shen.receipts.length&&s.dressers.gpt.receipts.length)
  const row=s.floor.retail[T.site]
  for(const {id} of T.goods)assert.equal(row.rack[id]+row.sold[id],row.received[id])
})

test('居民偏好影响选购，物品售罄、预留饭钱与同日限购都能阻止消费，穿搭不改脸',()=>{
  const T=require('../World/tailor'),w=T.wardrobe(19,'shen'),stock=T.rack(4)
  const pick=(cash,sun,where)=>T.choose(w,cash,stock,sun,where,800)
  assert.equal(pick(7,'雨','out'),undefined)
  assert.equal(pick(8,'雨','out').id,'wellies')
  w.style=0
  assert.equal(pick(20,'雨','out').id,'slicker')
  w.style=2
  assert.equal(pick(20,'雨','out').id,'wellies')
  stock.wellies=0
  assert.equal(pick(20,'雨','out').id,'slicker')
  T.sale(w,T.find('slicker'),stock,790)
  assert.equal(pick(20,'晴','social'),undefined)
  assert.equal(T.wear(w,'雨','out').suit.coat,4)
  assert.notEqual(T.wear(w,'晴','out').suit.coat,4)
  assert.notDeepEqual(T.wear(w,'晴','work').suit,T.wear(w,'晴','social').suit)
  const base=require('../World/identity').local({id:'shen'})
  const html=F.draw(T.fit(base,T.wear(w,'雨','out').suit,F))
  assert.match(html,/shen_idle\.png/)
  assert.match(html,/data-wearing/)
})

test('旧 v16 档在同步时才启用代售摊，63 个新区衣物和菜钱分账，按日推进与跨端重放一致',()=>{
  const {api:e,wait}=worldAt('2026-12-28T02:00:00Z'),s=e.real.fresh(77)
  e.command(s,{...character,look:F.wardrobe})
  const data=JSON.parse(e.save(s))
  data.version=16;delete data.tailoring
  const upgraded=e.load(JSON.stringify(data)).state
  assert.equal(upgraded.dressers,undefined)
  assert.equal(e.real.sync(upgraded),true)
  assert.equal(upgraded.tailoring.start,data.now)
  for(let i=0;i<14;i++){wait(1440);e.real.sync(upgraded)}
  const copy=e.load(e.save(upgraded)).state,g=copy.groceries
  assert.ok(e.groceries.valid(g,copy.now))
  assert.deepEqual(g.rows,upgraded.groceries.rows)
  const d=e.groceries.styles(g,e.weather(copy))
  assert.equal(d.bits.length,1701)
  for(const r of g.rows.slice(1)){
    assert.ok(r.homes.some(h=>h.clothes))
    for(const p of r.homes)assert.equal(p.cash,4+p.wages-p.rent-p.spent-e.groceries.clothesCost(p.clothes))
  }
  const person=e.groceries.local(copy,1,false)[0]
  assert.ok(person.dressed)
  g.rows[1].rack.petal++
  assert.equal(e.groceries.valid(g,copy.now),false)
})

test('自带服装分三件替换，露天工作遇雨也能换雨具，试穿不写入衣柜',()=>{
  const T=require('../World/tailor'),w=T.wardrobe(77,'shen')
  const parts=(sky,occasion,trial)=>{
    const {suit}=T.wear(w,sky,occasion,T.find(trial),'shen')
    return T.slots.map(key=>suit[key])
  }
  const original=T.signature('shen').slice(0,3)
  assert.deepEqual(parts('雨','out'),original)
  const stock=T.rack(1)
  for(const [i,name] of ['slicker','wellies','blazer','denim','mary'].entries())T.sale(w,T.find(name),stock,i*1440)
  const copy=JSON.stringify(w)
  assert.deepEqual(parts('晴','work'),[5,6,1])
  assert.deepEqual(parts('晴','social'),[3,1,4])
  assert.deepEqual(parts('晴','home'),original)
  assert.deepEqual(parts('雨','out'),[4,1,3])
  assert.deepEqual(parts('晴','shop','petal'),[3,7,1])
  assert.equal(JSON.stringify(w),copy)
  const {api:e}=worldAt('2026-12-28T02:00:00Z'),s=e.real.fresh(77)
  for(let i=0;e.weather(s)!=='雨'&&i<20;i++)s.now+=1440
  assert.equal(e.weather(s),'雨')
  s.dressers.shen=w
  Object.assign(s.actors.shen,{mode:'work',travel:null,place:'pier'})
  assert.equal(e.dressing.current(s,'shen').suit.coat,4)
  s.actors.shen.place='books'
  assert.equal(e.dressing.current(s,'shen').suit.coat,5)
})

test('性别和外形独立，私信称呼随本人设置，重放及试穿都保留身份',async()=>{
  const {api:e,wait}=worldAt('2026-12-26T16:00:00Z'),s=e.real.fresh(1)
  const {coat,look}=F.starter()
  assert.equal(look.frame,2)
  const avatar={type:'avatar',name:'远舟',coat,look}
  const identity={gender:'male',mode:'custom',nickname:'舟哥'}
  e.command(s,{...avatar,identity})
  identity.nickname='别名'
  assert.equal(e.presence.callName(s.player),'舟哥')
  wait(550);e.real.sync(s)
  e.command(s,{type:'depart',site:'chaoxi21'})
  wait(s.player.trip.until-s.now);e.real.sync(s)
  e.command(s,{type:'introduce',id:'shen'})
  assert.match(s.actors.shen.messages.at(-1).text,/^舟哥，/)
  assert.match(e.reply(s,s.actors.shen,'你怎么称呼我？'),/舟哥/)
  assert.match(e.reply(s,s.actors.shen,'我的名字'),/远舟.*舟哥/)
  e.command(s,{...avatar,look:{...look,frame:0,hair:7,bottom:3}})
  assert.equal(e.presence.callName(s.player),'舟哥')
  e.command(s,{type:'chat',id:'shen',text:'你好',online:true})
  const packet=e.agents.observe(s,'shen')
  assert.equal(packet.facts.player,'远舟')
  assert.equal(packet.facts.playerAddress,'舟哥')
  assert.equal(packet.facts.playerPronoun,'他')
  assert.doesNotMatch(JSON.stringify(packet),/"gender"|"frame"|"nickname"/)
  const sent=[]
  const mock=async(url,opts)=>{
    sent.push(JSON.parse(opts.body))
    return {ok:true,json:async()=>sent.at(-1).protocol?
      {protocol:packet.protocol,actorId:'shen',requestId:packet.requestId,text:'舟哥'}:
      {choices:[{message:{content:'舟哥'}}]}}
  }
  for(const mode of ['agent','chat'])await e.agents.request(packet,{mode,name:'check',url:'https://example.invalid'},undefined,mock)
  assert.equal(sent[0].facts.playerAddress,'舟哥')
  assert.match(sent[1].messages[0].content,/playerAddress.*舟哥/)
  for(const personal of [true,false]){
    const raw=e.save(s,personal),copy=e.load(raw).state
    assert.equal(JSON.parse(raw).version,18)
    assert.equal(copy.player.identity.nickname,'舟哥')
    assert.equal(copy.player.look.frame,0)
    assert.equal(e.save(copy,personal),raw)
    assert.throws(()=>e.load(JSON.stringify({...JSON.parse(raw),version:17})),/声明/)
  }
  e.command(s,{...avatar,identity:{gender:'female',mode:'auto'}})
  assert.equal(e.presence.callName(s.player),'远舟女士')
  assert.equal(e.context(s,'shen').playerPronoun,'她')
  assert.match(e.reply(s,s.actors.shen,'早安'),/远舟女士/)
  assert.match(s.actors.shen.messages[0].text,/舟哥/)
})

test('不猜测老存档的性别，拒绝无效身份和外形且不污染命令历史',()=>{
  const {api:e}=worldAt('2026-12-26T16:00:00Z'),s=e.real.fresh(77)
  e.command(s,character)
  const raw=e.save(s)
  assert.equal(JSON.parse(raw).version,17)
  assert.equal(e.context(s,'gpt').playerAddress,character.name)
  assert.equal(e.context(s,'gpt').playerPronoun,null)
  const avatar={...character,...F.starter()}
  for(const identity of [null,{},[],{gender:'unknown',mode:'auto'},{gender:'male',mode:'other'},
    {gender:'male',mode:'name',nickname:'多余'},{gender:'female',mode:'custom',nickname:'<输入>'},
    {gender:'nonbinary',mode:'custom',nickname:''},{gender:'__proto__',mode:'name'}]){
    assert.throws(()=>e.command(s,{...avatar,identity}))
  }
  for(const frame of [-1,3,0.1,'1',null])assert.throws(()=>e.command(s,{...avatar,look:{...avatar.look,frame}}))
  assert.throws(()=>F.validate({...F.layers,frame:1}))
  assert.equal(e.save(s),raw)
  for(const [gender,suffix,pronoun] of [['unspecified','',null],['male','先生','他'],['female','女士','她'],['nonbinary','','TA']]){
    for(const frame of [0,1,2])for(const mode of ['auto','name']){
      e.command(s,{...avatar,look:{...avatar.look,frame},identity:{gender,mode}})
      assert.equal(e.presence.callName(s.player),avatar.name+(mode==='auto'?suffix:''))
      assert.equal(e.presence.pronoun(s.player),pronoun)
      assert.equal(s.player.look.frame,frame)
    }
  }
  const saved=JSON.parse(e.save(s,true))
  saved.commands[1].identity.gender=2
  assert.throws(()=>e.load(JSON.stringify(saved)))
})

// 固定旧档的第一身衣服，以便和后来的领航制服、灯塔斗篷逐件比较。
const pierOutfit=()=>({coat:0,look:{...F.wardrobe,frame:2,hair:4,color:1,eye:2,iris:2,brow:0,dye:1,bottom:2,hem:6,sole:6}})
function meetAtPier(){
  const {api:e,wait}=worldAt('2026-12-26T16:00:00Z'),s=e.real.fresh(1)
  const avatar={type:'avatar',...pierOutfit(),name:'林舟',identity:{gender:'male',mode:'custom',nickname:'阿舟'}}
  const next=m=>{wait(m);e.real.sync(s)}
  const walk=site=>{e.command(s,{type:'depart',site});next(s.player.trip.until-s.now)}
  const ask=text=>e.reply(s,s.actors.shen,text)
  e.command(s,avatar)
  next(550);walk('chaoxi21')
  assert.throws(()=>e.command(s,{type:'photo',id:'shen'}),/还不认识/)
  e.command(s,{type:'introduce',id:'shen'})
  return {e,s,avatar,next,walk,ask}
}

test('亲眼见过的衣服才说得出，分开换装、再次碰面与初见分开记忆',()=>{
  const {e,s,avatar,walk,ask}=meetAtPier()
  assert.match(ask('你看我今天穿什么？'),/阿舟.*羊羔外套.*工装裤/)
  assert.match(ask('我的发型呢？'),/侧分短发/)
  assert.ok(ask('你今天穿什么？').includes(e.context(s,'shen').clothing.wearing[0]))
  assert.match(ask('还记得我们的合照吗'),/还没/)
  e.command(s,{...avatar,coat:2,look:{...avatar.look,hair:5,clip:1,bottom:3}})
  assert.match(ask('你觉得我的穿搭怎么样'),/领航制服.*格纹裙/)
  assert.match(ask('我的配饰'),/星星发夹/)
  assert.match(ask('你看我哪里变了'),/侧分短发.*长卷发.*羊羔外套.*领航制服/)
  assert.match(ask('上次我穿什么'),/羊羔外套/)
  assert.match(ask('第一次见面我穿什么'),/羊羔外套/)
  walk(e.city.doors[e.presence.home].site)
  e.command(s,{...avatar,coat:3,look:{...avatar.look,hair:7,bottom:5}})
  assert.match(ask('我今天穿了什么？'),/上次.*渡轮码头.*领航制服.*不知道/)
  assert.doesNotMatch(ask('我的发型'),/双麻花/)
  assert.match(ask('看出我有什么变化了吗'),/看不见/)
  e.command(s,{type:'chat',id:'shen',text:'你看我今天穿什么？',online:true})
  const packet=e.agents.observe(s,'shen')
  assert.equal(packet.facts.playerOutfit.here,false)
  assert.deepEqual([...packet.facts.playerOutfit.wearing],['领航制服','格纹裙','短靴'])
  assert.doesNotMatch(JSON.stringify(packet),/星河长裙|双麻花|茶会披肩|"frame"|"look"|data:image/)
  assert.match(packet.persona,/playerOutfit/)
  assert.equal(JSON.parse(e.save(s)).version,18)
  walk('chaoxi21')
  assert.match(ask('我的发型'),/双麻花/)
  assert.equal(e.context(s,'shen').playerOutfit.here,true)
  assert.match(ask('我换了什么？'),/长卷发.*双麻花.*茶会披肩/)
  e.command(s,{...avatar,coat:3,look:{...avatar.look,hair:7,bottom:5,dye:2,shoes:2}})
  assert.match(ask('我哪里变了'),/茶会披肩从松绿换成了靛蓝.*短靴换成了帆布鞋/)
  walk('zhonglou1')
  assert.match(ask('我穿的什么'),/上次.*茶会披肩/)
  assert.equal(e.context(e.load(e.save(s)).state,'shen').playerOutfit.wearing[0],'茶会披肩')
})

test('合照只接受居民代号，人物、衣柜、地点和时刻由引擎定格。两类存档都能重放',()=>{
  const {e,s,avatar,ask,next,walk}=meetAtPier()
  const take=()=>e.command(s,{type:'photo',id:'shen',time:23,site:'假地址',picture:'伪造图片',look:{}})
  const outfit=e.dressing.current(s,'shen')
  take()
  const photo=s.player.photos[0],original=JSON.stringify(photo)
  assert.equal(photo.player.name,'林舟')
  assert.equal(photo.site,'chaoxi21')
  assert.equal(photo.date,e.real.label(s))
  assert.equal(photo.sky,e.weather(s))
  assert.deepEqual(photo.suit,outfit.suit)
  assert.equal(photo.uniform,true)
  assert.deepEqual({...s.commands.at(-1)},{time:s.now,type:'photo',id:'shen'})
  const count=s.commands.length
  assert.throws(take,/已经拍过/)
  assert.equal(s.commands.length,count)
  e.command(s,{...avatar,name:'星野',coat:1,look:{...avatar.look,frame:0,hair:5,bottom:1}})
  assert.match(ask('我现在穿什么'),/灯塔斗篷/)
  assert.match(ask('照片里我穿了什么？'),/渡轮码头.*羊羔外套/)
  assert.equal(e.context(s,'shen').lastPhoto.wearing[0],'羊羔外套')
  assert.equal(e.context(s,'gpt').lastPhoto,undefined)
  e.command(s,{type:'chat',id:'shen',text:'只有我看见的私信'})
  next(1);take()
  assert.match(ask('上次的合照'),/灯塔斗篷/)
  next(3);assert.throws(take,/值班/)
  walk('zhonglou1')
  assert.throws(take,/同一个公共场所/)
  next(1440)
  assert.equal(JSON.stringify(s.player.photos[0]),original)
  for(const personal of [true,false]){
    const raw=e.save(s,personal),data=JSON.parse(raw)
    assert.equal(data.version,19)
    assert.equal(raw.includes('只有我看见的私信'),personal)
    assert.doesNotMatch(raw,/伪造图片|假地址|"photos"/)
    assert.equal(JSON.stringify(e.load(raw).state.player.photos),JSON.stringify(s.player.photos))
    data.version=18
    assert.throws(()=>e.load(JSON.stringify(data)),/声明/)
  }
})

test('隔门、赶路、睡觉、用餐和忙碌不能隔空合影，赴约同处才可以',()=>{
  const {e,s,avatar}=meetAtPier(),a=s.actors.shen,p=s.player
  const take=()=>e.command(s,{type:'photo',id:'shen'})
  const home=e.city.roomFor(s,a.id,'home')
  Object.assign(a,{place:'home',mode:'rest'})
  Object.assign(p,{site:home.site,room:null})
  e.command(s,{...avatar,coat:2})
  assert.equal(e.context(s,'shen').playerOutfit.here,false)
  assert.equal(e.context(s,'shen').playerOutfit.wearing[0],'羊羔外套')
  assert.throws(take)
  p.room=home.key
  assert.throws(take)
  a.place='pier';a.mode='rest'
  p.site='chaoxi21';p.room=e.city.roomFor(s,a.id,a.place).key
  a.travel={};assert.throws(take);a.travel=null
  p.trip={};assert.throws(take);p.trip=null
  for(const mode of ['sleep','walk','shop','eat','queue','cook']){
    a.mode=mode;assert.throws(take)
  }
  a.mode='together'
  p.busy={kind:'share',id:a.id};assert.throws(take)
  p.busy={kind:'attend',id:'gpt'};assert.throws(take)
  assert.equal(p.photos,undefined)
  p.busy={kind:'attend',id:a.id}
  take()
  assert.equal(p.photos.length,1)
})

test('自定义居民有自己的日程与双人相册，共用原型也不共享见面记忆',()=>{
  const {api:e,wait}=worldAt('2026-12-26T16:00:00Z'),s=e.real.fresh(1)
  const until=t=>{assert.ok(t>=s.now);wait(t-s.now);e.real.sync(s)}
  const depart=site=>{e.command(s,{type:'depart',site});until(s.player.trip.until)}
  const avatar={type:'avatar',...pierOutfit(),name:'林月'}
  const id='guest1',home=e.city.vacancies.find(h=>!e.city.occupied(s,h))
  e.command(s,avatar)
  e.command(s,{type:'moveIn',name:'曦湾铃',home,model:'shen',tint:45,template:'gpt',job:'gpt',bio:'我叫曦湾铃'})
  until(490);depart('zhonglou1')
  e.command(s,{type:'introduce',id})
  e.command(s,{type:'photo',id})
  const first=JSON.stringify(s.player.photos[0])
  until(850)
  e.command(s,{...avatar,look:{...avatar.look,hair:7}})
  until(885);depart(e.city.doors[home].site);until(960)
  assert.equal(s.player.room,null)
  assert.equal(s.actors[id].place,'home')
  assert.equal(e.encounters.visible(s,id),false)
  assert.throws(()=>e.command(s,{type:'photo',id}),/同一间/)
  assert.match(e.context(s,id).playerOutfit.hair,/侧分短发/)
  e.command(s,{type:'invite',id,place:'cafe',minute:1110})
  if(s.actors[id].date?.needsConfirmation)e.command(s,{type:'confirm',id})
  until(1000);depart(e.city.venues.cafe);until(1110)
  e.command(s,{type:'attend',id})
  assert.equal(e.encounters.visible(s,id),true)
  e.command(s,{type:'photo',id})
  assert.equal(s.player.photos[1].uniform,false)
  assert.equal(JSON.stringify(s.player.photos[0]),first)
  const c=e.context(s,id)
  assert.equal(c.lastPhoto.where,e.city.sites[e.city.venues.cafe].title)
  assert.equal(c.lastPhoto.hair,'棕色双麻花')
  assert.equal(e.context(s,'shen').lastPhoto,undefined)
  assert.equal(e.context(s,'gpt').playerOutfit,undefined)
  assert.equal(e.load(e.save(s)).state.player.photos[0].id,id)
  const saved=JSON.parse(e.save(s))
  saved.commands[1].picture='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+ncH1kwAAAABJRU5ErkJggg=='
  const own=e.load(JSON.stringify(saved)).state
  const after=e.context(own,id)
  assert.equal(after.lastPhoto.residentWearing,null)
  assert.doesNotMatch(JSON.stringify(after),/data:image|base64/)
  assert.equal(own.roster[id].picture,saved.commands[1].picture)
})

test('翻到另一位居民的照片还原当时的钟面、潮水和穿搭，过滤相册不改存档',()=>{
  const {api:e,wait}=worldAt('2026-12-26T16:00:00Z'),s=e.real.fresh(1)
  const until=t=>{wait(t-s.now);e.real.sync(s)}
  const visit=(site,id)=>{
    e.command(s,{type:'depart',site})
    until(s.player.trip.until)
    e.command(s,{type:'introduce',id})
    e.command(s,{type:'photo',id})
  }
  const avatar={type:'avatar',...F.starter(),name:'林舟'}
  e.command(s,avatar)
  until(490);visit('zhonglou1','gpt')
  const at=s.now
  until(550)
  e.command(s,{...avatar,name:'林月',coat:3,look:{...avatar.look,bottom:5}})
  visit('chaoxi21','shen')
  const vm=require('node:vm'),fs=require('node:fs')
  const ui=vm.createContext({BayWorld:e,BayCity:e.city,BayFaces:F,BayTailor:require('../World/tailor'),
    BayIdentity:require('../World/identity'),createBayShifts:require('../World/shifts'),
    BayVenue:require('../World/venue'),BayArcade:require('../World/arcade'),BayBookshop:require('../World/bookshop')})
  for(const file of ['scenery','coast','room-art','fitting','album']){
    vm.runInContext(fs.readFileSync(require.resolve('../World/'+file),'utf8'),ui)
  }
  const before=e.save(s,true,0)
  const tower=ui.BayAlbum.view(s,'',1),pier=ui.BayAlbum.view(s,'',0)
  assert.match(tower,/scene-square\.png/)
  assert.ok(tower.includes('data-clock="'+at+'"'))
  assert.match(tower,/林舟.*工装裤/)
  assert.match(tower,/data-ask-photo="gpt"/)
  assert.doesNotMatch(tower,/星河长裙|林月/)
  assert.match(pier,/coast wharf/)
  assert.match(pier,/林月.*星河长裙/)
  assert.match(pier,/data-ask-look="shen"/)
  assert.match(ui.BayAlbum.view(s,'gpt'),/1 \/ 1/)
  assert.equal(e.save(s,true,0),before)
})

test('相遇推荐只报走得到的公共场所，同地居民轮换、关门与玩家在途时重新计算',()=>{
  const K=require('../tools/kitchen_samples.cjs')
  const E=require('../World/session'),P=E.presence,C=E.city
  const at=(t,actions=[])=>E.load(K.take(t,[K.avatar,...actions])).state
  const morning=at(480),before=E.save(morning)
  const leaving=P.chance(morning,'shen')
  assert.deepEqual(leaving,{site:'zhonglou1',arrival:487,until:482,minutes:7,likely:false})
  const plaza=P.outings(morning).filter(q=>q.site==='zhonglou1')
  assert.equal(plaza.length,1)
  assert.equal(plaza[0].id,'gpt')
  assert.equal(E.save(morning),before)
  const onRoute=at(555,[K.walk(550,'chaoxi21')])
  assert.deepEqual(P.outings(onRoute).map(q=>q.site),['chaoxi21'])
  assert.equal(P.chance(onRoute,'shen').minutes,onRoute.player.trip.until-555)
  const home=at(937)
  assert.equal(home.actors.shen.place,'home')
  assert.equal(P.chance(home,'shen'),null)
  assert.ok(P.outings(home).every(q=>q.likely&&q.arrival<q.until&&C.sites[q.site].kind!=='home'))
  const night=at(1319)
  Object.assign(night.actors.shen,{place:'cafe',mode:'rest',next:1330,travel:null})
  const closing=P.chance(night,'shen')
  assert.equal(closing.until,1320)
  assert.equal(closing.likely,false)
  assert.deepEqual(P.outings(E.load(K.pair(1086)).state),[])
})
