// A close view of the same pose, resolved from the actual studio rig.
// The atlas remains the source of the clock, direction and expression.
// A missing sheet or an unsupported WebGL context leaves that atlas visible.
const sheets=new Map()
let current
function accept(key,art){
  const entry=sheets.get(key)
  if(!entry)return
  entry.accepted=true
  const images={}
  for(const [name,src] of Object.entries(art)){
    const img=new Image()
    img.src=src
    images[name]=img
  }
  Promise.all(Object.values(images).map(img=>img.decode())).then(()=>entry.resolve(images),entry.reject)
}
function readSheet(key){
  if(sheets.has(key)){
    const entry=sheets.get(key)
    sheets.delete(key)
    sheets.set(key,entry)
    return entry.promise
  }
  const entry={}
  entry.promise=new Promise((resolve,reject)=>{
    entry.resolve=resolve
    entry.reject=reject
  })
  sheets.set(key,entry)
  const tag=document.createElement('script')
  tag.onerror=()=>{tag.remove();entry.reject(Error('Walk sheet '+key))}
  tag.onload=()=>{
    tag.remove()
    if(!entry.accepted)entry.reject(Error('Missing walk image '+key))
  }
  tag.src='shen-view-'+key+'.js'
  document.head.append(tag)
  return entry.promise
}
async function sources(key){
  const need=new Set()
  if(!rearSleeves[key])need.add('profile')
  if(key!==90)need.add(calves[calfAt[key]].source)
  if(key===0){need.add('forward');need.add('salute')}
  if(bodices[key])need.add(bodices[key].source)
  if(key<=15)need.add('turnright')
  if(key===30||key===75)need.add('midturn')
  if(key>=135)need.add('back')
  const images=await Promise.all([...need].map(readSheet))
  while(sheets.size>5)sheets.delete(sheets.keys().next().value)
  return Object.assign({},...images)
}
// Collect the source rectangles directly from the artist's rig. They do
// not move as the mesh bends. Include both palms and the full sleeve.
function regions(r,key){
  const boxes={}
  const scan={grid(name,[l,t,u,b]){
    const old=boxes[name]
    boxes[name]=old?[min(old[0],l),min(old[1],t),max(old[2],u),max(old[3],b)]:[l,t,u,b]
  }}
  const identity=(x,y)=>[x,y]
  directionCell(scan,0,key,identity)
  if(!key)for(const palm of [1,2]){
    const cue=greetingAt(1.5)
    cue.gait.face=null
    cue.gait.wave.palm=palm
    directionCell(scan,cue.fraction,0,identity,cue)
  }
  return {texture(name,source){
    const box=boxes[name]
    if(!box)return
    // Four texels of apron for the mipmaps at either end of a seam.
    const x=max(0,Math.floor(box[0])-4),y=max(0,Math.floor(box[1])-4)
    const right=min(source.width,Math.ceil(box[2])+4)
    const bottom=min(source.height,Math.ceil(box[3])+4)
    r.texture(name,source,0,false,[x,y,right-x,bottom-y])
  }}
}
function upload(s,key,images){
  s.r.clearTextures()
  const r=regions(s.r,key)
  s.hand=null
  if(images.profile)buildWalk(r,images.profile,key!==90)
  if(key===0){
    prepareFront(r,images,false)
    const palm=images.salute
    s.hand=()=>r.texture('salute',palm)
  }
  if(key<=15||key>=135)prepareFin(r,images)
  if(key!==90)clothesForAngles(r,images,key)
  prepareFaces(images)
}
const moods=[{},{x:1},{x:-1,y:-.18},{x:-.32,y:.92},{close:.54},{close:1},
  {smile:.45,x:-.6},{smile:.96},{close:1,smile:.92}]
function capture(s){
  const key=Math.round(abs(Number(s.actor.dataset.facing))*45)
  if(s.actor.hasAttribute('data-waving')){
    const image=s.actor.querySelector('[data-greet] image')
    const cell=Math.round((5-image.x.baseVal.value)/80)*12+Math.round((2.5-image.y.baseVal.value)/120)
    const frame=cell<72?cell:cell<84?cell-72:cell-24
    return {key:0,frame,wave:true,other:cell>=72}
  }
  const offset=(el,prop)=>{
    const transform=getComputedStyle(el).transform
    return transform==='none'?0:new DOMMatrixReadOnly(transform)[prop]
  }
  const frame=Math.round(-offset(s.half,'e')/80)*12+Math.round(-offset(s.strip,'f')/120)
  const gaze=getComputedStyle(s.gaze)
  const mood=Number(gaze.getPropertyValue('--intent')||gaze.getPropertyValue('--mood'))
  return {key,frame,mood,left:Number(s.actor.dataset.facing)<0}
}
function paint(s,pose){
  const {key,frame,mood,left}=pose
  const cue=pose.wave?greetingAt(frame/20,pose.other):{face:moods[mood]||{},key}
  if(pose.wave&&s.hand){
    s.hand()
    s.hand=null
    s.prior=null
  }
  if(!s.prior)s.box=s.visible()
  const box=s.box
  // The atlas is cut from a 768 by 960 viewport inside the original
  // projection. Project directly into the live SVG viewBox at screen scale.
  const project=(x,y)=>{
    const u=50+x*(left?-.574:.574)/7.68
    const v=(901+(y-groundY)*.574)/7.68
    return [1536*(u-box.x)/box.width,1024*(v-box.y)/box.height]
  }
  for(const k of ['x','y','width','height'])s.overlay.setAttribute(k,box[k])
  s.r.begin(1)
  directionCell(s.r,pose.wave?cue.fraction:frame/24,key,project,cue)
  // Read the error flag on a texture change, never synchronize the GPU
  // on every step of an already uploaded gait.
  if(s.r.gl.isContextLost()||(!s.prior&&s.r.gl.getError()!==s.r.gl.NO_ERROR))throw Error('Walk drawing unavailable')
}
function stop(svg){
  const s=current
  if(!s||s.svg!==svg)return
  current=null
  cancelAnimationFrame(s.next)
  s.resize?.disconnect()
  s.overlay.remove()
  s.actor.style.removeProperty('opacity')
  s.r.clearTextures()
  if(!s.r.gl.isContextLost())s.r.gl.getExtension('WEBGL_lose_context')?.loseContext()
  sheets.clear()
  faceCanvas=null
  for(const face of Object.values(faces))delete face.image
}
function show(svg){
  if(current?.svg===svg&&current.actor.isConnected){current.prior=null;return}
  if(current)stop(current.svg)
  const actor=svg.querySelector('[data-stride="shen"]')
  if(!actor)return
  const overlay=document.createElementNS('http://www.w3.org/2000/svg','foreignObject')
  overlay.setAttribute('pointer-events','none')
  const canvas=document.createElement('canvas')
  // Both mirrors let an SVG overflow into the frame around it. Include
  // those margins and the letterbox in the projection, or the top of the
  // headdress and the bottom of the tunic end at an invisible square.
  const frame=svg.closest('figure')||svg.parentElement
  function visible(){
    const b=frame.getBoundingClientRect(),inv=svg.getScreenCTM().inverse()
    const a=new DOMPoint(b.left-2,b.top-2).matrixTransform(inv)
    const d=new DOMPoint(b.right+2,b.bottom+2).matrixTransform(inv)
    const density=clamp(devicePixelRatio,360/min(b.width,b.height),960/max(b.width,b.height))
    const w=Math.round((b.width+4)*density),h=Math.round((b.height+4)*density)
    if(w!==canvas.width)canvas.width=w
    if(h!==canvas.height)canvas.height=h
    return {x:a.x,y:a.y,width:d.x-a.x,height:d.y-a.y}
  }
  canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none'
  overlay.append(canvas)
  let r
  try{r=painter(canvas)}catch{return}
  const s={svg,actor,overlay,r,visible,strip:actor.querySelector('.shen-strip'),
    half:actor.querySelector('.shen-half'),gaze:actor.querySelector('.shen-gaze')}
  current=s
  if(typeof ResizeObserver==='function'){
    s.resize=new ResizeObserver(()=>{if(current===s)s.prior=null})
    s.resize.observe(svg)
    s.resize.observe(frame)
  }
  canvas.addEventListener('webglcontextlost',()=>{if(current===s)stop(svg)},{once:true})
  const fail=error=>{
    if(current!==s)return
    stop(svg)
    console.warn('BayWalkDetail:',error?.message||'Atlas fallback')
  }
  const fallback=()=>{
    s.actor.style.removeProperty('opacity')
    s.overlay.remove()
    s.prior=null
  }
  function update(now){
    if(current!==s)return
    if(!svg.isConnected||!actor.isConnected||!svg.dataset.detail)return stop(svg)
    s.next=requestAnimationFrame(update)
    try{
      const pose=capture(s)
      const {key}=pose
      if(s.key!==key){
        // Brief 15 degree cels on the way to a new heading keep using the
        // atlas. Only decode the large painting when the view settles.
        if(s.want!==key){s.want=key;s.since=now;fallback()}
        if(s.pending||now-s.since<80)return
        s.pending=true
        sources(key).then(images=>{
          s.pending=false
          if(current===s&&s.want===key){upload(s,key,images);s.key=key}
        }).catch(fail)
        return
      }
      s.want=key
      const id=[key,pose.frame,pose.mood,pose.left,pose.wave,pose.other].join('/')
      if(s.prior===id)return
      paint(s,pose)
      s.prior=id
      if(!overlay.isConnected)actor.after(overlay)
      actor.style.opacity='0'
    }catch(error){fail(error)}
  }
  s.next=requestAnimationFrame(update)
}
globalThis.BayWalkDetail={show,stop,accept}
