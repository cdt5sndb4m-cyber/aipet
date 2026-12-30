// 道具的支点、手心和灶面使用胸前同一套坐标。镜像、放大和换装都在这层之外。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const P=node?require('./puppet'):root.BayPuppet
  const M=node?require('./meals'):root.BayMeals
  const stations=node?require('./prep'):root.BayPrep
  const {gripArt,forearm}=node?require('./hands'):root.BayHands
  const {move,clip,group}=P
  const g=(name,body)=>group('class="'+name+'"',body)
  const at=(x,y,body)=>move('translate('+x+' '+y+')',body)
  const shadow=(x,y,w,h=3)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="#46180e40"/>'
  const cells={pan:[17,122,614,345],burner:[55,449,588,802],pot:[636,861,1219,1222],
    kettle:[675,28,1216,398],cup:[691,472,1182,796],ladle:[43,838,589,1232]}
  function part(key,x,y,w,h){
    const [l,t,r,b]=cells[key]
    return group('data-cookware="'+key+'" transform="translate('+x+' '+y+') scale('+w/(r-l)+' '+h/(b-t)+') translate('+-l+' '+-t+')"',
      clip('M'+l+' '+t+'H'+r+'V'+b+'H'+l+'Z','<image href="scene-cookware.png" width="1254" height="1254"/>'))
  }
  function steam(x,y){
    const curl='<path d="M0 0C-5 -6 6 -11 0 -16" stroke="#fffcef" stroke-width="1.5" stroke-linecap="round" fill="none"/>'
    return at(x,y,[0,1,2].map(i=>at(i*9-9,i%2?-2:0,g('kitchenSteam steam'+i,curl))).join(''))
  }
  function stove(lit){
    const fire=lit?'<g class="kitchenFire">'+[47,50,53,56,59,62,65,68,71,74].map(x=>at(x,94,
      '<path d="M-1.5 0Q-1.3 -1.6 .2 -4.4Q.65 -1.8 1.5 0Q.1 .44 -1.5 0Z" fill="#409aff"/>'+
      '<path d="M-.92 0Q-.6 -.9 0 -2.3L.86 0Z" fill="#e2feff"/>')).join('')+'</g>':''
    return shadow(60,113,32,4)+part('burner',29,86,62,30)+fire
  }
  const soupPot=()=>part('pot',29,65.7,62,28)
  const mug=(x,y)=>at(x,y,shadow(0,10,11,1.9)+part('cup',-10.59,-2.1,22.6,13.6))
  const kettle=()=>part('kettle',-5,-10.5,41,21.8)
  function idle(kind){
    if(kind==='brew')return at(28,91,shadow(15,11,20)+kettle())+mug(76,92)
    return stove(false)+soupPot()
  }
  const round=n=>Math.round(n*1000)/1000
  let next=0
  // Make two independent arm tracks, one per hand. A left hand uses the
  // same elbow solver mirrored about the sternum, including both cuffs.
  function rig(art,duration=12,repeat=true,guide,body=null,tail=0){
    const token='cook-'+(++next)+'-'
    let limb=0
    const layer=(role,pixels,track,end,side)=>{
      const cuff=role==='cuff'?' data-cuff-at="'+end.join(' ')+'" data-cuff-for="'+side+'"':''
      const name=token+(++limb)
      const num=v=>v.replace(/\d+\.\d{4,}/g,n=>String(round(Number(n))))
      const frames=(rows,start,span)=>rows.map(([t,pose])=>round((t-start)*100/span)+'%{transform:'+(side?num(pose):pose)+'}').join('')
      // The last cycle can continue indefinitely after a one-off reach.
      // Cut the solved bones at the same key as the tool, not between
      // wrist samples. Both clips include that exact pose.
      const joint=tail?track.findIndex(([t])=>Math.abs(t-duration)<1e-6):-1
      if(tail&&joint<0)throw Error('Missing hand-off pose')
      const first=frames(tail?track.slice(0,joint+1):track,0,duration)
      const after=tail?'@keyframes '+name+'-step{'+frames(track.slice(joint),duration,tail)+'}':''
      const walk=tail?' data-return-to-step=""':''
      const nextBeat=tail?'--k-tail:'+name+'-step;--k-cycle:'+tail+'s;':''
      return '<style>@keyframes '+name+'{'+first+'}'+after+'</style>'+
        '<g data-kitchen-joint="'+role+'"'+cuff+walk+' style="'+nextBeat+'--k-name:'+name+';--k-total:'+duration+
        's;'+(side?'animation-timing-function:linear;':'')+'--k-loops:'+(repeat===true?'infinite':repeat||1)+';transform:'+track[0][1]+'">'+pixels+'</g>'
    }
    function follow(role,pixels,track){
      return layer(role,pixels,track.map(([t,x,y,a=0])=>[t,
        'translate('+round(x)+'px,'+round(y)+'px) rotate('+round(a)+'deg)']))
    }
    function hand(left,track,tool,pose,gesture,between=''){
      const {palm,wrist}=gripArt(art,left,pose)
      const joints=forearm(track,wrist),side=left?'left':'right'
      if(body)body.fill(joints)
      if(guide)for(const joint of joints){
        const [,x,y]=joint
        joint.push(...guide(pose,50+(left?x-50:50-x)*.64,39+(y-64)*.82))
        if(body)joint.push(body.anchor(joint[0]))
      }
      const limb=(role,pixels,poses,end=[38,71])=>layer(role,pixels,poses,end,side)
      // A raised page sits between the upper sleeve and forearm. Keep
      // it in chest space, independent of either bone's transformation.
      let arm
      if(art.reachSleeve)arm=art.reachSleeve(left?25:75,80,joints,limb,true,between)
      else{
        const wrap=pixels=>move('translate(50 64) scale('+(left?1:-1)*1.5625+' 1.219512) translate(-50 -39)',pixels)
        // rightArm expects a right-hand target and a left-hand shoulder.
        // The two frames are opposite even before the final SVG mirror.
        const mirror=x=>left?x:100-x
        const local=joints.map(([t,x,y,u,v,pivot])=>{
          const target=left?100-x:x
          if(!pivot)return [t,target,y,u,v]
          const shoulder=(a,b)=>{
            const [h,k]=pivot(mirror(a),b)
            return [mirror(h),k]
          }
          return [t,target,y,u,v,shoulder]
        })
        const bones=art.rightArm(local,true,true).map(([r,a,t])=>limb(r,a,t))
        arm=between?bones.map(wrap).join(between):wrap(bones.join(''))
      }
      const grip=follow(side,tool+(gesture?gesture(palm):palm),track)
      return {arm,grip}
    }
    return {layer,hand,follow}
  }
  const still=(x,y)=>[[0,x,y],[12,x,y]]
  const produce=(cell,x,y,w,h)=>at(x,y,M.greens(cell,w,h))
  function prep(art){
    const {hand}=rig(art)
    const pick=hand(true,[[0,25,80,-9],[1,21,78,-5],[1.5,21,74,2],[2.6,44,80,8],[3.2,45,83,6],
      [4,40,82],[5,32,86],[6.7,33,84],[7.4,43,80,11],[8.7,38,79,3],[9.8,34,91],[11,26,86],[12,25,80,-9]],
      g('kitchenLeaf',produce(9,2,3,16,9)),'pick')
    const sort=hand(false,[[0,69,88],[1.8,70,85],[2.6,61,85,-12],[3.2,60,83,-12],[4.4,73,90,1],
      [6,77,85,3],[7.2,68,83,5],[8.7,61,87,-8],[9.7,67,91],[10.6,74,89],[12,69,88]],'','sort')
    const board=shadow(28,97,22)+produce(10,22,81,38,32)+produce(11,68,90,55,33)
    return board+pick.arm+sort.arm+pick.grip+sort.grip
  }
  const extra=(cell,x,y,w,h)=>at(x,y,M.greens(cell,w,h,'braise'))
  function chop(art,roots){
    const {hand}=rig(art)
    // Keep the guiding hand to the left of the heel of the blade.
    const guide=hand(true,[[0,40,88],[2,42,88],[5,45,90],[6,39,88],[10,44,88],[12,40,88]],'','guide')
    const blade=extra(11,-9.2,5.85,33,24)
    const cuts=[[0,81,82,22],[1.4,80,75,26],[1.9,79,82,22],[2.5,79,76,26],
      [3,78,82,22],[3.6,78,75,27],[4.2,77,82,22],[5.1,77,82,22],[6,84,73,16],
      [7.3,83,81,21],[8,83,74,27],[8.6,82,82,22],[9.2,82,75,27],[9.8,81,82,22],[12,81,82,22]]
    const knife=hand(false,cuts,group('data-kitchen-tool="knife"',blade),'knife')
    const board=(roots?extra:produce)(roots?10:11,63,91,59,33)
    return shadow(15,99,20)+produce(10,15,84,36,32)+board+guide.arm+knife.arm+guide.grip+knife.grip
  }
  function covered(art,center,minute){
    // The lid is a separate object. The cook releases it while the food
    // braises, checks once for steam, then lifts it off before serving.
    const {hand,layer}=rig(art,60,false)
    const top=[51,center-6,0],rest=[90,91,9]
    const place=[[0,91,76,57],[2,86,63,35],[4.2,62,center-15,4],[6,...top]]
    const vent=[[18,...top],[20,53,center-14,6],[23,53,center-14,5],[25,...top]]
    const still=[[0,...top],[60,...top]]
    const remove=place.map(([t,...q])=>[60-t,...q]).reverse()
    const transition=minute===5?place:minute===9?remove:minute===7?vent:null
    const closed=transition?
      [...(minute===5?[]:[still[0]]),...transition,...(minute===9?[]:[still[1]])]:still
    const touch=transition?[
      ...(minute===5?[]:[[0,...rest],[transition[0][0]-5,...rest],[transition[0][0]-2,73,center-9,-2]]),
      ...transition,
      ...(minute===9?[]:[[transition.at(-1)[0]+2,73,center-9,-2],[transition.at(-1)[0]+5,...rest],[60,...rest]])]:
      [[0,...rest],[14,...rest],[17,89,90,12],[19,89,90,10],[23,...rest],[43,...rest],[47,91,92,12],[54,...rest],[60,...rest]]
    const cover=layer('cover',group('data-kitchen-tool="lid"',extra(9,0,5,52,23)),closed.map(([t,x,y,a])=>
      [t,'translate('+x+'px,'+y+'px) rotate('+a+'deg)']))
    const right=hand(false,touch,'',transition?'lid':'rest')
    return {arm:right.arm,grip:cover+right.grip}
  }
  // The ladle bowl is 21 units to the left of the hand and 11 below.
  // Solve the wrist at each contact, then move the ladle and fingers as one.
  function spoonTrack(points){
    return points.map(([t,x,y,degrees])=>{
      const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
      return [t,x+21*c+11*s,y+21*s-11*c,degrees]
    })
  }
  const stir=[[0,57,74,9],[.8,50,75,14],[1.6,62,76,10],[2.2,68,72,4],[2.9,54,72,12],
    [3.4,59,76,15],[4.2,68,73,18],[5,69,66,11],[5.65,68,65,9],[6.4,66,67,9],
    [7.4,56,75,12],[8.5,50,73,11],[9.4,55,76,16],[10,65,75,7],[11.2,62,69,7],[12,57,74,9]]
  const flip=[[0,21,76],[1.6,21,76],[2.4,22,75.6,-.9],[3.7,21,76],[4.4,21,76],
    [4.88,17,75.5,-1.1],[5.14,22,74,-9],[5.38,19,74,-2],[5.7,20,75,-3],[5.98,21,76],
    [6.35,21,75.4,-.8],[6.9,21,76],[10.2,21,76],[11,20.3,75.6,-1],[12,21,76]]
  function filling(meal,soup){
    if(!meal||meal.index===18)return produce(8,0,0,38,18)
    if(meal.index===20)return extra(8,0,0,38,18)
    // A server may switch from noodles to soup mid-shift. Only sample the
    // filling of that batch's dish, leaving the ceramic rim out of the pan.
    const ry=soup?4.65:5.5
    const fill='M-21 0a21 '+ry+' 0 1 0 42 0a21 '+ry+' 0 1 0 -42 0Z'
    return clip(fill,move('scale(1.75 .91) translate(-50 -87)',M.plate({...meal,portions:3})))
  }
  // One ladle per painted serving. The tray and table reuse these
  // vessels. A two-person meal always fills alternate bowls.
  const dishes=(pair,soup)=>pair?[[99,soup?86:88],[96,soup?104:105]]:[[98,96]]
  function plateTime(pair,i,n){
    return 1000*(n*20+(pair?5.15+i*10:9.7))
  }
  function portionAt(pair,i,age){
    let n=0
    while(n<3&&age>=plateTime(pair,i,n))n++
    return n
  }
  function stagedDish(meal,id,age,changes){
    const parts=changes.map(([start,n],i)=>{
      const end=changes[i+1]?.[0]??60001
      return '<g class="fillingPlate" style="--fill-start:'+start+'ms;--fill-end:'+end+'ms;--still:'+
        Number(age>=start&&age<end)+'">'+(n===0&&meal.index<18?stations.clean(meal):M.plate({...meal,portions:n}))+'</g>'
    }).join('')
    return group('data-plating="'+id+'"',parts)
  }
  function portionDish(meal,pair,i,age){
    return stagedDish(meal,i,age,[[0,0],...[0,1,2].map(n=>[plateTime(pair,i,n),n+1])])
  }
  function serveTrack(targets,center){
    const [first,second]=targets
    // Leave the pan before traversing the rim. The bowl finishes below
    // the fingers so the sleeve needn't stretch past the second dish.
    const scoop=([x,y],t,rate)=>{
      const beats=[[0,56,center,8],[1.2,54,center+1,14],[2.35,62,center-7,9],
        [3.4,85,center-4,-18],[4.6,x-1,y-2,-48],[5.15,x,y-2,-58],
        [5.8,x-1,y-3,-65],[7,85,center-2,-28],[8.3,68,center-4,7],[9.4,57,center,10]]
      return beats.map(([a,...q])=>[a*rate+t,...q])
    }
    const path=second?[...scoop(first,0,1),...scoop(second,10,1)]:
      [...scoop(first,0,9.7/5.15),[18.7,51,center+1,11]]
    return [...path,[20,56,center,8]]
  }
  function hot(art,p){
    const {kind,step,age}=p.prep,soup=kind==='soup',finish=step==='finish'
    const {minute,heat}=p.prep
    const lid=heat==='low'&&minute>=5&&minute<10&&!finish
    const {hand}=rig(art,finish?20:12,finish?3:true)
    const center=soup?71.3:75.4
    const meal=p.meal||M.ticket(soup?'时蔬汤':'清炒时蔬')
    const food=at(60,center,filling(meal,soup))
    const leaf=meal.index===18
    const jump=leaf?g('kitchenToss',produce(9,60,73.8,25,13)):''
    const pan=()=>part('pan',10,70,78,23.6)
    const contents=g(finish?'emptyPan':'bay-toss',food+(finish?'':jump))
    const inside=soup?soupPot()+clip('M36 57H84V71Q60 80.4 36 71Z',contents):
      pan()+contents+clip('M34 75.6Q56 86.7 85 75V95H34Z',pan())
    const rim=clip('M33 71Q60 81.3 86 71V96H33Z',soupPot())
    const shift=-9
    const movePan=soup||finish||heat==='low'?still(soup?34+shift:21+shift,soup?73:76):
      flip.map(([t,x,...rest])=>[t,x+shift,...rest])
    const left=hand(true,movePan,soup?'':at(-21,-76,inside),soup?'pot':'pan')
    const targets=dishes(p.shared,soup)
    const offset=targets.map(([x,y])=>[x-shift,y])
    const scoop=finish?serveTrack(offset,center):soup?stir.map(([t,x,y,a])=>[t,x,y-3,a]):stir
    const spoon=part('ladle',-26.7,-2.8,31.5,17.3)
    const taste=finish?g('kitchenSample'+(p.shared?' two':''),
      at(-21,11,move('scale(.16 .49)',filling(meal,soup)))):''
    const right=lid?covered(art,center,minute):hand(false,spoonTrack(scoop.map(([t,x,y,a])=>[t,x+shift,y,a])),spoon+taste,'ladle')
    const served=finish?targets.map(([x,y],i)=>at(x,y,shadow(0,soup?8:6,14,2)+
      move('scale(.72) translate(-50 '+(soup?-86:-90)+')',portionDish(meal,p.shared,i,age)))).join(''):''
    return left.arm+right.arm+at(shift,0,stove(!finish)+(soup?inside:''))+left.grip+
      served+right.grip+(soup&&!finish?at(shift,0,rim):'')+steam(59+shift,soup?67:73)
  }
  // Painted contact points are measured in the source atlas. Work back
  // from the cup to the wrist; both pours meet the same lip and surface.
  const spout=[-5+41*(1186-675)/541,-10.5+21.8*(105-28)/370]
  function pourPose(x,y){
    const angle=30,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    return [x-spout[0]*c+spout[1]*s,y-10-spout[0]*s-spout[1]*c,angle]
  }
  function cup(x,y,i){
    const pouring=i!=null
    const stream=pouring?'<path data-pour="'+i+'" class="teaStream pour'+i+'" d="M0 -10Q.44 -7 0 0" stroke="#efaa42" stroke-width="1.24" fill="none" stroke-linecap="round"/>':''
    const level='<ellipse class="teaLevel'+(pouring?' cup'+i:'')+'" cy=".5" rx="6.9" ry="1.19" fill="#995421"/>'
    return at(x,y,mug(0,0)+level+stream)
  }
  // The cup and the saucer share the source silhouette at rest. Split
  // just above the foot ring so the saucer stays on the table when raised.
  const cupPath='M-8 -3H13V3Q11 6.5 7 6.2L6 6.4Q5.7 8.6 0 8.9Q-5.9 8.7 -6.3 5.7L-7.45 1Z'
  function lifted(half=false){
    const china=clip(cupPath,part('cup',-10.59,-2.1,22.6,13.6))
    return china+'<ellipse class="sipLevel" cx="0" cy="'+(half?1.31:.48)+'" rx="'+
      (half?4.2:6.9)+'" ry="'+(half ? .44:1.14)+'" fill="#995421"/>'
  }
  function saucer(){
    return group('data-saucer=""',shadow(0,10,11,1.9)+
      clip('M-11.2 6.8Q-.3 3.35 11.6 6.8V12H-11.2Z',part('cup',-10.59,-2.1,22.6,13.6))+
      '<ellipse cx=".36" cy="7.5" rx="8.7" ry="2.43" fill="#efe7d6" stroke="#d3c0a2" stroke-width=".18"/>'+
      '<ellipse cx="0" cy="7.68" rx="5.4" ry="1.69" fill="#ddc9ab" stroke="#f7f1de" stroke-width=".23"/>')
  }
  const tableCup=half=>group('data-table-cup=""',at(90,88,move('scale(.95)',saucer()+lifted(half))))
  const replyDelay=1060,sipDuration=11000+replyDelay
  function drink(s,ms,id){
    if(!s.teaSet||!Number.isInteger(s.sipMs)||s.sipMs< -59999||s.sipMs>900000)return {}
    const age=s.sipMs+Math.floor(Number.isFinite(ms)?ms%60000:Date.now()%60000)
    // The player raises first. At neighbors' tables the cook goes first.
    const reply=s.partner==='player'||id!=='player'&&s.spot==='seat1'
    const sip=age-(reply?replyDelay:0)
    return {half:sip>=6000,...(age>=0&&age<sipDuration?{sip,offset:s.sipMs}:{})}
  }
  // The far rim rather than the middle of the cup touches the mouth.
  // The right hand wraps the handle; the other supports the cup's base.
  function sip(art,age,food){
    const {hand}=rig(art,11,false)
    const [lx,ly]=art.lips,x=50+(lx-50)/.64,y=64+(ly+1.15-39)/.82
    function rim(t,degrees){
      const a=degrees*Math.PI/180
      return [t,x-1.45*Math.sin(a),y+1.45*Math.cos(a),degrees]
    }
    const path=[[0,90,88,0],[.68,90,88,0],[1.6,87,74,-1],[2.2,86,67,0],[2.88,86,67,0],
      [3.45,72,65,0],[4.1,x+4,y+3,-3],rim(4.58,-4),rim(5.12,-9),
      rim(5.73,-9),rim(6.02,-5),[6.6,x+5,y+5,-2],[7.28,68,71,0],
      [8.1,82,75,0],[8.85,90,88,0],[9.6,90,88,0],[11,90,88,0]]
    const wrist=path.map(([t,x,y,a])=>{
      const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
      return [t,x+8.7*c-3.1*s,y+8.7*s+3.1*c,a]
    })
    // Slide the second palm under the foot ring, then follow the exact
    // rotation of the handle until the cup clears the face.
    const under=path.filter(([t])=>t>=4.1&&t<=6.6).map(([t,x,y,a])=>{
      const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
      return [t,x-2.4*c-9.65*s,y-2.4*s+9.65*c,a]
    })
    const support=[[0,30,89,-8],[1.9,32,86,-18],[2.9,33,79,-14],[3.45,40,72,-24],
      ...under,[7.28,41,78,-22],[8.4,32,86,-17],[10,30,89,-8],[11,30,89,-8]]
    const ceramic=group('data-sip-cup="" transform="translate(-8.7 -3.1) scale(.95)"',lifted())
    const right=hand(false,wrist,ceramic,'drink'),left=hand(true,support,'','under')
    const base=at(90,88,move('scale(.95)',saucer()))
    return group('class="cupGreeting" data-lips="'+lx+' '+ly+'" style="--beat:'+(-age)+'ms"',
      right.arm+left.arm+food+base+left.grip+right.grip)
  }

  const serviceTray=art=>art.cutout('wear-service',[16,970,1239,1195],50,93,74,18.7)
  const teaBoard=art=>move('translate(65 102) scale(.86) translate(-50 -93)',serviceTray(art))
  function flatware(meal){
    if(!meal)return ''
    const spoon=meal.tool==='spoon'
    const metal=spoon?M.spoonBowl()+move('scale(.062 .054) translate(-728 -305)',
      clip('M793 242H1218V367H793Z',P.image('wear-tableware',1254))):''
    return group('data-cutlery="'+(spoon?'spoon':'sticks')+'" transform="scale(.83 .75)"',
      shadow(13,1.8,17,1.45)+(spoon?metal:M.chopsticks()))
  }
  const setting=meal=>at(40,102,flatware(meal))
  const trayCups=meal=>group('data-tray-cups=""',cup(36,81)+cup(64,81)+
    at(23,96,flatware(meal))+at(53,96,flatware(meal)))
  const glide=track=>track.map(([t,x,y])=>[t,'translate('+x+'px,'+y+'px)'])
  function arrangeTea(art){
    const {hand,layer}=rig(art,60,false)
    // Place one empty cup, release it, then bring the second alongside.
    const a=[[0,83,80],[4,83,80],[7,78,73],[10,63,73],[14,53,92],[60,53,92]]
    const b=[[0,99,96],[23,99,96],[27,94,76],[30,78,75],[33,77,92],[60,77,92]]
    const hold=([t,x,y])=>[t,x+8.5,y+3,24]
    const right=hand(false,[...a.slice(0,-1).map(hold),[16,63,94,24],[19,76,81,14],
      ...b.slice(1,-1).map(hold),[38,85,95,22],[42,90,89,27],[54,92,87,22],[60,88,88,25]],'','cup')
    const pot=[[0,-2,83],[52,-2,83],[56,10,78],[60,18,84]]
    const left=hand(true,[[0,36,96,-10],[4,39,91,-16],[9,51,76,-20],[14,44,96,-21],
      [18,36,95,-14],[30,36,95,-14],[38,40,96,-9],[44,33,88,-14],[48,18,65,-11],[50,-2,71],
      ...pot.slice(1)],'','steady')
    return layer('pot',kettle(),glide(pot))+teaBoard(art)+left.arm+right.arm+
      layer('first',mug(0,0),glide(a))+layer('second',mug(0,0),glide(b))+left.grip+right.grip
  }
  function setTray(art,meal,tray){
    const {hand,layer}=rig(art,60,false)
    // Both utensils start by the kettle. The second changes hands over
    // the front edge of the tray, so neither sleeve has to cross a hot cup.
    const a=[[0,8,101],[12,8,101],[15,12,95],[17,28,92],[21,41,105],[60,41,105]]
    const b=[[0,8,107],[31,8,107],[35,15,104],[39,39,105],[42,43,105],[46,61,104],[49,67,105],[60,67,105]]
    const follow=([t,x,y])=>[t,x+9,y-2,-21]
    const support=([t,x,y])=>[t,x+20,y-2,21]
    const pot=[[0,18,84],[3,10,78],[6,-2,83],[60,-2,83]]
    const left=hand(true,[...pot.slice(0,-1),[7,-2,83],[8,1,68],[9,19,68],[10,26,89,-12],...a.slice(1,-1).map(follow),
      [24,33,95,-15],...b.slice(1,5).map(follow),[45,36,94,-27],[55,33,97,-30],[60,34,98,-30]],'','set')
    const right=hand(false,[[0,88,88,25],[8,89,92,24],[19,88,92,19],[22,93,89,12],[31,91,92,13],
      [36,76,89,18],...b.slice(3,-1).map(support),[52,93,96,24],[60,95,98,31]],'','set')
    return layer('pot',shadow(15,10,19)+kettle(),glide(pot))+tray+left.arm+right.arm+
      layer('place1',flatware(meal),glide(a))+layer('place2',flatware(meal),glide(b))+left.grip+right.grip
  }
  function tendTea(art,minute,tray){
    const {hand}=rig(art,60,false)
    const reach=minute%2===0
    const left=hand(true,[[0,34,98,-30],[7,34,98,-30],[11,reach?46:30,reach?93:96,-22],
      [14,reach?46:30,reach?93:96,-22],[17,34,99,-32],[36,34,99,-32],[40,32,96,-26],[49,34,98,-30],[60,34,98,-30]],'','rest')
    const right=hand(false,[[0,95,98,31],[21,95,98,31],[25,reach?92:85,reach?97:94,24],
      [27,reach?92:85,reach?97:94,24],[31,95,97,28],[46,95,97,28],[49,94,98,25],[60,95,98,31]],'','rest')
    return at(-2,83,shadow(15,10,19)+kettle())+tray+left.arm+right.arm+left.grip+right.grip
  }
  function tea(art,{minute,step},meal){
    const {hand,layer}=rig(art,60,false)
    const end=step==='finish',done=end||minute>1
    const cups=cup(53,92,done?null:0)+cup(77,92,done?null:1)
    const tray=teaBoard(art)+cups
    if(meal&&minute===2&&!end)return setTray(art,meal,tray)
    const ready=tray+at(41,105,flatware(meal))+at(67,105,flatware(meal))
    if(end){
      const carry=[[0,65,102],[8,64,104],[17,56,104],[32,56,104],[42,54,99],[51,53,95],[60,50,91]]
      const grip=dx=>carry.map(([t,x,y])=>[t,x+dx,y,dx>0?31:-31])
      const left=hand(true,grip(-30),'','carry'),right=hand(false,grip(30),'','carry')
      const lift=carry.map(([t,x,y])=>[t,x-65,y-102])
      return at(-2,83,shadow(15,10,19)+kettle())+left.arm+right.arm+layer('tray',ready,glide(lift))+left.grip+right.grip
    }
    if(done)return tendTea(art,minute,ready)
    const first=pourPose(53,92),second=pourPose(77,92)
    const pours=[[0,18,84,0],[2,18,81],[5,19,73,7],[6.5,...first],
      [11.5,...first],[13,21,72,3],[15,20,79],[21,18,82],[29,18,82],
      [33,34,74,6],[36,...second],[42,...second],[43.7,39,69,5],
      [47,30,75],[50,20,83],[53,18,84,0],[60,18,84,0]]
    const pot=hand(true,pours,g('bay-pot',kettle()),'spout')
    const catchCup=hand(false,[[0,88,88,25],[5,86,94,31],[16,86,94,31],[28,89,87,24],
      [31,86,94,22],[42,86,94,22],[50,86,91,21],[60,88,88,25]],'','cup')
    return pot.arm+catchCup.arm+tray+pot.grip+catchCup.grip
  }
  function look({kind,minute,step,heat}){
    if(kind==='counter')return 'portion'
    if(kind==='steamer')return 'steam'
    if(kind==='grill')return 'grill'
    if(step==='prep')return kind==='tea'?'teaBoard':minute===1?'knife':'board'
    if(kind==='tea')return step==='finish'?'cups':minute===2?'setting':minute>2?'helper':'pour'
    if(step==='finish')return 'plate'
    return heat==='low'&&minute>=5&&minute<10?'lid':'stir'
  }
  function draw(art,p){
    const {kind,step,age,minute,heat}=p.prep
    const view=['counter','steamer','grill'].includes(kind)?stations[kind](art,p,{rig,shadow,stove,steam}):
      kind==='tea'?step==='prep'?arrangeTea(art):tea(art,p.prep,p.setting):
      step==='prep'&&(!p.meal||p.meal.index>=18)?minute===1?chop(art,heat==='low'):prep(art):hot(art,p)
    return group('data-recipe-art="'+kind+'" data-cooking="'+step+'" data-heat-level="'+heat+'" style="--beat:-'+age+'ms"',view)
  }
  // Remote snapshots supply minutes and job names only. Never put remote
  // strings in transforms, animation names or image paths.
  function read(action,state){
    const q=state.prep
    const kind=action==='pour'?'tea':q?.kind==='counter'?'counter':
      q?.kind==='grill'&&['烤虾','烤玉米'].includes(state.dish)?'grill':
      q?.kind==='steamer'&&['清蒸鱼','海鲜拼盘'].includes(state.dish)?'steamer':q?.kind==='soup'?'soup':'wok'
    const step=q?.step==='prep'||q?.step==='finish'?q.step:'heat'
    const minute=Number.isInteger(q?.minute)&&q.minute>=0&&q.minute<14?q.minute:1
    const ms=state.subminute
    const age=Math.floor(Number.isFinite(ms)&&ms>=0&&ms<60000?ms:Date.now()%60000)
    const heat=q?.heat==='high'||q?.heat==='low'?q.heat:'normal'
    return {kind,step,minute,age,heat}
  }
  const api={rig,draw,look,idle,sip,sipDuration,drink,tableCup,setting,trayCups,serviceTray,spoonTrack,portionAt,pourPose,read}
  if(node)module.exports=api
  else root.BayCookware=api
})(globalThis)
