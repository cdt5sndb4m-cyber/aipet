'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {check,stage}=require('../World/local-save')

const primary='aipet.bay.v1',backup=primary+'.previous'
function storage(current,previous){
  const slots=new Map()
  if(current!=null)slots.set(primary,current)
  if(previous!=null)slots.set(backup,previous)
  return {
    writes:[],reject:null,
    getItem:k=>slots.get(k)??null,
    setItem(k,v){
      this.writes.push(k)
      if(k===this.reject)throw Error('quota')
      slots.set(k,v)
    },
    removeItem:k=>slots.delete(k),
    read:()=>[slots.get(primary),slots.get(backup)]
  }
}

test('换档备份使用内存中最近的进度，原生写入失败可退回两个原槽',()=>{
  const s=storage('on disk','last week')
  const undo=stage(s,primary,'next','unsaved')
  assert.deepEqual(s.writes,[backup,primary])
  assert.deepEqual(s.read(),['next','unsaved'])
  undo()
  assert.deepEqual(s.read(),['on disk','last week'])
})
test('首次导入失败不残留临时槽，已有本机档也可独立撤回',()=>{
  for(const start of [undefined,'original']){
    const s=storage(start)
    const undo=stage(s,primary,'other',start??null)
    assert.deepEqual(s.read(),['other',start])
    undo()
    assert.deepEqual(s.read(),[start,undefined])
  }
})
test('备份槽或主槽写不下时，两个槽都不变',()=>{
  for(const reject of [primary,backup])for(const old of ['older',undefined]){
    const s=storage('today',old)
    s.reject=reject
    assert.throws(()=>stage(s,primary,'next','live'),/quota/)
    assert.deepEqual(s.read(),['today',old])
    if(reject===backup)assert.deepEqual(s.writes,[backup])
  }
})
test('存档损坏后导入或恢复，不拿坏档覆盖已有备份',()=>{
  const s=storage('broken','good')
  stage(s,primary,'new',null)
  assert.deepEqual(s.read(),['new','good'])
  const t=storage('broken','good')
  stage(t,primary,'good',null)
  assert.deepEqual(t.read(),['good','good'])
  assert.deepEqual(t.writes,[primary])
})
test('重复导入相同数据不挤掉旧备份，来回恢复可交换两个槽',()=>{
  const s=storage('A','B')
  stage(s,primary,'A','A')
  assert.deepEqual(s.writes,[])
  stage(s,primary,'B','A')
  assert.deepEqual(s.read(),['B','A'])
  stage(s,primary,'A','B')
  assert.deepEqual(s.read(),['A','B'])
})
test('主档和待备份进度都须先通过长度检查',()=>{
  const s=storage('today','older')
  const full='界'.repeat(4000000)
  assert.equal(check(full),full)
  for(const bad of [{},full+'界']){
    assert.throws(()=>stage(s,primary,bad,'today'),/存档过大/)
    assert.throws(()=>stage(s,primary,'next',bad),/存档过大/)
  }
  assert.deepEqual(s.writes,[])
})
