// Local only. No accounts or regular browser profiles are read.
'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const K=require('./film_samples.cjs')
const E=require('../World/session')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const {shop,pier,save,sample,step,travel,begin}=K
const key='aipet.bay.v1'
const agreement=[...travel(),step(1990,'keep',1987)]
const sizes=[280,320,338,390,520,750,860,1280]
const read=async p=>E.load(await p.evaluate(k=>localStorage.getItem(k),key)).state
const errors=[]
async function visit(browser,file,touch=false){
  const p=await browser.newPage({hasTouch:touch,viewport:{width:390,height:760}})
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>errors.push(e.message))
  const clock=JSON.parse(file).wallTime
  await p.clock.install({time:new Date(clock-20000)})
  await p.clock.pauseAt(new Date(clock+2000))
  await p.goto(url)
  await p.evaluate(([key,file])=>localStorage.setItem(key,file),[key,file])
  await p.reload()
  let minute=JSON.parse(file).now
  const next=async target=>{
    await p.clock.fastForward((target-minute)*60000)
    minute=target
    assert.match(await p.locator('#sync').textContent(),/实时/)
  }
  const d=p.locator('#dialog')
  const panel=p.locator('#panel')
  const close=()=>d.locator('[data-action=close]').first().click()
  const go=async ref=>{
    await panel.locator('[data-action=sketchbook]').click()
    await d.locator('[data-site="'+ref+'"]').first().click()
  }
  const depart=async ref=>{
    await go(ref)
    await d.locator('[data-depart="'+ref+'"]').click()
  }
  return {p,panel,d,close,next,go,depart}
}
async function layout(p){
  for(const width of sizes){
    await p.setViewportSize({width,height:width<360?610:744})
    const issues=await p.evaluate(()=>{
      const nodes=['dialog[open]','#dialogInner','.filmRoom','.pierMarks','.editLetter','.filmEntry','.reelBy',
        '.reelFrame','.reelAsk','.reelTransport','.cutDecision','.shortPlayer','.shopScreen','.streetScreen','.streetScreen span','.room.bookOutside']
      const bad=[]
      for(const el of document.querySelectorAll(nodes.join(','))){
        const r=el.getBoundingClientRect()
        if(!r.width)continue
        if(el.scrollWidth>el.clientWidth+2||r.left<-1||r.right>innerWidth+1)
          bad.push([el.className||el.id,r.x,r.width,el.scrollWidth-el.clientWidth])
        if(el.matches('.reelBy')){
          const frame=el.parentElement.getBoundingClientRect()
          if(r.left<frame.left||r.right>frame.right||r.top<frame.top+frame.height*.54)
            bad.push(['bad signature',r.top-frame.top,r.height,frame.height])
        }
        if(el.matches('.streetScreen')){
          const me=document.querySelector('.bookOutside .present button')
          if(me&&me.getBoundingClientRect().right>r.left)bad.push(['viewer hides projection'])
        }
      }
      for(const b of document.querySelectorAll('.filmRoom button,.filmEntry,.streetScreen')){
        if(b.getBoundingClientRect().height<43.9)bad.push(['tap too small',b.textContent])
      }
      return bad
    })
    assert.deepEqual(issues,[],'width '+width+': '+JSON.stringify(issues))
  }
  await p.setViewportSize({width:390,height:790})
}
async function direct(browser){
  const {p,panel,d,close,next,go,depart}=await visit(browser,save(480,begin.slice(0,1)))
  await go('boli88')
  await d.locator('[data-sketch=boli88]').click()
  await next(492)
  await depart('zhonglou1')
  await next(499)
  await go('zhonglou1')
  await d.locator('[data-sketch=zhonglou1]').click()
  await next(511)
  await depart(pier)
  await next(521)
  await go(pier)
  await d.locator('[data-sketch=chaoxi21]').click()
  const original=await read(p)
  await layout(p)
  for(const mark of ['flags','swallow','plain','fish']){
    await d.locator('[data-film-ink='+mark+']').click()
    assert.equal(await d.locator('[data-trim]').count(),mark==='plain'?0:1)
    assert.equal(await d.locator('[data-film-start='+mark+']').count(),1)
  }
  assert.deepEqual((await read(p)).commands,original.commands)
  await d.locator('[data-film-start=fish]').click()
  assert.equal((await read(p)).player.busy.mark,'fish')
  await next(532)
  assert.equal((await read(p)).player.shortFilm,undefined)
  await next(533)
  assert.equal(await d.locator('[data-section=page]').count(),1)
  assert.equal((await read(p)).player.shortFilm.seen.how,'pier')
  await close()
  await go(pier)
  await d.locator('[data-meet=doubao]').first().click()
  await p.locator('[data-action=outside]').first().click()
  await next(550)
  await depart(shop)
  await next(553)
  await go(shop)
  assert.equal(await d.locator('[data-action=publish]').count(),0)
  assert.equal(await d.locator('.bookOutside').count(),1)
  await next(600)
  assert.equal(await d.locator('.bookOutside').count(),0)
  await d.locator('[data-action=publish]').click()
  const paid=(await read(p)).player
  assert.equal(paid.cash,68)
  assert.equal(paid.shortFilm.sample,undefined)
  await next(1986)
  assert.equal(await panel.locator('[data-film-page=edit]').count(),0)
  await next(1987)
  await panel.locator('[data-film-page=edit]').click()
  await layout(p)
  assert.equal(await d.locator('[data-format=tight] [data-trim]').count(),0)
  await d.locator('[data-film-cut=wide]').click()
  assert.equal(await d.locator('[data-format=wide] [data-trim=fish]').count(),1)
  await layout(p)
  await next(1988)
  assert.equal(await d.locator('[data-film-cut=wide][aria-pressed=true]').count(),1)
  assert.equal((await read(p)).player.shortFilm.choice,undefined)
  await d.locator('[data-film-step=keep]').click()
  assert.equal((await read(p)).player.shortFilm.credit,'远舟')
  await close()
  await next(4866)
  assert.equal(await p.locator('.pictureWindow').count(),0)
  await next(4867)
  assert.equal(await p.locator('.pictureWindow[data-show=wide-fish]').count(),1)
  await go(shop)
  assert.equal(await d.locator('.bookOutside .streetScreen').count(),1)
  await layout(p)
  await next(4920)
  assert.equal(await d.locator('.shopScreen').count(),1)
  await layout(p)
  await next(5146)
  await d.locator('[data-meet=qwen]').first().click()
  assert.equal((await read(p)).player.shortFilm.viewers.qwen,undefined)
  await next(5149)
  assert.equal((await read(p)).player.shortFilm.viewers.qwen,5149)
  await next(5660)
  await p.reload()
  await go(shop)
  await d.locator('.streetScreen').click()
  assert.equal(await d.locator('[data-trim=fish]').count(),1)
  await layout(p)
  await close()
  await panel.locator('[data-film-page=edit]').click()
  await d.locator('[data-film-step=withdraw]').click()
  await p.reload()
  await go(shop)
  assert.equal(await p.locator('.pictureWindow [data-sketch-card]').count(),0)
  await d.locator('.streetScreen').click()
  assert.equal(await d.locator('[data-format=original]').count(),1)
  assert.equal(await d.locator('.paperFerry').count(),0)
  assert.doesNotMatch(await d.locator('.reelBy').textContent(),/远舟/)
  await p.close()
  console.log('draw three pages, meet, submit, compare cuts, consent, premiere, watcher, close, withdraw and reload')
}
async function relay(browser){
  const base=sample().filter(c=>c.type!=='film')
  const {p,d,next,go,close}=await visit(browser,save(600,base),true)
  await p.emulateMedia({reducedMotion:'reduce'})
  await go(shop)
  await d.locator('[data-film-page=page]').tap()
  await d.locator('[data-film-step=display]').tap()
  await close()
  await go(shop)
  assert.equal(await d.locator('[data-folio-copy]').count(),1)
  await next(947)
  assert.equal(await d.locator('[data-folio-copy]').count(),0)
  assert.equal(await d.locator('[data-browsing] [data-sketch-card]').count(),1)
  assert.equal((await read(p)).player.shortFilm.seen,undefined)
  await next(953)
  assert.equal(await d.locator('[data-browsing]').count(),0)
  assert.equal(await d.locator('[data-folio-copy]').count(),1)
  assert.equal((await read(p)).player.shortFilm.seen.how,'sample')
  await next(1987)
  assert.equal(await d.locator('[data-film-step=collect]').count(),0)
  await next(2040)
  await d.locator('[data-film-step=collect]').tap()
  assert.match(await d.locator('.reelAsk').textContent(),/书屋转交.*书屋翻到/)
  await d.locator('[data-film-cut=wide]').tap()
  await d.locator('[data-reel-play=quiet]').tap()
  assert.equal(await d.locator('.reelFrame[data-playing]').count(),0)
  assert.equal(await d.locator('[data-trim=swallow]').count(),1)
  assert.equal(await d.locator('.paperWash').evaluate(el=>getComputedStyle(el).opacity),'1')
  await d.locator('[data-film-step=decline]').tap()
  assert.equal((await read(p)).player.shortFilm.choice,'decline')
  await close()
  await next(5090)
  assert.equal(await p.locator('.pictureWindow[data-show=original-plain]').count(),1)
  await go(shop)
  await d.locator('.shopScreen').tap()
  assert.equal(await d.locator('.paperWash').count(),0)
  assert.equal((await read(p)).player.contacts.doubao,undefined)
  await p.close()
  console.log('bookshop sample, clerk relay, read in person, touch, reduced motion, refusal and original edit')
}
async function handling(browser){
  const {p,d,next,go,close}=await visit(browser,save(947,sample()))
  await go(shop)
  const result=await d.locator('[data-browsing]').evaluate(root=>{
    const animations=root.getAnimations({subtree:true})
    // A shop visitor enters at a resident-specific offset. Sample all
    // seven layers at the same point in their shared nineteen second cycle.
    const phase=animations.find(a=>a.effect.target===root.querySelector('[data-kitchen-joint=folio]')).effect.getTiming().delay
    for(const a of animations)a.pause()
    const card=root.querySelector('[data-sketch-card]')
    const left=root.querySelector('[data-kitchen-joint=left]')
    const right=root.querySelector('[data-kitchen-joint=right]')
    const point=(el,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
    let count=0,worst=0
    function grip(el,x,y){
      const a=point(el),b=point(card,x,y)
      worst=Math.max(worst,Math.hypot(a.x-b.x,a.y-b.y))
      count++
    }
    for(let ms=0;ms<=19000;ms+=100){
      for(const a of animations)a.currentTime=phase+ms
      grip(left,-15,4)
      if(ms<=5600||ms>=12900)grip(right,15,4)
      if(ms===8400)grip(right,1,-7)
    }
    return {count,worst}
  })
  assert.ok(result.worst<.2,JSON.stringify(result))
  await d.locator('[data-film-page=page]').first().click()
  await d.locator('[data-film-step=takeBack]').click()
  await close()
  await go(shop)
  assert.equal(await d.locator('[data-browsing] [data-closed-folio]').count(),1)
  assert.equal(await d.locator('[data-sketch-card]').count(),0)
  await next(953)
  assert.equal((await read(p)).player.shortFilm.seen,undefined)
  await p.close()
  console.log(result.count+' book grip samples, lift and point, closed cover on takeback')
}
async function projection(browser){
  const name='橘猫今天也来看日落呀'
  const {p,d,go,close}=await visit(browser,save(5149,[{...agreement[0],name},...agreement.slice(1)]))
  await go(shop)
  await layout(p)
  await p.evaluate(()=>{
    const start=AudioBufferSourceNode.prototype.start
    window.wave=[]
    AudioBufferSourceNode.prototype.start=function(...args){
      const pcm=this.buffer.getChannelData(0)
      let peak=0
      for(const v of pcm)peak=Math.max(Math.abs(v),peak)
      wave.push({peak,head:pcm[0],tail:pcm[pcm.length-1],length:this.buffer.duration})
      return start.apply(this,args)
    }
  })
  await d.locator('.shopScreen').click()
  await layout(p)
  assert.ok((await d.locator('.reelBy').textContent()).includes(name))
  const frame=()=>d.locator('.reelFrame').evaluate(el=>({
    playing:el.dataset.playing||null,
    opacity:+el.querySelector('.paperWash').style.opacity,
    tail:el.querySelector('[data-windsock-tail]').getAttribute('transform'),
    signature:+el.querySelector('.reelBy').style.opacity,
    audio:wave
  }))
  const start=await frame()
  assert.equal(start.audio.length,0)
  assert.equal(start.playing,'quiet')
  assert.equal(start.opacity,0)
  assert.equal(start.signature,0)
  await p.clock.runFor(960)
  const mid=await frame()
  assert.notEqual(start.tail,mid.tail)
  assert.ok(mid.opacity>0&&mid.opacity<1&&mid.signature===0)
  await p.clock.runFor(2140)
  const end=await frame()
  assert.equal(end.playing,null)
  assert.equal(end.opacity,1)
  assert.equal(end.signature,1)
  await d.locator('[data-reel-play=sound]').click()
  await p.waitForFunction(()=>wave.length===1,null,{polling:50,timeout:2500})
  const {playing,audio:[wave]}=await frame()
  assert.equal(playing,'sound')
  assert.ok(wave.length===3&&wave.peak>.02&&wave.peak<.4&&wave.head===0&&Math.abs(wave.tail)<.00001)
  await close()
  await p.clock.runFor(80)
  assert.equal(await p.locator('[data-playing]').count(),0)
  await p.close()
  console.log('10-character credit, moving pennant, paint and credits dissolve, silent default, three-second opt-in surf')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await handling(browser)
    await projection(browser)
    await direct(browser)
    await relay(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err,errors);process.exitCode=1})
