'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const A=require('../World/attention')
const B=require('../World/catalog')
const F=require('../World/faces')
const K=require('../World/folk')
const M=require('../World/motion')
const T=require('../World/tailor')
const W=require('../World/identity')
const {contours,poses,fringe}=require('../tools/eyes/rigs.cjs')
const shapes=require('../tools/eyes/lips.cjs')
const cast=B.characters
const actor=id=>W.local(cast[id])
const count=(s,word)=>s.split(word).length-1

test('每幅原画只有一对视线和一条唇线，图集与导出坐标一致',()=>{
  const ids=Object.keys(cast).sort()
  for(const set of [A.roots,A.lips,contours,fringe,shapes])assert.deepEqual(Object.keys(set).sort(),ids)
  assert.equal(poses.length,A.columns+1)
  for(const [png,layout] of [['cast_eyes',A],['cast_lips',A.mouth]]){
    const file=fs.readFileSync(path.resolve(__dirname,'../World/art',png+'.png'))
    assert.equal(file.toString('ascii',1,4),'PNG')
    assert.equal(file.readUInt32BE(16),layout.width*layout.columns)
    assert.equal(file.readUInt32BE(20),layout.height*ids.length)
    assert.equal(file[25],6)
  }
  for(const [i,id] of A.roster.entries()){
    const person=actor(id),dressed=T.fit(person,{coat:5,bottom:6,shoes:3},F)
    for(const who of [person,dressed]){
      for(const task of ['wait','chat','dine','write']){
        const svg=M.draw(who,{task,partner:'visitor'})
        assert.equal(count(svg,'data-attention="'+id+'"'),1,id+' '+task)
        assert.equal(count(svg,'data-speech="'+id+'"'),1,id+' '+task)
        assert.ok(svg.includes('href="cast_eyes.png" y="'+(-i*A.height)+'"'))
        assert.ok(svg.includes('href="cast_lips.png" y="'+(-i*A.mouth.height)+'"'))
      }
    }
    assert.doesNotMatch(K.illustration(id),/cast_eyes|cast_lips/)
    assert.ok(!W.local({...cast[id],picture:'external.png'}))
  }
  for(const key of ['custom','__proto__','toString','x" <style>']){
    assert.equal(A.eyes(key),'')
    assert.equal(A.speech(key),'')
  }
})

test('两人对坐时共用一张桌的节拍，转身和造型不会改动两人进食顺序',()=>{
  const pair=[actor('shen'),actor('gpt')]
  const before=JSON.stringify(pair)
  const clocks=svg=>[...svg.matchAll(/--beat:-(\d+)ms;--meal:(\d+)ms/g)].map(m=>m.slice(1).map(Number))
  const meal=M.windowSeat(...pair,'dine')
  const times=clocks(meal)
  assert.equal(times.length,2)
  const [[t,d],[v,l]]=times
  assert.equal(d,l)
  assert.ok(d>=16700&&d<=19900)
  assert.equal(Math.abs(t-v),Math.round(d*.245))
  assert.deepEqual(clocks(M.windowSeat(pair[1],pair[0],'dine')),times.slice().reverse())
  assert.deepEqual(clocks(M.draw(pair[0],{task:'dine',spot:'seat1',partner:pair[1].id,left:true})),[times[0]])
  assert.equal(count(meal,'class="bay-spoon"'),2)
  assert.equal(count(meal,'class="bay-rice"'),2)
  assert.equal(count(meal,'data-grip="wrist"'),2)
  assert.equal(count(meal,'data-regard="partner"'),2)
  assert.equal(count(meal,'class="bay-facing" transform="translate(100 0) scale(-1 1)"'),1)
  const chat=M.windowSeat(...pair,'chat')
  assert.equal(count(chat,'class="bay-answer"'),2)
  assert.equal(count(chat,'wear-tableware.png'),2)
  assert.ok(!/class="bay-spoon"|bay-leg-|bay-say/.test(chat),'hands rest on the table')
  assert.deepEqual([...chat.matchAll(/--beat:-(\d+)ms/g)].map(m=>+m[1]),[0,1800])
  const clips=[...(meal+chat).matchAll(/<clipPath id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(clips).size,clips.length)
  assert.equal(JSON.stringify(pair),before)
})

test('街坊和玩家沿用自己的脸和衣袖，勺子的接触位置随人物变化',()=>{
  const actors=[...Array.from({length:20},(_,i)=>({id:'npc'+i,...F.staffLook(i)})),
    ...['supply3','city124'].map(id=>({id,...F.staffLook(3)})),
    ...Array.from({length:18},(_,i)=>({id:'player',look:{...F.wardrobe,frame:i%3,shape:i%3},coat:i%6}))]
  const contacts=new Set()
  for(const p of actors){
    const svg=M.draw(p,{task:'dine',spot:'seat0',partner:'guest"><style>'})
    assert.ok(!/NaN|undefined|guest|cast_lips|cast_eyes/.test(svg))
    assert.ok(svg.includes('class="bay-spoon"')&&svg.includes('data-grip="cuff"'))
    const point=svg.match(/data-lips="([\d.]+) ([\d.]+)"/)
    const center=K.design(p)?.mouthX??50
    assert.ok(point&&+point[2]>25&&+point[2]<36,p.id)
    assert.equal(+point[1],50+(center-50)*.518,p.id)
    contacts.add(point[2])
  }
  assert.ok(contacts.size>8)
})

test('两套街坊原图在眼镜内眨眼，张嘴与餐具用同一处原图坐标',()=>{
  const marks=require('../tools/eyes/residents.cjs')
  const spec=A.neighbors
  assert.equal(spec.columns+1,poses.length)
  for(const rows of [spec.marks,marks.eyes,marks.colors,marks.lips])assert.equal(rows.length,32)
  assert.deepEqual(Object.keys(marks.resting),['5','11','18'])
  assert.equal(Object.keys(marks.lenses).length,6)
  for(const [name,layout] of [['eyes',spec],['lips',spec.mouth]]){
    const file=fs.readFileSync(path.resolve(__dirname,'../World/portraits/folk-'+name+'.png'))
    assert.equal(file.toString('ascii',1,4),'PNG')
    assert.equal(file.readUInt32BE(16),layout.width*layout.columns)
    assert.equal(file.readUInt32BE(20),layout.height*spec.marks.length)
    assert.equal(file[25],6)
  }
  for(const [row,[x,y,mx,my]] of spec.marks.entries()){
    const [left,right]=marks.eyes[row]
    assert.ok(left[0]<x&&x<right[0]&&Math.abs(mx-x)<10&&my>y+34)
    for(const [cx,cy,r,outer,oy,inner,iy,high,low] of [left,right]){
      assert.ok([cx-r,cx+r,outer,inner].every(px=>Math.abs(px-x)<spec.width/2-5))
      assert.ok([cy-r,cy+r,oy,iy,high,low].every(py=>Math.abs(py-y)<spec.height/2-5))
    }
    const film=A.resident(row)
    assert.ok(film.includes('href="folk-eyes.png" y="'+(-row*spec.height)+'"'))
    assert.ok(film.includes('href="folk-lips.png" y="'+(-row*spec.mouth.height)+'"'))
    assert.ok(film.includes('data-attention="folk'+row+'" transform="translate('+(x-104)+' '+(y-42)+')"'))
    assert.ok(film.includes('data-speech="folk'+row+'" transform="translate('+(mx-42)+' '+(my-30)+')"'))
  }
  for(const row of [-1,32,NaN,2.1,'x"><style>','__proto__'])assert.equal(A.resident(row),'')
  assert.doesNotMatch(A.resident(7,'visitor"><style>'),/visitor|<style>/)
})

test('街坊各自眨眼，静态卡片不挂动态图，端菜、找零和对坐有各自的视线',()=>{
  const people=Array.from({length:32},(_,n)=>({id:'city'+n,...F.staffLook(n)}))
  const unique=new Set()
  const identities=new Set()
  for(const p of people){
    const k=K.design(p)
    unique.add(k.index)
    const serve=M.draw(p,{task:'serveDish',spot:'seat0',partner:'customer'})
    assert.match(serve,/data-regard="tray"/)
    assert.equal(count(serve,'data-attention="folk'+k.index+'"'),1)
    assert.equal(count(serve,'data-speech="folk'+k.index+'"'),1)
    assert.doesNotMatch(F.draw(p,true),/folk-(eyes|lips)/)
    assert.match(M.draw(p,{task:'serve',spot:'till'}),/data-regard="counter"/)
    assert.match(M.draw(p,{task:'chat',spot:'seat1',partner:'player'}),/data-regard="partner"/)
  }
  assert.equal(unique.size,32)
  for(let i=0;i<1701;i++){
    const face=K.design({id:'city'+i})
    const phase=face.head.match(/--stagger:-(\d+)ms/)[1]
    identities.add(phase)
  }
  assert.equal(identities.size,1701)
  const who={id:'supply2',...F.staffLook(2)}
  assert.match(M.draw(who,{task:'carry'}),/data-regard="tray"/)
  assert.match(M.draw(who,{task:'approach',carryMeal:false}),/data-regard=""/)
})

test('赴约、等位、吃饭和转为聊天时，老城街坊保留身上的同一套衣服',()=>{
  const E=require('../World/session'),C=E.city
  const {lunch}=require('../tools/meal_samples.cjs')
  const save=lunch()
  const looks=new Set()
  for(let style=0;style<T.styles.length;style++){
    const wardrobe={style,tint:1,receipts:[]}
    const suit=T.wear(wardrobe,'晴','social').suit
    looks.add([suit.coat,suit.bottom,suit.shoes].join('-'))
  }
  assert.equal(looks.size,T.styles.length)
  for(const [early,late,ids] of [[1037,1051,[1,3]],[1178,1192,[11,17]],[1207,1218,[19,5]]]){
    const before=E.load(save.at(early,false)).state,after=E.load(save.at(late,false)).state
    for(const ix of ids){
      const n=C.staff[ix],a=E.daily.status(before,n),b=E.daily.status(after,n)
      assert.ok(['wait','dine'].includes(a.task))
      assert.equal(b.task,'chat')
      assert.equal(b.spot,a.spot)
      const style=E.dressing.current(before,n.id)
      assert.equal(style.occasion,'social')
      assert.deepEqual(E.dressing.current(after,n.id),style)
    }
  }
})

test('住户名片跟随跨区通勤和邻里做客，原住处不重复生成一个人',()=>{
  const E=require('../World/session'),G=E.groceries,transit=G.transit
  const s=E.create(1,0,0,0)
  E.daily.setup(s)
  const line=transit.links[0],ix=line.worker.ix%27
  const resident=()=>G.resident(s,line.from,ix,E.weather(s)==='雨')
  const data=transit.snapshot(s.groceries)
  const {there}=transit.shifts(E.weather(s)==='雨',data)[line.id]
  E.advance(s,there.since)
  const out=resident()
  assert.equal(out.site,null)
  assert.equal(out.task,out.mode==='walk'?'approach':'wait')
  assert.equal(out.spot,null)
  E.advance(s,there.until+12)
  const rain=E.weather(s)==='雨'
  const onsite=G.local(s,line.to,rain).find(p=>p.id===line.worker.id)
  assert.equal(onsite.site,line.friend.site)
  assert.deepEqual(resident(),onsite)
  assert.ok(!G.local(s,line.from,rain).find(p=>p.id===onsite.id).site)
  E.advance(s,2509)
  const guest=G.resident(s,2,11,false),host=G.resident(s,2,16,false)
  assert.equal(guest.room,host.room)
  assert.equal(guest.visiting,true)
  assert.equal(guest.partner,host.id)
  assert.equal(guest.task,'dine')
  assert.notEqual(guest.home,guest.site)
})

test('同城居民在厨房、餐桌与拜访期间保留出发时的衣装',()=>{
  const G=require('../World/groceries')
  const base={id:'city19',ix:19,...F.staffLook(0),home:'villa'}
  const dress=state=>{
    const p=G.dress({...base,...state},{sky:'晴',bits:0})
    return [p.coat,p.look.bottom,p.look.shoes]
  }
  const cooking=dress({mode:'cook',site:'villa'})
  for(const partner of [null,'city8'])assert.deepEqual(dress({mode:'meal',site:'villa',partner}),cooking)
  assert.deepEqual(dress({mode:'walk',visitRoom:'room42'}),dress({mode:'meal',visiting:true,site:'others'}))
})

test('食堂正反向端盘、聊天及吃面都保留衣服、家具和原图上的视线',()=>{
  const V=require('../World/venue')
  const person=T.fit({id:'npc5',...F.staffLook(5)},{coat:2,dye:1,bottom:2,hem:3,shoes:0,sole:0},F,true)
  const tray=V.portrait(person,{site:'tushu20',spot:'tray0',task:'serveDish',dish:'番茄面',portions:3},823)
  assert.match(tray,/data-regard="tray"/)
  assert.equal(count(tray,'data-grasp="tray"'),2)
  assert.match(tray,/wear-service\.png/)
  assert.doesNotMatch(tray,/wear-sleeves\.png/)
  for(const pos of [0,1]){
    const personView=V.portrait(person,{site:'tushu20',spot:'seat'+pos,task:'chat',partner:'npc19',dish:'番茄面',portions:2},1218)
    assert.equal(personView.includes('class="bay-facing" transform="translate(100 0) scale(-1 1)"'),!!pos)
    assert.match(personView,/class="bay-furniture"/)
    assert.match(personView,/data-attention="folk5"/)
    assert.equal(count(personView,'class="bay-answer"'),1)
    assert.ok(!/NaN|undefined/.test(personView))
  }
})

test('社区服的街坊沿用出门吃饭时的搭配，入座前后沿用同一张脸',()=>{
  const town=require('../server/town.cjs')
  const s=town.fresh(town.wall(0)),visitor={site:'tushu20',goods:[],cash:0,fashion:true}
  town.advance(s,town.wall(528))
  const journey=s.people.find(p=>p.mode==='walk'&&p.plan==='meal')
  assert.ok(journey)
  const id=journey.id,end=journey.next
  const get=()=>town.snapshot(s,visitor).people.find(p=>p.id===id)
  const before=get()
  town.advance(s,town.wall(end+1))
  const atTable=get()
  assert.equal(atTable.mode,'meal')
  assert.equal(before.coat,atTable.coat)
  assert.deepEqual(before.look,atTable.look)
  assert.equal(K.design(before).index,K.design(atTable).index)
})
