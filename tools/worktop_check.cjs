// Align the actual projection of each actor with the first painted row of the counter.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const file=pathToFileURL(path.join(root,'build/world/index.html')).href
const before=process.argv.includes('--baseline')
const label='bay-worktop-'+(before?'before-':'')
const rooms=[
  ['boli92','till','serve',4],['boli92','coffee','write',4,'cup'],
  ['boli92','bench','write',4,'ledger'],['boli92','pastry','write',4,'crescent'],
  ['bazaar','till','write',12],['orchard','dock','fetch',13],
  ['boli66','till','serve',1],['boli66','shelf','place',1],
  ['zhonglou9','shelf','wait',3],['zhonglou9','till','serve',3],
  ['heishi12','till','serve',14],['dengshou5','till','serve',19],
  ['tushu12','till','serve',7],['zhonglou17','till','serve',5],
  ['boli92','coffee','write',4,'ticket'],['boli92','bench','write',4,'tasting'],
  ['boli88','stove','cook',8],['boli88','kettle','pour',2],
  ['boli92','brew','pour',4],['zhonglou17','stove','cook',5]
]
async function render(page,at,width){
  const rows=await page.evaluate(async({at,width,rooms})=>{
    let frame=document.getElementById('booths')
    if(!frame){
      for(const d of document.querySelectorAll('dialog[open]'))d.close()
      frame=document.createElement('div')
      frame.id='booths'
      document.body.append(frame)
    }
    frame.style.cssText='position:fixed;inset:0;background:#273f44;display:grid;grid-template-columns:repeat(2,'+width+'px);grid-auto-rows:'+(width*256/480)+'px;z-index:90000'
    frame.replaceChildren()
    const measurements=[]
    for(const [site,spot,task,i,desk] of rooms){
      const b=BayCity.sites[BayCity.zones[2][site==='bazaar'?'market':site]||site]
      const p={id:'npc'+i,...BayFaces.staffLook(i)}
      const state={id:p.id,task,spot,desk,seat:0,units:3}
      const cast=[{state,link:'data-zoom-art="'+p.id+'"',name:BayCity.staff[i].name,art:s=>BayView.walker(p,s)}]
      const room=document.createElement('div')
      room.className='room'
      room.style.cssText='margin:0;width:'+width+'px;height:'+(width*256/480)+'px'
      room.innerHTML=BayVenue.render(b,at,false,7,cast,3200)
      frame.append(room)
      const actor=room.querySelector('.tenant')
      const body=actor.querySelector('.behindWorktop,.stationBody')
      const clip=body?.querySelector('clipPath path')?.getAttribute('d').match(/V([\d.]+)/)
      const top=room.querySelector('.behind svg[y="'+(spot==='pastry'?84:spot==='shelf'?104:87)+'"]')
      const table=top?.viewBox.baseVal
      const deskY=({77:85,463:473,860:872,52:60})[table?.y]
      const project=(el,y)=>new DOMPoint(0,y).matrixTransform(el.getScreenCTM()).y
      const delta=clip&&deskY?(project(body,+clip[1])-project(top,deskY))*480/width:null
      const shade=getComputedStyle(actor)
      const roomTop=room.getBoundingClientRect().top
      measurements.push({site,spot,task,desk,delta:delta===null?null:+delta.toFixed(2),edge:!!body,shirt:clip?+clip[1]:null,
        floating:!!body&&!!actor.querySelector('svg>ellipse[cy="117.7"]'),
        hands:!!actor.querySelector('[data-cafe-work]'),top:+(actor.querySelector('b').getBoundingClientRect().top-roomTop).toFixed(1),
        foot:+((actor.getBoundingClientRect().bottom-roomTop)*480/width).toFixed(2),
        feet:actor.querySelectorAll('[data-leg],.figure-foot').length,opacity:shade.opacity})
    }
    const animations=frame.getAnimations({subtree:true})
    for(const a of animations){
      a.pause()
      a.currentTime=2100
    }
    await Promise.all(animations.map(a=>a.ready))
    const files=new Set(Array.from(frame.querySelectorAll('image'),e=>e.getAttribute('href')).filter(f=>f&&!f.startsWith('#')))
    await Promise.all([...files].map(async file=>{const i=new Image();i.src=file;await i.decode()}))
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    return measurements
  },{at,width,rooms})
  return rows
}
async function dining(page,width){
  const height=Math.ceil(width*256/480)
  await page.setViewportSize({width,height:height*2})
  const rows=await page.evaluate(async width=>{
    const grid=document.getElementById('booths')
    grid.replaceChildren()
    grid.style.gridTemplateColumns=width+'px'
    grid.style.gridAutoRows=Math.ceil(width*256/480)+'px'
    const rows=[]
    for(const id of ['boli88','boli92']){
      const b=BayCity.sites[id],cast=[]
      const names=['孙嘉遥','陈文羽','王明亭','曹沐然']
      for(let i=0;i<BayFixtures.tables(id)*2;i++){
        const p={id:'npc'+i,...BayFaces.staffLook(i)}
        const state={id:p.id,task:i%2?'dine':'chat',spot:'seat'+i,portions:1,dish:'清炒时蔬'}
        cast.push({state,link:'data-zoom-art="'+p.id+'"',name:names[i],art:s=>BayView.walker(p,s)})
      }
      const room=document.createElement('div')
      room.className='room'
      room.style.cssText='margin:0;width:'+width+'px;height:'+(width*256/480)+'px'
      room.innerHTML=BayVenue.render(b,720,false,7,cast,3200)
      grid.append(room)
      const box=room.getBoundingClientRect(),labels=[]
      for(const el of room.querySelectorAll('.diner')){
        const body=el.querySelector('.seatedBody')
        const mask=body?.querySelector('clipPath path')?.getAttribute('d').match(/V([\d.]+)H-90ZM-90 ([\d.]+)H/)
        const y=v=>+((new DOMPoint(50,+v).matrixTransform(body.getScreenCTM()).y-box.y)*480/width).toFixed(2)
        const name=el.querySelector('b'),tag=name.getBoundingClientRect()
        const hidden=name.scrollWidth>name.clientWidth+1
        const overlap=labels.some(other=>Math.min(tag.right,other.right)-Math.max(tag.left,other.left)>.1)
        const outside=tag.x<box.x-.1||tag.right>box.right+.1||tag.bottom>box.bottom+.1
        labels.push(tag)
        rows.push({width,id,spot:el.dataset.spot,overlap,outside,hidden,top:mask?y(mask[1]):null,legs:mask?y(mask[2]):null})
      }
      if(labels.length!==cast.length||!labels.length)throw Error(id+' lost diners')
    }
    const files=new Set(Array.from(grid.querySelectorAll('image'),el=>el.getAttribute('href')))
    await Promise.all([...files].map(src=>{const im=new Image();im.src=src;return im.decode()}))
    return rows
  },width)
  if([192,265,600].includes(width))
    await page.screenshot({path:path.join(dir,label+'dining-'+width+'.png'),animations:'disabled'})
  return rows
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    fs.mkdirSync(dir,{recursive:true})
    const page=await browser.newPage()
    const errors=[],measurements=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(file)
    await page.evaluate(()=>BayScenery.ready)
    for(const width of [300,480,600])for(const at of [776,1206]){
      const height=width*256/480
      await page.setViewportSize({width:width*2,height:height*Math.ceil(rooms.length/2)})
      const rows=await render(page,at,width)
      assert.equal(rows.length,rooms.length)
      measurements.push(...rows.map(row=>({...row,width,at})))
      if(width===480)for(const i of [0,1,2])await page.screenshot({
        path:path.join(dir,label+at+'-'+i+'.png'),
        clip:{x:0,y:i*height*4,width:width*2,height:height*(i===2?2:4)}})
    }
    fs.writeFileSync(path.join(dir,label+'metrics.json'),JSON.stringify(measurements))
    const bad=measurements.filter(r=>r.site==='zhonglou9'&&r.spot==='shelf'?
      r.edge||r.feet<2||r.foot<154||r.foot>167:r.floating||r.delta==null||r.delta<-.5||r.delta>1||r.top<0||r.desk&&!r.hands)
    console.log(measurements.length,'projections,',bad.length,'missing the painted edge, floor or tools')
    console.log(measurements.slice(0,rooms.length).map(r=>[r.site,r.spot,r.delta].join('/')).join(' '))
    const diningRows=[]
    for(const width of [192,225,265,300,390,480,600])diningRows.push(...await dining(page,width))
    const loose=diningRows.filter(r=>r.legs==null||r.legs<199.5||r.legs>206.5||r.top<177.2||r.top>178.35)
    const labels=diningRows.filter(r=>r.overlap||r.outside||r.hidden)
    fs.writeFileSync(path.join(dir,label+'seats.json'),JSON.stringify(diningRows))
    console.log(diningRows.length,'seated projections,',loose.length,'unmatched legs or tabletop,',labels.length,'clipped or overlapping names')
    assert.deepEqual(errors,[])
    if(!before){
      assert.deepEqual(loose.slice(0,4),[])
      assert.deepEqual(labels.slice(0,4),[])
    }
    if(!before)assert.equal(bad.length,0,JSON.stringify(bad.slice(0,4)))
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
