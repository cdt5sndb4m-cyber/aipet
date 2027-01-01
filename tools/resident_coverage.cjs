'use strict'
// 只有本机合成档。在同一座城观察 28 天。每次接下邀请都从相应时点分出独立回放。
const assert=require('node:assert/strict')
const B=require('../World/catalog')
const {E,P,R,M,all,ask,tell,send,advance,read,both,postWorld,yes,meetUp,chat,recall}=require('./resident_samples.cjs')
const actors=Object.keys(B.characters)
const reload=(s,priv=true)=>E.load(E.save(s,priv)).state
const day=E.DAY
function residentBytes(s){
  return Buffer.byteLength(JSON.stringify(s.ids.map(id=>{
    const {diary,relations,lifeGoal,intention,planMemory,residentMail}=s.actors[id]
    return {diary,relations,lifeGoal,intention,planMemory,residentMail}
  })))
}
function observe(){
  const s=all(),start=reload(s)
  const table=Object.fromEntries(actors.map(id=>[id,{name:s.roster[id].name,posts:0,comments:0,reads:0}]))
  assert.deepEqual(new Set(s.ids),new Set(actors))
  let split=start,peak=0
  for(let n=1;n<=28;n++){
    const end=(n+1)*day-1
    advance(s,end)
    advance(split,end-600);advance(split,end)
    if([3,8,14,21,28].includes(n)){
      split=reload(split)
      assert.deepEqual(split,s)
    }
    for(const id of s.ids){
      const a=s.actors[id],v=R.view(s,id),keys=R.recent(s,id),row=table[id]
      if(!a.diary)continue
      const {diary,relations}=a
      assert.ok(Object.keys(diary.posts).length<=R.limits.posts)
      assert.ok(Object.keys(relations?.friends||{}).length<=R.limits.peers)
      assert.equal(new Set(keys.map(k=>M.view(s,k).text)).size,keys.length)
      row.work=v.work;row.skill=v.practice
      let perDay=0
      for(const key of keys){
        const post=M.view(s,key),proof=diary.posts[post.time]
        if(E.day(post.time)===n){
          perDay++;row.posts++
          assert.ok(a.journal.some(e=>e.kind===proof.kind&&e.time===post.time&&e.who[0]===id))
          assert.equal(post.author,id)
          assert.ok(post.text.startsWith(R.voice.fact(id,proof)))
        }
        if(proof.peer&&E.day(proof.peerTime)===n){
          const {peer,peerTime}=proof
          assert.ok(proof.at<peerTime&&peerTime<=s.now)
          assert.ok(a.journal.some(e=>['meet','review'].includes(e.kind)&&e.time===peerTime&&e.who.includes(peer)))
          assert.ok(post.comments.some(c=>c.id===peer&&c.time===peerTime))
          row.comments++;table[peer].reads++
        }
      }
      assert.ok(perDay<=1)
      if(n>=15)assert.ok(!M.list(s,id,0,32).rows.some(r=>r.key.includes('.d')))
    }
    peak=Math.max(peak,residentBytes(s))
  }
  const uninterrupted=all(s.now)
  assert.deepEqual(uninterrupted,s)
  // 用真实评论接入私聊，不把“看过”或好感度直接写进人物身上。
  advance(s,29*day+960)
  for(const [id,item] of Object.entries(table)){
    assert.ok(item.posts&&item.comments&&item.reads&&item.work&&item.skill,id+' 证据不足')
    const v=R.view(s,id),key=v.post,row=M.view(s,key)
    assert.ok(v.read&&v.aim&&v.friend, id+' 尚无见面或公开阅读记录')
    const text='写给'+item.name+'的书签'+id
    tell(s,key,text)
    const reply=M.view(s,key).comments.at(-1)
    assert.equal(reply.id,id)
    const privateLine=ask(s,id,'comment',key)
    assert.ok(privateLine.includes(text)&&privateLine.includes(reply.text))
    assert.ok(!E.save(s,false).includes(text))
    for(const other of s.ids){
      assert.ok(!JSON.stringify(E.context(s,other)).includes(text))
      if(other!==id)assert.ok(!JSON.stringify(s.actors[other]).includes(text))
    }
    assert.ok(ask(s,id,'post',key).includes(E.stamp(row.time)))
    item.followUp=true
  }
  assert.deepEqual(reload(s),s)
  return {table,peak}
}
function dates(){
  const s=all(),result={},byDay={},seen=new Set()
  function check(base,id){
    const u=reload(base),v=P.view(u,id),place=v.choices[0]
    assert.equal(v.phase,'offered')
    assert.ok(u.actors[id].date==null&&!u.actors[id].planMemory)
    assert.ok(u.actors[id].journal.some(e=>e.time===v.from&&e.who.includes(id)))
    if(R.extra(id)){
      assert.ok(u.actors[id].journal.some(e=>e.time===v.from&&e.kind===u.actors[id].intention.cause.kind))
      if(v.sky==='雨')assert.ok(!v.choices.includes(R.dates[id].place))
    }
    yes(u,id)
    assert.equal(u.actors[id].planMemory,undefined)
    const pick=Object.keys(result).length%2
    meetUp(u,id,pick)
    const a=u.actors[id],m=a.planMemory
    assert.equal(m.pick,pick)
    assert.equal(m.place,place)
    assert.equal(m.count,1)
    assert.equal(a.relations.player.last.at,m.time)
    assert.equal(m.paid,0)
    assert.ok(chat(u,id,recall).includes(B.places[place].name))
    assert.ok(ask(u,id,'together').includes(B.places[place].name))
    assert.deepEqual(reload(u),u)
    assert.deepEqual(reload(u,false).actors[id].planMemory,m)
    result[id]={from:v.from,met:m.time,place:B.places[place].name,mark:v.choicesText[pick]}
  }
  for(let t=s.now;t<16*day;t+=20){
    advance(s,t)
    for(const id of Object.keys(R.dates)){
      const p=s.actors[id].intention
      if(p?.offered==null||seen.has(id+'/'+p.offered))continue
      const d=E.day(p.offered)
      seen.add(id+'/'+p.offered)
      byDay[d]=(byDay[d]||0)+1
      assert.ok(byDay[d]<=2)
      assert.ok(p.offered%day>=570&&p.offered%day<=1260)
      if(!result[id]&&p.phase==='offered'&&P.view(s,id).choices.length)check(s,id)
    }
  }
  // 保留原本的条件。面包和明信片必须真正完成，不用下班事件冒充它们。
  for(const id of ['tangli','kimi'])check(read(800,both,2),id)
  check(postWorld(),'wenxin')
  check(postWorld(1897),'yuanbao')
  assert.deepEqual(new Set(Object.keys(result)),new Set(actors))
  return result
}
function rotation(){
  const stats=[],roles=Object.keys(R.dates)
  for(let seed=1;seed<=6;seed++){
    const s=all(1100,[],{seed}),ids=new Set()
    let split=reload(s),cap=0,total=0
    for(let n=1;n<=16;n++){
      const end=(n+1)*day-1
      advance(s,end)
      advance(split,n*day+635);advance(split,end)
      if(n===5||n===11)split=reload(split)
      let count=0
      for(const id of roles){
        const p=s.actors[id].intention
        if(p?.offered!=null&&E.day(p.offered)===n){ids.add(id);count++}
      }
      assert.ok(count<=2)
      cap=Math.max(cap,count)
      total+=count
    }
    assert.deepEqual(s,split)
    assert.deepEqual(ids,new Set(roles))
    stats.push({seed,offering:ids.size,cap,total})
  }
  return stats
}
// 长离线单独执行，避免日常小改动跑一整年。保留一条玩家确实写过的评论，检查旧页和撤回。
function year(){
  const start=3980,id='claude',key='claude.r3735',words='跨年后仍未拆开的蓝纸签'
  const s=all(start)
  tell(s,key,words)
  const original=M.view(s,key).text,file=E.save(s,true)
  const split=reload(s)
  let peak=0,posts=0,peers=0
  for(let n=1;n<=365;n++){
    advance(split,start+n*day)
    peak=Math.max(peak,residentBytes(split))
    for(const who of split.ids){
      const a=split.actors[who]
      posts=Math.max(posts,Object.keys(a.diary.posts).length)
      peers=Math.max(peers,Object.keys(a.relations?.friends||{}).length)
      const lines=R.recent(split,who).map(k=>M.view(split,k).text)
      assert.equal(new Set(lines).size,lines.length)
    }
  }
  assert.ok(posts<=R.limits.posts&&peers<=R.limits.peers)
  advance(s,start+365*day)
  assert.deepEqual(s,split)
  const after=E.save(s,true),copy=E.load(after).state
  assert.deepEqual(JSON.parse(after).commands,JSON.parse(file).commands)
  assert.deepEqual(copy,s)
  assert.ok(!copy.actors[id].diary.posts[3735])
  assert.equal(M.view(copy,key).text,original)
  assert.ok(ask(copy,id,'comment',key).includes(words))
  assert.ok(!E.save(copy,false).includes(words))
  send(copy,'remove',{key,no:0})
  assert.ok(!JSON.stringify(copy).includes(words))
  assert.equal(M.view(copy,key),undefined)
  assert.deepEqual(reload(copy),copy)
  return {days:365,peak,posts,peers,commands:s.commands.length,
    beforeBytes:Buffer.byteLength(file),afterBytes:Buffer.byteLength(after),retracted:true}
}
if(require.main===module&&process.argv[2]==='--year')console.log(JSON.stringify(year()))
else if(require.main===module){
  const {table,peak}=observe(),visits=dates()
  for(const [id,x] of Object.entries(table))Object.assign(x,visits[id])
  console.table(table)
  console.log('28 days, peak derived actor data (JSON bytes)',peak)
  const seats=rotation()
  console.table(seats)
  console.log(JSON.stringify({table,peak,seats}))
}
module.exports={observe,dates,rotation}
