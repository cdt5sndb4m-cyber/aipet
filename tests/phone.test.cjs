'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const E=require('../World/session'),P=require('../World/phone')
const {visit}=require('../tools/whisper_samples.cjs')
const {at,read,pick}=visit('gpt')
const storage=()=>({
  writes:0,raw:null,
  getItem(){return this.raw},
  setItem(k,raw){this.raw=raw;this.writes++},
  removeItem(){this.raw=null}
})

test('只列出交换了联系方式的居民，同一分钟按最后收发排序，未读和已读分人计算',()=>{
  const db=storage(),phone=P.create(db)
  assert.deepEqual(phone.list(E.create()),{rows:[],unread:0,letters:[],ready:0})
  const s=read(at,[{time:at,type:'introduce',id:'yuanbao'}])
  E.message(s.actors.shen,at,'没有认识过的人')
  s.actors.shen.postcard={written:at,posted:at}
  s.player.contacts.missing={since:at}
  assert.equal(phone.read(s,'shen'),false)
  assert.equal(phone.read(s,'missing'),false)
  assert.equal(phone.read(s,'constructor'),false)
  const first=phone.list(s)
  assert.equal(first.unread,2)
  assert.deepEqual(first.rows.map(r=>[r.id,r.name,r.at]),[['yuanbao','金铃',at],['gpt','小谷',at]])
  assert.equal(first.letters.length,0)
  assert.equal(first.ready,0)
  assert.equal(db.writes,0)
  assert.equal(phone.read(s,'gpt'),true)
  assert.equal(phone.read(s,'gpt'),true)
  assert.equal(db.writes,1)
  const a=s.actors.gpt
  E.message(a,at,'先去路灯那边等我。')
  E.message(a,at,'先去路灯那边等我。')
  const next=phone.list(s)
  assert.equal(next.unread,3)
  assert.deepEqual(next.rows.map(r=>[r.id,r.unread]),[['gpt',2],['yuanbao',1]])
  E.message(a,at,'好','user')
  assert.deepEqual(phone.list(s).rows[0],{id:'gpt',name:'小谷',at,text:'好',role:'user',unread:2,
    queued:false,asleep:false})
  phone.read(s,'gpt')
  assert.equal(phone.list(s).unread,1)
  s.roster.gpt={...s.roster.gpt,name:'<伪造姓名>'}
  assert.equal(phone.read(s,'gpt'),false)
  assert.deepEqual(phone.list(s).rows.map(r=>r.id),['yuanbao'])
})

test('同一分钟收发超过 60 条后读档，仍能分清同文回复和新到的消息，已移出窗口的消息不留红点',()=>{
  const db=storage(),chat={time:at,type:'chat',id:'gpt',text:'早安'}
  const messages=Array(35).fill(chat),s=read(at,messages)
  assert.equal(s.actors.gpt.messages.length,60)
  const phone=P.create(db)
  assert.equal(phone.list(s).unread,1)
  phone.read(s,'gpt')
  const again=E.load(E.save(s,true)).state
  assert.equal(P.create(db).list(again).unread,0)
  const more=read(at,[...messages,chat,chat,chat])
  const next=P.create(db)
  assert.equal(next.list(more).unread,3)
  next.read(more,'gpt')
  for(let i=0;i<70;i++)E.message(more.actors.gpt,at,'再走一圈？')
  assert.equal(next.list(more).unread,60)
  next.read(more,'gpt')
  E.message(more.actors.gpt,at,'再走一圈？')
  assert.equal(next.list(more).unread,1)
})

test('本机只记数字，打开、阅读都不改原消息、在线请求、存档、私人备忘或角色状态',()=>{
  const db=storage(),phone=P.create(db)
  const s=read(at,[{time:at,type:'note',id:'gpt',text:'私人备忘'},
    {time:at,type:'chat',id:'gpt',text:'不公开的问候',online:true}])
  const raw=E.save(s,true),publicRaw=E.save(s),snapshot=JSON.stringify(s),packet=E.agents.observe(s,'gpt')
  const row=phone.list(s).rows[0]
  assert.equal(row.text,'不公开的问候')
  assert.ok(!JSON.stringify(row).includes('私人备忘'))
  row.text='外部改动'
  assert.equal(phone.list(s).rows[0].text,'不公开的问候')
  phone.read(s,'gpt')
  assert.match(db.raw,/^[\d,\[\]-]+$/)
  assert.deepEqual(Reflect.ownKeys(s.actors.gpt.messages.at(-1)),['time','role','text'])
  assert.equal(JSON.stringify(s),snapshot)
  assert.deepEqual(E.agents.observe(s,'gpt'),packet)
  assert.equal(E.save(s,true),raw)
  assert.equal(E.save(s),publicRaw)
  const shared=E.load(publicRaw).state
  assert.doesNotMatch(JSON.stringify(P.create().list(shared)),/不公开的问候|私人备忘/)
})

test('同世界正常重启保留已读，换世界或导入同种子旧档不继承别人的已读',()=>{
  const db=storage(),phone=P.create(db),s=read()
  phone.read(s,'gpt')
  assert.equal(P.create(db).list(read()).unread,0)
  const other=read()
  other.seed++
  assert.equal(P.create(db).list(other).unread,1)
  const anotherDay=read()
  anotherDay.timeline.epochDay++
  assert.equal(P.create(db).list(anotherDay).unread,1)
  const moved=read()
  moved.player.contacts.gpt.source++
  assert.equal(P.create(db).list(moved).unread,1)
  phone.reset()
  assert.equal(db.raw,null)
  const replacement=read()
  assert.equal(phone.list(replacement).unread,1)
  phone.read(replacement,'gpt')
  assert.equal(phone.list(s).unread,1)
})

test('本机标记损坏、读写空间受限时，仍可在内存中查收、标记和重置',()=>{
  const s=read()
  function unavailable(){throw Error('拒绝访问')}
  const db=storage()
  P.create(db).read(s,'gpt')
  const data=JSON.parse(db.raw)
  data[3][0][3]=9000
  for(const broken of [{getItem:unavailable,setItem:unavailable,removeItem:unavailable},
    {getItem:()=>'{坏数据'},{getItem:()=>JSON.stringify(data)},null]){
    const phone=P.create(broken)
    assert.equal(phone.list(s).unread,1)
    assert.equal(phone.read(s,'gpt'),true)
    assert.equal(phone.list(s).unread,0)
    phone.reset()
    assert.equal(phone.list(s).unread,1)
  }
})

test('浏览器禁止访问 localStorage 时，页面仍加载手机并可查看和标记',()=>{
  const fs=require('node:fs'),vm=require('node:vm')
  const page=fs.readFileSync(require.resolve('../World/index.html'),'utf8')
  const scripts=Array.from(page.matchAll(/<script src="([^"]+)"/g),m=>m[1])
  assert.ok(scripts.indexOf('phone.js')>scripts.indexOf('engine.js'))
  assert.ok(scripts.indexOf('phone.js')<scripts.indexOf('ui.js'))
  const browser={BayWorld:E,BayCatalog:require('../World/catalog'),BayFaces:require('../World/faces'),
    get localStorage(){throw Error('私密浏览')}}
  vm.runInNewContext(fs.readFileSync(require.resolve('../World/phone'),'utf8'),browser)
  const phone=browser.BayPhone.create(),s=read()
  assert.equal(phone.list(s).unread,1)
  assert.equal(phone.read(s,'gpt'),true)
  assert.equal(phone.list(s).unread,0)
})

test('夜里留言沿用原收件箱，醒来只读到实际产生的回信',()=>{
  const db=storage(),chat=[{time:1383,id:'gpt',type:'chat',text:'小谷在吗'}]
  const night=read(1385,chat),phone=P.create(db)
  assert.deepEqual(phone.list(night).rows[0],{id:'gpt',name:'小谷',at:1383,text:'小谷在吗',
    role:'user',queued:true,asleep:true,unread:0})
  phone.read(night,'gpt')
  assert.deepEqual(night.actors.gpt.inbox,['小谷在吗'])
  const day=read(1800,chat),row=P.create(db).list(day).rows[0]
  assert.equal(row.asleep||row.queued,false)
  assert.equal(row.role,'assistant')
  assert.equal(row.text,day.actors.gpt.messages.at(-1).text)
  assert.equal(row.at,1800)
  assert.equal(row.unread,1)
})

test('主动联系与配画、盖戳、取信分开显示，手机不提前展示卡片或替玩家签收',()=>{
  const db=storage(),choice=pick(0)
  P.create(db).read(read(at,[choice]),'gpt')
  const stages=[[1200,'等图书馆配画','written'],[2400,'等邮差盖戳','illustrated'],
    [3400,'等你来取','posted'],[3401,'已签收','claimed']]
  for(const [t,stage,field] of stages){
    const commands=[choice]
    if(field==='claimed')commands.push({type:'collectMail',site:'zhonglou1',time:3400})
    const s=read(t,commands),card=s.actors.gpt.postcard,before=JSON.stringify(card)
    const box=P.create(db).list(s)
    assert.deepEqual(box.letters,[{id:'gpt',name:'小谷',stage,at:card[field]}])
    assert.equal(box.ready,Number(field==='posted'))
    assert.equal(JSON.stringify(card),before)
    assert.equal(box.unread,1)
    assert.match(box.rows[0].text,/半圈/)
  }
})

test('自建居民用自己的名字，老公共档只有联系方式时不凭空生成消息',()=>{
  const K=require('../tools/kitchen_samples.cjs'),home='z25r0b7_501'
  const route=[K.avatar,K.walk(1000,E.city.doors[home].site),
    {time:1080,type:'moveIn',name:'海芽',home,model:'shen',tint:0,job:'shen',template:'shen',bio:''},
    {time:1080,type:'introduce',id:'guest1'}]
  const guest=E.load(K.take(1080,route)).state
  assert.deepEqual(P.create().list(guest).rows.map(r=>[r.id,r.name]),[['guest1','海芽']])
  const old=E.load(JSON.stringify({format:'aipet-bay',version:3,seed:1,weekStart:0,cityAt:0,
    now:1300,personal:true,wallTime:0,commands:[{id:'gpt',type:'chat',time:1300,text:'私人话'}]})).state
  const shared=E.load(E.save(old)).state
  assert.deepEqual(P.create().list(shared).rows,[{id:'gpt',name:'小谷',at:1300,role:'',text:'',
    asleep:false,queued:false,unread:0}])
})
