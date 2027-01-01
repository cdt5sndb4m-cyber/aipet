// Offline, synthetic visits. Run --inspect separately: collecting a timeline
// and watching decode promises perturbs the frame intervals being compared.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {visit}=require('./whisper_samples.cjs')
const E=require('../World/session')
const root=path.resolve(__dirname,'..')
const actions=[
  [180,'data-heading="0"'],[1000,'data-heading="1"'],[1690,'data-heading="2"'],
  [2500,'data-pose=wait'],[3190,'data-pose=chat'],[4450,'data-heading="-1"'],
  [5270,'data-heading="2"'],[6150,'data-pose=chat']
]
const view={width:390,height:844}
const duration=7400
const round=x=>Math.round(x*10)/10
function stats(result){
  const {frames,clicks}=result
  // The frame stamp is shared by every callback in a refresh. The game
  // can finish a turn before our probe runs, so keep both clocks.
  const times=[],change=[],arrivals=[]
  frames.forEach(([at,ms,now],index)=>{
    if(at>=900){
      times.push(ms)
      if(index)arrivals.push(now-frames[index-1][2])
    }
    // Use the interval that starts at each press, not the one leading
    // up to it. Allow the authored return turn before stand and chat.
    if(clicks.some(([tap],i)=>[3,4,5,7].includes(i)&&
      at-ms>=tap-.25&&at-ms<tap+([3,7].includes(i)?575:245)))change.push(ms)
  })
  times.sort((a,b)=>a-b)
  assert.ok(times.length&&change.length&&arrivals.length,'incomplete frame series')
  return {
    p95:round(times[Math.floor((times.length-1)*.95)]),
    peak:round(times.at(-1)),count:times.length,over50:times.filter(v=>v>50.5).length,
    first:round(Math.max(...frames.filter(([t])=>t<900).map(([,v])=>v))),
    switching:round(Math.max(...change)),arrivalPeak:round(Math.max(...arrivals)),
    maxClick:round(Math.max(...clicks.map(([,ms])=>ms))),mounts:result.mounts
  }
}
// The viewer and the unrecorded runs call exactly the same controls. No
// waits for a character to finish and no forced geometry reads here.
async function perform({actions,duration}){
  const next=()=>new Promise(requestAnimationFrame)
  const stage=document.querySelector('.lookStudio .lookStage')
  const buttons=actions.map(([,sel])=>document.querySelector('.lookStudio ['+sel+']'))
  for(let i=0;i<6;i++)await next()
  let prev=await next(),index=0,first,mounts=0
  const t=prev,wall=Date.now(),frames=[],clicks=[]
  Date.now=()=>Math.round(wall+performance.now()-t)
  performance.mark('mirror-start')
  const start=performance.getEntriesByName('mirror-start')[0].startTime
  while(prev-t<duration){
    const now=await next()
    frames.push([now-t,now-prev,performance.now()-t])
    if(index<actions.length&&now-t>=actions[index][0]){
      const pre=performance.now()
      buttons[index++].click()
      clicks.push([now-t,performance.now()-pre,pre-t])
    }
    const el=stage.firstElementChild
    if(el&&el!==first){first=el;mounts++}
    prev=now
  }
  return {t,start,epoch:performance.timeOrigin+t,frames,clicks,mounts,
    line:first.dataset.mirrorLine,motion:first.querySelector('[data-motion]')?.dataset.motion,
    pending:stage.querySelectorAll('[data-no-angles=loading],[data-stride]').length}
}
function observe(){
  const stage=document.querySelector('.lookStudio .lookStage')
  const events=[]
  const stamp=(...args)=>events.push([performance.now(),...args])
  for(const proto of [SVGImageElement.prototype,HTMLImageElement.prototype]){
    const decode=proto.decode
    if(!decode)continue
    proto.decode=function(...args){
      const file=(this.getAttribute('href')||this.getAttribute('src')||'').split('/').pop()
      const promise=decode.apply(this,args)
      stamp('decode',file)
      promise.then(()=>stamp('ready',file),()=>stamp('failed',file))
      return promise
    }
  }
  let last
  const watch=new MutationObserver(()=>{
    const act=stage.querySelector('[data-motion]')
    const walk=stage.querySelector('[data-stride]')
    const pose=[act?.dataset.motion,walk?.dataset.facing,walk?.dataset.camera,walk?.dataset.noAngles].join('/')
    if(pose!==last){stamp('pose',pose);last=pose}
  })
  watch.observe(stage,{childList:true,attributes:true,subtree:true,
    attributeFilter:['data-motion','data-facing','data-camera','data-no-angles']})
  window.readMirrorTrace=()=>{watch.disconnect();return events}
}
async function trace(link){
  // Keep only relevant spans, not the whole browser trace or user data.
  const selected=new Set(['mirror-start','RunTask','UpdateLayoutTree','Layout','MajorGC',
    'MinorGC','ParseHTML','Decode Image','ImageDecodeTask','PrePaint','Paint','Layerize'])
  const events=[]
  link.on('Tracing.dataCollected',({value})=>{
    for(const e of value)if(selected.has(e.name)&&(e.dur>=1000||e.name==='mirror-start'))events.push(e)
  })
  const ending=new Promise(resolve=>link.once('Tracing.tracingComplete',resolve))
  await link.send('Tracing.start',{transferMode:'ReportEvents',
    categories:'-*,blink.user_timing,devtools.timeline,disabled-by-default-devtools.timeline,toplevel'})
  return async result=>{
    await link.send('Tracing.end')
    assert.ok(!(await ending).dataLossOccurred,'trace buffer full')
    const mark=events.find(e=>e.name==='mirror-start')
    assert.ok(mark)
    const origin=mark.ts-(result.start-result.t)*1000
    return events.filter(e=>e.pid===mark.pid&&e.ts>=origin&&
      (e.tid===mark.tid||e.name.includes('Decode'))&&
      (e.name!=='RunTask'||e.dur>50000)&&e.name!=='mirror-start')
      .sort((a,b)=>a.ts-b.ts).map(e=>[round((e.ts-origin)/1000),e.name,round(e.dur/1000),
        e.args?.elementCount??e.args?.beginData?.dirtyObjects??null])
  }
}
async function sample(browser,{folder,id,rate,inspect=false,capture}){
  const page=await browser.newPage({viewport:view,isMobile:true,hasTouch:true,offline:true})
  const save=visit(id).file(),before=E.load(save).state,issues=[]
  const tap=q=>page.locator(q).first().tap()
  page.on('pageerror',e=>issues.push(e.message))
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))issues.push(r.url())})
  page.setDefaultTimeout(15000)
  try{
    await page.addInitScript(raw=>{
      const t=JSON.parse(raw).wallTime
      Date.now=()=>t
      localStorage.setItem('aipet.bay.v1',raw)
    },save)
    await page.goto(pathToFileURL(path.resolve(root,folder,'index.html')).href,{timeout:45000})
    await tap('#phone')
    await tap('#handset [data-go=people]')
    await tap('#handset [data-go=profile][data-id="'+id+'"]')
    await tap('#handset [data-watch="'+id+'"]')
    await tap('.lookStudio [data-cue]')
    if(id==='claude')await page.locator('.lookStudio [name=crop]').selectOption('neck')
    const link=await page.context().newCDPSession(page)
    if(inspect)await page.evaluate(observe)
    const stop=inspect&&await trace(link)
    const film=capture&&await capture(page)
    await link.send('Emulation.setCPUThrottlingRate',{rate})
    const result=await page.evaluate(perform,{actions,duration})
    await link.send('Emulation.setCPUThrottlingRate',{rate:1})
    if(film)await film(result.epoch)
    if(inspect){
      result.spans=await stop(result)
      const log=await page.evaluate(()=>readMirrorTrace())
      result.events=log.map(([at,...rest])=>[round(at-result.t),...rest])
      assert.ok(!log.some(([,name])=>name==='failed'))
    }
    const current=E.load(await page.evaluate(()=>localStorage.getItem('aipet.bay.v1'))).state
    assert.deepEqual(current.commands,before.commands)
    assert.equal(current.now,before.now)
    assert.deepEqual(issues,[])
    assert.equal(result.clicks.length,actions.length)
    assert.equal(result.pending,0)
    assert.equal(result.motion,'talk')
    assert.equal(result.line,require('../World/expression').mirrorLine(id,true))
    return result
  }finally{await page.close()}
}
async function main(){
  const inspect=process.argv.includes('--inspect')
  const rate=Number(process.env.BAY_CPU_RATE||4)
  const passes=Number(process.env.BAY_TIMING_PASSES||(inspect?1:2))
  assert.ok(Number.isFinite(rate)&&rate>=1&&rate<=10)
  assert.ok(Number.isInteger(passes)&&passes>0&&passes<=12)
  const builds=[['current',process.env.BAY_WORLD||'build/world']]
  if(process.env.BAY_TIMING_BASE)builds.unshift(['base',process.env.BAY_TIMING_BASE])
  const file=path.join(root,'build',inspect?'acting-inspect.json':'acting-timing.json')
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
    args:['--disable-background-networking','--no-first-run']})
  try{
    const report={version:browser.version(),view,actions,duration,inspect,rate,rows:[]}
    for(let pass=0;pass<passes;pass++){
      // Reverse the ordering for each actor on alternate passes.
      for(const id of ['qwen','claude']){
        const reverse=(pass%2===0)===(id==='claude')
        for(const [name,folder] of reverse?[...builds].reverse():builds){
          const result=await sample(browser,{folder,id,rate,inspect})
          const summary={id,name,pass:pass+1,...stats(result)}
          console.log(JSON.stringify(summary))
          report.rows.push({summary,result})
          fs.writeFileSync(file,JSON.stringify(report))
        }
      }
    }
  }finally{await browser.close()}
}
module.exports={sample,actions,duration,stats}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
