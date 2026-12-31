'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session.js')
const D=require('../tools/door_samples.cjs')
const {step,pin,album,hung,trip,inside,sign,sample}=D
const {doorstep:door,city:C,presence:P}=E
const state=(...args)=>E.load(sample(...args)).state
const player=t=>state(t).player
const chat=(time,id='shen')=>({id,time,type:'chat',online:true,text:'玄关的相框里是什么？'})
function agent(t,commands,id='shen'){
  const raw=JSON.parse(sample(t,[...commands,chat(t,id)]))
  raw.personal=true
  return E.agents.observe(E.load(JSON.stringify(raw)).state,id)
}
test('旧合照仍用 v19，首次挂进 2102 才用 v20，只记录本人拍过的稳定索引',()=>{
  const s=state(1039),old=JSON.parse(E.save(s))
  assert.equal(old.version,19)
  assert.equal(E.load(JSON.stringify(old)).state.player.wall,undefined)
  const now=state(1040)
  assert.equal(now.player.room,P.home)
  assert.deepEqual(now.player.wall,{rev:1,picture:{id:'shen',time:585}})
  assert.equal(door.hung(now),now.player.photos[1])
  assert.equal(E.context(now,'shen').hallPhoto,undefined)
  assert.equal(E.open('foyer',s.now),false)
  const full=JSON.parse(E.save(now))
  assert.equal(full.version,20)
  assert.throws(()=>E.load(JSON.stringify({...full,version:19})),/声明/)
  assert.throws(()=>state(1040,[...album,pin(1040,0,'chengxi')]),/相册里没有/)
  assert.throws(()=>state(1040,[...album,pin(1040,0,'__proto__')]),/相册里没有/)
  assert.throws(()=>state(600,[...album.slice(0,-1),pin(590,0)]),/回到/)
})
test('从钟楼大道走到玻璃塔路，再进楼按铃。光等在门口看不见照片或玩家穿着',()=>{
  const {at,until,end,back}=door.plan(state(1050,hung))
  assert.deepEqual([at,until,end,back],[1057,1062,1068,1077])
  const walk=state(1052),a=walk.actors.shen
  assert.deepEqual(a.travel,{from:'plaza',dest:'foyer',since:1050,task:'doorbell'})
  const route=C.route(C.venues.plaza,'boli88')
  assert.deepEqual(P.locate(walk,a.id).point,C.point(route,2/7))
  assert.match(E.reply(walk,a,'门铃响了吗'),/路上/)
  const s=state(at)
  assert.equal(s.actors.shen.mode,'ring')
  assert.equal(P.locate(s,'shen').room,null)
  assert.equal(P.locate(s,'shen').site,'boli88')
  assert.equal(E.encounters.visible(s,'shen'),false)
  assert.equal(E.context(s,'shen').playerOutfit.here,false)
  assert.equal(s.player.busy,null)
  assert.match(E.reply(s,s.actors.shen,'相框'),/门外/)
  assert.equal(agent(at,trip).facts.hallPhoto,undefined)
  assert.throws(()=>state(at,[...trip,step(at-1,'open',2)]),/不能/)
  assert.throws(()=>state(at,[...trip,step(at,'open',2)]),/情况变/)
})
test('答应、按铃、开门、写完和送客各发生一次，清爽档和私人档都能从任意阶段继续',()=>{
  for(const t of [1050,1056,1057,1058,1059,1060,1061,1064,1073,1440]){
    const s=state(t)
    for(const personal of [true,false]){
      const back=E.load(E.save(s,personal)).state
      assert.deepEqual(back.player,s.player)
      assert.deepEqual(back.actors.shen,s.actors.shen)
    }
    assert.equal(E.encounters.visible(s,'shen'),t>=1058&&t<1064)
    assert.equal(!!s.player.busy,t>=1058&&t<1064)
    for(const [kind,time] of Object.entries({bell:1057,admit:1058,sawPhoto:1058,inscribed:1061,goHome:1064})){
      if(t<1074)assert.equal(s.actors.shen.memory.filter(x=>x.kind===kind).length,+(t>=time),kind)
    }
    assert.equal(!!door.hung(s).back,t>=1061)
  }
  assert.equal(player(1064).room,P.home)
  assert.deepEqual(state(1064).actors.shen.travel,{from:'foyer',dest:'home',since:1064,task:'home'})
  assert.equal(P.locate(state(1073),'shen').room,C.homes.shen)
  assert.equal(state(1410).actors.shen.mode,'sleep')
  const s=state(1080),a=s.actors.shen
  assert.match(E.reply(s,a,'照片背面写了啥'),/渡轮码头.*两个人的份/)
  const packet=agent(1061,sign())
  assert.equal(packet.facts.hallPhoto.note,door.hung(s).back.text)
  assert.equal(packet.facts.hallPhoto.here,true)
  assert.equal(agent(1065,sign()).facts.hallPhoto.here,false)
  assert.equal(agent(1061,sign(),'chengxi').facts.hallPhoto,undefined)
  assert.match(packet.persona,/hallPhoto/)
})
test('来访者只认自己的合照。换走、再挂、留言、收回都不把他人的照片传给她',()=>{
  const swapped=[...trip,pin(1056,2,'chengxi',533),step(1058,'open',4)]
  const blank=state(1058,swapped)
  assert.equal(door.hung(blank).id,'chengxi')
  assert.equal(E.encounters.visible(blank,'shen'),true)
  assert.equal(door.canWrite(blank),false)
  assert.equal(agent(1058,swapped).facts.hallPhoto,undefined)
  assert.equal(agent(1058,swapped,'chengxi').facts.hallPhoto,undefined)
  assert.throws(()=>state(1058,[...swapped,step(1058,'inscribe',5,{topic:'outfit'})]),/不能/)
  const back=[...swapped,pin(1059,5),step(1059,'inscribe',6,{topic:'outfit'})]
  const signed=state(1061,back)
  assert.match(door.hung(signed).back.text,/那件领航制服/)
  assert.equal(signed.player.photos[0].back,undefined)
  const putAway=[...back,step(1061,'clear',8),step(1061,'bye',9)]
  const s=state(1062,putAway)
  assert.equal(door.hung(s),undefined)
  assert.equal(s.player.photos[1].back.text,door.hung(signed).back.text)
  assert.equal(s.player.wall.last.outcome,'saw')
  assert.equal(s.player.busy,null)
  assert.equal(agent(1062,putAway).facts.hallPhoto.here,false)
  assert.doesNotMatch(E.reply(s,s.actors.shen,'相框里面是什么？'),/澄汐/)
})
test('错过门铃、临时改日、人在外面和做客中途离席都能各自回到自己的日程',()=>{
  const away=[...trip,{time:1055,id:'player',type:'depart',site:'chaoxi21'}]
  const later=[...trip,step(1057,'later',3)]
  const early=[...trip,step(1057,'clear',3),step(1058,'open',4),step(1058,'bye',5)]
  for(const [commands,outcome,end] of [[trip,'miss',1062],[away,'miss',1062],[later,'later',1057],[early,'bye',1058]]){
    const s=state(1080,commands)
    assert.equal(s.player.wall.last.outcome,outcome)
    assert.equal(s.player.wall.last.at,end)
    assert.equal(s.player.wall.visit,undefined)
    assert.equal(s.player.busy,null)
    assert.equal(E.context(s,'shen').hallPhoto,undefined)
    assert.equal(P.locate(s,'shen').room,C.homes.shen)
    assert.equal(s.player.site,commands===away?'chaoxi21':'boli88')
    assert.equal(s.actors.shen.memory.some(e=>e.kind==='sawPhoto'),false)
  }
  assert.throws(()=>state(1058,[...away,step(1058,'open',3)]),/回到/)
  assert.throws(()=>state(1062,[...trip,step(1062,'open',3)]),/情况变/)
  assert.throws(()=>state(1059,[...inside,{id:'player',time:1059,type:'depart',site:'chaoxi21'}]),/看合照/)
})
test('手动送客保留出发时的服装和秒数，准点离开从整分钟计，门外告辞没有室内动作',()=>{
  const commands=[...sign(),step(1062,'bye',6,{ms:59830})]
  const s=state(1062,commands),last=s.player.wall.last
  const {suit,uniform}=E.dressing.current(state(1062),'shen')
  assert.deepEqual(last.entrance,{at:1058,ms:500})
  assert.deepEqual(last.outfit,{suit,uniform})
  assert.equal(last.ms,59830)
  assert.equal(player(1064).wall.last.ms,0)
  assert.equal(E.load(E.save(s,false)).state.player.wall.last.ms,59830)
  assert.equal(s.player.busy,null)
  assert.equal(E.encounters.visible(s,'shen'),false)
  assert.equal(state(last.back,commands).actors.shen.place,'home')
  for(const commands of [trip,[...trip,step(1057,'later',3)]]){
    const {last}=state(1063,commands).player.wall
    assert.equal(last.entrance,undefined)
    assert.equal(last.outfit,undefined)
  }
  assert.throws(()=>state(1062,[...sign(),step(1062,'bye',6,{ms:60000})]),/时间/)
})
test('不代写、不重复签名，不让换照片或提前结束挪走笔下的合照',()=>{
  for(const [time,action,rev,extra,re] of [
    [1058,'inscribe',4,{topic:'madeup'},/哪段/],
    [1058,'inscribe',4,{topic:'weather',ms:-1},/时间/],
    [1060,'bye',5,{},/写完/],[1060,'clear',5,{},/写完/],
    [1060,'pin',5,{peer:'chengxi',photo:533},/写完/],
    [1061,'inscribe',6,{topic:'outfit'},/不能/]
  ])assert.throws(()=>state(time,[...(time===1058?inside:sign()),step(time,action,rev,extra)]),re)
  assert.throws(()=>state(1062,[...inside,step(1062,'inscribe',4,{topic:'weather'})]),/不能/)
  assert.throws(()=>state(1060,[...inside,step(1060,'open',4)]),/不能/)
  assert.throws(()=>state(1051,[...trip,step(1051,'invite',2)]),/招呼/)
})
test('按实际天气和住址算往返，避开工作、用餐、就寝、草稿约和玩家的下一场见面',()=>{
  const rain=state(1050,hung,1),offer=door.plan(rain)
  assert.equal(E.weather(rain),'雨')
  assert.equal(offer.at-1050,C.duration(C.route(C.doors[C.homes.shen].site,'boli88'),true))
  assert.equal(door.plan(state(1050,hung,3)).at-1050,(offer.at-1050)/2)
  assert.equal(state(1068,trip,1).actors.shen.mode,'ring')
  assert.match(door.plan(state(670,[...album,pin(665,0)])).why,/收工/)
  assert.match(door.plan(state(1125,hung)).why,/饿/)
  assert.match(door.plan(state(1305,hung)).why,/休息/)
  assert.match(door.plan(state(1319,hung)).why,/累/)
  const s=state(1050,hung),a=s.actors.shen
  a.visit={id:'gpt',place:'plaza',at:1078}
  assert.match(door.plan(s).why,/迟到/)
  a.visit=null
  s.actors.gpt.date={place:'pier',at:1068}
  assert.match(door.plan(s).why,/还有约/)
  const invited=state(1052,trip)
  assert.equal(door.conflict(invited,'shen','pier',1078),true)
  assert.equal(door.conflict(invited,'gpt','pier',1069),true)
  assert.equal(door.conflict(invited,'shen','pier',1200),false)
})
test('用实际剩余秒数排笔画。即使一分钟快结束才动笔，日期、图案和收笔也按时序留在卡片内',()=>{
  const H=require('../World/hall-acting')
  for(const icon of ['rain','cloud','sun','coat'])for(const date of ['12月27日 09:45','01月01日 00:01','08月08日 12:00','06月30日 22:00']){
    for(const ms of [0,1,15000,45999,46000,46001,59500,59999,59999+3380]){
      const duration=120-ms/1000
      const {tracks,marks}=H.trace(icon,duration,date)
      assert.equal(tracks.at(-1)[0],duration)
      for(let i=1;i<tracks.length;i++)assert.ok(tracks[i][0]>tracks[i-1][0])
      for(const {a,b,x,y,from,t} of marks){
        assert.ok(from<t&&t<=duration)
        for(const [u,v] of [[a,b],[x,y]]){
          assert.ok(u>25&&u<71&&v>63&&v<87.8)
          const [X,Y]=H.project(u,v)
          assert.ok(X>21&&X<74&&Y>72&&Y<102)
        }
      }
    }
  }
})
test('每位来客有自己的小记号，长短两次落笔留下相同的线，笔尖不会悬停几十秒',()=>{
  const H=require('../World/hall-acting'),seen=new Set(),s=state(1058)
  const signature=({marks})=>marks.map(({a,b,x,y,tone})=>[a,b,x,y,tone])
  for(const id of Object.keys(s.roster)){
    const quick=H.trace('sun',60.001,'12月27日 09:45',id),slow=H.trace('sun',120,'12月27日 09:45',id)
    assert.deepEqual(signature(quick),signature(slow))
    const ink=slow.marks.filter(m=>m.tone==='#166b72')
    assert.ok(ink.length>1)
    seen.add(JSON.stringify(signature({marks:ink})))
    const souvenir=H.souvenir({sky:'晴',date:'12月27日 09:45',back:{by:id,topic:'weather'}})
    assert.equal((souvenir.match(/<path /g)||[]).length,slow.marks.length+1)
    for(const {tracks} of [quick,slow])for(let j=1;j<tracks.length;j++){
      const dt=tracks[j][0]-tracks[j-1][0]
      assert.ok(dt>0&&dt<5,id+' '+dt)
    }
  }
  assert.equal(seen.size,Object.keys(s.roster).length)
})
test('亲自做过饭才写下那道菜和分工，照片本身不等于一起下过厨',()=>{
  const K=require('../tools/kitchen_samples.cjs')
  const actions=JSON.parse(K.pair(1143)).commands
  const s=state(1143,[...actions,K.walk(1120,'boli88'),pin(1130,0),step(1130,'invite',1),
    step(1140,'open',3),step(1140,'inscribe',4,{topic:'weather'})])
  const note=door.hung(s).back.text
  assert.match(note,/清炒时蔬，我掌勺，你泡茶/)
  assert.equal(E.context(E.load(E.save(s)).state,'shen').hallPhoto.note,note)
  assert.doesNotMatch(door.hung(state(1143)).back.text,/清炒时蔬/)
})
