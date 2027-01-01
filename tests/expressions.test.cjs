'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const A=require('../World/attention')
const X=require('../World/expression')
const M=require('../World/motion')
const B=require('../World/catalog')
const I=require('../World/identity')
const {visit}=require('../tools/whisper_samples.cjs')
test.beforeEach(t=>t.mock.method(E.real,'sync',()=>false))

test('每位原画角色有自己的语气、停顿、视线和笑眼，眨眼无台词',()=>{
  const unique=new Set()
  for(const id of A.roster){
    assert.ok(X.has(id))
    for(const mood of Object.keys(X.buttons)){
      const text=X.sample(id,mood)
      if(mood==='blink')assert.equal(text,'')
      else{assert.ok(text);unique.add(text)}
      for(const words of [text,'','好','你好吗？我在听。','嗯'.repeat(1500),'<>{}}}} {🛟？？？']){
        const plan=X.track(id,mood,words),{duration,eye,mouth}=plan
        assert.deepEqual(X.track(id,mood,words),plan)
        assert.ok(duration>0&&duration<5000)
        for(const seq of [eye,mouth]){
          assert.equal(seq[0][0],0)
          assert.ok(seq.length<64)
          for(const [i,[ms,frame]] of seq.entries()){
            assert.ok(ms<duration&&(!i||ms>seq[i-1][0]),JSON.stringify({id,mood,ms,seq}))
            assert.ok(Number.isInteger(frame)&&frame>=0&&frame<=(seq===eye?10:2))
          }
        }
        assert.equal(mouth.at(-1)[1],0)
        const smile=eye.find(([,k])=>k===9)
        if(mood==='shy'||mood==='joy'){
          assert.ok(smile[0]>mouth.at(-1)[0])
          assert.deepEqual(eye.filter(cell=>cell[2]).map(cell=>cell[1]),[6,9,8])
        }else assert.equal(smile,undefined)
        if(mood==='blink'){
          assert.deepEqual(eye.map(cell=>cell[1]),[plan.front,6,7,8,plan.front])
          assert.deepEqual(mouth,[[0,0]])
        }
      }
    }
  }
  assert.equal(unique.size,64)
  assert.equal(X.track('__proto__','blink'),null)
  assert.equal(X.track('qwen','constructor'),null)
})

test('试衣镜里停下脚步有自己的回答，预览台词不变成私聊回信',()=>{
  const turns=new Set()
  for(const id of A.roster){
    const standing=X.mirrorLine(id),answer=X.mirrorLine(id,true)
    assert.ok(standing&&answer)
    if(M.directional(id)){
      assert.notEqual(answer,standing,id)
      turns.add(answer)
    }
    for(const words of [standing,answer]){
      const cue=X.track(id,'listen',words)
      assert.ok(cue.start>0&&cue.mouth.some(([,n])=>n>0))
      assert.equal(cue.mouth.at(-1)[1],0)
      assert.ok(cue.eye.every(([,n])=>n!==9))
    }
  }
  assert.equal(turns.size,13)
  assert.equal(X.mirrorLine('__proto__',true),'')
  assert.equal(X.shortReply('qwen','陪陪我'),X.sample('qwen','listen'))
  assert.notEqual(X.mirrorLine('qwen'),X.shortReply('qwen','陪陪我'))
})

test('同一句问法、赞美、陪伴和报喜由各人接话，疑问、否定和旁白不误会成夸她',()=>{
  for(const [text,mood] of [['怎么做呢？','think'],['你今天真好看','shy'],['我有点难过，陪陪我','listen'],['哈哈，好消息！','joy']]){
    const responses=A.roster.map(id=>X.shortReply(id,text))
    assert.ok(responses.every(x=>typeof x==='string'&&x.length>=2))
    assert.equal(new Set(responses).size,A.roster.length,text)
    assert.equal(X.feeling(text),mood)
  }
  for(const text of ['不好看','不太好看','我没说你可爱','这件衣服很好看','我不想你了','你不喜欢我','“你今天真漂亮”','这条好消息是假的','不开心，哈哈','没什么好消息','想哭😢','我想你去码头']){
    assert.equal(X.feeling(text),'listen',text)
    assert.equal(X.shortReply('qwen',text),undefined,text)
  }
  for(const text of ['你好呀','你今天在哪儿？','我想你了','你明天好吗','来喝茶','你喜欢你吗','我今天好累啊！','我想见你','你今天真好看，周末见吗？'])
    assert.equal(X.shortReply('claude',text),undefined,text)
  assert.equal(X.feeling('你喜欢我吗'),'think')
  assert.equal(X.feeling('你真棒！'),'shy')
  assert.equal(X.feeling('我今天考过啦，哈哈！'),'joy')
  assert.equal(X.shortReply('constructor','怎么做呢？'),undefined)
})

test('动作相位与眨眼相位分开，同一人换座和走动不重新开始',()=>{
  const clocks=new Set()
  for(const id of A.roster){
    const p=I.local(B.characters[id])
    const timing=A.blinkTiming(id)
    clocks.add(timing)
    const states=['wait','chat','dine','approach'].map(task=>M.draw(p,{task,heading:0},true))
    for(const svg of states){
      assert.match(svg,/--eye-time:-0ms/)
      if(!svg.includes('data-stride="shen"'))assert.ok(svg.includes(timing))
    }
    assert.notEqual(states[1].match(/--beat:-\d+ms/)[0],states[2].match(/--beat:-\d+ms/)[0])
  }
  assert.equal(clocks.size,A.roster.length)
})

test('旧私聊逐字回放，新短句只在本人存档里生效，未发送和联网消息不代答',()=>{
  for(const id of ['claude','qwen']){
    const v=visit(id),text='你今天真好看',input={type:'chat',id,text}
    const s=v.read(),old=v.read(v.at,[{...input,time:v.at}])
    const first=old.actors[id].messages.at(-1)
    assert.notEqual(first.text,X.shortReply(id,text))
    assert.equal(E.save(s),E.save(old))
    E.command(s,input)
    const a=s.actors[id]
    assert.equal(a.messages.at(-1).text,X.shortReply(id,text))
    assert.equal(s.commands.at(-1).spoken,true)
    const data=JSON.parse(E.save(s,true))
    assert.equal(data.version,28)
    const restored=E.load(JSON.stringify(data)).state
    assert.deepEqual(restored.actors[id].messages,a.messages)
    assert.equal(E.save(s),E.save(old))
    assert.deepEqual(E.load(E.save(old,true)).state.actors[id].messages.at(-1),first)
    assert.throws(()=>E.load(JSON.stringify({...data,version:26})))
    for(const version of [27,29,30,31])assert.throws(()=>E.load(JSON.stringify({...data,version})),/存档内容与声明不符|缺少自主练习/)
    for(const bad of [{text:'这句不属于表情短句'},{online:true},{spoken:false}]){
      const invalid=structuredClone(data)
      Object.assign(invalid.commands.at(-1),bad)
      assert.throws(()=>E.load(JSON.stringify(invalid)))
    }
    const net=v.read()
    E.command(net,{...input,online:true})
    assert.equal(net.commands.at(-1).spoken,undefined)
    assert.equal(net.actors[id].messages.at(-1).role,'user')
    const night=v.read(1439)
    assert.equal(night.actors[id].mode,'sleep')
    E.command(night,input)
    assert.equal(night.commands.at(-1).spoken,undefined)
    assert.deepEqual(night.actors[id].inbox,[text])
  }
})
