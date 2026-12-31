'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('../World/session')
const F=require('../World/fixtures')
const V=require('../World/venue')
const K=require('../tools/kitchen_samples.cjs')
const kitchen=require('../World/kitchen')
const {take,returning,known,invite,solo,pair}=K
const read=raw=>E.load(raw).state
const replay=(time,commands,version=20)=>read(take(time,commands,version))
const cancel={type:'cancelPotluck',id:'shen',time:1071}
const at=(minute,recipe='wok')=>read(pair(minute,recipe))
const positions=s=>['player','shen'].map(id=>E.presence.locate(s,id))
test('约饭只占用真实路程和一张饭桌，到达后再扣菜，饭端到桌上才缓解饥饿',()=>{
  const before=at(1067)
  assert.equal(before.player.greens,2)
  assert.equal(before.player.cash,56)
  const path=E.presence.plan(before,'chaoxi7')
  assert.equal(path.minutes,15)
  const friend=before.actors.shen
  assert.equal(friend.mode,'rest')
  const initial=friend.ate
  const stages=[
    [1068,null,null,2],[1070,null,null,2],[1082,null,null,2],
    [1083,'approach','cook',0],[1084,'pour','cook',0],[1089,'pour','cook',0],
    [1091,'approach','cook',0],[1092,'wait','serveDish',0],
    [1093,'dine','dine',0],[1098,'chat','chat',0],[1104,'dine','dine',0],[1105,null,null,0]
  ]
  for(const [minute,player,host,left] of stages){
    const s=at(minute),p=s.player,a=s.actors.shen,[me,her]=positions(s)
    assert.deepEqual([me.task??null,her.task??null],[player,host])
    assert.equal(p.greens,left)
    assert.equal(p.cash,56)
    assert.equal(a.ate,minute<1093?initial:1093)
    assert.equal(p.suppers||0,Number(minute>=1105))
    if(minute<1083){
      assert.equal(a.mode,'hosting')
      assert.equal(p.trip.until,1083)
      assert.equal(me.site,null)
      assert.equal(me.room,null)
      assert.equal(me.mode,'walk')
      assert.ok(Number.isFinite(me.point.x))
      assert.equal(her.room,'chaoxi7_301')
    }else if(minute<1105){
      assert.equal(me.room,her.room)
      assert.equal(me.room,'chaoxi7_301')
      assert.notEqual(me.spot,her.spot)
      assert.equal(p.busy.until,a.next)
      assert.equal(a.next,1105)
      assert.equal(her.dish,'清炒时蔬')
      if(minute<1093)assert.equal(me.dish,undefined)
      else {
        assert.equal(me.dish,her.dish)
        assert.equal(me.portions,her.portions)
        assert.equal(me.partner,'shen')
        assert.equal(her.partner,'player')
      }
      if(minute===1092)assert.ok(her.shared)
    }else{
      assert.equal(me.room,null)
      assert.equal(p.busy,null)
      assert.equal(p.site,'chaoxi7')
      assert.equal(p.contacts.shen.supper.count,1)
    }
  }
})
test('两人做饭时换设备、关闭私聊导出、离线过夜都不重复结算',()=>{
  for(const recipe of ['soup','wok']){
    const full=at(1650,recipe),dish=F.dishes[recipe]
    for(const minute of [1079,1083,1090,1092,1093,1104,1105]){
      const s=at(minute,recipe)
      for(const personal of [true,false]){
        const doc=JSON.parse(E.save(s,personal))
        assert.equal(doc.version,20)
        const copy=read(JSON.stringify(doc))
        assert.deepEqual(copy.player,s.player)
        assert.deepEqual(positions(copy),positions(s))
        assert.deepEqual(replay(1650,doc.commands).player,full.player)
      }
    }
    assert.match(E.reply(full,full.actors.shen,'上次谁掌勺？'),new RegExp(dish))
    assert.equal(E.context(full,'shen').homeMeal.times,1)
    assert.ok(!E.context(full,'gpt').homeMeal)
    assert.equal(full.actors.shen.memory.filter(e=>e.kind==='potluck').length,1)
  }
})
test('走到半途可以撤邀，到楼下为止，不消耗、重复撤销或临时改人',()=>{
  const commands=[...known,invite,cancel]
  const s=replay(1071,commands)
  assert.equal(s.player.trip.until,1083)
  assert.ok(!s.player.trip.potluck)
  assert.equal(s.player.greens,2)
  assert.notEqual(s.actors.shen.mode,'hosting')
  const end=replay(1105,commands)
  assert.equal(end.player.site,'chaoxi7')
  assert.equal(end.player.room,null)
  assert.equal(end.player.greens,2)
  assert.ok(!end.player.contacts.shen.supper)
  assert.throws(()=>replay(1071,[...commands,cancel]),/没有还在路上/)
  assert.throws(()=>replay(1083,[...known,invite,{...cancel,time:1083}]),/没有还在路上/)
  assert.throws(()=>replay(1071,[...known,invite,{...cancel,id:'gpt'}]),/还不认识/)
})
test('两篮刚好，不足、未相识、初见、重复、虚构菜谱和降级伪造均被拒绝',()=>{
  const go=commands=>replay(1068,commands)
  assert.throws(()=>go([...known.slice(0,-1),invite]),/两篮/)
  assert.throws(()=>go([...known,{...invite,id:'gpt'}]),/还不认识/)
  assert.throws(()=>go([...returning,invite]),/打过招呼/)
  assert.throws(()=>go([...known,invite,invite]),/手头/)
  for(const recipe of [null,{},'__proto__','constructor',[],42]){
    assert.throws(()=>go([...known,{...invite,recipe}]),/家常菜/)
  }
  for(const cmd of [invite,{...invite,type:'cancelPotluck'},{type:'supper',site:'boli88',time:1068,recipe:'soup'}])
    assert.throws(()=>replay(1068,[...known,cmd],19),/声明不符/)
  assert.equal(JSON.parse(E.save(read(solo()))).version,18)
  assert.equal(JSON.parse(E.save(read(solo(1055,true)))).version,20)
  assert.equal(E.presence.locate(read(solo(1055,true))).prep.kind,'soup')
  assert.equal(E.presence.locate(read(solo(1060,true))).dish,'时蔬汤')
  assert.equal(read(solo(1072,true)).player.suppers,1)
})
test('雨天偏爱热汤，刚吃饱、疲劳、工作、赴约、审稿和休息都会改变决定，查看不改状态',()=>{
  const s=at(1067),a=s.actors.shen,p=s.player
  const plan=()=>E.potluck.plan(s,'shen')
  const original=E.save(s,true)
  assert.equal(plan().lead,'shen')
  assert.equal(plan().favorite,'wok')
  assert.equal(E.save(s,true),original)
  const change=(details,reason)=>{
    const old={...a}
    Object.assign(a,details)
    assert.match(plan().why,reason)
    Object.assign(a,old)
  }
  change({mode:'work'},/上班，18:20 才收工/)
  change({ate:s.now-6},/不饿/)
  change({effort:90},/累/)
  change({mode:'sleep'},/睡/)
  change({visit:{place:'books',at:s.now+40}},/草稿/)
  change({date:{place:'plaza',at:s.now+38}},/约好/)
  change({worked:false},/上班/)
  p.contacts.shen.supper={lead:'shen',count:1}
  assert.equal(plan().lead,'player')
  for(let seed=1;seed<100;seed++){
    s.seed=seed
    if(E.weather(s)==='雨')break
  }
  assert.equal(plan().favorite,'soup')
  assert.ok(plan().minutes>=15)
})
test('灶台、茶台与餐椅之间能沿过道通行，不穿过另一把椅子',()=>{
  const blocks=V.floor(false,true,false)
  for(const [a,b] of [['entry','kettle'],['entry','stove'],['kettle','seat1'],['stove','seat0']]){
    const line=V.path(a,b,blocks)
    assert.deepEqual(line[0],V.marks[a])
    assert.deepEqual(line.at(-1),V.marks[b])
    for(let i=1;i<line.length;i++){
      if(b.startsWith('seat')&&i===line.length-1)assert.equal(line[i-1][0],line[i][0])
      else assert.ok(V.clear(line[i-1],line[i],blocks))
    }
  }
})

const heat=(heat='low',time=1084)=>({type:'heat',time,heat})
const words=(topic='learn',time=1097)=>({type:'mealTalk',id:'shen',time,topic})
test('高火早两分钟，小火晚四分钟，朋友的作息、茶、端菜、饥饿和收桌跟同一只钟',()=>{
  for(const recipe of ['wok','soup'])for(const flame of ['high','low']){
    const served=flame==='high'?8:14,end=served+12
    const dish=flame==='high'?F.dishes[recipe]:recipe==='soup'?'胡萝卜浓汤':'萝卜焖时蔬'
    for(let age=1;age<=end;age++){
      const s=read(K.cooked(1083+age,recipe,flame)),[me,her]=positions(s)
      const p=s.player,a=s.actors.shen
      assert.equal(a.ate===1083+served,age>=served)
      assert.equal(p.greens,0)
      assert.equal(s.floor.events.filter(e=>e.kind==='homeFood').length,Number(age<served))
      if(age===end){
        assert.equal(p.busy,null)
        assert.equal(p.suppers,1)
        assert.equal(E.context(s,'shen').homeMeal.dish,dish)
        assert.match(a.memory.filter(e=>e.kind==='potluck').at(-1).text,new RegExp(dish))
        continue
      }
      assert.equal(p.busy.until,1083+end)
      assert.equal(a.next,p.busy.until)
      assert.equal(her.dish,dish)
      if(age<served-2)assert.equal(her.prep.heat,flame)
      if(age===served-2){
        assert.equal(her.prep.step,'finish')
        assert.ok(her.shared&&me.teaTray)
      }
      if(age===served-1)assert.ok(her.shared&&her.task==='serveDish'&&me.teaSet)
      if(age>=served){
        assert.ok(me.teaSet&&her.teaSet)
        assert.equal(me.portions,her.portions)
        assert.equal(me.dish,dish)
      }
    }
  }
})
test('改火候和餐桌选择只在当场有效，错过、重复和篡改都不写入',()=>{
  const base=[...known,invite]
  const ok=[...base,heat()]
  const go=(cmds,t=1115,version=20)=>replay(t,cmds,version)
  assert.throws(()=>go([...base,heat('low',1072)]),/先在家/)
  assert.throws(()=>go([...base,heat('low',1088)]),/来不及/)
  assert.throws(()=>go([...ok,heat('high',1086)]),/已经定好/)
  assert.throws(()=>go([...ok,words('learn',1093)]),/开饭后/)
  assert.throws(()=>go([...ok,words('learn',1108)]),/收桌前/)
  assert.throws(()=>go([...ok,words(),words()]),/说好/)
  assert.throws(()=>go([...ok,words('change',1110)]),/同一桌/)
  for(const bad of ['high ',42,'__proto__',[],{},null]){
    assert.throws(()=>go([...base,heat(bad)]),/大火/)
    assert.throws(()=>go([...ok,words(bad)]),/下次/)
    assert.throws(()=>go([...known,{...invite,repeat:bad}]),/重做/)
  }
  assert.throws(()=>go([...known,{...invite,repeat:true}]),/重做/)
  assert.throws(()=>go([...known,heat()],1100,19),/声明不符/)
  assert.throws(()=>go([...known,words()],1100,19),/声明不符/)
  const s=at(1084),a=s.actors.shen
  const next=a.next,schedule=s.floor.events.map(e=>({...e}))
  a.visit={place:'books',at:next+E.minutes(s,'home','books',a)}
  assert.ok(!E.potluck.heatOption(s,'high').why)
  assert.throws(()=>E.potluck.setHeat(s,'low'),/草稿/)
  assert.deepEqual(s.floor.events,schedule)
  assert.equal(s.player.busy.until,next)
  assert.equal(a.next,next)
  assert.equal(s.player.busy.heat,undefined)
  assert.equal(E.potluck.overlaps(at(1068),'books',1110),true)
  assert.equal(E.potluck.overlaps(at(1068),'books',1290),false)
})
test('饭桌上说好下次掌勺，买第二趟菜、复刻原菜或换口味，赴约和离线后保留',()=>{
  for(const topic of ['learn','change']){
    const learn=topic==='learn',nextDish=learn?'萝卜焖时蔬':'时蔬汤'
    const first=read(K.cooked(1098,'wok','low',topic))
    assert.equal(E.context(first,'shen').homeMeal.nextDish,nextDish)
    assert.match(E.reply(first,first.actors.shen,'下次吃什么？'),new RegExp(nextDish))
    assert.equal(E.presence.locate(first).task,'chat')
    const atMarket=read(K.nextMeal(1232,topic)),plan=E.potluck.plan(atMarket,'shen')
    assert.equal(atMarket.player.greens,2)
    assert.equal(plan.lead,learn?'player':'shen')
    assert.equal(plan.favorite,learn?'wok':'soup')
    assert.equal(!!E.potluck.repeat(atMarket,'shen'),learn)
    assert.match(kitchen.offer(atMarket,'shen'),new RegExp(nextDish))
    const doc=JSON.parse(E.save(atMarket,false))
    const last={...invite,time:1232,recipe:plan.favorite,...(learn?{repeat:true}:{})}
    const commands=[...doc.commands,last]
    const expected=learn?14:10
    const when=plan.arrival+expected,end=when+12
    for(const at of [1233,plan.arrival,plan.arrival+1,when-3,when,when+8,end]){
      const s=replay(at,commands)
      const q=read(E.save(s,false))
      assert.deepEqual(q.player,s.player)
      assert.deepEqual(positions(s),positions(q))
      if(at===plan.arrival+1){
        const [me,her]=positions(s)
        assert.equal(me.spot,learn?'stove':'kettle')
        assert.equal(her.spot,learn?'kettle':'stove')
        assert.equal((learn?me:her).dish,nextDish)
      }
      if(at>=when)assert.equal(s.actors.shen.ate,when)
      if(at===end)assert.equal(s.player.contacts.shen.supper.count,2)
      else assert.equal(s.player.contacts.shen.supper.count,1)
    }
    const away=replay(end+480,commands)
    assert.equal(away.player.suppers,2)
    assert.equal(away.player.greens,0)
    assert.equal(away.player.cash,52)
    assert.equal(E.context(away,'shen').homeMeal.dish,nextDish)
  }
})
test('自己在家也可以改火候，用一篮菜，旧菜谱不升级存档',()=>{
  const doc=JSON.parse(K.solo())
  const commands=[...doc.commands,heat('low',1054)]
  assert.throws(()=>replay(1054,commands,18),/声明不符/)
  const s=replay(1064,commands)
  assert.equal(E.presence.locate(s).dish,'萝卜焖时蔬')
  assert.equal(s.player.busy.until,1076)
  assert.equal(s.player.greens,1)
  assert.throws(()=>replay(1070,[...commands,words('learn',1064)]),/同一桌/)
  assert.equal(replay(1076,commands).player.suppers,1)
})
test('集市价按逐篮成交估算，先找买得齐又付得起的摊位',()=>{
  const s=at(1067),zones=E.city.zones.slice(1),home=s.groceries.rows[1]
  for(const z of zones)s.groceries.rows[z.n].stock=0
  assert.equal(kitchen.quote(s,2).rank,3)
  home.stock=1
  assert.equal(kitchen.quote(s,2).rank,2)
  home.stock=5
  assert.equal(kitchen.quote(s,2).total,5)
  s.player.cash=4
  assert.equal(kitchen.quote(s,2).rank,1)
  assert.match(kitchen.market(s,2),/差 1 枚/)
  const far=zones.at(-1)
  s.groceries.rows[far.n].stock=26
  assert.equal(kitchen.quote(s,2).total,3)
  assert.equal(kitchen.quote(s,2).site,far.market)
  assert.equal(kitchen.quote(s,2).rank,0)
})
test('举杯由同桌发起一次，跨分钟只接续余下动作，席散后只留事实',()=>{
  const tools=require('../World/cookware')
  const toast={type:'raiseCup',time:1093,id:'shen',ms:58400}
  const events=[...known,invite,toast]
  for(const ms of [null,undefined,NaN,'4',1.3,-1,60000]){
    assert.throws(()=>replay(1093,[...known,invite,{...toast,ms}]),/举杯动作/)
  }
  for(const time of [1085,1092,1104,1105])assert.throws(()=>replay(time,[...known,invite,{...toast,time}]),/开饭|上桌|同一桌/)
  assert.throws(()=>replay(1095,[...events,{...toast,time:1095}]),/喝过/)
  assert.throws(()=>replay(1093,[...known,invite,{...toast,id:'gpt'}]),/认识|同一桌/)
  const first=replay(1093,events)
  assert.equal(first.player.busy.toastAt,658400)
  assert.equal(first.actors.shen.messages.at(-1).table,true)
  assert.equal(E.context(first,'shen').homeMeal.toasted,true)
  assert.match(E.reply(first,first.actors.shen,'举杯了吗'),/一起举/)
  const [me,she]=positions(first)
  assert.equal(tools.drink(me,58400,'player').sip,0)
  assert.equal(tools.drink(she,58400,'shen').sip,-1060)
  for(const personal of [false,true]){
    const save=JSON.parse(E.save(first,personal))
    assert.equal(save.version,20)
    const later=replay(1094,save.commands)
    const [p,q]=positions(later)
    assert.equal(tools.drink(p,250,'player').sip,1850)
    assert.equal(tools.drink(q,250,'shen').sip,790)
    assert.equal(tools.drink(p,10459,'player').sip,12059)
    assert.deepEqual(tools.drink(q,10460,'shen'),{half:true})
    const end=replay(1443,save.commands)
    assert.equal(end.player.contacts.shen.supper.toasted,true)
    assert.equal(end.player.suppers,1)
    assert.equal(E.context(end,'shen').homeMeal.times,1)
    assert.equal(E.context(end,'gpt').homeMeal,undefined)
    assert.deepEqual(positions(end),positions(at(1443)))
  }
  const menu={kind:'potluck',guest:'city1',lead:'city2',id:'city2',recipe:'wok'}
  assert.equal(F.atHome(14,menu,'city2').sipMs,0)
  assert.equal(F.atHome(14,menu,'city1').sipMs,0)
  assert.equal(F.atHome(14,{...menu,guest:'player'},'player').sipMs,null)
})
test('饭桌私聊跟着正确的角色，餐费按收据，换装、上次和当前这顿分开回答',async()=>{
  const question={type:'chat',time:1089,id:'shen',online:true,text:'今天一起下厨的菜在哪里买的？'}
  const commands=[...JSON.parse(K.cooked(1089)).commands,question]
  const archive=(now,commands)=>JSON.stringify({...JSON.parse(take(now,commands,20)),personal:true})
  const first=read(archive(1089,commands)),a=first.actors.shen
  assert.equal(a.messages.at(-1).table,true)
  const packet=E.agents.observe(first,'shen')
  assert.deepEqual(packet.facts.homeMeal.ingredients,{markets:['银沙便民集市'],cost:4})
  assert.equal(packet.facts.homeMeal.teaReady,true)
  assert.equal(packet.facts.homeMeal.eating,false)
  assert.equal(packet.facts.homeMeal.playerCooks,false)
  assert.equal(packet.facts.homeMeal.served,'18:17')
  assert.equal(E.context(at(1084),'shen').homeMeal.teaReady,false)
  for(const [text,match] of [
    ['多少钱？',/银沙便民集市.*4 枚/],['食材花了多少',/银沙便民集市.*4 枚/],['菜是哪买的？',/两篮/],['几分钟开饭',/8 分钟/],
    ['上次是谁掌勺',/还没一起/],['谁倒茶？',/你给我们/],['茶是谁倒的？',/你给我们/],['下次吃什么',/时蔬汤/]
  ])assert.match(E.reply(first,a,text),match)
  assert.doesNotMatch(E.reply(first,a,'外套在哪里买的？'),/集市|两篮|牛仔裤/)
  const answer=await E.agents.request(packet,{mode:'agent',url:'https://example.invalid/actor'},null,async (url,req)=>{
    const {facts,protocol,actorId,requestId}=JSON.parse(req.body)
    assert.equal(facts.recent.at(-1).text,question.text)
    assert.deepEqual(facts.homeMeal,packet.facts.homeMeal)
    return {ok:true,json:async()=>({protocol,actorId,requestId,text:'记得那次你说的松针绿。'})}
  })
  const reply={type:'answer',time:1090,id:'shen',...answer}
  const replied=read(archive(1090,[...commands,reply]))
  assert.deepEqual(replied.actors.shen.messages.slice(-2).map(m=>m.table),[true,true])
  assert.throws(()=>read(archive(1090,[...commands,reply,reply])),/过期/)
  assert.throws(()=>E.agents.validate(packet,{...packet,text:'跳过',type:'heat'}),/无效/)
  packet.facts.homeMeal.ingredients.markets.pop()
  assert.equal(first.player.busy.ingredients.markets.length,1)
  const full=E.save(replied,true),plain=E.save(replied,false)
  assert.match(full,/松针绿/)
  assert.doesNotMatch(plain,/松针绿|菜在哪里买的/)
  assert.deepEqual(read(plain).player,read(full).player)
  assert.equal(read(plain).actors.shen.messages.some(m=>m.table),false)
  assert.deepEqual(E.context(read(plain),'shen').homeMeal,E.context(replied,'shen').homeMeal)
  const next=read(K.nextMeal(1250,'learn',true))
  assert.match(E.reply(next,next.actors.shen,'上次谁掌勺？'),/我掌勺/)
  assert.match(E.reply(next,next.actors.shen,'这回谁掌勺？'),/由你掌勺/)
  assert.ok(E.context(next,'shen').homeMeal.playerCooks)
})

test('每种火候一页，答应接手后到收桌才记。换菜、未赴约和独自下厨不能解锁',()=>{
  for(const recipe of ['wok','soup']){
    for(const heat of ['normal','high','low']){
      const {served,end,dish}=F.course({recipe,heat}),key=recipe+'-'+heat
      const events=[...known,{...invite,recipe}]
      if(heat!=='normal')events.push({type:'heat',heat,time:1084})
      assert.equal(replay(1083+end,events).player.recipes,undefined)
      assert.equal(replay(1083+end,[...events,words('change',1083+served)]).player.recipes,undefined)
      events.push(words('learn',1083+served))
      assert.equal(replay(1083+end-1,events).player.recipes,undefined)
      const s=replay(1083+end,events)
      assert.deepEqual(s.player.recipes,[{key,recipe,heat,lead:'shen',id:'shen',at:1083+end,tried:0,
        toasted:false,ingredients:{markets:['银沙便民集市'],cost:4}}])
      const first=E.save(s)
      assert.match(kitchen.cookbook(s,key),new RegExp(dish+'.*?手记|手记.*?'+dish))
      assert.equal(E.potluck.practiceOption(s,key).market,true)
      assert.equal(E.save(s),first)
    }
  }
  assert.equal(read(solo(1090)).player.recipes,undefined)
  assert.equal(replay(1109,[...known,invite,cancel]).player.recipes,undefined)
})
test('厨房手记只认本人的已学做法，到家开火才用一篮。时间、消耗和次数由回放决定',()=>{
  const file=JSON.parse(K.practice(1256)),events=file.commands
  const cook=events.at(-1),first=events.slice(0,-1)
  const wrong=(entry,at=1256,version=20)=>()=>replay(at,[...first,{...cook,...entry,time:at}],version)
  for(const key of ['high','soup-low','wok-normal','wok','constructor','__proto__',null,{},['wok-low']])
    assert.throws(wrong({key}),/没有记进/)
  assert.throws(wrong({site:K.market}),/海湾公寓/)
  assert.throws(wrong({},1254),/前往海湾公寓/)
  assert.throws(wrong({},1256,19))
  assert.throws(()=>replay(1257,[...events,{...cook,time:1257}]),/吃完/)
  assert.throws(()=>replay(1257,[...events,{type:'heat',time:1257,heat:'high'}]),/定好火候/)
  const look=read(K.practice(1255)),before=E.save(look)
  const option=E.potluck.practiceOption(look,cook.key)
  assert.equal(option.at,1269)
  assert.equal(option.until,1281)
  assert.match(kitchen.cookbook(look,cook.key),/data-practice="wok-low"/)
  assert.equal(E.save(look),before)
  look.actors.shen.date={at:1283,place:'pier'}
  assert.match(E.potluck.practiceOption(look,cook.key).why,/赴约|约好/)
  assert.doesNotMatch(kitchen.cookbook(look,cook.key),/data-practice/)
  assert.equal(look.player.greens,3)
  for(const t of [1256,1269,1270,1281,1282,1490]){
    const s=read(K.practice(t)),p=s.player
    assert.equal(p.greens,2)
    assert.equal(p.suppers,t<1282?1:2)
    assert.equal(p.recipes[0].tried,t<1282?0:1)
    assert.equal(p.recipes[0].lastMade,t<1282?undefined:1282)
    assert.equal(E.context(s,'shen').homeMeal.feedback,undefined)
    assert.equal(E.context(s,'gpt').homeMeal,undefined)
    if(t<1282){
      assert.equal(p.busy.heat,'low')
      assert.equal(p.busy.until,1282)
      assert.equal(E.presence.locate(s).dish,'萝卜焖时蔬')
      assert.equal(E.presence.locate(s).task,t<1269?'cook':t===1269?'serveDish':'dine')
    }
    for(const personal of [true,false])assert.deepEqual(read(E.save(s,personal)).player,p)
  }
  const forged=replay(1256,[...first,{...cook,heat:'high',tried:42,recipes:[{}],until:1257}])
  assert.equal(forged.player.busy.until,1282)
  assert.deepEqual(forged.commands.at(-1),cook)
})
test('她只点评吃到的那一锅，首次手记、一个人的练习和二次同桌各自留痕',()=>{
  for(const t of [1283,1292,1306,1307,1317,1318]){
    const data=JSON.parse(K.practice(t,true))
    data.commands.push({type:'chat',id:'shen',time:t,text:'味道怎么样？',online:true})
    const s=read(JSON.stringify({...data,personal:true})),n=s.player.recipes[0],facts=E.agents.observe(s,'shen').facts.homeMeal
    const reply=E.reply(s,s.actors.shen,'味道怎么样？')
    if(t<1306)assert.match(reply,/还没开饭/)
    if(t===1306)assert.match(reply,/刚端上桌/)
    if(t<=1306)assert.equal(facts.feedback,undefined)
    else {
      assert.match(facts.feedback,/那天我做的味道.*汤汁/)
      assert.equal(facts.feedback,reply)
    }
    assert.doesNotMatch(JSON.stringify(facts),/lastMade|tried|练习|2102/)
    assert.equal(n.shared,t<1318?undefined:1)
    assert.equal(n.lastTable?.at,t<1318?undefined:1318)
    assert.equal(n.at,1109)
    assert.equal(n.tried,1)
    assert.equal(s.player.greens,t<1292?2:0)
  }
  const s=read(K.practice(1318,true)),events=[...s.commands,words('learn',1309)]
  const after=replay(1318,events)
  assert.deepEqual(after.player.recipes,s.player.recipes)
  assert.equal(after.player.suppers,3)
  assert.match(kitchen.cookbook(s),/小鲸.*萝卜一咬/)
  assert.equal(read(K.nextMeal(1265,'learn',true)).player.busy?.lead,'player')
  assert.equal(E.context(read(K.nextMeal(1265,'learn',true)),'shen').homeMeal.feedback,undefined)
})
