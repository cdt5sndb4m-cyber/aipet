'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const {mood}=require('../World/moment-mood')
const browser={Date:undefined,Math:undefined}
vm.runInNewContext(fs.readFileSync(require.resolve('../World/moment-mood'),'utf8'),browser)
function check(expected,...phrases){
  for(const text of phrases){
    assert.equal(mood(text),expected,text)
    assert.equal(browser.BayMomentMood.mood(text),expected,text)
  }
}
test('发圈和短评都能表达开心、难过和日常疲惫',()=>{
  check('good','好消息！','太棒啦','我好开心','太好了！','跑赢啦','心情不错','总算如愿了','特别顺利','高兴得想哭')
  check('low','没精神','我累了','今天过得太糟了','很难过','心情不好','有点委屈','好烦……','今天有点失落','不想动')
  check('low','特别难过','特别累','特别不开心','心情很不好','今天有点糟','我不开心\n你开心吗')
})
test('分清否定、词中碰巧出现的累和烦、以及明确的释然',()=>{
  check('low','不太开心','没有成功','没那么高兴','不顺利','并 不 开 心','我不是很开心','没能赢','怎么也开心不起来','我不觉得特别快乐')
  check('','麻烦大家啦','麻烦你帮忙看看','慢慢积累','累计已经满十次了','累积的小票','我喜欢开心果','不是好消息','没有不开心','没那么累','并不难过','不再烦了')
  check('good','一点也不累，跑赢了','终于不难过啦','不但开心还很顺利','麻烦你了，我好开心')
})
test('优先听转折后的心情，不拿开头的关键词覆盖后面的感受',()=>{
  check('good','虽然有些累，但是很开心！','刚才还在难过，不过现在心情很好','失败过。后来成功了。','没睡好，幸好一切顺利')
  check('low','成功了，可是心情不太好','刚才很高兴，现在却有点伤心','好消息？我没赢。','虽然累但很开心，然而还是有些失落')
  check('','有点伤心，但现在还说不好','又累又开心','失败是成功之母')
})
test('疑问、愿望、引用、身体信息和没说清楚的内容不替作者下结论',()=>{
  check('','你累不累？','开不开心','会成功吗','如果成功就好了','祝你快乐','但愿顺利','别难过','我在读《好消息》','她说「我好开心」','“难过”怎么写','昨天看了医生','有张照片','',null,42,{})
  check('','你很累吧','她也累了吧','跑赢了没','别太累','你开心就好','感觉不太好意思')
  check('good','你开心吗？我很开心！','有人说“好累”。我倒挺高兴。','你让我很开心')
})
