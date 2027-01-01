'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,all,advance,chat,press,send}=require('../tools/resident_samples.cjs')
const {stage}=require('../World/local-save')
const key='aipet.bay.v1',backup=key+'.before31',previous=key+'.previous'
const save=s=>E.save(s,true),version=file=>JSON.parse(file).version
const on=(s,id='claude',op='start')=>press(s,{type:'goal',op,id})
function prepare(s,id='claude'){
  const real=E.real,now=Date.now
  try{
    Date.now=()=>real.wall(s)
    E.real=require('../World/time')(E,advance)
    return E.prepareGoals(s,id)
  }finally{Date.now=now;E.real=real}
}
function privateWorld(){
  const s=all(5280),L=E.conversation.lines
  send(s,'comment',{key:'qwen.r3665',to:'',text:L.compare})
  chat(s,'shen',L.inside)
  advance(s,s.now+1)
  chat(s,'shen',L.inside)
  return s
}
function storage(file,old='last'){
  const slots=new Map([[key,file],[previous,'other']])
  if(old)slots.set(backup,old)
  return {
    reject:null,writes:[],
    getItem:k=>slots.get(k)??null,removeItem:k=>slots.delete(k),
    setItem(k,v){
      this.writes.push(k)
      if(k===this.reject)throw Error('quota')
      slots.set(k,v)
    },
    values:()=>[slots.get(key),slots.get(previous),slots.get(backup)]
  }
}

test('首次开启从实时内存制作 v30 个人副本，确认后仅新增一次正常的 v31 操作',()=>{
  const s=privateWorld(),original=save(s),ordinary=E.load(original).state
  const change=prepare(s)
  assert.equal(change.before,original)
  assert.equal(version(change.before),30)
  assert.equal(save(s),original)
  assert.equal(E.hasGoals(s),false)
  assert.ok(equal(s,ordinary))
  assert.equal(change.line,on(ordinary))
  assert.equal(version(change.after),31)
  assert.equal(change.after,save(ordinary))
  change.apply()
  change.apply()
  assert.ok(equal(ordinary,s)&&equal(E.load(change.after).state,s))
  assert.equal(E.hasGoals(s),true)
  on(s,'claude','pause')
  assert.throws(()=>prepare(s,'shen'),/无需升级/)
  assert.equal(version(E.save(s,false)),31)
  assert.equal(JSON.parse(E.save(s,false)).repliesAt,undefined)
  assert.equal(E.load(E.save(s,false)).state.actors.shen.meetingTaste,undefined)
  assert.equal(E.load(change.before).state.actors.shen.meetingTaste.count,2)
  assert.equal(E.load(change.before).state.repliesAt,s.repliesAt)
  assert.equal(E.hasGoals(E.load(change.before).state),false)
})
test('非法对象与满操作记录在写入前拒绝，不留下空目标',()=>{
  const s=all()
  assert.throws(()=>prepare(s,'unknown'),/角色或操作无效/)
  s.commands.length=20000
  assert.throws(()=>prepare(s),/记录已满/)
  assert.equal(E.hasGoals(s),false)
  assert.equal(s.commands.length,20000)
})
test('升级备份和主档的容量不足或系统拒写，原三个槽与启停记录都不变',()=>{
  const s=privateWorld(),cmd=prepare(s),current=save(all())
  for(const old of [null,'prior']){
    for(const reject of [backup,key,null]){
      const storageTest=storage(current,old),before=storageTest.values()
      storageTest.reject=reject
      const write=()=>stage(storageTest,key,cmd.after,cmd.before,backup)
      if(reject)assert.throws(write,/quota/)
      else{
        const undo=write()
        assert.deepEqual(storageTest.writes,[backup,key])
        assert.deepEqual(storageTest.values(),[cmd.after,'other',cmd.before])
        undo()
      }
      assert.deepEqual(storageTest.values(),before)
      assert.equal(save(s),cmd.before)
      assert.equal(E.hasGoals(s),false)
    }
  }
  const empty=storage(current)
  assert.throws(()=>stage(empty,key,cmd.after,cmd.before,key),/相同/)
  assert.throws(()=>stage(empty,key,cmd.after,'大'.repeat(4000001),backup),/过大/)
  assert.equal(empty.writes.length,0)
})
test('暂停后换档、撤销和单独删除升级副本，两个时间线互不混入',()=>{
  const s=privateWorld(),cmd=prepare(s),box=storage(cmd.before)
  stage(box,key,cmd.after,cmd.before,backup)
  cmd.apply()
  on(s,'shen')
  advance(s,s.now+3*E.DAY)
  on(s,'claude','pause')
  const latest=save(s)
  box.setItem(key,latest)
  stage(box,key,box.getItem(backup),latest)
  assert.deepEqual(box.values(),[cmd.before,latest,cmd.before])
  const old=E.load(box.getItem(key)).state
  assert.equal(E.hasGoals(old),false)
  assert.equal(old.actors.shen.meetingTaste.count,2)
  advance(old,s.now)
  assert.equal(E.hasGoals(old),false)
  assert.equal(version(save(old)),30)
  stage(box,key,box.getItem(previous),save(old))
  assert.ok(equal(E.load(box.getItem(key)).state,s))
  assert.equal(E.load(box.getItem(key)).state.actors.claude.goal.enabled,false)
  box.removeItem(backup)
  assert.deepEqual(box.values(),[latest,save(old),undefined])
})
test('练习途中同分钟反复启停、跨重启和结算，按一份技能、工资与作品记账',()=>{
  const base=all(),changed=all()
  for(const s of [base,changed]){
    on(s)
    advance(s,1920)
    assert.equal(s.actors.claude.goal.current.phase,'started')
  }
  for(let i=0;i<12;i++){
    on(changed,'claude','pause')
    on(changed)
  }
  const reopened=E.load(save(changed)).state
  for(const t of [1975,7*E.DAY+239,28*E.DAY+239]){
    advance(base,t)
    advance(reopened,t)
    assert.ok(equal(base.actors,reopened.actors),'居民结算差异 '+t)
    assert.ok(equal(base.floor,reopened.floor),'小镇收支差异 '+t)
  }
  assert.ok(equal(reopened,E.load(save(reopened)).state))
})
