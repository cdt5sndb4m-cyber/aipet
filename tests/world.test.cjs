const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const {roster,ids,shops,places}=require('../World/catalog')
const invite=(s,id='kimi',minute=1410,place='store') => E.command(s,{type:'invite',id,minute,place})
const act=(s,type,other={})=>E.command(s,{type,id:'kimi',...other})

const go=(s,site)=>E.command(s,{type:'go',site})
function meet(s,id='kimi'){
  go(s,E.presence.locate(s,id).site)
  E.command(s,{type:'introduce',id})
}
// 雨夜两位居民到 22 点就不再应门，沿用旧档中玩家已认识她们的场景。
function familiar(seed,id){
  return E.load(JSON.stringify({format:'aipet-bay',version:3,seed,weekStart:0,cityAt:0,now:1300,
    personal:true,wallTime:0,commands:[{id,type:'chat',time:1300,text:'你好'}]})).state
}

test('七天的作息和收入取决于轮休与实际班次，每人都能完成自己的作品',()=>{
  for(const seed of [1,2,77,99,212]){
    const s=E.create(seed)
    E.advance(s,7*E.DAY-1)
    const titles=new Set()
    for(const a of Object.values(s.actors)){
      const off=a.journal.filter(e=>e.kind==='off'), pay=a.journal.filter(e=>e.kind==='pay')
      assert.equal(off.length,1)
      assert.equal(pay.length,6)
      assert.ok(pay.every(e=>E.day(e.time)!==E.day(off[0].time)))
      assert.equal(a.earned,pay.reduce((n,e)=>n+e.amount,0))
      assert.equal(a.album.length,1)
      assert.ok(a.project.steps.length>=3 && a.project.steps.every(x=>x.at<=s.now))
      assert.ok(a.journal.every(e=>e.who.includes(a.id)))
      titles.add(a.album[0].title)
    }
    assert.equal(titles.size,9)
    E.advance(s,14*E.DAY-1)
    for (const a of Object.values(s.actors)){
      assert.equal(a.album.length,2)
      assert.notEqual(a.album[0].title,a.album[1].title)
      assert.ok(a.journal.every(e=>E.day(e.time)>=7))
    }
  }
})

test('玩家选题会改变实际练习地点、作品和回信，换端后保留建议',()=>{
  for(const route of [0,1]){
    const s=E.create()
    meet(s)
    act(s,'suggest',{route})
    assert.throws(()=>act(s,'suggest',{route:1-route}))
    const copy=E.load(E.save(s,false)).state
    E.advance(copy,E.DAY+735)
    const a=copy.actors.kimi
    assert.equal(a.project.steps[1].place,route?'home':'light')
    E.advance(copy,5*E.DAY)
    assert.equal(a.album.length,1)
    assert.equal(a.album[0].title,route?'窗边的月历':'灯塔旁的月亮')
    assert.ok(a.messages.some(m=>m.text.includes(a.album[0].reveal)))
    assert.ok(E.reply(copy,a,'这周的作品呢').includes(a.album[0].title))
    assert.doesNotMatch(JSON.stringify(E.context(copy,'glm')),/观测图|窗边的月历|灯塔旁的月亮/)
  }
})

test('朋友先碰面再预约，双方真的到场才互看草稿，遇到玩家邀约会明确拒绝',()=>{
  const s=familiar(1,'grok'), a=s.actors.grok
  E.advance(s,2*E.DAY-60)
  const plan=a.journal.find(e=>e.kind==='peerPlan')
  const b=s.actors[a.visit.id]
  assert.equal(b.id,'doubao')
  assert.ok(a.journal.find(e=>e.id===plan.source && e.kind==='meet' && e.who.includes(b.id)))
  assert.equal(b.visit.booking,plan.id)
  assert.match(invite(s,'grok',1110,'books'),/小豆/)
  assert.equal(a.date,null)
  assert.match(E.reply(s,a,'明天约了谁？'),/小豆/)
  E.advance(s,plan.at-1)
  assert.equal(a.project.review,null)
  const restored=E.load(E.save(s,true)).state
  E.advance(s,plan.at)
  assert.ok([a,b].every(x=>x.mode==='review' && x.place===plan.place && x.visit===null))
  assert.equal(a.project.review.id,b.id)
  assert.equal(b.project.review.event,a.project.review.event)
  E.advance(s,plan.at+1440)
  E.advance(restored,plan.at+1440)
  assert.deepEqual(s,restored)
  assert.equal(a.album[0].review,b.id)
  assert.equal(a.journal.filter(e=>e.kind==='review'&&e.source===plan.id).length,1)
})

test('v1 旧档在原存档时点保持原版本结果，下一次起床再启用新周记',()=>{
  const old=JSON.stringify({format:'aipet-bay',version:1,seed:77,now:7*1440+1200,wallTime:0,commands:[],personal:false})
  const s=E.load(old).state
  // 对照旧版 c1cc6b5 在第 8 天 20:00 的同种子结果。
  assert.equal(s.serial,359)
  assert.equal(s.actors.kimi.cash,27)
  assert.equal(s.actors.glm.skill,8)
  assert.deepEqual(s.stores.store,{stock:1,received:46,sold:45,sales:180,today:16})
  assert.equal(s.actors.kimi.project,undefined)
  const next=E.save(s,false)
  assert.equal(JSON.parse(next).version,4)
  const copy=E.load(next).state
  E.advance(s,8*E.DAY+735)
  E.advance(copy,8*E.DAY+735)
  assert.deepEqual(s,copy)
  assert.equal(s.actors.kimi.project.start,8)
})

test('三份试玩档停在同一个赴约途中，店铺、目击者和次日安排跟随实际经历',()=>{
  for(const variant of ['cloudy','rain','overtime']){
    const {state:s,personal}=E.load(require('node:fs').readFileSync(require.resolve('../docs/saves/'+variant+'.json'),'utf8'))
    assert.equal(personal,false)
    assert.equal(s.now,1402)
    assert.equal(s.actors.kimi.travel.task,'appointment')
    go(s,'boli66')
    E.advance(s,1410)
    act(s,'attend')
    E.advance(s,E.DAY+735)
    const witnessed=s.events.some(e=>e.time>=1390&&e.kind==='meet'&&e.who.includes('glm')&&e.who.includes('kimi'))
    assert.equal(witnessed,variant!=='overtime')
    assert.equal(s.actors.kimi.mode==='holding',variant==='cloudy')
    if (variant==='rain') assert.ok(s.events.some(e=>e.kind==='offer'&&e.who.includes('glm')&&e.who.includes('kimi')))
  }
})

test('陪练占用双方时间，独立实践后才掌握方法，后续练习节省时间',()=>{
  const s=E.create(), a=s.actors.kimi
  assert.throws(()=>act(familiar(77,'glm'),'coach',{id:'glm'}),/有空/)
  meet(s)
  act(s,'coach')
  assert.equal(a.next-s.now,25)
  assert.equal(a.guided,false)
  E.advance(s,a.next)
  assert.ok(a.guided && !a.learned)
  assert.throws(()=>act(s,'coach'),/已经一起/)
  E.advance(s,E.DAY+735)
  assert.equal(a.learned,true)
  assert.equal(a.messages.filter(m=>m.text===roster.kimi.followup).length,1)
  assert.equal(E.context(s,'glm').lesson,null)
  while (a.mode!=='practice' && s.now<4*E.DAY) E.advance(s,a.next)
  assert.equal(a.mode,'practice')
  assert.equal(a.next-s.now,40)
  assert.deepEqual(E.load(E.save(s,false)).state,s)
})

test('赴约要算上在途活动的耗时，错过出发时间不会让时钟倒退',()=>{
  const s=E.create(64)
  meet(s,'claude')
  E.advance(s,E.DAY+421)
  const a=s.actors.claude
  assert.equal(a.travel.task,'practice')
  assert.match(invite(s,'claude',480,'pier'),/来不及/)
  assert.equal(a.date,null)
  E.advance(s,E.DAY+490)
  assert.ok(a.next>s.now)
  assert.deepEqual(E.load(E.save(s)).state,s)
})

test('九位居民的工作、休息、收付和库存独立于页面刷新频率',()=>{
  for (const seed of [1,3,77,891,1024]){
    const a=E.create(seed), b=E.create(seed)
    const end=a.now+7*E.DAY
    E.advance(a,end)
    for(let t=b.now+17;t<end;t+=17) E.advance(b,t)
    E.advance(b,end)
    assert.deepEqual(a,b)
    assert.deepEqual(E.advance(a,end),b)
    assert.equal(Object.keys(a.actors).length,9)
    assert.ok(a.events.some(e=>e.kind==='meet'))
    assert.ok(a.events.some(e=>e.kind==='sale'))
    for(const p of Object.values(a.actors)){
      assert.ok(p.cash>=0 && p.earned>=6*8 && p.skill>=3)
      assert.ok(p.album.length>=1)
      assert.ok(p.next>a.now)
      assert.ok(p.memory.every(e=>e.who.includes(p.id)))
    }
    let balance=0
    for(const k of shops){
      const shop=a.stores[k]
      assert.ok(shop.stock>=0)
      assert.equal(shop.received-shop.sold,shop.stock)
      assert.equal(shop.sales,shop.sold*places[k].price)
      balance+=shop.sales
    }
    for(const p of Object.values(a.actors))balance+=p.cash-p.earned
    assert.equal(balance,ids.length*8)
  }
})
test('天气影响路程、先后顺序、最后一份归属和次日行动',()=>{
  for(const seed of [77,1]){
    const s=seed===1?familiar(1,'kimi'):E.create(seed)
    if(seed!==1)meet(s)
    invite(s)
    go(s,'boli66')
    E.advance(s,1410)
    assert.equal(s.actors.kimi.mode,'wait')
    assert.equal(s.stores.store.stock,seed===77?1:2)
    act(s,'attend')
    assert.equal(s.stores.store.stock,0)
    assert.throws(()=>act(s,'attend'))
    E.advance(s,1440+735)
    assert.equal(s.actors.kimi.kept,1)
    assert.ok(s.events.some(e=>e.kind==='meet' && e.time>=1390 && e.who.includes('kimi') && e.who.includes('glm')))
    if(seed===77) {
      assert.equal(s.actors.kimi.mode,'holding')
      go(s,E.presence.locate(s,'kimi').site)
      act(s,'share')
      assert.equal(s.actors.kimi.mode,'together')
      assert.throws(()=>act(s,'share'))
    } else {
      assert.equal(s.actors.kimi.portions,0)
      assert.ok(s.events.some(e=>e.kind==='empty'&&e.who.includes('glm')))
    }
  }
})
test('单纯离线、改期、拒绝、主动缺席有不同后果',()=>{
  const idle=E.create()
  meet(idle)
  assert.match(invite(idle,'kimi',480),/休息/)
  assert.equal(idle.actors.kimi.date,null)
  invite(idle)
  E.advance(idle,1450)
  assert.equal(idle.actors.kimi.date,null)
  assert.equal(idle.actors.kimi.caution,false)
  assert.equal(idle.actors.kimi.kept,0)
  const s=E.create()
  meet(s)
  invite(s)
  invite(s,'kimi',735,'cafe')
  E.advance(s,1410)
  assert.notEqual(s.actors.kimi.mode,'wait')
  E.advance(s,1440+735)
  assert.equal(s.actors.kimi.mode,'wait')
  act(s,'miss')
  E.advance(s,s.now+60)
  invite(s)
  assert.equal(s.actors.kimi.date.needsConfirmation,true)
  act(s,'confirm')
  go(s,'boli66')
  E.advance(s,1440+1410)
  act(s,'attend')
  assert.equal(s.actors.kimi.caution,false)
})
test('私人备忘和聊天不会进入另一位角色的上下文或默认导出',()=>{
  const s=E.create()
  meet(s)
  act(s,'note',{text:'明天有一场面试'})
  for(let i=0;i<31;i++)act(s,'chat',{text:'今天在哪？'})
  act(s,'chat',{text:'还记得我说过什么吗？'})
  assert.match(s.actors.kimi.messages.at(-1).text,/面试/)
  assert.doesNotMatch(JSON.stringify(E.context(s,'glm')),/面试/)
  invite(s)
  const raw=E.save(s,false,0)
  assert.doesNotMatch(raw,/面试|今天在哪/)
  const copy=E.load(raw).state
  assert.deepEqual(copy.actors.kimi.date,s.actors.kimi.date)
  assert.equal(copy.actors.kimi.note,'')
  assert.deepEqual(E.load(E.save(s,true,0)).state,s)
  act(s,'note',{text:''})
  assert.equal(E.context(s,'kimi').note,'')
  assert.doesNotMatch(E.save(s,true,0),/面试/)
  assert.deepEqual(E.load(E.save(s,true,0)).state,s)
})
test('睡眠中只收留言，醒来后处理，群体事件没有私聊内容',()=>{
  const s=E.create()
  meet(s,'gpt')
  E.advance(s,1455)
  act(s,'chat',{id:'gpt',text:'你在哪？'})
  assert.equal(s.actors.gpt.messages.at(-1).role,'user')
  E.advance(s,1800)
  assert.equal(s.actors.gpt.messages.at(-1).role,'assistant')
  assert.equal(s.actors.gpt.inbox.length,0)
  assert.ok(!JSON.stringify(s.events).includes('你在哪'))
})
test('出发途中跨端续档，不重领工资或重复扣款',()=>{
  const s=E.create()
  meet(s)
  invite(s)
  E.advance(s,1402)
  assert.equal(s.actors.kimi.travel.task,'appointment')
  const restored=E.load(E.save(s,true)).state
  for (const game of [s,restored]) {
    go(game,'boli66');E.advance(game,1410);act(game,'attend')
    E.advance(game,3000)
  }
  assert.deepEqual(restored,s)
  assert.equal(restored.events.filter(e=>e.kind==='kept').length,1)
  assert.equal(restored.events.filter(e=>e.kind==='sale' && e.recipient==='player').length,1)
})
test('存档版本、类型、时间、角色和未知指令均受约束，坏档不写当前世界',()=>{
  const s=E.create()
  const raw=E.save(s,false,0)
  for(const patch of [{version:5},{cityAt:undefined},{weekStart:undefined},{weekStart:100},{now:-1},{now:Infinity},{seed:'unset'},
    {commands:[{time:1300,id:'__proto__',type:'miss'}]},
    {commands:[{time:1300,id:'kimi',type:'sell'}]},
    {commands:[{time:1300,id:'kimi',type:'note',text:'x'}]},
    {commands:[{time:1300,id:'kimi',type:'invite',minute:1410,place:'unknown'}]}]){
    assert.throws(()=>E.load(JSON.stringify({...JSON.parse(raw),...patch})))
  }
  assert.throws(()=>E.load('{'))
  assert.throws(()=>E.advance(s,0))
  assert.equal(E.save(s,false,0),raw)
})
test('跨午夜工作不会让居民同时出现在店里',()=>{
  const s=E.create(2)
  assert.equal(s.actors.glm.mode,'work')
  E.advance(s,1410)
  assert.equal(s.actors.glm.mode,'work')
  assert.ok(!s.events.some(e=>e.time>=1380 && e.kind==='sale' && e.who.includes('glm')))
  for(const id of ids) assert.ok(E.context(s,id).where.includes(places[s.actors[id].place].name)||s.actors[id].travel)
})
