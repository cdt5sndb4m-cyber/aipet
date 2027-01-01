'use strict'
// 每条流程复用一次性离线浏览器上下文。时钟、触摸和重启都走真实页面与本地存储。
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {E,M,rawAll,single,advance,yes,meetUp}=require('./resident_samples.cjs')
const {run,dir}=require('./plan_check.cjs')
const C=E.conversation,L=C.lines
const open=async({tap,go},id)=>{
  await tap('#phone');await go('talk');await tap('.phRow[data-id="'+id+'"]')
}
const type=async({tap,el},line)=>{
  await el('#phDraft').fill(line)
  await tap('#phCompose button')
}
const shortcut=kind=>'#phQuick [data-rs-follow][data-line="'+L[kind]+'"]'
const follow=(ui,kind)=>ui.tap(shortcut(kind))
const notOffered=async(ui,kind)=>assert.equal(await ui.el(shortcut(kind)).count(),0)
const latest=ui=>ui.text('#phLog .phBubble:last-child')
const talk=(ui,kind)=>ui.tap('[data-rs-talk="'+kind+'"]')
async function daily(ui){
  const {el,go,shot,dims,restart}=ui
  await dims(320,568)
  await open(ui,'claude')
  await el('#phDraft').fill('还没写完的纸签')
  await go('resident')
  await talk(ui,'practice')
  assert.match(await latest(ui),/07:55.*阅读札记/)
  await follow(ui,'compare')
  await notOffered(ui,'compare')
  assert.match(await latest(ui),/第 2 回.*第 3 回/)
  assert.equal(await el('#phDraft').inputValue(),'还没写完的纸签')
  await shot('claude-practice')
  await restart(1);await open(ui,'claude')
  await follow(ui,'next')
  assert.match(await latest(ui),/14:15.*修补旧书/)
  await follow(ui,'where')
  assert.match(await latest(ui),/大学图书馆/)
  await shot('claude-later')
}
async function post(ui){
  const {el,tap,go,shot,read,text}=ui
  const key='qwen.r3665',item='[data-post-key="'+key+'"] '
  await tap('#phone');await go('people');await tap('.phRow[data-id=qwen]')
  await tap('[data-person-feed=qwen]')
  assert.match(await text(item+'.rsChange'),/早收工了 45 分钟/)
  await tap(item+'[data-reply=""]')
  assert.equal(await text('[data-mm-pick="2"]'),L.compare)
  await tap('[data-mm-pick="2"]')
  await tap('#mmForm [type=submit]')
  assert.match(M.view(await read(),key).comments.at(-1).text,/13:50.*13:05/)
  await el(item).scrollIntoViewIfNeeded()
  await shot('qwen-post')
  await tap(item+'[data-rs-origin]')
  await tap('[data-rs-ask=post]')
  await follow(ui,'reply')
  assert.match(await latest(ui),/13:50.*45 分钟/)
  await shot('qwen-reply')
  await go('back');await go('back')
  await tap(item+'[data-mm-remove]');await tap(item+'[data-mm-yes]')
  assert.ok(!E.save(await read(),true).includes(L.compare))
  await go('home');await go('talk');await tap('.phRow[data-id=qwen]')
  await type(ui,L.reply)
  assert.match(await latest(ui),/找不到/)
  await shot('qwen-erased')
  await go('resident')
  await tap('[data-rs-ask=aim]')
  await follow(ui,'why')
  await notOffered(ui,'why')
  assert.match(await latest(ui),/小千千.*互看过草稿/)
  await shot('qwen-why')
}
async function readTogether(ui){
  const {go,shot,jump,restart}=ui,q='小谷最近在忙什么？'
  await open(ui,'shen')
  await type(ui,q)
  assert.match(await latest(ui),/不知道/)
  await jump(10902)
  await type(ui,q)
  assert.match(await latest(ui),/读过小谷.*跑步训练第 5 回/)
  await follow(ui,'how')
  await notOffered(ui,'how')
  assert.match(await latest(ui),/读了她的动态/)
  await shot('shen-read')
  await follow(ui,'there')
  await notOffered(ui,'there')
  assert.match(await latest(ui),/不能说当时也在场/)
  await go('close')
  await open(ui,'glm')
  await type(ui,q)
  assert.match(await latest(ui),/码头.*不知道/)
  await shot('glm-met')
  await restart(13390-10902)
  await open(ui,'shen')
  await type(ui,q)
  assert.match(await latest(ui),/第8天 13:42.*跑步训练/)
  await shot('shen-later')
}
function route(pick){
  const id='gpt',s=single(id).read(2320,[],{seed:2})
  yes(s,id,'books')
  meetUp(s,id,pick)
  advance(s,8025)
  return E.save(s,true)
}
async function reason(ui,pick){
  const {tap,text,shot}=ui,where=pick?'books':'track'
  await open(ui,'gpt')
  await type(ui,L.plan)
  assert.match(await latest(ui),pick?/大学图书馆.*拍子/:/操场.*起跑点/)
  await follow(ui,'reason')
  assert.match(await latest(ui),pick?/拍子.*摊开/:/起跑点.*跑一圈/)
  await notOffered(ui,'reason')
  await follow(ui,'mark')
  assert.match(await latest(ui),pick?/图书馆.*拍子/:/图书馆.*起跑点/)
  await shot('gpt-'+where)
  await tap('#phQuick [data-go=planCard]')
  assert.match(await text('.plOption'),pick?/答应.*大学图书馆/:/答应.*操场/)
}
const track=ui=>reason(ui,0)
const books=ui=>reason(ui,1)
async function preference(ui){
  const {tap,el,go,shot,jump,read,text,dims,restart,card,act,travel}=ui
  await dims(320,568)
  await open(ui,'gpt')
  await go('resident')
  await talk(ui,'inside')
  assert.equal((await read()).actors.gpt.meetingTaste.count,1)
  await jump(8026)
  await type(ui,L.inside)
  await go('resident')
  await el('.rsPrivate').scrollIntoViewIfNeeded()
  assert.match(await text('.rsPrivate'),/室内.*已记住/)
  await shot('gpt-private')
  await talk(ui,'set-outside')
  await tap('#phQuick [data-go=planCard]')
  assert.match(await text('.plOption'),/答应.*操场/)
  await go('back');await go('resident')
  await talk(ui,'set-inside')
  await restart(10)
  await card('gpt')
  assert.match(await text('.plOption'),/答应.*大学图书馆/)
  assert.match(await text('.plPaper'),/喜欢在室内/)
  await shot('gpt-reorder')
  await act('accept','books')
  await tap('.plCard [data-go=thread]');await go('resident')
  await talk(ui,'confirm');await talk(ui,'cancel')
  assert.equal((await read()).actors.gpt.meetingTaste.side,'inside')
  await talk(ui,'confirm')
  await shot('gpt-clear')
  await talk(ui,'forget')
  const s=await read()
  assert.equal(s.actors.gpt.date.place,'books')
  assert.equal(s.actors.gpt.meetingTaste,undefined)
  assert.doesNotMatch(E.save(s,true),/改成室内|改成户外|更喜欢在室内见面/)
  await restart(5)
  await card('gpt');await travel();await jump(8310);await act('attend')
  await act('mark',1);await jump(8325)
  assert.equal((await read()).actors.gpt.planMemory.place,'books')
  await tap('.plCard [data-go=thread]')
  await type(ui,L.preference)
  assert.match(await latest(ui),/还不知道/)
  await type(ui,L.mark)
  assert.match(await latest(ui),/第6天.*大学图书馆.*拍子/)
  await shot('gpt-kept')
}
async function rain(ui){
  const {tap,shot,dims}=ui
  await open(ui,'shen')
  await type(ui,'把我的见面偏好改成户外')
  await type(ui,L.plan)
  await follow(ui,'reason')
  assert.match(await latest(ui),/喜欢户外.*雨.*潮汐书屋/)
  await notOffered(ui,'reason')
  await shot('rain')
  await dims(667,375)
  await tap('#phQuick [data-go=planCard]')
  assert.doesNotMatch(await ui.text('.plPaper'),/改约.*广场/)
  await shot('rain-wide')
}
async function reschedule(ui){
  const {tap,act,shot,restart}=ui
  await open(ui,'shen')
  await type(ui,L.plan)
  assert.match(await latest(ui),/12:15.*潮汐书屋/)
  await tap('#phQuick [data-go=planCard]')
  await act('later')
  await restart(1)
  await open(ui,'shen')
  await notOffered(ui,'reason')
  await type(ui,L.reason)
  assert.match(await latest(ui),/提议已经变了.*21:30.*大学图书馆/)
  await shot('shen-changed')
}
async function pending(ui){
  const {el,go,read,restart,shot,text}=ui
  await open(ui,'shen')
  await type(ui,L.outside)
  await go('resident')
  assert.match(await text('.rsPrivate'),/户外.*等她醒来/)
  await el('.rsPrivate').scrollIntoViewIfNeeded()
  await shot('shen-pending')
  await talk(ui,'confirm');await talk(ui,'forget')
  assert.ok(!E.save(await read(),true).includes(L.outside))
  await restart(450)
  await open(ui,'shen')
  assert.match(await latest(ui),/偏好已经清除/)
  assert.equal((await read()).actors.shen.meetingTaste,undefined)
  assert.ok(!(await text('#phLog')).includes(L.outside))
  await shot('shen-awake')
}
async function rumor(ui){
  const {go,shot,read}=ui,q='小谷今天去哪儿了？'
  const before=E.save(await read(),false)
  await open(ui,'claude')
  await type(ui,'听说小谷昨天去了灯塔，是真的吗？')
  assert.match(await latest(ui),/没法确认/)
  await type(ui,q)
  assert.match(await latest(ui),/说不准/)
  await shot('claude-unknown')
  await go('close')
  await open(ui,'shen')
  await type(ui,q)
  assert.match(await latest(ui),/第8天 13:42.*学生食堂/)
  await type(ui,'你和小谷今天一起去了灯塔吗？')
  assert.match(await latest(ui),/我见到她的地方是学生食堂.*说不准/)
  assert.equal(await ui.el('#phQuick button').evaluate(el=>getComputedStyle(el).userSelect),'none')
  assert.notEqual(await ui.el('#phLog .phBubble').evaluate(el=>getComputedStyle(el).userSelect),'none')
  await shot('shen-place')
  await go('close')
  await open(ui,'gpt')
  await type(ui,q)
  assert.match(await latest(ui),/13:25.*老城广场/)
  await type(ui,'听说小谷今天去了操场，是真的吗？')
  assert.match(await latest(ui),/07:02.*操场.*跑步训练/)
  assert.equal(E.save(await read(),false),before)
  await shot('gpt-place')
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const flows=[[daily,rawAll(3980)],[post,rawAll(5280)],[readTogether,rawAll(10901)],
    [track,route(0)],[books,route(1)],[preference,route(0)],[rain,rawAll(4900)],
    [reschedule,rawAll(4900)],[pending,rawAll(4290)],[rumor,rawAll(11040)]]
  const select=process.argv.slice(2)
  if(select.some(id=>!flows.some(([fn])=>fn.name===id)))throw Error('流程名无效')
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  const failed=[]
  try{
    for(const [fn,input] of flows){
      if(select.length&&!select.includes(fn.name))continue
      try{await run(browser,fn,input,'conversations')}catch(error){failed.push(fn.name);console.error(error)}
    }
  }finally{await browser.close()}
  if(failed.length)throw Error('未通过 '+failed.join(' / '))
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
