'use strict'
// 独立的 file: 游戏界面与一次性存储。系统文件回执走可控制的假桥接，绝不调用真实客户端。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {E,all,chat,advance,send}=require('./resident_samples.cjs')
const {dir}=require('./plan_check.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const key='aipet.bay.v1',version=raw=>JSON.parse(raw).version
const s=all(5280),L=E.conversation.lines
send(s,'comment',{key:'qwen.r3665',to:'',text:L.compare})
chat(s,'shen',L.inside)
advance(s,s.now+1)
chat(s,'shen',L.inside)
const original=E.save(s,true),other=E.save(all(1100),true)
assert.equal(version(original),30)
async function run(browser,test){
  const ios=test===native,prior=test===space?other:null
  const context=await browser.newContext({offline:true,serviceWorkers:'block',isMobile:true,hasTouch:true,
    viewport:{width:320,height:568},reducedMotion:'reduce'})
  const errors=[]
  context.on('weberror',e=>errors.push(e.error().message))
  context.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  context.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('越过本地页面')})
  context.setDefaultTimeout(6700)
  const p=await context.newPage()
  const el=q=>p.locator(q).first(),tap=q=>el(q).tap(),text=q=>el(q).innerText()
  const goal=op=>tap('[data-rs-goal="'+op+'"]'),action=op=>tap('#dialog [data-action="'+op+'"]')
  const go=op=>tap('#handset [data-go="'+op+'"]')
  const read=()=>p.evaluate(k=>['','.previous','.before31'].map(s=>localStorage.getItem(k+s)),key)
  const settings=()=>tap('#settings')
  const resident=async(id='claude')=>{
    await tap('#phone')
    await go('talk')
    await tap('.phRow[data-id="'+id+'"]')
    await go('resident')
    assert.equal(await el('.rsCard').getAttribute('data-who'),id)
    await goal('preview')
  }
  const check=async(active,last,before)=>{
    const slots=await read()
    for(const [i,raw] of [active,last,before].entries())assert.ok(slots[i]===raw,'存档内容改变，槽位 '+i)
    if(ios)assert.ok(await p.evaluate(raw=>sessionStorage.nativeFile===raw,active),'原生副本不一致')
  }
  const capture=async(name,q='#handset')=>{
    const violations=await el(q).evaluate(box=>{
      const rect=box.getBoundingClientRect()
      const wide=[box,...box.querySelectorAll('.rsGoal,.rsGoal button,.saveComparison,.actions,.warn')]
        .filter(item=>item.scrollWidth>item.clientWidth+1).map(item=>item.id||item.className)
      if(rect.x< -1||rect.y< -1||rect.bottom>innerHeight+1||rect.right>innerWidth+1)wide.push('超出视口')
      return wide
    })
    assert.deepEqual(violations,[],name)
    await el(q).screenshot({path:path.join(dir,'bay-goals-backup-'+name+'.png')})
  }
  try{
    await p.clock.setFixedTime(new Date(JSON.parse(original).wallTime+1000))
    await p.addInitScript(({key,original,other,prior,ios})=>{
      if(!sessionStorage.created){
        sessionStorage.created='1'
        localStorage.setItem(key,original)
        localStorage.setItem(key+'.previous',other)
        if(prior)localStorage.setItem(key+'.before31',prior)
        if(ios)sessionStorage.nativeFile=original
      }
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k===window.failedKey)throw new DOMException('full','QuotaExceededError')
        return write.call(this,k,v)
      }
      if(!ios)window.chrome.webview={postMessage(m){if(m.kind==='export')window.exported=m.data}}
      else window.webkit={messageHandlers:{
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
    },{key,original,other,prior,ios})
    await p.goto(url)
    await el('#settings').waitFor()
    await check(original,other,prior)
    await test({p,el,tap,text,go,goal,action,read,check,settings,resident,capture})
    assert.deepEqual(errors,[])
    console.log(test.name+' passed · 320 × 568 · 0 http(s) requests')
  }finally{await context.close()}
}
async function recovery({p,el,tap,text,go,goal,action,read,check,settings,resident,capture}){
  await resident()
  const warning=await text('.rsGoal')
  for(const re of [/可能影响收入/,/v31，旧版无法打开/,/暂停也不能降版/,/进度不会合并/,/含私聊/,/替换它/])assert.match(warning,re)
  await el('.rsGoal').evaluate(box=>box.scrollIntoView({block:'start'}))
  await capture('pre')
  await goal('back')
  await check(original,other,null)
  await goal('preview')
  await goal('start')
  assert.match(await text('#phNote'),/已备份/)
  await check((await read())[0],other,original)
  await goal('pause')
  assert.equal(await text('.rsGoal h3 span'),'已暂停')
  await go('close')
  const [current]=await read()
  assert.equal(version(current),31)
  assert.equal(E.load(current).state.actors.claude.goal.enabled,false)
  await p.reload()
  await check(current,other,original)
  await settings()
  assert.match(await text('#dialog'),/暂停练习都不能降版/)
  await capture('settings','#dialog')
  await action('export')
  const plain=await p.evaluate(()=>window.exported)
  assert.equal(version(plain),31)
  assert.equal(E.load(plain).state.actors.shen.meetingTaste,undefined)
  await settings()
  await el('#history').check()
  await action('export')
  assert.ok(await p.evaluate(raw=>window.exported===raw,current))
  await settings()
  await action('preGoals')
  const warning2=await text('#dialog')
  for(const re of [/本机 v31/,/升级前 v30/,/不能把 v31 转为旧版/,/进度不会合并/,/再次换档会替换它/])assert.match(warning2,re)
  await capture('restore','#dialog')
  await action('close')
  await check(current,other,original)
  await settings()
  await action('preGoals')
  await tap('#accept')
  await p.reload()
  await check(original,current,original)
  const old=E.load((await read())[0]).state
  assert.equal(E.hasGoals(old),false)
  assert.equal(old.actors.shen.meetingTaste.count,2)
  assert.equal(old.repliesAt,s.repliesAt)
  await settings()
  await action('restore')
  assert.match(await text('#dialog'),/这份 v31 存档旧版无法打开/)
  await tap('#accept')
  await p.reload()
  await check(current,original,original)
  await settings()
  await action('dropGoals')
  assert.match(await text('#dialog'),/无法撤销/)
  await action('saveHelp')
  await check(current,original,original)
  await action('dropGoals')
  await action('clearGoals')
  assert.equal(await el('[data-action=preGoals]').count(),0)
  await p.reload()
  await check(current,original,null)
}
async function space({p,text,go,goal,read,check,resident,capture}){
  await resident()
  for(const failedKey of [key+'.before31',key]){
    await p.evaluate(k=>window.failedKey=k,failedKey)
    await goal('start')
    assert.match(await text('#phNote'),/未开启练习/)
    await check(original,other,other)
  }
  await capture('space')
  await p.evaluate(()=>window.failedKey=null)
  await goal('start')
  const [active]=await read()
  assert.equal(version(active),31)
  await check(active,other,original)
  await go('close')
  await resident('shen')
  assert.match(await text('.rsGoal'),/不会再次替换/)
  await goal('start')
  await p.reload()
  const [second]=await read(),s=E.load(second).state
  assert.ok(s.actors.claude.goal.enabled&&s.actors.shen.goal.enabled)
  assert.equal(s.commands.filter(c=>c.type==='goal').length,2)
  await check(second,other,original)
}
async function native({p,el,tap,text,go,goal,action,read,check,settings,resident,capture}){
  const ack=ok=>p.evaluate(ok=>window.finishCommit(ok),ok)
  await resident()
  await goal('start')
  assert.match(await text('#phNote'),/正在备份/)
  assert.equal(await el('[data-rs-goal=pause]').count(),0)
  assert.ok(await p.evaluate(raw=>sessionStorage.nativeFile===raw,original))
  await p.evaluate(()=>window.bayImport('not a save'))
  assert.match(await text('#phNote'),/正在备份/)
  await ack(false)
  assert.match(await text('#phNote'),/仍在升级前/)
  await capture('refusal')
  await check(original,other,null)
  await goal('preview')
  await goal('start')
  await ack(true)
  assert.match(await text('#phNote'),/已备份/)
  assert.equal(await el('[data-rs-goal=pause]').count(),1)
  const [current]=await read()
  assert.equal(version(current),31)
  await go('close')
  await p.reload()
  await check(current,other,original)
  await settings()
  await action('preGoals')
  await tap('#accept')
  await ack(false)
  assert.match(await text('#error'),/仍在原存档/)
  await check(current,other,original)
  await tap('#accept')
  await ack(true)
  await p.reload()
  await check(original,current,original)
}
async function elapsed({p,el,tap,text,go,goal,action,read,check,settings,resident,capture}){
  await resident()
  await goal('start')
  await go('close')
  const until=s.now+3*E.DAY
  await p.clock.setFixedTime(new Date(JSON.parse(original).wallTime+3*E.DAY*60000+1000))
  await p.reload()
  const [current]=await read(),running=E.load(current).state,prior=E.load(original).state
  assert.equal(running.now,until)
  assert.equal(running.actors.claude.goal.enabled,true)
  assert.notEqual(E.real.label(running),E.real.label(prior))
  await settings()
  assert.match(await text('#dialog'),/不随当前档的删除操作改变/)
  assert.match(await text('#dialog'),/同时导出私聊.*个人存档/)
  await capture('settings','#dialog')
  await action('preGoals')
  assert.equal(await el('#dialog').evaluate(el=>el.scrollTop),0)
  const msg=await text('#dialog')
  assert.ok(msg.includes('保存于 '+E.real.label(prior)))
  assert.ok(msg.includes(E.real.label(running)))
  assert.match(msg,/按它的日程走到现在/)
  assert.match(msg,/不能把 v31 转为旧版.*新进度不会合并/)
  await capture('restore','#dialog')
  await el('#accept').scrollIntoViewIfNeeded()
  await capture('replace','#dialog')
  await check(current,other,original)
  await tap('#accept')
  advance(prior,until)
  const caughtUp=E.save(prior,true)
  await check(caughtUp,current,original)
  assert.equal(E.hasGoals(prior),false)
  await settings()
  await action('restore')
  assert.equal(await el('#dialog').evaluate(el=>el.scrollTop),0)
  assert.match(await text('#dialog'),/这份 v31 存档旧版无法打开/)
  await action('close')
  await resident('shen')
  await goal('back')
  await check(caughtUp,current,original)
  await goal('preview')
  await goal('start')
  const [fresh]=await read(),restarted=E.load(fresh).state
  assert.equal(restarted.actors.claude.goal,undefined)
  assert.ok(restarted.actors.shen.goal.enabled)
  await check(fresh,current,caughtUp)
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const names=process.argv.slice(2),flows=[recovery,space,native,elapsed],failed=[]
  if(names.some(n=>!flows.some(f=>n===f.name)))throw Error('无此流程')
  const browser=await chromium.launch({headless:true,executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    for(const fn of flows){
      if(names.length&&!names.includes(fn.name))continue
      try{await run(browser,fn)}catch(err){failed.push(fn.name);console.error(fn.name,err.message.slice(0,240),err.stack.split('\n').find(s=>s.includes('goal_backup_check.cjs:')))}
    }
  }finally{await browser.close()}
  if(failed.length)throw Error('未通过 '+failed.join(' / '))
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
