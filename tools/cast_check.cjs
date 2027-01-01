// Run after tools/pack_world.py. Exercises the production SVG, animation
// clocks, save-free studio, street, interior, fitting room and greetings.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const world=path.resolve(root,process.env.BAY_CAST_WORLD||'build/world')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const destination=process.env.BAY_CHECKS||path.join(root,'build/checks',version)
const actors=Object.keys(require('../World/cast-guides'))
const shot=(p,name)=>p.screenshot({path:path.join(destination,'bay-cast-'+name+'.png')})
async function studio(p){
  const file=path.join(root,'tools/character_studio.html'),url=pathToFileURL(file).href
  if(process.env.BAY_CAST_WORLD){
    const base=pathToFileURL(world+path.sep).href
    const body=fs.readFileSync(file,'utf8').replace('../build/world/',base)
    await p.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',body}))
  }
  await p.goto(url)
  await p.locator('#stage svg').first().waitFor()
  await p.locator('#pause').click()
  const seen=await p.evaluate(async ids=>{
    const el=id=>document.getElementById(id),stage=el('stage')
    const next=()=>new Promise(requestAnimationFrame)
    const choose=(id,value)=>{
      const f=el(id)
      f.value=value
      f.dispatchEvent(new Event('change',{bubbles:true}))
    }
    const check=(test,msg)=>{if(!test)throw Error(msg)}
    const values=[]
    for(const id of ids){
      choose('who',id)
      const actor=stage.querySelector('[data-stride]'),clock=actor?.querySelector('.cast-clock')?.getAnimations()[0]
      check(actor?.dataset.stride===id&&clock,'missing '+id)
      await clock.ready
      check(clock.playState==='paused','selection resumed '+id)
      const blink=part=>actor.querySelector(part).getAnimations().find(a=>a.animationName==='eyes-blink')
      const lids=blink('.cast-side'),frontLids=blink('.cast-front .eye-film')
      check(lids&&frontLids&&lids.playState==='paused','blink clock '+id)
      const {duration:pulse,delay:stagger}=lids.effect.getTiming()
      const frontTiming=frontLids.effect.getTiming()
      check(pulse===frontTiming.duration&&stagger===frontTiming.delay,'blink phase '+id)
      const sister=BayCatalog.sisters.find(p=>p.id===id)
      const person=BayCatalog.characters[id]
      if(sister)check(el('who').selectedOptions[0].parentElement.label==='小千的妹妹','sister group '+id)
      check(!el('angles').hidden&&!el('greet').hidden&&el('greet').textContent.includes(person.name),'controls '+id)
      check(!el('angles').querySelector('.fine:not([hidden])'),'wrong fine control '+id)
      const image=new Image()
      image.src=id+'_angles.png'
      await image.decode()
      for(const [n] of BayMotion.angles){
        el('angles').querySelector('button[value="'+n+'"]').click()
        check(actor.dataset.camera===String(n),id+' camera '+n)
        const start=performance.now()
        while(actor.dataset.noAngles==='loading'&&performance.now()-start<2000)await next()
        check(!actor.hasAttribute('data-no-angles'),id+' missing painting '+n)
        const side=actor.querySelector('.cast-side'),front=actor.querySelector('.cast-front')
        check(getComputedStyle(n?side:front).visibility==='visible',id+' hidden '+n)
        check(getComputedStyle(n?front:side).visibility==='hidden',id+' doubled '+n)
        if(n){
          check(side.dataset.cell===String(Math.abs(n)),'atlas '+id)
          check((new DOMMatrix(getComputedStyle(side).transform).a===-1)===(n<0),'mirror '+id)
          check(blink('.cast-side')===lids&&lids.playState==='paused','turn reset blink '+id)
          const patch=side.querySelector('[data-lids]')
          check(!!patch===(Math.abs(n)<=2),'misplaced blink '+id+' '+n)
          if(patch){
            const saved=lids.currentTime
            const starts=lids.effect.getKeyframes().slice(1,5)
            for(const [i,col] of [6,7,8,0].entries()){
              const phase=starts[i].offset+.0001
              lids.currentTime=stagger+pulse*(Math.ceil(-stagger/pulse)+1+phase)
              const style=getComputedStyle(patch)
              check(+style.getPropertyValue('--lid')===col,'blink frame '+id+' '+col)
              const film=patch.querySelector('image')
              if(film){
                const index=col||+style.getPropertyValue('--road-eye')
                const x=new DOMMatrix(getComputedStyle(film).transform).e
                check(index>0&&x===(1-index)*BayAttention.width,'eye atlas '+id+' '+col)
              }else{
                const closed=getComputedStyle(patch.querySelector('.cast-shut')).opacity
                check(+style.opacity===Number(!!col)&&+closed===Number(col===7),'lash '+id+' '+col)
              }
            }
            lids.currentTime=saved
          }
          if(n===2){
            // Sample three times between each pair of studio stops.
            const saved=clock.currentTime,{duration,delay}=clock.effect.getTiming()
            const foot=actor.querySelector('[data-joint=shoe1]'),samples=new Set()
            for(let k=0;k<72;k++){
              clock.currentTime=delay+duration*(Math.ceil(-delay/duration)+1+k/72)
              BayMotion.orient(actor,n)
              samples.add(foot.getAttribute('transform'))
            }
            check(samples.size===72,'duplicate step '+id+' '+samples.size)
            clock.currentTime=saved
            BayMotion.orient(actor,n)
          }
        }else{
          // A real front step needs two independent CSS clocks half a
          // cycle apart. Inspect both soles at the same point in time.
          const hips=front.getAnimations({subtree:true}).filter(a=>a.animationName==='cast-step')
          check(hips.length===2&&hips.every(a=>a.playState==='paused'),'front legs '+id)
          const {duration,delay}=clock.effect.getTiming(),saved=hips.map(a=>a.currentTime)
          const phases=[.25,.75].map(t=>{
            const time=delay+duration*(Math.ceil(-delay/duration)+t)
            for(const a of hips)a.currentTime=time
            return hips.map(a=>new DOMMatrix(getComputedStyle(a.effect.target).transform).f)
          })
          hips.forEach((a,i)=>{a.currentTime=saved[i]})
          check(phases.every(p=>Math.min(...p)<-3&&Math.abs(Math.max(...p))<.01)&&
            phases[0].indexOf(Math.min(...phases[0]))!==phases[1].indexOf(Math.min(...phases[1])),'front step '+id)
        }
        values.push([id,n])
      }
      const at=clock.currentTime
      const foot=()=>actor.querySelector('[data-joint=shoe1]').getAttribute('transform')
      const before=foot()
      for(const crop of ['neck','waist','full'])el('lens').querySelector('[value='+crop+']').click()
      await next()
      check(at===clock.currentTime&&foot()===before&&actor.isConnected,'crop '+id)
      el('joints').click()
      await next()
      await next()
      check(foot()!==before,'foot froze '+id)
      check(Math.abs(clock.currentTime-at-clock.effect.getTiming().duration/24)<.001,'step '+id)
      for(const [field,value] of [['hair',1],['shoes',Number(el('shoes').value)===0?1:0]]){
        const prior=el(field).value
        choose(field,value)
        check(!stage.querySelector('[data-stride]')&&el('greet').hidden&&el('angles').hidden,'outfit '+id)
        choose(field,prior)
      }
    }
    return values
  },actors)
  assert.equal(seen.length,actors.length*8)
  await shot(p,'studio')
  await p.locator('#greet').click()
  await p.waitForSelector('#stage [data-waving] [data-greet]',{state:'attached'})
  await p.locator('#pause').click()
  await p.waitForTimeout(80)
  const current=()=>p.locator('#stage [data-greet] [data-bone=neck]').evaluate(el=>el.style.transform)
  const head=await current()
  await p.waitForTimeout(180)
  assert.equal(await current(),head)
  await p.locator('#pause').click()
  await p.waitForSelector('#stage [data-greet]',{state:'detached'})
}

async function street(p){
  const count=await p.evaluate(async ids=>{
    const layer=document.getElementById('pins').appendChild(document.createElement('div'))
    layer.style='position:fixed;z-index:5000;inset:0;background:#dae8de;display:grid;grid-template-columns:repeat(5,1fr)'
    const person=id=>BayIdentity.local(BayCatalog.characters[id])
    layer.innerHTML=ids.map(id=>'<div data-route>'+BayMotion.draw(person(id),{mode:'walk'},true)+'</div>').join('')
    const actors=Array.from(layer.querySelectorAll('[data-stride]'))
    const wait=async test=>{
      for(let i=0;i<180;i++){
        if(test())return
        await new Promise(requestAnimationFrame)
      }
      throw Error('street phase timed out '+actors.map(a=>a.dataset.facing))
    }
    const shoes=()=>actors.map(a=>a.querySelector('[data-joint=shoe0]').getAttribute('transform'))
    await wait(()=>shoes().every(Boolean))
    const initial=shoes()
    await wait(()=>shoes().every((v,i)=>v!==initial[i]))
    const clocks=actors.map(a=>a.querySelector('.cast-clock').getAnimations()[0])
    let direction=0,jump=0
    const move=ids.map((id,i)=>{
      let t=i*200
      return ()=>{
        t+=direction?2:-2
        return {x:t+jump,y:t,left:!direction}
      }
    })
    const pins=[...layer.querySelectorAll('[data-route]')]
    BayMotion.follow(layer,move)
    if(pins.some(p=>p.hasAttribute('data-glide')))throw Error('initial placement animated')
    await wait(()=>actors.every(a=>a.dataset.camera==='-3'))
    await wait(()=>pins.every(p=>p.hasAttribute('data-glide')))
    for(const pin of pins){
      const style=getComputedStyle(pin)
      if(!style.transitionProperty.includes('left')||!style.transitionProperty.includes('top')||
        parseFloat(style.transitionDuration)<=0)throw Error('street transition missing')
    }
    direction=1
    await wait(()=>actors.every(a=>a.dataset.camera==='1'))
    if(actors.some((a,i)=>a.querySelector('.cast-clock').getAnimations()[0]!==clocks[i]))throw Error('clock replaced')
    jump=80
    await wait(()=>pins.every(p=>!p.hasAttribute('data-glide')))
    await wait(()=>pins.every(p=>p.hasAttribute('data-glide')))
    BayMotion.follow(layer,[])
    layer.remove()
    return actors.length
  },actors)
  assert.equal(count,actors.length)
}

async function indoors(p){
  const count=await p.evaluate(async ids=>{
    const room=document.body.appendChild(document.createElement('div'))
    room.className='room'
    const shop=BayCity.sites.boli92
    const person=id=>BayIdentity.local(BayCatalog.characters[id])
    const cast=ids.map(id=>({name:id,state:{id,task:'approach',from:'entry',spot:'seat0'},
      art:state=>BayMotion.draw(person(id),state,true)}))
    room.innerHTML=BayVenue.render(shop,720,false,10,cast,0)
    const actors=Array.from(room.querySelectorAll('.crossing [data-stride]'))
    const checks=actors.map(a=>{
      const plan=JSON.parse(a.dataset.bends)
      const route=a.closest('.crossing').getAnimations().find(v=>v.animationName.startsWith('bay-route-'))
      if(!route||plan.length<3)throw Error('no corner '+a.dataset.stride)
      route.pause()
      route.currentTime=0
      return {a,route,plan}
    })
    await Promise.all(checks.map(({route})=>route.ready))
    for(const index of [0,-1]){
      for(const {route} of checks)route.currentTime=index?59999:0
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
      for(const {plan,a} of checks){
        const heading=plan.at(index)[1]
        if(+a.dataset.facing!==heading)throw Error('missed corner '+a.dataset.stride+' '+a.dataset.facing+' / '+heading)
      }
    }
    room.remove()
    return actors.length
  },actors)
  assert.equal(count,actors.length)
}

async function greetings(p){
  const result=await p.evaluate(async ids=>{
    const E=BayWorld,s=E.real.fresh(77)
    E.command(s,{type:'avatar',name:'远舟',look:{...BayFaces.defaults},coat:3})
    E.command(s,{type:'sisters'})
    for(const id of ids)Object.assign(s.actors[id],{mode:'rest',place:'plaza',travel:null,memory:[]})
    const {room,site}=E.presence.locate(s,ids[0])
    Object.assign(s.player,{room,site,trip:null,busy:null})
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
    BayView.render(s,null)
    const dialog=document.getElementById('dialog')
    const st=BayStreets({state:()=>s,act:(type,args,id)=>E.command(s,{type,id,...args}),
      choose(){},notice(){},esc:x=>x,modal:(_,html)=>{
        document.getElementById('dialogInner').innerHTML=html
        if(!dialog.open)dialog.showModal()
      }})
    const available=()=>{
      st.click({room})
      return Array.from(dialog.querySelectorAll('[data-wave-id]'),el=>el.dataset.waveId).filter(id=>ids.includes(id))
    }
    const unknown=available()
    for(const id of ids)s.player.contacts[id]={}
    const active=available(),snapshot=JSON.stringify(s),replies=[],moving=[]
    for(const id of ids){
      st.click({wave:room,waveId:id})
      const actor=dialog.querySelector('[data-person="'+id+'"] [data-rig="'+id+'"]')
      const greeting=actor?.querySelector('[data-greet="'+id+'"]')
      if(!greeting||!actor.hasAttribute('data-waving'))throw Error('missing reply '+id)
      const line=dialog.querySelector('.castReply')?.textContent
      if(!line?.startsWith(s.roster[id].name+'「'))throw Error('speaker '+id)
      replies.push(line)
      st.click({wave:room,waveId:id})
      if(actor.querySelectorAll('[data-greet]').length!==1)throw Error('double reply')
      // Each wave lasts 2.9 seconds. Measure it relative to its own start.
      // The time to lay out eleven other actors isn't part of this gesture.
      const reply=dialog.querySelector('.castReply'),bubble=reply.getAnimations()[0]
      const arms=Array.from(greeting.querySelectorAll('[data-bone=shoulder]'))
      const start=arms.map(arm=>arm.style.transform)
      await bubble.ready
      // CSS starts rendering before .ready resolves on a busy layout. Use
      // the bubble's own elapsed time, not an extra delay from the callback.
      const roomBox=reply.closest('.room')
      while(bubble.currentTime<800&&reply.isConnected&&bubble.playState==='running')
        await new Promise(requestAnimationFrame)
      const bounds=reply.getBoundingClientRect(),scene=roomBox.getBoundingClientRect()
      const opacity=Number(getComputedStyle(reply).opacity)
      if(!reply.isConnected||opacity<.9||bounds.left<scene.left||bounds.right>scene.right||
        bounds.top<scene.top||bounds.bottom>scene.bottom)throw Error('room reply invisible or clipped '+id+' '+
          JSON.stringify({time:bubble.currentTime,opacity,visible:reply.isConnected,bounds,scene}))
      if(greeting.isConnected&&arms.some((arm,i)=>arm.style.transform.includes('rotate(')&&arm.style.transform!==start[i]))
        moving.push(id)
    }
    const clean=JSON.stringify(s)===snapshot
    const id=ids[0],other=ids[1],actor=s.actors[id],blocks=[]
    for(const mode of ['work','eat','talk','shop']){
      actor.mode=mode
      blocks.push(available().includes(id))
    }
    actor.mode='rest'
    actor.memory=[{kind:'talk',time:s.now,place:'plaza',who:[id,other]}]
    blocks.push(available().includes(id))
    actor.memory=[]
    const wardrobe=s.dressers[id]
    wardrobe.style=1
    wardrobe.receipts.push({id:'mary',at:s.now},{id:'wellies',at:s.now})
    if(E.dressing.current(s,id).suit.shoes===BayTailor.signature(id)[2])throw Error('test outfit did not change')
    blocks.push(available().includes(id))
    st.click({wave:room,waveId:id})
    blocks.push(!!dialog.querySelector('[data-greet]'))
    wardrobe.receipts=[]
    s.player.room=null
    blocks.push(available().includes(id))
    st.click({wave:room,waveId:id})
    blocks.push(!!dialog.querySelector('[data-greet]'))
    dialog.close()
    return {unknown,active,replies,clean,moving,blocks}
  },actors)
  assert.deepEqual(result.unknown,[])
  assert.deepEqual(result.active.sort(),actors.slice().sort())
  assert.equal(result.clean,true)
  assert.equal(new Set(result.replies).size,actors.length)
  assert.deepEqual(result.moving,actors)
  assert.equal(result.blocks.some(Boolean),false)
}

async function mirror(p,reduced){
  await p.setViewportSize({width:375,height:812})
  await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
  for(const id of actors){
    const issue=await p.evaluate(async ({id,reduced})=>{
      const s=BayWorld.real.fresh(77)
      BayWorld.command(s,{type:'avatar',name:'远舟',look:{...BayFaces.defaults},coat:3})
      BayWorld.command(s,{type:'sisters'})
      s.player.contacts[id]={}
      const snapshot=JSON.stringify(s)
      BayFitting.mirror(s,id)
      const dialog=document.querySelector('.lookStudio[open]'),stage=dialog?.querySelector('.lookStage')
      if(!stage||dialog.querySelectorAll('[data-heading]').length!==8)return 'compass'
      const crop=dialog.querySelector('select[name=crop]')
      const lens=name=>{
        crop.value=name
        crop.dispatchEvent(new Event('change',{bubbles:true}))
        return stage.querySelector('svg').getAttribute('viewBox')
      }
      const full=stage.querySelector('svg').getAttribute('viewBox')
      const shoulder=lens('neck')
      const [,top,width,height]=shoulder.split(' ').map(Number)
      if(top>1||top< -2||width!==height||width<45||width>65)return 'shoulder frame '+shoulder
      if(lens('full')!==full)return 'lost full frame'
      if(!reduced){
        // Compare the last live joint transforms with the actual first
        // sample of each new pose. An animation can exist yet lose its
        // first frame to a CSS animation installed in the same task.
        const joints=()=>Array.from(stage.querySelectorAll('[data-painting] [data-bone]'),part=>{
          const value=getComputedStyle(part).transform
          const m=value==='none'?new DOMMatrix():new DOMMatrix(value)
          return [m.a,m.b,m.c,m.d,m.e,m.f]
        })
        const wait=async ms=>{
          const t=performance.now()
          while(performance.now()-t<ms)await new Promise(requestAnimationFrame)
        }
        const picture=stage.querySelector('[data-painting]')
        const eye=stage.querySelector('.eye-film')
        const pulse=eye.getAnimations().find(a=>a.animationName==='eyes-blink')
        dialog.querySelector('[data-heading="0"]').click()
        await wait(360)
        // Switch again mid-settle to expose additive tweens stacking on
        // a live joint, as well as jumps on the first frame after a tap.
        for(const [action,ms] of [['wait',285],['chat',285],['approach',410],['chat',285],
          ['wait',55],['chat',44],['approach',42],['wait',48],['chat',310]]){
          const old=joints()
          dialog.querySelector('[data-pose="'+action+'"]').click()
          const current=joints()
          if(!old.length||current.length!==old.length)return 'missing bones '+action
          if(old.some((row,i)=>row.some((v,j)=>Math.abs(v-current[i][j])>(j<4 ? .0003 : .04))))
            return 'jump on first frame of '+action
          if(stage.querySelector('[data-painting]')!==picture||!pulse||!eye.getAnimations().includes(pulse))
            return 'front or blink replaced '+action
          const blends=stage.getAnimations({subtree:true}).filter(a=>!a.animationName&&a.effect.target.hasAttribute('data-bone'))
          if(new Set(blends.map(a=>a.effect.target)).size!==blends.length)return 'stacked joint '+action
          await wait(ms)
        }
      }
      dialog.querySelector('[data-heading="-3"]').click()
      const actor=stage.querySelector('[data-stride]')
      if(actor?.dataset.stride!==id)return 'no stride'
      const firstClock=actor.querySelector('.cast-clock').getAnimations()[0]
      const start=performance.now(),seen=new Set()
      if(reduced&&actor.dataset.camera!=='-3')return 'reduced turn delayed'
      while((actor.dataset.facing!=='-3'||actor.dataset.noAngles==='loading')&&performance.now()-start<2000){
        seen.add(actor.dataset.camera)
        await new Promise(requestAnimationFrame)
      }
      if(!reduced&&(!['0','-1','-2'].every(n=>seen.has(n))||
        firstClock!==actor.querySelector('.cast-clock').getAnimations()[0]))return 'skipped turn'
      if(actor.dataset.camera!=='-3'||getComputedStyle(actor.querySelector('.cast-side')).visibility!=='visible')return 'side'
      if(lens('neck')!==shoulder||!actor.isConnected)return 'crop reset or reframed in turn'
      if(lens('full')!==full)return 'full frame changed in turn'
      const wave=dialog.querySelector('button[data-greet]')
      if(wave.hidden!==reduced)return 'greet control'
      if(reduced){
        if(stage.getAnimations({subtree:true}).length)return 'reduced clock'
        dialog.querySelector('[data-heading="1"]').click()
        const patch=actor.querySelector('[data-lids]')
        if(!patch||getComputedStyle(patch).display!=='none')return 'reduced expression'
        dialog.querySelector('[data-heading="4"]').click()
        if(actor.dataset.camera!=='4')return 'reduced turn'
      }else{
        const clock=actor.querySelector('.cast-clock').getAnimations()[0]
        if(!clock)return 'no clock'
        wave.click()
        clock.currentTime+=1100
        await new Promise(requestAnimationFrame)
        clock.currentTime+=850
        await new Promise(requestAnimationFrame)
        if(actor.dataset.camera!=='0'||!actor.hasAttribute('data-waving'))return 'reply'
        dialog.querySelector('[data-heading="1"]').click()
        if(actor.hasAttribute('data-waving')||actor.querySelector('[data-greet]'))return 'interrupt'
        clock.currentTime+=700
        await new Promise(requestAnimationFrame)
      }
      if(JSON.stringify(s)!==snapshot)return 'mutated'
      return ''
    },{id,reduced})
    assert.equal(issue,'',id+' '+issue)
    if(!reduced&&['gpt','qwen','claude','qianqian','wenwen'].includes(id))await shot(p,'mirror-'+id)
    await p.locator('.lookStudio[open] [data-exit]').click()
  }
}

async function run(){
  fs.mkdirSync(destination,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage({viewport:{width:1050,height:830},reducedMotion:'no-preference'})
    const errors=[]
    page.setDefaultTimeout(15000)
    page.on('pageerror',e=>errors.push(e.stack))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
    await studio(page)
    console.log('Offline studio:',actors.length*8,'directions, blink, pause, crop, 72 samples per stride and greet')
    // The fixture below owns a synthetic room. Keep the background town
    // from replacing it with an unrelated save's room at a minute boundary.
    // eyes/wave_check.cjs separately exercises the real wall-clock refresh.
    await page.addInitScript(()=>{const wall=Date.now();Date.now=()=>wall})
    await page.goto(pathToFileURL(path.join(world,'index.html')).href)
    await page.evaluate(()=>{for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()})
    await street(page)
    await indoors(page)
    console.log(actors.length,'moving street and room paths')
    await greetings(page)
    console.log(actors.length,'responses and busy checks')
    await mirror(page,false)
    await mirror(page,true)
    assert.deepEqual(errors,[])
    console.log(actors.length,'fitting mirrors, motion and reduced motion')
  }finally{
    await browser.close()
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
