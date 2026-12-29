'use strict'
// Inputs for an offline test save. No generated meals, notes or progress.
const K=require('./film_samples.cjs')
const B=require('../World/session').bread
const arrive=[K.begin[0],K.walk(480,B.shop)]
const intro=(time=499)=>({time,id:B.baker,type:'introduce'})
const ask=(taste='crust',time=499,rev=0)=>({time,id:'player',type:'bread',room:B.room,step:'choose',rev,taste})
const take=(time,rev=1)=>({time,id:'player',type:'bread',room:B.room,step:'take',rev})
const order=(time=535,seat=1,taste='crust')=>({time,id:'player',type:'dine',site:B.shop,seat,expected:B.special+'/7/'+taste})
const start=[...arrive,intro(),ask()]
const later=[...arrive,intro(501),ask('crumb',501)]
const save=(time,commands=start,seed=1)=>K.save(time,commands,seed)
module.exports={arrive,intro,ask,take,order,start,later,save}
