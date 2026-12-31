'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const E=require('../World/session'),B=require('../World/catalog'),P=require('../World/phone')
const pages=require('../World/work-pages'),peers=require('../World/peer-motion')
const {steps,file}=require('../tools/whisper_samples.cjs').visit('gpt')
const avatar=steps[0],join={type:'sisters',id:'player',time:1}
const moved=[avatar,join]
const visit=[...moved,
  {type:'depart',time:375,site:E.city.venues.pier},{type:'introduce',time:460,id:'wenwen'},
  {type:'depart',time:470,site:'tushu1'},{type:'introduce',time:585,id:'qianqian'}]
const read=(now,commands=moved,version=23)=>E.load(file(now,[],{commands,version})).state
const ids=['qianqian','wenwen']
const readers=[...visit,{type:'introduce',time:589,id:'qwen'},{type:'depart',time:600,site:'zhonglou1'},
  {type:'introduce',time:680,id:'yuanbao'},{type:'introduce',time:681,id:'gpt'}]
const suggest=(time,route)=>ids.map(id=>({type:'suggest',time,id,route}))

test('接来妹妹是一次公开操作，旧档不自动增员，原有 14 个模板与 11 位专属角色不变',()=>{
  assert.equal(Object.keys(B.profiles).length,14)
  assert.equal(Object.keys(B.stars).length,11)
  assert.deepEqual(B.sisters.map(p=>p.id),ids)
  const before=read(1,[avatar],17),s=read(1)
  assert.equal(E.canWelcomeSisters(before),true)
  assert.equal(before.sisters,undefined)
  assert.equal(JSON.parse(E.save(before)).version,17)
  assert.equal(E.canWelcomeSisters(s),false)
  assert.deepEqual(s.ids,[...before.ids,...ids])
  assert.deepEqual(s.sisters,{start:1,count:1})
  assert.equal(before.floor.fund-s.floor.fund,s.actors.wenwen.cash+s.actors.qianqian.cash)
  assert.deepEqual(s.player.contacts,{})
  assert.equal(P.create().list(s).rows.length,0)
  for(const id of ids){
    assert.equal(s.roster[id].id,id)
    assert.equal(s.roster[id].model,undefined)
    assert.equal(B.star(s.roster[id]),null)
    assert.equal(B.profiles[id],undefined)
    assert.ok(s.dressers[id])
    assert.equal(E.city.occupied(s,s.roster[id].home),id)
    assert.equal(s.bonds[E.pair('qwen',id)],5)
  }
  assert.equal(s.bonds[E.pair(...ids)],5)
  assert.notEqual(s.roster.qianqian.home,s.roster.wenwen.home)
  for(const personal of [false,true]){
    const raw=E.save(s,personal),data=JSON.parse(raw)
    assert.equal(data.version,23)
    assert.deepEqual(data.commands.at(-1),join)
    assert.equal(E.save(E.load(raw).state,personal),raw)
  }
  const fresh=E.real.fresh(1)
  assert.equal(E.canWelcomeSisters(fresh),false)
  assert.throws(()=>E.command(fresh,{type:'sisters'}),/先创建/)
  E.command(fresh,avatar)
  assert.match(E.command(fresh,{type:'sisters',name:'冒名',site:'无效',id:'qwen'}),/小千千.*小问问/)
  assert.deepEqual(fresh.commands.at(-1),{...join,time:fresh.now})
  assert.throws(()=>E.command(fresh,{type:'sisters'}),/已经搬来/)
  assert.equal(fresh.commands.length,2)
})

test('只剩一间房时不先接来一个人，也不动公共资金、日志、衣柜、羁绊或指令',()=>{
  const s=read(1,[avatar],17),snapshot=JSON.stringify(s)
  const original=E.city.vacancies
  try{
    E.city.vacancies=original.filter(k=>E.city.occupied(s,k)||k===B.sisters[0].home)
    assert.equal(E.canWelcomeSisters(s),false)
    assert.throws(()=>E.welcome(s,'sisters'),/两间空房/)
    assert.throws(()=>read(1),/两间空房/)
    assert.equal(JSON.stringify(s),snapshot)
  }finally{E.city.vacancies=original}
  assert.equal(E.canWelcomeSisters(s),true)
})

test('玩了多日的私人档后来才接人，公开回放仍按同一分钟入住，旧联系人的已读不串到妹妹身上',()=>{
  const old=read(495,steps,17)
  const local={getItem(){return this.raw},setItem(key,raw){this.raw=raw}}
  P.create(local).read(old,'gpt')
  const when=2*1440+585
  const s=read(when,[...steps,{time:495,type:'note',id:'gpt',text:'只写给小谷的纸条'},{...join,time:when}])
  const shared=E.load(E.save(s)).state
  assert.equal(s.sisters.start,when)
  assert.equal(shared.sisters.start,when)
  assert.equal(shared.sisters.count,s.sisters.count-1)
  assert.equal(shared.actors.gpt.note,'')
  assert.equal(s.actors.gpt.note,'只写给小谷的纸条')
  assert.deepEqual(shared.ids,s.ids)
  for(const id of ids){
    assert.equal(shared.actors[id].mode,'rest')
    assert.equal(shared.actors[id].earned,0)
    assert.equal(shared.roster[id].home,s.roster[id].home)
  }
  const box=P.create(local).list(s)
  assert.deepEqual(box.rows.map(r=>r.id),['gpt'])
  assert.equal(box.unread,0)
})

test('先住下的玩家和自建居民保留姓名与门牌，妹妹的自我介绍和电话簿跟随避重名结果',()=>{
  const guest=(name,home)=>({type:'moveIn',name,home,time:0,model:'qwen',template:'wenxin',job:'wenxin',tint:0,bio:'老朋友'})
  const commands=[{...avatar,name:'小千千'},guest('小问问',B.sisters[1].home),guest('小千千·2',B.sisters[0].home),
    ...visit.slice(1)]
  const s=read(590,commands)
  assert.equal(s.player.name,'小千千')
  assert.equal(s.roster.guest1.name,'小问问')
  assert.equal(s.roster.guest1.home,B.sisters[1].home)
  assert.equal(s.roster.guest2.name,'小千千·2')
  assert.equal(s.roster.guest2.home,B.sisters[0].home)
  assert.equal(new Set(s.ids.map(id=>E.city.roomFor(s,id,'home').key)).size,s.ids.length)
  const rows=P.create().list(s).rows
  assert.deepEqual(rows.map(r=>r.name),['小千千·3','小问问·2'])
  assert.match(rows[0].text,/我叫小千千·3/)
  assert.match(rows[1].text,/我是小问问·2/)
  assert.deepEqual(B.sisters.map(p=>p.name),['小千千','小问问'])
  assert.deepEqual(E.load(E.save(s)).state.roster,s.roster)
})

test('档案禁止降版偷带、重复接来、提前私聊、冒用演员或拿妹妹当创建模板',()=>{
  assert.throws(()=>read(1,moved,22),/声明不符/)
  assert.throws(()=>read(2,[...moved,{...join,time:2}]),/已经搬来/)
  assert.throws(()=>read(1,[avatar,{...join,id:'wenwen'}]),/声明不符/)
  assert.throws(()=>read(2,[avatar,{type:'introduce',id:'qianqian',time:1}]),/无效/)
  assert.throws(()=>read(2,[...moved,{type:'chat',id:'qianqian',text:'在吗',time:2}]),/还不认识/)
  assert.throws(()=>read(2,[...moved,{type:'moveIn',time:2,name:'纸鹤',model:'wenwen',job:'shen',
    template:'wenxin',tint:0,home:'boli88_2105',bio:''}]),/请选择外观/)
})

test('老城空房已满，姐妹在新区另找住处，也能通勤领薪并按时返家',()=>{
  const before=read(1,[avatar],17),C=E.city
  const vacant=C.vacancies.filter(k=>!C.occupied(before,k)&&C.sites[C.doors[k].site].zone===0)
  const neighbors=vacant.map((home,i)=>({type:'moveIn',time:0,name:'街坊'+i,home,
    model:'gpt',job:'qwen',template:'qwen',tint:0,bio:''}))
  const commands=[avatar,...neighbors,join]
  const work=read(600,commands),night=read(1720,commands)
  for(const id of ids){
    assert.notEqual(C.sites[C.roomFor(work,id,'home').site].zone,0)
    assert.equal(work.actors[id].mode,'work')
    assert.ok(night.actors[id].earned>0)
    assert.equal(night.actors[id].place,'home')
    assert.equal(night.actors[id].mode,'sleep')
  }
})

test('两人各自通勤、值班和领薪，望远镜回信依据码头实际水位，私信不会进入公开档',()=>{
  const commute=read(540)
  assert.equal(commute.actors.qianqian.travel.dest,'books')
  const s=read(590,visit),p=P.create(),q=s.actors.qianqian,w=s.actors.wenwen
  assert.equal(q.mode,'work')
  assert.equal(w.mode,'work')
  assert.equal(w.place,'pier')
  assert.equal(q.place,'books')
  assert.equal(E.presence.known(s,'qwen'),false)
  assert.deepEqual(p.list(s).rows.map(r=>r.id),ids)
  assert.match(E.reply(s,q,'你在忙什么'),/图书馆.*折页/)
  assert.match(E.reply(s,q,'值班记录'),/地方志.*折页/)
  assert.match(E.reply(s,q,'聊聊剪纸'),/纸|剪/)
  assert.match(E.reply(s,w,'潮水怎样'),/望远镜.*台阶/)
  const shift=E.context(s,'wenwen').fieldNote
  assert.ok(E.reply(s,w,'水位几级').includes(shift.text))
  const later=read(850,visit)
  for(const id of ids)assert.ok(later.actors[id].earned>0)
  const privateState=read(600,[...visit,
    {type:'note',time:591,id:'wenwen',text:'秘密水线'},
    {type:'chat',time:592,id:'qianqian',text:'今天的纸张',online:true}])
  const agent=E.agents.observe(privateState,'qianqian')
  assert.equal(agent.actorId,'qianqian')
  assert.match(agent.persona,/老港.*制扇铺/)
  assert.doesNotMatch(JSON.stringify(agent),/秘密水线/)
  const personal=E.save(privateState,true),shared=E.save(privateState)
  assert.match(personal,/秘密水线/)
  assert.doesNotMatch(shared,/秘密水线|今天的纸张/)
  assert.equal(JSON.parse(shared).version,23)
  assert.deepEqual(P.create().list(E.load(shared).state).rows.map(r=>r.id),ids)
})

test('每位妹妹能继续聊、留言后醒来回信、赴约、合影、参与周计划和居民相遇',()=>{
  const chat=read(595,[...visit,...ids.flatMap(id=>[
    {time:595,id,type:'chat',text:'我有点累'},{time:595,id,type:'chat',text:'讲件小事吧'}])])
  assert.match(chat.actors.qianqian.messages.at(-1).text,/小鸭子/)
  assert.match(chat.actors.wenwen.messages.at(-1).text,/花裤子/)
  for(const id of ids){
    const messages=[...visit,{time:1400,id,type:'chat',text:'你好'}]
    assert.ok(P.create().list(read(1401,messages)).rows.find(r=>r.id===id).queued)
    const wake=read(1831,messages).actors[id]
    assert.equal(wake.inbox.length,0)
    assert.equal(wake.messages.at(-1).role,'assistant')
    const date=[...visit,{type:'invite',id,time:590,place:'books',minute:1110},
      {type:'attend',time:1111,id},{type:'photo',time:1112,id}]
    const together=read(1112,date)
    assert.equal(together.actors[id].kept,1)
    assert.equal(together.player.photos[0].id,id)
    assert.deepEqual(E.load(E.save(together)).state.player.photos,together.player.photos)
  }
  const week=read(12500,visit)
  for(const id of ids){
    const a=week.actors[id]
    assert.ok(a.album.length&&a.skill)
    assert.ok(E.context(week,id).week.goal)
    assert.ok(week.ids.some(k=>k!==id&&k!=='qwen'&&!ids.includes(k)&&week.bonds[E.pair(k,id)]))
    assert.equal(a.postcard,undefined)
  }
})

test('两位妹妹各自选题和轮休，原本选墨羽与澄汐的自建居民仍按原来的题材创作',()=>{
  const old=['wenxin','chengxi']
  const guests=old.map((template,i)=>({type:'moveIn',time:1,name:'纸页'+i,home:'boli88_210'+(i+5),
    job:'qwen',model:'gpt',template,tint:0,bio:''}))
  const s=read(850,readers),custom=read(850,[...moved,...guests])
  assert.equal(Object.keys(E.week.plans).length,16)
  for(const [i,id] of ids.entries()){
    const a=s.actors[id],guest=custom.actors['guest'+(i+1)]
    assert.equal(a.template,undefined)
    assert.equal(s.roster[id].template,undefined)
    assert.equal(E.context(s,id).week.goal,E.week.plans[id][1])
    assert.notEqual(E.context(s,id).week.goal,E.week.plans[old[i]][1])
    assert.equal(guest.template,old[i])
    assert.equal(E.context(custom,guest.id).week.goal,E.week.plans[old[i]][1])
    assert.equal(E.context(s,id).week.topic,null)
    assert.equal(E.context(s,id).lastWork,undefined)
    assert.ok(!pages.spread(id,null).includes('<image'))
    assert.ok(pages.note(id,null))
  }
  assert.notEqual(E.context(s,'qianqian').week.nextOff,E.context(s,'wenwen').week.nextOff)
  assert.throws(()=>read(851,[...readers,...suggest(850,0),suggest(851,1)[0]]),/已经选好/)
})

test('同一进度跨两周可选另一条路线，草稿、点评、作者私聊和线上事实都指向当次成品',()=>{
  const first=[...readers,...suggest(850,0)]
  const saved=JSON.parse(E.save(read(5000,first),true))
  const next=[...saved.commands,...suggest(10930,1)]
  const both=read(13800,next)
  const themes=[['开窗的老街','钟声扇穗'],['浮标去哪儿了','石缝里的星星']]
  for(const [i,id] of ids.entries()){
    const a=both.actors[id]
    assert.deepEqual(a.album.map(r=>r.title),themes[i])
    for(const [route,work] of a.album.entries()){
      const p=pages.plate(id,route),e=work.exchange
      assert.equal(work.route,route)
      assert.equal(work.suggested,true)
      assert.equal(p.n,28+i*2+route)
      assert.equal(e.drafts[e.who.indexOf(id)].theme,id)
      assert.equal(E.friendship.imprint(both,id,work).note,p.note)
      assert.match(e.lines[e.who.indexOf(id)],i?/猜猜|藏着/:/折痕|纸边/)
      const partner=peers.read(work.review,{encounter:e,elapsed:0,subminute:0,closePeers:true})
      assert.equal(partner.remark.panel,p.n)
      assert.ok(partner.acting&&partner.voice)
      assert.equal(peers.cues(e).find(q=>q.text===p.note).id,work.review)
      assert.ok(a.messages.some(m=>m.text.includes('你挑的《'+work.title+'》好了。'+work.reveal)))
      assert.equal(E.reply(both,a,'《'+work.title+'》有什么小细节？'),p.detail)
      assert.ok(E.reply(both,a,'《'+work.title+'》谁提了什么意见？').includes(p.note))
    }
    const current=E.context(both,id).lastWork
    assert.equal(current.title,themes[i][1])
    assert.equal(current.detail,pages.plate(id,1).detail)
    assert.equal(current.margin.note,pages.plate(id,1).note)
    assert.doesNotMatch(JSON.stringify(current),/檐下听雨|钟楼余音|台阶上的潮线|消失的小岛/)
  }
  for(const personal of [true,false]){
    const raw=E.save(both,personal),copy=E.load(raw).state
    assert.equal(JSON.parse(raw).version,23)
    for(const id of ids)assert.deepEqual(copy.actors[id].album,both.actors[id].album)
  }
})

test('妹妹周记的封面与内页各取独立画格，细节标记对准原画里的猫、纸燕、红绳和白螺',()=>{
  const png=require('node:fs').readFileSync(require.resolve('../World/portraits/scene-folio-sisters.png'))
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1536,1024])
  const targets=[[673,307],[1368,472],[604,870],[994,923]]
  for(const [i,[u,v]] of targets.entries()){
    const id=ids[Math.floor(i/2)],route=i%2,p=pages.plate(id,route)
    const spread=pages.spread(id,route),cover=pages.cover(id,route)
    const crop=html=>html.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
    assert.match(spread,/href="scene-folio-sisters\.png"/)
    assert.deepEqual(crop(cover),crop(spread))
    const [x,y,w,h]=crop(spread)
    assert.ok(x>=i%2*768&&x+w<=(i%2+1)*768)
    assert.ok(y>=Math.floor(i/2)*512&&y+h<=(Math.floor(i/2)+1)*512)
    assert.ok(Math.abs(x+(.5+(p.x-50)*.5/43.65)*w-u)<1)
    assert.ok(Math.abs(y+(.5+(p.y-50)*.32/25.25)*h-v)<1)
  }
})
