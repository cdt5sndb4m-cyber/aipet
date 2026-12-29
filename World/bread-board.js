// Two minutes from the hot board to the shelf. Every grip and its food
// follow one path. The production job, not this drawing, posts the sale.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {move,group}=node?require('./puppet'):root.BayPuppet
  const {gripArt}=node?require('./hands'):root.BayHands
  const trail=(keys,x=0,y=0)=>keys.map(([t,u,v])=>[t,u+x,v+y])
  const pin=([t,x,y])=>[t,'translate('+x+'px,'+y+'px)']
  const still=([,x,y])=>[[0,x,y],[120,x,y]]
  const focus=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  // Register an open palm, gripping hand and pointing fingers to the
  // same two pins. Changing the grip must never move a cuff or a tool.
  function hands(art,left,layer,marks){
    const base=gripArt(art,left,'tray')
    const [,u,v]=base.wrist([0,0,0])
    return marks.map(([t,pose],i)=>{
      const palm=gripArt(art,left,pose),[,x,y]=palm.wrist([0,0,0])
      const scale=Math.hypot(u,v)/Math.hypot(x,y)
      const turn=(Math.atan2(v,u)-Math.atan2(y,x))*180/Math.PI
      const until=marks[i+1]?.[0]??120
      const frames=[[t,'scale(1)'],[until,until<120?'scale(0)':'scale(1)']]
      if(t)frames.unshift([0,'scale(0)'])
      if(until<120)frames.push([120,'scale(0)'])
      return layer('palm',move('rotate('+turn+') scale('+scale+')',palm.palm),frames)
    }).join('')
  }
  function draw(art,rig,b,kit){
    const {board,part,bread,shadow,elbow}=kit
    const {hand,layer}=rig(art,120,false,elbow)
    const quiet=focus()
    const carry=[[0,-4,-8],[1,-4,-8],[2.4,-2,-9],[4.2,1,-7],[5.9,1,-3],[7,0,0],[8.5,0,0]]
    const settle=[...carry,[120,0,0]]
    // Short strokes, a pause to change the angle, then finish the cut.
    const slice=[[14,77,98],[14.7,77,98],[16,87,94],[16.7,89,87],[17.8,82,86],
      [18.3,78,86.2],[18.9,84,86.6],[19.4,76,86.8],[20.12,82,87],[20.7,75,87.1],
      [21.2,82,87],[21.82,73,87.1],[22.4,81,87.3],[23,74,87.6],[24.1,84,87.8],
      [25.6,88,87],[26.9,86,87],[28.1,81,86.5],[28.72,76,86.2],[29.24,83,86.5],
      [29.83,75,86.7],[30.45,81,87],[31,72,87],[31.6,80,87.6],[32.1,72,88],
      [33,84,87.8],[34.1,94,89],[35.4,92,94],[37.1,77,98],[42,77,98]]
    // Set the crown behind the cut crumb. This pose spans a real minute
    // boundary, even after closing the door and coming back.
    const open=[[46,50,88],[47.2,50,87],[48,49,82],[49.3,47,75],[50.8,48,73],
      [52,48,73],[53.1,50,72],[54,51,75],[55.4,50,75],[58,50,75]]
    const green=[[62,-10,93],[63,-9,93],[63.85,-6,87],[64.7,14,82],[65.48,37,82],
      [66.2,48,84],[67.3,51,88],[68,50,89],[69.3,50,89],[70,49,88],[71,51,89],[71.8,50,89],[73.5,50,89]]
    const gold=[[74,110,93],[75,108,91],[76.2,99,83],[77.25,76,80],[78.4,55,80],
      [79.2,49,84],[80.1,50,86],[81.6,50,86],[82.3,51,85],[83.7,50,86],[86,50,86]]
    const cover=[[89,50,75],[90.6,50,72],[91.5,51,71],[92.4,51,76],[93.6,50,81],
      [94.8,50,82],[95.5,50,82],[96.7,50,81],[97.6,50,82],[99,50,82],[101,50,81.5],[102,50,81.5]]
    const blade=[[0,77,98],...slice,[120,77,98]]
    const cap=[[0,50,88],...open,...cover,[120,50,81.5]]
    const leaves=[[0,-10,93],...green,[120,50,89]]
    const patty=[[0,110,93],...gold,[120,50,86]]
    const paused=keys=>still(keys.filter(([t])=>t<=(b.progress?120:58)).at(-1))
    const lift=(role,pixels,keys)=>layer(role,pixels,(quiet?paused(keys):keys).map(pin))
    const plates=[-10,110].map(x=>shadow(x,96,24,3)+part('oval',x-24,86,48,13)).join('')
    const bottom=bread('heel',b.taste,25,85,50,9)
    const top=bread('crown',b.taste,-27,-14.6,54,15.6)
    const plank=lift('board',board()+shadow(50,92,25,2.7)+bottom,settle)
    const knife=lift('blade',part('blade',-49,-2.7,58,5.4),
      [...carry.map(([t,x,y])=>[t,x+77,y+98]),...blade.slice(1)])
    const salad=lift('lettuce',part('lettuce',-23,-6,46,9.5),leaves)
    const filling=lift('vegetable',part('vegetable',-23.5,-6,47,9),patty)
    const lid=lift('crown',top,[...carry.map(([t,x,y])=>[t,x+50,y+88]),...cap.slice(1)])
    function grip(left){
      const edge=left?-19:19
      const hold=keys=>trail(keys,edge,-3).map(k=>[...k,left?8:-8])
      const fold=left?[[59.4,22,81,24],...trail(green,13,-1).map(k=>[...k,18]),
        [75,47,85,7],[76.5,31,86,20],[80.7,28,89,28],[82,30,87,23],[86,27,86,22]]:
        [[60,79,84,-19],[64.5,77,89,-26],[68,73,88,-20],[71.5,71,87,-25],
          ...trail(gold,-13,-1).map(k=>[...k,-21])]
      const cut=left?[[11,18,88,10],[14,26,82,19],[17,34,77,29],[23,35,77,31],[25,32,76,24],
        [27,36,77,35],[32,36,77,35],[36,37,77,32],[39,36,78,21],[41,31,78,14],[43,29,82,11]]:
        [[11.5,91,96,-15],...slice.map(k=>[...k,-35])]
      const rest=left?[[105,28,87],[107,20,87],[110,21,82],[114,20,81],[120,18,81]]:
        [[105,77,84],[109,79,86],[111,83,81],[118,82,83],[120,82,82]]
      const track=[...trail(carry,left?14:86,92),...cut,...hold(open),...fold,...hold(cover),...rest]
      const cues=left?[[0,'tray'],[12,'sort'],[44,'rim'],[60,'guide'],[87,'tray'],[106,'sort']]:
        [[0,'tray'],[12.5,'tongs'],[43,'rim'],[61,'guide'],[87,'tray'],[106,'sort']]
      const pose=quiet?paused(track):track
      return hand(left,pose,'','tray',()=>hands(art,left,layer,quiet?[[0,'sort']]:cues))
    }
    const left=grip(true),right=grip(false)
    const toast=group('data-sandwich="assembly"',salad+filling+knife+lid)
    const steam=quiet?'':group('class="freshRoll"',group('class="bay-steam"',
      '<path d="M40 70q-5-5 0-11M55 66q6-6 2-10" fill="none" stroke="#fff5deb0" stroke-width="1.2" stroke-linecap="round"/>'))
    return group('data-bread-board=""',plates+plank+toast+steam+left.arm+right.arm+left.grip+right.grip)
  }
  const api={draw}
  if(node)module.exports=api
  else root.BayBreadBoard=api
})(globalThis)
