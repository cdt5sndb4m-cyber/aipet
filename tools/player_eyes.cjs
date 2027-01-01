// 在独立浏览器创建页量眼球和眼睑。采的是 CSS 动画实际经过的关键帧。
'use strict'
const path=require('node:path')
const {pathToFileURL}=require('node:url')
function inspect(){
  const form=document.querySelector('#avatar')
  const faces=BayFaces
  let combinations=0,phases=0,maxDrift=0
  for(const frame of [0,1,2])for(const eye of [0,1,2,3]){
    const gap=frame*3,height=2*eye
    for(const [name,value] of Object.entries({frame,eye,gap,height,hair:combinations%9,iris:combinations%6}))
      form.elements.namedItem(name).value=String(value)
    form.querySelector('[data-avatar-view=face]').click()
    const focus=form.querySelector('#facePreview .player-focus')
    const open=focus.querySelector('[data-lid=open]')
    const smile=focus.querySelector('[data-lid]:not([data-lid=open]) [data-eye-art="1"]')
    const balls=[...focus.querySelectorAll('.player-iris circle:first-child')]
    const check=(ok,what)=>{if(!ok)throw Error(faces.frames[frame]+faces.options.eye[eye]+' · '+what)}
    const opacity=el=>{
      let value=1
      for(let p=el;p!==focus;p=p.parentNode)value*=Number(getComputedStyle(p).opacity)
      return value
    }
    // 以眼眶为基准，消去整个角色的缩放、点头和手机屏幕适配。
    const matrix=q=>focus.getScreenCTM().inverse().multiply(q.getScreenCTM())
    check(balls.length===2&&smile,'左右虹膜、笑眼')
    const list=focus.getAnimations()
    for(const a of list){
      a.pause()
      a.effect.updateTiming({delay:0})
      a.currentTime=0
    }
    const blink=list.find(a=>a.animationName==='eyes-blink')
    check(opacity(smile)===Number(eye===1)&&opacity(open)===Number(eye!==1),'静止时保留所选眼型')
    const initial=balls.map(matrix)
    const keys=blink.effect.getKeyframes()
    for(const [i,stage] of [6,7,8,0].entries()){
      blink.currentTime=(keys[i+1].offset+.0001)*blink.effect.getTiming().duration
      check(Number(getComputedStyle(focus).getPropertyValue('--frame'))===stage,'眨眼时序 '+stage)
      check(opacity(open)===Number(stage!==7&&eye!==1),'眨眼漏瞳 '+stage)
      check(opacity(smile)===Number(eye===1),'眨眼误用笑眼 '+stage)
      balls.forEach((q,j)=>{
        const pos=matrix(q),rest=initial[j]
        const drift=Math.max(Math.abs(pos.d/rest.d-1),Math.abs(pos.f-rest.f))
        maxDrift=Math.max(maxDrift,drift)
        check(drift<.001,'眼球随眼睑压扁或漂移 '+stage)
      })
      phases++
    }
    for(const [intent,direction] of [[1,-1],[2,1],[9,0]]){
      focus.style.setProperty('--intent-frame',String(intent))
      check(opacity(smile)===Number(!direction),'交谈笑眼')
      if(direction)check(balls.every((q,j)=>(matrix(q).e-initial[j].e)*direction>.5),'左右眼同向')
    }
    combinations++
  }
  return {combinations,phases,maxDrift}
}
module.exports=inspect
if(require.main===module)(async()=>{
  const {chromium}=require('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'})
    await page.goto(pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href)
    await page.locator('#avatar').waitFor()
    console.log(await page.evaluate(inspect))
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
