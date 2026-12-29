// 本地世界和社区服共用的设施规则。时间以所在世界的分钟表示，客户端不提交设施状态。
(function(root){
  'use strict'
  const C=typeof module==='object'?require('./city.js'):root.BayCity
  const kitchens=['tushu20','chaoxi3','zhonglou17','beike26','xingang55']
  const drinks=['boli92','dengshou5','yunshang9']
  const food=['boli66','boli92',...kitchens]
  const takes=id=>kitchens.includes(id)?'stove':drinks.includes(id)?'brew':'dock'
  const tables=site=>food.includes(site)?2:1
  const opposite=seat=>seat^1
  const sameTable=(a,b)=>Number.isInteger(a.seat)&&opposite(a.seat)===b.seat&&a.site===b.site
  function seat(people,site,friend){
    const seats=Array(tables(site)*2).fill(null)
    for(const p of people)if(p.site===site&&Number.isInteger(p.seat))seats[p.seat]=p.id
    const peer=friend?seats.indexOf(friend):-1
    if(peer>=0&&!seats[opposite(peer)])return opposite(peer)
    const empty=seats.findIndex((who,i)=>!who&&!seats[opposite(i)])
    return empty>=0?empty:seats.indexOf(null)
  }
  // 每个座位只持有一张有效餐单。送餐、收桌和搬货共用店员的时间，区间含去程和返程。
  const active=(orders,now)=>orders.filter(o=>now<o.clean+3)
  const blocked=(orders,now)=>orders.filter(o=>now<o.clean+2).map(o=>({site:o.site,seat:o.seat,id:'reserved'}))
  const dirty=(orders,site,now)=>orders.filter(o=>o.site===site&&now>=o.until&&now<o.clean+2).map(o=>o.seat)
  // When a diner leaves early, the plate remains untouched until the
  // return trip. A cancelled delivery has no dish on the table.
  function leftovers(orders,site,now){
    const result={}
    for(const o of orders){
      if(o.site!==site||!o.dish||now<o.until||now>=o.clean+2)continue
      result[o.seat]=o.left===null?null:{dish:o.dish,portions:o.left??0}
    }
    return result
  }
  function windows(orders,site,jobs=[]){
    const spans=jobs.map(j=>[j.at,j.end+1])
    for(const o of orders)if(o.site===site){
      if(o.send!=null)spans.push([o.send,o.send+2])
      spans.push([o.clean,o.clean+3])
    }
    return spans.sort((a,b)=>a[0]-b[0])
  }
  function slot(site,from,length,latest,spans){
    let at=from
    while(at<=latest){
      const clerk=C.onDuty(site,at)
      if(!clerk||C.onDuty(site,at+length-1)!==clerk){
        const shifts=C.staff.filter(n=>n.site===site&&n.end-n.start>=length)
        if(!shifts.length)return null
        at+=Math.min(...shifts.map(n=>(n.start-at%1440+1440)%1440||1440))
        continue
      }
      const clash=spans.find(([start,end])=>at<end&&at+length>start)
      if(!clash)return at
      at=clash[1]
    }
    return null
  }
  const packedLunch='自带便当'
  function order(orders,jobs,site,seat,sat,until,hot,dish){
    if(!food.includes(site)||!Number.isInteger(seat)||seat<0||seat>=4||
       orders.some(o=>o.site===site&&o.seat===seat&&o.clean+2>sat))return null
    const spans=windows(orders,site,jobs)
    const send=hot?slot(site,sat+1,2,Math.min(sat+10,until-8),spans):null
    const clean=slot(site,until,3,until+2880,spans)
    if(clean===null)return null
    return {site,seat,sat,until,send,clean,...(dish?{dish}:{})}
  }
  function vacate(orders,jobs,o,now){
    if(now>=o.until)return
    if(o.dish)o.left=remaining(o,now)
    if(o.send!=null&&o.send>=now)o.send=null
    const spans=windows(orders.filter(q=>q!==o),o.site,jobs)
    const earliest=Math.max(now,o.send==null?now:o.send+2)
    o.until=now
    o.clean=slot(o.site,earliest,3,o.clean,spans)??o.clean
  }
  function service(orders,site,t){
    const now=Math.floor(t)
    for(const o of orders){
      if(o.site!==site)continue
      const spot='tray'+o.seat, table=(o.seat<2?'一':'二')+'桌'
      const meal=o.dish?{dish:o.dish}:{}
      if(now===o.send)return {spot,from:'till',task:'serveDish',label:'给'+table+'送餐',...meal}
      if(now===o.clean)return {spot,from:'till',task:'approach',label:'去收拾'+table}
      if(now===o.clean+1)return {spot,task:'wipe',label:'擦拭'+table}
      if(o.send!=null&&now===o.send+1)return {spot:'till',from:spot,task:'approach',label:'送餐后回柜台'}
      if(now===o.clean+2){
        if(o.left===null)return {spot:'till',from:spot,task:'approach',label:'收拾后回柜台'}
        return {spot:'till',from:spot,task:'clear',label:o.left?'把剩餐端回柜台':'把空餐具送回柜台',
          ...(o.dish?{...meal,portions:o.left??0}:{})}
      }
    }
  }
  // 一个店员一次处理一批。原料到灶台/茶台加工，成品货箱直接从收货区搬运。
  function batch(site,worker,at,units,delivered=false){
    const origin=delivered?'dock':takes(site)
    const ready=at+(origin==='stove'?7:origin==='brew'?4:2)
    return {site,worker,at,units,delivered,origin,ready,end:ready+2}
  }
  function shift(site,worker,at,units,delivered=false){
    const job=batch(site,worker,at,units,delivered)
    return C.onDuty(site,at)?.id===worker&&C.onDuty(site,job.end-1)?.id===worker?job:null
  }
  function work(job,now){
    if(!job||now<job.at||now>=job.end)return {spot:'till',task:'serve',label:'照看柜台'}
    const {origin,at,ready,units}=job
    if(now<at+1)return {spot:origin,from:'till',task:'approach',label:origin==='stove'?'走向灶台':origin==='brew'?'走向茶台':'去收货区'}
    if(now<ready)return {spot:origin,task:origin==='stove'?'cook':origin==='brew'?'pour':'fetch',
      label:origin==='stove'?'灶台备餐':origin==='brew'?'调制饮品':'拆箱取货',units}
    if(now<ready+1)return {spot:'shelf',from:origin,task:'carry',label:'搬到货架',units}
    return {spot:'shelf',task:'place',label:'正在上架',units}
  }
  // Read the ticket written at checkout. A later shelf refill or reference
  // price cannot change the dish. Old servers have no ticket metadata.
  function remaining(o,now){
    const start=(o.send??o.sat)+1
    if(now<start)return null
    if(now>=o.until-1)return 0
    const progress=(now-start)/Math.max(1,o.until-start)
    return progress<1/3?3:progress<2/3?2:1
  }
  function plate(p,now,orders){
    const o=orders?.find(q=>q.site===p.site&&q.seat===p.seat&&q.sat===p.sat)
    if(!o?.dish||now>=o.until)return {}
    return {dish:o.dish,portions:remaining(o,now)}
  }
  function dining(p,now,other,orders){
    const spot='seat'+p.seat
    const meal=plate(p,now,orders)
    if(now<p.sat+1){
      if(meal.dish&&meal.dish!==packedLunch&&p.served==null)
        return {spot,from:'till',task:'approach',label:'取餐入座',carryMeal:true,...meal}
      return {spot,from:'entry',task:'approach',label:'找座位',...meal}
    }
    if(p.served>now)return {spot,task:'wait',label:'坐下等餐',...meal}
    if(other&&sameTable(p,other)&&now>=Math.max(p.sat,other.sat)+16)
      return {spot,task:'chat',mode:'talk',partner:other.id,label:'饭后聊天',...meal}
    return {spot,task:'dine',label:meal.portions===0?'已经吃完':'坐下吃饭',...meal}
  }
  function kitchen(start,now){
    if(now<start+1)return {spot:'stove',from:'entry',task:'approach'}
    if(now<start+8)return {spot:'stove',task:'cook'}
    if(now<start+9)return {spot:'seat0',from:'stove',task:'serveDish'}
    return {spot:'seat0',task:'dine'}
  }
  const returning={spot:'till',from:'shelf',task:'approach',label:'回到柜台'}
  const api={active,vacate,blocked,dirty,leftovers,windows,slot,order,service,food,takes,seat,tables,opposite,sameTable,batch,shift,work,dining,kitchen,returning,packedLunch}
  if(typeof module==='object')module.exports=api
  else root.BayFixtures=api
})(globalThis)
