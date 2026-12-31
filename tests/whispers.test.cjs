'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {visit}=require('../tools/whisper_samples.cjs')
const E=require('../World/session')
const B=require('../World/catalog')
const draw=require('../World/margin-art')
const ids=Object.keys(B.stars)

test('私聊的三种开场、六句接话分人回应，其他话题不会续上上一段',()=>{
  const replies=new Set()
  for(const id of ids){
    const {at,read}=visit(id)
    const chat=text=>({time:at,type:'chat',id,text})
    const before=read(),a=before.actors[id],options=E.smallTalk.options(a)
    assert.equal(options.length,3)
    for(const start of options){
      const first=read(at,[chat(start)]).actors[id]
      replies.add(first.messages.at(-1).text)
      const choices=E.smallTalk.options(first)
      assert.equal(choices.length,2)
      for(const next of choices){
        assert.equal(E.smallTalk.reply(a,next),undefined)
        const s=read(at,[chat(start),chat(next)]),other=s.actors[id]
        assert.deepEqual(E.smallTalk.options(other),options)
        replies.add(other.messages.at(-1).text)
        assert.equal(E.save(s),E.save(before))
      }
    }
    for(const text of ['我不累','你今天累吗？','我不想你了','我想你去码头','你有好消息吗','今天不开心'])
      assert.equal(E.smallTalk.reply(a,text),undefined)
    assert.equal(E.smallTalk.reply(a,'我今天好累啊！'),E.smallTalk.reply(a,options[0]))
    assert.equal(E.smallTalk.reply(a,'我好想你呀'),E.smallTalk.reply(a,options[2]))
  }
  assert.equal(replies.size,99)
})

test('11 位 AI 娘两种回答，先听她说，完成练习才添画，追问和重开只接一次',()=>{
  const questions=new Set(),drawings=new Set(),lastLines=new Set()
  for(const id of ids){
    const {at,pick,read}=visit(id),before=read()
    const page=E.whispers.story(before,id)
    questions.add(page.question)
    assert.equal(E.context(before,id).whisper,undefined)
    assert.equal(E.reply(before,before.actors[id],'有什么悄悄话？'),page.question)
    const baseline=read(at+2500)
    for(const n of [0,1]){
      const row=page.choices[n],choice=pick(n)
      const first=read(at,[choice])
      assert.deepEqual(first.actors[id].messages.slice(-3).map(m=>m.text),[page.question,row.label,row.answer])
      assert.equal(E.context(first,id).whisper.finished,undefined)
      assert.equal(E.reply(first,first.actors[id],'页边画好了吗？').includes(row.later),false)
      const advanced=read(at+2500,[choice])
      const {done,place,practice}=advanced.actors[id].whisper
      assert.ok(done>at&&place&&practice===before.actors[id].skill+1)
      assert.equal(advanced.actors[id].messages.filter(m=>m.text===row.later).length,1)
      assert.equal(E.reply(advanced,advanced.actors[id],'页边画后来呢？'),row.later)
      assert.equal(E.reply(advanced,advanced.actors[id],row.ask),row.secret)
      assert.equal(E.save(advanced),E.save(baseline))
      assert.deepEqual(advanced.player,baseline.player)
      assert.deepEqual(advanced.events,baseline.events)
      const ask={type:'whisper',id,step:'ask',time:done}
      const after=read(done,[choice,ask]),copy=E.load(E.save(after,true)).state
      assert.deepEqual(copy.actors[id].whisper,{at,pick:n,done,place,practice,asked:done})
      assert.equal(copy.actors[id].messages.at(-1).text,row.secret)
      assert.equal(E.context(copy,id).whisper.later,row.later)
      assert.equal(E.context(copy,id).whisper.secret,row.secret)
      lastLines.add(row.secret)
      for(const complete of [true,false]){
        const svg=draw(id,n,complete)
        assert.equal(svg.includes('marginExtra'),complete)
        assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
        drawings.add(svg)
      }
    }
  }
  assert.equal(questions.size,11)
  assert.equal(lastLines.size,22)
  // Two starts can share the same blank grid, hill, or fan.
  assert.ok(drawings.size>=40)
})

test('刚过练习完成时刻的选择不会倒填；重复、越权、旧版本和睡梦中的操作被拒绝',()=>{
  const {read,at,pick,steps}=visit('shen'),c=pick(0)
  const {done}=read(2100,[c]).actors.shen.whisper
  assert.equal(read(done-1,[c]).actors.shen.whisper.done,undefined)
  assert.equal(read(done,[{...c,time:done}]).actors.shen.whisper.done,undefined)
  const ask={type:'whisper',id:'shen',time:done,step:'ask'}
  for(const invalid of [undefined,2,-1,'0',false,null,{},[]])
    assert.throws(()=>read(at,[{...c,pick:invalid}]))
  for(const seq of [[c,c],[ask],[c,{...ask,time:done-1}],[c,ask,ask],[c,{...ask,pick:0}],[{...c,id:'gpt'}],[{...c,time:1441}]])
    assert.throws(()=>read(done,seq))
  assert.throws(()=>read(at,[c],{version:20}),/声明不符/)
  assert.throws(()=>read(at,[c],{personal:false}),/声明不符/)
  assert.throws(()=>read(at,[c],{commands:[...steps.slice(0,-1),c]}),/还不认识/)
  const local=visit('tangli')
  assert.throws(()=>local.read(local.at,[local.pick(0)]),/没有留/)
  const s=read()
  s.roster.shen={...s.roster.shen,custom:true}
  assert.equal(E.whispers.story(s,'shen'),null)
})

test('普通导出剔除整段悄悄话，居民智能体只读本人的已知部分，练习不挤掉在途回复',()=>{
  const {at,read,pick}=visit('gpt'),c=pick(1)
  const intro={type:'introduce',id:'yuanbao',time:at}
  const chat=(id,time)=>({type:'chat',online:true,id,time,text:'页边画好了吗？'})
  const {done}=read(1400,[c]).actors.gpt.whisper
  const first=read(at,[intro,c,chat('gpt',at),chat('yuanbao',at)])
  const packet=E.agents.observe(first,'gpt')
  assert.match(packet.persona,/whisper/)
  assert.equal(packet.facts.whisper.pick,'今天改成散步')
  assert.doesNotMatch(JSON.stringify(packet),/长椅|龙翼另计/)
  assert.doesNotMatch(JSON.stringify(E.agents.observe(first,'yuanbao')),/whisper|今天改成散步/)
  const waiting=[c,chat('gpt',done-1)]
  assert.ok(E.agents.observe(read(done,waiting),'gpt').facts.whisper.finished)
  const s=read(done,[...waiting,{type:'answer',id:'gpt',time:done,text:'收到了'}])
  assert.equal(s.actors.gpt.messages.at(-1).text,'收到了')
  const plain=E.save(s)
  assert.doesNotMatch(plain,/whisper|收到了/)
  assert.equal(JSON.parse(plain).version,17)
  assert.deepEqual(E.load(plain).state.actors.gpt,read(done).actors.gpt)
  assert.equal(JSON.parse(E.save(s,true)).version,21)
})

test('11 人 22 个赴约回忆，见面才接话；错过、改期、再次见面不抢先也不重发',()=>{
  const remarks=new Set()
  for(const id of ids){
    const {at,read,pick}=visit(id),done=read(at+2200,[pick(0)]).actors[id].whisper.done
    const place=['gpt','glm','yuanbao'].includes(id)?'books':'pier'
    const minute=['wenxin','kimi'].includes(id)?735:id==='qwen'?480:1110
    const t=E.upcoming({now:done},minute)
    const invite={time:done,type:'invite',id,place,minute},walk={time:done,type:'depart',site:E.city.venues[place],id:'player'}
    const attend={time:t,type:'attend',id},ask={time:done,type:'whisper',step:'ask',id}
    for(const n of [0,1]){
      const base=[pick(n),ask,invite,walk]
      const s=read(t,[...base,attend]),a=s.actors[id],m=E.whispers.memory(s,id)
      assert.equal(m.met,E.stamp(t))
      assert.equal(m.where,B.places[place].name)
      assert.equal(m.remark,a.messages.at(-1).text)
      assert.equal(E.reply(s,a,'那页悄悄话，见面时说了什么？'),m.remark)
      remarks.add(m.remark)
      assert.deepEqual(E.load(E.save(s,true)).state.actors[id],a)
      const plain=E.load(E.save(s)).state
      assert.equal(plain.actors[id].whisper,undefined)
      assert.equal(plain.actors[id].kept,1)
      assert.deepEqual(plain.player,s.player)
      if(id!=='shen')continue
      for(const events of [base,[...base,{...attend,type:'miss'}],[pick(n),invite,walk,attend],
        [pick(n),ask,invite,{...invite,minute:1290},walk],[pick(n),ask,invite,{time:done,id,type:'cancel'}]])
        assert.equal(read(t+16,events).actors[id].whisper.met,undefined)
      const twice=read(t+180,[...base,attend,{...invite,time:t+30,minute:1290},{...attend,time:t+180}]).actors[id]
      assert.equal(twice.kept,2)
      assert.equal(twice.messages.filter(line=>line.text===m.remark).length,1)
    }
  }
  assert.equal(remarks.size,22)
})
