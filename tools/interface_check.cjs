// Exercise the same saved city in disposable desktop and touch browsers.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright'),K=require('./film_samples.cjs')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const file=pathToFileURL(path.join(root,'build/world/index.html')).href
const key='aipet.bay.v1',errors=[]
const baseline=process.argv.includes('--baseline')
async function capture(p,stem){
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(240)
  await p.screenshot({path:path.join(dir,'bay-'+(baseline?'before-':'')+stem+'.png'),animations:'disabled'})
}
async function open(browser,minute,commands,delay=false){
  const p=await browser.newPage({viewport:{width:1272,height:820},reducedMotion:'reduce',hasTouch:true})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
  const save=K.save(minute,commands,2)
  await p.clock.setFixedTime(new Date(JSON.parse(save).wallTime+1000))
  await p.addInitScript(([key,save])=>localStorage.setItem(key,save),[key,save])
  if(delay)await p.addInitScript(()=>{
    const decode=HTMLImageElement.prototype.decode
    const gate=new Promise(r=>window.allowPainting=r)
    HTMLImageElement.prototype.decode=function(){
      const result=decode.call(this)
      return this.src.startsWith('data:image/png;base64,')&&this.src.length>800000?gate.then(()=>result):result
    }
  })
  await p.goto(file)
  if(delay){
    const slow=await p.evaluate(()=>{
      const link=document.querySelector('#panel [data-site] img')
      link.parentNode.focus({preventScroll:true})
      const result=[BayLandscape.loaded,link.hasAttribute('data-street-photo')]
      window.allowPainting()
      return result
    })
    assert.deepEqual(slow,[false,true])
  }
  assert.equal(await p.evaluate(()=>BayScenery.ready),true)
  return p
}
const sizes=[[1272,820],[846,658],[740,412],[390,844],[320,568],[280,490],[720,350]]
async function resize(p,width,height){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>window.scrollTo(0,0))
  await p.waitForTimeout(260)
}
async function layout(p,selectors){
  const data=await p.evaluate(selectors=>{
    const missed=[],over=[]
    for(const s of selectors)for(const el of document.querySelectorAll(s)){
      const b=el.getBoundingClientRect()
      if(!b.width||!b.height)continue
      const name=el.id||el.getAttribute('data-action')||el.textContent.trim().slice(0,11)
      if(b.x< -1||b.right>innerWidth+1)missed.push(name)
      if(el.scrollWidth>el.clientWidth+2)over.push([name,el.scrollWidth-el.clientWidth])
    }
    return {missed,over}
  },selectors)
  return data
}
async function creator(browser){
  const p=await open(browser,818,[])
  await p.locator('#avatar').waitFor()
  await p.locator('#nick').fill('远舟')
  const issues=[]
  for(const [width,height] of sizes){
    await resize(p,width,height)
    await p.locator('[data-avatar-view=full]').click()
    await capture(p,'creator-'+width)
    const test=await layout(p,['#dialog','#avatar','#avatar .actions button','.identityLine','.previewModes button'])
    const inside=await p.locator('#avatar [type=submit]').evaluate(el=>{
      const d=document.getElementById('dialog').getBoundingClientRect(),b=el.getBoundingClientRect()
      return b.y>=d.y&&b.bottom<=d.bottom+1
    })
    if(test.missed.length||test.over.length||!inside)issues.push({width,...test,inside})
    if(width===390||width===1272){
      for(const mode of ['face','walk','eat','talk']){
        await p.locator('[data-avatar-view='+mode+']').click()
        assert.equal(await p.locator('#facePreview').getAttribute('data-mode'),mode)
        if(mode==='face'||mode==='talk')await capture(p,'creator-'+mode+'-'+width)
      }
    }
  }
  console.log('creator',JSON.stringify(issues))
  if(!baseline)assert.deepEqual(issues,[])
  await p.close()
}
async function journal(browser){
  const p=await open(browser,818,[K.begin[0]],!baseline),issues=[]
  if(!baseline){
    const stale=await p.evaluate(()=>{
      const links=[...document.querySelectorAll('#panel [data-site] img')]
      return {missed:links.filter(img=>{
        const id=img.closest('[data-site]').dataset.site
        return img.src!==BayScenery.print(BayCity.sites[id],818,true)
      }).length,waiting:document.querySelectorAll('[data-street-photo]').length,
        focused:links[0].parentNode===document.activeElement}
    })
    assert.deepEqual(stale,{missed:0,waiting:0,focused:true})
  }
  const before=await p.evaluate(k=>localStorage.getItem(k),key)
  const offset=()=>p.evaluate(()=>{
    const a=document.querySelector('.pin.walker').getBoundingClientRect()
    const b=document.getElementById('map').getBoundingClientRect()
    return [Math.round(a.x+a.width/2-b.x-b.width/2),Math.round(a.bottom-b.y-b.height/2)]
  })
  for(const [width,height] of sizes){
    await resize(p,width,height)
    const prior=await offset()
    const test=await layout(p,['header','.brand','#time','#directory','#fold','#settings','.compass button',
      '.residents button','.livebar button','#tabs','#journal','.firstStop','.welcome','.outings .entry-row'])
    await capture(p,'journal-'+width)
    await p.locator('#fold').click()
    await p.waitForTimeout(170)
    const folded=await offset()
    const foldedVisible=await p.evaluate(()=>{
      const a=document.querySelector('.pin.walker').getBoundingClientRect()
      const buttons=document.querySelector('.compass').getBoundingClientRect()
      return a.top>=buttons.top&&a.bottom<=document.getElementById('forecast').getBoundingClientRect().top
    })
    await p.locator('#fold').click()
    await p.waitForTimeout(170)
    const opened=await offset()
    // Folding can change the automatic scale. Reopening must restore the
    // field of view without drifting away from the selected doorway.
    const shifted=opened.some((v,i)=>Math.abs(v-prior[i])>3)||Math.abs(folded[0])>20
    const bounds=await p.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      const a=rect('.pin.walker'),b=rect('#map'),town=rect('#viewport'),addr=rect('#forecast')
      const foot=Math.min(rect('.residents').top,rect('.livebar').top)
      return {visible:a.x>=b.x&&a.right<=b.right&&a.top>=b.top&&a.bottom<=addr.top-2,
        compass:rect('.compass').bottom<=foot-3,
        edges:Math.abs(town.x)<1&&Math.abs(town.right-document.documentElement.clientWidth)<1,
        space:Math.round(foot-addr.bottom),directory:Math.round(rect('.compass').left-rect('#directory').right)}
    })
    if(test.missed.length||test.over.length||!bounds.visible||!foldedVisible||!bounds.compass||!bounds.edges||bounds.space<3||bounds.directory<0||shifted||Math.abs(prior[0])>20)
      issues.push({width,...test,prior,folded,opened,bounds,foldedVisible})
  }
  console.log('town',JSON.stringify(issues))
  await resize(p,390,844)
  // Manual zoom and panning must not be reset by rotation.
  await p.locator('[data-map=plus]').click()
  await p.mouse.move(205,215)
  await p.mouse.down()
  await p.mouse.move(250,189,{steps:4})
  await p.mouse.up()
  const frame=()=>p.evaluate(()=>{
    const town=document.getElementById('town'),map=document.getElementById('map')
    const m=new DOMMatrix(getComputedStyle(town).transform)
    return [m.a,(map.clientWidth/2-m.e)/m.a,(map.clientHeight/2-m.f)/m.a]
  })
  const start=await frame()
  for(const [w,h] of [[740,412],[390,844]]){
    await resize(p,w,h)
    const now=await frame()
    assert.ok(now.every((v,i)=>Math.abs(v-start[i])<.05),JSON.stringify({start,now}))
  }
  await p.locator('[data-map=focus]').click()
  for(const action of ['neighbors','bag']){
    await p.locator('.residents [data-action='+action+']').tap()
    await p.locator('#dialog').waitFor()
    await capture(p,action+'-390')
    await p.locator('#dialog [data-action=close]').first().tap()
  }
  await p.locator('[data-tab=market]').click()
  await p.locator('#journal').evaluate(el=>el.scrollIntoView({block:'start'}))
  await capture(p,'shop-list-390')
  if(!baseline){
    assert.equal(await p.locator('.origins image[href="scene-harvest.png"]').count(),2)
    const sources=await p.evaluate(()=>[0,1].flatMap(source=>[true,false].map(online=>{
      const box=document.createElement('div')
      const report={source,workers:[{},{},{},{}],history:[],cargo:[],origin:[3,5]}
      box.innerHTML=BayMarket.board(report,100,String,online)
      return [...box.querySelectorAll('.origins button')].every((el,i)=>
        el.getAttribute(online?'data-stop-at':'data-site')===BaySupply.sources[source][i]&&
        el.querySelector('svg').getAttribute('viewBox')===[i?894:7,source?450:6,873,431].join(' '))
    })))
    assert.deepEqual(sources,[true,true,true,true])
  }
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).commands,key),JSON.parse(before).commands)
  await p.close()
  if(!baseline)assert.deepEqual(issues,[])
}
async function street(browser){
  for(const t of [820,1211]){
    const p=await open(browser,t,[K.begin[0]])
    const stats=await p.evaluate(t=>{
      const sheets=Object.values(BayLandscape.sheets)
      const missing=sheets.flatMap(s=>Object.keys(s)).filter(name=>!BayLandscape.has(name))
      const prints=['boli88','zhonglou1','dengshou2',BayCity.zones[25].market].map(id=>
        BayScenery.print(BayCity.sites[id],t).startsWith('data:image/png;base64,'))
      return {missing,prints}
    },t)
    assert.deepEqual(stats,{missing:[],prints:Array(4).fill(true)})
    await capture(p,t<1000?'street-day':'street-night')
    if(t<1000){
      for(const [id,name] of [['zhonglou1','street-clock'],['chaoxi19','street-marina']]){
        await p.evaluate(id=>{
          const b=BayCity.sites[id]
          BayView.focus({...b,y:b.y-64},true)
          BayView.control('plus')
        },id)
        await capture(p,name)
      }
    }
    await p.close()
  }
  console.log('all atlases, offline canvas exports and both light conditions passed')
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const checks=process.argv.slice(2).filter(s=>!s.startsWith('--'))
    for(const task of [creator,journal,street])if(!checks.length||checks.includes(task.name))await task(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
