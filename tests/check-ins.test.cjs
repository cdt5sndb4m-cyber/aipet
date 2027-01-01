'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {all,E,press,advance,chat,read}=require('../tools/resident_samples.cjs')
const load=file=>E.load(file).state
const copy=s=>load(E.save(s,true))
const toggle=(s,op,id='qwen')=>press(s,{type:'friendLife',op,id})
const pair=(s,a='gemini',b='wenwen')=>s.feelings.pairs[E.pair(a,b)]
function start(seed=1,busy=false){
  const s=all(1100,[],{seed})
  toggle(s,'reach')
  if(busy){
    for(const id of s.ids)press(s,{type:'goal',op:'start',id})
    press(s,{type:'outing',op:'start'})
    press(s,{type:'outing',op:'mutual'})
  }
  return s
}
function prepare(s){
  const real=E.real,clock=Date.now
  try{
    Date.now=()=>real.wall(s)
    E.real=require('../World/time')(E,advance)
    return E.prepareLife(s,'qwen','reach')
  }finally{Date.now=clock;E.real=real}
}
test('主动联系从普通、手账或暂停的相处日记启用，确认前不碰原档，旧版号和手填结果无效',()=>{
  for(const ops of [[],['start'],['start','feel','calm','pause']]){
    const s=all()
    for(const op of ops)toggle(s,op)
    const before=E.save(s,true),upgrade=prepare(s)
    assert.equal(upgrade.before,before)
    assert.equal(E.save(s,true),before)
    assert.ok(equal(load(before),s))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(before),version:36})))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(upgrade.after),version:35})))
    upgrade.apply();upgrade.apply()
    assert.equal(E.save(s,true),upgrade.after)
    assert.ok(E.checkIns.enabled(s)&&equal(copy(s),s))
    assert.throws(()=>toggle(s,'reach'))
    assert.throws(()=>press(s,{type:'friendLife',op:'quiet',id:'qwen',trip:{}}))
    toggle(s,'quiet')
    assert.equal(JSON.parse(E.save(s)).version,36)
  }
})
test('小双记得小问问的疲惫，隔天主动问候，赴约、抵达、走完分开，途中重启与普通档一致',()=>{
  const s=start()
  advance(s,13841)
  const care=pair(s).history.at(-1)
  assert.equal(care.kind,'care')
  assert.equal(care.lead,'gemini')
  assert.equal(s.checkIns.queue.find(q=>q.kind==='check').source,care.proof)
  advance(s,15353)
  assert.equal(pair(s).thread,undefined)
  advance(s,15354)
  assert.deepEqual(pair(s).thread.map(e=>e.kind),['care','check','invite'])
  assert.equal(s.checkIns.trip,undefined)
  assert.match(chat(s,'wenwen','你和小双最近相处得怎么样？'),/有点累.*约了散心/)
  assert.match(chat(s,'gemini','你和小问问最近相处得怎么样？'),/惦记着小问问/)
  const off=copy(s)
  toggle(off,'quiet')
  for(const t of [15388,15395,15396,15430]){
    advance(s,t)
    assert.equal(s.checkIns.trip.end,15431)
    assert.equal(s.checkIns.trip.met,t>=15396?15396:undefined)
    assert.equal(pair(s).thread.at(-1).kind,'invite')
    assert.ok(equal(copy(s),s))
    if(t===15395){
      assert.equal(s.actors.wenwen.mode,'outWait')
      assert.equal(s.actors.gemini.mode,'walk')
    }
    if(t===15396)assert.match(E.location(s,'wenwen'),/码头.*小双一起散心/)
  }
  advance(s,15431);advance(off,15431)
  assert.equal(pair(off).thread.at(-1).kind,'missed')
  assert.equal(off.events.filter(e=>e.kind==='stroll').length,0)
  const end=pair(s).thread.at(-1)
  assert.equal(end.kind,'stroll')
  assert.equal(end.at-end.met,35)
  assert.equal(s.checkIns.trip,undefined)
  assert.equal(s.events.filter(e=>e.kind==='stroll'&&e.source===care.proof).length,1)
  assert.match(chat(s,'wenwen','你和小双最近相处得怎么样？'),/散完了步/)
  assert.doesNotMatch(E.save(s),/相处得怎么样|那天看你有点累/)
  assert.ok(equal(load(E.save(s)).feelings,s.feelings)&&equal(s,copy(s)))
})
test('任一层暂停撤销未出发邀约，已经出发的两人只结算一次',()=>{
  const before=start()
  advance(before,15354)
  for(const op of ['pause','calm','quiet']){
    const s=copy(before)
    toggle(s,op)
    assert.ok(!E.checkIns.enabled(s))
    assert.equal(s.checkIns.queue.length,0)
    advance(s,15431)
    assert.equal(pair(s).thread.at(-1).kind,'missed')
    assert.ok(equal(copy(s),s))
  }
  advance(before,15389)
  toggle(before,'quiet')
  advance(before,15432)
  assert.equal(pair(before).thread.at(-1).kind,'stroll')
  assert.equal(before.events.filter(e=>e.kind==='stroll').length,1)
  assert.ok(equal(before,copy(before)))
})
test('先读到第一册，再私下祝贺。没有给未读的朋友补经历，公开区不转发好友消息',()=>{
  const s=start()
  const linked=()=>pair(s,'tangli','qwen')?.cheer
  advance(s,13798)
  assert.equal(linked(),undefined)
  advance(s,13799)
  const first=s.friendLife.people.qwen.first
  assert.equal(first.peer,'tangli')
  assert.equal(first.peerTime,s.now)
  assert.equal(linked(),undefined)
  advance(s,13829)
  assert.equal(linked(),undefined)
  advance(s,13830)
  const e=linked()
  assert.equal(e.lead,first.peer)
  assert.equal(e.seen,first.peerTime)
  assert.match(e.lines.join(''),/海风吹过两张明信片.*渔船速写.*面包出炉/)
  assert.match(chat(s,'qwen','你跟棠梨最近相处得怎么样？'),/棠梨.*面包出炉/)
  assert.doesNotMatch(E.feelings.answer(s,'kimi','小千'),/面包出炉|明信片/)
  assert.doesNotMatch(JSON.stringify(E.moments.view(s,'qwen.f1')),/面包出炉|相处得怎么样/)
  assert.ok(equal(copy(s),s))
  const unknown=read()
  toggle(unknown,'reach','kimi')
  advance(unknown,20*E.DAY)
  assert.deepEqual(E.feelings.view(unknown,'qwen'),[])
  assert.ok(E.feelings.view(unknown,'kimi').every(v=>E.residents.known(unknown,v.peer)))
})
test('小问问还惦记吃饭时先歇一歇，雨天的另一对延后且不占用原有结伴记录',()=>{
  const s=start()
  advance(s,23794)
  const r=pair(s,'kimi','wenwen')
  assert.deepEqual(r.thread.map(e=>e.kind),['care','check','later'])
  assert.match(r.thread[1].lines[1],/吃点东西/)
  assert.ok(!E.checkIns.status(s,'kimi','wenwen'))
  const rainy=start(17,true)
  advance(rainy,5*E.DAY+239)
  const q=rainy.checkIns.queue.find(q=>q.key===E.pair('gpt','shen'))
  assert.match(q.why,/下雨/)
  assert.equal(pair(rainy,'gpt','shen').thread.at(-1).kind,'invite')
  advance(rainy,8108)
  const result=pair(rainy,'gpt','shen').thread.at(-1)
  assert.equal(result.kind,'stroll')
  assert.notEqual(E.weather(rainy,result.met),'雨')
  assert.ok(!rainy.outings.book.some(t=>t.serial==='stroll/'+q.source))
  assert.ok(equal(copy(rainy),rainy))
})
test('全员练习、再约和主动联系跨六周，每天限制消息、散心、薪水、练习次数，离线与逐日重放一致',()=>{
  const totals={check:0,invite:0,stroll:0,cheer:0,later:0}
  for(const seed of [1,8,17]){
    const s=start(seed,true),once=copy(s),seen=new Set(),sent=new Set(),walked=new Set()
    for(let d=0;d<42;d++){
      advance(s,(d+1)*E.DAY+239)
      for(const id of s.ids){
        const events=s.actors[id].journal.filter(e=>e.time>=d*E.DAY+300)
        assert.equal(events.filter(e=>e.kind==='pay').length,Number(!E.week.isOff(s,id,d)))
        assert.ok(events.filter(e=>e.kind==='skill').length<=1&&!events.some(e=>e.kind==='miss'))
      }
      const jobs=s.checkIns.queue
      assert.ok(jobs.length<=136)
      assert.equal(new Set(jobs.map(q=>q.source)).size,jobs.length)
      for(const r of Object.values(s.feelings.pairs)){
        assert.ok(r.history.length<=4&&(r.thread||[]).length<=4)
        for(const e of [r.cheer,...(r.thread||[]),...r.history].filter(Boolean)){
          if(seen.has(e.proof)||!Object.hasOwn(totals,e.kind))continue
          seen.add(e.proof)
          totals[e.kind]++
          if(e.kind==='cheer')assert.ok(e.seen<e.at)
          if(e.kind==='stroll')assert.equal(e.at-e.met,35)
          if(!['cheer','check','stroll'].includes(e.kind))continue
          const list=e.kind==='stroll'?walked:sent
          for(const id of Object.keys(r.trust)){
            const k=id+'/'+E.day(e.at)
            assert.ok(!list.has(k))
            list.add(k)
          }
        }
      }
    }
    advance(once,s.now)
    assert.equal(s.outings.book.length,33)
    assert.ok(equal(s,once)&&equal(s,load(E.save(s))))
  }
  console.log(totals)
  assert.ok(Object.values(totals).every(Boolean))
})
