'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,all,advance,press,chat,send,set}=require('../tools/resident_samples.cjs')
const O=require('../tools/outing_samples.cjs'),Puzzle=require('../World/outing-puzzle')
const D=E.DAY,load=file=>E.load(file).state,save=s=>E.save(s,true)
const version=file=>JSON.parse(file).version
const goal=(s,id,op='start')=>press(s,{type:'goal',op,id})
const outing=(s,key)=>press(s,{type:'outing',op:key?'prefer':'start',...(key?{key}:{})})
const keepsake=(s,op,more)=>press(s,{type:'keepsake',op,...more})
const unchanged=(s,cmd)=>{const old=save(s);assert.throws(()=>press(s,cmd));assert.ok(save(s)===old)}
function replay(s){
  const file=save(s),copy=load(file)
  assert.ok(equal(copy,s),'个人存档回放偏离 '+s.now)
  assert.ok(save(copy)===file)
  return copy
}
test('合流后 v28 与 v31 从任一侧进入 v32，暂停不丢行程，拒读错误标签及双重私信标记',()=>{
  const a=all(),b=all()
  outing(a,'thread')
  goal(b,'qwen')
  assert.equal(version(save(a)),28)
  assert.equal(version(save(b)),31)
  goal(a,'qwen')
  outing(b,'thread')
  for(const s of [a,b]){
    const t=s.outings.trip
    assert.equal(t.key,'thread')
    assert.equal(version(E.save(s)),32)
    assert.equal(version(save(s)),32)
    const f=JSON.parse(save(s))
    for(const v of [26,27,28,29,30,31,33])assert.throws(()=>load(JSON.stringify({...f,version:v})))
    for(const remove of ['goal','outing']){
      assert.throws(()=>load(JSON.stringify({...f,commands:f.commands.filter(c=>c.type!==remove)})),/混合存档/)
    }
    chat(s,'qwen','你今天真好看')
    const x=JSON.parse(save(s))
    assert.equal(x.commands.at(-1).spoken,true)
    x.commands.at(-1).localTalk=E.conversation.lines.inside
    assert.throws(()=>load(JSON.stringify(x)))
    goal(s,'qwen','pause')
    press(s,{type:'outing',op:'pause'})
    advance(s,t.end)
    assert.equal(s.outings.book.length,1)
    assert.equal(s.actors.qwen.goal.enabled,false)
    assert.equal(version(E.save(s)),32)
    replay(s)
  }
  assert.ok(equal(a.actors,b.actors)&&equal(a.outings,b.outings))
})
test('混合档只按导出内容选版本，私聊、便签、接话、拼图、壁纸与偏好不改变普通回放',()=>{
  const s=all(),control=all(),id='qwen',L=E.conversation.lines
  keepsake(s,'note',{key:'thread',chapter:0,pick:1})
  assert.equal(version(save(s)),28)
  goal(s,id)
  goal(control,id)
  assert.equal(version(save(s)),32)
  assert.equal(version(E.save(s)),31)
  for(const world of [s,control]){outing(world,'thread');advance(world,1114)}
  assert.equal(s.player.keepsakes.answers[1].how,'note')
  assert.equal(E.outings.live(s),true)
  unchanged(s,{type:'keepsake',op:'reply',key:'thread',serial:1,pick:0})
  chat(s,id,'你今天真好看')
  assert.equal(s.commands.at(-1).spoken,true)
  chat(s,id,L.inside)
  assert.equal(s.commands.at(-1).localTalk,L.inside)
  advance(s,1115)
  chat(s,id,L.inside)
  assert.equal(s.actors[id].meetingTaste.count,2)
  assert.equal(s.actors.qianqian.meetingTaste,undefined)
  assert.doesNotMatch(JSON.stringify(E.context(s,'qianqian')),/你今天真好看|我更喜欢在室内见面/)
  for(const world of [s,control])advance(world,1149)
  let g=Puzzle.start('thread','easy',7)
  while(!g.done)g=Puzzle.swap(g,...Puzzle.hint(g))
  keepsake(s,'solve',{key:'thread',level:'easy',moves:g.moves})
  keepsake(s,'pin',{key:'thread'})
  for(const world of [s,control])advance(world,5280)
  send(s,'comment',{key:'qwen.r3665',to:'',text:L.compare})
  assert.ok(Number.isInteger(s.repliesAt))
  const full=replay(s),raw=E.save(s),pub=load(raw)
  assert.ok(raw===E.save(control))
  assert.equal(version(raw),32)
  assert.equal(E.outings.wallpaper(full),'thread')
  assert.equal(pub.player.keepsakes,undefined)
  assert.equal(pub.actors[id].meetingTaste,undefined)
  assert.equal(pub.repliesAt,undefined)
  assert.ok(equal(full.outings,pub.outings))
  assert.doesNotMatch(raw,/keepsake|localTalk|spoken|你今天真好看|我更喜欢在室内见面/)
  assert.throws(()=>load(JSON.stringify({...JSON.parse(save(s)),personal:false})))
  chat(full,id,L.forget)
  const forgotten=replay(full)
  assert.equal(forgotten.actors[id].meetingTaste,undefined)
  assert.doesNotMatch(save(forgotten),/我更喜欢在室内见面/)
  assert.equal(E.outings.wallpaper(forgotten),'thread')
  assert.ok(E.save(forgotten)===raw)
  const only=all()
  set(only,'tangli','crust')
  assert.equal(version(save(only)),27)
  outing(only)
  assert.equal(version(save(only)),32)
  assert.equal(version(E.save(only)),28)
  replay(only)
})
test('小月与小谱在途、等人、同行期间不能接第二份约定，抵达、离开与练习分别结算',()=>{
  const data=JSON.parse(O.encounter('moon'))
  const s=load(O.file(1072,[],{commands:data.commands}))
  for(const id of ['kimi','glm']){
    goal(s,id)
    assert.equal(E.freeAt(s,s.actors[id]),1120)
    assert.match(E.availability(s,id,'books',1110),/忙|来不及/)
    const reason=press(s,{type:'invite',id,place:'books',minute:1110,expectedAt:1110})
    assert.match(reason,/忙|来不及/)
    assert.equal(s.actors[id].messages.at(-1).text,reason)
    assert.equal(s.actors[id].date,null)
    assert.ok(!s.actors[id].journal.some(e=>e.kind==='book'&&e.time===1072))
  }
  const trip=s.outings.trip
  for(const minute of [1072,1082,1084,1118,1119,1120]){
    advance(s,minute)
    assert.equal(s.outings.book.length,Number(minute>=1119))
    for(const id of trip.ids){
      const a=s.actors[id]
      assert.equal(E.goals.blocked(a),minute<1119)
      if(minute<1119)assert.equal(E.freeAt(s,a),1120)
      assert.equal(a.date,null)
      assert.equal(a.journal.filter(e=>e.time>=1072&&e.time<=1119&&['skill','pay','workpiece'].includes(e.kind)).length,0)
    }
    replay(s)
  }
})
test('16 人同开练习与结伴，4 个种子每个 28 天，跨日重开、分段与整段离线一致',()=>{
  let wages=0,practice=0,works=0,trips=0
  for(const seed of [1,2,8,17]){
    const s=all(1100,[],{seed})
    for(const id of s.ids)goal(s,id)
    outing(s)
    const once=load(save(s))
    const ledger=Object.fromEntries(s.ids.map(id=>[id,{skills:0,wages:0}]))
    const seen=new Set()
    for(let d=0;d<28;d++){
      const until=(d+1)*D+239
      while(s.outings.next!=null&&s.outings.next<=until){
        const r=s.outings.trip
        if(r){
          assert.equal(seen.has(r.serial),false)
          seen.add(r.serial)
          for(const id of r.ids){
            const a=s.actors[id],c=a.goal.current
            assert.ok(a.outing===r&&c?.phase!=='started')
            if(c?.phase==='opening')assert.ok(c.leave>r.end)
            for(const booking of [a.date,a.visit])if(booking)
              assert.ok(r.end+1+E.minutes(s,r.place,booking.place,a)<=booking.at)
          }
          advance(s,r.at)
          assert.ok(E.outings.live(s))
          const counts=r.ids.map(id=>s.actors[id].skill)
          advance(s,r.end)
          assert.equal(s.outings.book.at(-1).serial,r.serial)
          assert.deepEqual(r.ids.map(id=>s.actors[id].skill),counts)
        }else advance(s,s.outings.next)
      }
      advance(s,until)
      for(const id of s.ids){
        const a=s.actors[id],row=ledger[id],events=a.journal.filter(e=>e.time>=d*D+300)
        const num=k=>events.filter(e=>e.kind===k).length
        assert.equal(num('pay'),Number(!E.week.isOff(s,id,d)))
        assert.ok(num('skill')<=1&&num('workpiece')<=1&&!num('miss'))
        row.skills+=num('skill')
        row.wages+=events.find(e=>e.kind==='pay')?.amount||0
        assert.equal(a.skill,row.skills)
        assert.equal(a.earned,row.wages)
        wages+=num('pay');practice+=num('skill');works+=num('workpiece')
      }
      if([6,13,27].includes(d))replay(s)
    }
    assert.equal(seen.size,33)
    assert.equal(s.outings.book.length,33)
    for(const story of E.outings.stories)assert.deepEqual(E.outings.chapters(s,story.key).map(r=>r.chapter),[0,1,2])
    trips+=seen.size
    advance(once,s.now)
    assert.ok(equal(s,once),'分段与整段不同 '+seed)
    assert.ok(equal(s,load(E.save(s))),'普通档重开不同 '+seed)
  }
  console.log({trips,wages,practice,works})
})
