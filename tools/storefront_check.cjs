// Run with the local, flat development assets. Mobile checks exercise real
// Chromium touch events in a new context, never an installed game profile.
'use strict'
const openSaved=require('./open_saved.cjs')
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const K=require('./film_samples.cjs')
const E=require('../World/session')
const {site,at}=require('./meal_samples.cjs').lunch()
const key='aipet.bay.v1',failures=[]
const file=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const active=(minute,seed=1)=>K.save(minute,[K.begin[0]],seed)
const cafeId='boli92'
const glass=site=>'.glassShop[data-shop="'+site+'"]'
const town='#town'
async function open(browser,save,width=1260){
  const state=JSON.parse(save),touch=width<700
  const p=await browser.newPage({hasTouch:touch,viewport:{width,height:touch?770:856}})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>failures.push(e.message))
  await p.clock.install({time:new Date(state.wallTime-20000)})
  await p.clock.pauseAt(new Date(state.wallTime+2000))
  await openSaved(p,file,key,save)
  const d=p.locator('#dialog')
  let minute=state.now
  async function move(t){
    await p.clock.fastForward((t-minute)*60000)
    assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).now,key),t)
    minute=t
  }
  const snapshot=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).commands,key)
  const focus=(id,count=4)=>p.evaluate(([id,n])=>{
    const b=BayCity.sites[id]
    BayView.focus({...b,y:b.y-25},true)
    for(let t=0;t<n;t++)BayView.control('plus')
  },[id,count])
  return {p,d,move,focus,snapshot,close:()=>d.locator('[data-action=close]').first().click()}
}
const scene=q=>q.evaluate(el=>{
  const props=(sel,key)=>Array.from(el.querySelectorAll(sel),p=>p.getAttribute(key)).sort()
  return {jobs:props('[data-cafe-work]','data-cafe-work'),spots:props('[data-spot]','data-spot'),
    tasks:props('[data-task]','data-task'),dishes:props('[data-dish-art]','data-dish-art'),
    dirty:props('[data-dirty]','data-dirty'),stock:props('[data-units]','data-units')}
})
async function compare(p,d,id){
  const q=p.locator(glass(id))
  assert.equal(await q.locator('.underGlass button').count(),0)
  const outside=await scene(q)
  await q.locator('.shopPeek').click()
  await d.locator('.room').first().waitFor()
  const inside=await scene(d.locator('.room').first())
  assert.deepEqual(outside,inside)
  return inside
}
async function sale(browser){
  const {p,d,move,focus,close,snapshot}=await open(browser,active(806))
  const q=p.locator(glass(cafeId)),board=q.locator('.chalkBoard')
  const before=await snapshot()
  await focus(cafeId)
  await p.clock.runFor(180)
  assert.ok(await p.locator('#streetDetail').evaluate(c=>c.width*c.height<=3510000))
  assert.equal(await board.isVisible(),true)
  assert.match(await board.textContent(),/热三明治8 金币/)
  assert.match(await q.locator('.shopPeek').getAttribute('aria-label'),/热三明治，8 金币/)
  assert.ok((await scene(q)).jobs.includes('cup'))
  await move(807)
  assert.match(await board.textContent(),/售罄/)
  assert.match(await q.locator('.shopPeek').getAttribute('aria-label'),/暂时售罄/)
  assert.equal(await q.locator('.freeSeats').count(),0)
  assert.equal(await q.locator('[data-check-seat="0"]').count(),1)
  await move(808)
  const paid=await compare(p,d,cafeId)
  assert.deepEqual(paid.stock,['0'])
  assert.ok(paid.tasks.includes('serveDish'))
  assert.deepEqual(paid.jobs.sort(),['braid','tasting','ticket'])
  for(const [station,job] of [['bench','tasting'],['pastry','braid'],['coffee','ticket']]){
    const jobAt='[data-spot="'+station+'"] [data-cafe-work="'+job+'"]'
    assert.equal(await q.locator(jobAt).count(),1)
    assert.equal(await d.locator('.room '+jobAt).count(),1)
  }
  await close()
  await move(809)
  assert.ok((await scene(q)).jobs.includes('empty'))
  await move(995)
  assert.match(await board.textContent(),/售罄/)
  await move(996)
  assert.match(await board.textContent(),/热三明治7 金币/)
  assert.deepEqual((await scene(q)).stock,['4'])
  await move(1320)
  assert.equal(await q.count(),0)
  assert.equal(await p.locator('.front[data-site=boli92][data-lit]').count(),0)
  await move(1920)
  assert.equal(await q.count(),1)
  assert.deepEqual(await snapshot(),before)
  await p.close()
  console.log('last ticket, clerk handoff, sold out, physical restock, new price, closing and next opening')
}
async function service(browser){
  const {p,d,move,focus,close,snapshot}=await open(browser,at(822))
  const q=p.locator(glass(site))
  const before=await snapshot()
  await focus(site)
  await move(823)
  assert.equal(await q.locator('[data-task=wait]').count(),2)
  assert.equal(await q.locator('.freeSeats .open').count(),2)
  assert.equal(await q.locator('.freeSeats').textContent(),'空2')
  assert.match(await q.locator('.shopPeek').getAttribute('aria-label'),/当前空位 2 个/)
  assert.equal(await p.locator('#pins .walker').count(),0)
  assert.equal(await q.locator('.justHere').count(),1)
  await move(824)
  assert.equal(await q.locator('[data-spot=seat0] [data-task=dine]').count(),1)
  assert.equal(await q.locator('[data-spot=seat1] [data-task=wait]').count(),1)
  await move(826)
  const meal=await compare(p,d,site)
  assert.ok(meal.dishes.length>=2)
  await close()
  await move(840)
  assert.equal(await q.locator('[data-dirty="1"]').count(),1)
  assert.equal(await q.locator('.freeSeats .open').count(),2)
  await move(842)
  assert.equal(await q.locator('[data-dirty="1"]').count(),0)
  assert.equal(await q.locator('.freeSeats .open').count(),3)
  await move(846)
  assert.equal(await q.locator('.freeSeats .open').count(),4)
  await p.reload()
  assert.equal(await q.locator('.freeSeats .open').count(),4)
  assert.deepEqual(await snapshot(),before)
  await p.close()
  console.log('same room in both cameras, no street duplicate, waiting, eating, partial clearance and four clean seats')
}
async function touch(browser,width){
  const {p,d,focus,snapshot}=await open(browser,active(810,77),width)
  const before=await snapshot()
  await focus(cafeId,0)
  const session=await p.context().newCDPSession(p)
  const root=p.locator(town)
  const scale=()=>root.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)
  const box=await p.locator('#viewport').boundingBox()
  const cx=Math.floor(box.width/2),cy=Math.floor(box.height*.34)
  const touch=(type,...points)=>session.send('Input.dispatchTouchEvent',{type,
    touchPoints:points.map(([x,y,id])=>({x,y,id}))})
  const at=r=>[[cx-r,cy,1],[cx+r,cy,2]]
  const original=await scale()
  await touch('touchStart',...at(24))
  for(let i=32;i<=120;i+=8)await touch('touchMove',...at(i))
  await touch('touchEnd')
  await p.clock.runFor(180)
  assert.ok(await scale()>original*3)
  assert.equal(await d.isVisible(),false)
  const c=await p.locator('#streetDetail').count()
  assert.equal(c,1)
  await focus(cafeId,1)
  const peek=p.locator(glass(cafeId)+' .shopPeek')
  const rect=await peek.boundingBox()
  assert.ok(rect.width>=44&&rect.height>=44)
  await peek.tap()
  assert.equal(await d.isVisible(),true)
  const inner=await scene(d.locator('.room').first())
  assert.ok(inner.jobs.includes('cup')&&inner.jobs.includes('braid'))
  assert.deepEqual(await snapshot(),before)
  await p.close()
  console.log('pinch, release without phantom click, single tap into cafe, '+width+' CSS px')
}
async function seam(browser){
  const {p,snapshot}=await open(browser,active(810,77))
  const before=await snapshot()
  await p.evaluate(()=>{
    BayView.focus({x:BayCity.zones[1].x+60,y:826},true)
    BayView.control('plus')
  })
  const initial=await p.evaluate(()=>BayView.area())
  await p.mouse.move(609,361)
  await p.mouse.down()
  await p.mouse.move(200,401,{steps:10})
  await p.mouse.up()
  await p.clock.runFor(200)
  assert.notEqual(initial,await p.evaluate(()=>BayView.area()))
  assert.equal(await p.locator('#streetShops .glassShop').count(),0)
  assert.equal(await p.locator('#dialog').isVisible(),false)
  const cover=await p.locator('#streetDetail').evaluate(c=>{
    const g=c.getContext('2d')
    let dark=0
    for(let x=16;x<c.width;x+=30)for(let y=16;y<c.height;y+=30){
      const [r,v,b]=g.getImageData(x,y,1,1).data
      if(!(r+v+b))dark++
    }
    return dark
  })
  assert.equal(cover,0)
  await p.locator('[data-map=focus]').click()
  assert.equal(await p.evaluate(()=>BayView.area()),0)
  assert.ok(await p.locator(glass(cafeId)).count())
  await p.locator('[data-map=all]').click()
  assert.equal(await p.locator('#streetDetail').count(),0)
  assert.equal(await p.locator('.glassShop').count(),0)
  assert.deepEqual(await snapshot(),before)
  await p.close()
  console.log('drag across an area seam, no unpainted gaps, locate, overview and unchanged command log')
}
async function household(browser){
  const samples=require('./kitchen_samples.cjs')
  const {p,d,move,close,snapshot}=await open(browser,samples.pair(1085,'wok'))
  const before=await snapshot(),q=p.locator('.supperPane')
  assert.equal(await q.count(),1)
  assert.equal(await q.getAttribute('data-shop'),'chaoxi7')
  assert.equal(await q.locator('.homeScene [data-side]').count(),2)
  assert.equal(await q.locator('[data-motion=pan]').count(),1)
  assert.equal(await q.locator('[data-motion=pour]').count(),1)
  await move(1092)
  assert.equal(await q.locator('.crossing [data-task=serveDish]').count(),1)
  await move(1099)
  assert.equal(await q.locator('.homeScene [data-side]').count(),2)
  assert.equal(await p.locator('#pins [data-person=shen]').count(),0)
  await q.locator('.shopPeek').click()
  assert.equal(await d.locator('#door').inputValue(),'chaoxi7_301')
  assert.equal(await d.locator('.homeScene [data-side]').count(),2)
  await close()
  await move(1106)
  assert.equal(await q.count(),0)
  assert.equal(await p.locator('.front[data-site=chaoxi7][data-lit]').count(),0)
  assert.deepEqual(await snapshot(),before)
  await p.close()
  console.log('one private room, two cooks, tray in transit, same door, no interior after the meal')
}
async function shared(browser){
  const {both,half,left,clear}=require('./meal_samples.cjs').company()
  const {p,snapshot}=await open(browser,require('./kitchen_samples.cjs').pair(1099,'wok'))
  const original=await snapshot()
  await p.evaluate(r=>{
    const d=document.createElement('dialog')
    d.className='sharedTest'
    d.innerHTML=BayPromenade.html+BayCommons.html+
      '<div id="streetPanel"><div id="streetNPC"></div></div><textarea id="publicText"></textarea>'+
      '<div id="roomActions"></div><div id="onRoad"></div><button id="pose">合照</button>'
    document.body.append(d)
    d.showModal()
    const forbidden=()=>{throw Error('street preview changed the community world')}
    window.publicFrame=BayPromenade.mount(forbidden,BayWorld.clock,String)
    publicFrame(r)
  },both)
  const map=p.locator('#districtMap'),stage=p.locator('#doorStage')
  const q=map.locator(glass('boli66'))
  assert.equal(await q.locator('[data-task=dine]').count(),2)
  assert.equal(await q.locator('[data-portions-left="3"]').count(),2)
  assert.equal(await map.locator('.supperPane').count(),0)
  assert.equal(await p.locator('#streetShops .supperPane').count(),1)
  assert.equal(await map.locator('svg.addresses [data-motion=eat]').count(),0)
  assert.deepEqual(await scene(q),await scene(stage))
  for(const data of [half,left,clear]){
    await p.evaluate(r=>publicFrame(r),data)
    assert.deepEqual(await scene(q),await scene(stage))
  }
  assert.equal(await q.locator('[data-task=dine]').count(),1)
  assert.equal(await q.locator('[data-dirty]').count(),0)
  await p.locator('#districtView').click()
  assert.equal(await q.count(),0)
  assert.equal(await map.locator('svg.addresses [data-motion=eat] .bay-furniture').first().evaluate(el=>getComputedStyle(el).display),'inline')
  await p.locator('#districtView').click()
  assert.equal(await q.count(),1)
  await p.evaluate(r=>publicFrame(r),{...clear,town:null})
  assert.equal(await q.count(),0)
  assert.equal(await map.locator('[data-lit]').count(),0)
  assert.deepEqual(await snapshot(),original)
  await p.close()
  console.log('community player and agent, same food and seats, stand and clear, overview and old world, private home excluded')
}
// Compare the live crop with the same region of an independently painted
// full tile. Allow subpixel antialiasing, never a missing roof or lamp.
async function edges(browser){
  const {p}=await open(browser,active(937,2))
  assert.equal(await p.evaluate(()=>BayScenery.ready),true)
  const errors=await p.evaluate(()=>{
    const results=[]
    const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
    const a=canvas(690,117),crop=canvas(690,117),base=canvas(1,1),full=canvas(1,1)
    for(const [n,t,rain,sx,sy] of [[8,937,false,785,100],[8,1278,true,785,100],[0,21,false,730,855],[5,395,true,1340,344],[17,1060,false,170,530],[57,846,true,405,227]]){
      const k=n===0?8:n-8<0?n+8:n-8
      const x=BayCity.zones[n].x-BayCity.zones[k].x+sx,y=BayCity.zones[n].y-BayCity.zones[k].y+sy
      base.dataset.zone=String(k)
      const w=a.width,h=a.height
      BayScenery.paint(full,t,rain,n)
      BayScenery.view(a,full,sx,sy,w,h)
      BayScenery.panorama(crop,base,x,y,w,h,t,rain)
      const f=c=>c.getContext('2d').getImageData(0,0,w,h).data
      const s=f(a),u=f(crop)
      let diff=0,total=0,worst=0
      for(let i=0;i<u.length;i++){
        const d=Math.abs(s[i]-u[i])
        if(d>8)diff++
        total+=d
        worst=Math.max(worst,d)
      }
      results.push({n,t,diff,average:total/(3*w*h),worst})
    }
    return results
  })
  console.log('district crops vs full tile',JSON.stringify(errors))
  // Blending a translucent dusk wash against a translated path can
  // round each channel differently. No outlier may exceed 8 out of 255.
  for(const e of errors)assert.ok(e.diff===0&&e.average<.35,JSON.stringify(e))
  await p.close()
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await shared(browser)
    await household(browser)
    await sale(browser)
    await service(browser)
    for(const w of [320,390])await touch(browser,w)
    await seam(browser)
    await edges(browser)
    assert.deepEqual(failures,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,failures);process.exitCode=1})
