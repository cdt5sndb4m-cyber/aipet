const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { ids } = require('../World/catalog')
require('../World/addresses')
require('../World/voices')

test('九位初始居民各有一处住址和独立人设', () => {
  const residents = Object.values(BayAddresses).flatMap(road =>
    road.spots.map(spot => spot.resident).filter(Boolean))
  const expected = [...ids].sort()
  assert.deepEqual(residents.sort(), expected)
  assert.deepEqual(Object.keys(BayVoices).sort(), expected)
  assert.equal(new Set(Object.values(BayVoices)).size, ids.length)
  for (const id of ids) assert.ok(BayVoices[id].trim(), id)
})

test('三端共用的立绘、头像和像素动作完整，小豆使用原地步行动画', () => {
  const expected = ids.flatMap(id => {
    const poses = ['idle', 'px_head', 'px', 'px_sleep', 'px_eat']
    if (id !== 'doubao') poses.push('px_walk')
    if (id === 'shen') poses.push('stride', 'turn', 'lids', 'hello', 'pier', 'dockwear', 'arrival_eyes', 'arrival_lips')
    return poses.map(pose => id + '_' + pose + '.png')
  })
  expected.push('cast_eyes.png','cast_lips.png','cast_tiles.png')
  const art = path.join(__dirname, '../World/art')
  const actual = fs.readdirSync(art).filter(name => name.endsWith('.png'))
  assert.deepEqual(actual.sort(), expected.sort())
  const grid = fs.readFileSync(path.join(art,'cast_tiles.png'))
  // Two rows of 8 faces, followed by three rows of 4 landscape photos.
  assert.deepEqual([grid.readUInt32BE(16),grid.readUInt32BE(20)], [8*96,2*96+3*128])
})

test('2102 的合页与相框保持同一画幅，小鲸正面表情格与步态原稿匹配', () => {
  const A = require('../World/attention')
  const check = (file,w,h) => {
    const png = fs.readFileSync(path.join(__dirname,'..',file))
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w,h], file)
  }
  check('World/art/shen_arrival_eyes.png',A.width*A.columns,A.height)
  check('World/art/shen_arrival_lips.png',A.mouth.width*A.mouth.columns,A.mouth.height)
  check('tools/shen/poses/bodice.png',1024,1536)
  for(const id of ['entryway','foyer'])check('World/portraits/scene-'+id+'.png',1536,1024)
})
