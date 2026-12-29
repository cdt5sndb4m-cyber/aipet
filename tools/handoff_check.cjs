// Local only. No accounts or regular browser profiles are read.
'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const K=require('./kitchen_samples.cjs')
const E=require('../World/session')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const shop='boli66'
const key='aipet.bay.v1'
const start=(t,...events)=>JSON.stringify({...JSON.parse(K.take(t,[K.avatar,...events],20)),seed:77})
const pathIn=K.walk(1410,shop)
const flip={type:'turnHandle',time:1414,id:'player',site:shop}
const sizes=[280,320,338,390,520,750,860,1280]
const read=async p=>E.load(await p.evaluate(k=>localStorage.getItem(k),key)).state
const errors=[]
async function visit(browser,file,touch=false){
  const p=await browser.newPage({hasTouch:touch,viewport:{width:390,height:760}})
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>errors.push(e.message))
  const clock=JSON.parse(file).wallTime
  await p.clock.install({time:new Date(clock-20000)})
  await p.clock.pauseAt(new Date(clock+2000))
  await p.goto(url)
  await p.evaluate(([key,file])=>localStorage.setItem(key,file),[key,file])
  await p.reload()
  let minute=JSON.parse(file).now
  const next=async target=>{
    await p.clock.fastForward((target-minute)*60000)
    minute=target
    assert.match(await p.locator('#sync').textContent(),/实时/)
  }
  const d=p.locator('#dialog')
  const show=async()=>{
    await p.locator('#panel .outings [data-site=boli66]').first().click()
    await d.locator('[data-blue=open]').click()
  }
  return {p,d,next,show}
}
async function layout(p){
  for(const width of sizes){
    await p.setViewportSize({width,height:width<360?640:800})
    const problems=await p.evaluate(()=>{
      const bad=[]
      const scene=document.querySelector('.crateScene')
      const targets=['dialog[open]','#dialogInner','.blueStory','.crateLink','.crateScene','.tagAsk','.clothNote','.outingLimit','.plannedStop']
      for(const el of document.querySelectorAll(targets.join(','))){
        const rect=el.getBoundingClientRect()
        if(!rect.width)continue
        if(el.scrollWidth>el.clientWidth+1||rect.left<-1||rect.right>innerWidth+1)
          bad.push([el.className||el.id,rect.left,rect.right,el.scrollWidth-el.clientWidth])
      }
      if(scene){
        const actor=scene.querySelector('.crateKeeper')?.getBoundingClientRect()
        const goods=scene.querySelector('[data-blue-crate]')?.getBoundingClientRect()
        if(goods&&(!actor||goods.bottom>actor.bottom+1||goods.top<actor.top))bad.push(['crate clipping'])
        if(scene.querySelector('[data-handle-pad]')?.getBoundingClientRect().height<44)bad.push(['handle size'])
      }
      return bad
    })
    assert.deepEqual(problems,[],'layout at '+width+': '+JSON.stringify(problems))
  }
  await p.setViewportSize({width:390,height:760})
}
async function contact(d){
  const measure=await d.locator('[data-handling=place]').evaluate(root=>{
    const point=(q,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(q.getScreenCTM())
    const joint=name=>root.querySelector('[data-kitchen-joint="'+name+'"]')
    const arm=joint('right'),parcel=joint('parcel'),tape=joint('binding')
    const cuff=root.querySelector('[data-cuff-for=right]'),hand=arm.querySelector('[data-wrist]')
    const tip=cuff.dataset.cuffAt.split(' ').map(Number),heel=hand.dataset.wrist.split(' ').map(Number)
    const animations=root.getAnimations({subtree:true})
    for(const a of animations){
      a.pause()
      a.effect.updateTiming({delay:0})
    }
    const worst={hand:0,parcel:0,tape:0,slip:0}
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
    // Evaluate contacts in a common chest space so zoom does not mask drift.
    const local=pt=>pt.matrixTransform(root.getScreenCTM().inverse())
    const lengths=[]
    let shelf
    for(let t=0;t<=60000;t+=250){
      for(const a of animations)a.currentTime=t
      const palm=local(point(arm))
      const grip=local(point(parcel))
      worst.hand=Math.max(worst.hand,distance(local(point(cuff,...tip)),local(point(hand,...heel))))
      if(t>=3000&&t<=12000)worst.parcel=Math.max(worst.parcel,distance(palm,grip))
      if(t===12000)shelf=grip
      if(t>12000)worst.slip=Math.max(worst.slip,distance(shelf,grip))
      if(t>=18000&&t<=51000)worst.tape=Math.max(worst.tape,Math.abs(palm.x-local(point(tape,17,0)).x))
      if([0,29500,52000].includes(t))lengths.push(tape.getBoundingClientRect().width)
    }
    return {worst,lengths,count:parcel.querySelector('[data-counter-goods]').dataset.counterGoods}
  })
  const {worst,lengths,count}=measure
  assert.equal(count,'2')
  assert.ok(worst.hand<1.6&&worst.parcel<.08&&worst.tape<.08&&worst.slip<.02,JSON.stringify(measure))
  assert.ok(lengths[0]<lengths[1]&&lengths[1]<lengths[2],JSON.stringify(lengths))
  console.log('241 contact samples',worst)
}
async function evening(browser){
  const {p,d,next}=await visit(browser,start(1410))
  await p.locator('[data-outing-limit="5"]').click()
  await layout(p)
  await p.locator('[data-plan-kind=handle]').click()
  assert.match(await d.innerText(),/明天 06:00 才能领货/)
  assert.equal(await d.locator('[data-blue]').count(),0)
  await d.locator('[data-depart=boli66]').click()
  await next(1411)
  assert.equal((await read(p)).player.site,null)
  await next(1412)
  await p.locator('[data-plan-kind=handle]').click()
  assert.match(await d.locator('[data-job=acceptJob]').innerText(),/开仓后/)
  await d.locator('[data-blue=open]').click()
  await layout(p)
  const pad=d.locator('[data-handle-pad]'),b=await pad.boundingBox()
  const x=b.x+b.width*.5,y=b.y+b.height*.26
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x,y+9,{steps:3});await p.mouse.up()
  assert.equal((await read(p)).player.blueBox,undefined)
  // Grab again before the first spring-back has finished.
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x,y+b.height*.4)
  const mid=()=>d.locator('[data-rail]').evaluate(el=>el.innerHTML)
  const stopped=await mid()
  await p.clock.runFor(620)
  assert.equal(await mid(),stopped)
  await p.mouse.move(x,y+b.height*.65,{steps:7});await p.mouse.up()
  await d.locator('[data-phase=waiting]').waitFor()
  const changed=await read(p)
  assert.equal(changed.player.blueBox.turned,1412)
  assert.equal(changed.player.cash,60)
  assert.ok(!changed.player.errand)
  await next(1920)
  assert.equal(await d.locator('[data-phase=waiting]').count(),1,'shift alone cannot sign')
  await next(2086)
  await d.locator('[data-handling=carry]').waitFor()
  await layout(p)
  await next(2087)
  await contact(d)
  assert.equal(await d.locator('.clothNote').count(),0)
  await next(2088)
  await d.locator('[data-phase=letter] [data-tape]').waitFor()
  await d.locator('.notePad').click()
  assert.equal(await d.locator('.clothNote').count(),1)
  assert.equal(await d.locator('[data-topic]').count(),0,'let the employee return to the till')
  await next(2089)
  await layout(p)
  await d.locator('[data-topic=cloth]').click()
  assert.match(await d.locator('.crateLine').innerText(),/原来.*就是你/)
  await p.reload()
  const after=await read(p)
  assert.deepEqual([after.player.blueBox.wrapped,after.player.blueBox.met,after.player.blueBox.topic],[2088,2089,'cloth'])
  assert.equal(after.commands.filter(c=>c.type==='turnHandle').length,1)
  await p.locator('#panel .outings [data-site=boli66]').first().click()
  await d.locator('[data-npc=npc1]').first().click()
  assert.match(await d.locator('[data-crew=npc1]').innerText(),/远舟.*布条/)
  await p.close()
  console.log('night walk, gesture cancel, turn, restock, read, talk, remember, reload')
}
async function other(browser){
  {
    const {p,d,next,show}=await visit(browser,start(1414,pathIn),true)
    await p.emulateMedia({reducedMotion:'reduce'})
    await show()
    await d.locator('.handlePad').tap()
    await d.locator('[data-phase=waiting]').waitFor()
    assert.equal((await read(p)).player.blueBox.turned,1414)
    await next(1800)
    assert.equal(await d.locator('[data-phase=waiting]').count(),1)
    await p.close()
  }
  {
    const {p,d,next,show}=await visit(browser,start(2410,pathIn,flip))
    await show()
    await d.locator('button.primary[data-blue=readTag]').click()
    assert.equal(await d.locator('[data-topic]').count(),0)
    assert.match(await d.innerText(),/小姚的班/)
    await next(3529)
    await d.locator('[data-topic=handle]').click()
    assert.match(await d.locator('.crateLine').innerText(),/省心/)
    await layout(p)
    await p.close()
  }
  console.log('one-tap fallback, reduced motion, off-shift note and conversation next day')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await evening(browser)
    await other(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err,errors);process.exitCode=1})
