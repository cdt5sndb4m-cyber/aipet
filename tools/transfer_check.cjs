// Run after tools/pack_world.py. All platform bridges and writes are confined
// to disposable browser contexts, with no access to a player's profile.
'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const K=require('./kitchen_samples.cjs')
const E=require('../World/session')
const url=pathToFileURL(path.resolve(process.env.BAY_WORLD||path.resolve(__dirname,'../build/world'),'index.html')).href
const key='aipet.bay.v1'
const home=JSON.parse(K.practice(1318,true))
home.personal=true
home.commands.push({type:'chat',id:'shen',time:home.now,text:'我只在旧档里说过这一句。'})
const start=JSON.stringify(home)
const other=K.take(home.now,[{...K.avatar,name:'小蓝'}])
const backup=K.take(home.now,[{...K.avatar,name:'旧船'}])
const errors=[]
const click=(p,selector)=>p.locator(selector).first().click()
const action=(p,name)=>click(p,'dialog [data-action='+name+']')
const settings=p=>click(p,'#settings')
const snapshot=p=>p.evaluate(k=>[localStorage.getItem(k),localStorage.getItem(k+'.previous')],key)
const stored=async p=>(await snapshot(p)).map(raw=>raw&&JSON.parse(raw).commands[0]?.name)
const rejectStore=(p,suffix)=>p.evaluate(k=>window.failedKey=k,suffix==null?null:key+suffix)
const ack=(p,ok)=>p.evaluate(ok=>window.finishCommit(ok),ok)
const oldFriend='#people [data-person=shen]'
const wait=(p,selector)=>p.locator(selector).first().waitFor()
async function open(browser,platform,file=start,older=backup){
  const p=await browser.newPage({viewport:{width:1000,height:825}})
  p.setDefaultTimeout(8200)
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.setFixedTime(new Date(file==='broken'?home.wallTime:JSON.parse(file).wallTime))
  await p.addInitScript(({key,platform,file,older})=>{
    if(!sessionStorage.started){
      sessionStorage.started='yes'
      localStorage.setItem(key,file)
      if(older)localStorage.setItem(key+'.previous',older)
      if(platform==='ios')sessionStorage.nativeFile=file
    }
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===window.failedKey)throw new DOMException('full','QuotaExceededError')
      return write.call(this,k,v)
    }
    if(platform==='android')window.BayAndroid={
      exportFile:data=>window.exported=data,importFile:()=>window.bayImport(window.picked)
    }
    if(platform==='windows')window.chrome.webview={
      postMessage:m=>{if(m.kind==='export')window.exported=m.data}
    }
    if(platform==='ios')window.webkit={messageHandlers:{
      bay:{postMessage(m){
        if(m.kind==='load')queueMicrotask(()=>window.bayBoot(sessionStorage.nativeFile))
        if(m.kind==='persist')sessionStorage.nativeFile=m.data
        if(m.kind==='export')window.exported=m.data
      }},
      bayCommit:{postMessage(raw){
        return new Promise((resolve,reject)=>{
          window.finishCommit=ok=>{
            window.finishCommit=null
            if(ok){sessionStorage.nativeFile=raw;resolve(true)}
            else reject(Error('full'))
          }
        })
      }}
    }}
  },{key,platform,file,older})
  await p.goto(url)
  await wait(p,'#settings')
  if(file===start)await wait(p,oldFriend)
  return p
}
async function pick(p,platform,file){
  await settings(p)
  if(platform==='android'){
    await p.evaluate(data=>window.picked=data,file)
    await action(p,'import')
  }else{
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),action(p,'import')])
    await chooser.setFiles({name:'transfer.json',mimeType:'application/json',buffer:Buffer.from(file)})
  }
  await wait(p,'#accept')
}
async function confirm(p,platform,ok=true){
  await click(p,'#accept')
  if(platform==='ios')await ack(p,ok)
  if(ok)await p.locator('#dialog').waitFor({state:'hidden'})
}
async function exported(p,personal=false){
  await settings(p)
  if(personal)await p.check('#history')
  await action(p,'export')
  return p.evaluate(()=>window.exported)
}
async function roundTrip(browser,platform){
  const p=await open(browser,platform)
  const plain=await exported(p),full=await exported(p,true)
  assert.doesNotMatch(plain,/只在旧档/)
  assert.match(full,/只在旧档/)
  for(const raw of [plain,full]){
    const s=E.load(raw).state
    assert.equal(s.player.cash,50)
    assert.equal(s.player.recipes.length,1)
    assert.equal(s.player.recipes[0].tried,1)
  }
  await pick(p,platform,other)
  const rows=await p.locator('.savePreview').allInnerTexts()
  assert.match(rows[0],/远舟[\s\S]*1 人 · 厨房手记 1 道 · 50 金币/)
  assert.match(rows[1],/小蓝[\s\S]*0 人 · 厨房手记 0 道/)
  for(const width of [280,320,390,551,730,1180]){
    await p.setViewportSize({width,height:760})
    const bounds=await p.locator('#dialog').evaluate(el=>{
      const [a,b]=[...el.querySelectorAll('.savePreview')].map(n=>n.getBoundingClientRect())
      return [el.scrollWidth-el.clientWidth,a.top===b.top]
    })
    assert.ok(bounds[0]<=1,'overflow at '+width+' by '+bounds[0])
    assert.equal(bounds[1],width>550)
  }
  await confirm(p,platform)
  assert.deepEqual(await stored(p),['小蓝','远舟'])
  assert.equal(await p.locator(oldFriend).count(),0)
  await p.reload()
  assert.deepEqual(await stored(p),['小蓝','远舟'])
  await settings(p)
  await action(p,'restore')
  await confirm(p,platform)
  await p.reload()
  await wait(p,oldFriend)
  assert.deepEqual(await stored(p),['远舟','小蓝'])
  assert.match((await snapshot(p))[0],/只在旧档/)
  await p.close()
  console.log(platform,'manual export, private history, comparison, import and undo on reload')
}
async function failures(browser){
  const p=await open(browser,'windows')
  const before=await snapshot(p)
  await pick(p,'windows',other)
  for(const key of ['.previous','']){
    await rejectStore(p,key)
    await click(p,'#accept')
    assert.match(await p.locator('#error').innerText(),/存档未切换/)
    assert.deepEqual(await snapshot(p),before)
    await wait(p,oldFriend)
  }
  await action(p,'close')
  await settings(p)
  await action(p,'new')
  await action(p,'reset')
  assert.match(await p.locator('#error').innerText(),/存档未切换/)
  assert.deepEqual(await snapshot(p),before)
  await action(p,'close')
  await click(p,oldFriend)
  await click(p,'#tabs [data-tab=chat]')
  await p.fill('#draft','没写进去的进度也请帮我保存。')
  await p.press('#draft','Enter')
  await wait(p,'#saveAlert button')
  assert.deepEqual(await snapshot(p),before)
  await click(p,'#saveAlert button')
  await p.check('#history')
  await action(p,'export')
  assert.match(await p.evaluate(()=>window.exported),/没写进去/)
  await rejectStore(p,null)
  await pick(p,'windows',other)
  await confirm(p,'windows')
  assert.equal(await p.isVisible('#saveAlert'),false)
  assert.match((await snapshot(p))[1],/没写进去/)
  await p.close()
  const locked=await open(browser,'android','broken',start)
  await settings(locked)
  assert.match(await locked.locator('#dialog').innerText(),/已暂停保存/)
  await action(locked,'restore')
  await confirm(locked,'android')
  await wait(locked,oldFriend)
  assert.equal((await snapshot(locked))[1],start)
  await locked.close()
  console.log('full disk, reset refusal, unsaved export and backup, damaged active slot')
}
async function native(browser,ok){
  const p=await open(browser,'ios')
  await p.evaluate(()=>{
    window.fetch=async(url,options)=>{
      const {protocol,requestId,actorId}=JSON.parse(options.body)
      return new Promise(resolve=>{window.reply=()=>resolve(Response.json({protocol,requestId,actorId,text:'异步回信'}))})
    }
  })
  await click(p,oldFriend)
  await settings(p)
  await action(p,'model')
  await p.fill('#endpoint','https://local.invalid/actor')
  await click(p,'#model button.primary')
  await click(p,'#tabs [data-tab=chat]')
  await p.fill('#draft','我等你回信。')
  await p.press('#draft','Enter')
  await p.waitForFunction(()=>window.reply!==undefined)
  const before=await snapshot(p)
  await pick(p,'ios',other)
  await click(p,'#accept')
  assert.equal(await p.isDisabled('#accept'),true)
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#dialog').isVisible(),true)
  await p.evaluate(()=>{window.reply();window.bayImport('broken')})
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  assert.match(await p.locator('#error').innerText(),/正在保存/)
  assert.equal(await p.evaluate(()=>sessionStorage.nativeFile),before[0])
  await ack(p,ok)
  if(ok){
    await p.locator('#dialog').waitFor({state:'hidden'})
    assert.deepEqual(await stored(p),['小蓝','远舟'])
    await p.reload()
    assert.doesNotMatch((await snapshot(p)).join(''),/异步回信/)
  }else{
    await p.getByText(/仍在原存档/).waitFor()
    assert.equal(await p.isDisabled('#accept'),false)
    await p.waitForFunction(k=>localStorage.getItem(k).includes('异步回信'),key)
    assert.equal((await snapshot(p))[1],before[1])
    assert.match(await p.evaluate(()=>sessionStorage.nativeFile),/异步回信/)
    await confirm(p,'ios')
    await p.reload()
    assert.deepEqual(await stored(p),['小蓝','远舟'])
    assert.match((await snapshot(p))[1],/异步回信/)
  }
  await p.close()
  console.log('iOS simulated native commit',ok?'accepted':'rejected, private reply restored, retry succeeded')
}
async function conversation(browser){
  const neighbors=K.take(840,[...K.known.slice(0,4),{type:'introduce',id:'qwen',time:840}],19)
  const p=await open(browser,'windows',neighbors)
  await p.evaluate(()=>{
    window.finish={}
    window.fetch=async(url,options)=>{
      const {protocol,requestId,actorId}=JSON.parse(options.body)
      return new Promise(resolve=>{window.finish[actorId]=text=>resolve(Response.json({protocol,requestId,actorId,text}))})
    }
  })
  const chat=async id=>{
    await click(p,'#people [data-person='+id+']')
    await click(p,'#tabs [data-tab=chat]')
  }
  const ask=async(id,text)=>{
    await chat(id)
    await click(p,'#panel [data-action=model]')
    await p.fill('#endpoint','https://local.invalid/actor')
    await click(p,'#model button.primary')
    await p.fill('#draft',text)
    await p.press('#draft','Enter')
    assert.equal(await p.inputValue('#draft'),'')
    assert.equal(await p.isDisabled('#compose button'),true)
    assert.match(await p.locator('#messages').innerText(),new RegExp(text))
  }
  await ask('shen','这会儿在吃什么')
  await p.fill('#draft','先替小鲸留着')
  await ask('qwen','要不要来张合照')
  await p.fill('#draft','千问这边还没发出去')
  await p.evaluate(()=>{
    window.typing=document.querySelector('#draft')
    window.typing.setSelectionRange(1,4)
    window.finish.shen('我在窗边吃饭。')
  })
  await p.waitForFunction(k=>localStorage.getItem(k).includes('我在窗边吃饭'),key)
  assert.equal(await p.isDisabled('#compose button'),true)
  assert.doesNotMatch(await p.locator('#messages').innerText(),/我在窗边吃饭/)
  await p.evaluate(()=>window.finish.qwen('我把书放回去就来。'))
  await p.locator('#messages').getByText(/把书放回去/).waitFor()
  assert.equal(await p.isEnabled('#compose button'),true)
  assert.deepEqual(await p.evaluate(()=>[document.activeElement===typing,typing.value,typing.selectionStart,typing.selectionEnd]),
    [true,'千问这边还没发出去',1,4])
  await chat('shen')
  assert.match(await p.locator('#messages').innerText(),/我在窗边吃饭/)
  assert.equal(await p.inputValue('#draft'),'先替小鲸留着')
  assert.doesNotMatch((await snapshot(p))[0],/先替小鲸留着|千问这边还没发出去/)
  await p.close()
  console.log('simultaneous friends, reply order, transient drafts and selection preserved')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    for(const platform of ['windows','android','ios'])await roundTrip(browser,platform)
    await failures(browser)
    await conversation(browser)
    await native(browser,false)
    await native(browser,true)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err,errors);process.exitCode=1})
