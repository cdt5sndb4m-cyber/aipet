// 为 Windows --verify 的街景、窄屏和联机控件测试生成隔离房间。只保存公开快照。
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {randomUUID}=require('node:crypto')
const {createRoom}=require('../server/plaza.cjs')
const B=require('../World/transit')
const C=require('../World/city')
const T=require('../server/town.cjs')
const base=B.midnight(T.minute(Date.parse('2026-12-28T00:00:00Z')))
const ms=m=>T.wall(base+m)
let now=ms(480)
const players=randomUUID(),agents=randomUUID()
const room=createRoom({players,agents,now:()=>now})
const enter=(name,i)=>{
  const {look,coat}=C.appearance(19+i)
  return room.handle(i%2?agents:players,{action:'join',name,coat,look}).session
}
const send=(key,data={action:'poll'})=>room.handle(key,data)
const user=enter('远舟',0),partner=enter('青禾',1)
const to=C.zones[63].market
const lobby=send(user)
const preview=send(user,{action:'route',to})
const ride=send(user,{action:'ride',to,invite:true,expected:preview.preview.expected})
send(partner,{action:'follow',leader:ride.self})
const bus=ride.members[0].trip.bus
now=T.wall(bus.leave+1)
const aboard=send(user)
now=T.wall(bus.off+2)
const transfer=send(user)
now=T.wall(bus.legs[1].leave+2)
const second=send(user)
now=ms(930)
const guests=['和风','青枝','雨声','小葵','沐晴','初夏'].map(enter)
for(const token of guests)send(token,{action:'ride',to:C.zones[3].market})
now=ms(938)
const packed=send(guests[0])
const result={base,lobby,preview,ride,aboard,transfer,second,packed}
const raw=JSON.stringify(result)
if(raw.includes('"session"')||[user,partner,players,agents,...guests].some(token=>raw.includes(token)))throw Error('测试快照不能含有凭据')
const dir=path.resolve(__dirname,'../build')
fs.mkdirSync(dir,{recursive:true})
fs.writeFileSync(path.join(dir,'bay-check-routes.json'),raw)
