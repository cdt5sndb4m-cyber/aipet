'use strict'
// Pause only a test browser. Both camera clocks come from a real ticket.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const K=require('./bread_samples.cjs')
const path=require('node:path')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
function exercise(reduced){
  const scene=document.createElement('section')
  scene.style='position:fixed;top:0;left:0;width:500px;height:610px;z-index:9999'
  document.body.append(scene)
  const point=(q,x,y)=>new DOMPoint(x,y).matrixTransform(q.getScreenCTM())
  const nums=s=>s.split(' ').map(Number)
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
  const el=select=>scene.querySelector(select)
  const people=['shen','gpt'].map(id=>BayIdentity.local(BayCatalog.profiles[id]))
  people.push({id:'player',coat:3,look:{...BayFaces.wardrobe,frame:1}},{id:'npc3',...BayFaces.staffLook(3)})
  const info={plates:0,wrist:0,jump:0,mouth:0,start:0,samples:0,still:0}
  const dish=BayWorld.bread.special
  for(const taste of ['crust','crumb'])for(const left of [false,true])for(const step of [0,1,5,6,9,11,13,14]){
    const portions=step<6?3:step<11?2:1
    const person=people[(step+Number(left))%people.length]
    const state={task:'dine',spot:'seat'+Number(left),site:BayWorld.bread.shop,subminute:0,minute:537+step,
      left,windowSeat:true,dish,taste,portions,breadTime:{step,count:15}}
    const m=BayMeals.ticket(dish,portions,taste,state.breadTime)
    scene.innerHTML=BayMotion.draw(person,state,true)
    const svg=el('svg')
    svg.style='width:500px;height:610px'
    const effects=svg.getAnimations({subtree:true})
    if(!el('[data-eating-bread]')||!el('[data-tear="'+step+'"]'))throw Error('ticket')
    const opacity=q=>Number(getComputedStyle(el('.'+q)).opacity)
    const track=()=>['breadIntact','breadLeft','breadWhole','breadHalf','breadGrasp','breadFree'].map(opacity).join('')
    if(reduced){
      if(track()!=='100001'||effects.some(a=>/Bread|loaf|held|desk-bread/.test(a.animationName)))throw Error('motion')
      info.still++
      continue
    }
    for(const a of effects){a.pause();a.effect.updateTiming({delay:0})}
    const seek=ms=>{for(const a of effects)a.currentTime=ms}
    const hand=el('.breadGrasp [data-wrist]'),free=el('.breadFree [data-wrist]')
    const hold=el('[data-utensil]'),chest=el('.figure-chest:has(.bay-bite)')
    const sleeve=el('[data-sleeve-end]'),end=nums(sleeve.dataset.sleeveEnd)
    const support=el('[data-kitchen-joint=left] [data-wrist]'),other=el('[data-cuff-for=left]')
    const tip=nums(el('.bay-bite').dataset.lips),mouth=el('.bay-head:has(.figure-head)')
    const grip=(h,key='wrist')=>point(h,...nums(h.dataset[key]))
    for(const [t,mask] of [[0,'100001'],[1065,'100010'],[1090,'011010'],[2755,'011010'],[2770,'010110'],
      [22000,'010110'],[23394,'010110'],[23404,'010010'],[23900,'010001'],[59990,'010001'],[62000,'010001']]){
      seek(t)
      if(track()!==mask)throw Error(t+' '+mask+' got '+track())
    }
    seek(1040)
    info.start=Math.max(info.start,dist(point(hold,0,0),point(chest,...m.tear.target)))
    seek(2640)
    info.mouth=Math.max(info.mouth,dist(point(hold,0,0),point(mouth,...tip)))
    seek(23100)
    info.mouth=Math.max(info.mouth,dist(point(hold,3.45,0),point(mouth,...tip)))
    // Sample more densely on the upward stroke. Compare cuff ends in
    // chest coordinates so a closer camera does not change tolerance.
    const local=chest.getScreenCTM().inverse()
    const length=(a,b)=>dist(a.matrixTransform(local),b.matrixTransform(local))
    for(const ms of [...Array.from({length:121},(_,i)=>i*50),...Array.from({length:109},(_,i)=>6000+500*i)]){
      seek(ms)
      info.jump=Math.max(info.jump,length(grip(hand),grip(free)),length(grip(hand,'hold'),grip(free,'hold')))
      info.wrist=Math.max(info.wrist,length(grip(hand),point(sleeve,...end)),
        length(grip(support),point(other,...nums(other.dataset.cuffAt))))
      info.samples++
    }
    info.plates++
  }
  scene.remove()
  return info
}
function cameras(files){
  const E=BayWorld,b=E.city.sites[E.bread.shop]
  return files.map(file=>{
    const s=E.load(file).state
    const {cast,used,leftovers,ms,scene}=BayStorefront.interior(s,b,b.rooms[0],false)
    const near=BayBooth.service(b.id,cast,s.now%1440,false,used,null,leftovers,ms)
    const read=raw=>{
      const node=document.createElement('div')
      node.innerHTML=raw
      const q=node.querySelector('[data-eating-bread]')
      if(!q)throw Error('no meal in view at '+s.now)
      return [q.querySelector('[data-tear]').dataset.tear,q.style.getPropertyValue('--beat')]
    }
    const venue=read(scene),table=read(near)
    const st=cast.find(q=>q.state.breadTime)
    const art=read(st.art({...st.state,site:b.id,minute:s.now%1440,indoors:true,subminute:ms%60000}))
    if(String(venue)!==String(table)||String(art)!==String(table))throw Error([s.now,venue,table,art].join(' '))
    return table[0]
  })
}
async function main(){
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  const errors=[]
  const list=[...K.start,K.order()]
  try{
    const p=await b.newPage({viewport:{width:780,height:700}})
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(save=>{window.setInterval=()=>0;localStorage.setItem('aipet.bay.v1',save)},K.save(537,list))
    await p.goto(url)
    const files=[537,542,543,548,551].map(t=>K.save(t,list))
    await p.clock.setFixedTime(new Date(JSON.parse(files[1]).wallTime+3810))
    assert.deepEqual(await p.evaluate(cameras,files),['0','5','6','11','14'])
    const info=await p.evaluate(exercise,false)
    console.log(info)
    assert.equal(info.plates,32)
    assert.equal(info.samples,7360)
    assert.ok(info.wrist<.6)
    assert.ok(info.jump<.003)
    assert.ok(info.start<.15)
    assert.ok(info.mouth<.25)
    await p.emulateMedia({reducedMotion:'reduce'})
    assert.equal((await p.evaluate(exercise,true)).still,32)
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
