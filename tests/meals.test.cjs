'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const F=require('../World/fixtures')
const M=require('../World/motion')
const X=require('../World/supply')
const B=require('../World/booth')
const A=require('../World/meals')
const T=require('../server/town.cjs')
const {site,at}=require('../tools/meal_samples.cjs').lunch()
const me=s=>E.presence.locate(s)
const shen=s=>E.presence.locate(s,'shen')
const read=(now,early=false)=>E.load(at(now,true,early)).state

test('本地与社区服的主菜、换菜单和便当都能在同一器皿里吃到见底',()=>{
  // Morning stock at the bakery is different from the lunch menu.
  // Test both every time, independent of when the suite was launched.
  const {save}=require('../tools/bread_samples.cjs')
  const local=[540,720].map(t=>E.load(save(t,[])).state)
  assert.deepEqual(local.map(s=>E.counter(s,E.bread.shop).item),[E.bread.special,'热三明治'])
  const stamp=Date.parse('2026-12-27T04:00:00Z')
  const {shops}=T.snapshot(T.fresh(stamp),{cash:0,goods:[]})
  const items=new Set([F.packedLunch])
  for(const id of F.food){
    const usual=shops.find(p=>p.site===id).item
    for(const dish of [usual,X.substitute(id),F.packedLunch])assert.ok(T.onMenu(id,dish))
    assert.ok(!T.onMenu(id,'店外自编'))
    assert.ok(!T.onMenu(id,null))
    items.add(usual).add(X.substitute(id))
    for(const s of local)items.add(E.counter(s,id).item)
  }
  const indexes=new Set(),tools=new Set()
  for(const dish of items){
    for(const portions of [3,2,1,0]){
      const m=A.ticket(dish,portions)
      assert.ok(m,dish)
      indexes.add(m.index)
      tools.add(m.tool)
      const plate=A.plate(m)
      assert.match(plate,new RegExp('data-portions-left="'+portions+'"'))
      if(dish===E.bread.special){
        assert.match(plate,/scene-dishes\.png/)
        assert.match(plate,/data-bread-first="crust"/)
        assert.equal(plate.includes('scene-dough.png'),portions>0)
      }else{
        const sheet=portions===3?'dishes':portions===2?'halves':portions===1||m.vessel==='box'?'last':'dishes'
        assert.ok(plate.includes('scene-'+sheet+'.png'),dish+' '+portions)
      }
      if(portions)assert.ok(A.pickup(m).every(Number.isFinite))
    }
  }
  assert.deepEqual([...indexes].sort((a,b)=>a-b),[...Array.from({length:18},(_,i)=>i),22])
  assert.deepEqual([...tools].sort(),['bread','fork','spoon','sticks'])
  assert.equal(A.ticket('__proto__',2),null)
  assert.equal(A.ticket('番茄面','0').portions,3)
})

test('两人从相识到拼桌，错峰上餐，重读存档后同一餐不会额外花钱和扣货',()=>{
  const player=[null,null,null,3,2,2,1,0],friend=[null,null,3,3,2,2,2,1]
  const times=[822,823,824,826,831,834,836,839]
  const start=read(822)
  for(const [i,t] of times.entries()){
    const s=read(t)
    for(const [who,n] of [[me,player[i]],[shen,friend[i]]]){
      assert.equal(who(s).dish,'番茄面')
      assert.equal(who(s).portions,n,'time '+t)
      assert.equal(who(s).task,t===822?'approach':n==null?'wait':t<834?'dine':'chat')
    }
    const copy=E.load(E.save(s)).state
    assert.deepEqual([me(copy),shen(copy)],[me(s),shen(s)])
    assert.equal(s.player.cash,start.player.cash)
    assert.equal(E.counter(s,site).stock,E.counter(start,site).stock)
    assert.equal(s.floor.orders.filter(o=>o.site===site).length,2)
  }
  assert.equal(me(read(834)).partner,'shen')
  assert.equal(shen(read(834)).partner,'player')
  assert.equal(me(read(840)).dish,undefined)
  assert.equal(shen(read(843)).portions,0)
  assert.equal(shen(read(844)).dish,undefined)
})

test('等餐时离开没有碗，半途离开保留剩量，店员端走后才能再次订座',()=>{
  for(const [now,expected] of [[721,null],[722,3],[730,2],[735,1],[737,0]]){
    const o=F.order([],[],site,0,720,738,true,'番茄面')
    const orders=[o]
    F.vacate(orders,[],o,now)
    assert.deepEqual(F.leftovers(orders,site,now),{0:expected===null?null:{dish:'番茄面',portions:expected}})
    assert.ok(!F.order(orders,[],site,0,o.clean+1,o.clean+18,true))
    assert.equal(F.service(orders,site,o.clean+1).task,'wipe')
    const back=F.service(orders,site,o.clean+2)
    assert.equal(back.task,expected==null?'approach':'clear')
    if(expected!=null){
      assert.equal(back.dish,o.dish)
      assert.equal(back.portions,expected)
    }
    assert.deepEqual(F.leftovers(orders,site,o.clean+2),{})
    assert.ok(F.order(orders,[],site,0,o.clean+2,o.clean+20,true))
  }
  const early=read(834,true)
  assert.deepEqual(F.leftovers(early.floor.orders,site,834),{1:{dish:'番茄面',portions:2}})
  assert.equal(shen(early).task,'dine')
})

test('店员忙时居民可以自己端餐，自带便当和旧订单都不会伪造送餐动作',()=>{
  const dinner={site,seat:0,sat:1239}
  const order=F.order([],[],site,0,dinner.sat,1257,true,'番茄面')
  assert.equal(order.send,null)
  const p=F.dining(dinner,1239,null,[order])
  assert.equal(p.from,'till')
  assert.ok(p.carryMeal)
  const s=read(826)
  assert.match(M.draw({...s.player,id:'player'},p),/data-dish-art="0"/)
  assert.equal(F.dining(dinner,1239,null,[{...order,dish:F.packedLunch}]).from,'entry')
  const old={...order}
  delete old.dish
  assert.equal(F.dining(dinner,1240,null,[old]).dish,undefined)
  assert.equal(F.dining(dinner,1240,null,[{...order,sat:1238}]).dish,undefined)
  assert.equal(F.dining(dinner,1240,null,[{...order,site:'boli92'}]).dish,undefined)
})

test('餐桌按门牌和实际座次成对，玩家能看自己的桌，在途客人不会提前出现',()=>{
  const seat=(i,task='dine')=>({me:i===3,name:'<食客'+i+'>',state:{spot:'seat'+i,task,dish:'未上架<菜>'},art:()=>'<i>客'+i+'</i>'})
  const guests=[seat(3),seat(0,'approach'),seat(2,'approach'),seat(4),seat(1,'serveDish')]
  assert.deepEqual(B.arrange(site,guests),[{index:1,places:[guests[2],guests[0]]}])
  assert.deepEqual(B.arrange('zhonglou1',guests),[])
  const html=B.service(site,guests,945,false)
  assert.match(html,/data-my-table open/)
  assert.match(html,/data-campus-clock="945"/)
  assert.match(html,/&lt;食客3&gt;/)
  assert.match(html,/正在入座/)
  assert.match(html,/客3<\/i>/)
  assert.doesNotMatch(html,/<食客|未上架|客2<\/i>/)
  guests.push(seat(1,'wait'))
  assert.equal(B.arrange(site,guests).length,2)
  for(const id of F.food){
    const day=B.service(id,guests,828,true),night=B.service(id,guests,1231,false)
    assert.match(day,/data-rain/)
    assert.match(day,/class="rainLayer0"/)
    assert.match(night,/data-light="night"/)
    assert.doesNotMatch(night,/rainLayer0/)
    assert.equal((day.match(/data-my-table open/g)||[]).length,1)
  }
})

test('同桌聊天时两人不会同时夹菜，另一方离座不会重置节拍，吃完后不再举筷',()=>{
  const s=read(834)
  const actor=require('../World/identity').local(s.roster.shen)
  const render=(left,minute,portions=2,partner='friend')=>M.draw(actor,{task:'chat',spot:'seat'+Number(left),site,
    dish:'番茄面',portions,partner,minute,left,windowSeat:true})
  const motions=m=>[false,true].map(l=>render(l,m).match(/data-motion="(\w+)"/)[1])
  assert.deepEqual(motions(834),['talk','talk'])
  assert.deepEqual(motions(836),['eat','talk'])
  assert.deepEqual(motions(837),['talk','eat'])
  const beat=src=>src.match(/--beat:-\d+ms;--meal:\d+ms/)[0]
  assert.equal(beat(render(false,836)),beat(render(false,836,2,'')))
  assert.notEqual(beat(render(false,836)),beat(render(true,837)))
  assert.doesNotMatch(render(true,837,0),/data-utensil/)
  assert.doesNotMatch(M.draw(actor,{site,spot:'seat1',task:'wait',dish:'番茄面',windowSeat:true}),/data-dish-art|data-utensil/)
})
