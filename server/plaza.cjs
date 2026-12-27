// One private room per process. No account database and no access to local saves.
'use strict'
const http=require('node:http')
const {randomBytes}=require('node:crypto')
const faces=require('../World/faces.js')
const {result,hands}=require('../World/social.js')
const token=()=>randomBytes(24).toString('base64url')
const protocol='bay-plaza/1'
const ttl=90000
function fail(status,message){throw Object.assign(new Error(message),{status})}
function fields(data,list){
  if(Object.keys(data).some(k=>!list.includes(k)&&k!=='action'))fail(400,'不接受这个字段')
}
function createRoom({players,agents,now=Date.now}){
  if(![players,agents].every(v=>typeof v==='string'&&v.length>=16)||players===agents)
    throw Error('请分别提供两个不同的、至少 16 字符的入场码')
  const members=new Map(),events=[]
  let next=0,round=1,waiting=null
  function emit(kind,text,extra={}){
    events.push({seq:++next,at:now(),kind,text,...extra})
    if(events.length>50)events.shift()
  }
  function remove(key){
    const person=members.get(key)
    if(waiting?.id===person.id){waiting=null;round++}
    members.delete(key)
    emit('leave',person.name+'离开了')
  }
  function expire(){
    const time=now()
    for(const [key,p] of members)if(time-p.seen>=ttl)remove(key)
    if(waiting&&time>=waiting.until){waiting=null;round++;emit('end','上一局没有人应战，已经结束。')}
  }
  function handle(key,data){
    if(!data||typeof data!=='object'||Array.isArray(data))fail(400,'请求无效')
    expire()
    const time=now()
    let member=members.get(key)
    if(data.action==='join'){
      fields(data,['name','look','coat'])
      const role=key===agents?'agent':key===players?'player':null
      if(!role)fail(401,'邀请码无效')
      if(members.size>=24)fail(409,'会客厅满员了')
      const {name,coat}=data
      if(!faces.validName(name)||![0,1,2,3].includes(coat))fail(400,'角色信息无效')
      if([...members.values()].some(m=>m.name===name))fail(409,'这个名字在会客厅已有人使用')
      let look
      try{look=faces.validate(data.look)}catch{fail(400,'角色外观无效')}
      member={id:token().slice(0,16),name,role,look,coat,seen:time,last:null}
      key=token()
      members.set(key,member)
      emit('join',name+'来到了钟楼会客厅',{by:member.id})
    }else{
      if(!member)fail(401,'会话已结束，请重新加入')
      member.seen=time
      if(data.action==='leave'){
        fields(data,[])
        remove(key)
        return {protocol,left:true}
      }
      if(data.action==='poll')fields(data,[])
      else {
        if(member.last!==null&&time-member.last<1200)fail(429,'稍等一下再发送')
        if(data.action==='say'){
          fields(data,['text'])
          if(typeof data.text!=='string'||!data.text.trim()||data.text.length>240)fail(400,'消息需要 1 到 240 个字符')
          emit('say',data.text.trim(),{by:member.id,name:member.name,role:member.role})
        }else if(data.action==='play'){
          fields(data,['hand','round'])
          if(![0,1,2].includes(data.hand)||!Number.isSafeInteger(data.round))fail(400,'出拳无效')
          if(data.round!==round)fail(409,'这一局已结束')
          if(waiting?.id===member.id)fail(409,'已经出拳，请等待另一位参加者')
          if(!waiting){
            waiting={id:member.id,name:member.name,until:time+60000,hand:data.hand}
            emit('offer',member.name+'邀请大家猜拳',{by:member.id})
          }else{
            const a=waiting,b=member,w=result(a.hand,data.hand)
            emit('play',a.name+'出'+hands[a.hand]+'，'+b.name+'出'+hands[data.hand]+'。'+
              (w===0?'平手！':(w===1?a.name:b.name)+'赢了！'),{pair:[a.id,b.id],round,winner:w===0?null:w===1?a.id:b.id})
            waiting=null;round++
          }
        }else fail(400,'未知操作')
        member.last=time
      }
    }
    return {protocol,now:time,self:member.id,...(data.action==='join'?{session:key}:{}),
      members:[...members.values()].map(({id,name,role,look,coat})=>({id,name,role,look,coat})),
      round,waiting:waiting&&{id:waiting.id,until:waiting.until},events:events.slice()}
  }
  return {handle,expire}
}
function createServer(options){
  const room=createRoom(options)
  const cleanup=setInterval(room.expire,15000)
  cleanup.unref()
  const listen=options.tls?fn=>require('node:https').createServer(options.tls,fn):fn=>http.createServer(fn)
  const server=listen(async(req,res)=>{
    res.setHeader('Content-Type','application/json; charset=utf-8')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Access-Control-Allow-Origin','*')
    res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type')
    res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
    function reply(status,data){res.writeHead(status);res.end(JSON.stringify(data))}
    try{
      if(req.url!=='/v1/room')fail(404,'路径不存在')
      if(req.method==='OPTIONS'){res.writeHead(204);res.end();return}
      if(req.method!=='POST')fail(405,'请使用 POST')
      const key=/^Bearer ([^\s]+)$/.exec(req.headers.authorization||'')?.[1]
      if(!key)fail(401,'需要入场凭据')
      if(req.headers['content-type']?.split(';')[0]!=='application/json')fail(415,'仅接受 JSON')
      const chunks=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>4096){reply(413,{error:'请求太大'});return}
        chunks.push(chunk)
      }
      const body=JSON.parse(Buffer.concat(chunks).toString('utf8'))
      reply(200,room.handle(key,body))
    }catch(e){reply(e.status||400,{error:e.status?e.message:'请求无效'})}
  })
  server.requestTimeout=10000
  server.on('close',()=>clearInterval(cleanup))
  return server
}
module.exports={createServer,createRoom,protocol}
if(require.main===module){
  const players=process.env.BAY_PLAYER_CODE||token(),agents=process.env.BAY_AGENT_CODE||token()
  const port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1'
  const {BAY_TLS_CERT:cert,BAY_TLS_KEY:key}=process.env
  if(!!key!==!!cert)throw Error('需要同时配置证书和私钥文件')
  const read=require('node:fs').readFileSync
  const tls=key?{key:read(key),cert:read(cert)}:null
  if(!tls&&!['127.0.0.1','localhost','::1'].includes(host))throw Error('对外监听需要配置 TLS，或使用反向代理转发到本机端口')
  const server=createServer({players,agents,tls})
  server.listen(port,host,()=>{
    console.log('BayTown · '+(tls?'https':'http')+'://'+host+':'+port+'/v1/room')
    if(!process.env.BAY_PLAYER_CODE)console.log('本次玩家邀请码 '+players)
    if(!process.env.BAY_AGENT_CODE)console.log('本次智能体邀请码 '+agents)
  })
}
