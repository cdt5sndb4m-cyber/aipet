'use strict'
// A public footpath from the tide lookout. Everything in the save comes
// from a normal avatar, departure, greeting or purchase command.
const K=require('./film_samples.cjs')
const stall='dengshou5',pier='chaoxi15'
const walk=K.walk,avatar=K.begin[0]
const trip=(t=1140,origin=pier,dest=stall)=>[avatar,walk(t-40,origin),walk(t,dest)]
const tag=(step,time,ms,close=1140)=>({time,type:'teapot',id:'player',step,ms,close})
const buy=time=>({time,type:'purchase',site:stall,id:'player',expected:'岩茶/3'})
const sunny=[...trip(),tag('wave',1144,10200)]
const wet=[...trip(4012),tag('wave',4024,10200,4020)]
const shop=[...trip(1132),tag('wave',1140,1100)]
const next=(steps=sunny,day=1)=>[...steps,walk(steps.at(-1).time+45,pier),walk(day*1440+532,stall)]
const meet=(steps=sunny,day=1)=>[...next(steps,day),tag('meet',day*1440+540,900,steps.at(-1).close)]
const save=(now,steps=sunny,seed=2)=>K.save(now,steps.filter(c=>c.time<=now),seed)
module.exports={trip,tag,buy,sunny,wet,shop,next,meet,stall,pier,walk,avatar,save}
