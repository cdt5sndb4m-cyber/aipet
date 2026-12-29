'use strict'
// These timelines consist entirely of ordinary inputs, with a fixed
// calendar anchor for the browser. Both people keep their own schedules.
const K=require('./film_samples.cjs')
const id='chengxi',other='wandeng',room=K.pier+'_001'
const leave=[K.begin[0],K.walk(688,K.pier)]
const hello=[...leave,...[id,other].map(id=>({type:'introduce',id,time:699}))]
const book=[...hello,{id,type:'invite',place:'pier',minute:735,time:699}]
const join=[...book,{id,time:735,type:'attend'}]
const first={time:744,type:'acquaint',id,other,room,opening:'steps'}
const intro=[...join,first]
const gone=[...intro,K.walk(750,'boli88')]
const save=(minute,seed=77,actions=intro)=>K.save(minute,actions,seed)
function match(time,id,other,site,opening='work'){
  const room=site+'_001'
  return [K.begin[0],K.walk(time-36,site),...[id,other].map(who=>({type:'introduce',id:who,time})),
    {type:'acquaint',id,other,room,time,opening}]
}
module.exports={match,save,id,other,room,leave,hello,book,join,first,intro,gone,walk:K.walk}
