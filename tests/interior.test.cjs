const test=require('node:test')
const assert=require('node:assert/strict')
const C=globalThis.BayCity=require('../World/city')
const V=require('../World/venue'),A=require('../World/arcade')
require('../World/scenery')
require('../World/room-art')
const show=(id,t,stock,cast=[],roomKey)=>V.render(C.sites[id],t,false,stock,cast,0,true,[],null,null,null,{},null,roomKey)

test('门牌在昼夜交界和相邻楼层不串房，家里开火才切到灶台',()=>{
  for(const [t,atlas] of [[329,'-dusk'],[330,''],[1139,''],[1140,'-dusk']]){
    const home=show('boli88',t,null,[],'boli88_2102')
    assert.ok(home.includes('scene-residences'+atlas+'.png'))
    assert.match(home,/data-wall="apartment"/)
    assert.ok(home.includes('data-clock="'+t+'"'))
    assert.doesNotMatch(home,/undefined|NaN|ry="#/)
    assert.doesNotMatch(home,/data-fixture="(stove|shelf|seat[0-9])"/)
    assert.match(show('boli88',t,null,[],'boli88_2101'),/data-wall="cottage"/)
    const dinner=show('boli88',t,null,[{name:'我',state:{spot:'seat1',task:'chat'},art:()=>''}],'boli88_2102')
    assert.match(dinner,/data-wall="kitchen"/)
    assert.equal(dinner.match(/data-fixture="seat/g).length,2)
    assert.equal(dinner.match(/data-fixture="stove"/g).length,1)
    assert.doesNotMatch(dinner,/data-fixture="shelf"/)
  }
})

test('商铺的货架、座位和收银员遮挡来自同一间屋子，晚间不叠第二批货',()=>{
  for(const site of Object.values(C.sites).filter(b=>b.kind==='shop'&&b.id!=='chaoxi11')){
    let clipped=false
    const cashier={name:'店员',state:{spot:'till',task:'serve'},art:state=>{clipped=state.worktop;return ''}}
    const html=show(site.id,1141,7,[cashier])
    assert.ok(clipped,site.id)
    assert.equal((html.match(/data-fixture="shelf"/g)||[]).length,1,site.id)
    assert.match(html,/data-fixture="shelf" data-units="7"/)
    assert.match(show(site.id,780,0),/售罄/)
    if(A.kind(site.id)){
      assert.match(html,/scene-arcade-evening\.png/)
      assert.match(show(site.id,640,3),/scene-arcade\.png/)
    }
    if(site.id==='zhonglou9')assert.equal(html.match(/data-stock="/g).length,6)
  }
})

test('外区公用设施按用途区分，时蔬摊按存量摆放，不替果园虚构零售库存',()=>{
  const sites=Object.values(C.sites)
  for(const [suffix,art] of [['鱼市','fishery'],['药房','clinic'],['修理铺','workshop'],['图书馆','study'],['船坞','port'],['沙滩','surf']]){
    const b=sites.find(b=>b.zone&&!b.park&&b.title.endsWith(suffix))
    assert.ok(b,suffix)
    for(const t of [660,1220]){
      const html=show(b.id,t,null)
      assert.ok(html.includes('data-wall="'+art+'"'),b.title)
      assert.doesNotMatch(html,/undefined|NaN/)
    }
  }
  const z=C.zones[2]
  assert.match(show(z.market,660,19),/data-fixture="vegetables" data-units="19"/)
  assert.match(show(z.orchard,1220,null),/data-fixture="vegetables" data-units="0"/)
})

test('桌面按原画上沿挡住身体，衣架前、过道和书店前景保留全身',()=>{
  const sample=(id,spot,from)=>{
    let actor
    const guest={name:'我',state:{task:'wait',spot,from},art:s=>{actor=s;return ''}}
    const html=show(id,870,4,[guest])
    assert.ok(actor)
    return {actor,html}
  }
  for(const [id,spot,top] of [
    ['boli92','coffee',90.94],['boli92','bench',90.94],['boli92','pastry',87.14],
    [C.zones[2].market,'till',90.89],[C.zones[2].orchard,'dock',90.89],
    ['boli66','shelf',107.69],['zhonglou9','till',92.49],
    ['boli88','kettle',92.38],['zhonglou17','stove',92.38]
  ]){
    const {actor,html}=sample(id,spot)
    assert.equal(actor.worktop,true)
    const width=Number(html.match(/data-spot="\w+" style="[^"]*;width:([\d.]+)%"/)?.[1])
    const y=V.marks[spot][1]+(actor.workEdge-122)*width*.048
    assert.ok(y>=top&&y<top+.65,id+' '+spot+' '+y)
  }
  const arriving=sample('zhonglou9','shelf','entry')
  const browsing=sample('zhonglou9','shelf')
  const behind=sample('zhonglou9','till','shelf')
  assert.deepEqual(arriving.actor.course.line.at(-1),[332,162])
  assert.deepEqual(behind.actor.course.line[0],[332,162])
  assert.ok(browsing.html.includes('--y:'+162/2.56+'%'))
  assert.deepEqual(V.marks.shelf,[332,142])
  for(const [id,spot,from] of [['zhonglou9','shelf'],[C.zones[2].market,'shelf'],
    ['boli92','till','entry'],['chaoxi11','till'],['boli92','tray1']]){
    const {actor}=sample(id,spot,from)
    assert.equal(actor.worktop,false)
    assert.equal(actor.workEdge,undefined)
  }
})

test('前排食客的膝盖藏在桌下，双腿在桌围内接回，过道和普通凳子不裁',()=>{
  for(const [id,spots] of [['boli88',['seat0','seat1']],['boli92',['seat0','seat1','seat2','seat3']]]){
    for(const spot of [...spots,'entry']){
      let cut
      show(id,820,3,[{state:{task:'chat',spot},name:'食客',art:s=>{cut=s.seatCut;return ''}}])
      if(spot==='entry'){assert.ok(!cut);continue}
      const [front,legs]=cut.map(y=>V.marks[spot][1]+(y-122)*.8448)
      assert.ok(front>177.6&&front<=178.2)
      assert.ok(legs>199.3&&legs<=206.8)
    }
  }
})
