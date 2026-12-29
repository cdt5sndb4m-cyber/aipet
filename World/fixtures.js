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
  const orderDish=o=>({dish:o.dish,...(o.taste?{taste:o.taste}:{}),...(o.breadLeft?{breadTime:o.breadLeft}:{})})
  // The clock starts when the plate reaches the seat. A bite is never a
  // command or an inventory transaction. Leaving freezes that last edge.
  function breadTime(o,now){
    if(o.dish!=='辫子面包三明治')return null
    const start=(o.send??o.sat)+1
    const count=o.until-1-start,step=now-start
    if(step<0||step>=count)return null
    return {step,count}
  }
  function leftovers(orders,site,now){
    const result={}
    for(const o of orders){
      if(o.site!==site||!o.dish||now<o.until||now>=o.clean+2)continue
      result[o.seat]=o.left===null?null:{...orderDish(o),portions:o.left??0}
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
    const cut=breadTime(o,now)
    if(cut)o.breadLeft={...cut,still:true}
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
      const meal=o.dish?orderDish(o):{}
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
  function work(job,now,item){
    if(!job||now<job.at||now>=job.end)return {spot:'till',task:'serve',label:'照看柜台'}
    const {origin,at,ready,units}=job
    const counter=origin==='brew'&&job.site==='boli92'
    if(now<at+1)return {spot:origin,from:'till',task:'approach',label:origin==='stove'?'走向灶台':counter?'走向备餐台':origin==='brew'?'走向茶台':'去收货区'}
    if(now<ready){
      if(origin==='dock')return {spot:origin,task:'fetch',label:'拆箱取货',units}
      const tea=origin==='brew'&&!counter
      const kind=counter?'counter':tea?'tea':item==='清蒸鱼'||item==='海鲜拼盘'?'steamer':
        item==='烤虾'||item==='烤玉米'?'grill':/面$|汤$/.test(item)?'soup':'wok'
      const prep=prepare(kind,now-at-1,ready-at-1,counter||tea?1:undefined)
      const label=tea?['摆好茶具','沏茶','端起茶盘'][prep.minute]:
        counter?'分装'+(item||'餐点'):!item?'灶台备餐':
        (prep.step==='finish'?'装盘':prep.step==='prep'?'备料':kind==='soup'?'煮':kind==='steamer'?'蒸笼 · ':kind==='grill'?'烤架 · ':'烹制')+item
      return {spot:origin,task:tea?'pour':'cook',units,label,prep,...(item&&!tea?{dish:item}:{})}
    }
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
    const cut=breadTime(o,now)
    return {...orderDish(o),portions:remaining(o,now),...(cut?{breadTime:cut}:{})}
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
  const dishes={wok:'清炒时蔬',soup:'时蔬汤'}
  const slow={wok:'萝卜焖时蔬',soup:'胡萝卜浓汤'}
  const servedAt=10,homeDuration=22,adjustBefore=5
  function course({recipe='wok',fast=false,heat}={}){
    const served=fast?9:heat==='high'?8:heat==='low'?14:servedAt
    const end=fast?15:served+homeDuration-servedAt
    return {dish:(heat==='low'?slow:dishes)[recipe],served,end}
  }
  // Each camera observes the same kitchen. No animation callback advances
  // a meal or consumes ingredients. The walk to the table takes one minute.
  function prepare(kind,elapsed,length,board=Math.floor(length/4)){
    const minute=Math.max(0,Math.min(length-1,Math.floor(elapsed)))
    const step=minute<board?'prep':minute>=length-1?'finish':'heat'
    return {kind,step,minute,length}
  }
  function atHome(age,meal={},id='player'){
    const {recipe='wok',lead='player',guest='player'}=meal
    const together=meal.kind==='potluck',assistant=together&&id!==lead
    const seat=assistant?'seat1':'seat0'
    const setting=recipe==='soup'?'spoon':'sticks'
    const {dish,served,end}=course(meal)
    if(age<0||age>=end)return {}
    if(age<served-1){
      const spot=assistant?'kettle':'stove'
      if(age<1&&(meal.fast||together&&id===guest))
        return {mode:'cook',spot,from:'entry',task:'approach',basket:!meal.fast&&!meal.gift,label:meal.gift?'进门帮准备':'把菜提进厨房'}
      if(assistant){
        if(age>=served-2)return {mode:'meal',spot:seat,from:spot,task:'approach',teaTray:true,setting,label:'端两杯茶去餐桌'}
        const prep=prepare('tea',Math.max(0,age-1),served-3,1)
        const label=prep.step==='prep'?'摆好茶具':prep.minute===1?'给两人倒茶':prep.step==='finish'?'端起茶盘':
          prep.minute===2?(recipe==='soup'?'配好两把汤匙':'摆好两双筷子'):'等菜出锅'
        return {mode:'cook',spot,task:'pour',prep,setting,label}
      }
      const prep=prepare(recipe,age,served-1,2)
      if(meal.heat)prep.heat=meal.heat
      const braise=meal.heat==='low'
      const label=prep.step==='prep'?'备菜':prep.step==='finish'?'把'+dish+'装盘':
        braise&&age===5?(recipe==='soup'?'盖上锅盖慢煮':'盖上锅盖慢焖'):braise&&age===7?'揭盖看火候':braise&&age===9?'开盖收尾':
        braise?(recipe==='soup'?'慢煮浓汤':'小火焖萝卜'):recipe==='soup'?'煮时蔬汤':'翻炒时蔬'
      return {mode:'cook',spot,task:'cook',dish,prep,shared:together,label}
    }
    if(age<served)return assistant?{mode:'meal',spot:seat,task:'wait',teaSet:true,setting,label:'茶摆好了，等上菜'}:
      {mode:'meal',spot:seat,from:'stove',task:'serveDish',dish,shared:together,label:'端'+dish+'上桌'}
    const chat=together&&age<end-1&&(meal.talkAt!=null?
      age>=meal.talkAt&&age<meal.talkAt+4:age>=served+5&&age<served+9)
    // Neighbors raise a cup by themselves. At a player's table it only
    // follows a deliberate shared toast, once per visit.
    const toast=meal.toastAt??(together&&guest!=='player'?(served+4)*60000:null)
    const sipMs=toast==null?null:age*60000-toast
    return {mode:'meal',spot:seat,task:chat?'chat':'dine',dish,
      portions:remaining({sat:served-1,until:end},age),
      ...(together?{partner:id===guest?meal.id:guest,teaSet:true,sipMs}:{}),
      label:chat?'边吃边聊':age===end-1?'收好碗筷':'坐下吃'+dish}
  }
  function kitchen(start,now){
    // A missed staff meal keeps the resident's home mode. Only restaurant
    // patrons occupy a numbered public seat or require an on-duty clerk.
    const {mode,...activity}=atHome(now-start,{fast:true})
    return activity
  }
  const returning={spot:'till',from:'shelf',task:'approach',label:'回到柜台'}
  const api={active,vacate,blocked,dirty,leftovers,windows,slot,order,service,food,takes,seat,tables,opposite,sameTable,batch,shift,work,dining,kitchen,atHome,prepare,dishes,course,adjustBefore,servedAt,homeDuration,returning,packedLunch}
  if(typeof module==='object')module.exports=api
  else root.BayFixtures=api
})(globalThis)
