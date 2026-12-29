// Browser checks for the actual packaged CSS and SVG. Run pack_world.py first.
// No save is read from or written to the player's browser profile.
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const file=name=>pathToFileURL(path.resolve(__dirname,'../..',name)).href

async function studio(page){
  await page.goto(file('tools/character_studio.html'))
  const stage=page.locator('#stage')
  await stage.locator('[data-stride]').waitFor()
  await page.locator('#pause').click()
  const result=await stage.evaluate(async host=>{
    const el=host.querySelector('[data-stride]')
    const matrix=sel=>new DOMMatrix(getComputedStyle(el.querySelector(sel)).transform)
    const column=()=>-matrix('.shen-view').e/160
    const frame=()=>-matrix('.shen-strip').f/120-12*matrix('.shen-half').e/80
    const gaze=()=>-(matrix('.shen-patches').e+matrix('.shen-cheek').e)/25
    const [left,right]=document.querySelectorAll('#angles button.fine')
    const advance=document.querySelector('#joints')
    const cells=new Set(),views=new Set()
    document.querySelector('#angles button[value="0"]').click()
    const first=frame()
    for(let slot=0;slot<24;slot++){
      const side=slot>12
      const index=side?24-slot:slot
      const flip=new DOMMatrix(getComputedStyle(el).transform).a
      if(flip!==(side?-1:1))throw Error('mirror '+slot)
      const view=column()
      if(view!==[0,5,6,1,7,8,2,9,10,3,11,12,4][index])throw Error('view '+slot)
      views.add(view)
      el.style.setProperty('--intent',7)
      for(let j=0;j<24;j++){
        const pose=frame()
        if(pose!==(first+j+(side?12:0))%24||pose!==gaze())throw Error('step '+[slot,j,pose,gaze()])
        if(index<=7&&matrix('.shen-gaze').f!==-600-index*12.5)throw Error('face '+slot)
        if(index>7&&matrix('.shen-gaze').f<12.5)throw Error('back '+slot)
        cells.add(el.dataset.facing+'/'+pose)
        advance.click()
      }
      right.click()
    }
    left.click()
    if(Number(el.dataset.facing)*45!==-15)throw Error('reverse at zero')
    return [cells.size,views.size]
  })
  assert.deepEqual(result,[24*24,13])
  await page.locator('#compare').click()
  assert.equal(await stage.locator('[data-stride]').count(),0)
  await page.locator('#compare').click()
  await page.locator('#pause').click()
  // Freeze the actual animation clock halfway through a turn. Advance it
  // manually so the test is independent of frame rate and GPU load.
  const turns=await stage.evaluate(async host=>{
    const actor=host.querySelector('[data-stride]')
    const animation=actor.querySelector('.shen-strip').getAnimations()[0]
    animation.pause()
    await animation.ready
    const read=()=>Number(actor.dataset.facing)*45
    BayMotion.orient(actor,3)
    BayMotion.orient(actor,-3,true)
    const start=animation.currentTime
    const frames=[]
    for(const step of BayMotion.turnPlan(3,-3)){
      animation.currentTime=start+step.at
      await new Promise(requestAnimationFrame)
      frames.push(read())
    }
    BayMotion.orient(actor,0,true,true)
    animation.currentTime+=300
    await new Promise(requestAnimationFrame)
    const mid=read()
    BayMotion.orient(actor,1,true)
    animation.currentTime+=950
    await new Promise(requestAnimationFrame)
    return {frames,mid,to:read(),greet:!!actor.querySelector('[data-greet]')}
  })
  assert.deepEqual(turns.frames,[135,150,165,180,-165,-150,-135])
  assert.ok(turns.mid<0&&turns.mid> -135)
  assert.equal(turns.to,45)
  assert.equal(turns.greet,false)
  await page.selectOption('#who','gpt')
  assert.ok(await page.locator('#angles').isHidden())
}

async function game(page){
  await page.goto(file('build/world/index.html'))
  const turns=await page.evaluate(async ()=>{
    const room=document.createElement('div')
    room.className='room'
    document.body.append(room)
    const p=BayIdentity.local(BayCatalog.profiles.shen)
    const course={line:[[0,0],[0,-1],[1,-1]],length:[0,1,2]}
    room.innerHTML='<div class="crossing" style="--age:0ms">'+BayMotion.draw(p,{mode:'walk',course})+'</div>'
    const actor=room.querySelector('[data-stride]'),anim=actor.getAnimations()[0]
    anim.pause()
    await anim.ready
    const poses=[],plan=BayMotion.turnPlan(4,2)
    for(const step of plan){
      anim.currentTime=30000-plan.at(-1).at+step.at+1
      await new Promise(requestAnimationFrame)
      poses.push(-new DOMMatrix(getComputedStyle(actor.querySelector('.shen-view')).transform).e/160)
    }
    room.remove()
    return poses
  })
  assert.deepEqual(turns,[4,12,11,3,10,9,2])
  await page.setViewportSize({width:375,height:756})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(()=>{
    const s=BayWorld.real.fresh(77)
    s.player.contacts.shen={}
    BayFitting.mirror(s,'shen')
  })
  const dialog=page.locator('.lookStudio')
  await dialog.locator('[data-spin]').click()
  await dialog.locator('[data-heading="-1"]').click()
  const still=await dialog.locator('.lookStage').evaluate(el=>[
    el.getAnimations({subtree:true}).length,
    new DOMMatrix(getComputedStyle(el.querySelector('.shen-view')).transform).e,
    getComputedStyle(el.querySelector('.shen-eyes')).display
  ])
  assert.deepEqual(still,[0,-160,'none'])
  assert.ok(await dialog.locator('button[data-greet]').isHidden())
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage({reducedMotion:'no-preference'})
    const errors=[]
    page.setDefaultTimeout(10000)
    page.on('pageerror',e=>errors.push(e.message))
    await studio(page)
    await game(page)
    assert.deepEqual(errors,[])
    console.log('小鲸的 576 组动作、视线、镜像、改向、室内拐角和减少动态效果均通过。')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
