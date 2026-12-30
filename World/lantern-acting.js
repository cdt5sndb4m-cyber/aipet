// One arc at the window, seen from the desk and from the distant sea
// wall. Times below are seconds into the crossing, not the time elapsed
// since a viewer opened a panel or selected a different camera.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {group,move}=node?require('./puppet'):root.BayPuppet
  const {rig}=node?require('./cookware'):root.BayCookware
  const acting=node?require('./peer-acting'):root.BayPeerActing
  const {gripArt}=node?require('./hands'):root.BayHands
  const {object,voice,sequence}=node?require('./peer-motion'):root.BayPeerMotion
  const tea=node?require('./tea-acting'):root.BayTeaActing
  const rest=t=>[t,0,0,0]
  const lift=[
    [0,32,90,0],[3.34,30,89,1.5],[5.92,31,88,-2],[6.54,30,90,0],
    [7.25,26,81,2],[7.94,21,65,-2],[8.36,20,60,1.2],
    [8.64,17,59,4],[8.95,20,58,7],[9.38,29,58,2],[9.63,30,59,-5],
    [9.91,25,59,-9],[10.33,16,59,-3],[10.57,16,58,5],
    [10.94,24,58,9],[11.25,30,58,3],[11.51,28,59,-6],
    [11.91,19,59,-5],[12.16,18,59,2],[12.52,22,60,4],
    [13.05,23,60,-2.5],[13.44,22,60,.9],[14.03,22,61,0],
    [15.3,23,62,.5],[16.86,24,65,-.6],[19,23,65,0]
  ]
  const beam=[
    rest(0),[2.3,.51,.1,-.2],[4.3,.16,.24,.6],[6.28,-.29,.45,.7],
    [7.7,-1.5,.37,.66],[8.66,-1.88,-.18,.31],[9.65,-.48,-.27,-.28],
    [10.51,-1.52,-.38,-.09],[11.34,-.6,-.24,-.26],[12.23,-1.31,-.16,.09],
    [13.55,-.47,.25,.76],[14.4,.02,-.02,.12],[16.51,-.28,.16,.51],rest(19)
  ]
  const shore=[
    rest(0),[.65,.38,-.13,-.36],[1.45,.87,-.19,-.77],[2.23,1.32,-.21,-.34],
    [3.08,.18,.09,.32],[3.97,.6,.03,-.16],[5.08,.82,.31,.57],
    [5.64,.41,.06,.17],[7.1,.12,-.13,-.19],rest(9)
  ]
  function prepare(id,h){
    if(!h||!Number.isFinite(h.age)||h.age<0||!['watch','shore','answer'].includes(h.part))return null
    const watch=h.part==='watch',age=Math.min(60000,Math.round(h.age))
    const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const q={kind:'seawall',side:watch?1:0,age,part:h.part,close:true,
      reduced,keys:watch?beam:shore,back:!!h.turned,rain:!watch&&!!h.rain}
    q.passing=!!h.passing
    q.wait=q.part==='answer'?Math.min(age,Math.max(0,h.answerAt||0)):0
    if(h.line&&!reduced){
      const start=(watch?h.looked||0:q.wait)+470
      const end=Math.min(60000,start+220+Array.from(h.line).length*206)
      if(end-start>400)q.voice=voice(id,[{id,start,end,text:h.line}],age,q.side)
    }
    q.acting=acting.prepare(q)
    return q
  }
  let serial=0
  function star(){
    const id='window-light-'+(++serial)
    const shine='<defs><radialGradient id="'+id+'"><stop stop-color="#fff9ba" stop-opacity=".78"/>'+
      '<stop offset=".46" stop-color="#ffc450" stop-opacity=".31"/>'+
      '<stop offset="1" stop-color="#ffb749" stop-opacity="0"/></radialGradient></defs>'+
      '<circle class="signalLight" cx="0" cy="19.1" r="28" fill="url(#'+id+')"/>'
    return group('data-star-grip=""',shine+object('lantern',-11,-.8,22,31))
  }
  function guide(pose,x,y){
    if(pose==='lantern')return [27.6+(x-30)*.3,50.9+(y-38)*.34]
    if(pose==='indicate')return [31.4+(x-34)*.26,54.1+(y-56)*.25]
    return [34+(x-38)*.24,56.8+(y-66)*.19]
  }
  // The canopy sits behind the head. Its lower grip is in front of
  // the fingers. Drive them from the same moving point in chest space.
  const raise=[
    [0,78,78,0],[.56,77.5,79,-.65],[1.41,79,73,1.9],[1.87,80,69,3.7],
    [2.32,80,70,2.6],[3.7,79,71,2.25],[4.7,78,71.6,-.25],[5.26,79,72,1.7],
    [6.75,78,79,-.7],[7.53,78,77,.4],[9,78,78,0]
  ]
  function canopy(art,q){
    if(q.reduced)return tea.umbrella()
    const part=rig(art,9,false).follow('canopy',move('translate(-78 -78)',tea.umbrella()),raise)
    return group('style="--beat:-'+q.age+'ms"',part)
  }
  // A hand has two clocks. The feet decide which way it swings at
  // rest, while the conversation decides when to interrupt that swing.
  // A full cycle of the resting gait follows each one-off action.
  const step=.9,quarter=step/4
  const free=[[0,69,106,61],[quarter,66.4,102,87],[2*quarter,69.3,106,62],[3*quarter,72.2,103,48],[step,69,106,61]]
  const kettle=[[0,28,93,1],[quarter,27.4,92,3],[2*quarter,29,93,0],[3*quarter,30.7,91,-3],[step,28,93,1]]
  const point=[[.55,71,104,56],[1,75,95,22],[1.44,81,77,-18],
    [1.92,85,66,-31],[2.35,86,66,-29],[3.18,83,71,-23],[3.95,80,82,5],[4.4,73,98,35]]
  const answer=[[.51,28,94,-1],[1.01,24,84,3],[1.64,26,72,-4],
    [1.94,29,69,3],[2.19,30,71,-2],[2.6,29,71,.8],[3.45,28,72,.3],
    [4.37,27,77,-2],[5.07,29,89,1.7],[5.65,30,93,-1]]
  const wave=[[.34,71,98,100],[.68,69,84,40],[1.2,76,71,-14],[1.65,74,69,-36],
    [2,78,70,-4],[2.52,75,70,-25],[3.12,70,81,33],[3.64,73,96,108]]
  function arm(art,q,clock,left,clip,tool=''){
    const pot=!!tool,offset=pot?q.wait:0,age=q.age-offset
    const reach=clip===wave?'wave':clip===point?'indicate':''
    const down=clip===wave?'lower':'aimDown'
    const pose=pot?'lantern':left?'hang':reach||down
    const gait=pot?kettle:free.map(([t,x,y,a])=>left?[t,100-x,y,164-a]:[t,x,y,a+(clip===wave?80:0)])
    const lag=left&&!pot?450:0
    const phase=(((clock-age+lag)%900)+900)%900/1000
    const stepAt=t=>acting.at(gait,(t+phase)%step)
    const wrap=(pair,beat)=>{
      const stamp=p=>group('style="--beat:-'+beat+'ms"',p)
      return {arm:stamp(pair.arm),grip:stamp(pair.grip)}
    }
    if(q.reduced){
      const xy=clip===answer?[29,74]:clip===point?[83,71,-31]:clip===wave?[77,75,-12]:gait[0].slice(1)
      return rig(art,9,false,guide).hand(left,[[0,...xy],[9,...xy]],tool,pose)
    }
    if(!clip||age>=9900){
      const rest=rig(art,step,true,guide).hand(left,gait,tool,reach?down:pose)
      return wrap(rest,clock+lag)
    }
    const track=[[0,...stepAt(0)],...clip]
    const next=Math.ceil((track.at(-1)[0]+.42+phase)/quarter)
    const reset=Math.ceil((9+phase)/step)*4
    const span=reset*quarter-phase
    for(let i=next;i<=reset+4;i++)track.push([i*quarter-phase,...gait[i%4].slice(1)])
    const change=reach?palm=>{
      const loose=()=>gripArt(art,false,down).palm
      return sequence(span,[[0,loose()],[clip===wave?.7:1.17,palm],[clip===wave?3.26:4.05,loose()]])
    }:null
    let body=q.acting
    if(body&&offset){
      const at=offset/1000
      body={anchor:t=>q.acting.anchor(t+at),fill(joints){
        for(const row of joints)row[0]+=at
        q.acting.fill(joints)
        for(const row of joints)row[0]-=at
      }}
    }
    return wrap(rig(art,span,false,guide,body,step).hand(left,track,tool,pose,change),age)
  }
  function draw(art,q,clock){
    const watch=q.part==='watch',player=q.kind!=='seawall'
    const d=watch?19:9,{hand}=rig(art,d,false,guide,q.acting)
    const hold=(x,y,a=0)=>[[0,x,y,a],[d,x,y,a]]
    const left=watch?hand(true,q.reduced?hold(22,61):lift,star(),'lantern'):
      player?arm(art,q,clock,true):arm(art,q,clock,true,q.part==='answer'?answer:null,tea.kettle(q))
    const right=watch?hand(false,hold(69,105,-65),'','hang'):
      q.rain?hand(false,q.reduced?hold(78,78):raise,tea.handle(),'ladle'):
      arm(art,q,clock,false,player?(q.part==='wave'?wave:null):q.passing?null:point)
    const kind=player?'data-tea-hands':'data-sea-hands'
    return group(kind+'="'+q.part+'" style="--beat:-'+q.age+'ms"',left.arm+right.arm+right.grip+left.grip)
  }
  const api={prepare,draw,star,canopy}
  if(node)module.exports=api
  else root.BayLanternActing=api
})(globalThis)
