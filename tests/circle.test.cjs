'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const E=require('../World/session'),B=require('../World/catalog')
const {visit}=require('../tools/whisper_samples.cjs')
const C=E.circle
const {steps,file}=visit('gpt')
const meet=(time,id)=>({type:'introduce',time,id}),goTo=(time,place)=>({type:'depart',time,site:E.city.venues[place]})
const commands=[steps[0],{time:1,type:'sisters'},goTo(375,'pier'),meet(460,'wenwen'),
  goTo(470,'books'),meet(585,'qianqian'),meet(586,'qwen'),meet(587,'claude'),goTo(590,'plaza'),meet(650,'gpt'),
  goTo(651,'light'),meet(709,'grok'),goTo(710,'books'),meet(770,'glm'),meet(875,'wenxin'),goTo(880,'cafe'),meet(940,'kimi')]
const all=file(950,[],{version:23,commands})
const start=()=>E.load(all).state
const read=id=>B.profiles[id]?visit(id).read():start()
// These are historical replay fixtures. The test never follows the device clock.
test.beforeEach(t=>{t.mock.method(E.real,'sync',()=>false)})
const chat=(s,id,text)=>{
  E.command(s,{type:'chat',id,text})
  const m=s.actors[id].messages.at(-1)
  assert.equal(m.role,'assistant',id+' '+text)
  return m.text
}
test('16 位居民各自讲性格和家里，11 对亲友能从两边问，22 段相识故事与 22 次闲聊不串人',()=>{
  const s=start(),traits=new Set(),homes=new Set(),origins=new Set(),scenes=new Set()
  assert.equal(s.ids.length,16)
  for(const id of s.ids){
    const a=s.actors[id],r=C.role(s,id)
    traits.add(r.trait)
    homes.add(r.family)
    assert.equal(E.reply(s,a,'你觉得自己是什么性格？'),r.intro,id)
    assert.equal(E.reply(s,a,'你的家庭条件怎么样？'),r.family,id)
    const rows=C.links(s,id).filter(l=>!l.made)
    assert.ok(rows.length,id)
    for(const t of rows){
      assert.equal(t.name,s.roster[t.id].name)
      assert.equal(E.reply(s,a,'你和'+t.name+'是什么关系？'),t.line,id+'→'+t.name)
      const reverse=C.links(s,t.id).find(l=>l.id===id)
      assert.ok(reverse&&!reverse.made)
      assert.notEqual(t.line,reverse.line)
      const memory=C.first(s,id,t.id)
      assert.equal(E.reply(s,a,'你和'+t.name+'是怎么认识的？'),memory)
      assert.ok(C.persona(s,id).includes(memory))
      origins.add(memory)
      const lines=C.scene(s,id,t.id)
      assert.equal(lines.length,4)
      assert.ok(lines.every(line=>line&&!/undefined|\{|\}/.test(line)))
      scenes.add(lines.join('-'))
      lines[0]='改动返回内容'
      assert.notEqual(C.scene(s,id,t.id)[0],lines[0])
    }
  }
  assert.deepEqual([traits.size,homes.size,origins.size,scenes.size],[16,16,22,22])
  assert.equal(C.role(s,'nobody'),undefined)
  assert.deepEqual(C.links(s,'nobody'),[])
})

test('妹妹没搬来时就听得到家里的事。入住后大姐、二姐、小妹互相认得，称呼不会混淆',()=>{
  const s=visit('qwen').read()
  assert.equal(s.actors.qianqian,undefined)
  assert.match(chat(s,'qwen','你有几个妹妹？'),/两个妹妹.*二妹叫小千千.*小问问/)
  assert.match(chat(s,'qwen','你和小问问熟吗'),/小问问是我小妹/)
  assert.deepEqual(Object.keys(s.player.contacts),['qwen'])
  const town=start()
  for(const [id,text,pattern] of [
    ['qwen','你家庭里有几个妹妹？',/小千千.*小问问/],
    ['qianqian','你的姐姐和妹妹呢？',/大姐是小千.*小妹是小问问/],
    ['wenwen','你的姐姐叫什么？',/大姐小千，二姐小千千/],
    ['wenwen','你和小千千是什么关系',/小千千是我二姐/],
    ['wenwen','你和小千是什么关系',/我大姐小千/],
    ['qwen','你和小千千是谁介绍的',/抓住我手指/]
  ])assert.match(chat(town,id,text),pattern)
  assert.deepEqual(C.links(town,'qianqian').slice(0,2).map(l=>l.label),['大姐','小妹'])
})

test('小谱与小月互认好姐妹，实名、AI 别名、旧称与全角拼写均接得住，不读取对方私信',()=>{
  const s=start()
  assert.ok(s.bonds['glm/kimi']>=5)
  assert.match(chat(s,'glm','你跟 Ｋｉｍｉ 是好姐妹吗？'),/小月是我的好姐妹.*半月/)
  assert.match(chat(s,'kimi','你和glm什么关系？'),/小谱是我的好姐妹.*铅笔/)
  assert.match(chat(s,'kimi','你的闺蜜是谁？'),/小谱是我的好姐妹/)
  assert.match(chat(s,'glm','你和谁关系好'),/小月是我的好姐妹/)
  assert.match(chat(s,'grok','你和小Ｇ是什么关系'),/小谷说好陪跑/)
  assert.match(chat(s,'gpt','你跟Grok怎么样'),/小格.*系鞋带/)
  E.command(s,{type:'note',id:'kimi',text:'只有小月知道这张纸上的暗号'})
  E.command(s,{type:'chat',id:'kimi',text:'银色灯芯在纸盒里'})
  E.command(s,{type:'chat',id:'glm',text:'你和小月呢',online:true})
  const q=E.agents.observe(s,'glm')
  assert.match(q.persona,/印刷厂.*\n.*小月（好姐妹）/)
  assert.doesNotMatch(JSON.stringify(q),/银色灯芯|纸上的暗号|现在我也能给她买好黄油/)
})

test('每个性格开场有两种后续，48 句回话各不相同，读档后能继续，换话题即收起',()=>{
  const starts=new Set(),replies=new Set()
  for(const id of Object.keys(B.characters)){
    const s=read(id),a=s.actors[id],before=E.smallTalk.suggestions(a)
    const opener=before[0]
    starts.add(opener)
    const response=chat(s,id,opener)
    assert.equal(response,E.smallTalk.reply(a,opener+'！'),id)
    replies.add(response)
    const next=E.smallTalk.suggestions(a)
    assert.equal(next.length,2,id)
    for(const line of next){
      const r=E.load(E.save(s,true)).state,other=r.actors[id]
      assert.deepEqual(E.smallTalk.suggestions(other),next)
      const expected=E.smallTalk.reply(other,line)
      assert.ok(expected,id+' '+line)
      assert.equal(chat(r,id,line),expected)
      assert.deepEqual(E.smallTalk.suggestions(other),before)
      replies.add(expected)
    }
    chat(s,id,'你是什么性格')
    assert.equal(E.smallTalk.reply(a,next[0]),undefined)
    assert.deepEqual(E.smallTalk.suggestions(a),before)
    assert.equal(E.load(E.save(s)).state.actors[id].messages.some(m=>m.text===response),false)
  }
  assert.deepEqual([starts.size,replies.size],[16,48])
})

test('小谷会在路灯前认输，小克等人翻页，对方的追问不会冒出来',()=>{
  const s=start()
  assert.match(chat(s,'gpt','我今天真的跑不动了。'),/谁也不许看表/)
  assert.match(chat(s,'claude','书读到哪儿了？'),/她敲门了吗/)
  assert.match(chat(s,'gpt','你先偷看了'),/愿赌服输/)
  assert.match(chat(s,'claude','先别翻页'),/等她自己拿定主意/)
  assert.equal(E.smallTalk.reply(s.actors.gpt,'先别翻页'),undefined)
  assert.equal(E.smallTalk.reply(s.actors.claude,'你先偷看了'),undefined)
})

test('借用衣服不继承身世，新住客自填的家庭优先，重名避让只替换完整姓名',()=>{
  const guest={type:'moveIn',time:0,name:'小千千',model:'qwen',template:'gpt',job:'qwen',home:'boli88_2105',
    tint:0,bio:'我跟外婆在电台长大，爱听雨。'}
  const s=E.load(file(950,[],{version:23,commands:[steps[0],guest,...commands.slice(1)]})).state
  assert.equal(s.roster.qianqian.name,'小千千·2')
  assert.match(C.links(s,'wenwen')[0].line,/大姐小千画/)
  assert.match(C.links(s,'wenwen')[1].line,/小千千·2是我二姐/)
  assert.equal(C.role(s,'guest1').family,guest.bio)
  assert.doesNotMatch(C.persona(s,'guest1'),/扇铺|钟楼后街/)
  assert.equal(C.links(s,'guest1').some(v=>!v.made),false)
  assert.deepEqual(E.smallTalk.suggestions(s.actors.guest1),[])
})

test('相遇时由先开口的人讲自己的台词，改成约看草稿就收住旧话题，真实邀约不暴露私下内容',()=>{
  const s=start()
  for(const [one,two] of [['qwen','wenwen'],['kimi','glm'],['glm','kimi'],['gpt','grok']]){
    const [a,b]=[one,two].map(id=>({...s.actors[id],place:'cafe',mode:'rest',next:s.now+1,memory:[]}))
    const event=E.social.exchange(s,a,b,{id:71})
    assert.equal(event.kind,'talk')
    assert.deepEqual(event.lines,C.scene(s,one,two))
    assert.equal(E.friendship.answer(s,one,two,'first'),C.first(s,one,two))
    E.social.arrange(event,{at:s.now+100,place:'pier',id:2})
    assert.equal(event.lines.length,2)
    assert.match(event.lines[0],/草稿/)
  }
})
