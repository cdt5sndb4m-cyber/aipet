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
const label='bay-collars-'+(crowd?'crowd-':signature?'signature-':'')+(before?'before-':'')
if(crowd&&signature)throw new Error('Choose --signature or --crowd, not both')
const geometry={rows:signature?2:5,cols:signature?7:6,k:9,w:216,h:162}
async function build(page,start,mode){
  return page.evaluate(async({start,geometry,mode,signature})=>{
    const F=BayFaces,T=BayTailor,M=BayMotion,grid=document.getElementById('swatches')
    const cast=Object.values(BayCatalog.profiles).map(p=>BayIdentity.local(p))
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
    const chunk=people.slice(start,start+geometry.rows*geometry.cols),items=[]
    for(const [i,p] of chunk.entries()){
      const box=document.createElement('figure')
      const state={...(mode==='seated'?{task:'dine'}:mode==='walk'?{mode}:mode==='idle'?{task:'wait'}:{task:'chat',partner:'npc1'}),
        left:!!((start+i)%2)}
      box.innerHTML=M.draw(p,state,true)
      const svg=box.firstElementChild
      svg.setAttribute('viewBox',mode==='seated'?'38 43 24 18':'38 27 24 18')
      const kind=svg.querySelector('[data-neckline],[data-collar]')?.dataset
      const name=kind?.neckline||kind?.collar||'original'
      const title=(start+i)+' '+p.id+' '+name
      const text=document.createElement('small')
      text.textContent=title
      box.append(text)
      grid.append(box)
      items.push({id:p.id,n:start+i,kind:name})
    }
    const files=new Set(Array.from(grid.querySelectorAll('image'),el=>el.getAttribute('href')))
    await Promise.all([...files].map(async file=>{
      const img=new Image();img.src=file;await img.decode()
    }))
    return {items,total:people.length}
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
      return {...item,area:round(area/k/k),span:round(span/k),wide:round(wide/k),sky,drift}
    })
  },{image:png.toString('base64'),items,geometry})
  if(readings.some(row=>row.sky||row.kind!=='original'&&!row.area)){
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
  await page.goto(url)
  await page.evaluate(({cols,w,h})=>{
    for(const el of document.querySelectorAll('dialog[open]'))el.close()
    const grid=document.createElement('div')
    grid.id='swatches'
    document.body.append(grid)
    const style=document.createElement('style')
    style.textContent='#swatches{position:fixed;z-index:99999;inset:0;background:#00ffff;display:grid;grid-template-columns:repeat('+cols+','+w+'px);grid-auto-rows:'+h+'px}'+
      '#swatches figure{position:relative;overflow:hidden;margin:0}#swatches figure>svg{width:100%;height:100%;display:block}'+
      '#swatches small{position:absolute;bottom:0;left:0;background:#172223;color:white;font:12px monospace;padding:1px 4px}'+
      '#swatches.mark path[fill^="url(#bay-throat-"]{fill:#ff00df!important}'+
      '#swatches.mark [data-jaw-shadow]{opacity:0!important}'+
      '#swatches.mark g[filter]:has(path[fill^="url(#bay-throat-"]){filter:none!important}'
    document.head.append(style)
  },geometry)
  const poses=crowd?{idle:[.28,.74,.28]}:sweep?{chat:[0,.046,.153,.226,.248,.579,.712,.811,.92],idle:[.28,.74],walk:[0,.25,.5,.75]}:{chat:[0]}
  if(signature&&sweep)poses.seated=[0,.25,.5,.75]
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
      if(mode==='chat'||signature){
        await pause(page,0,false)
        await page.screenshot({path:path.join(dir,label+(signature?mode:start)+'.png')})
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
  const vanished=painted.filter(r=>r.area===0)
  const blocked=painted.filter(r=>r.mode==='chat'&&r.at===0&&r.span<1)
  const drift=painted.filter(r=>r.drift==null||r.drift>.04)
  console.log('Shadow tracking',drift.length,'missing or displaced, max deviation',Math.max(...painted.map(r=>r.drift??0)))
  console.log(data.length,'samples,',misses.length,'with sky at the joint,',blocked.length,'tight at rest')
  console.log('Visible opening in rig coordinates',Math.min(...spans),Math.max(...spans))
  console.log('Tight collars',blocked.map(r=>r.n+':'+r.kind).join(' '))
  fs.writeFileSync(path.join(dir,label+'metrics.json'),JSON.stringify(data))
  assert.deepEqual(errors,[])
  if(!before){
    assert.equal(data.length,(crowd?600:signature?14:290)*phases.length)
    assert.ok(painted.length>=(crowd?600:signature?14:280)*phases.length)
    if(signature){
      const resting=painted.filter(r=>r.mode==='chat'&&r.at===0)
      assert.equal(resting.length,14)
      assert.deepEqual(resting.filter(r=>r.span<1.85||r.span>3.9),[])
      assert.deepEqual(painted.filter(r=>r.span>4.25).slice(0,4),[])
    }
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
