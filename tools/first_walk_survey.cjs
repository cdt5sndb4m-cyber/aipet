'use strict'
// Every ten minutes in 24 independent first days. Branch from the same
// world, walk to the door and wait for actual arrival before trying the
// activity. The unmodified branch supplies the next sample.
const assert=require('node:assert/strict')
const {advance}=require('../World/engine')
const E=require('../World/session'),K=require('./film_samples.cjs')
const X=require('../World/supply'),C=E.city,P=E.presence
const result={samples:0,starts:{},deliveries:0,rain:0,crowds:0,missed:0,swapped:0,done:0}
function sample(base){
  const s=structuredClone(base)
  const q=E.dayPlan.firstStop(s)
  const key=q?.kind||'none'
  result.samples++
  result.starts[key]=(result.starts[key]||0)+1
  if(!q)return
  assert.ok(q.finish<=s.now+5)
  const wallet=s.player.cash,near=s.now
  if(E.weather(s)==='雨')result.rain++
  // The fixture supplies the wall clock. There is no player clock control.
  const act=c=>{
    const old=Date.now,real=E.real
    try{
      Date.now=()=>real.wall(s)+12000
      E.real=require('../World/time')(E,advance)
      return E.command(s,c)
    }finally{Date.now=old;E.real=real}
  }
  if(q.walk){
    act({type:'depart',site:q.site})
    assert.equal(s.player.trip.until,q.arrival)
    assert.equal(s.player.site,null)
    assert.equal(E.dayPlan.firstStop(s).kind,'travel')
  }
  advance(s,q.arrival+q.wait)
  assert.equal(s.player.site,q.site)
  const here=E.dayPlan.firstStop(s)
  if(here?.kind==='missed'){result.missed++;return}
  if(here?.kind!==q.kind||q.id&&here.id!==q.id){result.swapped++;return}
  assert.equal(here.walk,0)
  if(q.kind==='meet'){
    const present=s.ids.filter(id=>P.locate(s,id).room===s.player.room)
    if(present.length>1)result.crowds++
    assert.ok(present.includes(q.id))
    act({type:'introduce',id:q.id})
    assert.equal(s.player.contacts[q.id].site,q.site)
    assert.equal(E.dayPlan.firstStop(s),null)
  }else if(q.kind==='handle'){
    act({type:'turnHandle',site:q.site})
    assert.equal(s.player.blueBox.turned,s.now)
    assert.ok(!s.player.errand)
  }else{
    assert.equal(q.kind,'locker')
    const before=X.locker(s.floor.supply)
    act({type:'pickup',site:q.site,expected:'时蔬篮/'+before.price})
    assert.equal(X.locker(s.floor.supply).stock,before.stock-1)
    assert.equal(s.player.greens,1)
    assert.equal(s.player.cash,wallet-before.price)
    result.deliveries++
  }
  if(q.kind!=='locker')assert.equal(s.player.cash,wallet)
  assert.ok(s.now+1-near<=5)
  assert.equal(base.player.site,C.doors[P.home].site)
  result.done++
}
for(let seed=1;seed<=24;seed++){
  const s=E.load(K.save(0,[K.begin[0]],seed)).state
  for(let t=0;t<1440;t+=10){
    advance(s,t)
    try{sample(s)}catch(error){console.error({seed,t});throw error}
  }
}
console.log(JSON.stringify(result))
assert.equal(result.swapped,0)
assert.equal(result.done+result.missed,result.samples)
