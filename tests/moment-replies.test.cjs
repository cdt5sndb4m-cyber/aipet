'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const {respond}=require('../World/moment-replies')
const residents=Object.values(require('../World/catalog').characters)

test('16 位居民对夸赞、招呼、笑声和道谢有自己的回答，离线端和本地一致',()=>{
  const browser={Date:undefined,Math:undefined}
  for(const name of ['moment-mood','moment-replies'])
    vm.runInNewContext(fs.readFileSync(require.resolve('../World/'+name),'utf8'),browser)
  const names=residents.map(p=>p.name).concat('小G')
  const replies=new Set()
  for(const {id} of residents)for(const text of ['你好漂亮','你好棒','你好','早安','晚安','哈哈哈','谢谢']){
    const answer=respond(id,text)
    assert.ok(answer&&answer.length<=32,id+' '+text)
    assert.equal(browser.BayMomentReplies.respond(id,text),answer)
    assert.ok(!names.some(name=>answer.includes(name)),id+' '+answer)
    replies.add(answer)
  }
  assert.equal(replies.size,16*7)
})

test('常用语气词、标点和叠词不影响接话，「你好」与「你好看」分开',()=>{
  for(const variants of [
    ['漂亮','好好看啊','哇塞，真可爱！','喜欢','我也喜欢','我好喜欢这张照片','你好看','你真的很漂亮'],
    ['好棒','真优秀','太厉害了吧！','你画得真好','棒极了','哈哈哈，你太厉害啦'],
    ['你好','嗨～','哈喽','Ｈｉ！'],['早安','早呀','早上好'],['晚安','晚安啦','晚安，好梦'],
    ['哈哈','哈哈哈哈哈','笑死我了','笑场了','😂','笑出声了'],['谢谢','谢谢你呀','太感谢了','多谢','谢谢分享']
  ])for(const text of variants)assert.equal(respond('gpt',text),respond('gpt',variants[0]),text)
})

test('不抢自建角色、疑问、否定、低落或随口提到关键词的常规回复',()=>{
  for(const id of ['guest1','guest','player','小谷','constructor','__proto__',null,['gpt']])
    assert.equal(respond(id,'好棒'),undefined)
  for(const text of ['不喜欢','不太漂亮','没有你好看','一点也不可爱','不厉害','没觉得好看','可爱个鬼',
    '好看吗','喜欢不喜欢','早安？','你喜欢吗？','好看吧','你好了吧','怎么这么优秀',
    '嗨，我很累','哈哈，今天有点难过','好可爱，不过我心情不好','我喜欢跑步','“好看”','你好像有点忙','',null,23,{}])
    assert.equal(respond('gpt',text),undefined,String(text))
})
