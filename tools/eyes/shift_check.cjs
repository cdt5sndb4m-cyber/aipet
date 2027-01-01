// Put the turn cue in the middle of an actual blink. A look towards the
// next leg of the walk may move the pupils but must not reopen either eye.
'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {open,dest,ids}=require('./expression_check.cjs')
const {mount}=require('./review.cjs')
const ticks=[-40,20,85,137,220]
const views=[0,1,2]
const result=key=>path.join(dest,'bay-eyes-'+key+'.png')
async function shen(page,before){
  const width=206,height=150
  await page.setViewportSize({width:5*width,height:4*height})
  const items=[...views,0].flatMap((angle,i)=>ticks.map(at=>({id:'shen',angle,at,turn:i===3})))
  await page.evaluate(mount,{items,columns:5,width,height})
  const capture=await page.evaluate(async({width,height})=>{
    const out=[]
    for(const sample of samples){
      const {svg,clocks,actor,angle,at,turn}=sample
      const gaze=actor.querySelector('.shen-gaze')
      const moves=gaze.getAnimations()
      const blink=moves.find(a=>a.animationName==='eyes-blink')||moves.find(a=>a.animationName==='shen-attention')
      const keys=blink.effect.getKeyframes()
      const start=blink.animationName==='eyes-blink'?keys[1]:keys.find(k=>Math.abs(k.offset-.154)<.00001)
      if(!start)throw Error('no first blink '+JSON.stringify(keys.slice(0,5)))
      for(const a of clocks){
        a.currentTime=a===blink?start.offset*blink.effect.getTiming().duration+at:130
      }
      if(turn)BayMotion.orient(actor,1,true)
      const pivot=svg.getScreenCTM().inverse().multiply(actor.getScreenCTM())
      const eye=new DOMPoint(52,28.7).matrixTransform(pivot)
      const w=26,h=w*height/width
      svg.setAttribute('viewBox',[eye.x-w/2,eye.y-h/2,w,h].join(' '))
      const face=+getComputedStyle(actor).getPropertyValue('--face-row')
      const translate=new DOMMatrix(getComputedStyle(gaze).transform).f
      out.push(Math.round(1-(translate+face*12.5)/100))
    }
    await new Promise(requestAnimationFrame)
    return out
  },{width,height})
  console.log(before?'baseline':'candidate','shen',JSON.stringify(capture))
  await page.screenshot({path:result('shen-'+(before?'before':'after'))})
  if(!before){
    for(let i=0;i<4;i++)assert.deepEqual(capture.slice(i*5+1,i*5+4),[4,5,4],'shen '+i)
  }
}
async function turns(page){
  const data=await page.evaluate(async ids=>{
    const next=()=>new Promise(requestAnimationFrame)
    const pick=(el,name)=>el.getAnimations().find(a=>a.animationName===name)
    const snap=(el,key)=>+getComputedStyle(el).getPropertyValue(key)
    const output={}
    for(const id of ids){
      const poses=[]
      BayFitting.mirror(sample,id)
      const dialog=document.querySelector('.lookStudio[open]')
      const stage=dialog.querySelector('.lookStage')
      const choose=p=>dialog.querySelector('[data-pose="'+p+'"]').click()
      const timing=actor=>{
        const clock=pick(actor,'eyes-blink')
        if(!clock)throw Error('missing blink '+id+' '+actor.className.baseVal)
        const {duration,delay}=clock.effect.getTiming()
        const phase=parseFloat(getComputedStyle(actor).getPropertyValue('--eye-time'))
        return [Math.round(duration),Math.round(delay-phase)]
      }
      // Inspect every beat, including the loop boundary. Read the CSS
      // variables on the actual actor instead of parsing CSS text.
      async function cycle(eye){
        const blink=pick(eye,'eyes-blink')
        const frames=blink.effect.getKeyframes()
        const {duration,delay}=blink.effect.getTiming()
        const close=frames.slice(1,-1).filter((_,i)=>i%4===0)
        if(close.length!==14||frames.length!==58)throw Error(id+' blink keyframes')
        const gaps=close.map((beat,i)=>Math.round(duration*((close[i+1]?.offset??(close[0].offset+1))-beat.offset)))
        if(new Set(gaps).size<10||gaps.filter(ms=>ms<650).length!==1||Math.min(...gaps)<300||
           Math.max(...gaps)>7000)throw Error(id+' blink gaps '+gaps.join(','))
        blink.pause()
        await blink.ready
        const first=duration*Math.ceil(Math.abs(delay)/duration)+delay
        for(let k=1;k<frames.length-1;k++){
          const a=frames[k].offset,b=frames[k+1].offset
          blink.currentTime=first+duration*(a+b)/2
          const expected=[6,7,8,0][(k-1)%4]
          if(snap(eye,'--lid')!==expected)throw Error(id+' incorrect eyelid '+k)
        }
        blink.currentTime=first+duration*(1+(frames[1].offset+frames[2].offset)/2)
        if(snap(eye,'--lid')!==6)throw Error(id+' loop boundary')
      }
      for(const pose of ['wait','chat','dine','approach']){
        choose(pose)
        await next()
        const actor=stage.querySelector('[data-stride]')
        const eye=stage.querySelector('.eye-film,.shen-gaze')
        poses.push(timing(eye))
        if(pose==='wait')await cycle(eye)
        if(!actor)continue
        const side=id==='shen'?eye:actor.querySelector('.cast-side')
        const gait=actor.querySelector('.shen-strip,.cast-clock').getAnimations()[0]
        const lids=[...new Set([pick(eye,'eyes-blink'),pick(side,'eyes-blink')])]
        const clocks=stage.getAnimations({subtree:true})
        for(const a of clocks)a.pause()
        await Promise.all(clocks.map(a=>a.ready))
        for(const a of lids){
          const {duration,delay}=a.effect.getTiming()
          const closed=a.effect.getKeyframes()[2]
          // The document may already be several cycles old. Seeking to a
          // negative *local* time makes a paused CSS animation inactive,
          // even if its delay is more negative. Pick the next closed beat.
          const target=delay+duration*closed.offset+7
          a.currentTime=target+duration*Math.max(0,Math.ceil((a.currentTime-target)/duration))
          if(a.effect.getComputedTiming().progress==null)throw Error(id+' outside active blink')
        }
        for(const angle of [0,2,-1,1,-2,0]){
          const from=Number(actor.dataset.facing)
          const start=gait.currentTime
          BayMotion.orient(actor,angle,true)
          for(const step of BayMotion.turnPlan(from,angle)){
            gait.currentTime=start+step.at
            await next()
            if(!side.isConnected||!lids.includes(pick(side,'eyes-blink')))throw Error(id+' restarted on turn')
            const shut=id==='shen'?5:7
            if(snap(side,'--lid')!==shut||snap(eye,'--lid')!==shut){
              const trace=[side,eye].map(el=>{
                const a=pick(el,'eyes-blink')
                const {duration,delay,progress}=a.effect.getComputedTiming()
                return {lid:snap(el,'--lid'),state:a.playState,pending:a.pending,time:a.currentTime,duration,delay,progress,original:lids.includes(a)}
              })
              throw Error(id+' phase changed '+[from,angle,step.n,step.at]+' '+JSON.stringify(trace))
            }
            if(id==='shen'){
              const row=snap(actor,'--face-row')
              const f=new DOMMatrix(getComputedStyle(side).transform).f
              if(row>=0&&Math.abs(f+400+row*12.5)>.01)throw Error(id+' turn overrode closed eye '+[f,row])
            }else if(snap(eye,'--frame')!==7)throw Error(id+' front missing during turn')
          }
        }
        poses.push(timing(side))
      }
      output[id]=poses
      dialog.querySelector('[data-exit]').click()
    }
    return output
  },ids)
  for(const [id,poses] of Object.entries(data)){
    assert.ok(poses.length>=4)
    for(const p of poses){
      assert.ok(Number.isFinite(p[1])&&Math.abs(p[1]-poses[0][1])<=1,id+' clock '+JSON.stringify(poses))
      assert.equal(p[0],poses[0][0],id+' blink period')
    }
  }
  assert.equal(new Set(Object.values(data).map(poses=>poses[0][1])).size,ids.length)
  console.log('14 blinks per cycle and continuous turn phases for',Object.keys(data).length,'people')
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  const before=process.argv.includes('--before')
  try{
    const {page,errors}=await open(b,{},before?(process.env.BAY_BASELINE||'build/eyes-before'):(process.env.BAY_WORLD||'build/world'))
    if(!before)await turns(page)
    await shen(page,before)
    assert.deepEqual(errors,[])
    await page.close()
  }finally{await b.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
