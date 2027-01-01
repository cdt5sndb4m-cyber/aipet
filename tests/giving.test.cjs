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
function start(seed=1,ops=['mood','career']){
  const s=all(1100,[],{seed})
  for(const op of [...ops,'giving'])toggle(s,op)
  return s
}
const coats=s=>s.dressers.chengxi.receipts.filter(r=>r.id==='slicker')
const key='chengxi/yuanbao'

test('人情往来独立开启，备份确认前不改档，v39 保留开关，不接受玩家伪造的礼物',()=>{
  for(const ops of [[],['career','hold'],['mood','steady','pause']]){
    const s=all()
    for(const op of ops)toggle(s,op)
    const old=E.save(s,true),before=copy(s),real=E.real,clock=Date.now
    let next
    try{
      Date.now=()=>real.wall(s)
      E.real=require('../World/time')(E,advance)
      next=E.prepareLife(s,'qwen','giving')
    }finally{Date.now=clock;E.real=real}
    assert.equal(next.before,old)
    assert.ok(equal(before,s))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(old),version:39})))
    assert.throws(()=>load(JSON.stringify({...JSON.parse(next.after),version:38})))
    next.apply();next.apply()
    assert.equal(E.save(s,true),next.after)
    for(const k of ['career','friendLife','feelings','moods','checkIns'])assert.deepEqual(s[k],before[k])
    assert.throws(()=>toggle(s,'giving'))
    assert.throws(()=>press(s,{type:'friendLife',op:'suspend',id:'qwen',sku:'slicker'}))
    advance(s,20000)
    assert.ok(s.giving.history.length)
    toggle(s,'suspend')
    if(!s.career)toggle(s,'career')
    assert.equal(JSON.parse(E.save(s)).version,39)
    assert.ok(equal(copy(s),s))
  }
})
test('澄汐请金铃吃番茄面，同桌一单扣一份，仍须等到上菜。钱不够或有矛盾则各付各的',()=>{
  const s=start()
  advance(s,7932)
  const {chengxi:a,yuanbao:b}=s.actors,shop=s.stores.canteen
  const bank=money(s),fund=s.floor.fund,stock=shop.stock,sold=shop.sold
  for(const reason of ['poor','dispute','paused','closed']){
    const w=copy(s)
    if(reason==='poor')w.actors.chengxi.cash=7
    if(reason==='dispute')Object.assign(w.feelings.pairs[key],{phase:'hurt',speaker:'chengxi',listener:'yuanbao',title:'两条潮线',last:E.day(w.now)})
    if(reason==='paused')toggle(w,'suspend')
    if(reason==='closed')w.stores.canteen.stock=0
    const cash=w.actors.chengxi.cash
    advance(w,7933)
    assert.equal(w.giving.history.length,0)
    assert.equal(w.actors.chengxi.cash,cash)
    assert.equal(w.actors.yuanbao.cash,reason==='closed'?14:11)
  }
  const ate=b.ate
  advance(s,7933)
  const e=s.giving.history[0]
  assert.equal(e.kind,'meal')
  assert.equal(e.item,'番茄面')
  assert.deepEqual([a.cash,b.cash,shop.stock,shop.sold,s.floor.fund],[9,14,stock-1,sold+1,fund+3])
  assert.equal(money(s),bank)
  assert.equal(b.ate,ate)
  assert.equal(a.dining.site,b.dining.site)
  assert.deepEqual([a.dining.seat,b.dining.seat],[0,1])
  const sale=s.events.find(v=>v.id===e.source)
  assert.deepEqual(sale.who,['chengxi','yuanbao'])
  assert.equal(sale.recipient,b.id)
  advance(s,b.dining.served)
  assert.equal(b.ate,7935)
  assert.match(chat(s,b.id,'你还记得谁帮过你吗？'),/澄汐请我吃了番茄面/)
})
test('送礼先听到心愿，再买和包好，下次碰面才入衣柜。缺货、暂停或钱不够不能假成交',()=>{
  const s=start()
  advance(s,10843)
  assert.equal(s.giving.pairs[key].wishes.chengxi,'slicker')
  assert.equal(s.dressers.yuanbao.recipient,'chengxi')
  assert.ok(!E.dressing.current(s,'yuanbao').trial)
  for(const reason of ['stock','cash','pause','owned']){
    const w=copy(s)
    if(reason==='stock')w.floor.retail[T.site].rack.slicker=0
    if(reason==='cash')w.actors.yuanbao.cash=10
    if(reason==='pause')toggle(w,'suspend')
    if(reason==='owned')w.dressers.chengxi.receipts.push({at:w.now,id:'slicker'})
    const cash=w.actors.yuanbao.cash
    advance(w,10844)
    assert.equal(w.actors.yuanbao.cash,cash)
    assert.equal(w.giving.parcels.chengxi,undefined)
  }
  const b=s.floor.retail[T.site],sold=b.sold.slicker,stock=b.rack.slicker,fund=s.floor.fund
  advance(s,10844)
  const p=s.giving.parcels.chengxi
  assert.equal(p.wish,10809)
  assert.deepEqual([s.actors.yuanbao.cash,s.floor.fund,b.rack.slicker,b.sold.slicker],[7,fund+7,stock-1,sold+1])
  assert.equal(coats(s).length,0)
  assert.equal(s.giving.received.chengxi,undefined)
  assert.match(E.kindness.view(s,'yuanbao').plan,/再亲手送出/)
  const paused=copy(s)
  toggle(paused,'suspend')
  advance(paused,12253)
  assert.equal(coats(paused).length,0)
  assert.deepEqual(paused.giving.parcels.chengxi,p)
  toggle(paused,'giving')
  advance(paused,15129)
  assert.equal(coats(paused).length,1)
  assert.ok(equal(paused,copy(paused)))
  const opened=copy(s)
  advance(opened,12253)
  advance(s,12253)
  assert.ok(equal(s,opened))
  assert.equal(b.sold.slicker,sold+1)
  assert.equal(s.giving.parcels.chengxi,undefined)
  assert.deepEqual(coats(s),[{at:12253,id:'slicker',from:'yuanbao'}])
  const e=s.giving.history[0]
  assert.equal(e.purchase.receipt,p.receipt)
  assert.equal(e.reply.at,7933)
  assert.equal(s.giving.pairs[key].thanks,undefined)
  assert.match(chat(s,'yuanbao','你最近和朋友有什么往来？'),/潮汐雨衣.*上回她请我吃了番茄面/)
  assert.match(chat(s,'chengxi','你还记得谁帮过你吗？'),/金铃送了我潮汐雨衣/)
  assert.doesNotMatch(E.save(s),/潮汐雨衣|谁帮过你/)
  assert.deepEqual(load(E.save(s)).giving,s.giving)
})
test('应急钱只在当面求助后转一次，记录留给双方，另一位朋友不知道。受助者日后可以用礼物答谢',()=>{
  const s=start()
  advance(s,15436)
  const a=s.actors.qianqian,b=s.actors.glm,fund=s.floor.fund,bank=money(s)
  assert.deepEqual([a.cash,b.cash],[9,0])
  advance(s,15437)
  const e=s.giving.history[0]
  assert.equal(e.kind,'help')
  assert.deepEqual([a.cash,b.cash,s.floor.fund,money(s)],[7,2,fund,bank])
  const meet=s.events.find(v=>v.id===e.source)
  assert.equal(meet.kind,'meet')
  assert.doesNotMatch(meet.text,/应急|没钱|手头/)
  E.kindness.meet(s,a,b,meet)
  assert.equal(b.cash,2)
  assert.match(chat(s,'glm','你还记得谁帮过你吗？'),/小千千给了我两枚应急钱/)
  assert.doesNotMatch(JSON.stringify(E.kindness.view(s,'yuanbao')),/小千千|应急钱/)
  advance(s,49814)
  const reply=s.giving.history.find(v=>v.reply?.at===28182)
  assert.equal(reply?.reply.kind,'help')
  assert.equal(reply?.kind,'gift')
  const unknown=read()
  toggle(unknown,'giving','kimi')
  advance(unknown,9000)
  assert.equal(E.kindness.view(unknown,'qwen'),undefined)
})
test('三组各 42 天，逐日守恒、无重复礼物或二次回报，断点和完整重放一致',()=>{
  const totals={meal:0,help:0,gift:0,thanks:0}
  for(const seed of [1,8,17]){
    const s=start(seed)
    for(const id of s.ids)press(s,{type:'goal',op:'start',id})
    press(s,{type:'outing',op:'start'})
    press(s,{type:'outing',op:'mutual'})
    const bank=money(s),once=copy(s)
    for(let d=0;d<42;d++){
      advance(s,(d+1)*E.DAY+239)
      assert.equal(money(s),bank)
      for(const id of s.ids){
        const a=s.actors[id],events=a.journal.filter(e=>e.time>=d*E.DAY+300)
        assert.equal(events.filter(e=>e.kind==='pay').length,Number(!E.week.isOff(s,id,d)))
        assert.ok(a.cash>=0&&!events.some(e=>e.kind==='miss'))
        const items=s.dressers[id].receipts.map(e=>e.id)
        if(s.giving.parcels[id])items.push(s.giving.parcels[id].sku)
        assert.equal(new Set(items).size,items.length)
      }
    }
    const seen=new Set()
    for(const e of [...s.giving.history].reverse()){
      totals[e.kind]++
      if(!e.reply)continue
      const first=s.giving.history.find(v=>v.source===e.reply.source)
      assert.equal(first.from,e.to)
      assert.equal(first.to,e.from)
      assert.ok(!first.reply&&!seen.has(first.source)&&e.at-first.at>=2*E.DAY)
      seen.add(first.source)
      totals.thanks++
    }
    advance(once,s.now)
    assert.ok(equal(once,s)&&equal(s,copy(s)))
  }
  assert.ok(Object.values(totals).every(n=>n>0))
  console.log(totals)
})
