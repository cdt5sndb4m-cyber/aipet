const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')

// Sample the same vertex functions as the offline renderer, without browser rasterization.
const source=['render','front','rear','gait','profile','sleeves','angles','stage'].map(name=>
  fs.readFileSync(path.join(__dirname,'../tools/shen',name+'.js'),'utf8')).join('\n')
const {directionCell:paint,routeCue,routePoint,strideAt,WALK_PERIOD}=vm.runInNewContext(
  source+'\n;({directionCell,routeCue,routePoint,strideAt,WALK_PERIOD})')

test('海滨绕行切换朝向时支撑脚的落点固定，屈膝不拉长腿',()=>{
  const prev=[],angles=new Set()
  let contacts=0
  for(let k=0;k<=WALK_PERIOD*200;k++){
    const p=routeCue(k/200),g=strideAt(p.fraction,p)
    angles.add(p.key*p.dir)
    for(const f of g.feet){
      const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)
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
  assert.equal(angles.size,16)
})

test('目光先转向，头部不随肩膀歪斜，眨眼跨越正面时仍接得上',()=>{
  const cells=[
    [0,'top',465,305,566,305],
    [.5,'pivot0.5',468.5,203.3,526.5,189.5],
    [1,'tunic1',467.6,199,518.4,187.2],
    [1.5,'pivot1.5',1188,198,1220,198],
    [2,'dress',690,298,721,298]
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
  for(let k=0;k<=160;k++){
    const cue=routeCue(5.7+k/100)
    if(cue.key!==4)continue
    const layers=new Map()
    paint({grid(name,area,n,m,fn){layers.set(name,fn)}},cue.fraction,4,(x,y)=>[x,y],cue)
    const fin=layers.get('rearFin')
    const [a,b]=fin(35,408),[c,d]=fin(161,408)
    assert.ok(Math.abs(Math.hypot(a-c,b-d)-126*1519/1013)<1e-6)
    const [x,y]=fin(94,496),[u,v]=layers.get('stalk')(48,0,.5,0)
    assert.ok(Math.hypot(x-u,y-v)<1e-6)
  }
})

test('海滨路线在八个转弯和首尾衔接处保持位置和行走方向连续',()=>{
  for(let k=0;k<=8;k++){
    const a=routePoint(k*1.25-1e-7),b=routePoint(k*1.25+1e-7)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.001)
    assert.ok(Math.cos(b.angle-a.angle)>1-1e-10)
  }
})

test('游戏表情图按六个朝向、八种神态和完整的 24 帧步态排列',()=>{
  const png=fs.readFileSync(path.join(__dirname,'../World/art/shen_lids.png'))
  assert.equal(png.readUInt32BE(16),24*98)
  assert.equal(png.readUInt32BE(20),8*6*56)
})

// Distances inside the face, across the shoulders and on the belt must not
// change with arm swing. Measurements are in the source painting coordinates.
const checks=[
  ['top',[[465,305,566,305],[398,497,626,497],[491,588,548,588],[516,441,491,614]]],
  ['tunic1',[[462,204,521,204],[388,320,540,320],[430,404,520,404],[493,303,492,410],[414,347,513,406]]],
  ['dress',[[673,290,756,290],[558,502,712,502],[602,610,726,610]]],
  ['tunic3',[[1164,191,1225,191],[1101,330,1240,330],[1131,403,1200,403],[1080,402,1235,405]]],
  ['tunic4',[[269,210,375,210],[236,340,402,340],[243,424,394,424],[261,407,379,471]]]
]
test('小鲸五个视角的头部、肩宽和腰带在整个步态中保持原长，手臂仍独立摆动',()=>{
  for(const [i,[layer,pairs]] of checks.entries()){
    const expected=[],reach=[]
    for(let j=0;j<96;j++){
      const layers=new Map()
      paint({grid(name,area,n,m,transform){layers.set(name,transform)}},j/96,i,(x,y)=>[x,y])
      const project=layers.get(layer)
      for(const [k,[ax,ay,bx,by]] of pairs.entries()){
        const [x,y]=project(ax,ay),[u,v]=project(bx,by)
        const d=Math.hypot(x-u,y-v)
        if(!j)expected[k]=d
        assert.ok(Math.abs(d-expected[k])<.001,layer+' pair '+k+' sample '+j+' deviation '+Math.abs(d-expected[k]))
      }
      const [name,x,y]=i===4?['backRight',467,533]:['sleeve',518,861]
      const [a,b]=layers.get(name)(x,y),[u,v]=project(x,y)
      reach.push(Math.hypot(a-u,b-v))
    }
    assert.ok(Math.max(...reach)-Math.min(...reach)>4,layer)
  }
})

test('斜向、转身和侧身时双手保持低于腰带，侧面摆臂与异侧脚同步',()=>{
  for(const key of [0,.5,1,1.5,2,2.5,3,3.5]){
    for(let i=0;i<96;i++){
      const arms=[]
      const fraction=i/96
      paint({grid(name,area,n,m,transform){
        if(name==='sleeve')arms.push(transform)
      }},fraction,key,(x,y)=>[x,y],{key})
      assert.equal(arms.length,key===3.5?1:2)
      for(const [index,at] of arms.entries()){
        const [x,y]=at(521,845),[sx,sy]=at(584,597)
        assert.ok(y>728 && y-sy>154,'wrist too high '+[key,index,i,x,y])
        if(key===2 && i%48===0){
          const g=strideAt(fraction)
          const oppositeFoot=g.feet[index]
          assert.ok((x-sx)*(oppositeFoot.x-g.origin)>0,'same-side march')
        }
      }
    }
  }
})
