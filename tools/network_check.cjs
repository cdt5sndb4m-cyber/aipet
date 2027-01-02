'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {run,dir}=require('./plan_check.cjs')
const {E,all,press,advance}=require('./resident_samples.cjs')
const fs=require('node:fs')
function fixture(t,on=true){
  const s=all(1100,[],{seed:1})
  for(const op of ['mood','career','giving','buddies','shareDay','inspire','clubs',...(on?['connectFriends']:[])])
    press(s,{type:'friendLife',op,id:'qwen'})
  advance(s,t)
  E.real.resume(s)
  E.real.setPace(s,'pause')
  return E.save(s,true)
}
function controls({tap,go,read,el,shot}){
  const op=name=>tap('[data-mm-club='+name+']')
  return {
    open:async()=>{
      await tap('#phone')
      await go('moments')
      await tap('[data-tab-feed=clubs]')
      await op('network')
    },
    wait:async t=>{
      await tap('header .clock')
      await tap('#gameTime [data-wait-till="'+t+'"]')
      assert.equal((await read()).now,t)
    },
    capture:async(name,q)=>{
      await el(q).evaluate(e=>e.scrollIntoView({block:'center'}))
      assert.deepEqual(await el('#phList').evaluate(root=>[root,...root.querySelectorAll('.mmTabs,.mmNetwork,.mmClubLog,.mmClubPeople button,.mmAsk button')]
        .filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.className)),[])
      await shot(name)
    },
    ask:async(id,kind)=>{
      await el('#mmContact').selectOption(id)
      await tap('[data-net-ask='+kind+']')
    },
    op
  }
}
const last='#phLog .phBubble:last-child'
async function introduction(ui){
  const {open,wait,capture,op,ask}=controls(ui)
  const {tap,el,text,go,read,dims,shot}=ui
  const saved=suffix=>el('body').evaluate((_,k)=>localStorage.getItem('aipet.bay.v1'+k),suffix)
  await dims(320,568)
  await open()
  assert.match(await text('.mmShared'),/v44.*0.21.54.*含私聊/)
  await capture('upgrade','.mmShared')
  await op('clubList')
  const raw=await saved('')
  assert.equal(JSON.parse(raw).version,43)
  await op('network')
  await op('connectFriends')
  assert.equal(await saved('.before44'),raw)
  assert.equal(JSON.parse(await saved('')).version,44)
  assert.equal(await el('[data-net-row=intro]').count(),0)
  await go('close')
  await wait(1110)
  await el('body').page().reload()
  assert.equal((await read()).network.trip.type,'intro')
  await open()
  assert.match(await text('.mmLive'),/在路上/)
  assert.equal(await el('[data-net-row=intro]').count(),0)
  await go('close')
  await wait(1170)
  await open()
  assert.match(await text('[data-net-row=intro]'),/小格.*图书馆.*小克和小谷/)
  await capture('intro','[data-net-row=intro]')
  await ask('claude','mutual')
  assert.match(await text(last),/小格介绍我认识了小谷/)
  await shot('memory')
  await go('close')
  await open()
  await op('pauseNetwork')
  assert.equal((await read()).network.active,false)
  await op('connectFriends')
  assert.equal(await saved('.before44'),raw)
  await go('close')
  await tap('#settings')
  await tap('[data-action=preNetwork]')
  assert.match(await text('#dialog'),/不能把 v44 转为旧版/)
  await tap('#accept')
  assert.equal((await read()).network,undefined)
  await tap('#settings')
  await tap('[data-action=restore]')
  assert.match(await text('#dialog'),/这份 v44 存档需要 0.21.55/)
  await tap('#accept')
  assert.equal((await read()).network.active,true)
  await tap('#settings')
  await tap('[data-action=dropNetwork]')
  await tap('[data-action=clearNetwork]')
  assert.equal(await saved('.before44'),null)
  assert.equal(JSON.parse(await saved('')).version,44)
}
async function mixer(ui){
  const {open,wait,capture}=controls(ui)
  const {tap,el,text,go,shot}=ui
  await open()
  assert.match(await text('.mmLive'),/已到齐.*两圈联谊/)
  assert.equal(await el('[data-net-row=joint]').count(),0)
  await go('close')
  await wait(11120)
  await open()
  assert.match(await text('[data-net-row=joint]'),/猜拳社.*散步队.*打平/)
  await capture('joint','[data-net-row=joint]')
  await tap('[data-net-row=joint] [data-net-person=gpt]')
  assert.match(await text(last),/小鲸.*聚到了一起.*打平/)
  await shot('round')
}
async function disagreement(ui){
  const {open,wait,ask,capture}=controls(ui)
  const {text,go,shot}=ui
  await open()
  await ask('yuanbao','reaction')
  assert.match(await text(last),/扫兴/)
  await shot('difference')
  await go('close')
  await wait(27020)
  await wait(27080)
  await open()
  assert.match(await text('[data-net-row=agree]'),/商量后改为一起聊创作/)
  assert.doesNotMatch(await text('.mmClubLog'),/扫兴|失落|舒坦/)
  await capture('change','[data-net-row=agree]')
  await ask('yuanbao','reaction')
  assert.match(await text(last),/一起聊创作.*舒坦/)
  await shot('compromise')
}
async function secondChance(ui){
  const {open,ask}=controls(ui)
  const {text,go,shot}=ui
  await open()
  assert.doesNotMatch(await text('.mmClubLog'),/失落|遗憾/)
  await ask('wenwen','reaction')
  assert.match(await text(last),/没轮到我/)
  await go('close')
  await open()
  await ask('claude','reaction')
  assert.match(await text(last),/留了位置/)
  await shot('included')
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    await run(browser,introduction,fixture(1100,false),'network')
    await run(browser,mixer,fixture(11060),'network')
    await run(browser,disagreement,fixture(26960),'network')
    await run(browser,secondChance,fixture(27840),'network')
  }finally{await browser.close()}
}
module.exports={controls,last}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
