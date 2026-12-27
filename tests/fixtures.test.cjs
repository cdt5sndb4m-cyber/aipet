const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const F=require('../World/fixtures')
const C=E.city
function local(seed=1){
  const s=E.create(seed,0,0,0)
  E.daily.setup(s)
  return s
}

test('单一灶台排队，开火、搬运和放置都不提前入账，重入同一分钟不会重复上架',()=>{
  const s=local(),worker=C.staff[5],site=worker.site
  E.advance(s,660)
  const first=s.floor.jobs[site][0]
  const next=E.daily.receive(s,site,3,true)
  assert.equal(next.at,first.end+1)
  for(const [time,task,spot] of [[660,'approach','stove'],[661,'cook','stove'],[667,'carry','shelf'],[668,'place','shelf']]){
    E.advance(s,time)
    const st=E.daily.status(s,worker)
    assert.deepEqual([st.task,st.spot],[task,spot])
    assert.equal(E.counter(s,site).stock,0)
    assert.equal(s.stores.canteen.received,0)
  }
  E.advance(s,first.end)
  assert.equal(s.stores.canteen.received,first.units)
  assert.equal(E.daily.status(s,worker).from,'shelf')
  E.advance(s,next.at)
  assert.equal(E.daily.status(s,worker).spot,'dock')
  E.advance(s,next.end)
  E.advance(s,next.end)
  assert.equal(s.stores.canteen.received,first.units+3)
  assert.equal(E.daily.status(s,worker).from,'shelf')
  E.advance(s,next.end+1)
  assert.equal(E.daily.status(s,worker).task,'serve')
  E.advance(s,1239)
  const tomorrow=E.daily.receive(s,site,3,true)
  assert.equal(tomorrow.at,1440+660)
  assert.equal(tomorrow.worker,worker.id)
})

test('玩家送货先拿签收工钱，店员上架前不能买未拆的货',()=>{
  const s=local(),site='boli66'
  E.advance(s,240)
  Object.assign(s.player,{site,room:C.sites[site].rooms[0].key,errand:{site,loaded:true}})
  E.command(s,{type:'deliver',site})
  assert.equal(s.player.cash,65)
  assert.throws(()=>E.command(s,{type:'deliver',site}))
  assert.throws(()=>E.command(s,{type:'purchase',site}),/售罄/)
  E.advance(s,244)
  assert.equal(E.counter(s,site).stock,3)
  E.command(s,{type:'purchase',site})
  assert.equal(E.counter(s,site).stock,2)
})

test('同一个种子下旧友优先，作息冲突不能硬凑，只有共同进餐后才算同桌',()=>{
  const s=local()
  const choose=ties=>{
    s.floor.ties=ties
    s.floor.events=[]
    E.daily.plan(s)
    return s.floor.plans.npc0
  }
  const stranger=choose({})
  const friend=choose({'npc0/npc1':{meals:4,day:-2}})
  assert.notEqual(stranger.friend,friend.friend)
  assert.equal(friend.friend,'npc1')
  const busy=choose({'npc0/npc4':{meals:8,day:-2}})
  assert.notEqual(busy.friend,'npc4')
  assert.ok(busy.arrive>=1010&&s.floor.plans.npc4.leave<900)
  const partner=s.floor.plans[busy.friend],key=[busy.id,partner.id].sort().join('/')
  E.advance(s,Math.max(busy.arrive,partner.arrive)+15)
  assert.ok(!s.floor.ties[key])
  E.advance(s,s.now+1)
  assert.equal(s.floor.ties[key].meals,1)
})
test('餐椅由先到者占用，满座时等待、空位释放后再坐，排队超时不计共同经历',()=>{
  const s=local(),p=s.floor.plans.npc19
  E.advance(s,p.arrive-1)
  const taken=Object.values(s.actors).slice(0,4)
  for(const [seat,a] of taken.entries()){
    Object.assign(a,{place:'canteen',travel:null,mode:'eat',next:p.arrive+40,dining:{id:a.id,site:p.site,seat,sat:s.now}})
  }
  E.advance(s,p.arrive)
  assert.equal(E.daily.status(s,C.staff[19]).mode,'queue')
  assert.equal(E.daily.free(s,p.site),-1)
  delete taken[1].dining
  E.advance(s,p.arrive+2)
  assert.equal(p.seat,1)
  E.advance(s,p.arrive+9)
  assert.equal(E.daily.status(s,C.staff[3]).mode,'walk')
  E.advance(s,p.arrive+23)
  assert.ok(!s.floor.ties['npc19/npc3'])
  const q=s.floor.plans.npc3
  E.advance(s,q.leave+q.travel+1)
  assert.equal(E.daily.status(s,C.staff[3]).task,'cook')
})
test('居民会找熟人的对座，赶不上饭点时不会追去，家中做饭先走到灶台再端去餐桌',()=>{
  const s=local(),a=s.actors.glm,b=s.actors.kimi
  Object.assign(b,{mode:'eat',next:50,dining:{id:b.id,site:'boli92',sat:30,seat:0}})
  assert.equal(E.daily.companion(s,a,'boli92',40),b)
  assert.equal(E.daily.companion(s,a,'boli92',45),undefined)
  assert.equal(E.daily.free(s,'boli92',b.id),1)
  assert.equal(F.kitchen(90,90).from,'entry')
  assert.equal(F.kitchen(90,92).task,'cook')
  assert.equal(F.kitchen(90,98).from,'stove')
  assert.equal(F.kitchen(90,99).spot,'seat0')
})
test('v5 在保存边界启用新场景，v6 保留旧账，拒绝倒退或错位的启用点',()=>{
  const s=E.create(3,0,0,0)
  E.advance(s,658)
  s.timeline={fresh:true,count:0,start:0,epochDay:20654}
  const old=JSON.parse(E.save(s))
  old.version=5
  const migrated=E.load(JSON.stringify(old)).state
  assert.equal(migrated.floor.start,658)
  assert.equal(migrated.stores.canteen.received,7)
  assert.deepEqual(migrated.stores,s.stores)
  const next=JSON.parse(E.save(migrated))
  assert.equal(next.version,6)
  assert.deepEqual(E.load(JSON.stringify(next)).state,migrated)
  for(const rooms of [{count:1,start:0},{count:0,start:-1},null]){
    assert.throws(()=>E.load(JSON.stringify({...next,rooms})),/启用时间/)
  }
})
