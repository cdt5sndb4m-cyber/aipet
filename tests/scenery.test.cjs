const test=require('node:test')
const assert=require('node:assert/strict')
const C=globalThis.BayCity=require('../World/city.js')
require('../World/scenery.js')
require('../World/room-art.js')
const art=globalThis.BayScenery

test('街景每处门牌仅有一个可点区域，坐标与寻路一致，九条街全都有路牌',()=>{
  for(const {n} of C.zones){
    const markup=art.signs(n),tile=C.tile(n)
    const signs=[...markup.matchAll(/class="front" transform="translate\((\d+) (\d+)\)" data-site="(\w+)"/g)]
    assert.equal(signs.length,Object.keys(tile.sites).length)
    assert.equal(new Set(signs.map(m=>m[3])).size,signs.length)
    for(const [,x,y,id] of signs){
      const b=tile.sites[id]
      assert.equal(+x,b.x)
      assert.equal(+y,b.y)
      assert.ok(markup.includes('aria-label="'+b.address+' '+b.title+'"'))
    }
    assert.equal(markup.split('class="streetName"').length-1,tile.streets.length)
    for(const road of tile.streets)assert.ok(markup.includes('>'+road.name+'<'))
  }
})
test('日出、黄昏、下雨与交班会更新街景，换班不停业的便利店不熄灯',()=>{
  assert.deepEqual([5,6,9,18,20].map(h=>art.phase(h*60)),['night','dawn','day','dusk','night'])
  assert.notEqual(art.key(720,false),art.key(720,true))
  for(let i=1;i<1440;i++){
    const changed=C.staff.some(n=>!!C.onDuty(n.site,i)!==!!C.onDuty(n.site,i-1))
    const samePhase=art.phase(i-1)===art.phase(i)
    assert.equal(art.key(i,false)!==art.key(i-1,false),changed||!samePhase)
    assert.ok(C.onDuty('boli66',i))
  }
})
test('钟楼指针与分钟同步，室内照明响应时段，柜台首层显示余货',()=>{
  const hands=[]
  const svg={querySelectorAll:()=>[0,1].map(i=>({setAttribute:(k,v)=>{hands[i]=v}}))}
  art.clock(svg,19*60+30)
  assert.deepEqual(hands,['rotate(585)','rotate(7020)'])
  const view=(id,t,n)=>globalThis.BayRoomArt(C.sites[id],t,false,n)
  assert.notEqual(view('boli88',60,null),view('boli88',780,null))
  assert.ok(view('boli66',780,3).length>view('boli66',780,0).length)
  assert.notEqual(view('boli66',780,3),view('boli88',780,3))
})
