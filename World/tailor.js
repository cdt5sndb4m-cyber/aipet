// 织岸的款号在本地、社区服和存档里一致。价格与版型只从目录读取。
(function(root){
  'use strict'
  const site='zhonglou9',slots=['coat','bottom','shoes'],tones=['dye','hem','sole']
  const styles=['海风休闲','花园茶会','港口工装','夜航学院']
  const occasions={home:'居家',work:'上班',social:'赴约',out:'出门',shop:'试衣'}
  const labels=['晴','多云','雨']
  const goods=[
    ['slicker','潮汐雨衣',0,4,7,5,0,'挡雨的双排扣和反光条','雨','out'],
    ['blazer','海军绀西装',0,5,8,2,3,'金色滚边与领结','多云','work'],
    ['denim','码头牛仔裤',1,6,5,2,2,'撞色补丁和明线','多云','work'],
    ['petal','铃兰百褶裙',1,7,6,3,1,'铃兰刺绣和双层裙摆','晴','social'],
    ['wellies','灯塔雨靴',2,3,4,5,2,'防滑厚底和白色靴口','雨','out'],
    ['mary','月桂搭扣鞋',2,4,5,0,1,'金色搭扣和浅口鞋面','晴','social']
  ].map(([id,item,part,index,price,color,style,detail,sky,occasion])=>
    ({id,item,part,index,price,color,style,detail,sky,occasion,key:slots[part],tone:tones[part]}))
  const find=id=>goods.find(g=>g.id===id)
  const product=(key,index)=>goods.find(g=>g.key===key&&g.index===index)
  const owns=(player,g)=>!!player.items?.some(p=>p.site===site&&p.item===g.item)
  const rack=(count=0)=>Object.fromEntries(goods.map(g=>[g.id,count]))
  function wardrobe(seed,id){
    let i=seed
    for(const letter of id)i=Math.imul(i^letter.charCodeAt(0),16777619)
    i=(i^(i>>>13))>>>0
    return {style:i%4,tint:(i>>>4)%8,pace:1+(i>>>9)%3,receipts:[]}
  }
  const owned=(w,g)=>w.receipts.some(r=>r.id===g.id)
  // 每种偏好至少有两种出门搭配。基础款保留给没有买过衣服的住户。
  const casual=[[1,4,2],[3,1,1],[0,2,0],[2,3,1]]
  const outfit=(style,occasion,sky)=>{
    if(occasion==='home')return [0,style%2?1:0,2]
    if(occasion==='work')return [2,style%2?3:2,0]
    if(sky==='雨')return [1,2,0]
    if(occasion==='social')return [3,style%2?5:3,1]
    return casual[style]
  }
  function score(w,g,sky,occasion){
    if(sky!=='雨'&&g.sky==='雨')return -10
    return (g.style===w.style?5:0)+(g.sky===sky?(sky==='雨'?16:3):0)+
      (g.occasion===occasion?7:0)+(occasion==='work'&&g.occasion==='social'?-6:0)
  }
  function choose(w,cash,stock,sky,occasion,now,reserve=4){
    const last=w.receipts.at(-1)
    if(last?.at!==undefined&&Math.floor(now/1440)-Math.floor(last.at/1440)<w.pace)return
    const rank=g=>score(w,g,sky,occasion)+(w.receipts.some(r=>find(r.id).part===g.part)?0:2)
    return goods.filter(g=>stock[g.id]>0&&!owned(w,g)&&g.price+reserve<=cash&&score(w,g,sky,occasion)>=3)
      .sort((a,b)=>rank(b)-rank(a)||a.price-b.price)[0]
  }
  function wear(w,sky,occasion,trial){
    const part=outfit(w.style,occasion,sky)
    const suit={coat:part[0],bottom:part[1],shoes:part[2],dye:w.tint,hem:(w.tint+5)%8,sole:6}
    if(occasion!=='home')for(const key of slots){
      const g=goods.filter(g=>g.key===key&&owned(w,g)&&score(w,g,sky,occasion)>=3)
        .sort((a,b)=>score(w,b,sky,occasion)-score(w,a,sky,occasion))[0]
      if(g){suit[key]=g.index;suit[g.tone]=g.style===w.style?w.tint:g.color}
    }
    if(trial){suit[trial.key]=trial.index;suit[trial.tone]=trial.color}
    return {suit,sky,occasion}
  }
  function fit(person,suit,F,uniform=false){
    const {coat,...parts}=suit
    return {...person,coat,look:{...F.dress(person.look,person.coat),...parts},dressed:true,uniform}
  }
  function tryOn(player,g,F){
    const f=F.dress(player.look,player.coat)
    const next={look:{...f,[g.tone]:g.color},coat:player.coat}
    if(g.key==='coat')next.coat=g.index
    else next.look[g.key]=g.index
    return next
  }
  function check(player,suit){
    for(const g of goods)if(suit[g.key]===g.index&&!owns(player,g))throw Error('先去织岸服装店买下'+g.item+'吧')
  }
  function sale(w,g,stock,at){
    if(!g||!stock[g.id]||owned(w,g))throw Error('织岸货物已售出或重复购买')
    stock[g.id]--
    w.receipts.push({id:g.id,at})
  }
  const skyAt=t=>['晴','多云','晴','雨','多云','雨'][((Math.floor((t-300)/1440)%6)+6)%6]
  const api={skyAt,site,goods,find,product,slots,tones,styles,occasions,labels,owns,rack,wardrobe,owned,choose,wear,fit,tryOn,check,sale}
  if(typeof module==='object')module.exports=api
  else root.BayTailor=api
})(globalThis)
