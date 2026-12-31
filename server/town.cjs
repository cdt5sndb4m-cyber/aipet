// 服务器独立运行的合作社。内部用东八区绝对分钟，协议边界统一转 UTC 毫秒。
'use strict'
const C=require('../World/city.js')
const F=require('../World/fixtures.js')
const D=require('../World/district.js')
const G=require('../World/groceries.js')
const X=require('../World/supply.js')
const faces=require('../World/faces.js')
const {staffLook}=faces
const T=require('../World/tailor.js')
const {result,hands}=require('../World/social.js')
const day=1440
const minute=ms=>Math.floor(ms/60000)+480
const wall=t=>(t-480)*60000
const staff=C.staff
const roster=Object.fromEntries(staff.map(n=>[n.id,n]))
const goods={boli66:{item:'饭团',price:3},boli92:{item:'牛角包',price:4},tushu20:{item:'盖饭',price:3}}
for(const b of Object.values(C.sites))if(b.goods)goods[b.id]=b.goods
const food=F.food
const onMenu=(site,dish)=>typeof dish==='string'&&food.includes(site)&&[goods[site].item,X.substitute(site),F.packedLunch].includes(dish)
const pastimes=[
  ['zhonglou1','听钟声'],['chaoxi15','看潮汐'],['tushu26','慢跑'],['chaoxi21','看渡轮']
]
const venues=Object.keys(goods)
const step=(from,to)=>C.duration(C.route(from,to),false)
const title=id=>C.sites[id].title
const index=p=>Number(p.id.slice(3))
const hobby=p=>pastimes[index(p)%pastimes.length]
const keyOf=(a,b)=>[a.id,b.id].sort().join('/')
const clerk=(s,id)=>s.people.find(p=>p.mode==='work'&&p.site===id&&p.end>s.minute)
const quote=(s,id)=>X.quote(s.supply,id,goods[id],s.stores[id].stock,true,s.stores[id].job?.units||0)
const price=(s,id)=>quote(s,id).price
const total=s=>s.fund+s.credit+s.supply.cash.reduce((a,b)=>a+b,0)+s.people.reduce((v,p)=>v+p.cash,0)
const stats=()=>({made:0,sold:0,sales:0,wages:0,dues:0,met:0,loads:0,sourcing:0,rent:0})
function note(s,site,kind,text){
  s.news.push({at:wall(s.minute),site,kind,text})
  if(s.news.length>64)s.news.shift()
}
function fresh(now){
  const base=Math.floor(minute(now)/day)*day
  const s={version:6,groceries:G.fresh(base),minute:base,opened:base,supply:{...X.fresh(base),opening:2*food.length},fund:480,credit:0,people:[],stores:{},orders:[],bonds:{},news:[],today:stats()}
  for(const id of venues)s.stores[id]={stock:2,sold:0}
  for(const n of staff){
    const p={id:n.id,site:n.home,cash:10,shifts:0,meals:0,last:null}
    s.people.push(p)
    if(n.start===0)beginShift(s,p)
    else home(s,p)
  }
  wardrobe(s)
  return s
}
function wardrobe(s){
  s.version=7
  G.enableClothes(s.groceries)
  s.clothes={rack:T.rack(3),sold:T.rack(),received:T.rack(3),dressers:{}}
  for(const n of staff)s.clothes.dressers[n.id]=T.wardrobe(s.opened,n.id)
}
function sale(s,g){
  s.clothes.sold[g.id]++
  s.fund+=g.price;s.today.sales+=g.price
  s.today.garments=(s.today.garments||0)+1
}
function shopping(s,p){
  const stock=s.clothes.rack,w=s.clothes.dressers[p.id]
  if(!clerk(s,T.site))return false
  const g=T.choose(w,p.cash,stock,T.skyAt(s.minute),p.seeking?'social':'out',s.minute)
  if(!g)return false
  T.sale(w,g,stock,s.minute)
  p.cash-=g.price;sale(s,g)
  p.last='在织岸花 '+g.price+' 枚买下'+g.item
  note(s,T.site,'sale',roster[p.id].name+p.last+'。')
  return true
}
function home(s,p){
  const n=roster[p.id]
  // 夜班先睡再出门。晚下班的人把聚会留在上班前，留足最远来回步程。
  const outing=n.end>=1320?(n.start>=960?585:525):n.end<=1020?1035:n.end<=1200?1215:1255
  const next=k=>k+(Math.floor((s.minute-k)/day)+1)*day
  const commute=next(n.start-step(n.home,n.site))
  const out=next(outing+index(p)%5)
  p.mode='home'
  p.next=Math.min(commute,out)
  p.plan=p.next===commute?'work':'meal'
}
function go(s,p,to,plan){
  const duration=step(p.site,to)
  if(!duration)throw Error('重复的街区目的地')
  delete p.sat;delete p.seat;delete p.served;delete p.waited
  delete p.dineWith;delete p.partner
  p.trip={from:p.site,to,since:wall(s.minute),until:wall(s.minute+duration)}
  p.site=null
  p.mode='walk'
  p.plan=plan
  p.next=s.minute+duration
}
function available(s,job){
  return job&&!F.windows(s.orders,job.site).some(([a,b])=>job.at<b&&job.end+1>a)
}
function produce(s,p){
  const shop=s.stores[p.site]
  if(p.site===T.site&&!shop.job&&Object.values(s.clothes.rack).some(k=>k<3)){
    const job=F.shift(T.site,p.id,s.minute,0)
    if(job)shop.job=job
  }
  if(!shop.job&&shop.stock<2){
    const job=F.shift(p.site,p.id,s.minute,1)
    if(available(s,job)){
      if(!X.kitchen(p.site)||X.cook(s.supply,p.site,shop.stock,1))shop.job=job
    }
    else if(job){p.next=Math.min(p.end,s.minute+1);return}
  }
  p.next=Math.min(p.end,s.minute+120)
}
function shelve(s,shop){
  const j=shop.job
  if(!j||j.end!==s.minute)return
  if(C.onDuty(j.site,s.minute-1)?.id!==j.worker||shop.stock+j.units>3)throw Error('上架任务与库存不一致')
  if(j.site===T.site&&j.units===0){
    for(const g of T.goods){
      s.clothes.received[g.id]+=3-s.clothes.rack[g.id]
      s.clothes.rack[g.id]=3
    }
    note(s,j.site,'make','秀姐整理衣架，补齐了衣服和鞋子。')
    shop.returned={at:s.minute,id:j.worker}
    delete shop.job
    return
  }
  shop.stock+=j.units
  shop.returned={at:s.minute,id:j.worker}
  if(!j.delivered)s.today.made+=j.units
  note(s,j.site,'make',roster[j.worker].name+'把'+quote(s,j.site).item+'放上货架，现有 '+shop.stock+' 份。')
  delete shop.job
}
function beginShift(s,p){
  const n=roster[p.id]
  p.site=n.site
  p.mode='work'
  p.end=s.minute+n.end-n.start
  produce(s,p)
}
function pay(s,p){
  // 销售回款共用。保留周转金，生意好时多分一枚。
  const wage=Math.min(s.fund,s.fund>=480?6:s.fund>=340?5:s.fund>=200?4:3)
  s.fund-=wage;p.cash+=wage;p.shifts++
  s.today.wages+=wage
  // 按现有结余分摊宿舍和公共厨房开支，低收入者减免。
  const dues=Math.min(5,Math.floor(p.cash/6))
  p.cash-=dues;s.fund+=dues;s.today.dues+=dues
  note(s,p.site,'wage',roster[p.id].name+'交班，领到 '+wage+' 枚工钱'+(dues?'，分摊食宿 '+dues+' 枚':'')+'。')
  go(s,p,roster[p.id].home,'home')
}
function sell(s,site,cost){
  const shop=s.stores[site]
  shop.stock--;shop.sold++
  s.fund+=cost
  s.today.sold++;s.today.sales+=cost
}
function chooseShop(s,p,meal){
  const i=index(p),date=Math.floor(s.minute/day)
  const candidates=(meal?food:venues.filter(v=>!food.includes(v))).filter(id=>{
    const n=C.onDuty(id,s.minute+step(p.site,id))
    return n&&n.id!==p.id&&s.stores[id].stock>0&&price(s,id)<=p.cash
  })
  // 有余钱时轮换口味，手头紧时先看价格。最后一份可能在路上被别人买走。
  const score=id=>{
    const k=venues.indexOf(id)+1
    const taste=(k*(i*7+date*3+1)+date*5+i*13)%29
    return taste+step(p.site,id)*.35+price(s,id)*(p.cash<6?5:.6)
  }
  return candidates.sort((a,b)=>score(a)-score(b))[0]
}
function purchase(s,p,meal){
  const id=p.site,{price:cost,item}=quote(s,id),shop=s.stores[id],name=roster[p.id].name
  if(!clerk(s,id)||!shop.stock||p.cash<cost){
    p.last=(!shop.stock?'到店时已经售罄':!clerk(s,id)?'赶到时刚好打烊':'钱没带够')+(meal?'，改吃带来的便当':'，改天再来')
    note(s,id,'miss',name+p.last+'。')
    return
  }
  sell(s,id,cost)
  p.cash-=cost
  if(meal)p.meals++
  p.last='花 '+cost+' 枚买了'+item
  note(s,id,'sale',name+p.last+(shop.stock?'。':'，正好是最后一份。'))
  return true
}
function outing(s,p){
  // 老朋友已经在路上或还没吃完才追过去。路程、余座、手头零钱和最晚返家时间都要算。
  const n=roster[p.id]
  const nextShift=s.minute+(n.start-s.minute%day+day)%day
  const friend=friends(s,p).find(b=>{
    const site=b.mode==='meal'?b.site:b.mode==='walk'&&b.plan==='meal'?b.trip.to:null
    if(!site||!food.includes(site)||b.dineWith||!s.stores[site].stock||p.cash<price(s,site))return false
    const eta=s.minute+step(p.site,site)
    const depart=b.mode==='meal'?b.next:b.next+24
    const seat=F.seat(occupants(s),site,b.id)
    return seat>=0&&(b.seat==null||seat===F.opposite(b.seat))&&depart-eta>=18&&
      C.onDuty(site,eta)&&eta+24+12+52+12+step(n.home,n.site)<nextShift
  })
  const site=friend?(friend.site||friend.trip.to):chooseShop(s,p,true)
  if(site)go(s,p,site,'meal')
  else{
    p.last='在家吃了便当'
    p.mode='meal';p.next=s.minute+24;p.sat=s.minute;p.seat=0
  }
  if(friend)p.dineWith=friend.id
}
function friends(s,p){
  return s.people.filter(b=>b!==p&&s.bonds[keyOf(p,b)]?.count>=2)
    .sort((a,b)=>strength(b)-strength(a))
  function strength(b){
    const bond=s.bonds[keyOf(p,b)]
    return bond.count+(bond.dinners||0)
  }
}
function leisure(s,p){
  const date=Math.floor(s.minute/day)
  // 朋友已经动身就去找对方，否则有时去逛店，有时按兴趣选地方。
  const friend=friends(s,p).find(b=>(b.mode==='walk'&&b.plan==='relax')||
    (b.mode==='relax'&&b.next-s.minute>=25))
  const dest=p.cash<10&&friend&&(friend.trip?.to||friend.site)
  const at=s.minute+step(p.site,T.site)
  if(!dest&&C.onDuty(T.site,at)&&T.choose(s.clothes.dressers[p.id],p.cash,s.clothes.rack,T.skyAt(at),'out',at)){
    p.seeking=null
    return go(s,p,T.site,'relax')
  }
  const shop=!dest&&p.cash>=5&&(p.cash>=10||(index(p)+date)%3===0)&&chooseShop(s,p,false)
  const square=(index(p)+date)%5===0?pastimes[date%pastimes.length][0]:hobby(p)[0]
  p.seeking=dest?friend.id:null
  go(s,p,dest||shop||square,'relax')
}
function meet(s,p){
  if(p.paired)return
  const candidates=s.people.filter(b=>b!==p&&b.site===p.site&&b.mode==='relax'&&!b.paired&&b.next>s.minute&&s.minute-b.arrived>=10)
  const b=candidates.find(q=>q.id===p.seeking||q.seeking===p.id)||candidates[0]
  if(!b)return
  const key=keyOf(p,b),old=s.bonds[key]
  const count=(old?.count||0)+1
  const aHand=(index(p)+count+Math.floor(s.minute/day))%3
  const bHand=!old||count%3===0?(index(b)+Math.floor(s.minute/87))%3:(old.hand+2)%3
  const won=result(aHand,bHand)
  const text=roster[p.id].name+'和'+roster[b.id].name+
    (count===1?'初次聊起'+(pastimes.find(([id])=>id===p.site)?.[1]||goods[p.site].item):
      count===2?'再次碰面，成了朋友':'第 '+count+' 次见面，猜拳出了'+hands[aHand]+'和'+hands[bHand]+
      (won===0?'，打平了':'，'+roster[won===1?p.id:b.id].name+'赢了'))
  s.bonds[key]={...old,count,site:p.site,at:wall(s.minute),hand:aHand}
  p.paired=b.paired=true
  p.partner=b.id;b.partner=p.id
  p.memory=b.memory=text
  s.today.met++
  note(s,p.site,'meet',text+'。')
}
function occupants(s){
  return [...F.blocked(s.orders,s.minute),...s.people]
}
function jobs(s,site){
  const b=s.stores[site]
  return b.job?[b.job]:b.returned?.at===s.minute?[{at:s.minute,end:s.minute}]:[]
}
function takeSeat(s,p){
  const target=s.people.find(q=>q.id===p.dineWith||q.dineWith===p.id&&q.site===p.site)
  const seat=F.seat(occupants(s),p.site,target?.id)
  if(seat<0){
    if((p.waited||0)>=6){
      p.last='等不到空位，回家吃便当'
      go(s,p,roster[p.id].home,'packed')
    }else{
      p.mode='queue';p.waited=(p.waited||0)+2;p.next=s.minute+2
    }
    return
  }
  p.mode='meal';p.seat=seat;p.sat=s.minute;p.next=s.minute+24
  const dish=quote(s,p.site).item,hot=purchase(s,p,true)
  const o=F.order(s.orders,jobs(s,p.site),p.site,seat,s.minute,p.next,hot,hot?dish:F.packedLunch)
  if(o){
    s.orders.push(o)
    if(o.send!=null)p.served=o.send+1
  }
  if(target?.mode==='meal'&&F.sameTable(p,target)&&target.next>s.minute+16&&s.bonds[keyOf(p,target)]?.count>=2){
    p.partner=target.id;target.partner=p.id
  }
}
function leaveTable(s,p){
  const friend=s.people.find(q=>q.id===p.partner&&q.partner===p.id&&q.mode==='meal'&&F.sameTable(p,q))
  if(friend&&s.minute-Math.max(p.sat,friend.sat)>=16){
    const bond=s.bonds[keyOf(p,friend)]
    bond.dinners=(bond.dinners||0)+1
    const text=roster[p.id].name+'和'+roster[friend.id].name+'在'+title(p.site)+'第 '+bond.dinners+' 次同桌吃饭'
    p.memory=friend.memory=text
    note(s,p.site,'table',text+'。')
    delete friend.partner
  }
  leisure(s,p)
}
function arrive(s,p){
  p.site=p.trip.to
  delete p.trip
  if(p.plan==='home')home(s,p)
  else if(p.plan==='work')beginShift(s,p)
  else if(p.plan==='meal')takeSeat(s,p)
  else if(p.plan==='packed'){
    p.mode='meal';p.next=s.minute+24;p.seat=0;p.sat=s.minute
  }else{
    p.mode='relax';p.arrived=s.minute;p.paired=false;p.partner=null
    p.next=s.minute+12
    if(p.site===T.site&&shopping(s,p))return
    if(goods[p.site])purchase(s,p,false)
  }
}
function act(s,p){
  if(p.mode==='work')return p.end===s.minute?pay(s,p):produce(s,p)
  if(p.mode==='walk')return arrive(s,p)
  if(p.mode==='home')return p.plan==='work'?go(s,p,roster[p.id].site,'work'):outing(s,p)
  if(p.mode==='queue')return takeSeat(s,p)
  if(p.mode==='meal')return leaveTable(s,p)
  if(s.minute-p.arrived<52){
    meet(s,p)
    // 试鞋、试裤和整理上衣花的时间不同。两个一起进店的街坊也可能先后离开。
    const purchase=s.clothes.dressers[p.id].receipts.at(-1)
    p.next=p.arrived+52+(purchase?.at===p.arrived?[5,3,1][T.find(purchase.id).part]:0)
  }else{
    p.seeking=null
    go(s,p,roster[p.id].home,'home')
  }
}
function provision(s){
  const x=s.supply,paid=x.paid,returned=x.returned,before=s.today.sales
  X.tick(x,s,s.minute,{
    level:id=>s.stores[id].stock+(s.stores[id].job?.units||0),
    receive:id=>{
      const worker=clerk(s,id)
      if(worker&&!s.stores[id].job&&s.stores[id].stock<2)produce(s,worker)
    },
    shop:(i,cash)=>{
      const id=food.filter(id=>clerk(s,id)&&s.stores[id].stock&&price(s,id)<=cash)
        .sort((a,b)=>s.stores[b].stock-s.stores[a].stock)[0]
      if(!id)return
      const offer=quote(s,id)
      sell(s,id,offer.price)
      return offer
    }
  })
  s.today.sourcing+=x.paid-paid
  s.today.rent+=x.returned-returned-(s.today.sales-before)
}
// 按日程跳到下一件确实已发生的事。换班先于同一分钟的顾客结账。
function advance(s,now){
  const target=minute(now)
  if(target<s.minute)throw Error('主机时间早于世界记录，请核对主机时钟')
  let dirty=false
  while(s.minute<target){
    const midnight=(Math.floor(s.minute/day)+1)*day
    const at=Math.min(midnight,X.next(s.supply),...s.people.map(p=>p.next),...Object.values(s.stores).map(b=>b.job?.end??Infinity))
    if(at<=s.minute)throw Error('居民日程异常')
    s.minute=Math.min(at,target)
    const kept=F.active(s.orders,s.minute)
    if(kept.length!==s.orders.length){dirty=true;s.orders=kept}
    if(s.minute<at)break
    dirty=true
    if(at===midnight)s.today=stats()
    for(const shop of Object.values(s.stores))shelve(s,shop)
    if(X.next(s.supply)===at)provision(s)
    const due=s.people.filter(p=>p.next===at)
    const priority=p=>p.mode==='work'?0:p.mode==='walk'&&p.plan==='work'?1:p.mode==='meal'?2:p.mode==='queue'?3:4
    for(const p of due.sort((a,b)=>priority(a)-priority(b)||(b.waited||0)-(a.waited||0)))act(s,p)
  }
  return G.advance(s.groceries,target)||dirty
}
function person(s,p,fashion){
  const i=index(p),n=roster[p.id],t=s.minute%day
  const asleep=(n.end+40)%day
  const sleeping=i===0?t>=545&&t<980:n.end>=1320?
    (asleep<500?t>=asleep&&t<500:t>=asleep||t<500):t>=1360||t<Math.min(n.start-40,405)
  // paired 表示这次出门已经结识过人，不能用它判断对方此刻是否还在场。
  const other=p.site&&s.people.find(b=>b.id===p.partner&&b.partner===p.id&&b!==p&&b.mode===p.mode&&b.site===p.site)
  const partner=p.mode==='relax'&&other
  const counter=p.mode==='work'&&s.stores[p.site]
  const returning=counter&&counter.returned?.at===s.minute&&counter.returned.id===p.id&&!counter.job
  const used=counter?F.service(s.orders,p.site,s.minute)||(returning?F.returning:F.work(counter.job,s.minute,counter.job&&quote(s,p.site).item)):
    p.mode==='queue'?{task:'wait',label:'在等空位'}:
    p.mode==='meal'&&p.seat!=null?F.dining(p,s.minute,other,s.orders):{}
  const label=p.mode==='home'?(sleeping?'睡觉':'在家休息'):p.mode==='work'?'当班':
    p.mode==='meal'?'吃饭':p.mode==='walk'?({work:'上班途中',home:'回家途中',packed:'回家吃便当',meal:'去吃饭',relax:p.seeking?'去找朋友':'出门逛逛'})[p.plan]:
    partner?'和街坊聊天':pastimes.find(([id])=>id===p.site)?.[1]||'逛店'
  let look=staffLook(i)
  if(fashion){
    const sky=T.skyAt(s.minute),what=p.mode==='home'?'home':p.mode==='work'||p.mode==='walk'&&p.plan==='work'&&sky!=='雨'?'work':
      partner||p.mode==='meal'||p.mode==='queue'||p.mode==='walk'&&p.plan==='meal'?'social':'out'
    const w=s.clothes.dressers[p.id]
    look={...T.fit(look,T.wear(w,sky,what).suit,faces,p.mode==='work'),style:T.styles[w.style]}
  }
  return {id:p.id,name:n.name,site:p.site,trip:p.trip&&{...p.trip},mode:p.mode,label,...used,...(partner?{partner:partner.id}:{}),
    ...look,
    interest:hobby(p)[1],friends:friends(s,p).map(b=>b.id),memory:p.memory,last:p.last,shifts:p.shifts}
}
// 只发布来宾当前街区的班次、车辆和车内常驻乘客。私人门牌及家庭账本不在这张表里。
function transitBoard(s,zone,members,time){
  const bus=G.transit,t=D.minutes(time)
  const data={...bus.snapshot(s.groceries),capacity:bus.capacity}
  if(zone===undefined)return data
  data.zone=zone
  data.arrivals=bus.upcoming(zone,t).map(({stop,end,run,depart,line})=>({
    line:line.id,station:stop.title,direction:end.title,run:run?.id||null,depart
  }))
  const people=bus.movement(t,false,data,null,members)
  data.queue=people.filter(a=>a.point.mode==='wait'&&C.area(a.point)===zone).map(({point:q,who,trip})=>({
    id:who.id,stop:q.on,direction:q.direction,position:q.position,waiting:q.total,missed:q.full,
    run:trip.legs[q.leg]?.run||null
  })).sort((a,b)=>a.stop.localeCompare(b.stop)||a.direction-b.direction||a.position-b.position)
  data.vehicles=bus.buses(t,zone).map(p=>{
    const aboard=people.filter(a=>a.point.run===p.run.id).sort((a,b)=>a.point.seat-b.point.seat)
    const boarding=people.filter(a=>a.point.boarding===p.run.id).length
    return {run:p.run.id,vehicle:p.run.vehicle,x:p.x,y:p.y,open:p.open,next:p.target.title,boarding,
      passengers:aboard.map(a=>a.who.id),seats:aboard.map(a=>a.point.seat),free:bus.capacity-aboard.length-boarding}
  })
  return data
}
function snapshot(s,m,members=[],time=wall(s.minute)){
  const shops=venues.map(site=>{
    const worker=clerk(s,site)
    const tables=food.includes(site)?tableState(s,site):undefined
    const leftovers=tables?.includes('dirty')?F.leftovers(s.orders,site,s.minute):null
    return {site,tables,...quote(s,site),stock:s.stores[site].stock,
      ...(leftovers&&Object.keys(leftovers).length?{leftovers}:{}),
      ...(site===T.site&&m.fashion?{rack:{...s.clothes.rack}}:{}),
      ready:s.stores[site].job?wall(s.stores[site].job.end):null,
      clerk:worker?.id||null,until:worker?wall(worker.end):null,sold:s.stores[site].sold}
  })
  const zone=m.trip?C.area(D.point(m,time)):C.sites[m.site]?.zone
  const baskets=s.groceries.rows.map(r=>r&&G.flags(r,s.minute))
  return {...(m.fashion?{sky:T.skyAt(s.minute)}:{}),baskets,transit:{...transitBoard(s,zone,members,time),...(m.fashion?{outfits:G.styles(s.groceries,T.skyAt(s.minute))}:{})},bazaar:G.report(s.groceries,zone),since:wall(s.opened),supply:X.report(s.supply,s.minute,wall),fund:s.fund,today:{...s.today},shops,people:s.people.map(p=>person(s,p,m.fashion)),
    friendships:Object.values(s.bonds).filter(b=>b.count>=2).length,news:s.news.slice(-24),
    purse:{cash:m.cash,cargo:m.cargo,goods:m.goods.slice(),...(m.fashion?{clothes:[...(m.clothes||[])]}:{})}}
}
function refuse(message){throw Object.assign(Error(message),{status:409})}
function checkQuote(s,site,expected){
  const {item,price}=quote(s,site)
  if(expected!==undefined&&expected!==item+'/'+price)refuse('菜单或价格刚有变化，请重新选择')
}
function trade(s,m,action,expected){
  const site=m.site
  if(action==='buy'&&G.market(site)){
    let cost
    try{cost=G.buy(s.groceries,site,m.cash,expected)}catch(e){refuse(e.message)}
    s.credit-=cost;m.cash-=cost;s.fund+=cost
    m.goods.push(G.item)
    if(m.goods.length>4)m.goods.shift()
    note(s,site,'sale','来宾花 '+cost+' 枚买了时蔬篮。')
    return '花 '+cost+' 枚买了时蔬篮。'
  }
  if(action==='load'){
    if(site!=='xingang70'||m.cargo)refuse('先到建材仓库，每趟只能领一箱周转物资')
    X.load(s.supply,1)
    m.cargo=true
    return '从仓库领了一箱周转物资。'
  }
  const shop=s.stores[site]
  if(!shop||!clerk(s,site))refuse('请到有店员当班的商店门口')
  if(action==='deliver'){
    if(!m.cargo||shop.stock>=3)refuse('需要带货到缺货的店铺')
    if(s.fund<125||m.cash>10)refuse('合作社需要留足工资，或你的随身额度已满')
    if(shop.job)refuse('店员正在处理上一箱货，请稍后再交')
    const task=F.shift(site,clerk(s,site).id,s.minute,1,!X.kitchen(site))
    if(task&&!available(s,task))refuse('店员需要送餐或收桌，稍后再交')
    if(!task)refuse('这班来不及搬完，请等下一班店员')
    if(!s.supply.held)refuse('请先去仓库领货')
    X.release(s.supply,1,site)
    const mixed=shop.stock&&X.kitchen(site)&&s.supply.bins[site].dish!==0
    if(!X.kitchen(site)||!mixed&&X.cook(s.supply,site,shop.stock,1))shop.job=task
    s.fund-=5;s.credit+=5;m.cash+=5;m.cargo=false
    s.today.loads++
    if(!shop.job){
      note(s,site,'delivery','来宾送来的谷蔬已入后厨，等本批售完再换菜。')
      return '交付谷蔬，领了 5 枚工钱。'
    }
    note(s,site,'delivery','签收来宾送来的物资，正在搬运'+quote(s,site).item+'。')
    return '签收一箱，领了 5 枚工钱，店员处理完这批货后开卖。'
  }
  if(site===T.site&&m.fashion&&action==='buy'){
    const g=T.goods.find(g=>expected===g.item+'/'+g.price)
    if(g){
      if(m.clothes?.includes(g.id))refuse('本次来访已经买过了')
      if(!s.clothes.rack[g.id]||g.price>m.cash)refuse('售罄或联机零钱不足')
      const trial=T.tryOn(m,g,faces)
      s.clothes.rack[g.id]--
      sale(s,g)
      s.credit-=g.price;m.cash-=g.price
      Object.assign(m,trial)
      m.clothes=[...(m.clothes||[]),g.id]
      m.goods.push(g.item)
      if(m.goods.length>4)m.goods.shift()
      note(s,site,'sale','一位来宾买走了'+g.item+'。')
      return '花 '+g.price+' 枚换上了'+g.item+'。'
    }
  }
  checkQuote(s,site,expected)
  const cost=price(s,site)
  if(!shop.stock||cost>m.cash)refuse('售罄或联机零钱不足')
  sell(s,site,cost)
  s.credit-=cost;m.cash-=cost
  m.goods.push(quote(s,site).item)
  if(m.goods.length>4)m.goods.shift()
  note(s,site,'sale','来宾花 '+cost+' 枚买了'+quote(s,site).item+'。')
  return '花 '+cost+' 枚买了'+quote(s,site).item+'。'
}
function tableState(s,site){
  const seats=occupants(s).filter(p=>p.site===site&&p.seat!=null).map(p=>p.seat)
  const dirty=F.dirty(s.orders,site,s.minute)
  return [0,1,2,3].map(i=>dirty.includes(i)?'dirty':seats.includes(i)?'taken':'free')
}
function dine(s,m,seat,packed,expected){
  const site=m.site
  if(!food.includes(site)||!clerk(s,site))refuse('请在餐厅营业时入座')
  if(tableState(s,site)[seat]!=='free')refuse('该座位已有人或尚未收拾好')
  const dish=packed?F.packedLunch:quote(s,site).item
  const o=F.order(s.orders,jobs(s,site),site,seat,s.minute,s.minute+18,!packed,dish)
  if(!o||!packed&&o.send==null)refuse('暂时没有店员能来送餐，稍后再试')
  if(!packed){
    checkQuote(s,site,expected)
    const cost=price(s,site)
    if(!s.stores[site].stock||m.cash<cost)refuse('售罄或联机零钱不足')
    sell(s,site,cost)
    s.credit-=cost;m.cash-=cost
    note(s,site,'sale','来宾花 '+cost+' 枚点了'+dish+'。')
  }
  o.guest=true
  s.orders.push(o)
  m.order=o
  return (packed?'带着便当':'点了'+dish+'，')+'在'+(seat<2?'一':'二')+'桌入座。'
}
function stand(s,o){
  F.vacate(s.orders,jobs(s,o.site),o,s.minute)
  delete o.guest
}
function sitting(s,m,other){
  const o=m.order
  if(!o||o.until<=s.minute)return {}
  const peer=other?.order
  const p={...o,served:o.send===null?o.sat+1:o.send+1}
  return {seat:o.seat,until:wall(o.until),served:wall(p.served),...F.dining(p,s.minute,peer&&{...peer,id:other.id},s.orders)}
}
function greet(s,m,id){
  const p=s.people.find(q=>q.id===id)
  if(!p||p.site!==m.site||!p.site)refuse('这位街坊不在身边')
  const name=roster[id].name
  if(p.mode==='work'){
    const shop=s.stores[p.site]
    return name+'说「'+(!shop.stock?'最后一份都卖光了，正等仓库送货。':
      quote(s,p.site).item+'还剩 '+shop.stock+' 份。'+(shop.stock<3?'你能从新港路带箱物资过来吗？':'刚好够摆满货架。'))+'」'
  }
  return name+'说「'+(p.mode==='meal'?p.last:p.memory||'我喜欢'+hobby(p)[1]+'，你也常来这里吗')+'。」'
}
function returnCargo(s){X.release(s.supply,1)}
module.exports={wardrobe,returnCargo,minute,wall,fresh,advance,snapshot,trade,greet,total,venues,dine,stand,sitting,onMenu}
