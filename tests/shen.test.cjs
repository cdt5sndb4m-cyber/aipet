const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')

const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)
// Sample the same vertex functions as the offline renderer, without browser rasterization.
const source=['render','front','rear','gait','profile','sleeves','greeting','port','costume','angles','stage'].map(name=>
  fs.readFileSync(path.join(__dirname,'../tools/shen',name+'.js'),'utf8')).join('\n')
const {directionCell:paint,routeCue,routePoint,strideAt,bodices,WALK_PERIOD,greetingAt,dutyAt,ledgerChange,workPose}=vm.runInNewContext(
  source+'\n;({directionCell,routeCue,routePoint,strideAt,bodices,WALK_PERIOD,greetingAt,dutyAt,ledgerChange,workPose})')

test('海滨绕行切换朝向时支撑脚的落点固定，屈膝不拉长腿',()=>{
  const prev=[],angles=new Set()
  let contacts=0
  for(let k=0;k<=WALK_PERIOD*200;k++){
    const p=routeCue(k/200),g=strideAt(p.fraction,p)
    angles.add(p.key*p.dir)
    for(const f of g.feet){
      assert.ok(Math.abs(distance(f.hip,f.knee)-313)<1e-6,'thigh at '+k)
      assert.ok(Math.abs(distance(f.knee,f.ankle)-Math.hypot(67,273))<1e-6,'shin at '+k)
      // Mirroring swaps the source legs. Track the physical foot through the turn.
      const id=f.leg^(p.dir<0?1:0)
      const [x,y]=p.foot(f,g.origin)
      const point=f.contact==='air'?null:[x*p.dir+p.root.x,y+p.root.y]
      if(point&&prev[id]){
        assert.ok(distance(point,prev[id])<.001,'support leg '+id+' at '+k)
        contacts++
      }
      prev[id]=point
    }
  }
  assert.ok(contacts>2000)
  assert.equal(angles.size,24)
})

// These landmarks belong to the skull, not the moving pupils, hair tips or
// hem. Measure translation separately from roll, relative to the walking line.
const skull=[
 ['top',515.5,305],
 ['tunic15',370,201],
 ['tunic30',497.5,196.4],
 ['tunic45',493,193],
 ['tunic60',470.7,203],
 ['tunic75',1216,198],
 ['dress',715,300],
 ['tunic105',540,187],
 ['tunic120',1194,191],
 ['tunic135',365,194],
 ['tunic150',1117,192],
 ['tunic165',318,191],
 ['tunic180',419,191]
]
function landmark(cue){
  const [name,x,y]=skull[cue.key/15]
  let at
  paint({grid(id,b,n,m,fn){if(id===name)at=fn}},cue.fraction,cue.key,(x,y)=>[x,y],{...cue,face:null})
  return at(x,y)
}
const span=a=>Math.max(...a)-Math.min(...a)
test('核单时笔尖随纸页移动，抬箱先握紧，放稳后松手，双脚全程踩地',()=>{
  const xy=(x,y)=>[x,y]
  const head=[],heights=[],nib=[]
  for(const handling of [false,true])for(let k=0;k<480;k++){
    const cue=dutyAt(k/480*(handling?3.2:4.8),handling),g=cue.gait
    for(const f of g.feet){
      assert.equal(f.lift,0)
      assert.equal(f.pitch,0)
      assert.equal(f.at[1],0)
      assert.ok(Math.abs(distance(f.hip,f.knee)-313)<1e-5)
    }
    const item=workPose(g,xy)
    if(handling){
      const {lift,release}=g.work
      if(lift>.01)assert.equal(release,0)
      heights.push(item(627,718)[1])
      for(const side of [-1,1]){
        const hand=workPose(g,xy,false,side),x=627+side*270
        const gap=distance(hand(x,738),item(x,738))
        if(!release)assert.ok(gap<1e-6)
        if(release>.98)assert.ok(gap>58)
      }
      assert.ok(Math.abs(distance(item(357,718),item(897,718))/540-(.47+.025*lift))<1e-6)
    }else{
      const pen=workPose(g,xy,true),n=pen(602,643)
      const {nibX,nibY}=g.work
      assert.ok(distance(n,item(nibX,nibY))<1e-6)
      assert.ok(Math.abs(distance(pen(481,449),n)-.443*Math.hypot(121,194))<1e-6)
      if(nibY>=640){assert.ok(nibY<=648);nib.push(nibX)}
    }
    let top
    g.face=null
    paint({quad(){},grid(name,b,n,m,fn){if(name==='top')top=fn}},cue.fraction,0,xy,cue)
    const left=top(458,305),right=top(574,305)
    assert.ok(Math.abs(right[1]-left[1])<1e-5)
    head.push(top(515,305)[0])
  }
  assert.ok(span(head)<3.1)
  assert.ok(span(nib)>65)
  assert.ok(span(heights)>120)
  assert.ok(ledgerChange(.1).gait.work.empty)
  assert.ok(ledgerChange(3.9).gait.work.empty)
  assert.ok(!ledgerChange(1.8).gait.work.empty)
})
test('直走时头部横移小于两个图集像素，保持落脚起伏和躯干承重',()=>{
  const scale=.574*280/768
  for(let k=0;k<skull.length;k++){
    const points=Array.from({length:240},(_,j)=>landmark({key:k*15,fraction:j/240}))
    assert.ok(span(points.map(p=>p[0]))*scale<2,'lateral drift at '+k*15)
    assert.ok(span(points.map(p=>p[1]))*scale>2,'lost vertical settling at '+k*15)
  }
  const gait=Array.from({length:24},(_,j)=>strideAt(j/24))
  assert.ok(span(gait.map(g=>g.hipShift))>4*span(gait.map(g=>g.neckShift)))
})

test('绕行中每个朝向内头部不跟着转弯提前量左右摆动，转向时视线不回跳',()=>{
  let previous,faceX
  const seen=new Set()
  let section=[]
  for(let j=0;j<=1440;j++){
    const cue=routeCue(j/120-1.8),view=cue.key*cue.dir
    const x=cue.dir*landmark(cue)[0]
    if(view!==previous){
      if(Math.abs(previous)<=90&&Math.abs(view)<=90){
        assert.ok(x>=faceX-1,'reverse snap at '+view)
        assert.ok((x-faceX)*.574*280/768<9,'large face displacement at '+view)
      }
      section=[]
      previous=view
      seen.add(view)
    }
    section.push(x)
    assert.ok(span(section)*.574*280/768<2,'turn drift at '+view)
    faceX=x
  }
  assert.equal(seen.size,24)
})

test('目光先转向，头部不随肩膀歪斜，眨眼跨越正面时仍接得上',()=>{
  const cells=[
    [0,'top',465,305,566,305],
    [15,'tunic15',338,202,402,201],
    [30,'tunic30',468.5,203.3,526.5,189.5],
    [45,'tunic45',467.6,199,518.4,187.2],
    [60,'tunic60',470.7,202.7,508,202.7],
    [75,'tunic75',1188,198,1220,198],
    [90,'dress',690,298,721,298]
  ]
  for(const [key,name,x,y,u,v] of cells){
    const rolls=[]
    for(let j=0;j<96;j++){
      const layers=new Map()
      const phase=j/96
      paint({grid(id,b,n,m,fn){layers.set(id,fn)}},phase,key,(x,y)=>[x,y],{
        key,lead:Math.sin(phase*6.28),turn:Math.cos(phase*6.28),between:.19*Math.cos(phase*12.56)
      })
      const at=layers.get(name)
      const [a,b]=at(x,y),[c,d]=at(u,v)
      rolls.push(180/Math.PI*Math.atan2(d-b,c-a))
    }
    assert.ok(Math.max(...rolls)-Math.min(...rolls)<.5,'head roll '+key)
    assert.ok(Math.max(...rolls.map(Math.abs))<2.6,'eye line '+key)
  }
  const p=routeCue(10.8),q=routeCue(11.59),r=routeCue(0)
  assert.ok(p.face.x<-.7&&p.face.smile===0)
  assert.ok(q.face.close>.99&&q.face.smile>.9&&q.nod>0)
  assert.ok(r.face.close===0&&r.face.smile>.9)
  assert.equal(routeCue(2.35).face.smile,0)
  for(const field of ['x','y','smile','close']){
    assert.ok(Math.abs(routeCue(12-1e-6).face[field]-r.face[field])<.001)
  }
})

test('转身时两片尾鳍保持原宽，尾柄扫过背面后仍连在鳍根',()=>{
  const seen=new Set()
  let prior
  for(let k=0;k<=540;k++){
    const cue=routeCue(3.64+k/100)
    if(cue.key<135)continue
    seen.add(cue.key*cue.dir)
    const layers=new Map()
    paint({grid(name,area,n,m,fn){layers.set(name,fn)}},cue.fraction,cue.key,(x,y)=>[x,y],cue)
    const fin=layers.get('rearFin')
    const [a,b]=fin(35,408),[c,d]=fin(161,408)
    assert.ok(Math.abs(Math.hypot(a-c,b-d)-126*1519/bodices[cue.key].foot)<1e-6)
    const [x,y]=fin(94,496),[u,v]=layers.get('stalk')(48,0,.5,0)
    assert.ok(Math.hypot(x-u,y-v)<1e-6)
    if(prior)assert.ok(Math.hypot(x*cue.dir-prior[0],y-prior[1])<32,'tail jumped at '+k)
    prior=[x*cue.dir,y]
  }
  assert.equal(seen.size,7)
})

test('海滨路线在八个转弯和首尾衔接处保持位置和行走方向连续',()=>{
  for(let k=0;k<=8;k++){
    const a=routePoint(k*1.25-1e-7),b=routePoint(k*1.25+1e-7)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.001)
    assert.ok(Math.cos(b.angle-a.angle)>1-1e-10)
  }
})

test('游戏表情图按八个朝向、八种神态和完整的 24 帧步态排列',()=>{
  const png=fs.readFileSync(path.join(__dirname,'../World/art/shen_lids.png'))
  assert.equal(png.readUInt32BE(16),24*70)
  assert.equal(png.readUInt32BE(20),8*8*35)
})

// Distances inside the face, across the shoulders and on the belt must not
// change with arm swing. Measurements are in the source painting coordinates.
const checks=[
  ['top',[[465,305,566,305],[398,497,626,497],[491,588,548,588],[516,441,491,614]]],
  ['tunic45',[[462,204,521,204],[388,320,540,320],[430,404,520,404],[493,303,492,410],[414,347,513,406]]],
  ['dress',[[673,290,756,290],[558,502,712,502],[602,610,726,610]]],
  ['tunic120',[[1164,191,1225,191],[1101,330,1240,330],[1131,403,1200,403],[1080,402,1235,405]]],
  ['tunic165',[[269,210,375,210],[236,340,402,340],[243,424,394,424],[261,407,379,471]]],
  ['tunic135',[[309,175,406,175],[302,318,405,318],[307,419,409,419]]],
  ['tunic180',[[382,206,448,206],[349,330,495,330],[342,404,505,404]]]
]
test('小鲸七个视角的头部、肩宽和腰带在整个步态中保持原长，手臂仍独立摆动',()=>{
  for(const [i,[layer,pairs]] of checks.entries()){
    const expected=[],reach=[]
    for(let j=0;j<96;j++){
      const layers=new Map()
      paint({grid(name,area,n,m,transform){layers.set(name,transform)}},j/96,[0,45,90,120,165,135,180][i],(x,y)=>[x,y])
      const project=layers.get(layer)
      for(const [k,[ax,ay,bx,by]] of pairs.entries()){
        const [x,y]=project(ax,ay),[u,v]=project(bx,by)
        const d=Math.hypot(x-u,y-v)
        if(!j)expected[k]=d
        assert.ok(Math.abs(d-expected[k])<.001,layer+' pair '+k+' sample '+j+' deviation '+Math.abs(d-expected[k]))
      }
      const [name,x,y]=layer==='tunic165'?['backRight165',467,533]:layer==='tunic180'?['right180',573,531]:['sleeve',518,861]
      const [a,b]=layers.get(name)(x,y),[u,v]=project(x,y)
      reach.push(Math.hypot(a-u,b-v))
    }
    assert.ok(Math.max(...reach)-Math.min(...reach)>4,layer)
  }
})

test('斜向、转身和侧身时双手保持低于腰带，侧面摆臂与异侧脚同步',()=>{
  for(let key=0;key<=150;key+=15){
    for(let i=0;i<96;i++){
      const arms=[]
      const fraction=i/96
      paint({grid(name,area,n,m,transform){
        if(name==='sleeve')arms.push(transform)
      }},fraction,key,(x,y)=>[x,y],{key})
      assert.equal(arms.length,key>=135?1:2)
      for(const [index,at] of arms.entries()){
        const [x,y]=at(521,845),[sx,sy]=at(584,597)
        assert.ok(y>728 && y-sy>154,'wrist too high '+[key,index,i,x,y])
        if(key===90 && i%48===0){
          const g=strideAt(fraction)
          const oppositeFoot=g.feet[index]
          assert.ok((x-sx)*(oppositeFoot.x-g.origin)>0,'same-side march')
        }
      }
    }
  }
})

test('收步先落稳一只脚，站定挥手期间两只鞋都留在原地，再从相同的步态接回去',()=>{
  for(const other of [false,true]){
    let prev=[],contacts=0
    for(let n=0;n<=360;n++){
      const t=n/100,{gait:g,depth}=greetingAt(t,other)
      for(const f of g.feet){
        const at=f.at??[f.leg?54:-54,f.x-g.origin]
        const support=f.contact!=='air'&&[at[0],depth+at[1]]
        if(support&&prev[f.leg]){
          assert.ok(distance(prev[f.leg],support)<.0001,'sliding at '+[t,other,f.leg])
          contacts++
        }
        prev[f.leg]=support
        if(t>=.6&&t<=3){
          assert.ok(support)
          assert.equal(f.lift,0)
          assert.ok(Math.abs(f.sole[1]-f.lane-1517)<1e-6)
          assert.equal(f.pitch,0)
          assert.ok(Math.abs(at[1])<1e-5)
        }
      }
      assert.ok(Math.abs(g.head)<.25)
      assert.ok(Math.abs(g.neckShift)<3.11)
    }
    assert.ok(contacts>580)
    for(const t of [0,3.6]){
      const {gait:g}=greetingAt(t,other)
      const base=strideAt((other?.5:0)+(t?1:0))
      for(const key of ['settle','head','lean','neckLift','swing','hipShift','neckShift','drag']){
        assert.ok(Math.abs(g[key]-base[key])<1e-7,key)
      }
      assert.deepEqual(g.feet,base.feet)
    }
  }
})

test('先屈肘露出掌心，再点头弯眼笑，左右脚换位不改变挥手的一侧',()=>{
  const xs=[],heights=[]
  for(let n=0;n<=72;n++){
    const t=n/20
    const normal=greetingAt(t),other=greetingAt(t,true)
    if(n>=12&&n<=60){
      assert.equal(JSON.stringify(normal.gait.feet.map(f=>f.at)),JSON.stringify(other.gait.feet.map(f=>f.at)))
      for(const key of ['settle','lean','head','wind','neckLift','drag','swing'])
        assert.ok(Math.abs(normal.gait[key]-other.gait[key])<1e-6,'mismatch '+[n,key])
    }
    const g=normal.gait
    if(n===22){assert.equal(g.face.close,1);assert.ok(g.face.smile>.8)}
    if(n===26){assert.ok(g.face.close<.2);assert.ok(g.face.smile>.8)}
    const layers=new Map()
    g.face=null
    paint({grid(name,b,n,m,project){layers.set(name,project)}},normal.fraction,0,(x,y)=>[x,y],normal)
    assert.equal(layers.has('salute'),!!g.wave.palm)
    if(t>=1.1&&t<=2.25){
      const finger=layers.get('salute')(1170,22)
      const wrist=layers.get('salute')(1166,310)
      const elbow=layers.get('salute')(1166,745)
      assert.ok(finger[0]<-180&&finger[1]<wrist[1]&&wrist[1]<elbow[1],'arm order '+t)
      assert.ok(Math.abs(distance(elbow,wrist)-139)<1,'forearm length '+t)
      assert.ok(Math.abs(distance(wrist,finger)-114)<1,'finger length '+t)
      xs.push(finger[0])
    }
    heights.push(layers.get('top')(514,308)[1])
  }
  assert.ok(Math.max(...xs)-Math.min(...xs)>100)
  assert.ok(heights[22]>heights[30]+7)
})
