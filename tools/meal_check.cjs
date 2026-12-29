// Run after pack_world.py with Playwright and Chrome. Every save below is
// created by ordinary commands in an isolated browser context.
'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {lunch,company}=require('./meal_samples.cjs')
const {site,at}=lunch()
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
async function personal(page){
  const dialog=page.locator('#dialog'),row=dialog.locator('[data-booth]').first()
  const stage=row.locator('.windowSeat')
  const side=i=>stage.locator('.side'+i)
  await page.goto(url)
  async function open(t,order=true){
    const file=at(t,order)
    await page.clock.setFixedTime(new Date(JSON.parse(file).wallTime+22500))
    await page.evaluate(f=>localStorage.setItem('aipet.bay.v1',f),file)
    await page.reload()
    await page.locator('button[data-site='+site+']').filter({hasText:'我'}).first().click()
    await dialog.locator('.room').waitFor()
  }
  await open(822,false)
  assert.equal(await dialog.locator('[data-dine="0"]').isDisabled(),true)
  await dialog.locator('[data-dine="1"]').click()
  const order=await page.evaluate(()=>JSON.parse(localStorage.getItem('aipet.bay.v1')).commands.at(-1))
  assert.deepEqual([order.type,order.seat,order.time,order.expected],['dine',1,822,'番茄面/4'])
  assert.equal(await dialog.locator('[data-booth]').count(),0)
  await open(823)
  assert.equal(await stage.locator('[data-task=wait]').count(),2)
  assert.equal(await stage.locator('[data-dish-art]').count(),0)
  assert.equal(await dialog.locator('[data-task=serveDish] [data-dish-art="0"]').count(),1)
  await open(824)
  assert.equal(await side(0).locator('[data-utensil=sticks]').count(),1)
  assert.equal(await side(1).locator('[data-dish-art]').count(),0)
  await open(826)
  assert.ok(await row.evaluate(q=>q.open&&q.hasAttribute('data-my-table')))
  const furniture=await dialog.locator('.room .bay-furniture').evaluateAll(list=>
    list.length>0&&list.every(q=>getComputedStyle(q).display==='none'))
  assert.ok(furniture,'the venue has its own tables')
  assert.equal(await stage.locator('[data-campus-clock]').getAttribute('data-campus-clock'),'826')
  const phases=await dialog.evaluate(root=>[0,1].map(i=>{
    const beat=q=>['--beat','--meal'].map(key=>parseFloat(q.style.getPropertyValue(key)))
    const a=beat(root.querySelector('.room [data-spot=seat'+i+'] [data-task=dine]'))
    const b=beat(root.querySelector('.windowSeat .side'+i+' [data-task=dine]'))
    return {a,b}
  }))
  for(const p of phases)assert.deepEqual(p.a,p.b)
  assert.equal(phases[0].a[1],phases[1].a[1])
  assert.equal(phases[0].a[0]-phases[1].a[0],Math.round(.245*phases[0].a[1]))
  for(const width of [320,346,390,412,514,820,1160]){
    await page.setViewportSize({width,height:844})
    const ok=await row.evaluate(d=>{
      const q=d.querySelector('.windowSeat'),r=q.getBoundingClientRect()
      const dishes=[...q.querySelectorAll('[data-dish-art]')].map(el=>{
        const m=el.getScreenCTM()
        const p=new DOMPoint(-20,-12).matrixTransform(m),b=new DOMPoint(20,12).matrixTransform(m)
        return {left:Math.min(p.x,b.x),right:Math.max(p.x,b.x),top:p.y,bottom:b.y}
      })
      // Back hair can have its own figure-head layer. Check the two
      // physical mouth anchors of the diners, not the number of layers.
      const mouths=[...q.querySelectorAll('[data-motion] .bay-bite')].map(bite=>{
        const head=bite.closest('[data-motion]').querySelector('.bay-head:has(.figure-head)')
        return new DOMPoint(...bite.dataset.lips.split(' ').map(Number)).matrixTransform(head.getScreenCTM())
      })
      const inStage=b=>b.left>=r.left&&b.right<=r.right&&b.top>=r.top&&b.bottom<=r.bottom
      return r.width>=210&&Math.abs(r.width/r.height-1.5)<.02&&d.scrollWidth<=d.clientWidth+1&&
        r.left>=0&&r.right<=innerWidth&&dishes.length===2&&dishes.every(inStage)&&
        dishes[0].right<dishes[1].left&&mouths.length===2&&mouths.every((p,i)=>p.y>r.top&&p.y<dishes[i].top&&
          p.x>dishes[i].left&&p.x<dishes[i].right)
    })
    assert.ok(ok,'layout '+width)
  }
  await open(834)
  assert.equal(await stage.locator('[data-motion=talk][data-regard=partner]').count(),2)
  assert.equal(await stage.locator('[data-portions-left="2"]').count(),2)
  const placement=()=>stage.evaluate(q=>{
    const el=q.querySelector('.side1 [data-dish-art],.leftPlate [data-dish-art]')
    const c=el.getScreenCTM(),r=q.getBoundingClientRect()
    return [c.a,c.d,c.e-r.x,c.f-r.y].map(k=>+k.toFixed(2))
  })
  const before=await placement()
  await dialog.locator('[data-job=stand]').click()
  assert.ok(!await row.evaluate(q=>q.open))
  await row.locator('summary').click()
  assert.equal(await stage.locator('.leftPlate [data-portions-left="2"]').count(),1)
  assert.deepEqual(await placement(),before)
  await open(839)
  assert.equal(await side(1).locator('[data-portions-left="0"]').count(),1)
  assert.equal(await side(1).locator('[data-utensil]').count(),0)
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await stage.evaluate(q=>q.getAnimations({subtree:true}).length),0)
  await page.emulateMedia({reducedMotion:'no-preference'})
}
async function focus(page){
  const dialog=page.locator('#dialog'),view=page.locator('.portraitViewer[open]')
  for(const [t,id,check] of [[823,'npc5','[data-grasp=tray]'],[1037,'npc3','[data-grip=noodles]'],[1192,'npc17','.bay-answer']]){
    const file=at(t,t<900)
    await page.clock.setFixedTime(new Date(JSON.parse(file).wallTime+22500))
    await page.evaluate(f=>localStorage.setItem('aipet.bay.v1',f),file)
    await page.reload()
    await page.locator('button[data-action=neighbors]').first().click()
    await dialog.locator('#crewList [data-npc='+id+']').click()
    const owner=dialog.locator('.clerkPortrait [data-zoom-art]')
    const shot=await owner.evaluate(button=>{
      const local=button.querySelector('svg')
      const src=local.getAnimations({subtree:true})
      button.click()
      const copy=document.querySelector('.portraitViewer svg')
      const viewer=copy.getAnimations({subtree:true})
      const ids=new Set([...copy.querySelectorAll('[id]')].map(q=>q.id))
      const refs=[...copy.outerHTML.matchAll(/url\(#([^)]+)\)/g)].map(m=>m[1])
      return {equal:copy.dataset.folk===local.dataset.folk&&
        copy.querySelector('[data-motion]').style.cssText===local.querySelector('[data-motion]').style.cssText&&
        src.length>1&&viewer.length===src.length&&src.every((a,i)=>a.animationName===viewer[i].animationName&&
          Math.abs((a.currentTime||0)-(viewer[i].currentTime||0))<1),
        clips:ids.size>0&&refs.length>0&&refs.every(id=>ids.has(id))&&
          [...ids].every(id=>document.querySelectorAll('[id="'+id+'"]').length===1)}
    })
    assert.deepEqual(shot,{equal:true,clips:true},id+' original phase and local clip paths')
    assert.ok(await view.locator(check).count())
    assert.equal(await view.locator('svg').first().evaluate(el=>getComputedStyle(el).willChange),'contents')
    if(t!==823)assert.ok(await view.locator('.bay-furniture').evaluateAll(list=>
      list.length===2&&list.every(q=>getComputedStyle(q).display!=='none')))
    await view.locator('.actionViewer button').first().click()
    await view.locator('.actionViewer button').last().click()
    const zoom=await view.locator('svg').first().getAttribute('viewBox')
    assert.equal(zoom,t===823?'19 0 62 56':'19 14 62 56')
    await page.waitForTimeout(100)
    assert.ok(await view.evaluate(el=>el.getAnimations({subtree:true}).every(a=>a.playState==='paused')))
    assert.ok(await owner.evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.playState==='running')))
    await view.locator('.actionViewer button').last().click()
    await view.locator(':scope>button').click()
    await page.waitForFunction(()=>!document.querySelector('.portraitViewer'))
    assert.equal(await owner.count(),1)
  }
}
async function touch(page){
  const result=await page.evaluate(async()=>{
    const stage=document.createElement('div'),A=BayMeals
    document.body.append(stage)
    stage.style='position:fixed;top:0;left:0;width:500px;display:block;overflow:visible'
    for(const sheet of ['dishes','halves','last','windowseat','rooms','evening','coast','baylights','greens','braise','prep','dough','bakery']){
      const img=new Image()
      img.src='scene-'+sheet+'.png'
      await img.decode()
      if(img.naturalWidth!==1536||img.naturalHeight!==1024)throw Error(sheet)
    }
    const meals=['番茄面','热三明治','关东煮','鱼丸汤','黄鱼面','烤虾','盒饭','鱼丸串','鲜虾沙拉',
      '清蒸鱼','萝卜汤','阳春面','烤玉米','海鲜拼盘','饭团','牛角包','盖饭','自带便当',
      '清炒时蔬','时蔬汤','萝卜焖时蔬','胡萝卜浓汤','辫子面包三明治']
    const actors=['shen','gpt'].map(id=>BayIdentity.local(BayCatalog.profiles[id]))
    actors.push({id:'player',coat:3,look:{...BayFaces.wardrobe,frame:1}},{id:'npc3',...BayFaces.staffLook(3)})
    const point=(q,x,y)=>new DOMPoint(x,y).matrixTransform(q.getScreenCTM())
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
    let count=0,max=0,noodles=0,rests=0
    for(const [i,dish] of meals.entries()){
      for(const left of [false,true])for(const portions of [3,2,1]){
        const p=actors[(i+portions+Number(left))%actors.length]
        const m=A.ticket(dish,portions)
        stage.innerHTML=BayMotion.draw(p,{site:'tushu20',task:'dine',spot:'seat'+Number(left),
          partner:'guest',windowSeat:true,left,dish,portions},true)
        const el=q=>stage.querySelector(q)
        el('svg').style.width='500px'
        const animations=stage.getAnimations({subtree:true})
        for(const a of animations){a.pause();a.effect.updateTiming({delay:0})}
        const d=parseFloat(el('[data-motion]').style.getPropertyValue('--meal'))
        const seek=t=>{for(const a of animations)a.currentTime=t*d/18}
        const target=el('.bay-bite').dataset.lips.split(' ').map(Number)
        const tool=el('[data-utensil]')
        if(tool?.dataset.utensil!==m.tool)throw Error(dish+' utensil')
        for(const phase of [0,7.2]){
          seek(phase+.24)
          const pick=point(el('.figure-chest:has(.bay-bite)'),...A.pickup(m))
          const start=dist(point(tool,0,0),pick)
          if(start>.18)throw Error(dish+' pickup '+start)
          if(m.tool==='sticks'){
            const hinge=el('.bay-pinch')
            const spread=()=>new DOMMatrix(getComputedStyle(hinge).transform).b
            seek(phase+.03)
            if(spread()<.03)throw Error(dish+' closed too soon')
            seek(phase+.55)
            if(Math.abs(spread())>.001)throw Error(dish+' not gripping')
          }
          if([0,4,11].includes(m.index)){
            const strands=el('.bay-strands')
            const length=()=>dist(point(strands,0,9),point(strands,0,0))
            seek(phase+1.06)
            const full=length()
            if(full<15||Math.abs(point(strands,0,9).x-point(strands,0,0).x)>.08)throw Error(dish+' skewed noodles')
            seek(phase+1.57)
            if(length()>.12*full)throw Error(dish+' unswallowed noodles')
            noodles++
          }
          seek(phase+1.48)
          const mouth=point(el('.bay-head:has(.figure-head)'),...target)
          const end=dist(point(tool,0,0),mouth)
          if(end>.18)throw Error(dish+' mouth '+end)
          const bite=()=>new DOMMatrix(getComputedStyle(el('.bay-rice')).transform).a
          if(bite()!==1)throw Error(dish+' no bite')
          seek(phase+2.04)
          if(bite()!==0)throw Error(dish+' still on utensil')
          if(m.tool==='bread'){
            const pinch=el('.pinchBread'),relax=el('.relaxBread')
            if(getComputedStyle(pinch).opacity!=='1')throw Error(dish+' early release')
            seek(phase+4)
            if(getComputedStyle(relax).opacity!=='1'||getComputedStyle(pinch).opacity!=='0')throw Error(dish+' clenched')
            const pin=(hand,key)=>{
              const q=hand.querySelector('[data-wrist]')
              return point(q,...q.dataset[key].split(' ').map(Number))
            }
            for(const key of ['hold','wrist']){
              const jump=dist(pin(pinch,key),pin(relax,key))
              if(jump>.01)throw Error(dish+' moved '+key+' '+jump)
            }
            const fingertip=pin(relax,'hold').matrixTransform(el('.figure-chest:has(.bay-bite)').getScreenCTM().inverse())
            if(fingertip.y<88||fingertip.x<64)throw Error(dish+' hand above table')
            rests++
          }
          count++
          max=Math.max(max,start,end)
        }
      }
    }
    stage.remove()
    return {dishes:meals.length,bites:count,noodles,rests,worstPixelError:+max.toFixed(4)}
  })
  assert.equal(result.dishes,23)
  assert.equal(result.bites,276)
  assert.equal(result.noodles,36)
  assert.equal(result.rests,48)
  return result
}
async function community(page){
  const sample=company()
  const box=page.locator('#doorTables'),row=box.locator('[data-my-table]')
  async function show(r){
    await page.evaluate(r=>{
      const d=document.querySelector('dialog[open]')
      if(!document.getElementById('atDoor'))d.insertAdjacentHTML('beforeend',BayPromenade.html)
      d.prepend(document.getElementById('atDoor'))
      const me=r.members.find(p=>p.id===r.self)
      BayCommons.closeup(r,me,r.members)
    },r)
  }
  await show(sample.both)
  // A resident close-up is local. It must leave the greeting button alone.
  await page.evaluate(r=>{
    const me=r.members.find(p=>p.id===r.self)
    const forbidden=()=>{throw Error('preview sent a request')}
    const d=document.querySelector('dialog[open]')
    if(!document.getElementById('townTabs'))d.insertAdjacentHTML('beforeend',BayCommons.html)
    if(!document.getElementById('streetPanel')){
      d.insertAdjacentHTML('beforeend','<div id="streetPanel"><div id="streetNPC"></div></div>')
      document.getElementById('streetPanel').prepend(document.getElementById('atDoor'))
    }
    const panel=BayCommons.mount(forbidden,BayWorld.clock,String,forbidden)
    panel(r.town,me,r.members,r.now)
    document.querySelector('#townTabs [data-section=people]').click()
    document.querySelector('.citizenName [data-zoom-art]').click()
  },sample.both)
  const viewer=page.locator('.portraitViewer[open]')
  assert.equal(await viewer.locator('[data-attention]').count(),1)
  await viewer.locator(':scope>button').click()
  await page.evaluate(()=>document.querySelector('#townTabs [data-section=street]').click())
  assert.equal(await row.locator('[data-dish-art="17"][data-portions-left="3"]').count(),2)
  assert.equal(await row.locator('[data-side]').count(),2)
  await row.locator('summary').click()
  await show(sample.half)
  assert.ok(!await row.evaluate(q=>q.open))
  await row.locator('summary').click()
  await show(sample.left)
  assert.ok(await row.evaluate(q=>q.open))
  assert.equal(await row.locator('.leftPlate [data-portions-left="2"]').count(),1)
  await show(sample.clear)
  assert.equal(await box.locator('.leftPlate').count(),0)
  assert.equal(await row.locator('[data-side]').count(),1)
  const old=sample.both
  for(const m of old.members){delete m.dish;delete m.portions}
  await show(old)
  assert.equal(await row.locator('[data-dish-art]').count(),0)
  assert.equal(await row.locator('[data-motion=eat]').count(),2)
  await page.evaluate(()=>BayCommons.closeup({}, {site:null},[]))
  assert.equal(await box.locator('[data-booth]').count(),0)
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage({reducedMotion:'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{window.setInterval=()=>0})
    page.setDefaultTimeout(13000)
    await personal(page)
    await focus(page)
    const result=await touch(page)
    await community(page)
    assert.deepEqual(errors,[])
    console.log(result,'7 widths, order, delivery, wait, talk, stand, carry, resident close-ups, reduced motion, online and legacy')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
