'use strict'
// Run on an isolated pack. The player has no contacts, no transaction and no
// model connection. All profile links below must remain read-only.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {visit}=require('./whisper_samples.cjs')
const E=require('../World/session'),N=require('../World/neighbor-stories')
const C=E.city,X=require('../World/supply'),T=require('../World/transit')
const root=path.resolve(__dirname,'..'),world=process.env.BAY_WORLD||'build/world'
const url=pathToFileURL(path.resolve(root,world,'index.html')).href
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const key='aipet.bay.v1',v=visit('gpt'),errors=[]
async function run(browser,width){
  const small=width===320,time=small?615:1300
  const raw=v.file(time,[],{commands:v.steps.slice(0,1)}),s=E.load(raw).state
  const page=await browser.newPage({viewport:{width,height:small?568:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const tap=selector=>page.locator(selector).first().tap()
  const error=m=>errors.push(width+' '+m.slice(0,190))
  page.on('pageerror',e=>error(e.message))
  page.on('console',m=>{if(m.type()==='error')error(m.text())})
  page.setDefaultTimeout(12000)
  page.setDefaultNavigationTimeout(75000)
  const dialog=page.locator('#dialog'),close=()=>tap('#dialog [data-action=close]')
  const snap=label=>page.screenshot({path:path.join(dir,'bay-neighbors-'+width+'-'+label+'.png')})
  const check=async (q,photo)=>{
    const node=page.locator('[data-neighbor="'+q.id+'"]')
    const text=await node.innerText()
    assert.ok(text.includes(q.temper)&&text.includes(q.family)&&text.includes(q.voice),q.name)
    assert.equal(await page.innerText('#error'),'')
    assert.equal(await node.locator('button').count(),q.links.length)
    const fit=await dialog.evaluate(el=>{
      const links=[...el.querySelectorAll('.neighborStory button')]
      const target=links.map(b=>b.getBoundingClientRect())
      return {height:Math.min(...target.map(r=>r.height)),width:Math.min(...target.map(r=>r.width)),
        overflow:el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().width>innerWidth+1}
    })
    assert.ok(!fit.overflow&&fit.width>=100&&fit.height>=40,JSON.stringify({q:q.name,fit}))
    assert.equal(await node.locator('[data-person],[data-quick-line],[data-meet]').count(),0)
    if(photo){
      await node.evaluate(el=>el.scrollIntoView({block:el.scrollHeight>=window.innerHeight*.85?'start':'center'}))
      await page.waitForTimeout(280)
      await snap(photo)
    }
  }
  const jump=id=>tap('#dialog [data-neighbor-to="'+id+'"]')
  try{
    await page.clock.setFixedTime(new Date(JSON.parse(raw).wallTime))
    await page.addInitScript(([k,f])=>localStorage.setItem(k,f),[key,raw])
    await page.goto(url)
    const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
    const initial=await saved()
    await tap('.residents [data-action=neighbors]')
    assert.equal(await dialog.locator('#crewList [data-npc]').count(),20)
    assert.equal(await dialog.locator('#crewList [data-supplier]').count(),4)
    await tap('#crewList [data-npc=npc1]')
    await snap('clerk-top')
    await check(N.worker(s,'npc1'),'clerk')
    await jump('npc12')
    await check(N.worker(s,'npc12'))
    await jump('npc1')
    await check(N.worker(s,'npc1'))
    await close()
    await tap('#tabs [data-tab=market]')
    assert.equal(await page.locator('#panel .neighborSuppliers button').count(),4)
    await tap('#panel [data-supplier=supply3]')
    await page.waitForTimeout(280)
    await snap('driver-top')
    await check(N.worker(s,'supply3'),'driver')
    await jump('npc3')
    await check(N.worker(s,'npc3'))
    await jump('supply3')
    await check(N.worker(s,'supply3'))
    await close()
    const link=T.links[small?0:T.directCount],p=link.worker
    const actor=p=>N.resident(s,C.zones[C.sites[p.home].zone],p.ix%27)
    const row=actor(p)
    await tap('#directory')
    await page.locator('#finder').fill('小鲸')
    assert.equal(await page.locator('.neighborMatches').count(),0)
    await page.locator('#finder').fill('陆行')
    assert.equal(await page.locator('.neighborMatches [data-supplier=supply3]').count(),1)
    await page.locator('#finder').fill('小姚')
    assert.equal(await page.locator('.neighborMatches [data-npc=npc1]').count(),1)
    if(small){
      await page.locator('#finder').fill(C.sites[p.home].title)
      await tap('#roadIndex [data-site="'+p.home+'"]')
      await page.locator('#door').selectOption(p.room)
    }else{
      await page.locator('#finder').fill(p.name)
      await snap('finder')
      await tap('.neighborMatches [data-room="'+p.room+'"]')
    }
    await check(row,'apartment')
    await jump(link.friend.id)
    await check(actor(link.friend))
    assert.equal(await page.inputValue('#door'),link.friend.room)
    await jump(p.id)
    assert.equal(await page.inputValue('#door'),p.room)
    const neighbor=row.links.find(q=>q.visits==null)
    await jump(neighbor.id)
    assert.equal(await page.inputValue('#door'),neighbor.room)
    await jump(p.id)
    await check(row)
    await close()
    if(!small){
      await tap('.residents [data-action=neighbors]')
      for(const id of [...C.staff.map(n=>n.id),...X.roles.map((_,i)=>'supply'+i)]){
        await tap('#crewList [data-'+(id.startsWith('npc')?'npc':'supplier')+'="'+id+'"]')
        await check(N.worker(s,id))
        await tap('#dialog [data-action=neighbors]')
      }
      await close()
    }
    assert.deepEqual(await saved(),initial)
    console.log('neighbors '+width+' OK')
  }finally{await page.close()}
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.BAY_BROWSER||undefined})
  try{
    await run(b,320)
    await run(b,390)
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
