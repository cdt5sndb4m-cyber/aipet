// Render the real SVG layers, including the browser's clipping and filters.
// A cyan background makes even a one-device-pixel gap below the jaw measurable.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const url=pathToFileURL(path.join(root,'build/world/index.html')).href
const before=process.argv.includes('--baseline')
const poses=['profile','toast','rest','stride','meal','nod','work']
const zoom=process.argv.includes('--zoom')
const cols=zoom?4:8,W=zoom?292:152,H=zoom?200:132
async function mount(page,start,pose){
  return page.evaluate(async({start,pose,W,H,cols,zoom})=>{
    const F=BayFaces,M=BayMotion,T=BayTailor
    const stars=Object.values(BayCatalog.characters).map(p=>BayIdentity.local(p))
    const people=stars.concat(
      ['player','player'].map((id,i)=>({id,coat:i,look:{...F.wardrobe,skin:i*3,frame:i}})),
      Array.from({length:32},(_,i)=>({id:'city'+i,...BayCity.appearance(i)})),
      stars.map((p,i)=>T.fit(p,{...F.wardrobe,coat:i%6,frame:i%3},F)),
      Array.from({length:18},(_,i)=>({id:'player',coat:i%6,look:{...F.wardrobe,skin:i%5,hair:i%6,frame:Math.floor(i/6)}})),
      BayCity.staff.map((p,i)=>({id:p.id,...F.staffLook(i)})),
      Array.from({length:4},(_,i)=>({id:'supply'+i,...F.staffLook(i)}))
    )
    const grid=document.querySelector('#proof'),cells=people.slice(start,start+cols*4)
    grid.replaceChildren()
    const states={
      stride:{mode:'walk',left:true},meal:{task:'dine',spot:'seat0',dish:'清炒时蔬',indoors:true,portions:2},
      toast:{task:'chat',spot:'seat1',left:true,partner:'player',indoors:true},
      nod:{task:'chat',partner:'npc1'},work:{task:'carry',basket:true},rest:{task:'wait'}
    }
    for(const [i,p] of cells.entries()){
      const fig=document.createElement('figure')
      grid.append(fig)
      fig.innerHTML=(pose==='profile'?F.draw(p,true):M.draw(p,states[pose],true))+
        '<small>'+(start+i)+' '+p.id+'</small>'
      const svg=fig.firstElementChild
      // Magnify the actual face and collar in the browser. Do not reconstruct them.
      let portrait=pose==='profile'?1.82:1
      const seat=svg.querySelector('.bay-seated')?16:0
      const original=svg.querySelector('[data-painting]:not([data-lower-original])')?.dataset.painting
      let cx=50,cy=36+seat
      // A side view uses a different painting. The front plate is still in
      // the DOM, but its jaw no longer coincides with the visible neck.
      const stride=svg.querySelector('[data-stride][data-camera]:not([data-no-angles])')
      const camera=Math.abs(Number(stride?.dataset.camera))
      if(camera){
        const {neck,sole,top}=BayCastGuides[stride.dataset.stride][camera-1]
        cx=50
        cy=117.8+(neck-sole)*116/(sole-top)
      }else if(original){
        const [x,y]=BayPlates.plates[original].neck
        cx=50+(x-150)*.393
        if(svg.querySelector('.bay-facing')?.getAttribute('transform')?.includes('scale(-1'))cx=100-cx
        cy=1+y*.393
      }
      if(svg.matches('.paintedPortrait')){
        const [x,y]=BayPlates.plates[p.id].neck
        // BayPortrait draws both square and tall plates in a 300-unit frame.
        portrait=1/.393
        cx=x
        cy=y*.393
      }
      const k=zoom?10:4
      svg.setAttribute('viewBox',[cx-W/(2*k)*portrait,(cy-H/(2*k))*portrait,W/k*portrait,H/k*portrait].join(' '))
    }
    const files=[...new Set(Array.from(grid.querySelectorAll('image'),e=>e.getAttribute('href')))]
    await Promise.all(files.map(async href=>{const img=new Image();img.src=href;await img.decode()}))
    for(const a of grid.getAnimations({subtree:true})){
      a.pause()
      a.currentTime=a.effect.getTiming().delay+a.effect.getTiming().duration*({meal:.124,toast:.046,nod:.71,rest:.75,stride:.49,work:.25}[pose]??0)
    }
    return {total:people.length,items:cells.map(p=>p.id)}
  },{start,pose,W,H,cols,zoom})
}
// Compare the lifted, turning head with the intact source. A hole must
// expose the background in an area that was opaque in the original.
async function originalJaws(page){
  const w=180,h=116
  await page.setViewportSize({width:w*8,height:h*4})
  const ids=await page.evaluate(async({w,h})=>{
    const grid=document.querySelector('#proof')
    grid.replaceChildren()
    grid.style.gridTemplateColumns='repeat(8,'+w+'px)'
    grid.style.gridAutoRows=h+'px'
    const rule=document.createElement('style')
    rule.textContent='#proof *{animation:none!important}#proof [data-bone=neck]{--bay-rise:-.62px!important;--bay-lean:.68deg!important}'
    document.head.append(rule)
    const ids=Object.keys(BayPlates.plates)
    for(let row=0;row<2;row++)for(let pose=0;pose<2;pose++){
      for(const id of ids.slice(row*8,row*8+8)){
        const [x,y]=BayPlates.plates[id].neck
        const el=document.createElement('figure')
        const part=pose?BayPuppet.bind(id,''):'<g transform="translate(50 1) scale(.393) translate(-150 0)">'+BayPuppet.image(id+'_idle')+'</g>'
        const box=[50+(x-150-w/10)*.393,1+(y-h/10)*.393,w*.393/5,h*.393/5]
        el.innerHTML='<svg viewBox="'+box.join(' ')+'">'+part+'</svg><small>'+id+'</small>'
        grid.append(el)
      }
    }
    await Promise.all(ids.map(id=>{const img=new Image();img.src=id+'_idle.png';return img.decode()}))
    return ids
  },{w,h})
  const png=await page.screenshot({path:path.join(dir,'bay-joints-'+(before?'before-':'')+'turn.png')})
  return page.evaluate(async({image,ids,w,h})=>{
    const img=new Image();img.src='data:image/png;base64,'+image;await img.decode()
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0)
    const data=ctx.getImageData(0,0,c.width,c.height).data
    const leaks=[]
    for(let i=0;i<ids.length;i++){
      const cx=i%8*w+w/2,cy=Math.floor(i/8)*2*h+h/2
      let count=0
      for(let y=cy-25;y<cy+20;y++)for(let x=cx-36;x<cx+36;x++){
        const a=(y*c.width+x)*4,b=a+h*c.width*4
        if(data[a]>110&&data[b]<90&&data[b+1]>205&&data[b+2]>205)count++
      }
      if(count)leaks.push([ids[i],count])
    }
    return leaks
  },{image:png.toString('base64'),ids,w,h})
}
async function costumes(page){
  await page.setViewportSize({width:1600,height:916})
  const count=await page.evaluate(async()=>{
    const grid=document.querySelector('#proof')
    grid.replaceChildren()
    grid.style.cssText+=';grid-template-columns:repeat(8,200px);grid-auto-rows:229px;background:#d9e6d6'
    const ids=Object.keys(BayPlates.plates)
    for(let row=0;row<4;row++)for(let n=0;n<8;n++){
      const i=row%2*8+n,id=ids[i],fig=document.createElement('figure')
      const coat=(i+Math.floor(row/2)*3+4)%6
      const person=BayTailor.fit(BayIdentity.local(BayCatalog.characters[id]),{...BayFaces.wardrobe,coat,bottom:2,frame:i%3},BayFaces)
      fig.innerHTML=BayMotion.draw(person,{task:row<2?'wait':'chat',partner:'player',indoors:true},true)
      const svg=fig.firstElementChild
      svg.setAttribute('viewBox','21 -1 58 66.41')
      fig.style.background=(i+row)%2?'#ebd4af':'#bad6ce'
      grid.append(fig)
    }
    const files=new Set([...grid.querySelectorAll('image')].map(el=>el.getAttribute('href')))
    await Promise.all([...files].map(href=>{const pic=new Image();pic.src=href;return pic.decode()}))
    for(const a of grid.getAnimations({subtree:true})){
      a.pause()
      a.currentTime=a.effect.getTiming().delay+a.effect.getTiming().duration*.08
    }
    return grid.querySelectorAll('figure').length
  })
  assert.equal(count,32)
  await page.screenshot({path:path.join(dir,'bay-joints-'+(before?'before-':'')+'costumes.png')})
}
async function inspectCuts(page){
  const models=await page.evaluate(()=>Object.keys(BayPlates.plates))
  const w=640,h=340
  await page.setViewportSize({width:2*w,height:3*h})
  for(let start=0;start<models.length;start+=6){
    await page.evaluate(async({ids,w,h})=>{
      const grid=document.querySelector('#proof')
      grid.replaceChildren()
      grid.style.gridTemplateColumns='repeat(2,'+w+'px)'
      grid.style.gridAutoRows=h+'px'
      for(const id of ids){
        const sample=BayFolk.design({id},false).head
        const [x,y]=BayPlates.plates[id].neck
        const path=new DOMParser().parseFromString('<svg>'+sample+'</svg>','image/svg+xml').querySelector('clipPath path')
        const shape=path.getAttribute('d')
        const fig=document.createElement('figure')
        const u=Math.round(x/10)*10-80,v=Math.round(y/10)*10-40
        const tick=Array.from({length:33},(_,i)=>i*5).map(d=>
          '<path d="M'+(u+d)+' '+v+'v85 M'+u+' '+(v+d)+'h160" stroke="#37788a80" stroke-width=".25"/>'+
          (d%10?'':'<text x="'+(u+d)+'" y="'+(v+83)+'">'+(u+d)+'</text><text x="'+u+'" y="'+(v+d)+'">'+(v+d)+'</text>')).join('')
        fig.innerHTML='<svg style="background:#e0dfcb" viewBox="'+[u,v,160,85].join(' ')+'">'+
          BayPuppet.image(id+'_idle')+'<path d="'+shape+'" stroke="#e00033" stroke-width=".54" fill="none"/>'+
          '<g font-size="4" stroke="#faf0c5" stroke-width=".6" paint-order="stroke" fill="#181643">'+tick+'</g></svg><small>'+id+'</small>'
        grid.append(fig)
      }
      await Promise.all(ids.map(id=>{const img=new Image();img.src=id+'_idle.png';return img.decode()}))
    },{ids:models.slice(start,start+6),w,h})
    await page.screenshot({path:path.join(dir,'bay-joints-cuts-'+start+'.png')})
  }
}
async function run(browser){
  fs.mkdirSync(dir,{recursive:true})
  const page=await browser.newPage({viewport:{width:W*cols,height:H*4}})
  const errors=[],gaps=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.setDefaultTimeout(120000)
  await page.addInitScript(()=>{window.setInterval=()=>0})
  await page.goto(url)
  assert.deepEqual(errors,[])
  assert.ok(await page.evaluate(()=>!!window.BayFolk&&!!window.BayFaces))
  await page.evaluate(({cols,W,H})=>{
    document.body.insertAdjacentHTML('beforeend','<div id="proof" style="z-index:99999"></div>')
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    const style=document.createElement('style')
    style.textContent='main,header{display:none!important}html,body{margin:0!important;padding:0!important;display:block!important;width:100%!important;height:100%!important;background:#00ffff!important}#proof{position:fixed;inset:0;display:grid;gap:0;grid-template-columns:repeat('+cols+','+W+'px);grid-auto-rows:'+H+'px;background:#00ffff}#proof figure{position:relative;margin:0;overflow:hidden}#proof figure>svg{display:block;width:100%;height:100%}#proof small{position:absolute;left:1px;bottom:1px;background:#102633;color:white;font:12px monospace}'
    document.head.append(style)
  },{cols,W,H})
  if(process.argv.includes('--cuts'))return inspectCuts(page)
  if(process.argv.includes('--costumes'))return costumes(page)
  let count=0
  const collars=[]
  for(const pose of process.argv.includes('--turn')?[]:zoom?['nod','rest']:poses){
    for(let start=0;;start+=cols*4){
      const {total,items}=await mount(page,start,pose)
      const name='bay-joints-'+(before?'before-':'')+(zoom?'detail-':'')+pose+'-'+start+'.png'
      const png=await page.screenshot({path:path.join(dir,name)})
      // In the deep back collar of an oilskin, a rectangular cut used to
      // expose two triangles of sky on either side of a perfectly solid neck.
      const rims=zoom?await page.evaluate(()=>{
        const result=[]
        document.querySelectorAll('#proof [data-neckline]').forEach(g=>{
          if(g.dataset.neckline!=='rain'&&g.dataset.neckline!=='wool')return
          const [x,y,w,h]=g.dataset.neckline==='rain'?[307,28,34,10]:[896,633,26,10]
          const points=[],transform=g.getScreenCTM()
          for(let u=0;u<=w;u++)for(let v=0;v<h;v++){
            const q=new DOMPoint(x+u,y+v).matrixTransform(transform)
            const bounds=g.closest('figure').getBoundingClientRect()
            if(q.x>bounds.left&&q.x<bounds.right&&q.y>bounds.top&&q.y<bounds.bottom)
              points.push([Math.floor(q.x),Math.floor(q.y)])
          }
          result.push([g.closest('figure').querySelector('small').textContent,points])
        })
        return result
      }):[]
      const {found,rimGaps}=await page.evaluate(async({image,items,cols,W,H,rims})=>{
        const img=new Image();img.src='data:image/png;base64,'+image;await img.decode()
        const c=document.createElement('canvas');c.width=img.width;c.height=img.height
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0)
        const data=ctx.getImageData(0,0,c.width,c.height).data
        const found=[]
        for(let i=0;i<items.length;i++){
          const cx=i%cols*W+W/2,cy=Math.floor(i/cols)*H+H/2
          let worst=0,rows=0
          for(let y=cy-15;y<=cy+13;y++){
            let exposed=0
            for(let x=cx-4;x<=cx+4;x++){
              const k=(y*c.width+x)*4
              if(data[k]<65&&data[k+1]>212&&data[k+2]>212)exposed++
            }
            worst=Math.max(worst,exposed)
            if(exposed>=7)rows++
          }
          if(rows)found.push([i,items[i],worst,rows])
        }
        const rimGaps=[]
        for(const [label,points] of rims){
          const leaks=points.filter(([x,y])=>{
            const i=(y*c.width+x)*4
            return data[i]<65&&data[i+1]>212&&data[i+2]>212
          })
          if(leaks.length)rimGaps.push([label,leaks.length])
        }
        return {found,rimGaps}
      },{image:png.toString('base64'),items,cols,W,H,rims})
      if(rimGaps.length)collars.push([pose,rimGaps])
      if(found.length)gaps.push([name,found.map(([i,id,n,rows])=>id+'#'+(start+i)+'/'+rows).join(' ')])
      count+=items.length
      if(start+items.length===total)break
    }
  }
  const leaks=await originalJaws(page)
  if(zoom)console.log('Back collar leaks',JSON.stringify(collars))
  console.log('Moving jaw leaks',leaks)
  console.log(count+' poses, '+gaps.length+' sheets with gaps',gaps)
  assert.deepEqual(errors,[])
  if(!before){
    if(!process.argv.includes('--turn'))assert.equal(count,zoom?216:756)
    assert.deepEqual(gaps,[])
    assert.deepEqual(leaks,[])
    assert.deepEqual(collars,[])
  }
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await run(browser)}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
