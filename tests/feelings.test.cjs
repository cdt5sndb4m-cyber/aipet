'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {all,E,press,advance,chat,read}=require('../tools/resident_samples.cjs')
const toggle=(s,op,id='qwen')=>press(s,{type:'friendLife',op,id})
const load=f=>E.load(f).state
const replay=s=>load(E.save(s,true))
const row=(s,a='qwen',b='qianqian')=>s.feelings.pairs[E.pair(a,b)]
function town(seed=1){
  const s=all(1100,[],{seed})
  toggle(s,'start')
  toggle(s,'feel')
  return s
}
test('相处日记需主动确认，旧档不提前变化，错误版本、重复开启或传入关系分数会被拒绝',()=>{
  const s=all()
  assert.throws(()=>toggle(s,'feel'))
  toggle(s,'start')
  const old=E.save(s,true)
  const real=E.real,clock=Date.now
  let upgrade
  try{
    Date.now=()=>real.wall(s)
    E.real=require('../World/time')(E,advance)
    upgrade=E.prepareLife(s,'qwen','feel')
  }finally{Date.now=clock;E.real=real}
  assert.equal(upgrade.before,old)
  assert.equal(s.feelings,undefined)
  assert.equal(JSON.parse(old).version,34)
  assert.throws(()=>load(JSON.stringify({...JSON.parse(old),version:35})))
  assert.throws(()=>load(JSON.stringify({...JSON.parse(upgrade.after),version:34})))
  upgrade.apply();upgrade.apply()
  assert.equal(E.save(s,true),upgrade.after)
  assert.throws(()=>toggle(s,'feel'))
  assert.throws(()=>press(s,{type:'friendLife',op:'calm',id:'qwen',trust:6}))
  toggle(s,'calm')
  assert.equal(JSON.parse(E.save(s)).version,35)
  advance(s,4010)
  assert.deepEqual(s.feelings.pairs,{})
  assert.ok(equal(s,replay(s)))
})
test('同一本扇穗草稿，两种感受。道歉不会直接恢复信任，跨日听完才和解',()=>{
  const s=town()
  const ask=()=>chat(s,'qianqian','你和小千最近相处得怎么样？')
  advance(s,4009)
  assert.equal(row(s).dispute,undefined)
  const before=row(s).trust.qianqian
  advance(s,4010)
  const r=row(s),review=s.events.find(e=>e.id===r.dispute.proof)
  assert.equal(review.kind,'review')
  assert.ok(review.drafts.some(d=>d.title===r.title))
  assert.ok(r.trust.qianqian<before&&r.trust.qianqian<r.trust.qwen)
  assert.match(ask(),/钟声扇穗.*失望/)
  assert.match(chat(s,'qwen','你跟小千千相处得怎么样？'),/钟声扇穗.*先道歉/)
  assert.match(chat(s,'qwen','你和小海鸥最近相处得怎么样？'),/没有/)
  assert.doesNotMatch(E.feelings.answer(s,'kimi','小千千'),/钟声扇穗|失望/)
  assert.ok(E.feelings.holds(s,s.actors.qwen,s.actors.qianqian))
  const trust=r.trust.qianqian
  const paused=replay(s)
  toggle(paused,'pause')
  const frozen=JSON.stringify(paused.feelings)
  advance(paused,18248)
  assert.equal(JSON.stringify(paused.feelings),frozen)
  advance(s,13935)
  assert.equal(r.phase,'hurt')
  assert.ok(E.feelings.weight(s,'qwen','qianqian')>0&&E.feelings.weight(s,'qianqian','qwen')<0)
  advance(s,13936)
  assert.equal(r.phase,'sorry')
  assert.match(ask(),/道歉了.*下次/)
  assert.equal(r.trust.qianqian,trust)
  const later=replay(s)
  advance(later,18247)
  assert.equal(row(later).phase,'sorry')
  advance(later,18248);advance(s,18248)
  assert.ok(equal(s,later))
  assert.equal(r.phase,'mended')
  assert.ok(r.trust.qianqian>trust)
  assert.match(ask(),/和好了/)
  assert.deepEqual(E.feelings.view(s,'qianqian')[0].history.map(x=>x.kind),['clash','sorry','repair'])
  assert.doesNotMatch(E.save(s),/相处得怎么样|钟声扇穗|道歉/)
  assert.ok(equal(load(E.save(s)).feelings,s.feelings))
  assert.ok(equal(s,replay(s)))
  advance(s,22750)
  const m=row(s,'wenwen','yuanbao')
  assert.ok(m.repair.at<s.now)
  const e=s.events.find(x=>x.id===m.history.at(-1).proof)
  assert.equal(e.kind,'review')
  assert.match(e.lines.at(-1),/谢谢你还记得/)
  assert.equal(m.history.at(-1).kind,'respect')
})
test('同一地点、同一分钟，金铃先去找的人会随信任和道歉进度改变',()=>{
  const s=town()
  advance(s,13333)
  const off=replay(s)
  toggle(off,'calm')
  const first=x=>{
    advance(x,13334)
    return x.events.find(e=>e.time===13334&&e.kind==='meet'&&e.who[0]==='yuanbao')
  }
  const a=first(s),b=first(off)
  assert.equal(a.place,b.place)
  assert.equal(a.who[1],'chengxi')
  assert.equal(b.who[1],'wenwen')
  assert.equal(row(s,'yuanbao','wenwen').phase,'sorry')
  assert.ok(equal(s,replay(s)))
})
test('小双看到小问问累了主动关心，不重复掷拳，不重复结算，不送出虚构食物',()=>{
  const s=town()
  advance(s,13840)
  const off=replay(s)
  toggle(off,'calm')
  advance(s,13841);advance(off,13841)
  const e=s.events.find(x=>x.time===13841&&x.feeling==='care')
  assert.deepEqual(e.who,['gemini','wenwen'])
  for(const id of e.who){
    const a=s.actors[id]
    assert.equal(a.place,e.place)
    assert.equal(a.cash,off.actors[id].cash)
    assert.deepEqual(E.needs(s,a),E.needs(off,off.actors[id]))
  }
  assert.ok(E.needs(s,s.actors.wenwen).energy<=30)
  assert.equal(s.events.filter(q=>q.source===e.source).length,1)
  const before=JSON.stringify(s.feelings)
  const meet=s.events.find(q=>q.id===e.source)
  E.feelings.exchange(s,...meet.who.map(id=>s.actors[id]),meet)
  assert.equal(JSON.stringify(s.feelings),before)
  assert.match(chat(s,'wenwen','你和小双相处得怎么样？'),/小双.*喘口气/)
})
test('未认识的人不出现在相处日记中',()=>{
  const s=read()
  toggle(s,'start','kimi');toggle(s,'feel','kimi')
  advance(s,21*E.DAY)
  assert.ok(Object.keys(s.feelings.pairs).length>0)
  assert.deepEqual(E.feelings.view(s,'qwen'),[])
  for(const id of s.ids)assert.ok(E.feelings.view(s,id).every(v=>E.residents.known(s,v.peer)))
})
test('三种子六周，全员练习与再约并行，真实日程、关系容量和重放',()=>{
  const counts={care:0,clash:0,sorry:0,repair:0,outing:0}
  for(const seed of [1,8,17]){
    const s=town(seed)
    for(const id of s.ids)press(s,{type:'goal',op:'start',id})
    press(s,{type:'outing',op:'start'})
    press(s,{type:'outing',op:'mutual'})
    const once=replay(s)
    for(let d=0;d<42;d++){
      const since=s.now
      advance(s,(d+1)*E.DAY+239)
      counts.care+=s.events.filter(e=>e.time>since&&e.feeling==='care').length
      for(const id of s.ids){
        const events=s.actors[id].journal.filter(e=>e.time>=d*E.DAY+300)
        assert.equal(events.filter(e=>e.kind==='pay').length,Number(!E.week.isOff(s,id,d)))
        assert.ok(events.filter(e=>e.kind==='skill').length<=1&&!events.some(e=>e.kind==='miss'))
      }
    }
    advance(once,s.now)
    assert.ok(equal(once,s)&&equal(s,load(E.save(s))))
    const pairs=Object.values(s.feelings.pairs)
    assert.ok(pairs.length<=120)
    assert.equal(new Set(pairs.flatMap(r=>Object.keys(r.trust))).size,16)
    for(const r of pairs){
      assert.ok(Object.values(r.trust).every(n=>n>=0&&n<=6))
      assert.ok(r.history.length<=4&&new Set(r.history.map(e=>e.proof)).size===r.history.length)
      if(r.trip){counts.outing++;assert.ok(s.outings.book.some(t=>t.serial===r.trip))}
      if(r.dispute)counts.clash++
      if(r.apology){counts.sorry++;assert.ok(E.day(r.dispute.at)<E.day(r.apology.at))}
      if(r.repair){counts.repair++;assert.ok(E.day(r.apology.at)<E.day(r.repair.at))}
    }
  }
  assert.ok(Object.values(counts).every(Boolean))
  console.log(counts)
})
