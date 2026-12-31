// 真实门牌、真实介绍与固定合成世界。每个浏览器页面使用独立存储。
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const E=require('../World/session'),{steps,file}=require('./whisper_samples.cjs').visit('gpt')
const meet=(time,...ids)=>ids.map(id=>({type:'introduce',time,id}))
const go=(time,place)=>({type:'depart',time,site:E.city.venues[place]})
const route=[steps[0],{type:'sisters',time:1},
  go(375,'pier'),...meet(550,'shen','chengxi','wenwen'),
  go(551,'books'),...meet(608,'qwen','claude','qianqian'),
  go(610,'plaza'),...meet(651,'gpt','yuanbao','doubao'),
  go(652,'light'),...meet(697,'grok'),go(698,'cafe'),...meet(725,'gemini','tangli'),
  go(730,'books'),...meet(770,'glm'),go(771,'cafe'),...meet(801,'kimi'),
  go(803,'books'),...meet(870,'wenxin'),go(871,'light'),...meet(1030,'wandeng')]
function sample(place,now=1100,more=[],options={}){
  const commands=[...route,...(place?[go(1040,place)]:[]),...more]
  return file(now,[],{commands,version:more.some(c=>c.type==='finder')?25:23,...options})
}
// 预期的画面细节取自四份原画，不读取内核的判定范围。
const subjects={
  pier:{shen:[414,183],chengxi:[1308,217],wenwen:[335,822],doubao:[1134,753]},
  plaza:{gpt:[341,218],yuanbao:[211,589],grok:[1218,843],wandeng:[1260,208]},
  books:{qwen:[383,777],qianqian:[1200,819],claude:[250,217],glm:[1364,180]},
  cafe:{kimi:[371,794],tangli:[1270,651],gemini:[1267,209],wenxin:[288,326]}
}
module.exports={route,go,sample,subjects,gestures}

// 拖动在目标处松手、双指缩放、触摸取消，都不能误提交一张照片。
async function gestures(page,box,target){
  const stage=box.locator('.vfStage'),reset=box.locator('[data-vf=reset]')
  const r=await stage.boundingBox(),x=r.x+r.width*(target[0]+.5)/1536,y=r.y+r.height*(target[1]+.5)/1024
  const ok=async()=>assert.equal(await box.getAttribute('data-mode'),'seek')
  await page.mouse.move(r.x+r.width/2,r.y+r.height/2)
  await page.mouse.down()
  await page.mouse.move(x,y,{steps:6})
  await page.mouse.up()
  await ok()
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  try{
    await touch('touchStart',{x,y,id:1})
    await touch('touchCancel')
    await ok()
    const pair=d=>[{x:x-d,y,id:1},{x:x+d,y,id:2}]
    await touch('touchStart',...pair(13))
    await touch('touchMove',...pair(21))
    await touch('touchMove',...pair(31))
    await touch('touchEnd')
    await ok()
    assert.ok(parseInt(await reset.innerText())>150)
    const before=await stage.locator('img').boundingBox()
    await touch('touchStart',{x,y,id:3})
    await touch('touchMove',{x:x+26,y:y+15,id:3})
    await touch('touchEnd')
    await ok()
    const after=await stage.locator('img').boundingBox()
    assert.ok(Math.abs(after.x-before.x)>12)
  }finally{await cdp.detach()}
  // 拖动后立即点一次就能回到全图，工具栏不应漏按。
  await reset.tap()
  assert.equal(await reset.innerText(),'100%')
}

const root=path.resolve(__dirname,'..')
const url=pathToFileURL(path.resolve(root,process.env.BAY_WORLD||'build/world','index.html')).href
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const key='aipet.bay.v1'
async function session(browser,place,viewport,scenario){
  const page=await browser.newPage({viewport,isMobile:viewport.width<960,hasTouch:true,reducedMotion:'reduce'})
  const errors=[],raw=sample(place)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  page.setDefaultTimeout(10000)
  try{
    await page.clock.install({time:new Date(JSON.parse(raw).wallTime)})
    await page.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[key,raw])
    await page.goto(url)
    const box=page.locator('#viewfinder'),image=box.locator('.vfStage img')
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
    const tap=q=>page.locator(q).first().tap()
    const control=k=>tap('#viewfinder [data-vf="'+k+'"]')
    const shot=async name=>{
      const fits=await box.evaluate(d=>{
        const r=d.getBoundingClientRect(),a=d.querySelector('.vfStage').getBoundingClientRect()
        const body=d.querySelector('.vfBody')
        return d.open&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&
          d.scrollWidth<=d.clientWidth+1&&body.scrollWidth<=body.clientWidth+1&&Math.abs(a.width-a.height*1.5)<1
      })
      assert.ok(fits,'取景弹窗超出画面 '+name)
      await page.screenshot({path:path.join(dir,'bay-finder-'+name+'.png')})
    }
    const shotAt=async ([x,y])=>{
      const r=await image.boundingBox()
      await page.touchscreen.tap(r.x+r.width*(x+.5)/1536,r.y+r.height*(y+.5)/1024)
    }
    const enter=async()=>{
      if(!await page.locator('#handset').evaluate(d=>d.open))await tap('#phone')
      if(await page.locator('#handset [data-go=moments]').first().isVisible())await tap('#handset [data-go=moments]')
      if(await page.locator('#handset [data-moment-hunt]').first().isVisible())await tap('#handset [data-moment-hunt]')
    }
    const open=async id=>{
      await tap('#handset [data-finder="'+id+'"]')
      await box.waitFor()
      await page.waitForFunction(()=>document.querySelector('#viewfinder .vfStage img')?.naturalWidth===1536)
      assert.equal(await box.locator('.vfName').innerText().then(t=>t.split(' ')[0]),E.load(raw).state.roster[id].name)
    }
    if(place==='pier'){
      // 现场推荐与朋友圈是两个入口，点开又关闭均不落盘。
      const before=await read()
      await tap('#phone')
      await tap('#handset .phDesk [data-finder]')
      await box.waitFor()
      assert.equal(await box.getAttribute('data-mode'),'seek')
      await control('close')
      assert.deepEqual((await read()).commands,before.commands)
    }
    await enter()
    await scenario({page,box,read,shot,shotAt,tap,control,open,enter})
    assert.deepEqual(errors,[])
  }catch(e){
    console.error(place,await page.locator('dialog[open]').allInnerTexts().then(a=>a.map(t=>t.slice(0,230))),errors)
    throw e
  }finally{await page.close()}
}
async function scene(browser,place,viewport){
  await session(browser,place,viewport,async({page,box,open,shot,control,read,shotAt,enter,tap})=>{
    const before=await read()
    for(const [index,[id,target]] of Object.entries(subjects[place]).entries()){
      await open(id)
      assert.equal(await box.getAttribute('data-mode'),'seek')
      await shot(id+'-clue')
      if(index===0){
        await gestures(page,box,target)
        await shotAt([766,505])
        assert.match(await box.locator('#vfNote').innerText(),/没对上/)
        await control('in')
        assert.equal(await box.locator('[data-vf=reset]').innerText(),'150%')
        await control('reset')
        assert.equal((await read()).commands.length,before.commands.length)
        await shotAt(target)
      }else if(index===1){
        for(let i=0;i<3;i++)await control('hint')
        assert.equal(await box.locator('.vfMark').getAttribute('data-kind'),'guide')
        const guide=await box.locator('.vfMark').boundingBox(),region=await box.locator('.vfStage').boundingBox()
        assert.ok(guide.x>=region.x-1&&guide.x+guide.width<=region.x+region.width+1)
        assert.ok(guide.y>=region.y-1&&guide.y+guide.height<=region.y+region.height+1)
        await shot(id+'-zoom')
        await shotAt(target)
      }else if(index===2){
        await page.keyboard.press('ArrowRight')
        await page.keyboard.press('Shift+ArrowUp')
        await page.keyboard.press('=')
        await page.keyboard.press('Home')
        for(let i=0;i<3;i++)await page.keyboard.press('h')
        await page.keyboard.press('Enter')
      }else await shotAt(target)
      await page.locator('#viewfinder[data-mode=kept]').waitFor()
      const saved=await read(),cmd=saved.commands.at(-1)
      assert.equal(saved.version,25)
      assert.equal(saved.commands.length,before.commands.length+index+1)
      assert.equal(cmd.type,'finder')
      assert.equal(cmd.id,id)
      const s=E.load(JSON.stringify(saved)).state
      assert.equal(await box.locator('.vfLine').innerText(),s.player.finder[id].signature)
      assert.ok(await box.locator('[data-vf=go]').isVisible())
      await shot(id+'-signed')
      await control('hint')
      assert.equal(await box.locator('[data-vf=hint]').innerText(),'看全图')
      await control('hint')
      assert.equal(await box.locator('[data-vf=hint]').innerText(),'看细节')
      if(index===0)await page.keyboard.press('Escape')
      else await control('close')
      await box.waitFor({state:'detached'})
    }
    const saved=await read()
    await page.reload()
    if(place==='books'){
      await tap('#phone')
      await tap('#handset [data-go=album]')
      const album=page.locator('#dialog [data-moment-hunt]')
      assert.match(await album.innerText(),/4\s*\/\s*16/)
      await album.tap()
    }else await enter()
    await open(Object.keys(subjects[place])[0])
    assert.equal(await box.getAttribute('data-mode'),'kept')
    await shotAt(Object.values(subjects[place])[0])
    assert.deepEqual((await read()).commands,saved.commands)
    if(place==='plaza'){
      await control('go')
      await page.locator('#handset [data-mm-image="find.gpt"][aria-pressed=true]').waitFor()
      assert.deepEqual((await read()).commands,saved.commands)
      await page.locator('#mmDraft').fill('我先到钟楼啦。')
      await page.locator('#mmForm [type=submit]').tap()
      await page.locator('[data-post-key="player.p0"]').waitFor()
      const post=await read()
      assert.equal(post.version,26)
      assert.equal(post.commands.at(-1).media,'find.gpt')
      assert.equal(post.commands.length,saved.commands.length+1)
      const s=E.load(JSON.stringify(post)).state
      assert.equal(E.moments.view(s,'player.p0').comments[0].id,'gpt')
      await page.locator('#phNote').waitFor({state:'hidden'})
      await page.screenshot({path:path.join(dir,'bay-finder-post.png')})
    }
    console.log('finder',place,viewport.width,'4 scenes, signed, reloaded')
  })
}
async function journey(browser){
  await session(browser,null,{width:360,height:740},async({page,box,open,shot,control,read,shotAt,tap,enter})=>{
    const before=await read()
    await open('gpt')
    assert.equal(await box.getAttribute('data-mode'),'preview')
    assert.equal(await box.locator('[data-vf=hint]').isVisible(),false)
    await shot('away')
    await shotAt(subjects.plaza.gpt)
    assert.deepEqual((await read()).commands,before.commands)
    await control('go')
    await tap('#dialog [data-depart="'+E.city.venues.plaza+'"]')
    const atDoor=await read(),trip=E.load(JSON.stringify(atDoor)).state.player.trip
    assert.equal(trip.to,E.city.venues.plaza)
    await enter()
    await open('gpt')
    assert.match(await box.locator('#vfNote').innerText(),/预计/)
    await shotAt(subjects.plaza.gpt)
    assert.deepEqual((await read()).commands,atDoor.commands)
    await page.clock.fastForward((trip.until-atDoor.now)*60000)
    await page.locator('#viewfinder[data-mode=seek]').waitFor()
    await shot('arrived')
    await shotAt(subjects.plaza.gpt)
    await page.locator('#viewfinder[data-mode=kept]').waitFor()
    const after=await read()
    assert.deepEqual(after.commands.slice(before.commands.length).map(c=>c.type),['depart','finder'])
    assert.equal(after.commands.at(-1).time,trip.until)
    console.log('finder: off-site, walked to plaza, shutter enabled on arrival')
  })
}
async function main(){
  const {chromium}=require('playwright')
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined})
  fs.mkdirSync(dir,{recursive:true})
  try{
    await journey(browser)
    for(const [place,width,height] of [['pier',320,568],['plaza',390,844],['books',667,375],['cafe',1180,810]])
      await scene(browser,place,{width,height})
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
