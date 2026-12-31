'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const E=require('../World/session'),B=require('../World/catalog'),F=E.finder
const {sample,route,subjects,go}=require('../tools/viewfinder_check.cjs')
const read=(...args)=>E.load(sample(...args)).state
const snap=(id,[x,y],time=1100)=>({type:'finder',id,x,y,time})
const ids=Object.keys(B.characters)

test('四幅原画和 16 份独立线索对应真实门牌。翻看不写入，未拍到不提前泄露落款',()=>{
  const titles=new Set(),clues=new Set(),signatures=new Set()
  for(const [place,rows] of Object.entries(subjects)){
    const s=read(place),before=E.save(s,true),site=E.city.venues[place]
    assert.equal(s.player.site,site)
    assert.equal(Object.keys(s.player.finder||{}).length,0)
    assert.equal(Object.keys(rows).length,4)
    const image='scene-finder-'+place+'.png'
    const png=fs.readFileSync(require.resolve('../World/portraits/'+image))
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1536,1024])
    assert.deepEqual([F.width,F.height],[1536,1024])
    assert.deepEqual(ids.filter(id=>F.card(s,id).ready).sort(),Object.keys(rows).sort())
    for(const [id,point] of Object.entries(rows)){
      const c=F.card(s,id),photo=F.capture(s,id,...point)
      assert.deepEqual([c.name,c.site,c.place,c.image,c.found],[s.roster[id].name,site,place,image,false])
      for(const key of ['at','signature','x','y'])assert.ok(!(key in c))
      assert.deepEqual(photo,{id,site,place,title:c.title,image,x:point[0],y:point[1],at:s.now,signature:photo.signature})
      assert.ok(c.title&&c.clue&&photo.signature)
      titles.add(c.title);clues.add(c.clue);signatures.add(photo.signature)
      for(const [other,wrong] of Object.entries(rows))if(id!==other)assert.throws(()=>F.capture(s,id,...wrong),/没对上/)
      const a=F.hint(s,id,1),b=F.hint(s,id,2),d=F.hint(s,id,3)
      assert.ok(a.text&&!Object.hasOwn(a,'x')&&!Object.hasOwn(a,'y'))
      assert.ok(b.scale>1&&!b.guide)
      assert.ok(Math.abs(b.x-point[0])<F.width/b.scale/2)
      assert.ok(Math.abs(b.y-point[1])<F.height/b.scale/2)
      assert.ok(d.guide&&d.scale>b.scale)
      assert.deepEqual(F.capture(s,id,d.x,d.y).title,c.title)
      assert.doesNotMatch(JSON.stringify([a,b,d]),/signature/)
    }
    assert.equal(E.save(s,true),before)
    assert.equal(JSON.parse(before).version,23)
  }
  assert.deepEqual([titles.size,clues.size,signatures.size],[16,16,16])
})

test('一张图中的三条白帆船能分清。错点、空白、边界外和小数坐标都不算成功',()=>{
  const s=read('books')
  assert.match(F.card(s,'claude').clue,/两排书/)
  assert.match(F.card(s,'qwen').clue,/合扇/)
  for(const id of ['qwen','claude'])assert.throws(()=>F.capture(s,id,857,423),/没对上/)
  for(const value of [NaN,Infinity,-Infinity,0.1,undefined,null,'383',[],false,-1,1536,Number.MAX_SAFE_INTEGER]){
    assert.throws(()=>F.capture(s,'qwen',value,777))
    assert.throws(()=>F.capture(s,'qwen',383,value))
  }
  assert.throws(()=>F.capture(s,'qwen',383,1024),/画面/)
  for(const point of [[0,0],[1535,1023],[765,500]])assert.throws(()=>F.capture(s,'qwen',...point),/没对上/)
  assert.equal(F.hint(s,'qwen','3'),null)
})

test('只开放本人当面见过的内置居民。玩家与小谷重名时按真实身份分别处理',()=>{
  const old=read(null,1,[],{commands:[route[0]],version:17})
  for(const id of [...ids,'player','guest1',null,'toString','__proto__',{},['gpt']]){
    assert.equal(F.card(old,id),null)
    assert.equal(F.hint(old,id,3),null)
    assert.throws(()=>F.capture(old,id,341,218),/当面/)
  }
  const s=read(null,1100,[],{commands:[{...route[0],name:'小谷'},...route.slice(1),go(1040,'plaza')]})
  assert.equal(s.player.name,'小谷')
  assert.equal(F.card(s,'gpt').name,'小谷·2')
  const p=s.roster.gpt
  s.roster.gpt={...p,custom:true}
  assert.equal(F.card(s,'gpt'),null)
  s.roster.gpt=p
  s.player.contacts.gpt={site:null,source:null,since:0}
  assert.equal(F.card(s,'gpt'),null)
  s.player.contacts.gpt.seen={site:E.city.venues.plaza,time:1100}
  assert.equal(F.capture(s,'gpt',341,218).id,'gpt')
})

test('外地能带线索出发，路上不能拍，到了正确的房间并且没有其他活动才可以拍',()=>{
  const point=subjects.pier.shen
  const afar=read(null),walking=read('pier',1041),arrived=read('pier')
  assert.ok(F.card(afar,'shen').travel)
  assert.equal(F.card(afar,'shen').ready,false)
  assert.equal(F.hint(afar,'shen',3),null)
  assert.throws(()=>F.capture(afar,'shen',...point),/渡轮码头/)
  assert.equal(walking.player.trip.to,E.city.venues.pier)
  assert.match(F.card(walking,'shen').reason,/正在去渡轮码头/)
  assert.equal(F.card(walking,'shen').travel,false)
  assert.throws(()=>F.capture(walking,'shen',...point),/预计/)
  assert.equal(F.card(arrived,'shen').ready,true)
  arrived.player.room=null
  assert.throws(()=>F.capture(arrived,'shen',...point),/渡轮码头/)
  const busy=read('pier',1100,[{time:1100,type:'sketch',site:E.city.venues.pier}])
  assert.equal(F.card(busy,'shen').travel,false)
  assert.throws(()=>F.capture(busy,'shen',...point),/忙完/)
})

test('咖啡馆按 08:00 到 22:00 的实际营业状态。闭店仍可看图，不能越时拍照',()=>{
  for(const at of [1319,1320,1919,1920]){
    const s=read('cafe',at),open=at===1319||at===1920
    assert.equal(E.open('cafe',at),open)
    assert.equal(F.card(s,'kimi').ready,open)
    if(open)assert.equal(F.capture(s,'kimi',...subjects.cafe.kimi).at,at)
    else{
      assert.throws(()=>F.capture(s,'kimi',...subjects.cafe.kimi),/08:00.*22:00/)
      assert.equal(F.hint(s,'kimi',1),null)
    }
  }
  const closed=read('pier',1450)
  assert.ok(F.card(closed,'kimi').travel)
  assert.equal(F.card(closed,'shen').ready,true)
})

test('同款取景只记一次，保存命中像素并按当时重算。离开现场、次日读档仍能查看落款',t=>{
  t.mock.method(E.real,'sync',()=>false)
  const s=read('plaza'),cmd=snap('gpt',subjects.plaza.gpt),before=E.save(s,true)
  for(const c of [{...cmd,id:'qwen'},{...cmd,x:0},{...cmd,y:0},{...cmd,x:341.2},{...cmd,id:'guest1'},
    {...cmd,signature:'代签'},{...cmd,image:'不是原图'},{...cmd,site:'chaoxi21'},{...cmd,at:800}]){
    assert.throws(()=>E.command(s,c))
    assert.equal(E.save(s,true),before)
  }
  const photo=F.capture(s,'gpt',cmd.x,cmd.y)
  const taken=E.command(s,cmd)
  assert.deepEqual(taken,photo)
  taken.signature='不允许外部改签'
  assert.deepEqual(s.commands.at(-1),cmd)
  assert.deepEqual(s.player.finder.gpt,photo)
  const saved=E.save(s,true)
  assert.equal(JSON.parse(saved).version,25)
  assert.throws(()=>E.command(s,cmd))
  assert.equal(E.save(s,true),saved)
  const later=read('plaza',1620,[cmd,go(1101,'pier')])
  const card=F.card(later,'gpt')
  assert.deepEqual([card.ready,card.found,card.at,card.signature],[false,true,1100,photo.signature])
  assert.equal(F.hint(later,'gpt',3),null)
  assert.throws(()=>F.capture(later,'gpt',cmd.x,cmd.y),/相册/)
  assert.equal(F.card(later,'shen').ready,true)
  for(const personal of [true,false]){
    const raw=E.save(later,personal)
    assert.equal(JSON.parse(raw).version,25)
    assert.ok(!raw.includes(photo.signature))
    assert.deepEqual(E.load(raw).state.player.finder.gpt,photo)
  }
})

test('同一存档在四处各拍四张，不改变钱、约会或私信，普通导出只保留实际拍摄的证据',()=>{
  const commands=[...route],trip=[...route]
  let t=1040
  for(const [site,items] of Object.entries(subjects)){
    commands.push(go(t,site));trip.push(go(t,site))
    for(const [id,p] of Object.entries(items))commands.push(snap(id,p,t+48))
    t+=60
  }
  const a=read(null,t,[],{commands:trip}),b=read(null,t,[],{commands,version:25})
  assert.deepEqual(Object.keys(b.player.finder).sort(),ids.slice().sort())
  assert.deepEqual(a.actors,b.actors)
  assert.deepEqual(a.bonds,b.bonds)
  assert.deepEqual(a.player.cash,b.player.cash)
  assert.deepEqual(a.player.busy,b.player.busy)
  const raw=E.save(b),copy=E.load(raw).state
  assert.deepEqual(copy.player.finder,b.player.finder)
  assert.equal(E.save(copy),raw)
})

test('拒绝降版夹带、跨地点、提前拍、重复拍和假落点，未拍过的老档仍保持原版本',()=>{
  const cmd=snap('gpt',subjects.plaza.gpt)
  assert.throws(()=>read('plaza',1100,[cmd],{version:24}))
  assert.throws(()=>read('pier',1100,[cmd]))
  assert.throws(()=>read('plaza',1100,[cmd,cmd]))
  assert.throws(()=>read('plaza',1100,[{...cmd,time:1041}]))
  assert.throws(()=>read('plaza',1100,[{...cmd,x:9999}]))
  assert.throws(()=>read('plaza',1100,[{...cmd,id:'player'}]))
  assert.throws(()=>read(null,1100,[],{version:25,commands:[...route.filter(c=>c.id!=='gpt'),go(1040,'plaza'),cmd]}))
  for(const personal of [true,false])assert.equal(JSON.parse(E.save(read('plaza'),personal)).version,23)
})

test('拍下小谷的钟面后才能发这张照片。发圈由本人单独确认，普通导出留照片不留动态或留言',()=>{
  const cmd=snap('gpt',subjects.plaza.gpt)
  const post={type:'moment',id:'player',op:'post',rev:0,time:1100,media:'find.gpt',text:'我先到钟楼啦。'}
  assert.throws(()=>read('plaza',1100,[post],{version:26}),/相册/)
  assert.throws(()=>read('plaza',1100,[cmd,{...post,media:'find.grok'}],{version:26}),/相册/)
  const s=read('plaza',1100,[cmd])
  assert.equal(s.player.moments,undefined)
  const shared=read('plaza',1100,[cmd,post],{version:26})
  const row=E.moments.view(shared,'player.p0')
  assert.deepEqual(row.media,{kind:'find',id:'gpt'})
  assert.ok(row.comments.some(r=>r.id==='gpt'&&r.text))
  assert.equal(E.save(shared),E.save(s))
  const personal=E.save(shared,true)
  assert.equal(JSON.parse(personal).version,26)
  assert.deepEqual(E.moments.view(E.load(personal).state,row.key),row)
})
