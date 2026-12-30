'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const E=require('../World/session.js'),K=require('./lantern_samples.cjs')
const {setup,fit,errors}=require('./tea_check.cjs')
const where=(root,step)=>root.locator('[data-lantern="'+step+'"]')
const keeper=E.teaTrail.keeper
async function walk(browser){
  const {p,d,cue,read,pass,open}=await setup(browser,1135,K.tea().slice(0,-1),2700)
  assert.equal(await where(p,'join').count(),0)
  await open()
  await d.locator('[data-buy]').tap()
  const saved=await read()
  assert.equal(saved.player.cash,57)
  assert.equal(await where(d,'join').count(),1)
  await fit(p,false)
  await fit(p,true)
  await where(d,'join').tap()
  assert.equal(await d.isVisible(),false)
  assert.equal((await read()).player.busy.kind,'stroll')
  assert.match(await cue.innerText(),/取消同行/)
  await cue.tap()
  assert.equal((await read()).player.busy,null)
  assert.match(await cue.innerText(),/一起走/)
  await cue.tap()
  await p.reload()
  assert.match(await cue.innerText(),/取消同行/)
  await pass(5*60000)
  const start=await read()
  assert.equal(start.player.trip.since,1140)
  assert.equal(start.player.trip.to,K.pier)
  assert.equal(start.player.busy,null)
  assert.equal(await p.locator('#pins [data-route][data-npc="'+keeper.id+'"] [data-teapot]').count(),1)
  await pass(4*60000)
  const together=await read()
  assert.equal(together.player.lantern,undefined)
  assert.match(await cue.innerText(),/看向灯塔/)
  assert.match(await p.locator('#forecast').innerText(),/和周姨/)
  const join=await p.evaluate(id=>{
    const pin=s=>document.querySelector('#pins '+s)
    const one=pin('.walker.traveling'),two=pin('[data-npc="'+id+'"]')
    const box=el=>el.querySelector('.clerk').getBoundingClientRect()
    const a=box(one),b=box(two),delta=k=>parseFloat(one.style[k])-parseFloat(two.style[k])
    return {distance:Math.hypot(delta('left'),delta('top')),both:Math.abs(a.left-b.left)>a.width*.62,
      fog:getComputedStyle(document.querySelector('#pins>svg')).overflow}
  },keeper.id)
  console.log('walking',join)
  assert.ok(join.both&&Math.abs(join.distance-54)<.1&&join.fog==='visible')
  await pass(2*60000+39500)
  assert.match(await cue.innerText(),/先走一步/)
  await pass(3900)
  assert.equal(await cue.count(),0)
  assert.doesNotMatch(await p.locator('#forecast').innerText(),/和周姨/)
  await pass(75000)
  const end=await read()
  assert.equal(end.player.site,K.pier)
  assert.equal(end.player.lantern,undefined)
  assert.equal(end.player.cash,57)
  assert.deepEqual(end.player.items,saved.player.items)
  assert.equal(end.floor.lantern.kind,'signal')
  await p.close()
}
async function split(browser){
  const {p,d,cue,read,pass}=await setup(browser,1140,K.doorstep.slice(0,-2),1400)
  await cue.tap()
  assert.equal((await read()).player.tea.first.counter,true)
  await pass(6500)
  await where(d,'join').tap()
  assert.equal((await read()).player.trip.stroll.ms,7900)
  await pass(69000)
  assert.match(await cue.innerText(),/先走一步/)
  const prev=await read()
  await cue.tap()
  const alone=await read()
  assert.equal(alone.player.trip.stroll.part.at,1141+16900/60000)
  assert.deepEqual(E.daily.status(prev,keeper),E.daily.status(alone,keeper))
  await pass(180000)
  assert.equal(await cue.count(),0)
  assert.equal((await read()).player.lantern,undefined)
  await p.close()
}
// Compare wrist sockets in each palm's own coordinate system. The whole
// actor may project into a tiny lit pane or a large circular lens.
function track(){
  const panel=document.querySelector('.seaPage')
  const frames=panel.getAnimations({subtree:true}).filter(a=>!(a instanceof CSSTransition))
  const fixed=panel.querySelector('.atWindow [data-sea-hands=watch]')
  const left=fixed?.querySelector('[data-kitchen-joint=left]')
  const handle=fixed?.querySelector('[data-keepsake=lantern] image')
  const xy=(el,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
  const n=s=>s.split(' ').map(Number)
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const actors=Array.from(panel.querySelectorAll('[data-sea-hands],[data-tea-hands],[data-duet]'))
  const checks=actors.flatMap(el=>[...el.querySelectorAll('[data-cuff-for]')].map(cuff=>{
    const side=cuff.dataset.cuffFor,joint=el.querySelector('[data-kitchen-joint='+side+']')
    return {cuff,joint,side,options:[...joint.querySelectorAll('[data-wrist]')]}
  }))
  for(const a of frames)a.pause()
  const stats={n:0,error:0,grip:0,handles:0,travel:[]}
  for(let t=0;t<=19000;t+=50){
    for(const a of frames)a.currentTime=t
    for(const {cuff,joint,side,options} of checks){
      const hand=options.find(h=>!h.closest('.handShape')||Number(getComputedStyle(h.closest('.handShape')).opacity)>.5)
      if(!hand)throw Error('missing palm')
      const inv=joint.getScreenCTM().inverse()
      const delta=dist(xy(hand,...n(hand.dataset.wrist)).matrixTransform(inv),
        xy(cuff,...n(cuff.dataset.cuffAt)).matrixTransform(inv))
      if(delta>stats.error){
        stats.error=delta
        stats.where=[cuff.closest('.teaActor')?.className,side,t]
      }
      stats.grip=Math.max(stats.grip,dist(xy(hand,...n(hand.dataset.hold)),xy(joint)))
      stats.n++
    }
    if(handle){
      const zero=xy(left),v=xy(handle,1274.5,22).matrixTransform(left.getScreenCTM().inverse())
      stats.handles=Math.max(stats.handles,Math.hypot(v.x,v.y))
      const clock=t-parseFloat(getComputedStyle(fixed).getPropertyValue('--beat'))
      if([8650,9600,10500,11250,12150,16500].includes(clock)){
        const q=zero.matrixTransform(fixed.getScreenCTM().inverse())
        stats.travel.push(+q.x.toFixed(2))
      }
    }
  }
  return stats
}
function rig(stats,signal=true){
  console.log('actor',stats)
  assert.ok(stats.n>=1524&&stats.error<.48&&stats.grip<.025&&stats.handles<.08)
  if(signal){
    const [a,b,c,d,e,f]=stats.travel
    assert.ok(b-a>11&&b-c>11&&d-c>11&&d-e>10&&f>20&&f<26)
  }
}
async function exchange(browser,side){
  const road=side==='road'
  const {p,d,cue,read,pass}=await setup(browser,1143,road?K.road():K.window(),59000)
  await pass(2500)
  const before=await read()
  assert.equal(before.now,1144)
  assert.equal(E.daily.actor(before,before.actors.wandeng).beacon,true)
  await fit(p,false)
  if(road)await cue.tap()
  else{
    await p.locator('button[data-site="'+K.tower+'"]').first().evaluate(el=>el.click())
    await d.locator('#door').waitFor()
    assert.equal(await d.locator('.room [data-sea-hands=watch]').count(),1)
    await where(d,'look').tap()
  }
  assert.equal((await read()).player.lantern[side].ms,1500)
  assert.equal(await d.locator('[data-condition=signal] [data-star-grip]').count(),1)
  const beat=()=>d.locator('[data-sea-hands=watch]').evaluate(el=>getComputedStyle(el).getPropertyValue('--beat'))
  assert.equal(await beat(),'-1500ms')
  await fit(p,true)
  await where(d,'lens').tap()
  await p.waitForTimeout(530)
  await fit(p,true)
  rig(await p.evaluate(track))
  // Shake twice on the shared clock. A new view must resume rather than
  // replaying it when the player waves or re-opens this crossing.
  await pass(15200)
  await where(d,'wave').tap()
  assert.equal(await beat(),'-16700ms')
  assert.equal(await d.locator('[data-zoom=true]').count(),1)
  assert.equal(await where(d,'wave').count(),0)
  assert.equal(await d.locator('[data-sea-hands=answer]').count(),1)
  assert.equal((await read()).player.lantern[side].wave,16700)
  rig(await p.evaluate(track),false)
  await p.reload()
  assert.equal(await cue.getAttribute('data-lantern'),'open')
  await cue.tap()
  assert.equal(await beat(),'-16700ms')
  assert.equal(await where(d,'wave').count(),0)
  await pass(44000)
  assert.equal(await d.locator('[data-view=record]').count(),1)
  const final=await read()
  assert.equal(E.daily.actor(final,final.actors.wandeng).beacon,undefined)
  assert.deepEqual(before.player.items,final.player.items)
  await d.locator('[data-action=close]').tap()
  await p.locator('button[data-action=bag]').first().tap()
  await where(d,'memory').tap()
  assert.equal(await d.locator('[data-view=record]').count(),1)
  assert.equal(await where(d,'wave').count(),0)
  await p.close()
}
async function edge(browser){
  for(const [t,direction,way] of [[2584,K.road(1),'away'],[2584,K.window(1),'away'],
    [4029,K.road(2),'rain'],[4029,K.window(2),'rain']]){
    const {p,d,cue,read}=await setup(browser,t,direction,16000)
    await cue.tap()
    assert.equal(await d.locator('[data-condition='+way+']').count(),1)
    assert.equal(await d.locator('[data-sea-hands=watch]').count(),0)
    assert.equal(await where(d,'wave').count(),0)
    assert.equal((await read()).player.lantern.answer,undefined)
    await fit(p,true)
    await p.close()
  }
  const {p,d,cue,read,pass}=await setup(browser,1144,K.road(),55300)
  await cue.tap()
  await where(d,'wave').evaluate(el=>{window.stale=el.cloneNode(true)})
  await pass(5100)
  await d.evaluate(el=>{el.appendChild(window.stale);window.stale.click();window.stale.remove()})
  assert.match(await d.locator('.warn').innerText(),/看不到/)
  assert.equal((await read()).player.lantern.road.wave,undefined)
  await p.close()
}
async function still(browser){
  const {p,d,cue,read}=await setup(browser,1144,K.window(),7200,'reduce')
  await cue.tap()
  await where(d,'lens').tap()
  assert.equal(await d.locator('[data-star-grip]').count(),1)
  assert.equal(await d.locator('.signalLight').evaluate(a=>a.getAnimations().length),0)
  await where(d,'wave').tap()
  assert.equal((await read()).player.lantern.window.wave,7200)
  await p.close()
}
function stride(times){
  const scene=document.querySelector('.seaScene'),cast=scene.querySelector('.wallKeeper')
  const you=scene.querySelector('.wallMe')
  const all=scene.getAnimations({subtree:true})
  for(const a of all)a.pause()
  function actor(node){
    const inv=node.querySelector('.bay-facing').getScreenCTM().inverse()
    const xy=(path,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(node.querySelector(path).getScreenCTM()).matrixTransform(inv)
    const cap=node.querySelector('.teaAwning')&&xy('.teaAwning>g')
    const hand=node.querySelector('[data-sea-hands]')
    const lift=side=>hand&&new DOMPoint().matrixTransform(hand.querySelector('[data-kitchen-joint='+side+']').getScreenCTM()).matrixTransform(hand.getScreenCTM().inverse()).y
    const left=xy('[data-kitchen-joint=left]'),right=xy('[data-kitchen-joint=right]')
    const foot=xy('.paceFeet .bay-leg-a .bay-ankle',42,115),head=xy('.bay-head',50,24)
    const knee=xy('.paceFeet .bay-leg-b .bay-shin',58,91)
    const active=[...node.querySelectorAll('[data-kitchen-joint=right] [data-wrist]')].filter(p=>{
      const group=p.closest('.handShape')
      return !group||Number(getComputedStyle(group).opacity)>.5
    })
    if(active.length!==1)throw Error('visible palms '+active.length)
    return {lx:left.x,ly:left.y,rx:right.x,ry:right.y,fx:foot.x,fy:foot.y,ky:knee.y,hx:head.x,hy:head.y,
      pot:lift('left'),canopy:lift('right'),gap:cap&&Math.hypot(cap.x-right.x,cap.y-right.y),shape:active[0].dataset.handPose}
  }
  return times.map(t=>{
    for(const a of all)a.currentTime=t
    return {t,a:actor(cast),p:actor(you),stone:scene.querySelector('.seaPaving i').getBoundingClientRect().y}
  })
}
async function walkingGesture(browser){
  const {p,d,cue,pass}=await setup(browser,1144,K.road(),2710)
  await cue.tap()
  await pass(1780)
  // Hit "wave" while the neighbour is still pointing into the air.
  const [before,reset,after]=await p.evaluate(stride,[1780,2350,4900])
  assert.equal(before.a.shape,'indicate')
  assert.equal(after.a.shape,'aimDown')
  await where(d,'wave').tap()
  const [zero,early,rising,late]=await p.evaluate(stride,[0,570,1880,3120])
  for(const [u,v] of [[zero,before],[early,reset],[late,after]]){
    assert.ok(Math.abs(u.stone-v.stone)<.12)
    for(const k of ['a','p'])for(const key of ['fx','fy','ky'])assert.ok(Math.abs(u[k][key]-v[k][key])<.05,k+key)
    assert.ok(Math.abs(u.a.rx-v.a.rx)<.18&&Math.abs(u.a.ry-v.a.ry)<.18)
    assert.equal(u.a.shape,v.a.shape)
  }
  assert.ok(Math.abs(zero.a.ly-before.a.ly)<.3&&Math.abs(zero.a.lx-before.a.lx)<.3)
  assert.ok(zero.a.pot-rising.a.pot>21&&zero.a.ly-rising.a.ly>14)
  // Cross the single-gesture -> repeated walking boundary. Ignore
  // the initial sign and make sure there is no repeat or extended hold.
  const resumed=await p.evaluate(stride,Array.from({length:80},(_,i)=>7640+i*40))
  for(let i=1;i<resumed.length;i++)for(const k of ['a','p']){
    assert.doesNotMatch(resumed[i][k].shape,/wave|indicate/)
    for(const dim of ['lx','ly','rx','ry'])
      assert.ok(Math.abs(resumed[i][k][dim]-resumed[i-1][k][dim])<1.8,k+dim+resumed[i].t)
  }
  const steps=await p.evaluate(stride,Array.from({length:46},(_,i)=>11000+i*40))
  const spread=f=>{const a=steps.map(f);return Math.max(...a)-Math.min(...a)}
  assert.ok(spread(q=>q.stone)>50)
  for(const k of ['a','p']){
    const foot=spread(q=>q[k].fy),drift=spread(q=>q[k].hx),rise=spread(q=>q[k].hy)
    const left=spread(q=>q[k].lx),right=spread(q=>q[k].rx)
    console.log('step',k,{foot,drift,rise,left,right})
    assert.ok(left>1.8&&right>3)
    assert.ok(k!=='a'||left<right)
    assert.ok(foot>4&&drift<.04&&rise>.56&&rise<1.05)
  }
  await pass(11000)
  await p.reload()
  await cue.tap()
  const [again]=await p.evaluate(stride,[0])
  for(const k of ['a','p'])for(const key of ['lx','ly','rx','ry','fx','fy','ky'])
    assert.ok(Math.abs(again[k][key]-steps[0][k][key])<.08,k+key)
  await p.close()

  const wet=await setup(browser,4029,K.road(2),24600)
  await wet.cue.tap()
  const w=await wet.p.evaluate(stride,Array.from({length:181},(_,i)=>i*50))
  const delta=w[0].a.canopy-Math.min(...w.map(q=>q.a.canopy)),max=Math.max(...w.map(q=>q.a.gap))
  console.log('canopy',{delta,max})
  assert.ok(delta>8.5&&max<.03)
  rig(await wet.p.evaluate(track),false)
  await wet.p.close()
}
async function introduce(browser){
  const here=await setup(browser,1144,K.window(),1500)
  await here.cue.tap()
  await here.pass(15000)
  await where(here.d,'wave').tap()
  await here.d.locator('[data-meet=wandeng]').tap()
  assert.match(await here.p.locator('#panel .firstWord').innerText(),/晚灯.*周姨/)
  await here.p.locator('#tabs [data-tab=chat]').tap()
  const ask=async p=>{
    await p.locator('#draft').fill('还记得那天挥手的人吗？')
    await p.locator('#compose button').tap()
    return p.locator('#messages .bubble').last().innerText()
  }
  assert.equal(await here.p.locator('[data-tell-light]').count(),0)
  assert.match(await ask(here.p),/站在我旁边/)
  await here.cue.tap()
  await here.d.locator('button[data-site="'+K.tower+'"]').tap()
  await here.d.locator('#door').waitFor()
  await here.p.close()

  const {p,read}=await setup(browser,1150,K.waved(K.known()),12500)
  const chip=p.locator('#suggestion [data-tell-light]'),field=p.locator('#draft')
  const start=async()=>{
    await p.locator('#people [data-person=wandeng]').tap()
    await p.locator('#tabs [data-tab=chat]').tap()
  }
  await start()
  assert.match(await ask(p),/没看清脸/)
  const x=await read()
  await p.setViewportSize({width:320,height:568})
  await field.fill('还没写完')
  await chip.tap()
  assert.equal(await field.inputValue(),'还没写完')
  await field.fill('')
  await chip.tap()
  assert.equal(await field.inputValue(),E.lantern.phrase)
  assert.deepEqual((await read()).commands,x.commands)
  await p.locator('#compose button').tap()
  assert.equal(await chip.count(),0)
  assert.match(await p.locator('#messages .bubble').last().innerText(),/原来是你/)
  assert.equal((await read()).player.lantern.answer.told,1150)
  await p.reload()
  await start()
  assert.equal(await chip.count(),0)
  assert.match(await ask(p),/你后来告诉我/)
  await p.close()
}
const groups={walk,split,road:b=>exchange(b,'road'),window:b=>exchange(b,'window'),edge,still,introduce,walkingGesture}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  const jobs=process.argv.slice(2)
  let failed=0
  try{
    for(const name of jobs.length?jobs:Object.keys(groups)){
      try{
        await groups[name](browser)
        assert.deepEqual(errors,[])
        console.log('OK',name)
      }catch(e){
        failed++
        console.error('FAIL',name,e.message,e.stack?.split('\n').filter(l=>l.trim().startsWith('at ')).slice(0,4),errors.splice(0,4))
      }
    }
  }finally{await browser.close()}
  assert.equal(failed,0)
}
main().catch(e=>{console.error(e);process.exitCode=1})
