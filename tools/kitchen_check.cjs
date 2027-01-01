// Run with Playwright after building the shared World resources. The clock,
// storage and optional agent stub all belong to disposable browser contexts.
'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const K=require('./kitchen_samples.cjs')
const E=require('../World/session')
const url=pathToFileURL(path.resolve(__dirname,'../build/world/index.html')).href
const errors=[]
const widths=[280,320,360,390,680,799,800,1024,1280]
async function open(browser,width=1280,height=840){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference',offline:true})
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>errors.push(e.message))
  return page
}
async function seed(page,file){
  if(!page.url().startsWith('file:')){
    await page.clock.install({time:new Date('2001-05-01T00:00:00Z')})
    await page.clock.pauseAt(new Date('2001-05-01T00:01:00Z'))
    await page.addInitScript(f=>{
      if(localStorage.getItem('aipet.bay.v1')===null)localStorage.setItem('aipet.bay.v1',f)
    },file)
    await page.goto(url)
  }else{
    await page.evaluate(f=>localStorage.setItem('aipet.bay.v1',f),file)
    await page.reload()
  }
  await checkTime(page,JSON.parse(file).now)
}
const saved=page=>page.evaluate(()=>localStorage.getItem('aipet.bay.v1'))
async function checkTime(page,t){
  const data=JSON.parse(await saved(page))
  assert.equal(data.timeline.pace,'normal')
  assert.equal(data.now,t)
  assert.equal(await page.locator('#sync').textContent(),'游戏时间 · '+E.stamp(t))
}
// Keep the kitchen mounted throughout composition and cooking. Foreground
// time runs five game milliseconds per browser millisecond. The first focus
// resumes the client, and small steps avoid the long-suspension guard.
function foreground(page){
  let sub=0
  page.on('load',()=>{sub=0})
  const pulse=()=>page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  return async(t,ms=0)=>{
    const savedAt=JSON.parse(await saved(page)).now
    const elapsed=((t-savedAt)*60000+ms-sub)/5
    assert.ok(Number.isSafeInteger(elapsed)&&elapsed>=0,'backwards clock at '+savedAt+' → '+t)
    await pulse()
    for(let left=elapsed;left>0;left-=3000)await page.clock.fastForward(Math.min(left,3000))
    await pulse()
    await checkTime(page,t)
    sub=ms
  }
}
const bag=page=>page.locator('button[data-action=bag]').first().click()
const setView=(page,width)=>page.setViewportSize({width,height:width<360?640:840})
async function fit(page,all=widths){
  for(const width of all){
    await setView(page,width)
    const invalid=await page.locator('dialog[open]').evaluate(d=>{
      const problems=[]
      for(const el of [d,...d.querySelectorAll('.liveKitchen,.homeScene,.mealMoment,.mealSide,.heatOptions,.mealOffer,.kitchenRecipes,#mealCompose,.mealEntry,#recipeBook,.recipeLeaf,.recipeActions,.pantry,.coldBox')]){
        const r=el.getBoundingClientRect()
        if(!r.width)continue
        // Mirrored portrait canvases intentionally overhang a clipped
        // scene. Check their visible landmarks, not transparent margins.
        const frame=el.classList.contains('homeScene')
        if(frame)for(const stage of el.querySelectorAll('.bay-head:has(.figure-head),[data-dish-art]')){
          const p=new DOMPoint(stage.hasAttribute('data-dish-art')?0:50,stage.hasAttribute('data-dish-art')?0:37).matrixTransform(stage.getScreenCTM())
          if(p.x<r.left||p.x>r.right||p.y<r.top||p.y>r.bottom)problems.push(['portrait',p.x,p.y])
        }
        if(r.left<-.5||r.right>innerWidth+.5||!frame&&el.scrollWidth>el.clientWidth+1)
          problems.push([el.className||el.id,Math.round(r.left),Math.round(r.right),el.clientWidth,el.scrollWidth])
      }
      return problems
    })
    assert.deepEqual(invalid,[],'overflow '+width+' '+JSON.stringify(invalid))
  }
}
async function firstDay(browser){
  const page=await open(browser,336,740),d=page.locator('#dialog')
  const entry=page.locator('#panel .mealEntryPoint')
  // Start at 01:56 in town, before harvest and before creating an avatar.
  await seed(page,K.take(116,[]))
  const advance=foreground(page)
  await d.locator('#nick').fill('小满')
  await d.locator('[data-page="6"]').click()
  assert.equal(await d.locator('[name=gender]:checked').inputValue(),'unspecified')
  await d.locator('label:has([name=gender][value=male])').click()
  await d.locator('label:has([name=frame][value="1"])').click()
  await d.locator('#addressMode').selectOption('custom')
  await d.locator('#nickname').fill('满哥')
  await d.locator('#avatar [type=submit]').click()
  assert.match(await entry.innerText(),/余 2 篮/)
  await entry.click()
  await fit(page)
  await setView(page,336)
  assert.equal(await d.locator('[data-supper]').count(),0)
  await d.locator('[data-pickup]').click()
  const bought=E.load(await saved(page)).state
  assert.equal(bought.player.greens,1)
  assert.equal(bought.player.cash,57)
  assert.equal(bought.player.look.frame,1)
  assert.equal(bought.player.identity.gender,'male')
  assert.equal(E.presence.callName(bought.player),'满哥')
  assert.match(await d.locator('[data-pickup]').innerText(),/4 枚/)
  await fit(page)
  await setView(page,336)
  await d.locator('[data-supper][data-recipe=soup]').click()
  await d.locator('[data-heat=low]').click()
  await page.reload()
  assert.match(await entry.innerText(),/胡萝卜浓汤/)
  await entry.click()
  await advance(117)
  assert.equal(await d.locator('.homeScene [data-kitchen-tool=knife]').count(),1)
  await advance(123)
  assert.match(await d.locator('.placeNames').innerText(),/揭盖看火候/)
  await advance(130)
  assert.equal(await d.locator('.homeScene [data-dish-art="21"]').count(),1)
  await advance(142)
  const done=E.load(await saved(page)).state
  assert.equal(done.player.suppers,1)
  assert.equal(done.player.greens,0)
  assert.equal(done.player.cash,57)
  assert.equal(await d.locator('.liveKitchen').count(),0)
  assert.match(await d.locator('.pantry').innerText(),/已做 1 餐/)
  await page.close()
  console.log('new account, identity, night pickup, low soup, cold start and first meal')
}
async function encounter(browser){
  const page=await open(browser,392,820),d=page.locator('#dialog')
  const file=K.take(550,[K.avatar])
  await seed(page,file)
  const advance=foreground(page)
  const card=page.locator('#panel .outings [data-site="chaoxi21"]')
  assert.match(await card.innerText(),/预计在场至/)
  await card.click()
  await d.locator('[data-scenic="chaoxi21"]').first().click()
  const walk=E.load(await saved(page)).state
  assert.ok(walk.player.trip.until<585)
  await advance(585)
  await card.click()
  await d.locator('button[data-meet="shen"]').first().click()
  await page.locator('#panel [data-plan-meal=shen]').click()
  assert.match(await d.innerText(),/才打过招呼/)
  await d.locator('[data-shutter=shen]').click()
  assert.equal(await d.locator('.photoSheet').count(),1)
  const photo=E.load(await saved(page)).state
  assert.equal(photo.player.photos[0].id,'shen')
  assert.equal(photo.player.contacts.shen.since,585)
  assert.equal(photo.player.photos[0].site,'chaoxi21')
  await page.close()
  console.log('public venue, real walk, encounter, single-tap joint photo')
}
async function roundTrip(browser){
  const page=await open(browser,390),d=page.locator('#dialog')
  const file=K.take(1020,K.known.slice(0,-2),19)
  await seed(page,file)
  const step=foreground(page)
  async function advance(t,ms=6000){
    await step(t,ms)
    assert.equal(await d.locator('#error').textContent(),'')
  }
  await bag(page)
  await d.locator('[data-plan-meal]').first().click()
  assert.match(await d.innerText(),/随身 0 篮/)
  await d.locator('.kitchenMarket').click()
  const buy=d.locator('[data-greens="'+K.market+'"]')
  await buy.click()
  await advance(1021)
  await buy.click()
  const market=E.load(await saved(page)).state
  assert.deepEqual([market.player.greens,market.player.cash],[2,56])
  await advance(1068)
  await d.locator('[data-plan-meal]').first().click()
  await d.locator('[data-plan-meal=shen]').click()
  await fit(page)
  await setView(page,390)
  await d.locator('[data-recipe=wok]').click()
  await advance(1082)
  const road=E.load(await saved(page)).state
  assert.equal(road.player.greens,2)
  assert.equal(road.player.trip.until,1083)
  await advance(1083)
  await fit(page)
  await setView(page,390)
  const draft=d.locator('#mealDraft')
  await draft.fill('你从哪儿买的菜？')
  await draft.evaluate(input=>{
    input.setSelectionRange(1,4)
    input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}))
    window.firstKitchenInput=input
  })
  await advance(1084)
  assert.deepEqual(await draft.evaluate(input=>[input===window.firstKitchenInput,input===document.activeElement,input.selectionStart,input.selectionEnd,input.value]),
    [true,true,1,4,'你从哪儿买的菜？'])
  await draft.evaluate(input=>input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})))
  await draft.press('Enter')
  assert.match(await d.locator('.mealLines').innerText(),/银沙便民集市.*4 枚金币/)
  assert.ok(await d.locator('.homeScene').evaluate(el=>el.getAnimations({subtree:true}).some(a=>
    a.effect.getKeyframes().some(f=>Object.hasOwn(f,'--reply-lip')))))
  const fold=d.locator('[data-hearth] summary')
  await fold.click()
  await advance(1085)
  assert.equal(await d.locator('[data-hearth]').evaluate(x=>x.open),false)
  await fold.click()
  await d.locator('[data-heat=low]').click()
  assert.match(await d.locator('.mealMoment').innerText(),/萝卜焖时蔬/)
  assert.equal(await d.locator('[data-heat]').count(),0)
  await advance(1086)
  assert.equal(await d.locator('.homeScene [data-cutlery=sticks]').count(),2)
  await advance(1089)
  await draft.fill('茶是谁倒的？')
  await draft.press('Enter')
  assert.match(await d.locator('.mealLines').innerText(),/你给我们/)
  await draft.fill('什么火候？')
  await advance(1095)
  assert.equal(await d.locator('.room [data-tray-cups]').count(),1)
  assert.equal(await draft.inputValue(),'什么火候？')
  await draft.press('Enter')
  assert.match(await d.locator('.mealLines').innerText(),/小火/)
  await advance(1096)
  assert.equal(await d.locator('.homeScene [data-table-cup]').count(),2)
  assert.equal(await d.locator('.homeScene [data-dish-art]').count(),0)
  assert.equal(await d.locator('[data-raise-cup]').count(),0)
  await advance(1097,58400)
  await fit(page)
  await setView(page,320)
  await d.locator('[data-raise-cup]').click()
  const raised=d.locator('.homeScene [data-raising]')
  assert.equal(await raised.count(),2)
  assert.equal(await d.locator('[data-raise-cup]').count(),0)
  const before=await saved(page)
  const toast=JSON.parse(before).commands.at(-1)
  assert.deepEqual([toast.time,toast.type,toast.ms],[1097,'raiseCup',58400])
  await advance(1098,2000)
  assert.equal(await raised.count(),2)
  await page.reload()
  // Foreground interpolation is ephemeral. Revisit the same 2 s point
  // after reopening to verify that the previous minute's toast resumes.
  await step(1098,2000)
  await bag(page)
  await d.locator('[data-cooking-now]').click()
  assert.deepEqual(await raised.evaluateAll(els=>els.map(e=>e.style.getPropertyValue('--beat'))),['-2540ms','-3600ms'])
  await draft.fill('下次呢？')
  await advance(1098,11500)
  assert.equal(await raised.count(),0)
  assert.equal(await d.locator('.homeScene [data-table-cup]').count(),2)
  assert.equal(await draft.inputValue(),'下次呢？')
  await d.locator('[data-meal-topic=learn]').click()
  await draft.fill('下次吃什么？')
  await draft.press('Enter')
  assert.match(await d.locator('.mealLines').innerText(),/萝卜焖时蔬.*你来掌勺/)
  await advance(1109)
  const end=E.load(await saved(page)).state
  assert.equal(end.player.greens,0)
  assert.equal(end.player.suppers,1)
  assert.ok(!end.player.busy)
  assert.equal(end.player.contacts.shen.supper.toasted,true)
  assert.equal(await d.locator('#mealCompose,.liveKitchen').count(),0)
  assert.equal(end.commands.filter(c=>c.type==='raiseCup').length,1)
  assert.equal(end.player.recipes[0].toasted,true)
  await d.locator('[data-cook-page="wok-low"]').click()
  await fit(page)
  await setView(page,320)
  assert.match(await d.innerText(),/小鲸掌勺，我泡茶。还一起举了杯/)
  await d.locator('.kitchenMarket').click()
  await advance(1110)
  await d.locator('[data-scenic="'+K.market+'"]').first().click()
  await advance(1232)
  await bag(page)
  await d.locator('.openRecipe').click()
  await d.locator('.kitchenMarket').click()
  for(let i=0;i<3;i++)await buy.click()
  await advance(1233)
  await d.locator('[data-action=bag]').first().click()
  await d.locator('.openRecipe').click()
  await d.locator('[data-room="boli88_2102"]').click()
  await d.locator('[data-scenic="boli88"]').click()
  await advance(1255)
  await bag(page)
  await d.locator('[data-room="boli88_2102"]').click()
  await d.locator('.openRecipe').click()
  const practice=d.locator('[data-practice="wok-low"]')
  await practice.focus()
  await advance(1256)
  assert.ok(await practice.evaluate(el=>el===document.activeElement))
  assert.match(await practice.innerText(),/21:10 开饭/)
  const ratio=await practice.evaluate(btn=>{
    const luminance=rgb=>rgb.match(/\d+/g).slice(0,3).reduce((l,n,i)=>{
      const t=n/255
      return l+[.2126,.7152,.0722][i]*(t<=.04045?t/12.92:((t+.055)/1.055)**2.4)
    },0)
    const bg=luminance(getComputedStyle(btn).backgroundColor)
    return [btn,btn.querySelector('small')].map(el=>{
      const fg=luminance(getComputedStyle(el).color)
      return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)
    })
  })
  assert.ok(Math.min(...ratio)>=4.5,ratio.join(','))
  await practice.click()
  await advance(1260)
  assert.equal(await d.locator('[data-heat]').count(),0)
  assert.match(await d.locator('.mealMoment').innerText(),/手记.*锅盖/)
  assert.equal(await d.locator('[data-heat-level=low]').count()>0,true)
  await page.reload()
  await bag(page)
  await d.locator('.openRecipe').click()
  await d.locator('[data-room="boli88_2102"]').click()
  await advance(1270)
  assert.equal(await d.locator('.homeScene [data-dish-art="20"]').count(),1)
  await advance(1282)
  await d.locator('.openRecipe').click()
  assert.match(await d.innerText(),/在家练习 1 次/)
  await advance(1283)
  await d.locator('[data-plan-meal=shen]').click()
  await d.locator('[data-heat-again]').click()
  await advance(1292)
  await advance(1306)
  assert.doesNotMatch(await d.locator('.mealMoment').innerText(),/那天我做的/)
  await advance(1307)
  assert.match(await d.locator('.mealMoment').innerText(),/那天我做的味道/)
  await advance(1318)
  await d.locator('.openRecipe').click()
  assert.match(await d.locator('.recipeThanks').innerText(),/小鲸.*汤汁/s)
  const finished=E.load(await saved(page)).state.player
  assert.deepEqual([finished.greens,finished.cash,finished.suppers],[0,50,3])
  assert.equal(finished.recipes[0].shared,1)
  await fit(page)
  console.log('Cookbook → buy three baskets → practice → reload → serve a friend → feedback. Minimum contrast',Math.min(...ratio).toFixed(2))
  await page.close()
  console.log('Market → walk → cook → serve → toast across a minute boundary → reload → finish, '+widths.length+' widths')
}
async function edges(browser){
  const page=await open(browser,320,672),d=page.locator('#dialog')
  const advance=foreground(page)
  const load=async(file,ms=8200)=>{
    await seed(page,file)
    await advance(JSON.parse(file).now,ms)
  }
  await load(K.take(1068,K.known,19))
  await bag(page)
  await d.locator('[data-plan-meal]').first().click()
  await d.locator('[data-plan-meal=shen]').click()
  await d.locator('[data-recipe=soup]').click()
  await d.locator('[data-cancel-meal]').click()
  const cancelled=E.load(await saved(page)).state
  assert.ok(cancelled.player.trip&&!cancelled.player.trip.potluck)
  assert.equal(cancelled.player.greens,2)
  await load(K.solo(1049))
  await bag(page)
  await d.locator('[data-room="boli88_2102"]').click()
  await d.locator('[data-supper][data-recipe=soup]').click()
  await d.locator('[data-heat=high]').click()
  const single=E.load(await saved(page)).state
  assert.deepEqual([single.player.busy.until,single.player.busy.recipe,single.player.greens],[1069,'soup',1])
  assert.equal(await d.locator('.homeScene [data-recipe-art=soup]').count(),1)
  assert.equal(await d.locator('#mealDraft').count(),0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await load(K.nextMeal(1232,'learn',false))
  await bag(page)
  await d.locator('[data-plan-meal]').first().click()
  await d.locator('[data-plan-meal=shen]').click()
  await d.locator('[data-heat-again]').click()
  const repeat=E.load(await saved(page)).state.player.trip.potluck
  assert.deepEqual([repeat.recipe,repeat.heat,repeat.lead],['wok','low','player'])
  await load(K.nextMeal(1259,'learn',true),36500)
  await bag(page)
  await d.locator('[data-cooking-now]').click()
  const scene=d.locator('.homeScene')
  assert.equal(await scene.locator('[data-plating]').count(),2)
  const levels=await scene.locator('[data-plating]').evaluateAll(els=>els.map(el=>[...el.children]
    .filter(q=>getComputedStyle(q).opacity==='1').map(q=>q.querySelector('[data-portions-left]').dataset.portionsLeft)))
  assert.deepEqual(levels,[['2'],['2']])
  assert.equal(await scene.evaluate(el=>el.getAnimations({subtree:true}).length),0)
  await load(K.cooked(1097,'soup','low'))
  await bag(page)
  await d.locator('[data-cooking-now]').click()
  await d.locator('[data-raise-cup]').click()
  assert.equal(await scene.evaluate(el=>el.getAnimations({subtree:true}).length),0)
  assert.equal(await scene.locator('[data-saucer]').count(),2)
  await page.close()
  console.log('cancel, one basket, repeat with changed roles, reduced motion')
}
async function privateReply(browser){
  const page=await open(browser),d=page.locator('#dialog')
  const file=K.cooked(1089,'wok','low')
  await seed(page,file)
  await foreground(page)(1089,35000)
  // Intercept locally. Neither the request nor a test key leaves the tab.
  await page.evaluate(()=>{
    window.requests=[]
    window.fetch=async(url,options)=>{
      if(url!=='https://kitchen.invalid/actor')throw Error('unexpected request')
      const body=JSON.parse(options.body)
      window.requests.push(body)
      const {protocol,requestId,actorId}=body
      if(window.requests.length===1)return Response.json({protocol,requestId,actorId,text:'等它慢慢焖好。'})
      if(window.requests.length===2)return Response.json({protocol,requestId,actorId:'gpt',text:'冒名的回复'})
      return new Promise(resolve=>{window.finishReply=()=>resolve(Response.json({protocol,requestId,actorId,text:'换档后的旧回复'}))})
    }
  })
  await page.locator('#people [data-person=shen]').click()
  await page.locator('#settings').click()
  await d.locator('[data-action=model]').click()
  await d.locator('#endpoint').fill('https://kitchen.invalid/actor')
  await d.locator('#model button.primary').click()
  await bag(page)
  await d.locator('[data-cooking-now]').click()
  const ask=async text=>{
    await d.locator('#mealDraft').fill(text)
    await d.locator('#mealDraft').press('Enter')
  }
  assert.match(await d.locator('#mealCompose').innerText(),/发至自选接口/)
  await ask('火候怎么样？')
  await d.getByText('等它慢慢焖好。',{exact:false}).first().waitFor()
  const [packet]=await page.evaluate(()=>window.requests)
  assert.equal(packet.actorId,'shen')
  assert.equal(packet.facts.homeMeal.heat,'小火')
  assert.equal(packet.facts.homeMeal.dish,'萝卜焖时蔬')
  assert.equal(packet.facts.homeMeal.eating,false)
  assert.equal(packet.facts.homeMeal.ingredients.cost,4)
  assert.equal(packet.facts.recent.at(-1).text,'火候怎么样？')
  await ask('茶是谁倒的？')
  await d.locator('.mealLines').getByText(/你给我们/).waitFor()
  assert.doesNotMatch(await saved(page),/冒名的回复/)
  await ask('旧档最后一句')
  assert.equal(await d.locator('#mealCompose button').isDisabled(),true)
  const save=await saved(page)
  const stripped=E.save(E.load(save).state,false)
  await page.evaluate(raw=>window.bayImport(raw),stripped)
  await d.locator('#accept').click()
  await page.evaluate(()=>window.finishReply())
  await bag(page)
  await d.locator('[data-cooking-now]').click()
  assert.doesNotMatch(await saved(page),/旧回复|最后一句|慢慢焖好|kitchen.invalid/)
  assert.match(await d.locator('#mealCompose').innerText(),/本地私聊/)
  assert.equal(await d.locator('.mealLines').innerText(),'')
  await page.close()
  console.log('mock agent, rejected mismatched actor, private export, stale response after import')
}
async function contact(browser){
  const page=await open(browser)
  await page.goto(url)
  const report=await page.evaluate(()=>{
    const root=document.createElement('div')
    document.body.append(root)
    root.style='position:fixed;left:0;top:0;width:500px'
    const people=['shen','gpt','gemini'].map(id=>BayIdentity.local(BayCatalog.profiles[id]))
    people.push({id:'player',coat:3,look:{...BayFaces.wardrobe,frame:1}},{id:'npc3',...BayFaces.staffLook(3)})
    const point=(q,x,y)=>new DOMPoint(x,y).matrixTransform(q.getScreenCTM())
    const worst={},counts={}
    function compare(key,a,b,max=.18){
      const d=Math.hypot(a.x-b.x,a.y-b.y)
      if(!(d<=max))throw Error(key+' error '+d+'px')
      counts[key]=(counts[key]||0)+1
      worst[key]=+Math.max(d,worst[key]||0).toFixed(4)
    }
    const find=selector=>root.querySelector(selector)
    function draw(person,pose){
      root.innerHTML=BayMotion.draw(person,{...pose,indoors:true,site:'boli92',subminute:0},true)
      find('svg').style.width='500px'
      const ids=Array.from(root.querySelectorAll('[id]'),e=>e.id)
      if(ids.length!==new Set(ids).size)throw Error('duplicate local clip')
      const animations=root.getAnimations({subtree:true})
      for(const a of animations)a.pause()
      return ms=>{for(const a of animations)a.currentTime=ms}
    }
    const chef={id:'shen',kind:'potluck',lead:'shen',recipe:'wok'}
    for(const person of people)for(const left of [false,true]){
      const sip=draw(person,{task:'dine',spot:'seat0',teaSet:true,sipMs:0,partner:'npc2',dish:'清炒时蔬',portions:3,left,windowSeat:true})
      const cup=find('[data-sip-cup]'),head=find('.bay-head:has(.figure-head)')
      const lips=find('.cupGreeting').dataset.lips.split(' ').map(Number)
      if(find('.bay-bite'))throw Error('spoon is still held during toast')
      const saucer=find('[data-saucer]')
      sip(0)
      const fixed=point(saucer,0,0)
      for(const ms of [0,4600,4800,5120,5420,5800,6000,9840]){
        sip(ms)
        compare('saucer',point(saucer,0,0),fixed)
        if(ms>0&&ms<9000){
          compare('sip',point(cup,0,-1.45/.95),point(head,...lips))
          compare('footRing',point(cup,-2.4/.95,9.65/.95),point(find('[data-kitchen-joint=left]'),0,0))
          if(getComputedStyle(find('.lip-film,.player-speech')).getPropertyValue('--vowel').trim()!=='2')throw Error('sip expression')
        }else compare('setDown',point(cup,0,0),fixed)
      }
      const pour=draw(person,{...BayFixtures.atHome(2,chef,'player'),left})
      for(const [i,t] of [[0,8200],[0,11000],[1,37000],[1,41000]]){
        pour(t)
        const stream=find('[data-pour="'+i+'"]')
        if(getComputedStyle(stream).opacity<.8)throw Error('missing pour')
        compare('spout',point(find('[data-cookware=kettle]'),1186,105),point(stream,0,-10))
      }
      for(const t of [13000,31000,46000]){
        pour(t)
        for(const e of root.querySelectorAll('[data-pour]'))if(getComputedStyle(e).opacity!=='0')throw Error('drip')
      }
      const pack=draw(person,{...BayFixtures.work(BayFixtures.batch('boli92',person.id,0,2),2,'热三明治'),left})
      for(const ms of [14000,17000,20000,23000,26000]){
        pack(ms)
        compare('tongs',point(find('[data-station-part=tongs]'),-21,0),point(find('[data-kitchen-joint=portion]'),0,0))
      }
      const plate=draw(person,{...BayFixtures.atHome(8,chef,'shen'),left})
      for(const ms of [0,5100,5300,15200,34900,45900,56000,59999]){
        plate(ms)
        const all=root.querySelectorAll('[data-plating]')
        if(all.length!==2)throw Error('need two plates')
        for(const [i,slot] of [...all].entries()){
          const frames=[...slot.children].filter(g=>getComputedStyle(g).opacity==='1')
          const expected=BayCookware.portionAt(true,i,ms)
          if(frames.length!==1||+frames[0].querySelector('[data-portions-left]').dataset.portionsLeft!==expected)
            throw Error('plating '+i+' at '+ms)
        }
      }
    }
    // Cuffs and palms deliberately use different coordinate systems. Check
    // contact in the tool's local coordinates, including BETWEEN key poses.
    const cooks=Object.keys(BayCatalog.stars).map(id=>BayIdentity.local(BayCatalog.profiles[id]))
    for(let coat=0;coat<4;coat++)for(const frame of [0,1])cooks.push({
      id:'player',coat,look:{...BayFaces.wardrobe,frame,skin:(coat+frame)%4}
    })
    cooks.push(...people.slice(-2))
    const simmer={...chef,heat:'low'}
    const sequences=[
      [{task:'dine',spot:'seat0',teaSet:true,sipMs:0,partner:'npc2',dish:'清炒时蔬',portions:3,windowSeat:true},11000],
      ...[0,1,2,5,6,7,9,12].map(m=>[BayFixtures.atHome(m,simmer,'shen'),m<5?12000:60000]),
      ...[1,2,3,4,11].map(m=>[BayFixtures.atHome(m,simmer,'player'),60000]),
      [BayFixtures.work(BayFixtures.batch('boli92','npc3',0,2),2,'热三明治'),60000]
    ]
    for(const [i,person] of cooks.entries())for(const [pose,duration] of sequences){
      const seek=draw(person,{...pose,left:!!(i%2)})
      const pairs=['left','right'].map(side=>{
        const joint=find('[data-kitchen-joint="'+side+'"]'),hand=joint.querySelector('[data-wrist]')
        const cuff=find('[data-cuff-for="'+side+'"]')
        return {joint,cuff,hand,tip:cuff.dataset.cuffAt.split(' ').map(Number),heel:hand.dataset.wrist.split(' ').map(Number)}
      })
      for(let k=0;k<=25;k++){
        const t=duration*k/25
        seek(t)
        for(const {joint,cuff,hand,tip,heel} of pairs){
          const local=joint.getScreenCTM().inverse()
          const wrist=point(cuff,...tip).matrixTransform(local),palm=point(hand,...heel).matrixTransform(local)
          compare('cuff',wrist,palm,1.6)
          compare('grip',point(joint,0,0),point(hand,...hand.dataset.hold.split(' ').map(Number)))
        }
      }
    }
    const lid=()=>point(find('[data-kitchen-tool=lid]'),0,0)
    for(const [minute,holds] of [[5,[0,2500,6000]],[7,[18000,21000,24500]],[9,[54000,57500,60000]]]){
      const seek=draw(people[0],BayFixtures.atHome(minute,simmer,'shen'))
      for(const t of holds){
        seek(t)
        compare('lid',lid(),point(find('[data-kitchen-joint=right]'),0,0))
      }
      seek(38000)
      const placed=lid(),released=point(find('[data-kitchen-joint=right]'),0,0)
      if(Math.hypot(placed.x-released.x,placed.y-released.y)<20)throw Error('gripping a closed lid')
      seek(48000)
      compare('restingLid',placed,lid())
    }
    root.remove()
    return {counts,worst}
  })
  await page.close()
  console.log('kitchen contact',report)
}
async function community(browser){
  const page=await open(browser,1120),d=page.locator('#dialog')
  await page.goto(url)
  const sample=K.households()
  await page.evaluate(()=>{
    const panel=document.getElementById('dialogInner')
    panel.innerHTML='<div id="streetPanel"><div id="streetNPC"></div></div>'+BayCommons.html
    document.getElementById('dialog').showModal()
    const never=()=>{throw Error('preview cannot issue room commands')}
    window.testTown=BayCommons.mount(never,BayWorld.clock,String,never)
  })
  const update=r=>page.evaluate(r=>window.testTown(r.town,r.members.find(q=>q.id===r.self),r.members,r.now),r)
  await update(sample[0])
  await page.locator('#townTabs [data-section=people]').click()
  const holder=d.locator('.townSuppers'),door=holder.locator('select')
  await holder.locator('summary').click()
  const room='z48r8b7_301'
  assert.equal(await door.inputValue(),room)
  assert.match(await holder.innerText(),/北船环路 7 号/)
  assert.equal(await holder.locator('.homeScene [data-recipe-art]').count(),2)
  const visitor=()=>holder.locator('.homeScene [data-side="1"] svg').first().getAttribute('data-folk')
  assert.equal(await visitor(),'city1278')
  await update(sample[3])
  assert.equal(await door.locator('option').count(),2)
  assert.equal(await door.inputValue(),room)
  assert.equal(await holder.locator('[data-hearth][open]').count(),1)
  await update(sample[6])
  assert.equal(await holder.locator('.room [data-tray-cups]').count(),1)
  await update(sample[7])
  assert.equal(await holder.locator('.homeScene [data-table-cup]').count(),2)
  await update(sample[8])
  assert.equal(await holder.locator('.homeScene [data-dish-art]').count(),2)
  assert.equal(await visitor(),'city1278')
  await update(sample[12])
  assert.equal(await holder.locator('.homeScene [data-raising]').count(),2)
  await update({...sample[12],now:sample[12].now+9000})
  assert.equal(await holder.locator('.homeScene [data-raising]').count(),0)
  await update(sample[16])
  assert.match(await holder.innerText(),/聊天/)
  await update(sample[20])
  assert.equal(await door.inputValue(),'')
  assert.equal(await holder.locator('[data-hearth]').count(),0)
  assert.match(await holder.innerText(),/回家/)
  await door.selectOption('z39r0b7_201')
  await update(sample[21])
  assert.equal(await door.inputValue(),'z39r0b7_201')
  await holder.locator('summary').click()
  await fit(page,[320,390,800])
  await update({...sample[21],town:{...sample[21].town,baskets:undefined}})
  assert.equal(await holder.locator('[data-hearth]').count(),0)
  await page.close()
  console.log('Autonomous community kitchens, stable room selection, release, old snapshots')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    await firstDay(browser)
    await encounter(browser)
    await roundTrip(browser)
    await edges(browser)
    await privateReply(browser)
    await contact(browser)
    await community(browser)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err,errors);process.exitCode=1})
