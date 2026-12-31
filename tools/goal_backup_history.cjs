'use strict'
// 只从本候选已有的两个提交中取读档器。临时目录里只有 JS，个人测试档始终在内存中。
const assert=require('node:assert/strict'),{isDeepStrictEqual:equal}=require('node:util')
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const {E,all,read,both,advance,chat,press,send,yes,set}=require('./resident_samples.cjs')
const root=path.resolve(__dirname,'..'),parent=path.join(root,'build','goal-audit')
fs.mkdirSync(parent,{recursive:true})
const dir=fs.mkdtempSync(path.join(parent,'readers-'))
function reader(rev){
  const dest=path.join(dir,rev)
  fs.mkdirSync(dest)
  const input=execFileSync('git',['archive','--format=tar',rev,'World/*.js'],{cwd:root,maxBuffer:32000000})
  execFileSync('tar',['-xf','-','-C',dest],{input})
  // session 安装实时模式的入口，模拟时钟需要先保留同版引擎使用的逐分钟推进函数。
  const step=require(path.join(dest,'World/engine.js')).advance
  return {step,game:require(path.join(dest,'World/session.js'))}
}
const old=reader('b73f705'),v31=reader('904e154')
function verify(world,expected,id){
  const real=E.real,now=Date.now
  let cmd
  try{
    Date.now=()=>real.wall(world)
    E.real=require('../World/time')(E,advance)
    cmd=E.prepareGoals(world,id)
  }finally{E.real=real;Date.now=now}
  const restore=old.game.load(cmd.before)
  assert.equal(restore.version,expected)
  assert.ok(equal(restore.state,world),'四期读取升级前进度 '+expected)
  assert.ok(old.game.save(restore.state,true)===cmd.before)
  cmd.apply()
  assert.ok(equal(v31.game.load(cmd.after).state,world),'原五期读取新档 '+expected)
  const separate=E.load(cmd.before).state,until=world.now+7*E.DAY
  advance(separate,until)
  old.step(restore.state,until)
  assert.ok(equal(separate,restore.state),'旧档与无练习的世界推进不同 '+expected)
  assert.equal(E.hasGoals(separate),false)
  advance(world,until)
  press(world,{type:'goal',id,op:'pause'})
  for(const personal of [false,true]){
    const file=E.save(world,personal),paused=E.load(file)
    assert.equal(paused.version,31)
    assert.equal(paused.state.actors[id].goal.enabled,false)
    assert.throws(()=>old.game.load(file),/存档/)
    const initial=v31.game.load(file).state
    assert.ok(equal(initial,paused.state),'原五期重开 '+expected)
    const next=until+E.DAY
    advance(paused.state,next)
    v31.step(initial,next)
    assert.ok(equal(initial,paused.state),'暂停后两版回放不同 '+expected)
  }
  console.log('v'+expected+' backup identical on b73f705 after 7 days · paused v31 private/public rejected by b73f705, identical on 904e154 after replay')
}
verify(all(),23,'claude')
const cafe=all()
set(cafe,'tangli','crust')
verify(cafe,27,'tangli')
const date=read(800,both,2)
yes(date,'kimi')
verify(date,29,'kimi')
const conversation=all(5280),L=E.conversation.lines
send(conversation,'comment',{key:'qwen.r3665',to:'',text:L.compare})
chat(conversation,'shen',L.inside)
advance(conversation,conversation.now+1)
chat(conversation,'shen',L.inside)
verify(conversation,30,'shen')
