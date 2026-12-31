'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session.js'),T=E.teaTrail,C=E.city
const {avatar,walk,trip,tag,buy,sunny,wet,shop,next,meet,save,stall,pier}=require('../tools/tea_samples.cjs')
const get=(minute,steps,seed)=>E.load(save(minute,steps,seed)).state
test('茶摊离观潮台 437 米。沿营业中、收摊那刻、晚到三条行程分别结算',()=>{
  const road=C.route(pier,stall)
  assert.deepEqual([road.meters,C.duration(road,false),C.duration(road,true)],[437,8,16])
  const q=get(1139,[...trip(1131),buy(1139)])
  assert.equal(q.player.cash,57)
  assert.equal(q.player.items.at(-1).item,'岩茶')
  assert.equal(T.known(q),true)
  assert.equal(T.wave(q,59999),null)
  const r=get(1140,trip(1132))
  assert.equal(r.player.site,stall)
  assert.equal(E.counter(r,stall).staff,undefined)
  assert.equal(T.wave(r,0).counter,true)
  assert.equal(T.wave(r,13001),null)
  assert.equal(T.plan(r,{run:'bus'}),null)
  assert.throws(()=>get(1140,[...trip(1132),buy(1140)]),/下班/)
  assert.equal(get(1140,shop).player.tea.first.counter,true)
  assert.equal(get(1148,sunny).player.cash,60)
})
test('同在 19:08 到摊，晴天在滨海步道迎面，雨天在灯守路。与实际地图的插值位置逐秒对照',()=>{
  for(const [sun,actions,day,road] of [[true,sunny,0,'滨海步道'],[false,wet,2,'灯守路']]){
    const t=1144+day*1440,s=get(t,actions.slice(0,-1)),p=s.player.trip
    const x=T.plan(s,p)
    assert.equal(x.street,road)
    assert.equal(p.until,t+4)
    assert.equal(p.until-p.since,sun?8:16)
    assert.equal(x.at-t*60000,11264)
    for(let sec=0;sec<60;sec++){
      const now=t+sec/60
      const me=C.point(C.route(p.from,p.to),(now-p.since)/(p.until-p.since))
      const other=E.daily.status(s,T.keeper,now).point
      const d=Math.hypot(me.x-other.x,me.y-other.y)*.4
      const ok=T.wave(s,sec*1000)
      assert.equal(!!ok,sec>=1&&sec<=20)
      if(ok)assert.ok(me.street===other.street&&other.street===road&&d<21)
      if(sec===11)assert.ok(d<.5)
    }
  }
})
test('换路口或方向会重新判断，不隔墙、隔路、乘车挥手。同日出发的整分钟机会不遗漏',()=>{
  function straight(a,b,y=0,street='滨海步道'){
    const distance=Math.abs(a-b)
    return {distance,nodes:[{x:a,y,d:0},{x:b,y,street,d:distance}]}
  }
  const a=straight(0,50)
  for(const b of [straight(20,65),straight(100,50),straight(50,0,1),straight(50,0,0,'灯守路')]){
    assert.equal(T.meet(a,0,9,b,1,9),null)
  }
  assert.equal(T.meet(a,0,2,straight(50,0),3,6),null)
  assert.equal(T.meet(a,0,2,straight(50,0),0,2).time,1)
  const path=C.route(pier,stall),home=C.route(stall,T.keeper.home)
  for(const rain of [false,true]){
    const segments=[]
    for(let t=1080;t<=1170;t++){
      const x=T.meet(path,t,t+C.duration(path,rain),home,1140,1140+C.duration(home,rain))
      if(!x)continue
      const last=segments.at(-1)
      if(last&&last[0]===x.street){assert.equal(last[2]+1,t);last[2]=t}
      else segments.push([x.street,t,t])
    }
    assert.deepEqual(segments,rain?
      [['灯守路',1124,1134],['滨海步道',1135,1146],['潮汐路',1147,1152]]:
      [['灯守路',1132,1137],['滨海步道',1138,1143],['潮汐路',1144,1146]])
  }
  const s=get(1144,trip())
  s.player.trip={...s.player.trip,run:'bus'}
  assert.equal(T.wave(s,11000),null)
  s.player.trip={...s.player.trip,run:null,potluck:{id:'shen'}}
  assert.equal(T.wave(s,11000).nod,true)
  s.floor.plans[T.keeper.id]={arrive:1147,travel:5,leave:1156,site:'boli92'}
  assert.equal(T.wave(s,11000),null)
})
test('错过、离线和到达后没有替玩家挥手。过了这趟路，不会补发木牌',()=>{
  const s=get(1144,trip())
  assert.equal(T.missed(s,2000),'')
  assert.equal(T.missed(s,30000),'滨海步道')
  const arrived=get(1148,trip())
  assert.equal(T.missed(arrived,0),'滨海步道')
  assert.equal(T.missed(get(1153,trip()),0),'')
  assert.equal(T.missed(get(1149,[...trip(),walk(1149,pier)]),0),'')
  assert.equal(T.missed(get(1148,sunny),0),'')
  assert.equal(get(1980,trip()).player.tea,undefined)
  assert.equal(T.returnVisit(get(1980,trip())),false)
  assert.throws(()=>get(1980,[...trip(),tag('meet',1980,10)]),/当面/)
})
test('只承认相遇中的一次招呼，与原路线、背包、时钟、库存、日程和关系隔开',()=>{
  const r=get(1144,sunny)
  assert.equal(T.wave(r,11200),null)
  assert.equal(r.player.tea.first.name,'提着茶壶的阿姨')
  assert.equal(T.title(r),'提着茶壶的阿姨')
  for(const t of [1144,1148,1180,1980]){
    const a=get(t,sunny),b=get(t,trip())
    for(const k of ['trip','site','contacts','items','cash'])assert.deepEqual(a.player[k],b.player[k])
    assert.deepEqual(E.daily.status(a,T.keeper),E.daily.status(b,T.keeper))
    assert.deepEqual(E.counter(a,stall),E.counter(b,stall))
    assert.equal(T.since(a,a.player.tea.first,10200),(t-1144)*60000)
  }
  for(const c of [tag('wave',1144,0),tag('wave',1144,20400),tag('wave',1144,11200,2580),tag('wave',1148,0)]){
    assert.throws(()=>get(c.time,[...trip(),c]),/过去/)
  }
  assert.throws(()=>get(1144,[...sunny,tag('wave',1144,13910)]),/过去/)
  assert.throws(()=>get(1144,[...trip(),tag('wave',1144,60000)]),/时间/)
  assert.throws(()=>get(1144,[...trip(),tag('freeTea',1144,1000)]),/动作/)
  assert.throws(()=>get(1149,[...sunny,tag('meet',1149,200)]),/当面/)
})
test('下次在柜台才相认。下雨、隔几天才来、两次遇见分别有据可查，v20 的两个导出选项都能复现',()=>{
  const later=[...sunny,walk(1270,pier),walk(3*1440+532,stall),tag('meet',3*1440+540,1500)]
  const twice=[...sunny,walk(1280,pier),walk(2580,stall),tag('wave',2584,9800,2580)]
  assert.equal(T.returnVisit(get(1980,next())),true)
  assert.equal(T.returnVisit(get(1979,next())),false)
  assert.equal(T.returnVisit(get(1980,[...sunny,walk(1160,pier)])),false)
  assert.equal(T.title(get(1980,meet())),T.keeper.name)
  assert.match(T.reply(get(1980,meet())),/说中了.*滨海步道/)
  assert.match(T.reply(get(4860,meet(wet,3))),/雨那么大.*灯守路/)
  assert.match(T.reply(get(4860,later)),/急了点/)
  assert.equal(get(2584,twice).player.tea.first.close,1140)
  assert.equal(get(2584,twice).player.tea.again.close,2580)
  const done=get(1980,meet())
  assert.equal(done.player.cash,60)
  assert.equal(T.returnVisit(done),false)
  assert.throws(()=>get(1980,[...meet(),tag('meet',1980,3000)]),/当面/)
  assert.equal(get(1981,[...meet(),buy(1981)]).player.cash,57)
  for(const [t,c] of [[1144,sunny],[1980,meet()],[2584,twice],[4860,later]])for(const personal of [true,false]){
    const before=get(t,c),raw=E.save(before,personal)
    const parsed=JSON.parse(raw)
    assert.equal(parsed.version,20)
    assert.deepEqual(E.load(raw).state.player.tea,before.player.tea)
    assert.throws(()=>E.load(JSON.stringify({...parsed,version:19})),/声明/)
  }
})
