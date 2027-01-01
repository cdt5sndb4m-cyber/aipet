// Run after tools/pack_world.py. Use isolated disposable browser state and the
// shipped SVG/CSS, including the native clients' reduced-motion path.
'use strict'
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const {mailbox}=require('../cast_samples.cjs')
const file=pathToFileURL(path.resolve(__dirname,'../../build/world/index.html')).href

async function check(page){
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{window.setInterval=()=>0})
  await page.goto(file)
  const cast=mailbox()
  const result=await page.evaluate(async()=>{
    const {characters:profiles}=BayCatalog,A=BayAttention,F=BayFaces,M=BayMotion
    const check=(ok,name)=>{if(!ok)throw Error(name)}
    const N=A.neighbors
    for(const [url,layout,rows] of [['cast_eyes.png',A,A.roster.length],['cast_lips.png',A.mouth,A.roster.length],
      ['folk-eyes.png',N,N.marks.length],['folk-lips.png',N.mouth,N.marks.length]]){
      const img=new Image()
      img.src=url
      await img.decode()
      check(img.width===layout.width*layout.columns&&img.height===layout.height*rows,url)
    }
    const stage=document.createElement('div')
    document.body.append(stage)
    stage.style='position:fixed;top:0;left:0;width:500px;display:block;overflow:visible;'
    const actor=id=>BayIdentity.local(profiles[id])
    const frame=q=>+getComputedStyle(q).getPropertyValue('--frame')
    const point=(q,x,y)=>new DOMPoint(x,y).matrixTransform(q.getScreenCTM())
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
    function animate(person,state){
      stage.innerHTML=M.draw(person,state,true)
      const svg=stage.querySelector('svg')
      svg.style.width='500px'
      const animations=stage.getAnimations({subtree:true})
      for(const a of animations){a.pause();a.effect.updateTiming({delay:0})}
      return {
        el:q=>svg.querySelector(q),animations,
        seek(ms){for(const a of animations)a.currentTime=ms}
      }
    }
    let count=0,max=0,faces=0
    const locals=N.marks.map((_,i)=>({id:'city'+i,...F.staffLook(i)}))
    const people=A.roster.flatMap(id=>{
      const p=actor(id)
      return [p,BayTailor.fit(p,{coat:5,bottom:6,shoes:3},F)]
    }).concat(locals)
    for(const variant of people){
      const id=variant.id
      const scene=animate(variant,{task:'chat',partner:'zy',left:false})
      const eye=scene.el('[data-attention]'),film=scene.el('.eye-film'),lip=scene.el('.lip-film')
      const local=eye.dataset.attention.startsWith('folk')
      const spec=local?N:A
      const art=eye.parentElement.querySelector('image')
      const [ox,oy]=local?N.marks[+eye.dataset.attention.slice(4)]:A.roots[id]
      const cx=spec.width/2,cy=spec.height/2
      const origin=()=>local?point(art,ox,oy):point(art,(ox+A.inset+cx)*300/1254,(oy+A.inset+cy)*300/1254)
      const blink=scene.animations.find(a=>a.animationName==='eyes-blink')
      check(!!blink,id+' blink')
      for(const [ms,look,vowel] of [[0,2,0],[192,2,1],[428,2,2],[2090,3,0],[8610,9,0]]){
        scene.seek(ms)
        blink.currentTime=0
        const column=new DOMMatrix(getComputedStyle(film).transform).e
        const mouth=new DOMMatrix(getComputedStyle(lip).transform).e
        check(dist(origin(),point(eye,cx,cy))<.01,id+' eyelid anchor')
        check(frame(film)===look&&column===(1-look)*spec.width,id+' gaze '+ms+' '+frame(film)+' '+column)
        check(mouth===-vowel*spec.mouth.width,id+' vowel '+ms+' '+mouth)
      }
      const shut=blink.effect.getKeyframes()[2].offset*blink.effect.getTiming().duration+5
      blink.currentTime=shut
      check(frame(film)===9,id+' smile interrupted by a blink')
      scene.seek(192)
      blink.currentTime=shut
      check(frame(film)===7,id+' shut')
      blink.currentTime=0
      check(frame(film)===2,id+' open')
      faces++
    }
    for(let i=0;i<20;i++)people.push({id:'npc'+i,...F.staffLook(i)})
    for(const id of ['supply2','city17','city130'])people.push({id,...F.staffLook(0)})
    for(let i=0;i<18;i++)people.push({id:'player',look:{...F.wardrobe,frame:Math.floor(i/6),shape:i%3},coat:i%6})
    for(const [i,p] of people.entries()){
      for(const left of [true,false]){
        const scene=animate(p,{task:'dine',spot:'seat1',partner:'zy',windowSeat:i%2===0,left})
        const el=scene.el
        const face=el('.bay-head:has(.figure-head)'),lip=el('[data-speech]')
        const spoon=el('.bay-spoon'),rice=el('.bay-rice')
        const d=parseFloat(el('[data-motion]').style.getPropertyValue('--meal'))
        const target=el('.bay-bite').dataset.lips.split(' ').map(Number)
        check(!!el('[data-grip=cuff]')&&!!el('[data-grip=wrist]'),p.id+' cloth')
        for(const t of [1.48,8.68]){
          scene.seek(t*d/18)
          const mouth=point(face,...target)
          const error=dist(point(spoon,-24,-.8),mouth)
          max=Math.max(max,error)
          check(error<.18,p.id+' spoon '+t+' '+error)
          if(lip){
            const strip=lip.dataset.speech.startsWith('folk')?N.mouth:A.mouth
            check(dist(point(lip,strip.width/2,strip.height/2),mouth)<.018,p.id+' mouth '+t)
            check(new DOMMatrix(getComputedStyle(el('.lip-film')).transform).e===-strip.width,p.id+' bite')
          }
          const food=()=>new DOMMatrix(getComputedStyle(rice).transform).a
          check(food()===1,p.id+' no food before eating')
          scene.seek((t+.56)*d/18)
          check(food()===0,p.id+' food left after eating')
          count++
        }
      }
    }
    const clerk={id:'npc5',...F.staffLook(5)}
    for(const [task,spot,anim,sequence,extra] of [
      ['serveDish','seat0','eyes-carry',[[0,2],[1300,5],[1750,3],[3060,10]]],
      ['serve','till','eyes-counter',[[0,10],[2010,2],[3320,5],[6100,3]]],
      ['write','desk','eyes-job',[[0,3],[1600,5],[3020,10]]],
      ['cook','stove','eyes-board',[[0,3],[1600,4],[2500,3],[4000,5],[10800,10]]],
      ['cook','stove','eyes-knife',[[0,3],[1040,5],[2710,3],[5310,4]],{prep:{step:'prep',minute:1}}],
      ['cook','stove','eyes-lid',[[0,3],[3500,5],[6100,3],[11600,2],[22000,4]],{prep:{heat:'low',minute:5}}],
      ['place','shelf','lookAtParcel',[[0,3],[4350,2],[8000,5],[14600,4],[33300,10]],
        {blueBox:true,units:2,subminute:0}]
    ]){
      const scene=animate(clerk,{task,spot,...extra})
      check(scene.animations.some(a=>a.animationName===anim),anim)
      const blink=scene.animations.find(a=>a.animationName==='eyes-blink')
      for(const [t,look] of sequence){
        scene.seek(t)
        blink.currentTime=0
        check(frame(scene.el('.eye-film'))===look,anim+' '+t)
      }
    }
    stage.remove()
    return {faces,contacts:count,worstPixelError:+max.toFixed(4)}
  })
  await page.evaluate(before=>{
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    const s=BayWorld.load(before).state
    const original=BayWorld.save(s)
    window.isUnchanged=()=>original===BayWorld.save(s)
    BayFitting.mirror(s,'shen')
  },cast.before)
  const dialog=page.locator('.lookStudio'),stage=dialog.locator('.lookStage')
  await dialog.locator('[data-pair-preview]').click()
  const pair=await stage.evaluate(host=>[...host.querySelectorAll('[data-motion]')].map(q=>[
    parseFloat(q.style.getPropertyValue('--meal')),parseFloat(q.style.getPropertyValue('--beat'))]))
  assert.equal(pair.length,2)
  const [[d,x],[other,y]]=pair
  assert.equal(d,other)
  assert.equal(Math.abs(x-y),Math.round(d*.245))
  for(const width of [320,348,390,510,511,768,1100]){
    await page.setViewportSize({width,height:694})
    const ok=await dialog.evaluate(host=>{
      const box=q=>q.getBoundingClientRect()
      const within=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1
      const frame=box(host.querySelector('.windowSeat'))
      const [a,b]=Array.from(host.querySelectorAll('.bay-spoon'),q=>new DOMPoint(-24,-.8).matrixTransform(q.getScreenCTM()))
      const mid=(frame.left+frame.right)/2
      return within(box(host),{left:0,right:innerWidth})&&host.scrollWidth<=host.clientWidth+1&&
        Math.abs(frame.width*2/3-frame.height)<1&&a.x>frame.left&&a.x<mid&&b.x>mid&&b.x<frame.right&&
        [a,b].every(p=>p.y>frame.top&&p.y<frame.bottom)&&
        [...host.querySelectorAll('select,button')].every(q=>!q.offsetWidth||within(box(q),box(host)))
    })
    assert.ok(ok,'width '+width)
  }
  await dialog.locator('select[name=ornament]').selectOption('2')
  await dialog.locator('[data-pose=chat]').click()
  assert.equal(await stage.locator('[data-motion=talk]').count(),2)
  assert.equal(await stage.locator('.bay-spoon').count(),0)
  assert.equal(await stage.locator('[data-piece=hands-7]').count(),1)
  await page.emulateMedia({reducedMotion:'reduce'})
  const quiet=await stage.evaluate(el=>[...el.querySelectorAll('[data-attention],[data-speech]')].map(q=>getComputedStyle(q).display))
  assert.deepEqual(quiet,['none','none'])
  await dialog.locator('[data-pose=dine]').click()
  assert.equal(await stage.evaluate(el=>el.getAnimations({subtree:true}).length),0)
  await dialog.locator('[data-pose=approach]').click()
  assert.equal(await stage.locator(':scope>svg').count(),1)
  await dialog.locator('[data-reset]').click()
  assert.equal(await dialog.locator('[data-pair-preview]').getAttribute('aria-pressed'),'false')
  assert.equal(await dialog.locator('select[name=ornament]').inputValue(),'0')
  await dialog.locator('[data-exit]').click()
  assert.equal(await page.evaluate(()=>window.isUnchanged()),true)
  assert.deepEqual(errors,[])
  console.log(result,'7 widths, preview, costume, reduced motion, save stable')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await check(await browser.newPage({reducedMotion:'no-preference'}))}
  finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
