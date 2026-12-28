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
  const draw=look=>F.draw({look,coat:0},true).replace(/bay-paint-\d+-/g,'paint-')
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
test('四款全身原稿可以独立换发型和服装，头像与全身同源',()=>{
  const P=portraitRenderer()
  assert.equal(P.sets.length,F.options.hair.length)
  assert.equal(new Set(P.sets.map(p=>p.file)).size,F.palettes.coat.length)
  const sheets=[]
  for(const hair of P.sets){
    const data=fs.readFileSync(path.join(__dirname,'../World/portraits',hair.file))
    assert.equal(data.readUInt32BE(16),1254)
    assert.equal(data.readUInt32BE(20),1254)
    assert.equal(data[25],6,'RGBA')
    for(const outfit of P.sets){
      const look={...F.defaults,hair:hair.hair,color:hair.color}
      const full=P.draw(look,outfit.coat)
      const bust=P.draw(look,outfit.coat,true)
      for(const part of [full,bust]){
        assert.ok(part.includes('href="'+outfit.file+'"'))
        assert.ok(part.includes('href="'+hair.file+'"'))
        assert.doesNotMatch(part,/data-motion|bay-leg|<script/)
      }
      assert.equal(full.match(/data-look="(\d+)"/)[1],bust.match(/data-look="(\d+)"/)[1])
      assert.notEqual(full.match(/viewBox="([^"]+)/)[1],bust.match(/viewBox="([^"]+)/)[1])
      if(hair===outfit)assert.equal((full.match(/<image /g)||[]).length,1)
      sheets.push(full,bust)
    }
  }
  checkPaint(sheets.join(''))
})
test('更改外观会改变立绘本身，同屏显示不共用剪裁和渐变 ID',()=>{
  const P=portraitRenderer()
  const strip=s=>s.replace(/data-look="\d+"/g,'').replace(/bay-portrait-\d+-/g,'paint-')
  const sheets=[]
  for(const [key,count] of Object.entries(F.limits)){
    const results=new Set()
    for(let i=0;i<count;i++){
      const html=P.draw({...F.defaults,[key]:i},2,false)
      results.add(strip(html));sheets.push(html)
    }
    assert.equal(results.size,count,key)
  }
  checkPaint(sheets.join(''))
})
test('原有居民合影沿用她的专属原画和徽记',()=>{
  const P=portraitRenderer()
  const c={model:'wandeng',color:2,mark:'star'}
  const art=P.draw(F.defaults,0,false,c)
  assert.match(art,/wandeng_idle\.png/)
  assert.match(art,/data-pin="star"/)
  assert.doesNotMatch(art,/look-courier/)
})
