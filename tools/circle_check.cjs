// Browser proof of the real family letter, private topics, introductions
// and 栖信 groups. Uses only synthetic progress and an isolated profile.
'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {visit}=require('./whisper_samples.cjs'),E=require('../World/session')
const root=path.resolve(__dirname,'..')
const url=pathToFileURL(path.resolve(root,process.env.BAY_WORLD||'build/world','index.html')).href
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version),key='aipet.bay.v1'
const {steps,file}=visit('gpt')
const meet=(time,id)=>({type:'introduce',time,id}),goTo=(time,place)=>({type:'depart',time,site:E.city.venues[place]})
const commands=[steps[0],{time:1,type:'sisters'},goTo(375,'pier'),meet(460,'wenwen'),
  goTo(470,'books'),meet(585,'qianqian'),meet(586,'qwen'),meet(587,'claude'),goTo(590,'plaza'),meet(650,'gpt'),
  goTo(651,'light'),meet(709,'grok'),goTo(710,'books'),meet(770,'glm'),meet(875,'wenxin'),goTo(880,'cafe'),meet(940,'kimi')]
const all=file(950,[],{version:23,commands})
const errors=[]
async function proof(browser,width,height,sample,check){
  const mobile=width<600
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    reducedMotion:width===320?'reduce':'no-preference'})
  p.setDefaultTimeout(25000)
  const el=sel=>p.locator(sel)
  const tap=sel=>mobile?el(sel).first().tap():el(sel).first().click()
  const go=(d,id)=>tap('#handset [data-go="'+d+'"]'+(id?'[data-id="'+id+'"]':''))
  const read=()=>p.evaluate(k=>localStorage.getItem(k),key)
  const shot=async(name,sel='#handset')=>{
    const node=el(sel)
    const bounds=await node.evaluate(el=>{
      const box=el.getBoundingClientRect()
      return {inView:box.x>=-1&&box.y>=-1&&box.right<=innerWidth+1&&box.bottom<=innerHeight+1,
        fit:[el,...el.querySelectorAll('#phList,.phGroupPart,#phReplies,.familyRoutes,.circlePage')].every(e=>e.scrollWidth<=e.clientWidth+1)}
    })
    assert.deepEqual(bounds,{inView:true,fit:true},name)
    await node.screenshot({path:path.join(dir,'bay-circle-'+width+'-'+name+'.png')})
  }
  try{
    p.on('pageerror',err=>errors.push(err.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await p.clock.setFixedTime(new Date(JSON.parse(sample).wallTime))
    await p.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[key,sample])
    await p.goto(url)
    await tap('#phone')
    await check({p,el,tap,go,read,shot,width})
    console.log(width,check.name,'OK')
  }catch(e){
    await p.screenshot({path:path.join(dir,'bay-circle-'+width+'-error.png')}).catch(()=>{})
    throw e
  }finally{await p.close()}
}
async function letter({el,tap,go,read,shot}){
  await go('talk')
  await go('groups')
  await go('group','fans')
  assert.equal(await el('.phGroupPart').count(),0)
  await shot('before')
  await go('family')
  await shot('letter','#dialog')
  const before=JSON.parse(await read()).commands
  await tap('[data-welcome-sisters]')
  const moved=JSON.parse(await read())
  assert.equal(moved.version,23)
  assert.deepEqual(moved.commands.map(c=>c.type),[...before.map(c=>c.type),'sisters'])
  await shot('moved','#dialog')
  await tap('#dialog [data-person=qwen]')
  await tap('#panel [data-circle=qwen]')
  assert.match(await el('#dialog').innerText(),/二妹[\s\S]+小妹/)
  await shot('sisters','#dialog')
  await tap('[data-text-friend=qwen]')
  await el('#phDraft').fill('你有几个妹妹？')
  await tap('#phCompose button')
  await el('#phLog').getByText(/两个妹妹。二妹叫小千千/).waitFor()
  await shot('qwen')
  await go('home')
  await go('people')
  assert.equal(await el('.phRow').count(),1)
}
async function groups({p,el,tap,go,read,shot,width}){
  await go('talk')
  await go('groups')
  await shot('groups')
  const ids=['fans','moon','run','ink']
  const before=E.save(E.load(await read()).state)
  for(const id of ids){
    await go('group',id)
    assert.equal(await el('.phGroupSpeech').count(),3)
    await shot(id)
    if(id==='fans'){
      await go('profile','qianqian')
      assert.match(await el('#phList').innerText(),/小千千/)
      await go('back')
      assert.equal(await el('.phGroupSpeech').count(),3)
    }
    for(let round=0;round<3;round++){
      assert.equal(await el('#handset .groupPrint').count(),0)
      assert.equal(await el('#phReplies button').count(),2)
      const answer='#phReplies [data-pick="'+((round+Number(width===390))%2)+'"]'
      const text=await el(answer).innerText()
      await tap(answer)
      assert.equal(await el('#phList .phMe').count(),round+1)
      assert.ok((await el('#phList .phMe').last().innerText()).includes(text))
      if(round===0)await shot(id+'-answer')
      if(round<2)await tap('#phReplies [data-pick=next]')
    }
    assert.equal(await el('#phReplies button').count(),0)
    const archive=await read()
    await tap('#handset [data-print-group="'+id+'"]')
    const frame=el('.groupFrame[open]')
    await frame.locator('img').evaluate(i=>i.decode())
    assert.equal(await frame.locator('img').evaluate(i=>i.naturalWidth),1536)
    await shot(id+'-art','.groupFrame')
    const lines=new Set()
    const peers=E.groups.catalog().find(g=>g.id===id).members
    for(const peer of peers){
      await tap('[data-voice="'+peer+'"]')
      assert.equal(await frame.locator('[aria-pressed=true]').first().getAttribute('data-voice'),peer)
      lines.add(await frame.locator('p').innerText())
    }
    assert.equal(lines.size,peers.length)
    assert.ok([...lines].every(line=>!line.includes('undefined')))
    await tap('.groupFrame [data-zoom]')
    assert.ok(await frame.locator('section').evaluate(e=>e.scrollWidth>e.clientWidth))
    await tap('.groupFrame [data-exit]')
    assert.equal(await read(),archive)
    await go('back')
  }
  const stored=await read(),local=JSON.parse(stored)
  assert.equal(local.version,24)
  assert.equal(local.commands.filter(c=>c.type==='group').length,ids.length*5)
  assert.equal(E.save(E.load(stored).state),before)
  await p.reload()
  await tap('#phone')
  await go('talk')
  await go('groups')
  await go('group','fans')
  assert.equal(await el('.phGroupPart').count(),3)
  assert.equal(await el('#phList .phMe').count(),3)
  await shot('reopened')
  await go('home')
  await go('album')
  assert.equal(await el('#dialog .groupPrint').count(),4)
  await tap('#dialog [data-print-group=moon]')
  await tap('.groupFrame [data-next]')
  assert.match(await el('.groupFrame img').getAttribute('src'),/scene-group-run/)
  await tap('.groupFrame [data-prev]')
  assert.match(await el('.groupFrame img').getAttribute('src'),/scene-group-moon/)
  await p.keyboard.press('Escape')
  await el('.groupFrame').waitFor({state:'hidden'})
  await tap('#dialog [data-action=close]')
  assert.equal(await read(),stored)
  await tap('#phone')
  await go('people')
  await go('profile','glm')
  await go('circle','glm')
  assert.match(await el('#dialog').innerText(),/小月.*好姐妹|小月是我的好姐妹/)
  await shot('friends','#dialog')
  await tap('#dialog [data-circle=kimi]')
  assert.match(await el('#dialog').innerText(),/小谱是我的好姐妹/)
  await tap('#dialog [data-text-friend=kimi]')
  await tap('#phQuick [data-line="给我留块月亮"]')
  await tap('#phQuick [data-line="我吃脆的"]')
  assert.match(await el('#phLog').innerText(),/小谱咬了一口/)
  await shot('kimi')
  for(const [id,q,a,pattern] of [['gpt','今天跑不动了','你先偷看了',/愿赌服输/],['claude','书读到哪儿了','先别翻页',/自己拿定主意/]]){
    await go('home')
    await go('people')
    await go('profile',id)
    await go('thread',id)
    await tap('#phQuick [data-line="'+q+'"]')
    await tap('#phQuick [data-line="'+a+'"]')
    assert.match(await el('#phLog').innerText(),pattern)
    await shot(id)
  }
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined})
  try{
    await proof(b,320,568,visit('qwen').file(),letter)
    for(const [w,h] of [[390,844],[320,568],[1280,768]])await proof(b,w,h,all,groups)
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
