// Start from the phone button with a legal, disposable first-day visit.
// Use no contact injection and do not call the mirror renderer directly.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {visit}=require('../whisper_samples.cjs')
const {root,ids,dest}=require('./expression_check.cjs')
const B=require('../../World/catalog'),E=require('../../World/session')
const url=pathToFileURL(path.resolve(root,process.env.BAY_WORLD||'build/world','index.html')).href
const samples={gpt:'listen',claude:'think',qwen:'shy',glm:'listen',kimi:'joy',grok:'think',
  gemini:'shy',doubao:'joy',wenxin:'listen',yuanbao:'think',qianqian:'shy',wenwen:'joy',
  shen:'listen',chengxi:'think',tangli:'shy',wandeng:'joy'}
function sample(id){
  const sister=B.sisters.find(p=>p.id===id)
  if(!sister)return visit(id).file()
  const base=visit('qwen'),at=sister.start+20
  return base.file(at,[],{version:28,commands:[base.steps[0],{type:'sisters',time:0,id:'player'},
    {type:'depart',time:at-43,id:'player',site:E.city.venues[sister.work]},
    {type:'introduce',time:at,id}]})
}
async function check(browser,id){
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url())})
  page.setDefaultTimeout(10000)
  const save=sample(id),key='aipet.bay.v1',mood=samples[id],s=E.load(save).state
  const read=()=>page.evaluate(k=>localStorage.getItem(k),key)
  const tap=selector=>page.locator(selector).first().tap()
  const action=selector=>tap('.lookStudio[open] '+selector)
  try{
    assert.ok(E.presence.known(s,id))
    await page.addInitScript(({save,key})=>{
      const wall=JSON.parse(save).wallTime
      Date.now=()=>wall
      localStorage.setItem(key,save)
    },{save,key})
    await page.goto(url)
    await tap('#phone')
    await tap('#handset [data-go=people]')
    await tap('#handset [data-go=profile][data-id="'+id+'"]')
    const before=await read()
    assert.equal(await page.locator('.phProfile h2').innerText(),s.roster[id].name)
    const identity=async sel=>{
      // A changed outfit (e.g. Wandeng at the lighthouse) already owns
      // a rig with working eyes. Never overlay the original head twice.
      const svg=page.locator(sel+' svg:is([data-original],[data-rig])')
      assert.equal(await svg.count(),1)
      assert.equal(await svg.evaluate(el=>el.dataset.original||el.dataset.rig),id)
      const face=svg.locator('[data-attention]')
      assert.equal(await face.count(),1)
      assert.equal(await face.getAttribute('data-attention'),id)
      assert.ok(await face.isVisible())
      assert.ok(await face.locator('.eye-film').evaluate(el=>
        el.getAnimations().some(a=>a.animationName==='eyes-blink'&&a.playState==='running')))
    }
    await identity('.phPortrait')
    await tap('.phPortrait [data-watch="'+id+'"]')
    const box=page.locator('.lookStudio[open]')
    assert.equal(await box.locator('.lookStage svg').first().getAttribute('data-rig'),id)
    await action('[data-mood='+mood+']')
    // A repeatable player screenshot. Seek the genuine response between
    // frames, leaving the phone, stage, text, controls and framing intact.
    const proof=await box.evaluate(async (box,{id,mood})=>{
      const choices=[...box.querySelectorAll('.studioMoods button')]
      // Check the very first paint. A 150ms fade of the background alone
      // used to leave white lettering on the previous light background.
      const luminance=rgb=>rgb.match(/\d+/g).slice(0,3).reduce((y,n,i)=>{
        const s=Number(n)/255
        return y+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4)
      },0)
      const contrast=Math.min(...choices.map(b=>{
        const style=getComputedStyle(b)
        const fg=luminance(style.color),bg=luminance(style.backgroundColor)
        return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)
      }))
      const buttons=choices.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.mood)
      const stage=box.querySelector('.lookStage')
      const plan=BayExpression.track(id,mood,BayExpression.sample(id,mood))
      const ms=mood==='joy'?plan.eye.find(([,look])=>look===9)[0]+100:
        mood==='shy'?plan.start+25:mood==='think'?280:plan.start+40
      const clocks=stage.getAnimations({subtree:true})
      for(const a of clocks){
        a.pause()
        a.effect.updateTiming({delay:0})
        a.currentTime=a.animationName==='eyes-blink'?0:ms
      }
      await Promise.all(clocks.map(a=>a.ready))
      const view=box.getBoundingClientRect(),lens=stage.getBoundingClientRect()
      const {roots,lips,width,height,inset}=BayAttention
      const transform=stage.querySelector('[data-attention]').getScreenCTM()
      const eye=new DOMPoint(width/2,height/2).matrixTransform(transform)
      const lip=new DOMPoint(...lips[id].map((n,i)=>n-roots[id][i]-inset)).matrixTransform(transform)
      const gap=(lip.y-eye.y)/lens.width
      const inFrame=[eye,lip].every(p=>p.x>lens.left&&p.x<lens.right&&p.y>lens.top&&p.y<lens.bottom)
      return {ms,contrast,buttons,gap,inFrame,word:box.querySelector('.studioWords').textContent,
        mood:stage.querySelector('svg').dataset.reaction,
        look:+getComputedStyle(stage.querySelector('.eye-film')).getPropertyValue('--frame'),
        frame:plan.eye.filter(([time])=>time<=ms).at(-1)[1],
        fits:view.x>=0&&view.right<=innerWidth+1&&box.scrollWidth<=box.clientWidth+1}
    },{id,mood})
    assert.equal(proof.mood,mood)
    assert.equal(proof.look,proof.frame)
    assert.deepEqual(proof.buttons,[mood])
    assert.ok(proof.contrast>=4.5,'low contrast on selection '+proof.contrast.toFixed(2))
    assert.ok(proof.fits&&proof.word&&proof.inFrame)
    assert.ok(proof.gap>=.08&&proof.gap<=.2,'eye to lip framing '+proof.gap.toFixed(3))
    await page.screenshot({path:path.join(dest,'bay-eyes-visit-'+id+'.png')})
    await action('[data-cue]')
    for(const mode of ['wait','chat','approach']){
      await action('[data-pose='+mode+']')
      assert.equal(await box.locator('[data-pose='+mode+']').getAttribute('aria-pressed'),'true')
      assert.equal(await box.locator('.lookStage svg').first().getAttribute('data-rig'),id)
    }
    const turns=await box.locator('[data-heading]').count()
    assert.equal(turns,['chengxi','tangli','wandeng'].includes(id)?0:8)
    if(turns){
      for(const angle of [1,-2,0]){
        await action('[data-heading="'+angle+'"]')
        await page.waitForFunction(n=>+document.querySelector('.lookStudio[open] [data-stride]')?.dataset.facing===n,angle)
      }
    }
    await action('[data-exit]')
    assert.equal(before,await read())
    await tap('.phProfile [data-go=thread]')
    await identity('.phWho')
    assert.equal(await page.locator('.phWho [data-reaction]').count(),0)
    assert.equal(await read(),before)
    assert.deepEqual(errors,[])
    console.log(id,s.roster[id].name,mood,proof.ms+'ms',proof.word,turns+' directions',proof.contrast.toFixed(2)+' contrast')
  }finally{await page.close()}
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const selected=process.argv.slice(2)
    for(const id of selected.length?selected:ids){
      assert.ok(ids.includes(id))
      await check(b,id).catch(err=>{err.message=id+' '+err.message;throw err})
    }
  }finally{await b.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={sample}
