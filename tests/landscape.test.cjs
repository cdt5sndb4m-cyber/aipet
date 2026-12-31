'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const C=global.BayCity=require('../World/city')
global.BayWorld=require('../World/session')
global.BayTransit=require('../World/transit')
require('../World/landscape')
require('../World/scenery')
require('../World/transit-view')
const A=global.BayLandscape,S=global.BayScenery,B=global.BayBusView

test('晨昏切换沿用画布的时刻，雨天不改时段，亮暗两套缓存独立',()=>{
  for(const [time,phase] of [[329,'night'],[330,'dawn'],[434,'dawn'],[435,'day'],
    [1009,'day'],[1010,'dusk'],[1139,'dusk'],[1140,'night'],[1439,'night'],[0,'night']]){
    assert.equal(S.phase(time),phase)
    assert.equal(S.phase(1440+time),phase)
    assert.equal(S.phase(time-1440),phase)
    assert.equal(global.BayWorld.real.daylight(time),phase)
    for(const wet of [false,true])assert.ok(S.key(time,wet).startsWith(phase+'/'+wet+'/'))
  }
  for(const {n,ward} of C.zones){
    assert.equal(S.water(n).includes('sea-light'),[0,7].includes(ward))
  }
})

test('车头、车侧及站棚的灯跟随原画裁片，车次与站名留在调色层以外',()=>{
  const items=B.entities(0,1211,false)
  const types=new Set()
  for(const item of items){
    const markup=item.art()
    const part=markup.match(/viewBox="([\d ]+)"[^>]*><image class="streetVehicle"/)
    if(!part)continue
    const [x,y,w,h]=part[1].split(' ').map(Number)
    types.add(x)
    const lamps=markup.match(/<g class="streetLamp"[^>]*>(.*?)<\/g>/)
    assert.ok(lamps)
    assert.doesNotMatch(lamps[1],/<text|<image|NaN|undefined/)
    assert.match(markup.slice(markup.indexOf(lamps[0])+lamps[0].length),/<text/)
    const lights=[...lamps[1].matchAll(/cx="(\d+)" cy="(\d+)"/g)]
    assert.ok(lights.length>=2)
    for(const [,u,v] of lights)assert.ok(+u>=x&&+u<x+w&&+v>=y&&+v<y+h)
  }
  assert.deepEqual([...types].sort((a,b)=>a-b),[45,48,609])
})

test('每个街景切片都在对应的画稿内，所有门牌跨街区投影后仍指向同一栋楼',()=>{
  const dir=path.join(__dirname,'../World/paintings')
  const cells=new Set()
  assert.deepEqual(fs.readdirSync(dir).filter(n=>n.endsWith('.png')).sort(),
    Object.keys(A.sheets).map(n=>'scene-'+n+'.png').sort())
  for(const [name,parts] of Object.entries(A.sheets)){
    const png=fs.readFileSync(path.join(dir,'scene-'+name+'.png'))
    const width=png.readUInt32BE(16),height=png.readUInt32BE(20)
    for(const [part,[x,y,w,h]] of Object.entries(parts)){
      assert.ok(!cells.has(part),part)
      cells.add(part)
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,part)
    }
  }
  const visited=new Set()
  for(const {n} of C.zones)for(const b of Object.values(C.tile(n).sites)){
    const id=b.id,part=A.facade(b)
    assert.ok(cells.has(part),b.title)
    assert.equal(part,A.facade(C.sites[id]))
    assert.ok(Number.isFinite(S.height(b))&&S.height(b)>0,b.title)
    visited.add(id)
  }
  assert.equal(visited.size,Object.keys(C.sites).length)
  for(const [id,part] of Object.entries({boli88:'bay',boli66:'market',boli92:'cafe',zhonglou1:'clock',
    zhonglou9:'tailor',yunshang9:'tea',dengshou2:'lighthouse',chaoxi11:'books'})){
    assert.equal(A.facade(C.sites[id]),part)
  }
})

test('两条线路的站棚不盖楼体、表盘和路牌，排队与上车坐标保持不变',()=>{
  const stops=JSON.stringify(C.stops)
  const overlaps=(p,x,y,w,h)=>Math.abs(p.x-x)<w+61*p.scale&&p.y+4>y-h&&p.y-116*p.scale<y+7
  for(const {n} of C.zones){
    const tile=C.tile(n)
    for(const axis of ['h','v']){
      const spot=B.platform(axis,n),loc=C.project(spot,n),stop=C.stops[axis+n]
      assert.equal(spot,B.platform(axis,n))
      assert.ok(Math.hypot(spot.x-stop.x,spot.y-55*spot.scale-stop.y)<190)
      for(const b of Object.values(tile.sites))
        assert.ok(!overlaps(loc,b.x,b.y,Math.min(62,b.lotWidth/2),S.height(b)),axis+n+' '+b.title)
      for(const r of tile.streets)
        assert.ok(!overlaps(spot,r.sign.x+(r===tile.streets[4]?132:0),
          r.sign.y+C.geography.widths[r.type]/2+29,65,26),r.name)
    }
    const h=B.platform('h',n),v=B.platform('v',n)
    assert.ok(Math.abs(h.x-v.x)>60*(h.scale+v.scale)||Math.abs(h.y-v.y)>116*Math.max(h.scale,v.scale))
  }
  assert.equal(JSON.stringify(C.stops),stops)
})
