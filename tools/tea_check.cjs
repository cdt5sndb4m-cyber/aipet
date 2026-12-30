'use strict'
// Use throwaway browser profiles. Only these tests can move their own
// clock. The game accepts no time or venue from the tea prompt.
const path=require('node:path')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const E=require('../World/session.js'),K=require('./tea_samples.cjs'),T=E.teaTrail
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const errors=[],key='aipet.bay.v1'
async function setup(browser,time,commands,ms=100,reducedMotion='no-preference'){
  const p=await browser.newPage({hasTouch:true,viewport:{width:1280,height:850},reducedMotion})
  p.setDefaultTimeout(12500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,175))})
  const save=K.save(time,commands),wall=JSON.parse(save).wallTime
  await p.clock.install({time:new Date(wall-10000)})
  await p.clock.pauseAt(new Date(wall+ms))
  await p.goto(url)
  await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,save])
  await p.reload()
  const d=p.locator('#dialog'),cue=p.locator('#teaMoment .teaPrompt')
  const read=async()=>E.load(await p.evaluate(k=>localStorage.getItem(k),key)).state
  const pass=async n=>{
    await p.clock.fastForward(n)
    assert.notEqual(await p.locator('#sync').innerText(),'请检查设备时间')
  }
  const open=async()=>{
    // The stall may be across the edge of the current viewport. Select
    // its real street sign rather than mutating the location.
    await p.locator('button[data-site="'+K.stall+'"]').first().evaluate(b=>b.click())
    await d.locator('#door').waitFor()
  }
  return {p,d,cue,pass,read,open}
}
const sizes=[[280,510],[320,568],[393,852],[710,354],[844,390],[884,762],[1024,715],[1366,838]]
async function fit(p,scene){
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(scene=>{
      const $=s=>document.querySelector(s),box=s=>$(s).getBoundingClientRect()
      const problem=[]
      const overlaps=(a,b)=>a.right>b.left&&b.right>a.left&&a.bottom>b.top&&b.bottom>a.top
      if(!scene){
        const cue=box('#teaMoment')
        if(cue.left<0||cue.right>innerWidth||cue.height<40||cue.top<0)problem.push('prompt')
        for(const key of ['#forecast','#directory','.compass','.livebar','.residents']){
          if(overlaps(cue,box(key)))problem.push(key)
        }
      }else{
        const d=$('#dialog'),bounds=box('#dialog')
        if(d.scrollWidth>d.clientWidth+1||bounds.left<0||bounds.right>innerWidth+1)problem.push('overflow')
        for(const b of d.querySelectorAll('button')){
          const r=b.getBoundingClientRect()
          if(r.height<35||r.width<40||r.left<bounds.left-1||r.right>bounds.right+1)problem.push(b.innerText)
        }
        if($('.teaScene')){
          if(d.scrollHeight>d.clientHeight+2)problem.push(['vertical',d.scrollHeight,d.clientHeight])
          const v=box('.teaScene')
          const serving=$('.teaServeCup')
          if(serving){
            const cup=serving.querySelector('image')
            for(const [x,y] of [[982,920],[1319,920],[1151,971]]){
              const pos=new DOMPoint(x,y).matrixTransform(cup.getScreenCTM())
              if(pos.y>v.bottom||pos.y<v.top||pos.x<v.left||pos.x>v.right)problem.push('cup clipped')
            }
          }else if($('.seaScene')){
            const actor=$('.wallMe')
            if(actor){
              const r=actor.getBoundingClientRect()
              const head=r.left+r.width/2
              if(head<v.left||head>v.right||r.top<v.top)problem.push('player clipped')
            }
            const lens=$('[data-zoom=true] .seaView')?.getBoundingClientRect()
            if(lens&&(lens.left<v.left||lens.right>v.right||lens.top<v.top||lens.bottom>v.bottom))problem.push('telescope clipped')
          }else for(const key of ['.teaMe','.teaHost']){
            const a=box(key)
            if(a.top<v.top||a.bottom>v.bottom||a.left<v.left||a.right>v.right)problem.push(key)
          }
          const shade=$('.teaScene .teaAwning')
          if(shade){
            // The map also has a live umbrella behind the dialog.
            const {x,y}=new DOMPoint(54,-29).matrixTransform(shade.getScreenCTM())
            if(y<v.top-1||x>v.right||x<v.left)problem.push(['umbrella',x,y,v.top,v.right])
          }
        }
      }
      return problem
    },scene)
    assert.deepEqual(issues,[],width+'px '+JSON.stringify(issues))
  }
}
function joints(){
  const root=document.querySelector('.teaPage'),stage=root.querySelector('.teaHost')
  const group=stage.querySelector('[data-tea-hands]')
  const query=s=>group.querySelector(s)
  const cuffs=Array.from(root.querySelectorAll('[data-cuff-for]'),cuff=>{
    const holder=cuff.closest('[data-tea-hands],[data-duet]')
    const side=cuff.dataset.cuffFor,joint=holder.querySelector('[data-kitchen-joint='+side+']')
    return {cuff,side,joint,hands:Array.from(joint.querySelectorAll('[data-wrist]'))}
  })
  if(cuffs.length!==4)throw Error('expected four sleeves, got '+cuffs.length)
  const xy=(el,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
  const n=s=>s.split(' ').map(Number)
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const frames=root.getAnimations({subtree:true})
  for(const a of frames)a.pause()
  const result={samples:0,wrist:0,grip:0,shaft:0,front:0,back:0,swivel:1,reach:0,closed:0}
  const shaft=stage.querySelector('.teaAwning')
  const turn=query('[data-teapot=flip]'),label=query('.teaSwivel')
  const age=-parseFloat(getComputedStyle(group).getPropertyValue('--beat'))
  const right=query('[data-kitchen-joint=right]')
  const visible=el=>getComputedStyle(el).visibility==='visible'
  const rest=root.querySelector('.teaMe [data-mouth=rest]')
  for(let t=0;t<=9000;t+=40){
    for(const a of frames)a.currentTime=t-age
    if(rest&&visible(rest)&&getComputedStyle(rest).opacity==='1'&&rest.getBoundingClientRect().height>0)result.closed++
    for(const {cuff,side,joint,hands} of cuffs){
      const hand=hands.find(h=>!h.closest('.handShape')||Number(getComputedStyle(h.closest('.handShape')).opacity)>.5)
      if(!hand)throw Error('no '+side+' hand at '+t)
      const local=joint.getScreenCTM().inverse()
      const grip=xy(hand,...n(hand.dataset.hold))
      result.grip=Math.max(result.grip,dist(grip,xy(joint)))
      const miss=dist(xy(hand,...n(hand.dataset.wrist)).matrixTransform(local),
        xy(cuff,...n(cuff.dataset.cuffAt)).matrixTransform(local))
      if(miss>result.wrist){result.wrist=miss;result.worst=[side,t,cuff.closest('.teaHost')?'keeper':'visitor']}
      result.samples++
    }
    if(shaft)result.shaft=Math.max(result.shaft,dist(xy(shaft,78,78),xy(right)))
    if(turn){
      const front=visible(query('[data-tea-face=front]')),back=visible(query('[data-tea-face=back]'))
      if(front===back||front!==visible(root.querySelector('.teaTwo strong')))throw Error('sign out of sync at '+t)
      if(front)result.front++
      if(back)result.back++
      result.swivel=Math.min(result.swivel,new DOMMatrix(getComputedStyle(label).transform).a)
      if(!shaft&&t>=2080&&t<=2240){
        const contact=xy(right).matrixTransform(label.getScreenCTM().inverse())
        result.reach=Math.max(result.reach,Math.hypot(contact.x-14,contact.y))
      }
    }
  }
  return result
}
async function crossing(browser,rain){
  const t=rain?4024:1144,cmd=K.trip(rain?4012:1140)
  const {p,d,cue,pass,read}=await setup(browser,t,cmd)
  const original=await read()
  assert.equal(await cue.count(),0)
  await pass(10000)
  const name=rain?'灯守路':'滨海步道'
  assert.match(await cue.innerText(),new RegExp(name))
  assert.match(await p.locator('#forecast').innerText(),/19:08/)
  const host=p.locator('#pins [data-npc="'+T.keeper.id+'"]')
  assert.equal(await host.locator('[data-teapot]').count(),1)
  assert.equal(await host.locator('.teaAwning').count(),+rain)
  const labels=await p.evaluate(()=>{
    const pin=s=>document.querySelector('#pins '+s)
    const a=pin('.walker.traveling'),b=pin('[data-tea-hands]').closest('button')
    // getBBox() on the clipped hair sprite includes the *entire* source
    // atlas. Test the visible head area in the 100 × 122 actor frame.
    const me=a.querySelector('b').getBoundingClientRect(),body=b.querySelector('.clerk').getBoundingClientRect()
    const head={left:body.left+body.width*.26,right:body.right-body.width*.26,
      top:body.top,bottom:body.top+body.height*.35}
    return {over:head.left<me.right&&head.right>me.left&&head.bottom>me.top&&head.top<me.bottom,
      move:Math.abs(a.getBoundingClientRect().left-b.getBoundingClientRect().left)}
  })
  assert.equal(labels.over,false)
  if(!rain)assert.ok(labels.move>22)
  await fit(p,false)
  await cue.tap()
  await d.locator('.teaScene').waitFor()
  assert.equal(await d.locator('.teaScene').getAttribute('data-way'),rain?'pier':'sea')
  assert.equal(await d.locator('.teaRain').count(),+rain)
  assert.equal(await cue.count(),0)
  const touched=await read()
  assert.deepEqual(touched.player.trip,original.player.trip)
  assert.equal(touched.player.cash,original.player.cash)
  assert.equal(touched.player.tea.first.street,name)
  assert.equal(touched.player.tea.first.ms,10100)
  const stats=await p.evaluate(joints)
  console.log('street',name,stats)
  assert.ok(stats.wrist<.4&&stats.grip<.02&&stats.shaft<.02&&stats.samples>880)
  assert.ok(stats.front>57&&stats.back>140&&stats.swivel<.04&&stats.reach<.17)
  assert.ok(stats.closed>200)
  await fit(p,true)
  await d.locator('[data-tea=lens]').tap()
  assert.equal(await d.locator('.teaScene').getAttribute('data-close'),'true')
  await d.locator('.teaText button').tap()
  assert.equal(await d.isVisible(),false)
  await p.reload()
  assert.equal(await cue.count(),0)
  await p.locator('button[data-action=bag]').first().tap()
  await d.locator('[data-tea=memory]').tap()
  assert.match(await d.locator('.teaText').innerText(),/明天见/)
  assert.equal(await d.locator('.teaStill [data-teapot=tomorrow]').count(),1)
  assert.equal(await d.locator('[data-tea=wave]').count(),0)
  await pass(240000)
  assert.equal((await read()).player.site,K.stall)
  assert.equal((await read()).player.cash,60)
  await p.close()
}
async function missed(browser){
  const {p,d,cue,pass,read}=await setup(browser,1144,K.trip(),2000)
  // Save a real pointer target, let it expire, then deliver a late click.
  await cue.evaluate(b=>{window.late=b.cloneNode(true)})
  await pass(20600)
  assert.equal(await cue.count(),0)
  assert.match(await p.locator('.teaPassed').first().innerText(),/走过/)
  await p.evaluate(()=>{document.body.append(window.late);window.late.click();window.late.remove()})
  assert.match(await p.locator('#notice').innerText(),/走过去了/)
  assert.equal((await read()).player.tea,undefined)
  assert.equal(await d.isVisible(),false)
  await pass(240000)
  assert.equal((await read()).player.site,K.stall)
  await p.reload()
  assert.match(await p.locator('.teaPassed').first().innerText(),/滨海步道/)
  await pass(300000)
  assert.equal(await p.locator('.teaPassed').count(),0)
  await p.close()
  const offline=await setup(browser,1143,K.trip())
  await offline.pass(360000)
  assert.equal((await offline.read()).player.tea,undefined)
  assert.equal(await offline.cue.count(),0)
  await offline.p.close()
}
async function threshold(browser){
  const {p,d,open,pass,read}=await setup(browser,1139,K.trip(1132),58200)
  await open()
  assert.equal(await d.locator('[data-buy]').count(),0)
  await pass(3110)
  assert.equal(await d.locator('[data-buy],[data-tea-counter]').count(),0)
  await d.locator('[data-tea=wave]').tap()
  const x=(await read()).player
  assert.ok(x.tea.first.counter)
  assert.equal(x.cash,60)
  assert.equal(x.trip,null)
  assert.equal(await d.locator('.teaText [data-lantern=join]').count(),1)
  await d.locator('.teaText [data-action=close]').tap()
  assert.deepEqual((await read()).player,x)
  await open()
  assert.equal(await d.locator('[data-tea=wave],[data-buy]').count(),0)
  assert.match(await d.innerText(),/已打烊/)
  await p.close()
}
function pouring(){
  const stage=document.querySelector('.teaHost'),frames=stage.getAnimations({subtree:true})
  for(const a of frames)a.pause()
  const $=s=>stage.querySelector(s)
  const stream=$('.rockJet'),base=stream.getScreenCTM().inverse()
  const pot=$('.teaPourPot image'),cup=$('.teaServeCup image')
  const xy=(el,x,y)=>new DOMPoint(x,y).matrixTransform(el.getScreenCTM()).matrixTransform(base)
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const start=stream.getPointAtLength(0),end=stream.getPointAtLength(stream.getTotalLength())
  const out={running:0,pot:0,cup:0,reach:0,rest:0,offer:0,slip:0}
  const grip=$('[data-kitchen-joint=right]')
  const pins=Array.from(stage.querySelectorAll('[data-cuff-for]'),el=>{
    const joint=$('[data-kitchen-joint='+el.dataset.cuffFor+']'),hand=joint.querySelector('[data-wrist]')
    return {el,hand}
  })
  const n=s=>s.split(' ').map(Number)
  for(let t=0;t<=9000;t+=30){
    for(const a of frames)a.currentTime=t
    const angle=new DOMMatrix(getComputedStyle($('[data-kitchen-joint=left]')).transform)
    const live=getComputedStyle($('.rockStream')).opacity==='1'
    if(live){
      out.running++
      out.pot=Math.max(out.pot,dist(start,xy(pot,55,540)))
      out.cup=Math.max(out.cup,dist(end,xy(cup,1151,802)))
      if(angle.b<.60)throw Error('tea while upright')
    }
    for(const {el,hand} of pins)out.slip=Math.max(out.slip,dist(xy(el,...n(el.dataset.cuffAt)),xy(hand,...n(hand.dataset.wrist))))
    out.reach=Math.max(out.reach,dist(xy(cup,1288,910),xy(grip,0,0)))
    if(t===0)out.rest=xy(cup,1151,965).y
    if(t===9000)out.offer=xy(cup,1151,965).y
  }
  return out
}
async function reunion(browser,day,steps){
  const t=day*1440+540
  const {p,d,read,open,cue,pass}=await setup(browser,t-1,K.next(steps,day),59500)
  assert.equal(await cue.count(),0)
  await pass(1500)
  await open()
  assert.equal(await d.locator('[data-greeting]').count(),0)
  assert.equal(await d.locator('[data-tea-counter=tomorrow]').count(),1)
  await d.locator('[data-tea=meet]').tap()
  assert.match(await d.locator('.teaText p').innerText(),day===1?/说中了.*滨海步道/:/雨那么大.*灯守路/)
  assert.equal(await d.locator('.teaHost [data-speaking-turns]').count(),1)
  assert.equal(await d.locator('.teaMe [data-speaking-turns]').count(),0)
  const s=await read()
  assert.equal(s.player.cash,60)
  assert.equal(s.player.tea.met.at,t)
  assert.equal(await d.locator('[data-teapot=tomorrow]').count(),1)
  await d.locator('.teaText [data-site]').tap()
  assert.equal(await d.locator('[data-tea=meet]').count(),0)
  await d.locator('[data-buy]').tap()
  const after=await read()
  assert.equal(after.player.cash,57)
  assert.equal(after.player.items.at(-1).item,'岩茶')
  assert.equal(E.counter(after,K.stall).stock,E.counter(s,K.stall).stock-1)
  assert.match(await d.locator('.teaText').innerText(),/已付 3 金币.*57 金币/)
  assert.equal(await d.locator('button[data-buy]').count(),0)
  if(day===1){
    const stats=await p.evaluate(pouring)
    console.log('pour',stats)
    assert.ok(stats.running>65&&stats.pot<.02&&stats.cup<.35&&stats.reach<.4)
    assert.ok(Math.abs(stats.offer-stats.rest-9)<.05&&stats.slip<.4)
    await fit(p,true)
    await d.locator('[data-tea=lens]').tap()
    await p.waitForTimeout(450)
    await fit(p,true)
  }
  await p.reload()
  assert.equal(await p.locator('[data-step=serve]').count(),0)
  assert.equal((await read()).player.items.length,after.player.items.length)
  assert.equal(await cue.count(),0)
  assert.equal((await read()).player.cash,57)
  await p.close()
}
async function still(browser){
  const {p,d,cue}=await setup(browser,1144,K.trip(),3000,'reduce')
  await cue.tap()
  assert.equal(await d.locator('.teaHost [data-teapot=tomorrow]').count(),1)
  assert.equal(await d.locator('.teaTwo strong:last-child').isVisible(),true)
  assert.equal(await d.locator('.teaTwo strong:first-child').isVisible(),false)
  assert.equal(await d.locator('.teaHost .teaSwivel').evaluate(el=>el.getAnimations().length),0)
  await p.close()
  const again=await setup(browser,2584,[...K.sunny,K.walk(1280,K.pier),K.walk(2580,K.stall)],2500)
  await again.cue.tap()
  assert.equal(await again.d.locator('[data-step=again]').count(),1)
  assert.equal(await again.d.locator('[data-teapot=flip]').count(),0)
  assert.equal((await again.read()).player.tea.again.at,2584)
  await again.p.close()
}
const groups={
  normal:b=>crossing(b,false),rain:b=>crossing(b,true),missed,threshold,
  next:b=>reunion(b,1,K.sunny),wet:b=>reunion(b,3,K.wet),still
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const list=process.argv.slice(2)
    for(const task of list.length?list:Object.keys(groups)){
      await groups[task](browser)
      assert.deepEqual(errors,[])
      console.log('OK',task)
    }
  }finally{await browser.close()}
}
module.exports={setup,fit,sizes,errors}
if(require.main===module)main().catch(e=>{console.error(e,errors.slice(0,4));process.exitCode=1})
