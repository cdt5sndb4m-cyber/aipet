// Run after pack_world.py. These are synthetic contacts in disposable
// contexts. No local profile, real clock changes or connected model service.
'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path')
const {visit}=require('./whisper_samples.cjs')
const E=require('../World/session'),B=require('../World/catalog')
const root=path.resolve(__dirname,'..')
const world=process.env.BAY_WORLD||'build/world',url=pathToFileURL(path.resolve(root,world,'index.html')).href
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const key='aipet.bay.v1',errors=[],H=E.handwork
async function test(browser,id,n){
  const {at,read,file}=visit(id),initial=read(),card=H.today(initial,id)
  const small=n%2===0
  const page=await browser.newPage({viewport:small?{width:320,height:568}:{width:390,height:844},
    hasTouch:true,reducedMotion:small?'reduce':'no-preference'})
  const tap=selector=>page.locator(selector).first().tap()
  const error=m=>errors.push(id+' '+m.slice(0,180))
  page.on('pageerror',e=>error(e.message))
  page.on('console',m=>{if(m.type()==='error')error(m.text())})
  page.setDefaultTimeout(11000)
  const dialog=page.locator('#dialog'),sheet=page.locator('[data-hand-sheet]'),entry='[data-handwork="'+id+'"]'
  const stored=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const check=async()=>{
    assert.equal(await page.innerText('#error'),'',id)
    const fit=await dialog.evaluate(d=>{
      const rect=d.getBoundingClientRect()
      const minimum=Array.from(d.querySelectorAll('button:not(:disabled)')).map(b=>b.getBoundingClientRect())
      return {overflow:d.scrollWidth>d.clientWidth+1||rect.width>innerWidth+1,width:Math.min(...minimum.map(r=>r.width)),
        height:Math.min(...minimum.map(r=>r.height))}
    })
    assert.ok(!fit.overflow&&fit.width>=35&&fit.height>=34,id+' bounds '+JSON.stringify(fit))
    assert.doesNotMatch(await sheet.innerHTML(),/undefined|NaN|Infinity/i)
  }
  const snap=async stage=>{
    await page.waitForTimeout(530)
    await dialog.screenshot({path:path.join(dir,'bay-handwork-'+id+'-'+stage+'.png')})
  }
  const time=now=>page.clock.setFixedTime(new Date(JSON.parse(file(now)).wallTime))
  const step=i=>'[data-hand-step="'+i+'"]'
  await time(at)
  await page.addInitScript(([k,f])=>{if(!localStorage.getItem(k))localStorage.setItem(k,f)},[key,file()])
  await page.goto(url)
  await tap('#people [data-person="'+id+'"]')
  if(small){
    await tap('#tabs [data-tab=chat]')
    await page.locator('#draft').fill('这句话还没有写完')
    await page.locator('#draft').evaluate(el=>{el.setSelectionRange(2,4);window.originalDraft=el})
  }
  await tap(entry)
  await check()
  const steps=[],board=()=>H.board(card,steps)
  assert.equal(await page.innerText('.handTalk p'),board().invite)
  await snap('start')
  const minute=small?at+1:at
  if(small){
    await time(minute)
    await page.waitForFunction(([k,t])=>JSON.parse(localStorage.getItem(k)).now===t,[key,minute])
    assert.equal(await page.locator('#draft').evaluate(el=>el===window.originalDraft),true)
  }
  await tap('[data-hand-hint]')
  assert.equal(await page.innerText('.handTalk p'),board().hint)
  const wrong=board().options.findIndex((_,i)=>!board().legal.includes(i))
  if(wrong!==-1&&await page.locator(step(wrong)).count()&&await page.locator(step(wrong)).isEnabled()){
    await tap(step(wrong))
    assert.equal(await page.innerText('.handTalk p'),board().miss)
  }
  await tap(step(board().next))
  await tap('[data-hand-undo]')
  assert.equal(await page.innerText('.handTalk p'),board().invite)
  await tap(step(board().next))
  await tap('[data-hand-clear]')
  await tap('#dialog [data-action=close]')
  assert.equal(JSON.parse(await stored()).version,17)
  await tap(entry)
  while(!board().done){
    const next=board().next
    assert.ok(steps.length<24,id)
    await tap(step(next))
    steps.push(next)
    await check()
    if(small)assert.equal(await page.locator('.handBoard').evaluate(el=>el.getAnimations({subtree:true}).length),0)
  }
  assert.equal(JSON.parse(await stored()).version,17)
  assert.equal(await page.locator('[data-hand-send]').evaluate(el=>el===document.activeElement),true)
  if(small)await page.keyboard.press('Enter')
  else await tap('[data-hand-send]')
  await check()
  assert.equal(await sheet.getAttribute('data-saved'),'true')
  assert.equal(await page.innerText('.handTalk p'),board().answer)
  assert.equal(await page.locator('.handThanks [data-first-words]').count(),1)
  assert.equal(await page.locator('[data-hand-step]').count(),0)
  assert.deepEqual(JSON.parse(await stored()).commands.at(-1),{time:minute,id,type:'handwork',moves:steps,woke:card.woke})
  assert.equal(JSON.parse(await stored()).version,22)
  await snap('kept')
  await tap('#dialog [data-action=close]')
  if(small){
    assert.equal(await page.inputValue('#draft'),'这句话还没有写完')
    assert.deepEqual(await page.locator('#draft').evaluate(el=>[el===window.originalDraft,el.selectionStart,el.selectionEnd]),[true,2,4])
  }
  await page.reload()
  await tap('#people [data-person="'+id+'"]')
  await tap(entry)
  assert.equal(await sheet.getAttribute('data-saved'),'true')
  assert.equal(await page.innerText('.handTalk p'),board().answer)
  await time(at+1440)
  await page.reload()
  await tap('.handInvite'+entry)
  assert.equal(await sheet.getAttribute('data-saved'),'false')
  const nextState=E.load(await stored()).state,tomorrow=H.today(nextState,id)
  assert.notEqual(tomorrow.v,card.v)
  assert.equal(await page.innerText('.handTalk p'),H.invite(nextState,id))
  await tap(step(H.board(tomorrow,[]).next))
  await tap('[data-hand-card="'+card.v+'"]')
  assert.equal(await page.innerText('.handTalk p'),board().answer)
  await tap('[data-hand-card=today]')
  assert.equal(await page.locator('[data-hand-undo]').isEnabled(),true)
  await check()
  await page.close()
  console.log(id+' OK · '+steps.length+' steps')
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.BAY_BROWSER||undefined})
  try{
    const tasks=Object.keys(B.stars).filter(id=>id!=='shen').map((id,n)=>[id,n])
    while(tasks.length)await Promise.all(tasks.splice(0,2).map(([id,n])=>test(b,id,n)))
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
