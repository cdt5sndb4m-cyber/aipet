'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const K=require('./film_samples.cjs'),E=require('../World/session')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const key='aipet.bay.v1',errors=[]
async function start(browser,minute,seed=77,newcomer=false,reducedMotion='no-preference',inputs=null){
  const file=K.save(minute,inputs||(newcomer?[]:[K.begin[0]]),seed)
  const time=JSON.parse(file).wallTime
  const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion,offline:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(45000)
  await p.clock.install({time:new Date(time-20000)})
  await p.clock.pauseAt(new Date(time+12000))
  // Install only on first entry. Later reloads must use the player's actual
  // progress saved in this disposable context, including an unfinished walk.
  await p.addInitScript(([k,v])=>{
    if(localStorage.getItem(k)===null)localStorage.setItem(k,v)
  },[key,file])
  await p.goto(url)
  const d=p.locator('#dialog'),front=p.locator('.firstStop')
  const read=async()=>E.load(await p.evaluate(k=>localStorage.getItem(k),key)).state
  const arrived=async minute=>{
    const s=await read()
    assert.equal(s.now,minute)
    assert.equal(s.player.trip,null)
    assert.ok(s.player.site)
    return s
  }
  const nextMinute=async()=>{
    const at=(await read()).now+1
    await p.locator('header .clock').tap()
    await d.locator('#gameTime [data-wait-till="'+at+'"]').first().tap()
    assert.equal((await read()).now,at)
  }
  return {p,front,d,arrived,nextMinute,read}
}
async function fit(p,view=true){
  const original=p.viewportSize()
  for(const [width,height] of [[280,490],[320,568],[360,640],[390,844],[720,350],[864,684],[1366,840]]){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(view=>{
      const el=q=>document.querySelector(q)
      const rect=q=>el(q).getBoundingClientRect()
      const bad=[]
      for(const node of document.querySelectorAll('dialog[open],#dialogInner,#panel,.firstStop,.firstWord,.stopText,.stopText b,.stopText span,[data-first-meet]')){
        const box=node.getBoundingClientRect()
        if(!box.width)continue
        if(node.scrollWidth-node.clientWidth>2||box.x< -1||box.right>innerWidth+1)
          bad.push([node.id||node.className,box.x,box.width,node.scrollWidth-node.clientWidth])
      }
      const a=rect('#directory'),b=rect('.compass')
      if(a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)bad.push('map controls')
      if(view&&innerHeight>=490&&rect('.firstStop').bottom>innerHeight+2)bad.push(['offscreen',rect('.firstStop').bottom])
      return bad
    },view)
    assert.deepEqual(issues,[],width+' × '+height+' '+JSON.stringify(issues))
  }
  await p.setViewportSize(original)
}
async function face(p,kind,id){
  const card=p.locator('.firstWord'),root=card.locator('[data-first-words]')
  assert.equal(await root.getAttribute('data-first-words'),kind)
  assert.equal(await card.locator('[data-rig]').getAttribute('data-rig'),id)
  if(kind==='wave'){
    assert.equal(await root.locator('[data-duet=hello]').count(),1)
    assert.equal(await root.locator('[data-kitchen-joint=right]').count(),1)
    assert.equal(await root.locator('[data-greet]').count(),0)
  }else assert.equal(await root.locator('[data-duet]').count(),0)
  const seen=await card.evaluate((card)=>{
    const fig=card.querySelector('.heroArt svg')
    const find=q=>fig.querySelector(q)
    const animations=fig.getAnimations({subtree:true})
    const names=el=>getComputedStyle(find(el)).animationName
    const speech=names('.lip-film'),eyes=names('.eye-film')
    const mouth=()=>getComputedStyle(find('.lip-film')).getPropertyValue('--vowel').trim()
    const glance=()=>getComputedStyle(find('.eye-film')).getPropertyValue('--greeting-look').trim()
    const seek=ms=>{for(const q of animations){q.pause();q.currentTime=ms}}
    const vowels=new Set(),looks=new Set()
    for(let i=0;i<=10000;i+=100){
      seek(i)
      vowels.add(mouth())
      looks.add(glance())
    }
    const ended=[mouth(),glance()]
    seek(1510)
    card.querySelector('.heroArt').click()
    const copy=document.querySelector('.portraitViewer svg')
    const dup=[...copy.querySelectorAll('[id]')].filter(e=>document.querySelectorAll('[id="'+e.id+'"]').length>1)
    const speak=copy.querySelector('.lip-film').getAnimations()[0]
    const relative=speak?speak.currentTime:null
    return {speech,eyes,vowels:[...vowels],looks:[...looks],ended,relative,dup:dup.length,
      mark:copy.querySelector('[data-first-words]')?.dataset.firstWords}
  })
  assert.match(seen.eyes,/meetEyes/)
  assert.equal(seen.dup,0)
  assert.equal(seen.mark,kind)
  if(kind==='dine')assert.equal(seen.speech,'cast-bite')
  else{
    assert.match(seen.speech,/^peer-speech-\d+$/)
    assert.ok(seen.vowels.includes('2')&&seen.vowels.includes('1'))
    assert.deepEqual(seen.ended,['0',''])
  }
  assert.ok(seen.looks.includes('9'))
  assert.ok(Math.abs(seen.relative-1510)<5,JSON.stringify(seen))
  const modal=p.locator('.portraitViewer')
  await modal.getByRole('button',{name:'看表情'}).tap()
  await modal.getByRole('button',{name:'暂停动作'}).tap()
  assert.equal(await modal.locator('.actionViewer button[aria-pressed=true]').count(),2)
  assert.equal(await modal.locator('svg').evaluate(el=>el.getAnimations({subtree:true}).every(a=>a.playState!=='running')),true)
  await modal.getByRole('button',{name:'收起'}).tap()
  await modal.waitFor({state:'detached'})
}
async function moments(browser){
  const table=await start(browser,1140,2)
  await table.front.tap()
  await table.arrived(1142)
  await table.front.tap()
  await table.d.locator('[data-first-meet]').tap()
  await face(table.p,'dine','qwen')
  await table.p.close()
  const depart=[K.begin[0],K.walk(975,'zhonglou1')]
  for(const [minute,reduced] of [[985,false],[985,true],[982,false]]){
    const {p,d}=await start(browser,minute,2,false,reduced?'reduce':'no-preference',depart)
    await p.locator('button[data-site=zhonglou1]').first().evaluate(el=>el.click())
    await d.locator('button.primary[data-meet=shen]').first().tap()
    const card=p.locator('.firstWord')
    if(minute===982){
      // Playing with another resident. There must not be a second wave.
      assert.equal(await card.locator('[data-duet=hello],[data-first-words],[data-greet]').count(),0)
    }else if(!reduced)await face(p,'wave','shen')
    else{
      assert.equal(await card.locator('[data-duet=hello]').count(),1)
      assert.equal(await card.locator('svg').evaluate(svg=>svg.getAnimations({subtree:true}).some(a=>
        /peer-speech|meetEyes|respond-|^cook-/.test(a.animationName))),false)
    }
    await p.close()
  }
  console.log('actual costumes, finite first line, a meal, a free hand, a busy friend and reduced motion')
}
async function scenic(browser){
  const {p,d,front,nextMinute,read,arrived}=await start(browser,800)
  await p.locator('header .clock').tap()
  await d.locator('[data-pace=pause]').tap()
  await p.locator('#panel .entry-row[data-site=boli92]').first().tap()
  await d.locator('[data-scenic=boli92]').tap()
  const s=await read()
  assert.equal(s.now,800)
  assert.equal(s.player.trip.until,802)
  assert.equal(s.player.firstLook.id,'kimi')
  await nextMinute()
  await p.reload()
  assert.equal((await read()).timeline.pace,'pause')
  assert.match(await front.innerText(),/还有 1 分钟/)
  if(process.env.BAY_CHECKS)await p.screenshot({path:path.join(process.env.BAY_CHECKS,'bay-first-walk-scenic.png')})
  await front.tap()
  assert.equal(await d.locator('[data-meet]').count(),0)
  assert.equal(await d.locator('[data-depart]').count(),0)
  await d.locator('[data-action=close]').first().tap()
  assert.deepEqual((await read()).commands,s.commands)
  await p.locator('#panel [data-action=finishTask]').tap()
  assert.equal((await arrived(802)).player.site,'boli92')
  assert.equal(await d.locator('[data-first-face]').getAttribute('data-meet'),'kimi')
  assert.deepEqual((await read()).commands,s.commands)
  await p.close()
  console.log('paused scenic walk → one minute → midway reload and preview → finish at the cafe')
}
async function meet(browser){
  const {p,d,front,arrived,read}=await start(browser,800,77,true)
  await d.locator('#nick').fill('远舟')
  await d.locator('#addressMode').selectOption('custom')
  await d.locator('#nickname').fill('小舟')
  await d.locator('#avatar [type=submit]').tap()
  assert.match(await front.innerText(),/步行去云端咖啡.*\n月光女仆/)
  await fit(p)
  await front.focus()
  await p.keyboard.press('Enter')
  const s=await arrived(802)
  assert.equal(s.player.site,'boli92')
  assert.equal(s.player.firstLook.id,'kimi')
  assert.match(await front.innerText(),/月光女仆就在里面/)
  // Open the door before the arrival notice has timed out.
  assert.equal(await p.locator('#notice').isVisible(),true)
  await front.tap()
  assert.equal(await d.locator('[data-first-face]').getAttribute('data-meet'),'kimi')
  assert.equal(await d.locator('button.primary[data-meet]').first().getAttribute('data-meet'),'kimi')
  assert.ok(await d.locator('button.primary[data-meet]').count()>=3)
  await fit(p,false)
  await p.setViewportSize({width:320,height:568})
  await d.locator('[data-first-meet]').tap()
  const card=p.locator('.firstWord')
  assert.match(await card.innerText(),/小舟，.*小月/)
  assert.equal(await p.locator('#notice').isVisible(),false)
  if(process.env.BAY_CHECKS)await p.screenshot({path:path.join(process.env.BAY_CHECKS,'bay-first-walk-greeting.png')})
  const box=await card.boundingBox()
  assert.ok(box.y>=0&&box.y+box.height<=569,JSON.stringify(box))
  assert.equal((await read()).player.contacts.kimi.since,802)
  assert.equal((await read()).player.firstLook,undefined)
  assert.equal(await card.locator('[data-cafe-work=braid] [data-bakery-part=study]').count(),1)
  await face(p,'busy','kimi')
  await p.locator('#panel [data-shutter=kimi]').tap()
  assert.equal((await read()).player.photos[0].site,'boli92')
  await p.reload()
  assert.equal(await p.locator('.firstWord,.firstStop').count(),0)
  assert.equal((await read()).player.photos.length,1)
  await p.close()
  console.log('creator → keyboard direct walk → one of four residents → greeting → photo → reload')
}
async function night(browser){
  const {p,d,front,arrived,read}=await start(browser,1410,1,false,'reduce')
  assert.match(await front.innerText(),/4 分钟.*23:34 到/)
  await fit(p)
  await front.tap()
  await arrived(1414)
  await front.tap()
  assert.equal(await d.locator('.blueStory').getAttribute('data-phase'),'folded')
  await d.locator('button.primary[data-blue=turnHandle]').tap()
  await p.reload()
  const s=await read()
  assert.equal(s.player.cash,60)
  assert.equal(s.player.blueBox.turned,1414)
  assert.equal(s.commands.filter(c=>c.type==='turnHandle').length,1)
  assert.notEqual(await front.getAttribute('data-stop'),'handle')
  await p.close()
  console.log('rain, reduced motion, blue box and one ordinary gesture without accepting a delivery')
}
async function locker(browser){
  const {p,d,front,read}=await start(browser,1357)
  await fit(p)
  assert.match(await front.innerText(),/一篮 3 枚/)
  await front.tap()
  assert.equal((await read()).player.cash,60)
  await d.locator('[data-pickup]').tap()
  const s=await read()
  assert.equal(s.player.cash,57)
  assert.equal(s.player.greens,1)
  await p.reload()
  assert.equal(await front.count(),0)
  assert.match(await p.locator('.mealEntryPoint').innerText(),/回家下厨/)
  await p.close()
  console.log('opening the locker is free, pickup costs exactly the displayed price and is not pushed twice')
}
async function missed(browser){
  const {p,d,front,read,arrived,nextMinute}=await start(browser,1210,2)
  await front.tap()
  assert.equal((await arrived(1212)).player.firstLook.id,'claude')
  await nextMinute()
  assert.equal(await front.getAttribute('data-stop'),'missed')
  await front.tap()
  assert.equal(await d.locator('[data-first-meet],[data-first-face],[data-meet=claude]').count(),0)
  assert.deepEqual((await read()).player.contacts,{})
  await p.close()
  const swap=await start(browser,1120,12)
  await swap.front.tap()
  await swap.arrived(1122)
  await swap.p.reload()
  assert.equal(E.presence.outings(await swap.read())[0].id,'wenxin')
  await swap.front.tap()
  assert.equal(await swap.d.locator('[data-first-meet]').getAttribute('data-meet'),'qwen')
  await swap.p.close()
  console.log('a missed meeting is not credited, a new arrival never displaces the advertised resident')
}
async function main(){
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await meet(b)
    await scenic(b)
    await moments(b)
    await missed(b)
    await night(b)
    await locker(b)
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
