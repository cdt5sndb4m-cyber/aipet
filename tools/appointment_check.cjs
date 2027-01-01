// The normal foreground clock and player-controlled waits, in disposable profiles.
'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const E=require('../World/session'),K=require('./kitchen_samples.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const key='aipet.bay.v1',errors=[]
async function run(browser,stale){
  const file=K.take(1080,K.trip),time=JSON.parse(file).wallTime
  const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce',offline:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(45000)
  await p.clock.install({time:new Date(time-20000)})
  await p.clock.pauseAt(new Date(time+12000))
  await p.addInitScript(([key,file])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,file)
  },[key,file])
  await p.goto(url)
  const read=async()=>E.load(await p.evaluate(k=>localStorage.getItem(k),key)).state
  const tap=sel=>p.locator(sel).first().tap()
  if(!stale){
    await tap('header .clock')
    await tap('#gameTime [data-pace=pause]')
    assert.equal((await read()).timeline.pace,'pause')
  }
  await tap('#people [data-person=shen]')
  await tap('#panel [data-action=invite]')
  await p.selectOption('#where','cafe')
  await p.selectOption('#when','1110')
  assert.match(await p.innerText('#inviteRoute'),/玻璃塔路.*步行/)
  for(const [width,height] of [[280,490],[320,568],[960,740],[390,844]]){
    await p.setViewportSize({width,height})
    assert.ok(await p.locator('#dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1),'overflow '+width)
  }
  if(stale){
    // Keep the form in front. The first tick starts the clock, then twelve
    // one-second ticks give it one minute without simulating a suspended tab.
    for(let i=0;i<13;i++)await p.clock.fastForward(1000)
    assert.equal((await read()).now,1081)
    assert.equal(await p.inputValue('#when'),'')
    assert.equal(await p.inputValue('#where'),'cafe')
    assert.equal(await p.isDisabled('#invite button'),true)
    assert.match(await p.innerText('#inviteRoute'),/第1天 18:30.*不足半小时/)
    if(process.env.BAY_CHECKS)await p.screenshot({path:path.join(process.env.BAY_CHECKS,'bay-appointment-expired.png')})
    const before=await read()
    assert.equal(before.commands.length,K.trip.length)
    await p.selectOption('#when','1110')
    assert.match(await p.innerText('#when option:checked'),/第2天 18:30/)
    await tap('#invite button')
    assert.equal((await read()).actors.shen.date.at,1110+E.DAY)
  }else{
    await tap('#invite button')
    assert.equal((await read()).actors.shen.date.at,1110)
    await tap('#people [data-action=outside]')
    await tap('#forecast button')
    await tap('.prom [data-depart=boli92]')
    const arrived=await read()
    assert.equal(arrived.now,1090)
    assert.equal(arrived.player.trip,null)
    assert.equal(arrived.player.site,'boli92')
    assert.equal(arrived.actors.shen.kept,0)
    assert.equal(arrived.commands.at(-1).time,1080)
    await tap('.prom [data-wait-till="1110"]')
    assert.equal((await read()).now,1110)
    await p.reload()
    const waiting=await read()
    assert.equal(waiting.timeline.pace,'pause')
    assert.equal(waiting.now,1110)
    assert.equal(waiting.actors.shen.mode,'wait')
    assert.equal(waiting.actors.shen.kept,0)
    assert.deepEqual(waiting.commands,arrived.commands)
    assert.match(await p.innerText('#forecast'),/等到 18:45/)
    await tap('#forecast button')
    if(process.env.BAY_CHECKS)await p.screenshot({path:path.join(process.env.BAY_CHECKS,'bay-appointment-waiting.png')})
    await tap('#panel [data-action=attend]')
    assert.equal((await read()).actors.shen.kept,1)
    assert.equal(await p.locator('#forecast button').count(),0)
    await tap('header .clock')
    await tap('#gameTime [data-action=finishTask]')
    const finished=await read()
    assert.equal(finished.now,1125)
    assert.equal(finished.player.busy,null)
    assert.equal(finished.actors.shen.kept,1)
  }
  await p.close()
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    for(const stale of [true,false])await run(browser,stale)
    assert.deepEqual(errors,[])
    console.log('Expired slot, explicit reselection, paused direct walk, wait, reload, attendance and completion passed')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
