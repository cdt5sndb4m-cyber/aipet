'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {run,dir}=require('./plan_check.cjs')
const {E,all,press,advance}=require('./resident_samples.cjs')
function fixture(t,on=true){
  const s=all(1100,[],{seed:1})
  for(const op of ['mood','career','giving','buddies','shareDay','inspire','clubs','connectFriends','opinions',...(on?['memoir']:[])])
    press(s,{type:'friendLife',op,id:'qwen'})
  advance(s,t)
  E.real.resume(s)
  E.real.setPace(s,'pause')
  return E.save(s,true)
}
function controls({tap,el,go,text}){
  const open=async(id,peer)=>{
    await tap('#phone')
    await go('talk')
    await tap('.phRow[data-id="'+id+'"]')
    await go('resident')
    if(peer)await el('#rsStoryPeer').selectOption(peer)
    await el(peer?'.rsMemoir':'.rsBuddies').evaluate(e=>e.scrollIntoView({block:'start'}))
  }
  const op=name=>tap('[data-rs-buddies='+name+']')
  const ask=async(name,pattern)=>{
    await op(name)
    assert.match(await text('#phLog .phBubble:last-child'),pattern)
  }
  return {open,ask,op}
}
async function backup(ui){
  const {open,ask,op}=controls(ui)
  const {tap,el,read,go,dims,text,shot}=ui
  const saved=suffix=>el('body').evaluate((_,k)=>localStorage.getItem('aipet.bay.v1'+k),suffix)
  await dims(320,568)
  await open('claude')
  await op('storyPreview')
  assert.match(await text('.rsMemoir'),/v46.*0.21.57.*私聊/)
  await shot('backup')
  const raw=await saved('')
  assert.equal(JSON.parse(raw).version,45)
  await op('memoir')
  assert.equal(await saved('.before46'),raw)
  assert.equal(JSON.parse(await saved('')).version,46)
  await op('pauseMemoir')
  assert.equal((await read()).memoir.active,false)
  await op('memoir')
  assert.equal(await saved('.before46'),raw)
  await el('#rsStoryPeer').selectOption('gpt')
  await ask('askStory',/小格介绍我认识了小谷/)
  await go('close')
  await tap('#settings')
  await tap('[data-action=preMemoir]')
  assert.match(await text('#dialog'),/不能把 v46 转为旧版/)
  await tap('#accept')
  assert.equal((await read()).memoir,undefined)
  await tap('#settings')
  await tap('[data-action=restore]')
  assert.match(await text('#dialog'),/这份 v46 存档需要 0.21.58/)
  await tap('#accept')
  assert.equal((await read()).memoir.active,true)
  await tap('#settings')
  await tap('[data-action=dropMemoir]')
  await tap('[data-action=clearMemoir]')
  assert.equal(await saved('.before46'),null)
}
async function revisit(ui){
  const {open,ask,op}=controls(ui)
  await ui.dims(320,568)
  await open('tangli','yuanbao')
  assert.match(await ui.text('.rsEcho'),/故地重游.*老城广场.*多亏你帮了我/s)
  await ui.shot('revisit')
  await op('pastStory')
  assert.match(await ui.text('.rsMemoir ol'),/初识.*第一次帮忙/s)
  await ask('askAid',/第18天.*金铃.*帮了我/)
  await ui.shot('aid')
}
async function reunion(ui){
  const {open,ask}=controls(ui)
  await open('claude','grok')
  assert.match(await ui.text('.rsEcho'),/久别重逢.*隔了8天/s)
  await ui.shot('reunion')
  await ask('askStory',/小格先开了口.*便利店/)
}
async function anniversary(ui){
  const {open,ask}=controls(ui)
  await open('chengxi','wandeng')
  assert.match(await ui.text('.rsEcho'),/相遇纪念.*大学图书馆.*第2天.*码头/s)
  await ui.shot('anniversary')
  await ask('askStory',/纪念日.*第一次说上话/)
}
async function repair(ui){
  const {open,ask,op}=controls(ui)
  await open('claude','doubao')
  await op('pastStory')
  assert.match(await ui.text('.rsMemoir ol'),/闹别扭.*说开了.*合册/s)
  await ui.el('.rsMemoir ol').evaluate(e=>e.scrollIntoView({block:'center'}))
  await ui.shot('pages')
  await ask('askRepair',/没听我讲完.*我们和好了/)
  await ui.shot('repair')
}
async function main(){
  require('node:fs').mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    for(const [path,t] of [[backup,1160],[reunion,12780],[revisit,35370],[anniversary,42610],[repair,48060]])
      await run(browser,path,fixture(t,path!==backup),'memoir')
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
