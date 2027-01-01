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
  const sequence=await stage.evaluate(async host=>{
    const actor=host.querySelector('[data-stride]')
    const all=actor.getAnimations({subtree:true})
    for(const a of all)a.pause()
    await Promise.all(all.map(a=>a.ready))
    const strip=actor.querySelector('.shen-strip'),a=strip.getAnimations()[0]
    const {delay,duration}=a.effect.getTiming()
    const tick=()=>new Promise(requestAnimationFrame)
    const seek=t=>{for(const item of all)item.currentTime=t}
    const visible=()=>getComputedStyle(strip).visibility==='visible'
    const active=()=>actor.querySelector('[data-greet] image')
    const cell=img=>12*(5-Number(img.getAttribute('x')))/80+(2.5-Number(img.getAttribute('y')))/120
    const views=[]
    for(const side of [0,1]){
      const start=delay+(2*Math.ceil(-delay/(2*duration))+4+side)*duration+1
      seek(start)
      BayMotion.orient(actor,0,false,true)
      for(let n=0;n<240&&!actor.hasAttribute('data-waving');n++)await tick()
      const img=active()
      if(!img||visible())throw Error('wave failed to cover walk')
      const held=cell(img)
      BayMotion.orient(actor,0,true,true)
      await tick()
      if(img!==active()||cell(img)!==held)throw Error('duplicate or unpaused wave')
      const sequence=[]
      for(const k of [0,1,9,11,12,20,26,39,58,59,60,65,71]){
        seek(start+k*50)
        await tick()
        sequence.push(cell(img))
      }
      seek(start+3600)
      await tick()
      if(!visible()||active()||actor.hasAttribute('data-waving'))throw Error('did not resume walking')
      views.push(sequence)
    }
    BayMotion.orient(actor,0,false,true)
    BayMotion.orient(actor,-1)
    await tick()
    if(active()||!visible())throw Error('late image replaced heading')
    return views
  })
  assert.deepEqual(sequence,[
    [0,1,9,11,12,20,26,39,58,59,60,65,71],
    [72,73,81,83,12,20,26,39,58,59,84,89,95]
  ])
  await page.selectOption('#who','gpt')
  assert.ok(await page.locator('#angles').isVisible())
  assert.equal(await page.locator('#angles button[value]:visible').count(),8)
  assert.equal(await page.locator('#angles .fine:visible').count(),0)
  await page.selectOption('#who','chengxi')
  assert.ok(await page.locator('#angles').isHidden())
}

async function pier(page,reduced=false){
  const result=await page.evaluate(reduced=>{
    const E=BayWorld,s=E.create(77,0,0,0)
    E.daily.setup(s)
    const room=document.createElement('div'),person=BayIdentity.local(BayCatalog.profiles.shen)
    room.className='room facility'
    document.body.append(room)
    const el=sel=>room.querySelector(sel)
    const rows=[]
    // Recreate a room from a fresh snapshot at each instant. No performance
    // clock or DOM node survives from one call to the next.
    function visit(minute,sub,online=false,uniform=person){
      E.advance(s,minute)
      const q=BaySupply.report(s.floor.supply,s.now)
      const cast=BayMarket.crew(q.workers).filter(p=>p.site==='chaoxi21').map(p=>({
        state:p,name:p.name,art:st=>BayMotion.draw(p,st)}))
      if(!online)cast.push({name:'小鲸',state:E.daily.actor(s,s.actors.shen),art:st=>BayMotion.draw(uniform,st)})
      room.innerHTML=BayVenue.render(BayCity.sites.chaoxi21,s.now%1440,false,null,cast,minute*60000+sub,!online,[],null,q.pier)
      for(const a of room.getAnimations({subtree:true})){a.pause();a.currentTime=0}
      const opacity=sel=>el(sel)?Number(getComputedStyle(el(sel)).opacity):0
      const dx=sel=>el(sel)?new DOMMatrix(getComputedStyle(el(sel)).transform).e:0
      const at=-Math.round((dx('.shen-entries')+dx('.shen-cargo'))/80)||0
      const courier=opacity('.pier-shift+.pier-shift')
      const box=opacity('.pier-pass')
      if(box&&courier)throw Error('duplicate handoff')
      if(at<0||at>9)throw Error('unregistered column '+at)
      // Outside an order any page in the normal four-column ledger is valid.
      if(q.pier.phase!=='load'&&at>=4)throw Error('crate outside loading time')
      rows.push([q.pier.phase==='load'?at:0,box,courier,!!el('[data-fixture="rollers"]'),Math.round(dx('.pier-pass>g'))])
      return q.pier
    }
    const empty=visit(540,0)
    if(el('[data-freight]')||empty.phase!=='empty')throw Error('empty berth')
    const pending=visit(2040,0)
    if(!el('[data-freight="packed"]')||!el('[data-freight="fresh"]')||pending.pending!==2)throw Error('missing order')
    rows.length=0
    visit(2064,1200)
    const denim=BayTailor.fit(person,{coat:3,bottom:6,shoes:1},BayFaces)
    visit(2064,1500,false,denim)
    if(!el('[data-pier] image[href="shen_dockwear.png"]')||!el('[data-pier] image[href="wear-lower.png"]'))
      throw Error('missing separates')
    const y=new DOMMatrix(getComputedStyle(el('.shen-lines')).transform).f
    if(y!==(reduced?0:-480))throw Error('unregistered belt '+y)
    if(reduced)visit(2064,4500,true)
    else{
      const brace=el('.shen-stance').getAnimations()[0]
      // Lean into the lift at half a second and straighten again by 1.5s.
      const length=()=>new DOMMatrix(getComputedStyle(el('.shen-stance')).transform).d
      if(!brace||length()!==1)throw Error('knees not straightened')
      brace.currentTime=-1000
      if(Math.abs(length()-.973)>.001)throw Error('knee timing')
    }
    if(!reduced){
      visit(2064,4500)
      visit(2064,6120)
      visit(2064,19000)
      visit(2064,59400)
      visit(2065,1200)
      visit(2065,4500,true)
      visit(2065,6120,true)
      const sent=visit(2066,0)
      if(el('[data-freight="packed"]')||sent.pending||sent.road!==2)throw Error('uncleared order')
    }
    if(BayMarket.manifest(undefined)!==''||!BayMarket.manifest(pending).includes('老陈鱼丸铺'))throw Error('manifest')
    room.remove()
    return rows
  },reduced)
  assert.deepEqual(result,reduced?[[5,0,0,true,0],[5,0,0,true,0],[0,1,0,true,0]]:[
    [5,0,0,true,0],[5,0,0,true,0],[8,1,0,true,44],[2,0,1,true,0],[3,0,0,true,0],
    [9,0,0,true,0],[5,0,0,true,0],[0,1,0,true,44],[0,0,1,true,0],[0,0,0,false,0]
  ])
}
async function game(page){
  await page.goto(file('build/world/index.html'))
  await pier(page)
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
  await page.setViewportSize({width:320,height:740})
  const visit=await page.evaluate(async()=>{
    // A throwaway session at the all-day square. Exercise the same visit,
    // introduction and room controls without touching the player's save.
    const E=BayWorld,s=E.real.fresh(77)
    E.command(s,{type:'avatar',name:'远舟',look:{...BayFaces.defaults},coat:3})
    const a=s.actors.shen
    Object.assign(a,{mode:'rest',place:'plaza',travel:null,memory:[]})
    const at=E.presence.locate(s,'shen')
    Object.assign(s.player,{room:at.room,site:at.site,trip:null,busy:null})
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    BayView.render(s,null)
    const dlg=document.getElementById('dialog'),panel=document.getElementById('panel')
    const st=BayStreets({state:()=>s,act:(type,args,id)=>E.command(s,{type,id,...args}),notice(){},esc:x=>x,
      choose:id=>{dlg.close();panel.innerHTML='<button class="heroArt" data-zoom-art>'+BayFolk.illustration(id)+'</button>'},
      modal:(_,html)=>{
        document.getElementById('dialogInner').innerHTML=html
        if(!dlg.open)dlg.showModal()
      }})
    function open(){
      st.click({room:at.room})
      return !!dlg.querySelector('[data-wave]')
    }
    const wait=async parent=>{
      for(let i=0;i<180&&!parent.querySelector('[data-waving]');i++)await new Promise(requestAnimationFrame)
      return !!parent.querySelector('[data-waving]')
    }
    const stranger=open()
    st.click({meet:'shen'})
    const first=await wait(panel)
    panel.querySelector('[data-zoom-art]').click()
    const still=document.querySelector('.portraitViewer')
    if(!still||still.querySelector('[data-greet],[data-waving]'))throw Error('wave leaked into portrait')
    still.close()
    const known=open(),before=JSON.stringify(s)
    // Keep two visitors between counters even when the test runs outside
    // working hours. Neither should be cropped when the wave scrolls into view.
    const room=dlg.querySelector('.room'),row=room.querySelector('.present')
    const post=document.createElement('i')
    post.hidden=true
    post.setAttribute('data-spot','mail')
    room.append(post)
    for(const visitor of Array.from(row.children)){
      if(!visitor.matches('[data-zoom-art],[data-person="shen"]'))visitor.remove()
    }
    st.click({wave:at.room})
    const live=await wait(dlg)
    const bounds=row.getBoundingClientRect()
    const pair=Array.from(row.querySelectorAll('.clerk'),el=>el.getBoundingClientRect())
    if(pair.length!==2||pair.some(b=>b.left<bounds.left-.5||b.right>bounds.right+.5)||
      Math.abs(pair[0].width-pair[1].width)>1||Math.abs(pair[0].bottom-pair[1].bottom)>1)
      throw Error('narrow room clipped one participant')
    const unchanged=JSON.stringify(s)===before
    s.player.room=null
    const away=open()
    st.click({wave:at.room})
    if(dlg.querySelector('[data-greet]'))throw Error('greeted from another room')
    s.player.room=at.room
    a.mode='eat'
    if(open())throw Error('interrupted meal')
    a.mode='rest'
    a.memory.push({kind:'talk',time:s.now,place:'plaza',who:['shen','gpt']})
    Object.assign(s.actors.gpt,{place:'plaza',travel:null})
    if(open())throw Error('interrupted conversation')
    a.memory=[]
    a.mode='work'
    const busy=open()
    a.mode='rest'
    dlg.close()
    return {stranger,first,known,live,unchanged,away,busy}
  })
  assert.deepEqual(visit,{stranger:false,first:true,known:true,live:true,unchanged:true,away:false,busy:false})
  await page.setViewportSize({width:375,height:756})
  await page.emulateMedia({reducedMotion:'reduce'})
  await pier(page,true)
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
    console.log('小鲸的 576 组动作、视线、镜像、改向、双脚收步、挥手、当面重逢、室内拐角、码头交接和减少动态效果均通过。')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
