'use strict'
// 全部样例从捏人、步行、认识朋友开始。时间只在测试进程内前进。
const cafe=require('./cafe_memory_samples.cjs')
const {E,bread,read,press,advance}=cafe
const P=E.plans,artist='wenxin',postman='yuanbao'
const {walk,market}=require('./kitchen_samples.cjs')
const intro=(time,id)=>({time,type:'introduce',id})
const letters=[bread.arrive[0],walk(490,'zhonglou1'),intro(512,postman),intro(512,'gpt'),
  walk(550,'chaoxi21'),intro(580,'shen'),walk(750,'tushu1'),intro(850,artist)]
const postWorld=(time=862,seed=1)=>read(time,letters,seed)
const recall='你还记得上次你约我去哪儿了吗？'
function action(s,id,op,more={}){
  const {from,at}=P.view(s,id)
  return {type:'plan',id,op,from,at,...more}
}
const answer=(s,id,op,more)=>press(s,action(s,id,op,more))
const yes=(s,id,place=P.view(s,id).choices[0])=>answer(s,id,'accept',{place})
function travel(s,site){
  if(s.player.site===site)return
  press(s,{type:'depart',site})
  advance(s,s.player.trip.until)
}
function arrive(s,id){
  const {place,at}=s.actors[id].date
  travel(s,E.city.venues[place])
  advance(s,at)
}
function meetUp(s,id,pick){
  arrive(s,id)
  press(s,{type:'attend',id})
  if(pick!=null)answer(s,id,'mark',{pick})
  advance(s,s.player.busy.until)
}
// 先赴一次约，等另一天买两篮菜，再实际去她家吃饭。价格和库存均由世界给出。
function supper(seed=7,time=2550,pick=0){
  const id=cafe.baker,s=read(800,cafe.both,seed)
  yes(s,id)
  meetUp(s,id,pick)
  travel(s,market)
  advance(s,2300)
  for(let i=0;i<2;i++){
    const g=E.groceries
    press(s,{type:'greens',site:market,expected:g.item+'/'+g.report(s.groceries,g.market(market)).price})
  }
  advance(s,time)
  press(s,{type:'potluck',id,recipe:'soup'})
  if(s.player.trip)advance(s,s.player.trip.until)
  advance(s,s.player.busy.until)
  return s
}
module.exports={...cafe,P,illustrator:artist,postman,letters,postWorld,recall,market,action,answer,yes,travel,arrive,meetUp,supper}
