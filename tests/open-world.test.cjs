const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const {city:C,presence:P,agents:A}=E
const act=(s,type,fields={})=>E.command(s,{type,id:'kimi',...fields})
const go=(s,site)=>act(s,'go',{site})
const end=s=>E.advance(s,(s.player.trip||s.player.busy).until)
const roundtrip=(s,personal=true)=>E.load(E.save(s,personal,0)).state
function plaza(){
  const s=E.create()
  go(s,'zhonglou1')
  act(s,'introduce')
  return s
}

test('新住户从自己家出发，未结识不能查看智能体资料或远程触发社交',()=>{
  const s=E.create()
  assert.equal(s.player.room,'boli88_2102')
  assert.deepEqual(s.player.contacts,{})
  const before=E.save(s,true,0)
  for(const type of ['introduce','chat','note','suggest','coach','invite','share','answer','attend','contact'])
    assert.throws(()=>act(s,type,{text:'你好',route:0,place:'store',minute:1410,legacy:true}))
  assert.throws(()=>A.observe(s,'kimi'))
  assert.throws(()=>act(s,'name',{name:'小月'}))
  assert.throws(()=>act(s,'name',{name:'花',coat:6}))
  assert.equal(E.save(s,true,0),before)
  act(s,'name',{name:'霁川',coat:3})
  act(s,'introduce',{id:'gpt'})
  assert.match(s.actors.gpt.messages.at(-1).text,/霁川/)
  assert.equal(P.locate(s).room,P.home)
  assert.notEqual(P.locate(s,'gpt').room,P.home)
  assert.throws(()=>act(s,'introduce',{id:'gpt'}))
  go(s,'yunshang3')
  assert.throws(()=>act(s,'introduce',{id:'glm'}),/应门/)
  assert.deepEqual(roundtrip(s),s)
})

test('步行占用实际时间，途中换设备，整段快进和逐分钟走的到达结果一致',()=>{
  const s=E.create()
  const plan=P.plan(s,'zhonglou1')
  act(s,'depart',{site:'zhonglou1'})
  assert.equal(s.player.site,null)
  E.advance(s,1303)
  assert.ok(P.locate(s).point.street)
  assert.throws(()=>go(s,'boli66'))
  assert.throws(()=>act(s,'purchase',{site:'boli66'}))
  assert.throws(()=>act(s,'introduce'))
  const t=roundtrip(s)
  for(;s.now<plan.arrival;)E.advance(s,s.now+1)
  end(t)
  assert.deepEqual(t,s)
  assert.equal(s.now,1307)
  assert.equal(P.locate(s).room,P.locate(s,'kimi').room)
  act(s,'introduce')
  assert.equal(s.player.contacts.kimi.site,'zhonglou1')
  const rain=E.create(1)
  assert.equal(P.plan(rain,'zhonglou1').minutes,2*plan.minutes)
  assert.equal(P.locate(s,C.onDuty('boli66',s.now).id).room,C.sites.boli66.rooms[0].key)
})

test('陪练、赴约、留饭都要求在场，没买到饭仍会占用双方，结束后离开住宅',()=>{
  const s=plaza()
  go(s,'boli66')
  assert.throws(()=>act(s,'coach'),/到场/)
  go(s,'zhonglou1')
  act(s,'coach')
  assert.throws(()=>go(s,'boli66'),/练习/)
  assert.deepEqual(roundtrip(s),s)
  end(s)
  act(s,'invite',{place:'store',minute:1410})
  go(s,'heishi2')
  E.advance(s,1410)
  const before=E.save(s,true,0)
  assert.throws(()=>act(s,'attend'),/到场/)
  assert.equal(E.save(s,true,0),before)
  go(s,'boli66')
  act(s,'attend')
  assert.equal(s.player.busy.kind,'attend')
  assert.throws(()=>act(s,'acceptJob',{site:'boli66'}))
  assert.throws(()=>go(s,'heishi2'))
  E.advance(s,2175)
  assert.throws(()=>act(s,'share'),/到场/)
  go(s,P.locate(s,'kimi').site)
  act(s,'share')
  assert.equal(s.player.room,C.homes.kimi)
  assert.deepEqual(roundtrip(s),s)
  end(s)
  assert.equal(s.player.room,null)
  assert.equal(s.player.busy,null)
})

test('速写有目击者才有回忆，中途存档只会完成一页，来晚几分钟就会错过',()=>{
  const s=E.create()
  go(s,'zhonglou1')
  act(s,'sketch',{site:'zhonglou1'})
  E.advance(s,1310)
  assert.equal(s.player.pages.length,0)
  assert.throws(()=>act(s,'introduce'))
  const copy=roundtrip(s)
  end(s);end(copy)
  assert.deepEqual(s,copy)
  assert.equal(s.player.pages.length,1)
  assert.deepEqual(s.player.pages[0].who,['kimi'])
  act(s,'introduce')
  assert.match(s.actors.kimi.messages.at(-1).text,/钟楼的长针/)
  assert.match(E.reply(s,s.actors.kimi,'记得我画什么吗'),/钟楼的长针/)
  assert.doesNotMatch(JSON.stringify(E.context(s,'glm')),/钟楼的长针/)
  const late=E.create()
  go(late,'zhonglou1')
  E.advance(late,1319)
  act(late,'sketch',{site:'zhonglou1'})
  end(late)
  assert.deepEqual(late.player.pages[0].who,[])
  assert.throws(()=>act(late,'introduce'))
})

test('玩家可以独自画遍九条街，交稿要找当班店员，不能重复领钱',()=>{
  const s=E.create()
  const roads=new Set()
  assert.throws(()=>act(s,'sketch',{site:'zhonglou1'}))
  for(const site of Object.keys(E.sketches.views).filter(id=>C.sites[id].zone===0)){
    roads.add(C.sites[site].road)
    go(s,site)
    const time=s.now,n=s.player.pages.length
    act(s,'sketch',{site});end(s)
    assert.equal(s.now-time,[12,9,6][Math.floor(n/3)])
    assert.throws(()=>act(s,'sketch',{site}))
  }
  assert.equal(roads.size,9)
  assert.throws(()=>act(s,'publish'))
  go(s,'chaoxi11')
  assert.throws(()=>act(s,'publish'))
  E.advance(s,2040)
  for(let i=0;i<3;i++)act(s,'publish')
  assert.throws(()=>act(s,'publish'))
  assert.equal(s.player.cash,84)
  assert.deepEqual(s.player.contacts,{})
  assert.deepEqual(roundtrip(s,false),s)
})

test('0.3.0 实际异地陪练和赴约档可接续，迁移边界两侧即使同一分钟也按各自规则执行',()=>{
  const data={format:'aipet-bay',version:3,cityAt:0,weekStart:0,seed:77,now:1410,wallTime:0,personal:false,commands:[
    {time:1300,id:'kimi',type:'coach'},{time:1300,id:'player',type:'go',site:'boli66'},
    {time:1325,id:'kimi',type:'invite',place:'store',minute:1410},{time:1325,id:'player',type:'go',site:'heishi2'},
    {time:1410,id:'kimi',type:'attend'}]}
  const s=E.load(JSON.stringify(data)).state
  assert.equal(s.serial,61)
  assert.equal(s.actors.kimi.cash,8)
  assert.equal(s.actors.kimi.guided,true)
  assert.equal(s.player.site,'boli66')
  assert.throws(()=>go(s,'heishi2'))
  act(s,'name',{name:'如月'})
  assert.deepEqual(s,roundtrip(s,false))
  end(s)
  assert.deepEqual(s,roundtrip(s))
  const v4=JSON.parse(E.save(s))
  for(const migration of [null,{},undefined,{time:1409,count:5},{time:1410,count:8},{time:1410,count:6}]){
    assert.throws(()=>E.load(JSON.stringify({...v4,migration})))
  }
})

test('仅有旧私聊也能保留联系，默认导出不泄露原话，去除多条聊天后边界仍正确',()=>{
  const data={format:'aipet-bay',version:3,cityAt:0,weekStart:0,seed:77,now:1300,wallTime:0,personal:true,
    commands:['chat','note','chat'].map(type=>({time:1300,id:'kimi',type,text:'旧私人记录'}))}
  const s=E.load(JSON.stringify(data)).state
  act(s,'invite',{place:'store',minute:1410})
  const text=E.save(s,false,0)
  assert.doesNotMatch(text,/旧私人记录/)
  assert.equal(JSON.parse(text).migration.count,1)
  const t=E.load(text).state
  assert.ok(P.known(t,'kimi'))
  assert.deepEqual(t.actors.kimi.date,s.actors.kimi.date)
  assert.deepEqual(t,roundtrip(t))
})

test('智能体只获得本人资料，可以提议，不能替玩家作决定、改余额或冒充别人',async()=>{
  const s=E.create()
  act(s,'introduce',{id:'gpt'})
  act(s,'note',{id:'gpt',text:'只给邻居的秘密'})
  go(s,'zhonglou1');act(s,'introduce')
  act(s,'note',{text:'记得看月亮'})
  act(s,'chat',{online:true,text:'今晚有什么安排？'})
  const packet=A.observe(s,'kimi','慢热')
  const {protocol,actorId,requestId}=packet
  const proposal=packet.offers.find(x=>x.minute===1410&&x.place==='store')
  assert.ok(proposal)
  const result={protocol,actorId,requestId,text:'晚上去便利店吗？',proposal}
  for(const patch of [{requestId:'过期'},{actorId:'gpt'},{cash:100},{text:''},{protocol:'other'},
    {proposal:{...proposal,at:0}},{proposal:{...proposal,kind:'pay'}}]){
    assert.throws(()=>A.validate(packet,{...result,...patch}))
  }
  const config={url:'https://example.invalid/agent',secret:'test-key',mode:'agent'}
  const answer=await A.request(packet,config,null,async(url,init)=>{
    assert.equal(init.redirect,'error')
    assert.equal(init.credentials,'omit')
    assert.match(init.body,/记得看月亮/)
    assert.doesNotMatch(init.body,/只给邻居的秘密|test-key|commands|ledger/)
    return {ok:true,json:async()=>result}
  })
  assert.throws(()=>act(s,'answer',{...answer,proposal:{...proposal,kind:'pay'}}))
  act(s,'answer',answer)
  assert.equal(s.actors.kimi.date,null)
  assert.equal(s.actors.kimi.messages.at(-1).proposal.at,1410)
  assert.throws(()=>act(s,'answer',answer))
  assert.deepEqual(roundtrip(s),s)
  assert.doesNotMatch(E.save(s),/晚上去便利店吗|记得看月亮|proposal|test-key/)
  assert.doesNotMatch(E.save(s,true),/test-key|example.invalid/)
  act(s,'invite',{minute:proposal.minute,place:proposal.place})
  assert.equal(s.actors.kimi.date.at,1410)
})
