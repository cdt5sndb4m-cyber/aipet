'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,all,advance,press,chat,read}=require('../tools/resident_samples.cjs')
const T=require('../World/tailor')
const toggle=(s,op,id='qwen')=>press(s,{type:'friendLife',op,id})
const load=file=>E.load(file).state
const copy=s=>load(E.save(s,true))
const money=s=>s.floor.fund+s.player.cash+Object.values(s.actors).reduce((a,p)=>a+p.cash,0)+
  Object.values(s.floor.wallets).reduce((a,b)=>a+b,0)+s.floor.supply.cash.reduce((a,b)=>a+b,0)
function start(seed=1){
  const s=all(1100,[],{seed})
  toggle(s,'mood')
  toggle(s,'career')
  return s
}
function prepare(s){
  const real=E.real,clock=Date.now
  try{
    Date.now=()=>real.wall(s)
    E.real=require('../World/time')(E,advance)
    return E.prepareLife(s,'qwen','career')
  }finally{Date.now=clock;E.real=real}
}
test('职业手账单独开启，不唤醒暂停的社交开关。备份前不改原档，拒绝伪造职业或版本',()=>{
  for(const ops of [[],['start'],['reach','quiet'],['mood','steady','pause']]){
    const s=all()
    for(const op of ops)toggle(s,op)
    const old=E.save(s,true),before=copy(s),upgrade=prepare(s)
    assert.equal(old,upgrade.before)
    assert.ok(equal(before,s))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(old),version:38})))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(upgrade.after),version:37})))
    upgrade.apply();upgrade.apply()
    assert.equal(E.save(s,true),upgrade.after)
    assert.equal(JSON.parse(E.save(s)).version,38)
    for(const key of ['friendLife','checkIns','feelings','moods'])assert.deepEqual(s[key],before[key])
    assert.throws(()=>toggle(s,'career'))
    assert.throws(()=>press(s,{type:'friendLife',op:'hold',id:'qwen',level:3}))
    toggle(s,'hold')
    advance(s,4030)
    assert.deepEqual(s.career.people,{})
    assert.ok(equal(copy(s),s))
    toggle(s,'career')
    assert.deepEqual(s.career.people,{})
    if(!s.moods)toggle(s,'mood')
    assert.equal(JSON.parse(E.save(s)).version,38)
    assert.ok(equal(copy(s),s))
  }
})
test('金铃为雨靴留出生活费，试穿不花钱，确认出售后收据、资金、货架与下一件心愿一致',()=>{
  const s=start(),id='yuanbao',a=s.actors[id],w=s.dressers[id],box=s.floor.retail[T.site]
  const view=()=>E.career.view(s,id)
  const bank=money(s)
  assert.match(chat(s,id,'你在攒什么？'),/灯塔雨靴.*留 6 枚/)
  assert.equal(view().target,10)
  advance(s,2196)
  assert.equal(a.mode,'shop')
  assert.match(view().action,/正在试穿.*还没结账/)
  advance(s,2203)
  const next=copy(s),empty=copy(s),fund=s.floor.fund,rack=box.rack.wellies,sold=box.sold.wellies
  assert.equal(a.cash,11)
  assert.equal(w.receipts.length,0)
  advance(s,2204);advance(next,2204)
  assert.ok(equal(s,next))
  assert.equal(a.cash,7)
  assert.equal(box.rack.wellies,rack-1)
  assert.equal(box.sold.wellies,sold+1)
  assert.equal(s.floor.fund,fund+4)
  assert.equal(money(s),bank)
  assert.deepEqual(w.receipts,[{at:2204,id:'wellies'}])
  assert.equal(view().title,'码头牛仔裤')
  assert.match(view().action,/还差 4 枚/)
  // Isolated shortage at the instant before checkout.
  empty.floor.retail[T.site].rack.wellies=0
  advance(empty,2204)
  assert.equal(empty.actors[id].cash,11)
  assert.equal(empty.dressers[id].receipts.length,0)
  assert.equal(empty.career.people[id].purchase,undefined)
  assert.equal(E.career.view(empty,id).title,'灯塔雨靴')
})
test('同档提前一分钟暂停。小谱凑钱、净收入下降和小月加班分别改变逛店计划',()=>{
  const s=start()
  for(const [t,id,why] of [[2160,'glm',/还差 1 枚/],[2551,'kimi',/晚收工/],[3600,'glm',/到手的钱少了/]]){
    advance(s,t-1)
    const off=copy(s)
    toggle(off,'hold')
    advance(s,t);advance(off,t)
    assert.equal(off.actors[id].travel?.dest,'boutique')
    assert.notEqual(s.actors[id].travel?.dest,'boutique')
    assert.match(E.career.view(s,id).action,why)
    assert.equal(s.actors[id].cash,off.actors[id].cash)
  }
  assert.match(chat(s,'glm','你最近收入有什么变化？'),/净得 7 枚.*少 1 枚/)
  assert.ok(equal(copy(s),s))
})
test('职业兴趣改变实际选题，玩家已选的题优先。两种作品和真实领薪解锁津贴，不能重复领',()=>{
  const s=start(),id='qianqian',off=copy(s),suggested=copy(s)
  toggle(off,'hold')
  E.week.suggest(suggested,suggested.actors[id],1)
  for(const x of [s,off,suggested])advance(x,2500)
  assert.equal(s.actors[id].project.route,0)
  assert.equal(off.actors[id].project.route,1)
  assert.equal(suggested.actors[id].project.route,1)
  advance(s,4010)
  const r=s.career.people[id]
  assert.deepEqual(r.works,[0,0])
  advance(s,4030)
  assert.deepEqual(r.works,[1,0])
  assert.match(chat(s,id,'你的职业理想是什么？'),/立体书.*开窗的老街/)
  assert.equal(r.level,0)
  advance(s,16649)
  assert.deepEqual(r.works,[1,1])
  assert.equal(r.qualified,6)
  assert.equal(r.level,2)
  assert.equal(r.awards,0)
  const base=copy(s),cash=s.actors[id].cash,bank=money(s)
  toggle(base,'hold')
  advance(base,16650);advance(s,16650)
  assert.equal(r.shifts,9)
  assert.deepEqual(r.wage,{at:16650,paid:11,dues:2,net:9,delta:0,extra:1})
  assert.equal(s.actors[id].cash,cash+9)
  assert.equal(base.actors[id].cash,cash+8)
  assert.equal(money(s),bank)
  assert.equal(money(base),bank)
  assert.equal(r.awards,1)
  E.career.wage(s,s.actors[id],11,2)
  assert.equal(r.awards,1)
  assert.equal(r.shifts,9)
  assert.doesNotMatch(E.save(s),/职业理想|开窗的老街/)
  assert.ok(equal(copy(s),s))
  assert.ok(equal(load(E.save(s)).career,s.career))
})
test('资金不足时按街区实际发薪计算，没有额外金币或虚构领薪。未认识的居民不显示职业记录',()=>{
  const s=start(),id='qianqian'
  advance(s,16649)
  const a=s.actors[id],r=s.career.people[id]
  assert.equal(E.career.bonus(s,a),1)
  s.floor.fund=35
  const bank=money(s)
  advance(s,16650)
  assert.equal(r.wage.paid,0)
  assert.equal(r.shifts,8)
  assert.equal(r.awards,0)
  assert.equal(money(s),bank)
  const unknown=read()
  toggle(unknown,'career','kimi')
  advance(unknown,5000)
  assert.equal(E.career.view(unknown,'qwen'),undefined)
})
test('三种子各六周，16 人同时开启职业、练习、心情、结伴和再约，逐日资金守恒与整段读档重放',()=>{
  const totals={awards:0,skilled:0,shifts:0,works:0}
  for(const seed of [1,8,17]){
    const s=start(seed)
    for(const id of s.ids)press(s,{type:'goal',op:'start',id})
    press(s,{type:'outing',op:'start'})
    press(s,{type:'outing',op:'mutual'})
    const bank=money(s),once=copy(s)
    assert.equal(new Set(s.ids.map(id=>E.career.view(s,id).dream)).size,16)
    for(let d=0;d<42;d++){
      advance(s,(d+1)*E.DAY+239)
      assert.equal(money(s),bank)
      for(const id of s.ids){
        const a=s.actors[id],events=a.journal.filter(e=>e.time>=d*E.DAY+300)
        assert.equal(events.filter(e=>e.kind==='pay').length,Number(!E.week.isOff(s,id,d)))
        assert.ok(events.filter(e=>e.kind==='skill').length<=1&&!events.some(e=>e.kind==='miss'))
        assert.ok(a.cash>=0)
        const items=s.dressers[id].receipts.map(e=>e.id)
        assert.equal(new Set(items).size,items.length)
      }
    }
    for(const r of Object.values(s.career.people)){
      totals.awards+=r.awards
      totals.skilled+=Number(r.level===3)
      totals.shifts+=r.shifts
      totals.works+=r.works[0]+r.works[1]
      assert.ok(r.awards<=Math.floor((r.shifts-r.qualified)/3))
    }
    assert.equal(s.outings.book.length,33)
    advance(once,s.now)
    assert.ok(equal(s,once)&&equal(s,load(E.save(s))))
  }
  assert.equal(totals.skilled,48)
  assert.ok(totals.awards>0)
  console.log(totals)
})
