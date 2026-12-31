// Local Chromium only. Time is supplied by the browser test clock, and
// every change to the save goes through an actual in-game control.
'use strict'
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const K=require('./friends_samples.cjs')
const {id,other,room,join,save,gone}=K
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const key='aipet.bay.v1',errors=[]
async function visit(browser,file,reducedMotion='no-preference'){
  const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:760},reducedMotion})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>errors.push(e.message))
  const start=JSON.parse(file),time=start.wallTime
  await p.clock.install({time:new Date(time-20000)})
  await p.clock.pauseAt(new Date(time+2000))
  await p.goto(url)
  await p.evaluate(([k,file])=>localStorage.setItem(k,file),[key,file])
  await p.reload()
  const d=p.locator('#dialog'),panel=p.locator('#panel'),scene=d.locator('.peerScene')
  let at=start.now
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const move=async to=>{
    await p.clock.fastForward((to-at)*60000)
    assert.equal((await read()).now,to)
    at=to
  }
  const go=async site=>{
    await panel.locator('[data-action=sketchbook]').tap()
    await d.locator('[data-site="'+site+'"]').first().tap()
  }
  const outside=()=>p.locator('[data-action=outside]').first().tap()
  const close=()=>d.locator('[data-action=close]').first().tap()
  const peer=p.locator('[data-friends]').first()
  return {p,panel,d,go,peer,scene,move,read,outside,close}
}
async function layout(p){
  const original=p.viewportSize()
  for(const [width,height] of [[280,565],[320,610],[390,790],[720,350],[1280,912]]){
    await p.setViewportSize({width,height})
    const bad=await p.evaluate(()=>{
      const out=[]
      const pick='dialog[open],#dialogInner,.peerSheet,.peerFramed,.peerOptions,.peerScript,.peerAnswer,.peerByline,.peerActions,.peerQuestions,.peerSheet button,.myIntros,.workReader,.workSign,.workNote,.workReader button,.workNavigation,.workRemark,.finishedWorks'
      for(const e of document.querySelectorAll(pick)){
        const r=e.getBoundingClientRect()
        if(!r.width)continue
        // Only the magnified drawing is intentionally clipped. The frame,
        // controls and their parents still have to fit without scrolling.
        const crop=e.matches('.workStage[aria-pressed=true]')&&getComputedStyle(e).overflowX==='hidden'
        if(r.left<-.5||r.right>innerWidth+.5||!crop&&e.scrollWidth>e.clientWidth+2||e.tagName==='BUTTON'&&r.height<43.9)
          out.push([e.className||e.id||e.textContent,r.left,r.width,r.height,e.scrollWidth-e.clientWidth])
      }
      return out
    })
    assert.deepEqual(bad,[],width+': '+JSON.stringify(bad))
  }
  await p.setViewportSize(original)
}
async function fromPier(browser){
  const pier=room.split('_')[0]
  const {p,d,go,move,panel,read,scene,outside,close}=await visit(browser,save(699,77,K.leave))
  await go(pier)
  await d.locator('[data-meet="'+other+'"]').first().tap()
  await outside()
  await go(pier)
  await d.locator('[data-meet="'+id+'"]').first().tap()
  await panel.locator('[data-action=invite]').tap()
  await d.locator('#where').selectOption('pier')
  await d.locator('#when').selectOption('735')
  await d.locator('#invite button').tap()
  assert.equal((await read()).commands.at(-1).type,'invite')
  await move(735)
  await panel.locator('[data-action=attend]').tap()
  assert.match(await panel.locator('.peerQuiet').textContent(),/单独/)
  assert.equal(await p.locator('[data-friends]').count(),0)
  await move(744)
  const before=await read()
  const btn=panel.locator('[data-friends]')
  await btn.tap()
  assert.equal(await d.locator('[data-open-friend]').count(),1)
  assert.match(await d.locator('.peerNote').textContent(),/吃饭/)
  await layout(p)
  await d.getByText('先不打扰',{exact:true}).tap()
  assert.deepEqual((await read()).commands,before.commands)
  await btn.focus()
  await p.keyboard.press('Enter')
  await d.locator('[data-open-friend=steps]').tap()
  await scene.waitFor()
  const introduced=await read(),action=introduced.commands.at(-1)
  assert.equal(action.type,'acquaint')
  assert.equal(action.ms,2000)
  assert.equal(action.opening,'steps')
  assert.equal(introduced.commands.length,before.commands.length+1)
  assert.equal(await scene.getAttribute('data-age'),'0')
  assert.equal(await scene.locator('[data-duet=steps]').count(),2)
  assert.equal(await scene.locator('[data-keepsake=lantern]').count(),1)
  assert.equal(await scene.locator('[data-hand-pose=indicate]').count(),1)
  await layout(p)
  await close()
  await p.clock.fastForward(6400)
  await btn.tap()
  assert.equal(await scene.getAttribute('data-age'),'6400')
  await move(747)
  assert.match(await d.locator('.peerStamp').textContent(),/刚才/)
  await d.locator('[data-recall]').last().tap()
  assert.equal(await scene.getAttribute('data-age'),'0')
  assert.match(await d.locator('.peerStamp').textContent(),/回想/)
  await close()
  await p.reload()
  await p.locator('[data-action=gather]').first().tap()
  await d.locator('.myIntros [data-recall]').tap()
  assert.equal(await scene.getAttribute('data-kind'),'talk')
  await d.locator('[data-peers-back]').tap()
  assert.equal(await d.locator('.myIntros [data-recall]').count(),1)
  assert.deepEqual((await read()).commands,introduced.commands)
  await p.close()
  console.log('greeting, private invitation, busy, decline, keyboard, time within minute, expiration, replay, reload')
}
// Seek the live SVG animations between key poses. The grip and its sleeve
// use different coordinate systems. Compare wrist positions in hand units.
async function contact(scene){
  const report=await scene.evaluate(el=>{
    const all=sel=>Array.from(el.querySelectorAll(sel))
    const ids=all('[id]').map(e=>e.id)
    if(new Set(ids).size!==ids.length)throw Error('duplicate clip')
    const {kind}=el.dataset
    const holder=el.closest('.peerFramed')
    const captions=Array.from(holder.querySelectorAll('[data-voice]'))
    const mouths=all('.peerFigure').map(person=>[person.dataset.peerId,person.querySelector('.lip-film,.player-speech')])
    if(!captions.length||mouths.length!==2||mouths.some(([,face])=>!face))throw Error('missing subtitle or mouth')
    const speaking=new Set()
    const horizon=+captions.at(-1).style.getPropertyValue('--cue').slice(0,-2)+
      +captions.at(-1).style.getPropertyValue('--hold').slice(0,-2)
    const animations=holder.getAnimations({subtree:true})
    for(const a of animations)a.pause()
    const seek=ms=>{for(const a of animations)a.currentTime=ms}
    const point=(el,x,y)=>new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
    const turnEnd=kind==='review'?parseFloat(el.querySelector('.inTrade').style.getPropertyValue('--turn-end')):0
    const boards=all('.turnOutside,.turnInside')
    const visible=el=>{
      while(el!==null&&!el.matches('.peerScene')){
        const style=getComputedStyle(el)
        if(style.display==='none'||+style.opacity<.5)return false
        el=el.parentElement
      }
      return true
    }
    const read=s=>s.split(' ').map(Number)
    const cuffs=all('[data-cuff-for]').map(cuff=>{
      const parent=cuff.closest('.inTrade,[data-reading],[data-duet]')
      const side=cuff.dataset.cuffFor
      const joint=parent.querySelector('[data-kitchen-joint="'+side+'"]')
      const actor=cuff.closest('.peerFigure'),spine=actor.querySelector('.peerSpine:has(.figure-head)')
      const head=spine?.querySelector('.bay-head:has(.figure-head)')
      const index=Array.from(actor.querySelectorAll('[data-cuff-for]')).indexOf(cuff)
      const sleeve=actor.querySelectorAll('[data-kitchen-joint=shoulder]')[index]
      const signature=actor.querySelector('[data-collar]')
      return {cuff,joint,tip:read(cuff.dataset.cuffAt),side,spine,head,sleeve,signature,
        palms:Array.from(joint.querySelectorAll('[data-wrist]'))}
    })
    const out={samples:0,worst:0,grip:0,minimum:1,step:0,shoulder:0,elbow:0,lean:0,tilt:0,hands:{}}
    const duration=kind==='review'?26000:kind==='play'?10000:17000
    const ticks=Array.from({length:duration/50+1},(_,i)=>50*i)
    if(turnEnd)ticks.push(turnEnd-1,turnEnd+1,9470,9580,9610)
    let last
    for(const t of ticks.sort((a,b)=>a-b)){
      seek(t)
      const points=[]
      if(t<horizon){
        const turns=captions.filter(visible)
        if(turns.length!==1)throw Error('wrong number of captions at '+t)
        for(const [speaker,face] of mouths){
          if(+getComputedStyle(face).getPropertyValue('--vowel')){
            if(turns[0].dataset.voice!==speaker)throw Error(speaker+' interrupts '+turns[0].dataset.voice+' at '+t)
            speaking.add(speaker)
          }
        }
      }
      for(const {cuff,joint,tip,side,palms,spine,head,sleeve,signature} of cuffs){
        if(!visible(cuff))continue
        const visibleHands=palms.filter(visible)
        if(visibleHands.length!==1)throw Error('wrong number of hands at '+t)
        const palm=visibleHands[0],end=read(palm.dataset.wrist)
        const wrist=point(palm,...end),local=joint.getScreenCTM().inverse()
        out.hands[palm.dataset.handPose]=true
        if(signature&&spine){
          if(!sleeve||!head)throw Error('joint lost at '+t)
          const world=spine.getScreenCTM().inverse()
          const start=point(sleeve,38,60).matrixTransform(world)
          out.shoulder=Math.max(out.shoulder,dist(start,new DOMPoint(side==='left'?39:61,45)))
          out.elbow=Math.max(out.elbow,dist(point(sleeve,38,73).matrixTransform(world),point(cuff,38,60).matrixTransform(world)))
          const weight=new DOMMatrix(getComputedStyle(spine).transform)
          const eyeLine=weight.multiply(new DOMMatrix(getComputedStyle(head).transform))
          const degrees=m=>Math.abs(Math.atan2(m.b,m.a)*180/Math.PI)
          out.lean=Math.max(out.lean,degrees(weight))
          out.tilt=Math.max(out.tilt,degrees(eyeLine))
        }
        const error=dist(point(cuff,...tip).matrixTransform(local),wrist.matrixTransform(local))
        out.samples++
        out.worst=Math.max(out.worst,error)
        out.grip=Math.max(out.grip,dist(point(joint,0,0),point(palm,...read(palm.dataset.hold))))
        const m=new DOMMatrix(getComputedStyle(cuff).transform)
        out.minimum=Math.min(out.minimum,Math.hypot(m.c,m.d))
        const seat=+cuff.closest('[data-member]').dataset.member
        const index=seat*2+(side==='right'?1:0)
        if(points[index])throw Error('duplicate wrist '+index+' at '+t)
        points[index]=wrist
        if(kind==='play'&&side==='right'){
          const shape=cuff.closest('[data-throw]').dataset.throw
          const expected=t>=9400?'loose':t>=2100&&t<7000?shape:'rock'
          if(palm.dataset.handPose!==expected)throw Error('wrong sign '+t+' '+expected)
        }
      }
      if(points.filter(Boolean).length!==4)throw Error('missing wrist at '+t)
      if(kind==='review'){
        const names=all('[data-notebook]').filter(visible).map(e=>e.dataset.notebook).sort()
        const goal=t<9000?'coast,lights':'night,tide'
        if(names.join(',')!==goal)throw Error('missing or duplicate at '+t+' '+names)
        if(t>=9000&&t<=10260)for(const board of boards.filter(visible)){
          const m=new DOMMatrix(getComputedStyle(board).transform)
          if(Math.abs(m.b)>.221||Math.abs(m.c)>.001||Math.abs(1-m.d)>.001||m.a>1.001||m.a<.009)
            throw Error('book stretched at '+t+' '+m)
        }
        if(last&&t===turnEnd+1)out.step=Math.max(...points.map((p,i)=>dist(p,last[i])))
      }
      last=points
    }
    if(speaking.size!==2)throw Error('one side never speaks')
    if(kind==='review'){
      const positions=ms=>{
        seek(ms)
        return ['coast','lights'].map(id=>{
          const q=all('[data-notebook="'+id+'"]').filter(visible)
          if(q.length!==1)throw Error('wrong cover count '+id+' '+ms)
          return point(q[0],0,0)
        })
      }
      const outgoing=positions(4999),incoming=positions(5001)
      out.pass=Math.max(...outgoing.map((p,i)=>dist(p,incoming[i])))
      out.separation=dist(outgoing[0],outgoing[1])/el.clientWidth
      const spots={19:[77,50],26:[20.2,11.9]}
      out.stops=[]
      for(const item of all('.inTrade[data-detail]')){
        const actor=item.closest('.peerFigure'),page=item.querySelector('.openPages [data-notebook]')
        const [x,y]=spots[item.dataset.detail]
        const t=500*(+item.dataset.touch + +item.dataset.until)
        seek(t)
        const pointers=all('[data-hand-pose=point]').filter(visible)
        if(pointers.length!==1||!item.contains(pointers[0]))throw Error('pointer at '+t)
        const hand=pointers[0],tip=point(hand,...read(hand.dataset.hold))
        const delta=dist(tip,point(page,(x-50)*.5,(y-50)*.32))
        const voice=captions.find(visible)?.dataset.voice
        const look=getComputedStyle(actor.querySelector('.eye-film')).getPropertyValue('--look')
        const left=hand.closest('[data-kitchen-joint]').dataset.kitchenJoint==='left'
        if(delta>.15||voice!==actor.dataset.peerId||+look!==(left?4:5))
          throw Error('wrong detail at '+t+' '+[delta,voice,actor.dataset.peerId,look,left])
        out.stops.push(+item.dataset.detail)
      }
      seek(turnEnd+5000)
      if(all('[data-hand-pose=point]').some(visible))throw Error('repeated gesture')
    }
    return out
  })
  console.log(await scene.getAttribute('data-kind'),report)
  assert.ok(report.worst<1.6&&report.grip<.18&&report.minimum>.49)
  assert.ok(report.lean>1&&report.tilt<1.2)
  assert.ok(report.elbow<.5&&report.shoulder<.12)
  if(report.pass!=null)assert.deepEqual(report.stops.sort(),[19,26])
  if(report.pass!=null)for(const key of ['offer','release','turn','page','read','point'])assert.ok(report.hands[key],key)
  if(report.pass!=null)assert.ok(report.pass<.6&&report.separation>.07&&report.step<.5)
}
// Opening the scene live at the second note should land on the same
// gesture as watching through from the beginning.
async function readPose(scene,ms){
  return scene.evaluate((el,ms)=>{
    const holder=el.closest('.peerFramed')
    for(const a of holder.getAnimations({subtree:true})){a.pause();a.currentTime=ms}
    const visible=e=>+getComputedStyle(e).opacity>.5
    const who=Array.from(holder.querySelectorAll('[data-voice]')).filter(visible).map(e=>e.dataset.voice)
    const people=Array.from(el.querySelectorAll('.peerFigure'),face=>{
      const value=(q,name)=>getComputedStyle(face.querySelector(q)).getPropertyValue(name)
      const hand=face.querySelector('[data-hand-pose=point]')
      return [value('.eye-film','--look'),value('.lip-film','--vowel'),value('.peerSpine','transform'),
        visible(hand.closest('.handShape')),getComputedStyle(hand.closest('[data-kitchen-joint]')).transform]
    })
    return {who,people}
  },ms)
}
async function handshakes(browser){
  for(const [seed,minute,actions,kind] of [[77,744,K.intro,'talk'],[58,3631,K.intro,'play'],
    [91,3840,[...gone,K.walk(3820,'tushu1')],'review']]){
    const {p,d,read,scene,peer,move,close}=await visit(browser,save(minute,seed,actions))
    const before=await read()
    await peer.tap()
    assert.equal(await scene.getAttribute('data-kind'),kind)
    if(kind==='play'){
      assert.match(await d.locator('.peerByline').textContent(),/澄汐出剪刀 · 赢了晚灯出布/)
      await d.locator('[data-friend-ask=earlier]').tap()
      assert.match(await d.locator('.peerAnswer').textContent(),/12:31.*渡轮码头.*晚灯赢/)
    }else if(kind==='review'){
      assert.equal(await scene.locator('.wetUmbrella').count(),1)
      assert.match(await d.locator('.peerByline').textContent(),/澄汐看《海堤的三次闪光》晚灯看《消失的小岛》/)
      await d.locator('[data-friend-ask=draft]').tap()
      assert.match(await d.locator('.peerAnswer').textContent(),/两本/)
    }else assert.equal(await scene.locator('.stepTide').count(),1)
    await layout(p)
    await d.locator('.peerActions [data-recall]').tap()
    await layout(p)
    assert.equal(await scene.getAttribute('data-age'),'0')
    await contact(scene)
    // Completed, non-filling glances disappear from getAnimations().
    // Sample a fresh replay rather than rewinding a partial set.
    if(kind==='review')await d.locator('.peerActions [data-recall]').tap()
    const second=kind==='review'?await readPose(scene,16100):null
    if(kind!=='talk'){
      await d.locator('[data-friend-ask=first]').tap()
      assert.match(await d.locator('.peerAnswer').textContent(),/你介绍/)
      await d.locator('.peerSheet>[data-recall]').tap()
      assert.equal(await scene.getAttribute('data-kind'),'talk')
      await d.locator('[data-friend-ask=after]').tap()
      assert.match(await d.locator('.peerAnswer').textContent(),kind==='review'?/换着看/:/剪刀/)
    }
    await close()
    if(kind==='review'){
      assert.deepEqual(second.who,['chengxi'])
      assert.deepEqual(second.people.map(p=>p[3]),[true,false])
      await p.clock.fastForward(14100)
      await peer.tap()
      assert.equal(await scene.getAttribute('data-age'),'16100')
      assert.deepEqual(await readPose(scene,0),second)
      await close()
      await move(minute+17)
      await peer.tap()
      assert.equal(await scene.locator('.inTrade').count(),0)
      assert.equal(await scene.locator('[data-reading]').count(),2)
      assert.equal(await scene.locator('[data-speaking-turns],[data-leaning]').count(),0)
      assert.ok(await scene.locator('[data-speech]').evaluateAll(nodes=>nodes.length>=2&&nodes.every(e=>getComputedStyle(e).display==='none')))
      await move(minute+20)
      assert.match(await d.locator('.peerStamp').textContent(),/刚才/)
    }
    assert.deepEqual((await read()).commands,before.commands)
    await p.close()
  }
}
async function leaveOrAsk(browser){
  const {p,peer,move,read,d,close}=await visit(browser,save(747,77,join))
  const before=await read()
  await peer.tap()
  assert.equal(await d.locator('[data-open-friend]').count(),1)
  await move(748)
  assert.equal(await d.locator('[data-open-friend]').count(),0)
  assert.match(await d.locator('.peerOptions').textContent(),/下次/)
  await close()
  assert.equal(await p.locator('[data-friends]').count(),0)
  assert.deepEqual((await read()).commands,before.commands)
  await p.close()
  const game=await visit(browser,save(2233,77,join))
  await game.peer.tap()
  await layout(game.p)
  assert.equal(await game.d.locator('[data-open-friend]').count(),2)
  await game.d.locator('[data-open-friend=round]').tap()
  assert.deepEqual(await game.scene.locator('[data-throw]').evaluateAll(all=>all.map(e=>e.dataset.throw)),['rock','paper'])
  assert.equal((await game.read()).commands.at(-1).opening,'round')
  await game.p.close()
  console.log('offer removed as people depart, longer encounter has a second opening')
}
async function quiet(browser){
  for(const [minute,seed,actions,sel] of [
    [744,77,K.intro,'[data-keepsake=lantern],[data-hand-pose=indicate]'],
    [2233,77,K.intro,'[data-hand-pose=paper],[data-hand-pose=rock]'],
    [3840,91,[...gone,K.walk(3820,'tushu1')],'[data-notebook=night],[data-notebook=tide]']
  ]){
    const {p,peer,scene}=await visit(browser,save(minute,seed,actions),'reduce')
    await peer.tap()
    assert.equal(await scene.locator(sel).count(),2)
    assert.equal(await scene.locator('.closedFist,.inTrade').count(),0)
    assert.deepEqual(await scene.evaluate(e=>e.getAnimations({subtree:true}).map(a=>a.animationName)),[])
    await p.close()
  }
  console.log('reduced motion selects one complete pose, real moves, exact books')
}
async function editions(browser){
  const {p,panel,d,read,scene}=await visit(browser,save(28600,91,gone))
  const before=await read()
  await p.locator('#people [data-person=chengxi]').tap()
  await p.locator('#tabs [data-tab=week]').tap()
  const entries=panel.locator('.workSpine')
  assert.equal(await entries.count(),3)
  await entries.first().tap()
  assert.equal(await d.locator('.workNote').count(),0)
  assert.equal(await d.locator('[data-panel="19"]').count(),1)
  await d.getByText('前一本',{exact:false}).tap()
  assert.equal(await d.locator('[data-panel="18"]').count(),1)
  assert.equal(await d.locator('.workNote').count(),0)
  await d.getByText('前一本',{exact:false}).tap()
  assert.match(await d.locator('.workNote').textContent(),/晚灯.*大学图书馆.*透光/)
  const toggle=d.locator('[data-work-detail]')
  assert.equal(await toggle.getAttribute('aria-pressed'),'false')
  assert.equal(await d.locator('.tracing').count(),1)
  await p.keyboard.press('Space')
  assert.equal(await toggle.getAttribute('aria-pressed'),'true')
  assert.match(await d.locator('.workRemark').innerText(),/洞/)
  await layout(p)
  await toggle.tap()
  assert.equal(await toggle.getAttribute('aria-pressed'),'false')
  await d.locator('.workNote [data-recall]').tap()
  assert.equal(await scene.getAttribute('data-kind'),'review')
  assert.equal(await d.locator('.finishedWorks button').count(),2)
  await layout(p)
  await d.locator('.finishedWorks [data-work=wandeng]').tap()
  assert.equal(await d.locator('[data-panel="26"]').count(),1)
  assert.match(await d.locator('.workNote').textContent(),/澄汐.*三个点/)
  await toggle.tap()
  assert.match(await d.locator('.workRemark').innerText(),/金点/)
  await layout(p)
  await d.locator('.workNote [data-recall]').tap()
  assert.equal(await scene.getAttribute('data-kind'),'review')
  assert.deepEqual((await read()).commands,before.commands)
  await p.close()
  console.log('same title, older edition, different feedback, reciprocal reading, keyboard, 3 weeks, unchanged save')
}
async function plates(browser){
  const {p}=await visit(browser,save(3890,91,gone),'reduce')
  const report=await p.evaluate(()=>{
    // Render every real route as a visual specimen without editing the
    // playing session. A nested viewport must keep its own sheet crop.
    const dialog=document.getElementById('dialog'),host=document.getElementById('dialogInner')
    dialog.showModal()
    const panels=[]
    for(const [id,plan] of Object.entries(BayWorld.week.plans))for(const route of [0,1]){
      const piece={time:1,route,title:plan[3][route][0],reveal:plan[3][route][4]}
      const author=BayCatalog.profiles[id]||BayCatalog.sisters.find(p=>p.id===id)
      const sample={player:{contacts:{[id]:{}}},actors:{[id]:{id,album:[piece]}},ids:[id],roster:{[id]:author}}
      const button=document.createElement('button')
      button.dataset.work=id
      button.dataset.print='1'
      BayFolioReader.click(button,sample,(_title,html)=>host.innerHTML=html)
      const toggle=host.querySelector('[data-work-detail]')
      const panel=host.querySelector('[data-panel]'),root=toggle.querySelector('svg')
      const precision=(title)=>{
        // Nested SVG bounds include the uncut image in Chromium. Project
        // its own viewBox through the rendered matrix to measure the crop.
        const view=panel.viewBox.baseVal,m=panel.getScreenCTM()
        const a={width:m.a*view.width,height:m.d*view.height}
        const b=root.getBoundingClientRect(),ratio=a.width/b.width
        if(!(ratio>.86&&ratio<=.93&&a.height/b.height>.78&&a.height/b.height<.94))
          throw Error(title+' crop '+[a.width,a.height,b.width,b.height].join(' '))
      }
      precision(id)
      BayFolioReader.click(toggle,sample)
      precision(id)
      if(toggle.getAttribute('aria-pressed')!=='true'||root.getAnimations({subtree:true}).length)throw Error(id+' quiet')
      panels.push(panel.dataset.panel)
    }
    dialog.close()
    return panels
  })
  assert.equal(new Set(report).size,32)
  await p.close()
  console.log('32 reduced-motion illustrations at full size and detail zoom')
}
async function streets(browser){
  for(const [minute,seed,actions,kind,site] of [
    [744,91,K.intro,'steps','chaoxi21'],
    [2367,91,K.intro,'play','chaoxi21'],
    [3840,91,[...gone,K.walk(3820,'tushu1')],'review','tushu1'],
    [1045,2,K.match(1045,'gpt','shen','zhonglou1','round'),'play','zhonglou1'],
    [1095,58,K.match(1095,'qwen','shen','zhonglou1'),'hello','zhonglou1']
  ]){
    const {p,d,go,scene,read}=await visit(browser,save(minute,seed,actions))
    const before=await read()
    const roles=loc=>loc.locator('[data-duet]').evaluateAll((es,kind)=>es.filter(e=>e.dataset.duet===kind)
      .map(e=>[e.closest('[data-person],[data-peer-id]')?.dataset.person||
        e.closest('[data-peer-id]')?.dataset.peerId,e.querySelector('[data-throw]')?.dataset.throw]).sort(),kind)
    const street=await roles(p.locator('#pins'))
    assert.equal(street.length,2)
    await go(site)
    assert.deepEqual(await roles(d.locator('.room').first()),street)
    await d.locator('[data-friends]').first().tap()
    assert.deepEqual(await roles(scene),street)
    assert.equal(await scene.locator('.peerArms [data-duet]').count(),2)
    assert.equal(await scene.locator('.peerArms').evaluateAll(arms=>arms.every(q=>
      +getComputedStyle(q).zIndex>Number(getComputedStyle(q.previousElementSibling).zIndex||0)||getComputedStyle(q).zIndex==='2')),true)
    if(kind==='play'&&seed===2){
      assert.deepEqual(street,[['gpt','rock'],['shen','scissors']])
      await d.locator('.peerActions [data-recall]').tap()
      await contact(scene)
    }
    if(kind==='review'){
      assert.equal(await scene.locator('.inTrade').count(),2)
      assert.equal(await d.locator('.finishedWorks').count(),0)
    }
    assert.deepEqual((await read()).commands,before.commands)
    await p.close()
  }
  console.log('street, room and conversation agree on actors and gestures, foreground in front of wings and tail')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await editions(browser)
    await plates(browser)
    await handshakes(browser)
    await streets(browser)
    await leaveOrAsk(browser)
    await quiet(browser)
    await fromPier(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
