'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const B=require('../World/catalog'),stories=require('../World/outing-stories')
const circle=require('../World/circle')({pair:(a,b)=>[a,b].sort().join('/')},B)
const pairs=[
  ['moon','glm','kimi','cafe'],['thread','qwen','qianqian','books'],
  ['tide','qwen','wenwen','pier'],['shell','qianqian','wenwen','pier'],
  ['pace','gpt','grok','track'],['ink','claude','wenxin','books'],
  ['soup','shen','chengxi','pier'],['cloud','gemini','doubao','plaza'],
  ['bell','yuanbao','wandeng','plaza'],['crust','kimi','tangli','cafe'],
  ['clock','gpt','yuanbao','plaza']
]
function unique(list,n,where){
  assert.ok(Array.isArray(list),where)
  assert.equal(list.length,n,where)
  assert.equal(new Set(list).size,n,where)
  for(const t of list)assert.ok(typeof t==='string'&&t&&t===t.trim(),where)
}
test('11 对出游沿用亲友方向、顺序和地点，两端读取相同的离线故事',()=>{
  const browser={Date:undefined,Math:undefined}
  vm.runInNewContext(fs.readFileSync(require.resolve('../World/outing-stories'),'utf8'),browser)
  assert.deepEqual(JSON.parse(JSON.stringify(browser.BayOutingStories)),stories)
  assert.deepEqual(stories.map(s=>[s.key,...s.ids,s.place]),pairs)
  assert.deepEqual([...new Set(stories.flatMap(s=>s.ids))].sort(),Object.keys(B.characters).sort())
  for(const {key,ids,place,title,invite,chapters} of stories){
    assert.ok(circle.tied(...ids)&&B.places[place],key)
    unique(invite,2,key)
    unique([title,...chapters.map(c=>c.title)],4,key)
  }
})

test('33 章都能独立收尾，66 句插话分别得到两人应答，并改变动态、跟评和各自回忆',()=>{
  const posts=[],comments=[],recalls=[],options=[]
  for(const {key,chapters} of stories)for(const {title,lines,choices,solo} of chapters){
    const where=key+' / '+title
    unique(lines,4,where)
    unique(choices.map(c=>c.say),2,where)
    for(const {say,reply} of choices){
      options.push(say)
      assert.ok(say.length<=25,where)
      unique(reply,2,where)
    }
    for(const i of [0,1])unique(choices.map(c=>c.reply[i]),2,where)
    assert.deepEqual(Object.keys(solo).sort(),['comment','post','recall'])
    for(const {post,comment,recall} of [...choices,solo]){
      unique([post,comment,...recall],4,where)
      unique(recall,2,where)
      posts.push(post);comments.push(comment);recalls.push(...recall)
    }
  }
  unique(options,66,'插话')
  unique(posts,99,'发帖')
  unique(comments,99,'朋友跟评')
  unique(recalls,198,'两人的回忆')
})

test('双人故事不写死居民姓名，不把玩家在场作为前提，也不责怪未介入的玩家',()=>{
  const names=[...Object.values(B.characters).map(p=>p.name),'小G']
  for(const {key,invite,chapters} of stories){
    const content=JSON.stringify([invite,chapters])
    for(const name of names)assert.ok(!content.includes(name),key+' '+name)
    assert.doesNotMatch(content,/今早|明早|昨晚|今晚|正在下雨|晴天|雨天|玩家|你怎么没来|都怪你|帮倒忙|多管闲事|笨蛋|丢人|undefined|[<>]/)
    for(const c of chapters){
      assert.doesNotMatch(JSON.stringify(c.solo),/幸亏你|多亏你|你提醒|你帮忙|你也在|你刚才|你上次|三个人|你们俩|等你来/)
      for(const {recall} of [...c.choices,c.solo])for(const memory of recall)
        assert.doesNotMatch(memory,/你|玩家|见证人|路过的人/)
    }
  }
})

test('扇铺三姐妹的邀请、对话、留言和回忆不弄反长幼称呼',()=>{
  for(const {key,invite,chapters} of stories){
    const names={thread:['二妹','大姐'],tide:['小妹','大姐'],shell:['小妹','二姐']}[key]
    if(!names)continue
    const voices=invite.map(t=>[t])
    for(const c of chapters){
      c.lines.forEach((t,i)=>voices[i%2].push(t))
      for(const f of [...c.choices,c.solo]){
        f.reply?.forEach((t,i)=>voices[i].push(t))
        voices[0].push(f.post,f.recall[0])
        voices[1].push(f.comment,f.recall[1])
      }
    }
    for(const i of [0,1]){
      assert.ok(voices[i].some(t=>t.includes(names[i])),key)
      assert.ok(voices[i].every(t=>!t.includes(names[1-i])),key)
    }
  }
})
