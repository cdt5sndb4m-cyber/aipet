// 动作只读世界快照。动画相位与节点寿命分离，换镜头和刷新联机名单不会重做第一帧。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const faces=node?require('./faces.js'):root.BayFaces
  const kitchen=['tushu20','chaoxi3','zhonglou17','beike26','xingang55']
  const actions={serve:'idle',wait:'idle',write:'write',approach:'walk',cook:'pan',pour:'pour',fetch:'lift',carry:'walk',place:'lift',
    dine:'eat',chat:'talk',serveDish:'walk',clear:'walk',wipe:'wipe'}
  function pose({mode,site,point,partner,trip,task,left,spot,indoors},id=''){
    if(typeof task==='string'&&Object.hasOwn(actions,task))
      return {action:actions[task],id,task,spot,indoors,left:typeof left==='boolean'?left:!!partner&&id>partner}
    const action=trip||mode==='walk'?'walk':
      mode==='meal'||mode==='eat'||mode==='share'?'eat':
      mode==='talk'||mode==='attend'||mode==='review'||mode==='coach'?'talk':
      mode==='cook'?'pan':mode==='sketch'?'write':
      mode==='work'?(site==='boli92'||site==='dengshou5'||site==='yunshang9'?'pour':
        kitchen.includes(site)?'pan':site==='chaoxi11'||site==='tushu1'?'write':'lift'):'idle'
    return {action,id,left:action==='walk'?!!point?.left:!!partner&&id>partner}
  }
  function local(s,a){
    const busy=s.player.busy
    if(a.travel)return {mode:'walk'}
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
        rows.push((p.id<friend.id?[p,friend]:[friend,p]).map(q=>({...q,mode:'talk'})))
      }else rows.push([p])
    }
    return rows
  }
  function slots(people,counts,step){
    const positions=new Map()
    for(const row of groups(people)){
      const site=row[0].site
      if(!site)continue
      let n=counts.get(site)||0
      if(row.length===2)n=Math.ceil(n/3)*3
      for(const p of row){
        const dx=row.length===2?n%3-.5:[0,-1,1][n%3]
        positions.set(p.id,{dx:dx*step,dy:Math.floor(n/3)*step*1.2,state:p})
        n++
      }
      counts.set(site,row.length===2?n+1:n)
    }
    return positions
  }
  function phase(p){
    const t=root.document?.timeline?.currentTime||0
    const seed=Array.from(p.id).reduce((n,c)=>(n*31+c.charCodeAt(0))%2371,0)
    return `--beat:-${Math.round(t)+(p.action==='talk'?(p.left?1800:0):seed)}ms`
  }
  const group=(cls,art)=>`<g class="${cls}">${art}</g>`
  const box=(x,y,w,h,c,r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
  // 手与道具一起运动。锚点采用捏脸人偶的 100 × 122 坐标。
  function tools(action,{skin,coat,ink,paper,dot,line,path},atStove=false,shared=false){
    const hand=(x,y)=>dot(x,y,6,skin)
    const arm=d=>line(d,coat,12)
    const steam=group('bay-steam',line('M44 76q-5-4 0-9t0-8M54 76q-4-5 1-9','#fffce6',2.8))
    const rim='#fff6d9',shadow='#254562',gold='#ffc359'
    if(action==='tray'||action==='clear'){
      const full=action==='tray'
      const bowl=path('M28 78H72Q68 99 50 98Q32 99 28 78',shadow)+
        path('M31 80H69Q62 102 39 92Z',rim)+dot(50,78,22,rim,5)+dot(50,78,18,full?'#df8d3c':'#937953',3)+
        (full?steam+dot(48,76,13,'#ffeec0',5)+dot(50,75,6,gold,4)+dot(39,76,5,'#559963',3):'')
      const plates=shared?'<g data-portions="2"><g transform="translate(-7 26) scale(.72)">'+bowl+
        '</g><g transform="translate(35 26) scale(.72)">'+bowl+'</g></g>':bowl
      return arm('M31 76L19 96M69 76L81 96')+plates+box(12,94,76,6,'#7f3b2a',3)+
        box(10,93,80,3,gold)+hand(21,97)+hand(79,97)
    }
    if(action==='wipe')return arm('M35 76L23 92M65 76L77 88')+hand(24,92)+
      group('bay-scrub',group('bay-cloth',line('M57 81L79 88',coat,13)+
        box(59,89,45,11,'#277174',4)+box(63,88,39,5,'#8bdacd',3)+hand(81,85)))
    if(action==='eat'){
      const bowl=path('M27 82H69Q68 102 48 101Q29 100 27 82',shadow)+
        path('M29 83H67Q64 99 48 98Q33 97 29 83',rim)+line('M34 92Q48 98 62 92','#38a7a1',3)+
        dot(48,82,21,shadow,5)+dot(48,81,18,'#eaa047',4)+dot(44,80,10,paper,4)+dot(43,79,4,'#ffc03b',3)+
        dot(55,80,4,'#59ac66',3)+dot(60,81,3,'#de5434',2)
      return arm('M34 75L25 88L34 92')+arm('M66 75L78 85')+steam+bowl+hand(32,91)+
        group('bay-spoon',line('M79 74L57 82',ink,4)+line('M79 74L57 82',gold,2)+dot(57,81,6,rim,3)+
          dot(57,79,4,'#ed7e3d',2.4)+hand(75,76))
    }
    if(action==='talk'){
      const bubble=path('M66 8Q66 2 73 2H92Q99 2 99 10V16Q99 22 92 22H82L73 29L75 22Q66 22 66 15Z',ink)+
        box(68,4,29,16,rim,6)+path('M76 19L76 24L83 19',rim)+[75,82,89].map(x=>dot(x,12,2.3,'#196262')).join('')
      return arm('M34 75L25 92')+hand(25,92)+arm('M66 75L76 85')+
        group('bay-wave',arm('M76 85L86 72')+hand(87,70)+line('M86 70L84 65M89 70L91 65',skin,3.8))+
        group('bay-say',bubble)
    }
    if(action==='basket'){
      const basket=line('M30 87Q50 49 70 87','#80432e',5)+
        dot(35,78,8,'#44864e',10)+dot(43,76,8,'#a6cb5b',10)+dot(54,79,8,'#c93e2e')+
        dot(55,76,6,'#ff7243')+dot(64,76,7,'#76a943',10)+line('M64 80L70 69','#dece69',3)+
        path('M23 81H77L70 104H30Z','#73392b')+path('M26 84H74L68 101H32Z','#c47a36')+
        line('M24 82H76M30 91H70M33 97H67','#ffd06c',3)+line('M39 86L41 101M61 86L59 101','#84472d',2)
      return arm('M33 76L22 88M67 76L78 88')+group('bay-crate bay-basket',basket+hand(27,88)+hand(73,88))
    }
    if(action==='lift'){
      const carton=box(27,74,46,31,'#673a36',2)+box(29,76,42,26,'#ebb264')+
        box(29,76,10,26,'#c87c43')+box(50,76,9,13,paper)+line('M49 95h13m-13 4h8','#824436',2)
      return arm('M33 76L22 88M67 76L78 88')+group('bay-crate',carton+hand(29,91)+hand(71,91))
    }
    if(action==='pan'){
      const food=[0,1,2,3,4,5].map(i=>dot(48+i*6,82-i%2*5,4,['#e76c38',gold,'#77b456'][i%3])).join('')
      const wok=group('bay-wok',line('M20 87L44 92',ink,7)+hand(28,89)+steam+
          group('bay-toss',food)+path('M37 85H89Q84 104 60 102Q44 101 37 85',shadow)+
          line('M37 85H88','#7c9fba',4)+line('M47 92Q53 98 65 98','#7695a2',2))
      if(atStove)return arm('M34 75L24 90M65 75L69 85')+hand(24,90)+group('bay-pot-grip',wok)
      return arm('M34 75L24 90M66 76L78 86')+hand(78,86)+wok
    }
    if(action==='pour'){
      const pot=line('M24 77Q10 76 14 87Q14 93 24 92',ink,5)+
        path('M23 72H43L47 83L60 78L54 90L44 96H23Q15 85 23 72',ink)+
        path('M24 75H41L46 86L56 81L51 89L42 93H23Q20 84 24 75','#49a6ad')+
        box(20,71,26,4,gold,2)+dot(33,69,4,ink)+line('M27 79L25 87',rim,3)
      return arm('M34 76L19 86M66 76L80 96')+group('bay-flow',line('M62 83L65 99','#ffc957',4))+
        group('bay-pot',pot+hand(17,85))+line('M76 98Q89 96 81 104H74',rim,4)+
        box(52,94,26,16,ink,5)+box(54,95,22,13,rim,4)+dot(65,95,11,'#97523b',3)+hand(79,103)
    }
    if(action==='write')return arm('M33 75L24 88M66 75L78 87')+
      box(28,73,42,32,'#643a36')+box(30,75,38,27,paper)+line('M36 81H62M36 87H51M36 94H57','#ad8563',2)+hand(30,93)+
      group('bay-pencil',line('M55 96L81 69',ink,6)+line('M57 94L80 70',gold,4)+hand(70,83))
    return group('bay-arm-a',arm('M35 76L23 90')+hand(23,93))+
      group('bay-arm-b',arm('M65 76L77 90')+hand(77,93))
  }
  function rig(p,art){
    const {hairBack,head,torso,dot,path,line,ink}=art
    const {action}=p
    const leg=(x,side,cls)=>group(cls,line(`M${x} 95v16`,'#334558',11)+
      line(`M${x} 112h${side*6}`,ink,11)+line(`M${x-4*side} 117h${side*14}`,'#fff2ce',2.5))
    const seat=action==='eat'&&!p.spot?path('M22 94H78V118H72V101H28V118H22Z','#703632')+box(20,94,60,6,'#d08046'):''
    const mouth=['eat','talk'].includes(action)?group('bay-mouth',dot(50,58,5,ink,4)+dot(50,60,3,'#f37870',1.8)):''
    const eyes=group('bay-head',head+mouth)
    const prop=p.basket?'basket':p.task==='carry'?'lift':p.task==='serveDish'?'tray':p.task==='clear'?'clear':action
    const body=group('bay-body',group('bay-head',hairBack)+torso+eyes+tools(prop,art,p.indoors,p.shared))
    const feet=leg(40,-1,'bay-leg-a')+leg(60,1,'bay-leg-b')
    return `<g data-motion="${action}" data-task="${p.task||''}" style="${phase(p)}"><g class="bay-facing" transform="${p.left?'translate(100 0) scale(-1 1)':''}">${seat+feet+body}</g></g>`
  }
  function draw(person,state){
    const p=pose(state,person.id)
    p.basket=!!state.basket
    p.shared=!!state.shared
    return faces.draw(person,false,art=>rig(p,art))
  }
  // 像素居民保留原画与六帧步态。把活动道具绘在相同动作坐标上。
  function overlay(p){
    if(['walk','idle'].includes(p.action)&&p.task!=='serveDish')return ''
    return faces.draw({look:faces.defaults,coat:2},false,art=>
      `<g data-motion="${p.action}" data-task="${p.task||''}" style="${phase(p)}">${tools(p.task==='serveDish'?'eat':p.action,art,p.indoors)}</g>`)
  }
  // 调整同行者在镜头内的间隔，不改路线或进度。侧身相向的行人各让半步。
  function spread(points,gap,standing=[]){
    const offsets=points.map(()=>({x:0,y:0}))
    for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
      const a=points[i],b=points[j],dx=b.x-a.x,dy=b.y-a.y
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
      return {...p,x,y:p.y+offsets[i].y+detour}
    })
  }
  // 每个视图只维护一组仍在移动的节点，渲染不写入世界时间或存档。
  const paths=new Map()
  let timer
  function follow(layer,tracks){
    paths.delete(layer)
    if(!tracks.length)return
    const pins=layer.querySelectorAll('[data-route]')
    const standing=layer.tagName==='g'?
      Array.from(layer.querySelectorAll(':scope > g:not([data-route])'),el=>{
        const m=el.transform.baseVal[0].matrix
        return {x:m.e,y:m.f}
      }):
      Array.from(layer.querySelectorAll('.pin:not([data-route])'),el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}))
    paths.set(layer,{standing,walkers:tracks.map((move,i)=>({move,el:pins[i]}))})
    const update=()=>{
      for(const [el,{standing,walkers:list}] of paths){
        if(!el.isConnected||el.closest('dialog:not([open])')){paths.delete(el);continue}
        if(root.document.hidden)continue
        const positions=spread(list.map(t=>t.move()),el.tagName==='g'?72:54,standing)
        for(const [i,{el:pin}] of list.entries()){
          const {x,y,left}=positions[i]
          if(pin.tagName==='g')pin.setAttribute('transform',`translate(${x} ${y})`)
          else {pin.style.left=x+'px';pin.style.top=y+'px'}
          pin.querySelector('.bay-facing')?.setAttribute('transform',left?'translate(100 0) scale(-1 1)':'')
          const sprite=pin.querySelector('.body-sprite')
          if(sprite)sprite.style.transform=left?'scaleX(-1)':''
        }
      }
      if(!paths.size){clearInterval(timer);timer=null}
    }
    update()
    if(!timer&&paths.size)timer=setInterval(update,125)
  }
  const api={pose,draw,local,overlay,follow,groups,slots,spread}
  if(node)module.exports=api
  else root.BayMotion=api
})(globalThis)
