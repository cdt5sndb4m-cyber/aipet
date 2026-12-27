// 服务器独立运行的合作社。内部用东八区绝对分钟，协议边界统一转 UTC 毫秒。
'use strict'
const C=require('../World/city.js')
const {defaults}=require('../World/faces.js')
const {result,hands}=require('../World/social.js')
const day=1440
const minute=ms=>Math.floor(ms/60000)+480
const wall=t=>(t-480)*60000
const staff=C.staff
const roster=Object.fromEntries(staff.map(n=>[n.id,n]))
const goods={boli66:{item:'饭团',price:3},boli92:{item:'牛角包',price:4},tushu20:{item:'盖饭',price:3}}
for(const b of Object.values(C.sites))if(b.goods)goods[b.id]=b.goods
const food=['boli66','boli92','tushu20','chaoxi3','zhonglou17','beike26','xingang55']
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
const price=(s,id)=>goods[id].price+(s.stores[id].stock===1?1:0)
const total=s=>s.fund+s.credit+s.people.reduce((v,p)=>v+p.cash,0)
const stats=()=>({made:0,sold:0,sales:0,wages:0,dues:0,met:0,loads:0})
function note(s,site,kind,text){
  s.news.push({at:wall(s.minute),site,kind,text})
  if(s.news.length>64)s.news.shift()
}
function fresh(now){
  const base=Math.floor(minute(now)/day)*day
  const s={version:1,minute:base,opened:base,fund:480,credit:0,people:[],stores:{},bonds:{},news:[],today:stats()}
  for(const id of venues)s.stores[id]={stock:2,sold:0}
  for(const n of staff){
    const p={id:n.id,site:n.home,cash:10,shifts:0,meals:0,last:null}
    s.people.push(p)
    if(n.start===0)beginShift(s,p)
    else home(s,p)
  }
  return s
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
  p.trip={from:p.site,to,since:wall(s.minute),until:wall(s.minute+duration)}
  p.site=null
  p.mode='walk'
  p.plan=plan
  p.next=s.minute+duration
}
function produce(s,p){
  const shop=s.stores[p.site]
  if(shop.stock<2){
    shop.stock++
    s.today.made++
    note(s,p.site,'make',roster[p.id].name+'补了'+goods[p.site].item+'，货架上有 '+shop.stock+' 份。')
  }
  p.next=Math.min(p.end,s.minute+120)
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
  const id=p.site,cost=price(s,id),shop=s.stores[id],name=roster[p.id].name
  if(!clerk(s,id)||!shop.stock||p.cash<cost){
    p.last=(!shop.stock?'到店时已经售罄':!clerk(s,id)?'赶到时刚好打烊':'钱没带够')+(meal?'，改吃带来的便当':'，改天再来')
    note(s,id,'miss',name+p.last+'。')
    return
  }
  sell(s,id,cost)
  p.cash-=cost
  if(meal)p.meals++
  p.last='花 '+cost+' 枚买了'+goods[id].item
  note(s,id,'sale',name+p.last+(shop.stock?'。':'，正好是最后一份。'))
}
function outing(s,p){
  const site=chooseShop(s,p,true)
  if(site)go(s,p,site,'meal')
  else{
    p.last='在家吃了便当'
    p.mode='meal';p.next=s.minute+24
  }
}
function friends(s,p){
  return s.people.filter(b=>b!==p&&s.bonds[keyOf(p,b)]?.count>=2)
    .sort((a,b)=>s.bonds[keyOf(p,b)].count-s.bonds[keyOf(p,a)].count)
}
function leisure(s,p){
  const date=Math.floor(s.minute/day)
  // 朋友已经动身就去找对方，否则有时去逛店，有时按兴趣选地方。
  const friend=friends(s,p).find(b=>(b.mode==='walk'&&b.plan==='relax')||
    (b.mode==='relax'&&b.next-s.minute>=25))
  const dest=p.cash<10&&friend&&(friend.trip?.to||friend.site)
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
  s.bonds[key]={count,site:p.site,at:wall(s.minute),hand:aHand}
  p.paired=b.paired=true
  p.partner=b.id;b.partner=p.id
  p.memory=b.memory=text
  s.today.met++
  note(s,p.site,'meet',text+'。')
}
function arrive(s,p){
  p.site=p.trip.to
  delete p.trip
  if(p.plan==='home')home(s,p)
  else if(p.plan==='work')beginShift(s,p)
  else if(p.plan==='meal'){
    p.mode='meal';p.next=s.minute+24
    purchase(s,p,true)
  }else{
    p.mode='relax';p.arrived=s.minute;p.paired=false;p.partner=null
    p.next=s.minute+12
    if(goods[p.site])purchase(s,p,false)
  }
}
function act(s,p){
  if(p.mode==='work')return p.end===s.minute?pay(s,p):produce(s,p)
  if(p.mode==='walk')return arrive(s,p)
  if(p.mode==='home')return p.plan==='work'?go(s,p,roster[p.id].site,'work'):outing(s,p)
  if(p.mode==='meal')return leisure(s,p)
  if(s.minute-p.arrived<52){
    meet(s,p)
    p.next=p.arrived+52
  }else{
    p.seeking=null
    go(s,p,roster[p.id].home,'home')
  }
}
// 按日程跳到下一件确实已发生的事。换班先于同一分钟的顾客结账。
function advance(s,now){
  const target=minute(now)
  if(target<s.minute)throw Error('主机时间早于世界记录，请核对主机时钟')
  let dirty=false
  while(s.minute<target){
    const midnight=(Math.floor(s.minute/day)+1)*day
    const at=Math.min(midnight,...s.people.map(p=>p.next))
    if(at<=s.minute)throw Error('居民日程异常')
    s.minute=Math.min(at,target)
    if(s.minute<at)break
    dirty=true
    if(at===midnight)s.today=stats()
    const due=s.people.filter(p=>p.next===at)
    const priority=p=>p.mode==='work'?0:p.mode==='walk'&&p.plan==='work'?1:2
    for(const p of due.sort((a,b)=>priority(a)-priority(b)))act(s,p)
  }
  return dirty
}
function person(s,p){
  const i=index(p),n=roster[p.id],t=s.minute%day
  const asleep=(n.end+40)%day
  const sleeping=i===0?t>=545&&t<980:n.end>=1320?
    (asleep<500?t>=asleep&&t<500:t>=asleep||t<500):t>=1360||t<Math.min(n.start-40,405)
  // paired 表示这次出门已经结识过人，不能用它判断对方此刻是否还在场。
  const partner=p.mode==='relax'&&p.site&&s.people.find(b=>b.id===p.partner&&b.partner===p.id&&
    b!==p&&b.mode==='relax'&&b.site===p.site)
  const label=p.mode==='home'?(sleeping?'睡觉':'在家休息'):p.mode==='work'?'当班':
    p.mode==='meal'?'吃饭':p.mode==='walk'?({work:'上班途中',home:'回家途中',meal:'去吃饭',relax:p.seeking?'去找朋友':'出门逛逛'})[p.plan]:
    partner?'和街坊聊天':pastimes.find(([id])=>id===p.site)?.[1]||'逛店'
  return {id:p.id,name:n.name,site:p.site,trip:p.trip&&{...p.trip},mode:p.mode,label,...(partner?{partner:partner.id}:{}),
    coat:i%4,look:{...defaults,shape:i%3,hair:(i+1)%4,skin:i%4,color:(i*5)%6,extra:i%4,eye:(i+1)%3},
    interest:hobby(p)[1],friends:friends(s,p).map(b=>b.id),memory:p.memory,last:p.last,shifts:p.shifts}
}
function snapshot(s,m){
  const shops=venues.map(site=>{
    const worker=clerk(s,site)
    return {site,item:goods[site].item,price:price(s,site),stock:s.stores[site].stock,
      clerk:worker?.id||null,until:worker?wall(worker.end):null,sold:s.stores[site].sold}
  })
  return {since:wall(s.opened),fund:s.fund,today:{...s.today},shops,people:s.people.map(p=>person(s,p)),
    friendships:Object.values(s.bonds).filter(b=>b.count>=2).length,news:s.news.slice(-24),
    purse:{cash:m.cash,cargo:m.cargo,goods:m.goods.slice()}}
}
function refuse(message){throw Object.assign(Error(message),{status:409})}
function trade(s,m,action){
  const site=m.site
  if(action==='load'){
    if(site!=='xingang70'||m.cargo)refuse('先到建材仓库，每趟只能领一箱周转物资')
    m.cargo=true
    return '从仓库领了一箱周转物资。'
  }
  const shop=s.stores[site]
  if(!shop||!clerk(s,site))refuse('请到有店员当班的商店门口')
  if(action==='deliver'){
    if(!m.cargo||shop.stock>=3)refuse('需要带货到缺货的店铺')
    if(s.fund<125||m.cash>10)refuse('合作社需要留足工资，或你的随身额度已满')
    shop.stock++
    s.fund-=5;s.credit+=5;m.cash+=5;m.cargo=false
    s.today.loads++
    note(s,site,'delivery','收到来宾送来的物资，补了'+goods[site].item+'。')
    return '送到一箱物资，领了 5 枚工钱。'
  }
  const cost=price(s,site)
  if(!shop.stock||cost>m.cash)refuse('售罄或联机零钱不足')
  sell(s,site,cost)
  s.credit-=cost;m.cash-=cost
  m.goods.push(goods[site].item)
  if(m.goods.length>4)m.goods.shift()
  note(s,site,'sale','来宾花 '+cost+' 枚买了'+goods[site].item+'。')
  return '花 '+cost+' 枚买了'+goods[site].item+'。'
}
function greet(s,m,id){
  const p=s.people.find(q=>q.id===id)
  if(!p||p.site!==m.site||!p.site)refuse('这位街坊不在身边')
  const name=roster[id].name
  if(p.mode==='work'){
    const shop=s.stores[p.site]
    return name+'说「'+(!shop.stock?'最后一份都卖光了，正等仓库送货。':
      goods[p.site].item+'还剩 '+shop.stock+' 份。'+(shop.stock<3?'你能从新港路带箱物资过来吗？':'刚好够摆满货架。'))+'」'
  }
  return name+'说「'+(p.mode==='meal'?p.last:p.memory||'我喜欢'+hobby(p)[1]+'，你也常来这里吗')+'。」'
}
module.exports={minute,wall,fresh,advance,snapshot,trade,greet,total,venues}
