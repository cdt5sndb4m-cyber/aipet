'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const F=require('../World/fixtures'),G=E.groceries,S=G.supper
const M=require('../World/motion'),B=require('../World/booth'),C=E.city
const K=require('../tools/kitchen_samples.cjs')
const actor={id:'npc3',...require('../World/faces').staffLook(3)}
test('社区服无人在线时照样赴约，煮饭入座前后客人不换衣，结伴吃完才离开',()=>{
  const all=K.households()
  const selected='z48r8b7_301'
  let first,outfit,pocket
  for(const d of [0,3,6,7,8,12,16,20,21]){
    const q=all[d],t=Math.floor(q.now/60000)+480,{town}=q
    const present=S.serving(town.baskets,t)
    const table=present.find(v=>v.room===selected)
    const me=q.members.find(m=>m.id===q.self)
    const state=[me.site,me.seat,me.trip,town.purse]
    if(!pocket)pocket=state
    else assert.deepEqual(state,pocket)
    if(d>=20){assert.equal(table,undefined);continue}
    if(!first)first=table
    assert.deepEqual(table,first)
    const {host,guest,fire,zone}=table
    assert.equal(t-fire,d+2)
    assert.equal(host.name,'秦嘉亭')
    assert.equal(guest.name,'钱子然')
    const pair=G.people(zone,t,false,town.baskets[zone],town.transit).filter(p=>p.room===selected)
    assert.equal(pair.length,2)
    const h=pair.find(p=>p.id===host.id),g=pair.find(p=>p.id===guest.id)
    assert.equal(g.visiting,true)
    assert.equal(h.site,g.site)
    assert.notEqual(h.spot,g.spot)
    if(!outfit)outfit=[g.coat,g.look]
    assert.deepEqual([g.coat,g.look],outfit)
    if(d===0){
      assert.equal(h.task,'cook')
      assert.equal(g.task,'pour')
      const rainy=G.people(zone,t,false,town.baskets[zone],town.transit,true).find(p=>p.id===host.id)
      assert.equal(rainy.dish,'时蔬汤')
      assert.equal(rainy.room,selected)
    }
    if(d===6)assert.equal(g.teaTray,true)
    if(d===7)assert.equal(h.task,'serveDish')
    if(d===8)assert.deepEqual([h.portions,g.portions],[3,3])
    if(d===12)assert.deepEqual([h.sipMs,g.sipMs],[0,0])
    if(d===16)assert.deepEqual([h.task,g.task],['chat','chat'])
  }
  assert.deepEqual(S.serving(null,1),[])
  const q=all[0],masks=q.town.baskets,t=Math.floor(q.now/60000)+480
  assert.deepEqual(S.serving(masks,NaN),[])
  masks[48][5]=[[0,2000,883,0,0],[0,1,822,-1,0],null,[1,2,4,5,6],['<script>']]
  assert.deepEqual(S.serving(masks,t),[])
})
test('做饭、泡茶和端盘时分配餐具，菜名只在另一人端到桌上后出现',()=>{
  for(const recipe of ['wok','soup'])for(const heat of ['low','high',null]){
    const meal={kind:'potluck',lead:'player',id:'shen',recipe,heat}
    const {served,dish}=F.course(meal)
    for(let t=1;t<served;t++){
      const q=F.atHome(t,meal,'shen')
      assert.equal(q.dish,undefined)
      assert.equal(q.setting,recipe==='wok'?'sticks':'spoon')
    }
    assert.equal(F.atHome(served,meal,'shen').dish,dish)
  }
})
test('本地和社区店员按这一批的品类取用夹子、蒸笼、汤锅和茶壶，搬到货架才结束',()=>{
  for(const [site,item,kind,needle] of [
    ['boli92','热三明治','counter','data-station-part="tongs"'],
    ['boli92','鲜虾沙拉','counter','data-station-part="tongs"'],
    ['beike26','烤虾','grill','data-station-part="grill"'],
    ['beike26','烤玉米','grill','data-station-part="grill"'],
    ['tushu20','清蒸鱼','steamer','data-station-part="bamboo-lid"'],
    ['xingang55','海鲜拼盘','steamer','data-station-part="bamboo-lid"'],
    ['xingang55','盒饭','wok','data-cookware="pan"'],
    ['tushu20','番茄面','soup','data-cookware="pot"'],
    ['chaoxi3','鱼丸汤','soup','data-cookware="pot"'],
    ['dengshou5','岩茶','tea','data-cookware="kettle"'],
    ['yunshang9','云雾茶','tea','data-cookware="kettle"']
  ]){
    const job=F.batch(site,actor.id,480,2)
    assert.equal(F.work(job,480,item).task,'approach')
    for(let i=481;i<job.ready;i++){
      const state=F.work(job,i,item)
      assert.equal(state.prep.kind,kind)
      assert.equal(state.prep.minute,i-481)
      const cast=[{state,name:'当班店员',art:st=>M.draw(actor,st)}]
      const html=B.service(site,cast,i,false,[],null,{},4200)
      assert.ok(html.includes('data-preparing="'+site+'"'))
      assert.ok(html.includes('data-recipe-art="'+kind+'"'))
      assert.ok(html.includes(needle))
      assert.ok(html.includes(item))
      assert.equal(html.includes('data-cookware="kettle"'),kind==='tea')
      assert.doesNotMatch(html,/NaN|undefined|Infinity/)
      const ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1])
      assert.equal(ids.length,new Set(ids).size)
    }
    assert.equal(F.work(job,job.ready,item).task,'carry')
    assert.equal(F.work(job,job.ready+1,item).task,'place')
    assert.equal(F.work(job,job.end,item).task,'serve')
  }
})
test('从食堂原料替换、咖啡店当班工序和历史标签读取本批菜品',()=>{
  for(const [t,site,item] of [[481,'boli92','热三明治'],[661,'tushu20','番茄面'],[1198,'tushu20','清蒸鱼'],[8462,'beike26','烤玉米']]){
    const s=E.load(K.take(t,[K.avatar],19)).state
    const state=E.daily.status(s,C.onDuty(site,t))
    assert.equal(state.dish,item)
    assert.equal(E.daily.offer(s,site).item,item)
    assert.equal(state.prep.minute,0)
  }
})
