'use strict'
// 合成世界只重放普通操作。没有预置库存、人物记忆、朋友圈或关系。
const {advance}=require('../World/engine')
const E=require('../World/session')
const bread=require('./bread_samples.cjs'),kitchen=require('./kitchen_samples.cjs')
const baker='tangli',artist='kimi'
const meet={time:795,type:'introduce',id:artist}
const both=[...bread.start,meet]
const known=[...bread.arrive,bread.intro(),meet]
const raw=(time=800,commands=both,seed=1)=>bread.save(time,commands,seed)
const read=(...args)=>E.load(raw(...args)).state
const visit=[...both,{time:795,type:'photo',id:artist},kitchen.walk(798,kitchen.market),
  kitchen.buy(1020),kitchen.buy(1021),{time:1213,type:'potluck',id:artist,recipe:'soup'}]
// 单次真实入口用合成时钟。只在本进程内切换，绝不改变机器时间。
function press(s,input){
  const real=E.real,clock=Date.now
  try{
    Date.now=()=>real.wall(s)
    E.real=require('../World/time')(E,advance)
    return E.command(s,input)
  }finally{E.real=real;Date.now=clock}
}
function chat(s,id,text){
  press(s,{type:'chat',id,text})
  return s.actors[id].messages.at(-1).text
}
const send=(s,op,other)=>press(s,{type:'moment',op,rev:E.moments.current(s),...other})
const tell=(s,key,text,to='')=>send(s,'comment',{key,text,to})
const set=(s,id,value)=>press(s,{type:'cafe',id,op:'set',value})
module.exports={E,advance,bread,baker,artist,meet,both,known,raw,read,visit,press,chat,send,tell,set}
