// 社区共享的是公共门前的街道，不读取任何玩家的本地居民、房间或背包。
(function(root){
  'use strict'
  const C=typeof module==='object'?require('./city.js'):root.BayCity
  const B=typeof module==='object'?require('./transit.js'):root.BayTransit
  const minutes=ms=>ms/60000+480
  const start='zhonglou1'
  const stops=Object.keys(C.sites).filter(id=>['shop','facility'].includes(C.sites[id].kind))
  const publicStops=new Set(stops)
  const valid=id=>publicStops.has(id)
  function path(from,to){
    if(!valid(from)||!valid(to)||from===to)throw Error('请选择另一个公共门牌')
    const route=C.route(from,to)
    return {route,minutes:C.duration(route,false),streets:[...new Set(route.points.map(p=>p.street).filter(Boolean))]}
  }
  function trip(from,to,since,invite=false){
    const {minutes}=path(from,to)
    return {from,to,since,until:since+minutes*60000,inviteUntil:invite?since+60000:null}
  }
  function ride(bus,since,invite=false){
    return {from:bus.from,to:bus.to,since,until:(bus.until-480)*60000,inviteUntil:invite?since+60000:null,bus}
  }
  function check(member){
    if(!member.trip)return valid(member.site)
    const t=member.trip
    if(member.site!==null||!valid(t.from)||!valid(t.to)||t.from===t.to||!Number.isSafeInteger(t.since)||t.since<0)return false
    if(t.bus)return (t.inviteUntil===null||t.inviteUntil===t.since+60000)&&B.validRide(t.bus,t.from,t.to,minutes(t.since))&&t.until===(t.bus.until-480)*60000
    return t.until===t.since+path(t.from,t.to).minutes*60000&&(t.inviteUntil===null||t.inviteUntil===t.since+60000)
  }
  function point(member,time){
    if(!check(member))throw Error('无效街区位置')
    if(!member.trip)return C.sites[member.site]
    if(member.trip.bus)return B.phase(member.trip.bus,minutes(time))
    const {from,to,since,until}=member.trip
    return C.point(C.route(from,to),(time-since)/(until-since))
  }
  const api={stops,start,valid,path,trip,ride,minutes,point,check}
  if(typeof module==='object')module.exports=api
  else root.BayDistrict=api
})(globalThis)
