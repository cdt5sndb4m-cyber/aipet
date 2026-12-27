const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session'),G=E.groceries,C=E.city
const z=C.zones[2]
function local(){
  const s=E.create(1,0,0,0)
  E.daily.setup(s)
  return s
}
test('果蔬站送货有在途和卸货时间，签收前不能出售，货架随购买减少',()=>{
  const s=local(),g=s.groceries,r=g.rows[2]
  E.advance(s,660)
  assert.equal(r.run.units,17)
  assert.equal(r.run.until,668)
  const person=()=>G.local(s,2,true).find(p=>p.workplace===z.orchard)
  assert.equal(person().task,'carry')
  assert.equal(person().trip.to,z.market)
  E.advance(s,667)
  assert.equal(person().site,z.market)
  assert.equal(person().task,'place')
  assert.equal(r.stock,0)
  assert.throws(()=>G.buy(g,z.market,9,'时蔬篮/2'),/售罄/)
  E.advance(s,668)
  assert.equal(r.stock,17)
  assert.equal(person().trip.to,z.orchard)
  assert.ok(G.valid(g,s.now))
  assert.throws(()=>G.buy(g,z.market,9,'时蔬篮/1'),/价格/)
  assert.throws(()=>G.buy(g,z.market,0,'时蔬篮/2'),/不足/)
  assert.equal(r.stock,17)
  for(let i=0;i<13;i++)G.buy(g,z.market,9,'时蔬篮/2')
  assert.equal(G.price(r),3)
  assert.throws(()=>G.buy(g,z.market,9,'时蔬篮/2'),/价格/)
  assert.ok(G.valid(g,s.now))
})
test('下班领薪、买菜、携货步行、到家入厨、端菜入座，存粮与消耗分开记账',()=>{
  const s=local(),r=s.groceries.rows[2],h=r.homes[20]
  const at=t=>{E.advance(s,t);return G.local(s,2,true)[20]}
  assert.equal(at(849).mode,'work')
  assert.equal(h.wages,0)
  assert.equal(at(850).trip.to,z.market)
  assert.equal(h.wages,2)
  assert.equal(at(875).task,'wait')
  assert.equal(h.bought,0)
  assert.equal(at(876).task,'fetch')
  assert.deepEqual([h.cash,h.carry,h.pantry,h.spent,r.stock],[2,2,0,4,13])
  assert.equal(at(884).task,'carry')
  assert.equal(at(895).site,null)
  assert.equal(h.pantry,0)
  assert.equal(at(896).site,z.locals[20].home)
  assert.deepEqual([h.carry,h.pantry],[0,2])
  assert.equal(at(898).spot,'stove')
  assert.deepEqual([h.pantry,h.meals],[1,1])
  assert.equal(at(907).from,'stove')
  assert.equal(at(908).task,'dine')
  assert.equal(at(920).mode,'home')
  assert.ok(G.valid(s.groceries,s.now))
})
test('售罄后有余粮照常做饭，无余粮缺餐；次趟增配，实际补货后才恢复交易',()=>{
  const s=local(),r=s.groceries.rows[2]
  E.advance(s,938)
  assert.equal(r.stock,0)
  E.advance(s,1009)
  assert.ok(r.short>0)
  E.advance(s,1017)
  assert.equal(r.stock,0)
  assert.equal(r.run.units,10)
  E.advance(s,1018)
  assert.equal(r.stock,10)
  let usedReserve=false,hungry=false
  for(let i=1;i<12;i++){
    E.advance(s,i*1440-1)
    for(const row of s.groceries.rows.slice(1))for(const p of row.homes){
      if(p.hungry)hungry=true
      if(p.lastTry>p.lastBuy&&p.lastMeal>p.lastTry)usedReserve=true
    }
  }
  assert.ok(usedReserve&&hungry)
})
test('63 个集市全年无人，按天与一次结算一致，每户资金和菜篮守恒',()=>{
  const rain=t=>Math.floor(t/1440)%5===1,a=G.fresh(0),b=G.fresh(0)
  for(let day=1;day<=365;day++){
    G.advance(a,day*1440,rain)
    assert.ok(G.valid(a,a.at))
  }
  G.advance(b,365*1440,rain)
  assert.deepEqual(b,a)
  for(const r of a.rows.slice(1)){
    assert.equal(r.homes.length,27)
    assert.ok(r.homes.every(h=>h.meals>235&&h.cash>=0))
    assert.equal(r.pool+r.homes.reduce((s,h)=>s+h.cash,0),189)
  }
  const population=g=>g.rows.slice(1).flatMap(row=>row.homes)
  const total=(people,k)=>people.reduce((sum,h)=>sum+h[k],0)
  const households=population(a)
  const solo=G.fresh(0,rain,365*1440+1)
  G.advance(solo,365*1440,rain)
  const missed=total(population(solo),'hungry')-total(households,'hungry')
  assert.ok(missed>0&&missed<=total(households,'given'))
  assert.equal(total(households,'given'),total(households,'received'))
  assert.equal(total(households,'meals')+total(households,'hungry'),1701*365)
  assert.equal(total(population(solo),'meals')+missed,total(households,'meals'))
  b.rows[2].homes[0].cash++
  assert.ok(!G.valid(b,b.at))
})
