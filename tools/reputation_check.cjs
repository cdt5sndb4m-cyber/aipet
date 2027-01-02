'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {run,dir}=require('./plan_check.cjs')
const {controls,last}=require('./network_check.cjs')
const {E,all,press,advance}=require('./resident_samples.cjs')
function fixture(t,on=true){
  const s=all(1100,[],{seed:1})
  for(const op of ['mood','career','giving','buddies','shareDay','inspire','clubs','connectFriends',...(on?['opinions']:[])])
    press(s,{type:'friendLife',op,id:'qwen'})
  advance(s,t)
  E.real.resume(s)
  E.real.setPace(s,'pause')
  return E.save(s,true)
}
async function ask(ui,id,peer,pattern,shot){
  const {open,capture}=controls(ui)
  await open()
  await ui.el('#mmContact').selectOption(id)
  assert.deepEqual(await ui.el('#mmPeer').evaluate((el,id)=>[document.getElementById('mmContact').value,
    el.value!==id,Array.from(el.options).filter(x=>x.disabled).map(x=>x.value)],id),[id,true,[id]])
  await ui.el('#mmPeer').selectOption(peer)
  if(shot==='unknown')await capture('pick','.mmOpinion')
  await ui.tap('[data-net-ask=opinion]')
  assert.match(await ui.text(last),pattern)
  await ui.shot(shot)
  await ui.go('close')
}
async function backup(ui){
  const {open,op,capture}=controls(ui)
  const {tap,el,text,read,dims,go}=ui
  const saved=suffix=>el('body').evaluate((_,k)=>localStorage.getItem('aipet.bay.v1'+k),suffix)
  await dims(320,568)
  await open()
  await op('opinionsPreview')
  assert.match(await text('#phList'),/v45.*0.21.55.*含私聊/)
  await capture('backup','[data-mm-club=opinions]')
  const raw=await saved('')
  await op('opinions')
  assert.equal(await saved('.before45'),raw)
  assert.equal(JSON.parse(await saved('')).version,45)
  await op('pauseOpinions')
  assert.equal((await read()).reputation.active,false)
  await op('opinions')
  assert.equal(await saved('.before45'),raw)
  await go('close')
  await ask(ui,'grok','tangli',/还没有足够/,'unknown')
  await tap('#settings')
  await tap('[data-action=preOpinions]')
  assert.match(await text('#dialog'),/不能把 v45 转为旧版/)
  await tap('#accept')
  assert.equal((await read()).reputation,undefined)
  await tap('#settings')
  await tap('[data-action=restore]')
  assert.match(await text('#dialog'),/这份 v45 存档需要 0.21.56/)
  await tap('#accept')
  assert.equal((await read()).reputation.active,true)
  await tap('#settings')
  await tap('[data-action=dropOpinions]')
  await tap('[data-action=clearOpinions]')
  assert.equal(await saved('.before45'),null)
  assert.equal(JSON.parse(await saved('')).version,45)
}
async function twoViews(ui){
  await ask(ui,'grok','tangli',/棠梨没赶上.*先约别人/,'miss')
  await ask(ui,'claude','tangli',/棠梨张罗了联谊/,'host')
}
async function heard(ui){
  await ask(ui,'grok','yuanbao',/小谷介绍.*金铃组织的联谊/,'tip')
}
async function returned(ui){
  await ask(ui,'grok','tangli',/没等到她.*棠梨张罗了联谊/,'return')
}
async function main(){
  require('node:fs').mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    await run(browser,backup,fixture(1100,false),'reputation')
    await run(browser,heard,fixture(24320),'reputation')
    await run(browser,twoViews,fixture(79760),'reputation')
    await run(browser,returned,fixture(81920),'reputation')
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
