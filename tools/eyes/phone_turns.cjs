// Exercise the real phone, with the room and map behind it. Keep the
// frame-gap report separate from the assertions about the actor and save.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {visit}=require('../whisper_samples.cjs')
const {root,dest}=require('./expression_check.cjs')
const url=pathToFileURL(path.resolve(root,process.env.BAY_WORLD||'build/world','index.html')).href
const rate=Number(process.env.BAY_CPU_RATE||1)
async function check(browser,id,night){
  const page=await browser.newPage({viewport:{width:360,height:760},isMobile:true,hasTouch:true,offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url())})
  const v=visit(id),save=v.file(night?1200:v.at),key='aipet.bay.v1'
  const read=()=>page.evaluate(key=>localStorage.getItem(key),key)
  const tap=q=>page.locator(q).first().tap()
  try{
    // Freeze only the synthetic game minute. Keep native RAF and timers
    // so CPU throttling measures the same callbacks a player gets.
    await page.addInitScript(wall=>{Date.now=()=>wall},JSON.parse(save).wallTime)
    await page.addInitScript(([key,save])=>localStorage.setItem(key,save),[key,save])
    await page.goto(url)
    // Keep references to the actual running animations, so a remount and
    // restart on close cannot masquerade as a resume.
    const follow=selector=>page.evaluateHandle(sel=>{
      const element=document.querySelector(sel)
      const loops=element.getAnimations({subtree:true})
      return loops.find(a=>a.animationName==='eyes-blink'&&a.playState==='running')||
        loops.find(a=>a.effect.getTiming().iterations===Infinity&&a.playState==='running')
    },selector)
    async function state(clock,expected){
      const [connected,mode,delta]=await clock.evaluate(async a=>{
        if(!a)return [false,'missing',0]
        const frame=()=>new Promise(requestAnimationFrame)
        await frame();await frame()
        const before=a.currentTime
        await frame();await frame()
        return [a.effect.target.isConnected,a.playState,a.currentTime-before]
      })
      assert.equal(connected,true,expected+' clock was discarded')
      assert.equal(mode,expected)
      if(mode==='running')assert.ok(delta>0)
      else assert.equal(delta,0)
    }
    const street=await follow('#map')
    await state(street,'running')
    await tap('#phone')
    await tap('#handset [data-go=people]')
    await tap('#handset [data-go=profile][data-id="'+id+'"]')
    await state(street,'paused')
    const portrait=await follow('#handset')
    await state(portrait,'running')
    const before=await read()
    await tap('#handset [data-watch="'+id+'"]')
    await state(portrait,'paused')
    await tap('.lookStudio[open] [data-cue]')
    await page.locator('.lookStudio[open] select[name=crop]').selectOption('neck')
    await tap('.lookStudio[open] [data-heading="2"]')
    const cdp=await page.context().newCDPSession(page)
    if(rate!==1)await cdp.send('Emulation.setCPUThrottlingRate',{rate})
    const report=await page.evaluate(async id=>{
      const dialog=document.querySelector('dialog.lookStudio[open]')
      const stage=dialog.querySelector('.lookStage')
      const frame=()=>new Promise(requestAnimationFrame)
      const actor=stage.querySelector('[data-stride="'+id+'"]')
      const side=actor.querySelector('.cast-side')
      const clock=side.getAnimations().find(a=>a.animationName==='eyes-blink')
      if(!clock)throw Error('no blink '+id)
      let interrupted=false
      clock.addEventListener('cancel',()=>{interrupted=true},{once:true})
      const images=[...actor.querySelectorAll('image')].map(node=>node.getAttribute('href'))
      await Promise.all([...new Set(images)].map(src=>{const im=new Image();im.src=src;return im.decode()}))
      for(let i=0;i<12;i++)await frame()
      const turns=[0,-2,1,2,-1,0,2,-1,-2,0,1,-2]
      let next=0,previous=await frame(),start=previous,at=300,lastBlink=-1,unfinished=0
      const gaps=[],seen=new Set(),history=[]
      const gait=actor.querySelector('.cast-clock').getAnimations()[0]
      // Schedule from actual delivery. A stall should increase elapsed time,
      // never skip an input or send the remaining directions back-to-back.
      while(next<turns.length||previous-start<at+700){
        if(previous-start>60000)throw Error(id+' unresponsive after '+next+' turns')
        const now=await frame()
        gaps.push(now-previous)
        previous=now
        if(!side.isConnected||interrupted||clock.currentTime<lastBlink)
          throw Error(id+' blink interrupted')
        lastBlink=clock.currentTime
        seen.add(+actor.dataset.camera)
        const firing=next<turns.length&&now-start>=at
        if(firing||!history.length||history.at(-1)[2]!==+actor.dataset.facing)
          history.push([Math.round(now-start),Math.round(gaps.at(-1)),+actor.dataset.facing,Math.round(gait.currentTime),Math.round(lastBlink),firing?turns[next]:''])
        if(firing){
          if(next&&+actor.dataset.facing!==turns[next-1])unfinished++
          const heading=turns[next++]
          const button=dialog.querySelector('[data-heading="'+heading+'"]')
          button.click()
          if(button.getAttribute('aria-pressed')!=='true')throw Error('direction selection lost')
          at=now-start+(next<turns.length?660:0)
        }
      }
      // Read the last input after the game's own callback in the final frame.
      await frame()
      if(!side.getAnimations().includes(clock))throw Error(id+' blink replaced')
      gaps.sort((a,b)=>a-b)
      const p=f=>+gaps[Math.floor((gaps.length-1)*f)].toFixed(1)
      const lag=gaps.filter(dt=>dt>50.5)
      return {id,history,scene:document.getElementById('map').dataset.light,
        backdrop:getComputedStyle(stage).backgroundPositionY,turns:next,unfinished,cameras:[...seen].sort((a,b)=>a-b),
        final:+actor.dataset.facing,elapsed:Math.round(previous-start),max:p(1),frames:gaps.length,p50:p(.5),p95:p(.95),long:lag.length,
        longMs:Math.round(lag.reduce((sum,x)=>sum+x,0))}
    },id)
    if(process.env.BAY_TURN_TRACE||report.final!==-2)fs.writeFileSync(path.join(root,'build','turn-debug-'+id+'.json'),JSON.stringify(report))
    delete report.history
    assert.equal(report.scene,night?'night':'day')
    assert.equal(report.backdrop,night?'100%':'0%')
    assert.equal(report.turns,12)
    assert.equal(report.final,-2)
    assert.deepEqual(report.cameras,[-2,-1,0,1,2])
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})
    if(!process.argv.includes('--no-shot'))await page.screenshot({path:path.join(dest,'bay-eyes-turn-'+id+'-'+report.scene+'.png')})
    if(night)await page.keyboard.press('Escape')
    else await tap('.lookStudio[open] [data-exit]')
    await page.waitForSelector('.lookStudio',{state:'detached'})
    await state(portrait,'running')
    await state(street,'paused')
    assert.equal(await read(),before)
    await tap('#handset [data-go=close]')
    await state(street,'running')
    assert.equal(await read(),before)
    assert.deepEqual(errors,[])
    console.log(JSON.stringify({rate,...report}))
  }finally{await page.close()}
}
async function main(){
  assert.ok(Number.isFinite(rate)&&rate>=1&&rate<=10)
  fs.mkdirSync(dest,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const reverse=process.argv.includes('--reverse')
    await check(b,reverse?'qwen':'claude',false)
    await check(b,reverse?'claude':'qwen',true)
  }finally{await b.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
