// The restaurant clerk handles the batch assigned by fixtures.work.
// A moved ingredient is one continuous layer. Its source, transit and
// destination use the same coordinates as the two jaws of the tongs.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {move,group,clip}=node?require('./puppet'):root.BayPuppet
  const meals=node?require('./meals'):root.BayMeals
  const cells=[
    [24,46,365,334],[400,94,739,311],[770,62,1132,321],[1159,120,1521,258],
    [12,393,372,648],[389,383,745,659],[768,413,1135,629],[1153,427,1526,616],
    [14,724,364,964],[388,701,748,975],[761,750,1135,971],[1161,744,1512,943]
  ]
  function sprite(i,w,h){
    const [x,y,r,b]=cells[i]
    return move('scale('+w/(r-x)+' '+h/(b-y)+') translate('+(-(r+x)/2)+' '+(-(b+y)/2)+')',
      clip('M'+x+' '+y+'H'+r+'V'+b+'H'+x+'Z','<image width="1536" height="1024" href="scene-prep.png"/>'))
  }
  const at=(x,y,pixels)=>move('translate('+x+' '+y+')',pixels)
  const pose=([x,y,a=0],pixels)=>at(x,y,move('rotate('+a+')',pixels))
  const part=(name,body)=>group('data-station-part="'+name+'"',body)
  const transforms=path=>path.map(([t,x,y,a=0])=>[t,'translate('+x+'px,'+y+'px) rotate('+a+'deg)'])
  function clean(m){
    const deep=m.vessel==='bowl',box=m.vessel==='box'
    return part('clean',at(50,deep?89:91,sprite(box?6:deep?5:4,deep?36:40,deep?22:18)))
  }
  // Each sprite is carried by the tips (local origin) while the wrist
  // stays 21 units behind them. Rotation never changes their contact.
  function tongs(hand,path){
    const wrist=path.map(([t,x,y,degrees=0])=>{
      const a=degrees*Math.PI/180
      return [t,x+21*Math.cos(a),y+21*Math.sin(a),degrees]
    })
    return hand(false,wrist,part('tongs',at(-11,0,sprite(3,31,8.1))),'tongs')
  }
  function counter(art,p,{rig,shadow}){
    const {layer,hand}=rig(art,60,false),m=p.meal||meals.ticket('热三明治')
    const n=Math.min(2,p.prep.minute),salad=m.tool==='fork'
    const left=hand(true,[[0,14,92,-29],[8,14,92,-30],[13,18,91,-30],[24,14,93,-28],
      [35,16,93,-28],[45,18,94,-22],[52,16,92,-25],[60,14,92,-29]],'','rest')
    const piece=()=>salad?sprite(9,18,12.5):sprite(8,19,11.9)
    const from=[[40,85,16],[23,90,-14],[35,94,4]],to=[[67,87,-16],[80,90,18],[72,84,-3]]
    const path=[[0,59,78,-9],[6,50,74,-9],[12,...from[n]],[14,...from[n]],
      [17,41,71,-6],[20,51,70,-4],[23,62,74,-8],[26,...to[n]],[27,...to[n]],
      [30,67,74,-6],[34,65,76,-6],[44,65,76,-6],[50,62,78,-4],[60,59,78,-9]]
    const right=tongs(hand,path)
    const boards=shadow(31,98,29)+at(34,92,sprite(7,64,26))+
      shadow(74,99,18,2)+at(24,0,clean(m))
    const resting=from.map((a,i)=>i===n?'':pose(i<n?to[i]:a,piece())).join('')
    const carried=[[0,...from[n]],...path.slice(3,8),[60,...to[n]]]
    const rim=salad?clip('M53 89Q73 101 95 89V104H53Z',at(24,0,clean(m))):''
    return boards+left.arm+right.arm+resting+layer('portion',piece(),transforms(carried))+
      rim+left.grip+right.grip
  }
  function grill(art,p,{rig,shadow,steam}){
    const {layer,hand}=rig(art,60,false)
    const {step,minute}=p.prep,first=step==='prep',last=step==='finish'
    const corn=p.meal?.index===12
    const piece=()=>corn?sprite(11,19,10):sprite(10,22,11)
    const source=[[75,88,-7],[90,89,9],[82,81,10]]
    const grate=[[34,74,-5],[54,76,9],[44,84,-6]]
    const right=[[0,59,71,-7]],items=[]
    for(let i=0;i<3;i++){
      const start=first?source[i]:grate[i],end=last?source[i]:grate[i],t=i*18
      if(first||last||i===minute%3){
        const middle=first||last?[60,64,0]:[start[0],start[1]-8,16]
        const path=[[t+3,...start],[t+4,...start],[t+7,...middle],[t+10,...end],[t+11,...end]]
        right.push(...path)
        const turn=first||last?[]:[[t+6,.32],[t+6.45,.1],[t+7.4,.95]]
        const food=turn.length?layer('flip',piece(),[[0,1],[t+5,1],...turn,[t+9,1],[60,1]]
          .map(([time,h])=>[time,'scaleY('+h+')'])):piece()
        items.push(layer('grill'+i,food,transforms([[0,...start],...path,[60,...end]])))
      }else items.push(pose(start,piece()))
    }
    right.push([57,58,69,-5],[60,59,71,-7])
    const tool=tongs(hand,right)
    const left=hand(true,[[0,5,90,-32],[5,5,90,-32],[10,4,94,-23],[22,4,94,-23],
      [24,6,91,-29],[29,6,91,-29],[44,4,93,-26],[60,5,90,-32]],'','rest')
    const fire=part('grill',shadow(44,109,31)+at(44,88,sprite(2,57,41)))
    const plate=first?at(86,90,sprite(7,48,24)):last?at(34,-2,clean(p.meal)):''
    return tool.arm+left.arm+fire+plate+items.join('')+steam(44,74)+tool.grip+left.grip
  }
  function steamer(art,p,{rig,shadow,stove,steam}){
    const {layer,hand}=rig(art,60,false)
    const {minute,step}=p.prep,first=step==='prep',last=step==='finish'
    // Load the whole plate, put the lid on, vent once halfway, lift
    // the lid and remove that same plate at the end of the batch.
    const open=[-6,90,0],closed=[48,67,0],inPot=[48,71,0],out=[88,92,0]
    const lidIn=[[0,...open],[31,...open],[35,-2,65,-8],[39,16,57,-13],[43,40,59,-7],
      [48,...closed],[60,...closed]]
    const dishIn=[[0,...out],[5,...out],[11,81,70,0],[16,69,61,0],
      [21,48,60,0],[25,...inPot],[60,...inPot]]
    const reverse=path=>[...path].reverse().map(([t,...q])=>[60-t,...q])
    const rest=[[0,...closed],[60,...closed]]
    const vent=[[0,...closed],[18,...closed],[21,39,59,-6],[24,8,54,-16],[29,8,54,-16],
      [32,39,59,-7],[35,...closed],[60,...closed]]
    const lift=minute===2
    const lid=first?lidIn:last?reverse(lidIn):lift?vent:rest
    const plate=first?dishIn:last?reverse(dishIn):[[0,...inPot],[60,...inPot]]
    const side=dx=>dishIn.slice(0,-1).map(([t,x,y])=>[t,x+dx,y+1,dx>0?24:-24])
    const l=[...side(-17),[28,19,85,-21],...lidIn.slice(1,6),[51,29,65,-12],[55,13,89,-17],[60,13,89,-17]]
    const r=[...side(17),[31,77,85,23],[34,84,92,30],[60,84,92,30]]
    const left=hand(true,first?l:last?reverse(l):lift?[[0,13,89,-17],[10,13,89,-17],[15,29,66,-9],
      ...vent.slice(1,-1),[39,26,67,-15],[43,13,89,-17],[60,13,89,-17]]:
      [[0,13,89,-17],[11,13,89,-17],[14,12,85,-14],[20,13,90,-19],[49,13,90,-19],[60,13,89,-17]],'','bamboo')
    const right=hand(false,first?r:last?reverse(r):[[0,84,92,30],[12,84,92,30],[17,79,93,25],
      [29,79,93,25],[38,84,91,30],[60,84,92,30]],'',first||last?'carry':'rest')
    const basket=at(48,78,sprite(0,56,32))
    const dish=move('scale(1 .87) translate(-50 -89)',meals.plate(p.meal))
    const top=part('bamboo-lid',at(0,6.75,sprite(1,58,25.5)))
    const rear=first||last?shadow(88,100,21,2)+shadow(-6,106,26,3):''
    return rear+left.arm+right.arm+at(-12,0,stove(!last))+part('steamer',basket)+
      layer('fish',dish,transforms(plate))+
      clip('M21 73Q47 93 75 73V97H21Z',at(48,78,sprite(0,56,32)))+
      layer('lid',top,transforms(lid))+steam(48,66)+left.grip+right.grip
  }
  const api={counter,grill,steamer,clean}
  if(node)module.exports=api
  else root.BayPrep=api
})(globalThis)
