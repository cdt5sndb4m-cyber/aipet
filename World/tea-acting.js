// The hand closes over the woven grip. The sign hangs from a swivel,
// independent of both the kettle's pitch and the travelling sleeve.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {clip,move,group}=node?require('./puppet'):root.BayPuppet
  const {rig}=node?require('./cookware'):root.BayCookware
  const acting=node?require('./peer-acting'):root.BayPeerActing
  const {voice}=node?require('./peer-motion'):root.BayPeerMotion
  const sheet='<image href="scene-teapot.png" width="1536" height="1024"/>'
  const slots={
    brass:[9,27,828,985,465,90,.048,.03746],
    canopy:[842,25,1519,360,1179,328,.25,.19],
    wood:[847,450,1499,690,1170,575,.051,.0398],
    china:[966,721,1342,991,1151,862,.08,.06244]
  }
  function piece(part){
    const [l,t,r,b,x,y,u,v]=slots[part]
    return move('scale('+u+' '+v+') translate('+-x+' '+-y+')',
      clip('M'+l+' '+t+'H'+r+'V'+b+'H'+l+'Z',sheet))
  }
  const role=(name,pixels)=>group('class="'+name+'"',pixels)
  const rest=t=>[t,0,0,0]
  function prepare(id,h){
    if(!h||!Number.isFinite(h.age)||h.age<0||!['turn','again','meet','wave','nod','listen','pour'].includes(h.part))return null
    const {part}=h,age=Math.min(60000,Math.round(h.age))
    const wave=part==='wave',nod=part==='nod',listen=part==='listen',player=wave||nod||listen
    const again=part==='again',meet=part==='meet',pour=part==='pour'
    const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const q={age,part,kind:wave?'hello':player?'teafriend':'kettle',side:player?0:1,close:true,
      first:true,speakAt:.25,reduced,rain:h.rain===true&&!meet&&!player,back:meet,turn:part==='turn',again}
    if(pour)q.keys=pourKeys
    else if(!wave)q.keys=nod||again?[
      rest(0),[.44,.38,-.15,-.22],[1.01,1.17,.78,1.32],[1.65,.22,.09,.08],
      [2.25,.4,-.12,-.1],[3.2,.58,.11,.19],rest(5.4),rest(9)
    ]:listen?[
      rest(0),[.66,.51,-.15,-.33],[1.62,.27,.09,.21],[2.29,.9,.34,.67],
      [3.45,.77,.07,.22],[4.03,1,.52,.83],[4.67,.19,.03,-.17],
      [5.51,.69,.31,.57],[6.12,.65,.06,.13],[7.23,.46,.02,.04],rest(9)
    ]:[
      rest(0),[.53,-.56,-.16,-.36],[1.18,-.43,.05,.11],[1.92,-1.49,.28,.44],
      [2.24,-1.82,.21,.35],[2.72,-1.28,.07,-.11],[3.48,-.41,-.18,-.28],
      [4.27,-1.08,.27,.46],[4.96,-.44,-.05,.01],[5.65,-.78,.09,.18],
      [6.34,-.48,.2,.36],[7.2,.31,-.11,-.31],[8.14,-.31,.08,.18],rest(9)
    ]
    if(!reduced&&(meet||pour)&&h.line){
      const start=pour?5330:1240,end=Math.min(8910,start+190+Array.from(h.line).length*203)
      q.voice=voice(id,[{id,start,end,text:h.line}],age,q.side)
    }
    q.acting=acting.prepare(q)
    return q
  }
  function label(back){
    const type=back?'明天见':'收摊了'
    const text='<text class="teaType" y="2.17" fill="'+(back?'#16473e':'#752c18')+
      '" stroke="#f8d490" stroke-width=".36" paint-order="stroke" font-size="6.3" font-weight="800" text-anchor="middle" letter-spacing=".28">'+type+'</text>'
    return group('data-tea-face="'+(back?'back':'front')+'"',piece('wood')+text)
  }
  function kettle(q){
    const turn=q.turn&&!q.reduced
    const cord='<path d="M-12.9 -2.7Q-8 -6 -1 -11h2Q7 -6 13 -2.7" stroke="#522c15" fill="none" stroke-width="1.12"/>'+
      '<path d="M-13 -2.8Q-8 -6 -1 -11h2Q7 -6 13 -2.8" stroke="#ffdf88" fill="none" stroke-width=".47"/>'
    const tag=turn?label(false)+label(true):label(q.turn||q.back)
    const neck='<path d="M3 -1Q2 -.4 4.6 3.8T6.2 6" stroke="#653313" fill="none" stroke-width="1.4"/>'+
      '<circle cx="6" cy="5" r="1.42" fill="#ffd56a" stroke="#6e391b" stroke-width=".6"/>'
    const drop=move('translate(6 5)',role('teaPendulum',move('translate(0 11)',role('teaSwivel',tag+cord))))
    return group('data-teapot="'+(turn?'flip':q.turn||q.back?'tomorrow':'closed')+'"',piece('brass')+neck+drop)
  }
  // The pole is behind the shoulder. The segment below the wrist is
  // carried with the grip. Both use (78,78) in the same chest plane.
  function umbrella(){
    const pole='<path d="M.45 1.2 -20 -62" stroke="#552d11" stroke-width="2.5"/>'+
      '<path d="M0 1.2 -20.4 -62" stroke="#ffdf96" stroke-width=".95"/>'
    return role('teaAwning',move('translate(78 78)',pole+move('translate(-24 -52) rotate(-3)',piece('canopy'))))
  }
  const cane='<path d="M0 -2L3 7Q5 12 9 7" fill="none" stroke="#623517" stroke-width="3.2" stroke-linecap="round"/>'+
    '<path d="M0 -2L3 7Q5 12 9 7" fill="none" stroke="#f4b644" stroke-width="1.9" stroke-linecap="round"/>'
  const handle=()=>role('teaHandle',cane)
  function elbow(pose,x,y){
    if(pose==='lantern')return [28.4+(x-31)*.24,50.5+(y-38)*.32]
    if(pose==='ladle')return [33.8+(x-36)*.25,54.9+(y-59)*.19]
    if(pose==='page')return [31+(x-38)*.28,57+(y-59)*.38]
    return [34+(x-38)*.24,56.8+(y-66)*.19]
  }
  // The cup rests on the same wooden counter as the serving hand. The
  // spout stops at a measured point while the drink runs into the rim.
  const pourKeys=[
    rest(0),[.4,-.47,.13,.32],[1.3,-1.19,.21,.62],[2,-1.67,.54,.93],
    [2.92,-1.85,.64,.92],[4.1,-1.39,.31,.65],[4.9,-1.04,-.09,.13],
    [5.58,-.21,-.25,-.31],[6.43,.56,.14,.52],[7.24,.48,.52,.67],
    [7.83,.19,.08,.06],[8.35,-.35,-.09,-.1],rest(9)
  ]
  function runningTea(){
    const a=42*Math.PI/180
    // x=55,y=540 on the enamel sheet, mirrored to pour to the right.
    const x=36.2+19.68*Math.cos(a)-16.857*Math.sin(a)
    const y=58.9+19.68*Math.sin(a)+16.857*Math.cos(a)
    const line='M'+x.toFixed(4)+' '+y.toFixed(4)+'Q43 86.6 43.4 98.2'
    return role('rockStream','<path class="rockJet" d="'+line+'" pathLength="1" stroke="#9c4908" stroke-width="1.92"/>'+
      '<path d="'+line+'" pathLength="1" stroke="#ffbf3e" stroke-width="1.45"/>'+
      '<path d="'+line+'" pathLength="1" stroke="#fff5bc" stroke-width=".45"/>')
  }
  function vessel(){
    const top='<ellipse cx=".15" cy="-4.92" rx="9.91" ry="1.82" fill="#f9dfa3"/>'+
      '<ellipse cx=".15" cy="-4.66" rx="9.7" ry="1.48" fill="#c68038"/>'
    const ripple='<ellipse cx=".16" cy="-4.17" rx="5.2" ry=".84" stroke-width=".48" stroke="#ffdd7c" fill="none"/>'
    const steam=[-3,1,4].map((x,i)=>move('translate('+x+' -5.2)',role('teaCurl curl'+i,
      '<path d="M0 0C-4 -4 3 -8 .3 -12Q-1 -14 0 -16" fill="none" stroke="#fffdf1" stroke-linecap="round" stroke-width=".92"/>'))).join('')
    const shade='<ellipse cx=".4" cy="6.1" rx="14.3" ry="2.5" fill="#47180859"/>'
    return move('translate(-11 -3)',role('teaServeCup',shade+piece('china')+role('teaEmpty',top)+role('teaRipple',ripple)+role('teaVapor',steam)))
  }
  function serve(art,q){
    // A saucer is guided from the side, not held straight out in air.
    const guide=(pose,x,y)=>pose==='page'?[32+(x-39)*.16,54.7+(y-67)*.37]:elbow(pose,x,y)
    const {hand}=rig(art,9,false,guide,q.acting)
    const still=(x,y)=>[[0,x,y,0],[9,x,y,0]]
    const lift=q.reduced?still(21,72):[
      [0,21,72,0],[.36,21,71,-2],[.84,24,65,4],[1.45,31,60,18],
      [1.92,35,58,35],[2.18,36.2,58.9,42],[4.44,36.2,58.9,42],
      [4.79,32,57,26],[5.16,26,62,6],[5.68,21,72,0],
      [6.05,21.24,71.83,.4],[6.36,21,72,0],[9,21,72,0]
    ]
    const bring=q.reduced?still(62,115):[
      [0,63,106,0],[.55,60,105,0],[1.13,55,105,0],[1.72,54.25,105,0],
      [4.84,54.25,105,0],[5.48,54.6,105,0],[5.81,54,103,0],
      [6.56,57,106,0],[7.32,62,115,0],[7.67,62,114.91,0],[9,62,115,0]
    ]
    const pot=hand(true,lift,role('teaPourPot',move('scale(-1 1)',piece('brass'))),'lantern')
    const cup=hand(false,bring,vessel(),'page')
    const wood=art.cutout('wear-service',[7,90,1247,854],50,139,225,102)
    const shade=role('potShade',art.dot(21,104,18,'#33100464',2.8))
    const desk=role('teaWorktop',wood+shade)
    const stage=desk+pot.arm+cup.arm+cup.grip+pot.grip+runningTea()
    return group('data-tea-hands="pour" style="--beat:-'+q.age+'ms"',stage)
  }
  function porter(art,q){
    if(q.part==='pour')return serve(art,q)
    const step=q.walk,d=step?.9:9
    const {hand}=rig(art,d,step||false,elbow,q.acting)
    const still=(x,y,r=0)=>[[0,x,y,r],[d,x,y,r]]
    const lift=q.reduced?still(30,75):step?[
      [0,28,93,4],[.21,30,94,1],[.45,30,93,-3],[.68,27,94,-1],[.9,28,93,4]
    ]:q.again?[
      [0,28,94,3],[1,27,92,-2],[2,29,93,2],[3.9,28,94,-1],[5,27,94,0],[9,28,94,3]
    ]:[
      [0,28,94,3],[.58,26,92,5],[1.19,26,84,-5],[1.74,29,74,3],[2.06,31,72,0],
      ...(q.rain?[[2.27,30,74,-6],[2.53,28,68,8],[2.86,29,71,-3]]:
        [[2.27,31,72,0],[2.58,31,72,-2],[2.99,30,72,1.8]]),
      [3.46,30,72,.3],[4.49,29,73,0],[5.31,30,74,1.2],[6.17,28,77,-2],
      [6.93,27,89,3.4],[7.34,27,94,-1.5],[8.06,28,93,.8],[9,28,94,0]
    ]
    const pot=hand(true,lift,kettle(q),'lantern')
    const other=q.rain?hand(false,still(78,78),handle(),'ladle'):step?
      hand(false,[[0,70,106,-63],[.23,67,104,-52],[.45,68,106,-65],[.68,73,105,-82],[.9,70,106,-63]],'','hang'):
      q.again?hand(false,still(72,106,-70),'','hang'):
      hand(false,q.reduced?still(54,91,-4):[
        [0,72,106,-68],[.85,71,105,-59],[1.45,65,97,-22],[1.78,57,89,-2],
        [2.06,51,88,0],[2.26,51,87.9,0],[2.42,49.6,87,-3],[2.68,56,91,-8],
        [3.19,63,96,-31],[4,70,104,-61],[5.05,72,106,-71],[7,71,105,-64],[9,72,106,-68]
      ],'','page')
    const arms=pot.arm+other.arm+pot.grip+other.grip
    return group('data-tea-hands="'+(q.rain?'rain':'free')+'"'+(step?'':' style="--beat:-'+q.age+'ms"'),arms)
  }
  function restHands(art,q){
    const {hand}=rig(art,9,false,elbow,q.acting)
    const l=hand(true,[[0,29,106,64],[2.2,32,105,57],[5,31,106,65],[9,29,106,64]],'','hang')
    const r=hand(false,[[0,70,106,-65],[3.4,67,103,-53],[5.6,69,105,-59],[9,70,106,-65]],'','hang')
    return group('data-tea-hands="listen" style="--beat:-'+q.age+'ms"',l.arm+r.arm+l.grip+r.grip)
  }
  // Her own kettle goes home with her. The cupboard and stock stay
  // where they are. Put the sign down while brewing, lift it to say hello.
  function counter(back){
    const shadow='<ellipse cx="105" cy="111" rx="36" ry="3" fill="#4728184d"/>'
    const pot=move('translate(91 79) scale(.81 1.035)',back?kettle({back:true}):piece('brass'))
    const cup=move('translate(124 105) scale(.62 .796)',piece('china'))
    return group('data-tea-counter="'+(back?'tomorrow':'ready')+'"',shadow+pot+cup)
  }
  const api={prepare,porter,umbrella,handle,kettle,piece,restHands,counter}
  if(node)module.exports=api
  else root.BayTeaActing=api
})(globalThis)
