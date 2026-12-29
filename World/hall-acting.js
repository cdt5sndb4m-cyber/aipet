// 来客用与朋友看画相同的肩点和手腕解算。胸前 50,64 是上半身的中线。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const posture=node?require('./posture'):root.BayPosture
  const face=node?require('./attention'):root.BayAttention
  const {move,clip}=node?require('./puppet'):root.BayPuppet
  const {rig}=node?require('./cookware'):root.BayCookware
  const {gripArt,aligned}=node?require('./hands'):root.BayHands
  const {pencil}=node?require('./bakery'):root.BayBakery
  const pair=(a,b,paper='')=>a.arm+b.arm+paper+a.grip+b.grip
  const look=[
    [0,0,0,0],[3.38,0,0,0],[3.84,-.56,-.16,-.31],[4.42,-1.72,.08,.16],[5.57,-2.4,.31,.43],
    [6.7,-1.83,.16,-.06],[7.8,-1.52,-.05,.13],[8.64,-1.34,-.19,-.17],
    [9.91,-.42,.05,.38],[10.7,-.94,.12,.21],[11.2,-.23,-.12,-.23],[12.4,0,0,0]]
  function signing(seconds){
    return [[0,0,0,0],[.8,-1,.12,.32],[2.48,-.48,.38,.66],[6.13,-.76,.26,.41],
      [11.3,.48,.29,.62],[17.8,-.77,.35,.52],[21.3,-.49,.08,.21],[25,-.12,.33,.56],
      [30.1,.45,.39,.63],[33.8,.51,-.02,-.25],[38.4,-.88,.3,.41],[42.9,-.5,.11,.23],
      [46.3,.73,.27,.58],[48.3,.1,.08,.2],[49.7,-.45,.29,.41],[50.4,-.69,.16,.25],
      [51.5,-.99,.38,.64],[52.6,-.64,.27,.58],[53.8,-.88,.35,.46],[54.7,-.42,.2,.16],
      [55.7,.42,.16,.35],[57.7,.78,.25,.4],[59,.27,-.06,-.14],[60,0,0,0]]
      .map(([t,...pose])=>[beat(t,seconds),...pose])
  }
  let signatures=0
  // The gaze lands just ahead of the nib on each part of the card.
  // The blink strip can close on top of any of these eye positions.
  function signEyes(q){
    const name='hall-pen-'+(++signatures)
    const gaze=[[0,1],[.47,4],[1.18,3],[1.8,4],[8,3],[10.3,4],[17.9,3],[20.2,4],[22.6,3],
      [27.3,5],[33.3,3],[34.08,4],[38.2,3],[44.9,5],[48,3],[49.5,4],
      [52.3,3],[52.83,4],[54.74,3],[55.45,5],[58.53,3],[59.2,0],[60,0]]
    const frames=gaze.map(([t,x])=>(beat(t,q.seconds)*100/q.seconds).toFixed(4)+'%{--look:'+x+'}').join('')
    q.acting.style+=';--pen-eyes:'+name+';--pen-time:'+q.seconds+'s'
    q.acting.sheet+='<style>@keyframes '+name+'{'+frames+'}</style>'
  }
  function prepare(id,h,voice,acting){
    if(!['sign','see','visit','sail','bye'].includes(h?.mode)||!Number.isFinite(h.age)||h.age<0)return
    const writing=h.mode==='sign',sail=h.mode==='sail',seeing=h.mode==='see'||sail,bye=h.mode==='bye'
    const seconds=writing?Math.min(120,Math.max(56.62,h.seconds||120)):12.4
    const span=writing||bye?0:3380,age=Math.max(0,Math.round(h.age+span-(h.delay||0)))
    const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const kind=writing?'inscribe':seeing?'identify':'hello'
    const q={kind,age,sail,door:true,close:true,side:0,reduced,seconds,speakAt:writing?.35:bye?.22:3.97,first:true}
    if(writing){
      q.keys=signing(seconds)
      q.author=id
      q.date=h.date
      q.icon=symbol(h.topic,h.sky)
    }
    if(seeing)q.keys=sail?[
      [0,0,0,0],[3.38,0,0,0],[3.83,-.63,.15,.42],[4.46,-1.96,.59,.81],
      [5.52,-2.28,.82,1.01],[6.39,-1.92,.38,.26],[7.84,-1.58,.22,-.07],
      [8.53,-1.29,.12,.32],[9.23,-.72,-.05,-.18],[10.17,-.24,.12,.15],[12.4,0,0,0]]:look
    if(!reduced){
      const text=writing?'借支笔，我在这儿留句话。':h.look
      const start=q.speakAt*1000
      q.voice=voice(id,[{id,start,end:start+Math.min(8390,450+text.length*215),text}],age,0)
      q.acting=acting.prepare(q)
      if(writing&&q.acting)signEyes(q)
    }
    return q
  }
  function show(art,q,sequence){
    const d=q.seconds
    function guide(pose,x,y){
      if(pose==='hang')return [34+(x-38)*.31,56+(y-65)*.19]
      // Tuck the elbow when the finger rises. The cuff approaches the
      // frame in the same direction as the finger, never from above it.
      const tuck=Math.min(1,Math.max(0,(y-54)/11))
      return [33+(x-27)*.16+tuck,53.8+(y-44)*.19]
    }
    const {hand}=rig(art,d,false,guide,q.acting)
    const atRest=[[0,71,105,-66],[3.4,71,105,-65],[4.65,65,104,-72],[5.9,62,101,-56],
      [7.4,65,101,-61],[8.8,62,95,-32],[9.7,56,86,4],[10.55,53,73,41],[11.35,56,76,26],[d,57,77,29]]
    const support=hand(false,atRest,'','hang')
    const aim=q.sail?[2.6,101.9,-12]:[3.1,65,47]
    const ready=q.sail?[[0,30,106,-83],[3.43,30,106,-83]]:[[0,26.5,104,-83],[3.43,26.5,104,-83]]
    const track=q.reduced?[[0,...aim],[d,...aim]]:q.sail?[
      ...ready,[3.88,25,101,-68],[4.24,19,95,-42],
      [4.62,12.1,98,-29],[5.32,...aim],[5.81,2.9,101.4,-12],[6.2,5,99,-16],
      [7.36,8.7,101,-37],[8,11.4,97,-24],[8.78,17,97,-49],[9.25,23,101,-63],
      [10.41,28,106,-83],[d,28,106,-80]]:[
      ...ready,[4.02,25,102,-68],[4.31,16,92,-31],
      [4.71,7.5,80,11],[5.34,2.6,63.5,49],[5.91,2.6,64,48],
      [6.74,5.1,67,41],[7.21,4.3,67,43],[8,6.3,64,46],[8.84,8,76,20],
      [9.64,16,93,-37],[10.41,27,104,-73],[11.48,29,105.1,-82],[d,28,106,-80]]
    const resting=()=>aligned(art,true,gripArt(art,true,'indicate'),'aimDown')
    const point=hand(true,track,'','indicate',q.reduced?null:
      palm=>sequence(d,[[0,resting()],[q.sail?4.1:4.54,palm],[q.sail?8.73:9.13,resting()]]))
    return pair(support,point)
  }
  // Every line and the pencil have the same endpoints, instants and easing.
  // Leave room for the initials just before the second minute rolls over.
  const cloud=[[30.5,72],[30,70.9],[31,69.9],[32,69.7],[33.2,68.1],[35.2,68],[36.9,69.6],[38.5,69.8],[39,71.2],[38,72],[30.5,72]]
  const signs={
    coat:[[[33,68],[30,69.5],[29,72],[31,72.7],[32,71.7],[32,75.8],[38,75.8],[38,71.7],[39,72.7],[41,71.8],[40,69.5],[37,68],[35,70.2],[33,68]]],
    rain:[cloud,[[32,73.4],[31,75]],[[35,73.4],[34,75]],[[38,73.4],[37,75]]],
    cloud:[cloud,[[32,74],[39,74]]],
    sun:[Array.from({length:11},(_,i)=>[35+2.65*Math.cos(i*Math.PI/5),71.3+2.56*Math.sin(i*Math.PI/5)]),
      [[35,66.4],[35,67.5]],[[38.5,71.3],[40,71.3]],[[35,75],[35,76.4]],[[31.3,71.3],[29.7,71.3]]]
  }
  // The date comes from the shutter, not the visit. These small numerals
  // are single strokes so the visible ink never runs ahead of the tip.
  const digits=[
    [[2,.2],[.6,.6],[.1,2.7],[.7,5],[2,5.2],[3,3.1],[2.8,.7],[2,.2]],
    [[0,1.4],[1.9,0],[1.5,5]],
    [[0,1.1],[1,0],[2.7,.3],[2.8,1.9],[.1,5],[3,4.9]],
    [[0,.1],[3,0],[1,2.3],[2.6,2.7],[2.8,4.4],[1.4,5.1],[0,4.6]],
    [[2.5,5.3],[2.7,0],[0,3.4],[3.5,3.3]],
    [[3.2,.1],[.8,0],[.3,2.3],[2.5,2.2],[3.1,3.6],[2.3,5],[.1,4.7]],
    [[2.8,.1],[1.2,.8],[.2,3],[.6,4.6],[2.4,5],[3,3.4],[2.3,2.4],[.1,2.9]],
    [[0,.4],[3.2,0],[1.7,2.7],[1,5]],
    [[2,2.7],[.5,1.7],[.7,.3],[2.6,.2],[2.9,1.3],[.4,3.2],[.2,4.5],[1.5,5.2],[3,4],[2.1,2.7],[1.5,2.4]],
    [[.5,5.2],[2.2,3.9],[3,.5],[1.7,.1],[.2,1],[.5,2.8],[2.5,2.6]]
  ]
  // An individual initial in an 8 × 8 square. Kept in pen strokes so the
  // reverse of the photo, the writing hand and reduced motion agree.
  const monograms={
    shen:[[[3.9,6.4],[3.4,4.4],[1.3,3.8],[.3,1],[2.7,1.5],[4,3],[5.7,1.6],[7.6,.7],[7.1,3.1],[5.7,4.1],[4.6,4.3],[4,6.4]],[[1,7],[2.4,6.4],[4,7],[5.9,6.6],[7,7]]],
    gpt:[[[6.6,2],[5,.5],[2.6,.5],[.8,2],[.5,5],[2,7],[4.7,7.4],[6.8,5.6],[6.8,4],[4,4.2]],[[5.7,7],[7,7]]],
    kimi:[[[5.3,.4],[2.4,1],[.7,3],[1,5.6],[3.2,7.1],[5.6,6.9],[7.2,4.8],[4.9,5.1],[3.2,3.5],[3.7,1.8],[5.3,.4]],[[6.1,1],[6.1,3]],[[5.2,2],[7.2,2]]],
    tangli:[[[.3,4],[1,2],[3.4,1.1],[6.2,1.5],[7.6,3.7],[7.1,6],[5,7],[2.1,6.8],[.4,5.7],[.3,4]],[[2.5,1.6],[1.9,4]],[[4.5,1.3],[4.2,3.6]],[[6.3,1.8],[6,3.9]]],
    doubao:[[[.4,1.9],[3,1.8],[3.1,.7],[5,.7],[5.1,1.9],[7.5,2],[7.5,6.4],[.3,6.5],[.4,1.9]],[[4,2.6],[2.7,3.2],[2.5,4.6],[3.9,5.7],[5.3,4.7],[5.4,3.3],[4,2.6]]],
    qwen:[[[1,1.8],[6,.5]],[[.4,3.5],[7.6,3.2]],[[3.9,1.2],[3.9,7.7]]],
    gemini:[[[3,.7],[3.9,3.1],[6,4],[3.9,4.9],[3.2,7.3],[2.4,5],[.3,4.1],[2.1,3.2],[3,.7]],[[6,.3],[6,2.8]],[[5,1.6],[7.5,1.6]]],
    claude:[[[.4,1.3],[2.6,1.4],[4,2.6],[5.5,1.5],[7.5,1.3],[7.4,6.3],[5.4,6.4],[4,7.2],[2.5,6.4],[.4,6.4],[.4,1.3]],[[4,2.6],[4,7]]],
    glm:[[[1,1],[7.1,1],[7,7],[1,7],[1,1]],[[1,4],[7,4]],[[4,1],[4,7]]],
    grok:[[[4.2,.5],[1,4.4],[3.9,3.9],[3.4,7.5],[7.2,3],[4,3.5],[4.2,.5]]],
    chengxi:[[[.4,3.1],[2.8,1.6],[5.4,3.1],[7.4,1.8]],[[.4,5.2],[2.9,3.6],[5.2,5.2],[7.4,3.7]],[[.6,7.1],[2.9,5.8],[5.5,7.1],[7.5,5.9]]],
    wandeng:[[[2,7.3],[2.8,2.1],[5.2,2.1],[6,7.3],[2,7.3]],[[1.6,2],[4,.3],[6.2,2]],[[1.5,4],[6.6,4]],[[4,2.6],[4,3.7]]],
    yuanbao:[[[.4,1.5],[7.6,1.5],[7.6,6.7],[.4,6.7],[.4,1.5],[3.9,4.4],[7.6,1.5]]],
    wenxin:[[[.5,7.6],[6.3,1.2]],[[2,5.5],[2.4,3.3],[4.9,1],[7.4,.3],[6.7,3.1],[4.8,5.2],[2,5.5]]]
  }
  const initial=id=>Object.hasOwn(monograms,id)?monograms[id]:[[[.5,4],[3.5,7],[7.5,.4]]]
  // A visit starts partway through the minute. Give most of the spare
  // time to the small personal drawing, never to an idle pen.
  function beat(t,total){
    const ratio=t<48?.61*t/48:t<55?.61+.31*(t-48)/7:.92+.08*(t-55)/5
    return t+(total-60)*ratio
  }
  function trace(icon,d,date='',id){
    const tracks=[[0,62,82],[.96,54,77]],marks=[]
    function line(start,end,path,tone='#384e5d'){
      for(let i=0;i<path.length;i++){
        const t=start+(end-start)*i/(path.length-1)
        const [x,y]=path[i]
        if(i){
          const [from,a,b]=tracks.at(-1)
          marks.push({a,b,x,y,from,t,tone})
        }
        tracks.push([t,x,y])
      }
    }
    const glyph=signs[icon],red='#af5739'
    for(const [i,points] of glyph.entries()){
      const at=i===0?2.2:14+1.4*(i-1)
      line(at,i?at+.82:13.4,points,red)
    }
    const day=date.replace(/\D/g,'').slice(0,4)
    if(day.length===4){
      for(let i=0;i<4;i++){
        const start=19.7+i*3.2+(i>1?1.3:0)
        line(start,start+2.7,digits[day[i]].map(([x,y])=>[44+i*4.3+(i>1?2.4:0)+x,68.7+y]))
        if(i===1)line(26.16,26.6,[[52.5,73.5],[52.5,74.1]])
      }
    }
    // Between the lines, a boat like the model on the hall table.
    line(34,40,[[39,81],[43.5,76],[43.3,82],[38.9,81.3],[48,80.9],[46.7,77.9],[44.5,76.1],[44.8,80]])
    line(40.7,43.3,[[38,82.1],[49,82],[47.2,84.1],[40.6,84.1],[38,82.1]])
    line(44,47.8,[[49,83.3],[51,82.6],[53,83.3],[55,82.6],[57,83.4],[59,82.7]])
    line(48.1,49.1,[[54,77],[55.6,76.4],[57,77.8],[58.4,76.2],[60.1,76]])
    tracks.push([49.7,43,78])
    const glyphs=initial(id)
    const span=4.55/glyphs.reduce((n,p)=>n+p.length,0)
    let cursor=50.17
    for(const path of glyphs){
      const end=cursor+path.length*span
      line(cursor,end-span*.57,path.map(([x,y])=>[28.5+x,76.6+y]),'#166b72')
      cursor=end
    }
    tracks.push([55.22,46,79],[55.56,57,77.8])
    line(56,58.32,[[64.1,80.2],[63.2,79.3],[62,79.8],[62,81.2],[64.1,83.6],[66.4,81.1],[66,79.3],[65,79.4],[64.1,80.2]],red)
    tracks.push([59.18,71,83],[60,71,84])
    for(const p of tracks)p[0]=beat(p[0],d)
    for(const m of marks){m.from=beat(m.from,d);m.t=beat(m.t,d)}
    return {tracks,marks}
  }
  function project(x,y){
    const angle=-6*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
    return [48+(x-48)*c-(y-76)*.82*s,88+(x-48)*s+(y-76)*.82*c]
  }
  const symbol=(topic,sky)=>topic==='outfit'?'coat':sky==='雨'?'rain':sky==='多云'?'cloud':'sun'
  function card(marks,active){
    return '<rect x="26" y="64" width="46" height="24.8" rx=".8" fill="#55342169"/>'+
      '<rect x="25" y="63" width="46" height="24.8" rx=".8" stroke="#ab8357" stroke-width=".42" fill="#fffae8"/>'+
      '<path d="M27 64.7H69V86.3H27Z" stroke="#d9bb90" stroke-width=".36" fill="none"/>'+
      marks.map(({a,b,x,y,from,t,tone})=>'<path '+(active?'class="hallMark" style="--from:'+from+'s;--span:'+(t-from)+'s" ':'')+' d="M'+a+' '+b+'L'+x+' '+y+
        '" stroke="'+tone+'" stroke-linecap="round" stroke-width=".64" pathLength="1"/>').join('')
  }
  function souvenir(pic){
    const icon=symbol(pic.back.topic,pic.sky)
    const {marks}=trace(icon,120,pic.date,pic.back.by)
    return '<svg class="hallKeepsake" data-stamp="'+icon+'" viewBox="24 62 49 28" aria-hidden="true">'+card(marks,false)+'</svg>'
  }
  // Front edge of the actual album print, then its reverse in chest
  // space. Both meet the same two fingers when the sheet is edge-on.
  const grip=project(27,80)
  // Seconds, grip X/Y, angle of the paper, then wrist angle. The thumb
  // presses left on the front and rolls right as the back comes into view.
  const reach=[[0,28,105,-34,-37],[.24,16,89,-23,-103],[.49,2.6,64,0,-142],[.6,2.6,64,0,-142],
    [.77,6.7,69.4,4,-116],[.97,14,80,6,-76],[1.17,22.2,88,-1,-35],[1.41,...grip,-6,-6]]
  function transfer(d){
    return [...reach,...reach.slice().reverse().map(([t,...row])=>[d-t,...row])]
  }
  const overlap=.97
  const printKey=reach.filter(([t])=>t>=.49&&t<=overlap).map(([t,x,y,a])=>{
    // CSS dimensions of one chest unit in the 3:2 hall, after atChest.
    const dx=((x-2.6)*.3072).toFixed(4),dy=((y-64)*.3936).toFixed(4)
    const [w,h]=t===overlap?[0,.45]:t===.77?[.76,.77]:[1,1]
    return (t*100).toFixed(1)+'%{transform:translate('+dx+'cqw,'+dy+'cqw) rotate('+a+'deg) scale('+w+','+h+')}'
  }).join('')
  function lift(front){
    return '<style>@keyframes takePrint{0%{transform:none}'+printKey+'100%{transform:scale(0)}}</style>'+
      '<span class="hallSlip" aria-hidden="true">'+front+'</span>'
  }
  function sign(art,q){
    const d=q.seconds,{tracks,marks}=trace(q.icon,d,q.date,q.author)
    const guide=(_,x,y)=>[28+(x-32)*.31,51.5+(y-49)*.36]
    const {hand,layer}=rig(art,d,false,guide,q.acting)
    const paper='<g transform="translate(48 88) rotate(-6) scale(1 .82) translate(-48 -76)" data-photo-back="'+q.icon+'">'+card(marks,true)+'</g>'
    const left=q.reduced?[[0,...grip,-6],[d,...grip,-6]]:transfer(d)
    const back=q.reduced?paper:layer('page',paper,left.map(([t,x,y,r])=>{
      const part=Math.min(t,d-t)
      const size=part<overlap-.001?0:part<overlap+.001?.017:part<1.3?.77:1
      return [t,'translate('+x+'px,'+y+'px) rotate('+(r+6)+'deg) scale('+size+',1) translate('+(-grip[0])+'px,'+(-grip[1])+'px)']
    }))
    const fingers=left.map(([t,x,y,r,a=r])=>[t,x,y,a])
    const held=hand(true,fingers,'','page',null,back)
    const path=q.reduced?[[0,78,86],[d,78,86]]:tracks.map(([t,x,y])=>{
      const [a,b]=project(x,y)
      return [t,a+5.5,b-5.5]
    })
    const write=hand(false,path,'<g data-sign-tip="" transform="translate(-5.5 5.5) scale(.67) translate(8 -8)">'+pencil()+'</g>','pick')
    return pair(held,write)
  }
  // This is the same full-resolution forward painting used by walkFront.
  // Both feet have just finished the half-step. Only the tail still sways.
  function landing(art,held){
    const image='<image href="bodice.png" width="1024" height="1536"/>'
    const place=part=>move('translate(50 4.4) scale(.074 .0739) translate(-512 0)',part)
    const clipArt=(path,extra='')=>place(clip(path,image+extra))
    // At rest the walking rig uses ±54 source pixels between each heel
    // and the centre. The uncropped painting places the shoes farther
    // apart. Shift each whole leg under the skirt, preserving its shape.
    const lower=move('translate(2.45 0)',clipArt('M327 1041h196v495H327Z'))+
      move('translate(-2.45 0)',clipArt('M523 1041h196v495H523Z'))
    // The spine stops just under the sash. The top of each thigh stays
    // under a stationary overlap, even at the peak of the lean.
    const skirt=clipArt('M0 578H1024V1068H0Z')
    const coat=clipArt('M0 317H1024V640H0Z')
    const head=clipArt('M0 0H1024V344H702L627 396L598 378L570 374L542 391L517 399L489 394L460 375L416 405L338 351H0Z',face.atDoor())
    const mantle='<g class="hallFin">'+art.back+'</g>'
    const figure='<g class="peerSpine">'+coat+'<g class="bay-head"><g class="figure-head">'+head+'</g></g></g>'
    return '<g data-landing="shen">'+mantle+lower+skirt+figure+art.atChest(held)+'</g>'
  }
  function sleeves(art){
    // The shoulder puff is already painted in bodice.png. Start the
    // moving sleeve at the seam under it, not at a second shoulder.
    const cloth={gesture(part,table){
      if(part!=='shoulder')return art.gesture(part,table)
      const edge='M229 895Q229 862 304 862Q396 862 396 901V1059Q382 1094 306 1094Q225 1094 225 1059Z'
      return move('translate(38 59) scale(.074 .071) translate(-306 -869)',
        clip(edge,'<image href="wear-sleeves.png" width="1254" height="1254"/>'))
    }}
    const actor=Object.create(art)
    actor.rightArm=(track,table,close)=>posture.rightArm(cloth,track,table,close)
    return actor
  }
  const api={prepare,show,sign,trace,project,landing,sleeves,souvenir,lift}
  if(node)module.exports=api
  else root.BayHallActing=api
})(globalThis)
