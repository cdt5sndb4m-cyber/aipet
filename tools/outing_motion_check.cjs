// Exercise the shipped renderer with in-memory records only. No game
// commands are issued through the UI and no existing save is imported.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const stories=require('../World/outing-stories')
const root=path.resolve(__dirname,'..')
const world=path.resolve(root,process.env.BAY_OUTING_WORLD||'build/world')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const out=path.resolve(root,process.env.BAY_OUTING_CHECK||'build/checks/'+version)
const shot=(p,name)=>p.screenshot({path:path.join(out,'bay-outing-'+name+'.png')})

async function stage(p,reduced,reply=false){
  await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
  await p.setViewportSize({width:1008,height:976})
  const count=await p.evaluate(async({stories,reduced,reply})=>{
    const E=BayWorld,s=E.real.fresh(77)
    E.command(s,{type:'avatar',name:'远舟',look:{...BayFaces.defaults},coat:3})
    E.command(s,{type:'sisters'})
    s.now=732
    const check=(ok,msg)=>{if(!ok)throw Error(msg)}
    const board=document.createElement('div')
    board.id='outingCheck'
    board.style='position:fixed;inset:0;display:grid;grid-template-columns:repeat(3,332px);gap:4px;align-content:start;background:#193d43;z-index:99999'
    document.body.append(board)
    const before=JSON.stringify(s)
    const events=stories.map(({key,place,ids,chapters})=>({kind:'outing',key,place,time:s.now,who:ids,
      lines:reply?chapters[0].choices[0].reply:chapters[0].lines}))
    board.innerHTML=events.map(e=>BayOutingMotion.scene(s,e)).join('')
    check(board.children.length===events.length,'missing phone scene')
    const seen=new Set()
    let turns=0
    for(const [i,scene] of [...board.children].entries()){
      const e=events[i],lines=BayOutingMotion.cues(e),figures=[...scene.querySelectorAll('.outingFigure')]
      check(figures.length===2,e.key+' cast')
      const anim=scene.getAnimations({subtree:true})
      const voices=[...scene.querySelectorAll('[data-voice]')]
      const actors=figures.map((f,index)=>{
        const id=f.dataset.member,body=f.querySelector('[data-scene=outing]'),side=!!index
        check(id===e.who[index]&&body?.dataset.position===String(index),e.key+' side '+id)
        const face=body.querySelector('.bay-facing')
        check(face.getAttribute('transform').includes('scale(-1 1)')===side,e.key+' facing '+id)
        const angle=body.querySelector('.outingAngle')
        check(!!angle===!!BayCastGuides[id],id+' direction')
        const gaze=angle||body.querySelector('.eye-film')
        const mouth=body.querySelector('.lip-film'),head=body.querySelector('[data-joint=head],[data-bone=neck]')
        check(gaze&&head&&mouth&&mouth.closest('[data-speech]').dataset.speech===id,id+' speech')
        if(!reduced&&angle){
          // Check the painted mouth centre *after* both nested scales,
          // in the raw camera coordinates. A moving but misplaced film
          // is invisible even when the animation clock is correct.
          const c=mouth.closest('[data-speech]').querySelector('g')
          const {width,height}=BayAttention.mouth
          const here=new DOMPoint(width/2,height/2).matrixTransform(c.getScreenCTM()).matrixTransform(head.getScreenCTM().inverse())
          const g=BayCastGuides[id][0]
          check(here.x>g.x&&here.x<g.x+84&&here.y>g.neck-47&&here.y<g.neck,id+' misplaced mouth')
        }
        seen.add(id)
        return {id,mouth,head,gaze}
      })
      if(reduced){
        check(!anim.length,'reduced animation '+e.key)
        check(voices.filter(v=>+getComputedStyle(v).opacity>.5).length===1,e.key+' reduced caption')
        continue
      }
      anim.forEach(a=>a.pause())
      const seek=t=>anim.forEach(a=>{a.currentTime=t})
      const vowel=actor=>Number(getComputedStyle(actor.mouth).getPropertyValue('--vowel'))
      const poses=actors.map(()=>new Set())
      const looks=actors.map(()=>new Set())
      for(const [index,{id,gaze}] of actors.entries()){
        const blink=gaze.getAnimations().find(a=>a.animationName==='eyes-blink')
        check(blink,id+' missing blink')
        // Chromium omits CSS variables from getKeyframes. Sample the
        // computed lids instead, using offsets from the actual animation.
        const {delay,duration}=blink.effect.getTiming()
        const shut=blink.effect.getKeyframes().find(f=>{
          blink.currentTime=delay+(1+f.computedOffset)*duration+1
          return getComputedStyle(gaze).getPropertyValue('--lid').trim()==='7'
        })
        check(shut,id+' blink never closes')
        const lids=gaze.querySelector('[data-lids]')
        if(BayCastGuides[id])check(lids&&getComputedStyle(lids).display!=='none',id+' hidden blink')
        if(!index&&(!lids||lids.querySelector('image'))){
          const closed=blink.currentTime
          for(const [dt,expected] of [[-315,6],[-270,9],[510,8],[580,7]]){
            seek(lines.at(-1).end+dt)
            blink.currentTime=closed
            const cell=lids?1-new DOMMatrix(getComputedStyle(lids.querySelector('image')).transform).e/BayAttention.width:
              +getComputedStyle(gaze).getPropertyValue('--frame')
            check(cell===expected,id+' interrupted smile '+cell+' vs '+expected)
          }
        }
      }
      for(const line of lines){
        const speaker=actors.find(a=>a.id===line.id),listener=actors.find(a=>a.id!==line.id)
        let opened=false
        for(let t=line.start+115;t<line.end;t+=62){
          seek(t)
          check(vowel(listener)===0,'interruption '+listener.id)
          if(vowel(speaker)>0){
            const matrix=new DOMMatrix(getComputedStyle(speaker.mouth).transform)
            check(matrix.e===-vowel(speaker)*BayAttention.mouth.width,'speech strip '+speaker.id)
            opened=true
            break
          }
        }
        check(opened,'silent line '+speaker.id)
        const visible=voices.filter(v=>+getComputedStyle(v).opacity>.5)
        check(visible.length===1&&visible[0].dataset.voice===line.id&&
          visible[0].textContent.endsWith(line.text),e.key+' caption')
        for(const f of [.19,.32,.48,.65,.75,.88]){
          seek(line.start+(line.end-line.start)*f)
          actors.forEach((a,j)=>{
            poses[j].add(getComputedStyle(a.head).transform)
            const eye=getComputedStyle(a.gaze)
            looks[j].add(eye.getPropertyValue('--look')+'/'+eye.getPropertyValue('--aim'))
          })
        }
        seek(line.end+100)
        check(actors.every(a=>!vowel(a)),'forgot breath '+e.key)
        turns++
      }
      check(poses.every(p=>p.size>=8),e.key+' missing nod')
      check(looks.every(p=>p.size>=2),e.key+' missing glance')
      seek(lines[i%2].start+520)
    }
    check(before===JSON.stringify(s),'replay changed state')
    return {seen:seen.size,turns}
  },{stories,reduced,reply})
  assert.equal(count.seen,16)
  assert.equal(count.turns,reduced?0:stories.length*(reply?2:4))
  await p.waitForTimeout(160)
  await shot(p,reduced?'quiet':reply?'replies':'dialogues')
  await p.locator('#outingCheck').evaluate(el=>el.remove())
}

async function place(p,key,width){
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.setViewportSize({width,height:width<500?812:760})
  const live=await p.evaluate(async story=>{
    const {key,ids:who,place,chapters}=story,E=BayWorld,s=E.real.fresh(77)
    E.command(s,{type:'avatar',name:'远舟',look:{...BayFaces.defaults},coat:3})
    E.command(s,{type:'sisters'})
    s.now=754
    s.timeline.epochDay+=(Date.now()-E.real.wall(s)-1400)/86400000
    const e={kind:'outing',time:s.now,who,key,place,lines:chapters[0].lines}
    for(const id of who){
      s.player.contacts[id]={}
      Object.assign(s.actors[id],{mode:'outing',travel:null,place,scene:e,reason:story.title,
        outing:{ids:who,key,serial:7,place,at:s.now},next:s.now+30,memory:[]})
    }
    const {room,site}=E.presence.locate(s,who[0])
    Object.assign(s.player,{room,site,trip:null,busy:null})
    document.body.classList.add('folded')
    window.outingFixture={s,e,room,before:JSON.stringify(s)}
    // Keep following the first visitor while the other one arrives.
    // Framing must change as a consequence of meeting, without a tap.
    s.actors[who[1]].mode='outWait'
    BayView.render(s,who[0])
    await BayScenery.ready
    await new Promise(requestAnimationFrame)
    BayView.control('focus',s,who[0])
    if(document.querySelector('#pins [data-outing]'))throw Error('meeting started early '+key)
    s.actors[who[1]].mode='outing'
    BayView.render(s,who[0])
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    for(let i=0;i<4;i++)BayView.control('plus',s,who[0])
    await new Promise(requestAnimationFrame)
    const people=who.map(id=>document.querySelector('#pins [data-person="'+id+'"] [data-outing]'))
    if(BayStorefront.visible(s,site,who[0]))return 'shop'
    if(people.some(p=>!p))throw Error('missing street actor '+key)
    const rects=people.map(p=>p.closest('.clerk').getBoundingClientRect())
    if(rects[0].x>=rects[1].x||rects.some(r=>r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight))
      throw Error('street clipped '+key+JSON.stringify(rects))
    const subtitle=document.querySelector('#pins .outingStreet')
    if(!subtitle)throw Error('missing street line '+key)
    for(const a of people.concat(subtitle).flatMap(p=>p.getAnimations({subtree:true}))){
      a.pause()
      const {duration,delay}=a.effect.getTiming()
      a.currentTime=1050+delay+duration*Math.ceil(-delay/duration)
    }
    const line=[...subtitle.querySelectorAll('[data-voice]')].find(el=>+getComputedStyle(el).opacity>.5)
    if(line?.dataset.voice!==who[0])throw Error('wrong street line '+key)
    const box=line.getBoundingClientRect()
    if(box.left<0||box.right>innerWidth||box.y<0||!box.width||rects.some(r=>r.y<box.bottom-4))
      throw Error('street caption cropped '+key+JSON.stringify({box,rects}))
    return 'street'
  },stories.find(s=>s.key===key))
  if(live==='street'){
    await p.waitForTimeout(220)
    await shot(p,'street-'+key+'-'+width)
  }
  await p.evaluate(async()=>{
    const {s,e,room}=window.outingFixture,d=document.getElementById('dialog')
    const st=BayStreets({state:()=>s,act(){throw Error('unexpected command')},choose(){},notice(){},esc:x=>x,modal:(_,html)=>{
      document.getElementById('dialogInner').innerHTML=html
      if(!d.open)d.showModal()
    }})
    st.click({room})
    const pair=d.querySelector('.present .outingPair')
    if(pair?.dataset.company!==e.key)throw Error('missing room '+e.key)
    const banner=pair.closest('.room').querySelector('.outingBanner')
    for(const a of [...pair.getAnimations({subtree:true}),...banner.getAnimations({subtree:true})]){
      a.pause()
      const {duration,delay}=a.effect.getTiming()
      a.currentTime=1050+delay+duration*Math.ceil(-delay/duration)
    }
    await new Promise(requestAnimationFrame)
    const frame=pair.closest('.room').getBoundingClientRect(),rail=pair.parentNode.getBoundingClientRect()
    const actors=[...pair.querySelectorAll('.outingGuest')].map((el,i)=>{
      if(el.dataset.person!==e.who[i])throw Error('room link '+e.key)
      return el.querySelector('.clerk').getBoundingClientRect()
    })
    const message=[...banner.querySelectorAll('[data-voice]')].find(el=>+getComputedStyle(el).opacity>.5)
    if(message?.dataset.voice!==e.who[0])throw Error('room line '+e.key)
    const quote=message.getBoundingClientRect()
    const note=pair.querySelector('.outingGuest b').getBoundingClientRect()
    if([...banner.querySelectorAll('[data-voice]')].some(v=>v.getBoundingClientRect().bottom>Math.min(note.y,actors[0].y)+1))
      throw Error('room caption overlaps visitor '+e.key)
    const me=pair.parentNode.querySelector('[data-zoom-art=""] .clerk')?.getBoundingClientRect()
    if(me&&(me.left<rail.left-2||me.right>rail.right+2))throw Error('player cropped '+e.key+' '+JSON.stringify({me,rail}))
    if(quote.y<frame.y-1||quote.bottom>actors[0].y+1||actors.some(r=>r.left<rail.left-2||r.right>rail.right+2||r.bottom>frame.bottom+1))
      throw Error('room cropped '+e.key+' '+JSON.stringify({quote,actors,frame,rail}))
  })
  await shot(p,'room-'+key+'-'+width)
  await p.evaluate(()=>{
    const {s,e,before}=window.outingFixture
    document.getElementById('dialog').close()
    if(before!==JSON.stringify(s))throw Error('visit changed state')
    s.actors[e.who[1]].mode='outWait'
    BayView.render(s,e.who[0])
    if(document.querySelector('#pins [data-outing]'))throw Error('orphan street actor')
    delete window.outingFixture
  })
}
async function run(){
  fs.mkdirSync(out,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const p=await browser.newPage({viewport:{width:960,height:760},reducedMotion:'no-preference'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.stack))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
    await p.goto(pathToFileURL(path.join(world,'index.html')).href)
    await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()})
    await stage(p,false)
    await stage(p,false,true)
    await stage(p,true)
    console.log(stories.length,'scenes, 16 actors, 44 timed lines and 22 replies, regular and reduced motion')
    for(const [key,w] of [['thread',900],['thread',375],['moon',375],['shell',375],['clock',375],['pace',375],
                          ['thread',320],['moon',320],['shell',320]]){
      await place(p,key,w)
      console.log(key,w,'street or shop and interior')
    }
    assert.deepEqual(errors,[])
  }finally{
    await browser.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
