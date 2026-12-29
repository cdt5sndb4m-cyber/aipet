'use strict'
// 一早在码头认识两位朋友，和她们分别合照。真实指令重放，未写入任何设备档。
const F=require('./film_samples.cjs')
const meet=(id,time)=>['introduce','photo'].map(type=>({id,time,type}))
const album=[F.begin[0],F.walk(493,F.pier),...meet('chengxi',533),...meet('shen',585),F.walk(615,'boli88')]
const step=(time,step,rev,extra)=>({id:'player',type:'door',time,step,rev,...extra})
const pin=(time,rev,peer='shen',photo=585)=>step(time,'pin',rev,{peer,photo})
const hung=[...album,pin(1040,0)]
const trip=[...hung,step(1050,'invite',1)]
const inside=[...trip,step(1058,'open',3,{ms:500})]
const sign=(topic='weather')=>[...inside,step(1059,'inscribe',4,{topic,ms:800})]
const sample=(now,commands=sign(),seed=2)=>F.save(now,commands.filter(c=>c.time<=now),seed)
module.exports={album,step,pin,hung,trip,inside,sign,sample}
