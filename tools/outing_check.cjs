// Run against pack_world.py's client in a fresh, offline browser context.
// Each file is built from commands. Never read the local game profile.
'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {file,initial,first,introduced,encounter}=require('./outing_samples.cjs')
const E=require('../World/session')
const root=path.resolve(__dirname,'..')
const ver=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=process.env.BAY_CHECKS||path.join(root,'build/checks',ver)
const url=pathToFileURL(path.resolve(root,process.env.BAY_WORLD||'build/world','index.html')).href
const action=(k,key='')=>'#handset [data-outing="'+k+'"]'+(key?'[data-key="'+key+'"]':'')
const key='aipet.bay.v1'
const read=page=>page.evaluate(k=>localStorage.getItem(k),key)
const restored=async page=>E.load(await read(page)).state
async function layout(page,label,save=true){
  await page.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('dialog[open] img:not([loading=lazy])')).map(el=>el.decode().catch(()=>{}))))
  const failures=await page.evaluate(()=>{
    const d=document.querySelector('dialog[open]#handset'),list=d.querySelector('#phList,.phDesk')
    const b=d.getBoundingClientRect()
    const errors=[]
    if(b.left<-.5||b.top<-.5||b.bottom>innerHeight+1||b.right>innerWidth+1)errors.push('outside viewport')
    for(const el of [list,...d.querySelectorAll('.otView,.otPanel,.otLines,.otJourney,.otRow,.otEntry,.otBtn,.phLinks,button[data-outing]')]){
      if(el.offsetWidth&&el.scrollWidth>el.clientWidth+2)errors.push([el.className,el.innerText.slice(0,24),el.scrollWidth,el.clientWidth])
    }
    for(const el of d.querySelectorAll('img:not([loading=lazy])'))if(!el.naturalWidth)errors.push(el.getAttribute('src'))
    const h=d.querySelector('.otHead')
    if(h&&h.nextElementSibling&&h.getBoundingClientRect().bottom>h.nextElementSibling.getBoundingClientRect().top+.5)
      errors.push('overlapping title')
    return errors
  })
  assert.deepEqual(failures,[],label+' / '+JSON.stringify(failures))
  if(save)await page.screenshot({path:path.join(dir,'bay-outing-'+label+'.png')})
}
async function run(browser,profile,width,test,low=false){
  const mobile=width<750
  const page=await browser.newPage({viewport:{width,height:width===320?568:mobile?844:768},isMobile:mobile,hasTouch:mobile,offline:true,
    reducedMotion:low?'reduce':'no-preference'})
  page.setDefaultTimeout(7500)
  const errors=[]
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url())})
  const click=q=>page.locator(q).first()[mobile?'tap':'click']()
  const tap=(op,id)=>click(action(op,id))
  const snap=(name,save=true)=>layout(page,name+'-'+width,save)
  try{
    await page.clock.setFixedTime(new Date(JSON.parse(profile).wallTime))
    await page.addInitScript(([file,key])=>localStorage.setItem(key,file),[profile,key])
    await page.goto(url,{timeout:30000})
    await click('#phone')
    const result=await test({page,click,tap,snap})
    assert.deepEqual(errors,[])
    return result
  }catch(e){
    console.error(await page.locator('dialog[open]').allTextContents().then(v=>v.map(x=>x.replace(/\s+/g,' ').slice(0,190))))
    throw e
  }finally{await page.close()}
}
async function solve(page,click){
  const puzzle=page.locator('#outingPuzzle')
  await page.locator('#outingPuzzle[data-state=play]').waitFor()
  for(let step=0;step<6;step++){
    if(await puzzle.getAttribute('data-state')==='won')break
    await click('#outingPuzzle [data-op=hint]')
    const hints=await puzzle.locator('[data-cue]').evaluateAll(l=>l.map(x=>x.dataset.tile))
    assert.equal(hints.length,2)
    for(const i of hints)await click('#outingPuzzle [data-tile="'+i+'"]')
    await page.locator('#outingPuzzle:not([data-moving]):is([data-state=play],[data-state=won])').waitFor()
  }
  await page.locator('#outingPuzzle[data-state=won]').waitFor()
  await click('#outingPuzzle [data-op=done]')
}
async function gift({page,click,tap,snap}){
  await snap('desk')
  const previous=await read(page)
  const images=new Set()
  const image=r=>{if(r.url().endsWith('.png'))images.add(r.url().split('/').at(-1))}
  page.on('request',image)
  await tap('open')
  await snap('calendar')
  page.off('request',image)
  // Browsing the list must not load full portraits or every poster.
  const tiles=await page.locator('.otRow .otTile image').evaluateAll(rows=>rows.map(x=>x.getAttribute('href')))
  assert.equal(tiles.length,E.outings.stories.length*2)
  assert.deepEqual([...new Set(tiles)],['cast_tiles.png'])
  assert.deepEqual([...images].filter(x=>/_idle\.png$|_angles\.png$|^scene-outing-(?!moon\.png$)/.test(x)),[])
  await tap('pair','moon')
  await snap('friends')
  assert.equal(await page.locator('.outingFigure').count(),2)
  assert.equal(await page.locator(action('reply')).count(),0)
  assert.equal(await page.locator(action('note')).count(),0)
  await click('#handset [data-go=back]')
  await tap('pair','thread')
  assert.equal(await page.locator('#handset [data-go=family]').count(),1)
  await click('#handset [data-go=back]')
  assert.equal(await read(page),previous)
  await tap('puzzle','moon')
  await solve(page,click)
  const solved=await restored(page)
  assert.ok(solved.player.keepsakes.solved.moon.easy)
  assert.ok(!solved.outings)
  await tap('puzzle','moon')
  await solve(page,click)
  assert.equal((await restored(page)).commands.length,solved.commands.length)
  await tap('pin','moon')
  await snap('wall')
  assert.equal(E.outings.wallpaper(await restored(page)),'moon')
  await click('#handset [data-mm-wallpaper]')
  await snap('picker')
  assert.equal(await page.locator('.mmWalls [aria-pressed=true]').count(),1)
  await click('#handset [data-wall-choice=""]')
  assert.equal(E.outings.wallpaper(await restored(page)),'')
  await click('#handset [data-mm-wallpaper]')
  await tap('pin','moon')
  await click('#handset [data-mm-wallpaper]')
  await click('#handset [data-wall-choice="life.gpt"]')
  const s=await restored(page)
  assert.equal(E.outings.wallpaper(s),'')
  assert.equal(s.player.moments.wall,'life.gpt')
  console.log('gift, preview, replay, two wallpapers ok')
}
async function prefer({page,click,tap,snap}){
  await click('#handset [data-go=people]')
  await click('#handset [data-go=profile][data-id=gpt]')
  await tap('pair','clock')
  await snap('preview')
  await tap('note','clock')
  assert.equal((await restored(page)).player.keepsakes.notes.clock.pick,0)
  await tap('erase','clock')
  assert.ok(!(await restored(page)).player.keepsakes.notes.clock)
  await click(action('note','clock')+'[data-pick="1"]')
  await tap('prefer','clock')
  const s=await restored(page)
  assert.equal(s.outings.trip?.at,first.at)
  assert.equal(s.player.keepsakes.notes.clock.pick,1)
  await snap('journey')
  await click('#handset [data-go=home]')
  await click('#handset [data-go=plan]')
  await tap('open')
  await snap('next')
  await tap('pause')
  const file=await read(page),after=E.load(file).state
  assert.equal(after.outings.active,false)
  assert.equal(after.outings.trip?.serial,1)
  console.log('personal page, note, departure and pause ok')
  return JSON.parse(file).commands.slice(3)
}
async function live({page,tap,snap,click},how){
  await tap('open')
  await tap('pair','clock')
  await snap('conversation-'+how)
  assert.equal(await page.locator('.outingFigure').count(),2)
  const before=await restored(page)
  assert.ok(E.outings.live(before))
  if(how==='note'){
    assert.equal(await page.locator(action('reply')).count(),0)
    assert.equal(before.player.keepsakes.answers[1].how,'note')
  }else{
    await click(action('reply','clock')+'[data-pick="1"]')
    assert.equal((await restored(page)).player.keepsakes.answers[1].how,how)
    await snap('answer-'+how)
  }
  await click(action('part')+'[data-part=lines]')
  assert.equal(await page.locator('.otLines p').count(),4)
  await click(action('part')+'[data-part=reply]')
  assert.equal(await page.locator('.otLines p').count(),2)
  const file=JSON.parse(await read(page))
  if(how==='here'){
    await tap('visit','clock')
    assert.ok(!await page.locator('#handset').isVisible())
    await page.locator('.outingPair[data-company=clock]').first().waitFor()
    await page.screenshot({path:path.join(dir,'bay-outing-room.png')})
  }
  console.log('live',how,'ok')
  return file.commands.slice(3)
}
async function friends({page,tap,snap,click},key){
  await tap('open')
  await tap('pair',key)
  const s=await restored(page),r=s.outings.trip
  assert.ok(E.outings.live(s))
  assert.equal(r.key,key)
  const participants=()=>page.locator('.outingFigure').evaluateAll(rows=>rows.map(el=>el.dataset.member))
  assert.deepEqual(await participants(),r.ids)
  assert.equal(await page.locator('.otLines p').count(),4)
  const how=key==='tide'?'phone':'here'
  await snap(key+'-talk')
  await click(action('reply',key)+'[data-pick="0"]')
  assert.deepEqual(await participants(),r.ids)
  assert.equal((await restored(page)).player.keepsakes.answers[r.serial].how,how)
  assert.equal(await page.locator('.otLines p').count(),2)
  await snap(key+'-reply')
  console.log(key,r.ids.join(' + '),how,'ok')
}
async function past({page,tap,snap,click},participated){
  await tap('open')
  await tap('book')
  await snap('album')
  assert.equal(await page.locator('.otPhotoRow .otTile').count(),2)
  assert.equal(await page.locator('.otPhotoRow img').count(),0)
  const previous=await read(page)
  await tap('pair','clock')
  const s=await restored(page)
  const r=E.outings.record(s,1),v=E.outings.view(s,r)
  assert.equal(!!v.answer,participated)
  assert.ok((await page.locator('.otLetter').innerText()).includes(v.ending.comment))
  assert.equal(await page.locator(action('reply')).count(),0)
  assert.equal(await read(page),previous)
  await snap('replay-'+(participated?'reply':'solo'))
  await page.locator('.otLetter').scrollIntoViewIfNeeded()
  await snap('letter-'+(participated?'reply':'solo'))
  await tap('puzzle','clock')
  await solve(page,click)
  await tap('pin','clock')
  assert.equal(E.outings.wallpaper(await restored(page)),'clock')
  await snap('clock-wall')
  console.log('past',participated,'ok')
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const only=process.argv[2]
    if(!only||only==='gift')await run(b,file(),320,gift)
    if(!only||only==='friends')for(const key of ['ink','thread','tide','moon']){
      await run(b,encounter(key),390,x=>friends(x,key))
    }
    if(!only||only==='day'){
      const more=await run(b,file(first.since,[introduced]),390,prefer)
      await run(b,file(first.at+1,more),320,x=>live(x,'note'),true)
    }
    if(!only||only==='room'){
      const after=await run(b,file(first.at+1,initial),390,x=>live(x,'here'))
      await run(b,file(first.end+1,after),390,x=>past(x,true))
    }
    if(!only||only==='remote'){
      const more=[...initial,{type:'depart',time:831,id:'player',site:E.city.venues.pier}]
      await run(b,file(first.at+1,more),1280,x=>live(x,'phone'))
      await run(b,file(first.end+1,initial),320,x=>past(x,false),true)
    }
  }finally{await b.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
