'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const B=require('../World/catalog')
const C=require('../World/postcards')
const F=require('../World/faces')
const T=require('../World/tailor')
const W=require('../World/identity')
const M=require('../World/motion')
const box=require('../tools/cast_samples.cjs').mailbox()
const current=file=>E.load(file).state
const status=(s,spot)=>E.daily.shifts.desk(s,spot)
const post=(s,id)=>E.daily.actor(s,s.actors[id])
function at(t){
  // Enter the actual site before the start of the appropriate shift.
  const raw=JSON.parse(t<3000?box.drawing:box.stamping)
  raw.wallTime+=(t-raw.now)*60000
  raw.now=t
  return current(JSON.stringify(raw))
}

test('旧档配画和盖戳用同一批，放下的卡还在桌上，整批送出后才能取信',()=>{
  const ids=['shen','gpt','wenxin']
  for(const [spot,worker,begin,span] of [['ink','wenxin',2290,6],['mail','yuanbao',3330,2]]){
    for(let dt=0;dt<5+3*span;dt++){
      const s=at(begin+dt)
      const k=dt-5,i=Math.floor(k/span)
      const stage=k<0?'sort':span===6?'paint':k%2?'stamp':'check'
      const before=E.save(s,true)
      const q=status(s,spot),role=post(s,worker)
      assert.equal(q.stage,stage)
      assert.equal(q.left,5+3*span-dt)
      assert.equal(q.author,ids[i])
      assert.equal(q.done,Math.max(0,i))
      assert.equal(q.count,3)
      assert.equal(role.task,stage==='paint'?'brush':stage==='stamp'?'stamp':'write')
      assert.equal(q.ready.length,spot==='mail'?1:0)
      assert.deepEqual(role.post,q)
      assert.deepEqual(status(current(before),spot),q)
      const facts=E.context(s,worker).mailDesk
      assert.equal(facts.writer,k<0?null:s.roster[ids[i]].name)
      assert.equal(facts.minutesLeft,q.left)
      const reply=E.reply(s,s.actors[worker],'这批有几张？')
      assert.ok(reply.includes('3 张')&&reply.includes(q.left+' 分钟'))
      if(k>=0)assert.ok(reply.includes(facts.writer))
      assert.equal(E.save(s,true),before)
    }
    const s=at(begin+5+span*3)
    const finished=status(s,spot)
    assert.equal(finished.stage,spot==='ink'?'bookplate':'ledger')
    assert.equal(finished.count,0)
    assert.equal(status(s,'mail').ready.length,spot==='ink'?1:4)
  }
})

test('取信格的封套与可签收数量一致，重开后清空，轮休者不会提前答复',()=>{
  for(const [file,n] of [[box.before,4],[box.after,0]]){
    const s=current(file)
    const q=status(s,'mail'),html=C.furniture(true,110,q)
    assert.equal(q.ready.length,n)
    assert.equal((html.match(/data-letter-slot/g)||[]).length,n)
    assert.match(html,new RegExp('data-ready="'+n+'"'))
    assert.equal(q.stage,'ledger')
    assert.equal(status(s,'ink').stage,'away')
    assert.equal(E.context(s,'wenxin').mailDesk,undefined)
    assert.match(E.reply(s,s.actors.wenxin,'谁的明信片在配画？'),/没在当班/)
    assert.equal(post(s,'yuanbao').task,'write')
    assert.equal(status(s,'nonsense'),null)
  }
})

test('配画、盖戳与签收的插图取同一格，印章、手腕、衣袖无重名剪裁或重复卡面',()=>{
  const covers=Object.keys(B.stars).map(id=>C.cover(id))
  assert.equal(covers.length,11)
  assert.equal(new Set(covers.map(c=>[c.file,c.x,c.y].join())).size,11)
  assert.ok(covers.every(c=>c!==C.cover('bookplate')&&c.alt&&c.title))
  assert.equal(C.cover('constructor'),C.cover('bookplate'))
  const sheets=new Set()
  for(const [file,id] of [[box.drawing,'wenxin'],[box.checking,'yuanbao'],[box.stamping,'yuanbao'],[box.before,'yuanbao']]){
    const s=current(file),a=post(s,id),actor=W.local(s.roster[id])
    for(const p of [actor,T.fit(actor,{coat:5,bottom:6,shoes:3},F)]){
      const html=M.draw(p,{...a,subminute:3940})
      const active=['stamp','paint'].includes(a.post.stage)
      assert.equal((html.match(/href="scene-letters\.png"/g)||[]).length,a.post.stage==='ledger'?0:1)
      assert.ok(!/undefined|NaN|Infinity|stroke="<|fill="</.test(html))
      assert.equal(html.includes('data-imprint'),a.post.stage==='stamp')
      assert.equal(html.includes('desk-wash'),a.post.stage==='paint')
      assert.equal(html.includes('wear-correspondence.png'),a.post.stage!=='ledger')
      for(const joint of ['shoulder','cuff','wrist'])assert.equal(html.includes('data-grip="'+joint+'"'),active)
      const refs=new Set()
      for(const [,key] of html.matchAll(/\sid="([^"]+)"/g)){
        assert.ok(!refs.has(key)&&!sheets.has(key),key)
        refs.add(key);sheets.add(key)
      }
      for(const [,key] of html.matchAll(/url\(#([^)]+)\)/g))assert.ok(refs.has(key),key)
    }
  }
})
