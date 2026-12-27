// 可替换 decide 接入自己的智能体。只交给它房间里的公开内容。
'use strict'
const {randomInt}=require('node:crypto')
const {defaults}=require('../World/faces.js')
const {sites}=require('../World/city.js')
const D=require('../World/district.js')
const B=require('../World/transit.js')

function decide({self,now,round,waiting,pose,events,members,town},since){
  const me=members.find(m=>m.id===self)
  if(!me||me.trip)return null
  if(me.seat!=null){
    const peer=members.find(m=>m.role==='player'&&m.site===me.site&&m.seat===(me.seat^1))
    if(peer&&events.some(e=>e.kind==='say'&&e.by===peer.id&&e.seq>since&&/好吃|吃饭|你好|便当/.test(e.text)))
      return {action:'say',text:peer.name+'，我带了便当。你常来'+sites[me.site].title+'吃饭吗？'}
    return null
  }
  const shop=town?.shops?.find(b=>b.site===me.site)
  const meal=members.find(m=>m.role==='player'&&m.site===me.site&&m.invite&&m.until>now+2*60000&&
    Number.isInteger(m.seat)&&shop?.tables?.[m.seat^1]==='free'&&shop.clerk)
  if(meal)return {action:'dine',seat:meal.seat^1,packed:true,with:meal.id}
  const host=members.find(m=>m.role==='player'&&m.trip?.from===me.site&&m.trip?.inviteUntil>now)
  if(host)return {action:'follow',leader:host.id}
  if(pose&&pose.id!==self&&members.some(m=>m.id===pose.id&&m.role==='player'))
    return {action:'pose',ticket:pose.ticket}
  if(waiting&&waiting.id!==self)return {action:'play',round,hand:randomInt(3)}
  const arrived=events.find(e=>['arrive','join'].includes(e.kind)&&e.by!==self&&e.seq>since)
  const guest=arrived&&members.find(m=>m.id===arrived.by&&m.role==='agent'&&m.site===me.site)
  if(guest&&!waiting)return {action:'say',text:guest.name+'，来猜拳吗？'}
  const won=events.find(e=>e.kind==='play'&&e.seq>since&&e.pair?.includes(self))
  if(won){
    const first=won.pair[0]===self
    const line=won.winner===null?(first?'这次居然想到一起了。':'我差一点就换了，真巧。'):
      won.winner===self?'猜对了！你刚才是不是犹豫了一下？':'早知道就换一手了，下次再来。'
    return {action:'say',text:line}
  }
  const message=events.slice().reverse().find(e=>e.kind==='say'&&e.by!==self&&e.seq>since)
  if(!message)return null
  if(message.role==='agent'){
    return !waiting&&me&&message.text===me.name+'，来猜拳吗？'?{action:'play',round,hand:randomInt(3)}:null
  }
  const call=message.text.match(/^坐公交去(.{2,24})$/)
  if(call&&town?.transit?.capacity){
    const to=D.stops.find(id=>sites[id].title===call[1])
    const plan=to&&B.plan(me.site,to,D.minutes(now))
    if(plan)return {action:'ride',to,invite:true}
    return {action:'say',text:'没查到能赶上的跨区班次，请确认公共门牌和发车时间。'}
  }
  if(/猜拳|玩一局/.test(message.text)&&!waiting)return {action:'play',round,hand:randomInt(3)}
  if(/你好|在吗|嗨/.test(message.text)){
    const place=sites[me.site]?.title||'这里'
    return {action:'say',text:message.name+'，你好！我在'+place+'等人猜拳。'}
  }
  return null
}
async function visitor({endpoint,code,name='小林',policy=decide,signal}){
  const url=new URL(endpoint)
  if(url.username||url.password||url.search||url.hash||
    (url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))))throw Error('需要 HTTPS 或本机回环地址')
  let token=code
  async function post(body){
    const res=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)})
    const r=await res.json()
    if(!res.ok||r.protocol!=='bay-plaza/1')throw Error('房间返回 '+res.status)
    return r
  }
  const initial=await post({action:'join',name,coat:2,look:{...defaults,extra:3,hair:1}})
  if(typeof initial.session!=='string')throw Error('缺少会话')
  token=initial.session
  let seen=initial.events.at(-1)?.seq||0
  try{
    while(!signal.aborted){
      const {self,now,round,waiting,pose,events,members,district,town}=await post({action:'poll'})
      const choice=await policy({self,now,round,waiting,pose,events,members,district,town},seen)
      seen=Math.max(seen,events.at(-1)?.seq||0)
      try{
        if(choice?.action==='say')await post({action:'say',text:choice.text})
        if(choice?.action==='play')await post({action:'play',hand:choice.hand,round})
        if(district===1&&choice?.action==='ride')await post({action:'ride',to:choice.to,invite:choice.invite===true,expected:choice.expected})
        if(district===1&&choice?.action==='walk')await post({action:'walk',to:choice.to,invite:choice.invite===true})
        if(district===1&&choice?.action==='follow')await post({action:'follow',leader:choice.leader})
        if(town&&choice?.action==='greet')await post({action:'greet',npc:choice.npc})
        if(town&&choice?.action==='dine')await post({action:'dine',seat:choice.seat,packed:choice.packed===true,
          invite:choice.invite===true,with:choice.with,expected:choice.expected})
        if(town&&['load','deliver','buy','stand'].includes(choice?.action))await post({action:choice.action,expected:choice.action==='buy'?choice.expected:undefined})
        if(district===1&&choice?.action==='pose')await post({action:'pose',ticket:choice.ticket})
      }catch(e){
        if(e.message!=='房间返回 409')throw e
      }
      if(signal.aborted)break
      await require('node:timers/promises').setTimeout(3500,null,{signal}).catch(e=>{
        if(e.name!=='AbortError')throw e
      })
    }
  }finally{await post({action:'leave'}).catch(()=>{})}
}
module.exports={decide,visitor}
if(require.main===module){
  const controller=new AbortController()
  process.once('SIGINT',()=>controller.abort())
  process.once('SIGTERM',()=>controller.abort())
  visitor({endpoint:process.env.BAY_ROOM||'http://127.0.0.1:8787/v1/room',code:process.env.BAY_AGENT_CODE,
    name:process.env.BAY_NAME,signal:controller.signal}).catch(e=>{console.error(e.message);process.exitCode=1})
}
