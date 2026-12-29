const canvas=$('canvas'),timeline=$('#time'),statusLabel=$('#status')
let t=0,zoom=0,zoomTarget=0,playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,last=0
let manual=false,renderer
let compare=false,resume=false
let speed=1,visit=location.hash==='#hello',dock=location.hash==='#pier'
const period=()=>dock?PIER_PERIOD:visit?VISIT_PERIOD:WALK_PERIOD
const cycle=t=>((t%period())+period())%period()
function draw(time,whole=zoom){
  const elapsed=cycle(time)
  timeline.style.transform='scaleX('+elapsed/period()+')'
  $('#scrub').setAttribute('aria-valuenow',Math.round(elapsed*100/period()))
  return dock?harbor(renderer,elapsed,whole,compare):orbit(renderer,elapsed,whole,compare,visit)
}
function compareArt(active){
  compare=active
  $('#wave').textContent=active?'回到动作':'原画对照'
  $('#wave').setAttribute('aria-pressed',String(active))
}
function label(){
  $('#pause').innerHTML='<svg viewBox="0 0 24 24">'+(playing?'<path d="M9 5v14M15 5v14" stroke-width="3"/>':'<path d="M7 4l12 8-12 8Z" fill="currentColor"/>')+'</svg>'
  $('#pause').setAttribute('aria-label',playing?'暂停动作':'继续动作')
}
function frame(now){
  if(manual)return
  const dt=clamp((now-last)/1000,0,.09);last=now
  if(playing&&!document.hidden)t=cycle(t+dt*speed)
  zoom=mix(zoom,zoomTarget,1-exp(-10*dt))
  if(playing||abs(zoomTarget-zoom)>.00001)draw(t)
  requestAnimationFrame(frame)
}
function playAt(value){compareArt(false);t=value;playing=true;label()}
function toggle(){compareArt(false);playing=!playing;label();if(!playing){draw(t)}}
function seek(e){compareArt(false);
  const bar=$('#scrub').getBoundingClientRect()
  playing=false;t=clamp((e.clientX-bar.x)/bar.width,0,.99999)*period();label();draw(t)
}
function wire(){
  label()
  function camera(to){
    zoomTarget=to
    $('#meet').setAttribute('aria-pressed',to<0)
    $('#meet').textContent=to<0?'看全身':'看眼神'
    $('#zoom').textContent=to>0?'看全身':dock?'看手部':'脚步特写'
    $('#zoom').setAttribute('aria-pressed',to>0)
  }
  function chapter(){
    $('#dock').textContent=dock?'看绕行':'看码头'
    $('#hello').textContent=visit?'看绕行':'看招手'
    $('h1').textContent=dock?'小鲸在码头当班':visit?'小鲸在海边打招呼':'小鲸的海滨漫步'
    canvas.setAttribute('aria-label',dock?'小鲸核单、抬箱，把海产交给陆行':'小鲸'+(visit?'走来，收步微笑挥手，再继续前行':'在海滨步道上绕行一周'))
    camera(0)
  }
  chapter()
  $('#hello').onclick=()=>{dock=false;visit=!visit;chapter();playAt(0)}
  $('#dock').onclick=()=>{visit=false;dock=!dock;chapter();playAt(0)}
  $('#serve').onclick=()=>playAt(!visit&&!dock&&zoomTarget<0?9.95:0)
  $('#meet').onclick=()=>{
    if(zoomTarget<0)camera(0)
    else{camera(-1);playAt(dock?1.48:visit?1.33:9.95)}
  }
  $('#slow').onclick=()=>{speed=speed===1?.4:1;$('#slow').setAttribute('aria-pressed',speed<1);$('#slow').textContent=speed===1?'慢放':'常速'}
  $('#wave').onclick=()=>{
    if(!compare){resume=playing;playing=false;compareArt(true)}
    else{compareArt(false);playing=resume}
    label();draw(t)
  }
  $('#pause').onclick=toggle
  $('#zoom').onclick=()=>camera(zoomTarget>0?0:1)
  $('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('#stage').requestFullscreen()
  if(!document.fullscreenEnabled)$('#full').hidden=true
  $('#scrub').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);seek(e)}
  $('#scrub').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))seek(e)}
  document.addEventListener('keydown',e=>{
    if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();toggle()}
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      compareArt(false);playing=false;label()
      t=cycle(t+(e.key==='ArrowLeft'?-1:1)/30);draw(t)
      e.preventDefault()
    }
  })
}
async function start(){
  renderer=painter(canvas)
  const images={}
  for(const [name,src] of Object.entries(ART)){
    const img=new Image();img.src=src;await img.decode();images[name]=img;if(name==='profile')buildWalk(renderer,img)
    else if(['original','promenade','wharf','freight','rollers'].includes(name))renderer.texture(name,img)
  }
  prepare(renderer,images)
  prepareFaces(images);clothesForAngles(renderer,images);paintWind(renderer);wire()
  window.drawWalkCell=drawWalkCell
  window.drawHelloCell=drawHelloCell
  window.drawPierCell=drawPierCell
  window.seekPier=(sec,z=0)=>{visit=false;dock=true;return poseAt(sec,z)}
  window.seekHello=(sec,z=0)=>{visit=true;dock=false;return poseAt(sec,z)}
  window.seekShen=(sec,z=0)=>{visit=false;dock=false;return poseAt(sec,z)}
  function poseAt(sec,z){manual=true;playing=false;compareArt(false);t=sec;zoom=zoomTarget=z;label();return draw(sec,z)}
  draw(t);statusLabel.hidden=true;requestAnimationFrame(frame)
}
start().catch(e=>{statusLabel.textContent=String(e.message);console.error(e.stack)})

// Deterministic, background-free draw call for the town map atlas exporter.
function drawWalkCell(fraction,i=90,face={},overlay=false){
  manual=true
  renderer.begin(1)
  const target=overlay?{
    texture:renderer.texture,
    grid(name,...args){if(name==='face')renderer.grid(name,...args)}
  }:renderer
  directionCell(target,fraction,i,(x,y)=>[768+x*.574,933+(y-groundY)*.574],{face,key:i})
  return canvas
}
function drawHelloCell(time,otherFoot=false){
  manual=true
  renderer.begin(1)
  const cue=greetingAt(time,otherFoot)
  directionCell(renderer,cue.fraction,0,(x,y)=>[768+x*.574,933+(y-groundY)*.574],cue)
  return canvas
}
function drawPierCell(time,handling=false,change=false,partial=false){
  manual=true
  renderer.begin(1)
  const cue=change?ledgerChange(time):dutyAt(time,handling)
  const target=partial?{
    texture:renderer.texture,quad:renderer.quad,
    grid(name,...args){
      if(name!=='fluke'&&!name.startsWith('shin'))renderer.grid(name==='top'?'workTop':name,...args)
    }
  }:renderer
  directionCell(target,cue.fraction,0,(x,y)=>[768+x*.574,933+(y-groundY)*.574],cue)
  return canvas
}
