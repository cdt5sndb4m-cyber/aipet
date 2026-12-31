// Measure the visible throat through actual layered SVG masks. Test colour is
// applied to the existing skin paths only after the unmodified proof has been
// captured. This keeps the real head, collar, motion and overlap in the test.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const url=pathToFileURL(path.join(root,'build/world/index.html')).href
const before=process.argv.includes('--baseline'),sweep=process.argv.includes('--sweep')
const crowd=process.argv.includes('--crowd')
const signature=process.argv.includes('--signature')
const profile=process.argv.includes('--profiles')
const label='bay-collars-'+(crowd?'crowd-':signature?'signature-':profile?'profiles-':'')+(before?'before-':'')
if([crowd,signature,profile].filter(Boolean).length>1)throw new Error('Select only one group of outfits')
// Include broad and sloping jaws, the three frames, a uniform and the old extremes.
const examples=[0,74,104,170,176,62,164,200,218,286,7,77,179,35,36,66,108,138,159,87]
const geometry=profile?{rows:4,cols:5,k:6,w:252,h:216,examples}:
  {rows:signature?2:5,cols:signature?8:6,k:9,w:216,h:162}
async function build(page,start,mode){
  return page.evaluate(async({start,geometry,mode,signature})=>{
    const F=BayFaces,T=BayTailor,M=BayMotion,grid=document.getElementById('swatches')
    const cast=Object.values(BayCatalog.characters).map(p=>BayIdentity.local(p))
    const people=[]
    // Keep each resident's own top. Switching just the shoes exercises
    // the separate painted collar even for a complete mail uniform.
    if(signature){
      for(const p of cast){
        const [coat,bottom]=T.signature(p.id)
        people.push(T.fit(p,{coat,bottom,shoes:3},F))
      }
    }else{
      for(let i=0;i<32;i++)people.push({id:'city'+i,...BayCity.appearance(i)})
      for(const [i,n] of BayCity.staff.entries())people.push({id:n.id,...F.staffLook(i)})
      for(let i=0;i<4;i++)people.push({id:'supply'+i,...F.staffLook(i)})
      for(let frame=0;frame<3;frame++)for(let shape=0;shape<3;shape++)for(let coat=0;coat<6;coat++){
        people.push({id:'player',coat,look:{...F.wardrobe,frame,shape,bottom:2,skin:(coat+frame+shape)%5,hair:(coat+frame)%6}})
      }
      for(const [i,p] of cast.entries())for(let coat=0;coat<6;coat++){
        people.push(T.fit(p,{...F.wardrobe,frame:(i+coat)%3,coat,bottom:2},F))
      }
      // The next three districts rotate four wardrobes through all 32 heads.
      for(let i=32;i<128;i++)people.push({id:'city'+i,...BayCity.appearance(i)})
    }
    grid.replaceChildren()
    const list=geometry.examples?geometry.examples.map(i=>people[i]):people
    const chunk=list.slice(start,start+geometry.rows*geometry.cols),items=[]
    for(const [i,p] of chunk.entries()){
      const n=geometry.examples?.[start+i]??start+i
      const box=document.createElement('figure')
      const state={...(mode==='seated'?{task:'dine'}:mode==='walk'?{mode}:mode==='idle'?{task:'wait'}:{task:'chat',partner:'npc1'}),
        left:!!(n%2)}
      box.innerHTML=M.draw(p,state,true)
      const svg=box.firstElementChild
      const y=mode==='seated'?52:36
      svg.setAttribute('viewBox',geometry.examples?'29 '+(y-18)+' 42 36':'38 '+(y-9)+' 24 18')
      const kind=svg.querySelector('[data-neckline],[data-collar]')?.dataset
      const name=kind?.neckline||kind?.collar||'original'
      const title=n+' '+p.id+' '+name
      const text=document.createElement('small')
      text.textContent=title
      box.append(text)
      grid.append(box)
      items.push({id:p.id,n,kind:name})
    }
    const files=new Set(Array.from(grid.querySelectorAll('image'),el=>el.getAttribute('href')))
    await Promise.all([...files].map(async file=>{
      const img=new Image();img.src=file;await img.decode()
    }))
    return {items,total:list.length}
  },{start,geometry,mode,signature})
}
async function pause(page,at,mark){
  await page.evaluate(({at,mark})=>{
    const grid=document.getElementById('swatches')
    grid.classList.toggle('mark',mark)
    for(const a of grid.getAnimations({subtree:true})){
      a.pause()
      const t=a.effect.getTiming()
      a.currentTime=t.delay+t.duration*at
    }
  },{at,mark})
}
async function inspect(page,items,tag){
  const png=await page.screenshot()
  const readings=await page.evaluate(async({image,items,geometry})=>{
    const pic=new Image();pic.src='data:image/png;base64,'+image
    await pic.decode()
    const c=document.createElement('canvas')
    c.width=pic.width;c.height=pic.height
    const g=c.getContext('2d')
    g.drawImage(pic,0,0)
    const pixels=g.getImageData(0,0,c.width,c.height).data
    const {k,w,h,cols}=geometry
    const boxes=document.querySelectorAll('#swatches figure')
    return items.map((item,i)=>{
      const cx=i%cols*w+w/2,cy=Math.floor(i/cols)*h+h/2
      const box=boxes[i]
      const head=box.querySelector(':is(.bay-head,.bay-glance):has(.figure-head)')
      const shadow=box.querySelector('[data-jaw-shadow]')
      // Leaning while standing moves a narrow throat sideways more than
      // a full unit. Sample inside the actual joint and follow that sway.
      const joint=shadow?new DOMPoint(50,36).matrixTransform(shadow.getScreenCTM()):{x:cx,y:cy}
      let area=0,span=0,sky=0,wide=0
      for(let y=cy-5*k;y<cy+7*k;y++){
        let row=0
        for(let x=cx-6*k;x<=cx+6*k;x++){
          const p=(y*c.width+x)*4
          if(pixels[p]>190&&pixels[p+1]<64&&pixels[p+2]>132)row++
          if(Math.abs(x-joint.x)<k&&Math.abs(y-joint.y)<2*k&&pixels[p]<55&&pixels[p+1]>216&&pixels[p+2]>216)sky++
        }
        area+=row
        if(row>=k*.75)span++
        wide=Math.max(wide,row)
      }
      const round=n=>Math.round(n*100)/100
      let drift=null
      if(head&&shadow){
        const a=head.getScreenCTM(),b=shadow.getScreenCTM()
        drift=0
        for(const p of [new DOMPoint(50,36),new DOMPoint(54,39)]){
          const u=p.matrixTransform(a),v=p.matrixTransform(b)
          drift=Math.max(drift,Math.hypot(u.x-v.x,u.y-v.y))
        }
      }
      // The centerline misses holes at the sides, behind a tilted head.
      const back={wool:[896,633,922,642],flyer:[310,17,338,27],rain:[307,28,341,37]}[item.kind]
      let rimSky=null
      if(back){
        const [x1,y1,x2,y2]=back
        const m=box.querySelector('[data-neckline]').getScreenCTM()
        rimSky=0
        for(let v=y1;v<=y2;v++)for(let u=x1;u<=x2;u++){
          const x=Math.floor(m.a*u+m.c*v+m.e),y=Math.floor(m.b*u+m.d*v+m.f)
          if(x<cx-w/2||x>=cx+w/2||y<cy-h/2||y>=cy+h/2)throw Error('Collar outside its viewport')
          const p=4*(c.width*y+x)
          if(pixels[p]<65&&pixels[p+1]>212&&pixels[p+2]>212)rimSky++
        }
      }
      return {...item,area:round(area/k/k),span:round(span/k),wide:round(wide/k),sky,rimSky,drift}
    })
  },{image:png.toString('base64'),items,geometry})
  if(readings.some(row=>row.sky||row.rimSky||row.kind!=='original'&&!row.area)){
    // Keep the failed render, even if the next composited frame recovers.
    fs.writeFileSync(path.join(dir,label+tag+'-failed.png'),png)
    await page.evaluate(()=>new Promise(requestAnimationFrame))
    await page.screenshot({path:path.join(dir,label+tag+'-next.png')})
  }
  return readings
}
async function run(browser){
  fs.mkdirSync(dir,{recursive:true})
  const {cols,rows,w,h}=geometry
  const page=await browser.newPage({viewport:{width:cols*w,height:rows*h}})
  const errors=[],data=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.setDefaultTimeout(120000)
  await page.addInitScript(()=>{window.setInterval=()=>0})
  await page.goto(url)
  await page.evaluate(({cols,w,h})=>{
    for(const el of document.querySelectorAll('dialog[open]'))el.close()
    const grid=document.createElement('div')
    grid.id='swatches'
    document.body.append(grid)
    const style=document.createElement('style')
    style.textContent='main,header{display:none!important}#swatches{position:fixed;z-index:99999;inset:0;background:#00ffff;display:grid;grid-template-columns:repeat('+cols+','+w+'px);grid-auto-rows:'+h+'px}'+
      '#swatches figure{position:relative;overflow:hidden;margin:0}#swatches figure>svg{width:100%;height:100%;display:block}'+
      '#swatches small{position:absolute;bottom:0;left:0;background:#172223;color:white;font:12px monospace;padding:1px 4px}'+
      '#swatches.mark path[fill^="url(#bay-throat-"]{fill:#ff00df!important}'+
      '#swatches.mark [data-jaw-shadow]{opacity:0!important}'+
      '#swatches.mark g[filter]:has(path[fill^="url(#bay-throat-"]){filter:none!important}'
    document.head.append(style)
  },geometry)
  const poses=crowd?{idle:[.28,.74,.28]}:sweep?{chat:[0,.046,.153,.226,.248,.579,.712,.811,.92],idle:[.28,.74],walk:[0,.25,.5,.75]}:{chat:[0]}
  if(sweep&&!crowd)poses.seated=[0,.25,.5,.75]
  const phases=Object.values(poses).flat()
  for(const [mode,times] of Object.entries(poses)){
    // Exercise repeated mounts of the most heavily dyed player outfits.
    // Include the first painted idle frame after replacing every SVG.
    for(let round=0;;round++){
      const start=crowd?60:round*cols*rows
      const {items,total}=await build(page,start,mode)
      if(crowd&&round===0){
        await pause(page,.28,false)
        await page.screenshot({path:path.join(dir,label+'plain.png')})
      }
      if(mode==='chat'||signature||profile){
        await pause(page,0,false)
        if(profile)await page.locator('#swatches').evaluate(el=>el.style.background='#e8ddc9')
        await page.screenshot({path:path.join(dir,label+(signature||profile?mode:start)+'.png')})
        if(profile)await page.locator('#swatches').evaluate(el=>el.style.background='')
      }
      for(const [sample,at] of times.entries()){
        await pause(page,at,true)
        const tag=mode+'-'+round+'-'+sample
        for(const row of await inspect(page,items,tag))data.push({...row,mode,at})
      }
      if(crowd?round===19:start+items.length===total)break
    }
  }
  const painted=data.filter(r=>r.kind!=='original')
  const spans=painted.map(r=>r.span)
  const misses=data.filter(r=>r.sky)
  const rims=data.filter(r=>r.rimSky!==null)
  const holes=rims.filter(r=>r.rimSky)
  if(rims.length)console.log(rims.length,'knit and raincoat backs,',holes.length,'with holes')
  const vanished=painted.filter(r=>r.area===0)
  const blocked=painted.filter(r=>r.mode==='chat'&&r.at===0&&r.span<1)
  const drift=painted.filter(r=>r.drift==null||r.drift>.04)
  console.log('Shadow tracking',drift.length,'missing or displaced, max deviation',Math.max(...painted.map(r=>r.drift??0)))
  console.log(data.length,'samples,',misses.length,'with sky at the joint,',blocked.length,'tight at rest')
  console.log('Visible opening in rig coordinates',Math.min(...spans),Math.max(...spans))
  console.log('Tight collars',blocked.map(r=>r.n+':'+r.kind).join(' '))
  const common=painted.filter(r=>r.mode==='chat'&&r.at===0&&!r.kind.includes('-'))
  const extremes=common.filter(r=>r.span<2||r.span>3.67)
  if(common.length)console.log(common.length,'street and everyday outfits,',extremes.length,'outside the fitting range')
  fs.writeFileSync(path.join(dir,label+'metrics.json'),JSON.stringify(data))
  assert.deepEqual(errors,[])
  if(!before){
    assert.equal(data.length,(crowd?600:signature?16:profile?examples.length:302)*phases.length)
    assert.ok(painted.length>=(crowd?600:signature?16:profile?examples.length:292)*phases.length)
    if(!profile&&!signature&&!crowd){
      // Each sister keeps her signature bodice in one of the six outfits.
      assert.equal(common.length,276+2*5)
      assert.deepEqual(extremes.slice(0,5),[])
    }
    if(signature){
      const resting=painted.filter(r=>r.mode==='chat'&&r.at===0)
      assert.equal(resting.length,16)
      assert.deepEqual(resting.filter(r=>r.span<1.85||r.span>3.9),[])
      assert.deepEqual(painted.filter(r=>r.span>4.25).slice(0,4),[])
    }
    assert.deepEqual(holes.slice(0,5),[])
    assert.deepEqual(drift.slice(0,5),[])
    assert.deepEqual(misses.slice(0,6),[])
    assert.deepEqual(vanished.slice(0,6),[])
    assert.deepEqual(blocked,[])
  }
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await run(browser)}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
