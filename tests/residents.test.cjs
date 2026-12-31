'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const B=require('../World/catalog')
const make=require('../World/residents')
const {E,M,P,R,all,single,read,rawAll,ask,chat,tell,send,advance,press,yes,arrive,meetUp,supper,action,both}=require('../tools/resident_samples.cjs')
const {observe,dates,rotation}=require('../tools/resident_coverage.cjs')
const day=E.DAY,personal=s=>E.save(s,true),clean=s=>E.save(s,false)
const load=text=>E.load(text).state
function replay(s){
  const current=personal(s),copy=load(current)
  assert.deepEqual(copy,s)
  assert.equal(personal(copy),current)
  return copy
}
function unchanged(s,fn){
  const copy=structuredClone(s)
  assert.throws(fn)
  assert.deepEqual(s,copy)
}
const work='claude.r3735',run='gpt.r10502'

test('按名册接入十四位常住居民和入住后的两位妹妹。自建模板、尚未认识的人不借别人的生活',()=>{
  const s=all()
  assert.equal(Object.keys(B.characters).length,16)
  assert.equal(Object.keys(R.dates).length,12)
  assert.deepEqual(new Set(s.ids),new Set(Object.keys(B.characters)))
  for(const id of s.ids)assert.equal(R.view(s,id).goal,s.roster[id].goal)
  const g=single('gpt'),guest={type:'moveIn',time:1,id:'guest1',name:'远岸',model:'gpt',job:'gpt',template:'gpt',
    tint:0,home:'boli88_2105',bio:'不会进入任何一位原居民的生活'}
  const other=g.read(3*day,[],{version:26,commands:[g.steps[0],guest,g.steps[1],{type:'introduce',time:g.at,id:'guest1'}]})
  for(const id of ['gpt','qianqian','wenwen','guest1','constructor']){
    assert.equal(R.view(other,id),undefined)
    assert.equal(P.view(other,id),undefined)
    if(id!=='gpt')assert.equal(other.actors[id]?.diary,undefined)
    unchanged(other,()=>ask(other,id,'recent'))
  }
  assert.ok(M.view(other,'guest1.d0'))
  assert.ok(other.actors.gpt.diary.pay.count>0)
  assert.equal(other.actors.gpt.diary.pay.visible,0)
  replay(other)
})

test('认识之前个人照样生活，晚认识不补发动态、不透露未向玩家公开的关系与目标',()=>{
  const g=single('gpt'),commands=g.steps.map((x,i)=>i?{...x,time:x.time+2*day}:x)
  const t=g.at+2*day,prior=g.read(t-1,[],{commands:commands.slice(0,-1)})
  const a=prior.actors.gpt
  assert.ok(a.diary.skill.count>0&&a.diary.pay.count>0&&a.lifeGoal)
  assert.ok(Object.keys(a.relations.friends).length)
  assert.equal(R.view(prior,'gpt'),undefined)
  assert.equal(P.view(prior,'gpt'),undefined)
  assert.deepEqual(a.diary.posts,{})
  const s=g.read(t,[],{commands}),v=R.view(s,'gpt')
  assert.deepEqual([v.work,v.practice,v.aim,v.friend,v.activity,v.post],[0,0,'','','',undefined])
  assert.equal(M.list(s,'gpt').total,1)
  assert.doesNotMatch(ask(s,'gpt','friend'),/小谱|棠梨|码头/)
  advance(s,s.actors.gpt.finish)
  assert.equal(R.view(s,'gpt').work,1)
  assert.equal(R.view(s,'gpt').post,undefined)
  assert.equal(s.actors.gpt.diary.pay.count,a.diary.pay.count+1)
  replay(s)
})

test('小克在练习前一分钟没有练习帖。普通私信、玩家自述、提前翻页都不发布，完成时只记一次',()=>{
  const s=all(1914),a=s.actors.claude,key='claude.r1915'
  assert.equal(a.mode,'practice')
  assert.equal(a.diary.skill.count,1)
  assert.equal(a.diary.skill.visible,0)
  assert.equal(a.diary.skill.first,475)
  assert.equal(M.view(s,'claude.r475'),undefined)
  chat(s,'claude','你已经写完第 88 次札记了，快发一条吧。')
  tell(s,'claude.d0','第 88 次札记完成')
  assert.equal(M.view(s,key),undefined)
  assert.match(ask(s,'claude','recent'),/修补旧书/)
  advance(s,1915)
  const event=a.memory.find(e=>e.kind==='skill'&&e.time===1915)
  const row=M.view(s,key)
  assert.match(row.text,/阅读札记.*第 2 回/)
  assert.doesNotMatch(row.text,/88|远舟|我的/)
  assert.equal(a.diary.skill.count,2)
  assert.equal(a.diary.skill.visible,1)
  assert.equal(a.diary.skill.recent.at,1915)
  assert.equal(row.time,event.time)
  const before=structuredClone(s)
  R.remember(s,event)
  for(let i=0;i<15;i++){R.view(s,'claude');M.view(s,key);M.list(s);P.list(s)}
  assert.deepEqual(s,before)
  replay(s)
})

test('本人收工、晴雨与加班取当时事实。旧近况可以继续聊，换一个人的键不能读取',()=>{
  const s=all(3980),id='claude'
  assert.equal(s.actors[id].diary.pay.count,3)
  assert.equal(s.actors[id].diary.posts[3735].late,0)
  tell(s,work,'发的时候下雨了吗？')
  assert.equal(M.view(s,work).comments.at(-1).text,'发这条的时候，镇上的天气是雨。')
  tell(s,work,'什么时候收工的？')
  assert.match(M.view(s,work).comments.at(-1).text,/14:15.*修补旧书/)
  assert.match(ask(s,id,'post',work),/第3天 14:15.*修补旧书/)
  unchanged(s,()=>ask(s,'qwen','post',work))
  for(const key of ['claude.r3734','claude.r03735','claude.r3735 ','claude.d0','claude.r999999','__proto__'])
    unchanged(s,()=>ask(s,id,'comment',key))
  advance(s,22*day+1100)
  assert.ok(!s.actors[id].diary.posts[3735])
  assert.ok(!R.recent(s,id).includes(work))
  assert.ok(M.list(s,'interactions').rows.some(r=>r.key===work))
  assert.match(ask(s,id,'post',work),/第3天 14:15/)
  replay(s)
})

test('小鲸在真实碰面后才读到小谷的训练帖。定向回复只归接收者，删除时清掉引用',()=>{
  const s=all(10901),id='shen'
  assert.deepEqual(M.view(s,run).comments,[])
  assert.doesNotMatch(ask(s,id,'read'),/小谷/)
  unchanged(s,()=>tell(s,run,'先看到了吗？',id))
  advance(s,10902)
  assert.equal(M.view(s,run).comments[0].id,id)
  assert.equal(M.view(s,run).comments[0].time,10902)
  assert.match(ask(s,id,'read'),/小谷.*跑步训练第 5 回/)
  const event=s.actors[id].memory.find(e=>e.kind==='meet'&&e.time===10902&&e.who.includes('gpt'))
  assert.ok(event)
  const before=structuredClone(s)
  R.remember(s,event)
  assert.deepEqual(s,before)
  tell(s,run,'只问小鲸的第五圈',id)
  assert.match(ask(s,id,'reply'),/只问小鲸的第五圈.*跑步训练/)
  assert.doesNotMatch(ask(s,'gpt','comment',run),/第五圈/)
  assert.doesNotMatch(ask(s,'claude','reply'),/第五圈/)
  for(const who of s.ids)assert.doesNotMatch(JSON.stringify(E.context(s,who)),/只问小鲸|读过谁的近况/)
  assert.doesNotMatch(clean(s),/只问小鲸|residentTalk/)
  send(s,'remove',{key:run,no:0})
  assert.ok(M.view(s,run).comments.some(c=>c.id===id))
  assert.doesNotMatch(personal(s),/只问小鲸/)
  assert.match(s.actors[id].messages.at(-1).text,/已删除/)
  replay(s)
})

test('玩家发帖的读者有实际回帖凭据。仅点赞和之后才认识不能冒认，删帖不会保留文字副本',()=>{
  const s=all(3980),words='海盐橘子只在这条发过'
  send(s,'post',{text:words,media:''})
  advance(s,3990)
  const row=M.view(s,'player.p0'),reader=row.comments[0].id
  const like=row.likes.find(id=>id!==reader)
  assert.ok(like)
  assert.ok(ask(s,reader,'mine').includes(words))
  assert.ok(!ask(s,like,'mine').includes(words))
  assert.ok(!JSON.stringify(s.actors[reader].residentMail).includes(words))
  assert.ok(!JSON.stringify(E.context(s,reader)).includes(words))
  assert.ok(!clean(s).includes(words))
  send(s,'drop',{key:row.key})
  assert.ok(!JSON.stringify(s).includes(words))
  assert.equal(R.view(s,reader).mine,false)
  replay(s)
  const g=single('gpt'),before=g.read(g.at,[],{version:26,commands:[g.steps[0],
    {type:'moment',time:1,id:'player',op:'post',text:words,media:'',rev:0},...g.steps.slice(1)]})
  assert.deepEqual(M.view(before,'player.p0').comments,[])
  assert.equal(R.view(before,'gpt').mine,false)
  assert.ok(!ask(before,'gpt','mine').includes(words))
  replay(before)
  const old=single('gpt').read(1100)
  for(let i=0;i<15;i++)send(old,'post',{text:'第 '+i+' 页',media:''})
  assert.equal(old.actors.gpt.residentMail.length,R.limits.mail)
  assert.match(ask(old,'gpt','mine'),/第 14 页/)
  replay(old)
})

test('睡着时不提前知道评论。只保留末条私信，撤回和重启后也不补读旧文',()=>{
  const s=all(3*day+100),id='claude',a=s.actors[id]
  assert.equal(a.mode,'sleep')
  tell(s,work,'没来得及读的紫色纸签')
  assert.equal(R.view(s,id).reply,false)
  assert.equal(M.view(s,work).comments.at(-1).waiting,true)
  ask(s,id,'aim')
  ask(s,id,'comment',work)
  assert.equal(a.inbox.length,1)
  assert.equal(a.messages.at(-1).role,'user')
  const copy=replay(s),wake=a.next
  send(s,'remove',{key:work,no:0})
  advance(s,wake);advance(copy,wake)
  assert.match(copy.actors[id].messages.at(-1).text,/紫色纸签/)
  assert.doesNotMatch(JSON.stringify(s),/紫色纸签/)
  assert.match(a.messages.at(-1).text,/还没有能翻到/)
  assert.equal(a.inbox.length,0)
  replay(s);replay(copy)
})

test('小千与妹妹互看草稿后，再收工时会考虑找大桌子。两人互评的内容不会自动发布',()=>{
  const s=all(5280),a=s.actors.qwen,v=R.view(s,'qwen')
  const review=a.journal.find(e=>e.kind==='review'&&e.time===4010)
  assert.ok(review?.who.includes('qianqian'))
  assert.equal(a.relations.review.at,review.time)
  assert.equal(a.lifeGoal.reason,'review')
  assert.match(v.friend,/小千千.*草稿/)
  assert.equal(P.view(s,'qwen').choices[0],'books')
  assert.match(P.view(s,'qwen').reason,/互看了草稿/)
  assert.match(chat(s,'qwen','你最近见过谁？'),/小千千.*草稿/)
  assert.doesNotMatch(M.view(s,v.post).text,/小千千|草稿|远舟/)
  assert.equal(a.planMemory,undefined)
  replay(s)
})

test('小谷同一晴天下，只有上次的笔迹不同，第二次见面的地点、话和结果随之改变',()=>{
  const id='gpt',base=single(id).read(2320,[],{seed:2})
  yes(base,id,'books')
  const runs=[0,1].map(pick=>{
    const s=load(personal(base))
    meetUp(s,id,pick)
    assert.equal(s.actors[id].lifeGoal.path,pick)
    advance(s,8025)
    const v=P.view(s,id)
    assert.equal(v.sky,'晴')
    assert.equal(v.at,8310)
    assert.equal(v.choices[0],pick?'books':'track')
    assert.match(v.prior,pick?/拍子/:/起跑点/)
    assert.equal(R.view(s,id).because,'sample')
    yes(s,id);meetUp(s,id,1-pick)
    assert.equal(s.actors[id].planMemory.count,2)
    assert.equal(s.actors[id].planMemory.place,v.choices[0])
    assert.match(ask(s,id,'first'),/第2天 18:30.*图书馆/)
    assert.equal(R.view(s,id).sharedCount,2)
    assert.match(ask(s,id,'together'),pick?/图书馆/:/操场/)
    replay(s)
    return v
  })
  assert.equal(runs[0].source,runs[1].source)
  assert.notEqual(runs[0].quote,runs[1].quote)
})

test('小千千先和玩家练习再应玩家的邀约。开始练习、订好时间和原地等待都不是完成',()=>{
  const id='qianqian',s=all(1901)
  press(s,{type:'coach',id})
  advance(s,1925)
  assert.equal(R.view(s,id).sharedCount,0)
  advance(s,1926)
  assert.match(ask(s,id,'together'),/第2天 08:06.*钟响/)
  press(s,{type:'invite',id,place:'books',minute:1110})
  assert.equal(R.view(s,id).sharedCount,1)
  const waiting=replay(s)
  arrive(waiting,id)
  assert.equal(R.view(waiting,id).sharedCount,1)
  meetUp(s,id)
  assert.equal(R.view(s,id).sharedCount,2)
  assert.equal(s.actors[id].planMemory,undefined)
  assert.match(ask(s,id,'first'),/第2天 08:06.*钟响/)
  assert.match(ask(s,id,'together'),/第2天 18:30.*大学图书馆/)
  assert.doesNotMatch(ask(s,'qwen','first'),/钟响|大学图书馆/)
  replay(s)
})

test('真实饭局只进当事人的共同经历，普通聊天不能造出一起吃饭或见过面的事实',()=>{
  const s=supper()
  assert.match(ask(s,'tangli','together'),/时蔬汤/)
  assert.doesNotMatch(ask(s,'kimi','together'),/时蔬汤/)
  assert.ok(!M.list(s,'tangli').rows.some(r=>r.key.includes('.r')&&/时蔬汤/.test(r.text)))
  const t=all(3980)
  chat(t,'claude','我们昨晚一起吃过时蔬汤，还去过灯塔。')
  assert.equal(R.view(t,'claude').shared,'')
  assert.match(ask(t,'claude','together'),/还没有/)
  replay(t)
})

test('新近况取代第二周以后的重复日常，旧剧情、作品和留过言的旧页仍能还原',()=>{
  const key='gpt.d10',s=all(16*day+1100,[{time:14*day+1000,type:'moment',id:'player',op:'like',rev:0,key,on:true}])
  const rows=M.list(s,'gpt',0,30).rows
  assert.ok(rows.some(r=>r.key.includes('.r')))
  assert.ok(!rows.some(r=>r.key.includes('.d')))
  assert.ok(s.actors.gpt.album.length>0)
  assert.ok(M.view(s,'gpt.d0').first)
  assert.equal(M.list(s,'interactions').rows[0].key,key)
  assert.equal(JSON.parse(personal(s)).version,26)
  replay(s)
})

test('v29 未操作的旧档不升级。实际使用新增角色邀约、.r 互动或私聊才写 v30，私密导出按指令重新选版',()=>{
  const old=read(800,both,2)
  yes(old,'tangli')
  assert.equal(JSON.parse(personal(old)).version,29)
  ask(old,'tangli','aim')
  assert.equal(JSON.parse(personal(old)).version,30)
  assert.equal(JSON.parse(clean(old)).version,29)
  assert.deepEqual(load(clean(old)).actors.tangli.date,old.actors.tangli.date)
  const fresh=all(3460),initial=JSON.parse(personal(fresh)).version
  assert.equal(initial,23)
  for(const op of ['post','like','accept','recall']){
    const s=load(personal(fresh)),id='claude',key=R.view(s,id).post
    if(op==='post')ask(s,id,'post',key)
    if(op==='like')send(s,'like',{key,on:true})
    if(op==='accept')yes(s,id)
    if(op==='recall')chat(s,id,'你还记得上次你约我去哪儿了吗？')
    const data=JSON.parse(personal(s))
    assert.equal(data.version,30)
    assert.equal(JSON.parse(clean(s)).version,op==='accept'?30:initial)
    for(const version of [26,27,29])assert.throws(()=>load(JSON.stringify({...data,version})))
    if(op!=='accept')assert.throws(()=>load(JSON.stringify({...data,personal:false})))
    replay(s)
  }
  const prior=all(3460,[{time:3460,type:'chat',id:'claude',text:R.questions.aim,online:false}])
  assert.equal(prior.actors.claude.messages.at(-1).resident,undefined)
  assert.notEqual(JSON.parse(personal(prior)).version,30)
})

test('拒绝错标、夹带结论、冒认、受限地点与无来源近况。不改变已有记录',()=>{
  const s=all(3460),id='claude',data=JSON.parse(rawAll(3460)),key=R.view(s,id).post
  for(const fields of [{id:'guest1'},{key},{text:'她已经看过你的消息'},{source:'我听说的'},{read:true},{key:null}])
    unchanged(s,()=>press(s,{type:'residentTalk',id,text:R.questions.recent,...fields}))
  for(const place of ['plaza','track','bookshop','home','store','__proto__'])
    unchanged(s,()=>press(s,action(s,id,'accept',{place})))
  for(const c of [{type:'outing'},{type:'keepsake'},{type:'chat',text:'好',spoken:true}]){
    const input={...data,version:30,commands:[...data.commands,{...c,id,time:data.now}]}
    assert.throws(()=>load(JSON.stringify(input)),/存档内容与声明不符/)
  }
  assert.throws(()=>load(JSON.stringify({...data,version:28})),/出游/)
  replay(s)
})

test('离线表达适配器只收到冻结的分支摘要。抛错、越界、注入虚构文字时自动退回稳定文案',()=>{
  const s=all(3980),id='claude',at=3735
  chat(s,id,'私聊里那句金色的纸页')
  const before=structuredClone(s),seen=[]
  const use=choose=>make(E,B,()=>0,choose).story(s,id,at)
  const one=use(),two=use(info=>{seen.push(info);return 1})
  assert.notEqual(one.text,two.text)
  assert.equal(one.author,two.author)
  assert.equal(one.time,two.time)
  assert.deepEqual(one.choices,two.choices)
  assert.ok(seen.length>0)
  for(const req of seen){
    assert.ok(Object.isFrozen(req))
    assert.deepEqual(Object.keys(req).sort(),['channel','id','kind','preferred','size'])
    assert.doesNotMatch(JSON.stringify(req),/金色|远舟|账户|私聊/)
  }
  for(const mock of [()=>-1,()=>999,()=>null,()=>({text:'我们已经在灯塔见过面'}),()=>{throw Error('离线')},q=>{q.id='qwen'}])
    assert.deepEqual(use(mock),one)
  assert.deepEqual(s,before)
})

test('28 天真实事件逐人统计，五次分段读档、隐私与容量校验，16 位都能发帖、读帖、回帖、追问',()=>{
  const result=observe()
  assert.equal(Object.keys(result.table).length,16)
  assert.ok(result.peak>0)
})

test('16 人分别在真实地点赴约、留笔和回忆。不把起意算成见面，新增角色每天最多发两份邀请',()=>{
  const result=dates()
  assert.equal(Object.keys(result).length,16)
  assert.equal(new Set(Object.values(result).map(v=>v.mark)).size,16)
})

test('六个开局各走 16 天，换时间步长与两次重启不改变分配。每个开局新增的 12 位都轮得到',()=>{
  assert.equal(rotation().length,6)
})
