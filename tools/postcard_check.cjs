// Run after pack_world.py with Playwright, Chromium and sharp.
// The isolated page reads a fixture through the normal save/load path.
// Only its browser clock is fixed. The game and its save format stay unchanged.
'use strict'
const {chromium}=require('playwright')
const sharp=require('sharp')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {mailbox}=require('./cast_samples.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href

async function check(page){
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const cast=mailbox()
  const panel=page.locator('#dialog'),at=q=>panel.locator(q)
  const room=at('.room')
  async function tower(){
    await page.locator('button[data-site=zhonglou1]').filter({hasText:'我'}).first().click()
    await at('[data-fixture=post]').waitFor({state:'attached'})
  }
  async function start(file,ms=0){
    await page.clock.setFixedTime(new Date(JSON.parse(file).wallTime+ms))
    await page.goto(url)
    await page.evaluate(file=>localStorage.setItem('aipet.bay.v1',file),file)
    await page.reload()
    await tower()
  }
  await start(cast.stamping,1500)
  const stamp=at('[data-stationery=stamp]')
  assert.equal(await stamp.evaluate(q=>q.style.getPropertyValue('--beat')),'-1500ms')
  async function sample(t){
    return room.evaluate((el,ms)=>{
      for(const a of el.getAnimations({subtree:true})){a.pause();a.currentTime=ms-1500}
      const part=cls=>el.querySelector('.'+cls)
      const paper=part('desk-imprint').querySelector('[data-imprint]').getScreenCTM()
      const rubber=new DOMPoint(-6.51,16.235).matrixTransform(part('bay-postmark').getScreenCTM())
      const shown=['desk-imprint','mail-work','mail-entry','mail-rest'].map(k=>+getComputedStyle(part(k)).opacity)
      return {shown,x:paper.e,y:paper.f,dx:rubber.x-paper.e,dy:rubber.y-paper.f}
    },t)
  }
  const lifted=await sample(3280)
  assert.deepEqual(lifted.shown,[0,1,0,0])
  assert.ok(lifted.dy<-5)
  const touch=await sample(3480)
  assert.deepEqual(touch.shown,[1,1,0,0])
  assert.ok(Math.hypot(touch.dx,touch.dy)<.15)
  const clear=await sample(4900)
  assert.ok(clear.dy<-8)
  // Test real pixels, including the room's foreground. A seal behind
  // an opaque counter could otherwise pass every transform check.
  const clip={x:Math.floor(clear.x)-10,y:Math.floor(clear.y)-10,width:21,height:21}
  const take=async()=>sharp(await page.screenshot({clip})).removeAlpha().raw().toBuffer()
  const printed=await take()
  const style=await page.addStyleTag({content:'#dialog .desk-imprint{visibility:hidden!important}'})
  const blank=await take()
  await style.evaluate(el=>el.remove())
  let visible=0
  for(let i=0;i<printed.length;i+=3){
    const diff=Math.abs(printed[i]-blank[i])+Math.abs(printed[i+1]-blank[i+1])+Math.abs(printed[i+2]-blank[i+2])
    if(diff>60&&printed[i]>printed[i+1]+35)visible++
  }
  assert.ok(visible>=20,'seal covered by desk: '+visible)
  assert.ok((await sample(6810)).x<clear.x-25)
  assert.deepEqual((await sample(8800)).shown,[1,0,1,1])
  assert.deepEqual((await sample(56000)).shown,[1,0,1,1])

  await page.emulateMedia({reducedMotion:'reduce'})
  await start(cast.stamping,21000)
  assert.equal(await stamp.locator('.mail-entry').evaluate(el=>getComputedStyle(el).opacity),'1')
  assert.equal(await stamp.evaluate(el=>el.getAnimations({subtree:true}).length),0)

  await start(cast.before)
  assert.equal(await at('[data-letter-slot]').count(),4)
  assert.equal(await at('[data-read-card]').count(),0)
  await at('.mailDrawer').click()
  assert.equal(await at('[data-read-card]').count(),4)
  await at('[data-read-card=shen]').click()
  await page.keyboard.press('Enter')
  assert.equal(await at('.turnCard').getAttribute('aria-pressed'),'true')
  assert.equal(await at('.wordSide').getAttribute('aria-hidden'),'false')
  for(const width of [320,390,520,768,1100]){
    await page.setViewportSize({width,height:740})
    const clipped=await panel.evaluate(el=>{
      const face=el.querySelector('.wordSide')
      const back=face.getBoundingClientRect()
      return el.scrollWidth>el.clientWidth+2||[...face.children].some(c=>{
        const b=c.getBoundingClientRect()
        return b.bottom>back.bottom+1||b.left<back.left-1||b.right>back.right+1
      })
    })
    assert.ok(!clipped,'clipped card at '+width)
  }
  await at('[data-turn-card]').last().click()
  assert.equal(await at('.turnCard').getAttribute('aria-pressed'),'false')
  await at('[data-read-card]').last().click()
  assert.equal(await at('.postReader').getAttribute('data-received'),'gpt')
  await at('[data-mail-list]').click()
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.readCard),'gpt')
  await page.reload()
  await tower()
  assert.equal(await at('[data-letter-slot],[data-collect-mail]').count(),0)
  const n=await page.evaluate(()=>JSON.parse(localStorage.getItem('aipet.bay.v1')).commands.filter(c=>c.type==='collectMail').length)
  assert.equal(n,1)
  assert.deepEqual(errors,[])
  console.log('钟楼印章落点、'+visible+' 个可见印色像素、收手、取信、翻面、窄屏、减少动态效果和重读存档均通过。')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage({viewport:{width:1120,height:890},reducedMotion:'no-preference'})
    page.setDefaultTimeout(15000)
    await check(page)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
