'use strict'
// 复用同款取景的真实路线。只提供玩家操作，不填入工作记录、读帖或邀请结果。
const base=require('./plan_samples.cjs')
const {sample,route}=require('./viewfinder_check.cjs')
const {visit}=require('./whisper_samples.cjs')
const {E,press}=base,R=E.residents,M=E.moments
const rawAll=(time=1100,extra=[],options={})=>sample('plaza',time,extra,{version:26,...options})
const all=(...args)=>E.load(rawAll(...args)).state
function ask(s,id,kind,key){
  press(s,{type:'residentTalk',id,text:R.questions[kind],...(key?{key}:{})})
  return s.actors[id].messages.at(-1).text
}
module.exports={...base,rawAll,all,route,single:visit,ask,R,M}
