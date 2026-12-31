'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session.js')
const T=E.teaTrail,L=E.lantern,C=E.city,N=T.keeper,P=E.presence
const {avatar,walk,buy,stall,save,tower,pier,step,tea,road,window,known,doorstep,seen,waved}=require('../tools/lantern_samples.cjs')
const get=(time,commands=[avatar],seed=2)=>E.load(save(time,commands,seed)).state
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

test('周姨照常经过，只有值班空档才有星灯。测试存档没挥手、没上塔、没买茶',()=>{
  for(const [t,kind,inside] of [[1144,'signal',true],[2584,'away',false],[4029,'rain',true],[5464,'signal',true]]){
    const before=get(t-1),s=get(t),after=get(t+1)
    assert.equal(L.next(before),t)
    assert.equal(L.present(before),null)
    const event=L.present(s)
    assert.deepEqual([event.kind,event.inside,event.at],[kind,inside,t])
    assert.equal(event.street,'滨海步道')
    assert.equal(E.daily.status(s,N).point.street,event.street)
    assert.equal(L.present(after),null)
    assert.deepEqual(after.floor.lantern,event)
    assert.equal(s.player.lantern,undefined)
    assert.equal(L.view(s,9500),null)
    assert.equal(L.canWave(s,0),false)
  }
  const s=get(1144)
  const a=s.actors.wandeng,work=structuredClone(a)
  assert.equal(a.shiftNote.at,1133)
  L.pass(s)
  assert.deepEqual(a,work)
  a.checkAt=1149
  L.pass(s)
  assert.equal(L.present(s).kind,'rounds')
  const absent=get(1144)
  delete absent.floor.lantern
  absent.floor.plans[N.id]={arrive:1148,travel:8,site:'boli92',leave:1178}
  L.pass(absent)
  assert.equal(L.present(absent),null)
})

test('茶摊等到收摊，或出门前取消。服务中、认识、在场、赶得上下一场约会都要成立',()=>{
  const unknown=[avatar,walk(1080,stall)]
  assert.equal(L.invitation(get(1138,unknown),0),null)
  const early=get(1129,[...unknown,buy(1129)])
  assert.equal(L.invitation(early,0),null)
  const free=get(1135,tea())
  assert.equal(L.invitation(free,0).until,1148)
  free.actors.shen.date={at:1144,place:'cafe'}
  assert.equal(L.invitation(free,0),null)
  const s=get(1138,road())
  assert.equal(P.locate(s).room,C.sites[stall].rooms[0].key)
  assert.equal(L.waiting(s),true)
  assert.match(P.describe(s),/19:00/)
  assert.throws(()=>P.depart(s,pier),/收摊|等周姨/)
  const canceled=[...road(),step('cancel',1139)]
  const still=get(1146,canceled)
  assert.equal(still.player.site,stall)
  assert.equal(still.player.busy,null)
  assert.deepEqual(still.player.items,s.player.items)
  assert.equal(still.player.cash,57)
  assert.equal(L.view(still,0),null)
  assert.throws(()=>get(1139,[...canceled,step('cancel',1139)]),/没有在等/)
  assert.throws(()=>get(1140,[...road(),step('cancel',1140)]),/没有在等/)
  assert.throws(()=>get(1139,[...road(),step('join',1139)]),/不方便/)
  assert.throws(()=>get(1140,[...tea(),step('join',1140,13001)]),/不方便/)
})

test('同行到公共岔口。每秒的位置、转弯与周姨实际回家路线一致，雨天改变步速和到达时间',()=>{
  for(const [d,start,end] of [[0,1140,1148],[2,4020,4035]]){
    const s=get(start,road(d)),r=s.player.trip
    assert.deepEqual([r.from,r.to,r.since,r.until],[stall,pier,start,end])
    assert.equal(s.player.room,null)
    assert.equal(s.player.site,null)
    assert.equal(T.plan(s,r),null)
    const plan=L.route(s,start)
    let previous=0
    for(let n=0;n<=(end-start)*60;n++){
      const t=start+n/60,p=P.walkPoint(r,t),q=E.daily.status(s,N,t),now=L.along(r,t)
      if(t<plan.split){
        assert.ok(L.pair(s,t))
        assert.ok(dist(p,q.point)<1.5)
        assert.ok(T.carrying(q))
      }else assert.equal(L.pair(s,t),false)
      assert.ok(now>=previous&&now-previous<=2.1)
      previous=now
    }
    assert.ok(dist(L.point(r,end),C.sites[pier])<.01)
    const arrived=get(end,road(d)),solo=get(end,tea(d))
    assert.equal(arrived.player.site,pier)
    assert.equal(arrived.player.room,C.sites[pier].rooms[0].key)
    assert.deepEqual(arrived.floor.plans[N.id],solo.floor.plans[N.id])
    assert.deepEqual(arrived.floor.lantern,solo.floor.lantern)
    assert.deepEqual(E.daily.status(arrived,N),E.daily.status(solo,N))
    assert.equal(arrived.player.lantern,undefined)
    assert.equal(arrived.player.teapotPass,undefined)
    assert.equal(arrived.player.cash,57)
  }
})

test('门口相遇晚了十二秒再出门也不瞬移。先去码头从当下位置分开，不跟着她进住宅',()=>{
  const s=get(1140,doorstep),r=s.player.trip
  assert.equal(r.stroll.ms,11900)
  assert.equal(L.along(r,1140+11900/60000),0)
  assert.ok(L.along(r,1140.2)>0&&L.along(r,1140.2)<1)
  assert.ok(dist(L.point(r,1141),E.daily.status(s,N,1141).point)<.01)
  const parts=[...doorstep,step('part',1141,35600)]
  const alone=get(1141,parts),q=alone.player.trip,t=1141+35600/60000
  assert.equal(dist(L.point(r,t),L.point(q,t)),0)
  assert.equal(L.pair(alone,t),false)
  assert.equal(L.view(get(1144,parts),0),null)
  assert.ok(q.until<=r.until)
  assert.equal(get(q.until,parts).player.site,pier)
  assert.throws(()=>get(1146,[...parts,step('part',1146)]),/分开/)
  assert.throws(()=>get(1147,[...road(),step('part',1147)]),/分开/)
  assert.throws(()=>get(1144,[...parts,step('look',1144)]),/错过/)
})

test('同一晚两个视角，观察和挥手要分开，不给迟到、在途公交或离开的人补写记忆',()=>{
  for(const [side,steps] of [['road',road()],['window',window()]]){
    const s=get(1144,steps)
    assert.equal(L.view(s,3200),side)
    assert.equal(L.canWave(s,3200),false)
    const watching=get(1144,seen(steps))
    assert.equal(L.canWave(watching,3199),false)
    assert.equal(L.canWave(watching,3200),true)
    assert.equal(L.memory(watching).side,side)
    const done=get(1144,waved(steps))
    assert.equal(L.canWave(done,39000),false)
    assert.equal(L.memory(done).wave,19700)
    assert.equal(done.player.cash,s.player.cash)
    assert.deepEqual(done.player.contacts,s.player.contacts)
    assert.deepEqual(done.actors.wandeng,s.actors.wandeng)
    assert.throws(()=>get(1144,[...seen(steps),step('look',1144)]),/错过/)
    assert.throws(()=>get(1144,[...waved(steps),step('wave',1144,22440)]),/看不到/)
    assert.throws(()=>get(1145,[...seen(steps),step('wave',1145)]),/看不到/)
    assert.throws(()=>get(1144,[...steps,step('wave',1144)]),/看不到/)
    assert.throws(()=>get(1144,[...steps,{...step('look',1144),close:0}]),/过去/)
    assert.throws(()=>get(1144,[...steps,step('look',1144,60000)]),/过去/)
  }
  const away=get(1144,window())
  away.player.trip={from:stall,to:tower,run:'bus'}
  assert.equal(L.view(away,3430),null)
  assert.equal(L.view(get(1144,[...tea(),walk(1140,pier)]),5000),null)
  assert.equal(L.view(get(1144,tea()),5000),null)
})

test('值班室无人和雨帘遮挡各有记录，都不产生相互回应。两种迁移模式带上同行进度及实际作过的动作',()=>{
  for(const [at,d,kind] of [[2584,1,'away'],[4029,2,'rain']]){
    const s=get(at,seen(road(d),at))
    assert.equal(L.memory(s).kind,kind)
    assert.equal(L.canWave(s,30000),false)
    assert.throws(()=>get(at,waved(road(d),at)),/看不到/)
    assert.equal(get(at+2,road(d)).player.lantern,undefined)
  }
  for(const [t,commands] of [[1139,road()],[1143,doorstep],[1144,waved()],[1147,seen(window())],[2584,seen(road(1),2584)],[4036,seen(road(2),4029)]]){
    const a=get(t,commands)
    for(const full of [false,true]){
      const raw=E.save(a,full),b=E.load(raw).state
      assert.equal(JSON.parse(raw).version,20)
      for(const k of ['busy','trip','site','items','lantern'])assert.deepEqual(a.player[k],b.player[k])
      assert.deepEqual(a.floor.lantern,b.floor.lantern)
      assert.throws(()=>E.load(JSON.stringify({...JSON.parse(raw),version:19})),/声明/)
    }
  }
})

test('每 125 毫秒检查并肩与分开走，经过朝西的弯道不会突然换边',()=>{
  const M=require('../World/motion.js')
  for(const [start,path,times] of [[1140,doorstep,[0,.2,2.6,5.7,6.2]],[4020,road(2),[0,6.8,9.8,11.5]]]){
    for(const split of times){
      const when=start+Math.floor(split)
      const cmds=split?[...path,step('part',when,Math.round((split%1)*60000))]:path
      const s=get(when,cmds),r=s.player.trip
      let last
      for(let frame=0;frame<(r.until-start)*480;frame++){
        const t=start+frame/480
        const p={...P.walkPoint(r,t),strolling:1,angle:L.angle(r,t)}
        const n={...E.daily.status(s,N,t).point,strolling:-1}
        const pair=M.spread([p,n],54)
        assert.ok(dist(...pair)>53.99)
        if(last)for(let i=0;i<2;i++)assert.ok(dist(pair[i],last[i])<1.3)
        last=pair
        if(frame%200===0)assert.deepEqual(M.spread([n,p],54).reverse(),pair)
      }
    }
  }
})

const ask=(text='还记得那天挥手的人吗？',time=1150,online=false)=>({id:L.watch,time,text,type:'chat',online})
const talk=(walk,lines=[],t=1150)=>E.load(JSON.stringify({...JSON.parse(save(t,[...walk,...lines])),personal:true})).state
const answer=s=>s.actors.wandeng.messages.at(-1).text
test('晚灯的视角。站在身边当面认识过才认得，远处的熟人也只能看清手，其他人不知道',()=>{
  const together=waved(known('window')),distant=waved(known())
  const a=talk(together,[ask()]),b=talk(distant,[ask()])
  assert.match(answer(a),/站在我旁边/)
  assert.match(answer(b),/没看清脸/)
  for(const [s,recognized] of [[a,true],[b,false]]){
    assert.equal(E.context(s,'wandeng').windowLight.response.recognized,recognized)
    assert.equal(E.context(s,'shen').windowLight,undefined)
    assert.equal(L.canTell(s,'shen'),false)
    assert.equal(L.canTell(s,L.watch),!recognized)
  }
  const newbie=talk(waved(window()),[],1144)
  assert.equal(L.witness(newbie,'wandeng').response.recognized,false)
  const withHello=talk(waved(window()),[{type:'introduce',time:1144,id:L.watch}],1144)
  assert.match(answer(withHello),/晚灯.*周姨/)
  assert.match(E.context(withHello,L.watch).onShift,/星灯/)
  assert.equal(L.witness(withHello,L.watch).response.recognized,true)
  const later=talk(waved(window()),[{type:'introduce',time:1149,id:L.watch}])
  assert.equal(L.witness(later,'wandeng').response.recognized,false)
  const onDuty=get(1144)
  assert.deepEqual(L.witness(onDuty,L.watch),{latest:{when:E.stamp(1144),view:'signal'}})
  assert.equal(L.witness(get(2584),L.watch),undefined)
  assert.equal(L.witness(get(4029),L.watch).latest.view,'rain')
})

test('海堤上的人可以自愿说出名字。只从已发私信恢复，保留后来得知的时间和当时并未认出的事实',()=>{
  const path=waved(known()),s=talk(path,[ask(L.phrase)])
  assert.match(answer(s),/原来是你/)
  assert.equal(L.canTell(s,L.watch),false)
  assert.equal(s.player.lantern.answer.told,1150)
  const twice=talk(path,[ask(L.phrase),ask(L.phrase,1151),ask(undefined,1170)],1170)
  assert.match(answer(twice),/你后来告诉我/)
  assert.equal(twice.player.lantern.answer.told,1150)
  const online=talk(path,[ask(L.phrase),ask(undefined,1160,true)],1160)
  const who=E.agents.observe(online,L.watch)
  assert.deepEqual(who.facts.windowLight.response,{when:E.stamp(1144),from:'road',recognized:false,told:E.stamp(1150)})
  assert.match(who.persona,/told.*后来/)
  who.facts.windowLight.response.recognized=true
  assert.equal(E.context(online,L.watch).windowLight.response.recognized,false)
  const full=E.load(E.save(s,true)).state,exported=E.save(s,false),brief=E.load(exported).state
  assert.deepEqual(full.player.lantern,s.player.lantern)
  assert.ok(!exported.includes(L.phrase))
  assert.deepEqual(brief.player.lantern.answer,{at:1144,side:'road'})
  assert.match(E.reply(brief,brief.actors.wandeng,ask().text),/没看清脸/)
  assert.equal(L.canTell(brief,L.watch),true)
  for(const txt of ['你猜那天在海堤上挥手的是我吗？','那天在海堤上挥手的不是我。','那天在海堤上挥手的是我朋友。','她说「那天在海堤上挥手的是我。」','那天在海堤上挥手的是我？']){
    const b=talk(path,[ask(txt)])
    assert.equal(b.player.lantern.answer.told,undefined)
    assert.doesNotMatch(answer(b),/原来是你/)
  }
  for(const miss of [seen(known()),known(),waved(known('window'))]){
    const b=talk(miss,[ask(L.phrase)])
    assert.equal(b.player.lantern?.answer?.told,undefined)
    assert.doesNotMatch(answer(b),/原来是你/)
  }
})
