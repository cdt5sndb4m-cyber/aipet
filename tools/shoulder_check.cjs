// Detect partial as well as completely transparent cuts where sleeves meet
// shoulders. Only count pixels solid well inside the original silhouette.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const root=path.resolve(__dirname,'..'),world=path.join(root,'build/world')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version)
const before=process.argv.includes('--baseline')
const label='bay-shoulders-'+(before?'before-':'')
const viewport={width:1200,height:896}

async function paint(page){
  const ids=await page.evaluate(async()=>{
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    const grid=document.createElement('div')
    grid.id='seams'
    document.body.append(grid)
    grid.style.cssText='position:fixed;inset:0;z-index:99999;background:#000;display:grid;grid-template-columns:repeat(4,300px);grid-auto-rows:224px'
    const people=Object.values(BayCatalog.profiles).map(p=>BayIdentity.local(p))
    for(const p of people){
      const fig=document.createElement('div')
      fig.dataset.person=p.id
      fig.style.cssText='overflow:hidden;margin:0;width:300px;height:224px'
      grid.append(fig)
      fig.innerHTML=BayMotion.draw(p,{task:'chat',partner:'npc1'},true)
      const [x,y]=BayPlates.plates[p.id].neck,scale=.393,px=2.65
      const w=300*scale/px,h=224*scale/px
      const svg=fig.firstElementChild
      svg.setAttribute('viewBox',[50+(x-150)*scale-w/2,1+(y+16)*scale-h/2,w,h].join(' '))
      svg.style.cssText='width:100%;height:100%;display:block'
      if(!svg.querySelector('.figure-chest'))throw Error('Missing original shoulder '+p.id)
    }
    await Promise.all([...new Set(Array.from(grid.querySelectorAll('image'),e=>e.getAttribute('href')))]
      .map(file=>{const i=new Image();i.src=file;return i.decode()}))
    return people.map(p=>p.id)
  })
  assert.equal(ids.length,14)
  for(const id of ids){
    const data=fs.readFileSync(path.join(world,id+'_idle.png')).toString('base64')
    await page.evaluate(async({id,data})=>{
      const pic=new Image()
      pic.src='data:image/png;base64,'+data
      await pic.decode()
      const c=document.createElement('canvas'),n=c.width=c.height=600
      const g=c.getContext('2d')
      g.drawImage(pic,0,0,n,n)
      const pixels=g.getImageData(0,0,n,n).data
      const area=new Uint8Array(n*n)
      // Stay 3 painted units inside the silhouette. Hair wisps, translucent
      // trim, empty space between arms and body and moving outlines are exempt.
      for(let y=6;y<n-6;y++)for(let x=6;x<n-6;x++){
        const index=y*n+x
        if(pixels[index*4+3]<242)continue
        let solid=true
        for(let j=-6;j<=6&&solid;j++)for(let k=-6;k<=6;k++){
          if(pixels[4*(index+n*j+k)+3]<242){solid=false;break}
        }
        if(solid)area[index]=1
      }
      document.querySelector('#seams>[data-person="'+id+'"]').inside=area
    },{id,data})
  }
}

async function inspect(page,at){
  await page.evaluate(async at=>{
    const grid=document.getElementById('seams')
    grid.style.background='#000'
    const moves=grid.getAnimations({subtree:true})
    for(const a of moves){
      const time=a.effect.getTiming()
      a.pause()
      a.currentTime=time.delay+at*time.duration
    }
    await Promise.all(moves.map(a=>a.ready))
  },at)
  const black=await page.screenshot()
  await page.evaluate(()=>document.getElementById('seams').style.background='#fff')
  const white=await page.screenshot()
  const scores=await page.evaluate(async({at,black,white})=>{
    async function read(data){
      const i=new Image()
      i.src='data:image/png;base64,'+data
      await i.decode()
      const c=document.createElement('canvas')
      c.width=i.width;c.height=i.height
      const g=c.getContext('2d')
      g.drawImage(i,0,0)
      return g.getImageData(0,0,c.width,c.height).data
    }
    const [a,b]=await Promise.all([read(black),read(white)])
    const result=[]
    for(const fig of document.querySelectorAll('#seams>div')){
      const id=fig.dataset.person,p=BayPlates.plates[id],bounds=fig.getBoundingClientRect()
      const chest=fig.querySelector('.figure-chest').getScreenCTM()
      const inv=chest.inverse()
      const seam=document.createElement('canvas')
      seam.width=bounds.width;seam.height=bounds.height
      const g=seam.getContext('2d')
      g.setTransform(chest.a,chest.b,chest.c,chest.d,chest.e-bounds.x,chest.f-bounds.y)
      g.lineWidth=5
      g.strokeStyle='#00f'
      g.stroke(new Path2D(p.head))
      g.strokeStyle='#f00'
      for(const arm of p.arms)g.stroke(new Path2D(arm[4]))
      const joint=g.getImageData(0,0,seam.width,seam.height).data
      let covered=0,open=0,shoulder=0,underJaw=0,worst=0,where=null
      for(let j=0;j<seam.height;j++)for(let i=0;i<seam.width;i++){
        const k=4*(j*seam.width+i)
        if(joint[k+3]<170)continue
        const x=bounds.x+i,y=bounds.y+j
        const u=inv.a*(x+.5)+inv.c*(y+.5)+inv.e,v=inv.b*(x+.5)+inv.d*(y+.5)+inv.f
        if(v<p.neck[1]-13||v>p.waist[1]-5||!fig.inside[Math.floor(v*2)*600+Math.floor(u*2)])continue
        const n=4*(y*innerWidth+x)
        const loss=Math.round((b[n]-a[n]+b[n+1]-a[n+1]+b[n+2]-a[n+2])/3)
        covered++
        if(loss>worst){worst=loss;where=[+u.toFixed(1),+v.toFixed(1)]}
        if(loss>=65)open++
        if(loss>=28){
          if(joint[k]>120)shoulder++
          else underJaw++
        }
      }
      result.push({at,id,covered,open,shoulder,underJaw,worst,where})
    }
    return result
  },{at,black:black.toString('base64'),white:white.toString('base64')})
  if(at===.5||at===.174){
    await page.evaluate(()=>document.getElementById('seams').style.background='#68dce6')
    await page.screenshot({path:path.join(dir,label+Math.round(at*1000)+'.png')})
  }
  return scores
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage({viewport})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(path.join(world,'index.html')).href)
    await paint(page)
    const results=[]
    for(const at of [0,.174,.21,.4,.5,.62,.74,.78,.91])results.push(...await inspect(page,at))
    fs.writeFileSync(path.join(dir,label+'measurements.json'),JSON.stringify(results))
    const total=key=>results.reduce((s,q)=>s+q[key],0)
    console.log(results.length,'poses',total('covered'),'interior samples',total('open'),'deep gaps, including',
      results.filter(q=>q.open>0).length,'poses. Sleeve/neck translucent pixels',total('shoulder'),total('underJaw'))
    const worst=results.slice().sort((a,b)=>b.worst-a.worst)
    console.log('Worst background contribution',JSON.stringify(worst.slice(0,2)))
    assert.deepEqual(errors,[])
    assert.equal(results.length,126)
    assert.ok(results.every(q=>q.covered>300))
    if(!before)assert.deepEqual(results.filter(q=>q.shoulder||q.underJaw).slice(0,3),[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
