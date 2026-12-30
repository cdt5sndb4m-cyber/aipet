'use strict'
// Construct every walk from regular player commands. The clocks here
// count minutes from a single test epoch, never from a user's profile.
const T=require('./tea_samples.cjs')
const {avatar,walk,buy,stall,save}=T
const tower='dengshou2',pier='chaoxi21'
const close=day=>day*1440+1140
const step=(step,time,ms=1000)=>({time,id:'player',type:'lantern',step,ms,close:close(Math.floor(time/1440))})
const tea=(d=0)=>[avatar,walk(close(d)-66,stall),buy(close(d)-5)]
const road=(d=0)=>[...tea(d),step('join',close(d)-2)]
const window=(d=0)=>[...tea(d),walk(close(d)-2,tower)]
const known=(way='road')=>[avatar,walk(1068,tower),{type:'introduce',id:'wandeng',time:1100},
  walk(1110,stall),buy(1135),way==='window'?walk(1138,tower):step('join',1138)]
const doorstep=[...T.shop,step('join',1140,11900)]
const seen=(path=road(),at=1144,ms=3200)=>[...path,step('look',at,ms)]
const waved=(path=road(),at=1144,ms=19700)=>[...seen(path,at),step('wave',at,ms)]
module.exports={avatar,walk,buy,stall,save,tower,pier,close,step,tea,road,window,known,doorstep,seen,waved}
