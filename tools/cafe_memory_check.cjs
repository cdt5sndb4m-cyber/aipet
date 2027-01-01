'use strict'
// 仅 file:// + 无持久配置的全新浏览器上下文。用实际手机、点心台和真实读写入口。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {E,raw,bread}=require('./cafe_memory_samples.cjs'),openSaved=require('./open_saved.cjs')
const root=path.resolve(__dirname,'..')
const url=pathToFileURL(path.join(root,'build/world/index.html')).href,key='aipet.bay.v1'
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
async function scenario(browser,save,run){
  const context=await browser.newContext({hasTouch:true,isMobile:true,offline:true,serviceWorkers:'block',
    viewport:{width:390,height:844},reducedMotion:'reduce'})
  const errors=[]
  context.on('weberror',e=>errors.push(e.error().message))
  context.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  context.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('离线页请求外部资源')})
  context.setDefaultTimeout(9500)
  let page=await context.newPage()
  const el=q=>page.locator(q).first(),tap=q=>el(q).tap()
  const read=async()=>E.load(await page.evaluate(k=>localStorage.getItem(k),key)).state
  const go=name=>tap('#handset [data-go="'+name+'"]')
  const open=async id=>{
    await tap('#phone')
    await go('talk')
    await tap('.phRow[data-id="'+id+'"]')
  }
  const next=async delta=>{const s=await read();await page.clock.fastForward(delta*60000);assert.equal((await read()).now,s.now+delta)}
  const reopen=async delta=>{
    const before=await read()
    await page.close()
    page=await context.newPage()
    await page.clock.fastForward(delta*60000)
    await page.goto(url)
    assert.equal((await read()).now,before.now+delta)
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('fixture-loaded')),null)
    assert.deepEqual((await read()).commands,before.commands)
  }
  async function shot(label,sel='#handset'){
    const box=el(sel)
    const clipped=await box.evaluate(node=>{
      const bounds=node.getBoundingClientRect()
      const bad=[...node.querySelectorAll('.cmPage,.cmRecall,.cmSlip,.cmEdit,.mmPost,.cmSend button,.phBubble,#phList,.breadAsk')]
        .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className)
      if(bounds.x< -1||bounds.y< -1||bounds.right>innerWidth+1||bounds.bottom>innerHeight+1)bad.push('超出视口')
      return bad
    })
    assert.deepEqual(clipped,[],label+' '+clipped.join(','))
    await box.screenshot({path:path.join(dir,'bay-memory-'+label+'.png')})
  }
  try{
    const at=JSON.parse(save).wallTime
    await page.clock.install({time:new Date(at-8000)})
    await page.clock.pauseAt(new Date(at+2000))
    await openSaved(page,url,key,save)
    assert.equal((await read()).now,JSON.parse(save).now)
    await run({page,el,tap,go,open,shot,read,next,reopen})
    assert.deepEqual(errors,[])
    console.log(run.name+' OK · 0 network requests, 0 page errors')
  }catch(e){
    console.error(run.name,errors,(await page.locator('dialog[open]').allInnerTexts()).map(x=>x.slice(-280)))
    throw e
  }finally{await context.close()}
}
async function comments({page,el,tap,go,open,shot,read,next}){
  const row='[data-post-key="tangli.b535"]'
  await tap('#phone');await go('moments')
  assert.match(await el(row).innerText(),/配方/)
  await tap(row+' [data-reply=kimi]')
  await el('#mmDraft').fill('这颗小星星，你照着什么画的？')
  await tap('#mmForm [type=submit]')
  assert.match(await el(row).innerText(),/照着配方/)
  await shot('comments')
  await tap(row+' [data-go=cafe]')
  assert.equal(await el('.cmPage').getAttribute('data-owner'),'tangli')
  assert.doesNotMatch(await el('.cmPage').innerText(),/你照着什么画的/)
  await go('back')
  await tap('[data-post-key="kimi.b799"] [data-go=cafe]')
  assert.match(await el('.cmPage').innerText(),/你照着什么画的/)
  await shot('kimi')
  await tap('[data-cafe-ask=comment]')
  assert.match(await el('#phLog').innerText(),/你照着什么画的[\s\S]*照着配方/)
  const answer=(await read()).actors.kimi.messages.at(-1)
  assert.match(answer.text,/你照着什么画的.*照着配方/)
  await shot('chat')
  await go('close');await tap('#phone');await go('moments')
  await tap('[data-post-key="kimi.d0"] [data-reply=""]')
  await el('#mmDraft').fill('月亮旁边的糖屑')
  await tap('#mmForm [type=submit]')
  await tap('[data-post-key="kimi.b799"] [data-go=cafe]')
  assert.match(await el('.cmPage').innerText(),/月亮旁边的糖屑/)
  await tap('[data-cafe-ask=breadComment]')
  assert.match((await read()).actors.kimi.messages.at(-1).text,/这颗小星星/)
  await page.reload()
  await next(9*1440)
  await open('kimi')
  await el('#phDraft').fill('我在那条面包动态下留了什么？')
  await tap('#phCompose button')
  assert.match((await read()).actors.kimi.messages.at(-1).text,/这颗小星星/)
  await go('close');await tap('#phone');await go('moments')
  assert.equal(await page.locator(row).count(),0)
  await tap('[data-tab-feed=interactions]')
  await tap(row+' [data-mm-remove="0"]')
  await tap(row+' [data-mm-yes="0"]')
  await page.reload()
  assert.doesNotMatch(JSON.stringify(await read()),/这颗小星星，你照着什么画的/)
  assert.match(JSON.stringify(await read()),/月亮旁边的糖屑/)
}
async function learn({page,el,tap,go,open,shot,read,next}){
  await open('tangli')
  await el('#phDraft').fill('一半的草稿')
  await go('cafe')
  await tap('[data-cafe-ask=crust]')
  assert.equal(await el('#phDraft').inputValue(),'一半的草稿')
  assert.equal((await read()).actors.tangli.cafeTaste.count,1)
  await el('#phDraft').fill('')
  await next(1)
  await el('#phDraft').fill('我更喜欢脆边！')
  await tap('#phCompose button')
  await go('cafe')
  assert.match(await el('.cmSlip').innerText(),/听你说过两次.*脆边/)
  await shot('taste')
  await tap('[data-cafe-ask=suggest]')
  assert.match((await read()).actors.tangli.messages.at(-1).text,/先掰脆边/)
  await page.reload()
  await tap('button[data-site="'+E.bread.shop+'"]')
  await tap('#dialog .breadLink')
  assert.match(await el('#dialog .breadAsk').innerText(),/先掰脆边吧/)
  assert.equal((await read()).player.breadCard,undefined)
  await shot('counter','#dialog')
  await page.keyboard.press('Escape')
  await open('tangli')
  await tap('.phWho');await go('cafe')
  await tap('[data-cafe-action=edit]')
  for(const [width,height] of [[320,568],[667,375],[390,844]]){
    await page.setViewportSize({width,height})
    await page.clock.runFor(60)
    await el('.cmEdit').scrollIntoViewIfNeeded()
    await shot('edit-'+width)
  }
  await tap('[data-cafe-action=crumb]')
  assert.match(await el('.cmSlip').innerText(),/更正.*软心/)
  await tap('[data-cafe-action=forget]');await tap('[data-cafe-action=cancel]')
  assert.equal((await read()).actors.tangli.cafeTaste.choice,'crumb')
  await tap('[data-cafe-action=forget]');await tap('[data-cafe-action=clear]')
  assert.doesNotMatch(await el('.cmSlip strong').innerText(),/软心|脆边/)
  await page.reload()
  const saved=await read()
  assert.equal(saved.actors.tangli.cafeTaste,undefined)
  assert.doesNotMatch(E.save(saved,true),/我更喜欢脆边|我喜欢脆边|crumb|crust/)
}
async function dayAtCafe({page,el,tap,go,open,shot,read,next,reopen}){
  // 从刚进门开始。让建议和实际选择相反，确保公开内容只以最终实物为准。
  const counter=async()=>{
    await tap('button[data-site="'+E.bread.shop+'"]')
    await tap('#dialog .breadLink')
  }
  await counter()
  await tap('#dialog [data-meet=tangli]')
  await open('tangli')
  for(const i of [0,1]){
    if(i)await next(1)
    await go('cafe')
    await tap('[data-cafe-ask=crust]')
  }
  await go('close')
  await counter()
  assert.match(await el('.breadAsk').innerText(),/先掰脆边吧/)
  await tap('[data-bakery=choose][data-taste=crumb]')
  assert.equal((await read()).player.breadCard.taste,'crumb')
  await next(34)
  assert.equal(E.moments.view(await read(),'tangli.b535'),undefined)
  await next(1)
  await page.keyboard.press('Escape')
  await tap('#phone');await go('moments')
  const row='[data-post-key="tangli.b535"]',art='[data-post-key="kimi.b799"]'
  assert.match(await el(row).innerText(),/编松/)
  assert.doesNotMatch(await el(row).innerText(),/脆边|远舟/)
  assert.equal(await page.locator(art).count(),0)
  await go('close')
  await next(260)
  await counter()
  await tap('.cafeHands [data-lens=kimi]')
  await tap('#dialog [data-meet=kimi]')
  await next(3)
  await tap('#phone');await go('moments')
  assert.equal(await page.locator(art).count(),0)
  await next(1)
  assert.match(await el(art).innerText(),/配方.*软心/)
  assert.equal(await page.locator(row+' .mmLine').count(),1)
  await shot('day')
  await tap(art+' [data-reply=""]')
  await tap('[data-mm-pick="1"]')
  await tap('#mmForm [type=submit]')
  await tap(art+' [data-go=cafe]')
  await tap('[data-cafe-ask=comment]')
  assert.match((await read()).actors.kimi.messages.at(-1).text,/星星点在哪儿了.*软心/)
  await reopen(2*1440)
  await open('kimi')
  await go('cafe')
  assert.match(await el('.cmPage').innerText(),/配方.*软心/)
  assert.match(await el('.cmPage').innerText(),/星星点在哪儿了/)
  assert.match(await el('.cmSlip strong').innerText(),/还没说过/)
  const s=await read()
  assert.equal(s.actors.tangli.cafeTaste.choice,'crust')
  assert.equal(s.actors.kimi.cafeTaste,undefined)
  assert.equal(s.player.cash,60)
  // 新的收工和练习会把早期剧情推到下一页。从手机翻到底，确认两篇原文都在且各出现一次。
  const total=E.moments.list(s).total
  assert.deepEqual(E.moments.list(s,'all',0,total).rows.filter(v=>v.key.includes('.b')).map(v=>v.key),
    ['kimi.b799','tangli.b535'])
  await go('home');await go('moments')
  const feed=el('#phList')
  for(let i=0;i<total&&await feed.locator('[data-mm-more]').count();i++)await tap('[data-mm-more]')
  assert.equal(await feed.locator('.mmPost').count(),total)
  assert.equal(await feed.locator(row).count(),1)
  assert.equal(await feed.locator(art).count(),1)
  assert.match(await el(row).innerText(),/编松/)
  assert.match(await el(art).innerText(),/配方.*软心/)
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    for(const [run,save] of [[dayAtCafe,raw(499,bread.arrive)],[comments,raw()],[learn,raw(499,[...bread.arrive,bread.intro()])]])
      if(!process.argv[2]||process.argv[2]===run.name)await scenario(browser,save,run)
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
