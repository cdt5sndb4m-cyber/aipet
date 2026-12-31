'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const A=require('../World/peer-acting'),P=require('../World/peer-motion'),G=require('../World/hands')
const F=require('../World/faces'),I=require('../World/identity'),B=require('../World/work-pages')
const owners=Object.keys(require('../World/atelier').designs)
const skin=x=>x
function art(person){
  const markup=F.draw(person,false,p=>p.jacket+p.atHead(p.headFor('talk')),true)
  assert.doesNotMatch(markup,/NaN|undefined|Infinity/)
  assert.equal(markup.match(/data-jaw="([^"]+)"/)?.[1],person.id)
  return markup
}
test('十六个本地形象各有下颌轮廓，领口随原装上衣显示，换装不遗留上衣',()=>{
  const cuts=new Set(),ids=new Set()
  for(const id of owners){
    const person=I.local({id}),markup=art(person)
    const edge=markup.match(/data-collar="([^"]+)"/g)
    assert.equal(edge?.length,1,id)
    cuts.add(edge[0])
    for(const [,key] of markup.matchAll(/ id="([^"]+)"/g)){
      assert.ok(!ids.has(key),key)
      ids.add(key)
    }
    const changed=[0,1].map(coat=>art({...person,dressed:true,coat,look:{...F.dress(person.look,coat),bottom:2,shoes:1}}))
    assert.ok(changed.some(s=>!s.includes('data-collar=')))
  }
  assert.equal(owners.length,16)
  assert.equal(cuts.size,15)
  assert.ok(ids.size>=owners.length)
})
test('收手、翻页、指图换手型时，手腕仍在同一个支点',()=>{
  for(const [left,set] of [[true,['ease','page','point']],[false,['offer','release','turn','read','point']],
    [false,['wave','lower']],[false,['explain','aside']],[false,['indicate','aimDown']],
    [false,['paper','rock','scissors','loose']]]){
    for(const tilt of [-158,-101,-34,0,38,93,150]){
      const arms=set.map(pose=>G.gripArt({skin},left,pose).wrist([5,39,81,tilt]))
      for(const [,x,y] of arms)assert.ok(Math.hypot(x-arms[0][1],y-arms[0][2])<1e-7,set.join(' '))
    }
  }
})
// Speaker order and left/right seats are independent. Both books
// move with the viewer's hands, but the paintings must not be flipped.
function review(theme,route,seat=0,first=true){
  const me=seat?'z':'a',other=seat?'a':'z'
  const who=first?[me,other]:[other,me]
  const drafts=who.map(id=>id===me?{theme:theme==='shen'?'kimi':'shen',route:0}:{theme,route})
  const lines=['给。','让我看看。',...drafts.slice().reverse().map(d=>B.note(d.theme,d.route))]
  const encounter={kind:'review',who,drafts,lines}
  const at=ms=>P.read(me,{encounter,elapsed:Math.floor(ms/60000),subminute:ms%60000,closePeers:true})
  return {me,encounter,at}
}
test('32 幅画，两种座次、两种发言顺序，指尖和点评在同一页同一句',()=>{
  const panels=new Set()
  for(const id of owners)for(const route of [0,1])for(const seat of [0,1])for(const first of [true,false]){
    const {me,encounter,at}=review(id,route,seat,first),q=at(0),r=q.remark
    const target=B.plate(id,route),line=P.cues(encounter)[first?2:3]
    assert.equal(r.panel,target.n)
    panels.add(r.panel)
    assert.equal(line.text,target.note)
    assert.equal(line.id,me)
    assert.equal(r.left,r.x<=51)
    assert.ok(Math.abs(50+(r.x-51)*(seat?-2:2)-target.x)<1e-6)
    assert.ok(Math.abs(50+(r.y-82)/.32-target.y)<1e-6)
    assert.ok(line.start<r.touch*1000&&r.until*1000<line.end)
    assert.ok(r.until-r.touch>.72&&r.back<r.seconds)
    const poses=A.beats(q)
    for(const [i,[t,lean,,nod]] of poses.entries()){
      if(i)assert.ok(poses[i-1][0]<t)
      assert.ok(Math.abs(.18*lean+.5*nod)<1)
    }
    assert.deepEqual(poses.at(-1),[r.seconds,0,0,0])
    let sleeves=0
    P.draw({skin,rightArm(track){
      let angle
      for(const [,u,v,h,k,pivot] of track){
        const x=50+(50-u)*.64,y=39+(v-64)*.82
        const [sx,sy]=pivot?pivot(39,45):[39,45]
        const lower=Math.hypot(x-h,y-k)/11,upper=Math.hypot(sx-h,sy-k)/13
        assert.ok(lower>.5&&lower<1.5&&upper>.48&&upper<1.38,id+' '+lower+' '+upper)
        const next=Math.atan2(x-h,y-k)*180/Math.PI
        if(angle!=null)assert.ok(Math.abs((next-angle+540)%360-180)<15,id)
        angle=next
      }
      sleeves++
      return []
    }},{encounter:q,id:me})
    assert.equal(sleeves,4)
  }
  assert.equal(panels.size,32)
})
test('练习稿没有成稿指点，静态阅读和中途进入都不重演递书',()=>{
  const {me,at}=review('wandeng',0,1,false)
  const draw=q=>P.draw({skin,rightArm:()=>[]},{encounter:q,id:me})
  const now=at(0),t=now.remark.touch
  assert.ok(at(t*1000).acting)
  assert.equal(at(60000).acting,null)
  assert.equal(at(20*60000),null)
  for(const q of [at(60000),{...now,reduced:true,acting:null}]){
    const html=draw(q)
    assert.match(html,/data-reading/)
    assert.doesNotMatch(html,/class="inTrade"|data-hand-pose="point"/)
  }
  const blank=review('kimi',null).at(0)
  assert.equal(blank.remark.panel,undefined)
  assert.doesNotMatch(draw(blank),/data-detail|data-hand-pose="point"/)
})
