const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')

// Sample the same vertex functions as the offline renderer, without browser rasterization.
const source=['render','front','gait','profile','sleeves','angles'].map(name=>
  fs.readFileSync(path.join(__dirname,'../tools/shen',name+'.js'),'utf8')).join('\n')
const paint=vm.runInNewContext(source+'\ndirectionCell')

// Distances inside the face, across the shoulders and on the belt must not
// change with arm swing. Measurements are in the source painting coordinates.
const checks=[
  ['top',[[589,277,685,240],[555,450,711,450],[575,548,701,548]]],
  ['tunic1',[[462,204,521,204],[388,320,540,320],[430,404,520,404],[493,303,492,410],[414,347,513,406]]],
  ['dress',[[673,290,756,290],[558,502,712,502],[602,610,726,610]]],
  ['tunic3',[[1164,191,1225,191],[1101,330,1240,330],[1131,403,1200,403],[1080,402,1235,405]]],
  ['tunic4',[[269,210,375,210],[236,340,402,340],[243,424,394,424],[261,407,379,471]]]
]
test('小鲸五个视角的头部、肩宽和腰带在整个步态中保持原长，手臂仍独立摆动',()=>{
  const freeArms=[['front',890,661],['frontCuff',658,469],['near',545,871],['nearSleeve',1266,571],['backRight',467,533]]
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
      const [name,x,y]=freeArms[i]
      const [a,b]=layers.get(name)(x,y),[u,v]=project(x,y)
      reach.push(Math.hypot(a-u,b-v))
    }
    assert.ok(Math.max(...reach)-Math.min(...reach)>4,layer)
  }
})
