// Offline street lighting. Inspect the same rendered layer that travels
// through the dressing room, camera tiles and the actual bus viewport.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const K=require('./film_samples.cjs')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=process.env.BAY_CHECKS||path.join(root,'build/checks',version)
const file=pathToFileURL(path.join(root,'build/world/index.html')).href
const key='aipet.bay.v1',errors=[]
const stamp=name=>path.join(dir,'bay-light-'+name+'.png')

// Resizing should reframe the current street without remounting its actors.
// A full redraw would also rewind every running CSS motion in the scene.
async function reframe(p){
  const person=await p.waitForSelector('#pins .pin.walker .clerk > svg')
  const rows=[]
  try{
    for(const [width,height] of [[393,852],[710,354],[280,490],[884,762],[1272,820]]){
      await p.setViewportSize({width,height})
      const row=await person.evaluate(async el=>{
        // Fixed test clocks may advance JS frame callbacks before the
        // browser's layout pass. Measure after native resize delivery.
        await new Promise(done=>{
          const observer=new ResizeObserver(()=>{observer.disconnect();done()})
          observer.observe(document.getElementById('map'))
        })
        const live=document.querySelector('#pins .pin.walker .clerk > svg')
        const box=live.getBoundingClientRect(),map=document.getElementById('map').getBoundingClientRect()
        const x=box.x+box.width/2,y=box.y+box.height/2
        return {width:innerWidth,same:live===el,visible:box.width>0&&x>map.left&&x<map.right&&y>map.top&&y<map.bottom}
      })
      rows.push(row)
    }
  }finally{await person.dispose()}
  console.log('Resize',rows.filter(r=>r.same).length,'of',rows.length,'kept the same figure')
  assert.deepEqual(rows.filter(r=>!r.same||!r.visible),[])
  return rows
}

async function street(p,raw){
  const moments=[[329,'night'],[330,'dawn'],[434,'dawn'],[435,'day'],
    [1009,'day'],[1010,'dusk'],[1139,'dusk'],[1140,'night'],[820,'day',true],[1211,'night',true]]
  const rows=[]
  for(const [at,phase,rain=false] of moments){
    const row=await p.evaluate(async({raw,at,rain})=>{
      const s=BayWorld.load(raw).state
      s.now=s.now-s.now%1440+1440+at
      for(let seed=1;seed<100;seed++){
        s.seed=seed
        if((BayWorld.weather(s)==='雨')===rain)break
      }
      BayView.render(s,null)
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const map=document.getElementById('map')
      const style=(q,k='filter')=>{
        const el=map.querySelector(q)
        return el?getComputedStyle(el)[k]:null
      }
      const water=map.querySelector('.sea-light')
      const guest={name:'A',state:{task:'wait',spot:'seat0'},art:()=>''}
      const room=BayArcade.wall('coffee',at,rain)
      const booth=BayBooth.service('boli92',[guest],at,rain)
      const hall=BayEntry.view(s)
      const open=BayWorld.open('cafe',s.now)
      const bake=BayCafe.page({...s,player:{...s.player,room:BayWorld.bread.room}})
      const book=BayBookshop.room(at,rain)
      const coast=bayCoast(at,rain,2,true)
      const skies=[room,booth,hall,bake].map(m=>m.match(/data-(?:sky|light)="([^"]+)"/)?.[1]??null)
      const dark=[room.includes('arcade-evening.png'),book.includes('y="-256"'),coast.includes('#151d4a45')]
      const clockText=document.getElementById('time').textContent,forecast=document.getElementById('weather').textContent
      return {at,open,skies,dark,clockText,forecast,phase:map.dataset.light,rain:map.classList.contains('rain'),night:map.classList.contains('night'),
        background:document.body.classList.contains('bay-night'),
        canvas:document.getElementById('paintedTown').dataset.light.split('/').slice(0,2),
        vehicle:style('.busItem .streetVehicle'),people:style('#pins .pin.walker .clerk'),
        lamps:style('.busItem .streetLamp','opacity'),pool:style('.busItem .streetPool','opacity'),street:style('.front .awning'),
        label:style('.pin.walker b'),ribbon:style('.busItem text'),
        shine:water?.querySelectorAll('path').length,still:style('.sea-light path','animationName'),
        shelter:map.querySelectorAll('.busItem .streetVehicle').length}
    },{raw,at,rain})
    rows.push(row)
    console.log(at,phase,rain?'wet':'dry',row.shelter,'vehicles and stops',row.lamps,'lamp level',row.shine,'tide layers')
    if([330,435,1010,1140,820,1211].includes(at)){
      await p.screenshot({path:stamp(phase+(rain?'-rain':'')),animations:'disabled'})
    }
    assert.equal(row.rain,rain)
    assert.equal(row.forecast.startsWith('雨'),rain)
    assert.equal(row.clockText.slice(-5),[Math.floor(at/60),at%60].map(n=>String(n).padStart(2,'0')).join(':'))
    assert.equal(row.night,phase==='night')
    assert.equal(row.background,row.night)
    const sky=rain&&phase!=='night'?'rain':phase
    assert.deepEqual(row.skies,[phase,phase,sky,row.open?sky:null])
    assert.deepEqual(row.dark,Array(3).fill(row.night))
    assert.equal(row.phase,phase)
    assert.deepEqual(row.canvas,[phase,String(rain)])
    assert.ok(row.shelter>=2&&row.vehicle&&row.people&&row.lamps!==null,JSON.stringify(row))
    assert.deepEqual([row.street,row.label,row.ribbon],['none','none','none'])
    const daylight=phase==='day'&&!rain
    assert.equal(row.vehicle==='none',daylight)
    assert.equal(row.people==='none',daylight)
    assert.equal(+row.lamps===0,daylight)
    assert.ok(row.pool!=null&&Math.abs(+row.pool-row.lamps*(rain?1:.46))<1e-5)
    assert.equal(row.still,'none')
    assert.ok(row.shine>=3)
  }
  assert.ok(rows.some(row=>row.shine===4))
  return rows
}
async function glass(p){
  const result=await p.evaluate(()=>{
    const art=BayLandscape,names=['rose','sage','lemon','bay','ivory','coral','ocean','hotel']
    const stage=document.createElement('canvas')
    stage.id='glassProof'
    stage.width=8*200;stage.height=558
    stage.style.cssText='position:fixed;inset:0;background:#172b49;z-index:99999'
    const pen=stage.getContext('2d',{willReadFrequently:true})
    const rows=[]
    function layer(w,h){
      const canvas=document.createElement('canvas')
      canvas.width=w;canvas.height=h
      return canvas.getContext('2d',{willReadFrequently:true})
    }
    for(const [index,name] of names.entries()){
      const [,,a,b]=Object.values(art.sheets).find(sheet=>Object.hasOwn(sheet,name))[name]
      const base=layer(a,b),mask=layer(a,b)
      art.stamp(base,name,a/2,b,a,b,false)
      let count=0
      art.illuminate(mask,name,a/2,b,a,b,false,1,true,1,()=>count++)
      const image=base.getImageData(0,0,a,b).data,lit=mask.getImageData(0,0,a,b).data
      let coverage=0,leaks=0
      for(let i=0;i<image.length;i+=4)if(lit[i+3]>32){
        coverage++
        if(image[i+3]<32||image[i+2]<=image[i]+8||image[i+2]<=image[i+1]+1||lit[i]<lit[i+2])leaks++
      }
      rows.push({name,count,coverage,leaks})
      const w=192,h=w*b/a,x=100+index*200
      pen.filter='brightness(.42) saturate(.82)'
      art.stamp(pen,name,x,547,w,h,false)
      pen.filter='none'
      art.illuminate(pen,name,x,547,w,h,false,1,true,1,(x,y,r,color,alpha)=>{
        const light=pen.createRadialGradient(x,y,0,x,y,r)
        light.addColorStop(0,color)
        light.addColorStop(1,color+'00')
        pen.save()
        pen.globalCompositeOperation='screen'
        pen.globalAlpha=alpha
        pen.fillStyle=light
        pen.fillRect(x-r,y-r,2*r,2*r)
        pen.restore()
      })
    }
    document.body.append(stage)
    return rows
  })
  await p.setViewportSize({width:1600,height:558})
  await p.locator('#glassProof').screenshot({path:stamp('glass'),animations:'disabled'})
  await p.evaluate(()=>document.getElementById('glassProof').remove())
  console.log(result.map(r=>r.name+' '+r.coverage+'/'+r.leaks).join(', '),'lit/leaked pixels')
  for(const row of result)assert.ok(row.count>0&&row.coverage>35&&row.leaks===0,JSON.stringify(row))
  return result
}
// Compare the clipped and full-resident cameras on both sides of each
// type of district crossing after a cold draw and a warm cached draw.
async function seams(p){
  const stats=await p.evaluate(()=>{
    const S=BayScenery,C=BayCity
    const size=(w,h)=>{
      const item=document.createElement('canvas')
      item.width=w;item.height=h
      item.getContext('2d',{alpha:false,willReadFrequently:true})
      return item
    }
    const w=448,h=372,source=size(1,1),other=size(1,1),clipped=size(w,h)
    const pixels=(can,x=0,y=0,width=w,height=h)=>can.getContext('2d').getImageData(x,y,width,height).data
    const result=[]
    for(const [id,east,t,rain] of [[0,true,1211,false],[0,false,1211,true],[17,true,344,false],
      [54,false,1070,false],[62,true,1180,true],[55,false,1310,false]]){
      const x=east?C.zones[1].x+90-w/2:210,y=east?230:C.zones[8].y+100-h/2
      const regions=S.panels(id,x,y,w,h)
      S.releasePanels()
      S.paint(source,t,rain,id)
      const errors=[]
      for(let j=0;j<2;j++){
        S.panorama(clipped,source,x,y,w,h,t,rain)
        const part=pixels(clipped)
        let max=0,delta=0
        for(const tile of regions){
          const {sx,sy,u,v,w:a,h:b}=tile
          const ref=tile.id===id?source:other
          if(ref===other)S.paint(ref,t,rain,tile.id)
          const expect=pixels(ref,sx,sy,a,b)
          for(let row=0;row<b;row++)for(let col=0;col<a*4;col++){
            const d=Math.abs(expect[row*a*4+col]-part[((row+v)*w+u)*4+col])
            max=Math.max(max,d)
            delta+=d
          }
        }
        errors.push({max,delta})
      }
      result.push({id,east,t,rain,regions:regions.length,errors})
    }
    S.releasePanels()
    return result
  })
  for(const row of stats){
    assert.equal(row.regions,2)
    assert.deepEqual(row.errors[0],row.errors[1])
    assert.ok(row.errors[0].max<=4,JSON.stringify(row))
  }
  console.log('Six crossings in both cache states. Worst channel difference',Math.max(...stats.map(s=>s.errors[0].max)))
  return stats
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const raw=K.save(1211,[K.begin[0]],2)
    const p=await browser.newPage({viewport:{width:1272,height:820},reducedMotion:'reduce'})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
    await p.clock.setFixedTime(new Date(JSON.parse(raw).wallTime+1000))
    await p.addInitScript(([key,save])=>localStorage.setItem(key,save),[key,raw])
    await p.goto(file)
    assert.equal(await p.evaluate(()=>BayScenery.ready),true)
    const before=await p.evaluate(key=>localStorage.getItem(key),key)
    const screens=await reframe(p)
    const times=await street(p,raw)
    const windows=await glass(p)
    const edges=await seams(p)
    assert.deepEqual(errors,[])
    assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),before)
    fs.writeFileSync(path.join(dir,'bay-light.json'),JSON.stringify({times,windows,edges,screens}))
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
