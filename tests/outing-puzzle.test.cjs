'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const P=require('../World/outing-puzzle')
const keys=['moon','thread','tide','shell','pace','ink','soup','cloud','bell','crust','clock']
const levels=['easy','challenge']
function finish(g){
  while(!g.done){
    const [i,j]=P.hint(g),next=P.swap(g,i,j)
    assert.ok(next.correct>g.correct)
    g=next
  }
  return g
}

test('每个结伴故事对应不同的 3:2 横幅原图',()=>{
  assert.deepEqual(require('../World/outing-stories').map(t=>t.key),keys)
  const photos=[]
  for(const key of keys){
    const art=fs.readFileSync(require.resolve('../World/portraits/scene-outing-'+key+'.png'))
    assert.equal(art.toString('ascii',1,4),'PNG',key)
    assert.equal(art.readUInt32BE(16)*2,art.readUInt32BE(20)*3,key)
    assert.ok(!photos.some(p=>p.equals(art)),key)
    photos.push(art)
  }
})

test('11 张结伴合照两档各 64 局，开局无归位、可完成，打散不会复用本局位置',()=>{
  assert.deepEqual(P.keys,keys)
  assert.equal(P.dealCount,64)
  for(const key of keys)for(const level of levels){
    const n=level==='easy'?6:24
    let g=P.start(key,level)
    const arrangements=new Set()
    for(let i=0;i<64;i++){
      assert.equal(g.deal,i)
      assert.equal(g.steps,0)
      assert.equal(g.done,false)
      assert.equal(g.correct,0)
      assert.equal(g.cols/g.rows,1.5)
      assert.equal(g.cols*g.rows,n)
      assert.deepEqual(g.tiles.slice().sort((a,b)=>a-b),Array.from({length:n},(_,j)=>j))
      assert.deepEqual(P.replay(key,level,g.moves),g)
      assert.equal(P.verify(key,level,g.moves),false)
      const won=finish(g)
      assert.ok(won.steps>=n/2&&won.steps<n)
      assert.equal(P.verify(key,level,won.moves),true)
      assert.deepEqual(P.replay(key,level,won.moves),won)
      assert.equal(P.hint(won),null)
      assert.equal(P.swap(won,0,1),null)
      assert.equal(P.undo(won),null)
      arrangements.add(g.tiles.join())
      const next=P.shuffle(g)
      assert.notEqual(next.tiles[0],g.tiles[0])
      g=next
    }
    assert.equal(arrangements.size,64)
    assert.equal(g.deal,0)
  }
})

test('首版完成记录仍能离线重放，不因洗牌规则改动丢失已解锁的壁纸',()=>{
  for(const [key,level,moves,steps] of [['moon','easy','AABPd',3],['pace','easy','EdDCFEB',5],
    ['clock','challenge','a_AVAMBGBDBUBJBXBHBFBNBWBCBEBSBIBTBKBRBPLQLO',21]]){
    assert.equal(P.verify(key,level,moves),true)
    assert.equal(P.replay(key,level,moves).steps,steps)
  }
})

test('一对位置只记一种顺序。已归位的碎片固定，可以撤回上一步，提示优先照顾选中的照片',()=>{
  for(const level of levels){
    const g=P.start('pace',level,23)
    assert.equal(P.undo(g),null)
    const frozen=JSON.stringify(g)
    for(let i=0;i<g.tiles.length;i++){
      const h=P.hint(g,i)
      assert.deepEqual(h,[i,g.tiles[i]])
      const a=P.swap(g,...h),b=P.swap(g,...h.reverse())
      assert.deepEqual(a,b)
      assert.equal(a.steps,1)
      assert.equal(a.moves.length,level==='easy'?3:4)
      assert.equal(a.tiles[g.tiles[i]],g.tiles[i])
      assert.equal(P.swap(a,g.tiles[i],(i+1)%g.tiles.length),null)
      assert.deepEqual(P.undo(a),g)
      assert.equal(P.verify(g.key,level,a.moves),false)
      assert.equal(JSON.stringify(g),frozen)
    }
    for(const bad of [null,undefined,{},'1',true,-1,0.1,g.tiles.length,Infinity,NaN]){
      assert.equal(P.swap(g,bad,0),null)
      assert.equal(P.swap(g,0,bad),null)
    }
    assert.equal(P.swap(g,1,1),null)
  }
})

test('拒绝跨故事、跨难度、无效编号、坏字符、过早结束以及成功后的附加操作',()=>{
  const invalid=[undefined,null,[],{},true,42,'','__proto__','constructor','toString','💫']
  for(const level of levels){
    const key='tide',g=P.start(key,level,5),won=finish(g)
    const step=level==='easy'?1:2
    for(const other of [...keys.filter(k=>k!==key),...invalid]){
      assert.equal(P.verify(other,level,won.moves),false)
    }
    for(const other of [...levels.filter(l=>l!==level),...invalid])assert.equal(P.verify(key,other,won.moves),false)
    for(const deal of [-1,64,'1',0.5,NaN,{},false,null])assert.equal(P.start(key,level,deal),null)
    for(const value of [...invalid,g.moves,'A'.repeat(1000000),won.moves+'\n',won.moves.slice(0,-1),
      won.moves.slice(0,-step),won.moves+won.moves.slice(2,2+step),won.moves[0]+'!'+won.moves.slice(2),
      g.moves+'A'.repeat(step),g.moves+'?'.repeat(step),g.moves+'_'.repeat(step),g.moves+(step===1?'G':'BA')]){
      assert.equal(P.verify(key,level,value),false)
    }
    const first=P.swap(g,...P.hint(g))
    assert.equal(P.replay(key,level,first.moves+first.moves.slice(2)),null)
    assert.equal(P.replay(key,level,won.moves+first.moves.slice(2)),null)
  }
})

test('反复试错到长度上限附近仍能拼完。撤回恢复自由交换，整段重放有严格上限',()=>{
  for(const level of levels){
    // 这两局在最后一次误换后恰好还剩一个大环，必须走满 128 步才能完成。
    let g=P.start('thread',level,level==='easy'?0:3)
    const a=0,b=g.tiles.findIndex((p,i)=>i!==a&&p!==a&&i!==g.tiles[a])
    const stride=level==='easy'?1:2
    const first=P.swap(g,a,b)
    while(!g.guided){
      g=P.swap(g,a,b)
      assert.equal(g.correct,0)
      assert.ok(g.steps<P.limit)
    }
    assert.equal(P.swap(g,a,b),null)
    const old=P.undo(g)
    assert.equal(old.guided,false)
    assert.deepEqual(P.swap(old,a,b),g)
    assert.equal(P.replay(g.key,level,g.moves+first.moves.slice(2)),null)
    const won=finish(g)
    assert.equal(won.steps,128)
    assert.equal(won.moves.length,2+P.limit*stride)
    assert.equal(P.verify(g.key,level,won.moves),true)
    assert.equal(P.verify(g.key,level,won.moves+first.moves.slice(2)),false)
  }
})

test('同一组指令在浏览器脚本与 Node 重放结果一致，不依赖系统时间或设备存储',()=>{
  const context={}
  vm.runInNewContext(fs.readFileSync(require.resolve('../World/outing-puzzle'),'utf8'),context)
  const browser=context.BayOutingPuzzle
  for(const key of keys)for(const level of levels){
    const g=P.start(key,level,39),won=finish(g)
    assert.equal(JSON.stringify(browser.start(key,level,39)),JSON.stringify(g))
    assert.equal(browser.verify(key,level,won.moves),true)
    assert.equal(browser.verify(key,level,g.moves),false)
  }
})
