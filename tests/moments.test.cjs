'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session'),M=E.moments
const {sample,subjects}=require('../tools/viewfinder_check.cjs')
const {visit}=require('../tools/whisper_samples.cjs')
const voices=require('../World/moment-voices')
const stories=require('../World/moment-stories').all
const minute=1100,all=(more=[],at=minute,place='plaza',extra={})=>
  E.load(sample(place,at,more,{version:26,...extra})).state
const one=visit('gpt')
const read=(more=[],at=one.at,options={})=>one.read(at,more,{version:26,...options})
const action=(rev,data,time=minute)=>({type:'moment',id:'player',time,rev,...data})
const like=(key,on=true)=>({op:'like',key,on})
const post=(text,media='')=>({op:'post',text,media})
const comment=(key,text,to='')=>({op:'comment',key,text,to})
const back=s=>E.load(E.save(s,true)).state
const remove=(key,no)=>({op:'remove',key,no})
const drop=key=>({op:'drop',key})
const snap=(place,id)=>{const [x,y]=subjects[place][id];return {type:'finder',time:minute,id,x,y}}

test('只展示已经相识的朋友和共同认识的留言人。看动态与翻页不写新档、不推进时间',()=>{
  const none=read([],one.at,{commands:one.steps.slice(0,2)})
  assert.deepEqual(M.list(none),{total:0,rows:[]})
  assert.throws(()=>M.check(none,action(0,like('gpt.d0'))))
  const single=read(),first=M.view(single,'gpt.d0')
  assert.equal(first.time,one.at)
  assert.equal(first.author,'gpt')
  assert.deepEqual([first.comments,first.likes],[[],[]])
  assert.equal(M.view(single,'gpt.d1'),undefined)
  assert.equal(M.view(single,'grok.d0'),undefined)
  const s=all(),before=E.save(s,true)
  const result=M.list(s,'all',0,99)
  assert.equal(result.total,16)
  assert.equal(new Set(result.rows.map(r=>r.author)).size,16)
  assert.deepEqual([...M.list(s).rows,...M.list(s,'all',8).rows],result.rows)
  for(const [i,r] of result.rows.entries()){
    assert.ok(!i||r.time<=result.rows[i-1].time)
    assert.deepEqual(r.media,{kind:'object',id:r.author,life:true})
    assert.equal(r.time,s.player.contacts[r.author].since)
    assert.deepEqual(r.suggestions,stories[r.author][0].choices.map(c=>c[0]))
    for(const reply of r.comments)assert.ok(reply.time>=s.player.contacts[reply.id].since)
  }
  assert.equal(M.view(s,'glm.d0').comments[0].id,'kimi')
  assert.equal(M.view(s,'kimi.d0').comments[0].id,'glm')
  assert.equal(M.list(s,'mine').total,0)
  assert.equal(M.list(s,'interactions').total,0)
  assert.equal(E.save(s,true),before)
  assert.deepEqual(M.list(back(s),'all',0,99),result)
})

test('搬来小镇的自建朋友不会借用模板的家庭、来信、作品和插画',()=>{
  const guest={type:'moveIn',time:1,id:'guest1',name:'长风',model:'gpt',job:'gpt',template:'gpt',
    tint:0,home:'boli88_2105',bio:'只写在自己名片上的内容'}
  const commands=[one.steps[0],guest,one.steps[1],{type:'introduce',id:'guest1',time:one.at}]
  const s=read([],one.at,{commands})
  assert.equal(M.list(s).total,1)
  const row=M.view(s,'guest1.d0')
  assert.equal(row.media,null)
  assert.deepEqual(row.comments,[])
  assert.doesNotMatch(row.text,/外公|银怀表|名片上的内容/)
  const q=read([],one.at,{commands:[...commands,action(0,comment(row.key,row.suggestions[0]),one.at)]})
  assert.equal(M.view(q,row.key).comments.at(-1).id,'guest1')
  assert.deepEqual(M.list(q),M.list(back(q)))
})

test('日常随各人醒来陆续出现，满七天退出首页，互动和本人动态保留',()=>{
  const peak=minute+7*E.DAY,steps=[action(0,like('gpt.d0')),action(1,post('上周出发'))]
  const s=all(steps,peak)
  const current=M.list(s,'gpt',0,30).rows.filter(r=>r.key.includes('.d'))
  assert.equal(current.length,7)
  assert.equal(new Set(current.map(r=>r.text)).size,7)
  assert.ok(!current.some(r=>r.first))
  const prev=M.list(s,'interactions').rows.find(r=>r.key==='gpt.d0')
  assert.equal(prev.liked,true)
  assert.equal(M.list(s,'mine').rows[0].text,'上周出发')
  for(const row of current){
    const n=Number(row.key.split('.d')[1])
    assert.ok(E.day(row.time)===n&&row.time<=s.now)
    assert.ok(row.time%E.DAY>=s.roster.gpt.wake)
    assert.equal(row.text,stories.gpt[n%7].text)
  }
  const due=current.at(-1)
  assert.equal(M.view(all(steps,due.time-1),due.key),undefined)
  assert.equal(M.view(all(steps,due.time),due.key).time,due.time)
  assert.deepEqual(M.list(s,'gpt'),M.list(back(s),'gpt'))
})

test('周作品只取自真实作品册，翻过六册之后仍能从互动找到当时那一页',()=>{
  const s=all([],minute+7*E.DAY),{title,time,route,reveal}=s.actors.gpt.album[0]
  const key='gpt.w'+time
  assert.equal(M.view(all([],time-1),key),undefined)
  assert.equal(M.view(s,'gpt.w'+(time+1)),undefined)
  const row=M.view(s,key)
  assert.ok(row.text.includes(title))
  assert.deepEqual(row.media,{kind:'work',id:'gpt',route})
  const later=all([action(0,comment(key,row.suggestions[0]),s.now)],minute+52*E.DAY)
  assert.equal(later.actors.gpt.album.length,6)
  assert.ok(!later.actors.gpt.album.some(p=>p.time===time))
  assert.equal(M.list(later,'interactions').rows[0].comments.at(-1).text,reveal)
  assert.equal(M.view(later,key).text,row.text)
  assert.deepEqual(M.list(back(later),'interactions'),M.list(later,'interactions'))
})

test('本人可发纯文字、两种自拍与已有合照，配图留住当时造型，后来认识的人不会补赞',()=>{
  const photo={type:'photo',id:'gpt',time:one.at}
  const cmds=[photo,...[post('一个人也想拍'),post('','self'),post('','self.close'),post('咱俩','pair.0')]
    .map((data,i)=>action(i,data,one.at))]
  const s=read(cmds),rows=M.list(s,'mine').rows
  assert.deepEqual(rows.map(r=>r.key),['player.p3','player.p2','player.p1','player.p0'])
  assert.equal(rows[0].comments[0].text,voices.answer('gpt','咱俩','pair',true))
  assert.deepEqual(rows[0].media,{kind:'pair',id:'gpt',index:0})
  assert.ok(rows[1].media.close&&!rows[2].media.close)
  assert.equal(rows[3].media,null)
  assert.equal(rows[2].media.sky,E.weather(s))
  assert.deepEqual(M.list(back(s),'mine').rows,rows)
  const color=rows[2].media.person.look.color
  s.player.look.color=color+1
  assert.equal(M.view(s,'player.p1').media.person.look.color,color)
  const early=read([],one.at,{commands:[one.steps[0],action(0,post('还没认识你'),1),...one.steps.slice(1)]})
  assert.deepEqual(M.view(early,'player.p0').likes,[])
  assert.equal(M.list(early,'interactions').total,0)
})

test('发同款后先由留线索的人回应，再轮到已认识的姐妹或朋友，赞和评论按分钟出现',()=>{
  for(const [place,id,peer] of [['books','glm','kimi'],['cafe','kimi','glm'],['plaza','gpt','grok'],['books','qwen','qianqian']]){
    const steps=[snap(place,id),action(0,post('','find.'+id))]
    const immediate=M.view(all(steps,minute,place),'player.p0')
    assert.deepEqual(immediate.likes,[id])
    assert.equal(immediate.comments[0].text,voices.answer(id,'','find',true))
    const soon=M.view(all(steps,minute+1,place),'player.p0')
    assert.deepEqual(soon.comments.map(m=>m.id),[id,peer])
    assert.deepEqual(soon.likes,[id,peer])
    const later=all(steps,minute+3,place)
    assert.equal(new Set(M.view(later,'player.p0').likes).size,3)
    assert.deepEqual(M.list(back(later),'interactions'),M.list(later,'interactions'))
  }
})

test('晚睡的朋友跨过零点还能回复。睡下只留待看提示，醒来才有赞或留言',()=>{
  const asleep=1450,wake=E.DAY+read().roster.gpt.wake
  const steps=[action(0,comment('gpt.d0','晚安'),asleep),action(1,post('晚安'),asleep)]
  const s=read(steps,wake-1)
  assert.equal(s.actors.gpt.mode,'sleep')
  assert.ok(M.view(s,'gpt.d0').comments[0].waiting)
  assert.deepEqual(M.view(s,'player.p1').likes,[])
  const next=read(steps,wake)
  const notes=M.view(next,'gpt.d0').comments
  assert.equal(notes.length,2)
  assert.ok(!notes[0].waiting)
  assert.equal(notes[1].time,wake)
  assert.deepEqual(M.view(next,'player.p1').likes,['gpt'])
  assert.equal(notes[1].text,voices.answer('gpt','晚安','comment'))
  assert.deepEqual(M.list(back(next),'interactions'),M.list(next,'interactions'))
  const night=all([action(0,comment('glm.d0','还有人吗'),asleep)],asleep)
  assert.equal(M.view(night,'glm.d0').comments.at(-1).id,'glm')
})

test('点短评能接上这条日常。自由留言按内容回，给别人的回复由被点到的人接话',()=>{
  const first=M.view(all(),'glm.d0')
  const steps=[comment(first.key,first.suggestions[0]),comment(first.key,'好厉害'),comment(first.key,'你好看','kimi'),
    comment(first.key,'好难过'),post('好难过','self.close')].map((d,i)=>action(i,d))
  const s=all(steps),replies=M.view(s,first.key).comments.filter(c=>c.to==='player')
  assert.deepEqual(replies.map(c=>c.id),['glm','glm','kimi','glm'])
  assert.equal(replies[0].text,stories.glm[0].choices[0][1])
  assert.equal(replies[1].text,require('../World/moment-replies').respond('glm','好厉害'))
  assert.equal(replies[2].text,require('../World/moment-replies').respond('kimi','你好看'))
  assert.equal(replies[3].text,voices.answer('glm','好难过'))
  const response=M.view(s,'player.p4').comments[0]
  assert.equal(response.text,voices.answer(response.id,'好难过'))
  assert.notEqual(response.text,voices.answer(response.id,'','self'))
  assert.throws(()=>M.check(s,action(5,comment(first.key,'打招呼','gpt'))))
})

test('同一秒按新旧倒排。赞可撤、评论有上限，抹除评论后仍保留其他回复和互动顺序',()=>{
  const key='gpt.d0'
  const cmds=[like(key),like(key,false)].map((d,i)=>action(i,d))
  assert.equal(M.list(all(cmds),'interactions').total,0)
  for(let i=0;i<8;i++)cmds.push(action(i+2,comment(key,i===0?'旧留言原文一':'旧留言原文二')))
  const before=all(cmds)
  assert.equal(M.view(before,key).comments.filter(c=>c.to==='player').length,1)
  assert.throws(()=>M.check(before,action(10,comment(key,'九'))),/八句/)
  assert.throws(()=>M.check(before,action(10,remove(key,1))))
  const s=all([...cmds,action(10,remove(key,2))])
  assert.equal(M.view(s,key).comments.filter(c=>c.to==='player').length,1)
  assert.ok(!E.save(s,true).includes('旧留言原文一'))
  assert.ok(E.save(s,true).includes('旧留言原文二'))
  assert.deepEqual(M.list(back(s),'interactions'),M.list(s,'interactions'))
  const more=all([...cmds,action(10,remove(key,2)),action(11,comment(key,'谢谢'))])
  assert.equal(M.view(more,key).comments.filter(c=>c.id==='player').length,8)
})

test('删动态抹去正文和下方私密留言，回放保留后发的内容和稳定序号',()=>{
  const key='player.p0'
  const cmds=[post('删除的正文'),like(key),comment(key,'删除的留言','gpt'),post('保留的文字'),drop(key)]
    .map((d,i)=>action(i,d,one.at))
  const s=read(cmds),raw=E.save(s,true)
  assert.doesNotMatch(raw,/删除的正文|删除的留言/)
  assert.equal(M.view(s,key),undefined)
  assert.deepEqual(M.list(s,'mine').rows.map(r=>r.key),['player.p3'])
  assert.deepEqual(M.list(s,'interactions'),M.list(back(s),'interactions'))
  assert.equal(M.current(back(s)),5)
  assert.throws(()=>M.check(s,action(5,drop('gpt.d0'))),/自己的/)
  assert.throws(()=>M.check(s,action(5,drop(key))))
})

test('表情按码点计数，拦下空白、控制字符、过长输入、过期版本及伪造附件',()=>{
  const s=all(),before=E.save(s,true)
  const check=data=>M.check(s,action(0,data))
  assert.equal(check(post('🫧'.repeat(160))).text,'🫧'.repeat(160))
  assert.equal(check(comment('gpt.d0','🫧'.repeat(80))).text,'🫧'.repeat(80))
  assert.equal(check(post('  甲\n\n\n乙  ')).text,'甲\n\n乙')
  for(const input of [post(''),post(55),post(' \n '),post('\u200b'),post('a\u0000'),post('a\u202b'),post('🫧'.repeat(161)),
    post('x','file:///tmp/1'),post('x','pair.0'),post('','pair.__proto__'),post('','find.gpt'),
    post('','find.__proto__'),post('x','self.bad'),post('x',{}),post('x',null),comment('gpt.d0','中'.repeat(81)),
    comment('gpt.d0','嘻嘻','player'),like('gpt.d01'),like('gpt.d0',1),like('gpt.d0',false),like('gpt.d99999999'),
    like('constructor.p1'),like('player.p0'),like('gpt.w0'),like('gpt.d0"'),like('gpt.d0\n'),{op:'__proto__'},
    {...post('试试'),rev:1},{...post('试试'),id:'gpt'},{...post('试试'),reply:'替朋友说话'}]){
    assert.throws(()=>check(input),JSON.stringify(input))
  }
  assert.equal(E.save(s,true),before)
})

test('公开档带走同款照片，不带私密互动。私密档按 v26 还原，旧版或公开声明不接受夹带的记录',()=>{
  const steps=[snap('plaza','gpt'),action(0,post('只有这里能看到的照片','find.gpt')),action(1,like('gpt.d0')),
    action(2,comment('gpt.d0','只有自己能看到的留言'))]
  const s=all(steps)
  const pub=E.save(s),pri=E.save(s,true)
  assert.doesNotMatch(pub,/只有这里|只有自己|moment/)
  assert.equal(JSON.parse(pub).version,25)
  assert.equal(JSON.parse(pri).version,26)
  assert.equal(E.load(pub).state.player.moments,undefined)
  assert.deepEqual(E.load(pub).state.player.finder,s.player.finder)
  assert.deepEqual(M.list(back(s),'interactions'),M.list(s,'interactions'))
  assert.doesNotMatch(JSON.stringify(E.context(s,'gpt')),/只有这里|只有自己/)
  const waiting=all([...steps,{type:'chat',id:'gpt',time:minute,text:'今天呢',online:true}])
  assert.doesNotMatch(JSON.stringify(E.agents.observe(waiting,'gpt','海湾')),/只有这里|只有自己/)
  for(const extra of [{version:25},{personal:false}])assert.throws(()=>E.load(JSON.stringify({...JSON.parse(pri),...extra})))
  const malformed=JSON.parse(pri)
  malformed.commands.at(-1).rev=1
  assert.throws(()=>E.load(JSON.stringify(malformed)))
})

test('四张同地照片才解锁一张明信片。画中四人依次来过，追问每句都有自己的后文',()=>{
  const names=new Set(),remarks=new Set(),answers=new Set()
  for(const [place,cast] of Object.entries(subjects)){
    const steps=Object.keys(cast).map(id=>snap(place,id)),media='card.'+place
    const locked=all(steps.slice(0,3),minute,place)
    assert.equal(E.finder.edition(locked,place).count,3)
    assert.equal(E.finder.edition(locked,place).image,undefined)
    assert.deepEqual(E.finder.collection(locked),[])
    assert.throws(()=>M.check(locked,action(0,post('',media))))
    const s=all(steps,minute,place),[card]=E.finder.collection(s)
    assert.equal(card.count,4)
    assert.equal(card.at,minute)
    assert.deepEqual([...card.ids].sort(),Object.keys(cast).sort())
    assert.equal(M.picture(s,media).place,place)
    assert.deepEqual(E.finder.collection(E.load(E.save(s)).state),[card])
    names.add(card.title)
    const posted=[...steps,action(0,post('',media))]
    const key='player.p0',early=all(posted,minute,place)
    assert.deepEqual(M.view(early,key).likes,[card.ids[0]])
    assert.deepEqual(M.suggestions(early,key,card.ids[1]),[])
    const later=all(posted,minute+6,place),row=M.view(later,key)
    assert.deepEqual(row.likes,card.ids)
    assert.deepEqual(row.comments.map(c=>c.id),card.ids)
    assert.deepEqual(row.comments.map(c=>c.time),[1100,1102,1104,1106])
    for(const [i,c] of row.comments.entries()){
      remarks.add(c.text)
      const [question]=M.suggestions(later,key,c.id)
      assert.ok(question)
      posted.push(action(i+1,comment(key,question,c.id),minute+6))
    }
    const full=all(posted,minute+6,place)
    const replies=M.view(full,key).comments.filter(c=>c.to==='player')
    assert.deepEqual(replies.map(c=>c.id),card.ids)
    for(const r of replies){
      answers.add(r.text)
      assert.equal(r.text,voices.follow(r.id)[0][1])
    }
    assert.deepEqual(M.list(back(full),'interactions'),M.list(full,'interactions'))
    const sad=all([...steps,action(0,post('我好难过',media))],minute+6,place)
    assert.deepEqual(M.suggestions(sad,key,card.ids[0]),[])
    assert.equal(M.view(sad,key).comments.length,1)
    assert.equal(M.view(sad,key).comments[0].text,voices.answer(card.ids[0],'我好难过'))
  }
  assert.deepEqual([names.size,remarks.size,answers.size],[4,16,16])
})

test('壁纸只可选认识的主要朋友或已经收齐的四人明信片。公开档去掉选择，仍可重新挑',()=>{
  const wall=media=>({op:'wall',media}),choose=media=>action(0,wall(media),one.at)
  const alone=read()
  for(const code of ['life.claude','life.__proto__','life.toString','self','find.gpt','card.plaza','card.constructor','',undefined,{}])
    assert.throws(()=>M.check(alone,choose(code)))
  const s=read([choose('life.gpt')])
  assert.deepEqual(M.wallpaper(s),{kind:'life',id:'gpt'})
  assert.deepEqual(M.wallpaper(back(s)),M.wallpaper(s))
  assert.equal(M.wallpaper(E.load(E.save(s)).state),null)
  assert.equal(M.list(s,'interactions').total,0)
  const steps=Object.keys(subjects.books).map(id=>snap('books',id))
  steps.push(action(0,wall('card.books')))
  const q=all(steps,minute,'books')
  assert.deepEqual(M.wallpaper(q),{kind:'card',place:'books'})
  const restored=E.load(E.save(q)).state
  assert.equal(M.wallpaper(restored),null)
  assert.equal(E.finder.collection(restored).length,1)
  assert.equal(M.wallpaper(all([...steps,action(1,wall(''))],minute,'books')),null)
})
