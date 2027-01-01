// Run after pack_world.py. Each view opens the client with a disposable replay.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const K=require('./film_samples.cjs'),F=require('../World/faces')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version),baseline=process.argv.includes('--baseline')
const url=pathToFileURL(path.join(root,'build/world/index.html')).href
const key='aipet.bay.v1',errors=[]
const avatar={...K.begin[0],...F.starter()}
const shot=async(p,name,locator=p)=>{
  await p.evaluate(async()=>{
    await document.fonts.ready
    const sources=new Set(Array.from(document.querySelectorAll('image'),im=>im.getAttribute('href')))
    await Promise.all([...sources].filter(s=>s?.endsWith('.png')).map(src=>{
      const img=new Image()
      img.src=src
      return img.decode()
    }))
    await new Promise(done=>setTimeout(done,215))
  })
  await locator.screenshot({path:path.join(dir,'bay-'+(baseline?'before-':'')+name+'.png'),animations:'disabled'})
}
async function open(browser,t,width=1280,height=832,commands=[avatar]){
  const raw=K.save(t,commands,1,26)
  const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width,height},reducedMotion:'reduce',hasTouch:width<500})
  p.setDefaultTimeout(30000)
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('页面尝试连接网络')})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,100))})
  await p.clock.setFixedTime(new Date(JSON.parse(raw).wallTime+1000))
  await p.addInitScript(([key,raw])=>localStorage.setItem(key,raw),[key,raw])
  await p.goto(url)
  assert.equal(await p.evaluate(()=>BayScenery.ready),true)
  return p
}
const close=p=>p.locator('#dialog [data-action=close]').first().click()
async function survey(browser){
  const p=await open(browser,790)
  await shot(p,'quay-day')
  await p.locator('[data-action=neighbors]').click()
  assert.equal(await p.locator('#crewList .folkCard[data-npc]').count(),20)
  await shot(p,'new-crew')
  await close(p)
  await p.locator('[data-action=rename]').first().click()
  await shot(p,'voyager')
  await p.locator('#avatar [data-page="2"]').click()
  const tones=await p.locator('#avatar [name=skin]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')))
  console.log('Skin palette',tones)
  if(!baseline)assert.deepEqual(tones,F.skinNames)
  await shot(p,'visage')
  await p.locator('#avatar [data-page="1"]').click()
  await shot(p,'wind-hair')
  await p.locator('#avatar [data-page="0"]').click()
  await p.locator('#avatar [data-outfit="3"]').click()
  await shot(p,'festive')
  await close(p)
  await p.locator('#directory').click()
  await shot(p,'painted-atlas')
  await close(p)
  await p.locator('#fold').click()
  await shot(p,'boulevard')
  await p.close()
  const night=await open(browser,1201)
  await shot(night,'quay-night')
  await night.close()
  const small=await open(browser,790,390,844)
  await shot(small,'waterfront-390')
  await small.locator('#directory').click()
  for(const n of [1,5,7]){
    await small.locator('[data-ward="'+n+'"]').click()
    assert.equal(await small.locator('.atlasZones button').count(),8)
  }
  await shot(small,'district-390')
  await small.close()
}
async function sheets(browser){
  const p=await open(browser,790)
  for(const [kind,cols,w,h] of [['lineup',6,248,301],['styles',5,244,296],['faces',8,180,157],['blink',8,180,157],['hair',6,211,185]]){
    const height=await p.evaluate(({kind,cols,w,h})=>{
      const F=BayFaces,T=BayTailor,C=BayCity,B=BayFolk
      const view=document.getElementById('stand')||document.body.appendChild(document.createElement('div'))
      view.id='stand'
      view.style.cssText='position:fixed;inset:0 auto auto 0;display:grid;grid-template-columns:repeat('+cols+','+w+'px);z-index:10000'
      const cells=[]
      const cell=(s,i)=>{
        const c=(i+Math.floor(i/cols))%2?'#d3e6e4':'#f9edd9'
        cells.push('<div style="width:'+w+'px;height:'+h+'px;overflow:hidden;background:linear-gradient(135deg,#fffaf2,'+c+')">'+s.replace('<svg ','<svg width="100%" height="100%" ')+'</div>')
      }
      const player=(values,coat=2)=>({id:'player',coat,look:{...F.starter().look,...values}})
      if(kind==='lineup'){
        const rows=[player({}),{id:'npc1',...F.staffLook(1)},BayIdentity.local({id:'gpt'}),
          {id:'npc5',...F.staffLook(5)},player({hair:5,frame:0,color:6,skin:2,clip:2,bottom:5,hem:4,shoes:1,dye:4},3),BayIdentity.local({id:'shen'}),
          ...[0,2,3,4,8,13].map(i=>({id:'npc'+i,...F.staffLook(i)}))]
        rows.forEach((person,i)=>cell(F.draw(person),i))
      }else if(kind==='styles'||kind==='hair'){
        for(let i=0;i<(kind==='hair'?18:15);i++){
          const frame=Math.floor(i/5)%3
          const person=player({frame,skin:i%5,hair:i%9,iris:i%6,color:i%8,clip:kind==='hair'?0:i%5,
            brow:i%4,shape:i%3,eye:[0,2,3,1][i%4],bottom:frame?[0,2][i%2]:[1,5,3][i%3],hem:[2,4,6][i%3],dye:i%8},i%4)
          cell(F.draw(person,kind==='hair'),i)
        }
      }else{
        const people=[]
        for(let i=0;i<32;i++){
          const person={id:'city'+i,...C.appearance(i)}
          people[B.design(person,false).index]=person
        }
        people.forEach((person,i)=>{
          const art=F.draw(person,false,a=>a.atHead(a.head),true,false)
          cell(art.replace('0 0 100 122','24 -2 52 45'),i)
        })
      }
      view.innerHTML=cells.join('')
      if(kind==='blink')for(const e of view.querySelectorAll('[data-attention],[data-speech]')){
        e.style.display='inline'
        const strip=e.querySelector('image')
        strip.style.cssText+=';animation:none;transform:translateX(-'+(e.hasAttribute('data-attention')?6*208:84)+'px)'
      }
      return Math.ceil(cells.length/cols)*h
    },{kind,cols,w,h})
    await p.setViewportSize({width:cols*w,height})
    await shot(p,'art-'+kind)
  }
  await p.close()
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    if(!process.argv.includes('--sheets'))await survey(browser)
    if(!process.argv.includes('--survey'))await sheets(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
