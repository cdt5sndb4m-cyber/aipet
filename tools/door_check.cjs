'use strict'
// Isolated Chromium clock and test save. No command changes the real game clock.
const path=require('node:path')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const E=require('../World/session.js'),K=require('./door_samples.cjs')
const {trace}=require('../World/hall-acting.js')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const errors=[],key='aipet.bay.v1'
async function setup(browser,time,commands=K.album,seed=2,reducedMotion='no-preference'){
  const p=await browser.newPage({hasTouch:true,viewport:{width:1280,height:850},reducedMotion})
  p.setDefaultTimeout(11000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,175))})
  const save=K.sample(time,commands,seed),wall=JSON.parse(save).wallTime
  await p.clock.install({time:new Date(wall-20000)})
  await p.clock.pauseAt(new Date(wall+500))
  await p.goto(url)
  await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,save])
  await p.reload()
  const d=p.locator('#dialog')
  const read=async()=>E.load(await p.evaluate(k=>localStorage.getItem(k),key)).state
  const move=async t=>{
    await p.clock.fastForward((t-time)*60000)
    time=t
    assert.equal((await read()).now,t)
    assert.notEqual(await p.locator('#sync').innerText(),'请检查设备时间')
  }
  const enter=async()=>{
    await p.locator('[data-hall=view]').first().tap()
    await d.locator('.hallScene').waitFor()
  }
  const phase=async phase=>{
    await d.locator('.hallScene[data-phase='+phase+']').waitFor()
    assert.equal(await d.locator('#error').innerText(),'')
    assert.equal(await d.locator('.hallGuest').count(),+(phase==='inside'))
  }
  return {p,d,read,move,enter,phase}
}
async function fit(p){
  for(const [width,height] of [[280,490],[320,568],[393,852],[710,354],[884,762],[1024,715],[1366,838]]){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(()=>{
      const d=document.querySelector('#dialog'),box=d.getBoundingClientRect(),issues=[]
      if(d.scrollWidth>d.clientWidth+1||box.right>innerWidth+1||box.left<0)issues.push('overflow')
      for(const b of d.querySelectorAll('.hallPanel button, .hallPin button, .hallNote summary')){
        const r=b.getBoundingClientRect()
        if(r.width<40||r.height<39||r.left<box.left||r.right>box.right+1)issues.push([b.innerText,r.width,r.height])
      }
      return issues
    })
    assert.deepEqual(issues,[],width+'px '+JSON.stringify(issues))
  }
}
async function visit(browser){
  const {p,d,move,enter,phase,read}=await setup(browser,1040)
  await p.locator('#panel [data-photos=""]').first().tap()
  await d.locator('.hallPin').waitFor()
  await fit(p)
  await d.locator('[data-hall=pin]').tap()
  await phase('quiet')
  const actual=async()=>E.doorstep.hung(await read())
  assert.equal((await actual()).time,585)
  assert.equal(await d.locator('.hallFrame .photoPair>span').count(),2)
  await d.locator('.hallFrame').tap()
  assert.equal(await d.locator('[data-hall=pin]').count(),0)
  await d.locator('[data-hall=view]').tap()
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.hall),'invite')
  await move(1050)
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.hall),'invite')
  await p.keyboard.press('Enter')
  await phase('walking')
  assert.equal(await p.locator('[data-phase=walking].hallBell').count(),1)
  await d.locator('[data-hall=follow]').tap()
  assert.equal(await d.isVisible(),false)
  await move(1057)
  await p.reload()
  await enter()
  await phase('ring')
  await fit(p)
  assert.equal(await d.locator('.hallScene .doorSteps,.hallScene .hallGuest').count(),0)
  await p.setViewportSize({width:393,height:852})
  await d.locator('.knockHere').tap()
  await phase('inside')
  assert.equal((await read()).player.busy.kind,'host')
  assert.match(await d.locator('.hallTalk').innerText(),/渡轮码头/)
  assert.equal(await d.locator('[data-scene=identify]').count(),1)
  await fit(p)
  await move(1059)
  await d.locator('[data-topic=weather]').tap()
  assert.equal(await d.locator('[data-photo-back=sun]').count(),1)
  const original=await d.locator('[data-photo-back]').elementHandle()
  await d.locator('.hallScene').evaluate(s=>{
    for(const m of s.getAnimations({subtree:true})){m.pause();m.currentTime=5500}
  })
  const box=await original.boundingBox()
  await d.locator('.hallLens').tap()
  const close=await original.boundingBox()
  assert.ok(box.width>60&&close.width>box.width*1.7)
  assert.equal(await original.evaluate(el=>el===document.querySelector('[data-photo-back]')),true)
  assert.equal(await d.locator('[data-hall=bye]').count(),0)
  assert.equal((await actual()).back,undefined)
  await move(1060)
  assert.equal(await d.locator('.hallLens').getAttribute('aria-pressed'),'true')
  await d.locator('.hallLens').tap()
  assert.equal(await d.locator('[data-duet=inscribe]').evaluate(g=>g.style.getPropertyValue('--beat')),'-60000ms')
  await p.reload()
  await enter()
  assert.equal(await d.locator('[data-photo-back=sun]').count(),1)
  await move(1061)
  assert.equal(await d.locator('[data-photo-back]').count(),0)
  assert.equal(await d.locator('[data-gesture=sail]').count(),1)
  await d.locator('.hallNote summary').tap()
  assert.equal(await d.locator('.hallNote blockquote').isVisible(),true)
  assert.equal(await d.locator('[data-stamp=sun]').count(),1)
  await move(1062)
  assert.equal(await d.locator('.hallNote blockquote').isVisible(),true)
  await fit(p)
  await d.locator('[data-hall=bye]').tap()
  await phase('quiet')
  assert.equal((await read()).actors.shen.travel.dest,'home')
  assert.equal((await read()).player.wall.last.ms,500)
  await crossings(d,'exit')
  assert.match(await d.locator('.hallTalk').innerText(),/回家.*路上/)
  await d.locator('[data-hall=clear]').tap()
  assert.equal(await d.locator('.hallFrame.blank').count(),1)
  await d.locator('.hallFrame').tap()
  await d.locator('summary').tap()
  assert.match(await d.locator('blockquote').innerText(),/两个人的份/)
  assert.equal(await d.locator('[data-stamp=sun] .hallMark').count(),0)
  assert.equal(await d.locator('[data-stamp=sun] path').count(),trace('sun',120,'12月27日','shen').marks.length+1)
  await p.reload()
  assert.equal((await read()).player.photos[1].back.by,'shen')
  await move(1072)
  assert.equal((await read()).actors.shen.place,'home')
  await p.close()
  console.log('photo, frame, route, ring, entry, writing, note, leaving, 7 widths, keyboard, reopen')
}
// Sample actual DOM transforms, including sleeves, cuff weight and skewed paper.
function measure({marks,duration,action}){
  const host=document.querySelector('.doorPause'),group=host.querySelector('[data-duet]')
  const all=k=>Array.from(group.querySelectorAll(k)),a=host.closest('.hallScene').getAnimations({subtree:true})
  for(const m of a)m.pause()
  const xy=(el,x,y)=>new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
  const n=s=>s.split(' ').map(Number)
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const joints=all('[data-cuff-for]').map(cuff=>{
    const side=cuff.dataset.cuffFor,joint=group.querySelector('[data-kitchen-joint='+side+']')
    const hands=Array.from(joint.querySelectorAll('[data-wrist]'))
    return {cuff,joint,hands,side,end:n(cuff.dataset.cuffAt)}
  })
  const paper=group.querySelector('[data-photo-back]'),tip=group.querySelector('[data-sign-tip]')
  const lines=all('.hallMark')
  const front=document.querySelector('.hallSlip'),pin=document.createElement('i')
  if(front){
    pin.style.cssText='position:absolute;left:98.5%;top:64.7%;width:0;height:0;pointer-events:none'
    front.append(pin)
  }
  if(marks.length!==lines.length||joints.length!==2)throw Error('lost paper or sleeves')
  const out={samples:0,nib:0,ink:0,grip:0,front:0,back:0,wrist:0,miss:0,angle:0,reach:null}
  const times=Array.from({length:251},(_,i)=>i*duration/250)
  if(action!=='inscribe')times.push(5.34,5.57,5.71)
  if(paper)for(let j=49;j<=141;j++){
    const t=j/100
    times.push(t,duration-t)
  }
  for(const mark of marks)for(const k of [.12,.42,.5,.83,.99])times.push(mark.from+(mark.t-mark.from)*k)
  const shift=parseFloat(getComputedStyle(group).getPropertyValue('--beat'))
  const eye=host.querySelector('.bay-head:has(.figure-head)')
  const frame=document.querySelector('.hallFrame')?.getBoundingClientRect()
  const hall=document.querySelector('.hallScene').getBoundingClientRect()
  for(const t of times.sort((a,b)=>a-b)){
    for(const m of a)m.currentTime=t*1000+shift
    for(const {joint,cuff,end,hands,side} of joints){
      const pals=hands.filter(h=>!h.closest('.handShape')||Number(getComputedStyle(h.closest('.handShape')).opacity)>.5)
      if(pals.length!==1)throw Error(side+' '+pals.length+' at '+t)
      const hand=pals[0],local=joint.getScreenCTM().inverse()
      const grip=xy(hand,...n(hand.dataset.hold))
      out.grip=Math.max(out.grip,dist(grip,xy(joint,0,0)))
      const miss=dist(xy(hand,...n(hand.dataset.wrist)).matrixTransform(local),xy(cuff,...end).matrixTransform(local))
      if(miss>out.wrist){out.wrist=miss;out.worst=[side,t]}
      if(side==='left'&&action==='identify'&&t>5.32&&t<5.8&&frame)
        out.reach=Math.max(out.reach||0,Math.abs(grip.x-frame.right)/frame.width,Math.max(0,frame.y-grip.y,grip.y-frame.bottom)/frame.height)
      if(side==='left'&&paper){
        const part=Math.min(t,duration-t)
        if(part>=.49&&part<.97)out.front=Math.max(out.front,dist(grip,pin.getBoundingClientRect()))
        if(part>=.97&&part<1.45)out.back=Math.max(out.back,dist(grip,xy(paper,27,80)))
      }
      if(side==='left'&&action==='sail'&&t>5.32&&t<5.8){
        const x=(grip.x-hall.left)/hall.width,y=(grip.y-hall.top)/hall.height
        // The finger reaches the outer edge of the sail under the frame.
        out.reach=Math.max(out.reach||0,Math.hypot(x-.484,y-.606))
        out.look=getComputedStyle(host.querySelector('.eye-film')).getPropertyValue('--look')
      }
      out.samples++
    }
    if(eye){
      const m=eye.getScreenCTM()
      out.angle=Math.max(out.angle,Math.abs(Math.atan2(m.b,m.a)*180/Math.PI))
    }
    if(!paper)continue
    const i=marks.findIndex(m=>m.from<t&&t<m.t)
    if(i<0)continue
    const line=lines[i],fraction=1-parseFloat(getComputedStyle(line).strokeDashoffset)
    const point=line.getPointAtLength(line.getTotalLength()*fraction)
    const pencil=xy(tip,-8,8).matrixTransform(paper.getScreenCTM().inverse())
    const error=dist(point,pencil)
    if(fraction<=0||fraction>=1)out.miss++
    if(error>out.nib){out.nib=error;out.dot=[i,t]}
    out.ink++
  }
  return out
}
// Sample the same CSS clock that drives the doorway, including the two
// short planted-foot transitions and the reverse view outside the room.
async function crossings(d,direction){
  const paths=await d.locator('.hallScene').evaluate((scene,entry)=>{
    const animations=scene.getAnimations({subtree:true})
    for(const m of animations)m.pause()
    const get=k=>getComputedStyle(scene.querySelector(k))
    const where=entry?'.doorSteps':'.hallAway'
    const rows=[]
    for(const t of entry?[2750,2890,3350,3430]:[1750,4600,5070,6550,8180,9250]){
      for(const m of animations)m.currentTime=t
      const show=k=>Number(get(k).opacity)
      const half=show(where+' .hallHalf'),stride=show(where+' [data-stride]')
      const travel=+get(where+' [data-stride]').getPropertyValue('--shen-view')
      const open=new DOMMatrixReadOnly(get('.hallDoor').transform).a<.95
      const who=get('.hallActor').visibility==='hidden'?'gone':
        show(entry?'.doorPause':'.hallWave')?'stand':half?'half':'walk'
      rows.push([who,half+stride,travel,+open])
    }
    return rows
  },direction==='entry')
  assert.deepEqual(paths,direction==='entry'?
    [['walk',1,0,1],['half',1,0,1],['half',1,0,1],['stand',1,0,1]]:
    [['stand',1,0,1],['half',1,0,1],['walk',1,0,1],['walk',1,4,1],['walk',1,4,0],['gone',1,4,0]])
}
async function movements(browser){
  const {p,d,enter,move}=await setup(browser,1057,K.trip)
  await enter()
  await d.locator('.knockHere').tap()
  await crossings(d,'entry')
  const greet=await p.evaluate(measure,{duration:12.4,marks:[],action:'identify'})
  await d.locator('[data-topic=weather]').tap()
  // Both actions were made in one tick. Finish walking in, then reach.
  assert.equal(await d.locator('.doorSteps').count(),1)
  assert.equal(await d.locator('.hallScene').evaluate(el=>el.style.getPropertyValue('--ink-age')),'3380ms')
  const duration=119.5-3.38,marks=trace('sun',duration,'12月27日 09:45','shen').marks
  const write=await p.evaluate(measure,{duration,marks,action:'inscribe'})
  await move(1059)
  await d.locator('[data-gesture=sail]').waitFor()
  const boat=await p.evaluate(measure,{duration:12.4,marks:[],action:'sail'})
  console.log('at frame',greet,'ink',write,'sail',boat)
  assert.ok(boat.reach!=null&&boat.reach<.032&&boat.look==='4')
  for(const m of [greet,write,boat]){
    assert.ok(m.samples>=500&&m.wrist<.4&&m.grip<.02&&m.angle<.9)
  }
  assert.ok(greet.reach!=null&&greet.reach<.05)
  assert.ok(write.nib<.09&&write.ink>360&&!write.miss)
  assert.ok(write.front<1&&write.back<1)
  await p.close()
}
async function boundaries(browser){
  const {p,d,move,enter,phase,read}=await setup(browser,1056,K.trip)
  await enter()
  await phase('walking')
  await d.locator('.hallFrame').tap()
  await d.locator('[data-page-index="1"]').tap()
  await d.locator('[data-hall=pin]').tap()
  await move(1057)
  await phase('ring')
  assert.equal(await d.locator('.knockHere').count(),1)
  await d.locator('.hallActions [data-hall=open]').tap()
  await phase('inside')
  assert.equal(await d.locator('[data-hall=inscribe]').count(),0)
  assert.equal(await d.locator('[data-scene=hello]').count(),1)
  assert.equal(E.context(await read(),'shen').hallPhoto,undefined)
  await d.locator('.hallTools [data-photos]').tap()
  await d.locator('[data-hall=pin]').tap()
  await d.locator('[data-topic=outfit]').tap()
  assert.equal(await d.locator('[data-photo-back=coat]').count(),1)
  await move(1100)
  await phase('quiet')
  const s=await read()
  assert.match(s.player.photos[1].back.text,/领航制服/)
  assert.equal(s.player.photos[0].back,undefined)
  assert.equal(s.player.wall.last.outcome,'saw')
  await p.close()
  for(const decline of [true,false]){
    const {p,d,move,enter,read,phase}=await setup(browser,1068,K.trip,1,'reduce')
    await enter()
    await phase('ring')
    assert.equal(await d.locator('.ribbonBell').evaluate(el=>el.getAnimations().length),0)
    if(decline)await d.locator('[data-hall=later]').tap()
    await move(1098)
    await phase('quiet')
    assert.equal((await read()).player.wall.last.outcome,decline?'later':'miss')
    assert.equal((await read()).player.photos[1].back,undefined)
    assert.equal(E.context(await read(),'shen').hallPhoto,undefined)
    await p.close()
  }
  console.log('switch guest portrait, authorship, clothing, rain, decline, missed, reduced motion')
}
async function exits(browser){
  for(const [time,commands,motion,offset] of [
    [1058,[...K.trip,K.step(1058,'open',3,{ms:100}),K.step(1058,'bye',4,{ms:300})],'no-preference',2980],
    [1063,[...K.sign(),K.step(1062,'bye',6,{ms:59830})],'no-preference',-670],
    [1064,K.sign(),'no-preference',-500],
    [1064,K.sign(),'reduce',null],
    [1065,K.sign(),'no-preference',null]]){
    const {p,d,enter,phase}=await setup(browser,time,commands,2,motion)
    await enter()
    await phase('quiet')
    assert.equal(await d.locator('.hallExit').count(),+(offset!==null))
    if(offset!==null){
      const style=await d.locator('.hallScene').evaluate(s=>parseFloat(s.style.getPropertyValue('--leave-age')))
      assert.equal(style,offset)
      assert.equal(await d.locator('.doorSteps').count(),+(offset>0))
    }
    if(time===1063){
      await d.locator('[data-hall=follow]').tap()
      assert.equal(await d.isVisible(),false)
    }
    await p.close()
  }
  console.log('quick, cross-minute, auto, reduced-motion and expired departures')
}
async function home(browser){
  const {p,d,move,enter,read,phase}=await setup(browser,590)
  await enter()
  assert.equal(await d.locator('[data-hall=pin]').count(),0)
  await d.locator('[data-hall=return]').tap()
  const trip=(await read()).player.trip
  assert.equal(trip.to,'boli88')
  await move(trip.until)
  await d.locator('.hallFrame').tap()
  await d.locator('[data-hall=pin]').tap()
  await phase('quiet')
  assert.match(await d.locator('.hallTalk').innerText(),/收工/)
  assert.equal((await read()).player.room,E.presence.home)
  await d.locator('[data-action=close]').tap()
  await p.locator('[data-action=bag]').first().tap()
  await d.locator('.hallLink').tap()
  await phase('quiet')
  await p.close()
  console.log('walk home, return from bag, work shift protected')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await home(browser)
    await boundaries(browser)
    await movements(browser)
    await visit(browser)
    await exits(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,errors.slice(0,4));process.exitCode=1})
