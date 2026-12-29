'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {advance}=require('../World/engine')
const E=require('../World/session'),B=E.bread,P=E.presence
const F=require('../World/fixtures')
const A=require('../World/arcade'),oven=require('../World/bakery'),food=require('../World/meals')
const {arrive,intro,ask,take,order,start,later,save}=require('../tools/bread_samples.cjs')
const run=(time,list)=>E.load(save(time,list)).state
const offer=s=>E.counter(s,B.shop)
const card=s=>s.player.breadCard
function press(s,c){
  const clock=E.real,now=Date.now
  try{
    Date.now=()=>clock.wall(s)
    E.real=require('../World/time')(E,advance)
    return E.command(s,c)
  }finally{Date.now=now;E.real=clock}
}
function reject(s,c,why){
  const raw=()=>E.save(s,true,E.real.wall(s))
  const before=raw()
  assert.throws(()=>press(s,c),why)
  assert.equal(raw(),before)
}

test('第一口要当面回答。撤回到另一口只改眼前那盘，旧按钮不能改下一版',()=>{
  const s=run(499,arrive)
  assert.equal(B.view(s),null)
  reject(s,ask(),/认识/)
  press(s,intro())
  assert.equal(B.view(s).stage,'ask')
  for(const taste of ['','热面包','constructor','__proto__',3,{},['crust']])reject(s,ask(taste),/请选/)
  reject(s,{...ask(),room:P.home},/刚变了/)
  reject(s,take(499,0),/出炉/)
  const before=structuredClone(s.stores.cafe),cash=s.player.cash
  assert.match(press(s,ask()),/来得及/)
  assert.deepEqual(card(s).batch,{start:495,until:535})
  reject(s,ask('crumb'),/刚变了/)
  reject(s,ask('crust',499,1),/请选/)
  advance(s,500)
  assert.match(press(s,ask('crumb',500,1)),/划掉/)
  assert.equal(card(s).rev,2)
  assert.equal(card(s).told,500)
  assert.equal(card(s).taste,'crumb')
  assert.deepEqual(s.stores.cafe,before)
  assert.equal(s.player.cash,cash)
  advance(s,501)
  reject(s,ask('crust',501,2),/定型/)
  const counter=P.locate(s,B.baker)
  assert.equal(counter.label,B.method.crumb)
  assert.equal(oven.read(counter).taste,'crumb')
  assert.equal(B.view(s).canChoose,false)
  press(s,{type:'depart',site:'boli88'})
  assert.equal(B.view(s).here,false)
  advance(s,535)
  reject(s,{...take(535,2),room:s.player.room},/营业时/)
})

test('出炉前不提前给面包。前后两条时间线只多一张口感卡，库存、收入、材料没有增减',()=>{
  const s=run(499),other=run(499,[...arrive,intro()])
  for(const [t,stage] of [[499,'mix'],[501,'braid'],[505,'proof'],[522,'proof'],[523,'oven'],
    [532,'oven'],[533,'plate'],[534,'plate'],[535,'ready'],[559,'ready'],[560,'ready'],[795,'drawing'],[799,'signed']]){
    for(const q of [s,other])advance(q,t)
    assert.deepEqual(s.stores.cafe,other.stores.cafe)
    assert.deepEqual(s.floor.supply.bins[B.shop],other.floor.supply.bins[B.shop])
    assert.equal(s.floor.fund,other.floor.fund)
    assert.equal(s.player.cash,other.player.cash)
    assert.equal(B.view(s).stage,stage)
    assert.equal(B.onShelf(s),t>=535&&t<560)
    assert.equal(offer(s).taste,t>=535&&t<560?'crust':undefined)
    assert.equal(offer(other).taste,undefined)
    assert.equal(s.stores.cafe.received,s.stores.cafe.stock+s.stores.cafe.sold)
    if(t<535){
      assert.equal(oven.read(P.locate(s,B.baker)).step,stage)
      assert.equal(card(s).number,undefined)
    }
    if(t===535){
      assert.equal(offer(s).item,B.special)
      assert.equal(s.stores.cafe.received,5)
      assert.equal(E.quote(offer(s)),order().expected)
    }
    if(t===560){
      assert.equal(s.floor.plans.npc13.taste,'crust')
      assert.equal(s.floor.orders.find(o=>o.site===B.shop).taste,'crust')
      assert.deepEqual(card(s).sale,{buyer:'npc13',at:560})
    }
  }
  assert.deepEqual(card(s).ink,{at:799,model:'recipe'})
  assert.equal(other.player.breadCard,undefined)
})

test('堂食先核对这一份的口感，付一次钱，服务员、餐盘、手里的面包使用同一份票据',()=>{
  const s=run(535),cash=s.player.cash,store=s.stores.cafe
  const till=store.sales,stock=store.stock
  reject(s,order(535,1,'crumb'),/变化/)
  reject(s,{...order(),expected:B.special+'/7'},/变化/)
  assert.equal(s.player.cash,cash)
  assert.equal(store.stock,stock)
  assert.equal(card(s).sale,undefined)
  assert.match(press(s,order()),/08:57/)
  assert.equal(s.player.cash,cash-7)
  assert.equal(store.stock,stock-1)
  assert.equal(store.sales,till+7)
  assert.equal(offer(s).taste,undefined)
  assert.deepEqual(card(s).sale,{buyer:'player',at:535})
  assert.equal(B.view(s).canTake,false)
  reject(s,take(535),/营业时/)
  advance(s,536)
  assert.equal(E.daily.status(s,E.city.staff[3]).taste,'crust')
  for(const [t,n] of [[537,3],[543,2],[548,1],[552,0]]){
    advance(s,t)
    const p=P.locate(s)
    assert.equal(p.dish,B.special)
    assert.equal(p.taste,'crust')
    assert.equal(p.portions,n)
    const ticket=food.ticket(p.dish,p.portions,p.taste)
    assert.equal(ticket.index,22)
    assert.equal(ticket.taste,'crust')
    assert.match(food.plate(ticket),/data-bread-first="crust"/)
  }
  advance(s,553)
  assert.ok(B.view(s).canTake)
  assert.equal(card(s).sale.at,535)
  assert.equal(s.player.cash,cash-7)
  assert.equal(s.floor.orders.find(o=>o.site===B.shop)?.taste,'crust')
  assert.equal(F.leftovers(s.floor.orders,B.shop,s.now)[1].taste,'crust')
  advance(s,555)
  assert.equal(F.leftovers(s.floor.orders,B.shop,s.now)[1],undefined)
  assert.equal(E.daily.menu(s,B.shop)[1].taken,false)
  const returning=E.daily.status(s,E.city.staff[3])
  assert.equal(returning.task,'clear')
  assert.equal(returning.taste,'crust')
  assert.equal(returning.portions,0)
  advance(s,556)
  assert.equal(F.active(s.floor.orders,s.now).find(o=>o.taste),undefined)
  assert.equal(E.daily.status(s,E.city.staff[3]).taste,undefined)
  advance(s,560)
  assert.equal(s.floor.orders.find(o=>o.taste),undefined)
})

test('外带后不会再卖同一份，也不能沿用刚刚那张报价再买一次',()=>{
  const s=run(535)
  const c={...order(),type:'purchase'}
  press(s,c)
  assert.equal(s.player.items.at(-1).taste,'crust')
  assert.equal(s.player.items.at(-1).item,B.special)
  const old=s.player.cash
  reject(s,c,/变化/)
  assert.equal(s.player.cash,old)
  assert.equal(s.stores.cafe.sold,1)
  advance(s,810)
  assert.equal(card(s).sale.buyer,'player')
  assert.equal(card(s).ink.model,'recipe')
})

test('编好才说会等到下一盘。柜台上还有实物就照着画，千问午后能买到带软心的那份',()=>{
  const s=run(536,later)
  assert.equal(B.view(s).stage,'next')
  assert.equal(offer(s).item,B.special)
  assert.equal(offer(s).taste,undefined)
  assert.equal(card(s).batch,undefined)
  advance(s,1935)
  assert.deepEqual(card(s).batch,{start:1935,until:1975})
  advance(s,1975)
  assert.equal(offer(s).taste,'crumb')
  assert.equal(card(s).number,8)
  advance(s,2235)
  assert.deepEqual(card(s).drawing,{start:2235,end:2239,model:'loaf'})
  assert.equal(B.view(s).canTake,false)
  for(let minute=0;minute<4;minute++){
    advance(s,2235+minute)
    const at=P.locate(s,'kimi')
    assert.deepEqual(A.read(at),{type:'crumbNote',model:'loaf',minute,taste:'crumb'})
    reject(s,take(s.now),/笔尖/)
  }
  advance(s,2239)
  assert.deepEqual(card(s).ink,{at:2239,model:'loaf'})
  assert.equal(card(s).drawing,undefined)
  assert.equal(card(s).sale,undefined)
  assert.equal(B.onShelf(s),true)
  assert.match(P.locate(s,'kimi').label,/柜台上的辫子面包/)
  advance(s,2284)
  assert.deepEqual(card(s).sale,{buyer:'qwen',at:2281})
  assert.equal(P.locate(s,'qwen').taste,'crumb')
  assert.equal(P.locate(s,'qwen').dish,B.special)
  assert.equal(B.onShelf(s),false)
  assert.equal(card(s).ink.model,'loaf')
})

test('离开或缺席不会偷签。两人轮休错开时顺延，碰头后只在第四分钟落款',()=>{
  const t=5*1440+499
  const s=run(t,[...arrive,intro(t),ask('crumb',t)])
  assert.ok(E.week.isOff(s,'kimi',5))
  advance(s,6*1440+794)
  assert.equal(B.view(s).stage,'ready')
  assert.equal(card(s).sale.buyer,'npc4')
  assert.equal(card(s).ink,undefined)
  const d=6*1440+795
  advance(s,d)
  assert.deepEqual(card(s).drawing,{start:d,end:d+4,model:'recipe'})
  advance(s,d+3)
  const restored=E.load(E.save(s,false,E.real.wall(s))).state
  for(const q of [s,restored]){
    advance(q,d+4)
    assert.deepEqual(card(q).ink,{at:d+4,model:'recipe'})
    advance(q,d+1444)
    assert.equal(card(q).ink.at,d+4)
    assert.equal(card(q).drawing,undefined)
  }
})

test('能只收棠梨的字。取走后不能补签、重复领、改口或让另一位助理声称自己画过',()=>{
  const s=run(541)
  reject(s,take(541,0),/刚变了/)
  reject(s,{...take(541),taste:'crumb'},/没有这项/)
  assert.match(press(s,take(541)),/手账/)
  assert.equal(B.view(s).stage,'kept')
  reject(s,take(541,2),/已经收/)
  reject(s,ask('crumb',541,2),/定型/)
  advance(s,805)
  assert.equal(B.reply(s,'kimi','口感卡'),'')
  assert.equal(E.context(s,'kimi').breadCard,undefined)
  assert.equal(card(s).ink,undefined)
  assert.equal(card(s).drawing,undefined)
  assert.equal(card(s).taken,541)
  assert.equal(card(s).sale.buyer,'npc13')
  const late=run(1439)
  assert.equal(B.view(late).canTake,false)
  reject(late,take(1439),/营业时/)
})

test('口感写入公开玩法记录，未参与的助手不读卡。私聊导出开关不影响制作与取卡',()=>{
  const s=run(497,arrive)
  advance(s,499);press(s,intro());press(s,ask())
  assert.match(E.context(s,'tangli').breadCard.first,/脆边/)
  assert.match(B.reply(s,'tangli','第一口'),/08:55/)
  const text='我悄悄塞了一张便签。'
  press(s,{type:'chat',id:'tangli',text})
  advance(s,798)
  assert.equal(E.context(s,'kimi').breadCard,undefined)
  assert.equal(B.reply(s,'kimi','面包'),'')
  advance(s,799)
  assert.equal(E.context(s,'kimi').breadCard.model,'棠梨留下的配方')
  assert.equal(B.memory(s,'gpt'),null)
  assert.equal(B.reply(s,'gemini','面包'),'')
  assert.match(B.reply(s,'kimi','口感卡'),/配方/)
  assert.match(B.reply(s,'tangli','口感卡'),/小月/)
  press(s,take(799))
  for(const personal of [true,false]){
    const raw=E.save(s,personal,E.real.wall(s)),data=JSON.parse(raw)
    assert.equal(raw.includes(text),personal)
    assert.equal(data.version,20)
    assert.equal(data.commands.filter(c=>c.type==='bread').length,2)
    assert.equal(data.breadCard,undefined)
    assert.deepEqual(card(E.load(raw).state),card(s))
    assert.throws(()=>E.load(JSON.stringify({...data,version:19})))
    const q=data.commands.find(c=>c.type==='bread')
    q.taste='unknown'
    assert.throws(()=>E.load(JSON.stringify(data)))
  }
})

test('地图、特写、餐盘只接受约定的纸面与口感，不把陌生字段插到画面里',()=>{
  const s=run(795)
  const k=P.locate(s,'kimi')
  for(const item of [{taste:'bad'},{minuteOnCard:-1},{minuteOnCard:4},{model:'" path'},{spot:'bench'},{site:'other'}])
    assert.equal(A.read({...k,...item}),null)
  const b=P.locate(run(500),B.baker)
  assert.equal(oven.read({...b,bake:{...b.bake,taste:'bad'}}).taste,undefined)
  assert.equal(food.ticket(B.special,2,'bad').taste,undefined)
  assert.equal(food.ticket('热三明治',2,'crust').taste,undefined)
})

test('上桌才开始掰面包，切走镜头、保存重开和换桌查看都不重复出餐',()=>{
  const commands=[...start,order()]
  const s=run(535,commands)
  let last,shape
  for(let now=535;now<=552;now++){
    advance(s,now)
    const p=P.locate(s)
    const m=food.ticket(p.dish,p.portions,p.taste,p.breadTime)
    if(now<537||now===552){
      assert.equal(p.breadTime,undefined)
      assert.equal(m.tear,undefined)
      continue
    }
    assert.deepEqual(p.breadTime,{step:now-537,count:15})
    const q=P.locate(run(now,commands))
    assert.deepEqual(q.breadTime,p.breadTime)
    assert.deepEqual(food.ticket(q.dish,q.portions,q.taste,q.breadTime).tear,m.tear)
    assert.match(food.plate(m),new RegExp('data-tear="'+(now-537)+'"'))
    if(last)assert.equal(m.tear.before,last)
    const paths=m.tear.before.split('Z').slice(0,-1)
    assert.equal(paths.length,552-now)
    if(!shape)shape=paths
    assert.equal(paths[0],shape[now-537])
    last=m.tear.after
  }
  assert.equal(last,'')
  assert.equal(s.player.cash,53)
  assert.equal(s.floor.orders.filter(o=>o.taste).length,1)
})

test('先揪软心或从脆边掰起会沿不同路径吃完同一块，不漏角也不生成第二份',()=>{
  const table=require('../World/bread-table')
  for(let count=6;count<=36;count++)for(const taste of ['crust','crumb']){
    const first=table.plan({step:0,count},taste)
    assert.equal(first.edge,taste==='crust')
    assert.ok(taste==='crust'?first.target[0]<36:Math.abs(first.target[0]-46.4)<4)
    const cuts=first.before.split('Z').slice(0,-1)
    assert.equal(cuts.length,count)
    assert.equal(new Set(cuts).size,count)
    for(let step=0;step<count;step++){
      const p=table.plan({step,count},taste)
      assert.equal(p.before,cuts.slice(step).join('Z')+'Z')
      assert.equal(p.before.slice(cuts[step].length+1),p.after)
      assert.ok(p.target.every(Number.isFinite))
    }
  }
  for(const t of [false,{},'"><image',[],{count:500,step:0},{count:24,step:24},{count:18,step:-1},
    {count:20,step:1.8},{count:12,step:'0'},{count:5,step:2}]){
    assert.equal(table.plan(t,'crust'),null)
    assert.equal(food.ticket(B.special,2,'crust',t).tear,undefined)
  }
  assert.equal(food.ticket('牛角包',3,'crumb',{step:0,count:15}).tear,undefined)
})

test('提前离席只留下实际的盘沿缺口，清桌时不把整盘食物变回来',()=>{
  const s=run(542,[...start,order()])
  const p=P.locate(s),orders=s.floor.orders
  const o=orders.find(o=>o.taste)
  const before=food.ticket(p.dish,p.portions,p.taste,p.breadTime)
  F.vacate(orders,[],o,s.now)
  const plate=F.leftovers(orders,B.shop,s.now)[o.seat]
  assert.deepEqual(plate.breadTime,{...p.breadTime,still:true})
  assert.ok(o.clean>=s.now)
  for(const part of [plate,F.service(orders,B.shop,o.clean+2)]){
    const m=food.ticket(part.dish,part.portions,part.taste,part.breadTime)
    assert.equal(m.tear.before,before.tear.before)
    assert.ok(m.tear.still)
    assert.doesNotMatch(food.plate(m),/class="breadIntact"|class="breadLeft"/)
  }
  assert.equal(F.leftovers(orders,B.shop,o.clean+2)[o.seat],undefined)
})
