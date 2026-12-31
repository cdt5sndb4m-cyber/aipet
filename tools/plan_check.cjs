'use strict'
// 使用全新的离线上下文。只读写游戏自己的临时浏览器档，不注入预约、库存或结果。
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {E,raw,bread,supper,letters}=require('./plan_samples.cjs')
const openSaved=require('./open_saved.cjs'),key='aipet.bay.v1'
const root=path.resolve(__dirname,'..')
const url=pathToFileURL(path.join(root,'build/world/index.html')).href
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
async function run(browser,test,input,series='plans'){
  const context=await browser.newContext({hasTouch:true,isMobile:true,offline:true,serviceWorkers:'block',
    viewport:{width:390,height:844},reducedMotion:'reduce'})
  const errors=[]
  context.on('weberror',e=>errors.push(e.error().message))
  context.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  context.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('外部请求')})
  context.setDefaultTimeout(7500)
  let page=await context.newPage()
  const el=q=>page.locator(q).first(),tap=q=>el(q).tap(),text=q=>el(q).innerText()
  const go=name=>tap('#handset [data-go="'+name+'"]')
  const act=(op,value)=>tap('[data-plan-action="'+op+'"]'+(value==null?'':'[data-plan-value="'+value+'"]'))
  const read=async()=>E.load(await page.evaluate(k=>localStorage.getItem(k),key)).state
  const jump=async t=>{
    const delta=t-(await read()).now
    if(delta>0)await page.clock.fastForward(delta*60000)
    assert.equal((await read()).now,t)
  }
  const restart=async minutes=>{
    const old=await read()
    await page.close()
    page=await context.newPage()
    await page.clock.fastForward(minutes*60000)
    await page.goto(url)
    const s=await read()
    assert.equal(s.now,old.now+minutes)
    assert.deepEqual(s.commands,old.commands)
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('fixture-loaded')),null)
  }
  const card=async id=>{
    await tap('#phone')
    await go('plan')
    await tap('.plRow[data-id="'+id+'"]')
    assert.equal(await el('.plCard').getAttribute('data-who'),id)
  }
  const dims=async(width,height)=>{
    await page.setViewportSize({width,height})
    await page.clock.runFor(50)
  }
  async function shot(name){
    const overflow=await el('#handset').evaluate(box=>{
      const r=box.getBoundingClientRect()
      const over=[...box.querySelectorAll('.plCard,.plHeading,.plLetter,.plPaper,.plHistory,.plCard button,#phList,.phBubble,.rsCard,.rsCard button,.rsCard section,.rsHead,.mmPost')]
        .filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.className)
      if(r.x< -1||r.y< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)over.push('超出视口')
      return over
    })
    assert.deepEqual(overflow,[],name)
    await el('#handset').screenshot({path:path.join(dir,'bay-'+series+'-'+name+'.png')})
  }
  async function travel(){
    const a=el('[data-plan-action=depart]')
    if(await a.count())await a.tap()
  }
  try{
    const start=JSON.parse(input)
    await page.clock.install({time:new Date(start.wallTime-8000)})
    await page.clock.pauseAt(new Date(start.wallTime+2000))
    await openSaved(page,url,key,input)
    assert.equal((await read()).now,start.now)
    await test({el,tap,text,go,act,read,card,jump,restart,dims,shot,travel})
    assert.deepEqual(errors,[])
    console.log(test.name+' OK · 0 network requests, 0 page errors')
  }catch(error){
    console.error(test.name,errors,await page.locator('dialog[open]').allInnerTexts().then(rows=>rows.map(t=>t.slice(-400))))
    throw error
  }finally{await context.close()}
}
async function breadDay({el,tap,text,go,act,read,card,jump,restart,shot,travel}){
  await tap('#phone')
  assert.equal(await el('.plLetter').count(),0)
  await jump(535)
  assert.match(await text('.plLetter'),/棠梨.*18:30/)
  await shot('letter')
  await tap('.plLetter')
  assert.equal((await read()).actors.tangli.date,null)
  assert.match(await text('.plOption'),/答应.*码头/)
  await shot('first')
  await go('thread')
  for(let i=0;i<2;i++){
    if(i)await jump(536)
    await el('#phDraft').fill('我喜欢软心')
    await tap('#phCompose button')
  }
  await el('#phDraft').fill('没写完的信')
  await go('planCard')
  assert.match(await text('.plOption'),/答应.*大学图书馆/)
  assert.match(await text('.plPaper'),/脆边.*出炉[\s\S]*喜欢软心/)
  await shot('soft')
  await act('accept','books')
  assert.equal((await read()).actors.tangli.date.at,1110)
  await travel()
  assert.equal((await read()).player.trip.to,'tushu1')
  await jump(1109)
  assert.equal(await el('[data-plan-action=attend]').count(),0)
  await jump(1110)
  await act('attend')
  assert.equal((await read()).player.busy.kind,'attend')
  await shot('together')
  await act('mark',1)
  assert.equal((await read()).actors.tangli.planMemory.pick,1)
  assert.equal(await el('.plChoice').count(),0)
  await go('back')
  assert.equal(await el('#phDraft').inputValue(),'没写完的信')
  await restart(2*E.DAY)
  await card('tangli')
  assert.match(await text('.plHistory'),/大学图书馆/)
  assert.match(await text('.plPaper'),/画的云/)
  await shot('book')
  await act('ask')
  assert.match(await text('#phLog'),/大学图书馆.*画的云/)
  await shot('chat')
}
async function changeTime({el,tap,go,text,act,read,jump,shot}){
  await tap('#phone');await go('plan')
  await shot('calendar')
  await tap('.plRow[data-id=kimi]')
  assert.equal(await el('[data-plan-value=pier]').count(),0)
  assert.match(await text('.plPaper'),/配方.*添了画[\s\S]*有雨/)
  await shot('rain')
  await act('later')
  assert.ok((await read()).actors.kimi.intention.at>1290)
  await act('passAsk');await act('undo')
  assert.equal((await read()).actors.kimi.intention.phase,'offered')
  await act('passAsk');await act('pass')
  assert.equal((await read()).actors.kimi.intention.phase,'declined')
  await go('back');await tap('.plRow[data-id=tangli]')
  await act('later')
  assert.equal((await read()).actors.tangli.intention.phase,'thinking')
  await jump(910)
  assert.equal((await read()).actors.tangli.intention.phase,'offered')
  await act('accept')
  await act('cancelAsk');await act('cancel')
  assert.equal((await read()).actors.tangli.date,null)
  assert.equal((await read()).actors.tangli.intention.phase,'cancel')
}
async function moonDay({el,tap,go,text,act,read,jump,shot,travel,card,restart}){
  await tap('#phone');await go('talk')
  await tap('.phRow[data-id=tangli]')
  for(const t of [798,799]){
    await jump(t)
    await el('#phDraft').fill('我喜欢软心')
    await tap('#phCompose button')
  }
  await go('home');await go('plan')
  await tap('.plRow[data-id=kimi]')
  assert.equal((await read()).actors.tangli.cafeTaste.choice,'crumb')
  assert.equal((await read()).actors.kimi.cafeTaste,undefined)
  assert.doesNotMatch(await text('.plPaper'),/喜欢软心|面包心/)
  assert.match(await text('.plPaper'),/配方[\s\S]*找找月亮/)
  await act('accept','pier');await travel()
  await jump(1290);await act('attend')
  await shot('moon')
  await act('mark',1)
  await restart(3*E.DAY)
  await card('kimi')
  assert.match(await text('.plPaper'),/星星.*月亮/)
  assert.match(await text('.plHistory'),/码头/)
  await shot('moon-kept')
  await act('ask')
  assert.match((await read()).actors.kimi.messages.at(-1).text,/码头.*你点的那串星星/)
}
async function mailDays({el,go,text,act,read,card,jump,restart,dims,shot,travel}){
  await card('wenxin')
  assert.match(await text('.plCard'),/两声钟之间/)
  await dims(320,568)
  await shot('ink')
  await act('accept','books')
  await jump(1290)
  await act('attend');await act('mark',1)
  await jump(1305)
  assert.match(await text('.plPaper'),/淡墨/)
  await shot('ink-kept')
  await go('close')
  await restart(592)
  await card('yuanbao')
  assert.match(await text('.plPaper'),/盖了邮戳/)
  await dims(667,375)
  await shot('post-wide')
  await dims(390,844)
  await shot('post')
  await act('accept','pier')
  await travel()
  await jump(2550)
  await act('attend');await act('mark',0)
  await jump(2566)
  assert.equal((await read()).actors.yuanbao.planMemory.pick,0)
  assert.equal((await read()).actors.wenxin.planMemory.pick,1)
  assert.match(await text('.plPaper'),/浪花/)
  assert.equal(await el('[data-plan-action=mark]').count(),0)
  await shot('post-kept')
}
async function secondDate({text,act,read,card,jump,shot,travel}){
  await card('tangli')
  assert.match(await text('.plPaper'),/上次那个「咔嚓」/)
  assert.match(await text('.plOption'),/新港便利店[\s\S]*两份 8 枚/)
  await shot('return')
  await act('accept','store')
  await travel()
  await jump(2730)
  const before=await read()
  await act('attend')
  const s=await read(),memory=s.actors.tangli.planMemory
  assert.equal(memory.result,'gave')
  assert.equal(memory.paid,5)
  assert.equal(s.player.cash,before.player.cash)
  await act('mark',1)
  await jump(2745)
  assert.match(await text('.plHistory'),/只买到给你的那一份/)
  assert.match(await text('.plHistory'),/实际付了 5 枚/)
  await shot('last-one')
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    const flows=[[breadDay,raw(534,bread.start,2)],[moonDay,raw(798,undefined,2)],[changeTime,raw()],
      [mailDays,raw(862,letters)],[secondDate,E.save(supper(),true)]]
    if(process.argv[2]&&!flows.some(([f])=>f.name===process.argv[2]))throw Error('未知用例')
    for(const [f,save] of flows)if(!process.argv[2]||f.name===process.argv[2])await run(browser,f,save)
  }finally{await browser.close()}
}
module.exports={run,dir}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
