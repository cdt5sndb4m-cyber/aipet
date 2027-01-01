// One private room per process. No account database and no access to local saves.
'use strict'
const http=require('node:http')
const {randomBytes}=require('node:crypto')
const D=require('../World/district.js')
const B=require('../World/transit.js')
const {sites}=require('../World/city.js')
const T=require('./town.cjs')
const {openWorld,lockWorld}=require('./world-store.cjs')
const faces=require('../World/faces.js')
const wardrobe=require('./wardrobe.cjs')
const portraits=require('./portrait.cjs')
const {result,hands}=require('../World/social.js')
const token=()=>randomBytes(24).toString('base64url')
const protocol='bay-plaza/1'
const ttl=90000
function fail(status,message){throw Object.assign(new Error(message),{status})}
function fields(data,list){
  if(Object.keys(data).some(k=>!list.includes(k)&&k!=='action'))fail(400,'不接受这个字段')
}
function createRoom({players,agents,now=Date.now,file}){
  if(![players,agents].every(v=>typeof v==='string'&&v.length>=16)||players===agents)
    throw Error('请分别提供两个不同的、至少 16 字符的入场码')
  const world=openWorld(file,now()),town=world.state
  const members=new Map()
  // 只为有人来过的门牌分配聊天和互动状态。所有站点都由 D.valid 验证。
  const blocks=new Map()
  function blockAt(site){
    if(!blocks.has(site))blocks.set(site,{events:[],round:1,waiting:null,pose:null})
    return blocks.get(site)
  }
  let next=0
  const profile=({id,name,role,look,coat,companion})=>({id,name,role,look:{...look},coat,
    ...(companion?{companion:{...companion}}:{})})
  function emit(site,kind,text,extra={}){
    const events=blockAt(site).events
    events.push({seq:++next,at:now(),site,kind,text,...extra})
    if(events.length>50)events.shift()
    return next
  }
  function clearOffers(p){
    const block=blocks.get(p.site)
    if(block?.waiting?.id===p.id){block.waiting=null;block.round++}
    if(block?.pose?.id===p.id)block.pose=null
  }
  function refreshRiders(){
    for(const p of members.values())if(p.claim&&town.groceries.transit.tickets.includes(p.claim)){
      const trip=B.resolve(town.groceries,p.route,p.claim)
      p.trip=D.ride(trip,p.trip.since,p.trip.inviteUntil!==null)
    }
  }
  function remove(key,time){
    const p=members.get(key)
    clearOffers(p)
    if(p.order)T.stand(town,p.order)
    if(p.cash){town.credit-=p.cash;town.fund+=p.cash}
    if(p.cargo)T.returnCargo(town)
    if(p.claim)B.release(town.groceries,p.claim,D.minutes(time))
    if(p.cash||p.order||p.cargo||p.claim)world.save()
    members.delete(key)
    if(p.claim)refreshRiders()
    if(p.site)emit(p.site,'leave',p.name+'离开了',{by:p.id})
  }
  function expire(time=now()){
    const evening=B.midnight(town.minute)+B.decision
    if(town.minute<evening&&T.minute(time)>=evening&&town.groceries.transit.tickets.length){
      world.tick(T.wall(evening))
      refreshRiders()
    }
    world.tick(time)
    refreshRiders()
    for(const [key,p] of members){
      if(p.order&&town.minute>=p.order.until){
        delete p.order;delete p.invite;delete p.beside
        emit(p.site,'table',p.name+'吃完起身了',{by:p.id})
      }
      // 手机切到后台可能不再轮询。已经出发的人保留至预计抵达后的宽限期。
      const deadline=Math.max(p.seen,p.trip?.until||0)+ttl
      if(time>=deadline){remove(key,time);continue}
      if(p.trip&&time>=p.trip.until){
        const at=p.trip.until
        if(p.claim){
          B.release(town.groceries,p.claim,D.minutes(at))
          delete p.claim;delete p.route
          world.save()
        }
        p.site=p.trip.to;p.trip=null;p.seen=at
        emit(p.site,'arrive',p.name+'到了'+sites[p.site].title,{by:p.id,at})
      }
    }
    for(const [id,b] of blocks){
      if(b.waiting&&time>=b.waiting.until){
        b.waiting=null;b.round++
        emit(id,'end','上一局没有人应战，已经结束。')
      }
      if(b.pose&&time>=b.pose.until)b.pose=null
    }
  }
  function route(p,to,time){
    if(!D.valid(to)||to===p.site)fail(400,'请选择另一个公共门牌')
    if(sites[p.site].zone===sites[to].zone)fail(409,'同一街区请步行')
    const plan=B.plan(p.site,to,D.minutes(time))
    if(!plan)fail(409,'已赶不上全程公交，请选择步行')
    return plan
  }
  function ride(p,data,time){
    fields(data,['to','expected','invite'])
    if(data.invite!==undefined&&typeof data.invite!=='boolean')fail(400,'同行选项无效')
    const plan=route(p,data.to,time)
    if(data.expected!==undefined&&data.expected!==B.code(plan))fail(409,'班次已变，请刷新路线')
    p.claim=B.book(town.groceries,plan)
    p.route=plan
    clearOffers(p)
    emit(p.site,'ride',p.name+(data.invite?'邀请大家乘车去':'乘车去')+sites[plan.to].title,
      {by:p.id,to:plan.to,inviteUntil:data.invite?time+60000:null})
    p.site=null;p.trip=D.ride(plan,time,data.invite)
    refreshRiders()
    world.save()
  }
  function walk(p,data,time){
    let to=data.to,invite=false
    if(data.action==='follow'){
      fields(data,['leader'])
      const leader=[...members.values()].find(m=>m.id===data.leader)
      const t=leader?.trip
      if(!t||t.from!==p.site||t.inviteUntil===null||time>=t.inviteUntil)fail(409,'同行邀请已失效')
      if(t.bus)return ride(p,{to:t.to},time)
      to=t.to
    }else{
      fields(data,['to','invite'])
      if(data.invite!==undefined&&typeof data.invite!=='boolean')fail(400,'同行选项无效')
      invite=data.invite===true
    }
    if(!D.valid(to)||to===p.site)fail(400,'请选择另一个公共门牌')
    const trip=D.trip(p.site,to,time,invite)
    clearOffers(p)
    emit(p.site,'walk',p.name+(invite?'邀请大家一起去':'出发去')+sites[to].title,
      {by:p.id,to,inviteUntil:trip.inviteUntil})
    p.site=null;p.trip=trip
  }
  // 一人直达不推动整个房间，也不创建同行邀请或占用公交座位。
  function direct(p,data){
    fields(data,['from','to'])
    if(data.from!==p.site)fail(409,'你的位置已变化，请重新选择目的地')
    const to=data.to
    if(!D.valid(to)||to===p.site)fail(400,'请选择另一个公共门牌')
    clearOffers(p)
    emit(p.site,'walk',p.name+'去了'+sites[to].title,{by:p.id,to,inviteUntil:null})
    p.site=to
    emit(to,'arrive',p.name+'到了'+sites[to].title,{by:p.id})
  }
  function play(p,data,time){
    fields(data,['hand','round'])
    const b=blocks.get(p.site),a=b.waiting
    if(![0,1,2].includes(data.hand)||!Number.isSafeInteger(data.round))fail(400,'出拳无效')
    if(data.round!==b.round)fail(409,'这一局已结束')
    if(a?.id===p.id)fail(409,'已经出拳，请等待另一位参加者')
    if(!a){
      b.waiting={id:p.id,name:p.name,until:time+60000,hand:data.hand}
      emit(p.site,'offer',p.name+'邀请大家猜拳',{by:p.id})
    }else{
      const w=result(a.hand,data.hand)
      emit(p.site,'play',a.name+'出'+hands[a.hand]+'，'+p.name+'出'+hands[data.hand]+'。'+
        (w===0?'平手！':(w===1?a.name:p.name)+'赢了！'),{pair:[a.id,p.id],round:b.round,winner:w===0?null:w===1?a.id:p.id})
      b.waiting=null;b.round++
    }
  }
  function pose(p,data,time){
    fields(data,['ticket'])
    const b=blocks.get(p.site)
    if(data.ticket===null&&!b.pose){
      const ticket=emit(p.site,'pose',p.name+'邀请一位街坊合影',{by:p.id})
      b.pose={id:p.id,ticket,until:time+60000}
      return
    }
    if(!b.pose||data.ticket!==b.pose.ticket||b.pose.id===p.id)fail(409,'请刷新后确认合影邀请')
    const a=[...members.values()].find(m=>m.site===p.site&&m.id===b.pose.id)
    if(!a)fail(409,'对方已经离开')
    emit(p.site,'photo',a.name+'和'+p.name+'在'+sites[p.site].title+'拍了合影',{sitters:[profile(a),profile(p)]})
    b.pose=null
  }
  function neighbor(p){
    if(!p.order)return
    return [...members.values()].find(m=>m.order&&m.site===p.site&&m.order.seat===(p.order.seat^1)&&
      (m.beside===p.id||p.beside===m.id))
  }
  function sit(p,data){
    fields(data,['seat','packed','invite','with','expected'])
    if(!Number.isInteger(data.seat)||data.seat<0||data.seat>3||
        [data.packed,data.invite].some(v=>v!==undefined&&typeof v!=='boolean'))fail(400,'请确认餐位和餐食')
    const host=[...members.values()].find(m=>m.order&&m.site===p.site&&m.order.seat===(data.seat^1))
    if(data.with!==undefined&&(!host?.invite||host.id!==data.with||host.order.until<=town.minute+1))
      fail(409,'拼桌邀请已失效')
    if(host&&!host.invite)fail(409,'这位来宾没有邀请拼桌')
    const line=T.dine(town,p,data.seat,data.packed===true,data.expected)
    p.invite=data.invite===true
    if(host)p.beside=host.id
    clearOffers(p)
    world.save()
    emit(p.site,'table',p.name+line+(host?'和'+host.name+'一起吃饭。':p.invite?'欢迎来拼桌。':''),{by:p.id})
  }
  function handle(key,data){
    if(!data||typeof data!=='object'||Array.isArray(data))fail(400,'请求无效')
    const time=now()
    expire(time)
    let member=members.get(key),preview
    if(data.action==='join'){
      fields(data,['name','look','coat','companion','fashion','frames'])
      if(data.frames!==undefined&&(data.frames!==1||data.fashion!==1))fail(400,'外形选项无效')
      if(data.fashion!==undefined&&data.fashion!==1)fail(400,'穿搭选项无效')
      const role=key===agents?'agent':key===players?'player':null
      if(!role)fail(401,'邀请码无效')
      if(members.size>=24)fail(409,'街区满员了')
      const {name,coat}=data
      if(!faces.validName(name)||!Number.isInteger(coat)||coat<0||coat>=(data.fashion?faces.options.coat.length:4))fail(400,'角色信息无效')
      const active=[...members.values()]
      if(data.companion!==undefined&&role!=='agent')fail(403,'专属形象需要智能体邀请码')
      if(data.companion===undefined&&wardrobe.taken(name,active))fail(409,'这个名字在街区已有人使用')
      let look
      try{look=faces.validate(data.look)}catch{fail(400,'角色外观无效')}
      member={id:token().slice(0,16),name,role,look,coat,site:D.start,trip:null,seen:time,last:null,cash:0,cargo:false,goods:[]}
      if(look.frame!==undefined&&!data.frames)fail(400,'外形选项无效')
      if(data.fashion){
        if(look.bottom===undefined)fail(400,'角色外观无效')
        member.fashion=true
        member.frames=data.frames===1
      }
      if(data.companion!==undefined){
        try{Object.assign(member,wardrobe.reserve(data,active))}
        catch(e){fail(400,e.message)}
      }
      key=token()
      members.set(key,member)
      emit(member.site,'join',member.name+'来到了老城钟楼',{by:member.id})
    }else{
      if(!member)fail(401,'会话已结束，请重新加入')
      member.seen=time
      if(data.action==='portrait'){
        fields(data,['id'])
        const guest=[...members.values()].find(m=>m.id===data.id)
        if(!guest?.picture)fail(404,'来宾已离开或没有自带立绘')
        return {protocol,id:guest.id,picture:guest.picture}
      }
      if(data.action==='leave'){
        fields(data,[])
        remove(key,time)
        return {protocol,left:true}
      }
      if(data.action==='poll')fields(data,[])
      else if(data.action==='route'){
        fields(data,['to'])
        if(member.trip||member.order)fail(409,'请先抵达或离座')
        const plan=route(member,data.to,time)
        preview={expected:B.code(plan),trip:D.ride(B.predict(town.groceries,plan),time)}
      }else {
        if(member.last!==null&&time-member.last<1200)fail(429,'稍等一下再发送')
        if(member.trip)fail(409,member.trip.bus?'公交行程中，请抵达后再互动':'步行中，请抵达后再互动')
        if(member.order&&!['say','greet','stand'].includes(data.action))fail(409,'你还在用餐，请先离座')
        if(data.action==='dine')sit(member,data)
        else if(data.action==='stand'){
          fields(data,[])
          if(!member.order)fail(409,'你还没有入座')
          T.stand(town,member.order)
          delete member.order;delete member.invite;delete member.beside
          world.save()
          emit(member.site,'table',member.name+'提前离座了',{by:member.id})
        }
        else if(data.action==='direct')direct(member,data)
        else if(data.action==='ride')ride(member,data,time)
        else if(data.action==='walk'||data.action==='follow')walk(member,data,time)
        else if(data.action==='pose')pose(member,data,time)
        else if(data.action==='play')play(member,data,time)
        else if(['load','deliver','buy'].includes(data.action)){
          fields(data,data.action==='buy'?['expected']:[])
          const text=T.trade(town,member,data.action,data.expected)
          world.save()
          emit(member.site,'trade',member.name+text,{by:member.id})
        }else if(data.action==='greet'){
          fields(data,['npc'])
          const reply=T.greet(town,member,data.npc)
          emit(member.site,'greet',member.name+'打了个招呼。'+reply,{by:member.id})
        }else if(data.action==='say'){
          fields(data,['text'])
          if(typeof data.text!=='string'||!data.text.trim()||data.text.length>240)fail(400,'消息需要 1 到 240 个字符')
          emit(member.site,'say',data.text.trim(),{by:member.id,name:member.name,role:member.role})
        }else fail(400,'未知操作')
        member.last=time
      }
    }
    const b=blocks.get(member.site)
    // 旧客户端不能识别分层字段。给它的快照与合影投影到旧格式，不修改在场者或历史记录。
    const visible=p=>{
      const data=profile(p)
      if(!member.frames)delete data.look.frame
      if(!member.fashion)Object.assign(data,faces.basic(p))
      if(member.look.iris===undefined&&p.look.iris!==undefined)data.look=faces.classic(p.look)
      else if(member.look.bottom===undefined&&p.look.bottom!==undefined)data.look=faces.previous(p.look)
      return data
    }
    const events=(b?.events||[]).map(e=>e.kind==='photo'?{...e,sitters:e.sitters.map(visible)}:e)
    return {protocol,now:time,self:member.id,...(data.action==='join'?{session:key}:{}),
      district:1,direct:true,...(preview?{preview}:{}),town:T.snapshot(town,member,[...members.values()],time),
      members:[...members.values()].map(p=>({...visible(p),site:p.site,trip:p.trip&&structuredClone(p.trip),
        ...(p.order?{...T.sitting(town,p,neighbor(p)),invite:p.invite}:{} )})),
      round:b?.round??0,waiting:b?.waiting?{id:b.waiting.id,until:b.waiting.until}:null,
      pose:b?.pose?{...b.pose}:null,events}
  }
  return {handle,expire}
}
function createServer(options){
  const room=createRoom(options)
  let paused=false
  const cleanup=setInterval(()=>{
    try{room.expire();paused=false}
    catch(e){if(!paused)console.error('联机街区暂停。',e.message);paused=true}
  },15000)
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
      // 只有持智能体入场码的初次入场可以携带立绘。其余动作仍限 4 KiB。
      const max=key===options.agents?4*Math.ceil(portraits.limit/3)+4096:4096
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>max){reply(413,{error:'请求太大'});return}
        chunks.push(chunk)
      }
      const body=JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if(size>4096&&(body?.action!=='join'||body?.companion?.model!=='custom'||
        typeof body.companion.picture!=='string'||size-body.companion.picture.length>4096))fail(413,'请求太大')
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
  const path=require('node:path')
  const file=path.join(process.env.BAY_DATA_DIR||path.resolve(__dirname,'../data'),'bay-town.json')
  process.once('exit',lockWorld(file))
  const server=createServer({players,agents,tls,file})
  server.listen(port,host,()=>{
    console.log('BayTown · '+(tls?'https':'http')+'://'+host+':'+port+'/v1/room')
    if(!process.env.BAY_PLAYER_CODE)console.log('本次玩家邀请码 '+players)
    if(!process.env.BAY_AGENT_CODE)console.log('本次智能体邀请码 '+agents)
  })
}
