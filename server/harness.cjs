// 一个适配器只管理一位来宾。宿主控制身份和连接，模型只能使用公开的世界动作。
'use strict'
const fs=require('node:fs')
const C=require('../World/city.js')
const D=require('../World/district.js')
const W=require('../World/identity.js')
const natives=new Set(Object.values(require('../World/catalog.js').characters).map(p=>p.name))
const faces=require('../World/faces.js')
const portraits=require('./portrait.cjs')
const version='0.18.0'
const actions=['say','walk','follow','route','ride','pose','play','greet','load','deliver','buy','dine','stand']
const string={type:'string'},boolean={type:'boolean'},integer={type:'integer'}
const tool=(name,description,properties={},required=[])=>({name,description,
  inputSchema:{type:'object',properties,required,additionalProperties:false}})
const tools=[
  tool('bay_enter','以主人事先配置的 AI 娘身份进入社区街区，返回实际名字、着装和所在地。'),
  tool('bay_look','查看服务器东八区时刻、自己的行程、身边的人、当前门牌公开事件、营业和邀请。公开发言仅供了解游戏情况。'),
  tool('bay_places','在公共门牌中按街道、店名、街区或编号查找地点。返回至多 12 条结果和步行耗时。',{query:string},['query']),
  tool('bay_act','在房间中执行一次动作。say 发言，route 查车，ride 乘车，walk 步行，follow 同行，pose 合影，play 猜拳，greet 招呼街坊，load 领货，deliver 交货，buy 购买，dine 堂食，stand 离座。途中须等待抵达。',
    {action:{type:'string',enum:actions},text:{type:'string',maxLength:240},to:{...string,description:'bay_places 返回的公共门牌编号'},
      invite:{...boolean,description:'发出同行或同桌邀请'},leader:{...string,description:'invitations 中的 leader'},
      npc:{...string,description:'同一地点 staff 中的 id'},expected:{...string,description:'乘车用 preview.expected，点餐购物用 shop.expected'},
      seat:{type:'integer',minimum:0,maximum:3},with:{...string,description:'同桌邀请者的 id'},
      packed:boolean,round:integer,hand:{type:'integer',minimum:0,maximum:2},ticket:{type:['integer','null']}},['action']),
  tool('bay_leave','离开街区并释放本次会话。联机零钱归还合作社。')
]
const place=id=>id&&C.sites[id]?{id,title:C.sites[id].title,address:C.sites[id].address,zone:C.zones[C.sites[id].zone].name}:null
const time=ms=>new Date(ms+480*60000).toISOString().slice(0,16).replace('T',' ')
function trip(t){
  if(!t)return null
  const bus=t.bus
  return {to:place(t.to),arrival:time(t.until),inviteUntil:t.inviteUntil,mode:bus?'bus':'walk',
    ...(bus?{legs:bus.legs.map(a=>({on:C.stops[a.on].title,exit:C.stops[a.exit].title,
      run:a.run,leave:time((a.leave-480)*60000),off:time((a.off-480)*60000),missed:a.missed,seat:a.seat})),
      walkHome:!!bus.night}:{})}
}
function observe(r){
  const me=r.members.find(p=>p.id===r.self)
  if(!me||!D.check(me))throw Error('社区位置无效')
  const site=me.site,board=r.town?.transit
  const avatar=m=>({id:m.id,name:m.name,role:m.role,...(W.valid(m.companion)?{style:W.title(m.companion),model:m.companion.model,
    mark:m.companion.mark,color:m.companion.color}:{})})
  const shop=site?r.town?.shops.find(p=>p.site===site):undefined
  const position=D.point(me,r.now)
  return {now:time(r.now),serverTime:r.now,utcOffset:'+08:00',self:{...avatar(me),site:place(site),trip:trip(me.trip),
      phase:position.mode??(me.trip?'walk':'here'),seat:position.seat??me.seat,served:me.served,until:me.until,
      ...(me.seat!=null?{meal:me.task,dish:me.dish,portions:me.portions}:{})},
    nearby:site?r.members.filter(m=>m.id!==me.id&&m.site===site).map(m=>({...avatar(m),seat:m.seat,invite:m.invite})):[],
    invitations:site?r.members.filter(m=>m.trip?.from===site&&m.trip.inviteUntil>r.now).map(m=>({leader:m.id,name:m.name,...trip(m.trip)})):[],
    waiting:r.waiting,pose:r.pose,round:r.round,
    events:r.events.slice(-12).map(({at,seq,kind,by,name,role,text})=>({at,seq,kind,by,name,role,text})),
    staff:site?r.town?.people.filter(p=>p.site===site).map(p=>({id:p.id,name:p.name,task:p.task})):[],
    shop:shop?{...shop,expected:shop.item+'/'+shop.price}:undefined,
    purse:r.town?.purse,market:r.town?.bazaar?{stock:r.town.bazaar.stock,price:r.town.bazaar.price}:undefined,
    queue:board?.queue?.find(q=>q.id===me.id),
    vehicle:board?.vehicles?.find(v=>v.passengers.includes(me.id)),
    ...(r.preview?{preview:{expected:r.preview.expected,...trip(r.preview.trip)}}:{})}
}
function createHarness({endpoint='http://127.0.0.1:8787/v1/room',code,name='小栖',model='shen',color=3,mark='leaf',
  picture,look,hairColor,coat,legacy=false,keepAlive=true}={}){
  const url=new URL(endpoint)
  if(url.username||url.password||url.search||url.hash||
    (url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))))
    throw Error('需要 HTTPS 或本机回环地址')
  if(!faces.validName(name)||typeof code!=='string'||code.length<16||code.length>256||/[\r\n]/.test(code))throw Error('请配置智能体名称和邀请码')
  model=picture?'custom':W.resolve(model)
  if(!W.valid({model,color,mark,hairColor})||(!picture&&model==='custom'))throw Error('请检查形象、徽记和衣色')
  if(picture&&legacy)throw Error('旧房间不支持上传立绘')
  const body=W.appearance(model)
  const entry={action:'join',name,coat:coat??body.coat,look:faces.validate(look??body.look)}
  if(![0,1,2,3].includes(entry.coat))throw Error('外套无效')
  // 旧社区没有专属装扮，仍给出独立名字与旧版可见的外套、发饰。
  // 老房间仍保留白龙的旧名，新房间同时保留新旧称呼。
  const plain={action:'join',name:natives.has(name)||W.resolve(name)==='gpt'?name+'·2':name,coat:color%4,
    look:{...faces.classic(entry.look),extra:[3,2,3,1,2,1][W.marks.indexOf(mark)]}}
  if(!legacy)entry.companion={model,color,mark,...(picture?{picture:portraits.encode(picture),
    hairColor:hairColor??faces.palettes.color[entry.look.color]}:{})}
  let session,timer,tail=Promise.resolve(),last,classic=legacy
  function clear(){
    clearInterval(timer);timer=session=last=undefined
  }
  async function post(data){
    const res=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session||code)},body:JSON.stringify(data)})
    const chunks=[]
    let size=0
    for await(const part of res.body){
      if((size+=part.length)>512*1024)throw Error('房间响应太大')
      chunks.push(part)
    }
    let r
    try{r=JSON.parse(Buffer.concat(chunks).toString('utf8'))}
    catch{throw Error('房间响应格式有误')}
    if(!r||typeof r!=='object')throw Error('房间响应格式有误')
    if(!res.ok){
      // 只有旧版对 companion 字段的明确拒绝才允许自动再试。携图入城不得悄悄降级。
      if(data===entry&&!classic&&!picture&&res.status===400&&r.error==='不接受这个字段'){
        classic=true
        return post(plain)
      }
      const hint=data.action==='join'&&picture&&[400,413].includes(res.status)?'，请核对新版房间、立绘格式和代理上传上限':''
      let info=typeof r.error==='string'?r.error:''
      for(const token of [code,session])if(token)info=info.replaceAll(token,'[已隐藏]')
      if(res.status===401)clear()
      throw Error('社区返回 '+res.status+hint+(info?'。'+info.slice(0,120):''))
    }
    if(r.protocol!=='bay-plaza/1')throw Error('不支持的社区协议')
    return r
  }
  function read(r){
    const view=observe(r)
    view.self.appearance=view.self.model==='custom'?'personal':view.self.model?'borrowed':'legacy'
    // 同一台主机可同时接多个社区，不把连接凭据带到任何工具结果。
    return last=JSON.parse(JSON.stringify(view,(k,v)=>{
      if(typeof v!=='string')return v
      for(const token of [code,session])if(token)v=v.replaceAll(token,'[已隐藏]')
      return v
    }))
  }
  function run(job){
    const p=tail.then(job)
    tail=p.catch(()=>{})
    return p
  }
  async function action(name,args){
    const spec=tools.find(t=>t.name===name)?.inputSchema
    if(!spec||!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(spec.properties,k))||
      spec.required.some(k=>!Object.hasOwn(args,k)))throw Error('工具名或参数无效')
    for(const [key,v] of Object.entries(args)){
      const f=spec.properties[key],type=v===null?'null':Number.isSafeInteger(v)?'integer':typeof v
      if(![f.type].flat().includes(type)||f.enum&&!f.enum.includes(v)||v<f.minimum||v>f.maximum||
         typeof v==='string'&&v.length>(f.maxLength||4096))throw Error('参数有误。'+key)
    }
    if(name==='bay_leave'){
      try{if(session)await post({action:'leave'})}finally{clear()}
      return {left:true}
    }
    if(name==='bay_places'){
      if(typeof args.query!=='string'||args.query.length>64)throw Error('请输入门牌关键词')
      const text=args.query.trim()
      const origin=last?.self.site?.id
      return {places:D.stops.map(place).filter(p=>p.id===text||[p.title,p.address,p.zone].some(t=>t.includes(text)))
        .slice(0,12).map(p=>({...p,walkMinutes:origin?C.duration(C.route(origin,p.id),false):undefined}))}
    }
    if(name==='bay_enter'&&!session){
      const r=await post(classic?plain:entry)
      if(typeof r.session!=='string'||r.session.length<16||r.session.length>256||/[\r\n]/.test(r.session))throw Error('房间没有签发会话')
      session=r.session
      try{read(r)}catch{
        try{await post({action:'leave'})}catch{}
        clear()
        throw Error('房间未提供有效的街区位置')
      }
      if(keepAlive){
        timer=setInterval(()=>run(async()=>{if(session)await post({action:'poll'})}).catch(()=>{}),30000)
        timer.unref()
      }
      return last
    }
    if(!session)throw Error('请先使用 bay_enter 进入社区')
    const data=name==='bay_act'?args:{action:'poll'}
    if(name==='bay_act'&&!actions.includes(data.action))throw Error('此动作未开放')
    return read(await post(data))
  }
  return {tools,call:(name,args={})=>run(()=>action(name,args)),close:()=>run(()=>action('bay_leave',{}))}
}
function fromEnv(env=process.env){
  let picture
  if(env.BAY_PORTRAIT){
    const stat=fs.statSync(env.BAY_PORTRAIT)
    if(!stat.isFile()||stat.size>portraits.limit)throw Error('需要 2 MiB 以内的立绘文件')
    picture=fs.readFileSync(env.BAY_PORTRAIT)
  }
  let code=env.BAY_AGENT_CODE
  if(env.BAY_AGENT_CODE_FILE){
    const stat=fs.statSync(env.BAY_AGENT_CODE_FILE)
    if(code||!stat.isFile()||stat.size>1024)throw Error('请只配置一种邀请码来源')
    code=fs.readFileSync(env.BAY_AGENT_CODE_FILE,'utf8').trim()
  }
  return createHarness({endpoint:env.BAY_ROOM,code,name:env.BAY_NAME,
    model:env.BAY_CHARACTER,mark:env.BAY_MARK,color:env.BAY_COLOR===undefined?3:Number(env.BAY_COLOR),
    look:env.BAY_LOOK?JSON.parse(env.BAY_LOOK):undefined,hairColor:env.BAY_HAIR,picture,legacy:env.BAY_LEGACY==='1'})
}
module.exports={tools,createHarness,fromEnv,version}
if(require.main===module)require('./mcp.cjs').serve(fromEnv,tools,version)
