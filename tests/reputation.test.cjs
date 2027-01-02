'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),equal=require('node:util').isDeepStrictEqual
const {E,all,press,advance,chat}=require('../tools/resident_samples.cjs')
const R=E.reputation
const toggle=(s,op)=>press(s,{type:'friendLife',op,id:'qwen'})
const load=raw=>E.load(raw).state
function start(seed=1,ops=['mood','career','giving','buddies','shareDay','inspire','clubs','connectFriends','opinions']){
  const s=all(1100,[],{seed})
  for(const op of ops)toggle(s,op)
  return s
}
test('v45 先备份，拒绝错误版本，启停不回填，不强开其他生活功能',()=>{
  const s=start(1,['clubs'])
  assert.throws(()=>toggle(s,'opinions'))
  toggle(s,'connectFriends')
  advance(s,1200)
  E.real.resume(s)
  E.real.setPace(s,'pause')
  const raw=E.save(s,true),change=E.prepareLife(s,'qwen','opinions')
  assert.equal(change.before,raw)
  assert.equal(s.reputation,undefined)
  change.apply();change.apply()
  assert.equal(change.after,E.save(s,true))
  assert.equal(JSON.parse(E.save(s)).version,45)
  assert.throws(()=>load(JSON.stringify({...JSON.parse(change.after),version:44})),/口碑/)
  assert.throws(()=>load(JSON.stringify({...JSON.parse(raw),version:45})),/口碑/)
  assert.throws(()=>toggle(s,'opinions'))
  assert.deepEqual(s.reputation.views,{})
  assert.equal(s.feelings,undefined)
  toggle(s,'pauseNetwork')
  advance(s,6200)
  assert.deepEqual(s.reputation.views,{})
  toggle(s,'connectFriends')
  advance(s,12300)
  assert.ok(Object.keys(s.reputation.views).length)
  assert.ok(equal(load(E.save(s,true)),s))
})
test('各自记住看稿、争执、实际说开与下一次倾听，私下帮助只对受助者生效',()=>{
  const s=start(),views=s.reputation.views
  advance(s,4040)
  assert.equal(views.qwen.qianqian[0].kind,'kept')
  assert.equal(views.qianqian.qwen[0].kind,'clash')
  assert.match(chat(s,'qianqian','你怎么看小千？'),/没等我说完/)
  assert.ok(R.weight(s,'qianqian','qwen')<0)
  advance(s,13760)
  assert.equal(views.yuanbao.wenwen[0].kind,'repair')
  assert.equal(views.gemini.wenxin[0].kind,'help')
  assert.match(chat(s,'gemini','你信任墨羽吗？'),/帮了我一把/)
  assert.ok(s.giving.history.some(e=>e.kind==='help'&&e.source===views.gemini.wenxin[0].proof))
  assert.ok(!JSON.stringify(s.network.log).includes('应急'))
  assert.ok(!Object.keys(views).some(id=>id!=='gemini'&&views[id].wenxin?.some(e=>e.proof===views.gemini.wenxin[0].proof)))
  advance(s,22760)
  assert.equal(views.yuanbao.wenwen[0].kind,'respect')
  assert.ok(R.trust(s,'yuanbao','wenwen',2)>2)
  assert.ok(!E.save(s).includes('你信任墨羽'))
  assert.ok(equal(load(E.save(s)).reputation,s.reputation))
})
test('只转述一次亲历的公开聚会，推荐不能冒充本人经历或再传一手',()=>{
  const s=start()
  advance(s,24320)
  const tip=s.reputation.views.grok.yuanbao[0]
  assert.equal(tip.via,'gpt')
  assert.ok(s.reputation.views.gpt.yuanbao.some(x=>x.proof===tip.proof&&!x.via))
  assert.equal(R.weight(s,'grok','yuanbao'),1)
  assert.equal(R.trust(s,'grok','yuanbao',2),2)
  assert.match(chat(s,'grok','你怎么看金铃？'),/小谷介绍.*金铃组织/)
  const before=JSON.stringify(s.reputation.views.claude?.yuanbao)
  R.event(s,{kind:'meet',id:989898,who:['claude','yuanbao'],introducedBy:'grok'})
  assert.equal(JSON.stringify(s.reputation.views.claude?.yuanbao),before)
})
test('两人看同一位朋友有不同印象，失约后按实际联谊修正，普通档重放一致',()=>{
  const s=start()
  advance(s,79760)
  assert.match(chat(s,'grok','你怎么看棠梨？'),/没赶上.*先约别人/)
  assert.match(chat(s,'claude','你怎么看棠梨？'),/张罗了联谊/)
  const old=R.weight(s,'grok','tangli')
  assert.ok(old<0&&R.weight(s,'claude','tangli')>0)
  assert.ok(R.trust(s,'grok','tangli',3)<3)
  assert.doesNotMatch(JSON.stringify(s.network.log),/没赶上|先约别人/)
  const restored=load(E.save(s))
  for(const w of [s,restored])advance(w,81920)
  assert.ok(equal(restored.reputation,s.reputation))
  assert.ok(R.weight(s,'grok','tangli')>old)
  assert.match(R.answer(s,'grok','tangli'),/没等到她.*张罗了联谊/)
  assert.ok(equal(load(E.save(s,true)),s))
})
test('没有赴约证据不归责，暂停、双方都忙、错过检查窗口不记失约',()=>{
  const s=start(),hosts=['claude','gpt']
  for(const cancel of ['pause','none','gap','both']){
    s.now=1100
    const p={hosts,due:s.now+30}
    R.book(s,p,{no:s.now})
    s.network.plan=p
    s.now+=30
    R.check(s,p,(_,id)=>cancel==='both'||cancel!=='none'&&id==='claude')
    if(cancel==='pause'){R.toggle(s,false);R.toggle(s,true)}
    s.now+=cancel==='gap'?60:30
    R.check(s,p,()=>false)
    if(cancel!=='both')assert.deepEqual(s.reputation.views,{})
  }
  assert.equal(s.reputation.views.claude.gpt[0].kind,'reply')
  assert.equal(s.reputation.views.gpt.claude[0].kind,'reply')
})
test('实际等待超时才记下未到场，提前取消不扣，重复通知不累计',()=>{
  const s=start(),a=s.actors.gpt,b=s.actors.grok
  for(const elapsed of [4,10]){
    a.place='books'
    a.mode='peerWait'
    a.visit={at:s.now-elapsed,place:'books',booking:elapsed,id:b.id}
    b.visit={...a.visit,id:a.id}
    E.week.cancelVisit(s,a)
    if(elapsed===4)assert.deepEqual(s.reputation.views,{})
  }
  assert.equal(s.reputation.views.gpt.grok[0].kind,'wait')
  assert.equal(s.reputation.views.grok,undefined)
  const proof=s.reputation.views.gpt.grok[0].proof
  R.note(s,'gpt','grok','wait',proof)
  assert.equal(s.reputation.views.gpt.grok.length,1)
})
test('同分时口碑改变主动攀谈和招新人选，暂停还原，性格和时间决定分量，有容量上限',()=>{
  const s=start(2,['clubs','connectFriends','opinions'])
  const [a,b,c,d]=['qwen','grok','gpt','wenwen'].map(id=>s.actors[id])
  for(const x of [a,b,c,d])x.mode='rest'
  for(const x of [b,c])s.bonds[E.pair(a.id,x.id)]=3
  const g=s.clubs.groups.play={kind:'play',created:s.now,day:E.day(s.now),ids:[a.id,d.id],nextOffer:0,nextMeet:Infinity}
  d.mode='work'
  for(const x of s.ids)if(![b.id,c.id].includes(x)&&x!==a.id)s.bonds[E.pair(a.id,x)]=0
  const choose=()=>E.friendLife.choose(s,a,[b,c]).id
  const invite=()=>{
    g.nextOffer=0
    delete g.offer
    s.clubs.next=s.now
    E.clubs.pulse(s)
    return g.offer?.guest
  }
  assert.equal(choose(),b.id)
  assert.equal(invite(),b.id)
  R.note(s,a.id,c.id,'help',42)
  assert.equal(choose(),c.id)
  assert.equal(invite(),c.id)
  toggle(s,'pauseOpinions')
  assert.equal(choose(),b.id)
  assert.equal(invite(),b.id)
  toggle(s,'opinions')
  for(const id of ['claude','grok'])R.note(s,id,'gpt','kept',80)
  assert.ok(R.weight(s,'claude','gpt')>R.weight(s,'grok','gpt'))
  for(let i=1;i<=12;i++)R.note(s,a.id,c.id,'help',i)
  assert.equal(s.reputation.views[a.id][c.id].length,6)
  assert.equal(R.weight(s,a.id,c.id),4)
  s.now+=43*E.DAY
  assert.equal(R.weight(s,a.id,c.id),0)
})
