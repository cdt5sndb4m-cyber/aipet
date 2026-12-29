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
    if (id === 'shen') poses.push('stride', 'turn', 'lids', 'hello', 'pier', 'dockwear')
    return poses.map(pose => id + '_' + pose + '.png')
  })
  expected.push('cast_eyes.png','cast_lips.png')
  const art = path.join(__dirname, '../World/art')
  const actual = fs.readdirSync(art).filter(name => name.endsWith('.png'))
  assert.deepEqual(actual.sort(), expected.sort())
})
