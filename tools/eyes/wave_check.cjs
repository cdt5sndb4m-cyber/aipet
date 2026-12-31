'use strict'
// Visit a regular player room, wave at a known idle resident, and let
// the actual UI tick cross a minute. Only the disposable wall time moves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const E=require('../../World/session')
const {visit}=require('../whisper_samples.cjs')
const {root,dest}=require('./expression_check.cjs')
const baseline=process.argv.includes('--before')
const url=pathToFileURL(path.resolve(root,baseline?(process.env.BAY_BASELINE||'build/eyes-before'):(process.env.BAY_WORLD||'build/world'),'index.html')).href
async function check(browser,id,minute,leaves=false,site){
  const page=await browser.newPage({viewport:{width:390,height:820},isMobile:true,hasTouch:true,offline:true})
  page.setDefaultTimeout(7000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const travel=site?[{type:'depart',id:'player',site,time:minute-43}]:[]
  const key='aipet.bay.v1',save=visit(id).file(minute,travel,{seed:2})
  const start=E.load(save).state
  const label=id+'-'+minute+(baseline?'-before':'-after')
  const gesture='#dialog [data-wave-id="'+id+'"]'
  try{
    await page.addInitScript(({save,key})=>{
      const wall=JSON.parse(save).wallTime
      Date.now=()=>wall
      localStorage.setItem(key,save)
    },{save,key})
    await page.goto(url)
    const pin='#pins :is(.walker,.beyondGlass)[data-site="'+start.player.site+'"]'
    await page.locator(pin).first().tap()
    await page.locator(gesture).tap()
    const result=await page.evaluate(async ({id,wall})=>{
      const frame=()=>new Promise(requestAnimationFrame)
      const time=()=>document.querySelector('#time').textContent
      const wave=()=>document.querySelector('#dialog .room [data-person="'+id+'"] [data-greet]')
      const reply=()=>document.querySelector('#dialog .room .castReply')
      const position=()=>{
        const btn=document.querySelector('#dialog .room [data-person="'+id+'"]')
        const row=btn?.closest('.present')
        const box=btn?.getBoundingClientRect(),area=row?.getBoundingClientRect()
        return {pan:row?.scrollLeft,visible:!!area&&box.left>=area.left-1&&box.right<=area.right+1}
      }
      const first=time(),old=wave(),bubble=reply()
      if(!old||(!bubble&&id!=='shen'))throw Error('no response '+id)
      // The older sprite greeting uses a silent image strip.
      const clock=bubble?.getAnimations()[0]
      if(clock)await clock.ready
      const wait=performance.now()
      while((clock?clock.currentTime:performance.now()-wait)<250&&old.isConnected&&performance.now()-wait<2500)await frame()
      const before=clock?.currentTime,prior=position()
      const elapsed=performance.now()
      Date.now=()=>wall+60000
      while(time()===first&&performance.now()-elapsed<5000)await frame()
      await frame()
      const next=reply(),actor=wave()
      const after=next?.getAnimations()[0]?.currentTime
      const pose=()=>id==='shen'?actor?.querySelector('image')?.getAttribute('y'):
        [...(actor?.querySelectorAll('[data-bone=shoulder]')||[])].map(el=>el.style.transform).join('/')
      const startPose=pose()
      const eyes=actor?.querySelector('.eye-film'),lips=actor?.querySelector('.lip-film')
      const frameAt=()=>eyes?.style.getPropertyValue('--frame')
      const mouthAt=()=>lips?.style.getPropertyValue('--vowel')
      const expressions=new Set(),mouths=new Set()
      const sampled=performance.now()
      while(actor?.isConnected&&performance.now()-sampled<220){
        expressions.add(frameAt())
        mouths.add(mouthAt())
        await frame()
      }
      return {first,second:time(),before,after,same:old===actor,gesture:!!actor,prior,current:position(),
        speaking:!!next&&next.textContent===bubble?.textContent&&+getComputedStyle(next).opacity>.7,
        arm:!!actor&&startPose!==pose(),elapsed:Math.round(sampled-elapsed),
        eyes:[...expressions],mouths:[...mouths],
        eligible:!!document.querySelector('#dialog [data-wave-id="'+id+'"]')}
    },{id,wall:JSON.parse(save).wallTime})
    console.log(label,result)
    await page.screenshot({path:path.join(dest,'bay-eyes-room-wave-'+label+'.png')})
    assert.notEqual(result.second,result.first)
    assert.equal(result.eligible,!leaves)
    if(!baseline){
      if(leaves)assert.ok(!result.gesture&&!result.speaking)
      else{
        assert.ok(result.same&&result.gesture&&result.arm)
        assert.equal(result.speaking,id!=='shen')
        assert.ok(result.prior.visible&&result.current.visible)
        if(id==='qwen')assert.ok(result.prior.pan>0&&result.current.pan===result.prior.pan)
        if(id!=='shen'){
          assert.ok(result.after>result.before)
          assert.ok(Math.abs(result.after-result.before-result.elapsed)<160)
          assert.ok(result.eyes.length&&result.eyes.every(f=>f&&Number.isInteger(+f)&&+f>=0&&+f<=10))
          assert.ok(result.mouths.length&&result.mouths.every(f=>f&&Number.isInteger(+f)&&+f>=0&&+f<=2))
        }
        await page.waitForFunction(()=>!document.querySelector('#dialog .room :is([data-greet],.castReply)'))
      }
    }
    const end=E.load(await page.evaluate(k=>localStorage.getItem(k),key)).state
    assert.equal(end.now,start.now+1)
    assert.deepEqual(end.commands,start.commands)
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await check(b,'claude',910,false,E.city.venues.plaza)
    await check(b,'qwen',840,false,E.city.venues.pier)
    await check(b,'gemini',990,false,E.city.venues.plaza)
    await check(b,'shen',978,false,E.city.venues.plaza)
    await check(b,'glm',770)
    await check(b,'glm',780,true)
    await check(b,'gpt',1046)
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
