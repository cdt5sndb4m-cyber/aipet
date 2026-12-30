// Objects move in the same chest space as the sleeve ends. This renderer
// only accepts a named participant, an actual event and its elapsed time.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {clip,group,move}=node?require('./puppet'):root.BayPuppet
  const acting=node?require('./peer-acting'):root.BayPeerActing
  const hall=node?require('./hall-acting'):root.BayHallActing
  const pages=node?require('./work-pages'):root.BayWorkPages
  const {gripArt}=node?require('./hands'):root.BayHands
  const {rig}=node?require('./cookware'):root.BayCookware
  const {active}=node?require('./friendship'):root.createBayFriendship
  const shape=['rock','scissors','paper']
  const cells={coast:[126,48,433,502],lights:[626,48,942,502],lantern:[1150,10,1399,476],
    tide:[21,592,513,974],night:[538,592,1046,974],umbrella:[1188,509,1337,1009]}
  const translate=(x,y)=>'translate('+x+'px,'+y+'px)'
  const pos=(x,y,body)=>move('translate('+x+' '+y+')',body)
  const role=(name,pixels)=>group('class="'+name+'"',pixels)
  const still=(x,y,r,t)=>[[0,x,y,r],[t,x,y,r]]
  function object(key,x,y,w,h){
    const [l,t,r,b]=cells[key]
    return group('data-keepsake="'+key+'" transform="translate('+x+' '+y+') scale('+w/(r-l)+' '+h/(b-t)+') translate('+-l+' '+-t+')"',
      clip('M'+l+' '+t+'H'+r+'V'+b+'H'+l+'Z','<image href="scene-manuscripts.png" width="1536" height="1024"/>'))
  }
  // A hinged board turns over the binding. Project its outside and
  // inside separately. The illustration stays on the inside of the leaf.
  function opening(ink,cover){
    const right=clip('M0 -17H26V17H0Z',ink)
    const left=clip('M-26 -17H.08V17H-26Z',ink)
    return role('raiseBook',right+
      role('bindingShade','<path d="M0 -12.7Q11 -15 22 -12.7V13Q11 11.4 0 13.8Z" fill="#613214"/>')+
      role('turnOutside',move('translate(11.5 0) scale(1.46)',cover))+
      role('turnInside',left))
  }
  function book(id,wide,flip=false,draft,fold=false){
    const cover=id==='chengxi'?'coast':id==='wandeng'?'lights':''
    const cell=wide?(id==='chengxi'?'tide':id==='wandeng'?'night':''):cover
    const owner=draft?.theme||id,route=draft?.route
    const front=()=>cover?object(cover,-7.9,-9.9,15.8,19.8):pages.cover(owner,route)
    const spread=wide?pages.spread(owner,route):''
    const ink=!wide?front():fold?opening(spread,front()):spread
    return group('data-notebook="'+(cell||'folio')+'"'+(flip?' transform="scale(-1 1)"':''),ink)
  }
  function part(e,id){
    const i=e.who.indexOf(id)
    if(i<0||e.who.length!==2)return null
    const friend=e.who[1-i],common={friend,first:i===0,side:id>friend?1:0}
    if(e.kind==='play'&&Number.isInteger(e.hands?.[i])&&shape[e.hands[i]])
      return {...common,kind:'play',move:e.hands[i],won:e.winner===id,tie:!e.winner}
    if(e.kind==='review')return {...common,kind:'review',own:e.drafts?.[i],other:e.drafts?.[1-i]}
    if(e.opening==='steps')return {...common,kind:'steps'}
    if(e.opening==='work')return {...common,kind:'hello'}
    if(e.kind==='talk')return {...common,kind:'listen'}
    return null
  }
  function current(s,id){
    const e=active(s,id)
    if(!e)return null
    return {mode:'talk',partner:e.who.find(k=>k!==id),encounter:e,elapsed:s.now-e.time}
  }
  // The hands and the faces share a clock. A late arrival starts mid-line.
  // The caption is also read from this score. Only a computed integer and
  // numeric keyframes go into CSS, never the text of a character profile.
  function cues(e){
    const lines=e.lines||[]
    const stops=e.kind==='play'?[0,970,2370]:e.kind==='review'?[0,3520,9220]:
      e.opening==='steps'?[0,4840,8260,12300,16950]:[]
    let at=0
    return lines.map((text,i)=>{
      const start=stops[i]??at
      at=stops[i+1]??start+Math.min(6100,Math.max(2120,570+Array.from(text).length*208))
      return {start,end:at,id:e.who[i%2],text}
    })
  }
  let voiceCount=0
  function voice(id,lines,age,side){
    const duration=lines.at(-1)?.end
    if(!duration||age>=duration)return null
    const states=[]
    const emit=(ms,v)=>states.push((Math.round(ms*100000/duration)/1000)+'%{--vowel:'+v+'}')
    emit(0,0)
    for(const line of lines)if(line.id===id){
      const letters=Array.from(line.text).slice(0,40)
      const time=Math.min(line.end-line.start-145,letters.length*210+150)
      for(const [i,c] of letters.entries()){
        const t=line.start+95+time*i/letters.length
        if(/[，。？！…、：.,!?《》\s]/.test(c))emit(t,0)
        else{
          emit(t,i%3===1||/[我先好数口五高哦]/.test(c)?2:1)
          emit(t+.55*time/letters.length,i%2?1:0)
        }
      }
      emit(line.start+time+95,0)
    }
    emit(duration,0)
    const name='peer-speech-'+(++voiceCount)
    return {sheet:'<style>@keyframes '+name+'{'+states.join('')+'}</style>',
      style:';--turns:'+name+';--until:'+duration+'ms;--response:'+(side?1800:0)+'ms'}
  }
  // A single local greeting. The general conversation renderer never takes
  // its cue from the text of a chat, a profile or a server snapshot.
  function greeting(id,text,age,free=false){
    if(typeof text!=='string'||!text||!Number.isFinite(age)||age<0||age>=45000)return null
    age=Math.round(age)
    const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const end=Math.min(8600,Math.max(2200,570+Array.from(text).length*208))
    const line={age,end,reduced,voice:reduced?null:voice(id,[{id,text,start:240,end}],age,0)}
    if(free){
      const wave={...line,kind:'hello',close:true,first:true,side:0,speakAt:.24}
      wave.acting=acting.prepare(wave)
      line.wave=wave
    }
    return line
  }
  function read(id,state){
    const e=state.encounter
    if(!e||!Array.isArray(e.who)||!Number.isInteger(state.elapsed)||state.elapsed<0||state.elapsed>=20)return null
    const action=part(e,id)
    if(!action)return null
    const ms=Number.isFinite(state.subminute)?state.subminute:Date.now()%60000
    action.age=Math.max(0,Math.round(state.elapsed*60000+ms-(e.ms||0)))
    action.close=!!state.closePeers
    action.reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const lines=cues(e)
    if(action.kind==='review')action.remark=remark(action,lines,id)
    action.speakAt=(lines.find(q=>q.id===id)?.start||0)/1000
    if(!action.reduced)action.voice=voice(id,lines,action.age,action.side)
    action.acting=acting.prepare(action)
    return action
  }
  const armPair=(a,b,prop='')=>a.arm+b.arm+prop+a.grip+b.grip
  // Aim from below the wrist and slide books from above. Coordinates are
  // in the left side of the chest, mirrored once for the other arm.
  function elbow(pose,x,y){
    const ramp=(a,b)=>Math.min(1,Math.max(0,(x-a)/(b-a)))
    if(pose==='hang')return [35+(x-38)*.24,56.8+(y-66)*.19]
    if(pose==='offer'||pose==='read'||pose==='turn')return [25.2+(x-29)*.56,50.65+Math.max(0,y-57)*.47+4*ramp(34,44)]
    if(pose==='lantern')return [24.4+(x-25)*.21,50.5+(y-38)*.31]
    if(['rock','paper','scissors','indicate','wave','explain'].includes(pose)){
      const tuck=ramp(34,40),rest=ramp(40,50)
      return [34-(pose==='wave'?2:0)-4*tuck+8*rest,60-5*tuck+4*rest+(y-54)*.12]
    }
    return [27+(x-31)*.45,53.8+(y-60)*.4]
  }
  const duet=(art,d,q)=>rig(art,d,!q,elbow,q?.acting)
  function throwHand(art,q){
    const d=10,{hand}=duet(art,d,q)
    const rest=q.first?[[0,33,106,69],[.64,34,105,63],[1.98,38,102,51],[2.57,36,104,55],[4.1,34,105,64],[6.78,35,105,71],[10,32,107,75]]:
      [[0,31,107,76],[1.42,32,106,71],[2.78,34,105,64],[4.6,37,104,57],[6.3,35,105,65],[10,33,106,69]]
    const ready=hand(true,rest,'','hang')
    // Two preparatory beats. Extend for the third beat and hold. The same
    // timing is shared by both players, independent of who speaks first.
    const tilt=q.side?2:-3
    const track=[[0,67,86,-31],[.38,69,75,-57],[.75,76,80,-29],[1.1,68,74,-51],
      [1.44,74,79,-19],[1.8,69,73,-55],[2.02,71,74,-38],[2.34,83,82,tilt],
      [3.3,82.5,82.6,tilt],[4,82,81,tilt-1],[5.45,82,81,tilt],[6.5,81,82,tilt],
      [7,77,78,-12],[7.28,72,79,-21],[7.61,65,89,-35],[8,64,90,-47],
      [8.6,q.won?65:66,q.won?80:92,q.won?-64:-41],[9.15,68,88,-18],[9.6,70,95,52],[10,69,97,93]]
    const pick=shape[q.move]
    // Use the very same palm node as the forearm solver. Its clip IDs
    // are unique per instance, including two copies on the same screen.
    const result=hand(false,q.reduced?still(82,82,tilt,d):track,'',pick,sign=>
      q.reduced?sign:role('throwSequence',(q.move?role('closedFist',gripArt(art,false,'rock').palm)+
        role('openThrow',sign):sign))+role('looseFingers',gripArt(art,false,'loose').palm))
    return group('data-throw="'+pick+'" data-outcome="'+(q.tie?'tie':q.won?'won':'lost')+'"',armPair(ready,result))
  }
  function steps(art,q,id){
    const d=17,{hand,layer}=duet(art,d,q)
    if(id==='wandeng'){
      const grip=hand(false,q.reduced?still(82,66,0,d):
        [[0,64,83,2],[2.1,68,84,2],[3.5,76,72,0],[4.8,83,64,2],[6.1,84,63,0],
          [7,83,65,0],[8.8,81,65,0],[10.4,84,63,1],[11.6,79,65,0],[13,76,69,-2],
          [14.9,69,78,0],[17,67,79,0]],
        role('handLantern',object('lantern',-11,-.8,22,31)),'lantern')
      const rest=hand(true,[[0,34,106,64],[5.6,33,106,69],[8.6,39,101,46],[10.56,41,99,39],[12,39,102,49],[14,34,105,65],[17,32,106,72]],'','hang')
      return armPair(rest,grip)
    }
    const pencil=hand(false,q.reduced?still(93,79,9,d):
      [[0,69,106,54],[.45,71,99,28],[.8,69,84,-12],[1.42,79,77,-6],[2,85,78,-2],[2.7,92,79,7],
       [3.35,91,81,9],[4.6,87,80,7],[6.15,85,78,6],[7.6,92,79,5],[8.9,90,80,4],
       [9.8,90,80,2],[11.6,84,77,4],[12.35,79,77,-4],[13,73,84,-4],[14,70,95,16],[14.96,71,104,43],[17,69,106,57]],'','indicate',q.reduced?null:
        finger=>role('indicateWater',finger)+role('restAfterPoint',gripArt(art,false,'aimDown').palm))
    const ledger=layer('pad',book(id,false),[[0,translate(39,87)],[5,translate(37,84)],[12,translate(37,84)],[17,translate(39,87)]])
    const hold=hand(true,[[0,33,92],[5,31,89],[12,31,89],[17,33,92]],'','page')
    return armPair(hold,pencil,ledger)
  }
  function wave(art,q){
    const t=Math.max(0,q.speakAt-.92),d=t+7,{hand}=duet(art,d,q)
    const back=q.door&&t===0
    const rest=hand(true,[[0,31,107,76],[t+1,33,106,68],[t+2.5,36,104,59],
      [t+4.6,back?28:34,105,70],[d,back?28:33,106,67]],'','hang')
    const greet=q.kind==='hello'
    const drop=greet?64:19
    const path=greet?[[1.2+t,76,71,-14],[1.65+t,74,69,-36],[2+t,78,70,-4],[2.52+t,75,70,-25]]:
      [[1.42+t,71,79,2],[2.1+t,74,80,22],[2.7+t,72,78,9]]
    const change=palm=>{
      const rest=()=>gripArt(art,false,greet?'lower':'aside').palm
      return sequence(d,[[0,rest()],[t+.7,palm],[t+3.26,rest()]])
    }
    const shape=hand(false,q.reduced?still(77,greet?75:83,greet?-12:17,d):[
      [0,68,107,drop+105],[.34+t,71,98,drop+36],[.68+t,69,84,drop-24],...path,
      [3.12+t,70,81,drop-31],[3.64+t,73,96,drop+44],[4.72+t,back?72:69,106,drop+95],[d,back?72:68,107,drop+103]],'',greet?'wave':'explain',q.reduced?null:change)
    return armPair(rest,shape)
  }
  // The reader comments on the other person's page, which is mirrored
  // only in the right-hand seat. Pick the hand nearest the same detail
  // the player can magnify in the album. Keep the other hand on the edge.
  function remark(q,lines,id){
    const notes=lines.slice(2,4).map(v=>({start:v.start/1000,end:v.end/1000,mine:v.id===id}))
    const line=notes.find(v=>v.mine),listen=notes.find(v=>!v.mine)
    const clock={seconds:Math.max(15,(lines.at(-1)?.end||0)/1000+.84),notes,listen}
    const spot=pages.plate(q.other?.theme||q.friend,q.other?.route)
    if(!spot||!line)return clock
    const {start,end}=line
    const x=51+(q.side?-1:1)*(spot.x-50)/2,y=82+(spot.y-50)*.32
    const left=x<=51,tilt=Math.atan2(y-92,x-(left?28:74))*180/Math.PI
    const reach=Math.max(10.32,start-.3),touch=Math.max(reach+.85,start+.98)
    const until=Math.max(touch+.17,end-.56),back=Math.max(until+.47,end+.21)
    return {...clock,panel:spot.n,left,x,y,tilt,reach,touch,until,back}
  }
  // Each change selects exactly one drawing. Timings are local to the
  // event, so a late arrival and a replay see the same fingertips.
  function sequence(total,frames){
    const phase=t=>Math.round(t*100000/total)/1000+'%'
    return frames.map(([t,palm],i)=>{
      const key='peer-pose-'+(++voiceCount)
      const from=i?'0%{opacity:0}':''
      const to=i+1===frames.length?'100%{opacity:1}':phase(frames[i+1][0])+',100%{opacity:0}'
      const css='@keyframes '+key+'{'+from+phase(t)+'{opacity:1}'+to+'}'
      return '<style>'+css+'</style>'+group('class="handShape" style="--hand-key:'+key+';--hand-time:'+total+'s"',palm)
    }).join('')
  }
  function review(art,q,id){
    const {side,remark:r}=q,d=r.seconds
    // Close-up seat centres map to x=100 in both chest coordinate systems.
    // Far and near lanes keep the two books clear of each other.
    const page=(owner,wide,fold)=>book(owner,wide,side,owner===id?q.own:q.other,fold)
    const y=side?98:83,other=side?83:98
    const restL=[31,90,0],restR=[71,88,-147]
    const total=Math.round(1000*d)
    const take=q.close&&!q.reduced&&q.age<total&&!q.follow
    if(!take){
      const {layer,hand}=duet(art,23)
      // No repeated pointing after the comment. Let both hands carry
      // the weight of the spread, following its two corners together.
      const shift=[[0,0,0],[3,0,0],[8,side?.43:-.38,.64],[13,.09,1],[18,-.24,.28],[23,0,0]]
      const pad=layer('pages',page(q.friend,true),shift.map(([t,x,y])=>[t,translate(51+x,82+y)]))
      const carry=([x,y,a])=>shift.map(([t,dx,dy])=>[t,x+dx,y+dy,a])
      const left=hand(true,carry(restL),'','page')
      const right=hand(false,carry(restR),'','turn',null,pad)
      const reading=group('data-reading="" style="--beat:'+(total-q.age-(side?2800:0))+'ms"',armPair(left,right))
      if(!q.close&&!q.reduced&&q.age<9000){
        const hold=armPair(hand(true,still(42,89,0,d),'','page'),hand(false,still(59,88,-92,d),'','offer'),
          pos(51,82,role('giveCover',page(id,false))+role('takeCover',page(q.friend,false))))
        return role('smallTransfer',hold)+role('openPages',reading)
      }
      return reading
    }
    const {layer,hand}=duet(art,d,q)
    const track=[[0,57,85],[.75,58,84],[1.4,65,y],[3.15,100,y],[4.9,100,y]]
    const back=[[5,100,other],[6.35,100,other],[8.15,55,83],[8.8,51,82]]
    const pad=(tag,art,poses)=>layer(tag,art,poses.map(([t,x,y])=>[t,translate(x,y)]))
    const bound=owner=>'<ellipse rx="9.6" ry="2.6" cy="6.5" fill="#66331858"/>'+
      move('scale(1 .72)',page(owner,false))
    const send=role('giveCover',pad('give',bound(id),track))
    const get=role('takeCover',pad('take',bound(q.friend),back))
    const open=role('openPages',pos(51,82,page(q.friend,true,true)))
    const leftTrack=[[0,37,94],[3,32,96],[5,32,96],[7,35,92],[8.7,44,88],...(side?
      [[9.14,45,87],[9.84,34,89]]:[[9.04,57,80],[9.39,54,77],[9.6,45,76],[9.91,35,83]])]
    const rightTrack=[...track.slice(0,-1).map(([t,x,y])=>[t,x-6.2,y+3,0]),
      [3.85,94,y+3,0],[4.5,85,y+1,-6],[5.7,85,other+2,-2],[6.35,93.8,other+3,0],
      [8.15,60,87,8],[8.7,57,87,-18],...(side?
      [[9.04,45,80,-57],[9.39,48,77,-77],[9.6,57,76,-92],[9.91,67,83,-130]]:
      [[9.14,57,88,-72],[9.84,69,88,-132]])]
    function hold(left,track,at,pose){
      const changes=palm=>{
        const shape=name=>gripArt(art,left,name).palm
        const frames=left?[[0,shape('ease')],[8.33,palm]]:
          [[0,shape('offer')],[3.9,shape('release')],[6,palm],[8.4,shape('read')],[10.02,shape('turn')]]
        if(left===r.left)frames.push([r.reach+.18,shape('point')],[r.back-.16,shape(pose)])
        return sequence(d,frames)
      }
      track.push([10.26,...at])
      if(left===r.left)track.push([r.reach,...at],[r.touch,r.x,r.y,r.tilt],
        [r.until,r.x,r.y,r.tilt],[r.back,...at])
      track.push([d,...at])
      return hand(left,track,'',pose,changes,(r.left??false)===left?open:'')
    }
    const left=hold(true,leftTrack,restL,'page')
    const right=hold(false,rightTrack,restR,'turn')
    const trade=r.left?armPair(right,left,send+get):armPair(left,right,send+get)
    const remark=r.panel!=null?' data-detail="'+r.panel+'" data-touch="'+r.touch+'" data-until="'+r.until+'"':''
    const first=group('class="inTrade" style="--turn-end:'+total+'ms"'+remark,trade)
    return first+group('class="afterTrade" style="--turn-end:'+total+'ms"',review(art,{...q,follow:true},id))
  }
  function draw(art,p){
    const q=p.encounter
    if(q.door&&p.stride&&art.original)art=hall.sleeves(art)
    const ink=q.kind==='identify'?hall.show(art,q,sequence):q.kind==='inscribe'?hall.sign(art,q):
      q.kind==='play'?throwHand(art,q):q.kind==='steps'?steps(art,q,p.id):
      q.kind==='review'?review(art,q,p.id):wave(art,q)
    return group('data-duet="'+q.kind+'" data-member="'+q.side+'" style="--beat:-'+q.age+'ms"',ink)
  }
  const entry=(id,h)=>hall.prepare(id,h,voice,acting)
  const api={current,part,read,draw,object,book,cues,remark,greeting,entry,voice,sequence,landing:hall.landing}
  if(node)module.exports=api
  else root.BayPeerMotion=api
})(globalThis)
