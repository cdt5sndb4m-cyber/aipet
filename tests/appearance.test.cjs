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
}

test('外观沿用旧存档色号，每个捏脸选项都影响原稿',()=>{
  const draw=look=>F.draw({look,coat:0},true).replace(/bay-(paint|lock)-\d+/g,'$1')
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
      sheets.add(html.match(/href="(folk-\w+\.png)"/)[1])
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
    assert.ok(html.includes('data-face="'+p.id+'"')&&html.includes('folk-stars.png'))
    assert.match(html,/bay-leg-a/)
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
  const clean=s=>s.replace(/data-[a-z]+="[^"]*"/g,'').replace(/bay-(paint|lock)-\d+/g,'$1')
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
  const strip=svg=>svg.replace(/bay-(paint|lock)-\d+/g,'$1')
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
