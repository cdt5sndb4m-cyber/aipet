// Browser proof of actual trouser and sleeve joints in the wardrobe. Capture
// the dressed character, then measure for daylight in the centre of the hips.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const url=pathToFileURL(path.join(root,'build/world/index.html')).href
const before=process.argv.includes('--baseline'),sweep=process.argv.includes('--sweep')
const label='bay-seams-'+(before?'before-':'')
const geometry={cols:4,rows:3,w:288,h:288,k:6}
async function dress(page,frame,mode){
  return page.evaluate(async({frame,mode})=>{
    const grid=document.getElementById('swatches')
    grid.replaceChildren()
    const items=[]
    for(let coat=0;coat<6;coat++)for(const bottom of [2,6]){
      const person={id:'player',coat,look:{...BayFaces.wardrobe,frame,bottom,hem:2,shoes:0,
        dye:[1,2,3,4,5,6][coat],skin:coat%5}}
      const state=mode==='walk'?{mode}:mode==='chat'?{task:'chat',partner:'npc5'}:
        mode==='seated'?{task:'dine'}:{task:'wait'}
      const box=document.createElement('figure')
      box.innerHTML=BayMotion.draw(person,state,true)
      const svg=box.firstElementChild
      const sit=!!svg.querySelector('.bay-seated')
      if(sit!==(mode==='seated'))throw Error('Pose mismatch '+mode)
      svg.setAttribute('viewBox','26 '+(sit?51:39)+' 48 48')
      const kind=svg.querySelector('[data-neckline]')?.dataset.neckline
      const text=document.createElement('small')
      text.textContent=[frame,kind,bottom===2?'cargo':'denim'].join(' ')
      box.append(text)
      grid.append(box)
      items.push({frame,coat,kind,bottom,mode})
    }
    const files=new Set(Array.from(grid.querySelectorAll('image'),el=>el.getAttribute('href')))
    await Promise.all([...files].map(async file=>{
      const img=new Image();img.src=file;await img.decode()
    }))
    return items
  },{frame,mode})
}
async function pose(page,at){
  await page.evaluate(async at=>{
    const grid=document.getElementById('swatches')
    const clips=grid.getAnimations({subtree:true})
    for(const a of clips){
      const t=a.effect.getTiming()
      a.pause()
      a.currentTime=t.delay+t.duration*at
    }
    await Promise.all(clips.map(a=>a.ready))
  },at)
}
async function check(page,items,at,retain){
  const {frame,mode}=items[0]
  const png=await page.screenshot(retain?{path:path.join(dir,label+frame+'-'+mode+'.png')}:{})
  return page.evaluate(async({data,geometry,items,at})=>{
    const canvas=document.createElement('canvas'),img=new Image()
    img.src='data:image/png;base64,'+data
    await img.decode()
    canvas.width=img.width;canvas.height=img.height
    const g=canvas.getContext('2d')
    g.drawImage(img,0,0)
    const pixels=g.getImageData(0,0,img.width,img.height).data
    const {k,w,h,cols}=geometry
    return items.map((item,i)=>{
      const cx=i%cols*w+w/2,top=Math.floor(i/cols)*h
      const base=top+(item.mode==='seated'?16-51:-39)*k
      const bg=(x,y)=>{
        const n=4*(y*img.width+x)
        return pixels[n]<28&&pixels[n+1]>226&&pixels[n+2]>226
      }
      // In real animation the body bobs relative to the feet. The open
      // part of each leg must still begin lower than the hip at y=67.
      let first=null,count=0
      for(let y=base+56*k;y<base+77*k;y++){
        for(let x=cx-k;x<cx+k;x++)if(bg(x,y)){
          first??=+((y-base)/k).toFixed(2)
          if(y<base+67*k)count++
        }
      }
      return {...item,at,first,count}
    })
  },{data:png.toString('base64'),geometry,items,at})
}
// Show the wrist in the painted sleeve's own coordinate system. The
// different skin tones make an incorrectly tinted cuff easy to spot.
async function cuffs(page,side){
  const names=['flyer','ranger','captain','formal','wool','cape','marina','tea','rain','blazer','chef','cargo','cafe']
  await page.setViewportSize({width:5*222,height:3*222})
  const order=await page.evaluate(async ({names,side})=>{
    const grid=document.getElementById('swatches')
    grid.replaceChildren()
    grid.style.gridTemplateColumns='repeat(5,222px)'
    grid.style.gridAutoRows='222px'
    const rows=[]
    for(const [i,key] of names.entries()){
      const id=({chef:'npc5',cargo:'npc9',cafe:'npc3'})[key]||'player'
      const actor={id,coat:i<4?i:i<10?i-4:2,uniform:id!=='player',look:{...BayFaces.wardrobe,
        frame:i<4?1:0,bottom:2,skin:4,dye:2,shoes:0}}
      const box=document.createElement('figure')
      box.innerHTML=BayMotion.draw(actor,{task:'wait'},true)
      grid.append(box)
      const svg=box.firstElementChild
      const hand=svg.querySelectorAll('[data-bone="elbow"]')[side]
      if(!hand)throw Error('Missing forearm '+key)
      for(const a of svg.getAnimations({subtree:true})){a.pause();a.currentTime=0}
      const actual=svg.querySelector('[data-neckline]')?.dataset.neckline
      const pin=hand.style.transformOrigin.match(/-?[\d.]+/g).map(Number)
      const p=new DOMPoint(...pin).matrixTransform(svg.getScreenCTM().inverse().multiply(hand.getScreenCTM()))
      const title=document.createElement('small')
      title.textContent=actual
      box.append(title)
      svg.setAttribute('viewBox',[p.x-(side?8:18),p.y,26,26].join(' '))
      rows.push(actual)
    }
    const files=new Set(Array.from(grid.querySelectorAll('image'),el=>el.getAttribute('href')))
    await Promise.all([...files].map(async file=>{const img=new Image();img.src=file;await img.decode()}))
    return rows
  },{names,side})
  assert.deepEqual(order,names)
  await page.screenshot({path:path.join(dir,label+(side?'cuffs-right':'cuffs')+'.png')})
}
// Leave the original shoes and skirt or shorts in place. The front of
// the bodice then comes from a different sheet, including during a stride.
async function separate(page,mode,coat){
  return page.evaluate(async({coat,mode})=>{
    const grid=document.getElementById('swatches')
    grid.replaceChildren()
    grid.className='waists'
    const items=[]
    for(const [i,profile] of Object.values(BayCatalog.profiles).entries()){
      const {id,name}=profile
      const [jacket,bottom,shoes]=BayTailor.signature(id)
      if(coat===jacket)continue
      const person=BayTailor.fit(BayIdentity.local(profile),{coat,bottom,shoes},BayFaces)
      const state=mode==='walk'?{mode,left:i%2===1}:mode==='chat'?{task:'chat',partner:'npc5'}:
        mode==='seated'?{task:'dine'}:{task:'wait'}
      const box=document.createElement('figure')
      box.innerHTML=BayMotion.draw(person,state,true)
      const svg=box.firstElementChild
      const sit=!!svg.querySelector('.bay-seated')
      if(sit!==(mode==='seated')||!svg.querySelector('[data-lower-original]'))throw Error('Missing separate hem '+id+' '+mode)
      svg.setAttribute('viewBox','22 '+(sit?53:37)+' 56 48')
      const text=document.createElement('small')
      text.textContent=name
      box.append(text)
      grid.append(box)
      items.push({id,coat,bottom,mode})
    }
    const files=new Set(Array.from(grid.querySelectorAll('image'),el=>el.getAttribute('href')))
    await Promise.all([...files].map(file=>{
      const img=new Image();img.src=file;return img.decode()
    }))
    return items
  },{mode,coat})
}
async function hemProbe(page,items,at,only,retain){
  const {coat,mode}=items[0]
  await page.evaluate(async only=>{
    const grid=document.getElementById('swatches')
    grid.classList.toggle('only',only)
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  },only)
  const name=label+'hems-'+coat+'-'+mode+(only?'-lower':'')+'.png'
  const png=await page.screenshot(retain?{path:path.join(dir,name)}:{})
  return page.evaluate(async({image,items,at,only})=>{
    const canvas=document.createElement('canvas'),img=new Image()
    img.src='data:image/png;base64,'+image
    await img.decode()
    canvas.width=img.width;canvas.height=img.height
    const g=canvas.getContext('2d')
    g.drawImage(img,0,0)
    const pixels=g.getImageData(0,0,img.width,img.height).data
    const k=6
    const air=(x,y)=>{
      const i=4*(y*img.width+x)
      return pixels[i]<30&&pixels[i+1]>222&&pixels[i+2]>222
    }
    return items.map((item,i)=>{
      const cx=i%5*336+168,top=Math.floor(i/5)*288-37*k
      let holes=0,edge=0,body=0
      for(let y=top+56*k;y<top+67*k;y++){
        for(let x=cx-20*k;x<cx+20*k;x++){
          const dx=Math.abs(x+.5-cx)/k
          if(air(x,y)){
            if(!only&&dx<1.5)holes++
          }else{
            body++
            if(only&&y<top+58.5*k)edge=Math.max(edge,dx)
          }
        }
      }
      return {...item,at,only,holes,edge:+edge.toFixed(2),body}
    })
  },{image:png.toString('base64'),items,at,only})
}
// Exercise the real leg phase offset (half a cycle) and all three
// joints. A shoe or a fragment of an old prop below the hem must not
// become a separate island in the lower-body silhouette.
async function feet(page,errors){
  const records=[]
  await page.setViewportSize({width:1792,height:640})
  await page.addStyleTag({content:
    '#swatches.feet{grid-template-columns:repeat(7,256px);grid-auto-rows:320px}'+
    '#swatches.feet small{display:none}#swatches.feet figure>svg{visibility:hidden}'+
    '#swatches.feet [data-lower-original]{visibility:visible}'})
  const poses=sweep?{idle:[0,.33,.67],walk:Array.from({length:24},(_,i)=>i/24),seated:[0,.5]}:
    {idle:[0],walk:[0,.25,.5,.75],seated:[.5]}
  for(const [mode,times] of Object.entries(poses)){
    const items=await separate(page,mode,5)
    await page.evaluate(()=>{
      const grid=document.getElementById('swatches')
      grid.className='feet'
      for(const svg of grid.querySelectorAll('figure>svg'))svg.setAttribute('viewBox','18 46 64 80')
    })
    for(const [step,at] of times.entries()){
      await page.evaluate(async at=>{
        const frames=document.getElementById('swatches').getAnimations({subtree:true})
        for(const frame of frames){
          frame.pause()
          frame.currentTime=at*1020
        }
        await Promise.all(frames.map(f=>f.ready))
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      },at)
      const save=!step||mode==='walk'&&at===.25
      const image=await page.screenshot(save?{path:path.join(dir,label+'feet-'+mode+'-'+step+'.png')}:{})
      const rows=await page.evaluate(async({data,items,step})=>{
        const canvas=document.createElement('canvas'),img=new Image()
        img.src='data:image/png;base64,'+data
        await img.decode()
        canvas.width=img.width;canvas.height=img.height
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        ctx.drawImage(img,0,0)
        const w=256,h=320,pitch=w+2
        const next=[1,-1,pitch,-pitch,pitch-1,pitch+1,-pitch-1,-pitch+1]
        const mask=new Uint8Array((h+2)*pitch),queue=new Uint32Array(w*h)
        return items.map(({id,mode},i)=>{
          const pixels=ctx.getImageData(i%7*w,Math.floor(i/7)*h,w,h).data
          let floor=0,main=0,island=0
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const k=(y*w+x)*4
            if(pixels[k]<55&&pixels[k+1]>202&&pixels[k+2]>202)continue
            mask[(y+1)*pitch+x+1]=1
            floor=y
          }
          for(let seed=0;seed<mask.length;seed++)if(mask[seed]){
            let end=1
            queue[0]=seed
            mask[seed]=0
            for(let k=0;k<end;k++)for(const offset of next){
              const n=queue[k]+offset
              if(mask[n]){queue[end++]=n;mask[n]=0}
            }
            island=Math.max(island,Math.min(end,main))
            main=Math.max(main,end)
          }
          return {id,mode,step,main,island,floor:46+(floor+1)/4}
        })
      },{data:image.toString('base64'),items,step})
      records.push(...rows)
    }
  }
  fs.writeFileSync(path.join(dir,label+'feet.json'),JSON.stringify(records))
  const broken=records.filter(r=>r.main<1000||r.island>16||r.floor<114||r.floor>123)
  console.log(records.length,'isolated silhouettes,',broken.length,'with separated paint or missing soles')
  assert.equal(records.length,sweep?406:84)
  assert.deepEqual(errors,[])
  if(!before)assert.equal(broken.length,0,JSON.stringify(broken.slice(0,5)))
  await page.close()
}
async function hems(page,errors){
  const data=[]
  await page.setViewportSize({width:1680,height:864})
  await page.addStyleTag({content:
    '#swatches.waists{grid-template-columns:repeat(5,336px);grid-auto-rows:288px}'+
    '#swatches.waists :is([data-hair-back],.bay-furniture,image[href="wear-wings.png"]){visibility:hidden}'+
    '#swatches.only figure>svg{visibility:hidden}#swatches.only :is([data-fitted-hem],[data-lower-original]){visibility:visible}'})
  const poses=sweep?{idle:[0,.24,.48,.81],chat:[0,.18,.61],walk:[0,.13,.24,.43,.5,.62,.74,.92],seated:[0,.5]}:
    {idle:[.24],chat:[.18],walk:[.24],seated:[.5]}
  for(const [mode,times] of Object.entries(poses))for(const coat of sweep?[0,1,2,3,4,5]:[4,5]){
    const items=await separate(page,mode,coat)
    for(const [i,at] of times.entries()){
      await pose(page,at)
      data.push(...await hemProbe(page,items,at,false,!i&&(coat===5||mode==='walk')))
      if(!i&&coat===5)data.push(...await hemProbe(page,items,at,true,true))
    }
  }
  const dressed=data.filter(d=>!d.only),solo=data.filter(d=>d.only)
  const gaps=dressed.filter(d=>d.holes),ledges=solo.filter(d=>d.edge>6.6)
  fs.writeFileSync(path.join(dir,label+'hem-metrics.json'),JSON.stringify(data))
  console.log(dressed.length,'poses,',gaps.length,'with daylight,',solo.length,'isolated skirts,',ledges.length,'with exposed top corners')
  console.log('Daylight',Array.from(new Set(gaps.map(s=>s.id))).join(' '))
  console.log('Top edge',solo.filter(d=>d.mode==='idle').map(d=>d.id+' '+d.edge).join(' '))
  assert.deepEqual(errors,[])
  assert.equal(dressed.length,sweep?1190:112)
  assert.equal(solo.length,56)
  assert.ok(data.every(d=>d.body>0),'Empty painted layer')
  if(!before){
    assert.equal(gaps.length,0,JSON.stringify(gaps.slice(0,4)))
    assert.equal(ledges.length,0,JSON.stringify(ledges.slice(0,4)))
  }
  await page.close()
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
      '#swatches small{position:absolute;bottom:0;left:0;background:#172223;color:white;font:12px monospace;padding:1px 4px}'
    document.head.append(style)
  },geometry)
  if(process.argv.includes('--feet'))return feet(page,errors)
  if(process.argv.includes('--hems'))return hems(page,errors)
  await cuffs(page,0)
  await cuffs(page,1)
  if(process.argv.includes('--cuffs'))return
  await page.setViewportSize({width:cols*w,height:rows*h})
  await page.evaluate(()=>document.getElementById('swatches').removeAttribute('style'))
  const poses=sweep?{idle:[0,.24,.48,.81],chat:[0,.18,.61],walk:[0,.13,.24,.43,.5,.62,.74,.92],seated:[0,.5]}:
    {idle:[0],walk:[.24],seated:[0]}
  for(const [mode,times] of Object.entries(poses)){
    for(let frame=0;frame<3;frame++){
      const items=await dress(page,frame,mode)
      for(const [i,at] of times.entries()){
        await pose(page,at)
        data.push(...await check(page,items,at,!i))
      }
    }
  }
  const misses=data.filter(d=>d.count)
  fs.writeFileSync(path.join(dir,label+'metrics.json'),JSON.stringify(data))
  console.log(data.length,'samples,',misses.length,'with daylight above the hip')
  for(const frame of [0,1,2])for(const bottom of [2,6]){
    const all=data.filter(v=>v.frame===frame&&v.bottom===bottom)
    console.log({frame,bottom,open:all.filter(v=>v.count).length,first:Math.min(...all.map(v=>v.first??77))})
  }
  assert.deepEqual(errors,[])
  if(!before)assert.equal(misses.length,0,JSON.stringify(misses.slice(0,4)))
  await page.close()
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await run(browser)}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
