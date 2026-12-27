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

test('v7 历史结算中单一灶台排队，开火、搬运和放置都不提前入账，重入同一分钟不会重复上架',()=>{
  const s=E.create(1,0,0,0),worker=C.staff[5],site=worker.site
  E.daily.setup(s,true,false)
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
  require('../World/supply').load(s.floor.supply,3)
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
  assert.equal(next.version,12)
  assert.deepEqual(E.load(JSON.stringify(next)).state,migrated)
  for(const rooms of [{count:1,start:0},{count:0,start:-1},null]){
    assert.throws(()=>E.load(JSON.stringify({...next,rooms})),/启用时间/)
  }
})

test('柜台和餐桌有碰撞范围，四个餐位均须绕行，回程也不会穿过其他座椅',()=>{
  const V=require('../World/venue')
  const blocks=V.floor(true,true,true)
  for(let i=0;i<4;i++){
    for(const [a,b] of [['entry','seat'+i],['till','tray'+i],['tray'+i,'till']]){
      const path=V.path(a,b,blocks)
      assert.deepEqual(path[0],V.marks[a])
      assert.deepEqual(path.at(-1),V.marks[b])
      assert.ok(path.length>2)
      for(let j=1;j<path.length;j++){
        if(b.startsWith('seat')&&j===path.length-1){
          assert.equal(path[j-1][0],path[j][0])
          assert.equal(path[j-1][1],181)
        }else assert.ok(V.clear(path[j-1],path[j],blocks))
      }
    }
  }
  assert.equal(V.clear(V.marks.entry,V.marks.seat3,blocks),false)
  assert.deepEqual(V.path('till','tray2',[[0,0,480,256]]),[])
  assert.ok(V.path('stove','seat0',V.floor(false,true,false)).length>=4)
})
test('同一位店员先补货再送两份餐，收桌不重叠，关门后留给次日早班',()=>{
  const at=720,site='tushu20',worker=C.onDuty(site,at).id
  const jobs=[F.shift(site,worker,at,1)],orders=[]
  for(let seat=0;seat<2;seat++)orders.push(F.order(orders,jobs,site,seat,at,at+24,true))
  assert.equal(orders[0].send,jobs[0].end+1)
  assert.equal(orders[1].send,null)
  assert.equal(orders[1].clean,orders[0].clean+3)
  assert.equal(F.service(orders,site,at+10).task,'serveDish')
  assert.equal(F.service(orders,site,at+11).from,'tray0')
  assert.deepEqual(F.dirty(orders,site,at+24),[0,1])
  assert.deepEqual(F.dirty(orders,site,at+26),[1])
  const late=F.order([],[],site,0,1239,1257,true)
  assert.equal(late.send,null)
  assert.equal(late.clean,1440+660)
  const pair=[F.order([],[],site,0,at,at+24,true)]
  pair.push(F.order(pair,[],site,2,at,at+24,true))
  assert.equal(pair[1].send,pair[0].send+2)
})
test('店里坐着的居民需要等餐，未送到前动作不会提前开吃',()=>{
  const s=local()
  for(let i=360;i<1440;i++){
    E.advance(s,i)
    const a=Object.values(s.actors).find(a=>a.dining?.served>i&&a.dining.sat<i)
    if(!a)continue
    const o=a.dining
    assert.equal(E.daily.actor(s,a).task,'wait')
    assert.ok(a.ate<o.sat)
    E.advance(s,o.served-1)
    assert.equal(E.daily.status(s,C.onDuty(o.site,s.now)).spot,'tray'+o.seat)
    E.advance(s,o.served)
    assert.equal(E.daily.actor(s,a).task,'dine')
    assert.equal(a.ate,o.served)
    return
  }
  assert.fail('一整天没有发生真实送餐')
})
test('熟人双方都开吃八分钟才留下同桌记忆，先走的人没有这次经历',()=>{
  const s=local()
  for(let t=390;t<1440;t++){
    E.advance(s,t)
    const a=Object.values(s.actors).find(a=>a.dining?.sat===t&&a.dining.served)
    if(!a)continue
    const {site,seat}=a.dining
    if(!E.daily.menu(s,site)[seat^1].served||!E.counter(s,site).stock)continue
    Object.assign(s.player,{site,room:C.sites[site].rooms[0].key})
    s.player.contacts[a.id]={since:1,site}
    E.command(s,{type:'dine',seat:seat^1,site})
    const shared=Math.max(s.player.busy.served,a.dining.served)+8
    E.advance(s,shared-1)
    const before=structuredClone(s)
    E.command(before,{type:'stand',site})
    E.advance(before,shared)
    assert.ok(!before.actors[a.id].memory.some(e=>e.time===shared&&e.kind==='table'))
    E.advance(s,shared)
    assert.equal(E.presence.locate(s).partner,a.id)
    assert.equal(E.presence.locate(s,a.id).partner,'player')
    assert.equal(a.memory.filter(e=>e.time===shared&&e.kind==='table').length,1)
    return
  }
  assert.fail('没有找到可拼桌的居民')
})
