// Offline, command-built visits only. Enter the calendar and mirror through
// the actual handset so rebuilding the phone or its host can fail this test.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {visit}=require('./whisper_samples.cjs')
const {encounter,file}=require('./outing_samples.cjs')
const E=require('../World/session')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const checks=process.env.BAY_CHECKS||path.join(root,'build/checks',version)
const url=pathToFileURL(path.resolve(root,process.env.BAY_WORLD||'build/world','index.html')).href
const slot='aipet.bay.v1'
const studio='.lookStudio[open] ',stage=studio+'.lookStage'
const ph='dialog[open]#handset ',scene=ph+'.outingStage'
const outing=op=>ph+'[data-outing="'+op+'"]'
const tap=(page,q)=>page.locator(q).first().tap()
const shot=(page,name)=>page.screenshot({path:path.join(checks,'bay-acting-'+name+'.png')})
const read=async page=>E.load(await page.evaluate(k=>localStorage.getItem(k),slot)).state
async function run(browser,raw,width,reduce,fn,movingClock=false){
  const page=await browser.newPage({viewport:{width,height:width===320?568:844},offline:true,
    isMobile:true,hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'})
  const errors=[],s=E.load(raw).state,wall=JSON.parse(raw).wallTime
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url())})
  page.setDefaultTimeout(12000)
  try{
    if(movingClock)await page.clock.install({time:new Date(wall)})
    else await page.clock.setFixedTime(wall+55000)
    await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[slot,raw])
    await page.goto(url,{timeout:45000})
    await tap(page,'#phone')
    const advance=async now=>{
      const target=wall+(now-s.now)*60000
      // For longer visits the wall and monotonic clocks must advance together.
      if(movingClock)await page.clock.fastForward(target-await page.evaluate(()=>Date.now()))
      else await page.clock.setFixedTime(target)
      await page.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key)).now===n,[slot,now])
    }
    const count=await fn(page,s,advance)
    const end=await read(page)
    assert.deepEqual(end.commands.slice(0,s.commands.length),s.commands)
    assert.equal(end.commands.length,s.commands.length+(count||0))
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}
async function openPair(page,key){
  await tap(page,outing('open'))
  await tap(page,outing('pair')+'[data-key="'+key+'"]')
}
async function openMirror(page,id,crop='full'){
  await tap(page,ph+'[data-go=people]')
  await tap(page,ph+'[data-go=profile][data-id="'+id+'"]')
  await tap(page,ph+'[data-watch="'+id+'"]')
  await tap(page,studio+'[data-cue]')
  if(crop!=='full')await page.locator(studio+'select[name=crop]').selectOption(crop)
}
async function continuity(browser,key,reduce=false){
  // Start near the end, crossing two minute boundaries in 65 seconds
  // of wall time. The normal device-clock checks remain in force.
  const start=encounter(key),end=E.load(start).state.outings.trip.end
  const raw=file(end-2,[],{commands:JSON.parse(start).commands})
  await run(browser,raw,reduce?320:390,reduce,async(page,s,advance)=>{
    const trip=s.outings.trip
    await openPair(page,key)
    const captions=page.locator(scene+' [data-voice]')
    const ready=()=>page.waitForFunction(q=>{
      const figures=document.querySelectorAll(q+' .outingFigure')
      return figures.length===2&&[...figures].every(el=>getComputedStyle(el).visibility==='visible'&&
        !el.querySelector('[data-no-angles]'))
    },scene)
    await ready()
    assert.equal(await captions.count(),4)
    // A normal minute refresh used to interrupt the second speaker and
    // restart line one. Keep the same nodes and clocks, including the lips.
    if(!reduce)await page.waitForFunction(q=>+getComputedStyle(document.querySelectorAll(q+' [data-voice]')[1]).opacity>.95,scene)
    const playing=await page.locator(scene).evaluateHandle((el,index)=>{
      const line=el.querySelectorAll('[data-voice]')[index]
      const parts=[line,...el.querySelectorAll('.outingFigure svg,.outingAngle,.lip-film')]
      const clocks=parts.flatMap(n=>n.getAnimations().map(a=>[n,a,a.currentTime]))
      return {el,parts,clocks,line}
    },reduce?0:1)
    await advance(s.now+1)
    const same=await playing.evaluate(async({el,parts,clocks,line})=>{
      await new Promise(requestAnimationFrame)
      return {connected:el.isConnected&&parts.every(n=>n.isConnected),
        running:clocks.every(([node,anim,t])=>node.getAnimations().includes(anim)&&anim.currentTime>t),
        count:clocks.length,voice:line.dataset.voice,visible:+getComputedStyle(line).opacity>.5}
    })
    assert.ok(same.connected&&same.running&&same.visible,key+' interrupted '+JSON.stringify(same))
    assert.ok(reduce?same.count===0:same.count>=5)
    assert.equal(same.voice,trip.ids[reduce?0:1])
    await shot(page,key+(reduce?'-still':'-second'))
    await tap(page,outing('reply')+'[data-pick="0"]')
    await ready()
    assert.equal(await playing.evaluate(({el})=>el.isConnected),false)
    await playing.dispose()
    assert.equal(await captions.count(),2)
    const reply=await read(page)
    assert.equal(reply.player.keepsakes.answers[trip.serial].pick,0)
    await tap(page,outing('part')+'[data-part=lines]')
    await ready()
    assert.equal(await captions.count(),4)
    await tap(page,outing('part')+'[data-part=reply]')
    await ready()
    assert.equal(await captions.count(),2)
    await advance(trip.end)
    await page.locator(ph+'.otLetter').waitFor()
    await ready()
    assert.equal(await page.locator(outing('reply')).count(),0)
    assert.equal(await captions.count(),2)
    assert.equal((await read(page)).outings.book.at(-1).serial,trip.serial)
    console.log(key,reduce?'still':'live',same.count,'clocks, reply, replay, end')
    return 1
  })
}

async function mirror(browser,id,reduce=false){
  const width=reduce||id==='glm'?320:390
  await run(browser,visit(id).file(),width,reduce,async page=>{
    const close=id==='claude'||id==='kimi'
    await openMirror(page,id,close?'neck':'full')
    await tap(page,studio+'[data-heading="2"]')
    await page.waitForFunction(q=>{
      const a=document.querySelector(q+' [data-stride]')
      return a?.dataset.facing==='2'&&!a.hasAttribute('data-no-angles')
    },stage)
    const result=await page.locator(studio.trim()).evaluate(async(dialog,{id,reduce})=>{
      const stage=dialog.querySelector('.lookStage')
      const pick=q=>dialog.querySelector(q).click()
      const pose=name=>pick('[data-pose="'+name+'"]')
      const turn=n=>pick('[data-heading="'+n+'"]')
      const current=()=>stage.querySelector('[data-stride]')
      const actor=current(),shen=id==='shen'
      const camera=()=>shen?Math.round(+actor.dataset.facing):+actor.dataset.camera
      const clock=()=>actor.querySelector('.cast-clock,.shen-strip').getAnimations()[0]
      const playing=clock()
      const check=(ok,why)=>{if(!ok)throw Error(id+' '+why)}
      const next=()=>new Promise(requestAnimationFrame)
      const variable=(el,k)=>getComputedStyle(el).getPropertyValue('--'+k).trim()
      const once=async(test,ms=2200)=>{
        const start=performance.now()
        while(!test()&&performance.now()-start<ms)await next()
        check(test(),'transition did not finish')
      }
      const phase=el=>{
        const blink=el?.getAnimations().find(a=>a.animationName==='eyes-blink')
        if(!blink)return null
        return document.timeline.currentTime-blink.currentTime+blink.effect.getTiming().delay
      }
      const carry=()=>stage.getAnimations({subtree:true}).filter(a=>!a.animationName&&a.effect.target.hasAttribute('data-bone'))
      const inFrame=()=>{
        check(dialog.scrollWidth<=dialog.clientWidth+1,'horizontal scroll')
        const r=dialog.getBoundingClientRect()
        const line=dialog.querySelector('.studioNote small').getBoundingClientRect()
        check(line.bottom<=r.bottom+1&&line.top>=r.top,'reply below fold')
        for(const b of dialog.querySelectorAll('select,button,small')){
          const p=b.getBoundingClientRect()
          if(p.width)check(p.left>=r.left-1&&p.right<=r.right+1,'overflow '+b.textContent)
        }
      }
      inFrame()
      const painting=stage.querySelector('[data-painting]')
      const front=stage.querySelector('.eye-film')
      const blink=front?.getAnimations().find(a=>a.animationName==='eyes-blink')
      const before=phase(actor.querySelector('.cast-side,.shen-gaze'))
      if(!reduce&&!shen)check(before!==null,'missing side lids')
      const frames=new Set([camera()])
      pose('wait')
      check(dialog.querySelector('[data-pose=wait]').getAttribute('aria-pressed')==='true','stale button')
      if(reduce)check(!current(),'delayed reduced stand')
      const start=performance.now()
      // A mirror may keep the group but must release its stride and clock.
      while(current()&&performance.now()-start<2000){
        check(actor===current()&&clock()===playing,'stride reset')
        frames.add(camera())
        await next()
      }
      check(!current()&&stage.querySelector('[data-motion=idle]'),'stand')
      const settling=carry()
      if(!reduce){
        check([...frames].join()==='2,1,0','stop path '+[...frames])
        if(!shen){
          const after=phase(stage.querySelector('.eye-film'))
          check(after!==null&&Math.abs(before-after)<70,'blink offset '+before+' '+after)
          check(settling.length>0,'no joint handoff')
          check(!stage.querySelector('.cast-clock,.cast-side,[data-camera]'),'hidden walker left behind')
          check(painting&&painting===stage.querySelector('[data-painting]'),'replaced the front painting')
          check(blink&&front.getAnimations().includes(blink),'front blink reset on stop')
        }
      }
      await once(()=>carry().length===0)
      pose('chat')
      inFrame()
      const line=BayExpression.mirrorLine(id)
      const expected=BayExpression.track(id,'listen',line)
      const eye=stage.querySelector('.eye-film'),lip=stage.querySelector('.lip-film')
      const speech=stage.querySelector('[data-motion=talk]')
      check(speech&&dialog.querySelector('.studioNote small').textContent.includes(line),'wrong speech')
      let first
      if(reduce){
        check(!stage.getAnimations({subtree:true}).length,'animation in still mode')
      }else{
        const anim=lip.getAnimations().find(a=>a.animationName.endsWith('-lips'))
        check(anim&&stage.querySelector('.respondBrow'),'missing reply')
        check(variable(lip,'vowel')==='0'&&variable(eye,'expression')!=='9','started in the middle of an answer')
        check(variable(eye,'look')===String(expected.eye[0][1]),'wrong glance')
        await once(()=>+variable(lip,'vowel')>0)
        first=anim.currentTime
        check(first>=expected.start-2&&first<expected.start+175,'first syllable '+first+' / '+expected.start)
        check(!carry().length,'transient animation leaked')
      }
      // Interrupt both a pending stand and a pending line with a new turn.
      turn(-1)
      await once(()=>current()?.dataset.facing==='-1')
      const last=current()
      pose('wait')
      turn(2)
      await once(()=>current()?.dataset.facing==='2')
      if(!reduce)check(last===current(),'interrupt remounted walker')
      pose('chat')
      await once(()=>!!stage.querySelector('[data-motion=talk]'))
      check(!stage.querySelector('[data-stride]'),'stale walker')
      check(dialog.querySelector('[data-pose=chat]').getAttribute('aria-pressed')==='true','lost chat')
      const answer=stage.querySelector('svg')
      if(!reduce&&!shen){
        check(painting===answer.querySelector('[data-painting]'),'lost painting on second turn')
        check(front.getAnimations().includes(blink),'lost blink on answer')
      }
      const words=BayExpression.mirrorLine(id,true)
      check(words!==line&&answer.dataset.mirrorLine===words,'no response to the turn')
      check(dialog.querySelector('.studioNote small').textContent==='「'+words+'」','stale caption')
      const box=stage.getBoundingClientRect()
      return {frames:[...frames],joints:settling.length,first:Math.round(first||0),box:[box.x,box.y,box.width]}
    },{id,reduce})
    await shot(page,id+(reduce?'-still':'-talk'))
    if(!reduce){
      await page.waitForFunction(q=>!document.querySelector(q+' svg[data-reaction]'),stage)
      assert.equal(await page.locator(stage+' .respondDetails').count(),0)
      // After the one-shot reply the old cast-answer loop used to start
      // talking again. Replaying must leave the figure and its blink alone.
      const replay=await page.locator(stage).evaluate(async stage=>{
        const svg=stage.querySelector('svg'),lip=svg.querySelector('.lip-film'),eye=svg.querySelector('.eye-film')
        const blink=eye.getAnimations().find(a=>a.animationName==='eyes-blink')
        const line=svg.dataset.mirrorLine
        const next=()=>new Promise(requestAnimationFrame)
        const first=performance.now()
        while(performance.now()-first<410){
          if(lip.getAnimations().length||+getComputedStyle(lip).getPropertyValue('--vowel')!==0)return 'kept talking'
          if(eye.getAnimations().some(a=>a.animationName==='eyes-answer'))return 'replayed smile'
          await next()
        }
        const button=stage.closest('dialog').querySelector('[data-pose=chat]')
        button.click()
        const cue=lip.getAnimations().find(a=>a.animationName.endsWith('-lips'))
        if(!cue||!svg.isConnected||svg.dataset.mirrorLine!==line)return 'remounted or lost replay'
        button.click()
        if(!lip.getAnimations().includes(cue))return 'interrupted a reply'
        const start=performance.now()
        while(!+getComputedStyle(lip).getPropertyValue('--vowel')&&performance.now()-start<1450)await next()
        if(!+getComputedStyle(lip).getPropertyValue('--vowel'))return 'no second phrase'
        if(!blink||!eye.getAnimations().includes(blink))return 'blink reset on replay'
        return ''
      })
      assert.equal(replay,'',id+' '+replay)
    }
    await tap(page,studio+'[data-heading="2"]')
    await tap(page,studio+'[data-pose=wait]')
    await tap(page,studio+'[data-exit]')
    await page.waitForSelector(studio.trim(),{state:'detached'})
    console.log(id,reduce?'still':'turn',result.frames.join('/'),result.joints,'joints, first syllable',result.first)
  })
}

// Hold the local decode promise, not the browser clock. The real game must
// keep a complete pose in the meantime, then honor the latest heading.
async function delaySheet(page,id){
  await page.evaluate(id=>{
    const decode=SVGImageElement.prototype.decode
    const wait=new Promise((resolve,reject)=>{
      window.releaseSheet=ok=>ok?resolve():reject(new Error('unavailable test sheet'))
    })
    SVGImageElement.prototype.decode=function(){
      if(this.getAttribute('href')!==id+'_angles.png')return decode.call(this)
      window.heldSheet=true
      return wait.then(()=>decode.call(this))
    }
  },id)
}
// When a conversation covers the street, the time and the live state
// must advance even if the hidden figures await a single redraw.
async function street(browser,exit){
  const narrow=exit!=='wide'
  await run(browser,encounter('thread'),narrow?390:780,false,async(page,s,advance)=>{
    await openPair(page,'thread')
    await page.waitForFunction(q=>document.querySelector(q)&&!document.querySelector(q+' [data-no-angles]'),scene)
    const shown=await page.evaluateHandle(()=>{
      const list=document.querySelector('#phList')
      list.scrollTop=34
      return {pin:document.querySelector('#pins button'),list,top:list.scrollTop,stage:list.querySelector('.outingStage')}
    })
    for(const step of [1,2]){
      await advance(s.now+step)
      const now=await read(page)
      assert.equal(await page.locator('#time').textContent(),E.real.label(now))
      const report=await shown.evaluate(({pin,stage,top,list})=>[pin.isConnected,stage.isConnected,Math.abs(list.scrollTop-top)<=1])
      assert.deepEqual(report,[narrow,true,true],exit+' covered frame')
    }
    if(exit==='resize')await page.setViewportSize({width:770,height:680})
    else if(exit==='visit')await tap(page,outing('visit')+'[data-key="thread"]')
    else await tap(page,ph+'[data-go="'+(exit==='back'?'back':'close')+'"]')
    await page.waitForFunction(({pin})=>!pin.isConnected,shown)
    await shown.dispose()
    const fresh=await page.evaluateHandle(()=>document.querySelector('#pins button'))
    assert.ok(await fresh.evaluate(pin=>pin?.isConnected&&
      getComputedStyle(pin.parentNode).display!=='none'&&
      !document.getElementById('town').classList.contains('replacingPins')))
    if(exit==='visit')await page.locator('#dialog[open] .outingPair[data-company="thread"]').waitFor()
    if(exit==='resize')await page.locator(scene).waitFor()
    if(exit==='back')await page.locator(ph+'[data-outing=pair]').first().waitFor()
    await shot(page,'return-'+exit)
    await advance(s.now+3)
    assert.equal(await fresh.evaluate(pin=>pin.isConnected),false,exit+' stale route')
    await fresh.dispose()
    console.log('street',exit,'clock, scroll, latest figures, next minute')
  },true)
}

async function room(browser,key,id){
  await run(browser,encounter(key),390,false,async(page,s,advance)=>{
    await openPair(page,key)
    await tap(page,outing('visit')+'[data-key="'+key+'"]')
    const row='#dialog[open] .room .outingPair[data-company="'+key+'"]'
    const angle=row+' .outingAngle[data-actor="'+id+'"]'
    await page.waitForFunction(q=>{
      const r=document.querySelector(q)
      return r&&r.querySelectorAll('.outingAngle').length===2&&!r.querySelector('[data-no-angles]')
    },row)
    const old=await page.locator(angle).elementHandle()
    // A second decode may resolve after a paint even on a cache hit.
    // Hold it over several frames and inspect the replacement itself.
    await delaySheet(page,id)
    await advance(s.now+1)
    await page.waitForFunction(q=>window.heldSheet&&document.querySelector(q),angle)
    assert.equal(await old.evaluate(el=>el.isConnected),false)
    await old.dispose()
    const visible=()=>page.locator(row+' .outingAngle').evaluateAll(all=>all.map(el=>getComputedStyle(el).visibility))
    assert.deepEqual(await visible(),['visible','visible'])
    await shot(page,key+'-room-minute')
    await page.evaluate(()=>releaseSheet(true))
    await page.waitForFunction(q=>!document.querySelector(q+' [data-no-angles]'),row)
    assert.deepEqual(await visible(),['visible','visible'])
    console.log(key,'both actors visible across room refresh')
  })
}
async function late(browser,failed){
  const id=failed?'claude':'qwen'
  await run(browser,visit(id).file(),390,false,async page=>{
    await openMirror(page,id)
    await delaySheet(page,id)
    await tap(page,studio+'[data-heading="2"]')
    await page.waitForFunction(q=>window.heldSheet&&document.querySelector(q+' [data-facing="2"]'),stage)
    const visible=()=>page.locator(stage).evaluate(el=>['.cast-front','.cast-side'].map(sel=>getComputedStyle(el.querySelector(sel)).visibility))
    assert.deepEqual(await visible(),['visible','hidden'])
    await tap(page,studio+'[data-heading="-1"]')
    await page.waitForFunction(q=>document.querySelector(q+' [data-facing="-1"]'),stage)
    await page.evaluate(ok=>releaseSheet(ok),!failed)
    await page.waitForFunction(q=>document.querySelector(q+' [data-stride]').dataset.noAngles!=='loading',stage)
    assert.deepEqual(await visible(),failed?['visible','hidden']:['hidden','visible'])
    await shot(page,id+'-late')
    console.log(id,failed?'broken sheet kept the front':'late sheet followed latest direction')
  })
  await run(browser,encounter('tide'),390,false,async page=>{
    await delaySheet(page,'qwen')
    await openPair(page,'tide')
    await page.waitForFunction(()=>window.heldSheet)
    const figures=()=>page.locator(scene+' .outingFigure').evaluateAll(all=>all.map(el=>getComputedStyle(el).visibility))
    assert.deepEqual(await figures(),['hidden','hidden'])
    await page.evaluate(ok=>releaseSheet(ok),!failed)
    await page.waitForFunction(q=>!document.querySelector(q+' [data-no-angles=loading]'),scene)
    assert.deepEqual(await figures(),['visible','visible'])
    const first=page.locator(scene+' [data-member=qwen]')
    assert.equal(await first.locator(failed?'[data-painting=qwen]':'.outingAngle').count(),1)
    await shot(page,failed?'tide-fallback':'tide-ready')
    console.log('tide',failed?'front fallback':'pair revealed together')
  })
}

async function step(browser){
  await run(browser,visit('shen').file(),390,false,async page=>{
    await openMirror(page,'shen','neck')
    const lens=()=>page.locator(stage+' > svg').getAttribute('viewBox')
    const standing=await lens()
    const [x,,width]=standing.split(' ').map(Number)
    assert.ok(Math.abs(x+width/2-50)<.01,'off-centre shoulder view')
    await page.evaluate(()=>{
      const decode=HTMLImageElement.prototype.decode
      const wait=new Promise(resolve=>{window.startStep=resolve})
      HTMLImageElement.prototype.decode=function(){
        if(!this.src.endsWith('/shen_stride.png'))return decode.call(this)
        window.heldStep=true
        return wait.then(()=>decode.call(this))
      }
    })
    await tap(page,studio+'[data-heading="2"]')
    await page.waitForFunction(()=>window.heldStep)
    await page.locator(stage+' [data-motion=idle]').waitFor()
    await tap(page,studio+'[data-pose=chat]')
    await page.evaluate(()=>startStep())
    await page.locator(stage+' [data-motion=talk]').waitFor()
    await page.waitForFunction(q=>+getComputedStyle(document.querySelector(q+' .lip-film')).getPropertyValue('--vowel')>0,stage)
    assert.equal(await page.locator(stage+' [data-stride]').count(),0)
    await tap(page,studio+'[data-heading="2"]')
    await page.waitForFunction(q=>document.querySelector(q+' [data-facing="2"]'),stage)
    assert.equal(await lens(),standing)
    console.log('shen kept the standing pose and crop, late walk could not interrupt chat')
  })
}
async function main(){
  fs.mkdirSync(checks,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-background-networking']})
  try{
    if(!process.argv.includes('--street')){
      for(const [key,id] of [['thread','qwen'],['moon','kimi'],['ink','claude']])await room(browser,key,id)
      if(process.argv.includes('--rooms'))return
    }
    for(const exit of ['close','resize','visit','back','wide'])await street(browser,exit)
    if(process.argv.includes('--street'))return
    for(const key of ['ink','thread','tide','moon'])await continuity(browser,key)
    await continuity(browser,'thread',true)
    for(const id of ['claude','qwen','kimi','glm','shen'])await mirror(browser,id)
    for(const id of ['qwen','shen'])await mirror(browser,id,true)
    await late(browser,false)
    await late(browser,true)
    await step(browser)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
