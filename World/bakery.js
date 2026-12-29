// One loaf on the workbench. The production clock owns every change of
// stage, even if the room is closed or opened halfway through a shift.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {group,move,clip}=node?require('./puppet'):root.BayPuppet
  const cells={
    board:[14,70,500,304],dough:[545,57,980,309],loaf:[1039,64,1516,301],
    oven:[36,361,478,668],pad:[553,351,980,649],pencil:[1033,482,1519,535],
    cup:[33,722,461,1004],cloth:[513,709,1004,1012],saucer:[1035,747,1519,974]
  }
  const dough={
    ropes:[12,92,480,254],fold:[522,99,990,257],raw:[1041,85,1514,265],
    dial:[105,345,402,677],sandwich:[492,380,1014,652],
    crust:[1045,395,1263,631],crumb:[1264,399,1510,637],
    study:[10,764,489,959],moons:[522,776,995,949],recipe:[1050,735,1508,971]
  }
  function part(key,x,y,w,h){
    const food=Object.hasOwn(dough,key)
    const [l,t,r,b]=(food?dough:cells)[key]
    return group('data-bakery-part="'+key+'" transform="translate('+x+' '+y+') scale('+w/(r-l)+' '+h/(b-t)+') translate('+-l+' '+-t+')"',
      clip('M'+l+' '+t+'H'+r+'V'+b+'H'+l+'Z','<image href="scene-'+(food?'dough':'bakery')+'.png" width="1536" height="1024"/>'))
  }
  const at=(x,y,html)=>move('translate('+x+' '+y+')',html)
  const oval=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>'
  const shadow=(x,y,w,h)=>oval(x,y,w,h,'#4b240f54')
  const step={mix:['knead',6],braid:['knead',4],proof:['write',13,18],oven:['oven',10],plate:['plate',2]}
  function read(state){
    const b=state.bake
    if(state.site!=='boli92'||state.spot!=='bench'||typeof b?.step!=='string'||!Object.hasOwn(step,b.step))return null
    const [task,...times]=step[b.step]
    if(state.task!==task||!times.includes(b.span)||!Number.isInteger(b.minute)||b.minute<0||b.minute>=b.span)return null
    const ms=Number.isFinite(state.subminute)?state.subminute:Date.now()%60000
    const age=b.minute*60000+Math.min(59999,Math.max(0,Math.round(ms)))
    // Keep the ingredients, proofing height and colour stable within
    // a game minute. Only the hands interpolate between minute ticks.
    return {step:b.step,age,span:b.span,progress:b.minute/(b.span-1)}
  }
  const board=()=>shadow(50,96,38,4)+part('board',9,74,82,28)
  const loaf=()=>part('loaf',23,69,54,22)
  function sample(task){
    if(task==='oven')return toaster(.65)
    return board()+(task==='plate'?loaf():part('dough',27,72,46,21))
  }
  // Palm contact is in the baker's chest space, the elbow in figure space.
  // Keep the shoulders attached when reaching into the middle of the board.
  const elbow=(pose,x,y)=>[28+(x-32)*.41,52+(y-54)*.42]
  const arms=(left,right,prop='')=>left.arm+right.arm+prop+left.grip+right.grip
  const xy=(x,y)=>'translate('+x+'px,'+y+'px)'
  const times=([t,x,y])=>[t,xy(x,y)]
  const reduce=()=>!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  function mix(art,rig){
    // Two separate pushes and a fold. The heel of each palm compresses
    // the dough before it rebounds. Neither shoulder scales with the loaf.
    const {hand,layer}=rig(art,9,true,elbow)
    const left=hand(true,[[0,38,81],[.44,40,83,3],[1.1,44,87,5],[1.4,44,87,4],[1.94,38,81],
      [2.67,36,81,-4],[3.52,40,84],[4.14,34,86,7],[4.76,40,79],[5.18,44,80,-8],
      [5.95,41,87,4],[6.36,41,87,6],[7.22,35,80],[8.1,31,79,11],[9,38,81]],'','sort')
    const right=hand(false,[[0,62,81],[.69,64,82],[1.1,62,83],[1.5,60,81,5],
      [1.91,59,82],[2.54,55,87,-5],[2.77,55,87,-6],[3.53,63,84],[4.14,66,86,-7],
      [4.87,57,81],[5.18,55,80,9],[5.95,58,87,-5],[6.36,58,87,-5],[7,64,81],
      [8.02,68,78,-13],[9,62,81]],'','sort')
    const press=[[0,1,1],[.44,1.02,.93],[1.1,1.09,.75],[1.4,1.1,.74],[1.94,1,.95],
      [2.54,1.1,.73],[2.77,1.12,.74],[3.52,1.01,.96],[4.14,1.07,.86],[5.18,.85,1.13],
      [5.95,1.15,.68],[6.36,1.14,.7],[7.22,1.03,.93],[8.1,1,1],[9,1,1]]
    const soft=layer('press',group('class="bay-dough"',part('dough',-23,-21,46,22)),
      press.map(([t,w,h])=>[t,xy(50,93)+' scale('+w+','+h+')']))
    const dust=Array.from({length:12},(_,i)=>oval(24+(i*11)%53,81+(i*7)%16,.42+(i%5)*.18,.56,'#fff6dfa8')).join('')
    return board()+dust+shadow(50,91,22,3)+soft+arms(left,right)
  }
  // The braid already finished remains on the left of the board. The
  // loose ends shorten as the hands successively cross the three strands.
  function braid(art,rig,b){
    const {hand}=rig(art,12,true,elbow)
    const x=31+30*b.progress
    const ropes=part('ropes',22,74,56,18)
    const folded=b.progress===0?ropes:b.progress===1?part('raw',22,74,56,18):part('fold',22,74,56,18)
    const left=hand(true,[[0,x-4,84],[2,x-3,79],[3.3,x+1,82],[4.7,x-4,85],[6.4,x-4,86],
      [8,x,84],[9.5,x-2,83],[10.6,x-5,84],[12,x-4,84]],'','guide')
    const right=hand(false,[[0,x+10,80],[1.4,x+4,78],[2.7,x+5,85],[3.7,x+3,85],
      [5.4,x+12,82],[6.4,x+11,89],[7.6,x+3,84],[8.8,x+3,79],[10.6,x+10,78],[12,x+10,80]],'','set')
    return board()+shadow(50,90,27,3)+folded+arms(left,right)
  }
  const pencil=()=>move('translate(-8 8) rotate(-45)',part('pencil',-.35,-1.42,29,2.84))
  function proof(art,rig,b){
    const {hand}=rig(art,16,true,elbow)
    const h=10+7*b.progress
    const dough=part('raw',13,94-h,36,h)
    const slip=part('pad',51,73,37,27)
    const dial=at(13,96,part('dial',-8.5,-10.75,17,17)+
      move('rotate('+Math.round(b.progress*340)+')','<path d="M0 1V-4.6" stroke="#a32d1c" stroke-width="1.1"/>')+
      oval(0,0,.89,.89,'#593739'))
    const watch=hand(true,[[0,26,90],[3,21,88],[4.4,14,86],[5.62,14,86],[7.2,26,89],
      [9.4,32,92],[14,30,92],[16,23,90]],'','guide')
    const write=hand(false,[[0,80,77],[2.5,74,80],[4,78,78],[7,79,79],
      [8,70,78],[8.6,72,81],[9.2,73,78],[10.3,79,81],[11.4,81,80],[13,85,80],
      [14,82,78],[16,80,77]],pencil(),'pick')
    const rows=Array.from({length:1+Math.floor(2*b.progress)},(_,i)=>'<path d="M58 '+(83+4*i)+
      'l.7 1 .8 -2 .7 1h2m2 0h1m1 0h1.6m2.2 0q1 -1.8 1.8 .2q1 2 2.3 -.4h3" stroke="#7f534e" stroke-width=".63" fill="none"/>').join('')
    return board()+shadow(31,91,15,2)+dough+slip+rows+arms(watch,write,dial)
  }
  function toaster(progress){
    const h=9.2+4*progress
    const glass=part('raw',22,90-h,43,h)+group('opacity="'+progress.toFixed(3)+'"',part('loaf',22,90-h,43,h))
    const wick=group('class="bay-wick"',oval(43,91.5,17,1.25,'#ffdc55b8')+oval(43,91,21,2.6,'#ff91024d'))
    return shadow(50,99,39,4)+part('oven',10,67,80,34)+glass+wick+
      '<path d="M22 92L35 76H41L28 92M49 92L62 76H63L51 92Z" fill="#fff7e429"/>'
  }
  function oven(art,rig,b){
    // One glance at the timer, once, when the oven comes on. The other
    // hand waits on the counter, clear of the glass.
    const {hand}=rig(art,12,false,elbow)
    const left=hand(true,[[0,13,96],[1.7,12,95],[5,10,97],[9,12,97],[12,13,97]],'','sort')
    const timer=hand(false,reduce()?[[0,89,96],[12,89,96]]:[
      [0,89,96],[1.24,90,88],[2.1,81,81],[2.67,81,81,8],[3.38,81,81,-22],
      [4.32,85,79,-5],[6.8,90,93],[8.3,91,96],[12,89,96]],'','set')
    return left.arm+toaster(b.progress)+timer.arm+left.grip+timer.grip
  }
  function plate(art,rig){
    const {hand,layer}=rig(art,16,false,elbow)
    // Move the board and both grips together, then leave the same loaf
    // on the counter. Reopening a minute later never lifts it again.
    const path=reduce()?[[0,0,0],[16,0,0]]:[[0,-4,-8],[1,-4,-8],[2.4,-2,-9],[4.2,1,-7],[5.9,1,-3],[7,0,0],[8.5,0,0]]
    const carry=(left,x)=>hand(left,[...path.map(([t,u,v])=>[t,x+u,92+v]),
      ...(!reduce()?[[10,x,95],[11.4,left?10:90,95],[13.5,left?14:86,91],[16,left?16:84,96]]:[])],'','tray')
    // CSS falls back to the initial pose after the last keyframe. Pin
    // the board through the end while both palms release their grip.
    const track=path.map(times)
    if(track.at(-1)[0]<16)track.push([16,xy(0,0)])
    const boardArt=layer('board',board()+shadow(50,89,24,3)+loaf(),track)
    const steam=group('class="bay-steam"','<path d="M40 70q-5-5 0-11M55 66q6-6 2-10" fill="none" stroke="#fff5deb0" stroke-width="1.2" stroke-linecap="round"/>')
    return group('class="bay-crate"',arms(carry(true,14),carry(false,86),boardArt)+steam)
  }
  const steps={mix,braid,proof,oven,plate}
  function draw(art,rig,b){
    return group('data-baking="'+b.step+'" data-bake-span="'+b.span+'"',steps[b.step](art,rig,b))
  }
  const api={read,draw,sample,part,pencil}
  if(node)module.exports=api
  else root.BayBakery=api
})(globalThis)
