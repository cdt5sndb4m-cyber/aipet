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
  for(const file of ['catalog','addresses','city','fixtures','daily','week','presence','archive','agents','sketches','time','faces','social','engine','session']){
    vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../World/'+file+'.js'),'utf8'),machine)
  }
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
  assert.equal(v.version,6)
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
