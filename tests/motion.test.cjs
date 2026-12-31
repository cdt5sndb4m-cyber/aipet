const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const C=E.city,F=require('../World/faces'),M=require('../World/motion')

test('同行者保持间距，转弯和迎面交会不改变实际路点',()=>{
  const pair=[{x:110,y:50,left:true},{x:120,y:50,left:true}]
  const [a,b]=M.spread(pair,54)
  assert.equal(b.x-a.x,54)
  assert.equal(a.x+b.x,230)
  pair[1].left=false
  const [c,d]=M.spread(pair,54)
  assert.equal(c.x,110)
  assert.ok(Math.abs(d.y-c.y)>40)
  assert.equal(pair[1].y,50)
  const [pass]=M.spread([pair[0]],54,[pair[0]])
  assert.equal(pass.y,104)
  assert.equal(M.pose({mode:'work',task:'serve'}).action,'idle')
  assert.equal(M.pose({mode:'work',task:'carry'}).action,'walk')
})
test('弯路横穿街区边界，晴雨两条迎面步道都从身侧错开，横移不会反转',()=>{
  const {trip,save}=require('../tools/tea_samples.cjs')
  for(const [m,t] of [[1144,1140],[4024,4012]]){
    const s=E.load(save(m,trip(t))).state,p=s.player.trip
    const raw=C.route(p.from,p.to)
    let last,apart=Infinity,furthest=0
    for(let ms=0;ms<60000;ms+=125){
      const now=m+ms/60000
      const a=C.point(raw,(now-p.since)/(p.until-p.since))
      const b=E.daily.status(s,E.teaTrail.keeper,now).point
      if(ms===0&&m===1144)assert.notEqual(C.area(a),C.area(b))
      const [l,r]=M.spread([a,b],54)
      if(ms===11250)assert.deepEqual(M.spread([b,a],54),[r,l])
      apart=Math.min(apart,Math.hypot(l.x-r.x,l.y-r.y))
      if(last)furthest=Math.max(furthest,Math.hypot(l.x-last.x,l.y-last.y))
      last=l
    }
    assert.ok(apart>53,apart)
    assert.ok(furthest<2,furthest)
    assert.equal(p.until,m+4)
  }
})
function world(seed=1){
  const s=E.create(seed,0,0,0)
  E.daily.setup(s)
  return s
}
test('跨八天逐分钟查岗、核对座位唯一和双方同桌状态，走路可在分钟内连续取点',()=>{
  const s=world(2),meals=new Set(),chats=new Set(),weather=new Set()
  for(let t=0;t<8*1440;t++){
    E.advance(s,t)
    weather.add(E.weather(s))
    const seats=new Set()
    for(const n of C.staff){
      const st=E.daily.status(s,n)
      assert.equal(st.mode==='work',C.onDuty(n.site,t)===n)
      if(st.mode==='meal'||st.mode==='talk'){
        assert.ok(C.onDuty(st.site,t))
        const key=st.site+'/'+st.seat
        assert.ok(!seats.has(key))
        seats.add(key);meals.add(n.id)
      }
      if(st.mode==='talk'){
        const other=E.daily.status(s,C.staff.find(p=>p.id===st.partner))
        assert.equal(other.partner,n.id)
        assert.equal(other.site,st.site)
        assert.equal(other.seat,st.seat^1)
        chats.add(n.id)
      }
      if(st.mode==='walk'){
        assert.equal(st.site,undefined)
        const pt=E.daily.status(s,n,t+.5).point
        assert.ok(Math.hypot(pt.x-st.point.x,pt.y-st.point.y)>0)
      }
    }
    for(const a of Object.values(s.actors).filter(a=>a.mode==='eat')){
      const key=a.dining.site+'/'+a.dining.seat
      assert.ok(!seats.has(key))
      seats.add(key)
    }
  }
  assert.ok(weather.has('雨')&&weather.has('晴'))
  assert.equal(meals.size,20)
  assert.equal(chats.size,20)
})
test('门牌、地图和在场名单使用同一份动作，餐桌到点释放',()=>{
  const s=world(),n=C.staff[19],p=s.floor.plans[n.id]
  for(const [t,mode,site] of [[p.arrive-1,'walk',null],[p.arrive,'meal',p.site],
    [p.arrive+23,'talk',p.site],[p.leave,'walk',null],[p.leave+p.travel,'home',n.home]]){
    E.advance(s,t)
    const st=E.presence.locate(s,n.id)
    assert.equal(st.mode,mode)
    assert.equal(st.site,site)
    assert.equal(st.room,mode==='home'?n.homeRoom.key:site?C.sites[site].rooms[0].key:null)
    assert.deepEqual(M.pose(st,n.id),M.pose(E.daily.status(s,n),n.id))
  }
  assert.equal(p.seat,undefined)
})
test('不同工种、吃饭、说话、步态有独立的身体部位和道具，照片静止',()=>{
  const p={id:'npc4',coat:3,look:{...F.defaults,extra:1}}
  for(const [mode,site,part] of [
    ['work','boli92','bay-pot'],['work','tushu20','bay-toss'],['work','heishi2','bay-crate'],
    ['work','chaoxi11','bay-pencil'],['meal',null,'bay-spoon'],['share',null,'bay-spoon'],
    ['talk',null,'bay-offer'],['walk',null,'bay-leg-b']
  ]){
    const html=M.draw(p,{mode,site})
    assert.ok(html.includes(part),mode+' '+part)
    if(mode==='talk'){
      assert.match(html,/class="bay-offer".*data-bone="shoulder".*data-bone="elbow"/)
      assert.doesNotMatch(html,/wear-sleeves\.png/)
    }
    assert.ok(html.includes('bay-head')&&html.includes('bay-leg-a')&&html.includes('data-folk="npc4"')&&html.includes('folk-harbor.png'))
  }
  assert.doesNotMatch(F.draw(p),/data-motion/)
  assert.match(M.draw(p,{mode:'walk',point:{left:true}}),/scale\(-1 1\)/)
})
test('两人同处才能对坐，拥挤时成对换排，路人离开后停止交谈',()=>{
  const pair=['npc7','npc0'].map((id,i)=>({id,site:'boli92',mode:'relax',partner:i?'npc7':'npc0'}))
  const seats=M.slots(pair,new Map([['boli92',2]]),60)
  const a=seats.get('npc0'),b=seats.get('npc7')
  assert.equal(a.dy,b.dy)
  assert.ok(a.dy>0&&a.dx<b.dx)
  assert.equal(M.pose(a.state,'npc0').left,false)
  assert.equal(M.pose(b.state,'npc7').left,true)
  pair[0].site='boli66'
  assert.deepEqual(M.groups(pair).flat().map(p=>p.mode),['relax','relax'])
  const a1={id:'a',place:'books',mode:'rest',memory:[{kind:'talk',time:13,who:['a','b'],place:'books'}]}
  const s={actors:{a:a1,b:{place:'books'}},player:{},now:14}
  assert.equal(M.local(s,a1).mode,'talk')
  s.actors.b.travel={dest:'home'}
  assert.equal(M.local(s,a1).mode,'rest')
  s.actors.b.travel=null;s.now=16
  assert.equal(M.local(s,a1).mode,'rest')
})
