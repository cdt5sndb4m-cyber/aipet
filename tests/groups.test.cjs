'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const E=require('../World/session'),G=E.groups,phone=require('../World/phone')
const {steps,file}=require('../tools/whisper_samples.cjs').visit('gpt')
const meet=(time,id)=>({type:'introduce',time,id})
const go=(time,site)=>({type:'depart',time,site:E.city.venues[site]})
const contacts=[steps[0],{time:1,type:'sisters'},go(375,'pier'),meet(460,'wenwen'),
  go(470,'books'),meet(585,'qianqian'),meet(586,'qwen'),meet(587,'claude'),go(590,'plaza'),
  meet(650,'gpt'),go(651,'light'),meet(709,'grok'),go(710,'books'),meet(770,'glm'),
  meet(875,'wenxin'),go(880,'cafe'),meet(940,'kimi')]
const make=(group,round,pick,time=950)=>({type:'group',id:'player',group,round,pick,time})
const read=(now=950,commands=contacts,version=23,options={})=>
  E.load(file(now,[],{commands,version,...options})).state
const members={fans:['qwen','qianqian','wenwen'],moon:['glm','kimi'],run:['gpt','grok'],ink:['claude','wenxin']}
const groups=Object.keys(members)

test('四个小群只在当面认识全员后出现。目录、预览与对话均不向外暴露原始剧本',()=>{
  const catalog=G.catalog()
  assert.deepEqual(catalog.map(q=>q.title),['扇铺三姐妹','半块月亮','海堤跑友','装帧搭档'])
  for(const room of catalog){
    assert.deepEqual(Object.keys(room).sort(),['id','members','title'])
    assert.deepEqual(room.members,members[room.id])
  }
  catalog[0].members.length=0
  assert.deepEqual(G.catalog()[0].members,members.fans)
  for(const at of [1,585,586,650,709,770,875,940]){
    const cmds=contacts.filter(c=>c.time<=at),known=cmds.filter(c=>c.type==='introduce').map(c=>c.id)
    const s=read(at,cmds),before=E.save(s,true)
    const expected=groups.filter(g=>members[g].every(id=>known.includes(id)))
    const listed=G.list(s)
    assert.deepEqual(listed.map(row=>row.id),expected)
    for(const id of groups){
      const row=listed.find(q=>q.id===id),v=G.view(s,id)
      if(!expected.includes(id)){assert.equal(v,null);continue}
      assert.deepEqual(v.members,members[id])
      assert.equal(v.round,0)
      assert.equal(v.total,3)
      assert.equal(row.preview,v.lines.at(-1).text)
      for(const key of ['lines','choices','history','episodes','answers'])assert.ok(!(key in row))
      v.lines[0].text='篡改'
      v.choices[0]='篡改'
      row.members.length=0
      assert.doesNotMatch(JSON.stringify(G.view(s,id)),/篡改|episodes|answers/)
      assert.deepEqual(G.list(s).find(r=>r.id===id).members,members[id])
    }
    assert.equal(E.save(s,true),before)
    assert.equal(JSON.parse(before).version,23)
  }
})

test('同一分钟走完四群的不同分支，玩家点选前不代发，翻段才看得到新故事',t=>{
  t.mock.method(E.real,'sync',()=>false)
  const snapshots=[]
  for(const pick of [0,1]){
    const s=read(),views={}
    for(const id of groups){
      views[id]=[]
      for(let round=0;round<3;round++){
        const before=G.view(s,id)
        assert.deepEqual([before.round,before.next,before.done,before.history.length],[round,false,false,round])
        assert.equal(new Set(before.choices).size,2)
        assert.ok(before.choices.every(s=>typeof s==='string'&&s.length<=20))
        assert.deepEqual(new Set(before.lines.map(l=>l.id)),new Set(members[id]))
        assert.ok(before.lines.every(l=>l.text&&!l.text.includes('{')))
        const cmd=make(id,round,pick)
        E.command(s,cmd)
        assert.deepEqual(s.commands.at(-1),cmd)
        const after=G.view(s,id),part=after.history.at(-1),lines=part.lines
        assert.deepEqual([part.at,part.topic,part.round,part.pick],[950,before.topic,round,pick])
        assert.deepEqual(lines.slice(0,before.lines.length),before.lines)
        assert.deepEqual(lines.filter(l=>l.id==='player'),[{id:'player',text:before.choices[pick]}])
        assert.deepEqual(new Set(lines.slice(before.lines.length+1).map(l=>l.id)),new Set(members[id]))
        assert.equal(lines.some(l=>l.text===before.choices[1-pick]),false)
        assert.deepEqual([after.lines,after.choices,after.next,after.done],[[],[],round<2,round===2])
        assert.deepEqual(after.history.slice(0,round),before.history)
        assert.equal(G.list(s).find(r=>r.id===id).preview,lines.at(-1).text)
        assert.throws(()=>E.command(s,cmd),/重新打开/)
        views[id].push({before,after})
        if(round<2){
          const flip=make(id,round,'next')
          E.command(s,flip)
          assert.throws(()=>E.command(s,flip),/重新打开/)
          const next=G.view(s,id)
          assert.deepEqual(next.history,after.history)
          assert.equal(JSON.stringify(after).includes(next.topic),false)
        }
      }
      assert.throws(()=>E.command(s,make(id,2,'next')),/重新打开/)
    }
    snapshots.push(views)
    assert.equal(s.commands.length,contacts.length+20)
    assert.equal(s.now,950)
    const raw=E.save(s,true),parsed=JSON.parse(raw),copy=E.load(raw).state
    assert.equal(parsed.version,24)
    assert.equal(E.save(copy,true),raw)
    assert.deepEqual(G.list(copy),G.list(s))
    for(const id of groups)assert.deepEqual(G.view(copy,id),G.view(s,id))
  }
  for(const id of groups)for(const round of [0,1,2]){
    const [a,b]=snapshots.map(x=>x[id][round])
    if(round>0)assert.notEqual(a.before.lines[0].text,b.before.lines[0].text)
    const other=b.after.history.at(-1).lines.at(-1).text
    assert.equal(JSON.stringify(a.before).includes(other),false)
    assert.equal(JSON.stringify(a.after).includes(other),false)
  }
})

test('跨天重放按群保留当时的选择和时间。不把翻段当回答，不把别群回复拼进来',()=>{
  const cmds=[...contacts,make('moon',0,1),make('ink',0,0),make('moon',0,'next',955)]
  const v=read(955,cmds,24),s=E.load(E.save(v,true)).state
  assert.deepEqual(G.view(s,'moon'),G.view(v,'moon'))
  assert.equal(G.view(s,'moon').round,1)
  assert.equal(G.view(s,'moon').choices.length,2)
  assert.equal(G.view(s,'ink').next,true)
  assert.equal(G.view(s,'run').history.length,0)
  const done=read(3000,[...s.commands,make('moon',1,0,2895),make('moon',1,'next',2898),make('moon',2,1,2901)],24)
  const h=G.view(done,'moon').history
  assert.deepEqual(h.map(r=>[r.at,r.pick]),[[950,1],[2895,0],[2901,1]])
  assert.match(h[0].lines.at(-1).text,/没人听见/)
  assert.match(h[1].lines[0].text,/小份/)
  assert.match(h[2].lines[0].text,/摊着/)
  assert.deepEqual(G.view(done,'ink'),G.view(s,'ink'))
})

test('睡着也能看回放。全部 9 人继续睡觉，资金、关系、调度、电话未读与次晨消息不变',()=>{
  const edits=groups.flatMap(id=>[make(id,0,0,1630),make(id,0,'next',1630),make(id,1,1,1630)])
  for(const at of [1630,2480]){
    const a=read(at),b=read(at,[...contacts,...edits],24)
    if(at===1630)assert.ok(Object.values(members).flat().every(id=>b.actors[id].mode==='sleep'))
    assert.deepEqual({...b,commands:[]},{...a,commands:[]})
    assert.deepEqual(phone.create().list(a),phone.create().list(b))
    assert.equal(E.save(b),E.save(a))
    assert.equal(JSON.parse(E.save(b)).version,23)
    assert.doesNotMatch(E.save(b),/"group"|怀表也想|装帧搭档/)
    const clean=E.load(E.save(b)).state
    assert.ok(groups.every(id=>G.view(clean,id).history.length===0))
    assert.ok(groups.every(id=>G.view(b,id).history.length===2))
  }
})

test('不挤掉私信待回复，不把任何群选项、发言或回看进度传进角色上下文',()=>{
  const chat={type:'chat',time:950,id:'gpt',online:true,text:'这条只给你看'}
  const earlier=[...contacts,chat],a=read(950,earlier)
  const b=read(950,[...earlier,make('run',0,1),make('run',0,'next'),make('run',1,0)],24)
  for(const id of Object.values(members).flat()){
    assert.deepEqual(E.context(a,id),E.context(b,id))
    assert.deepEqual(a.actors[id].messages,b.actors[id].messages)
  }
  const packet=s=>({...E.agents.observe(s,'gpt'),requestId:null})
  assert.deepEqual(packet(a),packet(b))
  assert.doesNotMatch(JSON.stringify(G.view(b,'run')),/这条只给你看/)
  const answer={type:'answer',time:950,id:'gpt',text:'我看到了。'}
  const c=read(950,[...b.commands,answer],24)
  assert.equal(c.actors.gpt.messages.at(-1).text,answer.text)
  assert.doesNotMatch(E.save(c),/"group"|这条只给你看|我看到了/)
})

test('拒绝迟到、跳段、重复、越权、伪造成员、代发和自由文字。普通档与旧版声明不能夹带群操作',t=>{
  t.mock.method(E.real,'sync',()=>false)
  const s=read(),raw=E.save(s,true),valid=make('run',0,1)
  for(const group of [null,{},['run'],'__proto__','constructor','toString','gpt','missing']){
    assert.equal(G.view(s,group),null)
    assert.throws(()=>E.command(s,{...valid,group}))
  }
  for(const changes of [
    ...[false,{},[],null,undefined,'0',0.5,-1,1,2].map(round=>({round})),
    ...[true,false,{},[],null,undefined,'1',0.5,-1,2,'next'].map(pick=>({pick})),
    {id:'gpt'},{id:'grok'},{id:null},{text:'我是她'},{role:'user'},{member:'gpt'},{lines:[]},{online:true}
  ]){
    const bad={...valid,...changes}
    assert.throws(()=>E.command(s,bad))
    assert.throws(()=>read(950,[...contacts,bad],24))
  }
  assert.equal(E.save(s,true),raw)
  const importOne=(version,opts)=>read(950,[...contacts,valid],version,opts)
  assert.throws(()=>importOne(23),/声明不符/)
  assert.throws(()=>importOne(24,{personal:false}),/声明不符/)
  assert.throws(()=>read(950,[...contacts,valid,valid],24),/重新打开/)
  assert.throws(()=>read(950,[...contacts,valid,make('run',1,1)],24),/重新打开/)
  assert.throws(()=>read(950,[...contacts.filter(c=>c.id!=='grok'),valid],24),/当面认识/)
  assert.throws(()=>read(950,[...contacts,{...valid,group:'fans',time:700}],24))
})

test('未接妹妹的旧档也能玩其余三群。名字相撞时，只有真实居民和玩家本人分别发言',()=>{
  const old=contacts.filter(c=>c.type!=='sisters'&&!['qianqian','wenwen'].includes(c.id))
  old[0]={...steps[0],name:'小谷'}
  const a=read(950,old,17)
  assert.equal(a.player.name,'小谷')
  assert.equal(a.roster.gpt.name,'小谷·2')
  assert.deepEqual(G.list(a).map(r=>r.id),['moon','run','ink'])
  assert.equal(G.view(a,'fans'),null)
  const b=read(950,[...old,make('run',0,1)],24),lines=G.view(b,'run').history[0].lines
  assert.equal(lines.find(l=>l.text.includes('表铺')).id,'gpt')
  assert.equal(lines.find(l=>l.text==='怀表也想看看海嘛。').id,'player')
  assert.equal(E.save(a),E.save(b))
  assert.equal(JSON.parse(E.save(b)).version,17)
  // 玩家早于明信片班组入住。群里点到同伴时，也必须叫她后来实际使用的名字。
  const late={start:0,count:1}
  const ink=read(950,[{...steps[0],name:'墨羽'},...contacts.slice(1),make('ink',0,1)],
    24,{correspondents:late,tailoring:late})
  assert.equal(ink.player.name,'墨羽')
  assert.equal(ink.roster.wenxin.name,'墨羽·2')
  const memory=G.view(ink,'ink')
  assert.match(memory.history[0].lines[0].text,/给墨羽·2留了/)
  assert.deepEqual(G.view(E.load(E.save(ink,true)).state,'ink'),memory)
  const guest={type:'moveIn',time:1,name:'小千千',home:'boli88_2105',job:'qwen',template:'qwen',model:'gpt',tint:0,bio:''}
  const withGuest=read(950,[steps[0],guest,...contacts.slice(1),make('fans',0,0)],24)
  assert.equal(withGuest.roster.qianqian.name,'小千千·2')
  assert.equal(withGuest.roster.guest1.name,'小千千')
  assert.ok(!G.view(withGuest,'fans').history[0].lines.some(l=>l.id==='guest1'))
  withGuest.roster.qianqian={...withGuest.roster.qianqian,custom:true}
  assert.equal(G.view(withGuest,'fans'),null)
})

test('先回看小群，再接妹妹。普通导出只剔除私人记录，后来的同分入住与公开生活原样保留',()=>{
  const old=contacts.filter(c=>c.type!=='sisters'&&!['wenwen','qianqian'].includes(c.id))
  const move={type:'sisters',id:'player',time:950}
  const original=read(950,[...old,move])
  const changed=read(950,[...old,{type:'group',group:'moon',round:0,pick:0,time:950},move],24)
  assert.equal(changed.commands.at(-2).id,'player')
  assert.equal(G.view(changed,'moon').history.length,1)
  assert.equal(G.view(changed,'fans'),null)
  assert.equal(E.save(changed),E.save(original))
  const publicWorld=E.load(E.save(changed)).state
  assert.equal(publicWorld.sisters.count,changed.sisters.count-1)
  assert.deepEqual(publicWorld.actors.qianqian,changed.actors.qianqian)
  assert.equal(G.view(publicWorld,'moon').history.length,0)
})

test('旧档异地联系人需要真实见一面。见过后可以加入，无需重做当面介绍',()=>{
  const old=[{time:1300,id:'gpt',type:'contact'},{time:1300,id:'grok',type:'contact'},{...steps[0],time:1300}]
  const start={start:1300,count:2}
  const opts={migration:{time:1300,count:2},timeline:{epochDay:20814,fresh:false,...start},
    rooms:start,service:start,chain:start,arrivals:start,correspondents:start,tailoring:start}
  const first=read(1300,old,17,opts)
  assert.equal(E.presence.known(first,'gpt'),true)
  assert.equal(G.met(first,'gpt'),false)
  assert.equal(G.view(first,'run'),null)
  const travel=[...old,go(1860,'plaza'),go(2020,'light')]
  const s=read(2100,[...travel,make('run',0,1,2100)],24,opts)
  assert.equal(G.met(s,'gpt'),true)
  assert.equal(G.met(s,'grok'),true)
  assert.equal(G.view(s,'run').history.length,1)
  assert.deepEqual(G.view(E.load(E.save(s,true)).state,'run'),G.view(s,'run'))
  assert.equal(E.save(s),E.save(read(2100,travel,17,opts)))
})
