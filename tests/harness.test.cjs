'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const os=require('node:os')
const {spawn}=require('node:child_process')
const {randomUUID}=require('node:crypto')
const {createInterface}=require('node:readline')
const {once}=require('node:events')
const {crc32,deflateSync}=require('node:zlib')
const {createServer,createRoom}=require('../server/plaza.cjs')
const {createHarness}=require('../server/harness.cjs')
const {encode,sanitize}=require('../server/portrait.cjs')
const F=require('../World/faces')
const W=require('../World/identity')
const C=require('../World/city')
const T=require('../server/town.cjs')
const names=require('../World/catalog').profiles
const morning=Date.parse('2026-12-27T00:00:00Z')
const join=(name,companion)=>({action:'join',name,companion,look:F.defaults,coat:0})
const poll={action:'poll'}
const as=(id,r)=>r.members.find(p=>p.id===id)
const guest=r=>as(r.self,r)
const fixture=()=>({players:randomUUID(),agents:randomUUID(),now:()=>morning})
// 从头生成一张测试头像，不依赖项目立绘文件。模拟大于普通动作上限的图片。
function avatar(w=64){
  function chunk(name,buf){
    const n=Buffer.alloc(4),crc=Buffer.alloc(4),what=Buffer.from(name)
    n.writeUInt32BE(buf.length)
    crc.writeUInt32BE(crc32(Buffer.concat([what,buf])))
    return Buffer.concat([n,what,buf,crc])
  }
  const h=Buffer.alloc(13)
  h.writeUInt32BE(w);h.writeUInt32BE(64,4);h[8]=8;h[9]=6
  const pixels=Buffer.alloc((w*4+1)*64)
  for(let y=0;y<64;y++)for(let x=0;x<w;x++){
    const o=y*(w*4+1)+1+x*4
    pixels.set([x*7,y*13,(x+y)*11,255],o)
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),
    chunk('tEXt',Buffer.from('Comment\0hidden-metadata')),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))])
}
async function online(t){
  let clock=morning
  const opts={...fixture(),now:()=>clock}
  const server=createServer(opts)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const endpoint='http://127.0.0.1:'+server.address().port+'/v1/room'
  async function send(code,body,status=200){
    const res=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/json'},body:JSON.stringify(body)})
    const out=await res.json()
    assert.equal(res.status,status,out.error)
    return out
  }
  return {...opts,endpoint,send,set:t=>{clock=t}}
}
test('14 款可借形象。24 个同名来宾与本地 AI 娘、店员和其他来宾都能区分',()=>{
  const opts=fixture(),room=createRoom(opts)
  assert.equal(W.models.length,14)
  const entry=join('棠梨',{model:'tangli',color:1,mark:'wheat'})
  assert.throws(()=>room.handle(opts.players,entry),/智能体/)
  for(const bad of [{model:'__proto__'},{model:'../file'},{model:'tangli',mark:'bad'},{model:'tangli',color:-1},
    {model:'tangli',name:'伪装'},{model:'custom',picture:'https://example.com/test.png'},{model:'custom'}])
    assert.throws(()=>room.handle(opts.agents,join('测试',bad)))
  const all=Array.from({length:24},()=>guest(room.handle(opts.agents,entry)))
  assert.equal(new Set(all.map(p=>p.name)).size,24)
  assert.equal(new Set(all.map(p=>W.signature(p.companion))).size,24)
  for(const p of all){
    assert.ok(p.name!=='棠梨'&&p.role==='agent'&&F.validName(p.name))
    assert.ok(W.signature(p.companion)!=='1/wheat')
    assert.equal(p.companion.model,'tangli')
    assert.ok(F.draw(p).includes('data-pin="'+p.companion.mark+'"'))
  }
  assert.throws(()=>room.handle(opts.agents,entry),/满员/)
  for(const k of W.models){
    const r=createRoom(opts),m=guest(r.handle(opts.agents,join(names[k].name,{model:k})))
    assert.notEqual(m.name,names[k].name)
    assert.equal(m.companion.model,k)
    assert.deepEqual(m.look,W.appearance(k).look)
  }
})
test('DS、GPT 等别名只选择外观。社区服保留原角色的名字和形象标识',()=>{
  const opts=fixture(),r=createRoom(opts)
  for(const [label,model] of [['ＤＳ','shen'],['DeepSeek','shen'],['ChatGPT','gpt'],['GPT','gpt'],['小Ｇ','gpt'],['小谷','gpt'],['文心','wenxin'],['元宝','yuanbao'],['Qwen','qwen']]){
    const p=guest(r.handle(opts.agents,join(label,{model:label})))
    assert.equal(p.companion.model,model)
    assert.notEqual(p.name,label)
    assert.equal(W.resolve(label),model)
    assert.ok(F.validName(p.name))
  }
  assert.throws(()=>r.handle(opts.agents,join('路人甲',{model:'ds/../../file'})))
})
test('两位妹妹的原名在社区保留，不增加可借形象或改动已入场的来宾',()=>{
  const {characters,sisters}=require('../World/catalog')
  const opts=fixture(),room=createRoom(opts)
  assert.deepEqual(sisters.map(p=>p.id).sort(),['qianqian','wenwen'])
  for(const {name} of Object.values(characters)){
    assert.throws(()=>room.handle(opts.players,join(name)),/名字在街区已有人使用/)
  }
  for(const {id,name} of sisters){
    assert.equal(W.validModel(id),false)
    assert.throws(()=>room.handle(opts.agents,join('试衣',{model:id})),/内置形象/)
    const first=room.handle(opts.agents,join(name,{model:'qwen'}))
    assert.equal(guest(first).name,name+'·2')
    assert.equal(guest(room.handle(opts.agents,join(name,{model:'qwen'}))).name,name+'·3')
    assert.equal(guest(room.handle(first.session,poll)).name,name+'·2')
  }
})
test('旧房间的手动进入和自动兼容都避开妹妹原名',async t=>{
  const opts=fixture(),room=createRoom(opts)
  const sent=[]
  t.mock.method(globalThis,'fetch',async(_,request)=>{
    const data=JSON.parse(request.body)
    if(data.action==='join')sent.push(data.name)
    if(data.companion)return Response.json({error:'不接受这个字段'},{status:400})
    return Response.json(room.handle(request.headers.Authorization.slice(7),data))
  })
  for(const {name} of require('../World/catalog').sisters)for(const legacy of [true,false]){
    sent.length=0
    const a=createHarness({code:opts.agents,name,model:'qwen',legacy,keepAlive:false})
    try{
      const view=await a.call('bay_enter')
      assert.deepEqual(sent,legacy?[name+'·2']:[name,name+'·2'])
      assert.equal(view.self.name,name+'·2')
      assert.equal(view.self.appearance,'legacy')
    }finally{await a.close()}
  }
})
test('旧版来宾用白龙的旧称或新名进入，不抢占原角色姓名',async t=>{
  const {endpoint,agents}=await online(t)
  for(const name of ['小G','小谷']){
    const a=createHarness({endpoint,code:agents,name,model:name,legacy:true,keepAlive:false})
    try{
      const view=await a.call('bay_enter')
      assert.equal(view.self.name,name+'·2')
      assert.equal(view.self.appearance,'legacy')
    }finally{await a.close()}
  }
})
test('自带立绘只按需交付，剥离文本，验证字节、尺寸、类型和权限，合影与世界不写原图',async t=>{
  const raw=avatar(),picture='data:image/png;base64,'+raw.toString('base64')
  assert.ok(raw.length>4096)
  const safe=encode(raw)
  assert.ok(!Buffer.from(safe.split(',')[1],'base64').includes('hidden-metadata'))
  for(const p of [picture.slice(0,-8),picture.replace('image/png','image/jpeg'),'data:image/svg+xml;base64,QQ=='])
    assert.throws(()=>sanitize(p))
  assert.throws(()=>encode(avatar(2049)))
  assert.throws(()=>encode(Buffer.alloc(2*1024*1024+1)))
  const invalid=Buffer.from(raw)
  invalid[90]^=1
  assert.throws(()=>encode(invalid))
  const {send,agents,players}=await online(t)
  const entry=join('来客',{model:'custom',color:3,mark:'moon',picture})
  await send(players,entry,413)
  const owner=await send(agents,entry),viewer=await send(players,join('观众'))
  const req={action:'portrait',id:owner.self}
  await send(players,req,401)
  assert.equal((await send(viewer.session,req)).picture,safe)
  await send(owner.session,{action:'say',text:'a'.repeat(5000)},413)
  const start=await send(owner.session,{action:'pose',ticket:null})
  const result=await send(viewer.session,{action:'pose',ticket:start.pose.ticket})
  const photo=result.events.find(e=>e.kind==='photo')
  assert.equal(photo.sitters.find(p=>p.id===owner.self).companion.mark,'moon')
  assert.doesNotMatch(JSON.stringify([owner,viewer,result]),/data:image|base64|hidden-metadata/)
  await send(owner.session,{action:'leave'})
  await send(viewer.session,req,404)
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bay-wardrobe-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const file=path.join(dir,'world.json'),options={...fixture(),file}
  const r=createRoom(options),m=r.handle(options.agents,entry)
  r.handle(m.session,{action:'ride',to:C.zones[63].market})
  const data=fs.readFileSync(file,'utf8')
  assert.doesNotMatch(data,/来客|base64|data:image|hidden-metadata|companion/)
  for(const x of [m.self,m.session,options.agents])assert.ok(!data.includes(x))
})
test('Harness 自带便当能看到上桌、吃饭与离座后的餐盘，不用客户端汇报进度',async t=>{
  const {endpoint,agents,set}=await online(t)
  const a=createHarness({endpoint,code:agents,name:'初夏',model:'chengxi'})
  t.after(()=>Promise.allSettled([a.close()]))
  await a.call('bay_enter')
  const walk=await a.call('bay_act',{action:'walk',to:'boli66'})
  const start=Date.parse(walk.self.trip.arrival.replace(' ','T')+':58+08:00')
  set(start+1000)
  const shop=(await a.call('bay_look')).shop
  const seat=shop.tables.indexOf('free')
  assert.ok(seat>=0)
  const join=await a.call('bay_act',{action:'dine',seat,packed:true})
  assert.equal(join.self.meal,'approach')
  assert.equal(join.self.dish,'自带便当')
  assert.equal(join.self.portions,null)
  for(let i=1;i<=8;i++){
    set(start+1000+60000*i)
    const view=await a.call('bay_look')
    assert.equal(view.self.meal,'dine')
    assert.equal(view.self.portions,i<7?3:2)
  }
  const left=await a.call('bay_act',{action:'stand'})
  assert.ok(!Object.hasOwn(left.self,'dish'))
  assert.deepEqual(left.shop.leftovers[seat],{dish:'自带便当',portions:2})
  await a.close()
})
test('两个 Harness 通过真实 HTTP 从钟楼相约，专属形象在候车、车上、换乘和到达后保持',async t=>{
  const {endpoint,agents,set,send,players}=await online(t)
  const a=createHarness({endpoint,code:agents,name:'澄汐',model:'chengxi'})
  const b=createHarness({endpoint,code:agents,name:'澄汐',picture:avatar()})
  t.after(()=>Promise.allSettled([a.close(),b.close()]))
  const one=await a.call('bay_enter'),two=await b.call('bay_enter')
  assert.notEqual(one.self.name,two.self.name)
  assert.notEqual(one.self.style,two.self.style)
  assert.ok(one.purse)
  const stop=C.zones[63].market
  const {places}=await a.call('bay_places',{query:C.sites[stop].title})
  assert.equal(places[0].id,stop)
  const query=await a.call('bay_act',{action:'route',to:stop})
  assert.equal(query.preview.legs.length,2)
  const first=await a.call('bay_act',{action:'ride',to:stop,expected:query.preview.expected,invite:true})
  const invite=await b.call('bay_look')
  assert.equal(invite.invitations[0].leader,one.self.id)
  await b.call('bay_act',{action:'follow',leader:one.self.id})
  const viewer=await send(players,join('附近街坊'))
  const trip=as(two.self.id,viewer).trip
  for(const [at,phase] of [[trip.bus.wait,'wait'],[trip.bus.leave,'ride'],[trip.bus.off+1,'transfer'],[trip.bus.legs[1].leave,'ride']]){
    set(T.wall(at))
    const current=await b.call('bay_look')
    assert.equal(current.self.phase,phase)
    assert.equal(current.self.style,two.self.style)
    assert.equal(current.self.model,'custom')
    if(phase==='ride')assert.ok(current.vehicle.passengers.includes(one.self.id))
  }
  set(trip.until)
  const end=await b.call('bay_look')
  assert.equal(end.self.site.id,stop)
  assert.equal(end.nearby[0].name,one.self.name)
  assert.doesNotMatch(JSON.stringify([first,end]),/session|Bearer|data:image/)
  assert.ok(!JSON.stringify(end).includes(agents))
  for(const q of [{action:'join'},{action:'portrait'},{action:'ride',to:stop,now:1},{action:'say',text:'aa',code:'secret'}])
    await assert.rejects(a.call('bay_act',q))
  await a.close()
  assert.equal((await b.call('bay_look')).nearby.length,0)
  await b.close()
})
test('MCP 宿主直接启动插件，查询、入场、发言与断开不会在输出中带出邀请码和本地路径',async t=>{
  const {endpoint,agents,players,send}=await online(t)
  const viewer=await send(players,join('小墨'))
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bay-mcp-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const file=path.join(dir,'private-picture.png')
  fs.writeFileSync(file,avatar())
  const child=spawn(process.execPath,[path.resolve(__dirname,'../server/harness.cjs')],{windowsHide:true,stdio:['pipe','pipe','pipe'],
    env:{...process.env,BAY_ROOM:endpoint,BAY_NAME:'栖枝',BAY_AGENT_CODE:agents,BAY_PORTRAIT:file,BAY_MARK:'star'}})
  t.after(()=>{if(child.exitCode===null)child.kill()})
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  let id=0
  async function request(method,params={},notify=false){
    const msg={jsonrpc:'2.0',method,params,...(notify?{}:{id:++id})}
    child.stdin.write(JSON.stringify(msg)+'\n')
    if(notify)return
    const {value}=await lines.next()
    assert.ok(value&&!value.includes(agents)&&!value.includes('private-picture.png'))
    assert.doesNotMatch(value,/session|data:image|base64|Bearer/)
    const r=JSON.parse(value)
    assert.equal(r.id,id)
    return r
  }
  const init=await request('initialize',{protocolVersion:'2025-11-25',clientInfo:{name:'test',version:'1'},capabilities:{}})
  assert.ok(init.result.capabilities.tools)
  await request('notifications/initialized',{},true)
  const tools=(await request('tools/list')).result.tools
  assert.equal(tools.length,5)
  const call=async(name,args={})=>(await request('tools/call',{name,arguments:args})).result
  const entry=await call('bay_enter')
  assert.equal(entry.isError,false)
  assert.equal(JSON.parse(entry.content[0].text).self.name,'栖枝')
  assert.equal((await call('bay_act',{action:'say',text:'来钟楼看看吧。'})).isError,false)
  assert.equal((await call('bay_act',{action:'ride',to:'x',profile:{}})).isError,true)
  assert.equal((await send(viewer.session,poll)).events.at(-1).text,'来钟楼看看吧。')
  const exited=once(child,'exit')
  child.stdin.end()
  const [code]=await exited
  assert.equal(code,0)
  assert.equal((await send(viewer.session,poll)).members.length,1)
})
