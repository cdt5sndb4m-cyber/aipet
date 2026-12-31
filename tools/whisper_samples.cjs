'use strict'
// Synthetic first-day visits. No real profile or imported user data.
const E=require('../World/session')
const F=require('../World/faces')
const B=require('../World/catalog')
const base=JSON.parse(E.save(E.real.fresh(1),true))
base.timeline.epochDay=20814
function visit(id){
  const p=B.profiles[id],at=id==='glm'?770:p.start+20
  const site=E.city.venues[id==='glm'?'books':p.work]
  const steps=[
    {type:'avatar',id:'player',name:'远舟',time:0,coat:1,look:F.defaults},
    {type:'depart',time:at-43,id:'player',site},
    {type:'introduce',time:at,id}]
  function file(now=at,more=[],options={}){
    const commands=[...steps,...more]
    const version=more.some(c=>c.type==='whisper')?21:17
    return JSON.stringify({...base,version,commands,now,wallTime:(base.timeline.epochDay*1440+now-480)*60000,...options})
  }
  const pick=n=>({type:'whisper',id,step:'choose',pick:n,time:at})
  const read=(...args)=>E.load(file(...args)).state
  return {at,steps,pick,file,read}
}
module.exports={visit}
