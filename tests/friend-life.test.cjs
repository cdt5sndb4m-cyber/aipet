'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,all,advance,press,chat,tell,read}=require('../tools/resident_samples.cjs')
const {stage}=require('../World/local-save')
const life=(s,op='start',id='qwen')=>press(s,{type:'friendLife',op,id})
const save=s=>E.save(s,true),load=f=>E.load(f).state,ver=f=>JSON.parse(f).version
function repeat(s){
  const copy=load(save(s))
  assert.ok(equal(copy,s),'生活手账读档偏移 '+s.now)
  return copy
}
function prepare(s){
  const real=E.real,now=Date.now
  try{
    Date.now=()=>real.wall(s)
    E.real=require('../World/time')(E,advance)
    return E.prepareLife(s,'qwen')
  }finally{Date.now=now;E.real=real}
}
test('生活手账首次确认升级，v33 升级前副本、容量回滚及私人边界',()=>{
  const s=all()
  press(s,{type:'outing',op:'prefer',key:'thread'})
  press(s,{type:'outing',op:'mutual'})
  press(s,{type:'goal',op:'start',id:'qwen'})
  chat(s,'qwen',E.conversation.lines.inside)
  const raw=save(s),upgrade=prepare(s),old=JSON.parse(raw)
  assert.equal(ver(raw),33)
  assert.equal(upgrade.before,raw)
  assert.equal(save(s),raw)
  assert.equal(s.friendLife,undefined)
  const slots=new Map([['main',raw],['before31','练习'],['before33','再约'],['before34','旧手账']])
  const store={getItem:k=>slots.get(k),setItem:(k,v)=>slots.set(k,v)}
  const change=box=>stage(box,'main',upgrade.after,upgrade.before,'before34')
  assert.throws(()=>change({...store,setItem(k,v){if(k==='main')throw Error('空间不足');slots.set(k,v)}}),/空间不足/)
  assert.equal(slots.get('before34'),'旧手账')
  const undo=change(store)
  assert.equal(slots.get('before34'),raw)
  undo()
  assert.deepEqual([...slots.values()],[raw,'练习','再约','旧手账'])
  upgrade.apply();upgrade.apply()
  assert.equal(save(s),upgrade.after)
  assert.equal(ver(E.save(s)),34)
  assert.throws(()=>life(s))
  assert.throws(()=>press(s,{type:'friendLife',op:'pause',id:'qwen',peers:['gpt']}))
  assert.throws(()=>load(JSON.stringify({...old,version:34})))
  assert.throws(()=>load(JSON.stringify({...JSON.parse(save(s)),version:33})))
  assert.deepEqual(s.friendLife.people,{})
  advance(s,1148)
  assert.equal(s.friendLife.people.qwen?.peers.qianqian,undefined)
  advance(s,1149)
  const link=s.friendLife.people.qwen.peers.qianqian
  assert.equal(link.visits,1)
  assert.equal(link.proof,'outing/1')
  life(s,'pause')
  const before=JSON.stringify(s.friendLife)
  advance(s,3900)
  assert.equal(JSON.stringify(s.friendLife),before)
  assert.equal(ver(E.save(s)),34)
  life(s)
  assert.equal(s.friendLife.people.qwen.peers.qianqian.visits,1)
  assert.ok(equal(repeat(s).friendLife,load(E.save(s)).friendLife))
  assert.doesNotMatch(E.save(s),/localTalk|喜欢在室内/)
})
test('同一分钟同一批在场居民，小克主动接近不同的人，小问问因常遇朋友改变取材地',()=>{
  const s=all()
  life(s)
  advance(s,18278)
  const control=repeat(s)
  life(control,'pause')
  for(const w of [s,control])advance(w,18279)
  const who=w=>w.events.find(e=>e.time===18279&&e.kind==='meet'&&e.who[0]==='claude')
  assert.equal(who(s).who[1],'qianqian')
  assert.equal(who(control).who[1],'tangli')
  assert.equal(s.friendLife.people.claude.pick.proof,who(s).id)
  assert.match(E.friendLife.view(s,'claude').pick,/小千千/)
  advance(s,21934)
  const ordinary=repeat(s)
  life(ordinary,'pause')
  assert.equal(E.friendLife.route(s,s.actors.wenwen).why,'company')
  for(const w of [s,ordinary])advance(w,21935)
  assert.equal(s.actors.wenwen.travel.dest,'pier')
  assert.equal(ordinary.actors.wenwen.travel.dest,'light')
  assert.equal(s.actors.wenwen.skill,ordinary.actors.wenwen.skill)
})
test('两件作品与真实互评齐了才合册，后来见面的读者才能留言，私聊不改变公开内容',()=>{
  const s=all(),key='qwen.f1',post=()=>E.moments.view(s,key),who=()=>E.friendLife.view(s,'qwen')
  life(s)
  assert.deepEqual(who().friends,[])
  advance(s,4050)
  const f=who().friends[0]
  assert.equal(f.id,'qianqian')
  assert.equal(f.days,2)
  assert.equal(who().progress,'已做到')
  assert.equal(who().works.filter(w=>w.at!=null).length,1)
  chat(s,'qwen',E.conversation.lines.company)
  assert.match(s.actors.qwen.messages.at(-1).text,/小千千.*图书馆/)
  advance(s,13443)
  assert.equal(post(),undefined)
  advance(s,13444)
  assert.equal(who().volume,2)
  const proof=s.friendLife.people.qwen.first
  assert.equal(proof.social.goal,'review')
  assert.ok(Object.values(proof.works).every(w=>s.actors.qwen.album.some(p=>p.title===w.title&&p.time===w.at)))
  assert.deepEqual(post().comments,[])
  assert.equal(post().media.kind,'work')
  assert.equal(E.moments.view(s,'qwen.w13444'),undefined)
  assert.equal(E.moments.list(s,'qwen').rows.filter(v=>v.time===13444&&v.media?.kind==='work').length,1)
  assert.equal(E.moments.view(s,'qwen.f2'),undefined)
  advance(s,13798)
  assert.equal(post().comments.length,0)
  advance(s,13799)
  assert.equal(post().comments[0].id,'tangli')
  assert.match(E.friendLife.view(s,'tangli').read,/海风吹过两张明信片/)
  assert.equal(s.friendLife.people.tangli.read.at,proof.peerTime)
  tell(s,key,'先做完的是哪一页？')
  assert.match(post().comments.at(-1).text,/老城屋顶/)
  chat(s,'qwen',E.conversation.lines.collection)
  assert.match(s.actors.qwen.messages.at(-1).text,/第 2 册/)
  const plain=load(E.save(s))
  assert.ok(equal(plain.friendLife,repeat(s).friendLife))
  assert.equal(E.moments.view(plain,key).comments.length,1)
  assert.doesNotMatch(E.save(s),/你更喜欢和谁来往|先做完的是哪一页|长远打算/)
})
test('尚未认识的居民不显示姓名、交友记录和未公开的旧作品',()=>{
  const s=read()
  life(s,'start','kimi')
  advance(s,21*E.DAY)
  assert.ok(s.friendLife.people.qwen)
  assert.equal(E.friendLife.view(s,'qwen'),undefined)
  assert.equal(E.moments.view(s,'qwen.f1'),undefined)
  for(const id of s.ids){
    const v=E.friendLife.view(s,id)
    if(v)assert.ok(v.friends.every(f=>E.residents.known(s,f.id)))
  }
})
test('三种子跨六周，每个人的交友与手账有界，日薪、练习、结伴和存档回放一致',()=>{
  let volumes=0,publications=0,readers=0
  for(const seed of [1,8,17]){
    const s=all(1100,[],{seed})
    life(s)
    for(const id of s.ids)press(s,{type:'goal',op:'start',id})
    press(s,{type:'outing',op:'start'})
    press(s,{type:'outing',op:'mutual'})
    const once=repeat(s)
    for(let d=0;d<42;d++){
      advance(s,(d+1)*E.DAY+239)
      for(const id of s.ids){
        const events=s.actors[id].journal.filter(e=>e.time>=d*E.DAY+300)
        assert.equal(events.filter(e=>e.kind==='pay').length,Number(!E.week.isOff(s,id,d)))
        assert.ok(events.filter(e=>e.kind==='skill').length<=1&&!events.some(e=>e.kind==='miss'))
      }
    }
    advance(once,s.now)
    assert.ok(equal(s,once)&&equal(s,load(E.save(s))))
    assert.equal(s.outings.book.length,33)
    for(const id of s.ids){
      const row=s.friendLife.people[id],v=E.friendLife.view(s,id)
      assert.ok(!row.peers[id]&&Object.keys(row.peers).length<=15&&v.friends.length<=3)
      assert.ok(Object.keys(row.visitors).length<=15&&Object.keys(row.works).length<=2)
      for(const [b,f] of Object.entries(row.peers)){
        const other=s.friendLife.people[b].peers[id]
        assert.equal(other.days,f.days)
        assert.equal(other.proof,f.proof)
      }
      volumes+=v.volume-1
      if(row.first){
        publications++
        assert.ok(row.first.works[0].event!==row.first.works[1].event)
        if(row.first.peer){readers++;assert.ok(row.first.peerTime>row.first.at)}
      }
    }
    assert.ok(JSON.stringify(s.friendLife).length<64000)
  }
  assert.ok(volumes>0&&readers>0)
  console.log({volumes,publications,readers})
})
