'use strict'
// 保留原候选代码及测试档不动。只把三期的 JS 读档器展开到本候选的临时目录。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {E,R,P,all,rawAll,single,advance,yes,meetUp,chat,tell,send}=require('./resident_samples.cjs')
const hash='9a6aece',root=path.resolve('build','conversation-compat',hash)
fs.mkdirSync(root,{recursive:true})
const archive=cp.execFileSync('git',['archive','--format=tar',hash,'World/*.js'],{maxBuffer:32*1024*1024})
cp.execFileSync('tar',['-xf','-','-C',root],{input:archive})
const old=require(path.join(root,'World','session.js'))
const C=E.conversation,L=C.lines
const plain=(time,id,text)=>({time,id,type:'chat',online:false,text})
const topic=(time,id,kind,key)=>({time,id,type:'residentTalk',text:R.questions[kind],...(key?{key}:{})})
const comment=(time,key,text,rev=0)=>({time,id:'player',type:'moment',op:'comment',key,text,to:'',rev})
const previous=(time,commands)=>rawAll(time,commands,{version:30,personal:true})
const notes=[]
function world(s){
  return {time:s.now,events:s.events,playerSite:s.player.site,playerCash:s.player.cash,bonds:s.bonds,
    cast:s.ids.map(id=>{
      const {cash,mode,next,date,planMemory,skill,place,diary}=s.actors[id]
      return {id,cash,mode,next,date,planMemory,skill,place,posts:Object.keys(diary?.posts||{})}
    })}
}
function historical(raw,label){
  const prior=old.load(raw),file=old.save(prior.state,prior.personal,prior.wallTime)
  const now=E.load(file),s=now.state
  assert.equal(E.save(s,now.personal,now.wallTime),file)
  assert.deepEqual(world(s),world(prior.state))
  for(const id of s.ids){
    assert.deepEqual(s.actors[id].messages.map(({focus,...m})=>m),prior.state.actors[id].messages)
    assert.equal(s.actors[id].meetingTaste,undefined)
  }
  for(const key of Object.keys(prior.state.player.moments?.marks||{})){
    const then=old.moments.view(prior.state,key),item=E.moments.view(s,key)
    assert.equal(item.text,then.text)
    assert.deepEqual(item.comments,then.comments)
  }
  notes.push('v'+now.version+' '+label+' OK')
  return s
}
function downgrade(s,label){
  const raw=E.save(s,true),back=old.load(raw).state
  assert.equal(JSON.parse(raw).version,30)
  assert.deepEqual(world(s),world(back))
  assert.deepEqual(world(E.load(old.save(back,true)).state),world(s))
  assert.doesNotMatch(JSON.stringify(back),/我更喜欢在室内见面|把我的见面偏好改成户外/)
  assert.deepEqual(E.load(raw).state,s)
  notes.push('v30 '+label+' readable by stage 3, private words hidden, world unchanged OK')
}
const id='claude',k='claude.r3735'
const orig=historical(previous(3980,[plain(3980,id,L.practice),plain(3980,id,L.next)]),'ordinary chat')
const original=orig.actors[id].messages.filter(m=>m.role==='assistant').slice(-2).map(m=>m.text)
const fresh=all(3980)
console.log(JSON.stringify({questions:[L.practice,L.next],stage3:original,stage4:[chat(fresh,id,L.practice),chat(fresh,id,L.next)]}))
const before=historical(previous(3980,[plain(3979,id,L.inside),plain(3980,id,L.inside),topic(3980,id,'aim')]),'old preference words not reinterpreted')
chat(before,id,L.inside)
assert.equal(before.actors[id].meetingTaste.count,1)
const mixed=historical(previous(3980,[comment(3980,k,L.compare),topic(3980,id,'post',k),topic(3980,id,'comment',k)]),'old comment and anchored questions')
const originalAnswer=E.moments.view(mixed,k).comments.at(-1).text
tell(mixed,k,L.compare)
const revised=E.moments.view(mixed,k).comments
assert.ok(revised.some(c=>c.text===originalAnswer))
assert.notEqual(revised.at(-1).text,originalAnswer)
assert.deepEqual(E.load(E.save(mixed,true)).state,mixed)
downgrade(mixed,'old then new comment in the same minute')
send(mixed,'remove',{key:k,no:1})
assert.deepEqual(E.load(E.save(mixed,true)).state,mixed)
historical(previous(4420,[topic(4420,id,'post',k)]),'resident asleep')
historical(previous(5280,[topic(5280,'qwen','read'),topic(5280,'qwen','friend')]),'sisters review')
historical(previous(11040,[comment(11040,'gpt.r10502','这一圈？'),topic(11040,'gpt','comment','gpt.r10502')]),'shared training page')
const g=single('gpt'),base=g.read(2320,[],{seed:2})
yes(base,'gpt','books')
meetUp(base,'gpt',0)
advance(base,8025)
const x=historical(E.save(base,true),'first visit and second invitation')
assert.equal(P.view(x,'gpt').choices[0],'track')
chat(x,'gpt',L.inside)
advance(x,8026)
chat(x,'gpt',L.inside)
assert.equal(P.view(x,'gpt').choices[0],'books')
yes(x,'gpt')
downgrade(x,'confirmed alternative')
meetUp(x,'gpt',1)
chat(x,'gpt',L.mark)
downgrade(x,'second visit and choice')
chat(x,'gpt',L.forget)
advance(x,22*E.DAY+950)
downgrade(x,'redacted and resumed')
const oldReply=historical(previous(11040,[plain(11040,'shen','小谷最近在忙什么？')]),'old named question')
const present=all(11040)
console.log(JSON.stringify({question:'小谷最近在忙什么？',stage3:oldReply.actors.shen.messages.at(-1).text,
  stage4:['shen','glm','claude'].map(who=>[who,chat(present,who,'小谷最近在忙什么？')])}))
const rumor='听说小谷昨天去了灯塔，是真的吗？'
const then=historical(previous(11040,[plain(11040,'claude',rumor)]),'unverified trip in ordinary chat')
console.log(JSON.stringify({question:rumor,stage3:then.actors.claude.messages.at(-1).text,stage4:chat(present,'claude',rumor)}))
console.log(notes.join('\n'))
