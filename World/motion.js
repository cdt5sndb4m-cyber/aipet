// 动作只读世界快照。动画相位与节点寿命分离，换镜头和刷新联机名单不会重做第一帧。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const faces=node?require('./faces.js'):root.BayFaces
  const puppet=node?require('./puppet.js'):root.BayPuppet
  const kitchen=['tushu20','chaoxi3','zhonglou17','beike26','xingang55']
  const hands=node?require('./hands.js'):root.BayHands
  const shiftTools=node?require('./shift-art.js'):root.bayShiftArt
  const meals=node?require('./meals.js'):root.BayMeals
  const crate=node?require('./crate.js'):root.BayCrate
  const arcade=node?require('./arcade.js'):root.BayArcade
  const bakery=node?require('./bakery.js'):root.BayBakery
  const ferry=node?require('./ferry.js'):root.BayFerry
  const cookware=node?require('./cookware.js'):root.BayCookware
  const peers=node?require('./peer-motion.js'):root.BayPeerMotion
  const tea=node?require('./tea-acting.js'):root.BayTeaActing
  const sea=node?require('./lantern-acting.js'):root.BayLanternActing
  const cast=node?require('./cast-walk.js'):root.BayCastWalk
  const attention=node?require('./attention.js'):root.BayAttention
  const outings=node?require('./outing-motion.js'):root.BayOutingMotion
  const identity=node?require('./identity.js'):root.BayIdentity
  const directional=id=>id==='shen'||cast.has(id)
  const actions={brush:'brush',stamp:'stamp',knead:'knead',scope:'scope',oven:'oven',light:'light',plate:'plate',serve:'idle',wait:'idle',write:'write',approach:'walk',cook:'pan',pour:'pour',fetch:'lift',carry:'walk',place:'lift',
    dine:'eat',chat:'talk',serveDish:'walk',clear:'walk',wipe:'wipe'}
  function pose({mode,site,point,partner,trip,task,left,spot,indoors,encounter},id=''){
    if(typeof task==='string'&&Object.hasOwn(actions,task))
      return {action:actions[task],id,task,spot,indoors,left:typeof left==='boolean'?left:!!partner&&id>partner}
    const action=trip||mode==='walk'?'walk':
      mode==='meal'||mode==='eat'||mode==='share'?'eat':
      mode==='talk'||mode==='attend'||mode==='review'||mode==='coach'?'talk':
      mode==='cook'?'pan':mode==='sketch'?'write':
      mode==='work'?(site==='boli92'||site==='dengshou5'||site==='yunshang9'?'pour':
        kitchen.includes(site)?'pan':site==='chaoxi11'||site==='tushu1'?'write':'lift'):'idle'
    const turn=encounter?.kind==='outing'?encounter.who?.[1]===id:id>partner
    return {action,id,left:action==='walk'?(typeof left==='boolean'?left:!!point?.left):!!partner&&turn}
  }
  function local(s,a){
    const busy=s.player.busy
    if(a.travel)return {mode:'walk'}
    if(a.mode==='outWait'||a.mode==='outing')return outings?.current(s,a)||{mode:a.mode}
    const shared=peers.current(s,a.id)
    if(shared)return shared
    if(busy?.id===a.id)return {mode:busy.kind}
    const e=a.memory.slice().reverse().find(e=>['play','talk'].includes(e.kind)&&e.time<=s.now&&s.now-e.time<3)
    if(e&&e.place===a.place){
      const other=s.actors[e.who.find(id=>id!==a.id)]
      if(other&&!other.travel&&other.place===a.place&&other.place!=='home')return {mode:'talk',partner:other.id}
    }
    return {mode:a.mode}
  }
  // 两人的现场状态必须互相指向、且实际同处，旧服务器没有 partner 时保留独处动作。
  function groups(people){
    const rows=[],seen=new Set()
    for(const p of people){
      if(seen.has(p.id))continue
      seen.add(p.id)
      const friend=p.site&&people.find(q=>!seen.has(q.id)&&q.id===p.partner&&q.partner===p.id&&p.site===q.site)
      if(friend){
        seen.add(friend.id)
        const first=p.encounter?.kind==='outing'?p.encounter.who?.[0]===p.id:p.id<friend.id
        rows.push((first?[p,friend]:[friend,p]).map(q=>({...q,mode:'talk'})))
      }else rows.push([p])
    }
    return rows
  }
  function slots(people,counts,step){
    const positions=new Map(),reserved=new Set()
    const together=row=>row.length===2&&row[0].encounter?.kind==='outing'
    const rows=groups(people)
    // Keep the two speakers together in the first row. On the curved
    // kerb the second row is shifted by 21 px. Leave the middle clear
    // so a player looking at them does not stand over either face.
    if(rows.some(together))rows.sort((a,b)=>Number(together(b))-Number(together(a)))
    for(const row of rows){
      const site=row[0].site
      if(!site)continue
      let n=counts.get(site)||0
      if(row.length===2)n=Math.ceil(n/3)*3
      const pair=together(row)
      if(!n&&pair)reserved.add(site)
      if(reserved.has(site)&&n>=3&&n<6&&(n===5||row.length===2))n=6
      for(const p of row){
        const wing=reserved.has(site)&&n>=3&&n<5
        const dx=wing?(n===3?-1.9:1.1):row.length===2?(n%3-.5)*(pair?.87:1):[0,-1,1][n%3]
        positions.set(p.id,{dx:dx*step,dy:Math.floor(n/3)*step*1.2,state:p})
        n++
      }
      counts.set(site,row.length===2?n+1:n)
    }
    return positions
  }
  function phase(p){
    const t=Math.round(root.document?.timeline?.currentTime||0)
    // A new seat, partner or job changes the hands and gaze, but the
    // eyelids keep the character's position on the document timeline.
    return taskPhase(p,t)+';--eye-time:-'+t+'ms'
  }
  function taskPhase(p,t){
    const hash=s=>Array.from(s).reduce((n,c)=>(n*31+c.charCodeAt(0))%2371,0)
    if(p.batch)return '--beat:-'+p.batch.age+'ms'
    if(p.desk)return '--beat:-'+p.subminute+'ms'
    if(p.sip!=null)return '--beat:'+(-p.sip)+'ms'
    if(p.prep){
      const {age,minute}=p.prep
      return '--beat:-'+age+'ms;--wait-tea:-'+(age+minute*60000+hash(p.id))+'ms'
    }
    if(p.tearAge!=null)return '--beat:'+(-p.tearAge)+'ms;--meal:60000ms'
    if(p.action==='eat'){
      // A shared table clock keeps partners from lifting both spoons at once.
      // Hash only stable ids, never interpolate a visitor's text into CSS.
      const pair=p.partner&&p.partner!==p.id?[p.id,p.partner].sort():[p.id]
      // Real seats have a stable clock, even if the other diner leaves.
      const seat=p.table?Number(p.spot[4]):null
      const seed=hash(p.table?p.table+'/'+(seat>>1):pair.join('/')),interval=16700+(seed*613)%3201
      const late=p.table?seat%2:pair[1]===p.id
      const offset=(seed*937)%interval+(late?Math.round(interval*.245):0)
      return `--beat:-${Math.round(t)+offset}ms;--meal:${interval}ms`
    }
    const seed=hash(p.id)
    return `--beat:-${Math.round(t)+(p.action==='talk'?(p.left?1800:0):seed)}ms`
  }
  const group=(cls,art)=>`<g class="${cls}">${art}</g>`
  const box=(x,y,w,h,c,r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`

  // 桌面、手腕与餐具用同一套局部坐标。上菜和撤盘各取同一只碗的满、空两帧。
  const dish=(art,full,meal)=>meal?meals.plate(full?meal:{...meal,portions:0}):
    art.cutout('wear-tableware',full?[62,108,573,550]:[668,711,1185,1161],50,87,34,25)
  // 原有像素居民的立绘自带手臂和进餐姿势。让道具沿用同一套定位，避免多画肢体。
  function tools(action,art,atStove=false,shared=false,sprite=false,fish=false,post=null,meal=null){
    const {ink,paper,dot,line,path,prop}=art
    const arm=(x,y)=>sprite?'':art.reachSleeve?art.reachSleeve(x,y):art.reach(x,y)
    const hand=(x,y,twist=0)=>sprite?'':'<g transform="translate('+x+' '+y+') rotate('+twist+') scale('+(x>50?-1:1)+' 1) translate(-22 -93)">'+art.hand()+'</g>'
    const steam=group('bay-steam',line('M44 76q-5-4 0-9t0-8M54 76q-4-5 1-9','#fffce6b3',1.1))
    if(['knead','oven','plate'].includes(action))return bakery.sample(action)
    if(['write','brush','stamp','scope','light'].includes(action))return shiftTools(action,art,arm,hand,post)
    if(action==='tray'||action==='clear'||action==='teaTray'){
      const full=action==='tray'
      const hot=full&&(!meal||!['bread','fork'].includes(meal.tool)&&meal.index!==17)
      const bowl=()=>dish(art,full||!!meal,meal)+(hot?
        '<g transform="translate(0 21) scale(1 .72)">'+steam+'</g>':'')
      const plates=action==='teaTray'?cookware.trayCups(meal):shared?'<g data-portions="2"><g transform="translate(-4 24) scale(.72)">'+bowl()+
        '</g><g transform="translate(32 24) scale(.72)">'+bowl()+'</g>':'<g transform="translate(0 -5)">'+bowl()+'</g>'
      const tray=cookware.serviceTray(art)
      const touch=held=>'<g data-grasp="tray">'+held.palm+'</g>'
      const food=tray+art.dot(50,93,shared||action==='teaTray'?29:15,'#480f184f',3.6)+plates
      if(sprite)return food
      const left=hands.steady(art,true,'tray',16,95),right=hands.steady(art,false,'tray',84,95)
      return left.arm+right.arm+food+touch(left)+touch(right)
    }
    if(action==='wipe')return arm(24,92)+hand(24,92)+arm(84,86)+
      group('bay-scrub',group('bay-cloth',prop('cloth',({p,l,lin})=>{
        p('M61 88Q73 85 93 88L98 97Q88 100 60 99Z',lin(74,87,74,99,'#bcf3e0','#42b4a4','#257483'),ink,1.2)
        l('M63 91H91M65 96H81','#daffe1',1.4)
      })+hand(81,87)))
    if(action==='eat'){
      if(sprite)return steam
      const side=meal?.tool==='bread'?cookware.rig(art,18,true,hands.tableElbow)
        .hand(true,[[0,29,95],[18,29,95]],'','rim'):null
      const steady=side?{arm:side.arm,palm:side.grip}:hands.steady(art,true,'rim',29,95)
      const warm=!meal||!['bread','fork'].includes(meal.tool)&&meal.index!==17
      return steady.arm+steady.palm+dish(art,true,meal)+(warm?steam:'')+shiftTools.scoop(art,meal)
    }
    if(action==='talk'){
      const bubble=path('M66 8Q66 2 73 2H92Q99 2 99 10V16Q99 22 92 22H82L73 29L75 22Q66 22 66 15Z',ink)+
        box(68,4,29,16,paper,6)+path('M76 19L76 24L83 19',paper)+[75,82,89].map(x=>dot(x,12,2.3,'#196262')).join('')
      return sprite?group('bay-say',bubble):'<g transform="translate(23 22) scale(.74)">'+group('bay-say',bubble)+'</g>'
    }
    if(action==='basket'||action==='lift'){
      const basket=action==='basket'
      const goods=basket?puppet.move('translate(50 84)',meals.greens(10,54,42)):fish?puppet.move('translate(50 88) scale(.088 .067) translate(-750 -846)',
        puppet.clip('M510 692H990V1000H510Z','<image href="scene-freight.png" width="1536" height="1024"/>')):
        art.cutout('wear-nautical',[765,488,1107,735],50,87,40,24)
      const x=basket?27:32,y=basket?88:91
      return arm(x,y)+arm(100-x,y)+group(basket?'bay-crate bay-basket':'bay-crate',goods+hand(x,y)+hand(100-x,y))
    }
    if(sprite&&(action==='pan'||action==='pour'))return cookware.idle(action==='pan'?'stove':'brew')
    return ''
  }
  // 以屏幕下方为正面。路向以 45° 为单位，计算转身时用 24 个整数格，避免 1/3 累积误差。
  const angles=[[0,'↓','正面'],[1,'↘','右前'],[2,'→','右侧'],[3,'↗','右后'],[4,'↑','背面'],[-3,'↖','左后'],[-2,'←','左侧'],[-1,'↙','左前']]
  function heading(dx,dy){
    const sector=Math.round(Math.atan2(dx,dy)*4/Math.PI)
    return sector===-4?4:sector||0
  }
  const isFacing=n=>Number.isFinite(n)&&n> -4&&n<=4&&Number.isInteger(n*3)
  const headingAt=i=>(((i+11)%24+24)%24-11)/3
  const rowFor=n=>{
    const slot=Math.abs(n*3)
    return slot%3?4+slot-Math.floor(slot/3):slot/3
  }
  function turn(n){
    return n<0?'translateX(100px) scaleX(-1)':'translateX(0px) scaleX(1)'
  }
  // 按最短方向走，每小步 15°。穿过背面时，第 12 格的下一帧是 -11。
  function turnPath(from,to){
    if(!isFacing(from)||!isFacing(to))return []
    let d=to*3-from*3
    if(d>12)d-=24
    if(d< -12)d+=24
    const path=[]
    for(let i=1;i<=Math.abs(d);i++)path.push(headingAt(from*3+Math.sign(d)*i))
    return path
  }
  // 镜像会交换近侧腿与远侧腿。同时交换左右两列，仍由原来的脚承重。
  const weight=n=>n<0?1:0
  // The 24 face patches for a given expression share one row. Keep the
  // five back views outside the atlas, also when walking backwards through it.
  const faceRow=n=>Math.abs(n*3)>7?-72:Math.abs(n*3)
  // First acquire the next path with the eyes. Use the same timing on the
  // street, at an indoor corner and in the mirror. Braking rounds off the turn.
  function turnPlan(from,to){
    const steps=turnPath(from,to)
    if(!steps.length)return []
    const end=steps.length,span=75+end*34
    const positions=[from,...steps]
    return positions.map((n,i)=>{
      const d=positions[i+1]-n
      const ahead=(Math.abs(d)>4?-d:d)*(n<0?-1:1)
      const at=i?102+Math.round(span*(.5-Math.asin(1-2*i/end)/Math.PI)):0
      return {n,at,focus:i===end?null:ahead>0?1:2}
    })
  }
  // The middle four columns are a common stand. Only the two walking
  // half-steps need a left and a right entry. The raised hand never flips.
  function helloFrame(frame,other){
    if(!Number.isInteger(frame)||frame<0||frame>=72)return null
    if(!other)return frame
    return frame<12?frame+72:frame>=60?frame+24:frame
  }
  const greetings=new WeakMap()
  function wave(el){
    if(!el||!el.isConnected||greetings.has(el))return
    const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)')
    if(reduced?.matches)return
    if(cast.has(el.dataset.stride||el.dataset.original||el.dataset.rig))return cast.greet(el,greetings,reduced)
    const walking=el.dataset.stride==='shen'
    const gait=walking?el.querySelector('.shen-strip').getAnimations?.()[0]:null
    if(walking&&!gait)return
    const caption=el.dataset.original==='shen'
    if(!walking&&!caption&&!(el.dataset.rig==='shen'&&el.querySelector('[data-motion="idle"] [data-painting="shen"]')))return
    // Only load the extra sheet on demand. Keep the old art visible until
    // the first usable frame, including during file errors and tab changes.
    const group=root.document.createElementNS('http://www.w3.org/2000/svg','g')
    group.setAttribute('data-greet','')
    if(caption)group.setAttribute('transform','translate(26 0) scale(2.46)')
    group.style.visibility='hidden'
    group.innerHTML=puppet.clip('M5 2.5H85V122H5Z',
      '<image x="5" y="2.5" width="640" height="1440" preserveAspectRatio="none"/>')
    const img=group.querySelector('image')
    let frame,first,other,prior
    function end(){
      root.cancelAnimationFrame(frame)
      img.onload=img.onerror=null
      group.remove()
      el.removeAttribute('data-waving')
      greetings.delete(el)
    }
    function advance(){
      if(!el.isConnected||reduced?.matches||!group.isConnected)return end()
      const now=walking?gait.currentTime:root.performance.now()
      if(now==null)return end()
      if(first===undefined){
        if(walking){
          const {delay,duration}=gait.effect.getTiming()
          const step=(now-delay)/duration
          // Finish the current swing, then start on a heel strike. Both
          // phases use the same clock as pause / frame advance in the studio.
          const landing=Math.ceil(step-1/12)
          other=landing%2!==0
          first=delay+landing*duration
        }else first=now
      }
      const count=Math.floor((now-first+.001)/50)
      if(count>=(walking?72:48))return end()
      if(count>=0&&count!==prior){
        const index=helloFrame(count+(walking?0:12),other)
        img.setAttribute('x',5-80*Math.floor(index/12))
        img.setAttribute('y',2.5-120*(index%12))
        if(prior===undefined){
          el.setAttribute('data-waving','')
          group.style.visibility='visible'
        }
        prior=count
      }
      frame=root.requestAnimationFrame(advance)
    }
    greetings.set(el,end)
    img.onerror=end
    img.onload=()=>{img.onload=null;advance()}
    el.append(group)
    img.setAttribute('href','shen_hello.png')
  }
  const turning=new WeakMap()
  function showAngle(el,n,focus=null){
    if(cast.has(el.dataset.stride))return cast.face(el,n,focus)
    if(el.dataset.facing!==String(n))el.dataset.facing=String(n)
    el.style.transform=turn(n)
    el.style.setProperty('--shen-view',rowFor(n))
    el.style.setProperty('--face-row',faceRow(n))
    el.style.setProperty('--near-foot',weight(n))
    if(focus===null)el.style.removeProperty('--shen-turn')
    else el.style.setProperty('--shen-turn',focus)
  }
  function orient(el,n,animate=false,greet=false,arrived){
    if(!isFacing(n))return
    if(greet&&greetings.has(el))return
    greetings.get(el)?.()
    const pending=turning.get(el)
    if(pending!==undefined){
      root.cancelAnimationFrame(pending)
      turning.delete(el)
    }
    const from=Number(el.dataset.facing)
    const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)')
    const plan=animate&&!reduced?.matches?turnPlan(from,n):[]
    function arrive(){
      showAngle(el,n)
      if(greet&&!reduced?.matches&&n===0)wave(el)
      arrived?.()
    }
    if(!plan.length)return arrive()
    // Follow the existing stride clock. Pausing the mirror pauses the turn
    // as well, and a single frame step advances both by the same amount.
    const gait=el.querySelector('.shen-strip,.cast-clock')?.getAnimations?.()[0]
    const now=()=>gait?gait.currentTime??0:root.performance.now()
    const start=now()
    let index=-1
    function next(){
      turning.delete(el)
      if(!el.isConnected)return
      if(reduced?.matches)return arrive()
      const elapsed=now()-start
      // A busy render may miss one deadline. Show that cel on the next
      // paint instead of snapping over it. Do not replay a background tab.
      if(elapsed>plan.at(-1).at+250)return arrive()
      if(elapsed+.01>=plan[index+1].at){
        index++
        if(index===plan.length-1)return arrive()
        showAngle(el,plan[index].n,plan[index].focus)
      }
      turning.set(el,root.requestAnimationFrame(next))
    }
    next()
  }
  let courseId=0
  function stride(p,art){
    let angle=p.heading,css='',route=''
    const turns=[]
    if(p.course){
      const {line,length}=p.course
      const seconds=Number.isFinite(p.course.seconds)&&p.course.seconds>0?p.course.seconds:60
      // 与室内移动共用拐点和累计路长。只改变图集列，脚步动画连续播放。
      const frames=[]
      let previous,started
      const add=(t,n,end='',focus=null)=>{
        if(p.cast)turns.push([t/100,n,focus])
        else frames.push(`${t}%${end}{transform:${turn(n)};--shen-view:${rowFor(n)};--near-foot:${weight(n)};--face-row:${faceRow(n)};--shen-turn:${focus??'initial'}}`)
      }
      for(let i=1;i<line.length;i++){
        if(length[i]<=length[i-1])continue
        const direction=heading(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])
        if(previous===undefined)angle=direction
        const t=length[i-1]/length.at(-1)*100
        if(previous!==undefined&&previous!==direction){
          const plan=turnPlan(previous,direction),end=plan.at(-1).at
          // A floor crossing lasts a minute. A doorstep is much shorter.
          // Preserve the same turn duration when the leg permits it.
          const scale=Math.min(1/(seconds*10),(t-started)/(2*end))
          for(const p of plan.slice(0,-1))add(t-(end-p.at)*scale,p.n,'',p.focus)
        }
        add(t,direction,length[i]===length.at(-1)?',100%':'')
        previous=direction
        started=t
      }
      if(frames.length){
        const key='shen-turn-'+(++courseId)
        route=';--turns:'+key
        css='<style>@keyframes '+key+'{'+frames.join('')+'}</style>'
      }
    }
    if(p.cast)return cast.walk(p,art.original(),phase(p),angle,turns)
    const eyes=puppet.clip('M40 22.5H65V35H40Z',
      '<g transform="translate(40 22.5)"><g class="shen-gaze"><g class="shen-cheek"><g class="shen-patches">'+
      '<image href="shen_lids.png" width="600" height="800"/></g></g></g></g>')
    const poses=puppet.clip('M5 2.5H85V122H5Z',
      '<g class="shen-view"><g class="shen-half"><g class="shen-strip">'+
      '<image href="shen_stride.png" x="5" y="2.5" width="800" height="1440"/>'+
      '<image href="shen_turn.png" x="805" y="2.5" width="1280" height="1440"/></g></g></g>')
    const body=`<g data-stride="shen" data-facing="${angle}" style="transform:${turn(angle)};--shen-view:${rowFor(angle)};--near-foot:${weight(angle)};--face-row:${faceRow(angle)}${route}">`+
      poses+'<g class="shen-eyes" style="'+attention.blinkTiming('shen')+'">'+eyes+'</g></g>'
    // First / last column of the greeting carries the planted foot over
    // the change from a full stride to an upright stance. Face forward
    // and land on an even heel strike before switching to this half-step.
    const bridge=p.course?.halfStep
    const half=bridge==='stop'||bridge==='start'?puppet.clip('M5 2.5H85V122H5Z',
      '<g class="hallHalf"><image href="shen_hello.png" x="'+(bridge==='stop'?5:-395)+'" y="2.5" width="640" height="1440" preserveAspectRatio="none"/></g>'):''
    return `<g data-motion="walk" data-task="${p.task||''}" style="${phase(p)}">`+
      css+puppet.clip('M0 0H100V122H0Z',body)+half+'</g>'
  }
  // A truck stops for two minutes. Give each reserved package one lift,
  // distributed over thirty four-second slots. In the gaps she signs the
  // manifest. The event ends even if the next world snapshot arrives late.
  function loadingSlots(order){
    const n=order?.pending
    if(order?.phase!=='load'||![1,2].includes(order.minutesLeft)||!Number.isInteger(n)||n<1||n>14)return []
    return Array.from({length:n},(_,i)=>Math.floor(30*i/n))
  }
  function cargoAge(order,ms){
    return (2-order.minutesLeft)*60000+Math.floor(ms%60000)
  }
  function cargoWindow(slots,from,to,active,idle){
    const start=from?'0%{'+idle+'}':''
    return start+slots.map(i=>((i*4+from)/1.2)+'%{'+active+'}'+((i*4+to)/1.2)+'%{'+idle+'}').join('')+'100%{'+idle+'}'
  }
  function onPier(p,art){
    const slots=loadingSlots(p.shipment)
    let timing=phase(p),css=''
    if(slots.length){
      const age=cargoAge(p.shipment,p.subminute)
      const key='shen-load-'+slots.length
      // Four columns per action. Two more bridge the instant her hands
      // leave the ledger, without changing any of the intervening loops.
      const stops=slots.map(i=>{
        const at=(dt,x)=>(i*4+dt)/1.2+'%{transform:translateX('+x+'px)}'
        return (i?at(-1,-480):'')+at(0,-320)+at(4,-640)+at(5,0)
      }).join('')
      // Match the two knee bends in dutyAt, retimed from 3.2s to 4s.
      // The foot stays on the floor even with the tallest pair of boots.
      const brace=art.original?'':slots.map(i=>[[0,1],[.5,.973],[.575,.973],[1.2,1],
        [2.925,1],[3.525,.984],[3.575,.984],[4,1]].map(([t,y])=>
          (i*4+t)/1.2+'%{transform:scaleY('+y+')}').join('')).join('')
      css='<style>@keyframes '+key+'{'+stops+'}'+(brace?'@keyframes '+key+'-knees{'+brace+'}':'')+'</style>'
      timing='--beat:-'+age+'ms;--cargo:'+key+';--entry:4000ms'
      if(brace)timing+=';--brace:'+key+'-knees'
    }
    const lower=art.original?'':puppet.group('class="shen-stance"',
      puppet.move('translate(50 117) scale(.76 1.12) translate(-50 -119)',art.planted()))
    const sheet=lower?'shen_dockwear':'shen_pier',height=lower?80:120
    const body='<g class="shen-cargo"><g class="shen-entries"><g class="shen-lines" style="--rows:-'+12*height+'px">'+
        '<image href="'+sheet+'.png" x="5" y="2.5" width="800" height="'+12*height+'"/></g></g></g>'
    return `<g data-motion="${p.action}" data-task="${p.task}" data-pier="${slots.length}" style="${timing}">`+
      css+lower+puppet.clip('M5 2.5H85V'+(height+2)+'H5Z',body)+'</g>'
  }
  // The receiver takes a parcel only after the sender has put it down.
  // Both hands change jobs as a pair, including after an outfit change.
  function exchange(p,art){
    const slots=loadingSlots(p.shipment)
    const ledger=tools('write',art)
    if(!slots.length)return ledger
    const receive=p.spot==='pierTruck'
    const name='pier-'+(receive?'collect':'give')+'-'+slots.length
    const on='opacity:1',off='opacity:0'
    const keyframes=(key,a,b)=>'@keyframes '+key+'{'+cargoWindow(slots,receive?5:0,receive?7.8:4,a,b)+'}'
    const layer=(key,body)=>'<g class="pier-shift" style="--activity:'+key+';--beat:-'+cargoAge(p.shipment,p.subminute)+'ms">'+body+'</g>'
    return '<style>'+keyframes(name,on,off)+keyframes(name+'-log',off,on)+'</style>'+
      layer(name+'-log',ledger)+layer(name,tools('lift',art,true,false,false,true))
  }
  // The close camera looks straight across the waist-high counter. Drop
  // the table, not the shoulders. Solve both elbows in the new plane.
  const drop=14
  const bench=(art,seconds,repeats)=>cookware.rig(art,seconds,repeats,
    (_pose,x,y)=>[27+(x-32)*.43,42+(y-45)*.48],
    {fill(){},anchor:()=>(x,y)=>[x,y-drop]})
  function rig(p,art){
    const {action}=p
    if(p.outing)return outings.draw(art,p)
    const prop=p.basket?'basket':p.teaTray?'teaTray':p.task==='carry'?'lift':p.task==='serveDish'||p.carryMeal?'tray':p.task==='clear'?'clear':action
    // Both eyes and the held tool read the same clock. Mirroring the actor
    // mirrors the two eyes as well, including when facing a table partner.
    const work=p.post?.stage,painting=work==='paint'
    const binding=p.blueBox&&p.task==='place'
    const contact=binding?';--wrap-time:-'+p.subminute+'ms':work?';--desk-time:-'+Math.floor(p.post.subminute+(painting?p.post.minute*60000:0))+'ms':''
    const carrying=prop==='tray'||prop==='teaTray'||prop==='basket'||prop==='clear'||p.task==='carry'
    const regard=p.encounter?.kind==='review'?'folio':p.sip!=null?'sip':p.prep?cookware.look(p.prep):p.reading?'folio':p.desk?'barista':binding?'binding':carrying?'tray':p.partner?'partner':painting?'paint':
      work==='check'?'check':p.task==='serve'&&p.spot==='till'?'counter':''
    const tearing=p.tearAge!=null?' data-eating-bread=""':''
    const sip=p.sip!=null?' data-raising="'+p.offset+'"':''
    const workKey=p.batch?.step||p.desk?.type
    const pen=p.desk?.type==='crumbNote'?' data-stroke="'+p.desk.minute+'" data-star-side="'+p.desk.taste+'"':''
    const benchWork=workKey?' data-bench-work="'+workKey+'"'+pen:''
    const intro=p.greeting
    const bite=action==='eat'||p.sip!=null
    const line=p.encounter?.voice||(!bite&&intro?.voice),stance=p.encounter?.acting
    const reaction=p.encounter?.kind==='play'?' data-round="'+(p.encounter.tie?'tie':p.encounter.won?'win':'loss')+'"':''
    const acting=p.encounter?' data-scene="'+p.encounter.kind+'" data-position="'+p.encounter.side+'"'+reaction+
      (line?' data-speaking-turns="yes"':'')+(stance?' data-leaning=""':''):''
    const book=p.encounter?.remark
    const detail=book?.panel!=null?';--page-look:'+(book.left?4:5)+
      ';--detail-at:'+Math.round(1000*book.reach-160)+'ms;--detail-span:'+Math.round(1000*(book.until-book.reach)+280)+'ms':''
    const listen=book?.listen
    const follow=listen?';--listen-at:'+Math.round(1000*listen.start+210)+'ms;--listen-span:'+
      Math.round(1000*(listen.end-listen.start)-360)+'ms':''
    const meeting=p.encounter||intro
    const welcome=intro?' data-first-words="'+(bite?'dine':intro.wave?'wave':'busy')+'"':''
    const gaze=intro?';--intro-span:'+intro.end+'ms;--guest-eye:'+(p.left?2:1):''
    const cues=meeting?';--meeting-time:-'+meeting.age+'ms'+(book?';--turn-end:'+book.seconds+'s'+detail+follow:'')+
      (line?.style||'')+(stance?.style||''):''
    const facing=body=>(line?.sheet||'')+(stance?.sheet||'')+`<g data-motion="${action}"${sip}${tearing}${acting}${welcome}${benchWork} data-task="${p.task||''}" data-regard="${regard}" style="${phase(p)+contact+cues+gaze}"><g class="bay-facing" transform="${p.left?'translate(100 0) scale(-1 1)':''}">${body}</g></g>`
    const seated=action==='eat'&&!p.spot||['idle','talk','eat'].includes(action)&&/^seat\d+$/.test(p.spot)
    if(art.signatureTop&&p.stride&&p.shipment&&!p.basket)return onPier(p,art)
    // The solo mirror hides the speech bubble. Use one front for all
    // three standing actions, and keep other modes on their normal rigs.
    if(p.mirror&&art.original&&(prop==='idle'||prop==='talk'))
      return cast.walk(p,art.original(),phase(p),0,[])
    if(prop==='idle'&&!seated&&!p.behind)return facing(art.rest())
    if(prop==='walk'&&art.original&&(p.stride||p.cast))return stride(p,art)
    if(art.original&&!p.encounter&&!seated&&(prop==='walk'||prop==='talk'))
      return facing(art.original()+(prop==='talk'?art.atChest(tools(prop,art)):''))
    const shade=p.kettle?.rain?art.atChest(p.kettle.kind==='seawall'?sea.canopy(art,p.kettle):tea.umbrella()):''
    const {hairBack}=art
    const chair=()=>art.cutout('wear-tableware',[140,668,490,1220],50,83,49,76)
    const furniture=part=>group('bay-furniture',part)
    const eyes=group('bay-head',art.atHead(art.headFor(p.sip!=null?'eat':p.prep?'talk':action)))
    const torso=art.originalLower?art.jacket:seated&&art.trousers?art.lap+art.jacket:
      seated&&art.flared?'<g transform="translate(50 57) scale(1.04 .72) translate(-50 -57)">'+art.hem+'</g>'+art.jacket:
      action==='walk'&&art.flared?group('bay-hem',art.hem)+art.jacket:art.torso
    const cup=p.teaSet?(p.sip==null?cookware.tableCup(p.half):'')+
      (action==='eat'?'':cookware.setting(p.setting||p.meal)):''
    if(p.windowSeat&&seated){
      const under=puppet.clip('M-60 -30H160V54H-60Z',art.back+(hairBack?group('bay-head',hairBack):'')+torso+eyes)
      const shadow=art.dot(50,67.25,13,'#48252625',2.1)+art.dot(50,67,8.2,'#48252643',1.5)
      // Clip at the back edge, before placing the sleeves, dishes and
      // cutlery. Talking at the table leaves the bowls where they were.
      const wait=p.task==='wait'
      const arms=p.sip!=null?cookware.sip(art,p.sip,dish(art,true,p.meal)):
        action==='eat'?tools(action,art,true,false,false,false,null,p.meal):
        shiftTools.rest(art,wait?'':dish(art,true,p.meal))
      return facing(under+(wait?'':shadow)+art.atChest(cup+arms))
    }
    const seat=seated?p.spot?furniture(chair()):chair():''
    // In a room the venue owns the table. In a detached portrait there
    // is no venue, so restore the tabletop between the body and the arms.
    const tabletop=seated?furniture(
      art.cutout('wear-service',[7,338,1247,854],50,87.7,79,31.4)+
      art.cutout('wear-service',[7,90,1247,348],50,60.4,79,24.8)+
      art.dot(50,64.4,14,'#682d1d51',2.7)):''
    const waiting=seated&&p.task==='wait'
    const pause=seated&&(waiting||p.meal&&action!=='eat')
    const hands=!p.kettle&&!p.encounter&&!p.behind&&!pause&&(prop==='walk'||prop==='talk'||prop==='idle')?art.arms(prop):''
    let held=p.encounter?.kind==='seawall'||p.promenade!=null?sea.draw(art,p.encounter,p.promenade):
      p.kettle?tea.porter(art,p.kettle):p.encounter?.kind==='teafriend'?
      (p.encounter.part==='nod'?tools(p.basket?'basket':'lift',art):tea.restHands(art,p.encounter)):
      p.encounter?peers.draw(art,p):p.behind&&prop==='idle'?shiftTools.rest(art,''):p.sip!=null?cookware.sip(art,p.sip,dish(art,true,p.meal)):
      p.prep?cookware.draw(art,p):p.shipment?exchange(p,art):pause?shiftTools.rest(art,waiting?'':dish(art,true,p.meal)):
      p.blueBox?crate.held(art,cookware.rig,p.task,p.subminute,p.crateCount):
      p.batch?bakery.draw(art,p.counter?bench:cookware.rig,p.batch):
      p.desk?arcade.draw(art,p.counter?bench:cookware.rig,p.desk):
      p.reading?ferry.reading(art,cookware.rig,p.reading):
      tools(prop,art,p.indoors,p.shared,false,p.fish,p.post,p.teaTray?p.setting:p.meal)
    // A tail or wing of the second resident can stick past the centre.
    // Send just the articulated arms to the shared foreground in close-ups.
    // Both layers retain the same viewBox, facing and chest coordinates.
    if(p.foreground){
      const turn=p.left?'translate(100 0) scale(-1 1)':''
      p.foreground('<svg aria-hidden="true" class="peerArms" viewBox="0 0 100 122"><g transform="'+turn+'">'+
        art.atChest(held)+'</g></svg>')
      held=''
    }
    if(p.encounter?.door&&p.stride&&art.original)return facing(peers.landing(art,held))
    if(p.encounter?.close){
      const review=p.encounter.kind==='review'
      const back=art.back+(hairBack?group('bay-head',hairBack):'')
      const spine=part=>stance?group('peerSpine',part):part
      if(p.promenade!=null&&!art.originalLower&&!p.encounter.reduced){
        // The feet stay on the route clock while the hands, gaze and
        // spine react on their own clocks. Never tilt a head with a step.
        const feet=group('bay-leg-a',art.sideLeg(0))+group('bay-leg-b',art.sideLeg(1))
        const beat=' style="--beat:-'+p.promenade+'ms"'
        const upper=pixels=>'<g class="paceUpper"'+beat+'>'+pixels+'</g>'
        return facing(upper(shade+spine(back))+'<g data-motion="walk" class="paceFeet"'+beat+'>'+feet+'</g>'+
          upper(spine(torso+eyes)+art.atChest(held)))
      }
      const figure=review?puppet.clip('M-64 -60H164V54.5H-64Z',spine(back+torso+eyes)):
        spine(back)+(art.originalLower?art.originalLower(false):
          art.trousers&&p.teaScene?art.standingPants():art.stanceLegs())+spine(torso+eyes)
      return facing(shade+figure+art.atChest(held))
    }
    const atTable=seated&&p.indoors&&p.spot
    const below=carrying&&p.indoors&&p.task&&action==='walk'
    const body=group('bay-body',torso+eyes+tabletop+hands+(p.prep||p.behind||atTable||below?'':art.atChest(held)))
    const leg=i=>seated?art.sideLeg(i,i?3:-3,i?-5:5,true):art.sideLeg(i)
    const feet=art.originalLower?art.originalLower(seated):action==='talk'&&!seated?art.stanceLegs():group('bay-leg-a',leg(0))+group('bay-leg-b',leg(1))
    const hair=hairBack?group('bay-body',group('bay-head',hairBack)):''
    const back=shade?group('bay-body',shade)+art.back:art.back
    const mantle=action==='walk'&&back&&art.fixedMantle?group('bay-body',back):back
    if(p.behind&&!p.prep){
      const h=p.counter?47.4+drop:p.workEdge??(p.spot==='bench'?68:p.spot==='pastry'?66:p.spot==='coffee'?65:61)
      const clip=puppet.clip('M-80 -80H180V'+h+'H-80Z',mantle+hair+feet+body)
      const edgeShade=p.workEdge==null?'':art.dot(50,h+1.2,14.3,'#43201a30',2.4)+art.dot(50,h+.55,9.6,'#34162140',1)
      // A portrait has no room scenery to hide the lower edge of the
      // counter. Place the worktop behind the tools, in the same space.
      const worktop=furniture(
        art.cutout('wear-service',[7,338,1247,854],50,99,86,42.5)+
        art.cutout('wear-service',[7,90,1247,348],50,64.3,86,36))
      const tools=art.atChest(held)
      return facing(group('behindWorktop',clip)+edgeShade+worktop+(p.counter?puppet.move('translate(0 '+drop+')',tools):tools))
    }
    if(p.prep){
      const station=group('stationBody',puppet.clip('M-80 -80H180V'+(p.workEdge??54)+'H-80Z',mantle+hair+feet+body))
      return facing(station+furniture(art.cutout('wear-service',[7,338,1247,854],50,99,79,42.5)+
        art.cutout('wear-service',[7,90,1247,348],50,68,79,30))+art.atChest(held))
    }
    if(below)return facing(group('passingCounter',mantle+hair+feet+body)+group('bay-body',art.atChest(held)))
    const lower=layer=>'<g class="bay-seated" transform="translate(0 16)">'+layer+'</g>'
    if(atTable){
      const seatedBody=lower(mantle+hair)+feet+lower(body)
      const [rim,apron]=p.seatCut||[70,114]
      const screen=puppet.clip('M-90 -90H190V'+rim+'H-90ZM-90 '+apron+'H190V180H-90Z',seatedBody)
      return facing(seat+group('seatedBody',screen)+lower(group('bay-body',art.atChest(cup+held))))
    }
    return seated?facing(seat+lower(mantle+hair)+feet+lower(body)):facing(mantle+hair+feet+body)
  }
  function greeting(person,state,text,age){
    // Only a free hand can wave. At work the pencil stays in the hand,
    // at dinner the mouth still follows the spoon.
    const free=state.mode==='rest'&&!state.task&&!state.partner&&!state.trip
    const line=state.partner||state.encounter?null:peers.greeting(person.id,text,age,free)
    return draw(person,state,true,null,line)
  }
  function draw(person,state,detail=false,foreground=null,greeting=null){
    const p=pose(state,person.id)
    p.partner=typeof state.partner==='string'?state.partner:''
    if(p.action==='talk'&&p.partner&&state.encounter){
      p.outing=state.encounter.kind==='outing'&&!state.task&&outings?.read(person.id,state)
      const peer=p.outing?null:peers.read(person.id,state)
      if(peer&&peer.friend===p.partner){
        p.encounter=peer
        if(peer.close&&typeof foreground==='function')p.foreground=foreground
      }
    }
    if(state.kettle&&p.action==='walk')p.kettle={walk:true,rain:state.kettle.rain===true}
    if(state.teaAct&&p.action==='talk'&&!p.partner){
      p.teaScene=true
      p.encounter=tea.prepare(person.id,state.teaAct)
      p.left=state.teaAct.left===true
      if(p.encounter?.kind==='kettle')p.kettle=p.encounter
    }
    const sign=state.beacon?{part:'watch',age:Date.now()%60000}:state.seaAct
    if(sign&&!p.partner&&(p.action==='talk'||p.id==='wandeng'&&p.action==='light')){
      const q=sea.prepare(p.id,sign)
      if(q){
        p.teaScene=true
        p.action='talk'
        p.encounter=q
        if(q.rain)p.kettle=q
      }
    }
    if(p.teaScene&&p.encounter&&Number.isFinite(state.promenade))p.promenade=Math.max(0,Math.round(state.promenade))
    if(state.hall&&p.action==='talk'&&!p.partner)p.encounter=peers.entry(person.id,state.hall)
    if(greeting){
      p.greeting=greeting
      if(greeting.wave){
        p.action='talk'
        p.encounter=greeting.wave
        p.left=true
      }
    }
    p.windowSeat=!!state.windowSeat
    p.table=typeof state.site==='string'&&/^seat[0-3]$/.test(p.spot)?state.site:''
    p.meal=meals.ticket(state.dish,state.portions,state.taste,state.breadTime)
    if(p.action==='pan'||p.action==='pour')p.prep=cookware.read(p.action,state)
    p.carryMeal=p.task==='approach'&&state.carryMeal===true&&!!p.meal
    // During a long conversation only one side pauses for a bite.
    // Keep the social task and partner for both views of the same table.
    if(p.task==='chat'&&p.table&&p.meal?.portions&&state.minute%4===(Number(p.spot[4])&1))p.action='eat'
    if(p.action==='eat'&&p.meal?.portions===0)p.action='idle'
    const tear=p.meal?.tear
    if(tear&&!tear.still&&p.table&&['dine','chat'].includes(p.task)){
      p.action='eat'
      const age=Number.isFinite(state.subminute)?Math.min(59999,Math.max(0,state.subminute)):Date.now()%60000
      const pause=tear.step?(tear.step*6257+Number(p.spot[4])*4321)%12498:0
      p.tearAge=Math.round(age)-pause
    }
    // The two correspondents carry their own identity badge even at home.
    // A visitor borrowing the same face still keeps their custom colours.
    const native=!person.companion||identity.native(p.id)&&person.companion.model===p.id
    if(directional(p.id)&&native&&!person.custom&&!person.picture&&!person.ornament){
      // The harbour, stair landing and loaded boxes have their own poses.
      p.stride=p.id==='shen'
      p.cast=!p.stride
      p.mirror=p.cast&&state.mirror===true
      p.heading=isFacing(state.heading)?state.heading:(p.left?-2:2)
      p.course=state.course
    }
    if((state.spot==='pierGoods'&&p.id==='shen'||state.spot==='pierTruck'&&p.id==='supply3')&&
        state.shipment&&['fetch','write'].includes(state.task)){
      p.shipment=state.shipment
      p.subminute=Number.isFinite(state.subminute)?state.subminute:Date.now()%60000
    }
    p.fish=p.task==='fetch'&&(p.spot==='pierGoods'||person.id==='supply3'&&state.site==='chaoxi21')
    if(state.post&&(p.id==='wenxin'&&p.spot==='ink'||p.id==='yuanbao'&&p.spot==='mail'))
      p.post={...state.post,subminute:Number.isFinite(state.subminute)?state.subminute:Date.now()%60000}
    if(state.sample===true&&p.task==='write'&&ferry)
      p.reading=['flags','swallow','fish','binder'].includes(state.mark)?state.mark:'plain'
    p.batch=bakery.read(state)
    p.desk=arcade?.read(state)
    if(p.desk){
      // Carry the 18-second motion across the minute boundary. The
      // street, the room and a greeting can all mount at different times.
      const t=Date.now()
      const minute=Number.isInteger(state.minute)?state.minute:Math.floor(t/60000)
      const ms=Number.isFinite(state.subminute)?Math.min(59999,Math.max(0,Math.round(state.subminute))):t%60000
      p.subminute=p.desk.type==='crumbNote'?ms:minute%3*60000+ms
    }
    // The same counter occludes the torso at rest and at work. The
    // moving forearms and their props are drawn over the serving edge.
    p.behind=!!state.indoors&&!state.from&&(
      arcade?.kind(state.site)&&(p.desk||p.spot==='bench'||p.spot==='till'&&p.task==='serve')||
      state.worktop&&['till','dock','shelf','brew','stove','kettle'].includes(p.spot))
    p.counter=p.behind&&state.counter===true&&!!(p.batch||p.desk)
    if((p.prep||p.behind)&&!p.counter&&Number.isFinite(state.workEdge))p.workEdge=state.workEdge
    if(state.indoors&&Array.isArray(state.seatCut)&&state.seatCut.length===2&&state.seatCut.every(Number.isFinite))
      p.seatCut=state.seatCut
    p.blueBox=state.blueBox===true&&['carry','place'].includes(p.task)
    if(p.blueBox){
      p.crateCount=state.units
      p.subminute=Number.isFinite(state.subminute)?Math.max(0,Math.min(59999,state.subminute)):Date.now()%60000
    }
    p.basket=!!state.basket
    p.shared=!!state.shared
    p.teaTray=p.task==='approach'&&state.teaTray===true
    p.teaSet=state.teaSet===true
    if(state.setting==='spoon'||state.setting==='sticks')p.setting={tool:state.setting}
    if(p.teaSet&&p.meal&&['dine','chat'].includes(p.task)){
      Object.assign(p,cookware.drink(state,state.subminute,p.id))
      if(p.sip!=null)p.action='idle'
    }
    return faces.draw(person,false,art=>rig(p,art),detail||p.windowSeat,p.workEdge==null)
  }
  // 像素居民保留原画与六帧步态。把活动道具绘在相同动作坐标上。
  function overlay(p){
    if(['walk','idle'].includes(p.action)&&p.task!=='serveDish')return ''
    return faces.draw({look:faces.defaults,coat:2},false,art=>
      `<g data-motion="${p.action}" data-task="${p.task||''}" style="${phase(p)}">${tools(p.task==='serveDish'?'tray':p.action,art,p.indoors,p.shared,true)}</g>`)
  }
  // 调整同行者在镜头内的间隔，不改路线或进度。侧身相向的行人各让半步。
  function spread(points,gap,standing=[]){
    const offsets=points.map(()=>({x:0,y:0}))
    for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
      const a=points[i],b=points[j],dx=b.x-a.x,dy=b.y-a.y
      // Two people walking together keep their places even where a curve
      // changes the sign of a subpixel difference. Turn the line between
      // their feet gradually, and let their own routes take over at the fork.
      if(a.strolling*b.strolling===-1){
        const side=a.strolling,dist=Math.hypot(dx,dy)
        if(dist>=1.7*gap)continue
        const angle=side>0?a.angle:b.angle
        const t=Math.min(1,Math.max(0,(dist/gap-.26)/1.44))
        const target=Math.atan2(-side*dy,-side*dx)-angle
        const turn=Math.atan2(Math.sin(target),Math.cos(target))
        const theta=angle+turn*t*t*(3-2*t),length=Math.max(gap,dist)
        const x=(side*length*Math.cos(theta)+dx)/2
        const y=(side*length*Math.sin(theta)+dy)/2
        offsets[i].x+=x;offsets[j].x-=x
        offsets[i].y+=y;offsets[j].y-=y
        continue
      }
      // Opposing walkers keep to their own right. Ease in before the
      // crossing and release afterwards, without switching sides at zero.
      // The normal of the two tangents follows bends in the painted road.
      if(a.street===b.street&&a.ux*b.ux+a.uy*b.uy<-.64){
        const d=Math.hypot(dx,dy)/gap
        if(d>=1.72)continue
        const u=a.ux-b.ux,v=a.uy-b.uy,len=Math.hypot(u,v)
        const t=Math.min(1,(1.72-d)/1.37)
        const space=gap*.53*(t*t*(3-2*t))/len
        const x=-v*space,y=u*space*1.21
        offsets[i].x+=x;offsets[i].y+=y
        offsets[j].x-=x;offsets[j].y-=y
        if(Math.abs(y)>6){
          offsets[y>0?i:j].near=true
          offsets[y>0?j:i].far=true
        }
        continue
      }
      if(Math.abs(dx)>=gap||Math.abs(dy)>=gap)continue
      const axis=a.left!==b.left||Math.abs(dy)>Math.abs(dx)?'y':'x'
      const delta=axis==='x'?dx:dy
      const amount=Math.sign(delta||1)*(gap-Math.max(Math.abs(dx),Math.abs(dy)))/2
      offsets[i][axis]-=amount
      offsets[j][axis]+=amount
    }
    return points.map((p,i)=>{
      const x=p.x+offsets[i].x
      // 在门口经过驻足的人时沿外侧让行，离开后回到道路中心。
      let detour=0
      for(const b of standing){
        const clearance=Math.hypot(x-b.x,(p.y-b.y)*1.5)
        detour=Math.max(detour,Math.min(gap,gap*1.8-clearance))
      }
      const lane=offsets[i].near?'near':offsets[i].far?'far':''
      const out={...p,x,y:p.y+offsets[i].y+detour}
      if(lane)out.lane=lane
      return out
    })
  }
  // 每个视图只维护一组仍在移动的节点，渲染不写入世界时间或存档。
  const paths=new Map(),routeTick=125
  let timer
  function follow(layer,tracks){
    paths.delete(layer)
    if(!tracks.length)return
    const pins=layer.querySelectorAll('[data-route]')
    layer.style.setProperty('--bay-route-tick',routeTick+'ms')
    const standing=layer.tagName==='g'?
      Array.from(layer.querySelectorAll(':scope > g:not([data-route])'),el=>{
        const m=el.transform.baseVal[0].matrix
        return {x:m.e,y:m.f}
      }):
      Array.from(layer.querySelectorAll('.pin:not([data-route])'),el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}))
    paths.set(layer,{standing,walkers:tracks.map((move,i)=>({move,el:pins[i],stride:pins[i].querySelector('[data-stride]')}))})
    const update=()=>{
      for(const [el,{standing,walkers:list}] of paths){
        if(!el.isConnected||el.closest('dialog:not([open])')){paths.delete(el);continue}
        if(root.document.hidden)continue
        const raw=list.map(t=>t.move())
        const positions=spread(raw,el.tagName==='g'?72:54,standing)
        for(const [i,walker] of list.entries()){
          const {el:pin,stride,previous}=walker
          const {x,y,left}=positions[i]
          if(pin.tagName==='g')pin.setAttribute('transform',`translate(${x} ${y})`)
          else {
            // Continue between successive street samples. The initial
            // placement and a jump after a long pause must stay instant.
            const glide=!!(stride&&previous&&Math.hypot(raw[i].x-previous.x,raw[i].y-previous.y)<16)
            if(glide!==walker.glide){
              walker.glide=glide
              pin.toggleAttribute('data-glide',glide)
            }
            pin.style.left=x+'px';pin.style.top=y+'px'
            const lane=positions[i].lane
            if(walker.lane!==lane){
              walker.lane=lane
              if(lane)pin.dataset.passing=lane
              else delete pin.dataset.passing
            }
          }
          if(stride){
            // 让行产生的横移不算拐弯，停下时保持最后的朝向。
            const at=raw[i]
            if(previous&&(at.x!==previous.x||at.y!==previous.y)){
              const n=heading(at.x-previous.x,at.y-previous.y)
              if(n!==walker.heading)orient(stride,n,walker.heading!==undefined)
              walker.heading=n
            }
            walker.previous=at
          }else pin.querySelector('.bay-facing')?.setAttribute('transform',left?'translate(100 0) scale(-1 1)':'')
          const sprite=pin.querySelector('.body-sprite')
          if(sprite)sprite.style.transform=left?'scaleX(-1)':''
        }
      }
      if(!paths.size){clearInterval(timer);timer=null}
    }
    update()
    if(!timer&&paths.size)timer=setInterval(update,routeTick)
  }
  function windowSeat(first,second,task){
    return [first,second].map((person,i)=>{
      const partner=i?first.id:second.id
      return draw(person,{task:task==='chat'?'chat':'dine',partner,left:!!i,
        spot:'seat'+i,indoors:true,windowSeat:true},true)
    }).join('')
  }
  const api={pose,draw,greeting,windowSeat,local,overlay,follow,groups,slots,spread,angles,heading,headingAt,directional,orient,turnPath,turnPlan,wave,helloFrame,loadingSlots,cargoAge,cargoWindow}
  if(node)module.exports=api
  else root.BayMotion=api
})(globalThis)
