'use strict'
// Fixed-clock fixtures, public commands only. A rejected appointment is
// counted as such. Do not patch a route or suppress a prior relationship.
const assert=require('node:assert/strict')
const E=require('../World/session'),K=require('./friends_samples.cjs')
const {room,join,id,other,gone,save}=K,link=E.pair(id,other)
const read=(n,t,commands)=>E.load(save(t,n,commands)).state
function week(s){
  const r=s.links?.[link]
  return {bond:s.bonds[link]||0,later:r?.latest?.time>744,review:!!r?.review,
    together:[id,other].every(k=>s.actors[k].album.some(p=>p.review===(k===id?other:id)))}
}
function examine(n){
  let scene
  try{scene=read(n,744,join)}catch(e){
    if(!/前往渡轮码头|还没到碰面时间/.test(e.message))throw e
    return {n,status:'missed',why:e.message}
  }
  if(scene.bonds[link])return {n,status:'known'}
  const offer=E.friendship.here(scene,room)
  if(!offer?.options?.some(v=>v.key==='steps'))return {n,status:'unavailable'}
  const paired=read(n,10080,gone),control=read(n,10080,[...join,gone.at(-1)])
  for(const s of [paired,control]){
    assert.equal(s.player.site,'boli88')
    assert.equal(s.player.trip,null)
    assert.deepEqual(E.load(E.save(s)).state.links?.[link],s.links?.[link])
  }
  assert.equal(paired.links[link].introduction.time,744)
  assert.equal(control.links?.[link]?.introduction,undefined)
  return {n,status:'available',introduced:week(paired),leftAlone:week(control)}
}
const runs=Array.from({length:100},(_,i)=>examine(i+1))
const count=f=>runs.filter(f).length
const byStatus=items=>Object.fromEntries([...new Set(items)].map(k=>[k,items.filter(i=>i===k).length]))
console.log('route',byStatus(runs.map(q=>q.status)))
console.log('reasons',byStatus(runs.filter(r=>r.why).map(q=>q.why)))
for(const name of ['introduced','leftAlone']){
  for(const type of ['later','review','together'])console.log(name,type,count(q=>q[name]?.[type]),runs.filter(q=>q[name]?.[type]).map(q=>q.n))
}
assert.ok(count(q=>q.introduced?.together)>0&&count(q=>q.introduced?.bond===1)>0)
