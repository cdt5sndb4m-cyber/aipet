'use strict'
// 临时 Edge 上下文，file: 页面。备份、操作和系统时钟都在各自的合成世界里。
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {E,rawAll,single,yes,meetUp,press}=require('./resident_samples.cjs')
const {run,dir}=require('./plan_check.cjs')
const G=E.goals,L=E.conversation.lines
const action=(ui,op)=>ui.tap('[data-rs-goal="'+op+'"]')
const talk=(ui,kind)=>ui.tap('[data-rs-talk="'+kind+'"]')
const follow=(ui,kind)=>ui.tap('#phQuick [data-rs-follow][data-line="'+L[kind]+'"]')
const latest=ui=>ui.text('#phLog .phBubble:last-child')
const thread=async({tap,go},id)=>{
  await tap('#phone')
  await go('talk')
  await tap('.phRow[data-id="'+id+'"]')
}
async function resident(ui,id){
  await thread(ui,id)
  await ui.go('resident')
  assert.equal(await ui.el('.rsCard').getAttribute('data-who'),id)
}
async function enable(ui){
  await action(ui,'preview')
  assert.match(await ui.text('.rsGoal'),/v31.*旧版无法打开/)
  await action(ui,'start')
}
async function goalShot(ui,name){
  await ui.el('.rsGoal').evaluate(el=>el.scrollIntoView({block:'start'}))
  await ui.shot(name)
}
function active(id,t=1100,input=rawAll(t)){
  const s=E.load(input).state
  press(s,{type:'goal',op:'start',id})
  return E.save(s,true)
}
async function opening(ui){
  const {go,el,read,text,shot,restart,dims,jump}=ui,id='claude'
  await dims(320,568)
  await thread(ui,id)
  await el('#phDraft').fill('想留在草稿里的几句话')
  await go('resident')
  await action(ui,'preview')
  assert.match(await text('.rsGoal'),/可能影响收入/)
  await goalShot(ui,'confirm')
  await action(ui,'back')
  assert.equal((await read()).actors[id].goal,undefined)
  await enable(ui)
  assert.equal(JSON.parse(E.save(await read(),false)).version,31)
  await action(ui,'pause')
  assert.equal(await text('.rsGoal h3 span'),'已暂停')
  await action(ui,'start')
  await jump(1860)
  assert.equal(await text('.rsGoal h3 span'),'等开门')
  assert.match(await text('.rsGoal'),/07:49.*云端咖啡/)
  await goalShot(ui,'claude-wait')
  await talk(ui,'goalPlan')
  assert.match(await latest(ui),/午后的座位.*07:49/)
  assert.equal(await el('#phDraft').inputValue(),'想留在草稿里的几句话')
  await follow(ui,'goalWhy')
  assert.match(await latest(ui),/云端咖啡还没开/)
  await shot('claude-why')
  await restart(114)
  await resident(ui,id)
  assert.equal(await text('.rsGoal h3 span'),'练习中')
  assert.equal(await el('.rsProof').count(),0)
  await jump(1975)
  assert.match(await text('.rsProof'),/08:55.*云端咖啡量了窗台/)
  await goalShot(ui,'claude-proof')
  await talk(ui,'goalResult')
  assert.match(await latest(ui),/08:55.*窗台/)
  await follow(ui,'goalWhy')
  assert.match(await latest(ui),/还没开/)
  const a=(await read()).actors[id]
  assert.equal(a.goal.last.proof,a.project.steps[1].event)
  assert.equal(a.messages.filter(m=>m.focus?.type==='practiceResult'&&m.localIndex==null).length,1)
}
async function booking(ui){
  const {tap,go,el,jump,read,text,restart}=ui,id='claude'
  await jump(1860)
  await thread(ui,id)
  await go('invite')
  await el('#where').selectOption('books')
  await el('#when').selectOption('480')
  await tap('#invite button')
  assert.equal((await read()).actors[id].date.at,1920)
  await resident(ui,id)
  assert.equal(await text('.rsGoal h3 span'),'另找时间')
  assert.match(await text('.rsIdea'),/见面/)
  await goalShot(ui,'claude-moved')
  await restart(523)
  await resident(ui,id)
  const a=(await read()).actors[id]
  assert.equal(a.kept,0)
  assert.equal(a.planMemory,undefined)
  assert.equal(a.goal.last.at,2383)
  assert.match(await text('.rsProof'),/见面的时间.*15:43.*量了窗台/)
  await goalShot(ui,'claude-later')
}
async function later(ui){
  const {jump,shot}=ui
  await jump(2300)
  await resident(ui,'claude')
  await talk(ui,'goalResult')
  assert.match(await latest(ui),/08:55.*云端咖啡/)
  await follow(ui,'next')
  assert.match(await latest(ui),/14:15.*修补旧书/)
  await follow(ui,'where')
  assert.match(await latest(ui),/大学图书馆/)
  await shot('claude-follow')
}
async function shift(ui){
  const {text,jump,read,restart,tap}=ui,id='shen'
  await jump(2357)
  await resident(ui,id)
  assert.match(await text('.rsProof'),/15:17.*试了两种馅/)
  await restart(943)
  await resident(ui,id)
  assert.equal(await text('.rsGoal h3 span'),'班后再练')
  assert.match(await text('.rsGoal'),/第2天 15:17.*班后/)
  await goalShot(ui,'shen-learned')
  await tap('[data-rs-ask=aim]')
  assert.match(await latest(ui),/饭团.*收工后/)
  await follow(ui,'goalWhy')
  assert.match(await latest(ui),/第2天 15:17.*班后/)
  await jump(3836)
  await ui.go('resident')
  assert.match(await text('.rsProof'),/照上次.*15:56.*试了包饭团/)
  const s=await read()
  assert.equal(s.actors[id].goal.last.afterShift,2357)
  assert.equal(s.actors[id].messages.filter(m=>m.focus?.type==='practiceResult').length,1)
  await goalShot(ui,'shen-result')
}
async function rain(ui){
  const {jump,text,restart,read,dims}=ui,id='gpt'
  await dims(360,720)
  await jump(11890)
  await resident(ui,id)
  assert.equal(await text('.rsGoal h3 span'),'明天再试')
  assert.match(await text('.rsGoal'),/下雨了/)
  await goalShot(ui,'rain')
  await restart(1310)
  await resident(ui,id)
  assert.equal((await read()).actors[id].project.steps.length,1)
  assert.match(await text('.rsProof'),/第9天.*没有练成/)
  await jump(13382)
  assert.match(await text('.rsProof'),/第9天.*没练成.*第10天 07:02.*老城广场/)
  await goalShot(ui,'retry')
  await talk(ui,'goalResult')
  assert.match(await latest(ui),/07:02.*喝水/)
  await ui.shot('retry-chat')
}
async function twice(ui){
  const {text,jump,read}=ui
  await jump(3295)
  await resident(ui,'gpt')
  assert.match(await text('.rsProof'),/又下雨.*没去老城广场.*家里整理/)
  assert.equal((await read()).actors.gpt.goal.last.place,'home')
  await goalShot(ui,'home')
  const key='gpt.r3295',item='[data-post-key="'+key+'"]'
  await ui.tap('[data-person-feed=gpt]')
  assert.match(await text(item),/整理了「广场短跑」的资料/)
  await ui.tap(item+' [data-reply=""]')
  await ui.el('#mmDraft').fill(L.practice)
  await ui.tap('#mmForm [type=submit]')
  assert.match(E.moments.view(await read(),key).comments.at(-1).text,/06:55.*整理了/)
  await ui.el(item).scrollIntoViewIfNeeded()
  await ui.shot('home-post')
  await ui.tap(item+' [data-rs-origin]')
  await ui.tap('[data-rs-ask=post]')
  assert.match(await latest(ui),/整理了「广场短跑」的资料/)
  await ui.shot('home-follow')
}
function marked(pick){
  const id='gpt',s=single(id).read(2320,[],{seed:2})
  yes(s,id,'books')
  meetUp(s,id,pick)
  return active(id,s.now,E.save(s,true))
}
async function branch(ui,route){
  const {text,jump,read}=ui
  await jump(11881)
  await resident(ui,'gpt')
  assert.equal((await read()).actors.gpt.project.route,route)
  assert.match(await text('.rsGoal'),route?/广场短跑.*换个角度/s:/操场四圈.*标了起跑点/s)
  await goalShot(ui,route?'plaza':'track')
  await jump(11942)
  const s=await read(),a=s.actors.gpt
  assert.equal(a.goal.last.place,route?'plaza':'track')
  assert.equal(G.view(s,'gpt').proof,a.project.steps.at(-1).event)
  await talk(ui,'goalResult')
  await follow(ui,'goalWhy')
  assert.match(await latest(ui),route?/换个角度/:/起跑点/)
  await ui.shot(route?'plaza-chat':'track-chat')
}
async function track(ui){await branch(ui,0)}
async function plaza(ui){await branch(ui,1)}
async function downgrade(ui){
  const {el,text,tap,read}=ui,before=await read()
  const file=fs.readFileSync(path.resolve(__dirname,'../build/goal-boundaries/resaved.json'),'utf8')
  await el('body').evaluate((_,data)=>window.bayImport(data),file)
  assert.match(await text('#dialog'),/只剩占位提示.*无法恢复原话/)
  await el('#dialog').screenshot({path:path.join(dir,'bay-goals-downgrade.png')})
  await tap('#dialog [data-action=close]')
  const after=await read()
  assert.equal(E.save(before,true),E.save(after,true))
  assert.equal(E.missingTalk(after),false)
}
async function outing(ui){
  const {el,text,read,tap}=ui,before=await read()
  const file=fs.readFileSync(path.resolve(__dirname,'../build/goal-boundaries/outing-v28.json'),'utf8')
  await el('body').evaluate((_,data)=>window.bayImport(data),file)
  assert.match(await text('#dialog'),/导入 v28/)
  assert.equal(await el('#accept').count(),1)
  assert.equal(E.save(before,true),E.save(await read(),true))
  await el('#dialog').screenshot({path:path.join(dir,'bay-goals-outing.png')})
  await tap('#accept')
  assert.ok((await read()).commands.some(c=>c.spoken))
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const flows=[[opening,rawAll()],[booking,active('claude')],[later,active('claude')],[shift,active('shen')],
    [rain,active('gpt',11040)],[twice,active('gpt',1100,single('gpt').file(1100,[],{seed:6}))],
    [track,marked(0)],[plaza,marked(1)],[downgrade,rawAll(11041)]]
  if(fs.existsSync(path.resolve(__dirname,'../build/goal-boundaries/outing-v28.json')))
    flows.push([outing,rawAll()])
  else console.log('SKIP outing: run goal_boundaries with an available v28 snapshot')
  const names=process.argv.slice(2)
  if(names.some(id=>!flows.some(([fn])=>fn.name===id)))throw Error('流程名无效')
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  const failed=[]
  try{
    for(const [fn,input] of flows){
      if(names.length&&!names.includes(fn.name))continue
      try{await run(browser,fn,input,'goals')}catch(error){failed.push(fn.name);console.error(error)}
    }
  }finally{await browser.close()}
  if(failed.length)throw Error('未通过 '+failed.join(' / '))
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
