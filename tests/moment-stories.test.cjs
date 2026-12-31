'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const {all}=require('../World/moment-stories')
const B=require('../World/catalog'),{circle}=require('../World/engine')
const ids=Object.keys(B.characters)

test('16 位固定居民各有七条朋友圈，手机离线入口和本地回放读取相同顺序',()=>{
  const browser={Date:undefined,Math:undefined}
  vm.runInNewContext(fs.readFileSync(require.resolve('../World/moment-stories'),'utf8'),browser)
  assert.deepEqual(JSON.parse(JSON.stringify(browser.BayMomentStories)),{all})
  assert.equal(ids.length,16)
  assert.deepEqual(Object.keys(all).sort(),ids.slice().sort())
  for(const id of ids)assert.equal(all[id].length,7,id)
  assert.equal(all.guest1,undefined)
})

test('112 条熟人留言只发给原有亲友，11 对关系双方都有来往',()=>{
  const pairs=new Set()
  for(const id of ids){
    const friends=ids.filter(peer=>circle.tied(id,peer))
    const seen=new Set()
    for(const {peer} of all[id]){
      assert.notEqual(peer,id)
      assert.ok(circle.tied(id,peer),id+' → '+peer)
      seen.add(peer)
      pairs.add([id,peer].sort().join('/'))
    }
    assert.deepEqual([...seen].sort(),friends.sort(),id)
  }
  assert.equal(pairs.size,11)
})

test('每条有两个短评和各自的回答，作者、玩家和留言人均无写死姓名或实时状态',()=>{
  const names=[...Object.values(B.characters).map(p=>p.name),'小G']
  const posts=new Set(),comments=new Set(),choices=new Set(),replies=new Set()
  function check(text,set,where){
    assert.equal(typeof text,'string',where)
    assert.ok(text&&text.trim()===text,where)
    assert.doesNotMatch(text,/undefined|NaN|[<>{}\r\n]|今天|今晚|昨晚|明早|刚下班|正在上班|金币|任务完成|你上次|我们上次见面/,where)
    for(const name of names)assert.ok(!text.includes(name),where+' '+name)
    assert.ok(!set.has(text),where+' 重复了 '+text)
    set.add(text)
  }
  for(const id of ids)for(const [i,p] of all[id].entries()){
    const where=id+' #'+i
    check(p.text,posts,where)
    check(p.comment,comments,where)
    assert.equal(p.choices.length,2,where)
    for(const choice of p.choices){
      assert.equal(choice.length,2,where)
      const [label,answer]=choice
      check(label,choices,where)
      check(answer,replies,where)
      assert.ok(Array.from(label).length<=12,where+' '+label)
    }
  }
  assert.deepEqual([posts.size,comments.size,choices.size,replies.size],[112,112,224,224])
})

test('每位作者第 0、4 条独立讲述同一幅画上的两样物件',()=>{
  const props={
    gpt:['银怀表','紫鞋带'],claude:['旧书','橙花书签'],qwen:['蓝扇','折缝','船'],
    qianqian:['青扇穗','纸花'],wenwen:['黄铜望远镜','螺壳'],glm:['铅笔','方格本'],
    kimi:['半月饼','糖屑'],shen:['蓝边汤碗','鱼','勺托'],grok:['扳手','小塔灯'],
    wenxin:['毛笔','两滴雨'],yuanbao:['信封','小铃铛'],gemini:['相机','猫耳云'],
    doubao:['小电视','胶片'],tangli:['面包','红果酱'],chengxi:['贝壳','潮位尺'],wandeng:['灯笼','钥匙']
  }
  for(const id of ids)for(const i of [0,4])for(const word of props[id])
    assert.ok(all[id][i].text.includes(word),id+' #'+i+' '+word)
})
