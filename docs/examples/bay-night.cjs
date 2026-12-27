// 设计样例。把天气、工作与玩家选择交给同一组规则，观察行为和账目。
// 这是独立的 Node 参考模型，不与正式存档互通。时间为当日 23:00 起的分钟数。
function simulateNight({ choice, rain, overtime, stock = 2 }) {
  if (!['meet','reschedule','miss','none'].includes(choice) ||
      typeof rain !== 'boolean' || typeof overtime !== 'boolean' ||
      !Number.isInteger(stock) || stock < 0) throw new Error('Invalid test input')
  const price = 4
  const workEnd = overtime ? 55 : 10
  const walk = rain ? 24 : 12
  const appointment = choice === 'meet' || choice === 'miss'
  const state = {
    shop: { left: stock, sales: 0 }, wallet: { kimi: 8, glm: 0 },
    meals: { kimi: null, glm: null, player: null },
    visits: [], events: [], sharedMeal: false, met: false,
    next: { plan: null, contact: null, friend: null }
  }
  const pending = []
  const at = (minute, run) => pending.push({minute, run})
  const add = (minute, kind, text, audience, detail = {}) =>
    state.events.push({minute, kind, text, audience, ...detail})
  const direct = ['kimi','player']
  if (choice !== 'none') {
    add(-60, 'privateNote', '你告诉小月，明早九点面试，今晚不想再练了。', direct)
    add(-15, 'accept', '你们约好 23:30 在新港便利店见。', direct)
    if (choice === 'reschedule') add(-10, 'reschedule', '你们改约明天 12:15，在小月家吃饭。', direct)
  }
  const homeDinner = (id, minute) => {
    state.meals[id] = 'home'
    add(minute, 'cook', id === 'kimi' ? '小月在家煮了粥。' : '小谱在家煮了面。', [id])
  }
  const buy = (id, forWhom, minute) => {
    if (state.shop.left === 0 || state.wallet[id] < price) return false
    state.shop.left--
    state.shop.sales += price
    state.wallet[id] -= price
    state.meals[forWhom] = 'shop'
    const label = id === 'glm' ? '小谱' : '小月'
    add(minute, 'sale', label + (forWhom === 'player' ? '把这份关东煮递给你。' : '买了一份关东煮。'),
      [...new Set([id,forWhom])], {payer:id, recipient:forWhom, amount:price})
    return true
  }
  const visit = (id, arrival) => {
    at(arrival, () => {
      const withPlayer = id === 'kimi' && choice === 'meet'
      const self = id === 'kimi' ? '小月' : '小谱'
      const other = state.visits.find(v => v.from <= arrival && arrival < v.to)
      const visitors = withPlayer ? ['kimi','player'] : [id]
      add(arrival, 'arrive', withPlayer ? '你和小月在店门口碰面。' : self + '到了新港便利店。', visitors, {id})
      if (other) {
        state.met = true
        add(arrival, 'encounter', '小月和小谱在店里碰面。', ['kimi','glm'])
      }
      if (withPlayer) buy(id, 'player', arrival)
      const served = buy(id, id, arrival)
      const wait = id === 'kimi' && choice === 'miss'
      const stay = wait || withPlayer || served ? 15 : 3
      state.visits.push({id, from:arrival, to:arrival+stay})
      if (!served) {
        add(arrival, 'soldOut', self + '没买到自己的那份。', other ? ['kimi','glm'] : visitors, {id})
        at(arrival + stay + walk + 10, () => homeDinner(id, arrival + stay + walk + 10))
      }
      if (wait) {
        at(arrival+15, () => add(arrival+15, 'leave', '小月等到 23:45，自己回家了。', ['kimi']))
      }
    })
  }
  at(workEnd, () => {
    state.wallet.glm += 8
    add(workEnd, 'work', '小谱交了校对稿，收到 8 金币。', ['glm'], {amount:8})
    if (workEnd >= 45) homeDinner('glm', workEnd)
    else visit('glm', workEnd + walk)
  })
  if (appointment) {
    const departure = 30 - walk
    at(departure, () => add(departure, 'depart', '小月' + (rain ? '带伞提前' : '') + '出门赴约。', ['kimi']))
    visit('kimi', 30)
  } else if (rain) at(25, () => homeDinner('kimi', 25))
  else visit('kimi', 20 + walk)
  while (pending.length) {
    pending.sort((a,b) => a.minute - b.minute)
    pending.shift().run()
  }
  if (state.met && state.meals.kimi === 'shop' && state.meals.glm === 'shop') {
    state.sharedMeal = true
    add(Math.max(...state.visits.map(v => v.from)), 'eatTogether', '两人在窗边一起吃完了宵夜。', ['kimi','glm'])
    state.events.sort((a,b) => a.minute - b.minute)
  }
  state.next = nextDay(state.events)
  return state
}

// 第二天仅根据当事人能看到的已发生事实决策。不给角色传全局选项、玩家意图或其他人的私聊。
function nextDay(events) {
  const memory = events.filter(e => e.audience.includes('kimi'))
  const knows = kind => memory.some(e => e.kind === kind)
  const received = id => memory.some(e => e.kind === 'sale' && e.recipient === id)
  const tomorrow = { plan:null, contact:null, friend:null }
  if (knows('reschedule')) {
    tomorrow.plan = '12:15 在小月家吃午饭'
    tomorrow.contact = '粥好了。按昨天改的时间来就行。'
  } else if (knows('leave')) {
    tomorrow.plan = '小月先吃饭，等你确认再出门'
    tomorrow.contact = '我在家。你出门了再叫我。'
  } else if (memory.some(e => e.kind === 'arrive' && e.audience.includes('player'))) {
    if (received('player') && !received('kimi')) {
      tomorrow.plan = '小月多煮了一碗粥'
      tomorrow.contact = '今天煮了两碗。够分。'
    } else if (received('player')) {
      tomorrow.plan = '小月把午休留给你'
      tomorrow.contact = (knows('privateNote') ? '上午辛苦了。' : '') + '还想像昨晚那样，坐一会儿吗？'
    } else {
      tomorrow.plan = '小月准备出门前先问库存'
      tomorrow.contact = '下回我先问问店里还有没有，省得白跑。'
    }
  } else {
    tomorrow.plan = '小月照常在家吃午饭'
  }
  const witnessed = (who, subject) => events.some(e => e.kind === 'soldOut' && e.id === subject && e.audience.includes(who))
  if (knows('eatTogether')) tomorrow.friend = '小谱问小月，今晚还一起吃吗？'
  else if (witnessed('glm', 'kimi')) tomorrow.friend = '小谱问小月，下次要不要帮她带一份。'
  else if (witnessed('kimi', 'glm')) tomorrow.friend = '小月问小谱，下次要不要帮她带饭。'
  return tomorrow
}

module.exports = { simulateNight, nextDay }

if (require.main === module) {
  const assert = require('node:assert/strict')
  let checked = 0
  for (const choice of ['meet','reschedule','miss','none']) {
    for (const rain of [false,true]) for (const overtime of [false,true]) for (const stock of [0,1,2,3]) {
      const input = {choice, rain, overtime, stock}
      const s = simulateNight(input)
      assert.deepEqual(s, simulateNight(input))
      assert.deepEqual(s.next, nextDay(JSON.parse(JSON.stringify(s.events))))
      assert.ok(!s.events.some(e => e.kind === 'privateNote' && e.audience.includes('glm')))
      assert.deepEqual(s.next.friend, nextDay(s.events.filter(e => e.kind !== 'privateNote')).friend)
      assert.ok(s.shop.left >= 0 && s.wallet.kimi >= 0 && s.wallet.glm >= 0)
      assert.equal(s.shop.sales, (stock - s.shop.left) * 4)
      assert.equal(s.shop.sales + s.wallet.glm + s.wallet.kimi, 16)
      assert.equal(s.events.filter(e => e.kind === 'sale').length, stock - s.shop.left)
      assert.ok(s.events.every((e,i) => !i || e.minute >= s.events[i-1].minute))
      assert.ok(s.meals.kimi && s.meals.glm)
      assert.equal(s.visits.some(v => v.id === 'glm'), !overtime)
      if (!s.met) assert.equal(s.next.friend, null)
      if (choice !== 'meet') assert.equal(s.meals.player, null)
      if (choice === 'none') assert.equal(s.next.contact, null)
      assert.equal(s.events.some(e => e.kind === 'leave'), choice === 'miss')
      checked++
    }
  }
  const base = {choice:'meet', rain:false, overtime:false}
  assert.equal(simulateNight(base).meals.kimi, 'home')
  assert.equal(simulateNight({...base, rain:true}).meals.glm, 'home')
  assert.equal(simulateNight({...base, stock:3}).sharedMeal, true)
  assert.equal(simulateNight({...base, choice:'none'}).sharedMeal, true)
  assert.equal(simulateNight({...base, choice:'none', rain:true}).met, false)
  assert.equal(simulateNight({...base, overtime:true}).met, false)
  const memory = simulateNight({...base, stock:3}).events
  assert.ok(nextDay(memory).contact.includes('上午辛苦了'))
  assert.ok(!nextDay(memory.filter(e => e.kind !== 'privateNote')).contact.includes('上午辛苦了'))
  assert.equal(nextDay([]).contact, null)
  assert.ok(simulateNight({...base, choice:'reschedule'}).next.plan.includes('12:15'))
  console.log(checked + ' scenarios passed')
}
