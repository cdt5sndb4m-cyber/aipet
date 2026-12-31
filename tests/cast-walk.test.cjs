const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const M=require('../World/motion')
const A=require('../World/attention')
const W=require('../World/cast-walk')
const G=require('../World/cast-guides')
const C=require('../World/catalog')
const F=require('../World/faces')
const I=require('../World/identity')
const T=require('../World/tailor')
const actors=[...Object.keys(C.stars).filter(id=>id!=='shen'),...C.sisters.map(p=>p.id)]
const person=id=>I.local(C.characters[id])

test('十位原装和小千的两位妹妹使用各自的四张角度画稿和正面立绘，镜像只在左转时发生',()=>{
  assert.equal(actors.length,12)
  assert.deepEqual(Object.keys(G).sort(),actors.slice().sort())
  assert.equal(W.has('shen'),false)
  assert.equal(W.has('constructor'),false)
  assert.equal(M.directional('shen'),true)
  assert.equal(M.directional('npc0'),false)
  for(const id of actors){
    assert.ok(M.directional(id))
    const png=fs.readFileSync(path.join(__dirname,'../World/ensemble',id+'_angles.png'))
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1024,1536,6])
    assert.equal(G[id].length,4)
    for(const [heading] of M.angles){
      const html=M.draw(person(id),{mode:'walk',heading})
      assert.ok(html.includes('data-stride="'+id+'" data-facing="'+heading+'" data-camera="'+heading+'"'))
      assert.ok(html.includes('data-painting="'+id+'"'))
      assert.doesNotMatch(html,/shen_(walk|hello|lids)|NaN|undefined/)
      if(!heading){
        assert.doesNotMatch(html,/_angles.png/)
        continue
      }
      const cell=Math.abs(heading)-1
      assert.ok(html.includes('href="'+id+'_angles.png" x="'+(-(cell%2)*512)+'" y="'+(-Math.floor(cell/2)*768)+'"'))
      assert.equal((html.match(/data-limb=/g)||[]).length,2)
      assert.equal((html.match(/data-joint="(?:thigh|shin|shoe)[01]"/g)||[]).length,6)
      for(const part of ['trail','back','cloth','head','chest'])assert.ok(html.includes('data-joint="'+part+'"'))
      assert.equal(html.includes('data-joint="axe"'),id==='grok')
      assert.equal(html.includes('data-joint="hand"'),!!G[id][cell].held)
      assert.equal(html.includes('feFuncA'),id==='gpt')
    }
  }
})

test('步幅、膝盖和衣摆按各自节拍运行，转向时姿态连续且支撑脚匀速',()=>{
  const periods=new Set(),poses=new Set()
  for(const id of actors){
    const html=M.draw(person(id),{task:'approach'})
    periods.add(html.match(/--cast-period:(\d+)ms/)[1])
    poses.add(W.frame(id,2,.25).shoe1)
    for(let camera=1;camera<=4;camera++){
      const rest=W.frame(id,camera,0),pass=W.frame(id,camera,.25)
      assert.deepEqual(W.frame(id,camera,1),rest)
      for(const joint of ['head','cloth','trail','shin1','shoe1','thigh1'])assert.notEqual(rest[joint],pass[joint],id+' '+joint)
      if(G[id][camera-1].held)assert.notEqual(rest.hand,pass.hand)
      if(camera!==4)assert.deepEqual(W.frame(id,-camera,.5),rest)
      const pos=t=>W.solve(id,camera,t,0).ankle
      const a=pos(0),b=pos(.25),c=pos(.5)
      assert.ok(Math.abs(a[0]+c[0]-2*b[0])<1e-5)
      assert.ok(Math.abs(a[1]+c[1]-2*b[1])<1e-5)
      assert.ok(pos(.785)[1]<b[1]-10)
      for(let i=0;i<24;i++){
        const pose=W.frame(id,camera,i/24)
        assert.doesNotMatch(JSON.stringify(pose),/Infinity|NaN|undefined/)
        for(let j=0;j<2;j++){
          const {hip,knee,ankle}=W.solve(id,camera,i/24,j)
          assert.ok(hip[1]<knee[1]&&knee[1]<ankle[1])
          assert.ok(ankle[0]>70&&ankle[0]<438)
        }
      }
    }
  }
  assert.equal(periods.size,actors.length)
  assert.equal(poses.size,actors.length)
})

test('支撑脚抬起和落地的瞬间，左右脚踝在四个机位的速度都连续',()=>{
  const dt=1e-6
  for(const id of actors)for(let n=1;n<=4;n++)for(const leg of [0,1]){
    for(const t of [0,.57]){
      const [a,b,c]=[-1,0,1].map(k=>W.solve(id,n,(1+t+k*dt-leg*.5)%1,leg).ankle)
      const dv=Math.hypot(...a.map((v,j)=>(v+c[j]-2*b[j])/dt))
      assert.ok(dv<.02,id+' '+[n,leg,t,dv])
    }
    for(const h of n===4?[n]:[n,-n]){
      const poses=new Set()
      for(let k=0;k<120;k++){
        const pose=W.frame(id,h,k/120)
        assert.doesNotMatch(JSON.stringify(pose),/Infinity|NaN|undefined/)
        poses.add(pose['shoe'+leg])
      }
      assert.equal(poses.size,120,id+' '+[h,leg])
    }
  }
})

test('侧身和斜前方共享正面眨眼节拍，闭眼笑角色沿用自己的眼神，背对镜头不画眼睛',()=>{
  const clocks=new Set()
  for(const id of actors){
    const timing=A.blinkTiming(id)
    clocks.add(timing)
    assert.match(timing,/^--pulse:[\d.]+s;--stagger:-\d+ms$/)
    for(const [heading] of M.angles){
      const html=M.draw(person(id),{mode:'walk',heading})
      assert.equal(html.split(timing).length,3,id+' '+heading)
      const side=html.slice(html.indexOf('class="cast-side"'))
      const n=Math.abs(heading)
      if(n!==1&&n!==2){
        assert.doesNotMatch(side,/data-lids|cast_eyes/)
        continue
      }
      const eye=G[id][n-1].eyes
      assert.ok(side.includes('data-lids="'+id+'"'))
      if(['qwen','claude'].includes(id)){
        assert.equal(eye.film.length,3-n)
        const source='href="cast_eyes.png" y="'+(-A.roster.indexOf(id)*A.height)+'"'
        assert.equal(side.split(source).length-1,3-n)
      }else{
        assert.doesNotMatch(side,/cast_eyes/)
        assert.equal(eye.marks.length,3-n)
        for(const key of ['cast-lowering','cast-shut'])assert.equal(side.split(key).length-1,3-n)
        for(const mark of eye.marks)assert.ok(side.includes(mark.at(-1)))
      }
    }
  }
  assert.equal(clocks.size,actors.length)
})

test('后发、头饰、换装、来访者以及工作道具都保留原来的造型',()=>{
  const state={task:'approach',heading:2}
  for(const id of actors){
    const p=person(id),signature=T.signature(id)
    const suit=Object.fromEntries(T.slots.map((k,i)=>[k,signature[i]]))
    const normal=T.fit(p,suit,F)
    assert.match(M.draw(normal,state),/data-stride=/)
    for(const key of T.slots){
      const value=T.goods.find(g=>g.key===key&&g.index!==suit[key]).index
      assert.doesNotMatch(M.draw(T.fit(p,{...suit,[key]:value},F),state),/data-stride=/)
    }
    for(const change of [{rearHair:2},{ornament:1},{custom:true},{picture:true},{id:'visitor'}]){
      assert.doesNotMatch(M.draw({...normal,...change},state),/data-stride=/)
    }
    for(const task of ['chat','wait','dine','cook','pour','carry','write']){
      assert.doesNotMatch(M.draw(p,{task}),/data-stride=/)
    }
  }
})

test('室内转弯沿累计路长提前看向下一段，街上朝向仍由实际路点决定',()=>{
  const course={line:[[0,1],[0,0],[0,0],[2,0],[2,1]],length:[0,1,1,3,4]}
  for(const id of actors){
    const html=M.draw(person(id),{task:'approach',course})
    const turns=JSON.parse(html.match(/data-bends="([^"]+)"/)[1])
    assert.deepEqual(turns[0],[0,4,null])
    assert.deepEqual(turns.at(-1),[.75,0,null])
    assert.ok(turns.some(([t,n])=>t===.25&&n===2))
    assert.ok(turns.some(([t,n])=>t<.25&&W.camera(n)===3))
    assert.ok(turns.some(([t,n])=>t>.25&&t<.75&&W.camera(n)===1))
    assert.doesNotMatch(html,/shen-turn-/)
    assert.match(M.draw(person(id),{mode:'walk',left:true}),/data-camera="-2"/)
  }
})
