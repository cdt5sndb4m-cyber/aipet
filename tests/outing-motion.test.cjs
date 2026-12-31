const test=require('node:test')
const assert=require('node:assert/strict')
const stories=require('../World/outing-stories')
const Out=require('../World/outing-motion')
const M=require('../World/motion')
const C=require('../World/catalog')
const I=require('../World/identity')
const G=require('../World/cast-guides')
const T=require('../World/tailor')
const F=require('../World/faces')

function state(story,index=0){
  const {key,ids,place}=story
  const time=709
  const e={kind:'outing',key,who:ids,place,time,lines:story.chapters[index].lines}
  const s={now:time+2,actors:{},player:{}}
  for(const id of ids){
    s.actors[id]={id,mode:'outing',place,memory:[],next:time+30,
      outing:{key,ids,place,at:time,serial:31},scene:e}
  }
  // The two participants need to recognise equivalent saved snapshots.
  return JSON.parse(JSON.stringify(s))
}
const draw=(id,st)=>M.draw(I.local(C.characters[id]),{...st,subminute:2800},true)

test('结伴只有双向到场且双方行程和现场一致时生效，等候、在途和离场不借旧记忆演出',()=>{
  const trip=stories.find(q=>q.key==='thread')
  const [a,b]=trip.ids
  for(const invalidate of [
    s=>{s.actors[b].travel={task:'outing'}},
    s=>{s.actors[b].mode='outWait'},
    s=>{s.actors[b].mode='work'},
    s=>{s.actors[b].place='pier'},
    s=>{s.actors[b].outing.serial++},
    s=>{s.actors[b].outing.at++},
    s=>{s.actors[b].outing.ids=[b,'glm']},
    s=>{s.actors[b].scene.lines[1]='不一样'},
    s=>{s.actors[b].scene.lines.length=2},
    s=>{s.actors[b].scene.time--},
    s=>{s.actors[b].scene.who.reverse()},
    s=>{s.actors[b].scene.key='clock'},
    s=>{s.actors[b].scene=null},
    s=>{delete s.actors[b].outing},
    s=>{delete s.actors[b]},
    s=>{s.player.busy={kind:'talk',id:b}},
    s=>{s.now-=3}
  ]){
    const s=state(trip)
    s.actors[a].memory=[{kind:'talk',time:s.now,who:trip.ids,place:trip.place}]
    invalidate(s)
    const local=M.local(s,s.actors[a])
    assert.equal(local.partner,undefined)
    assert.doesNotMatch(draw(a,local),/data-outing/)
  }
  const s=state(trip)
  s.actors[b].travel={task:'outing'}
  s.actors[a].mode='outWait'
  assert.equal(M.local(s,s.actors[a]).mode,'outWait')
  assert.match(draw(b,M.local(s,s.actors[b])),/data-stride="qianqian"/)
})

test('每章四句依序接话，实际两人站位与第一句顺序一致，左右视线和口型使用自己的原画',()=>{
  const seen=new Set()
  assert.equal(stories.length,11)
  for(const trip of stories)for(const index of trip.chapters.keys()){
    const s=state(trip,index),before=JSON.stringify(s)
    const [a,b]=trip.ids
    const rows=trip.ids.map(id=>({id,site:trip.place,...M.local(s,s.actors[id])}))
    const slot=M.slots([{id:'player',site:trip.place},rows[1],rows[0]],new Map(),55)
    assert.equal(slot.get(a).dy,slot.get(b).dy)
    assert.ok(slot.get(a).dx<0&&slot.get(b).dx>0)
    assert.ok(Math.abs(slot.get('player').dx)>70)
    const turns=Out.cues(s.actors[a].scene)
    assert.deepEqual(turns.map(t=>t.id),[a,b,a,b])
    assert.deepEqual(turns.map(t=>t.text),trip.chapters[index].lines)
    assert.ok(turns.every((t,i)=>t.start>(turns[i-1]?.end||0)&&t.end>t.start))
    const parts=rows.map(st=>Out.read(st.id,{...st,subminute:8743}))
    assert.equal(parts[0].age,parts[1].age)
    assert.equal(parts[0].duration,parts[1].duration)
    assert.ok(parts[0].duration>turns.at(-1).end)
    for(const [i,st] of rows.entries()){
      const {id}=st,html=draw(id,st)
      seen.add(id)
      assert.equal(st.partner,trip.ids[1-i])
      assert.equal(M.pose(st,id).left,!!i)
      assert.equal(parts[i].side,i)
      assert.match(html,/data-motion="talk" data-scene="outing"/)
      assert.match(html,/--outing-head:outing-\d+-head/)
      assert.match(html,/--turns:peer-speech-\d+/)
      assert.ok(html.includes('data-speech="'+id+'"'))
      assert.equal(html.includes('class="outingAngle"'),!!G[id])
      const smile=!i&&(!G[id]||!!G[id][0].eyes?.film)
      assert.equal(html.includes('--expression:9'),smile)
      if(smile)assert.match(html,/--expression:6.*--expression:9.*--expression:8.*--expression:initial/)
      assert.ok(html.includes('href="'+id+(G[id]?'_angles':'_idle')+'.png"'))
      assert.doesNotMatch(html,/data-stride|undefined|NaN|Infinity/)
      assert.doesNotMatch(draw(id,{...st,task:'write'}),/data-outing/)
    }
    assert.equal(JSON.stringify(s),before)
  }
  assert.equal(seen.size,16)
})

test('每个玩家选项后的两句回答单独起拍，双方各答一次，省略或错配台词不会留下半个回看',()=>{
  for(const story of stories)for(const chapter of story.chapters)for(const {reply} of chapter.choices){
    const [a,b]=story.ids
    const e={...state(story).actors[a].scene,lines:reply}
    const turns=Out.cues(e)
    assert.deepEqual(turns.map(t=>t.id),[a,b])
    assert.deepEqual(turns.map(t=>t.text),reply)
    for(const id of story.ids){
      const st={mode:'talk',encounter:e,partner:id===a?b:a,elapsed:0}
      assert.match(draw(id,st),/data-scene="outing"/)
      const q=Out.read(id,{...st,subminute:turns[1].start})
      assert.equal(q.age,turns[1].start)
      assert.equal(Out.read(id,{...st,subminute:q.duration+q.age}).age,q.age)
    }
    for(const lines of [[],reply.slice(1),[...reply,'多出来的一句'],['',reply[1]]])
      assert.deepEqual(Out.cues({...e,lines}),[])
    const stranger=story.ids.includes('gpt')?'qwen':'gpt'
    assert.deepEqual(Out.cues({...e,who:[a,stranger]}),[])
    assert.deepEqual(Out.cues({...e,place:'park'}),[])
  }
})

test('换装保留当日衣服和交谈节拍，试衣、普通问候不借用双人动作',()=>{
  const s=state(stories.find(q=>q.key==='pace'))
  const id='gpt',st=M.local(s,s.actors[id]),base=I.local(C.characters[id])
  const row=T.signature(id),suit=Object.fromEntries(T.slots.map((k,i)=>[k,row[i]]))
  suit.coat=T.goods.find(g=>g.key==='coat'&&g.index!==row[0]).index
  const html=M.draw(T.fit(base,suit,F),st,true)
  assert.match(html,/data-wearing="1"/)
  assert.match(html,/data-outing="pace"/)
  assert.match(html,/--expression:9/)
  assert.doesNotMatch(html,/gpt_angles\.png/)
  assert.doesNotMatch(draw(id,{mode:'talk',partner:'grok'}),/data-outing/)
  assert.doesNotMatch(draw(id,{...st,partner:'kimi'}),/data-outing/)
  assert.doesNotMatch(draw(id,{...st,elapsed:-1}),/data-outing/)
})

test('同处室内的二人共用一个站位，保留两个入口，陌生人和橱窗不展示台词',()=>{
  const trip=stories.find(q=>q.key==='moon'),s=state(trip)
  const actors=trip.ids.map(id=>({
    state:{id,site:'boli92',...M.local(s,s.actors[id])},link:'data-person="'+id+'"',
    art:p=>draw(id,p),name:C.characters[id].name
  }))
  const rows=Out.room(actors,4238)
  assert.equal(rows.members.size,2)
  assert.equal((rows.html.match(/class="outingGuest"/g)||[]).length,2)
  assert.equal((rows.banner.match(/data-voice=/g)||[]).length,4)
  assert.equal(Out.room(actors.slice(0,1),4238).html,'')
  assert.equal(Out.room([],4238).html,'')
  actors[0].link='disabled'
  assert.doesNotMatch(Out.room(actors,4238).banner,/data-voice/)
  actors[0].link=actors[1].link=''
  assert.doesNotMatch(Out.room(actors,4238).banner,/data-voice/)
  actors[0].state.spot='seat1'
  assert.equal(Out.room(actors,4238).html,'')
})

test('街头只有选中且双方都认识才出现台词，选右侧同伴也按相同顺序起拍',()=>{
  const trip=stories.find(q=>q.key==='thread'),s=state(trip)
  const [a,b]=trip.ids
  const rows=trip.ids.map(id=>({id,known:true,st:{id,site:trip.place,...M.local(s,s.actors[id])}}))
  s.roster=C.characters
  const before=JSON.stringify(s)
  assert.equal(Out.street(s,rows,'gpt',1540),'')
  assert.equal(Out.street(s,rows.slice(0,1),a,1540),'')
  rows[0].known=false
  assert.equal(Out.street(s,rows,a,1540),'')
  assert.equal(Out.street(s,rows,b,1540),'')
  rows[0].known=true
  const text=Out.street(s,rows,b,1540)
  assert.ok(text.indexOf('data-voice="'+a+'"')<text.indexOf('data-voice="'+b+'"'))
  assert.equal((text.match(/data-voice=/g)||[]).length,4)
  for(const {id,st} of rows){
    const q=Out.read(id,st)
    assert.ok(text.includes('--delay:-'+q.age+'ms'))
  }
  assert.equal(JSON.stringify(s),before)
})
