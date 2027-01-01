// Offline handset smoke test. All pages have disposable storage, real
// introductions replayed from synthetic commands and a fixed browser clock.
'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {visit}=require('./whisper_samples.cjs')
const E=require('../World/session')
const root=path.resolve(__dirname,'..')
const world=process.env.BAY_WORLD||'build/world'
const url=pathToFileURL(path.resolve(root,world,'index.html')).href
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=process.env.BAY_CHECKS||path.join(root,'build/checks',version)
const key='aipet.bay.v1',v=visit('gpt'),errors=[]
const friends=[{type:'introduce',id:'yuanbao',time:v.at},
  {type:'depart',id:'player',site:E.city.venues.pier,time:v.at+1},
  {type:'introduce',id:'shen',time:560}]
const wall=minute=>new Date(JSON.parse(v.file(minute)).wallTime)
async function run(browser,width,name,file,scenario){
  const viewport={width,height:width===320?568:844}
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,offline:true,serviceWorkers:'block',
    reducedMotion:width===320?'reduce':'no-preference'})
  const error=m=>errors.push(name+' '+m.slice(0,180))
  page.on('request',r=>{if(/^https?:/.test(r.url()))error('外部请求')})
  page.on('pageerror',e=>error(e.message))
  page.on('console',m=>{if(m.type()==='error')error(m.text())})
  page.setDefaultTimeout(10000)
  const locator=q=>page.locator(q),tap=q=>locator(q).first().tap()
  const go=(screen,id)=>tap('#handset [data-go="'+screen+'"]'+(id?'[data-id="'+id+'"]':''))
  const stored=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const advance=async minute=>{
    // Move both browser clocks together. The game rejects a changed wall
    // clock when performance.now() has not advanced by the same interval.
    await page.clock.fastForward(wall(minute).getTime()-await page.evaluate(()=>Date.now()))
    await page.waitForFunction(([k,n])=>JSON.parse(localStorage.getItem(k)).now===n,[key,minute])
  }
  const badge=n=>page.waitForFunction(n=>{
    const el=document.querySelector('#phone b')
    return el.hidden===(n===0)&&el.textContent===(n?String(n):'')
  },n)
  const snap=stage=>page.screenshot({path:path.join(dir,'bay-phone-qa-'+width+'-'+stage+'.png')})
  const screen=async (expected,photo)=>{
    const result=await locator('#handset').evaluate(el=>{
      const r=el.getBoundingClientRect(),form=document.getElementById('phCompose')
      const log=document.getElementById('phLog')
      return {screen:el.open&&el.dataset.screen,
        inBounds:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.scrollWidth<=el.clientWidth+1,
        composer:!form||form.getBoundingClientRect().bottom<=innerHeight+1&&log.clientHeight>40}
    })
    assert.deepEqual(result,{screen:expected,inBounds:true,composer:true},name)
    if(photo)await snap(photo)
  }
  try{
    await page.clock.install({time:wall(JSON.parse(file).now)})
    await page.addInitScript(([k,f])=>{if(!localStorage.getItem(k))localStorage.setItem(k,f)},[key,file])
    await page.goto(url)
    await tap('#phone')
    await screen('home')
    await scenario({page,viewport,locator,tap,go,screen,advance,badge,stored})
    console.log('phone '+width+' '+name+' OK')
  }catch(e){
    await snap(name+'-error').catch(()=>{})
    console.error(name,e,await page.evaluate(()=>{
      const get=id=>document.getElementById(id)
      return {screen:get('handset').open&&get('handset').dataset.screen,launcher:get('phone').title,
        viewport:[innerWidth,innerHeight,scrollY],messages:get('messages')?.getBoundingClientRect().bottom,
        journal:get('journal').getBoundingClientRect().bottom}
    }).catch(()=>null))
    errors.push(name+' failed')
  }finally{await page.close()}
}

async function contacts({page,locator,tap,go,screen,advance,badge,stored}){
  await badge(3)
  await screen('home','desk')
  await go('people')
  await screen('people','people')
  assert.equal(await locator('.phRow').count(),3)
  for(const [name,id] of [['小G','gpt'],['小谷','gpt'],['未认识',''],['ＤＳ','shen'],['DS','shen']]){
    await locator('#phSearch').fill(name)
    assert.deepEqual(await locator('.phRow').evaluateAll(els=>els.map(el=>el.dataset.id)),id?[id]:[])
  }
  await go('profile','shen')
  assert.equal(await page.innerText('.phProfile h2'),'小鲸')
  assert.equal(await locator('#handset [data-go=work]').count(),0)
  await go('back')
  assert.equal(await page.inputValue('#phSearch'),'DS')
  await locator('#phSearch').fill('小g')
  await go('profile','gpt')
  await screen('profile','profile')
  assert.equal(await page.innerText('.phProfile h2'),'小谷')
  await badge(3)
  await go('home')
  await go('talk')
  await screen('talk','inbox')
  await go('thread','gpt')
  await screen('thread')
  await badge(2)
  const draft='给小谷的话还没写完'
  await locator('#phDraft').fill(draft)
  await locator('#phDraft').evaluate(el=>{el.setSelectionRange(2,4);window.writing=el})
  await advance(561)
  const line=await locator('#phQuick [data-line]').first().getAttribute('data-line')
  await tap('#phQuick [data-line]')
  const first=JSON.parse(await stored()).commands.at(-1)
  assert.equal(first.type,'chat')
  assert.equal(first.id,'gpt')
  assert.equal(first.text,line)
  assert.deepEqual(await locator('#phDraft').evaluate(el=>[el===window.writing,el.value,el.selectionStart,el.selectionEnd]),[true,draft,2,4])
  await badge(2)
  await screen('thread','quick')
  await go('back')
  assert.ok((await page.innerText('.phRow[data-id=gpt]')).includes('[草稿] '+draft))
  await go('thread','shen')
  await badge(1)
  assert.equal(await page.inputValue('#phDraft'),'')
  await locator('#phDraft').fill('你的尾巴是什么颜色？')
  await locator('#phDraft').press('Enter')
  assert.equal(JSON.parse(await stored()).commands.at(-1).id,'shen')
  await badge(1)
  await go('back')
  await go('thread','gpt')
  assert.equal(await page.inputValue('#phDraft'),draft)
  await go('close')
  // Reading and writing from the journal must use the same peer and marks.
  await tap('#people [data-person=yuanbao]')
  await tap('#tabs [data-tab=chat]')
  await locator('#messages').scrollIntoViewIfNeeded()
  await badge(0)
  await locator('#draft').fill('这个邮戳好看吗？')
  await tap('#phone')
  await go('talk')
  await go('thread','yuanbao')
  assert.equal(await page.inputValue('#phDraft'),'这个邮戳好看吗？')
  const text='我喜欢小船邮戳 <海湾>'
  await locator('#phDraft').fill(text)
  assert.equal(await page.inputValue('#draft'),text)
  await tap('#phCompose button')
  assert.equal(await page.inputValue('#draft'),'')
  assert.equal(await page.inputValue('#phDraft'),'')
  assert.ok((await page.innerText('#phLog')).includes(text))
  const s=E.load(await stored()).state,last=s.actors.yuanbao.messages.at(-1)
  assert.equal(last.role,'assistant')
  for(const q of ['#phLog','#messages'])assert.ok((await page.textContent(q)).includes(last.text))
  await badge(0)
  await go('back')
  await go('thread','gpt')
  await go('work','gpt')
  assert.equal(await locator('#handset').isVisible(),false)
  const card=E.handwork.today(s,'gpt'),steps=[]
  while(!E.handwork.board(card,steps).done){
    const n=E.handwork.board(card,steps).next
    await tap('[data-hand-step="'+n+'"]')
    steps.push(n)
  }
  await tap('[data-hand-send]')
  assert.equal(await locator('[data-hand-sheet=gpt]').getAttribute('data-saved'),'true')
  await tap('#dialog [data-action=close]')
  await badge(1)
  await tap('#phone')
  await go('thread','gpt')
  await badge(0)
  assert.equal(await page.inputValue('#phDraft'),draft)
  assert.ok((await page.innerText('#phLog')).includes(E.handwork.board(card,steps).answer))
  await go('invite','gpt')
  await locator('#where').selectOption('cafe')
  await locator('#when').selectOption('1110')
  await tap('#invite button')
  await tap('#phone')
  await go('plan')
  await screen('plan','plan')
  assert.match(await page.innerText('#phList [data-go=life]'),/小谷.*云端咖啡/)
  await go('life','gpt')
  assert.match(await page.innerText('#panel .prom strong'),/18:30/)
  // Looking at a calendar entry does not read her confirmation message.
  await badge(1)
  await page.reload()
  await badge(1)
  await tap('#phone')
  await go('thread','gpt')
  await badge(0)
  const marks=await page.evaluate(()=>localStorage.getItem('aipet.bay.phone.v1'))
  assert.ok(marks&&!/[^\d,\[\]-]/.test(marks))
}

async function empty({page,go,screen,badge}){
  await badge(0)
  for(const section of ['talk','people','plan']){
    await go(section)
    await screen(section,section==='people'?'empty':null)
    assert.equal(await page.locator('.phRow').count(),0)
    assert.ok(await page.locator('.phEmpty').count())
    await go('back')
  }
  await go('meet')
  assert.equal(await page.innerText('#dialog h2'),'街角留言板')
}
async function overnight({page,locator,tap,go,advance,badge,screen,stored}){
  await go('talk')
  await go('thread','gpt')
  await badge(0)
  assert.equal(await locator('#phQuick [data-line]').count(),0)
  assert.equal(await locator('#phCompose button').getAttribute('aria-label'),'留言')
  const message='明天想听你说说龙角。'
  await locator('#phDraft').fill(message)
  await tap('#phCompose button')
  assert.match(await page.innerText('#phState'),/已留言/)
  await screen('thread','sleep')
  await go('back')
  assert.ok((await page.innerText('.phRow')).includes('[已留言] '+message))
  await go('close')
  await advance(1800)
  await badge(1)
  await tap('#phone')
  await go('thread','gpt')
  await badge(0)
  const a=E.load(await stored()).state.actors.gpt
  assert.equal(a.inbox.length,0)
  assert.equal(a.messages.at(-1).role,'assistant')
  assert.ok((await page.innerText('#phLog')).includes(a.messages.at(-1).text))
  await screen('thread','wakeup')
}
function history(){
  const card=E.handwork.today(v.read(),'gpt')
  const moves=[E.handwork.board(card,[]).next]
  moves.push(E.handwork.board(card,moves).next)
  return v.file(v.at,[{type:'handwork',id:'gpt',woke:card.woke,moves,time:v.at},
    ...Array.from({length:18},(_,i)=>({type:'chat',id:'gpt',text:'第 '+(i+1)+' 次到钟楼，今天训练怎么样？',time:v.at}))],{version:22})
}
async function scrollback({page,viewport,locator,go,tap,advance,badge,screen}){
  await go('thread','gpt')
  await badge(0)
  await locator('#phDraft').fill('还在翻旧消息')
  await page.setViewportSize({...viewport,height:465})
  await locator('#phLog').evaluate(el=>{el.scrollTop=0})
  await locator('#phLatest').waitFor({state:'visible'})
  await advance(1800)
  await badge(1)
  assert.equal(await locator('#phLog').evaluate(el=>el.scrollTop),0)
  assert.equal(await page.inputValue('#phDraft'),'还在翻旧消息')
  await screen('thread','short')
  await tap('#phLatest')
  await badge(0)
  assert.ok(await locator('#phLatest').isHidden())
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.BAY_BROWSER||undefined,
    args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    await run(b,390,'empty',v.file(560,[],{commands:v.steps.slice(0,1)}),empty)
    await run(b,390,'overnight',v.file(1385),overnight)
    await run(b,390,'scrollback',history(),scrollback)
    await run(b,320,'contacts',v.file(560,friends),contacts)
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
