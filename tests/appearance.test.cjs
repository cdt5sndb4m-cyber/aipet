const test=require('node:test')
const assert=require('node:assert/strict')
const F=require('../World/faces')
const M=require('../World/motion')
const C=require('../World/city')

// 一个场景里的 SVG 共用文档 ID 空间。衣袖、左右脚和双人餐都不能串色。
function checkPaint(html){
  assert.doesNotMatch(html,/NaN|undefined|Infinity/)
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
  const seen=new Set(ids)
  assert.equal(ids.length,seen.size)
  for(const [,key] of html.matchAll(/url\(#([^)]+)\)/g))assert.ok(seen.has(key),key)
  for(const [,key] of html.matchAll(/<use\b[^>]*\shref="#([^"]+)"/g))assert.ok(seen.has(key),key)
}

// IDs change for every SVG instance, including the piece shared above
// and below the sleeve seam. Compare the artwork after normalizing them.
const strip=svg=>svg.replace(/(bay-(?:paint|lock|skin|throat|drape|panel)|cornea)-\d+/g,'$1')

const pigments=svg=>[...svg.matchAll(/data-fabric="(\w+)" data-dye="(\d)"/g)].map(m=>m[1]+'-'+m[2]).sort()

test('八种染料分别作用于上衣、下装和鞋，单品、挥手和见面记忆使用相同色号',()=>{
  const T=require('../World/tailor'),E=require('../World/session')
  assert.equal(T.dyeNames.length,8)
  const gallery=[]
  for(let i=0;i<8;i++){
    const dye=i,hem=(i+1)%8,sole=(i+3)%8
    const p={id:'player',coat:2,look:{...F.wardrobe,frame:1,bottom:2,shoes:0,dye,hem,sole}}
    assert.deepEqual(E.encounters.style(p).colors,[dye,hem,sole].map(k=>T.dyeNames[k]))
    const expected=['captain-'+dye,'cargoP-'+hem,'shoe0-'+sole]
    for(const [j,key] of T.slots.entries()){
      const sample=F.sample(p,key)
      assert.deepEqual(pigments(sample),[expected[j]])
      assert.match(sample,/<feComposite in2="SourceGraphic" operator="atop"/)
      gallery.push(sample)
    }
    for(const svg of [F.draw(p),M.draw(p,{mode:'talk',teaAct:{part:'wave',age:1300}},true)]){
      assert.deepEqual(pigments(svg),expected)
      gallery.push(svg)
    }
  }
  checkPaint(gallery.join(''))
})

test('雨天穿上买来的衣靴时只染对应款式，小鲸和晚灯保留自带裙装',()=>{
  const T=require('../World/tailor'),I=require('../World/identity')
  for(const id of ['shen','wandeng','npc5']){
    const base=id==='npc5'?{id,...F.staffLook(5)}:I.local({id})
    const w={...T.wardrobe(1,id),style:0,tint:4,receipts:[{id:'slicker'},{id:'wellies'}]}
    const p=T.fit(base,T.wear(w,'雨','out',null,id).suit,F)
    const expected=id==='npc5'?['cargoP-1','rain-4','shoe3-5']:['rain-4','shoe3-5']
    const still=F.draw(p),walk=M.draw(p,{mode:'walk'})
    assert.deepEqual(pigments(still),expected)
    assert.deepEqual(pigments(walk),expected)
    checkPaint(still+walk)
  }
})

test('外观沿用旧存档色号，每个捏脸选项都影响原稿',()=>{
  const draw=look=>strip(F.draw({look,coat:0},true))
  const base=draw(F.defaults)
  assert.match(base,/viewBox="0 0 100 92"/)
  for(const [key,count] of Object.entries(F.limits)){
    const variants=new Set()
    for(let i=0;i<count;i++)variants.add(draw({...F.defaults,[key]:i}))
    assert.equal(variants.size,count,key)
  }
  for(const coat of [-1,4,null,'0'])assert.throws(()=>F.draw({look:F.defaults,coat}),/外套/)
})

test('同屏人像、走路与端两人餐共用原稿，保留原画的进食动作',()=>{
  const p={id:'player',...F.staffLook(1)}
  const walk=M.draw(p,{mode:'walk',point:{left:true}})
  const tray=M.draw(p,{task:'serveDish',shared:true})
  assert.match(walk,/viewBox="0 0 100 122"/)
  assert.match(walk,/bay-eyes/)
  assert.match(tray,/data-portions="2"/)
  checkPaint(F.draw(p)+F.draw(p,true)+walk+tray)
  const eating=M.overlay({id:'gemini',action:'eat'})
  assert.match(eating,/bay-steam/)
  assert.doesNotMatch(eating,/bay-spoon|bay-arm/)
  assert.match(M.draw(p,{mode:'meal'}),/bay-spoon/)
})

test('同一位居民每次配装相同，店员和街坊在各自名册内不重样',()=>{
  function check(rows,appearance){
    const keys=rows.map(i=>{
      const avatar=appearance(i)
      assert.deepEqual(avatar,appearance(i))
      assert.ok(F.palettes.coat[avatar.coat])
      return JSON.stringify([avatar.coat,F.validate(avatar.look)])
    })
    assert.equal(new Set(keys).size,rows.length)
  }
  check(C.staff.map(p=>Number(p.id.slice(3))),F.staffLook)
  check(C.zones.slice(1).flatMap(z=>z.locals.map(p=>p.ix)),C.appearance)
})

const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
test('店员、供货员和通勤者在名册、街头、用餐和聊天时都能凭面貌与衣色认出来',()=>{
  const folk=require('../World/folk'),sheets=new Set(),seen=new Set()
  const staff=C.staff.map((n,i)=>({id:n.id,...F.staffLook(i)}))
  const carriers=Array.from({length:4},(_,i)=>({id:'supply'+i,...F.staffLook(i)}))
  const residents=C.zones.slice(1).flatMap(z=>z.locals.map(p=>({id:p.id,...C.appearance(p.ix)})))
  for(const p of residents){
    const f=folk.design(p),key=[f.index,f.coat,f.color].join('/')
    assert.ok(!seen.has(key),key)
    seen.add(key)
  }
  assert.equal(seen.size,1701)
  assert.equal(new Set([...staff,...carriers].map(p=>folk.design(p).index)).size,24)
  for(const p of [...staff,...carriers,...residents.slice(0,32)]){
    const f=folk.design(p)
    const poses=[F.draw(p,true),F.draw(p),M.draw(p,{mode:'walk'}),M.draw(p,{task:'dine'}),M.draw(p,{task:'chat'})]
    for(const html of poses){
      assert.ok(html.includes('data-face="'+f.index+'"'))
      assert.ok(html.includes('data-folk="'+p.id+'"'))
      sheets.add(html.match(/href="(folk-(?:harbor|hills)\.png)"/)[1])
    }
    checkPaint(poses.join(''))
  }
  assert.equal(sheets.size,2)
  for(const file of [...sheets,'folk-stars.png','wenxin_idle.png','yuanbao_idle.png']){
    const data=fs.readFileSync(path.join(__dirname,'../World/portraits',file))
    assert.equal(data[25],6)
    assert.ok(data.readUInt32BE(16)>=1200&&data.readUInt32BE(20)>=1200)
  }
  assert.ok(!folk.design({id:'player'}))
  assert.ok(!folk.design({id:'npc0" onclick='}))
})
test('主角和街坊在地图上有自己的动作头像，自带立绘和捏脸不会被套用',()=>{
  const W=require('../World/identity'),B=require('../World/catalog')
  for(const p of Object.values(B.profiles)){
    const html=M.draw(W.local(p),{mode:'walk'})
    assert.ok(html.includes('data-face="'+p.id+'"'))
    if(p.id==='shen')assert.match(html,/class="shen-strip"><image href="shen_stride.png"/)
    else{
      assert.ok(html.includes(p.id+'_idle.png'))
      assert.match(html,/bay-leg-a/)
    }
    checkPaint(html)
  }
  assert.equal(W.local({...B.roster.shen,picture:'image'}),null)
  assert.doesNotMatch(M.draw({id:'player',look:F.defaults,coat:1},{mode:'walk'}),/folk-/)
  for(const [id,task,prop] of [['wenxin','brush','bay-pencil'],['yuanbao','stamp','bay-postmark']]){
    const html=M.draw(W.local(B.profiles[id]),{task})
    assert.ok(html.includes(prop))
    checkPaint(html)
  }
})
function portraitRenderer(){
  const context={BayFaces:F,BayIdentity:require('../World/identity')}
  vm.runInNewContext(fs.readFileSync(require.resolve('../World/portrait'),'utf8'),context)
  return context.BayPortrait
}

test('挥手只在请求时加载，收步与起步可换脚，站定后共用同一侧手掌',()=>{
  const actor=require('../World/identity').local({id:'shen'})
  const png=fs.readFileSync(path.join(__dirname,'../World/art/shen_hello.png'))
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[8*224,12*336])
  assert.doesNotMatch(M.draw(actor,{task:'approach'}),/shen_hello/)
  const cells=new Set()
  for(let frame=0;frame<72;frame++){
    const entry=M.helloFrame(frame,false),other=M.helloFrame(frame,true)
    assert.equal(entry,frame)
    if(frame<12||frame>=60)assert.ok(other>=72&&other<96)
    else assert.equal(other,entry)
    cells.add(entry);cells.add(other)
  }
  assert.equal(cells.size,96)
  for(const invalid of [-1,72,NaN,2.5])assert.equal(M.helloFrame(invalid,true),null)
})

test('一包只抬一次，靠站两分钟内的签收和装车窗口互不覆盖，自带服装外保留原穿搭',()=>{
  const actor=require('../World/identity').local({id:'shen'})
  const png=fs.readFileSync(path.join(__dirname,'../World/art/shen_pier.png'))
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[10*224,12*336])
  const shipment={phase:'load',pending:2,minutesLeft:1}
  const state={spot:'pierGoods',task:'fetch',shipment,subminute:3485}
  const art=M.draw(actor,state)
  assert.match(art,/shen_pier.png/)
  assert.match(art,/--beat:-63485ms/)
  assert.doesNotMatch(M.draw(actor,{task:'fetch'}),/shen_pier/)
  const T=require('../World/tailor')
  const work=fs.readFileSync(path.join(__dirname,'../World/art/shen_dockwear.png'))
  assert.deepEqual([work.readUInt32BE(16),work.readUInt32BE(20)],[10*224,12*224])
  const dressed=parts=>T.fit(actor,{coat:3,bottom:1,shoes:1,...parts},F)
  for(const parts of [{bottom:6},{bottom:7},{shoes:3},{shoes:4,bottom:2}]){
    const outfit=M.draw(dressed(parts),state)
    assert.match(outfit,/shen_dockwear\.png/)
    assert.doesNotMatch(outfit,/shen_pier\.png/)
    assert.match(outfit,/--rows:-960px/)
    assert.match(outfit,/--beat:-63485ms/)
    assert.equal((outfit.match(/data-leg=/g)||[]).length,2)
    if(parts.bottom===6)assert.match(outfit,/wear-lower\.png/)
    checkPaint(outfit)
  }
  for(const person of [dressed({coat:5}),{...actor,ornament:1},{...actor,rearHair:0}])
    assert.doesNotMatch(M.draw(person,state),/shen_(pier|dockwear)/)
  for(let i=1;i<=14;i++){
    const slots=M.loadingSlots({...shipment,pending:i})
    assert.equal(slots.length,i)
    assert.equal(slots[0],0)
    assert.ok(slots.at(-1)*4+7.8<=120)
    assert.ok(slots.every((v,j)=>!j||v>=slots[j-1]+2))
  }
  for(const pending of [0,-1,2.5,15,'3',NaN])assert.deepEqual(M.loadingSlots({...shipment,pending}),[])
  for(const phase of ['pack','empty','market','sent','closed','count'])
    assert.deepEqual(M.loadingSlots({...shipment,phase}),[])
})

test('小鲸按路段朝向取五组步态，换装、道具和借用形象保留原动作',()=>{
  const W=require('../World/identity'),T=require('../World/tailor')
  const p=W.local({id:'shen'})
  const png=fs.readFileSync(path.join(__dirname,'../World/art/shen_stride.png'))
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[10*224,12*336])
  const turn=fs.readFileSync(path.join(__dirname,'../World/art/shen_turn.png'))
  assert.deepEqual([turn.readUInt32BE(16),turn.readUInt32BE(20)],[16*224,12*336])
  const directions=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]]
  const expected=[0,1,2,3,4,-3,-2,-1]
  assert.deepEqual(directions.map(([x,y])=>M.heading(x,y)),expected)
  assert.equal(M.heading(-.001,-1),4)
  for(const heading of expected){
    const html=M.draw(p,{mode:'walk',heading})
    assert.match(html,/href="shen_turn.png" x="805"/)
    assert.ok(html.includes(`translateX(${heading<0?100:0}px) scaleX(${heading<0?-1:1})`))
    assert.ok(html.includes('--shen-view:'+Math.abs(heading)+';--near-foot:'+Number(heading<0)))
    checkPaint(html)
  }
  assert.match(M.draw(p,{mode:'walk',left:true}),/translateX\(100px\) scaleX\(-1\);--shen-view:2;/)
  for(const state of [{mode:'walk',basket:true},...['carry','serveDish','clear','chat','dine','wait'].map(task=>({task}))])
    assert.doesNotMatch(M.draw(p,state),/shen_stride/)
  const suit={coat:3,bottom:1,shoes:1}
  for(const changed of [{coat:1},{bottom:2},{shoes:2}])
    assert.doesNotMatch(M.draw(T.fit(p,{...suit,...changed},F),{task:'approach'}),/shen_stride/)
  for(const actor of [{...p,ornament:2},{...p,rearHair:0},W.local({id:'guest',custom:true,model:'shen'})])
    assert.doesNotMatch(M.draw(actor,{mode:'walk'}),/shen_stride/)
})

test('小鲸转身从当前朝向沿短弧逐格经过中间姿势，背面左右衔接',()=>{
  assert.deepEqual(M.turnPath(3,-3).map(n=>n*45),[150,165,180,-165,-150,-135])
  assert.deepEqual(M.turnPath(-3,3).map(n=>n*45),[-150,-165,180,165,150,135])
  assert.deepEqual(M.turnPath(0,-2).map(n=>n*45),[-15,-30,-45,-60,-75,-90])
  for(let u=-11;u<=12;u++)for(let v=-11;v<=12;v++){
    const a=u/3,b=v/3
    const path=M.turnPath(a,b)
    assert.equal(path.length,Math.min(Math.abs(u-v),24-Math.abs(u-v)))
    assert.equal(path.at(-1)??a,b)
    for(const [k,n] of path.entries()){
      const step=Math.abs(n*3-(k?path[k-1]:a)*3)
      assert.ok(step===1||step===23)
    }
  }
})

test('小鲸先移眼后转身，镜像时注视方向同步翻转，转完放开表情',()=>{
  for(let u=-11;u<=12;u++)for(let v=-11;v<=12;v++){
    const i=u/3,j=v/3
    const plan=M.turnPlan(i,j)
    if(i===j){assert.equal(plan.length,0);continue}
    assert.deepEqual(plan.map(p=>p.n),[i,...M.turnPath(i,j)])
    assert.equal(plan[0].at,0)
    assert.ok(plan[1].at>=100)
    assert.ok(plan.at(-1).at<=600)
    assert.equal(plan.at(-1).focus,null)
    for(let k=1;k<plan.length;k++){
      const start=plan[k-1],end=plan[k]
      assert.ok(end.at>start.at)
      const dx=Math.sin((end.n-start.n)*Math.PI/4)*(start.n<0?-1:1)
      assert.equal(start.focus,dx>0?1:2)
    }
  }
})

test('室内绕过柜台和餐椅的同一条路线同时驱动位置和朝向',()=>{
  const V=require('../World/venue'),p=require('../World/identity').local({id:'shen'})
  const context={BayFixtures:require('../World/fixtures'),BayArcade:require('../World/arcade'),BayRoomArt:()=>''}
  vm.runInNewContext(fs.readFileSync(require.resolve('../World/venue'),'utf8'),context)
  for(const [spot,rows] of [['stove',[4,4,2]],['seat2',[3,2,0]]]){
    const cast=[{name:'小鲸',state:{task:'approach',spot,from:'entry'},art:state=>M.draw(p,state)}]
    const html=context.BayVenue.render(C.sites.chaoxi3,540,false,6,cast,13400)
    const path=V.path('entry',spot,V.floor(true,true,true))
    assert.equal(path.length,rows.length+1)
    const position=[...html.matchAll(/([\d.]+)%\{left:/g)].map(m=>Number(m[1]))
    assert.equal(position.at(-1),100)
    const turns=[...html.matchAll(/([\d.]+)%(?:,100%)?\{transform:translateX[^;]+;--shen-view:(\d+)/g)]
    const actual=turns.map(m=>Number(m[2]))
    assert.deepEqual(actual,spot==='stove'?[4,4,4,12,11,3,10,9,2]:[3,3,10,9,2,2,8,7,1,6,5,0])
    rows.forEach((n,i)=>{
      const at=turns.findIndex(m=>Math.abs(Number(m[1])-position[i])<1e-8)
      assert.equal(actual[at],n)
    })
    assert.match(html,/--age:-13400ms/)
    checkPaint(html)
  }
})
test('九款头发和四套衣服在名片、地图、室内和乘车头像使用同一份搭配',()=>{
  const data=fs.readFileSync(path.join(__dirname,'../World/portraits/look-hair.png'))
  assert.equal(data.readUInt32BE(16),1254)
  assert.equal(data.readUInt32BE(20),1254)
  assert.equal(data[25],6)
  for(let hair=0;hair<F.ranges.hair;hair++)for(let coat=0;coat<4;coat++){
    const look={...F.wardrobe,hair,color:hair%8,iris:5,dye:6,extra:1,clip:4,cheek:1,bag:3,shoes:2}
    const p={id:'player',look,coat}
    const art=[F.draw(p),F.draw(p,true),M.draw(p,{mode:'walk'}),M.draw(p,{indoors:true,task:'dine'}),M.draw({...p,id:'d0041c65ed9fb715'},{task:'chat'})]
    for(const h of art){
      assert.match(h,/href="look-hair.png"/)
      assert.ok(h.includes('data-hair="'+hair+'"'))
      assert.ok(h.includes('data-look="'+[coat,...Object.values(look)].join(',')+'"'))
      assert.doesNotMatch(h,/look-courier|folk-|<script/)
    }
    checkPaint(art.join(''))
  }
})
test('分层捏脸的每个选项都改变画面，额外字段、缺件和越界值无效',()=>{
  const clean=s=>strip(s.replace(/data-[a-z]+="[^"]*"/g,''))
  for(const [key,count] of Object.entries(F.ranges)){
    const variants=new Set()
    for(let i=0;i<count;i++){
      const look={...F.wardrobe,[key]:i}
      const html=F.draw({look,coat:2})
      variants.add(clean(html))
      checkPaint(html)
    }
    assert.equal(variants.size,count,key)
    for(const n of [-1,count,'0',NaN,null])assert.throws(()=>F.validate({...F.wardrobe,[key]:n}))
    const incomplete={...F.wardrobe}
    delete incomplete[key]
    assert.throws(()=>F.validate(incomplete))
  }
  assert.throws(()=>F.validate({...F.wardrobe,image:'url(...)'}))
})
test('旧版装饰和色号可升级再降级，不改动旧记录',()=>{
  for(let hair=0;hair<4;hair++)for(let extra=0;extra<4;extra++)for(let coat=0;coat<4;coat++){
    const old={...F.defaults,hair,extra}
    const f=F.dress(old,coat)
    assert.equal(f.iris,[0,2,1,3][hair])
    assert.equal(f.dye,coat)
    assert.equal(f.bag,Number(coat===0))
    assert.equal(f.extra,Number(extra===1))
    assert.equal(f.clip,Number(extra===3))
    assert.equal(f.cheek,Number(extra===2))
    assert.deepEqual(F.classic(f),old)
    assert.deepEqual(F.dress(f,coat),f)
    assert.deepEqual(old,{...F.defaults,hair,extra})
  }
})
test('原有居民合影沿用她的专属原画和徽记',()=>{
  const P=portraitRenderer()
  const c={model:'wandeng',color:2,mark:'star'}
  const art=P.draw(c)
  assert.match(art,/wandeng_idle\.png/)
  assert.match(art,/data-pin="star"/)
  assert.doesNotMatch(art,/look-courier/)
})

test('试穿四种上装和六种下装时保留脸和发型，名片与行走的搭配完全一致',()=>{
  const person={coat:0,look:{...F.wardrobe,color:6,hair:8,cheek:1,eye:2,iris:3,nose:1,skin:3,brow:2,mouth:2}}
  const lower=new Set(),upper=new Set()
  for(let coat=0;coat<4;coat++)for(let bottom=0;bottom<6;bottom++){
    const sample={coat,look:{...F.wardrobe,extra:1,bag:4,clip:2,bottom,hem:1,dye:3,shoes:1,sole:5}}
    const clothes=F.suit(sample)
    assert.deepEqual(Object.keys(clothes).sort(),['coat','bottom','hem','sole','dye','shoes','clip','extra','bag'].sort())
    const p=F.tryOn(person,clothes)
    assert.deepEqual(F.suit(p),clothes)
    for(const k of ['hair','color','skin','shape','eye','cheek','iris','brow','mouth','nose','height','gap'])
      assert.equal(p.look[k],person.look[k])
    const active=M.draw({...p,id:'player'},{mode:'walk'})
    const card=F.draw(p)
    assert.equal(active.match(/data-look="([^"]+)"/)[1],card.match(/data-look="([^"]+)"/)[1])
    F.draw(p,false,art=>{
      lower.add(strip(art.lower));upper.add(strip(art.upper))
      return ''
    })
    checkPaint(card+active)
  }
  assert.equal(lower.size,6)
  assert.equal(upper.size,4)
})
test('常穿架的数量与字段受约束，拒绝重复、未知部件或把私聊夹在衣服里',()=>{
  const sets=Array.from({length:6},(_,bottom)=>F.suit({coat:1,look:{...F.wardrobe,bottom}}))
  assert.deepEqual(F.closet(sets),sets)
  for(const list of [null,{},new Array(1),[...sets,sets[0]],[sets[0],sets[0]],[{...sets[0],key:'x'}],
    [{...sets[0],hair:1}],[{...sets[0],coat:F.options.coat.length}],[{...sets[0],sole:8}],[{...sets[0],hem:'1'}]])
    assert.throws(()=>F.closet(list))
  const old={...F.layers,dye:5}
  for(let i=0;i<4;i++){
    const f=F.dress(old,i)
    assert.equal(f.bottom,i%2)
    assert.equal(f.sole,old.dye)
    assert.deepEqual(F.previous(f),old)
    assert.deepEqual(F.previous({...f,bag:4}),{...old,bag:1})
  }
})

test('同一套关节适用于玩家、模型角色、店员及外区居民，脸和动作不会随衣柜改变比例',()=>{
  const group=(svg,key)=>svg.match(new RegExp('class="figure-'+key+'" transform="([^"]+)"'))?.[1]
  const sample=F.draw({coat:0,look:F.wardrobe})
  const head=group(sample,'head')
  const [,chin,scale]=head.match(/^translate\(50 ([\d.]+)\) scale\(([\d.]+)\) translate\(-50 -67\)$/).map(Number)
  assert.ok(66*scale>33&&66*scale<37)
  assert.ok(chin-67*scale>=0&&chin>=36&&chin<=38)
  const folk=[...Object.keys(require('../World/catalog').profiles),'player','npc12','supply2','city673']
  for(const [i,id] of folk.entries()){
    const p={id,coat:i%6,look:{...F.wardrobe,hair:i%9,bottom:i%8,shoes:i%5},dressed:id!=='player'}
    const card=F.draw(p)
    for(const html of [card,M.draw(p,{mode:'walk',left:true}),M.draw(p,{mode:'eat'}),M.draw(p,{task:'carry'})]){
      assert.equal(group(html,'head'),head)
      assert.equal(group(html,'chest'),group(card,'chest'))
      assert.equal(group(html,'foot'),group(card,'foot'))
      for(const part of ['bay-shin','bay-ankle','figure-foot'])assert.equal(html.split('class="'+part+'"').length-1,2)
    }
    const face=F.draw(p,true)
    assert.ok(group(face,'portrait'))
    assert.equal(group(face,'head'),head)
  }
})

test('三种身形使用完整的裤腰和门襟，坐下时两侧口袋只画在同一片布上',()=>{
  for(const frame of [0,1,2])for(const bottom of [2,6]){
    const actor={id:'player',coat:0,look:{...F.wardrobe,frame,bottom,hem:2,shoes:0}}
    const cell=frame?'docktrousers-'+Number(bottom===6):'lower-'+bottom
    const icon=F.sample(actor,'bottom')
    const walking=M.draw(actor,{mode:'walk'},true)
    const seated=M.draw(actor,{task:'dine'},true)
    assert.doesNotMatch(icon,/wear-(?:harbor|quay)\.png/)
    const lap=seated.match(/data-lap="trousers"><g transform="translate\(50 ([\d.]+)\) scale\([\d.]+ ([\d.]+)\)/)
    assert.ok(lap,'裤腰和膝头之间需要同一个透视变换')
    const [rise,ratio]=lap.slice(1).map(Number)
    assert.ok(Math.abs(16+rise+(91-rise)*ratio-91)<.01,'坐下后裤腿和膝关节应贴合')
    for(const [svg,count] of [[icon,5],[walking,5],[seated,3]]){
      // 腰头与两组大腿、小腿，或坐姿的一片裤腰与两条小腿。
      assert.equal(svg.split('data-piece="'+cell+'"').length-1,count)
      assert.equal(svg.split('data-lap="trousers"').length-1,Number(count===3))
    }
    for(const svg of [walking,seated])for(const joint of ['bay-shin','bay-ankle']){
      assert.equal(svg.split('class="'+joint+'"').length-1,2)
    }
    checkPaint(icon+walking+seated)
  }
})

test('衣架只画选中的单品，工装裤和牛仔裤使用穿在身上的裤腿与腰头',()=>{
  const strip=s=>s.replace(/bay-paint-\d+/g,'paint')
  const pieces=new Set()
  for(let bottom=0;bottom<8;bottom++){
    const p={coat:4,look:{...F.wardrobe,shoes:3,bottom}}
    const icon=F.sample(p,'bottom')
    pieces.add(strip(icon))
    assert.doesNotMatch(icon,/figure-head|figure-foot|bay-ankle|figure-chest/)
    if([2,6].includes(bottom)){
      assert.match(icon,/viewBox="30 57 40 58"/)
      F.draw(p,false,art=>{
        for(const side of [0,1]){
          const leg=art.sideLeg(side)
          assert.ok(strip(icon).includes(strip(art.pants(side))))
          const parts=strip(art.pants(side)).match(/<g data-piece="lower-[26]" transform="[^"]+"/g)
          assert.equal(parts.length,2)
          for(const part of parts)assert.ok(strip(leg).includes(part))
        }
        assert.notEqual(strip(art.pants(0)),strip(art.pants(1)))
        return ''
      })
    }
    const jacket=F.sample(p,'coat')
    assert.doesNotMatch(jacket,/M43 55H57/)
    checkPaint(icon+jacket+F.sample(p,'shoes'))
  }
  assert.equal(pieces.size,8)
})

test('十四位居民的整张立绘、衣片、后发与发饰共用角色身份，换装不重用 SVG 裁剪编号',()=>{
  const T=require('../World/tailor'),W=require('../World/identity'),folk=require('../World/folk')
  const profiles=Object.values(require('../World/catalog').profiles)
  const atlas=require('../World/atelier')
  assert.equal(profiles.length,14)
  function checkImage(file){
    const root=path.join(__dirname,'../World')
    const src=['art','portraits'].map(dir=>path.join(root,dir,file)).find(p=>fs.existsSync(p))
    assert.ok(src,file)
    const image=fs.readFileSync(src)
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20),image[25]],[1254,1254,6],file)
  }
  for(const key of ['coats','jackets','hands','locks','sleeves','wings','stride','skirts','lower','promenade','quay','boutique','eyes','complexion','tresses','tableware','expression'])checkImage('wear-'+key+'.png')
  for(const p of profiles){
    const {id}=p,art=folk.illustration(id)
    checkImage(id+'_idle.png')
    assert.ok(art.includes('data-original="'+id+'"')&&art.includes('href="'+id+'_idle.png"'))
    const own=T.signature(id)
    assert.ok(atlas.designs[id])
    const current=T.wear(T.wardrobe(77,id),'晴','out',null,id).suit
    assert.deepEqual(T.names(current,F,id),own.slice(3))
    const actor=T.fit(W.local(p),current,F)
    const stood=M.draw(actor,{task:'wait'}),walk=M.draw(actor,{task:'approach'})
    const wearing=M.draw({...actor,rearHair:3,ornament:2},{task:'approach'})
    for(const html of [stood,walk,wearing]){
      assert.ok(html.includes('data-rig="'+id+'"'))
      if(id==='shen'&&html===walk){
        assert.match(html,/data-stride="shen"/)
        assert.match(html,/href="shen_stride.png"/)
        continue
      }
      assert.ok(html.includes('data-painting="'+id+'"'))
      assert.equal(html.split('data-bone="ankle"').length-1,2)
      assert.equal(html.split('data-bone="knee"').length-1,2)
      assert.doesNotMatch(html,/wear-steps|wear-stride/)
      for(const foot of html.split('class="figure-foot"').slice(1))assert.ok(foot.split('</g>')[0].includes(id+'_idle.png'))
      if(html!==wearing){
        for(const joint of ['neck','spine','skirt'])assert.ok(html.includes('data-bone="'+joint+'"'))
        assert.doesNotMatch(html,/href="wear-/)
      }else assert.match(html,/data-lower-original=/)
      for(const part of ['bay-elbow','bay-ankle','bay-shin'])assert.equal(html.split('class="'+part+'"').length-1,2)
    }
    assert.match(wearing,/data-piece="locks-3"/)
    assert.match(wearing,/data-piece="hands-7"/)
    assert.doesNotMatch(stood,/data-piece="hands-7"/)
    checkPaint(stood+walk+wearing)
  }
  assert.equal(folk.illustration('../unsafe'),'')
})

test('用餐和等餐时已落座，走向座位和在柜台交谈时保持站姿',()=>{
  for(const id of ['player','npc3','supply0','city110','shen']){
    const p={id,coat:1,look:{...F.wardrobe,bottom:6,shoes:3}}
    for(const task of ['dine','wait','chat']){
      const html=M.draw(p,{task,spot:'seat1'})
      assert.match(html,/bay-seated/)
      if(id==='shen')assert.match(html,/data-lower-original="shen"/)
      else if(id==='player'||id==='city110'){
        assert.match(html,/data-lap="trousers"/)
        assert.doesNotMatch(html,/scale\(1\.04 \.34\)/)
      }else assert.match(html,/scale\(1\.04 \.34\)/)
      assert.equal(html.includes('bay-spoon'),task==='dine')
      checkPaint(html)
    }
    assert.doesNotMatch(M.draw(p,{task:'approach',spot:'seat1'}),/bay-seated/)
    assert.doesNotMatch(M.draw(p,{task:'chat',spot:'stall0'}),/bay-seated/)
  }
})

test('拿起道具和单换上衣保留两只原画鞋，换鞋后切到独立左右腿',()=>{
  const T=require('../World/tailor'),W=require('../World/identity')
  for(const p of Object.values(require('../World/catalog').profiles)){
    const {id}=p,base=T.wear(T.wardrobe(77,id),'晴','out',null,id).suit
    const art=(task,change={})=>M.draw(T.fit(W.local(p),{...base,...change},F),{task})
    for(const html of [art('dine'),art('cook'),art('carry'),art('approach',{coat:4})]){
      assert.ok(html.includes('data-lower-original="'+id+'"'))
      const feet=html.split('class="figure-foot"').slice(1)
      assert.equal(feet.length,2)
      for(const foot of feet)assert.ok(foot.split('</g>')[0].includes(id+'_idle.png'))
      checkPaint(html)
    }
    assert.match(art('chat'),/data-bone="neck"/)
    const changed=art('approach',{shoes:(base.shoes+1)%5})
    assert.doesNotMatch(changed,/data-lower-original|wear-steps/)
    assert.match(changed,/wear-stride\.png/)
    for(const leg of [0,1])assert.ok(changed.includes('data-leg="'+leg+'"'))
    checkPaint(changed)
  }
})

test('定制角色保留四种眼型和独立的肩肘，店员穿工作服也用同一组关节',()=>{
  for(let i=0;i<F.options.eye.length;i++){
    const player={id:'player',coat:i,look:{...F.wardrobe,eye:i,shoes:i,bottom:i}}
    const html=M.draw(player,{task:'approach'})
    assert.ok(html.includes('data-eye-art="'+i+'"'))
    assert.match(html,/wear-eyes\.png/)
    checkPaint(html)
  }
  const shirts={npc3:'quay',npc5:'quay',npc12:'promenade',supply0:'quay',city1700:'harbor',player:'promenade'}
  for(const [id,shirt] of Object.entries(shirts)){
    const html=M.draw({id,coat:3,look:F.wardrobe},{task:'wait'})
    for(const pin of ['shoulder','elbow'])assert.equal(html.split('data-bone="'+pin+'"').length-1,2)
    assert.ok(html.includes('href="wear-'+shirt+'.png"'),id)
    checkPaint(html)
  }
})

test('三种玩家轮廓和八种动作保留发型及四肢，常穿只更换服装',()=>{
  const p=F.starter()
  for(const frame of [0,1,2]){
    const who={id:'player',...p,look:{...p.look,frame,hair:7}}
    const outfit=F.suit({...p,coat:3,look:{...p.look,frame:0,bottom:5}})
    assert.ok(!('frame' in outfit))
    assert.equal(F.tryOn(who,outfit).look.frame,frame)
    assert.ok(!('frame' in F.previous(who.look)))
    for(const task of ['wait','approach','chat','dine','cook','carry','pour','write']){
      const html=M.draw(who,{task})
      assert.ok(html.includes('data-frame="'+frame+'"'))
      assert.equal(html.split('class="figure-foot"').length-1,2)
      assert.equal(html.includes('wear-gaze.png'),!!frame)
      assert.equal(html.includes('wear-harbor.png'),!!frame)
      assert.match(html,/data-hair="7"/)
      checkPaint(html)
    }
  }
  for(const key of ['gaze','harbor']){
    const src=fs.readFileSync(path.resolve(__dirname,'../World/portraits/wear-'+key+'.png'))
    assert.deepEqual([src.readUInt32BE(16),src.readUInt32BE(20),src[25]],[1254,1254,6])
  }
})

test('定制脸部的比例跟随同一颈部支点，近景、出门和吃饭说话都带上眼镜和发夹',()=>{
  for(const frame of [0,1,2]){
    const player={...F.starter(),id:'player'}
    Object.assign(player.look,{frame,extra:2,clip:3,hair:7,height:6,gap:0})
    const views=[F.draw(player),F.draw(player,true),...['approach','chat','dine','write'].map(task=>M.draw(player,{task}))]
    const transform=html=>html.match(/class="figure-profile" transform="([^"]+)"/)?.[1]
    const neck=transform(views[0])
    assert.ok(neck)
    for(const html of views){
      assert.equal(transform(html),neck)
      assert.match(html,/data-hair="7"/)
      assert.match(html,/data-eye-art="2"/)
      checkPaint(html)
    }
  }
})

test('捏脸、街景与近景共享后发和肤色，短发没有额外发束，双辫分开固定',()=>{
  for(const [hair,count] of [[0,0],[1,1],[4,0],[5,1],[6,1],[7,2],[8,0]]){
    const p={id:'player',coat:2,look:{...F.starter().look,hair,color:4,skin:3}}
    for(const view of [F.draw(p,true),F.draw(p),M.draw(p,{task:'approach'}),M.draw(p,{task:'chat'},true)]){
      assert.equal(view.split('data-tress="'+hair+'"').length-1,count)
      assert.equal(view.split('data-tone="4"').length-1,count+1)
      assert.equal(view.split('href="wear-tresses.png"').length-1,count)
      assert.match(view,/wear-complexion\.png/)
      assert.match(view,/feFuncR type="linear"/)
      if(count)assert.ok(view.indexOf('data-tress=')<view.indexOf('wear-complexion.png'))
      checkPaint(view)
    }
  }
})

test('玩家额发复用本人的发稿，换发型不挪动进食的位置',()=>{
  const poses=new Set(),contacts=new Set()
  for(let hair=0;hair<F.ranges.hair;hair++){
    const p=F.starter()
    Object.assign(p.look,{hair,color:hair%8,gap:hair%7})
    const guest={...p,id:'d0041c65ed9fb715'}
    const views=[F.draw(p,true),F.draw(guest),M.draw(guest,{task:'dine'},true)]
    const profiles=new Set()
    for(const svg of views){
      const images=[...svg.matchAll(/<image id="([^"]+)" href="look-hair\.png"/g)]
      assert.equal(images.length,1)
      assert.ok(svg.includes('<use href="#'+images[0][1]+'"'))
      profiles.add(svg.match(/class="figure-profile" transform="([^"]+)"/)[1])
    }
    assert.equal(profiles.size,1)
    contacts.add(views[2].match(/data-lips="([^"]+)"/)[1])
    checkPaint(views.join(''))
    poses.add([...profiles][0])
  }
  assert.ok(poses.size>1)
  assert.equal(contacts.size,1)
  const old={coat:1,look:{...F.defaults,hair:2}}
  const styled={...old,look:F.dress(old.look,old.coat)}
  assert.equal(strip(F.draw(old,true)),strip(F.draw(styled,true)))
  assert.deepEqual(old.look,{...F.defaults,hair:2})
})

test('捏脸小样复用头像的眉眼和嘴型，切换瞳色、外形、笑眼不串图或改动原选项',()=>{
  const original=Object.freeze(F.starter().look)
  const all=[]
  for(const frame of [0,1,2]){
    const look=Object.freeze({...original,frame,color:frame,iris:frame+2})
    for(const key of ['eye','brow','mouth']){
      const art=F.options[key].map((_,i)=>F.featureSample(look,key,i))
      assert.equal(new Set(art.map(strip)).size,4)
      for(const [index,sample] of art.entries()){
        assert.doesNotMatch(sample,/data-lid=|player-focus|player-speech|wear-complexion|data-fabric/)
        const content=sample.slice(sample.indexOf('>')+1,-6)
        const avatar=F.draw({coat:2,look:{...look,[key]:index}},true)
        assert.ok(strip(avatar).includes(strip(content)),frame+' '+key+' '+index)
      }
      all.push(...art)
    }
  }
  assert.equal(new Set([0,1,2].map(frame=>strip(F.featureSample({...original,frame},'mouth',0)))).size,3)
  assert.notEqual(strip(F.featureSample(original,'eye',2)),strip(F.featureSample({...original,iris:5},'eye',2)))
  assert.notEqual(strip(F.featureSample(original,'mouth',0)),strip(F.featureSample({...original,eye:1},'mouth',0)))
  checkPaint(all.join(''))
})

test('捏脸保留四种表情，交谈和用餐分离静止、开口和收口，笑眼不再叠画眼睑',()=>{
  for(const [mouth,lip] of [0,1,3,2].entries()){
    const p={id:'player',coat:3,look:{...F.wardrobe,frame:0,hair:5,mouth,eye:mouth,skin:mouth}}
    const standing=F.draw(p)
    assert.ok(standing.includes('data-mouth="rest" data-lip="'+lip+'"'))
    assert.equal(standing.includes('data-lid="shut"'),mouth!==1)
    assert.doesNotMatch(standing,/data-mouth="(say|round)"/)
    for(const task of ['dine','chat']){
      const html=M.draw(p,{task})
      assert.deepEqual([...html.matchAll(/data-mouth="(\w+)"/g)].map(m=>m[1]),['rest','say','round'])
      assert.match(html,/data-mouth="rest" data-lip="[012]"/)
      assert.match(html,/data-mouth="say" data-lip="[34]" opacity="0"/)
      assert.match(html,/data-mouth="round" data-lip="5" opacity="0"/)
      assert.doesNotMatch(html,/bay-mouth|wear-sleeves\.png/)
      assert.match(html,/wear-promenade\.png/)
      assert.equal(html.includes('wear-tableware.png'),task==='dine')
      checkPaint(html+standing)
    }
  }
  const diner={id:'npc3',coat:1,look:F.wardrobe}
  const art=M.draw(diner,{task:'dine',spot:'seat2'})
  assert.doesNotMatch(art,/data-mouth|bay-mouth|wear-complexion/)
  // The seated portrait reuses the chair cell, bowl and spoon in that order.
  assert.equal(art.split('wear-tableware.png').length-1,3)
  assert.equal(art.split('class="bay-furniture"').length-1,2)
  assert.match(art,/wear-service\.png/)
  assert.equal(art.split('data-utensil="spoon"').length-1,1)
  checkPaint(art+M.draw(diner,{task:'serveDish',shared:true})+M.draw(diner,{task:'clear'}))
})

test('14 种原型可借用原画后发和背饰，衣服、徽记及名字按新居民各自保留',()=>{
  const T=require('../World/tailor'),W=require('../World/identity')
  const {designs}=require('../World/atelier')
  for(const p of Object.values(require('../World/catalog').profiles)){
    const id='guest1',model=p.id
    const guest={...p,id,model,name:'新邻居',tint:45,custom:true}
    const {suit}=T.wear(T.wardrobe(1,id),'晴','out',null,id)
    const actor=T.fit(W.local(guest),suit,F)
    assert.equal(actor.id,id)
    for(const html of [F.draw(actor),M.draw(actor,{task:'approach'}),M.draw(actor,{task:'dine'})]){
      assert.ok(html.includes('data-face="'+model+'"'))
      assert.match(html,/data-pin="/)
      assert.doesNotMatch(html,/data-painting="/)
      const hair=designs[model][4]
      if(hair!==null)assert.ok(html.includes('data-hair-back="'+hair+'"'))
      if(['shen','gpt','wenxin','glm','yuanbao','tangli'].includes(model))assert.match(html,/wear-wings\.png/)
      checkPaint(html)
    }
  }
})

test('新角色从中性平眉开始，原有带发夹的硬朗脸仍保留原设定，三种开眼各有独立轮廓',()=>{
  const start=F.starter()
  assert.deepEqual([start.look.frame,start.look.brow,start.look.clip],[2,0,0])
  const old=Object.freeze({...start.look,frame:1,brow:1,clip:1,gap:6,height:6})
  assert.deepEqual(F.dress(old,start.coat),old)
  for(const frame of [1,2]){
    const samples=new Set()
    for(const eye of [0,2,3]){
      const look={...old,frame,eye}
      const portrait=F.draw({...start,look},true)
      assert.doesNotMatch(portrait,/wear-gaze\.png/)
      assert.equal(portrait.split('class="player-iris"').length,3)
      const art=F.featureSample(look,'eye',eye)
      const mask=art.match(/<clipPath[^>]*><path clip-rule="evenodd" d="([^"]+)"/)
      assert.ok(mask)
      samples.add(mask[1])
      checkPaint(art+portrait)
    }
    assert.equal(samples.size,3)
    const smile=F.featureSample({...old,frame},'eye',1)
    assert.match(smile,/wear-gaze\.png/)
    assert.doesNotMatch(smile,/player-iris/)
  }
})

test('四种眼形和三套骨架独立裁切两眼，笑眼闭合时保留原来的轮廓',()=>{
  for(const frame of [0,1,2])for(const eye of [0,1,2,3])for(let iris=0;iris<6;iris++){
    const p={id:'player',coat:1,look:{...F.wardrobe,frame,eye,iris,gap:iris,height:6-iris,skin:iris%5}}
    const still=F.draw(p,true),live=M.draw(p,{mode:'talk'}),gallery=F.draw(p,true,null,true)
    assert.match(still,new RegExp('data-eye-art="'+eye+'"'))
    assert.doesNotMatch(still,/player-focus|player-speech/)
    for(const html of [live,gallery]){
      assert.equal(html.split('class="player-focus"').length,2)
      assert.equal(html.split('class="player-iris"').length,3)
      assert.equal(html.split('data-lid="').length,3)
      assert.match(html,eye===1?/data-rest="smile"/:/data-rest="open"/)
      assert.match(html,frame?/wear-gaze\.png/:/wear-eyes\.png/)
    }
    checkPaint(still+gallery+live)
  }
})

test('所有领口、蝴蝶结和交叉鞋带分层，拖尾位于实际双腿后面',()=>{
  const necks=new Set()
  for(const frame of [0,1,2])for(let coat=0;coat<6;coat++)for(let shoes=0;shoes<5;shoes++){
    const p={id:'player',coat,look:{...F.wardrobe,frame,shoes,skin:4,bottom:5}}
    const html=M.draw(p,{mode:'walk'})
    const key=html.match(/data-neckline="(\w+)"/)?.[1]
    assert.ok(key)
    necks.add(key)
    assert.equal(html.includes('data-lining="cape"'),key==='cape')
    assert.equal(html.split('data-ankle="skin"').length-1,[1,2,4].includes(shoes)?2:0)
    const train=html.indexOf('data-train="stars"'),leg=html.indexOf('data-leg="0"')
    assert.ok(train>0&&train<leg&&leg<html.indexOf('class="bay-hem"'))
    checkPaint(html+F.sample(p,'bottom')+F.sample(p,'shoes'))
  }
  for(const i of [3,5,9]){
    const html=M.draw({id:'npc'+i,...F.staffLook(i),uniform:true},{task:'serve'})
    necks.add(html.match(/data-neckline="(\w+)"/)?.[1])
  }
  assert.deepEqual([...necks].sort(),['blazer','cafe','cape','captain','cargo','chef','flyer','formal','marina','rain','ranger','tea','wool'])
})

test('主角和同桌街坊用同一拍交替回应，进食特写单独补桌面',()=>{
  const a={id:'player',coat:1,look:{...F.wardrobe,frame:0,eye:3}}
  const b={id:'npc5',...F.staffLook(5)}
  const talk=M.windowSeat(a,b,'chat')
  assert.equal(talk.split('data-regard="partner"').length,3)
  assert.match(talk,/class="player-speech"/)
  assert.match(talk,/class="lip-film"/)
  assert.doesNotMatch(talk,/class="bay-furniture"/)
  const delay=[...talk.matchAll(/--beat:-(\d+)ms/g)].map(m=>Number(m[1]))
  assert.equal(delay[1]-delay[0],1800)
  const food=M.draw(a,{mode:'eat'},true)
  assert.match(food,/class="bay-furniture"/)
  assert.match(food,/class="bay-bite"/)
  checkPaint(food+talk)
})

test('说话抬臂和搬货有独立的关节曲线，步态不能覆盖装卸动作',()=>{
  const css=['motion','attention'].map(file=>require('node:fs').readFileSync(
    require('node:path').resolve(__dirname,'../World/'+file+'.css'),'utf8')).join('\n')
  const names=[...css.matchAll(/@keyframes ([\w-]+)/g)].map(m=>m[1])
  assert.equal(new Set(names).size,names.length)
  for(const key of ['bay-crate-lift','bay-explain','bay-stride','cast-answer','cast-bite'])assert.ok(names.includes(key))
})
