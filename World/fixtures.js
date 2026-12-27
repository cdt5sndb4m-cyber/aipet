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
  function dining(p,now,other){
    const spot='seat'+p.seat
    if(now<p.sat+1)return {spot,from:'entry',task:'approach',label:'找座位'}
    if(other&&sameTable(p,other)&&now>=Math.max(p.sat,other.sat)+16)
      return {spot,task:'chat',mode:'talk',partner:other.id,label:'饭后聊天'}
    return {spot,task:'dine',label:'坐下吃饭'}
  }
  function kitchen(start,now){
    if(now<start+1)return {spot:'stove',from:'entry',task:'approach'}
    if(now<start+8)return {spot:'stove',task:'cook'}
    if(now<start+9)return {spot:'seat0',from:'stove',task:'serveDish'}
    return {spot:'seat0',task:'dine'}
  }
  const returning={spot:'till',from:'shelf',task:'approach',label:'回到柜台'}
  const api={food,takes,seat,tables,opposite,sameTable,batch,shift,work,dining,kitchen,returning}
  if(typeof module==='object')module.exports=api
  else root.BayFixtures=api
})(globalThis)
