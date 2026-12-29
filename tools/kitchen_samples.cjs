'use strict'
// Replay normal inputs from a fixed date. The production clock and saves are untouched.
const E=require('../World/session')
const C=E.city,F=require('../World/faces')
const epochDay=Date.parse('2026-12-27T00:00:00Z')/86400000
const base=JSON.parse(E.save(E.real.fresh(2)))
base.timeline.epochDay=epochDay
const market=C.zones[1].market
const avatar={time:0,id:'player',type:'avatar',name:'远舟',coat:2,
  look:{...F.wardrobe,hair:1,color:2,frame:1,extra:0,brow:0,bottom:2,eye:0}}
const walk=(time,site)=>({time,id:'player',type:'depart',site})
const buy=time=>({time,id:'player',type:'greens',site:market,expected:'时蔬篮/2'})
const trip=[avatar,walk(493,'chaoxi21'),{type:'introduce',id:'shen',time:585}]
const take=(now,commands,version=18)=>JSON.stringify({...base,version,commands,now,
  wallTime:(epochDay*1440+now-480)*60000})
const returning=[...trip,walk(615,market),buy(1020),buy(1021)]
function solo(now=1054,soup=false){
  return take(now,[...returning,walk(1022,'boli88'),
    ...(now<1050?[]:[{type:'supper',id:'player',site:'boli88',time:1050,...(soup?{recipe:'soup'}:{})}])],soup?20:18)
}
const known=[...trip,{time:585,id:'shen',type:'photo'},...returning.slice(trip.length)]
const invite={type:'potluck',id:'shen',time:1068,recipe:'wok'}
function pair(now=1087,recipe='wok'){
  return take(now,[...known,...(now<invite.time?[]:[{...invite,recipe}])],now<invite.time?19:20)
}
function cooked(now=1088,recipe='wok',heat='low',topic){
  const commands=JSON.parse(pair(now,recipe)).commands
  if(now>=1084)commands.push({time:1084,type:'heat',heat})
  if(topic)commands.push({time:1083+(heat==='low'?14:8),type:'mealTalk',id:'shen',topic})
  return take(now,commands,20)
}
function nextMeal(now=1232,topic='learn',repeat=false){
  const first=JSON.parse(cooked(1109,'wok','low',topic)).commands
  const again=[walk(1110,market),buy(1232),buy(1232)]
  if(repeat)again.push({...invite,time:1232,repeat:true})
  return take(now,[...first,...again],20)
}
function practice(now=1255,next=false){
  const route=[...JSON.parse(nextMeal()).commands,buy(1232),walk(1233,'boli88')]
  if(now>=1256)route.push({type:'cookNote',time:1256,id:'player',site:'boli88',key:'wok-low'})
  if(next&&now>=1283)route.push({...invite,time:1283,repeat:true})
  return take(now,route,20)
}
// The server's first day runs without a connected player. Later snapshots
// come from a spectator polling normally, with no walk or trade commands.
function households(){
  const {createRoom}=require('../server/plaza.cjs')
  const {randomUUID}=require('node:crypto')
  const players=randomUUID(),agents=randomUUID()
  const start=Date.parse('2026-12-27T00:00:00+08:00')
  let now=start
  const room=createRoom({players,agents,now:()=>now})
  now=start+2455*60000+4000
  const viewer=room.handle(players,{action:'join',name:'客舟',look:F.wardrobe,coat:0,fashion:1,frames:1})
  const poll=()=>room.handle(viewer.session,{action:'poll'})
  const snapshots={}
  for(let dt=0;dt<=21;dt++){
    now=start+(2455+dt)*60000+4000
    const current=poll()
    if([0,3,6,7,8,12,16,20,21].includes(dt))snapshots[dt]=current
  }
  return snapshots
}
module.exports={households,take,solo,pair,cooked,nextMeal,practice,returning,market,avatar,walk,buy,trip,known,invite}
