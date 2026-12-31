'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {advance}=require('../World/engine')
const E=require('../World/session'),A=require('../World/arcade'),V=require('../World/venue')
const K=require('../tools/film_samples.cjs')
const load=(t,seed=1)=>E.load(K.save(t,[K.begin[0]],seed)).state
const chef=(s,id)=>E.daily.actor(s,s.actors[id])
const shop='boli92'

test('最后一份按桌开票，送出才写售罄，补货不把下班的人叫回柜台',()=>{
  const s=load(806)
  assert.equal(E.counter(s,shop).stock,1)
  assert.equal(chef(s,'gemini').desk,'cup')
  advance(s,807)
  assert.equal(E.counter(s,shop).stock,0)
  for(let t=807;t<=808;t++){
    advance(s,t)
    const g=chef(s,'gemini')
    assert.equal(g.desk,'ticket')
    const order=s.floor.orders.find(o=>o.sat===807&&o.site===shop)
    assert.equal(g.seat,order.seat)
    assert.match(g.label,/一桌的热三明治/)
    assert.equal(order.send,808)
    assert.equal(A.read({...g,site:shop}).type,'ticket')
  }
  advance(s,809)
  assert.equal(chef(s,'gemini').desk,'empty')
  advance(s,995)
  assert.equal(E.counter(s,shop).stock,0)
  advance(s,996)
  assert.equal(E.counter(s,shop).stock,4)
  assert.equal(chef(s,'gemini').desk,undefined)
})

test('描样看本日的烘焙记录，收到货、烤好和休息分开；看菜单不重复造货',()=>{
  const s=load(810,77),actual=load(810,77)
  assert.equal(chef(s,'kimi').desk,'braid')
  assert.equal(chef(s,'gemini').desk,'cup')
  assert.equal(chef(s,'tangli').spot,'bench')
  assert.equal(E.daily.status(s,E.city.onDuty(shop,s.now)).spot,'till')
  assert.ok(s.floor.bake.until<=s.now)
  for(let t=810;t<=950;t++){
    advance(s,t)
    for(const id of ['kimi','gemini'])chef(s,id)
    E.daily.menu(s,shop)
    E.counter(s,shop)
  }
  advance(actual,950)
  assert.deepEqual(s.floor,actual.floor)
  assert.deepEqual(s.stores,actual.stores)
  assert.deepEqual(s.commands,actual.commands)
  const noLoaf=load(5122,77)
  assert.equal(chef(noLoaf,'kimi').desk,'crescent')
  assert.ok(noLoaf.floor.bake?.day!==E.day(noLoaf.now)||!noLoaf.floor.bake?.until)
  const abs=load(794,77)
  assert.equal(chef(abs,'kimi').desk,undefined)
  assert.equal(chef(abs,'gemini').spot,'coffee')
})

test('室内和街边同用一组固定工位，画面参数忽略无效桌号与地点',()=>{
  const places=['coffee','pastry','till','bench']
  const at=places.map(k=>V.marks[k])
  for(let i=1;i<at.length;i++)for(let j=0;j<i;j++)assert.ok(Math.abs(at[i][0]-at[j][0])>54)
  const state={site:shop,task:'write',spot:'coffee',desk:'ticket',seat:2}
  assert.equal(A.read(state).seat,2)
  for(const seat of [null,-1,4,2.5,'2','"><svg>'])assert.equal(A.read({...state,seat}),null)
  for(const p of [{site:'boli66'},{spot:'pastry'},{task:'cook'},{desk:'__proto__'}])
    assert.equal(A.read({...state,...p}),null)
  assert.equal(A.kind('boli88'),'')
  assert.equal(A.kind('chaoxi11'),'')
  for(const site of [...require('../World/fixtures').food,'yunshang9','dengshou5']){
    const theme=A.kind(site)
    assert.ok(theme)
    assert.match(A.wall(theme,840,true),/scene-arcade\.png/)
    assert.match(A.cabinet(theme,0),/data-units="0".*售罄/)
    assert.doesNotMatch(A.cabinet(theme,1),/售罄/)
  }
})
