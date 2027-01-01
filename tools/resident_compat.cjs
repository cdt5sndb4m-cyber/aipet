'use strict'
// 在保留候选历史的独立仓库执行。git archive 只展开已知提交的 World 脚本，不检出或切换分支。
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const assert=require('node:assert/strict')
const {R,E,rawAll,raw,both,baker,artist,letters,postWorld,read,yes,meetUp,answer,recall,chat,all,advance}=require('./resident_samples.cjs')
const notes=[]
function earlier(hash){
  const root=path.resolve('build','residents-compat',hash)
  fs.mkdirSync(root,{recursive:true})
  const archive=cp.execFileSync('git',['archive','--format=tar',hash,'World/*.js'],{maxBuffer:32*1024*1024})
  cp.execFileSync('tar',['-xf','-','-C',root],{input:archive})
  return require(path.join(root,'World','session.js'))
}
for(const hash of ['b00b56a','075fdeb','399f27f']){
  const old=earlier(hash)
  function check(input,label){
    const prior=old.load(input),original=old.save(prior.state,prior.personal,prior.wallTime)
    const next=E.load(original),projection=structuredClone(next.state)
    for(const a of Object.values(projection.actors)){
      delete a.diary
      delete a.relations
      delete a.lifeGoal
      delete a.residentMail
      if(hash!=='399f27f'||R.extra(a.id))delete a.intention
      if(hash==='b00b56a')delete a.cafeLife
    }
    assert.deepEqual(projection,prior.state)
    assert.equal(E.save(next.state,next.personal,next.wallTime),original)
    notes.push(hash+' / '+label+' v'+prior.version+' OK')
  }
  for(const file of ['cloudy','overtime','rain'])check(fs.readFileSync('docs/saves/'+file+'.json','utf8'),file)
  const history=JSON.parse(raw(805,both,2))
  history.personal=true
  history.commands.push(...[802,803].map(time=>({time,id:baker,type:'chat',text:'我喜欢软心'})),
    {time:804,id:baker,type:'chat',text:recall,online:false})
  check(JSON.stringify(history),'plain chat')
  check(raw(2520,letters),'illustrated and stamped')
  history.version=26
  history.commands.push({time:805,id:'player',type:'moment',op:'comment',key:'tangli.d0',text:'果酱',to:'',rev:0})
  check(JSON.stringify(history),'feed')
  check(rawAll(16*E.DAY+1100,[
    {time:3460,id:'claude',type:'chat',text:R.questions.recent,online:false},
    {time:14*E.DAY+1000,id:'player',type:'moment',op:'comment',key:'gpt.d10',text:'旧页',to:'',rev:0}
  ]),'16 contacts, old daily key and plain chat')
  if(hash!=='b00b56a'){
    history.version=27
    history.commands.push({time:805,id:baker,type:'cafe',op:'say',text:'我喜欢软心'},
      {time:806,id:baker,type:'cafe',op:'say',text:'我喜欢软心'})
    history.now++;history.wallTime+=60000
    check(JSON.stringify(history),'private taste')
  }
  if(hash==='399f27f'){
    const cafe=read(800,both,2)
    yes(cafe,baker);yes(cafe,artist)
    check(E.save(cafe,false),'two accepted')
    meetUp(cafe,baker,1);meetUp(cafe,artist,0);chat(cafe,artist,recall)
    check(E.save(cafe,true),'marked, private question')
    advance(cafe,16*E.DAY+960)
    check(E.save(cafe,false),'16 days, redacted')
    const mail=postWorld()
    yes(mail,'wenxin');meetUp(mail,'wenxin',1)
    advance(mail,1897);answer(mail,'yuanbao','pass')
    check(E.save(mail,true),'cover kept, stamp declined')
    const group=all(2100)
    let used=0
    for(let t=group.now;t<=15*E.DAY;t+=60){
      advance(group,t)
      for(const id of ['wenxin','yuanbao']){
        if(E.plans.view(group,id)?.phase==='offered'){answer(group,id,'pass');used++}
      }
    }
    assert.ok(used)
    check(E.save(group,true),'old invitations among 16 friends')
  }
  const demo=all(3460)
  yes(demo,'claude')
  for(const personal of [true,false]){
    const data=E.save(demo,personal)
    assert.equal(JSON.parse(data).version,30)
    assert.throws(()=>old.load(data))
    assert.deepEqual(E.load(data).state.actors.claude.date,demo.actors.claude.date)
  }
}
console.log(notes.join('\n'))
console.log(notes.length+' historical comparisons OK, all three previous readers reject v30')
