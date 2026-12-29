// Replay ordinary commands in an isolated test save. No device clock or
// live save is modified. Both diners meet in person before sharing a table.
'use strict'
const E=require('../World/session')
const F=require('../World/faces')
const assert=require('node:assert/strict')
const site='tushu20'
function lunch(){
  const base=JSON.parse(E.save(E.real.fresh(2)))
  base.version=18 // The avatar below supplies a frame independently of identity.
  base.timeline.epochDay=Date.parse('2026-12-27T00:00:00Z')/86400000
  const avatar={type:'avatar',name:'远舟',id:'player',time:0,coat:2,
    look:{...F.wardrobe,hair:1,color:2,frame:1,extra:0,brow:0,bottom:2,eye:0}}
  const walk=(time,site)=>({id:'player',type:'depart',time,site})
  const commands=[avatar,walk(493,'chaoxi21'),{type:'introduce',id:'shen',time:585},walk(672,site),
    {id:'player',type:'dine',site,seat:1,time:822}]
  const at=(now,order=true,stand=false)=>{
    const wallTime=(base.timeline.epochDay*1440+now-480)*60000
    const list=order?commands.slice():commands.slice(0,-1)
    if(stand)list.push({id:'player',type:'stand',site,time:834})
    return JSON.stringify({...base,now,wallTime,commands:list})
  }
  const s=E.load(at(824)).state
  assert.equal(s.actors.shen.dining.seat,0)
  assert.equal(s.player.busy.seat,1)
  assert.equal(s.actors.shen.dining.served,824)
  assert.equal(s.player.busy.served,826)
  assert.equal(s.player.room,'tushu20_001')
  return {site,at}
}
function company(){
  const {createRoom}=require('../server/plaza.cjs'),{randomUUID}=require('node:crypto')
  const players=randomUUID(),agents=randomUUID()
  let now=Date.parse('2026-12-27T00:00:00Z')
  const {handle}=createRoom({players,agents,now:()=>now})
  const p=handle(players,{action:'join',name:'客舟',look:F.defaults,coat:0})
  const a=handle(agents,{action:'join',name:'初夏',look:F.defaults,coat:1,companion:{model:'shen',color:2,mark:'leaf'}})
  const call=(m,action,params={})=>handle(m.session,{action,...params})
  const street=call(p,'walk',{to:'boli66',invite:true})
  call(a,'follow',{leader:p.self})
  now=street.members.find(q=>q.id===p.self).trip.until+500
  const area=call(p,'poll')
  call(a,'poll')
  const shop=area.town.shops.find(q=>q.site==='boli66')
  const seat=shop.tables.findIndex((v,i,r)=>v==='free'&&r[i^1]==='free')
  assert.ok(seat>=0)
  call(p,'dine',{seat,packed:true,invite:true})
  call(a,'dine',{seat:seat^1,packed:true,with:p.self})
  const sample={}
  for(let i=1;i<=8;i++){
    now+=60000
    call(p,'poll')
    const state=call(a,'poll')
    if(i===1)sample.both=state
    if(i===8)sample.half=state
  }
  call(p,'stand')
  sample.left=call(a,'poll')
  now+=60000
  call(a,'poll')
  now+=60000
  sample.clear=call(a,'poll')
  return sample
}
module.exports={lunch,company}
