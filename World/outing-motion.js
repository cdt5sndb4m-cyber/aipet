// The street, room and phone share one performance. The scene supplies
// every line and its order. A plan or an old memory alone never starts it.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const P=node?require('./puppet'):root.BayPuppet
  const A=node?require('./attention'):root.BayAttention
  const cast=node?require('./cast-walk'):root.BayCastWalk
  const guides=node?require('./cast-guides'):root.BayCastGuides
  const peers=node?require('./peer-motion'):root.BayPeerMotion
  const round=n=>Math.round(n*1000)/1000
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const stories=node?require('./outing-stories'):null
  // Relative nod, signed motion of the hand holding the object, latency
  // before replying, and a second beat. The axe stays low. The tassel
  // comes up just once. The youngest answers almost before the cue.
  const styles={
    gpt:[.74,1.25,.24,0],grok:[1.13,.26,.12,.6],
    claude:[.77,1.16,.24,0],wenxin:[.67,-1.06,.28,0],
    qwen:[.94,1.9,.16,.52],qianqian:[.81,-1.32,.31,0],wenwen:[1.15,-2,.08,.77],
    yuanbao:[1.2,2,.11,.9],wandeng:[.73,-1.28,.27,0],
    gemini:[1.12,1.8,.14,.55],doubao:[1.26,2.1,.08,.76],
    glm:[.84,1.35,.2,.35],kimi:[.67,1.02,.31,0],
    shen:[1.02,-1.35,.17,.5],chengxi:[.89,-1.66,.21,0],tangli:[1.08,-1.65,.14,.46]
  }
  const pair=(ids,who)=>Array.isArray(ids)&&ids.length===2&&who.every(id=>ids.includes(id))
  function valid(e){
    if(e?.kind!=='outing')return false
    const trip=(stories||root.BayOutingStories)?.find(t=>t.key===e.key)
    return trip&&trip.place===e.place&&Array.isArray(e.who)&&e.who.length===2&&e.who[0]!==e.who[1]&&
      pair(trip.ids,e.who)&&e.who.every(id=>Object.hasOwn(styles,id))&&
      Number.isSafeInteger(e.time)&&Array.isArray(e.lines)&&(e.lines.length===4||e.lines.length===2)&&
      e.lines.every(t=>typeof t==='string'&&t.trim().length>0)
  }
  function current(s,a){
    const e=a.scene
    if(!valid(e)||s.now<e.time||!e.who.includes(a.id))return null
    for(const id of e.who){
      const b=s.actors[id],plan=b?.outing,other=b?.scene
      // Reopened saves have equivalent objects, not shared references.
      if(!b||b.travel||b.mode!=='outing'||b.place!==e.place||b.id===s.player.busy?.id||
          !plan||plan.key!==e.key||plan.place!==e.place||!pair(plan.ids,e.who)||
          plan.at!==a.outing?.at||plan.serial!==a.outing?.serial||
          !valid(other)||other.key!==e.key||other.time!==e.time||other.who[0]!==e.who[0]||
          other.who[1]!==e.who[1]||other.lines.length!==e.lines.length||other.lines.some((t,i)=>t!==e.lines[i]))return null
    }
    return {mode:'talk',partner:e.who.find(k=>k!==a.id),encounter:e,elapsed:s.now-e.time}
  }
  // Keep the words and their punctuation on the existing speech clock.
  // The small gaps give the listener enough time to finish a nod.
  function cues(e){
    if(!valid(e))return []
    return peers.cues(e).map(({start,end,id,text},i)=>{
      const lead=320+i*340
      return {id,text,start:start+lead,end:end+lead}
    })
  }
  const length=lines=>lines.at(-1).end+1450
  function read(id,state){
    const e=state.encounter
    if(!valid(e)||id===state.partner||!pair([id,state.partner],e.who)||
      !Number.isSafeInteger(state.elapsed)||state.elapsed<0)return null
    const lines=cues(e),duration=length(lines)
    const sub=Number.isFinite(state.subminute)?state.subminute:Date.now()%60000
    const age=Math.max(0,Math.round(state.elapsed*60000+sub-(Number.isFinite(e.ms)?e.ms:0)))%duration
    return {id,key:e.key,lines,duration,age,side:e.who.indexOf(id)}
  }

  // Mouth centre and scale in each 45 degree painting. The eye apertures
  // stay inside the painted lashes. Only the iris texture behind them
  // glances towards a hand, never the eyebrow, fringe or entire face.
  const faces={
    yuanbao:[[355,210,.49,.54,0],'M308 174Q317 166 329 171Q337 190 321 193Q310 193 308 174Z M364 168Q369 162 376 165Q384 179 372 187Q363 187 364 168Z'],
    wenxin:[[337,221,.69,.63,4],'M289 196Q305 187 314 195Q316 208 305 208Q290 207 289 196Z M348 188Q355 178 362 181Q362 195 353 199Q348 198 348 188Z'],
    claude:[[286,142,.68,.63,0]],
    qwen:[[325.8,157,.57,.57,-8]],
    kimi:[[306,179,.74,.68,3],'M259 164Q271 157 282 157Q282 170 270 170Q262 170 259 164Z M317 149Q320 141 329 140Q327 153 319 155Q315 154 317 149Z'],
    glm:[[335,198,.63,.62,1],'M291 177Q301 168 313 172Q314 187 303 187Q292 187 291 177Z M345 165Q349 157 358 155Q357 170 351 173Q345 175 345 165Z'],
    gemini:[[325,218,.54,.52,-7],'M279 197Q287 185 301 190Q306 205 294 207Q281 208 279 197Z M333 181Q335 173 345 174Q346 190 338 194Q333 193 333 181Z'],
    grok:[[316,184,.69,.67,7],'M283 159Q291 155 301 157Q304 170 294 170Q286 170 283 159Z M327 157Q328 151 335 149Q336 161 331 163Q327 164 327 157Z'],
    doubao:[[316,170,.53,.53,-1],'M273 148Q281 139 293 141Q299 155 284 158Q275 158 273 148Z M322 133Q326 124 334 126Q336 140 328 144Q322 145 322 133Z'],
    gpt:[[308,162,.69,.62,9],'M274 138Q282 133 292 137Q295 146 285 148Q276 148 274 138Z M317 136Q322 129 330 129Q329 140 321 144Q317 144 317 136Z'],
    qianqian:[[302,135,.76,.68,1],'M268 114Q274 108 282 110Q284 120 277 120Q269 120 268 114Z M309 109Q313 102 319 103Q321 113 314 115Q309 115 309 109Z'],
    wenwen:[[310,147,.64,.63,0],'M274 121Q281 114 290 116Q294 129 284 130Q275 130 274 121Z M315 114Q318 107 323 109Q325 119 320 122Q315 122 315 114Z']
  }
  function expression(id,image){
    const [[x,y,sx,sy,tilt],iris]=faces[id],[mx,my]=A.lips[id]
    const look=iris?P.clip(iris,P.group('class="outingIris"',image)):''
    const mouth='translate('+x+' '+y+') rotate('+tilt+') scale('+sx+' '+sy+') translate('+-mx+' '+-my+') scale('+(1254/300)+')'
    // Only blur the 45 x 36 mouth window. Filtering the whole expression
    // sheet for each face would consume a large surface at phone zoom.
    const key='outing-lip-'+(++serial)
    const edge='<defs><filter id="'+key+'" filterUnits="userSpaceOnUse" x="'+(x-22)+'" y="'+(y-18)+'" width="45" height="36" '+
      'color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation=".46"/></filter></defs>'
    return look+edge+P.group('filter="url(#'+key+')"',P.move(mouth,A.speech(id)))
  }

  let serial=0
  // Every channel uses the same duration, including the rest after the
  // last line. Resuming in the middle of a scene never restarts line one.
  function score(q,angled){
    const {id,lines,duration,side,key}=q
    const [amplitude,gesture,delay,echo]=styles[id]
    const voice=peers.voice(id,[...lines,{end:duration}],0,side)
    const name='outing-'+(++serial)
    const channels={head:[],body:[],hand:[],eyes:[],turn:[]}
    const add=(type,t,value)=>channels[type].push(round(100*t/duration)+'%{'+value+'}')
    const move=(type,t,y,r)=>add(type,t,'transform:translateY('+round(y)+'px) rotate('+round(r)+'deg)')
    const pose=(t,nod,lean,hand)=>{
      move('head',t,nod*(angled?2.9:.76),nod*1.25*amplitude)
      move('body',t,lean*(angled?.92:.25),lean*(angled?.61:1.24))
      move('hand',t,-hand*(angled?1.75:.53),hand*gesture)
    }
    const horizon=key==='cloud'||key==='tide'
    const glance=(t,look,aim=0,expression='initial')=>
      add('eyes',t,'--look:'+look+';--aim:'+aim+'px;--expression:'+expression)
    const follow=t=>horizon?glance(t,2,-1.3):glance(t,5,1.6)
    const talk=(t,lit)=>add('turn',t,'opacity:'+lit)
    pose(0,0,0,0);glance(0,2);talk(0,0)
    for(const [i,line] of lines.entries()){
      const {start,end}=line,at=f=>start+(end-start)*f
      const last=i===lines.length-1,show=i<2
      const question=/[？?]$/.test(line.text),bright=/[！!]$/.test(line.text)
      if(line.id===id){
        talk(start,1);talk(end,0)
        pose(start-150,line.text.startsWith('…')?.38:-.16,.08,.11)
        pose(at(delay),-.43,.69,.76)
        pose(at(delay+.13),.42,.86,1)
        pose(at(.53),show&&horizon?-.87:-.17,.54,.38)
        pose(at(.72),bright?.56:.18,.47,.25+echo*.74)
        if(question)pose(at(.86),-.78,.81,.28)
        pose(end,-.1,.13,.09)
        if(show){follow(at(.41));glance(at(.62),2)}
      }else{
        // Follow the offered object, then meet the other person's gaze.
        if(show){follow(at(.19));glance(at(.48),2)}
        pose(start,.04,.21,.06)
        pose(at(.29),show&&horizon?-.84:.23,.63,.2)
        pose(at(.54),-.22,.55,.06)
        pose(at(.66),question?.62:.91,.56,.12)
        pose(at(.76),-.2,.25,.02)
        if(echo)pose(at(.86),echo*.72,.28,.04)
        pose(end,-.09,.14,.08)
        // The smiling eye film takes priority over an incidental blink.
        // Other side paintings use their own lashes and keep blinking.
        if(last&&(!angled||guides[id][0].eyes?.film)){
          glance(end-330,2,0,6)
          glance(end-290,9,0,9)
          glance(end+495,2,0,8)
          glance(end+550,2)
        }
      }
    }
    pose(duration,0,0,0);glance(duration,2);talk(duration,0)
    let css='',style=voice.style
    for(const [key,states] of Object.entries(channels)){
      const token=name+'-'+key
      css+='@keyframes '+token+'{'+states.join('')+'}'
      style+=';--outing-'+key+':'+token
    }
    return {sheet:voice.sheet+'<style>'+css+'</style>',style}
  }
  function draw(art,p){
    const q=p.outing,{id,side,age}=q
    const angled=!!(p.cast&&art.original)
    const {sheet,style}=score(q,angled)
    let paint=art.rest,extra=''
    if(angled){
      const g=guides[id][0],anchor=(x,y)=>x+'px '+y+'px'
      const [x,y]=g.held||[230,427]
      extra=';--neck:'+anchor(g.x,g.neck)+';--waist:'+anchor(g.x,g.waist)+
        ';--grip:'+anchor(x,y)+';--lock:'+anchor(...g.flutter)
      paint=()=>P.group('class="outingAngle" data-actor="'+id+'" style="'+A.blinkTiming(id)+'"',cast.side(id,1,image=>expression(id,image)))
    }
    const turn=side?'translate(100 0) scale(-1 1)':''
    const dot='<g class="outingSay"><path fill="#fff9e5" stroke="#8a6044" stroke-width=".65" d="M62 15Q57 15 57 11V8Q57 4 62 4H71Q76 4 76 8V11Q76 15 71 15H66L61 18L62 15Z"/>'+
      [62,66.5,71].map(x=>'<circle cx="'+x+'" cy="9.6" r="1.1" fill="#60413e"/>').join('')+'</g>'
    return sheet+P.group('data-motion="talk" data-scene="outing" data-outing="'+q.key+'" data-position="'+side+
      '" data-regard="partner" style="--beat:-'+age+'ms;--meeting-time:-'+age+'ms;--eye-time:-'+Math.round(root.document?.timeline?.currentTime||0)+'ms'+style+extra+'"',
      P.group('class="bay-facing" transform="'+turn+'"'+(angled?cast.pending(id,()=>art.rest()+dot):''),paint()+dot))
  }

  function caption(q,names){
    const {duration,age,lines}=q
    let css=''
    const parts=lines.map(({start,end,id,text})=>{
      const name='outing-line-'+(++serial)
      const at=time=>round(100*time/duration)+'%'
      css+='@keyframes '+name+'{0%,'+at(start-120)+','+at(end+120)+',100%{opacity:0}'+
        at(start)+','+at(end)+'{opacity:1}}'
      const side=id===lines[0].id?0:1
      return '<span data-voice="'+id+'" data-side="'+side+'" style="--cue:'+name+'">'+
        '<strong>'+esc(names[id])+'</strong>'+esc(text)+'</span>'
    })
    return '<style>'+css+'</style><span class="outingLines" style="--loop:'+duration+'ms;--delay:-'+age+'ms">'+
      parts.join('')+'</span>'
  }

  // Only the selected conversation is readable on a busy street. The
  // two figures and the bubble mount together on the same camera beat.
  function street(s,rows,id,subminute){
    const lead=rows.find(r=>r.known&&r.id===id)?.st
    if(!lead||lead.mode!=='talk'||!valid(lead.encounter))return ''
    const other=rows.find(r=>r.known&&r.id===lead.partner)?.st
    if(!other||other.partner!==id||other.site!==lead.site||lead.task||other.task)return ''
    const q=read(id,{...lead,subminute})
    if(!q)return ''
    lead.subminute=other.subminute=subminute
    const names=Object.fromEntries(lead.encounter.who.map(k=>[k,s.roster[k].name]))
    return caption(q,names)
  }

  // Group the two visitors into a single scroll stop. In the narrow
  // café aisle two unrelated visitor slots would hide the respondent.
  function room(cast,subminute){
    const members=new Set(),scenes=[],captions=[]
    for(const c of cast){
      const a=c.state
      if(members.has(c)||a.spot||a.task||a.mode!=='talk'||!valid(a.encounter))continue
      const pair=cast.find(v=>{
        const b=v.state
        return !members.has(v)&&b.id===a.partner&&b.partner===a.id&&b.mode==='talk'&&!b.spot&&!b.task&&
          a.site===b.site&&b.encounter?.key===a.encounter.key&&b.encounter.time===a.encounter.time
      })
      const q=read(a.id,{...a,subminute})
      if(!pair||!q||!read(pair.state.id,pair.state))continue
      const actors=q.side?[pair,c]:[c,pair]
      if(actors.every(c=>c.link?.includes('data-person=')))
        captions.push(caption(q,Object.fromEntries(actors.map(c=>[c.state.id,c.name]))))
      const people=actors.map(({state,link,art,name},i)=>{
        const tag=link?'button':'div'
        return '<'+tag+' '+(link||'')+' class="outingGuest">'+art({...state,left:!!i,indoors:true,subminute})+
          '<b>'+esc(name)+'</b></'+tag+'>'
      })
      scenes.push('<div class="outingPair" data-company="'+q.key+'">'+people.join('')+'</div>')
      members.add(c);members.add(pair)
    }
    // Use the full room for the sentence. Its width must not be tied to
    // the two standing positions, especially in a narrow café aisle.
    const banner=captions.length?'<div class="outingBanner">'+captions.join('')+'</div>':''
    return {members,html:scenes.join(''),banner}
  }

  // Replay only the two people recorded in the scene. A phone view
  // never sends a command, relocates a visitor or selects a new outfit.
  function scene(s,e,age=0){
    if(!valid(e)||!e.who.every(id=>s.roster?.[id])||!Number.isFinite(age))return ''
    const people=e.who,time=Math.max(0,age)+(Number.isFinite(e.ms)?e.ms:0)
    const names=Object.fromEntries(people.map(id=>[id,s.roster[id].name]))
    const lines=cues(e),duration=length(lines)
    const figures=people.map((id,i)=>{
      const who=root.BayFitting.person(s,id,e.outfits?.[e.who.indexOf(id)])||root.BayIdentity.local(s.roster[id])
      if(!who)return ''
      const state={mode:'talk',partner:people[1-i],encounter:e,indoors:true,left:!!i,
        elapsed:Math.floor(time/60000),subminute:time%60000}
      return '<span class="outingFigure" data-member="'+id+'" data-side="'+i+'">'+
        root.BayMotion.draw(who,state,true)+'</span>'
    })
    if(figures.some(f=>!f))return ''
    const place=e.place,minute=e.time%1440
    const light=root.BayWorld.real.daylight(e.time)
    const road=place==='track'?root.BayScenery.still(root.BayCity.sites[root.BayCity.venues.track],minute,
      {rain:root.BayWorld.weather(s,e.time)==='雨',background:true}):''
    return '<div class="outingStage" data-place="'+place+'" data-light="'+light+'" aria-hidden="true">'+
      '<span class="outingBack" '+road+'></span>'+figures.join('')+
      caption({lines,duration,age:Math.round(age)%duration},names)+'</div>'
  }
  const api={current,cues,read,draw,room,street,scene}
  if(node)module.exports=api
  else root.BayOutingMotion=api
})(globalThis)
