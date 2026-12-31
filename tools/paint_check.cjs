// Use bundled art in a private browser, frozen at game time. The in-game
// room, the shop cutaway and the printed photo must use the same backdrop.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const K=require('./film_samples.cjs')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const url=pathToFileURL(path.join(root,'build/world/index.html')).href
const key='aipet.bay.v1',errors=[],baseline=process.argv.includes('--baseline')
const saveName=name=>path.join(dir,'bay-'+(baseline?'before-':'')+name+'.png')
async function open(browser,minute,width=1216,height=820,cmds=[K.begin[0]],seed=1){
  const save=K.save(minute,cmds,seed),time=JSON.parse(save).wallTime
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<=500,reducedMotion:'reduce'})
  p.setDefaultTimeout(14000)
  p.on('pageerror',e=>errors.push(e.stack||e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url())})
  await p.clock.setFixedTime(new Date(time+2000))
  await p.addInitScript(([k,s])=>localStorage.setItem(k,s),[key,save])
  await p.goto(url)
  await p.evaluate(()=>window.BayScenery?.ready)
  await p.evaluate(()=>document.fonts.ready)
  return p
}
async function shot(p,name){
  await p.evaluate(async()=>{
    const images=new Set([...document.querySelectorAll('image')].map(e=>e.getAttribute('href')))
    await Promise.all([...images].filter(Boolean).map(src=>{const img=new Image();img.src=src;return img.decode()}))
  })
  await p.screenshot({path:saveName(name),animations:'disabled'})
}
async function visit(p,id,door){
  await p.evaluate(id=>{
    const link=document.querySelector('.front[data-site="'+id+'"]')
    if(!link)throw Error('Address missing: '+id)
    link.dispatchEvent(new MouseEvent('click',{bubbles:true}))
  },id)
  const d=p.locator('#dialog')
  await d.locator('.room').first().waitFor()
  if(door)await d.locator('#door').selectOption(door)
  assert.ok(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1),id)
  return d
}
async function album(page,sites,name){
  const details=await page.evaluate(([list,k])=>{
    const C=BayCity,E=BayWorld,s=E.load(localStorage.getItem(k)).state
    let frame=document.getElementById('plates')
    if(!frame){
      frame=document.createElement('div')
      frame.id='plates'
      frame.style.cssText='position:fixed;inset:0;display:grid;grid-template-columns:repeat(2,600px);grid-template-rows:repeat(3,320px);padding:8px;gap:8px;background:#243d3d;z-index:10000'
      document.body.append(frame)
    }
    frame.replaceChildren()
    return list.map(([id,door])=>{
      const dinner=id==='supper'
      const z=C.zones[2]
      const site=id==='bazaar'?z.market:id==='orchard'?z.orchard:dinner?'z2r5b6':id
      const b=C.sites[site],room=C.doors[door]||b.rooms[0]
      const el=document.createElement('div')
      el.className='room';el.style.cssText='width:600px;height:320px;margin:0'
      if(dinner){
        const town=E.create(1,0,0,0)
        E.daily.setup(town);E.advance(town,2509)
        const rows=E.groceries.local(town,2,false)
        const cast=[rows[11],rows[16]].map(p=>({state:p,name:p.name,art:st=>BayView.walker(p,st)}))
        el.innerHTML=BayVenue.render(b,2509%1440,false,null,cast,0)
      }else el.innerHTML=BayStorefront.interior(s,b,room,false).scene
      frame.append(el)
      return [site,el.querySelector('[data-wall]')?.dataset.wall,el.querySelectorAll('[data-stock]').length,
        el.querySelectorAll('[data-task="dine"]').length,el.querySelectorAll('[data-fixture=stove]').length]
    })
  },[sites,key])
  await shot(page,name)
  console.log(name,details.map(r=>r.join(':')).join(' '))
  return details
}
async function photographs(page){
  await page.evaluate(k=>{
    const s=BayWorld.load(localStorage.getItem(k)).state
    const id='shen',player=s.player,dress=BayWorld.dressing.current(s,id)
    const frame=document.getElementById('plates')
    frame.replaceChildren()
    for(const site of ['boli92','zhonglou9','tushu12'])for(const time of [806,1206]){
      const b=BayCity.sites[site],stock=time===806?12:0
      const pic={id,player,site,time,stock,sky:'晴',wall:0,...dress}
      const room=document.createElement('div')
      room.innerHTML='<button class="photoWindow" style="width:600px;height:320px">'+BayAlbum.print(s,pic).html+'</button>'
      const snapshot=room.querySelector('.photoScene')
      const compare=document.createElement('div')
      compare.innerHTML=BayStorefront.interior(s,b,b.rooms[0],false,true).scene
      if(snapshot.querySelector('[data-wall]').dataset.wall!==compare.querySelector('[data-wall]').dataset.wall)
        throw Error('Wrong album wall at '+site)
      if(snapshot.querySelectorAll('[data-fixture=shelf]').length!==1||
         +snapshot.querySelector('[data-fixture=shelf]').dataset.units!==stock||
         !snapshot.querySelector('.worktop')||snapshot.querySelector('.tenant'))
        throw Error('Photo should show the stock and the counter without present-day staff')
      frame.append(room)
    }
  },key)
  await shot(page,'photos')
}
async function rooms(browser){
  const p=await open(browser,806,1224,992)
  const home=await album(p,[['boli88','boli88_2102'],['boli88','boli88_2101'],['zhonglou9'],['boli92'],['bazaar'],['supper']],'rooms')
  const work=await album(p,[['heishi12'],['tushu12'],['beike6'],['zhonglou13'],['boli66'],['dengshou5']],'shops')
  const city=await album(p,[['tushu16'],['boli100'],['xingang74'],['orchard'],['zhonglou17'],['chaoxi11']],'venues')
  if(!baseline){
    assert.notEqual(home[0][1],home[1][1])
    assert.equal(home[0][4]+home[1][4],0)
    assert.equal(home[2][2],6)
    assert.equal(home[5][3],2)
    assert.equal(home[5][4],1)
    assert.equal(new Set(work.slice(0,4).map(r=>r[1])).size,4)
    assert.ok(city[0][1]&&city[1][1]&&city[2][1])
    await photographs(p)
  }
  await p.close()
  const night=await open(browser,1206,1224,992)
  await album(night,[['boli88','boli88_2102'],['boli88','boli88_2101'],['zhonglou9'],['boli92'],['bazaar'],['dengshou5']],'rooms-night')
  await night.close()
  for(const [width,height] of [[320,568],[390,844],[1024,740]]){
    const page=await open(browser,806,width,height)
    for(const id of ['boli88','boli92','zhonglou9']){
      const d=await visit(page,id,id==='boli88'?'boli88_2102':null)
      if(width!==320)await shot(page,'visit-'+id+'-'+width)
      await d.locator('[data-action=close]').first().click()
    }
    await page.close()
  }
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await rooms(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
