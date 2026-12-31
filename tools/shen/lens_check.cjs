// Compare silhouettes in the offline mirror. The large painting should be
// sharper, while heel, shoulder, gaze and raised hand follow the atlas clock.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const root=path.resolve(__dirname,'../..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const studio=pathToFileURL(path.join(root,'tools/character_studio.html')).href
const next=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
async function newPage(browser,options={}){
  const p=await browser.newPage({viewport:{width:1080,height:906},...options})
  const errors=[]
  p.on('pageerror',err=>{console.error(err.message);errors.push(err.stack)})
  p.on('console',msg=>{if(msg.text().startsWith('BayWalkDetail:'))console.log(msg.text().slice(0,180))})
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,180))})
  return {p,errors}
}
async function proof(p,name){
  await p.screenshot({path:path.join(dir,'bay-shen-detail-'+name+'.png')})
}
async function prepare(p){
  await p.goto(studio)
  await p.locator('#stage [data-stride]').waitFor()
  await p.evaluate(async()=>{
    const src=Array.from(document.querySelectorAll('#stage image'),el=>el.getAttribute('href'))
    await Promise.all(src.map(file=>{const i=new Image();i.src=file;return i.decode()}))
  })
}
async function ready(p){
  await p.evaluate(next)
  await p.waitForFunction(()=>document.querySelector('#stage [data-stride]')?.style.opacity==='0'&&
    document.querySelector('#stage foreignObject canvas')?.width>=350,null,{timeout:12500})
  const margin=await p.evaluate(()=>{
    const canvas=document.querySelector('#stage canvas')
    const a=canvas.getBoundingClientRect(),b=canvas.closest('figure').getBoundingClientRect()
    return [b.left-a.left,b.top-a.top,a.right-b.right,a.bottom-b.bottom]
  })
  assert.ok(margin.every(n=>n>=0&&n<4),JSON.stringify(margin))
}
async function compare(p,label){
  const s=p.locator('#stage')
  const take=async enabled=>{
    await p.evaluate(enabled=>{
      const el=document.querySelector('#stage [data-stride]')
      el.style.opacity=enabled?'0':'1'
      document.querySelector('#stage foreignObject').style.visibility=enabled?'visible':'hidden'
    },enabled)
    return (await s.screenshot()).toString('base64')
  }
  const plain=await take(false),live=await take(true)
  const score=await p.evaluate(async ([a,b])=>{
    async function sample(s){
      const i=new Image();i.src='data:image/png;base64,'+s;await i.decode()
      const c=document.createElement('canvas')
      c.width=i.width;c.height=i.height
      const g=c.getContext('2d')
      g.drawImage(i,0,0)
      const {data}=g.getImageData(0,0,i.width,i.height)
      const mask=new Uint8Array(i.width*i.height)
      let x=0,y=0,n=0,detail=0
      for(let k=0;k<mask.length;k++){
        const u=k*4
        if(data[u]<38&&data[u+1]>211&&data[u+2]>211)continue
        mask[k]=1
        x+=k%i.width;y+=Math.floor(k/i.width);n++
        if(k%i.width>=2&&mask[k-2]&&mask[k-1])detail+=Math.abs(data[u+1]-2*data[u-3]+data[u-7])
      }
      return {mask,n,x:x/n,y:y/n,detail:detail/n}
    }
    const u=await sample(a),v=await sample(b)
    let changed=0
    for(let i=0;i<u.mask.length;i++)if(u.mask[i]!==v.mask[i])changed++
    return {coverage:v.n/v.mask.length,delta:changed/u.n,distance:Math.hypot(u.x-v.x,u.y-v.y),sharpness:v.detail/u.detail}
  },[plain,live])
  return {label,...score}
}
async function run(browser){
  fs.mkdirSync(dir,{recursive:true})
  const {p,errors}=await newPage(browser)
  const loaded=[]
  p.on('request',r=>{if(/shen-(lens|view-.*)\.js$/.test(r.url()))loaded.push(r.url().split('/').pop())})
  await prepare(p)
  await p.evaluate(()=>{
    // Count base-level uploads, excluding mipmaps and framebuffer memory.
    const proto=WebGL2RenderingContext.prototype,upload=proto.texImage2D
    let bytes=0
    proto.texImage2D=function(...args){
      const img=args.at(-1)
      bytes+=4*(args.length===6?img.width*img.height:args[3]*args[4])
      return upload.apply(this,args)
    }
    window.sentPixels=()=>{const n=bytes;bytes=0;return n}
  })
  await p.locator('#pause').click()
  assert.deepEqual(loaded,[],'full body must remain on the map atlas')
  await p.locator('#angles [value="0"]').click()
  await p.locator('#lens [value=neck]').click()
  await ready(p)
  assert.deepEqual(loaded.sort(),['shen-lens.js','shen-view-forward.js','shen-view-profile.js','shen-view-salute.js','shen-view-turnright.js'])
  // Pick a reproducible open-eye hold and keep the real CSS clock.
  await p.evaluate(()=>{
    for(const a of document.querySelector('#stage').getAnimations({subtree:true})){
      const {delay}=a.effect.getTiming()
      a.currentTime=delay+80
    }
  })
  await ready(p)
  await proof(p,'front')
  const art=await p.addStyleTag({content:'#stage{background:#00ffff!important}#lens,figcaption{visibility:hidden}'})
  const scores=[]
  for(let i=0;i<24;i++){
    await p.evaluate(i=>{
      BayMotion.orient(document.querySelector('#stage [data-stride]'),BayMotion.headingAt(i),false)
      document.getElementById('joints').click()
    },i)
    await ready(p)
    const bytes=await p.evaluate(()=>window.sentPixels())
    scores.push({...await compare(p,i*15),bytes})
  }
  await art.evaluate(el=>el.remove())
  await p.locator('#angles [value="2"]').click()
  await ready(p)
  await proof(p,'side')
  await p.locator('#lens [value=waist]').click()
  await ready(p)
  await proof(p,'waist')
  await p.locator('#lens [value=neck]').click()
  await p.locator('#angles [value="0"]').click()
  await ready(p)
  await p.locator('#greet').click()
  await p.waitForSelector('#stage [data-greet] image',{state:'attached'})
  await p.locator('#pause').click()
  await p.waitForFunction(()=>document.querySelector('#stage [data-greet] image').onload===null)
  await p.evaluate(next)
  await p.evaluate(()=>{
    const all=document.querySelector('#stage').getAnimations({subtree:true})
    const gait=all.find(a=>a.animationName==='shen-stride')
    const {delay,duration}=gait.effect.getTiming()
    const heel=Math.ceil((gait.currentTime-delay)/duration-1/12)
    const advance=delay+heel*duration+1650-gait.currentTime
    for(const a of all)a.currentTime+=advance
  })
  await p.waitForSelector('#stage [data-waving]',{state:'attached'})
  await ready(p)
  await proof(p,'wave')
  const matte=await p.addStyleTag({content:'#stage{background:#00ffff!important}#lens,figcaption{visibility:hidden}'})
  const hand=await compare(p,'wave')
  assert.ok(hand.delta<.05&&hand.distance<4,JSON.stringify(hand))
  await matte.evaluate(el=>el.remove())
  await p.locator('#lens [value=full]').click()
  assert.equal(await p.locator('#stage foreignObject').count(),0)
  assert.equal(await p.locator('#stage [data-stride]').evaluate(el=>el.style.opacity),'')
  const worst=scores.reduce((a,b)=>a.delta>b.delta?a:b)
  const detail=scores.reduce((a,b)=>a+b.sharpness,0)/scores.length
  fs.writeFileSync(path.join(dir,'bay-shen-detail-metrics.json'),JSON.stringify(scores))
  console.log('angles',scores.length,'average fine detail ratio',detail,'worst silhouette',worst)
  assert.deepEqual(errors,[])
  assert.equal(scores.length,24)
  for(const q of scores){
    assert.ok(q.coverage>.15&&q.coverage<.96,JSON.stringify(q))
    assert.ok(q.delta<.05&&q.distance<4,JSON.stringify(q))
  }
  assert.ok(detail>1.08)
  const peak=Math.max(...scores.map(s=>s.bytes))
  console.log('Base texture uploads in MiB',scores.map(s=>(s.bytes/1048576).toFixed(2)).join(' '))
  assert.ok(peak>0&&peak<10*1048576,'Check unused texture space: '+peak)
  assert.equal(new Set(loaded.filter(url=>url.startsWith('shen-view-'))).size,11)
  // An interrupted turn, phone rotation and a lost GPU must never leave
  // the old painting in front of a different actor or hide both layers.
  await p.locator('#lens [value=neck]').click()
  await p.evaluate(()=>{
    const a=document.querySelector('#stage [data-stride]')
    for(let i=0;i<12;i++)BayMotion.orient(a,BayMotion.headingAt(i),false)
    document.querySelector('#angles button[value="-2"]').click()
  })
  await ready(p)
  await p.setViewportSize({width:390,height:844})
  await p.waitForFunction(()=>document.querySelector('#stage foreignObject canvas')?.width<420)
  await ready(p)
  await proof(p,'mobile')
  await p.locator('#stage canvas').evaluate(c=>{
    const ext=c.getContext('webgl2').getExtension('WEBGL_lose_context')
    if(ext)ext.loseContext()
    else c.dispatchEvent(new Event('webglcontextlost'))
  })
  await p.waitForFunction(()=>!document.querySelector('#stage foreignObject')&&
    document.querySelector('#stage [data-stride]').style.opacity==='')
  await p.locator('#lens [value=waist]').click()
  await ready(p)
  await p.selectOption('#who','player')
  await p.waitForFunction(()=>!document.querySelector('#stage foreignObject'))
  assert.deepEqual(errors,[])
  console.log('Interrupted turn, resizing, GPU loss, recovery, actor change passed')
  await p.close()
}
async function fallback(browser){
  const {p,errors}=await newPage(browser,{reducedMotion:'reduce'})
  await p.addInitScript(()=>{
    const ordinary=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(id,...args){
      return id==='webgl2'?null:ordinary.call(this,id,...args)
    }
  })
  await prepare(p)
  await p.locator('#lens [value=neck]').click()
  await p.waitForFunction(()=>!!window.BayWalkDetail)
  await p.evaluate(next)
  const actor=p.locator('#stage [data-stride]')
  assert.equal(await actor.evaluate(el=>el.style.opacity),'')
  assert.equal(await p.locator('#stage foreignObject').count(),0)
  assert.ok(await p.locator('#pause').isDisabled())
  await p.selectOption('#who','player')
  assert.equal(await p.locator('#stage foreignObject').count(),0)
  assert.deepEqual(errors,[])
  console.log('WebGL unavailable, reduced motion, switching actors passed')
  await p.close()
}
async function missing(browser){
  const {p,errors}=await newPage(browser)
  await p.route('**/shen-view-midturn.js',route=>route.fulfill({contentType:'application/javascript',body:'/* unavailable */'}))
  await prepare(p)
  await p.locator('#pause').click()
  const warning=p.waitForEvent('console',{predicate:m=>m.text().includes('BayWalkDetail: Missing walk image midturn')})
  await p.locator('#lens [value=neck]').click()
  await warning
  assert.equal(await p.locator('#stage [data-stride]').evaluate(el=>el.style.opacity),'')
  assert.equal(await p.locator('#stage foreignObject').count(),0)
  await p.locator('#angles [value="0"]').click()
  await p.locator('#lens [value=waist]').click()
  await ready(p)
  assert.deepEqual(errors,[])
  console.log('Unavailable pose keeps the original, another angle can recover')
  await p.close()
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await run(browser);await fallback(browser);await missing(browser)}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
