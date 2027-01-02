// Verify the built game, with the same clip paths and actuator delays as
// the desktop and mobile web views. No server or saved player is needed.
'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const file=pathToFileURL(path.resolve(__dirname,'../../build/world/index.html')).href

function motionChecks(){
  const stage=document.createElement('div')
  document.body.append(stage)
  stage.style='position:fixed;top:0;left:0;width:500px'
  const check=(ok,n)=>{if(!ok)throw Error(n)}
  const F=BayFaces,M=BayMotion
  const position=(q,x,y)=>new DOMPoint(x,y).matrixTransform(q.getScreenCTM())
  const value=(q,name)=>parseFloat(getComputedStyle(q).getPropertyValue(name))
  function scene(markup){
    stage.innerHTML=markup
    for(const s of stage.querySelectorAll('svg'))s.style.width='500px'
    // Use the shipped phase difference. Resetting all animation delays
    // together would put the two feet and the two speakers in lockstep.
    const actors=[...stage.querySelectorAll('[data-motion]')]
    const t=parseFloat(actors[0].style.getPropertyValue('--beat'))
    for(const q of actors)q.style.setProperty('--beat',(parseFloat(q.style.getPropertyValue('--beat'))-t)+'ms')
    const animations=stage.getAnimations({subtree:true})
    for(const a of animations){
      a.pause()
      if(a.animationName==='eyes-blink')a.effect.updateTiming({delay:0})
    }
    return {
      actors,
      el:q=>stage.querySelector(q),
      seek(ms,blink=0){
        for(const a of animations)a.currentTime=a.animationName==='eyes-blink'?blink*a.effect.getTiming().duration:ms
      }
    }
  }
  const player=look=>({id:'player',coat:1,look:{...F.wardrobe,hair:4,bottom:2,...look}})
  let types=0,steps=0,drift=0,height=0,beats=0,replies=0,aBites=0
  const mouths=q=>[...q.querySelectorAll('[data-mouth]')].map(n=>+getComputedStyle(n).opacity)
  for(let frame=0;frame<3;frame++)for(let eye=0;eye<4;eye++){
    const person=player({frame,eye,iris:(frame+eye)%6,gap:2*frame,height:eye*2})
    const {el,seek}=scene(M.draw(person,{task:'chat',partner:'partner',left:false},true))
    const iris=el('.player-iris'),focus=el('.player-focus'),lids=el('[data-lid=open]')
    for(const [ms,look,vowel] of [[0,2,0],[192,2,1],[428,2,2],[2090,3,0],[8610,9,0]]){
      seek(ms)
      check(value(focus,'--frame')===look,'gaze '+ms)
      const d=new DOMMatrix(getComputedStyle(iris).transform)
      if(look===2)check(d.e>10&&d.f===0,'toward partner')
      if(look===3)check(d.e===0&&d.f>=6,'toward table')
      check(getComputedStyle(lids).opacity===(look===9?'0':'1'),'smile')
      const speaking=mouths(el('.player-speech'))
      check(speaking.reduce((a,b)=>a+b)===1&&speaking[vowel]===1,'speech '+ms)
    }
    const keys=focus.getAnimations().find(a=>a.animationName==='eyes-blink').effect.getKeyframes()
    const smile=el('.player-speech [data-lip="0"]')
    const lift=ms=>{
      seek(ms)
      return new DOMMatrix(getComputedStyle(smile).transform).d
    }
    check(lift(2808)<.7&&lift(8748)>1.5&&value(focus,'--frame')===9,'smile follows reply')
    check(Math.abs(lift(10260)-1)<.001,'smile returns to rest')
    for(const [i,frame] of [6,7,8,2].entries()){
      const portion=keys[1+i].offset+.0001
      seek(192,portion)
      check(value(focus,'--frame')===frame,'blink '+frame)
      check(+getComputedStyle(lids).opacity===+(frame!==7),'one lid at a time')
    }
    types++
  }
  for(const right of [false,true]){
    const a=player({frame:1,eye:2})
    const b={id:'npc5',...F.staffLook(5)}
    const {actors,seek,el}=scene(right?M.windowSeat(b,a,'chat'):M.windowSeat(a,b,'chat'))
    const lips=el('.lip-film'),speaker=el('.player-speech')
    const count=[0,0]
    for(let ms=0;ms<10800;ms+=40){
      seek(ms)
      const mine=value(speaker,'--vowel'),theirs=value(lips,'--vowel')
      check(Number.isFinite(mine)&&Number.isFinite(theirs)&&!(mine&&theirs),'overlap '+ms)
      check(mouths(speaker)[mine]===1,'listener mouth')
      count[0]+=+(mine>0)
      count[1]+=+(theirs>0)
      beats++
    }
    check(actors.length===2&&count.every(n=>n>40),'both speak')
    replies+=count[0]+count[1]
    const bite=scene(M.draw(a,{mode:'eat'},true))
    const mouth=bite.el('.player-speech')
    for(const part of [0,.4]){
      for(const [fraction,vowel] of [[.065,2],[.075,1],[.093,3],[.107,0],[.121,3]]){
        bite.seek((part+fraction)*value(bite.el('[data-motion]'),'--meal'))
        const pose=mouths(mouth)
        check(value(mouth,'--vowel')===vowel&&pose[vowel===3?0:vowel]===1,'chew '+vowel)
        aBites++
      }
    }
  }
  for(let shoes=0;shoes<5;shoes++)for(const bottom of [0,2,5,6]){
    const frame=(shoes+bottom)%3
    const person=player({frame,bottom,shoes,skin:3})
    const {seek,el}=scene(M.draw(person,{task:'approach',left:!!(shoes%2)},true))
    const head=el('.bay-head:has(.figure-head)'),feet=[el('.bay-leg-a .bay-ankle'),el('.bay-leg-b .bay-ankle')]
    const lifts=[0,0]
    let home
    for(let ms=0;ms<900;ms+=25){
      seek(ms)
      const headPoint=position(head,50,23)
      home??=headPoint
      drift=Math.max(drift,Math.abs(home.x-headPoint.x))
      height=Math.max(height,Math.abs(home.y-headPoint.y))
      const y=feet.map((q,i)=>{
        const xy=position(q,i?56:44,118.5)
        const local=xy.matrixTransform(el('.bay-facing').getScreenCTM().inverse())
        check(Math.abs(local.x-(i?56:44))<6,'side kick '+i+' '+ms+' '+local.x)
        return local.y
      })
      check(Math.max(...y)>116&&Math.max(...y)<121,'floor '+ms+' '+y)
      for(const i of [0,1])if(y[i]+3<y[1-i])lifts[i]++
      steps++
    }
    check(lifts.every(n=>n>2),'each foot clears the floor')
  }
  check(drift<.02&&height<8,'unsteady head '+drift+' '+height)
  stage.remove()
  return {faces:types,dialogueSamples:beats,speakingSamples:replies,biteSamples:aBites,
    steps,maxLateralHeadPx:+drift.toFixed(4),maxRisePx:+height.toFixed(3)}
}

async function check(page){
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{window.setInterval=()=>0})
  await page.goto(file)
  const stats=await page.evaluate(motionChecks)
  const editor=page.locator('#avatar'),preview=editor.locator('#facePreview')
  const previous=await page.evaluate(()=>localStorage.getItem('aipet.bay.v1'))
  const view=page.locator('.portraitViewer[open]')
  const buttons=view.locator('.actionViewer button')
  const aim=()=>view.locator('.player-focus').evaluate(q=>['--aim-x','--aim-y'].map(k=>q.style.getPropertyValue(k)))
  await editor.evaluate(el=>{
    for(const [k,v] of Object.entries({frame:2,hair:7,eye:1,coat:1,extra:1,iris:3,skin:2})){
      el.elements.namedItem(k).value=String(v)
    }
  })
  const sizes=[[280,488],[320,560],[375,667],[390,844],[768,1024],[844,390],[1366,768]]
  for(const mode of ['full','face','walk','talk','eat']){
    await editor.locator('[data-avatar-view='+mode+']').click()
    await preview.click()
    assert.equal(await buttons.count(),3)
    assert.equal(await view.locator('svg').first().getAttribute('data-look'),await preview.locator('svg').getAttribute('data-look'))
    if(mode==='eat')assert.ok(await view.locator('.bay-furniture').first().isVisible())
    if(mode==='face'){
      assert.equal(await buttons.first().getAttribute('aria-pressed'),'true')
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        const inside=await view.evaluate(el=>{
          const r=s=>el.querySelector(s).getBoundingClientRect()
          const panel=r('.actionViewer'),body=r('svg'),exit=r(':scope>button')
          return panel.left>=0&&panel.right<=innerWidth&&panel.bottom<=innerHeight&&
            body.top>=exit.bottom-1&&body.bottom<panel.top&&body.left>=0&&body.right<=innerWidth
        })
        assert.ok(inside,'controls '+width+'x'+height)
      }
      await page.setViewportSize({width:390,height:844})
      await buttons.last().tap()
      await page.touchscreen.tap(5,650)
      assert.deepEqual(await aim(),['-1.000','1.000'])
      await page.mouse.move(375,118)
      assert.deepEqual(await aim(),['1.000','-0.550'])
      await page.keyboard.press('ArrowLeft')
      assert.deepEqual(await aim(),['-1.000','0.000'])
      await buttons.nth(1).click()
      const hold=await aim()
      await page.keyboard.press('ArrowRight')
      await page.touchscreen.tap(370,680)
      assert.deepEqual(await aim(),hold)
      assert.ok(await buttons.last().isDisabled())
      await buttons.nth(1).click()
      await page.keyboard.press('ArrowDown')
      assert.deepEqual(await aim(),['0.000','1.000'])
      await page.waitForFunction(()=>!document.querySelector('.portraitViewer .player-focus').style.getPropertyValue('--aim-x'))
      await buttons.last().click()
    }else if(mode==='talk'||mode==='walk'||mode==='eat'){
      const live=await page.evaluate(()=>{
        const view=document.querySelector('.portraitViewer[open] svg')
        const original=document.querySelector('#facePreview svg')
        const ids=new Set([...view.querySelectorAll('[id]')].map(el=>el.id))
        const clips=[...view.outerHTML.matchAll(/url\(#([^)]+)\)/g)].map(m=>m[1])
        // The full dialog hides the tiny map bubble. Every joint, eyelid
        // and lip must retain the start time of the source figure.
        const source=original.getAnimations({subtree:true}).filter(a=>a.animationName&&a.animationName!=='bay-say')
        const copy=view.getAnimations({subtree:true}).filter(a=>a.animationName&&a.animationName!=='bay-say')
        return [clips.length>5&&clips.every(id=>ids.has(id)&&document.querySelectorAll('[id="'+id+'"]').length===1),
          source.length>2&&source.length===copy.length&&source.every((a,i)=>
            a.animationName===copy[i].animationName&&Math.abs(a.currentTime-copy[i].currentTime)<1)]
      })
      assert.deepEqual(live,[true,true],mode+' clips and phase')
    }
    await view.locator(':scope>button').click()
    await page.waitForFunction(()=>!document.querySelector('.portraitViewer'))
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await editor.locator('[data-avatar-view=talk]').click()
  await preview.click()
  assert.ok(await buttons.last().isHidden())
  assert.equal(await view.evaluate(el=>el.getAnimations({subtree:true}).length),0)
  assert.equal(await view.locator('[data-lid=smile]').evaluate(el=>getComputedStyle(el).opacity),'1')
  await view.locator(':scope>button').click()
  assert.equal(await page.evaluate(()=>localStorage.getItem('aipet.bay.v1')),previous)
  assert.deepEqual(errors,[])
  console.log(stats,sizes.length+' sizes, touch, keyboard, pause, rest, reduced motion, save unchanged')
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await check(await browser.newPage({hasTouch:true,reducedMotion:'no-preference'}))}
  finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
