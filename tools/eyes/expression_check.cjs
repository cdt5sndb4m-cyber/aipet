// The client mirror is the entry point. For close inspection only, put several
// samples of its renderer beside one another. Seek the CSS clocks, never draw an eyelid here.
'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'../..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dest=process.env.BAY_CHECKS||path.join(root,'build/checks',version)
const before=process.argv.includes('--before')
const packed=process.env.BAY_WORLD||(before?'build/eyes-before':'build/world')
const tag=before?'before':'after'
const pathOf=name=>path.join(dest,'bay-eyes-'+tag+'-'+name+'.png')
const ids=['gpt','claude','qwen','glm','kimi','grok','gemini','doubao','wenxin','yuanbao','qianqian','wenwen','shen','chengxi','tangli','wandeng']
async function open(browser,options={},directory=packed){
  const page=await browser.newPage({viewport:{width:390,height:844},...options})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.addInitScript(()=>{window.setInterval=()=>0})
  await page.goto(pathToFileURL(path.resolve(root,directory,'index.html')).href)
  await page.evaluate(()=>{
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    const E=BayWorld,s=window.sample=E.real.fresh(77)
    E.command(s,{type:'avatar',name:'远舟',look:{...BayFaces.defaults},coat:3})
    E.command(s,{type:'sisters'})
    for(const id of s.ids)s.player.contacts[id]={since:s.now}
  })
  return {page,errors}
}
async function mirror(page){
  const log=[]
  for(const id of ids){
    const checks=await page.evaluate(async id=>{
      const start=JSON.stringify(sample)
      BayFitting.mirror(sample,id)
      const box=document.querySelector('.lookStudio[open]')
      const stage=box.querySelector('.lookStage')
      const modes=[]
      for(const pose of ['wait','chat','dine','approach']){
        box.querySelector('[data-pose="'+pose+'"]').click()
        const scene=stage.querySelector('[data-motion]')
        const film=scene.querySelector('.eye-film'),lip=scene.querySelector('.lip-film')
        const gaze=film?.getAnimations().find(a=>a.animationName==='eyes-blink')
        if(!gaze&&!(id==='shen'&&pose==='approach'))throw Error('missing eyes '+[pose,id])
        if(gaze){
          gaze.effect.updateTiming({delay:0})
          // Measure a neutral gaze. A smile has its own hold and is tested separately.
          for(const a of film.getAnimations())if(a!==gaze){
            a.pause();a.effect.updateTiming({delay:0});a.currentTime=180
          }
          const {duration,delay}=gaze.effect.getTiming()
          gaze.pause()
          await gaze.ready
          const keys=gaze.effect.getKeyframes().filter((_,i)=>i%4===2)
          const t=keys[0].offset*duration+delay+duration
          const samples=[]
          for(let i=-4;i<=7;i++){
            gaze.currentTime=t+i*30+1
            samples.push(+getComputedStyle(film).getPropertyValue('--frame'))
          }
          if(!samples.includes(7))throw Error('missing close '+[pose,id,samples,delay,duration,getComputedStyle(film).getPropertyValue('--lid'),gaze.currentTime])
          modes.push([pose,samples,keys.map(k=>Math.round(k.offset*duration))])
          if(pose==='chat'&&!lip?.getAnimations().length)throw Error(id+' no talk')
        }
      }
      if(JSON.stringify(sample)!==start)throw Error(id+' wrote player state')
      return modes
    },id)
    log.push([id,checks])
    if(id==='gpt'){
      await page.locator('.lookStudio[open] [data-pose=chat]').click()
      await page.locator('.lookStudio[open] select[name=crop]').selectOption('neck')
      await page.screenshot({path:pathOf('mirror')})
    }
    await page.locator('.lookStudio[open] [data-exit]').click()
  }
  console.log('mirror',log.length,'residents, 4 poses, 12 samples/blink')
  return log
}
async function sheet(page,group,heading,name,format){
  const actual=await page.evaluate(async ({group,heading,format})=>{
    const M=BayMotion,A=BayAttention
    const frame=()=>new Promise(requestAnimationFrame)
    const area=document.getElementById('compare')||document.body.appendChild(document.createElement('div'))
    area.id='compare'
    area.style='position:fixed;inset:0;z-index:999999;background:#f7f3e9;color:#274349;overflow:hidden;display:grid;grid-template-columns:84px repeat(6,218px);grid-template-rows:54px repeat(4,166px);place-items:center;font:600 20px "Microsoft Yahei",sans-serif;'
    area.replaceChildren()
    function cell(text){
      const el=area.appendChild(document.createElement('div'));el.textContent=text
      return el
    }
    const emote=format==='mood'
    const views=emote?['安静','接话','听着','思索','笑起来','用餐']:['自然睁眼','眼睑落下','闭眼','重新抬起','回看','正面笑眼']
    cell(emote?'表情':['正面','斜侧','侧面'][heading])
    for(const title of views)cell(title)
    const rows=[]
    for(const id of group){
      const who=BayCatalog.characters[id]
      cell(who.name)
      const person=BayIdentity.local(who)
      for(let i=0;i<6;i++){
        const side=heading!==0&&i!==5
        const pose=side?{mode:'walk',heading}:emote&&i===5?{mode:'eat'}:emote&&i||i===5?{mode:'talk'}:{mode:'rest'}
        const wrap=cell('')
        wrap.style='width:214px;height:162px;overflow:hidden;background:#d5e4e0;border-radius:8px'
        wrap.innerHTML=M.draw(person,pose,true)
        const svg=wrap.querySelector('svg')
        svg.style='width:214px;height:162px;max-height:none;display:block'
        rows.push({id,side,i,svg})
      }
    }
    await Promise.all([...new Set(Array.from(area.querySelectorAll('image'),m=>m.getAttribute('href')))].map(url=>{
      const img=new Image();img.src=url;return img.decode()
    }))
    await frame()
    const res=[]
    for(const {id,side,i,svg} of rows){
      const target=svg.querySelector(side?'.cast-side':'.eye-film')
      if(!target)throw Error('missing '+[id,heading])
      const clocks=svg.getAnimations({subtree:true})
      const time=emote?[800,192,5980,2090,8610,1320][i]:i===5?8610:150
      for(const c of clocks){
        c.pause()
        c.effect.updateTiming({delay:0})
        const {duration,delay}=c.effect.getTiming()
        if(c.animationName==='eyes-blink'){
          const frames=c.effect.getKeyframes(),k=1
          const phase=emote||!i||i===5?0:(frames[k+i-1].offset+.0001)
          c.currentTime=delay+duration*(1+phase)
        }else c.currentTime=delay+time
      }
      const actor=svg.querySelector('[data-stride]')
      if(actor)M.orient(actor,heading)
      const node=side?target.querySelector('[data-lids]'):target.parentElement.parentElement
      const pt=(x,y)=>new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse().multiply(node.getScreenCTM()))
      const face=side?{x:0,y:0}:pt(A.width/2,A.height/2)
      if(side){
        const eye=BayCastGuides[id][heading-1].eyes
        const marks=eye.marks?.map(([x,y,u,v])=>[(x+u)/2,(y+v)/2])||eye.film.map(([,q])=>q)
        for(const [x,y] of marks){const p=pt(x,y);face.x+=p.x/marks.length;face.y+=p.y/marks.length}
      }
      const w=side?(heading===1?24:20):27
      svg.setAttribute('viewBox',[face.x-w/2,face.y-w*.299,w,w*162/214].join(' '))
      const style=getComputedStyle(target)
      res.push([id,i,+style.getPropertyValue(side?'--lid':'--frame')])
    }
    await frame()
    return res
  },{group,heading,format})
  if(format!=='mood')for(const [id,i,f] of actual)if(i===2)assert.equal(f,7,id+' did not blink')
  await page.screenshot({path:pathOf(name)})
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const {page,errors}=await open(browser)
    if(!process.argv.includes('--sheets'))await mirror(page)
    await page.setViewportSize({width:1392,height:718})
    for(let offset=0;offset<16;offset+=4){
      const group=ids.slice(offset,offset+4),n=offset/4
      for(const dir of offset===12?[0]:[0,1,2])
        await sheet(page,group,dir,'view-'+n+'-'+dir)
      await sheet(page,group,0,'mood-'+n,'mood')
      console.log('samples',group.join(' '))
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={open,ids,root,version,dest}
