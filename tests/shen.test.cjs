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

test('游戏眼睑图按三个正面朝向、四帧和两个支撑脚排列',()=>{
  const png=fs.readFileSync(path.join(__dirname,'../World/art/shen_lids.png'))
  assert.equal(png.readUInt32BE(16),3*4*280)
  assert.equal(png.readUInt32BE(20),2*140)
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
