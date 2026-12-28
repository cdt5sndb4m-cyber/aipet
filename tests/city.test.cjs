const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const C=E.city,D=require('../World/district'),X=require('../World/supply')

test('八区所有楼栋均能往返老城，街景投影与全城寻路的门牌一致',()=>{
  assert.equal(C.zones.length,64)
  assert.equal(new Set(C.streets.map(r=>r.name)).size,576)
  assert.equal(Object.keys(C.sites).length,2309)
  assert.equal(Object.keys(C.doors).length,4614)
  assert.equal(D.stops.length,1731)
  for(const [i] of C.wards.entries())assert.equal(C.zones.filter(z=>z.ward===i).length,8)
  const seen=new Set()
  for(const z of C.zones){
    const tile=C.tile(z.n)
    assert.equal(tile.streets.length,9)
    for(const id of Object.keys(tile.sites)){
      assert.ok(!seen.has(id))
      seen.add(id)
      const b=C.sites[id],local=tile.sites[id]
      assert.equal(C.area({x:b.x,y:b.y}),z.n)
      assert.equal(local.x+z.x,b.x)
      assert.equal(local.y+z.y,b.y)
      assert.equal(D.valid(id),['shop','facility'].includes(b.kind))
      const route=C.route('boli88',id)
      assert.equal(route.meters,C.route(id,'boli88').meters)
      for(const [i,p] of route.nodes.entries()){
        if(!i)continue
        const prev=route.nodes[i-1]
        assert.ok(p.street&&p.d>prev.d&&(p.x===prev.x||p.y===prev.y))
      }
    }
  }
  assert.equal(seen.size,2309)
})

test('跨城途中存档不会瞬移，多个联机门牌按同一个路网计时',()=>{
  const s=E.create(),site=C.zones[63].market
  const path=C.route('boli88',site)
  assert.equal(path.meters,9150)
  assert.equal(C.duration(path,false),164)
  assert.equal(C.duration(path,true),328)
  E.command(s,{type:'depart',site})
  const {since,until}=s.player.trip
  E.advance(s,since+Math.floor((until-since)/2))
  assert.ok(![0,63].includes(C.area(E.presence.locate(s).point)))
  const copy=E.load(E.save(s)).state
  assert.deepEqual(copy.player.trip,s.player.trip)
  E.advance(copy,until)
  assert.equal(copy.player.site,site)
  for(const z of C.zones.slice(1)){
    const trip=D.trip(D.start,z.market,1000)
    const m={site:null,trip}
    assert.ok(D.check(m))
    assert.equal(C.area(D.point(m,trip.until)),z.n)
    assert.equal(trip.until-1000,C.duration(C.route(D.start,z.market),false)*60000)
  }
})

test('新街坊的住宅、工位、通勤、收工买菜分别有固定门牌和时间',()=>{
  const people=C.zones.flatMap(z=>z.locals)
  assert.equal(new Set(people.map(p=>p.name)).size,1701)
  assert.equal(new Set(people.map(p=>p.room)).size,1701)
  assert.ok(C.locals(2,1270).some(p=>p.mode==='work'))
  for(const z of C.zones.slice(1)){
    assert.equal(z.locals.length,27)
    const p=z.locals[0],at=t=>C.locals(z.n,t)[0]
    assert.equal(at(1).site,p.home)
    assert.equal(at(p.start-1).trip.to,p.site)
    assert.equal(at(p.start).site,p.site)
    assert.equal(at(p.end+26).site,z.market)
    assert.equal(at(p.end+60).site,p.home)
    assert.equal(C.doors[p.room].title,p.name+'家')
    assert.ok(!C.vacancies.includes(p.room))
  }
})

test('自建角色能从南汀跨区上班，读档保留住址和收入',()=>{
  const s=E.create(),home=C.vacancies.at(-1)
  const id=E.command(s,{type:'moveIn',name:'语澄',model:'kimi',tint:105,template:'doubao',job:'gpt',home,bio:'爱拍港口的风景'})
  E.advance(s,1440+s.roster[id].wake)
  const a=s.actors[id]
  assert.equal(a.travel.task,'work')
  assert.ok(a.next-s.now>100)
  assert.equal(a.next-s.now,C.duration(C.trip(s,a,a.place,a.travel.dest),E.weather(s)==='雨'))
  E.advance(s,s.now+1440*8)
  assert.ok(a.earned>0)
  const copy=E.load(E.save(s)).state
  assert.equal(C.occupied(copy,home),id)
  assert.equal(copy.actors[id].earned,a.earned)
})

test('跨区原料从禾田和银沙取货，轮换时不重算旧库存，不改在途订单',()=>{
  const x=X.fresh(0),bank={fund:5000},events=[]
  const options={level:()=>0,receive:id=>events.push(id),shop:()=>null}
  const advance=t=>{while(X.next(x)<=t)X.tick(x,bank,X.next(x),options)}
  advance(6*1440+244)
  const old=x.origin.slice()
  for(const site of X.food)X.cook(x,site,0,10)
  advance(6*1440+260)
  assert.deepEqual(x.reserve,old)
  assert.equal(x.truck.to,C.zones[2].source)
  assert.equal(x.truck.stops[0],C.zones[1].source)
  assert.ok(x.truck.until-x.truck.since>12)
  const before=events.length
  advance(x.truck.until+2)
  assert.equal(events.length,before)
  assert.equal(x.truck.loaded[0],true)
  assert.equal(x.truck.to,C.zones[1].source)
  assert.ok(X.valid(x,X.next(x)-1))
  advance(7*1440)
  assert.ok(events.length>before)
  assert.ok(X.valid(x,7*1440))
  assert.equal(bank.fund+x.cash.reduce((a,b)=>a+b),5000)
  x.reserve[1]++
  assert.ok(!X.valid(x,7*1440))
})

test('各街区均能实际到场取景，跨区作品可以读档、投稿和结算稿费',()=>{
  const sites=Object.keys(E.sketches.views),s=E.create()
  assert.equal(sites.length,72)
  assert.equal(new Set(sites.map(id=>C.sites[id].zone)).size,64)
  for(const z of [1,2,63]){
    const site=C.zones[z].source
    assert.throws(()=>E.command(s,{type:'sketch',site}))
    E.command(s,{type:'depart',site})
    E.advance(s,s.player.trip.until)
    E.command(s,{type:'sketch',site})
    E.advance(s,s.player.busy.until)
    assert.ok(s.player.pages.at(-1).title.includes(C.zones[z].name))
  }
  E.command(s,{type:'depart',site:'chaoxi11'})
  E.advance(s,s.player.trip.until)
  E.advance(s,(E.day(s.now)+1)*1440+720)
  E.command(s,{type:'publish'})
  assert.equal(s.player.cash,68)
  assert.deepEqual(E.load(E.save(s)).state.player,s.player)
})

test('所有门牌的院内便道都接上实际街面，步行至两类车站全程连续',()=>{
  const setbacks=new Set(),widths=new Set(),styles=new Set()
  for(const z of C.zones){
    const art=C.geography.segments(z.n)
    for(const s of art){
      styles.add(s.type)
      const m=C.geography.curve(s.i,s.j,s.v,.5)
      assert.ok(Math.hypot(m.x-z.x-s.pts[32],m.y-z.y-s.pts[33])<1e-7)
    }
    for(const r of z.roads)for(const id of r.sites){
      const b=C.sites[id],q=C.geography.road(b.gridX,b.gridY+60,false)
      assert.ok(Math.hypot(b.entrance.x-q.x,b.entrance.y-q.y)<1e-7)
      assert.ok(q.y>b.y)
      for(const dy of [0,66,132]){
        const foot=C.geography.forecourt(id,0,dy)
        assert.ok(foot.y>b.y-60&&Number.isFinite(foot.x))
        if(dy===66)assert.ok(foot.y<q.y+30)
      }
      setbacks.add(Math.round(q.y-b.y))
      widths.add(b.lotWidth)
      for(const stop of ['v'+z.n,'h'+z.n]){
        const p=C.route(id,stop),end=C.stops[stop]
        assert.equal(p.points[0].x,b.x)
        assert.equal(p.points[0].y,b.y)
        assert.equal(p.points.at(-1).d,p.distance)
        assert.ok(Math.hypot(p.points.at(-1).x-end.x,p.points.at(-1).y-end.y)<1e-7)
        for(let i=1;i<p.points.length;i++){
          const a=p.points[i-1],v=p.points[i]
          assert.ok(v.d>a.d&&Math.hypot(v.x-a.x,v.y-a.y)<90,id+' → '+stop)
        }
      }
    }
  }
  assert.ok(setbacks.size>65&&widths.size>60&&styles.size>=6)
  assert.ok(C.streets.filter(r=>r.court).length>200)
})

test('纵向车站之间需走到十字路口再转弯，跨街区动作不会斜穿街坊',()=>{
  for(const [a,b] of [['v0','v7'],['v60','v61'],['v63','v0'],['h0','v63'],['v0','zhonglou9']]){
    const path=C.route(a,b)
    for(let i=1;i<path.nodes.length;i++){
      const p=path.nodes[i-1],q=path.nodes[i]
      if(p.x!==q.x)assert.equal((q.y-325)%385,0)
    }
    for(let i=1;i<path.points.length;i++){
      const p=path.points[i-1],q=path.points[i]
      assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<100)
    }
    assert.equal(path.meters,C.route(b,a).meters)
  }
})
