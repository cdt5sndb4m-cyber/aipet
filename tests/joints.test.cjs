'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const P=require('../World/puppet'),F=require('../World/faces'),M=require('../World/motion')
const I=require('../World/identity'),K=require('../World/folk'),T=require('../World/tailor')
const models=Object.keys(P.plates)

test('换鞋和换上衣取同一张完整下装，站、走、坐都不会给邮差多穿一层围裙',()=>{
  const newPaint=['tangli','wenxin','yuanbao','chengxi','wandeng','doubao']
  const previous=['gpt','shen','gemini','grok','qwen','claude','kimi','glm']
  for(const id of models){
    const [jacket,bottom,shoes]=T.signature(id)
    const cell=id==='qianqian'?'sisters-4':id==='wenwen'?'sisters-5':newPaint.includes(id)?'harborhems-'+newPaint.indexOf(id):'skirts-'+previous.indexOf(id)
    for(const [coat,boots] of [[5,shoes],[jacket,3],[5,3]]){
      const wearing=T.fit(I.local({id}),{coat,bottom,shoes:boots},F)
      for(const pose of [{task:'wait'},{task:'chat'},{mode:'walk'},{task:'dine'}]){
        const svg=M.draw(wearing,pose,true)
        const hint=JSON.stringify({id,coat,boots,pose})
        assert.equal(svg.split('data-piece="'+cell+'"').length,2,hint)
        assert.equal(svg.includes('data-lower-original='),boots===shoes,hint)
        if(newPaint.includes(id))assert.match(svg,/wear-harborhems\.png" width="1536" height="1024"/,hint)
      }
    }
  }
})

test('只换上衣时保留原裙和鞋，腰边只缝一次，坐姿不挪动脚踝',()=>{
  for(const id of models){
    const person=I.local({id}),[jacket,bottom,shoes]=T.signature(id)
    const dressed=T.fit(person,{coat:5,bottom,shoes},F)
    const original=T.fit(person,{coat:jacket,bottom,shoes},F)
    assert.doesNotMatch(M.draw(original,{task:'wait'},true),/data-fitted-hem=/)
    for(const pose of [{task:'wait'},{task:'chat'},{mode:'walk'},{task:'dine'}]){
      const svg=M.draw(dressed,pose,true)
      assert.equal(svg.split('data-fitted-hem="'+id+'"').length,2,id)
      assert.equal(svg.split('data-lower-original="'+id+'"').length,2,id)
      assert.equal(svg.split('data-bone="ankle"').length,3,id)
      assert.doesNotMatch(svg,/NaN|Infinity|undefined/)
    }
    const modern=T.fit(person,{coat:5,bottom:6,shoes:3},F)
    assert.doesNotMatch(M.draw(modern,{mode:'walk'},true),/data-fitted-hem|data-lower-original/)
  }
})

test('原画马尾和发辫与前发共用头部转轴，单独挑选后发时仅替换后层',()=>{
  for(const id of ['doubao','glm','chengxi']){
    const actor=T.fit(I.local({id}),{coat:5,bottom:2,shoes:1},F)
    const {rear,head}=K.design(actor)
    assert.equal(rear.split('>')[0],head.split('>')[0])
    assert.ok(rear.includes('data-source-locks="'+id+'"'),id)
    assert.ok(rear.includes('href="'+id+'_idle.png"'),id)
    assert.doesNotMatch(rear,/data-eye-film|data-speech|data-jaw=/)
    for(const pose of [{task:'wait'},{mode:'walk',left:true},{task:'chat'},{task:'dine',spot:'seat0'}]){
      const natural=M.draw(actor,pose,true)
      assert.ok(natural.includes('data-source-locks="'+id+'"'),id)
      assert.doesNotMatch(natural,/wear-locks\.png/)
      const other=M.draw({...actor,rearHair:2},pose,true)
      assert.match(other,/data-hair-back="2"/)
      assert.match(other,/wear-locks\.png/)
      assert.ok(other.includes('data-jaw="'+id+'"'),id)
      assert.doesNotMatch(other,/data-source-locks=/)
    }
  }
})

test('裁掉原服装或手指时只引用本人的脸，双人同屏的轮廓、耳坠和局部取色互不串图',()=>{
  const used=new Set()
  for(const id of models.concat(models)){
    const {head}=K.design({id})
    const clip=head.match(/<clipPath id="(bay-art-\d+)"/)?.[1]
    assert.ok(clip,id)
    assert.ok(!used.has(clip),id)
    used.add(clip)
    assert.ok(head.includes('clip-path="url(#'+clip+')"'),id)
    assert.equal(head.split('data-jaw="'+id+'"').length,2,id)
    assert.doesNotMatch(K.illustration(id),/bay-art-|data-jaw|<use /)
    assert.doesNotMatch(K.illustration(id,true),/bay-art-|data-jaw|<use /)
    const patch=id==='wandeng'
    assert.equal(head.includes('id="'+clip+'-cheek"'),patch,id)
    assert.equal(head.includes('mask="url(#'+clip+'-cheek)"'),patch,id)
    assert.equal(head.includes('<use href="#'+clip+'-art"'),patch,id)
    if(patch){
      const paint=head.split('id="'+clip+'-art">')[1].split('</g>')[0]
      assert.ok(paint.includes('href="'+id+'_idle.png"'),id)
      assert.doesNotMatch(paint,/data-eye-film|data-speech/)
    }
  }
})

test('原画下颌向下多留出转头余量，颈下保留同一张原稿，眼睛和嘴只绘制一次',()=>{
  for(const id of models){
    const [cx,cy]=P.plates[id].neck
    const svg=P.bind(id,'')
    const overlap=Number(svg.match(/clip-rule="evenodd" transform="scale\(1 ([\d.]+)\)"/)?.[1])
    assert.ok((overlap-1)*cy>2.5,id)
    assert.ok(svg.includes('M'+(cx-35)+' '+(cy-13)+'h70v32h-70Z'))
    const below=svg.slice(0,svg.indexOf('data-bone="neck"'))
    assert.ok(below.includes('href="'+id+'_idle.png"'))
    assert.doesNotMatch(below,/data-speech|data-eye-film/)
    const [[,x,y],[,u,v]]=[false,true].map(turn=>[id,...K.design({id}).jaw(turn)])
    assert.ok(Math.abs(Math.hypot(x,y-36)-Math.hypot(u,v-36))<1e-5)
    assert.ok(Math.abs(u)<2.5&&v>34&&v<37,id)
  }
})

test('专属服装和换装领口共享下颌投影，换低领服装时杯沿与嘴部的接触点不变',()=>{
  const actors=models.map(id=>I.local({id})).concat(
    [0,1,2].map(frame=>({id:'player',look:{...F.wardrobe,frame},coat:0})))
  for(const person of actors){
    const lips=new Set()
    for(const coat of [null,0,1,2,3,4,5]){
      const p=coat===null?person:T.fit(person,{coat,bottom:2,shoes:1},F)
      const html=M.draw(p,{task:'dine',spot:'seat0',dish:'时蔬汤',portions:2},true)
      const at=html.match(/data-lips="([^"]+)"/)?.[1]
      assert.ok(at,person.id)
      lips.add(at)
      assert.equal((html.match(/data-(?:neckline|collar)="/g)||[]).length,1)
      assert.equal((html.match(/id="bay-throat-\d+-round"/g)||[]).length,1)
      assert.doesNotMatch(html,/NaN|undefined|Infinity/)
    }
    assert.equal(lips.size,1,person.id)
  }
})

test('穿本人上衣时依下巴定位领口，衣腰和领口不随换鞋或坐下跳动',()=>{
  const tops={}
  for(const id of models){
    const [coat,bottom,boots]=T.signature(id)
    const resident=I.local({id})
    const positions=new Set()
    for(const shoes of [(boots+1)%3,3]){
      const p=T.fit(resident,{coat,bottom,shoes},F)
      for(const state of [{mode:'walk'},{task:'chat',partner:'npc2'},{task:'dine',dish:'时蔬汤',spot:'seat0'}]){
        const html=M.draw(p,state,true)
        const collar=html.match(/data-collar="([^"]+)" transform="([^"]+)"/)
        assert.ok(collar,id)
        const [,piece,placement]=collar
        const cloth=html.slice(html.indexOf('data-piece="'+piece+'"'))
        assert.ok(cloth.startsWith('data-piece="'+piece+'" transform="'+placement+'"'),id)
        const [,at,sy]=placement.match(/translate\([-\d.]+ ([\d.]+)\) scale\([\d.]+ ([\d.]+)\)/).map(Number)
        const height=+cloth.match(/<rect [^>]*height="([\d.]+)"/)[1]
        const waist=piece.startsWith('sisters-')?62:piece.startsWith('jackets')?63:piece==='coats-11'?69:66
        assert.ok(Math.abs(at+height*sy-waist)<.001,id)
        assert.ok(at>=34.6&&at<=37.15,id)
        positions.add(at)
      }
    }
    assert.equal(positions.size,1,id)
    tops[id]=[...positions][0]
  }
  // Same stitched blouse, two different original portrait crops.
  assert.ok(Math.abs(tops.claude-tops.tangli)>.2)
})

test('衣领按每张街坊原画的下颌定位，微笑、站立和换装共用一条颌线',()=>{
  const jaws=new Map()
  for(let i=0;i<128;i++){
    const p={id:'city'+i}
    const still=K.design(p,false),live=K.design(p,true)
    const [x,y]=still.jaw()
    assert.equal(x,0)
    assert.ok(y>34.5&&y<36.6,p.id)
    assert.deepEqual(live.jaw(),[x,y])
    if(jaws.has(still.index))assert.equal(y,jaws.get(still.index))
    jaws.set(still.index,y)
  }
  assert.equal(jaws.size,32)
  // 新图集逐张以下巴的实际像素对齐颈根，atlas_check 同时校验两张图的透明度。
  for(const [index,y] of jaws)assert.equal(y,36,'chin '+index)
})

test('下巴的软阴影随头转动，领口和肩袖仍各用自己的组件',()=>{
  const people=Array.from({length:128},(_,i)=>({id:'city'+i,look:F.wardrobe,coat:0}))
  const collars=new Set()
  for(const p of people){
    const fig=M.draw(p,{task:'chat',partner:'npc1'},true)
    const type=fig.match(/data-neckline="([a-z]+)"/)?.[1]
    collars.add(type)
    assert.equal((fig.match(/class="bay-head bay-glance" data-jaw-shadow/g)||[]).length,1,p.id)
    const paint=fig.match(/<radialGradient id="(bay-throat-\d+-shade)"/)?.[1]
    assert.ok(paint&&fig.includes('fill="url(#'+paint+')"'),p.id)
    for(const [,id] of fig.matchAll(/<use href="#(bay-panel-\d+)"/g))assert.ok(fig.includes('id="'+id+'"'),p.id)
    assert.doesNotMatch(fig,/NaN|undefined|Infinity/)
  }
  for(const garment of ['captain','formal','wool','cape','tea','marina'])assert.ok(collars.has(garment))
})

test('毛衣和飞行夹克复用本衣后领，换肤和换身形都不移动关节',()=>{
  for(const frame of [0,1,2]){
    const kind=frame===0?'wool':'flyer'
    const outfits=[]
    for(const skin of [0,2,4]){
      const p={id:'player',coat:0,look:{...F.wardrobe,frame,bottom:2,dye:3,skin}}
      const html=M.draw(p,{task:'chat',partner:'npc5'},true)
      assert.equal(html.match(/data-knit-back="([^"]+)"/)?.[1],kind)
      assert.equal((html.match(/data-rim-shadow=/g)||[]).length,1)
      assert.equal((html.match(/data-jaw-shadow=/g)||[]).length,1)
      const bones=Array.from(html.matchAll(/data-bone="([^"]+)" style="transform-origin:([^"]+)"/g),m=>m[1]+' '+m[2])
      assert.ok(bones.length>=4)
      outfits.push(bones)
    }
    assert.deepEqual(outfits[1],outfits[0])
    assert.deepEqual(outfits[2],outfits[0])
  }
})
