'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {run,dir}=require('./plan_check.cjs')
const {E,all,press,advance}=require('./resident_samples.cjs')
const fs=require('node:fs')
function fixture(t,on=true){
  const s=all(1100,[],{seed:1})
  for(const op of ['mood','career','giving','buddies','shareDay','inspire',...(on?['clubs']:[])])
    press(s,{type:'friendLife',op,id:'qwen'})
  advance(s,t)
  E.real.resume(s)
  E.real.setPace(s,'pause')
  return E.save(s,true)
}
function controls({tap,go,read,el,shot}){
  return {
    open:async()=>{
      await tap('#phone')
      await go('moments')
      await tap('[data-tab-feed=clubs]')
    },
    wait:async t=>{
      await tap('header .clock')
      await tap('#gameTime [data-wait-till="'+t+'"]')
      assert.equal((await read()).now,t)
    },
    capture:async(name,q)=>{
      await el(q).evaluate(e=>e.scrollIntoView({block:'center'}))
      assert.deepEqual(await el('#phList').evaluate(root=>[root,...root.querySelectorAll('.mmTabs,.mmTabs button,.mmClub,.mmClub button,.mmClubLog')]
        .filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.className)),[])
      await shot(name)
    },
    op:name=>tap('[data-mm-club='+name+']')
  }
}
async function invitation(ui){
  const {open,wait,capture,op}=controls(ui)
  const {tap,el,text,go,read,dims}=ui
  const saved=suffix=>el('body').evaluate((_,k)=>localStorage.getItem('aipet.bay.v1'+k),suffix)
  await dims(320,568)
  await open()
  await op('preview')
  assert.match(await text('.mmShared'),/v43.*0.21.52.*含私聊/)
  await capture('upgrade','.mmShared')
  await op('back')
  const raw=await saved('')
  assert.equal(JSON.parse(raw).version,42)
  await op('preview')
  await op('clubs')
  assert.equal(await saved('.before43'),raw)
  assert.equal(JSON.parse(await saved('')).version,43)
  assert.equal(await el('.mmClub').count(),0)
  await go('close')
  await wait(1920)
  await wait(1980)
  await open()
  assert.match(await text('[data-club-kind=play]'),/小千邀请了小问问/)
  await capture('invite','[data-club-kind=play]')
  await go('close')
  for(const t of [2040,2100,2160,2220,2230])await wait(t)
  await open()
  assert.match(await text('[data-club-kind=play]'),/3 人.*小问问想约大家/s)
  await tap('[data-club-person=wenwen]')
  assert.match(await text('#phLog .phBubble:last-child'),/我来张罗.*还没跟大家/)
  await go('close')
  await open()
  await op('pauseClubs')
  assert.equal((await read()).clubs.active,false)
  await op('clubs')
  assert.equal(await saved('.before43'),raw)
  await go('close')
  await tap('#settings')
  await tap('[data-action=preClubs]')
  assert.match(await text('#dialog'),/不能把 v43 转为旧版/)
  await tap('#accept')
  assert.equal((await read()).clubs,undefined)
  await tap('#settings')
  await tap('[data-action=restore]')
  assert.match(await text('#dialog'),/这份 v43 存档需要 0.21.53/)
  await tap('#accept')
  assert.equal((await read()).clubs.active,true)
  await tap('#settings')
  await tap('[data-action=dropClubs]')
  await tap('[data-action=clearClubs]')
  assert.equal(await saved('.before43'),null)
  assert.equal(JSON.parse(await saved('')).version,43)
}
async function meetup(ui){
  const {open,wait,capture}=controls(ui)
  const {tap,el,text,go,read,dims,shot}=ui
  await wait(10966)
  await el('body').page().reload()
  const trip=(await read()).clubs.trip
  assert.equal(trip.ids.length,3)
  assert.equal(trip.met,undefined)
  await wait(10976)
  await open()
  assert.match(await text('[data-club-kind=play]'),/已到齐/)
  assert.doesNotMatch(await text('[data-club-kind=play]'),/胜出/)
  await capture('together','[data-club-kind=play]')
  await go('close')
  await wait(11036)
  await dims(320,568)
  await open()
  assert.match(await text('[data-club-kind=play]'),/已聚 1 次.*小问问胜出/s)
  await capture('result','[data-club-kind=play]')
  await tap('[data-club-person=wenwen]')
  assert.match(await text('#phLog .phBubble:last-child'),/我出了石头.*小问问胜出/)
  await shot('recall')
}
async function goodbye(ui){
  const {open,capture}=controls(ui)
  const {tap,text,shot}=ui
  await open()
  await capture('leave','[data-club-exit=claude]')
  assert.doesNotMatch(await text('.mmClubLog'),/三两个人|没腾出时间|拉开一点/)
  await tap('[data-club-exit=claude]')
  assert.match(await text('#phLog .phBubble:last-child'),/三两个人/)
  await shot('private')
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    await run(browser,invitation,fixture(1100,false),'clubs')
    await run(browser,meetup,fixture(10956),'clubs')
    await run(browser,goodbye,fixture(49447),'clubs')
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
