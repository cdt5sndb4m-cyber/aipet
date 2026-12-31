// 合成一份已认识姐妹与读者的本地进度。之后只用游戏控件选题，跨周重开同一档。
'use strict'
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {visit}=require('./whisper_samples.cjs')
const {steps,file}=visit('gpt')
const root=path.resolve(__dirname,'..')
const url=pathToFileURL(path.resolve(root,process.env.BAY_WORLD||'build/world','index.html')).href
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version),key='aipet.bay.v1'
const commands=[steps[0],{time:1,type:'sisters'},{type:'depart',time:375,site:'chaoxi21'},
  {type:'introduce',time:460,id:'wenwen'},{type:'depart',time:470,site:'tushu1'},
  {type:'introduce',time:585,id:'qianqian'},{type:'introduce',time:589,id:'qwen'},
  {type:'depart',time:600,site:'zhonglou1'},{type:'introduce',time:680,id:'yuanbao'},
  {type:'introduce',time:681,id:'gpt'}]
const artists=[
  ['qianqian',28,['开窗的老街','钟声扇穗'],['橘猫','金色小燕子']],
  ['wenwen',30,['浮标去哪儿了','石缝里的星星'],['红绳','白螺']]
]
const errors=[]
// 将真实的交换草稿动作停在指点画面那一拍。核对指尖、眼神和说话者。
async function detailBeat(dialog,id,route,panel){
  const stop=dialog.locator('.inTrade[data-detail="'+panel+'"]')
  const result=await stop.evaluate((item,[id,route])=>{
    const spot=BayWorkPages.plate(id,route),actor=item.closest('.peerFigure'),scene=item.closest('.peerFramed')
    const time=500*(+item.dataset.touch + +item.dataset.until)
    for(const animation of scene.getAnimations({subtree:true})){animation.pause();animation.currentTime=time}
    const visible=el=>{
      for(let q=el;q&&q!==scene;q=q.parentElement){
        const style=getComputedStyle(q)
        if(style.display==='none'||+style.opacity<.5)return false
      }
      return true
    }
    const hand=Array.from(item.querySelectorAll('[data-hand-pose=point]')).find(visible)
    const caption=Array.from(scene.querySelectorAll('[data-voice]')).find(visible)
    const page=item.querySelector('.openPages [data-notebook]')
    const actual=new DOMPoint(...hand.dataset.hold.split(' ').map(Number)).matrixTransform(hand.getScreenCTM())
    const wanted=new DOMPoint((spot.x-50)*.5,(spot.y-50)*.32).matrixTransform(page.getScreenCTM())
    const left=hand.closest('[data-kitchen-joint]').dataset.kitchenJoint==='left'
    const look=+getComputedStyle(actor.querySelector('.eye-film')).getPropertyValue('--look')
    return {delta:Math.hypot(wanted.x-actual.x,wanted.y-actual.y),eye:look===(left?4:5),
      voice:caption?.dataset.voice===actor.dataset.peerId,words:caption?.querySelector('span').textContent===spot.note}
  },[id,route])
  assert.ok(result.delta<.15&&result.eye&&result.voice&&result.words,JSON.stringify({panel,...result}))
}
async function run(browser){
  fs.mkdirSync(dir,{recursive:true})
  let raw=file(850,[],{version:23,commands})
  for(const [at,route,choice] of [[850,0,true],[5000,0,false],[10930,1,true],[13800,1,false]]){
    const page=await browser.newPage({viewport:{width:route?390:320,height:route?820:640},hasTouch:true})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
    page.setDefaultTimeout(9000)
    const now=JSON.parse(file(at)).wallTime
    await page.clock.setFixedTime(new Date(now))
    await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[key,raw])
    await page.goto(url)
    const panel=page.locator('#panel'),dialog=page.locator('#dialog')
    const read=()=>page.evaluate(k=>localStorage.getItem(k),key)
    const tap=selector=>page.locator(selector).first().tap()
    const shot=async name=>{
      await page.waitForTimeout(400)
      assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.clientWidth<=innerWidth))
      await dialog.screenshot({path:path.join(dir,'bay-sisters-work-'+name+'.png')})
    }
    const before=JSON.parse(await read()).commands
    for(const [id,base,titles,details] of artists){
      await tap('#people [data-person="'+id+'"]')
      await tap('#tabs [data-tab=week]')
      if(choice){
        assert.equal(await panel.locator('[data-route]').count(),2)
        for(const title of titles)assert.ok((await panel.innerText()).includes(title),title)
        await tap('#panel [data-route="'+route+'"]')
        assert.ok((await dialog.innerText()).includes(titles[route]))
        await tap('#dialog [data-choose="'+route+'"]')
        assert.equal(await panel.locator('[data-route]').count(),0)
        assert.ok((await panel.innerText()).includes(titles[route]))
        continue
      }
      const entries=panel.locator('.workSpine')
      assert.equal(await entries.count(),route+1)
      await entries.first().tap()
      const edition=async n=>{
        await dialog.locator('[data-edition="'+n+'"]').waitFor()
        assert.equal(await dialog.locator('[data-panel="'+n+'"] image').getAttribute('href'),'scene-folio-sisters.png')
      }
      const n=base+route
      await edition(n)
      if(route){
        await dialog.getByText('前一本',{exact:false}).tap()
        await edition(base)
        await dialog.getByText('后一本',{exact:false}).tap()
        await edition(n)
      }
      await shot(n+'-wide')
      await tap('#dialog [data-work-detail]')
      assert.ok((await dialog.locator('.workRemark').innerText()).includes(details[route]))
      await shot(n+'-detail')
      await tap('#dialog .workNote [data-recall]')
      await dialog.locator('.peerScene[data-kind="review"]').waitFor()
      await detailBeat(dialog,id,route,n)
      await shot(n+'-review')
      await tap('#dialog .finishedWorks [data-work="'+id+'"]')
      await edition(n)
      await tap('#dialog [data-action=close]')
    }
    raw=await read()
    const saved=JSON.parse(raw)
    assert.equal(saved.now,at)
    assert.equal(saved.version,23)
    assert.deepEqual(saved.commands.slice(0,before.length),before)
    assert.deepEqual(saved.commands.slice(before.length),choice?artists.map(([id])=>({type:'suggest',id,time:at,route})):[])
    console.log('minute',at,choice?'chosen':'read',route,'commands',saved.commands.length)
    await page.close()
  }
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.BAY_BROWSER||undefined})
  try{
    await run(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
