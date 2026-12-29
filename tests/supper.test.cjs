const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session'),G=E.groceries,S=G.supper,C=E.city
const z=C.zones[2]
const weather=t=>E.weather({seed:1},t)==='雨'
function dinner(){
  const s=E.create(1,0,0,0)
  E.daily.setup(s)
  return s
}
test('禾田两次相遇后邀请，空手赴约、请客、端两份、分坐交谈、各自回家',()=>{
  const s=dinner(),r=s.groceries.rows[2],p=r.homes[11],h=r.homes[16]
  const at=t=>{
    E.advance(s,t)
    assert.ok(G.valid(s.groceries,t))
    const cast=G.local(s,2,E.weather(s)==='雨')
    return [cast[11],cast[16]]
  }
  at(1439)
  assert.equal(S.friends(r,11,1439)[0].talks,1)
  assert.equal(p.hungry,1)
  assert.equal(r.visits.filter(v=>v.host>=0).length,0)
  const [a,b]=at(2459)
  assert.equal(a.site,z.market)
  assert.equal(b.site,a.site)
  assert.equal(a.partner,b.id)
  assert.equal(b.partner,a.id)
  assert.equal(a.task,'chat')
  assert.equal(S.paired(r,11).host,-1)
  at(2462)
  const v=S.paired(r,11)
  assert.ok(v.gift)
  assert.equal(v.host,16)
  assert.equal(p.pantry+p.carry,0)
  const [walk]=at(2486)
  assert.deepEqual(walk.trip,{from:a.home,to:b.home,since:2486,until:2498})
  assert.equal(walk.basket,false)
  at(2497)
  assert.equal(h.pantry,2)
  assert.equal(h.given,0)
  const [arrived,host]=at(2498)
  assert.equal(host.spot,'stove')
  assert.equal(arrived.room,b.room)
  assert.equal(arrived.site,b.home)
  assert.equal(arrived.from,'entry')
  assert.equal(arrived.visiting,true)
  assert.deepEqual([h.pantry,h.given,p.received,p.meals,p.hungry],[0,1,1,1,1])
  assert.equal(at(2507)[1].from,'stove')
  assert.equal(S.friends(r,11,s.now)[0].meals,0)
  const eat=at(2508)
  assert.deepEqual(eat.map(p=>p.spot),['seat1','seat0'])
  assert.ok(eat.every(p=>p.task==='dine'))
  assert.equal(S.friends(r,11,s.now)[0].meals,1)
  assert.ok(at(2514).every(p=>p.task==='chat'))
  assert.equal(at(2520)[0].trip.to,a.home)
  const [home]=at(2532)
  assert.equal(home.site,a.home)
  assert.equal(home.room,a.room)
  assert.equal(S.friends(r,11,s.now)[0].help,1)
  assert.equal(S.friends(r,11,s.now+80*1440)[0].score,0)
})
test('没有以往交情，缺菜也不能凭空生成邻里晚饭',()=>{
  const g=G.fresh(0,weather,1440)
  G.advance(g,2532,weather)
  const r=g.rows[2]
  assert.ok(!r.visits.some(v=>v.host>=0))
  assert.equal(r.homes[11].received,0)
  assert.equal(r.homes[11].hungry,2)
  assert.ok(G.valid(g,g.at))
})
test('凑菜时赴约者自己带菜，途中存取、按分钟和整段补算结果相同',()=>{
  const scan=G.fresh(0)
  G.advance(scan,3*1440-1)
  let n=0,v
  for(const r of scan.rows.slice(1)){
    n++
    v=r.visits.find(v=>v.host>=0&&!v.gift&&S.times(C.zones[n],v).fire-S.times(C.zones[n],v).leave>3)
    if(v)break
  }
  assert.ok(v)
  const {guest,host,leave,fire,back}=S.times(C.zones[n],v)
  const g=G.fresh(0)
  G.advance(g,leave-1)
  const r=g.rows[n],p=r.homes[guest],h=r.homes[host]
  const food=p.pantry,hands=p.carry,hMeals=h.meals,pMeals=p.meals,given=h.given
  assert.equal(hands,0)
  G.advance(g,leave)
  assert.equal(p.carry,1)
  assert.equal(p.pantry,food-1)
  const copy=structuredClone(g)
  G.advance(copy,back)
  for(let i=leave+1;i<=back;i++){
    G.advance(g,i)
    assert.ok(G.valid(g,i,false))
    assert.equal(p.carry,i<fire?1:0)
    assert.equal(p.meals,pMeals+Number(i>=fire))
    assert.equal(h.meals,hMeals+Number(i>=fire))
    assert.equal(h.given,given)
  }
  assert.deepEqual(copy,g)
  G.advance(g,3*1440-1)
  assert.deepEqual(g,scan)
})
test('逐分钟核对全区饭桌和门牌，雨天行程、同楼上下楼、收工时间与库存互相约束',()=>{
  const g=G.fresh(0)
  let tables=0,stairs=0
  for(let d=0;d<9;d++){
    const rain=d%2===1
    G.advance(g,(d+1)*1440-1,()=>rain)
    for(const [n,r] of g.rows.entries()){
      if(!r)continue
      const seen=new Set(),z=C.zones[n]
      for(const v of r.visits){
        for(const i of [v.a,v.b]){
          assert.ok(!seen.has(i));seen.add(i)
          const p=z.locals[i]
          assert.ok(v.at>=p.end+C.duration(C.route(p.site,z.market),rain)+3+d*1440)
          assert.ok(v.at+3<=p.end+34+d*1440)
        }
        if(v.host<0)continue
        const {host,guest,leave,fire,end,back}=S.times(z,v)
        const a=z.locals[guest],b=z.locals[host]
        assert.equal(fire-leave,C.duration(C.route(a.home,b.home),rain)||2)
        assert.equal(back-end,fire-leave)
        assert.ok(back<(d+1)*1440)
        if(a.home===b.home)stairs++
        if(tables++%47)continue
        for(let t=leave;t<=back;t++){
          const cast=G.people(n,t,rain,G.flags(r,t)),p=cast[guest],h=cast[host]
          if(t>=fire&&t<end){
            assert.equal(p.room,b.room)
            assert.notEqual(p.room,a.room)
            assert.equal(p.site,h.site)
            const age=t-fire
            assert.equal(p.spot,age<8?'kettle':'seat1')
            assert.equal(h.spot,age<9?'stove':'seat0')
            assert.notEqual(p.spot,h.spot)
            assert.equal(p.task,age===0||age===8?'approach':age<8?'pour':
              age===9?'wait':age>=15&&age<19?'chat':'dine')
            if(age===0)assert.equal(p.from,'entry')
            if(age===8)assert.equal(p.from,'kettle')
            if(age===9)assert.ok(h.shared&&h.from==='stove')
            if(age<9)assert.equal(h.prep.kind,rain?'soup':'wok')
            if(age>=10){
              assert.equal(p.dish,rain?'时蔬汤':'清炒时蔬')
              assert.equal(p.dish,h.dish)
              assert.equal(p.portions,h.portions)
              assert.equal(p.partner,h.id)
              assert.equal(h.partner,p.id)
            }
          }else if(t<back)assert.ok(p.trip)
          else assert.equal(p.room,a.room)
        }
      }
    }
  }
  assert.ok(tables>100)
  assert.ok(stairs>0)
})
test('旧档以保存时刻为界，个人档在赴约、灶台和同桌途中换机不重复结算',()=>{
  const s=dinner()
  E.advance(s,2487)
  s.timeline={fresh:true,count:0,start:0,epochDay:20654}
  for(const until of [2487,2498,2509]){
    delete s.timeline
    E.advance(s,until)
    s.timeline={fresh:true,count:0,start:0,epochDay:20654}
    const raw=E.save(s)
    assert.deepEqual(E.load(raw).state.groceries,s.groceries)
  }
  const old={...JSON.parse(E.save(s)),version:9}
  delete old.socialAt
  const upgrade=E.load(JSON.stringify(old)).state
  const baseline=G.fresh(0,weather,s.now+1,2880)
  assert.equal(upgrade.groceries.transit.routesAt,2880)
  G.advance(baseline,s.now,weather)
  assert.deepEqual(upgrade.groceries,baseline)
  assert.deepEqual(E.load(E.save(upgrade)).state.groceries,baseline)
  assert.throws(()=>E.load(JSON.stringify({...old,version:10,socialAt:s.now+2})),/启用时间/)
})
