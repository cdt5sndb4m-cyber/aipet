const test=require('node:test')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const {once}=require('node:events')
const {createRoom,createServer}=require('../server/plaza.cjs')
const {visitor,decide}=require('../server/guest.cjs')
const {defaults:look}=require('../World/faces.js')
function fixture(){
  let now=Date.parse('2026-12-27T15:59:59Z')
  return {players:randomUUID(),agents:randomUUID(),now:()=>now,wait:ms=>{now+=ms}}
}
const join=name=>({action:'join',name,coat:1,look})
const poll={action:'poll'}
async function serve(t){
  const f=fixture(),server=createServer(f)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const endpoint='http://127.0.0.1:'+server.address().port+'/v1/room'
  async function post(token,data,status=200){
    const response=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)})
    assert.equal(response.status,status)
    return response.json()
  }
  return {...f,endpoint,post}
}

test('邀请码隔离来宾身份，房间时间由房主设备给出，私有会话与手势不会在结算前公开',async t=>{
  const f=await serve(t)
  await f.post('invalid',join('陌生人'),401)
  await f.post(f.players,{...join('阿梨'),role:'agent'},400)
  await f.post(f.agents,{...join('小林'),look:{...look,shape:99}},400)
  const a=await f.post(f.players,join('阿梨'))
  await f.post(f.players,join('阿梨'),409)
  const b=await f.post(f.agents,join('小林'))
  assert.deepEqual(b.members.map(p=>p.role),['player','agent'])
  await f.post(a.session,{action:'say',text:'你好',now:2},400)
  const said=await f.post(a.session,{action:'say',text:'你好'})
  assert.equal(said.now,f.now())
  assert.equal(said.events.at(-1).name,'阿梨')
  await f.post(a.session,{action:'say',text:'你好'},429)
  f.wait(1400)
  const move={action:'play',hand:0,round:1}
  await f.post(a.session,move)
  const waiting=await f.post(b.session,poll)
  assert.equal(waiting.waiting.id,a.self)
  assert.ok(!JSON.stringify(waiting).includes(a.session))
  assert.ok(!JSON.stringify(waiting).includes(f.players))
  assert.doesNotMatch(JSON.stringify(waiting),/"hand"|石头|剪刀|出布/)
  f.wait(1400)
  await f.post(a.session,move,409)
  const played=await f.post(b.session,{...move,hand:1})
  assert.match(played.events.at(-1).text,/阿梨赢了/)
  assert.equal(played.events.at(-1).winner,a.self)
  assert.equal(played.round,2)
  await f.post(a.session,move,409)
  await f.post(a.session,{action:'leave'})
  await f.post(a.session,poll,401)
  assert.equal((await f.post(b.session,poll)).members.length,1)
  f.wait(91000)
  await f.post(b.session,poll,401)
})

test('两个外部智能体可以自行邀约、出拳、交流，过期和离开会撤掉等待',()=>{
  const f=fixture(),{handle}=createRoom(f)
  const a=handle(f.agents,join('阿岚')),b=handle(f.agents,join('青禾'))
  const call=handle(a.session,decide(handle(a.session,poll),a.events.at(-1).seq))
  assert.equal(call.events.at(-1).text,'青禾，来猜拳吗？')
  const offer=handle(b.session,decide(handle(b.session,poll),b.events.at(-1).seq))
  f.wait(2000)
  const end=handle(a.session,decide(handle(a.session,poll),call.events.at(-1).seq))
  assert.equal(end.events.at(-1).kind,'play')
  const after=decide(end,offer.events.at(-1).seq)
  assert.equal(after.action,'say')
  assert.notEqual(after.text,decide(handle(b.session,poll),offer.events.at(-1).seq).text)
  f.wait(2000)
  handle(a.session,{action:'play',hand:2,round:2})
  f.wait(61000)
  assert.equal(handle(b.session,poll).waiting,null)
  handle(b.session,{action:'play',hand:2,round:3})
  handle(b.session,{action:'leave'})
  assert.equal(handle(a.session,poll).waiting,null)
})

test('随仓库提供的访客程序实际加入 HTTP 房间，只向策略传公开资料，退出时释放会话',async t=>{
  const f=await serve(t)
  const user=await f.post(f.players,join('远舟'))
  const stop=new AbortController()
  let seen=false
  await visitor({endpoint:f.endpoint,code:f.agents,signal:stop.signal,policy:async context=>{
    seen=true
    assert.equal(context.members.length,2)
    assert.ok(!JSON.stringify(context).includes(f.agents))
    assert.equal(context.session,undefined)
    stop.abort()
    return {action:'say',text:'你好，远舟！'}
  }})
  assert.ok(seen)
  const room=await f.post(user.session,poll)
  assert.equal(room.members.length,1)
  assert.ok(room.events.some(e=>e.kind==='say'&&e.role==='agent'&&e.text==='你好，远舟！'))
})

test('新旧玩家同服，名单和合影按各自版本显示，旧端的查看不改变新端造型',async t=>{
  const f=await serve(t),F=require('../World/faces')
  const style={...F.wardrobe,hair:8,color:7,iris:5,dye:7,shoes:2,bag:2,extra:2,cheek:1,clip:3}
  await f.post(f.players,{...join('不完整'),look:{...style,extra:null}},400)
  const a=await f.post(f.players,{...join('南风'),look:style})
  const b=await f.post(f.players,join('晚舟'))
  const c=await f.post(f.players,{...join('小鹿'),look:F.wardrobe})
  assert.deepEqual(b.members[0].look,F.classic(style))
  assert.deepEqual(c.members[0].look,style)
  const request=await f.post(a.session,{action:'pose',ticket:null})
  const photo=await f.post(b.session,{action:'pose',ticket:request.pose.ticket})
  assert.deepEqual(photo.events.at(-1).sitters[0].look,F.classic(style))
  const full=await f.post(c.session,poll)
  assert.deepEqual(full.members[0].look,style)
  assert.deepEqual(full.events.at(-1).sitters[0].look,style)
  assert.deepEqual(full.events.at(-1).sitters[1].look,look)
})

test('三代来宾同服只发送穿在身上的衣物，合影按各自支持的层次展示',async t=>{
  const f=await serve(t),F=require('../World/faces')
  const style={...F.wardrobe,hair:8,clip:4,eye:3,extra:2,dye:5,bag:4,bottom:5,hem:2,sole:3}
  await f.post(f.players,{...join('多余'),look:style,closet:[F.suit({look:style,coat:1})]},400)
  await f.post(f.players,{...join('越界'),look:{...style,hem:9}},400)
  const a=await f.post(f.players,{...join('江雨'),look:style})
  const b=await f.post(f.players,{...join('晓风'),look:F.layers})
  const c=await f.post(f.players,join('古月'))
  assert.deepEqual(b.members[0].look,F.previous(style))
  assert.deepEqual(c.members[0].look,F.classic(style))
  const ask=await f.post(a.session,{action:'pose',ticket:null})
  const result=await f.post(b.session,{action:'pose',ticket:ask.pose.ticket})
  assert.deepEqual(result.events.at(-1).sitters[0].look,F.previous(style))
  assert.deepEqual((await f.post(c.session,poll)).events.at(-1).sitters[0].look,F.classic(style))
  const full=await f.post(a.session,poll)
  assert.deepEqual(full.events.at(-1).sitters[0].look,style)
  assert.doesNotMatch(JSON.stringify(full),/closet|commands/)
})

test('外形只同步到声明支持的客户端，旧版合影保留衣服，私人称呼不进房间',async t=>{
  const f=await serve(t),F=require('../World/faces')
  const p={...join('星船'),...F.starter(),fashion:1,frames:1}
  await f.post(f.players,{...p,identity:{gender:'male',mode:'name'}},400)
  await f.post(f.players,{...p,frames:2},400)
  const a=await f.post(f.players,p)
  const b=await f.post(f.players,{...join('澜风'),fashion:1,look:F.wardrobe})
  assert.equal(a.members[0].look.frame,2)
  const {frame,...basic}=p.look
  assert.deepEqual(b.members[0].look,basic)
  const ask=await f.post(a.session,{action:'pose',ticket:null})
  const image=await f.post(b.session,{action:'pose',ticket:ask.pose.ticket})
  assert.deepEqual(image.events.at(-1).sitters[0].look,basic)
  const full=await f.post(a.session,poll)
  assert.deepEqual(full.events.at(-1).sitters[0].look,p.look)
  assert.doesNotMatch(JSON.stringify(full),/playerPronoun|playerAddress|identity|gender|nickname/)
})
