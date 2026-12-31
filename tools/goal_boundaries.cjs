'use strict'
// 只在独立候选的 build 下运行三、四期读档器和出游脚本快照。没有同步、检出或合入。
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const assert=require('node:assert/strict')
const {E,rawAll,single,press}=require('./resident_samples.cjs')
const root=path.resolve(__dirname,'..'),scratch=path.join(root,'build','goal-boundaries')
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,maxBuffer:32*1024*1024})
const write=(dir,name,data)=>{
  fs.mkdirSync(path.dirname(path.join(dir,name)),{recursive:true})
  fs.writeFileSync(path.join(dir,name),data)
}
function snapshot(rev,tag=rev){
  const dest=path.join(scratch,tag)
  fs.mkdirSync(dest,{recursive:true})
  const input=git('archive','--format=tar',rev,'World/*.js','World/index.html','tools/whisper_samples.cjs')
  cp.execFileSync('tar',['-xf','-','-C',dest],{input})
  return dest
}
function reader(dir){
  const advance=require(path.join(dir,'World/engine.js')).advance
  const game=require(path.join(dir,'World/session.js'))
  // 只有这个独立的历史读档器使用测试档的分钟。
  game.real.sync=()=>false
  return {game,advance}
}
const base=snapshot('b00b56a'),prior=snapshot('b73f705')
const third=reader(snapshot('9a6aece')).game,{game:fourth,advance}=reader(prior)
const words=fourth.conversation.lines,stub=fourth.conversation.stub
const say=(s,id,text)=>fourth.command(s,{type:'chat',id,text})
const save=s=>fourth.save(s,true)
function down(s,label){
  const file=save(s),raw=JSON.parse(file)
  const v3=third.load(file).state,out=third.save(v3,true),data=JSON.parse(out)
  const reopened=fourth.load(out).state
  assert.equal(raw.version,30)
  assert.deepEqual(E.load(file).state,s)
  assert.deepEqual(E.load(out).state,reopened)
  assert.equal(E.missingTalk(E.load(file).state),false)
  assert.equal(E.missingTalk(E.load(out).state),true)
  if(label==='preference only')write(scratch,'resaved.json',out)
  assert.equal(fourth.save(s,false),fourth.save(reopened,false))
  assert.ok(raw.commands.some(c=>c.localTalk))
  assert.ok(!data.commands.some(c=>c.localTalk))
  assert.equal(data.repliesAt,undefined)
  const stubs=data.commands.filter(c=>c.type==='chat'&&c.text===stub).length
  assert.equal(stubs,raw.commands.filter(c=>c.localTalk).length)
  console.log(label+': v30 -> v'+data.version+', '+stubs+' stubs, public replay identical')
  return reopened
}
{
  const s=fourth.load(rawAll(11040)).state,id='shen'
  say(s,id,words.inside)
  advance(s,s.now+1)
  say(s,id,words.inside)
  say(s,id,words.preference)
  assert.equal(s.actors[id].meetingTaste.count,2)
  const newSave=save(s),copy=down(s,'preference only')
  assert.equal(JSON.parse(save(copy)).version,23)
  assert.equal(copy.actors[id].meetingTaste,undefined)
  assert.ok(!save(copy).includes(words.inside))
  assert.equal(fourth.load(newSave).state.actors[id].meetingTaste.side,'inside')
}
{
  const s=fourth.load(rawAll(5280)).state,key='qwen.r3665',id='qwen'
  fourth.command(s,{type:'moment',op:'comment',key,text:words.compare,to:'',rev:0})
  fourth.command(s,{type:'residentTalk',id,text:fourth.residents.questions.post,key})
  say(s,id,words.reply)
  assert.ok(Number.isInteger(s.repliesAt))
  const back=down(s,'comment and follow-up')
  const reply=x=>fourth.moments.view(x,key).comments.at(-1).text
  assert.match(reply(s),/13:50.*13:05/)
  assert.notEqual(reply(s),reply(back))
  assert.equal(JSON.parse(save(back)).version,30)
  assert.equal(back.repliesAt,undefined)
  const next=E.load(save(s)).state
  press(next,{type:'goal',id,op:'start'})
  const v31=E.save(next,true)
  assert.equal(JSON.parse(v31).version,31)
  assert.equal(JSON.parse(v31).repliesAt,s.repliesAt)
  assert.equal(reply(E.load(v31).state),reply(s))
  assert.deepEqual(E.load(v31).state,next)
  console.log('reply before & after:',JSON.stringify([reply(s),reply(back)]))
}
{
  const s=fourth.load(single('gpt').file(2320,[],{seed:2})).state,id='gpt'
  say(s,id,'把我的见面偏好改成室内')
  const v=fourth.plans.view(s,id)
  assert.equal(v.choices[0],'books')
  fourth.command(s,{type:'plan',id,op:'accept',from:v.from,at:v.at,place:v.choices[0]})
  const back=down(s,'confirmed change')
  assert.deepEqual(back.actors[id].date,s.actors[id].date)
  assert.equal(back.actors[id].meetingTaste,undefined)
}
const activeGoals=E.load(rawAll(1100)).state
press(activeGoals,{type:'goal',id:'claude',op:'start'})
const activated=E.save(activeGoals,true)
for(const old of [third,fourth])assert.throws(()=>old.load(activated))
assert.throws(()=>E.load(JSON.stringify({...JSON.parse(activated),version:30})))
console.log('Original v30 and resaved v23 / v30 distinguished. v31 preserves repliesAt. v3, v4 reject v31.')
function outings(){
  const other=path.resolve(root,'..','bay-friends')
  // 仅读取列出的同级工程源码。--saved 可复查上次的本地快照，不依赖仍在变化的工作区。
  const saved=process.argv.includes('--saved')
  if(!saved&&!fs.existsSync(path.join(other,'World','outings.js'))){
    console.log('SKIP v28: sibling source not available')
    return
  }
  const dest=saved?path.join(scratch,'outings'):snapshot('b00b56a','outings')
  const common=['archive.js','engine.js','session.js','ui.js','handset.js','index.html']
  const names=[...common,'attention.js','outings.js','expression.js','outing-puzzle.js','outing-stories.js']
    .map(name=>'World/'+name).concat('tools/outing_samples.cjs')
  const manifest={}
  for(const name of names){
    const bytes=fs.readFileSync(path.join(saved?dest:other,name))
    const id=cp.execFileSync('git',['hash-object','--stdin'],{input:bytes,cwd:root}).toString().trim()
    if(!saved)write(dest,name,bytes)
    manifest[name]=id
  }
  if(saved)assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dest,'sources.json'))),manifest)
  else write(dest,'sources.json',JSON.stringify(manifest,null,2))
  console.log('v28 file IDs',JSON.stringify(manifest))
  const {game:v28}=reader(dest)
  assert.throws(()=>v28.load(activated))
  const O=require(path.join(dest,'tools/outing_samples.cjs'))
  const {since,early,at,end}=O.first
  const note={type:'keepsake',id:'player',op:'note',time:since,key:'clock',chapter:0,pick:1}
  const checkpoints=[since,early,at,end]
  const trip=checkpoints.map(t=>O.read(t,[note]))
  const spoken=v28.load(O.file(at,[O.introduced])).state
  v28.command(spoken,{type:'chat',id:'gpt',text:'你今天真好看'})
  assert.equal(spoken.commands.at(-1).spoken,true)
  assert.equal(trip[0].actors.gpt.travel.task,'outing')
  assert.equal(trip[1].actors.yuanbao.mode,'outWait')
  assert.equal(trip[2].actors.gpt.mode,'outing')
  assert.equal(trip[2].player.keepsakes.answers[1].pick,1)
  assert.equal(trip[3].outings.book.length,1)
  assert.equal(trip[3].actors.gpt.outing,undefined)
  assert.equal(v28.load(v28.save(trip[3],false)).state.player.keepsakes,undefined)
  for(const state of [...trip,spoken]){
    const raw=v28.save(state,true)
    assert.equal(JSON.parse(raw).version,28)
    assert.deepEqual(v28.load(raw).state,state)
    const relabel=JSON.parse(raw)
    relabel.version=31
    relabel.commands.push({type:'goal',op:'start',id:'gpt',time:relabel.now})
    assert.throws(()=>E.load(JSON.stringify(relabel)),/存档内容与声明不符/)
    for(const game of [fourth,E]){
      assert.throws(()=>game.load(raw),/v28/)
      assert.throws(()=>game.load(JSON.stringify({...JSON.parse(raw),version:30})))
    }
  }
  assert.equal(JSON.parse(v28.save(spoken,false)).version,17)
  write(scratch,'outing-v28.json',v28.save(spoken,true))
  const withTalk=fourth.load(rawAll(5280)).state
  say(withTalk,'qwen',words.practice)
  assert.throws(()=>v28.load(save(withTalk)),/v28/)
  const s=trip[1],a=s.actors.yuanbao
  assert.equal(v28.freeAt(s,a),end+1)
  assert.equal(fourth.freeAt(s,a),end)
  assert.equal(E.freeAt(s,a),end+1)
  assert.deepEqual(trip.map((x,i)=>E.goals.blocked(x.actors[i===1?'yuanbao':'gpt'])),[true,true,true,false])
  console.log('v28 clock outing: walk / outWait / outing / released at '+checkpoints.join(' / '))
  console.log('same waiting actor freeAt, stage4='+fourth.freeAt(s,a)+', outing='+v28.freeAt(s,a))
  // 一个真正可选的 18:30 时段。四期的纯查询误把到达咖啡馆当作整段出游结束。
  const moon=JSON.parse(O.encounter('moon'))
  const tripStart=v28.load(JSON.stringify(moon)).state.outings.trip.since
  const active=v28.load(O.file(tripStart,[],{commands:moon.commands})).state
  assert.equal(tripStart,1072)
  assert.ok(fourth.slots.includes(1110))
  for(const id of ['kimi','glm']){
    const actor=active.actors[id]
    assert.equal(actor.travel.task,'outing')
    assert.equal(v28.freeAt(active,actor),1120)
    assert.equal(fourth.availability(active,id,'books',1110),'')
    assert.match(v28.availability(active,id,'books',1110),/忙|来不及/)
    assert.equal(E.freeAt(active,actor),1120)
    assert.equal(E.availability(active,id,'books',1110),v28.availability(active,id,'books',1110))
    console.log(id+' @17:52 freeAt v4='+fourth.freeAt(active,actor)+' v28=1120. 18:30 books v4 open / v28 & v5 occupied.')
  }
  // 仅比较三个文本缓冲区，stdout 不保存、也不运行任何自动合并内容。
  for(const name of common){
    const rel='World/'+name,dirs=[root,base,dest]
    const files=dirs.map((dir,i)=>{
      const file=path.join(scratch,'compare',i+'-'+name)
      write(scratch,'compare/'+i+'-'+name,fs.readFileSync(path.join(dir,rel),'utf8').replace(/\r\n/g,'\n'))
      return file
    })
    const diff=cp.spawnSync('git',['merge-file','--stdout','--diff3',...files],{cwd:scratch,encoding:'utf8',maxBuffer:4000000})
    const count=(diff.stdout?.match(/^<<<<<<< /gm)||[]).length
    assert.equal(diff.status,count,diff.stderr)
    console.log('text overlap '+rel+': '+count+' conflict ranges')
  }
  console.log('v28 reading a separate snapshot only: 5 round trips, privacy and mislabel checks OK')
}
outings()
