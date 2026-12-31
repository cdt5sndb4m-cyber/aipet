'use strict'
// Inspect screen-space joints at the real workstations. Seeking here is
// confined to the animation clock of detached test portraits.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const K=require('./film_samples.cjs'),B=require('./bread_samples.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
function exercise(list){
  const info={samples:0,pen:0,corners:0,cuff:0,grip:0,food:0,holds:0,slide:0,checks:0,cases:[],end:[],loops:[]}
  const world=document.createElement('div')
  world.className='firstWord'
  world.style='position:fixed;top:0;left:0;width:500px;height:610px;z-index:50000'
  document.body.append(world)
  const point=(el,x,y)=>new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
  const nums=s=>s.split(' ').map(Number)
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const poses=[]
  for(const [id,f,expect] of list){
    const s=BayWorld.load(f).state,a=s.actors[id]
    const actor=BayFitting.person(s,id)
    const where=BayWorld.presence.locate(s,id)
    const st={id,...where,indoors:true,minute:s.now%1440,subminute:0}
    const grade=st.bake?.step||st.desk
    if(grade!==expect)throw Error([s.now,id,grade,expect].join(','))
    poses.push([actor,st,grade])
  }
  // Include the second order, a note about sold-out food, and a day
  // without the special loaf. The fixture is a rendering input only.
  for(const [p,s,task] of poses.slice()){
    if(task==='cup')for(const desk of ['ticket','empty'])poses.push([p,{...s,desk,seat:3},desk])
    if(task==='braid'&&s.spot==='pastry')poses.push([p,{...s,desk:'crescent'},'crescent'])
  }
  for(const [p,s,kind] of poses.slice())poses.push([p,{...s,counter:true},kind])
  for(const [person,state,kind] of poses){
    const role=(state.counter?'close/':'')+state.spot+'/'+kind
    info.cases.push(role)
    const draw=st=>{
      world.innerHTML=st.counter?BayMotion.draw(person,st,true):BayMotion.greeting(person,st,'你好。面包今天刚出炉。',320)
      const a=world.querySelector('svg')
      a.style='width:500px;height:610px'
      const anim=a.getAnimations({subtree:true})
      for(const q of anim)q.pause()
      return t=>{for(const q of anim)q.currentTime=t}
    }
    const seek=draw(state)
    const el=q=>world.querySelector(q)
    const joint=k=>el('[data-kitchen-joint="'+k+'"]')
    const pose=el('[data-motion]')
    if(!state.counter&&pose.dataset.firstWords!=='busy')throw Error(role+' interrupted')
    if(!el('[data-baking],[data-cafe-work]'))throw Error('no work')
    if(!el('[data-wearing]'))throw Error(role+' missing work clothes')
    const pairs=['left','right'].map(side=>{
      const sleeve=el('[data-cuff-for="'+side+'"]')
      const hands=[...joint(side).querySelectorAll('[data-wrist]')].map(hand=>
        ({hand,wrist:nums(hand.dataset.wrist),grip:nums(hand.dataset.hold)}))
      return {end:nums(sleeve.dataset.cuffAt),sleeve,hands,joint:joint(side),side}
    })
    const d=parseFloat(joint('left').style.getPropertyValue('--k-total'))*1000
    const board=joint('board')
    const loops=joint('left').style.getPropertyValue('--k-loops')
    if(kind==='plate'||kind==='oven')info.loops.push([role,loops])
    const ref=el('.behindWorktop').getScreenCTM().inverse()
    const marks=node=>point(node,0,0).matrixTransform(ref)
    let set
    const times=Array.from({length:121},(_,i)=>d*i/120)
    if(board)times.push(...Array.from({length:360},(_,i)=>(i+1)*1000/3),8500,14900,59999,60001,119999)
    for(const ms of times.sort((a,b)=>a-b)){
      seek(ms)
      for(const item of pairs){
        const {end,sleeve,hands,joint:anchor,side}=item
        const open=hands.filter(h=>{
          const m=h.hand.getScreenCTM()
          return Math.abs(m.a*m.d-m.b*m.c)>.00001
        })
        if(open.length!==1)throw Error(role+' palm count at '+ms+' = '+open.length)
        const {hand,wrist,grip}=open[0]
        const local=anchor.getScreenCTM().inverse()
        const cuff=dist(point(sleeve,...end).matrixTransform(local),point(hand,...wrist).matrixTransform(local))
        if(cuff>info.cuff){info.cuff=cuff;info.worst=[role,side,ms]}
        info.grip=Math.max(info.grip,dist(point(hand,...grip).matrixTransform(local),new DOMPoint(0,0)))
        if(board&&ms<=8500){
          const grip=point(board,side==='left'?14:86,92).matrixTransform(local)
          info.slide=Math.max(info.slide,dist(grip,new DOMPoint(0,0)))
        }
        if(board){
          const hold=(key,x,y)=>{
            const pos=point(joint(key),x,y).matrixTransform(local)
            info.food=Math.max(info.food,dist(pos,new DOMPoint(0,0)))
            info.holds++
          }
          if(side==='right'&&ms>=14000&&ms<=42000)hold('blade',0,0)
          if(ms>=46000&&ms<=58000||ms>=89000&&ms<=102000)hold('crown',side==='left'?-19:19,-3)
          if(side==='left'&&ms>=62000&&ms<=73500)hold('lettuce',13,-1)
          if(side==='right'&&ms>=74000&&ms<=86000)hold('vegetable',-13,-1)
        }
        info.samples++
      }
      if(board&&ms>=7000){
        set??=marks(board)
        if(dist(set,marks(board))>.002)throw Error('board rose again at '+ms)
        info.checks++
      }
    }
    if(board){
      draw({...state,bake:{...state.bake,minute:1},subminute:320})(0)
      if(dist(set,marks(joint('board')))>.002)throw Error('replayed a second serving')
      info.end.push(kind)
    }
    if(kind==='crumbNote'){
      if(state.minuteOnCard===3){
        const star=el('.drawStar')
        const total=star.getTotalLength()
        for(let j=0;j<=5;j++){
          seek(8000+j*5000)
          const tip=point(joint('right'),-8,8).matrixTransform(star.getScreenCTM().inverse())
          const corner=star.getPointAtLength(total*j/5)
          info.pen=Math.max(info.pen,dist(tip,corner))
          if(Math.abs(parseFloat(getComputedStyle(star).strokeDashoffset)-(1-j/5))>.002)
            throw Error('pencil and star are out of phase')
          info.corners++
        }
      }else{
        const stripe=el('.drawStripe')
        for(const ms of [0,15000,30000,45000,60000]){
          seek(ms)
          const pencil=point(joint('right'),-8,8).matrixTransform(el('[data-sketch]').getScreenCTM().inverse())
          const u=ms/60000
          if(Math.abs(new DOMMatrix(getComputedStyle(stripe).transform).a-u)>.003)throw Error('wrong ink coverage')
          const boundary=state.minuteOnCard===1?67-36*u:31+36*u
          if(Math.abs(pencil.x-boundary)>.02)throw Error('pencil missed stripe '+ms+' '+JSON.stringify(pencil))
        }
      }
    }
    if(kind==='cup'){
      const sample=(st,t)=>{
        draw(st)(t)
        return marks(el('[data-cup-handle]'))
      }
      if(dist(sample({...state,subminute:59990},10),sample({...state,minute:state.minute+1},0))>.01)
        throw Error('cup jumps on minute refresh')
    }
  }
  world.remove()
  return info
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const p=await browser.newPage({viewport:{width:880,height:716}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const file=t=>K.save(t,[K.begin[0]],1)
    await p.clock.setFixedTime(new Date(JSON.parse(file(495)).wallTime))
    await p.goto(url)
    const list=[['tangli',file(495),'mix'],['tangli',file(501),'braid'],['tangli',file(504),'braid'],
      ['tangli',file(505),'proof'],['tangli',file(523),'oven'],['tangli',file(533),'plate'],
      ['kimi',file(801),'braid'],['gemini',file(804),'cup'],['tangli',B.save(535),'tasting'],
      ...[795,796,797,798].map(t=>['kimi',B.save(t),'crumbNote']),['kimi',B.save(2238,B.later),'crumbNote']]
    const result=await p.evaluate(exercise,list)
    console.log(JSON.stringify(result))
    assert.ok(result.samples>8000)
    assert.ok(result.pen<.02)
    assert.equal(result.corners,24)
    assert.ok(result.cuff<.6)
    assert.ok(result.grip<.003)
    assert.ok(result.holds>820)
    assert.ok(result.food<.02)
    assert.ok(result.slide<.01)
    assert.ok(result.checks>30)
    assert.deepEqual(result.end,['plate','plate'])
    assert.deepEqual(result.loops,[['bench/oven','1'],['bench/plate','1'],['close/bench/oven','1'],['close/bench/plate','1']])
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
