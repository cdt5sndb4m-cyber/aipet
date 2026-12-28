// 动作只读世界快照。动画相位与节点寿命分离，换镜头和刷新联机名单不会重做第一帧。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const faces=node?require('./faces.js'):root.BayFaces
  const kitchen=['tushu20','chaoxi3','zhonglou17','beike26','xingang55']
  const shiftTools=node?require('./shift-art.js'):root.bayShiftArt
  const actions={brush:'brush',stamp:'stamp',knead:'knead',scope:'scope',oven:'oven',light:'light',plate:'plate',serve:'idle',wait:'idle',write:'write',approach:'walk',cook:'pan',pour:'pour',fetch:'lift',carry:'walk',place:'lift',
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

  const mirror=art=>'<g transform="translate(100 0) scale(-1 1)">'+art+'</g>'
  function meal({p,o,l,lin,star},full){
    const edge='#362842',rim='#fff7e1'
    p('M28 80Q28 101 50 101Q72 101 72 80Z',lin(29,82,71,82,'#285775','#598eaa',rim,'#c2e9de','#266581'),edge,1.45)
    p('M30 87Q50 95 70 87L66 94Q50 102 34 94Z','#207682')
    p('M40 98Q49 100 60 98V102H40Z','#353a59',edge,.74)
    l('M32 90Q50 99 68 90M40 99Q50 101 60 99','#ffce78',1.16)
    o(50,81,22,6.25,rim,edge,1.33)
    o(50,81,19.5,4.5,full?'#d97d39':'#ba9f99')
    if(!full){l('M38 82Q53 85 63 81','#e5c7ae',1.1);return}
    p('M32 81Q39 74 50 78L60 75Q67 76 68 80L62 82H35Z','#ffbc54')
    o(44,79,9.9,4.6,'#fff5c9')
    o(44,78,4.5,3.55,'#ff992d','#e46734',.83)
    p('M51 82Q51 72 58 77Q59 70 63 75Q67 79 57 82Z','#4f8746')
    l('M56 80L61 76','#bae368',1.38)
    o(64,80,3.24,2.12,'#db5139')
    star(42,77,1.82)
    star(36,88,2.31)
    l('M41 96L45 97',rim,1)
  }

  // 原有像素居民的立绘自带手臂和进餐姿势。让道具沿用同一套定位，避免多画肢体。
  function tools(action,art,atStove=false,shared=false,sprite=false){
    const {ink,paper,dot,line,path,prop}=art
    const arm=(x,y)=>sprite?'':art.reach(x,y)
    const hand=(x,y)=>sprite?'':'<g transform="translate('+x+' '+y+') scale('+(x>50?-1:1)+' 1) translate(-22 -93)">'+art.hand()+'</g>'
    const steam=group('bay-steam',line('M44 76q-5-4 0-9t0-8M54 76q-4-5 1-9','#fffce6b3',2.36))
    if(['brush','stamp','scope','light','knead','oven','plate'].includes(action))return shiftTools(action,art,arm,hand)
    if(action==='tray'||action==='clear'){
      const full=action==='tray'
      const bowl=()=>prop(full?'meal':'empty',b=>meal(b,full))+(full?steam:'')
      const plates=shared?'<g data-portions="2"><g transform="translate(-7 24) scale(.72)">'+bowl()+
        '</g><g transform="translate(35 24) scale(.72)">'+bowl()+'</g>':'<g transform="translate(0 -5)">'+bowl()+'</g>'
      return arm(21,97)+arm(79,97)+plates+prop('tray',({p,l,lin})=>{
        p('M11 94H89L85 101H15Z',lin(20,94,20,101,'#fda855','#aa5034','#643044'),ink,1.3)
        l('M12 95H88','#ffdc8c',1.6)
      })+hand(21,97)+hand(79,97)
    }
    if(action==='wipe')return arm(24,92)+hand(24,92)+arm(84,86)+
      group('bay-scrub',group('bay-cloth',prop('cloth',({p,l,lin})=>{
        p('M61 88Q73 85 93 88L98 97Q88 100 60 99Z',lin(74,87,74,99,'#bcf3e0','#42b4a4','#257483'),ink,1.2)
        l('M63 91H91M65 96H81','#daffe1',1.4)
      })+hand(81,87)))
    if(action==='eat'){
      if(sprite)return steam
      return arm(31,91)+arm(77,77)+prop('meal',b=>meal(b,true))+steam+hand(31,91)+
        group('bay-spoon',prop('spoon',({p,o,l})=>{
          l('M79 76L51 82',ink,3.9)
          l('M79 76L51 82','#f8bc6d',2.1)
          p('M43 81H55Q54 88 45 85Z',paper,ink,1)
          o(49,80,5.4,2.88,'#e36527')
          o(48,79,2.38,1.37,'#ffde77')
        })+hand(77,77))
    }
    if(action==='talk'){
      const bubble=path('M66 8Q66 2 73 2H92Q99 2 99 10V16Q99 22 92 22H82L73 29L75 22Q66 22 66 15Z',ink)+
        box(68,4,29,16,paper,6)+path('M76 19L76 24L83 19',paper)+[75,82,89].map(x=>dot(x,12,2.3,'#196262')).join('')
      return sprite?group('bay-say',bubble):'<g transform="translate(10 19)">'+group('bay-say',bubble)+'</g>'
    }
    if(action==='basket'||action==='lift'){
      const basket=action==='basket'
      const goods=basket?prop('basket',({p,l,o,lin,sun})=>{
        l('M30 87Q50 48 70 87','#703539',5.4)
        l('M30 86Q50 48 70 86','#f6b752',2.5)
        p('M27 83Q22 67 32 72Q36 64 42 73Q54 75 43 85M56 83C58 71 68 64 69 72Q77 70 68 84',
          lin(30,68,30,83,'#caef82','#68ac50','#31704d'),'#275347',1.12)
        l('M32 74L37 81M40 80L41 75M64 80L68 72','#dfef9a',1.58)
        o(52,77,7.7,7.4,sun(50,74,8,'#ffc067','#f5633c','#b32937'),ink,.76)
        p('M52 72L47 71L50 70L51 67L53 70L57 69L54 72Z','#397342')
        p('M23 81H77L70 104H30Z',lin(24,90,76,94,'#a05232','#ef9641','#b86532','#743636'),ink,1.5)
        for(const x of [33,41,50,59,67])l('M'+x+' 84L'+(x+(50-x)*.2)+' 102','#784139',1.82)
        l('M28 90H72M30 97H70','#ffcb63',2.45)
        l('M24 82H76M31 102H69','#ffda80',2.9)
        l('M26 85H74M32 100H68','#8c4034',1.72)
      }):prop('parcel',({p,l,lin})=>{
        p('M27 75L33 70H67L73 75V104L27 104Z',lin(30,74,64,102,'#ffce80','#e8a760','#c57c49'),'#583341',1.6)
        p('M27 75L33 70H67L73 75Z','#ffe3a5')
        p('M28 76H38V103H28Z','#a65c42')
        l('M28 75H72M38 75V103M38 75L42 70','#6c3a38',1.15)
        p('M49 71H57L60 76V88L57 86L55 88L53 86L51 88V76Z',paper)
        l('M47 94H65M47 99H57','#854031',1.86)
      })
      const x=basket?27:29,y=basket?88:91
      return arm(x,y)+arm(100-x,y)+group(basket?'bay-crate bay-basket':'bay-crate',goods)+hand(x,y)+hand(100-x,y)
    }

    if(action==='pan'){
      const food=prop('food',({p,o})=>{
        for(let i=0;i<6;i++){
          const x=47+i*6,y=82-i%2*5
          o(x,y,4.5,3.83,['#f16b35','#ffc44a','#77b456'][i%3],'#71353e',.64)
          o(x-1,y-1.6,1.77,1.12,'#ffea9f')
        }
      })
      const wok=group('bay-wok',prop('handle',({l})=>{
        l('M20 87L44 92',ink,7.7)
        l('M20 86L44 91','#985442',4.12)
        l('M19 85L42 90','#ef9a50',1.24)
      })+hand(28,89)+steam+group('bay-toss',food)+prop('pan',({p,l,lin})=>{
        p('M37 85H89Q84 104 60 102Q44 101 37 85Z',lin(42,90,82,96,'#41698d','#314e6d','#19283e','#354774'),ink,1.53)
        l('M38 85H88','#98b5cc',3.16)
        l('M40 84H72M47 92Q51 97 59 98','#cce1dc',1.7)
        l('M75 89H82','#536f9a',1.54)
      }))
      return atStove?arm(24,90)+arm(69,85)+hand(24,90)+group('bay-pot-grip',wok):
        arm(28,89)+arm(78,86)+hand(78,86)+wok
    }
    if(action==='pour'){
      const pot=prop('pot',({p,l,o,lin,star})=>{
        l('M26 78Q9 73 14 87Q14 93 24 92',ink,5)
        l('M26 78Q9 73 14 87Q14 93 24 92','#ffbe68',2.35)
        p('M23 73H43Q47 76 47 84L59 79L53 90L43 95H23Q14 86 23 73Z',
          lin(17,83,52,94,'#147285','#61d8ca','#348783','#145976'),ink,1.54)
        l('M23 74L42 74M23 92L44 92','#ffd072',2.77)
        p('M20 72Q33 63 46 72Z','#fbd178',ink,1)
        o(33,67.8,3.16,2.66,ink)
        l('M25 78Q21 83 24 86M28 88L30 89',paper,1.69)
        star(35,83,3.63,paper)
      })
      return arm(17,85)+arm(79,101)+group('bay-flow',line('M59 82L65 98','#ffcb75',2.9))+
        group('bay-pot',pot+hand(17,85))+prop('cup',({p,l,o,lin})=>{
          l('M76 98Q89 96 81 104H74',ink,5.7)
          l('M76 98Q89 96 81 104H74',paper,3)
          p('M52 95H78Q77 111 65 110Q52 111 52 95Z',lin(52,97,78,97,'#d19081',paper,'#e3c4ad'),ink,1.17)
          o(65,95,13,3.55,paper,ink,1.12)
          o(65,95,10.8,2.39,'#9f502e')
          l('M56 103Q63 107 74 103','#429599',1.88)
        })+hand(79,102)
    }
    if(action==='write')return arm(30,93)+arm(72,81)+prop('journal',({p,l,lin})=>{
      p('M28 74L69 71L72 103L30 105Z',lin(31,75,70,105,'#873c36','#3e2435'),ink,1.4)
      p('M31 76L66 74L68 100L33 102Z',paper)
      l('M36 81L60 80M36 87L53 86M36 93L57 92','#ba8466',1.68)
      l('M41 74L41 102','#e18f80',.85)
    })+hand(30,93)+group('bay-pencil',prop('pencil',({p,l})=>{
      l('M55 96L81 69',ink,5.62)
      l('M57 94L80 70','#ffa437',3.3)
      p('M77 71L79 68L83 71L81 74Z','#f26263')
    })+hand(70,83))
    return ''
  }
  function rig(p,art){
    const {action}=p
    const prop=p.basket?'basket':p.task==='carry'?'lift':p.task==='serveDish'?'tray':p.task==='clear'?'clear':action
    const facing=body=>`<g data-motion="${action}" data-task="${p.task||''}" style="${phase(p)}"><g class="bay-facing" transform="${p.left?'translate(100 0) scale(-1 1)':''}">${body}</g></g>`
    const seated=action==='eat'&&!p.spot||['idle','talk','eat'].includes(action)&&/^seat\d+$/.test(p.spot)
    if(prop==='idle'&&!seated)return facing(art.rest())
    if(art.original&&!seated&&(prop==='walk'||prop==='talk'))
      return facing(art.original()+(prop==='talk'?art.atChest(tools(prop,art)):''))
    const {hairBack,head,dot,path}=art
    const seat=seated&&!p.spot?box(27,58,46,37,'#734134',6)+box(29,60,42,30,'#b27551',4)+
      box(24,90,6,28,'#79463b')+box(70,90,6,28,'#79463b')+box(21,88,58,9,'#99543b',4)+
      box(21,87,58,7,'#327274',3)+box(24,88,52,2,'#6aada0'):''
    const y=art.mouthY??58.75
    const mouth=['eat','talk'].includes(action)?group('bay-mouth',dot(50,y,3.6,'#74273b',2.9)+dot(50,y+1.25,2.53,'#ff8881',1.35)):''
    const eyes=group('bay-head',art.atHead(head+mouth))
    const torso=art.originalLower?art.jacket:seated&&art.flared?'<g transform="translate(50 57) scale(1.04 .72) translate(-50 -57)">'+art.hem+'</g>'+art.jacket:
      action==='walk'&&art.flared?group('bay-hem',art.hem)+art.jacket:art.torso
    const hands=prop==='walk'||prop==='talk'||prop==='idle'?art.arms(prop):''
    const body=group('bay-body',torso+eyes+hands+art.atChest(tools(prop,art,p.indoors,p.shared)))
    const leg=i=>seated?art.sideLeg(i,i?3:-3,i?-5:5,true):art.sideLeg(i)
    const feet=art.originalLower?art.originalLower(seated):action==='talk'&&!seated?art.stanceLegs():group('bay-leg-a',leg(0))+group('bay-leg-b',leg(1))
    const hair=hairBack?group('bay-body',group('bay-head',hairBack)):''
    const lower=layer=>'<g class="bay-seated" transform="translate(0 16)">'+layer+'</g>'
    return seated?facing(seat+lower(art.back+hair)+feet+lower(body)):facing(art.back+hair+feet+body)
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
      `<g data-motion="${p.action}" data-task="${p.task||''}" style="${phase(p)}">${tools(p.task==='serveDish'?'tray':p.action,art,p.indoors,p.shared,true)}</g>`)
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
