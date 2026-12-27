const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const C=E.city
const resident=(home='boli88_2105',name='小禾')=>({
  type:'moveIn',name,model:'kimi',tint:105,template:'doubao',job:'gpt',home,bio:'爱拍港口的风景'
})
const act=(s,type,site)=>E.command(s,{type,site})

test('九条街互通，路程按街口计算，门牌按房间区分',()=>{
  const old=C.tile(0)
  assert.equal(old.streets.length,9)
  assert.equal(old.streets.reduce((n,r)=>n+r.spots.length,0),40)
  assert.equal(C.doors.boli88_2101.resident,'gpt')
  assert.equal(C.doors.boli88_2102.title,'我家')
  for(const b of Object.values(C.sites))for(const r of b.rooms)assert.equal(C.doors[r.key],r)
  for(const a of Object.keys(old.sites))for(const b of Object.keys(old.sites)){
    const r=C.route(a,b)
    assert.equal(r.distance,C.route(b,a).distance)
    for(let i=1;i<r.points.length;i++){
      const p=r.points[i],prev=r.points[i-1]
      assert.ok(p.x===prev.x||p.y===prev.y)
      assert.ok(p.street && p.d>prev.d)
      if(p.x===prev.x && i>1 && i<r.points.length-1)assert.equal((p.x-C.left)%C.span,0)
    }
    assert.equal(C.point(r,1).x,C.sites[b].x)
    assert.equal(C.point(r,1).y,C.sites[b].y)
  }
  const near=C.route('boli88','boli66'),far=C.route('yunshang3','boli66')
  assert.ok(C.duration(near,false)<C.duration(far,false))
  assert.ok(C.duration(far,true)>C.duration(far,false))
})

test('新居民独立入住、通勤、领薪、完成作品和私聊，导入预览不污染当前世界',()=>{
  const s=E.create(),other=E.create()
  const id=E.command(s,resident())
  assert.equal(s.ids.length,10)
  assert.equal(C.occupied(s,'boli88_2105'),id)
  assert.equal(C.occupied(other,'boli88_2105'),undefined)
  assert.equal(C.occupied(s,'boli88_2101'),'gpt')
  assert.throws(()=>E.command(s,resident('boli88_2105','小冬')))
  assert.throws(()=>E.command(s,resident('heishi4_105','小禾')))
  assert.throws(()=>E.command(s,resident('heishi4_105','<img>')))
  assert.throws(()=>E.command(s,{...resident('heishi4_105','冬'),model:'__proto__'}))
  E.command(s,{id,type:'introduce'})
  E.command(s,{id,type:'note',text:'私人备忘测试'})
  assert.doesNotMatch(E.save(s),/私人备忘测试/)
  assert.match(E.reply(s,s.actors[id],'你家在哪'),/2105/)
  const copy=E.load(E.save(s,true)).state
  for(const game of [s,copy]){
    E.advance(game,7*1440)
    const a=game.actors[id]
    assert.ok(a.earned>0 && a.album.length)
    assert.equal(a.note,'私人备忘测试')
    assert.equal(game.roster[id].template,'doubao')
  }
  assert.deepEqual(s,copy)
  assert.equal(other.ids.length,9)
})

test('同一库存由玩家和居民消费，店员换班，委托可在途中换设备，不能重复领钱',()=>{
  const normal=E.create(), helped=E.create()
  for(const s of [normal,helped]){
    act(s,'go','zhonglou1')
    E.command(s,{type:'introduce',id:'kimi'})
    E.command(s,{type:'invite',id:'kimi',minute:1410,place:'store'})
  }
  assert.throws(()=>act(helped,'purchase','boli66'))
  assert.throws(()=>act(helped,'go','__proto__'))
  act(helped,'go','boli66')
  assert.throws(()=>act(helped,'purchase','boli66'))
  act(helped,'acceptJob','boli66')
  assert.throws(()=>act(helped,'deliver','boli66'))
  act(helped,'go','xingang70')
  act(helped,'collect','xingang70')
  const s=E.load(E.save(helped)).state
  act(s,'go','boli66')
  act(s,'deliver','boli66')
  assert.throws(()=>act(s,'deliver','boli66'))
  assert.equal(s.player.cash,65)
  assert.equal(s.stores.store.stock,3)
  act(s,'purchase','boli66')
  assert.equal(s.player.cash,61)
  assert.equal(s.player.items[0].clerk,'阿诚')
  assert.equal(s.stores.store.stock,2)
  for (const g of [normal,s]){
    act(g,'go','boli66')
    E.advance(g,1410)
    E.command(g,{type:'attend',id:'kimi'})
    assert.equal(g.stores.store.received-g.stores.store.sold,g.stores.store.stock)
  }
  assert.equal(normal.actors.kimi.follow.kind,'gave')
  assert.equal(s.actors.kimi.follow.kind,'shared')
  assert.equal(C.onDuty('boli66',1439).name,'阿诚')
  assert.equal(C.onDuty('boli66',1440).name,'阿远')
  assert.equal(C.onDuty('boli92',1320),undefined)
  assert.deepEqual(E.load(E.save(s)).state,s)
})

test('街坊有可达的住处，非营业时间不能买，营业时间必须有店员在场',()=>{
  assert.equal(C.staff.length,20)
  for(const n of C.staff){
    assert.ok(C.doors[n.homeRoom.key])
    assert.equal(C.status(n,n.start,false).mode,'work')
    assert.equal(C.status(n,n.start+1440-1,false).mode,'walk')
    assert.notEqual(C.status(n,n.end,false).mode,'work')
  }
  const s=E.create()
  act(s,'go','chaoxi3')
  assert.throws(()=>act(s,'purchase','chaoxi3'),/下班/)
  E.advance(s,1440+421)
  act(s,'purchase','chaoxi3')
  assert.equal(E.counter(s,'chaoxi3').stock,5)
  assert.equal(s.player.items[0].item,'鱼丸汤')
})

test('v2 回放至原时刻，旧角色、约定和交易均保留，之后启用街区规则',()=>{
  const raw=JSON.stringify({format:'aipet-bay',version:2,seed:77,weekStart:0,now:1402,personal:false,wallTime:0,
    commands:[{id:'kimi',type:'invite',time:1300,place:'store',minute:1410}]})
  const s=E.load(raw).state
  assert.equal(s.actors.kimi.travel.task,'appointment')
  assert.equal(s.actors.kimi.travel.since,1398)
  assert.equal(s.cityAt,1403)
  act(s,'go','boli66')
  E.advance(s,1410)
  E.command(s,{type:'attend',id:'kimi'})
  E.command(s,resident())
  assert.deepEqual(s,E.load(E.save(s,true)).state)
})
