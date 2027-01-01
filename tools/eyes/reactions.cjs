'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {open,dest,ids,root}=require('./expression_check.cjs')
const {visit}=require('../whisper_samples.cjs')
const E=require('../../World/session.js')
const url=pathToFileURL(path.resolve(root,process.env.BAY_WORLD||'build/world','index.html')).href
const snap=(page,name)=>page.screenshot({path:path.join(dest,'bay-eyes-'+name+'.png')})
async function privateMessage(browser,id,viewport){
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7500)
  const file=visit(id).file(),key='aipet.bay.v1'
  const tap=q=>page.locator(q).first().tap()
  const saved=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const label=id+'-'+viewport.width
  try{
    await page.clock.setFixedTime(new Date(JSON.parse(file).wallTime))
    await page.addInitScript(([key,file])=>localStorage.setItem(key,file),[key,file])
    await page.goto(url)
    await tap('#phone')
    await tap('#handset [data-go=people]')
    await tap('#handset [data-go=profile][data-id="'+id+'"]')
    await page.locator('.phPortrait [data-live-face]').waitFor()
    const before=await saved()
    await snap(page,'profile-'+label)
    await tap('[data-watch="'+id+'"]')
    const box=page.locator('dialog.lookStudio[open]')
    await box.locator('[data-mood=shy]').tap()
    await page.waitForFunction(()=>document.querySelector('.lookStage [data-reaction="shy"]'))
    await page.evaluate(()=>{
      for(const a of document.querySelector('.lookStage').getAnimations({subtree:true})){
        a.pause();a.effect.updateTiming({delay:0})
        a.currentTime=a.animationName==='eyes-blink'?0:710
      }
    })
    await snap(page,'shy-'+label)
    const inside=await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1)
    assert.ok(inside,label+' face overflow')
    await box.locator('[data-exit]').tap()
    assert.equal(await saved(),before,'preview wrote save')
    await tap('.phProfile [data-go=thread]')
    assert.equal(await page.locator('.phWho [data-reaction]').count(),0)
    for(const [line,mood] of [['你今天真好看','shy'],['怎么做呢？','think'],['我有点难过，陪陪我','listen'],['哈哈，好消息！','joy']]){
      await page.locator('#phDraft').fill(line)
      await tap('#phCompose button')
      const read=await page.evaluate(()=>{
        const who=document.querySelector('.phWho svg')
        const g=who.querySelector('.eye-film')
        const lip=who.querySelector('.lip-film')
        return [who.dataset.reaction,!!g?.getAnimations().some(a=>a.animationName.endsWith('-eyes')),
          !!lip?.getAnimations().some(a=>a.animationName.endsWith('-lips')),who.querySelectorAll('style').length]
      })
      assert.deepEqual(read,[mood,true,true,1],label+' '+line+' '+JSON.stringify(read))
    }
    await snap(page,'chat-'+label)
    const s=E.load(await saved()).state
    assert.ok(s.actors[id].messages.at(-1).role==='assistant')
    assert.ok(s.actors[id].messages.at(-2).text==='哈哈，好消息！')
    await page.waitForFunction(()=>!document.querySelector('.phWho [data-reaction]'))
    assert.equal(await page.locator('.phWho style,.phWho .respondGlow').count(),0)
    console.log('phone',label,'preview, live replies, interruption, cleanup, replay')
    assert.deepEqual(errors,[])
  }catch(e){
    await snap(page,'chat-error-'+label)
    console.log(errors);throw e
  }finally{await page.close()}
}
async function mirror(browser,reduced){
  const {page,errors}=await open(browser,{reducedMotion:reduced?'reduce':'no-preference'})
  try{
    const result=await page.evaluate(async list=>{
      const next=()=>new Promise(requestAnimationFrame)
      const fail=detail=>{throw Error(JSON.stringify(detail))}
      const low=matchMedia('(prefers-reduced-motion: reduce)').matches
      let phrases=0
      for(const id of list){
        const before=JSON.stringify(sample)
        BayFitting.mirror(sample,id,{face:true})
        const box=document.querySelector('.cueMode[open]'),stage=box.querySelector('.lookStage')
        const svg=stage.querySelector('svg'),eye=svg.querySelector('.eye-film'),lip=svg.querySelector('.lip-film')
        const value=(node,key)=>+getComputedStyle(node).getPropertyValue(key)
        for(const [mood,name] of Object.entries(BayExpression.buttons)){
          box.querySelector('[data-mood="'+mood+'"]').click()
          const words=mood==='listen'?BayExpression.mirrorLine(id):BayExpression.sample(id,mood)
          if(words&&!box.querySelector('.studioWords').textContent.includes(words))fail([id,'caption'])
          const plan=BayExpression.track(id,mood,words)
          if(svg.dataset.reaction!==mood)fail([id,name,'not triggered'])
          const clocks=stage.getAnimations({subtree:true})
          if(low){
            if(clocks.length)fail([id,'low motion',clocks.map(a=>a.animationName)])
            if(getComputedStyle(eye).transform==='none')fail([id,'missing still'])
          }else{
            const pulse=eye.getAnimations().find(a=>a.animationName==='eyes-blink')
            if(!pulse)fail([id,'lost blink'])
            for(const a of clocks){a.pause();a.effect.updateTiming({delay:0})}
            for(const [ms,look,held] of plan.eye){
              for(const c of clocks)c.currentTime=c===pulse?0:ms+5
              if(value(eye,'--frame')!==look)fail([id,mood,ms,look,value(eye,'--frame')])
              pulse.currentTime=pulse.effect.getKeyframes()[2].offset*pulse.effect.getTiming().duration+5
              if(value(eye,'--frame')!==(held?look:7))fail([id,mood,ms,'overlap'])
            }
            if(mood!=='blink')for(const [ms,sound] of plan.mouth){
              for(const c of lip.getAnimations())c.currentTime=ms+3
              if(value(lip,'--vowel')!==sound)fail([id,mood,ms,'speech',sound,value(lip,'--vowel')])
            }
          }
          phrases++
        }
        box.querySelector('[data-cue]').click()
        if(!box.querySelector('[data-pose=wait][aria-pressed=true]')||stage.querySelector('[data-reaction]'))fail([id,'return'])
        const lens=box.querySelector('[name=crop]')
        lens.value='neck'
        lens.dispatchEvent(new Event('change',{bubbles:true}))
        const frame=stage.querySelector('svg').getAttribute('viewBox')
        const [,top,width,height]=frame.split(' ').map(Number)
        if(top>1||top< -2||width!==height||width<45||width>65)fail([id,'shoulders',frame])
        box.querySelector('[data-pose=chat]').click()
        const reply=stage.querySelector('svg[data-mirror-line]')
        if(reply?.getAttribute('viewBox')!==frame)fail([id,'reframed on speech'])
        if(!reply||reply.dataset.mirrorLine!==BayExpression.mirrorLine(id)||
           !box.querySelector('.studioNote small').textContent.includes(reply.dataset.mirrorLine))fail([id,'solo line'])
        if(low){
          if(stage.getAnimations({subtree:true}).length)fail([id,'moving reply'])
        }else{
          const voice=()=>stage.querySelector('.lip-film').getAnimations().find(a=>a.animationName.endsWith('-lips'))
          const first=voice()
          if(reply.dataset.reaction!=='listen'||!first)fail([id,'no solo speech'])
          // Let the first line start. Interrupt and immediately restart
          // before the old animationcancel has been dispatched.
          await next();await next()
          box.querySelector('[data-pose=wait]').click()
          box.querySelector('[data-pose=chat]').click()
          await next();await next()
          const lip=stage.querySelector('.lip-film'),second=voice()
          if(!second||first===second||!stage.querySelector('svg[data-reaction=listen]'))
            fail([id,'old cue stopped the new reply'])
          const expected=BayExpression.track(id,'listen',BayExpression.mirrorLine(id))
          second.pause()
          for(const [ms,sound] of expected.mouth){
            second.currentTime=ms+3
            if(value(lip,'--vowel')!==sound)fail([id,'restarted mouth',ms,sound])
          }
        }
        if(id==='claude'||id==='qwen'){
          // A costume swaps the painted rig for a scaled head. Its chin
          // should remain at the same neck joint when a reply starts.
          const pose=k=>box.querySelector('[data-pose='+k+']').click()
          pose('wait')
          const coat=box.querySelector('[name=coat]')
          coat.selectedIndex=1
          coat.dispatchEvent(new Event('change',{bubbles:true}))
          const chin=()=>{
            const head=stage.querySelector('.figure-head[transform]')
            const root=stage.querySelector('svg')
            if(!head||stage.querySelector('[data-mirror-cast]'))fail([id,'wrong costume'])
            return new DOMPoint(50,67).matrixTransform(root.getScreenCTM().inverse().multiply(head.getScreenCTM()))
          }
          const rest=chin()
          pose('chat')
          await next()
          const start=chin()
          if(Math.hypot(rest.x-start.x,rest.y-start.y)>2)fail([id,'displaced head',rest,start])
          if(!low&&!stage.querySelector('svg[data-reaction=listen]'))fail([id,'missing costume cue'])
        }
        box.querySelector('[data-exit]').click()
        if(before!==JSON.stringify(sample))fail([id,'save'])
      }
      return {low,phrases,solo:list.length}
    },ids)
    assert.deepEqual(errors,[])
    console.log(result)
  }finally{await page.close()}
}
// The world keeps its own minute even with a portrait and phone stacked.
// At the night boundary the map may be redrawn. The top actor must survive.
async function sunset(browser){
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const data=visit('qwen').file(1139),key='aipet.bay.v1',wall=JSON.parse(data).wallTime
  const tap=q=>page.locator(q).first().tap()
  const read=async()=>E.load(await page.evaluate(k=>localStorage.getItem(k),key)).state
  try{
    await page.addInitScript(({key,data,wall})=>{
      Date.now=()=>wall
      localStorage.setItem(key,data)
    },{key,data,wall})
    await page.goto(url)
    await tap('#phone')
    await tap('#handset [data-go=people]')
    await tap('#handset [data-go=profile][data-id=qwen]')
    const before=await read()
    await tap('#handset [data-watch=qwen]')
    await tap('.lookStudio[open] [data-cue]')
    await tap('.lookStudio[open] [data-heading="1"]')
    const report=await page.evaluate(async night=>{
      const stage=document.querySelector('.lookStudio[open] .lookStage')
      const actor=stage.querySelector('[data-stride=qwen]')
      const side=actor.querySelector('.cast-side')
      const blink=side.getAnimations().find(a=>a.animationName==='eyes-blink')
      const phase=()=>document.getElementById('map').dataset.light
      const bg=()=>getComputedStyle(stage).backgroundPositionY
      const frame=()=>new Promise(requestAnimationFrame)
      await frame();await frame()
      const prior=[phase(),bg()],time=blink.currentTime,start=performance.now()
      Date.now=()=>night
      while(phase()!=='night'&&performance.now()-start<8000)await frame()
      await frame();await frame()
      return {prior,after:[phase(),bg()],actor:actor.isConnected&&side.getAnimations().includes(blink)&&
        blink.currentTime>time&&blink.playState==='running',view:actor.dataset.camera}
    },wall+60000)
    assert.deepEqual(report,{prior:['dusk','0%'],after:['night','100%'],actor:true,view:'1'})
    await snap(page,'turn-dusk-to-night')
    await tap('.lookStudio[open] [data-exit]')
    await tap('#handset [data-go=close]')
    await page.waitForSelector('.lookStudio',{state:'detached'})
    await page.waitForFunction(()=>document.querySelector('#map').getAnimations({subtree:true})
      .some(a=>a.animationName==='eyes-blink'&&a.playState==='running'))
    const after=await read()
    assert.equal(after.now,before.now+1)
    assert.deepEqual(after.commands,before.commands)
    assert.deepEqual(errors,[])
    console.log('18:59 → 19:00',report)
  }finally{await page.close()}
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    if(process.argv.includes('--sunset'))return await sunset(b)
    if(!process.argv.includes('--phone')){
      await mirror(b,false)
      await mirror(b,true)
    }
    if(!process.argv.includes('--mirror')){
      await privateMessage(b,'claude',{width:390,height:844})
      await privateMessage(b,'qwen',{width:320,height:568})
      await sunset(b)
    }
  }finally{await b.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
