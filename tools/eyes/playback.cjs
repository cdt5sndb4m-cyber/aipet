// Observe real animation frames, without pausing or seeking the client.
// The gaps describe this browser and host, not a device performance claim.
'use strict'
const {chromium}=require('playwright')
const {open}=require('./expression_check.cjs')
const assert=require('node:assert/strict')
async function run(browser,folder,id,fresh){
  const {page,errors}=await open(browser,{viewport:{width:360,height:760},isMobile:true,hasTouch:true},folder)
  try{
    // Optional CPU slowdown on this browser. It cannot emulate the GPU,
    // thermal limits, webview version or memory pressure of a phone.
    const rate=Number(process.env.BAY_CPU_RATE||1)
    if(!Number.isFinite(rate)||rate<1||rate>10)throw Error('BAY_CPU_RATE must be 1–10')
    if(rate>1){
      const cdp=await page.context().newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate',{rate})
    }
    return await page.evaluate(async({id,fresh})=>{
      const frame=()=>new Promise(requestAnimationFrame)
      const start=JSON.stringify(sample)
      BayFitting.mirror(sample,id)
      const box=document.querySelector('.lookStudio[open]'),stage=box.querySelector('.lookStage')
      const tap=q=>box.querySelector(q).click()
      const report={}
      for(const pose of ['wait','chat','approach',...(fresh?['shy']:[])]){
        if(pose==='shy'){tap('[data-cue]');tap('[data-mood=shy]')}
        else tap('[data-pose='+pose+']')
        for(let i=0;i<7;i++)await frame()
        const eye=stage.querySelector('.eye-film')
        const eyelid=eye.getAnimations().find(a=>a.animationName==='eyes-blink')
        const lip=stage.querySelector('.lip-film')
        const delay=eyelid.effect.getTiming().delay
        const name='--'+(fresh?'eye-time':'beat')
        const base=parseFloat(getComputedStyle(eye).getPropertyValue(name))
        const stagger=parseFloat(getComputedStyle(eye).getPropertyValue('--stagger'))
        if(fresh&&Math.abs(delay-base-stagger)>1)throw Error(pose+' wrong blink clock')
        const begin=await frame(),gaps=[],trace=[]
        const count=stage.getAnimations({subtree:true}).length
        let previous=begin,last='',turn=0
        const times=[210,740,1230,1760,2300,2840]
        const duration=pose==='approach'?3560:pose==='shy'?3450:2160
        let lastBlink=-1
        while(previous-begin<duration){
          const t=await frame(),dt=t-begin
          gaps.push(t-previous)
          previous=t
          if(pose==='approach'&&turn<times.length&&dt>=times[turn]){
            tap('[data-heading="'+[0,-2,1,2,-1,0][turn]+'"]')
            turn++
          }
          if(!eye.isConnected||!eye.getAnimations().includes(eyelid)||eyelid.currentTime<lastBlink)throw Error('clock interrupted '+pose)
          lastBlink=eyelid.currentTime
          const head=stage.querySelector('[data-stride]')
          const side=head&&head.dataset.facing!=='0'?head.querySelector('.cast-side'):null
          const skin=getComputedStyle(side||eye)
          const state=[head?.dataset.facing||0,skin.getPropertyValue('--lid')||0,skin.getPropertyValue('--frame')||skin.getPropertyValue('--road-eye')||0,lip?getComputedStyle(lip).getPropertyValue('--vowel')||0:0].join('/')
          if(last!==state){trace.push([Math.round(dt),state]);last=state}
        }
        gaps.sort((a,b)=>a-b)
        const percentile=p=>Number(gaps[Math.floor(p*(gaps.length-1))].toFixed(1))
        report[pose]={samples:gaps.length,p50:percentile(.5),p95:percentile(.95),over50:gaps.filter(t=>t>50.5).length,
          turns:turn,clocks:count,transitions:trace.length,trace}
      }
      if(JSON.stringify(sample)!==start)throw Error('preview modified state')
      tap('[data-exit]')
      return report
    },{id,fresh})
  }finally{await page.close();assert.deepEqual(errors,[])}
}
async function main(){
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const old=process.env.BAY_BASELINE||'build/eyes-before',cur=process.env.BAY_WORLD||'build/world'
    for(const [id,order] of [['claude',[old,cur]],['qwen',[cur,old]]]){
      for(const folder of order){
        const data=await run(b,folder,id,folder===cur)
        console.log(JSON.stringify({id,folder,cpuRate:Number(process.env.BAY_CPU_RATE||1),data}))
      }
    }
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
