// 为 Windows 的独立验证档准备一次真实的本机 Harness 会面。只留下公开场景和示例立绘。
'use strict'
const {randomUUID}=require('node:crypto')
const fs=require('node:fs')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const F=require('../World/faces')
const {createServer}=require('../server/plaza.cjs')
const {createHarness}=require('../server/harness.cjs')
const E=require('../World/session')
const B=require('../World/catalog')
const avatar={type:'avatar',id:'player',name:'远舟',time:0,coat:1,look:{...F.defaults,hair:2,color:1,extra:1}}
function record(base,now,commands){
  const wallTime=(base.timeline.epochDay*1440+now-480)*60000
  return JSON.stringify({...base,now,wallTime,commands})
}
function mailbox(){
  const base=JSON.parse(E.save(E.real.fresh(1)))
  base.timeline.epochDay=Date.parse('2026-12-27T00:00:00Z')/86400000
  const walk=(time,site)=>({time,type:'depart',site,id:'player'})
  const meet=(time,id)=>({time,type:'introduce',id})
  const commands=[avatar,walk(490,'zhonglou1'),meet(520,'gpt'),meet(520,'yuanbao'),
    walk(550,'chaoxi21'),meet(585,'shen'),walk(895,'tushu1'),meet(930,'wenxin'),walk(3370,'zhonglou1')]
  const at=3410
  const before=record(base,at,commands)
  const after=record(base,at,[...commands,{time:at,type:'collectMail',site:'zhonglou1',id:'player'}])
  const cards=E.daily.shifts.mail(E.load(after).state)
  assert.equal(cards.length,4)
  assert.ok(cards.every(c=>c.claimed===at))
  const working=(time,tower=false)=>{
    const path=commands.slice(0,-1)
    if(tower)path.push(walk(3290,'zhonglou1'))
    const file=record(base,time,path),s=E.load(file).state
    assert.equal(s.player.site,tower?'zhonglou1':'tushu1')
    const q=E.daily.shifts.desk(s,tower?'mail':'ink')
    assert.equal(q.author,'shen')
    return file
  }
  return {before,after,drawing:working(2299),checking:working(3335,true),stamping:working(3336,true)}
}
function shifts(){
  // 只在测试程序中回放固定日期的存档，建角、步行、相识都要通过引擎检查。
  const base=JSON.parse(E.save(E.real.fresh(1)))
  base.timeline.epochDay=Date.parse('2026-12-27T00:00:00Z')/86400000
  return [[411,'chengxi','scope'],[500,'tangli','knead'],[1010,'wandeng','light'],
    [511,'tangli','write'],[529,'tangli','oven'],[534,'tangli','plate'],[535,'tangli','write'],
    [620,'shen','write',1,'empty'],[555,'gpt','write'],[532,'yuanbao','write'],[918,'wenxin','brush'],
    [2040,'shen','write',77,'pack'],[2064,'shen','fetch',77,'load'],[2066,'shen','write',77,'count']
  ].map(([now,id,task,seed=1,phase])=>{
    const site=E.city.venues[B.profiles[id].work]
    const commands=[avatar,
      {type:'depart',id:'player',site,time:now-48},
      {type:'introduce',id,time:now-1}]
    const file=record({...base,seed},now,commands)
    const s=E.load(file).state
    const where=E.presence.locate(s,id)
    assert.equal(where.task,task)
    assert.equal(where.shipment?.phase,phase)
    assert.ok(s.player.contacts[id])
    return {id,site,task,file}
  })
}
async function sample(){
  const players=randomUUID(),agents=randomUUID()
  const server=createServer({players,agents,now:()=>Date.parse('2026-12-27T01:15:00Z')})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const endpoint='http://127.0.0.1:'+server.address().port+'/v1/room'
  async function post(token,data){
    const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)})
    const v=await r.json()
    assert.ok(r.ok,v.error)
    return v
  }
  const guests=[]
  try{
    const {session}=await post(players,{action:'join',name:'远舟',coat:1,look:{...F.defaults,hair:2,color:1,extra:1}})
    const borrowed={model:'DS',color:1,mark:'wheat'}
    for(const options of [{...borrowed,name:'桃酥'},{...borrowed,name:'麦芽'},
      {picture:fs.readFileSync('server/examples/qizhi.png'),name:'栖枝',color:0,mark:'leaf',hairColor:'#eee2d9',
        look:{...F.defaults,hair:1,brow:1,color:3}}]){
      const guest=createHarness({...options,code:agents,endpoint})
      guests.push(guest)
      await guest.call('bay_enter')
    }
    await guests[0].call('bay_act',{action:'say',text:'早！谁想陪我去买刚出炉的面包？'})
    await guests[2].call('bay_act',{action:'say',text:'带上我吧，我想给面包店送盆薄荷。'})
    const snapshot=await post(session,{action:'poll'})
    const custom=snapshot.members.find(m=>m.companion?.model==='custom')
    const portrait=await post(session,{action:'portrait',id:custom.id})
    assert.equal(snapshot.members.length,4)
    assert.notEqual(snapshot.members[1].companion.color,snapshot.members[2].companion.color)
    const meal=require('./meal_samples.cjs').lunch()
    const lunch={tray:meal.at(823),wait:meal.at(824),both:meal.at(826),talk:meal.at(834),
      left:meal.at(834,true,true),noodles:meal.at(1037,false)}
    const file=JSON.stringify({snapshot,portrait,shifts:shifts(),mailbox:mailbox(),lunch})
    for(const token of [session,agents,players,'"session"'])assert.ok(!file.includes(token))
    fs.mkdirSync('build',{recursive:true})
    fs.writeFileSync('build/bay-check-cast.json',file)
    await post(session,{action:'leave'})
  }finally{
    await Promise.allSettled(guests.map(g=>g.close()))
    server.close()
  }
}
module.exports={mailbox}
if(require.main===module)sample().catch(e=>{console.error(e);process.exitCode=1})
