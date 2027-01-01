'use strict'
// Synthetic contacts, introduced in the plaza while both are at work.
// Build all travel and wardrobe data through the same replay as the client.
const E=require('../World/session')
const {visit}=require('./whisper_samples.cjs')
const v=visit('gpt')
const command=(op,fields={},time=v.at)=>({type:'outing',id:'player',time,op,...fields})
const introduced={time:v.at,type:'introduce',id:'yuanbao'}
const initial=[introduced,command('prefer',{key:'clock'})]
const first={since:864,early:866,at:874,end:909}
function file(now=v.at,more=[],options={}){
  return v.file(now,more,{seed:17,version:28,...options})
}
const read=(now,more=[],extra={})=>E.load(file(now,[...initial,...more],extra)).state
const publicFile=(now,more=[])=>E.save(read(now,more))
// Meet the four pairs in their actual public rooms. The player still has
// to walk there, wait for both shifts, and opt in. No injected contacts.
function encounter(key){
  const depart=(place,time)=>({type:'depart',id:'player',time,site:E.city.venues[place]})
  const meet=(id,time)=>({type:'introduce',id,time})
  const welcome={type:'sisters',id:'player',time:0}
  const steps={
    ink:[depart('books',547),meet('claude',590),meet('wenxin',870)],
    thread:[welcome,depart('books',502),meet('qwen',545),meet('qianqian',570)],
    tide:[welcome,depart('pier',412),meet('wenwen',455),depart('books',502),meet('qwen',545)],
    moon:[depart('books',727),meet('glm',770),depart('cafe',772),meet('kimi',815)]
  }[key]
  const commands=[v.steps[0],...steps,command('prefer',{key},steps.at(-1).time)]
  const r=E.load(file(1440,[],{commands})).state.outings.book.find(t=>t.serial===1)
  if(r?.key!==key)throw Error('first meeting missing for '+key)
  return file(r.at+1,[],{commands})
}
module.exports={file,read,publicFile,command,initial,first,introduced,encounter}
