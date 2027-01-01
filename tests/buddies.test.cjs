'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,all,advance,press,chat,read}=require('../tools/resident_samples.cjs')
const toggle=(s,op,id='qwen')=>press(s,{type:'friendLife',op,id})
const load=file=>E.load(file).state
const copy=s=>load(E.save(s,true))
const money=s=>s.floor.fund+s.player.cash+Object.values(s.actors).reduce((a,p)=>a+p.cash,0)+
  Object.values(s.floor.wallets).reduce((a,b)=>a+b,0)+s.floor.supply.cash.reduce((a,b)=>a+b,0)
function start(seed=1){
  const s=all(1100,[],{seed})
  for(const op of ['mood','career','giving','buddies'])toggle(s,op)
  return s
}
const row=(s,id,other)=>E.buddies.view(s,id).rows.find(x=>x.other===other)
test('长期友谊单独启用，不重开别的开关，升级前备份和普通导出按 v40 边界回放',()=>{
  for(const ops of [[],['giving','suspend'],['career','hold','mood','steady','pause']]){
    const s=all()
    for(const op of ops)toggle(s,op)
    const prior=copy(s),real=E.real,clock=Date.now
    let next
    try{
      Date.now=()=>real.wall(s)
      E.real=require('../World/time')(E,advance)
      next=E.prepareLife(s,'qwen','buddies')
    }finally{Date.now=clock;E.real=real}
    assert.equal(E.save(s,true),next.before)
    assert.ok(equal(s,prior))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(next.before),version:40})))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(next.after),version:39})))
    next.apply();next.apply()
    assert.equal(E.save(s,true),next.after)
    assert.equal(JSON.parse(E.save(s)).version,40)
    for(const k of ['career','giving','friendLife','feelings','moods'])assert.deepEqual(s[k],prior[k])
    assert.throws(()=>toggle(s,'buddies'))
    assert.throws(()=>press(s,{type:'friendLife',op:'freeze',id:'qwen',days:5}))
    advance(s,20000)
    assert.ok(Object.keys(s.buddies.pairs).length)
    toggle(s,'freeze')
    if(!s.giving)toggle(s,'giving')
    assert.ok(equal(s,copy(s)))
    assert.equal(JSON.parse(E.save(s)).version,40)
  }
  const unknown=read()
  toggle(unknown,'buddies','kimi')
  advance(unknown,3000)
  assert.equal(E.buddies.view(unknown,'qwen'),undefined)
})
test('两天同桌才成为固定饭搭子，隔桌、只坐七分钟、仍在等餐都不算',()=>{
  const s=start(),ids=['chengxi','yuanbao'],key=E.pair(...ids)
  advance(s,7950)
  assert.equal(s.buddies.pairs[key].meals,1)
  assert.equal(E.buddies.mealWeight(s,...ids),0)
  for(const reason of ['seat','short','waiting']){
    const w=copy(s),a=w.actors.yuanbao
    if(reason==='seat')a.dining.seat=3
    if(reason==='short')a.ate=7944
    if(reason==='waiting')a.ate=a.dining.sat-1
    advance(w,7951)
    assert.equal(w.buddies.pairs[key].meals,1)
  }
  advance(s,7951)
  assert.equal(s.buddies.pairs[key].meals,2)
  assert.equal(E.buddies.mealWeight(s,...ids),8)
  assert.ok(row(s,...ids).roles.includes('固定饭搭子'))
  advance(s,10844)
  assert.ok(row(s,...ids).roles.includes('知心朋友'))
})
test('两人各交一份新作品，等至少七天，真实赴约、入座和散场后才合册。断点恢复不重复',()=>{
  const s=start(),key='qianqian/qwen'
  advance(s,4010)
  const r=s.buddies.pairs[key]
  assert.deepEqual(r.wish.pages,{})
  advance(s,4030)
  assert.deepEqual(Object.values(r.wish.pages).map(p=>p.title),['老城屋顶','开窗的老街'])
  assert.ok(!r.album)
  advance(s,22430)
  const k=s.buddies
  assert.equal(k.trip.key,key)
  assert.equal(k.trip.met,undefined)
  assert.match(E.buddies.view(s,'qwen').party,/正在赴约/)
  const resumed=copy(s)
  advance(s,22437)
  assert.equal(k.trip.met,22437)
  assert.ok(k.trip.ids.every(id=>s.actors[id].mode==='outing'))
  advance(s,22471)
  assert.ok(!r.album)
  const broken=copy(s)
  broken.actors.qwen.place='plaza'
  advance(broken,22472)
  assert.ok(!broken.buddies.pairs[key].album)
  advance(s,22472);advance(resumed,22472)
  assert.ok(equal(s,resumed))
  assert.ok(r.album.at-r.album.since>=7*E.DAY)
  assert.ok(!r.wish&&!k.busy.qwen)
  assert.equal(k.history.filter(t=>t.key===key&&t.kind==='album').length,1)
  assert.ok(row(s,'qwen','qianqian').roles.includes('兴趣伙伴'))
  assert.match(chat(s,'qwen','你和小千千有什么共同心愿？'),/老城屋顶.*开窗的老街/)
  assert.match(chat(s,'qwen','你和陌生人有什么共同心愿？'),/还没有约好/)
  assert.doesNotMatch(E.save(s),/共同心愿|开窗的老街/)
  assert.ok(equal(load(E.save(s)).buddies,k))
})
test('金铃张罗三人生日会，避让玩家预约，不抢走在途的人。暂停时走完已出发的聚会，不补办第二次',()=>{
  const s=start()
  advance(s,23924)
  const busy=copy(s)
  busy.actors.qwen.date={at:23946,place:'pier'}
  advance(busy,23925)
  assert.ok(!busy.buddies.trip)
  assert.match(busy.buddies.queue.items.find(t=>t.key==='qwen/yuanbao').why,/另有安排/)
  assert.equal(busy.buddies.birthdays.qwen,undefined)
  advance(s,23925)
  const t=s.buddies.trip
  assert.deepEqual(t.ids,['yuanbao','qwen','chengxi'])
  assert.equal(E.weather(s),'雨')
  assert.equal(t.place,'books')
  assert.ok(t.ids.every(id=>E.freeAt(s,s.actors[id])===t.end+1))
  advance(s,23949)
  assert.match(E.buddies.view(s,'qwen').party,/正在小聚.*金铃约上澄汐.*给我过生日/)
  assert.equal(s.buddies.birthdays.qwen,undefined)
  const paused=copy(s)
  toggle(paused,'freeze')
  advance(paused,t.end)
  assert.equal(paused.buddies.birthdays.qwen,16)
  assert.ok(!paused.buddies.trip)
  toggle(paused,'buddies')
  advance(paused,28000)
  assert.equal(paused.buddies.history.filter(x=>x.kind==='birthday'&&x.ids[1]==='qwen').length,1)
  assert.ok(equal(paused,copy(paused)))
  advance(s,t.end)
  assert.match(chat(s,'qwen','你们最近有聚会吗？'),/第17天 15:44.*给我过生日/)
  assert.match(chat(s,'yuanbao','你们最近有聚会吗？'),/我约上澄汐.*给小千过生日/)
  assert.match(chat(s,'qwen','你和谁最要好？'),/知心朋友/)
})
test('相遇纪念有真实起点，疏远降低选择权重，重逢恢复优先，不忘记过去。暂停期间不计入疏远',()=>{
  const s=start(),ids=['claude','qianqian'],key=E.pair(...ids)
  advance(s,42664)
  const ann=s.buddies.history[0]
  assert.equal(ann.kind,'anniversary')
  assert.equal(ann.date,E.day(s.buddies.pairs[ann.key].first)+28)
  const w=copy(s)
  toggle(w,'freeze')
  const before=row(w,'chengxi','yuanbao')
  advance(w,60032)
  toggle(w,'buddies')
  assert.equal(row(w,'chengxi','yuanbao').label,before.label)
  advance(s,60032)
  const prior=row(s,...ids),first=s.buddies.pairs[key].first
  assert.equal(prior.label,'最近疏远了')
  assert.equal(E.buddies.mealWeight(s,...ids),0)
  assert.ok(E.buddies.preference(s,...ids)<0)
  advance(s,60033)
  assert.equal(row(s,...ids).label,'重新走近了')
  assert.equal(s.buddies.pairs[key].first,first)
  assert.equal(s.buddies.pairs[key].reunion.days,14)
  assert.equal(E.buddies.mealWeight(s,...ids),8)
  assert.ok(E.buddies.preference(s,...ids)>0)
})
test('三组 16 人六周与结伴、主动联系、人情往来并行，逐日验收行程、账目、纪念日和读档',()=>{
  const totals={album:0,anniversary:0,birthday:0,three:0}
  for(const seed of [1,8,17]){
    const s=start(seed)
    for(const id of s.ids)press(s,{type:'goal',op:'start',id})
    press(s,{type:'outing',op:'start'})
    press(s,{type:'outing',op:'mutual'})
    const bank=money(s),once=copy(s),days=new Set(),birthdays=new Set()
    for(let d=0;d<42;d++){
      advance(s,(d+1)*E.DAY+239)
      assert.equal(money(s),bank)
      for(const id of s.ids){
        const events=s.actors[id].journal.filter(e=>e.time>=d*E.DAY+300)
        assert.equal(events.filter(e=>e.kind==='pay').length,Number(!E.week.isOff(s,id,d)))
        assert.ok(!events.some(e=>e.kind==='miss'))
      }
      const t=s.buddies.history[0]
      if(!t||E.day(t.end)!==d)continue
      assert.ok(!days.has(d)&&t.at===t.met&&t.end-t.met===35)
      days.add(d)
      totals[t.kind]++
      if(t.ids.length===3)totals.three++
      if(t.kind==='birthday'){
        assert.ok(!birthdays.has(t.ids[1])&&t.date<=d&&t.date>=d-2)
        birthdays.add(t.ids[1])
      }
      if(t.kind==='album'){
        const w=s.buddies.pairs[t.key].album
        assert.ok(t.ids.every(id=>w.pages[id].at>w.since&&w.pages[id].at<t.since))
      }
    }
    assert.equal(s.outings.book.length,33)
    assert.equal(Object.values(s.career.people).filter(r=>r.level===3).length,16)
    assert.equal(s.buddies.history.length,days.size)
    advance(once,s.now)
    assert.ok(equal(once,s)&&equal(s,copy(s)))
  }
  assert.ok(Object.values(totals).every(n=>n>0))
  console.log(totals)
})
