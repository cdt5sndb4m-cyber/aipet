// Load the same standalone, save-free fitting room bundled in the Windows zip.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
async function run(browser){
  fs.mkdirSync(dir,{recursive:true})
  const errors=[]
  const p=await browser.newPage({viewport:{width:1080,height:906},reducedMotion:'no-preference'})
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
  // After packaging read the standalone file directly from the zip.
  // Resolve its relative URLs against the Windows world that package_trial
  // compared byte for byte with the apk. No need to extract a second copy.
  const archive=process.argv.includes('--archive')
  const studio=pathToFileURL(path.join(root,archive?'build/Windows':'tools','character_studio.html')).href
  if(archive){
    const zip=path.join(root,'build/BayTown-Windows-x64.zip')
    const body=require('node:child_process').execFileSync('python',['-c',
      'import sys,zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read("Windows/character_studio.html"))',zip])
    assert.ok(body.includes('<base href="world/">'))
    await p.route(studio,r=>r.fulfill({contentType:'text/html; charset=utf-8',body}))
  }
  await p.goto(studio)
  p.setDefaultTimeout(8000)
  const stage=p.locator('#stage')
  await stage.locator('svg').first().waitFor()
  const lens=async name=>{
    const btn=p.locator('#lens [value='+name+']')
    await btn.click()
    assert.equal(await btn.getAttribute('aria-pressed'),'true')
    const box=await stage.locator(':scope > svg').getAttribute('viewBox')
    assert.match(box,/^[\d. -]+$/)
    return box.split(' ').map(Number)
  }
  const shot=async name=>{
    await p.evaluate(async()=>{
      const files=new Set(Array.from(document.querySelectorAll('#stage image'),e=>e.getAttribute('href')))
      await Promise.all([...files].map(async src=>{const img=new Image();img.src=src;await img.decode()}))
      window.scrollTo(0,0)
    })
    await p.waitForTimeout(160)
    await p.screenshot({timeout:30000,path:path.join(dir,'bay-fitting-'+name+'.png')})
  }
  await stage.evaluate(el=>{
    document.querySelector('#pause').addEventListener('click',()=>{
      window.clickTime=el.getAnimations({subtree:true}).map(a=>a.currentTime)
    },{capture:true,once:true})
  })
  await p.locator('#pause').click()
  const saved=await stage.evaluate(el=>{
    window.currentPerson=el.firstElementChild
    return el.getAnimations({subtree:true}).map(a=>a.currentTime)
  })
  assert.ok(saved.length>0)
  assert.deepEqual(saved,await p.evaluate(()=>window.clickTime))
  assert.ok(await stage.evaluate(async el=>{
    const actions=el.getAnimations({subtree:true})
    await Promise.all(actions.map(a=>a.ready))
    return actions.every(a=>a.playState==='paused')
  }))
  await lens('neck')
  await p.waitForFunction(()=>document.querySelector('#stage [data-stride]')?.style.opacity==='0')
  await shot('whale')
  await lens('waist')
  assert.deepEqual(await stage.evaluate(el=>el.firstElementChild===window.currentPerson&&el.getAnimations({subtree:true}).map(a=>a.currentTime)),saved)
  await lens('neck')
  await p.locator('#compare').click()
  assert.equal(await stage.locator('[data-original]').count(),1)
  await shot('illustration')
  await p.locator('#compare').click()
  await p.locator('#pose').getByText('交谈',{exact:true}).click()
  await p.selectOption('#who','outer')
  for(const i of [3,7,53]){
    await p.locator('#index').fill(String(i));await p.locator('#index').press('Tab')
    assert.deepEqual(await p.locator('#coat,#bottom,#shoes').evaluateAll(rows=>rows.map(n=>n.value)),['-1','-1','-1'])
    assert.equal(await stage.locator('[data-folk]').getAttribute('data-folk'),'city'+i)
    await shot('city'+i)
  }
  await p.selectOption('#who','npc5')
  await shot('chef')
  await p.selectOption('#who','player')
  await p.locator('#pose').getByText('站姿',{exact:true}).click()
  await shot('player')
  await lens('waist')
  await shot('waist')
  await p.locator('#reset').click()
  assert.equal(await p.locator('#lens [aria-pressed=true]').getAttribute('value'),'full')
  await shot('full')
  await lens('neck')
  for(const [width,height] of [[846,658],[720,412],[390,844],[320,568],[280,490]]){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(()=>{
      const misses=[]
      for(const el of document.querySelectorAll('#studio :is(button,select),#stage,figure')){
        const b=el.getBoundingClientRect()
        if(b.width&&(b.left< -1||b.right>innerWidth+1||el.scrollWidth>el.clientWidth+2&&el.tagName==='BUTTON'))misses.push(el.id||el.textContent)
      }
      return misses
    })
    if(width===390||width===280)await shot('phone-'+width)
    assert.deepEqual(issues,[],width+' px '+JSON.stringify(issues))
  }
  // A real, independent local game session uses the same lens on a
  // touchscreen. Framing the actor never spends money or changes a save.
  const K=require('./film_samples.cjs')
  const raw=K.save(818,[K.begin[0]],2)
  await p.setViewportSize({width:390,height:844})
  await p.clock.setFixedTime(new Date(JSON.parse(raw).wallTime+1000))
  await p.addInitScript(raw=>localStorage.setItem('aipet.bay.v1',raw),raw)
  await p.goto(pathToFileURL(path.join(root,archive?'build/Windows/world/index.html':'build/world/index.html')).href)
  await p.evaluate(()=>BayScenery.ready)
  for(const id of ['npc5','shen']){
    await p.evaluate(({raw,id})=>{
      const s=BayWorld.load(raw).state
      s.player.contacts.shen={}
      const before=BayWorld.save(s)
      window.keptSuit=()=>before===BayWorld.save(s)
      BayFitting.mirror(s,id)
      window.subject=document.querySelector('.lookStage>svg')
    },{raw,id})
    const dialog=p.locator('.lookStudio')
    const control=dialog.locator('select[name=crop]')
    await control.selectOption('neck')
    assert.equal(await p.evaluate(()=>window.subject===document.querySelector('.lookStage>svg')),true)
    const cropBox=()=>dialog.locator('.lookStage>svg').getAttribute('viewBox')
    const standing=await cropBox()
    // The chef keeps the stock lens. Shen's shoulder view includes her
    // headdress and collar, centred on the 100-unit walk projection.
    if(id==='shen')assert.deepEqual(standing.split(' ').map(v=>+Number(v).toFixed(5)),[23.5,.4,53,53])
    else assert.match(standing,/ 45 45$/)
    await dialog.locator('[data-pose=chat]').click()
    assert.equal(await cropBox(),standing)
    for(const [width,height] of [[280,490],[320,568],[390,844],[511,720],[846,658]]){
      await p.setViewportSize({width,height})
      await p.waitForTimeout(125)
      const bad=await dialog.evaluate(el=>{
        const d=el.getBoundingClientRect()
        const outside=[...el.querySelectorAll('select,button')].filter(i=>{
          const r=i.getBoundingClientRect()
          return r.width&&(r.x<d.x-1||r.right>d.right+1)
        })
        return [el.scrollWidth-el.clientWidth,outside.map(a=>a.name||a.textContent)]
      })
      assert.ok(bad[0]<=1&&!bad[1].length,JSON.stringify({width,id,bad}))
      if(width===390||width===846){
        await dialog.evaluate(el=>el.scrollTop=0)
        await p.screenshot({timeout:30000,path:path.join(dir,'bay-mirror-'+id+'-'+width+'.png')})
      }
    }
    if(id==='shen'){
      await dialog.locator('[data-heading="0"]').click()
      await p.waitForFunction(()=>document.querySelector('.lookStage [data-stride]')?.style.opacity==='0')
      const canvas=dialog.locator('.lookStage foreignObject canvas')
      assert.equal(await canvas.count(),1)
      assert.equal(await cropBox(),standing)
      await p.setViewportSize({width:390,height:844})
      await dialog.evaluate(el=>el.scrollTop=0)
      await p.waitForTimeout(180)
      await p.screenshot({timeout:30000,path:path.join(dir,'bay-mirror-shen-stride.png')})
      await dialog.locator('[data-pose=chat]').click()
      assert.equal(await canvas.count(),0)
    }
    if(id==='npc5'){
      const pick=dialog.locator('[name=coat]')
      const coat=()=>dialog.locator('.lookStage [data-neckline]').getAttribute('data-neckline')
      assert.equal(await pick.inputValue(),'-1')
      assert.equal(await pick.locator('option:checked').textContent(),'厨师服')
      assert.equal(await coat(),'chef')
      await pick.selectOption('5')
      assert.equal(await coat(),'blazer')
      await pick.selectOption('-1')
      assert.equal(await coat(),'chef')
    }
    await dialog.locator('[data-pair-preview]').click()
    assert.equal(await control.isVisible(),false)
    await dialog.locator('[data-pair-preview]').click()
    assert.equal(await control.inputValue(),'neck')
    await control.selectOption('waist')
    assert.match(await cropBox(),/ 49 49$/)
    await dialog.locator('[data-reset]').click()
    assert.equal(await control.inputValue(),'full')
    if(id==='npc5')assert.equal(await dialog.locator('[name=coat]').inputValue(),'-1')
    assert.equal(await cropBox(),'0 0 100 122')
    await dialog.locator('[data-exit]').click()
    await dialog.waitFor({state:'detached'})
    assert.ok(await p.evaluate(()=>window.keptSuit()))
  }
  assert.deepEqual(errors,[])
  console.log('Paused frame, original, shoulder and waist crops, three residents, apron, player, solo and paired mirror at 6 window sizes passed')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await run(browser)}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
