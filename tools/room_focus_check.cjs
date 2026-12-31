// Compare the same outfit at screen resolution and at the room's paint scale.
// The larger paint surface must leave the tap target and scroll range alone.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const K=require('./film_samples.cjs'),openSaved=require('./open_saved.cjs')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const file=pathToFileURL(path.join(root,'build/world/index.html')).href

async function measure(browser,ratio){
  const save=K.save(1211,[K.begin[0]],2)
  const p=await browser.newPage({deviceScaleFactor:ratio,viewport:{width:600,height:320},
    reducedMotion:'reduce',hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(t=>{Date.now=()=>t},JSON.parse(save).wallTime+1000)
  await openSaved(p,file,'aipet.bay.v1',save)
  const rows=await p.evaluate(async()=>{
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    const s=BayWorld.load(localStorage.getItem('aipet.bay.v1')).state
    const room=document.createElement('div')
    const style=document.createElement('style')
    style.textContent='#visitors.native .present .clerk>svg{position:static;transform:none;width:100%;height:100%;will-change:auto}'
    room.id='visitors'
    room.className='room'
    room.style.cssText='position:fixed;top:0;left:0;margin:0;z-index:99999'
    room.innerHTML=BayStorefront.interior(s,BayCity.sites.boli88,BayCity.doors.boli88_2102,false).scene
    document.body.append(style,room)
    const line=room.querySelector('.present')
    const player=line.querySelector('button')
    const out=[]
    const paint=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    for(const n of [7,2,1]){
      line.replaceChildren(player)
      for(let i=1;i<n;i++){
        const guest=document.createElement('button')
        const person={id:'npc'+i,...BayFaces.staffLook(i)}
        guest.dataset.zoomArt=person.id
        guest.innerHTML=BayView.walker(person,{indoors:true,task:'wait'})+'<b>'+BayCity.staff[i].name+'</b>'
        line.append(guest)
      }
      for(const width of [265,390,600]){
        room.style.width=width+'px'
        room.style.height=width*256/480+'px'
        line.scrollLeft=0
        room.classList.add('native')
        const native=line.scrollWidth
        room.classList.remove('native')
        await paint()
        const expected=matchMedia('(max-resolution:1.5dppx)').matches?2:1
        const invalid=[]
        if(Math.abs(native-line.scrollWidth)>1)invalid.push('scroll '+native+'/'+line.scrollWidth)
        for(const button of line.children){
          const frame=button.querySelector('.clerk'),sprite=frame.querySelector(':scope>svg')
          const box=frame.getBoundingClientRect(),view=sprite.getBoundingClientRect()
          if(Math.max(...['top','right','left','bottom'].map(k=>Math.abs(box[k]-view[k])))>.6)
            invalid.push('box')
          if(Math.abs(parseFloat(getComputedStyle(sprite).width)/box.width-expected)>.02)
            invalid.push('raster')
          if(view.top<-.5||view.bottom>room.clientHeight+1)invalid.push('cropped')
        }
        for(const button of [player,line.lastElementChild]){
          line.scrollLeft=button===player?0:line.scrollWidth
          const r=button.querySelector('.clerk').getBoundingClientRect()
          if(!button.contains(document.elementFromPoint(r.left+.5*r.width,r.top+.4*r.height)))invalid.push('tap')
        }
        out.push({width,n,expected,invalid})
      }
    }
    const files=new Set(Array.from(room.querySelectorAll('image'),el=>el.getAttribute('href')))
    await Promise.all([...files].map(src=>{const i=new Image();i.src=src;return i.decode()}))
    await paint()
    return out
  })
  assert.deepEqual(rows.filter(r=>r.invalid.length),[])
  assert.deepEqual(errors,[])
  if(ratio===1){
    const native=async off=>{
      await p.evaluate(off=>document.getElementById('visitors').classList.toggle('native',off),off)
      const shot=await p.screenshot({path:path.join(dir,'bay-guest-'+(off?'native':'focus')+'.png')})
      return p.evaluate(async raw=>{
        const img=new Image()
        img.src='data:image/png;base64,'+raw
        await img.decode()
        const field=document.createElement('canvas'),width=field.width=img.width
        field.height=img.height
        const canvas=field.getContext('2d')
        canvas.drawImage(img,0,0)
        const {data}=canvas.getImageData(0,0,width,field.height)
        const luma=i=>data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722
        const detail=(l,t,r,b)=>{
          let grad=0
          for(let x=l;x<r;x++)for(let y=t;y<b;y++){
            const i=4*(x+y*width)
            grad+=Math.abs(luma(i)-luma(i+4))+Math.abs(luma(i)-luma(i+width*4))
          }
          return +(grad/((r-l)*(b-t))).toFixed(2)
        }
        return {face:detail(281,100,320,129),jacket:detail(275,143,325,180)}
      },shot.toString('base64'))
    }
    const normal=await native(true),fine=await native(false)
    console.log('Luma edge contrast at identical framing',normal,fine)
    assert.ok(fine.face>=normal.face*.98&&fine.jacket>=normal.jacket*.98,'detail loss')
  }
  await p.close()
  console.log(ratio+'x',rows.length,'views matched width, height, tap area and scroll span')
}

async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{for(const ratio of [1,1.25,2,3])await measure(browser,ratio)}
  finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
