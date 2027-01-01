'use strict'
// 16 位居民在同一座小镇。按天观察、整段离线、断点重读、无私信导出和原作息分别回放。
// 只从玩家操作建档，不给居民塞进度、工钱、天气或课题。
const assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,all,advance,press,chat}=require('./resident_samples.cjs')
const D=E.DAY,G=E.goals,L=E.conversation.lines
const start=1100,days=84,end=days*D+239
const baseline=all(start),ids=baseline.ids.filter(id=>E.residents.known(baseline,id))
assert.equal(ids.length,16)
let s=all(start)
for(const id of ids)press(s,{type:'goal',id,op:'start'})
press(s,{type:'whisper',id:'gpt',step:'choose',pick:1})
chat(s,'shen',L.inside)
advance(s,s.now+1)
chat(s,'shen',L.inside)
chat(s,'claude',L.goalPlan)
const first=E.save(s,true),initial=JSON.parse(first),publicStart=E.save(s,false)
assert.equal(initial.version,31)
assert.equal(initial.commands.filter(c=>c.type==='goal').length,16)
assert.equal(JSON.parse(publicStart).commands.filter(c=>c.type==='goal').length,16)
assert.ok(!publicStart.includes(L.inside)&&!publicStart.includes(L.goalPlan)&&!publicStart.includes('whisper'))
const rows=Object.fromEntries(ids.map(id=>[id,{id,name:s.roster[id].name,paid:0,progress:0,works:0,
  missed:0,retried:0,home:0,shift:0,learned:0,notices:0,posts:0}]))
let peak=0,checks=0,workPosts=0,posted=new Set(),lessons=new Set(),notices=new Set()
const ledger=new Map(ids.map(id=>[id,0]))
const size=file=>Buffer.byteLength(file)
for(let d=0;d<days;d++){
  const at=(d+1)*D+239
  advance(s,at)
  for(const id of ids){
    const a=s.actors[id],g=a.goal,r=g.last,row=rows[id],key=id+'/'+d
    const log=a.journal.filter(e=>e.time>=d*D+300&&e.time<=at)
    const paid=log.filter(e=>e.kind==='pay').length
    assert.equal(paid,Number(!E.week.isOff(s,id,d)),key+' paid shifts')
    assert.ok(!log.some(e=>e.kind==='miss'),key+' missed shift')
    const payout=log.find(e=>e.kind==='pay')
    if(payout){
      // 旧规则按起床时的技能档和公账余额发薪。推迟练习会影响晋档日期。
      const priorSkill=a.skill-log.filter(e=>e.kind==='skill').length
      assert.equal(a.salary,8+Math.min(4,Math.floor(priorSkill/3)),key+' salary tier')
      assert.ok(payout.amount>=0&&payout.amount<=a.salary)
      ledger.set(id,ledger.get(id)+payout.amount)
    }
    assert.equal(a.earned,ledger.get(id),key+' payroll ledger')
    row.paid+=paid
    assert.ok(g.enabled&&!g.current,key+' no unfinished task after bedtime')
    assert.ok(a.album.length<=6&&Object.keys(a.diary.posts).length<=8&&a.messages.length<=60)
    peak=Math.max(peak,size(JSON.stringify(g)))
    if(g.lesson)lessons.add(id+'/'+g.lesson.at)
    if(r?.status==='missed'&&r.day===d){
      row.missed++
      assert.equal(r.proof,undefined)
      assert.equal(log.filter(e=>e.kind==='skill').length,0,key+' false progress')
      assert.match(G.view(s,id).result,/没有练成/)
    }else if(r&&r.at>=d*D+300){
      const proof=log.find(e=>e.id===r.proof)
      assert.ok(proof&&proof.time===r.at&&proof.who.includes(id)&&['progress','workpiece'].includes(proof.kind),key+' evidence')
      if(proof.kind==='workpiece'){
        row.works++
        assert.equal(a.album.at(-1).time,r.at)
        assert.equal(a.project.done,true)
      }
      if(r.status==='done'){
        row.progress++
        assert.ok(log.some(e=>e.kind==='skill'&&e.time===r.at))
        assert.equal(a.diary.skill.recent.at,r.at)
        assert.equal(r.skill,a.skill)
        assert.equal(proof.place,r.place)
        assert.equal(a.project.steps[r.step-1].event,r.proof)
        if(r.review){
          const work=log.find(e=>e.id===r.review.proof)
          assert.ok(work&&work.kind==='workpiece'&&r.review.at===work.time&&work.time>r.at)
          assert.ok(log.some(e=>e.kind==='review'&&e.time<work.time))
          assert.equal(a.album.at(-1).time,r.review.at)
          row.works++
        }
        if(r.place!=='home'){
          assert.ok(E.open(r.place,r.at-1),key+' closed')
          assert.ok(E.open(r.place,r.at-(a.learned?40:55)),key+' too early')
        }
        if(r.retry){
          row.retried++
          assert.ok(r.retry.at<r.at&&r.retry.at>=d*D-D)
        }
        if(r.site!==r.place){
          row.home++
          assert.equal(r.place,'home')
          if(r.step>1&&!r.finished)assert.match(r.detail,/在家整理/)
        }
        if(r.afterShift){
          row.shift++
          assert.ok(lessons.has(id+'/'+r.afterShift)&&r.at-r.afterShift<8*D,key+' no basis')
          assert.ok(log.some(e=>e.kind==='pay'&&e.time<r.at),key+' no paid shift')
        }
      }else assert.equal(r.status,'review')
    }
    if(d>0)assert.equal(log.filter(e=>e.kind==='workpiece').length,
      Number(r?.at>=d*D+300&&!!(r.finished||r.review||r.status==='review')),key+' untracked completion')
    for(const e of Object.values(a.diary.posts)){
      if(e.at<d*D+300)continue
      assert.ok(log.some(x=>x.kind===e.kind&&x.time===e.at),key+' unsupported post')
      if(e.practiceStep){
        assert.equal(e.kind,'skill')
        assert.equal(e.at,r.at)
        const page=E.residents.story(s,id,e.at)
        assert.ok(page.text.includes(e.practiceStep)&&page.choices[0][1].includes(e.practiceStep))
        assert.doesNotMatch(page.text,/见面偏好|起跑点|我和你约|留笔|你帮我选|悄悄话/)
        assert.ok(!['why','marked','from','retry','afterShift','goal','lesson'].some(k=>k in e))
        if(r.place==='home'&&r.place!==r.site&&r.step>1&&!r.finished)assert.match(e.practiceStep,/整理了/)
        workPosts++
      }
      assert.ok(!posted.has(key),key+' duplicate post')
      posted.add(key)
      row.posts++
    }
    for(const m of a.messages){
      if(m.time<d*D+300||m.focus?.type!=='practiceResult')continue
      assert.equal(m.time,m.focus.at)
      assert.ok(log.some(e=>e.kind==='progress'&&e.time===m.time))
      const project=id+'/'+a.project.week
      assert.ok(!notices.has(project),key+' repeated notification')
      notices.add(project)
      row.notices++
    }
  }
  if([7,28,56,84].includes(d+1)){
    const file=E.save(s,true),saved=JSON.parse(file)
    assert.deepEqual(saved.commands,initial.commands)
    const other=E.load(file).state
    assert.ok(equal(other,s),'private replay day '+(d+1))
    assert.equal(E.save(other,true),file)
    console.log('day '+(d+1)+' full replay OK · '+size(file)+' bytes · '+saved.commands.length+' commands')
    s=other
    checks++
  }
}
assert.equal(s.now,end)
const uninterrupted=E.load(first).state
advance(uninterrupted,end)
assert.ok(equal(uninterrupted,s),'daily and uninterrupted states differ')
const clean=E.load(publicStart).state
advance(clean,end)
assert.equal(E.save(s,false),E.save(clean,false))
assert.equal(clean.actors.shen.meetingTaste,undefined)
assert.equal(clean.actors.gpt.whisper,undefined)
assert.equal(s.actors.shen.meetingTaste.count,2)
assert.ok(s.actors.gpt.whisper.done)
advance(baseline,end)
for(const id of ids){
  const a=s.actors[id],b=clean.actors[id],old=baseline.actors[id],r=rows[id]
  for(const k of ['goal','diary','mode','place','next','worked','project','album','skill','earned','cash','journal','relations','intention'])
    assert.ok(equal(a[k],b[k]),id+' public vs private '+k)
  assert.equal(old.goal,undefined)
  assert.equal(old.diary.pay.count,r.paid,id+' vs legacy pay')
  assert.equal(a.diary.pay.count,r.paid,id+' paid count')
  r.incomeDelta=a.earned-old.earned
  assert.ok(r.progress>0&&r.works>0&&r.posts>0)
  r.learned=[...lessons].filter(x=>x.startsWith(id+'/')).length
  r.legacySkills=old.skill
  r.skills=a.skill
}
const total=k=>Object.values(rows).reduce((n,r)=>n+r[k],0)
console.table(Object.values(rows))
for(const k of ['paid','progress','works','missed','retried','home','shift','learned','notices','posts'])assert.ok(total(k)>0,k)
console.log('Totals',JSON.stringify(Object.fromEntries(Object.keys(rows.gpt).slice(2).map(k=>[k,total(k)]))))
assert.ok(workPosts>0&&workPosts<=total('progress'))
console.log(workPosts+' public practice posts include verified work steps')
console.log(ids.length+' residents · '+days+' days · '+checks+' restarts · same private / public schedules, same shift counts vs original, wages reconciled')
console.log('First / last personal file '+size(first)+' / '+size(E.save(s,true))+' bytes, public '+size(publicStart)+' / '+size(E.save(s,false))+', peak goal state at sleep '+peak+' bytes')
