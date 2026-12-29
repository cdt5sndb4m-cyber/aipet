'use strict'
// Replays are test fixtures. Only normal trips, drawing and consent inputs.
const K=require('./kitchen_samples.cjs')
const pier='chaoxi21',shop='chaoxi11',walk=K.walk,director='doubao'
const sketch=(time,site,mark)=>({id:'player',type:'sketch',time,site,mark})
const meet=time=>({id:director,type:'introduce',time})
const step=(time,step,edition)=>({id:'player',time,type:'film',step,edition})
const publish=time=>({time,id:'player',type:'publish'})
const begin=[K.avatar,sketch(480,'boli88'),walk(492,'zhonglou1'),sketch(499,'zhonglou1'),walk(511,pier)]
const book=(time=521,mark='fish')=>[...begin,sketch(time,pier,mark)]
const direct=(time=521,mark='fish')=>[...book(time,mark),meet(time+12)]
const travel=(actions=direct(),depart=550)=>[...actions,walk(depart,shop),publish(600)]
const sample=(time=535,mark='swallow')=>[...travel(book(time,mark)),step(600,'display')]
const save=(t,commands,seed=77,version=20)=>JSON.stringify({...JSON.parse(K.take(t,commands,version)),seed})
module.exports={pier,shop,walk,director,sketch,meet,step,publish,begin,book,direct,travel,sample,save}
