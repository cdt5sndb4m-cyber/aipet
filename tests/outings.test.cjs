'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
// Exercise the pure scheduler in a test, leaving the player's real clock alone.
const advance=require('../World/engine').advance
const E=require('../World/session')
const P=require('../World/outing-puzzle')
const M=require('../World/outing-motion')
const {file,read,initial,first,command,introduced}=require('../tools/outing_samples.cjs')
const O=E.outings,D=E.DAY
const pair=['gpt','yuanbao'],{since,early,at,end}=first
const privateCmd=(op,fields={},time=at)=>({type:'keepsake',id:'player',op,time,...fields})
const line=(pick=0,time=at)=>privateCmd('reply',{key:'clock',serial:1,pick},time)
const note=(pick=0,time=since)=>privateCmd('note',{key:'clock',chapter:0,pick},time)
function solution(key,level='easy'){
  let g=P.start(key,level,7)
  while(!g.done)g=P.swap(g,...P.hint(g))
  return {key,level,moves:g.moves}
}
test.beforeEach(t=>t.mock.method(E.real,'sync',()=>false))

test('见到双方才可约。两条路按各自的实际时间走，先到的人会等待',()=>{
  const before=E.load(file(at,[introduced])).state
  assert.equal(before.outings,undefined)
  assert.equal(E.load(E.save(before,true)).state.outings,undefined)
  const one=E.load(file()).state
  const old=E.save(one,true)
  for(const input of [command('prefer',{key:'clock'}),command('start'),command('pause'),
    command('prefer',{key:'__proto__'}),command('constructor'),command('prefer',{key:'moon',place:'home'})]){
    assert.throws(()=>E.command(one,input))
    assert.equal(E.save(one,true),old)
  }
  const walking=read(since)
  assert.equal(walking.outings.trip.at,at)
  for(const id of pair){
    const a=walking.actors[id]
    assert.equal(a.travel.task,'outing')
    assert.equal(a.next,since+E.minutes(walking,a.place,'plaza',a))
    assert.equal(E.freeAt(walking,a),end+1)
    assert.equal(a.scene,undefined)
  }
  const waiting=read(early)
  assert.equal(waiting.actors.yuanbao.mode,'outWait')
  assert.equal(waiting.actors.gpt.mode,'walk')
  assert.equal(O.live(waiting),false)
  assert.throws(()=>E.command(waiting,line()))
  assert.equal(M.current(waiting,waiting.actors.yuanbao),null)
  const s=read(at),trip=s.outings.trip
  assert.equal(O.live(s),true)
  for(const id of pair){
    const a=s.actors[id]
    assert.equal(a.place,'plaza')
    assert.deepEqual(M.current(s,a).encounter,O.scene(s,trip))
    assert.equal(a.next,end)
    assert.deepEqual(trip.outfits[pair.indexOf(id)].suit,E.dressing.current(s,id).suit)
    assert.match(E.availability(s,id,'plaza',end-1),/还在忙|赶不上|来不及/)
  }
  const done=read(end)
  assert.equal(done.outings.trip,null)
  assert.equal(done.outings.book.length,1)
  assert.equal(done.outings.book[0].key,'clock')
  for(const id of pair){
    assert.equal(done.actors[id].outing,undefined)
    assert.equal(done.actors[id].scene,undefined)
  }
  assert.throws(()=>E.command(done,line()))
})

test('同一场可提前留言、当面接话、远程接话或不打扰，公开版只带时间表',()=>{
  const bare=read(end+15)
  const release=E.save(bare)
  const chapter=O.story('clock').chapters[0]
  for(const pick of [0,1]){
    const records=[note(pick)]
    const s=read(at,records),trip=s.outings.trip
    const chosen=O.view(s,trip)
    assert.equal(chosen.answer.how,'note')
    assert.equal(chosen.ending,chapter.choices[pick])
    assert.deepEqual(s.actors.gpt.scene.lines,chapter.choices[pick].reply)
    assert.equal(s.player.keepsakes.notes.clock,undefined)
    assert.throws(()=>E.command(s,line(pick)))
    assert.equal(E.save(read(end+15,records)),release)
    const here=read(at+1,[line(pick,at+1)])
    assert.equal(O.view(here,here.outings.trip).answer.how,'here')
    const away=read(at+3,[{id:'player',type:'depart',site:E.city.venues.pier,time:at},line(pick,at+3)])
    assert.equal(O.view(away,away.outings.trip).answer.how,'phone')
    assert.equal(away.actors.gpt.scene.time,at+3)
    for(const id of pair)assert.equal(away.actors[id].next,end)
    const remembered=read(end+15,[line(pick)])
    const again=E.load(E.save(remembered,true)).state
    assert.deepEqual(again.player.keepsakes,remembered.player.keepsakes)
    assert.deepEqual(again.outings,remembered.outings)
    assert.deepEqual(O.view(again,O.record(again,1)).choice,chapter.choices[pick])
    assert.equal(E.save(remembered),release)
    assert.equal(E.load(E.save(remembered)).state.player.keepsakes,undefined)
    for(const id of pair){
      assert.deepEqual(remembered.actors[id].memory,bare.actors[id].memory)
      assert.deepEqual(remembered.actors[id].messages,bare.actors[id].messages)
    }
  }
  const erased=read(at,[note(),privateCmd('erase',{key:'clock',chapter:0},since+1)])
  assert.equal(O.view(erased,erased.outings.trip).ending,chapter.solo)
  assert.equal(O.view(bare,bare.outings.book[0]).ending,chapter.solo)
})

test('暂停不截断在途行程。切换、读档、迟到按钮不重复接话或插入伪造页',()=>{
  const s=read(early)
  E.command(s,command('pause'))
  assert.equal(s.outings.next,end)
  const resumed=E.load(E.save(s,true)).state
  advance(resumed,end+2*D)
  assert.equal(resumed.outings.active,false)
  assert.equal(resumed.outings.next,null)
  assert.equal(resumed.outings.book.length,1)
  E.command(resumed,command('start'))
  advance(resumed,15*D)
  assert.equal(resumed.outings.book.length,3)
  assert.equal(resumed.outings.active,false)
  assert.deepEqual(E.load(E.save(resumed,true)).state.outings,resumed.outings)
  const live=read(at)
  const saved=E.save(live,true)
  for(const c of [line(-1),line('1'),{...line(),key:'moon'},{...line(),serial:0},{...line(),pick:NaN},
    {...line(),id:'gpt'},{...line(),text:'自写回复'},note(),{...line(),time:1,op:'erase'},command('prefer',{key:'clock'})]){
    assert.throws(()=>E.command(live,c))
    assert.equal(E.save(live,true),saved)
  }
  assert.throws(()=>E.load(file(at,initial,{version:26})))
  assert.throws(()=>E.load(file(at,[...initial,line()],{personal:false})))
  assert.throws(()=>E.load(file(at,[...initial,{...line(),serial:2}])))
})

test('发牌和每一次交换都要验证。欢迎拼图无见面记录，其他合照要等行程结束',()=>{
  const s=read(at)
  const base=E.save(s),before=E.save(s,true)
  const cover=solution('moon'),pin=privateCmd('pin',{key:'moon'})
  for(const c of [pin,privateCmd('solve',solution('clock')),privateCmd('solve',{...cover,moves:cover.moves.slice(0,-1)}),
    privateCmd('solve',{...cover,level:'other'}),privateCmd('solve',{...cover,moves:'A'.repeat(260)})]){
    assert.throws(()=>E.command(s,c))
    assert.equal(E.save(s,true),before)
  }
  E.command(s,privateCmd('solve',cover))
  E.command(s,pin)
  assert.equal(O.wallpaper(s),'moon')
  assert.equal(O.count(s,'moon'),0)
  assert.equal(O.wallpaper(E.load(E.save(s,true)).state),'moon')
  assert.equal(E.save(s),base)
  E.command(s,privateCmd('unpin'))
  assert.equal(O.wallpaper(s),'')
  const done=read(end)
  for(const level of ['easy','challenge']){
    const cmd=privateCmd('solve',solution('clock',level))
    E.command(done,cmd)
    assert.throws(()=>E.command(done,cmd))
    assert.equal(E.load(E.save(done,true)).state.player.keepsakes.solved.clock[level],true)
  }
  E.command(done,privateCmd('pin',{key:'clock'}))
  assert.equal(O.wallpaper(done),'clock')
  E.command(done,{type:'moment',op:'wall',media:'life.gpt',rev:E.moments.current(done)})
  assert.equal(O.wallpaper(done),'')
  assert.equal(O.wallpaper(E.load(E.save(done,true)).state),'')
})

test('多日离线与分步推进一致。11 组都能完成三章，避开雨天、闭店、工作和重复见面',()=>{
  const make=seed=>{
    const base=JSON.parse(file(420,[],{seed}))
    base.commands=[base.commands[0],{type:'sisters',id:'player',time:0}]
    const s=E.load(JSON.stringify(base)).state
    for(const id of s.ids)s.player.contacts[id]={since:s.now}
    E.command(s,command('start'))
    return s
  }
  for(const seed of [1,17,77,550]){
    const s=make(seed),batch=make(seed)
    let spent=0
    while(s.outings.active&&s.now<30*D){
      const next=s.outings.next
      assert.ok(next>s.now&&++spent<4000)
      advance(s,next)
      if(!s.outings.trip)continue
      const r=s.outings.trip
      assert.equal(r.end-r.at,35)
      assert.ok(E.open(r.place,r.at)&&E.open(r.place,r.end-1))
      if(['plaza','pier','track'].includes(r.place))assert.notEqual(E.weather(s,r.at),'雨')
      for(const id of r.ids){
        const a=s.actors[id],p=s.roster[id]
        assert.ok(a.worked||r.end+1+E.minutes(s,r.place,p.work,a)<=a.day*D+p.start)
        assert.ok(r.end<a.day*D+p.sleep)
      }
      advance(s,r.at)
      assert.equal(O.live(s),true)
      for(const id of r.ids)assert.ok(M.current(s,s.actors[id]))
    }
    advance(batch,s.now)
    assert.deepEqual(batch.outings,s.outings)
    assert.equal(s.outings.book.length,33)
    for(const t of O.stories){
      const rs=O.chapters(s,t.key)
      assert.deepEqual(rs.map(r=>r.chapter),[0,1,2])
      assert.equal(new Set(rs.map(r=>E.day(r.at))).size,3)
    }
    for(let i=0;i<s.outings.book.length;i++){
      const r=s.outings.book[i]
      if(i)assert.ok(r.since>=s.outings.book[i-1].end+70)
      assert.ok(s.outings.book.filter(b=>E.day(b.at)===E.day(r.at)).length<=3)
    }
  }
})
