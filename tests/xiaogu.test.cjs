'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {visit}=require('../tools/whisper_samples.cjs')
const E=require('../World/session')
const B=require('../World/catalog')
const W=require('../World/identity')
require('../World/voices')

test('白龙沿用 gpt，旧称和新称都能叫到她，值班、跑步和龙角各有回答',()=>{
  const {read,at}=visit('gpt')
  const s=read(),a=s.actors.gpt
  assert.equal(s.roster.gpt.name,'小谷')
  assert.equal(E.context(s,'gpt').speaker,'小谷')
  for(const name of ['ChatGPT','GPT','小G','小 Ｇ','小谷'])assert.equal(W.resolve(name),'gpt')
  for(const call of ['你是小G吗？','以前叫小 Ｇ吗','小谷在吗','小g','你是ChatGPT吗'])
    assert.match(E.reply(s,a,call),/小谷/)
  assert.match(E.reply(s,a,'你好'),/远舟.*听着/)
  assert.match(E.reply(s,a,'你在忙什么'),/^我在钟楼.*账本/)
  assert.match(E.reply(s,a,'账本里记了什么'),/早饭钱/)
  assert.match(E.reply(s,a,'你的龙角呢'),/门楣/)
  assert.match(E.reply(s,a,'跑步时会飞吗'),/收好龙翼.*迎风/)
  assert.match(E.reply(s,a,'你也有输过的时候吗'),/路灯.*我先偷看了.*认输/)
  const waiting=read(at,[{id:'gpt',time:at,type:'chat',text:'在吗',online:true}])
  const packet=E.agents.observe(waiting,'gpt',globalThis.BayVoices.gpt)
  assert.equal(packet.actorId,'gpt')
  assert.match(packet.persona,/小谷.*ChatGPT/)
  assert.match(packet.persona,/好胜.*路灯.*你先偷看/)
})

test('旧档中玩家与自建居民先占了小谷和小谷·2，照片、私信和联系人仍按原 ID 回放',()=>{
  const {file,at}=visit('gpt')
  const old=JSON.parse(file())
  old.version=19
  old.commands[0].name='小谷'
  old.commands.splice(1,0,{type:'moveIn',id:'guest1',time:1,name:'小谷·2',model:'gpt',job:'gpt',
    template:'gpt',tint:0,home:'boli88_2105',bio:'和小G一起跑过步'})
  old.commands.push({type:'chat',id:'gpt',time:at,text:'小G看这里',online:true},
    {type:'answer',id:'gpt',time:at,text:'给小G留一张'},
    {type:'note',id:'gpt',time:at,text:'小G的备忘'},{type:'photo',id:'gpt',time:at})
  const s=E.load(JSON.stringify(old)).state
  assert.equal(s.roster.gpt.name,'小谷·3')
  assert.equal(s.roster.guest1.name,'小谷·2')
  assert.equal(s.roster.guest1.bio,'和小G一起跑过步')
  assert.equal(B.star(s.roster.guest1),null)
  assert.equal(s.player.name,'小谷')
  assert.equal(s.player.photos[0].player.name,'小谷')
  assert.equal(s.player.photos[0].id,'gpt')
  assert.equal(s.player.contacts.gpt.since,at)
  assert.equal(s.actors.gpt.note,'小G的备忘')
  assert.deepEqual(s.actors.gpt.messages.slice(-2).map(m=>m.text),['小G看这里','给小G留一张'])
  assert.match(s.actors.gpt.messages[0].text,/我叫小谷·3，ChatGPT/)
  assert.match(E.reply(s,s.actors.gpt,'小G'),/小谷·3/)
  for(const personal of [true,false]){
    const raw=E.save(s,personal),copy=E.load(raw).state
    assert.equal(raw.includes('小G的备忘'),personal)
    assert.equal(raw.includes('给小G留一张'),personal)
    assert.equal(copy.roster.gpt.name,'小谷·3')
    assert.deepEqual(copy.player.photos,s.player.photos)
    assert.equal(E.save(copy,personal),raw)
  }
  assert.equal(B.profiles.gpt.name,'小谷')
  assert.equal(E.create().roster.gpt.name,'小谷')
})

test('旧版改名指令能保留小谷，正常新存档仍拒绝重名和伪造同名入住',()=>{
  const fresh=E.create()
  const name={type:'name',id:'player',time:fresh.now,name:'小谷',coat:1}
  assert.throws(()=>E.command(fresh,name),/已经有人/)
  const old=JSON.parse(E.save(fresh,true,0))
  old.commands=[name,{...name,name:'岸边'}]
  const s=E.load(JSON.stringify(old)).state
  assert.equal(s.player.name,'岸边')
  assert.equal(s.roster.gpt.name,'小谷·2')
  assert.equal(s.commands[0].name,'小谷')
  old.commands=[name,{type:'moveIn',id:'guest1',time:name.time,name:'小谷',model:'gpt',job:'gpt',
    template:'gpt',tint:0,home:'boli88_2105',bio:''}]
  assert.throws(()=>E.load(JSON.stringify(old)),/已经有人/)
})
