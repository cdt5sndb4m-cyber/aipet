// After pack_world.py. Playwright uses a new isolated profile per resident.
'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs')
const E=require('../World/session'),B=require('../World/catalog')
const {visit}=require('./whisper_samples.cjs')
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'build/world/index.html')).href
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const key='aipet.bay.v1'
const errors=[]
async function check(b,id,n){
  const {at,pick,file,read}=visit(id)
  const {done}=read(at+2500,[pick(n)]).actors[id].whisper
  const page=E.whispers.story(read(),id),row=page.choices[n]
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:n?'reduce':'no-preference'})
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
  p.setDefaultTimeout(10000)
  const tap=selector=>p.locator(selector).first().tap()
  const dialog=p.locator('#dialog')
  const stored=()=>p.evaluate(k=>localStorage.getItem(k),key)
  const snap=async name=>{
    await p.waitForTimeout(760)
    await dialog.screenshot({path:path.join(dir,'bay-whisper-'+id+'-'+n+'-'+name+'.png')})
  }
  async function fit(){
    await p.waitForFunction(()=>document.querySelector(".asidePaper")?.getAnimations().every(a=>a.playState!=="running")??true)
    assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1),id+' overflow')
    assert.equal(await p.innerText('#error'),'')
    assert.equal(await p.locator('.asideActor [data-first-words]').count(),1)
    assert.ok(await p.locator('.asideScene').evaluate(el=>{
      const a=el.getBoundingClientRect(),title=el.querySelector('.asideTitle').getBoundingClientRect()
      const paper=el.querySelector('.asidePaper')?.getBoundingClientRect()
      return title.right<=a.right&&(!paper||paper.right<a.right&&paper.top>a.top&&paper.bottom<title.top+5)
    }),id+' paper bounds')
  }
  await p.clock.setFixedTime(new Date(JSON.parse(file()).wallTime))
  await p.addInitScript(([k,f])=>{if(!localStorage.getItem(k))localStorage.setItem(k,f)},[key,file()])
  await p.goto(url)
  await tap('#people [data-person="'+id+'"]')
  if(n)await tap('#tabs [data-tab=chat]')
  const entry='[data-whisper="'+id+'"]'
  await tap(entry)
  assert.equal(await p.innerText('.asideVoice p'),page.question)
  await fit()
  if(id==='shen'&&!n){
    await snap('question')
    await tap('#dialog [data-action=close]')
    assert.equal(JSON.parse(await stored()).version,17)
    await tap(entry)
  }
  await tap('[data-note-pick="'+n+'"]')
  assert.equal(await p.innerText('.asideVoice p'),row.answer)
  assert.equal(await p.locator('.asidePaper .marginExtra').count(),0)
  if(id==='shen'&&!n)await snap('start')
  await fit()
  assert.equal(JSON.parse(await stored()).version,21)
  // Only the test device clock moves. Reopen from the unedited local autosave.
  await p.clock.setFixedTime(new Date(JSON.parse(file(done)).wallTime))
  await p.reload()
  await tap(entry+'[data-stage=ready]')
  await fit()
  assert.equal(await p.innerText('.asideVoice p'),row.later)
  assert.equal(await p.locator('.asidePaper .marginExtra').count(),1)
  await snap('ready')
  if(id==='shen'){
    for(const [width,height] of [[280,490],[320,568],[960,740],[390,844]]){
      await p.setViewportSize({width,height})
      await fit()
    }
  }
  const saved=await stored()
  await tap('[data-flip-note]')
  assert.equal(await p.innerText('.asideVoice p'),row.answer)
  assert.equal(await p.locator('.asidePaper .marginExtra').count(),0)
  await tap('[data-flip-note]')
  assert.equal(await stored(),saved)
  await tap('[data-note-ask]')
  assert.equal(await p.innerText('.asideVoice p'),row.secret)
  assert.equal(E.load(await stored()).state.actors[id].whisper.asked,done)
  if(id==='shen'&&!n)await snap('kept')
  await tap('#dialog [data-action=close]')
  assert.equal(await p.locator(entry).count(),0)
  await tap('#people [data-person="'+id+'"]')
  await tap('#tabs [data-tab=chat]')
  assert.ok((await p.innerText('#messages')).includes(row.secret))
  assert.equal(await p.locator(entry+'[data-stage=kept]').count(),1)
  if(id==='shen'&&!n){
    const quick=text=>tap('[data-quick-line="'+text+'"]')
    await p.fill('#draft','还没写完的草稿')
    await quick('我有点累')
    assert.equal(await p.locator('[data-quick-line]').count(),2)
    await quick('讲件小事吧')
    assert.match(await p.innerText('#messages'),/多出来一尾鲸鲨/)
    assert.equal(await p.inputValue('#draft'),'还没写完的草稿')
    await p.locator('#compose').scrollIntoViewIfNeeded()
    await p.screenshot({path:path.join(dir,'bay-whisper-chat.png')})
    await tap('#panel [data-action=invite]')
    await p.selectOption('#where','pier')
    await p.selectOption('#when','1110')
    await tap('#invite button.primary')
    const time=E.load(await stored()).state.actors[id].date.at
    await p.clock.setFixedTime(new Date(JSON.parse(file(time)).wallTime))
    await p.reload()
    await tap('#people [data-person=shen]')
    await tap('[data-action=attend]')
    assert.match(await p.innerText(entry),/凑齐/)
    await tap(entry)
    await fit()
    assert.match(await p.innerText('.asideVoice p'),/凑齐/)
    await snap('date')
  }
  await p.close()
  console.log(id,n,'OK')
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.BAY_BROWSER||undefined})
  try{
    const tasks=Object.keys(B.stars).flatMap(id=>[0,1].map(n=>[id,n]))
    while(tasks.length)await Promise.all(tasks.splice(0,2).map(([id,n])=>check(b,id,n)))
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
main().catch(err=>{console.error(err,errors);process.exitCode=1})
