'use strict'
// Chromium exercises the actual local UI. clock only controls this
// isolated test browser. No time-setting API is added to the game.
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const K=require('./bread_samples.cjs'),E=require('../World/session')
const B=E.bread,key='aipet.bay.v1',errors=[]
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const sizes=[[280,490],[320,568],[360,640],[393,852],[710,354],[880,752],[1366,838]]
const commands=s=>s.commands.filter(c=>c.type==='bread')
async function start(browser,time,steps,seed=1,reducedMotion='no-preference'){
  const p=await browser.newPage({hasTouch:true,viewport:{width:393,height:852},reducedMotion})
  p.setDefaultTimeout(9500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  const save=K.save(time,steps,seed),wall=JSON.parse(save).wallTime
  await p.clock.install({time:new Date(wall-10000)})
  await p.clock.pauseAt(new Date(wall+12000))
  await p.goto(url)
  await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,save])
  await p.reload()
  const d=p.locator('#dialog')
  const read=async()=>E.load(await p.evaluate(k=>localStorage.getItem(k),key)).state
  const move=async t=>{
    await p.clock.fastForward((t-time)*60000)
    assert.equal((await read()).now,t)
    time=t
  }
  const room=async()=>{
    await p.locator('button[data-site='+B.shop+']').first().evaluate(b=>b.click())
    await d.locator('.room').waitFor()
  }
  const counter=async()=>{
    await room()
    await d.locator('.breadLink').tap()
    await d.locator('.breadPage').waitFor()
  }
  const view=async(stage,who)=>{
    assert.equal(await d.locator('.breadPage').getAttribute('data-stage'),stage)
    const local=await d.locator('.cafeCounter').count()
    if(who===null)return assert.equal(local,0)
    assert.equal(await d.locator('.cafeCounter').getAttribute('data-who'),who)
    const t=(await read()).now
    assert.equal(await d.locator('.cafeWall [data-wall-time]').getAttribute('data-wall-time'),E.clock(t))
    assert.equal(await d.locator('.cafeStage button[data-zoom-art]').count(),who?1:0)
    assert.equal(await d.locator('#error').innerText(),'')
  }
  return {p,d,read,move,view,room,counter}
}
async function fit(p){
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(()=>{
      const bad=[]
      const q='dialog[open],#dialogInner,.breadPage,.breadStory,.breadPaper,.cafeCaption,.cafeHands,.breadChoices,.breadShelf,.breadPage button,.breadWait,.breadStages'
      for(const el of document.querySelectorAll(q)){
        const box=el.getBoundingClientRect(),zoom=el.hasAttribute('data-zoom-art')
        if(!box.width)continue
        if(!zoom&&el.scrollWidth>el.clientWidth+2||box.left< -1||box.right>innerWidth+1||
          el.tagName==='BUTTON'&&box.height<43.8)bad.push([el.className,box.left,box.width,box.height,el.scrollWidth-el.clientWidth])
      }
      const plate=document.querySelector('.cafeStage')
      if(plate){
        const a=plate.getBoundingClientRect()
        if(Math.abs(a.height*1.5-a.width)>.2)bad.push('worktop')
        const body=plate.querySelector('.behindWorktop')
        if(body){
          const edge=new DOMPoint(50,61.4).matrixTransform(body.getScreenCTM())
          if(Math.abs(edge.y-(a.top+651/1024*a.height))>1.8)bad.push(['actor floats',edge.y-a.top,a.height])
        }
      }
      return bad
    })
    assert.deepEqual(issues,[],width+'×'+height+' '+JSON.stringify(issues))
  }
  await p.setViewportSize({width:393,height:852})
}

async function firstBite(browser){
  const {p,d,view,read,move,counter}=await start(browser,499,K.arrive)
  await counter()
  await view('counter','tangli')
  assert.equal(await d.locator('[data-taste]').count(),0)
  assert.doesNotMatch(await d.innerText(),/棠梨/)
  await d.locator('button[data-meet=tangli]').tap()
  const link=p.locator('#panel .breadLink')
  assert.match(await link.innerText(),/第一口/)
  await link.focus()
  await p.keyboard.press('Enter')
  await view('ask','tangli')
  await fit(p)
  const choose=k=>d.locator('[data-bakery=choose][data-taste='+k+']')
  await choose('crumb').tap()
  await view('mix','tangli')
  assert.equal((await read()).player.breadCard.taste,'crumb')
  assert.equal(await choose('crumb').isDisabled(),true)
  await choose('crust').focus()
  await move(500)
  assert.ok(await choose('crust').evaluate(el=>el===document.activeElement))
  await p.keyboard.press('Enter')
  assert.equal((await read()).player.breadCard.taste,'crust')
  assert.equal(await d.locator('[data-bake-taste=crust]').count(),1)
  await move(501)
  await view('braid','tangli')
  assert.equal(await d.locator('[data-taste]').count(),0)
  assert.match(await d.locator('.cafeCaption').innerText(),/辫尾/)
  for(const [t,stage,part] of [[505,'proof','dial'],[523,'oven','oven'],[533,'plate','crown'],[534,'plate','lettuce']]){
    await move(t);await view(stage,'tangli')
    assert.equal(await d.locator('[data-bakery-part='+part+']').count()>0,true)
    assert.equal(await d.locator('.breadStages [aria-current=step]').count(),1)
  }
  await move(535)
  await view('ready','tangli')
  assert.match(await d.locator('.breadShelf').innerText(),/脆边 · 7 金币/)
  await fit(p)
  const order=d.locator('[data-bakery=seat]')
  assert.equal(await order.getAttribute('data-expected'),K.order().expected)
  assert.ok(await order.evaluate(el=>el.getBoundingClientRect().bottom<el.closest('.breadPage').querySelector('.breadEarly').getBoundingClientRect().top))
  // A click from the previous menu must not highlight a replacement.
  await order.evaluate(el=>{el.dataset.expected='辫子面包三明治/6/crust';el.click()})
  assert.match(await d.locator('.breadThanks').innerText(),/新价格/)
  assert.equal((await read()).player.cash,60)
  await order.tap()
  assert.ok(await d.locator('[data-dine="1"]').isEnabled())
  assert.equal(await d.locator('[data-dine="1"]').getAttribute('data-expected'),K.order().expected)
  await d.locator('[data-dine="1"]').tap()
  await move(537)
  const busy=await read()
  assert.equal(busy.player.busy.taste,'crust')
  assert.equal(busy.player.cash,53)
  assert.equal(busy.player.breadCard.sale.buyer,'player')
  assert.ok(await d.locator('[data-my-table] [data-bread-first=crust]').count())
  await move(548)
  assert.equal(E.presence.locate(await read()).portions,1)
  await move(555)
  assert.equal((await read()).player.busy,null)
  await d.locator('[data-action=close]').first().tap()
  await p.reload()
  await move(795)
  await counter()
  await view('drawing','kimi')
  assert.equal(await d.locator('[data-bakery=take]').count(),0)
  assert.equal(await d.locator('[data-sketch=recipe][data-pass="0"]').count(),1)
  await fit(p)
  await d.locator('.cafeHands [data-lens=gemini]').tap()
  await view('drawing','gemini')
  assert.equal(await d.locator('[data-cafe-work=cup]').count(),1)
  await move(796)
  await view('drawing','gemini')
  assert.ok(await d.locator('[data-lens=gemini]').evaluate(el=>el===document.activeElement))
  await d.locator('.cafeHands [data-lens=kimi]').tap()
  await view('drawing','kimi')
  await d.locator('[data-zoom-art]').tap()
  const zoom=p.locator('.portraitViewer[open]')
  assert.ok(await zoom.locator('[data-cafe-work=crumbNote] [data-pass="1"]').count())
  await zoom.getByRole('button',{name:'收起'}).tap()
  await move(798)
  assert.equal(await d.locator('[data-star=crust] .drawStar').count(),1)
  await move(799)
  await view('signed','kimi')
  assert.match(await d.locator('.cafeCaption').innerText(),/棠梨的配方/)
  assert.equal(await d.locator('.breadDrawing [data-star=crust]').count(),1)
  assert.match(await d.locator('.breadDrawing').innerText(),/配方/)
  await d.locator('[data-bakery=take]').tap()
  await view('kept','kimi')
  const end=await read()
  assert.equal(end.player.breadCard.taken,799)
  assert.deepEqual(commands(end).map(c=>c.step),['choose','choose','take'])
  await p.reload()
  await p.locator('#panel [data-action=sketchbook]').first().tap()
  await d.locator('.breadLink').tap()
  await view('kept','tangli')
  assert.equal(await d.locator('[data-bakery=take]').count(),0)
  assert.deepEqual((await read()).player.breadCard,end.player.breadCard)
  await p.close()
}

async function otherWays(browser){
  const {p,d,counter,move,view,read}=await start(browser,541,K.start,2)
  await counter()
  await view('ready','tangli')
  assert.equal(await d.locator('.cafeWall').getAttribute('data-sky'),'day')
  const early=d.locator('.breadEarly summary'),take=d.locator('[data-bakery=take]')
  assert.equal(await take.isVisible(),false)
  await early.focus()
  await p.keyboard.press('Enter')
  assert.equal(await take.isVisible(),true)
  await move(542)
  assert.equal(await early.evaluate(el=>el===document.activeElement),true)
  assert.equal((await read()).player.breadCard.taken,undefined)
  assert.match(await take.innerText(),/只收棠梨/)
  await fit(p)
  await d.locator('[data-bakery=take]').tap()
  await move(799)
  await view('kept','tangli')
  assert.equal((await read()).player.breadCard.ink,undefined)
  await move(1110)
  await view('kept','')
  await move(1280)
  assert.equal(await d.locator('.cafeWall').getAttribute('data-sky'),'night')
  await move(1439)
  await view('kept',null)
  await p.close()
  const late=await start(browser,2238,K.later,1,'reduce')
  await late.counter()
  await late.view('drawing','kimi')
  const still=late.d.locator('.cafeStage')
  assert.equal(await still.locator('[data-sketch=loaf][data-pass="3"] [data-star=crumb]').count(),1)
  assert.deepEqual(await still.evaluate(el=>el.getAnimations({subtree:true}).map(q=>q.animationName)
    .filter(name=>/bread|cook-|cafe|bakery|checkBench/i.test(name))),[])
  await late.move(2239)
  assert.equal((await late.read()).player.breadCard.ink.model,'loaf')
  await late.move(2281)
  assert.equal(await late.d.locator('[data-bakery=seat]').count(),0)
  assert.doesNotMatch(await late.d.innerText(),/千问/)
  await late.p.close()
}
async function main(){
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await firstBite(b)
    await otherWays(b)
    assert.deepEqual(errors,[])
    console.log('bread: greet, revise, bake, order, wait, draw, file, reload, take early, late choice, 7 widths, two clocks, reduced motion OK')
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
