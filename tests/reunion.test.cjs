'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,all,advance,press,chat,tell}=require('../tools/resident_samples.cjs')
const {stage}=require('../World/local-save')
const save=s=>E.save(s,true),load=raw=>E.load(raw).state
const command=(s,op,key)=>press(s,{type:'outing',op,...(key?{key}:{})})
function start(){
  const s=all()
  command(s,'prefer','thread')
  command(s,'mutual')
  return s
}
function repeat(s){
  const copy=load(save(s))
  assert.ok(equal(s,copy),'重开偏离 '+s.now)
  return copy
}
test('再约按需启用，旧日历和练习备份独立，v33 失败回滚，重复确认不重复排期',()=>{
  const s=all()
  assert.throws(()=>command(s,'mutual'))
  command(s,'prefer','thread')
  press(s,{type:'goal',id:'qwen',op:'start'})
  const raw=save(s),now=Date.now,real=E.real
  assert.equal(JSON.parse(raw).version,32)
  let ch
  try{
    Date.now=()=>real.wall(s)
    E.real=require('../World/time')(E,advance)
    ch=E.prepareReunion(s)
  }finally{Date.now=now;E.real=real}
  assert.equal(save(s),raw)
  assert.equal(s.outings.promises,undefined)
  assert.equal(ch.before,raw)
  const files=new Map([['main',raw],['before31','练习'],['before33','旧副本']])
  const store={getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}
  const undo=stage(store,'main',ch.after,ch.before,'before33')
  assert.equal(files.get('before31'),'练习')
  assert.equal(files.get('before33'),raw)
  undo()
  assert.equal(files.get('before33'),'旧副本')
  assert.equal(files.get('main'),raw)
  assert.throws(()=>stage({...store,setItem(k,v){if(k==='main')throw Error('空间不足');files.set(k,v)}},
    'main',ch.after,ch.before,'before33'),/空间不足/)
  assert.equal(files.get('before33'),'旧副本')
  ch.apply();ch.apply()
  assert.equal(save(s),ch.after)
  assert.throws(()=>command(s,'mutual'))
  assert.throws(()=>load(JSON.stringify({...JSON.parse(ch.after),version:32})))
  assert.throws(()=>load(JSON.stringify({...JSON.parse(raw),version:33})))
  command(s,'regular')
  assert.equal(JSON.parse(E.save(s)).version,33)
  assert.ok(!repeat(s).outings.mutual)
  assert.equal(load(raw).outings.promises,undefined)
})
test('去图书馆的两次再约，改期、等待、会面、发帖和互评有先后，旁人及普通档不带私聊',()=>{
  const s=start(),key='qwen.u6',feed=()=>E.moments.view(s,key)
  const ask=id=>{chat(s,id,E.conversation.lines.reunion);return s.actors[id].messages.at(-1).text}
  advance(s,1148)
  assert.deepEqual(s.outings.promises,{})
  advance(s,1149)
  assert.equal(s.outings.promises.thread.due,2540)
  assert.match(ask('qwen'),/第三盒蓝线.*小千千约了我/)
  assert.doesNotMatch(ask('claude'),/小千千|蓝线/)
  advance(s,3782)
  const r=s.outings.trip
  assert.equal(r.serial,6)
  assert.ok(r.promise.tries>0)
  assert.match(ask('qwen'),/出发/)
  assert.equal(feed(),undefined)
  repeat(s)
  advance(s,r.at)
  assert.ok(E.outings.live(s))
  assert.match(ask('qwen'),/已经碰面/)
  press(s,{type:'keepsake',op:'reply',key:r.key,serial:r.serial,pick:1})
  advance(s,r.end-1)
  assert.equal(feed(),undefined)
  advance(s,r.end)
  assert.equal(feed().comments.length,0)
  assert.match(ask('qwen'),/小千千约了我.*改过时间.*剪刀停一下.*15:02/)
  chat(s,'qwen','你和小千千今天一起去了图书馆吗？')
  assert.match(s.actors.qwen.messages.at(-1).text,/图书馆.*剪刀停一下/)
  assert.equal(s.outings.promises.thread.due,r.since+E.DAY)
  assert.equal(s.outings.promises.thread.proposer,'qwen')
  advance(s,r.end+3)
  assert.deepEqual(feed().comments.map(m=>m.id),['qianqian'])
  assert.equal(E.moments.view(s,'claude.u6'),undefined)
  const pub=load(E.save(s))
  assert.equal(pub.player.keepsakes,undefined)
  assert.ok(equal(E.moments.view(pub,key),feed()))
  assert.doesNotMatch(E.save(s),/上回约的朋友|localTalk|keepsake/)
  tell(s,key,'在哪儿碰面的？')
  assert.match(feed().comments.at(-1).text,/15:16.*图书馆/)
  repeat(s)
  advance(s,5274)
  assert.match(ask('qwen'),/我约了小千千.*大姐学一遍/)
  assert.equal(s.outings.promises.thread,undefined)
  repeat(s)
})
test('暂停不抢走已出发的一趟，恢复普通排期后不再产生自主邀约',()=>{
  const s=start()
  advance(s,3782)
  command(s,'pause')
  advance(s,5000)
  assert.equal(s.outings.book.length,6)
  assert.equal(s.outings.next,null)
  assert.ok(E.moments.view(s,'qwen.u6'))
  command(s,'start')
  command(s,'regular')
  assert.deepEqual(s.outings.promises,{})
  advance(s,20*E.DAY)
  assert.equal(s.outings.book.length,33)
  assert.ok(s.outings.book.slice(7).every(t=>!t.promise))
  repeat(s)
})
test('全员练习与再约运行 28 天，雨天改期，履约不重算，离线、逐日和普通导出一致',()=>{
  let rain=0,work=0,visits=0
  for(const seed of [1,8,17]){
    const s=all(1100,[],{seed})
    for(const id of s.ids)press(s,{type:'goal',op:'start',id})
    command(s,'start')
    command(s,'mutual')
    const once=load(save(s))
    for(let d=0;d<28;d++){
      advance(s,(d+1)*E.DAY+239)
      const trips=s.outings.book.filter(r=>E.day(r.at)===d)
      assert.ok(trips.length<=3&&new Set(trips.map(r=>r.key)).size===trips.length)
      for(const id of s.ids){
        const day=s.actors[id].journal.filter(e=>e.time>=d*E.DAY+300)
        assert.equal(day.filter(e=>e.kind==='pay').length,Number(!E.week.isOff(s,id,d)))
        assert.ok(day.filter(e=>e.kind==='skill').length<=1&&!day.some(e=>e.kind==='miss'))
      }
      if(d===6)repeat(s)
    }
    advance(once,s.now)
    assert.ok(equal(s,once)&&equal(s,load(E.save(s))))
    assert.equal(s.outings.book.length,33)
    assert.equal(s.outings.next,null)
    assert.deepEqual(s.outings.promises,{})
    for(const t of E.outings.stories){
      const chapters=E.outings.chapters(s,t.key)
      assert.deepEqual(chapters.map(r=>r.chapter),[0,1,2])
      for(const r of chapters.slice(1)){
        const p=r.promise,prior=chapters[r.chapter-1]
        assert.ok(t.again[prior.chapter].length>5)
        assert.equal(p.from,prior.serial)
        assert.equal(p.first,prior.since+E.DAY)
        assert.ok(r.since>=p.due&&r.at>=r.since)
        if(p.firstReason?.includes('下雨'))rain++
        if(p.firstReason?.includes('下班'))work++
        if(['track','pier','plaza'].includes(r.place))assert.notEqual(E.weather(s,r.at),'雨')
        const v=E.moments.view(s,r.ids[0]+'.u'+r.serial)
        assert.equal(v.time,r.end)
        assert.deepEqual(v.comments.map(c=>c.id),[r.ids[1]])
        visits++
      }
    }
  }
  assert.ok(rain>0&&work>0)
  console.log({rain,work,visits})
})
