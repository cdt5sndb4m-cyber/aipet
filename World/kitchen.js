// Personal kitchens. Opening a room or a recipe never consumes a basket.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const E=node?require('./session'):root.BayWorld
  const F=node?require('./fixtures'):root.BayFixtures
  const M=node?require('./meals'):root.BayMeals
  const X=node?require('./supply'):root.BaySupply
  const C=E.city,P=E.presence
  const name=(s,id)=>id==='player'?'我':s.roster[id].name
  const join='<button class="dinnerLink" data-plan-meal>带菜去朋友家　<span>看看谁有空 ›</span></button>'
  const farmName=site=>site===X.sites[0]?'云上梯田':C.sites[site].title
  function coldBox(s,compact=false){
    const p=s.player,q=X.locker(s.floor?.supply)
    if(!q||p.trip||p.busy||p.greens>=3)return ''
    const here=p.site===X.lockerSite,stock=q.stock
    if(compact&&(!stock||!here))return ''
    const price=q.price+(q.price===4?' 枚 · 最后一篮':' 枚')
    const arrived=q.first?.at==null?'上一批留柜':E.stamp(q.first.at)+' 送到'
    const src=stock?farmName(q.first.farm)+' · '+arrived:'已取空，等合作社补货'
    const eta=q.next?(q.loaded?'陆行在路上':'已下单，等陆行取货')+' · '+q.next+' 篮，预计 '+E.stamp(q.until)+' 放入柜中':''
    const ask=here&&stock?'<button class="primary" data-pickup="'+X.lockerSite+'" data-expected="时蔬篮/'+q.price+
      '"'+(p.cash<q.price?' disabled':'')+'>'+(p.cash<q.price?'零钱不足':'取一篮')+' · '+price+'</button>':
      !here&&stock?'<button data-room="'+P.home+'">回公寓 · '+q.price+' 枚一篮 ›</button>':''
    return '<section class="coldBox"><div class="dishHead"><b>公寓自提柜 · '+stock+' 篮</b><span>余 '+p.cash+' 金币</span></div>'+
      '<small>'+src+'</small>'+ask+(eta?'<small>'+eta+'</small>':'')+
      (!compact?'<button class="lotRoute" data-site="xingang70">看合作社运单 ›</button>':'')+'</section>'
  }
  function doorstep(s,id){
    const p=s.player,b=p.busy,v=p.trip?.potluck,home=p.site===X.lockerSite
    if(!p.look||!s.tailoring||!s.groceries||id&&id!==(v||b)?.id)return ''
    const locker=X.locker(s.floor?.supply)
    let action='',heading='',detail='',dish
    if(v){
      action='data-action="bag"';heading='带菜去'+name(s,v.id)+'家'
      detail=E.clock(p.trip.until)+' 到门口 · 看饭局';dish=F.course(v).dish
    }else if(b?.kind==='supper'||b?.kind==='potluck'){
      action='data-room="'+p.room+'"';dish=F.course(b).dish
      const serve=b.since+F.course(b).served
      heading=(b.id?'和'+name(s,b.id)+'一起':'回厨房')+' · '+dish
      detail=P.locate(s).label+' · '+(s.now<serve?E.clock(serve)+' 开饭':E.clock(b.until)+' 收桌')
    }else if(p.trip||p.busy||id)return ''
    else if(home&&(p.greens||locker?.stock)){
      action='data-room="'+P.home+'"';heading=p.greens?'回家下厨':s.now%1440<360?'来碗热汤？':s.now%1440<660?'在家做顿早饭':s.now%1440<960?'在家做顿午饭':'今晚吃什么？'
      detail=p.greens?'随身 '+p.greens+' 篮 · 一人用一篮':'楼下菜柜余 '+locker.stock+' 篮 · 一篮 '+locker.price+' 枚'
    }else if(p.greens>=2&&Object.keys(p.contacts).length){
      action='data-plan-meal';heading='买好菜了，约谁一起下厨？'
      detail='随身 '+p.greens+' 篮 · 看朋友的安排'
    }else if(p.greens){
      action='data-room="'+P.home+'"';heading='买好菜了，回家做饭'
      detail='随身 '+p.greens+' 篮 · 看回家路线'
    }else if(home&&locker?.next){
      action='data-room="'+P.home+'"';heading='合作社正在给菜柜补货'
      detail=locker.next+' 篮 · '+E.stamp(locker.until)+' 到'
    }else return ''
    dish=dish||(E.weather(s)==='雨'||s.now%1440<540?'时蔬汤':'清炒时蔬')
    return '<button class="mealEntryPoint" '+action+'>'+picture(dish)+'<span><b>'+heading+'</b><small>'+detail+'</small></span><i>›</i></button>'
  }
  function quote(s,n){
    if(s.player.trip||s.player.busy)return null
    const markets=C.zones.slice(1).map(z=>{
      const site=z.market,{stock}=s.groceries.rows[z.n]
      const {minutes}=P.plan(s,site)
      let total=0
      for(let i=0;i<n;i++)total+=E.groceries.price({stock:stock-i})
      const rank=stock>=n?(total<=s.player.cash?0:1):stock?2:3
      return {site,price:E.groceries.price({stock}),minutes,stock,rank,total}
    }).sort((a,b)=>a.rank-b.rank||(a.rank===1?a.total-b.total:0)||a.minutes-b.minutes||b.stock-a.stock)
    return markets[0]
  }
  function market(s,n){
    const q=quote(s,n)
    if(!q)return ''
    const where=C.sites[q.site].title
    const cost=q.rank===2?'只够买一篮':n+' 篮约 '+q.total+' 枚'+(q.rank===1?' · 差 '+(q.total-s.player.cash)+' 枚':'')
    const label=q.stock?'余 '+q.stock+' 篮 · '+cost:'暂时售罄 · 看下一批到货'
    return '<button data-site="'+q.site+'" class="kitchenMarket">'+where+'　›<small>'+label+
      (q.minutes?' · 步行 '+q.minutes+' 分钟':' · 就在这里')+'</small></button>'
  }
  function recipes(site,id='',favorite=''){
    return '<div class="kitchenRecipes">'+Object.entries(F.dishes).map(([key,dish])=>{
      const action=id?'data-potluck="'+id+'"':'data-supper="'+site+'"'
      const label=id?'带菜'+(site?'出发':'进门'):'开火'
      const choice=key===favorite
      return '<button '+action+' data-recipe="'+key+'"'+(choice?' class="preferred"':'')+'>'+
        picture(dish)+
        '<span><b>'+dish+'</b><small>'+(choice?'合口味 · ':'')+label+'</small></span></button>'
    }).join('')+'</div>'
  }
  const picture=dish=>'<svg viewBox="27 74 46 29" aria-hidden="true">'+M.plate(M.ticket(dish))+'</svg>'
  const fire=n=>n.heat==='high'?'大火':n.heat==='low'?'小火':'中火'
  const written=(s,at)=>E.real.label({timeline:s.timeline,now:at})
  function noteLink(s,room){
    const {recipes}=s.player
    if(!recipes?.length)return ''
    const latest=recipes.find(n=>n.lastMade===s.now||n.at===s.now||n.lastTable?.at===s.now)
    if(room&&room!==P.home&&(!latest||room!==C.roomFor(s,latest.lastTable?.at===s.now?latest.lastTable.id:latest.id,'home').key))return ''
    const main=latest?F.course(latest).dish+' · '+(latest.at===s.now?'已记下做法':latest.lastMade===s.now?'练习完成':'收到了点评'):'厨房手记'
    return '<button class="openRecipe" data-cook-page="'+(latest?.key||'')+'">'+main+
      '<span>'+(latest?'翻开手记':recipes.length+' 道做法')+' ›</span></button>'
  }
  function steps(n){
    const soup=n.recipe==='soup'
    const prep=soup?'胡萝卜切小块，青菜洗净撕开。':'胡萝卜切片，菜梗和嫩叶分开放。'
    if(n.heat==='low')return [prep,soup?'加水煮软，用汤勺把胡萝卜压碎。':'先把菜梗和萝卜炒香，添水盖上锅盖。',
      soup?'慢慢搅到汤汁浓稠，再放青菜。':'焖到萝卜吸饱汤汁，拌入菜叶。']
    if(n.heat==='high')return [prep,soup?'水滚后下萝卜，保持沸腾。':'热锅下萝卜和菜梗，大火翻炒。',
      soup?'青菜烫到转绿就盛出。':'最后下菜叶，趁菜梗还脆时起锅。']
    return [prep,soup?'先煮萝卜，等汤里有了甜味。':'先翻炒萝卜和菜梗，等菜梗变亮。',
      soup?'最后下青菜，保持汤色清亮。':'拌入嫩叶，刚软就盛盘。']
  }
  function nextStep(s,n){
    const q=E.potluck.practiceOption(s,n.key),p=s.player
    if(q.market)return coldBox(s,true)+market(s,1)
    if(q.walk!=null)return '<button data-room="'+P.home+'">去我的厨房 · 步行 '+q.walk+' 分钟 ›</button>'
    if(q.why)return p.busy?.note===n.key?'<button data-room="'+P.home+'">回厨房 · '+P.locate(s).label+' ›</button>':'<small>'+q.why+'</small>'
    return '<button class="primary" data-practice="'+n.key+'">照着做 · 用一篮时蔬'+
      '<small>'+E.clock(q.at)+' 开饭　'+E.clock(q.until)+' 收桌</small></button>'
  }
  function cookbook(s,key){
    const p=s.player,notes=p.recipes||[]
    const n=notes.find(v=>v.key===key)||notes.at(-1)
    if(!n)return '<p>和朋友一起做饭，开饭后说好下次由你掌勺，收桌时就会记下做法。</p>'+journey(s)
    const {dish,served}=F.course(n),a=s.roster[n.id],chef=n.lead===n.id
    const guest=a.custom&&root.BayIdentity?.local(a)
    const art=a.picture?'<img alt="" src="'+a.picture+'">':guest?root.BayFaces.draw(guest,true):root.BayFolk?.illustration(a.model||n.id,true)
    const receipt=n.ingredients?n.ingredients.markets.join('、')+' · 两篮共 '+n.ingredients.cost+' 枚金币':''
    const tabs=notes.length===1?'':'<div class="recipeTabs">'+notes.map(v=>
      '<button data-cook-page="'+v.key+'" aria-pressed="'+(n===v)+'">'+F.course(v).dish+' · '+fire(v)+'</button>').join('')+'</div>'
    const first=chef?a.name+'掌勺，我泡茶。':'我掌勺，'+a.name+'泡茶。'
    const reply=n.lastTable,progress=n.tried?'在家练习 '+n.tried+' 次 · 最近一次 '+written(s,n.lastMade):'回家用一篮菜练练手吧。'
    return '<section id="recipeBook" data-page="'+n.key+'">'+tabs+
      '<article class="recipeLeaf"><div class="recipePhoto">'+picture(dish)+
      '<span>'+fire(n)+' · '+served+' 分钟上桌</span></div>'+
      '<div class="recipeMethod"><small>手记　'+String(notes.indexOf(n)+1).padStart(2,'0')+'　/　'+written(s,n.at)+'</small>'+
      '<h3>'+dish+'</h3><ol>'+steps(n).map(text=>'<li>'+text+'</li>').join('')+'</ol></div>'+
      '<div class="recipeOrigin"><span aria-hidden="true">'+(art||'')+'</span><div><b>'+first+(n.toasted?'还一起举了杯。':'')+
      '</b><small>'+receipt+'</small></div></div></article>'+
      (reply?'<div class="recipeThanks"><b>'+name(s,reply.id)+'　'+written(s,reply.at)+'</b>「'+reply.feedback+'」</div>':'')+
      '<div class="recipeStatus"><span>'+progress+'</span><span>随身 '+(p.greens||0)+' 篮</span></div>'+
      '<div class="recipeActions">'+nextStep(s,n)+(!p.trip&&!p.busy&&n.tried?
        '<button data-plan-meal="'+n.id+'">约'+a.name+'再做一顿 ›</button>':'')+
      '<button class="quiet" data-action="bag">回到口袋</button></div></section>'
  }
  function timing(b,age){
    const {served,end}=F.course(b)
    const phases=[[0,'下厨'],[served,'开饭'],[end,'收桌']]
    return '<ol class="fireTimes">'+phases.map(([at,text],i)=>{
      const current=age>=at&&age<(phases[i+1]?.[0]??Infinity)
      return '<li'+(current?' aria-current="step"':'')+'>'+text+'<b>'+E.clock(b.since+at)+'</b></li>'
    }).join('')+'</ol>'
  }
  function heatChoices(s,b){
    const soup=b.recipe==='soup'
    const buttons=['high','low'].map(heat=>{
      const {at,why,dish}=E.potluck.heatOption(s,heat)
      const on=heat==='high'
      const text=on?(soup?'大火滚汤':'大火快炒'):(soup?'小火熬浓':'小火慢焖')
      return '<button data-heat="'+heat+'"'+(why?' disabled':'')+'>'+picture(dish)+
        '<span><b>'+text+'</b><small>'+dish+' · '+(why?'来不及':E.clock(at)+' 开饭')+'</small></span></button>'+
        (why?'<small class="noTime">'+why+'</small>':'')
    }).join('')
    const last=s.player.contacts[b.id]?.supper
    const tip=last?.topic==='learn'&&last.heat&&last.recipe===b.recipe?
      '上次用的'+(last.heat==='high'?'大火':'小火')+'，还记得吗？':
      b.lead===b.id&&b.id?'火候听你的，要怎么做？':'今天用什么火候？'
    return '<strong>'+tip+'</strong><div class="heatOptions">'+buttons+'</div>'+
      '<small>'+E.clock(b.since+F.adjustBefore)+' 前可选一次。不选就按原定时间开饭。</small>'
  }
  function tableChat(s,b,age,served){
    const who=name(s,b.id)
    if(b.topic)return '<p class="cookLine">'+who+'　'+b.answer+'</p>'+(b.topic==='learn'?'<small>收桌时会把做法写进「厨房手记」。</small>':'')
    if(age>=b.until-b.since-1)return '<strong>吃好啦，一起收拾碗筷。</strong>'
    if(age<served){
      const me=b.lead==='player',left=served-age
      const line=left===1?(me?'茶放好了，端过来吧。':'上菜啦，当心烫。'):left===2?(me?'我先把茶端过去。':'快好了，帮忙把茶端过去吧。'):
        b.heat==='low'?(b.recipe==='soup'?'胡萝卜一煮软，汤就会浓起来。':'再焖一会儿，让萝卜吸足汤汁。'):
        b.heat==='high'?(b.recipe==='soup'?'等水滚了再放菜，叶子更鲜。':'锅热了，翻几下就能出锅。'):
        me?'茶快好了。你那边怎么样？':'闻到香味了吗？等会儿一起尝尝。'
      return '<p class="cookLine">'+who+'　'+line+'</p>'
    }
    const learned=b.lead!=='player',next=F.dishes[b.recipe==='wok'?'soup':'wok']
    const feedback=E.potluck.taste(s,b)
    return (feedback?'<p class="cookLine">'+who+'　'+feedback+'</p>':'')+'<strong>聊聊下次吃什么</strong><div class="heatOptions">'+
      '<button data-meal-topic="learn">'+(learned?'这道菜，下次我来做':'下次我还做这道')+'</button>'+
      '<button data-meal-topic="change">换个口味，想尝你做的'+next+'</button></div><small>约好下次掌勺，就能把做法带回家。</small>'
  }
  function conversation(s,{online=false,draft='',waiting=false},esc){
    const b=s.player.busy
    if(b?.kind!=='potluck')return ''
    const n=name(s,b.id),eating=s.now>=b.since+F.course(b).served
    const suggestion=eating?'问问她喜欢吃什么…':'问问菜钱或火候…'
    const talk=s.actors[b.id].messages.filter(m=>m.table&&m.time>=b.since).slice(-2)
    const recent=talk.map(m=>'<p><b>'+(m.role==='user'?'我':n)+'</b>　'+esc(m.text)+'</p>').join('')
    return '<form id="mealCompose" data-peer="'+b.id+'"><div class="dishHead">'+
      '<label for="mealDraft">和'+n+'说说话</label><small>'+(online?'发至自选接口':'本地私聊')+'</small></div>'+
      '<div class="mealLines" role="log" aria-live="polite">'+recent+'</div>'+
      '<div class="mealEntry"><input id="mealDraft" name="mealDraft" autocomplete="off" maxlength="600" required '+
      'placeholder="'+suggestion+'" value="'+esc(draft)+'"><button class="primary" type="submit"'+
      (waiting?' disabled':'')+'>'+(waiting?'回复中':'发送')+'</button></div></form>'
  }
  // A short response belongs to this one exchange. Leave the action's
  // own clock running underneath it, including the blinks and both arms.
  const gestures=new WeakMap()
  function respond(scene,lines){
    if(!scene||root.matchMedia?.('(prefers-reduced-motion:reduce)').matches)return
    const actors=scene.querySelectorAll('[data-speaker] [data-motion]')
    const play=(actor,frames,duration,delay)=>{
      const animation=actor.animate(frames,{duration,delay})
      gestures.get(actor).push(animation)
    }
    for(const actor of actors){
      for(const old of gestures.get(actor)||[])old.cancel()
      gestures.set(actor,[])
      if(!actor.animate||actor.hasAttribute('data-raising'))continue
      const {motion,regard}=actor.dataset
      // Never steal an eye movement from a hot pour or an active bite.
      if(!['pour','pan','talk','idle'].includes(motion))continue
      const safe=['partner','helper','stir','lid','board'].includes(regard)
      const role=actor.closest('[data-speaker]').dataset.speaker
      let delay=0
      for(const line of lines){
        const words=Array.from(line.text.trim()).slice(0,36)
        if(!words.length)continue
        const taps=words.flatMap((c,i)=>/[，。！？、,.!?\s]/.test(c)?[0,0]:[i%3===0?2:1,i%2?1:0])
        const duration=Math.max(1150,taps.length*65),voice=role===line.role
        if(voice){
          const frames=[0,...taps,0].map(v=>({'--reply-lip':String(v),easing:'steps(1,end)'}))
          play(actor,frames,duration,delay)
        }
        if(safe){
          const eyes=(voice?[2,2,3,2]:[2,2,9,2]).map(v=>({'--reply-look':String(v),easing:'steps(1,end)'}))
          play(actor,eyes,Math.min(2150,duration),delay+(voice?0:160))
        }
        delay+=duration+220
      }
    }
  }
  function moment(s,room){
    const p=s.player,b=p.busy
    if(p.room!==room.key||!['supper','potluck'].includes(b?.kind))return ''
    const age=s.now-b.since,{dish,served}=F.course(b)
    const question=!b.heat&&age<F.adjustBefore
    const line=question?heatChoices(s,b):b.id?tableChat(s,b,age,served):
      '<strong>'+P.locate(s).label+'</strong>'+(b.note?(age<served-1?'<small>手记 · '+steps(b)[age<2?0:age<served-2?1:2]+'</small>':'<small>吃完收桌，这次练习就记在手记里。</small>'):'')
    const tea=b.id&&age>=served&&s.now<b.until-1?
      b.toastAt!=null?'<small>已和'+name(s,b.id)+'举杯</small>':
        '<button data-raise-cup="'+b.id+'">和'+name(s,b.id)+'一起举杯</button>':''
    return '<section class="mealMoment" aria-label="我的这顿饭" tabindex="-1">'+
      '<div class="dishHead"><b>'+dish+'</b><span>'+(age<served?'还有 '+(served-age)+' 分钟开饭':'还剩 '+(b.until-s.now)+' 分钟')+
      '</span></div>'+timing(b,age)+tea+line+
      (age<served?'<button data-wait-till="'+(b.since+served)+'">等到开饭 · '+E.clock(b.since+served)+'</button>':'<button data-action="finishTask">吃完收桌 · '+E.clock(b.until)+'</button>')+'</section>'
  }
  function home(s,room){
    const p=s.player
    if(room.key!==P.home||!s.groceries)return ''
    if(p.busy?.kind==='supper')return ''
    const stock=p.greens||0,here=p.site===room.site
    const prompt=p.busy||p.trip?'':(stock&&here?recipes(room.site):'')+(stock>=2?join:'')+
      coldBox(s)+(stock<2?market(s,stock?1:2):'')
    return '<div class="bayRecipe pantry"><b>我的厨房 · 时蔬 '+stock+' 篮</b>'+
      '<small>已做 '+(p.suppers||0)+' 餐 · 一人用一篮，做饭加用餐通常 '+F.homeDuration+' 分钟</small>'+prompt+'</div>'
  }
  function journey(s){
    const p=s.player,invitation=p.trip?.potluck
    if(invitation){
      const {id}=invitation,room=C.roomFor(s,id,'home')
      return '<div class="bayRecipe enRoute" data-cooking-trip><b>'+name(s,id)+'在家等你 · '+F.course(invitation).dish+'</b>'+
        '<small>'+E.clock(p.trip.until)+' 到，进门再用两篮时蔬</small><div class="actions">'+
        '<button class="primary" data-action="finishTask">直接到达</button><button data-room="'+room.key+'">看朋友家</button><button data-cancel-meal="'+id+'">取消饭局 · 仍走到楼下</button></div></div>'
    }
    if(p.busy?.kind==='supper')return '<button class="dinnerLink" data-cooking-now data-room="'+P.home+
      '">回到灶台　<span>'+P.locate(s).label+' ›</span></button>'
    if(p.busy?.kind==='potluck')return '<button class="dinnerLink" data-cooking-now data-room="'+p.room+
      '">回到'+name(s,p.busy.id)+'家　<span>'+E.clock(p.busy.until)+' 吃完 ›</span></button>'
    return p.busy||p.trip?'':join
  }
  function friends(s){
    const all=Object.keys(s.player.contacts).map(id=>({id,...E.potluck.plan(s,id)}))
    all.sort((a,b)=>Number(!!a.why)-Number(!!b.why)||(a.minutes||0)-(b.minutes||0))
    return '<div class="visitHead">带上两篮时蔬，去朋友家一起下厨<small>随身 '+(s.player.greens||0)+
      ' 篮 · 到家后 '+F.servedAt+' 分钟开饭，'+F.homeDuration+' 分钟散场</small></div>'+
      (s.player.greens>=2?'':coldBox(s,true)+market(s,2-(s.player.greens||0)))+
      '<div id="mealFriends" class="street-index">'+(all.map(q=>{
        const memory=s.player.contacts[q.id].supper
        const tail=memory?' · 一起做过 '+memory.count+' 餐':''
        return '<button data-plan-meal="'+q.id+'" class="entry-row">'+
          '<span>'+name(s,q.id)+tail+'<small>'+(q.why||(q.minutes?'步行 '+q.minutes+' 分钟':'同一栋楼')+' · '+q.want)+'</small></span>'+
          (q.why?'':'<b>选菜 ›</b>')+'</button>'
      }).join('')||'<small>先去城里认识一位朋友，和她拍一次合照、一起练习或赴一次约。</small>')+
      '</div><button data-action="bag">我的口袋</button>'
  }
  function offer(s,id){
    const person=name(s,id),q=E.potluck.plan(s,id)
    const repeat=E.potluck.repeat(s,id,q)
    const same=!repeat||!(s.player.greens>=2)?'':repeat.why?
      '<small>重做'+repeat.dish+'得换个时间。'+repeat.why+'</small>':
      '<div class="heatOptions"><button data-heat-again data-repeat data-potluck="'+id+'" data-recipe="'+repeat.recipe+'">'+
      picture(repeat.dish)+'<span><b>按上次的做法 · '+repeat.dish+'</b><small>'+E.clock(repeat.at)+' 开饭 · '+
      E.clock(repeat.until)+' 散场 · 带菜'+(q.minutes?'出发':'进门')+'</small></span></button></div>'
    let help=''
    if(q.first){
      const reason=E.encounters.reason(s,id)
      if(!reason)help='<button class="primary" data-shutter="'+id+'">就在身边，和'+person+'合照</button>'
      else{
        const at=P.locate(s,id)
        help=at.site&&at.site!==s.player.site&&s.actors[id].place!=='home'?
          '<button data-site="'+at.site+'">去'+C.sites[at.site].title+'找'+person+' ›</button>':'<small>'+reason+'</small>'
      }
    }
    const line=q.why?'<div class="visitHead">'+q.why+'</div>'+help:
      '<div class="visitHead">'+person+' · '+q.want+'<small>'+C.address(C.doors[q.room])+'</small></div>'+
      '<div class="kitchenTimes"><strong>'+(q.minutes?'步行 '+q.minutes+' 分钟':'就在这栋楼')+'</strong>'+
      '<span>'+E.clock(q.arrival)+' 到家 · '+E.clock(q.arrival+F.servedAt)+' 开饭 · '+E.clock(q.until)+' 散场</span></div>'+
      '<p>'+name(s,q.lead)+'掌勺，'+(q.lead===id?'我':person)+'泡茶。两人共用两篮菜，到家才下锅。</p>'+
      same+(s.player.greens>=2?recipes(q.minutes,id,q.heat?'':q.favorite):'<small>随身 '+(s.player.greens||0)+' 篮，还差 '+(2-(s.player.greens||0))+' 篮。</small>'+coldBox(s,true)+market(s,2-(s.player.greens||0)))
    return '<section class="mealOffer" data-meal-offer="'+id+'">'+line+
      '<button data-plan-meal>看看其他朋友</button></section>'
  }
  const api={doorstep,cookbook,noteLink,recipes,home,journey,friends,offer,join,market,quote,moment,conversation,respond}
  if(node)module.exports=api
  else root.BayKitchen=api
})(globalThis)
