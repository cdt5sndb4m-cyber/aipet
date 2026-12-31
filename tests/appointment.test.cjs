'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {advance}=require('../World/engine')
const E=require('../World/session'),K=require('../tools/kitchen_samples.cjs')

// This apartment is exactly a half hour's walk from the cafe on day one.
const guest='guest1',home='z25r0b7_501',cafe='boli92'
const route=[K.avatar,K.walk(1000,E.city.doors[home].site),
  {time:1080,type:'moveIn',name:'海芽',home,model:'shen',tint:0,job:'shen',template:'shen',bio:''},
  {time:1080,type:'introduce',id:guest}]
const book={time:1080,type:'invite',id:guest,minute:1110,place:'cafe'}
const read=(time,commands)=>E.load(K.take(time,commands)).state

test('新区住户刚好要走半小时，原先卡在邀请当分钟的 v18 档可以直接读回',()=>{
  const before=read(1080,route)
  assert.equal(E.minutes(before,'home','cafe',before.actors[guest]),30)
  const s=read(1080,[...route,book]),a=s.actors[guest]
  assert.equal(a.travel.task,'appointment')
  assert.equal(a.travel.since,1080)
  assert.equal(a.next,1110)
  assert.equal(a.date.at,1110)
  for(const personal of [false,true]){
    const again=E.load(E.save(s,personal)).state
    advance(again,1125)
    assert.equal(again.actors[guest].date,null)
    assert.equal(again.actors[guest].caution,false)
    assert.equal(again.events.filter(e=>e.kind==='wait'&&e.who.includes(guest)).length,1)
  }
})

test('一起从新区出发，到店后仍需主动赴约，重开不多扣钱，也不会多算一次见面',()=>{
  const commands=[...route,book,K.walk(1080,cafe)]
  const here=read(1110,commands)
  assert.equal(here.actors[guest].mode,'wait')
  assert.equal(here.player.busy,null)
  assert.equal(here.actors[guest].kept,0)
  const s=read(1110,[...commands,{type:'attend',id:guest,time:1110}])
  const next=E.load(E.save(s)).state
  assert.equal(next.actors[guest].kept,1)
  assert.equal(next.actors[guest].cash,s.actors[guest].cash)
  assert.equal(next.player.busy.until,1125)
  advance(next,1125)
  assert.equal(next.player.busy,null)
  assert.equal(next.actors[guest].kept,1)
})

test('邀请表单跨过半小时界限后不能悄悄改约明天，选定日期只校验当次操作',()=>{
  const s=E.create(77)
  const last=1380,id='kimi',minute=1410,place='store'
  s.player.contacts[id]={since:s.now}
  E.advance(s,last)
  const expectedAt=E.upcoming(s,minute)
  assert.equal(expectedAt,minute)
  E.advance(s,last+1)
  const before=structuredClone(s)
  assert.throws(()=>E.command(s,{type:'invite',id,minute,place,expectedAt}),/重新选择/)
  assert.deepEqual(s,before)
  assert.equal(s.actors[id].date,null)
  E.command(s,{type:'invite',id,minute,place,expectedAt:E.upcoming(s,minute)})
  assert.equal(s.actors[id].date.at,minute+E.DAY)
  assert.ok(!Object.hasOwn(s.commands.at(-1),'expectedAt'))
})
