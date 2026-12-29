// Objects move in the same chest space as the sleeve ends. This renderer
// only accepts a named participant, an actual event and its elapsed time.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {clip,group,move}=node?require('./puppet'):root.BayPuppet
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
  function book(id,wide,flip=false,draft){
    const cell=id==='chengxi'?(wide?'tide':'coast'):id==='wandeng'?(wide?'night':'lights'):''
    const owner=draft?.theme||id,route=draft?.route
    const ink=wide?pages.spread(owner,route):cell?object(cell,-7.9,-9.9,15.8,19.8):pages.cover(owner,route)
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
    action.speakAt=(lines.find(q=>q.id===id)?.start||0)/1000
    if(!action.reduced)action.voice=voice(id,lines,action.age,action.side)
    return action
  }
  const armPair=(a,b,prop='')=>a.arm+b.arm+prop+a.grip+b.grip
  // Aim from below the wrist and slide books from above. Coordinates are
  // in the left side of the chest, mirrored once for the other arm.
  function elbow(pose,x,y){
    const ramp=(a,b)=>Math.min(1,Math.max(0,(x-a)/(b-a)))
    if(pose==='offer')return [27+(x-29)*.55,51+Math.max(0,y-57)*.47+4*ramp(34,44)]
    if(pose==='spout')return [25.3+(x-25)*.19,50+(y-38)*.34]
    if(['rock','paper','scissors','indicate','wave'].includes(pose)){
      const tuck=ramp(34,40),rest=ramp(40,50)
      return [34-4*tuck+8*rest,60-5*tuck+4*rest+(y-54)*.12]
    }
    return [27+(x-31)*.45,53.8+(y-60)*.4]
  }
  const duet=(art,d,repeat=false)=>rig(art,d,repeat,elbow)
  function throwHand(art,q){
    const d=10,{hand}=duet(art,d)
    const rest=q.first?[[0,36,93,0],[1,40,91,2],[2.4,39,92,3],[4.1,37,89,0],[7,38,89,0],[10,34,96,0]]:
      [[0,34,95,0],[1.42,35,90,-5],[2.78,37,92,2],[4.6,40,93,0],[6.3,39,92,0],[10,36,96,0]]
    const ready=hand(true,rest,'','guide')
    // Two preparatory beats. Extend for the third beat and hold. The same
    // timing is shared by both players, independent of who speaks first.
    const tilt=q.side?2:-3
    const track=[[0,67,86,-31],[.38,69,75,-57],[.75,76,80,-29],[1.1,68,74,-51],
      [1.44,74,79,-19],[1.8,69,73,-55],[2.02,71,74,-38],[2.34,83,82,tilt],
      [3.3,82.5,82.6,tilt],[4,82,81,tilt-1],[5.45,82,81,tilt],[6.5,81,82,tilt],
      [7,77,78,-12],[7.28,72,79,-21],[7.61,65,89,-35],[8,64,90,-47],
      [8.6,q.won?65:66,q.won?80:92,q.won?-64:-41],[9.15,67,88,-42],[10,65,92,-29]]
    const pick=shape[q.move]
    // Use the very same palm node as the forearm solver. Its clip IDs
    // are unique per instance, including two copies on the same screen.
    const result=hand(false,q.reduced?still(82,82,tilt,d):track,'',pick,sign=>
      q.move&&!q.reduced?role('closedFist',gripArt(art,false,'rock').palm)+role('openThrow',sign):sign)
    return group('data-throw="'+pick+'" data-outcome="'+(q.tie?'tie':q.won?'won':'lost')+'"',armPair(ready,result))
  }
  function steps(art,q,id){
    const d=17,{hand,layer}=duet(art,d)
    if(id==='wandeng'){
      const grip=hand(false,q.reduced?still(82,66,0,d):
        [[0,64,83,2],[2.1,68,84,2],[3.5,76,72,0],[4.8,83,64,2],[6.1,84,63,0],
          [7,83,65,0],[8.8,81,65,0],[10.4,84,63,1],[11.6,79,65,0],[13,76,69,-2],
          [14.9,69,78,0],[17,67,79,0]],
        role('handLantern',object('lantern',-11,-.8,22,31)),'spout')
      const rest=hand(true,[[0,35,92],[5.6,36,92],[8.6,46,97],[12,45,94],[17,38,90]],'','guide')
      return armPair(rest,grip)
    }
    const pencil=hand(false,q.reduced?still(93,79,9,d):
      [[0,62,95,-11],[.8,69,84,-12],[1.42,79,77,-6],[2,85,78,-2],[2.7,92,79,7],
       [3.35,91,81,9],[4.6,87,80,7],[6.15,85,78,6],[7.6,92,79,5],[8.9,90,80,4],
       [9.8,90,80,2],[11.6,84,77,4],[12.35,79,77,-4],[13,73,84,-4],[14,65,89,-21],[17,62,95,-13]],'','indicate')
    const ledger=layer('pad',book(id,false),[[0,translate(39,87)],[5,translate(37,84)],[12,translate(37,84)],[17,translate(39,87)]])
    const hold=hand(true,[[0,33,92],[5,31,89],[12,31,89],[17,33,92]],'','page')
    return armPair(hold,pencil,ledger)
  }
  function wave(art,q){
    const t=Math.max(0,q.speakAt-.92),d=t+7,{hand}=duet(art,d)
    const rest=hand(true,[[0,35,94,0],[t+1,38,91,3],[t+2.5,37,91,1],[d,35,94,0]],'','guide')
    const greet=q.kind==='hello'
    const path=greet?[[1.2+t,76,71,-14],[1.65+t,74,69,-36],[2+t,78,70,-4],[2.52+t,75,70,-25]]:
      [[1.42+t,71,79,2],[2.1+t,74,80,22],[2.7+t,72,78,9]]
    const shape=hand(false,q.reduced?still(77,greet?75:83,greet?-12:17,d):[
      [0,63,93,48],[.5+t,64,90,35],...path,[3.8+t,66,90,42],[d,65,94,51]],'','wave')
    return armPair(rest,shape)
  }
  function review(art,q,id){
    const d=15,{layer,hand}=duet(art,d),side=q.side
    // Both close-ups project chest x=100 to the very middle. The neighbours
    // pass the books on different sides of the table. Until t=5 each holds
    // their own cover. Both covers stay on the table during the change.
    const page=(owner,wide)=>book(owner,wide,side,owner===id?q.own:q.other)
    const y=side?98:82,other=side?82:98
    const take=q.close&&!q.reduced&&q.age<15000&&!q.follow
    if(!take){
      const {layer,hand}=duet(art,23,true)
      const pad=layer('pages',page(q.friend,true),[[0,translate(51,82)],[3,translate(51,82)],[12,translate(51,83)],[23,translate(51,82)]])
      const left=hand(true,[[0,31,90],[3,31,90],[12,31,91],[23,31,90]],'','page')
      const right=hand(false,[[0,71,86,-131],[4,71,86,-131],[5.9,68,83,-125],[7,65,76,-118],[8,66,75,-120],
        [10,68,77,-125],[11.4,69,84,-122],[12.7,71,87,-131],[19,71,87,-131],[23,71,86,-131]],'','offer',null,pad)
      const reading=group('data-reading="" style="--beat:'+(15000-q.age-(side?2800:0))+'ms"',armPair(left,right))
      if(!q.close&&!q.reduced&&q.age<9000){
        const hold=armPair(hand(true,still(42,89,0,d),'','page'),hand(false,still(59,88,-92,d),'','offer'),
          pos(51,82,role('giveCover',page(id,false))+role('takeCover',page(q.friend,false))))
        return role('smallTransfer',hold)+role('openPages',reading)
      }
      return reading
    }
    const track=[[0,57,85],[.75,58,84],[1.4,65,y],[3.15,100,y],[4.9,100,y]]
    const back=[[5,100,other],[6.35,100,other],[8.15,55,83],[8.8,51,82]]
    const pad=(tag,art,poses)=>layer(tag,art,poses.map(([t,x,y])=>[t,translate(x,y)]))
    const bound=owner=>'<ellipse rx="9.6" ry="2.6" cy="6.5" fill="#66331858"/>'+
      move('scale(1 .72)',page(owner,false))
    const send=role('giveCover',pad('give',bound(id),track))
    const get=role('takeCover',pad('take',bound(q.friend),back))
    const open=role('openPages',pos(51,82,role('turnPages',page(q.friend,true))))
    const left=hand(true,[[0,37,94],[3,32,96],[5,32,96],[7,35,92],[8.7,44,88],[9.45,32,90],[11.2,31,90],[15,31,90]],'','page')
    const right=hand(false,[...track.slice(0,-1).map(([t,x,y])=>[t,x-6.2,y+3,0]),
      [3.85,94,y+3,0],[4.5,85,y+1,-6],[5.7,85,other+2,-2],[6.35,93.8,other+3,0],
      [8.15,60,87,8],[8.8,57,87,3],[9.5,69,86,-89],[10.3,71,87,-130],
      [11.3,69,83,-119],[12.5,side?65:68,side?75:82,-114],[13.45,side?67:70,side?76:80,-111],[14.4,69,84,-127],[15,71,86,-131]],'','offer',null,open)
    return role('inTrade',armPair(left,right,send+get))+role('afterTrade',review(art,{...q,follow:true},id))
  }
  function draw(art,p){
    const q=p.encounter
    const ink=q.kind==='play'?throwHand(art,q):q.kind==='steps'?steps(art,q,p.id):
      q.kind==='review'?review(art,q,p.id):wave(art,q)
    return group('data-duet="'+q.kind+'" data-member="'+q.side+'" style="--beat:-'+q.age+'ms"',ink)
  }
  const api={current,part,read,draw,object,book,cues}
  if(node)module.exports=api
  else root.BayPeerMotion=api
})(globalThis)
