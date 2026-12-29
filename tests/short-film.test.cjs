'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {advance}=require('../World/engine')
const E=require('../World/session'),F=E.film
const K=require('../tools/film_samples.cjs')
const {direct,book,sample,step,travel,save,meet,walk,shop,pier}=K
const load=(t,...actions)=>E.load(save(t,actions.flat())).state
const cut=(choice='keep',at=1990)=>[...travel(),step(at,choice,1987)]
const reel=s=>s.player.shortFilm
const office=[...sample(),step(2040,'collect')]
const visitor=t=>load(t,cut())

test('同一位置差一分钟，看到风向鱼、只见到原稿和根本没看见是三件事',()=>{
  const before=load(546,direct(534)),after=load(547,book(535))
  assert.deepEqual(reel(before).seen,{how:'pier',at:546})
  assert.equal(reel(after).seen,undefined)
  assert.equal(F.drawing(before).mark,'fish')
  assert.deepEqual(F.drawing(before).who,['doubao'])
  assert.deepEqual(F.drawing(after).who,[])
  assert.equal(F.memory(before,'doubao').mark,'风向鱼')
  assert.equal(F.memory(before,'shen'),null)
  assert.equal(F.memory(after,'doubao'),null)
  assert.equal(load(546,book(534)).player.cash,60)
  assert.throws(()=>load(521,book(521,'__proto__')),/画法/)
  assert.throws(()=>load(521,book(521,{})),/画法/)
  assert.throws(()=>load(480,{...K.begin[0]},{...K.begin[1],mark:'flags'}),/画法/)
  assert.throws(()=>E.load(save(546,book(),77,19)),/声明/)
  for(const mark of Object.keys(F.marks)){
    const active=load(528,book(521,mark))
    const restored=E.load(E.save(active,false)).state
    advance(restored,533)
    assert.equal(reel(restored).mark,mark)
    assert.equal(restored.player.pages.length,3)
    assert.throws(()=>load(539,book(521,mark),K.sketch(539,pier,'fish')),/完成/)
  }
})

test('交稿、留样与借用分开，到店要走路，读完八分钟才知道画面',()=>{
  const privateCopy=load(5000,travel(book(535)))
  assert.equal(privateCopy.player.cash,68)
  assert.equal(reel(privateCopy).asked,undefined)
  const s=load(600,sample()),a=s.actors.doubao
  assert.equal(a.place,'home')
  assert.equal(s.player.cash,68)
  assert.equal(s.player.published,3)
  assert.equal(F.screening(reel(s)),false)
  advance(s,942)
  assert.deepEqual(a.travel,{from:'boutique',dest:'bookshop',since:939,task:'folio'})
  assert.equal(E.presence.locate(s,a.id).site,null)
  assert.match(E.location(s,a.id),/前往潮汐书屋/)
  advance(s,945)
  assert.equal(a.mode,'folio')
  assert.equal(E.presence.locate(s,a.id).site,shop)
  assert.equal(E.presence.locate(s,a.id).sample,true)
  advance(s,952)
  assert.equal(reel(s).seen,undefined)
  advance(s,953)
  assert.deepEqual(reel(s).seen,{how:'sample',at:953,sample:1})
  assert.equal(reel(s).asked,undefined)
  assert.throws(()=>load(600,book(535),step(600,'display')),/三页/)
  assert.throws(()=>load(601,sample(),step(601,'display')),/再留样/)
  assert.throws(()=>load(602,sample(),step(602,'collect')),/捎话/)
  for(const t of [943,952,954]){
    const r=reel(load(5000,sample(),step(t,'takeBack')))
    assert.equal(!!r.seen,t===954)
    assert.equal(r.asked,undefined)
  }
  for(const steps of [[step(940,'takeBack')],[step(951,'takeBack')],[step(950,'takeBack'),step(950,'display')]]){
    const reading=load(952,sample(),steps)
    assert.equal(E.presence.locate(reading,'doubao').mark,'binder')
    assert.equal(F.memory(reading,'doubao'),null)
  }
  const replaced=load(953,sample(),step(950,'takeBack'),step(950,'display'))
  assert.equal(reel(replaced).seen,undefined)
})

test('亲眼看过画也要选中题目并开始剪辑，别的选题、没认识和不出借都不强制合作',()=>{
  const early=load(1986,travel())
  assert.equal(reel(early).asked,undefined)
  advance(early,1987)
  assert.equal(reel(early).asked,1987)
  assert.equal(F.heard(reel(early)),true)
  const plaza=load(5000,travel([...direct(),{time:541,id:'doubao',type:'suggest',route:1}]))
  assert.equal(plaza.actors.doubao.album[0].title,'广场的脚步')
  assert.equal(reel(plaza).asked,undefined)
  const noGreeting=load(5000,travel(book()))
  assert.equal(reel(noGreeting).asked,undefined)
  const refused=load(5000,cut('decline')),waiting=load(5000,travel())
  assert.equal(F.screening(reel(refused)),false)
  assert.equal(reel(refused).done,4867)
  assert.deepEqual(refused.actors.doubao.album,waiting.actors.doubao.album)
  assert.deepEqual(refused.bonds,waiting.bonds)
  assert.deepEqual(refused.stores,waiting.stores)
  assert.deepEqual(refused.floor,waiting.floor)
  assert.equal(refused.player.cash,68)
  assert.throws(()=>load(2000,cut('decline'),step(2000,'allow',1987)),/已经/)
  assert.throws(()=>load(2000,travel(),step(2000,'keep',1986)),/样片/)
  assert.throws(()=>load(2000,travel(direct(521,'plain')),step(2000,'keep',1987)),/添笔/)
  assert.throws(()=>load(2000,travel(),step(2000,'bogus')),/速写/)
})

test('未相识时由书屋转交，等到白天才可取信，两人不会自动加为好友',()=>{
  const msg=load(1987,sample())
  assert.equal(reel(msg).relay,true)
  assert.equal(F.heard(reel(msg)),false)
  assert.throws(()=>load(1987,sample(),step(1987,'collect')),/营业时/)
  assert.throws(()=>load(2050,sample(),step(2050,'keep',1987)),/样片/)
  assert.throws(()=>load(2050,sample(),walk(2030,'boli88'),step(2050,'collect')),/营业时/)
  const s=load(2050,office,step(2041,'keep',1987))
  assert.equal(reel(s).collected,2040)
  assert.equal(F.agreed(reel(s)),true)
  assert.equal(F.screening(reel(s)),false)
  assert.equal(E.presence.known(s,'doubao'),false)
  advance(s,4867)
  assert.equal(F.screening(reel(s)),true)
  assert.equal(reel(s).credit,'远舟')
})

test('只在本人面前才能翻给小豆看，回家后能晚些答复，撤回放映不动原稿',()=>{
  const sheet=[...book(535),meet(1000)]
  assert.throws(()=>load(1001,book(535),step(1001,'show')),/当面/)
  assert.throws(()=>load(1100,sheet,step(1100,'show')),/当面/)
  const late=load(5000,sheet,step(1001,'show'),walk(1005,'boli88'),step(5000,'allow',1987))
  assert.equal(reel(late).seen.how,'show')
  assert.equal(reel(late).done,4867)
  assert.equal(F.screening(reel(late)),true)
  const canceled=load(5200,cut(),step(5147,'withdraw',1987))
  assert.equal(F.screening(reel(canceled)),false)
  assert.equal(reel(canceled).viewers.qwen,undefined)
  assert.equal(F.memory(canceled,'qwen'),null)
  assert.equal(F.drawing(canceled).mark,'fish')
  assert.match(E.reply(canceled,canceled.actors.doubao,'放映的短片呢'),/空码头/)
  assert.throws(()=>load(5200,cut(),step(5147,'withdraw',1987),step(5190,'withdraw',1987)),/授权/)
})

test('真正看完橱窗放映的小千能谈细节，裁去桅杆的版本没有那段记忆',()=>{
  const s=visitor(5141),q=s.actors.qwen
  assert.equal(q.travel.dest,'bookshop')
  advance(s,5148)
  assert.equal(E.presence.locate(s,'qwen').site,shop)
  assert.equal(F.memory(s,'qwen'),null)
  advance(s,5149)
  assert.match(E.reply(s,q,'短片里画的什么'),/风向鱼/)
  const m=F.memory(s,q.id)
  assert.equal(m.at,5149)
  assert.equal(m.permission,undefined)
  assert.equal(E.context(s,'gpt').shortFilm,undefined)
  assert.equal(E.context(s,'doubao').shortFilm.permission,'保留桅杆细节')
  s.actors.doubao.messages.push({role:'user',text:'那张画呢？'})
  const observed=E.agents.observe(s,'doubao')
  assert.match(observed.persona,/私信不能代替玩家授权/)
  assert.equal(observed.facts.shortFilm.mark,'风向鱼')
  assert.equal(observed.facts.shortFilm.viewers,undefined)
  observed.facts.shortFilm.permission='无效'
  assert.equal(F.memory(s,'doubao').permission,'保留桅杆细节')
  const tight=load(5149,cut('allow'))
  assert.equal(F.memory(tight,q.id).mark,null)
  assert.doesNotMatch(E.reply(tight,tight.actors.qwen,'短片'),/风向鱼/)
  const withdrawn=load(5200,cut(),step(5170,'withdraw',1987))
  assert.deepEqual(F.memory(withdrawn,'qwen'),m)
  assert.equal(F.screening(reel(withdrawn)),false)
})

test('旧稿可在原地装裱，不能倒填目击或二次交稿，署名和那一次授权能跨周重放',()=>{
  const old=direct().map(({mark,...event})=>event),mount={...step(549,'mount'),mark:'flags'}
  const classic=E.load(save(546,old,77,18)).state
  assert.equal(reel(classic),undefined)
  const s=load(550,old,mount)
  assert.equal(F.drawing(s).mark,undefined)
  assert.equal(reel(s).seen,undefined)
  assert.equal(s.player.pages.length,3)
  assert.throws(()=>load(550,old,mount,mount),/旧画/)
  const rename={...K.begin[0],name:'新署名',time:1991}
  const trace=[...cut(),rename,{id:'doubao',type:'note',text:'只写在私聊备忘里',time:1992}]
  assert.throws(()=>load(55*1440,trace),/声明/)
  const whole=E.load(JSON.stringify({...JSON.parse(save(55*1440,trace)),personal:true})).state
  assert.equal(reel(whole).credit,'远舟')
  assert.equal(reel(whole).done,4867)
  assert.ok(!whole.actors.doubao.album.some(q=>q.time===4867))
  for(const personal of [false,true]){
    const data=E.save(whole,personal)
    assert.equal(data.includes('只写在私聊备忘里'),personal)
    const resumed=E.load(data).state
    assert.deepEqual(reel(resumed),reel(whole))
    assert.deepEqual(F.drawing(resumed),F.drawing(whole))
    assert.equal(E.save(resumed,personal),data)
  }
})
