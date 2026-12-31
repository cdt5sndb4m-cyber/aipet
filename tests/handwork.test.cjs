'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session'),B=require('../World/catalog')
const art=require('../World/hands-art')
const {visit}=require('../tools/whisper_samples.cjs')
const H=E.handwork,cast=Object.keys(B.stars).filter(id=>id!=='shen')
function solve(card,draw=false){
  const moves=[]
  let b=H.board(card,moves)
  while(!b.done){
    assert.ok(moves.length<24&&b.legal.includes(b.next),JSON.stringify({card,moves}))
    if(draw){
      const {art:svg,hits}=art(card,b,moves)
      assert.doesNotMatch(svg+hits,/undefined|NaN|Infinity|href=|<script/i)
      if(hits)assert.ok(hits.includes('data-hand-step="'+b.next+'"'))
    }
    moves.push(b.next)
    b=H.board(card,moves)
  }
  assert.deepEqual(b.legal,[])
  assert.ok(b.answer&&b.result&&b.item)
  return {moves,b}
}
function action(s,id){
  const card=H.today(s,id)
  return {id,woke:card.woke,type:'handwork',time:s.now,moves:solve(card).moves}
}
const read22=(v,time,cmds,opts={})=>v.read(time,cmds,{version:22,...opts})

test('十份小样有独立画面。三款和全部布局都能沿合法提示完成，成品不再响应操作',()=>{
  assert.equal(cast.length,10)
  const invitations=new Set(),titles=new Set()
  for(const id of cast){
    const items=new Set()
    for(let v=0;v<3;v++)for(let k=0;k<120;k++){
      const card={id,k,v}
      const {moves,b}=solve(card,k===0)
      items.add(b.item)
      if(!k){
        invitations.add(b.invite)
        titles.add(b.title)
        const scene=art(card,b,moves)
        assert.equal(scene.hits,'')
        assert.doesNotMatch(scene.art,/undefined|NaN|Infinity|<script/i)
      }
      if(id==='gpt')assert.equal(b.subtotal,b.target)
      if(id==='yuanbao')assert.equal(new Set(moves).size,3)
      if(id==='wenxin')assert.ok(b.dark===b.need&&b.dark+b.clear===4)
      if(id==='gemini')assert.ok(b.x===b.tx&&b.y===b.ty)
      if(id==='claude'){
        assert.equal(new Set(b.path).size,6)
        assert.equal(b.path.at(-1),b.goal)
        for(const [j,p] of moves.entries()){
          const prev=b.path[j]
          assert.equal(Math.abs((prev>>1)-(p>>1))+Math.abs(p%2-prev%2),1)
        }
      }
      if(id==='qwen')assert.deepEqual(b.order,[0,1,2,3])
      if(id==='grok')assert.equal(b.bits,7)
      if(id==='kimi')assert.equal(b.cut,b.target)
      if(id==='glm')for(let i=0;i<4;i++){
        const top=(i>>1)*8+(i%2)*2
        for(const seq of [b.cells.slice(4*i,4*i+4),b.cells.filter((_,j)=>j%4===i),
          [0,1,4,5].map(j=>b.cells[j+top])])assert.equal(seq.sort().join(''),'1234')
      }
      if(id==='doubao')assert.equal(moves.length,3)
    }
    assert.equal(items.size,3)
  }
  assert.equal(titles.size,10)
  assert.equal(invitations.size,10)
})

test('小谷能核两组不同的票，墨羽记得先调水还是先蘸墨。小克不会让玩家走进死路',()=>{
  const ledger=visit('gpt'),note=H.today(ledger.read(),'gpt')
  const pairs=new Set(),amounts=new Set(),followups=new Set()
  for(let i=0;i<4;i++){
    const only=H.board(note,[i])
    assert.equal(only.legal.length,1)
    const moves=[i,only.next],done=H.board(note,moves)
    assert.ok(done.done&&moves[0]!==moves[1])
    amounts.add(done.subtotal)
    const cmd={...action(ledger.read(),'gpt'),moves}
    const state=read22(ledger,ledger.at,[cmd])
    if(moves[0]<moves[1])followups.add(H.invite(state,'gpt'))
    pairs.add(moves.slice().sort().join(''))
  }
  assert.equal(pairs.size,2)
  assert.equal(followups.size,2)
  assert.equal(amounts.size,1)
  const painter=visit('wenxin'),ink=action(painter.read(),'wenxin')
  const dry=read22(painter,painter.at,[ink]),wet=read22(painter,painter.at,[{...ink,moves:ink.moves.slice().reverse()}])
  assert.match(E.context(dry,'wenxin').handwork.result,/墨先落纸/)
  assert.match(E.context(wet,'wenxin').handwork.result,/水先落纸/)
  assert.notEqual(H.invite(dry,'wenxin'),H.invite(wet,'wenxin'))
  assert.notEqual(E.context(dry,'wenxin').handwork.reply,E.context(wet,'wenxin').handwork.reply)
  for(let v=0;v<3;v++){
    const book={id:'claude',k:0,v},first=H.board(book,[])
    assert.ok(!first.legal.includes(first.first)&&!first.legal.includes(first.goal))
    function finish(moves){
      const b=H.board(book,moves)
      if(b.done)return assert.equal(b.path.at(-1),b.goal)
      assert.ok(b.legal.length)
      for(const n of b.legal)finish([...moves,n])
    }
    finish([])
  }
})

test('真实相识后才能交小样。每人只记自己的作品，任务、金币、约会、公共事件都不变',()=>{
  for(const id of cast){
    const v=visit(id),first=v.read(),cmd=action(first,id),done=read22(v,v.at,[cmd])
    const m=E.context(done,id).handwork
    assert.equal(m.times,1)
    assert.ok(E.reply(done,done.actors[id],'还记得上次一起做的？').includes(m.item))
    assert.equal(done.actors[id].messages.at(-1).text,m.reply)
    assert.deepEqual(first.player,done.player)
    assert.deepEqual(first.events,done.events)
    const {messages,handwork,...after}=done.actors[id]
    const {messages:beforeMessages,...before}=first.actors[id]
    assert.deepEqual(after,before)
    assert.equal(messages.length,beforeMessages.length+1)
    assert.equal(H.today(done,id).at,v.at)
    assert.equal(E.context(first,id).handwork,undefined)
    assert.equal(E.context(done,'shen').handwork,undefined)
    assert.equal(JSON.parse(E.save(done,true)).version,22)
    assert.deepEqual(E.load(E.save(done,true)).state.actors[id].handwork,handwork)
    const shared=E.save(done,false)
    assert.equal(JSON.parse(shared).version,17)
    assert.doesNotMatch(shared,/handwork|搭把手/)
    assert.equal(E.load(shared).state.actors[id].handwork,undefined)
  }
})

test('换日按居民起床，不在午夜打断夜班。每次只主动邀约一次，三款集齐后继续换题',()=>{
  const id='kimi',v=visit(id),first=v.read(1443),c=action(first,id)
  assert.equal(c.woke,v.read().actors[id].woke)
  const choose=flavor=>({...c,moves:c.moves.slice(0,-1).concat(flavor)})
  const a=read22(v,1443,[choose(2)]),b=read22(v,1443,[choose(3)])
  assert.match(E.context(a,id).handwork.result,/椰蓉/)
  assert.match(E.context(b,id).handwork.result,/桂花/)
  assert.notEqual(H.invite(a,id),H.invite(b,id))
  const tomorrow=a.actors[id].woke+1440
  const before=read22(v,tomorrow-1,[c]),later=read22(v,tomorrow,[c])
  assert.equal(before.actors[id].handwork.invited,undefined)
  assert.equal(later.actors[id].handwork.invited,tomorrow)
  const follow=H.invite(later,id)
  assert.match(follow,/椰蓉/)
  const muchLater=read22(v,tomorrow+2880,[c])
  assert.equal(muchLater.actors[id].messages.filter(x=>x.text===follow).length,1)
  const commands=[c],order=[H.today(first,id).v]
  for(let n=0;n<3;n++){
    const s=read22(v,tomorrow+1440*n,commands)
    order.push(H.today(s,id).v)
    commands.push(action(s,id))
  }
  const s=read22(v,tomorrow+2880,commands)
  assert.equal(new Set(order).size,3)
  assert.equal(order[0],order[3])
  assert.equal(Object.keys(s.actors[id].handwork.cards).length,3)
  assert.equal(E.context(s,id).handwork.times,4)
  assert.throws(()=>read22(v,tomorrow,[c,{...c,time:tomorrow}]),/换了/)
})

test('拒绝未完成、篡改、过期、睡眠、重复与降级导入。组合命令不会挤掉在线回复',()=>{
  const id='gpt',v=visit(id),s=v.read(),c=action(s,id)
  for(const moves of [null,false,{},'',[-1],[0.1],['2'],[false],[null],[],[c.moves[0]],[0,0],Array(25).fill(0),c.moves.concat(0)])
    assert.throws(()=>H.apply(s,s.actors[id],{...c,moves}))
  assert.equal(s.actors[id].handwork,undefined)
  assert.throws(()=>read22(v,v.at,[c,c]),/换了/)
  assert.throws(()=>read22(v,v.at,[{...c,woke:String(c.woke)}]),/换了/)
  assert.throws(()=>read22(v,1439,[{...c,time:1439}]),/睡了/)
  assert.throws(()=>read22(v,v.at,[c],{personal:false}),/声明不符/)
  assert.throws(()=>read22(v,v.at,[c],{version:21}),/声明不符/)
  assert.throws(()=>read22(v,v.at,[],{commands:[...v.steps.slice(0,-1),c]}),/还不认识/)
  assert.equal(H.today(v.read(),'qwen'),undefined)
  assert.equal(H.today(visit('shen').read(),'shen'),undefined)
  assert.equal(H.today(visit('tangli').read(),'tangli'),undefined)
  assert.equal(H.today(s,'__proto__'),undefined)
  s.roster[id]={...s.roster[id],custom:true}
  assert.equal(H.today(s,id),undefined)
  const chat=(id,text)=>({type:'chat',id,time:v.at,online:true,text})
  const both=[{type:'introduce',id:'yuanbao',time:v.at},v.pick(0),chat(id,'等回复'),c,chat('yuanbao','我来啦')]
  const pending=read22(v,v.at,both)
  const packet=E.agents.observe(pending,id)
  assert.ok(packet.facts.handwork.item)
  assert.match(packet.persona,/handwork/)
  assert.ok(packet.facts.whisper.pick)
  assert.doesNotMatch(JSON.stringify(E.agents.observe(pending,'yuanbao')),/handwork|账页/)
  const plain=E.save(pending,false)
  assert.doesNotMatch(plain,/whisper|handwork|等回复|我来啦/)
  assert.equal(JSON.parse(E.save(pending,true)).version,22)
})
