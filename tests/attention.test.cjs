'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const A=require('../World/attention')
const B=require('../World/catalog')
const F=require('../World/faces')
const K=require('../World/folk')
const M=require('../World/motion')
const T=require('../World/tailor')
const W=require('../World/identity')
const {contours,poses,fringe}=require('../tools/eyes/rigs.cjs')
const shapes=require('../tools/eyes/lips.cjs')
const actor=id=>W.local(B.profiles[id])
const count=(s,word)=>s.split(word).length-1

test('每幅原画只有一对视线和一条唇线，图集与导出坐标一致',()=>{
  const ids=Object.keys(B.profiles).sort()
  for(const set of [A.roots,A.lips,contours,fringe,shapes])assert.deepEqual(Object.keys(set).sort(),ids)
  assert.equal(poses.length,A.columns+1)
  for(const [png,layout] of [['cast_eyes',A],['cast_lips',A.mouth]]){
    const file=fs.readFileSync(path.resolve(__dirname,'../World/art',png+'.png'))
    assert.equal(file.toString('ascii',1,4),'PNG')
    assert.equal(file.readUInt32BE(16),layout.width*layout.columns)
    assert.equal(file.readUInt32BE(20),layout.height*ids.length)
    assert.equal(file[25],6)
  }
  for(const [i,id] of A.roster.entries()){
    const person=actor(id),dressed=T.fit(person,{coat:5,bottom:6,shoes:3},F)
    for(const who of [person,dressed]){
      for(const task of ['wait','chat','dine','write']){
        const svg=M.draw(who,{task,partner:'visitor'})
        assert.equal(count(svg,'data-attention="'+id+'"'),1,id+' '+task)
        assert.equal(count(svg,'data-speech="'+id+'"'),1,id+' '+task)
        assert.ok(svg.includes('href="cast_eyes.png" y="'+(-i*A.height)+'"'))
        assert.ok(svg.includes('href="cast_lips.png" y="'+(-i*A.mouth.height)+'"'))
      }
    }
    assert.doesNotMatch(K.illustration(id),/cast_eyes|cast_lips/)
    assert.ok(!W.local({...B.profiles[id],picture:'external.png'}))
  }
  for(const key of ['custom','__proto__','toString','x" <style>']){
    assert.equal(A.eyes(key),'')
    assert.equal(A.speech(key),'')
  }
})

test('两人对坐时共用一张桌的节拍，转身和造型不会改动两人进食顺序',()=>{
  const pair=[actor('shen'),actor('gpt')]
  const before=JSON.stringify(pair)
  const clocks=svg=>[...svg.matchAll(/--beat:-(\d+)ms;--meal:(\d+)ms/g)].map(m=>m.slice(1).map(Number))
  const meal=M.windowSeat(...pair,'dine')
  const times=clocks(meal)
  assert.equal(times.length,2)
  const [[t,d],[v,l]]=times
  assert.equal(d,l)
  assert.ok(d>=16700&&d<=19900)
  assert.equal(Math.abs(t-v),Math.round(d*.245))
  assert.deepEqual(clocks(M.windowSeat(pair[1],pair[0],'dine')),times.slice().reverse())
  assert.deepEqual(clocks(M.draw(pair[0],{task:'dine',spot:'seat1',partner:pair[1].id,left:true})),[times[0]])
  assert.equal(count(meal,'class="bay-spoon"'),2)
  assert.equal(count(meal,'class="bay-rice"'),2)
  assert.equal(count(meal,'data-grip="wrist"'),2)
  assert.equal(count(meal,'data-regard="partner"'),2)
  assert.equal(count(meal,'class="bay-facing" transform="translate(100 0) scale(-1 1)"'),1)
  const chat=M.windowSeat(...pair,'chat')
  assert.equal(count(chat,'class="bay-answer"'),2)
  assert.equal(count(chat,'wear-tableware.png'),2)
  assert.ok(!/class="bay-spoon"|bay-leg-|bay-say/.test(chat),'hands rest on the table')
  assert.deepEqual([...chat.matchAll(/--beat:-(\d+)ms/g)].map(m=>+m[1]),[0,1800])
  const clips=[...(meal+chat).matchAll(/<clipPath id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(clips).size,clips.length)
  assert.equal(JSON.stringify(pair),before)
})

test('街坊和玩家沿用自己的脸和衣袖，勺子的接触位置随人物变化',()=>{
  const actors=[...Array.from({length:20},(_,i)=>({id:'npc'+i,...F.staffLook(i)})),
    ...['supply3','city124'].map(id=>({id,...F.staffLook(3)})),
    ...Array.from({length:18},(_,i)=>({id:'player',look:{...F.wardrobe,frame:i%3,shape:i%3},coat:i%6}))]
  const contacts=new Set()
  for(const p of actors){
    const svg=M.draw(p,{task:'dine',spot:'seat0',partner:'guest"><style>'})
    assert.ok(!/NaN|undefined|guest|cast_lips|cast_eyes/.test(svg))
    assert.ok(svg.includes('class="bay-spoon"')&&svg.includes('data-grip="cuff"'))
    const point=svg.match(/data-lips="([\d.]+) ([\d.]+)"/)
    assert.ok(point&&+point[1]===50&&+point[2]>25&&+point[2]<36,p.id)
    contacts.add(point[2])
  }
  assert.ok(contacts.size>8)
})
