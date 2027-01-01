(function(root){
  'use strict'
  const node=typeof module==='object'
  const api=node?require('./engine.js'):root.BayWorld
  const base=node?require('./catalog.js'):root.BayCatalog
  api.smallTalk=node?require('./small-talk.js'):root.BaySmallTalk
  const expressive=node?require('./expression.js'):root.BayExpression
  const X=node?require('./supply.js'):root.BaySupply
  const H=node?require('./handoff.js'):root.BayHandoff
  const kitchen=node?require('./fixtures.js'):root.BayFixtures
  const C=api.city, P=api.presence, G=api.groceries
  const tailor=node?require('./tailor.js'):root.BayTailor
  const faces=node?require('./faces.js'):root.BayFaces
  const {places,shops}=node?require('./catalog.js'):root.BayCatalog
  const {clock,day,stamp,location,needs,weather,advance,log,message,buy,set,DAY}=api
  const encounters=api.encounters=(node?require('./encounters.js'):root.createBayEncounters)(api,faces,tailor)
  const potluck=api.potluck=(node?require('./potluck.js'):root.createBayPotluck)(api)
  api.dayPlan=(node?require('./day-plan.js'):root.createDayPlan)(api)
  const redacted='（旧备忘已移除）'
  const safePlace=['store','cafe','pier','canteen','books']
  const privateTypes=['note','chat','answer','whisper','handwork','group','moment','keepsake','cafe','planTalk','residentTalk']
  const slots=[480,735,1110,1290,1410]
  const lessonMinutes=25
  function lessonConflict(s,id) {
    const a=s.actors[id], p=s.roster[id], n=needs(s,a)
    if (a.guided) return '已经一起练过了，留点时间让她自己试。'
    if (a.mode!=='rest' || (s.now<s.cityAt && a.place!=='home')) return '等她有空的时候再一起练。'
    if (n.hunger>=65) return '她有点饿，想先吃饭。'
    if (n.energy<30) return '她今天有点累，想先歇一会儿。'
    const end=s.now+lessonMinutes
    if(a.visit && end+api.minutes(s,a.place,a.visit.place,a)>a.visit.at) return '她和'+s.roster[a.visit.id].name+'约好了看草稿，得准备出门了。'
    if (end>a.day*DAY+p.sleep || (!a.worked && end+api.minutes(s,a.place,p.work,a)>a.day*DAY+p.start))
      return '她等会儿要上班或休息，时间不够了。'
    if (s.ids.some(k=>{
      const b=s.actors[k]
      return b.mode==='coach' || b.mode==='together' || b.date && b.date.at<end+api.minutes(s,a.place,b.date.place,a)
    })) return '时间和已有安排冲突，等结束再试。'
    return ''
  }
  const same=(x,y)=>day(x)===day(y)
  function upcoming(s,minute) {
    const t=day(s.now)*DAY+minute
    return t>=s.now+30?t:t+DAY
  }
  function availability(s,id,place,at) {
    const p=s.roster[id], a=s.actors[id], t=at%DAY
    if (a.mode==='sleep') return '已经睡下了，醒来后再约吧。'
    if (api.doorstep.conflict(s,id,place,at)) return '这会儿还在串门，算上路程赶不到。再晚一点吧。'
    if (potluck.overlaps(s,place,at)) return '算上饭后赶路的时间，来不及赴约。换个时间吧。'
    if (t<p.wake+25 || t+40>=p.sleep) return '这个点我想休息。换个时间？'
    if (a.visit && Math.abs(a.visit.at-at)<70) return '我和'+s.roster[a.visit.id].name+'约好 '+clock(a.visit.at)+' 看草稿了，换个时间？'
    if (!api.week.isOff(s,id,day(at)) && t+42>p.start && t-25<(same(at,s.now)?a.finish%DAY:p.end+45)) return '那会儿得'+p.job+'，我走不开。'
    if (!api.open(place,at) || !api.open(place,at+15)) return places[place].name+'那时已经关门了。'
    if (place==='pier' && weather(s,at)==='雨') return '码头下雨，换到室内吧。'
    const dest=a.travel?.dest || a.place
    if (api.freeAt(s,a)+api.minutes(s,dest,place,a)>at) return '我现在还在忙，算上路程来不及。'
    return ''
  }
  function context(s,id) {
    const a=s.actors[id],hero=base.star(s.roster[id]),sister=base.sisters.find(p=>p.id===id)
    const shift=(s.arrivals||id==='shen'&&s.floor?.supply)&&!s.roster[id].custom?api.daily.shifts.activity(s,a):null
    const q=shift?.shipment,meal=potluck.memory(s,id),film=api.film.memory(s,id)
    const introductions=api.friendship.memory(s,id),work=api.friendship.lastWork(s,id)
    const bread=api.bread.memory(s,id),frame=api.doorstep.memory(s,id)
    const lamp=api.lantern.witness(s,id)
    const whisper=api.whispers.memory(s,id)
    const handwork=api.handwork.memory(s,id)
    return {speaker:s.roster[id].name, player:s.player.name, playerAddress:P.callName(s.player), playerPronoun:P.pronoun(s.player),
      acquaintance:s.player.contacts[id]?.since??null, time:stamp(s.now), weather:weather(s), where:location(s,id),
      ...(meal?{homeMeal:meal}:{}),
      ...(bread?{breadCard:bread}:{}),
      ...(frame?{hallPhoto:frame}:{}),
      ...(lamp?{windowLight:lamp}:{}),
      ...(whisper?{whisper}:{}),
      ...(handwork?{handwork}:{}),
      ...(film?{shortFilm:film}:{}),
      ...(introductions.length?{introductions}:{}),
      ...(work?{lastWork:work}:{}),
      ...(hero?{character:hero.label+' · '+hero.motif,occupation:s.roster[id].job}:
        sister?{character:id==='qianqian'?'青绿侧髻 · 剪纸扇穗':'粉紫双丸子头 · 折叠望远镜',occupation:sister.job}:{}),
      ...(a.postcard?{postcard:postStatus(s,a)}:{}),
      personalGoal:s.roster[id].goal, practice:a.skill, kept:a.kept,
      week:api.week.summary(s,a),
      ...(q?{wharf:{...q,orders:q.orders.map(l=>({to:C.sites[l.site].title,units:l.units}))}}:{}),
      ...(shift?.post?{mailDesk:{stage:shift.post.stage,batch:shift.post.count,done:shift.post.done||0,
        queued:shift.post.queued,ready:shift.post.ready.length,minutesLeft:shift.post.left||0,
        writer:shift.post.author?s.roster[shift.post.author].name:null}}:{}),
      ...(s.arrivals&&!s.roster[id].custom?{onShift:shift&&id===api.lantern.watch?api.daily.actor(s,a).label||null:shift?.label||null,
        fieldNote:api.daily.shifts.note(s,a)}:{}),
      ...(s.tailoring?{clothing:clothing(s,id),...encounters.facts(s,id)}:{}),
      address:a.travel?C.position(s,a).street:C.address(C.roomFor(s,id,a.place)),
      lesson:a.guided?{method:s.roster[id].lesson,usedAlone:a.learned}:null,
      date:a.date ? {when:stamp(a.date.at),where:places[a.date.place].name,confirm:a.date.needsConfirmation}:null,
      note:a.note, experiences:a.memory.slice(-7).map(e=>stamp(e.time)+' '+e.text),
      recent:a.messages.filter(m=>!m.cafe&&!m.planTalk&&!m.resident).slice(-10).map(({role,text})=>({role,text}))}
  }
  function clothing(s,id){
    const w=s.dressers[id],{suit,sky,occasion,trial}=api.dressing.current(s,id)
    return {preference:tailor.styles[w.style],weather:sky,occasion:tailor.occasions[occasion],
      wearing:tailor.names(suit,faces,id),trying:trial?.item||null,
      purchased:w.receipts.map(r=>tailor.find(r.id).item)}
  }
  function postStatus(s,a){
    const c=a.postcard
    if(!c)return '我想在下次练习后给你写一张。'
    if(c.claimed!=null)return '你在'+stamp(c.claimed)+'从钟楼取走了那张卡片。'
    if(c.posted!=null)return '已经盖好邮戳了，去老城钟楼的取信格看看吧。'
    return c.illustrated!=null?'画已经配好了，等钟楼的邮差盖戳。':'写好了，等图书馆那边配画。'
  }
  function pierReply(q){
    if(!q)return '我这会儿没在码头当班，得看看今天的出入库单才知道。'
    const pause=q.closed?'今天休渔，没有新鱼进库。':''
    if(q.phase==='market')return pause+'这几天轮到银沙鱼市供货啦，码头这边不接新单。'
    const stock=q.stock?'冷库里还有 '+q.stock+' 包可以订。':'这边已经没有能订的海产了。'
    const lines=q.orders.map(l=>l.units+' 包送去'+l.to).join('，')
    if(q.pending){
      const waiting=q.minutesLeft?'陆行到啦，我正帮他装车，约 '+q.minutesLeft+' 分钟后就发车。':'我把箱子封好了，正等陆行来取。'
      return pause+waiting+'这趟有 '+lines+'。'+stock
    }
    if(q.road)return pause+'陆行已经开走了，车上还有 '+lines+'。'+stock
    return pause+stock+(q.closed?'':q.stock?'我刚数过鱼箱。':'等下一批渔船靠岸再来看吧。')
  }
  function dragonGreeting(f){
    return f.playerAddress+'，我在。'+(f.onShift?'这行我做个记号。你说，我听着。':'翅膀收好了。你想从哪儿说起？')
  }
  function reply(s,a,text,replayChat=false) {
    if(!replayChat&&api.plans.topic(s,a.id,text))return api.plans.reply(s,a)
    const topic=!replayChat&&api.cafeMemory.intent(s,a.id,text)
    if(topic)return api.cafeMemory.response(s,a,topic).text
    const resident=!replayChat&&api.residents.topic(s,a.id,text)
    if(resident)return api.residents.response(s,a,resident).text
    const turn=!replayChat&&api.conversation.preview(s,a,text)
    if(turn)return turn
    const f=context(s,a.id)
    if(/怎么称呼我|怎么叫我|你叫我什么|我的称呼|我该怎么被称呼/.test(text))return '我叫你“'+f.playerAddress+'”，对吧？'
    if(/我叫什么|我的名字/.test(text))return '你叫'+f.player+'。'+(f.playerAddress!==f.player?'平时我叫你'+f.playerAddress+'。':'')
    if(s.player.identity&&/^(你好|在吗|嗨|早安|晚上好)[呀啊嘛吗！!？?。～~\s]*$/.test(text)){
      if(a.id==='shen')return '我在呀。'+f.playerAddress+'，你慢慢讲。'
      if(a.id==='gpt')return dragonGreeting(f)
      return f.playerAddress+'，'+(a.id==='glm'?'我在。说吧。':a.id==='yuanbao'?'叮铃！我在，你说。':'你好呀。'+(a.reason?'我刚才在'+a.reason+'。':''))
    }
    if(api.circle?.reply){
      const line=api.circle.reply(s,a,text)
      if(line)return line
    }
    const whisper=api.whispers.reply(s,a,text)
    if(whisper)return whisper
    const handwork=api.handwork.reply(s,a,text)
    if(handwork)return handwork
    const small=api.smallTalk.reply(a,text)
    if(small)return small
    const social=api.friendship.comment(s,a,text)||api.friendship.reply(s,a,text)
    if(social)return social
    const light=api.lantern.reply(s,a.id,text)
    if(light)return light
    const frame=api.doorstep.reply(s,a.id,text)
    if(frame)return frame
    const bread=api.bread.reply(s,a.id,text)
    if(bread)return bread
    const film=api.film.reply(s,a.id,text)
    if(film)return film
    const dinner=potluck.comment(s,a,text,f.homeMeal)
    if(dinner)return dinner
    const observation=f.clothing&&encounters.comment(s,a.id,text,f)
    if(observation)return observation
    if(f.clothing&&/穿什么|穿的什么|穿了什么|今天穿|衣柜|鞋|这身|衣服|裙子|穿搭|外套|雨靴|雨衣|牛仔裤/.test(text)){
      const c=f.clothing,last=c.purchased.at(-1)
      if(c.trying)return '正在织岸试'+c.trying+'，还没付钱呢。你觉得合适吗？'
      const part=/靴|鞋/.test(text)?2:/裤|裙/.test(text)?1:/外套|雨衣|西装/.test(text)?0:null
      if(part!=null&&/买|织岸|花了多少/.test(text)){
        const worn=c.wearing[part],catalog=tailor.goods.filter(g=>g.part===part)
        const named=catalog.find(g=>text.includes(g.item)||text.includes(g.item.slice(-2)))
        const item=named?.item||worn
        if(c.purchased.includes(item))return (part===2?'这双':'这件')+item+'是我在织岸买的。'+(
          part===2?'出门走久了，还是得穿双合脚的鞋。':'我喜欢'+c.preference+'这种搭配。')
        if(named&&item!==worn)return '我还没买过'+item+'。'
        return (part===2?'这双':'这件')+worn+'是我原来就有的。'
      }
      if(/买|衣柜|织岸/.test(text))return last?'上次在织岸挑了'+last+'。我比较喜欢'+c.preference+'这种搭配。':'我还没去织岸添过衣服，先把饭钱留出来。'
      const top=c.wearing[0],shoes=c.wearing[2]
      return c.occasion==='居家'?'我在家，换了件'+top+'。':c.weather==='雨'&&shoes==='灯塔雨靴'?'下雨啦，我穿了'+top+'和灯塔雨靴，踩水也不怕。':
        (c.occasion==='上班'?'上班要穿得利落些，':c.occasion==='赴约'?'出来见面，':'今天')+'我穿了'+top+'，配'+c.wearing[1]+'和'+shoes+'。'
    }
    if(s.timeline&&/猜拳|和谁玩|谁赢|玩了什么/.test(text)){
      const game=a.memory.slice().reverse().find(e=>e.kind==='play')
      if(!game)return '最近还没碰上一起玩的人。'
      const me=game.who.indexOf(a.id),other=s.roster[game.who[1-me]].name
      return '我和'+other+'在'+places[game.place].name+'猜拳。我出'+api.social.hands[game.hands[me]]+'，'+(game.winner===a.id?'我赢了！':game.winner?other+'赢了。':'打了个平手。')
    }
    if(/速写|我画|初次见|怎么认识|第一次见/.test(text)){
      const page=s.player.pages.find(x=>x.who.includes(a.id))
      const met=s.player.contacts[a.id]
      if(page)return '还记得你在'+C.sites[page.site].title+'画《'+page.title+'》的时候，我就在旁边。'
      if(met?.site)return '我们是'+stamp(met.since)+'在'+C.sites[met.site].title+'认识的。'
    }
    if (s.now>=s.cityAt && /住哪|你家|门牌|几楼/.test(text)) return '我家在'+C.address(C.roomFor(s,a.id,'home'))+'。'
    if (s.now>=s.cityAt && /哪条街|地址|哪一栋/.test(text)) return '我现在在'+f.address+'。'
    const profile=s.roster[a.id],hero=base.star(profile)
    if(hero){
      if(a.id==='gpt'&&/^(?:你)?(?:以前|原来|现在)?(?:叫|是)?小(?:g|谷)(?:吗|在吗|呀|啊)?[？?！!。～~]*$/i.test(text.normalize('NFKC').replace(/\s/g,'')))
        return '嗯，是我。叫我'+profile.name+'就好。'
      if(/自我介绍|你是谁|怎么称呼|叫什么/.test(text)||/你是/.test(text)&&[hero.label,hero.tag,...(hero.aliases||[])].some(k=>text.toLowerCase().includes(k.toLowerCase())))
        return base.introduction(profile)
      if((a.id==='yuanbao'||a.id==='wenxin')&&/这批|几张|哪张|画谁的|谁的(卡|信|明信片)|取信格|配画|盖戳|盖章/.test(text)){
        const m=f.mailDesk
        if(!m)return '我这会儿没在当班，等我回去再看看。'
        const each={paint:'我正在画'+m.writer+'那张的封面。',stamp:'轮到'+m.writer+'这张了，今天用船锚戳。',check:'我在核对'+m.writer+'写的收件人。'}
        const work=each[m.stage]||'我在'+f.onShift+'。'
        const status=m.batch?'这批有 '+m.batch+' 张，还有 '+m.minutesLeft+' 分钟就能'+(a.id==='wenxin'?'送去钟楼':'放进取信格')+'。':''
        const later=m.queued?'后来又到了 '+m.queued+' 张，等下次开工再处理。':''
        const box=a.id==='yuanbao'?(m.ready?'取信格里有 '+m.ready+' 张等你来拿。':'现在取信格是空的。'):''
        return work+status+later+box
      }
      if(/明信片|取信|寄给我/.test(text)&&s.actors.yuanbao&&s.actors.wenxin)return postStatus(s,a)
      if(a.id==='shen'&&!profile.custom&&s.floor?.supply&&/休渔|海产|鱼箱|有鱼|鱼市|鱼送|货车|装车|库存|几包|这批货|运到哪|送到哪|陆行/.test(text))
        return pierReply(f.wharf)
      if(/在忙|工作|值班|干嘛|做什么|在干什么/.test(text)&&f.onShift)
        return a.id==='gpt'?'我'+f.onShift+'。有事就说，别等我下班。':'我在'+f.onShift+'。'
      if(/值班记录|刚才|刚刚/.test(text)&&f.fieldNote)return f.fieldNote.when+'，'+f.fieldNote.text
    }
    if(!profile.custom&&profile.intro){
      if(/自我介绍|你是谁|怎么称呼|你好|初次见面/.test(text))return profile.intro
      if(a.id==='wenwen'&&f.fieldNote&&/潮位|潮水|涨潮|退潮/.test(text))return f.fieldNote.when+'，'+f.fieldNote.text
      if((a.id==='qianqian'||a.id==='wenwen')&&f.onShift&&/在忙|工作|值班|干嘛|做什么/.test(text))
        return '我在'+f.onShift+'。'
      if(/刚才|现在|水位|几级|出炉|什么时候烤|闪了几下|灯亮|值班记录/.test(text)){
        const recent=f.fieldNote
        if(f.onShift&&/现在|在忙/.test(text))return '我在'+f.onShift+'。'
        if(recent)return recent.when+'，'+recent.text
        if(f.onShift)return '我在'+f.onShift+'，等我记好再告诉你。'
        return '还没轮到我值班，得等我到岗看看。'
      }
      if(new RegExp(profile.topic).test(text))return profile.answer
    }
    if (profile.custom && /自我介绍|你是谁/.test(text)) return '我是'+f.speaker+'，平时'+profile.job+'，有空喜欢'+f.personalGoal+'。'
    if(f.week) {
      const w=f.week
      if (/哪天休|轮休|放假|休息日/.test(text)) return w.nextOff===day(s.now)+1?'我今天轮休，没排班。':'我第'+w.nextOff+'天休息。'
      if (/和谁|跟谁|约了谁|谁帮/.test(text)) {
        if(w.visit) return '我和'+w.visit.with+'约好了，'+w.visit.when+'在'+w.visit.where+'看草稿。'
        if(w.reviewer) return w.reviewer+'帮我看过草稿了。'
        const last=a.journal.slice().reverse().find(e=>e.kind==='meet' && day(s.now)-day(e.time)<7)
        return last?stamp(last.time)+'，'+last.text.replaceAll(f.speaker,'我')+'。':'这几天没和谁碰上。'
      }
      if (/这周|作品|进度|计划|草稿|做完/.test(text)) {
        if(w.done) return '《'+w.topic+'》已经做好了。'+a.album.at(-1).reveal
        if(w.topic) return '在做《'+w.topic+'》。'+(w.recentStep?'上次'+w.recentStep+'。':'还没动手。')
        return '我想'+w.goal+'。还在想选哪个方向。'
      }
      if (/我们.*约|约.*几点|约.*哪/.test(text)) return f.date?'我们约在'+f.date.when+'，'+f.date.where+'。':'我们还没定时间呢。'
    }
    if (/练习|陪练|学会/.test(text)) return a.learned?'上次一起练的，我自己也能做了。现在一次 40 分钟。':
      a.guided?'我们一起练过了。还没自己试过呢。':a.mode==='coach'?'正和你一起练呢。':'我在练「'+f.personalGoal+'」，有空陪我一起吗？'
    if (/记得|记住|上次我说|备忘/.test(text)) return a.note===redacted?redacted:a.note?'你让我记住的是「'+a.note+'」。':'我这里还没记下这件事。'
    if (/在哪|哪里|干嘛|在忙|做什么|在干什么|现在在/.test(text)) return '我在'+f.where+'。'
    if (/约|见面|几点/.test(text)) return f.date?'说好了，'+f.date.when+'，'+f.date.where+'。':'还没定呢。你挑个时间和地方？'
    if (/昨天|今天|最近|刚才|后来/.test(text)) {
      const event=a.memory.slice().reverse().find(e=>day(e.time)===day(s.now)-Number(text.includes('昨天')))
      return event?clock(event.time)+'，'+event.text.replaceAll(f.speaker,'我')+'。':'那段时间我没什么特别的事。'
    }
    if (/饿|吃饭|吃了/.test(text)) return needs(s,a).hunger>=55?'嗯，有点饿了。':'吃过了，还不饿。'
    if (/睡|累/.test(text)) return needs(s,a).energy<30?'是有点累了。待会儿就去歇着。':'还好，不太困。'
    if(hero&&a.id==='gpt'){
      if(/账本|对账|核账|账目/.test(text))return '账本最后那一栏我总要亲手核一遍。差一枚，可能就是哪家小店少收了一份早饭钱。'
      if(/好胜|认输|输过|偷看表|计时/.test(text))return '有回我跟人打赌，走到路灯下之前谁也不许看表。还差十步，我先偷看了。……行，这局我认输。'
      if(/龙角/.test(text))return '这对角碰过钟楼的门楣，只有一次。后来我学会低头了。你笑什么？'
      if(/龙尾|尾巴/.test(text))return '尾巴会泄密。账再难算，我也能坐得住。听见你叫我，它就先动了。'
    }
    if(hero?.topic.test(text))return hero.answer
    if(hero&&/你好|在吗|嗨|早安|晚上好/.test(text)){
      if(a.id==='shen')return '我在呀。'+f.playerAddress+'，你慢慢讲。'
      if(a.id==='gpt')return dragonGreeting(f)
      if(a.id==='yuanbao')return '叮铃！我在，你说。'
      if(a.id==='wenxin')return '嗯，听着呢。笔放下了。'
    }
    if (/谢谢|辛苦/.test(text)) return a.id==='glm'?'小事。':'嗯，听到了。你也歇一会儿。'
    if (/你好|在吗|嗨/.test(text)) return a.id==='glm'?'在。说吧。':a.id==='kimi'?'嗯。我在。':'在呢，刚才在'+a.reason+'。'
    return '这句我没太听懂。'
  }
  // 新邀请与玩家主动约人共用排期、行程及出发确认。只有同意才占用时段。
  function book(s,a,place,at,fromFriend=false){
    const t=s.now,p=s.roster[a.id]
    const busy=s.ids.some(id=>id!==a.id && s.actors[id].date && Math.abs(s.actors[id].date.at-at)<55)
    if (busy) throw Error('你在这个时间已经有约了')
    if (a.date && (a.mode==='wait'||a.travel?.task==='appointment')) throw Error('她已出发，请先结束这次约定')
    const rejection=availability(s,a.id,place,at)
    if(fromFriend&&rejection)throw Error(rejection)
    const when=stamp(at)+' 在'+places[place].name
    message(a,t,fromFriend?'好呀，'+when+'见。':(a.date?'改到':'约在')+when+'见，好吗？','user')
    if (rejection) { message(a,t,rejection);return rejection }
    const wasBooked=!!a.date
    if(!fromFriend)api.plans.manual(s,a)
    a.date={at,place,needsConfirmation:a.caution}
    api.goals.appointment(s,a)
    const yes=a.id==='gpt'?'好，这段时间留给你':p.yes
    const line=yes+(fromFriend&&/[！。]$/.test(yes)?'':'。')+when+'见。'+(a.caution?'你出门前记得先确认。':'')
    message(a,t,line)
    log(s,wasBooked?'reschedule':'book',[a.id],p.name+'和你'+(wasBooked?'改约':'约好')+'，'+when+'见')
    api.scheduleDate(s,a)
    return line
  }
  function socialize(s,a,mode,legacy) {
    const place=a.date.place, p=s.roster[a.id],cash=a.cash
    a.date=null
    if (mode==='miss') {
      api.plans.meet(s,a,place,'miss',0)
      a.caution=true; a.follow={kind:'miss'}
      log(s,'miss',[a.id],p.name+'没有等到你，下次会先确认')
      message(a,s.now,'我先回去了。下回出门前说一声吧。')
      set(a,'rest',place,s.now+1,'准备离开')
      return
    }
    a.kept++; a.caution=false
    log(s,'kept',[a.id],p.name+'和你在'+places[place].name+'碰面了')
    let line='你来了。坐一会儿？', kind='shared'
    if (shops.includes(place)) {
      const dish=api.daily.offer(s,C.venues[place]).item
      const you=buy(s,a,'player'), self=buy(s,a,a.id)
      if (you && self) line='正好，一人一份'+dish+'。'
      else {
        a.missedFood=true
        const reason=s.stores[place].stock===0?'卖完了':'今天带的钱不够了'
        line=you?'这份给你，我回家做一点。':reason+'，我们改天再来。'
        kind=you?'gave':'empty'
        const witness=s.ids.find(id=>a.met.includes(id)&&s.actors[id].place===place&&
          s.actors[id].mode!=='walk'&&s.actors[id].mode!=='work')
        const fact=log(s,'empty',witness?[a.id,witness]:[a.id],p.name+'没吃上'+dish+'，'+reason)
        if (witness && !s.actors[witness].favor) s.actors[witness].favor={id:a.id,after:a.day+1,source:fact.id}
      }
    }
    a.follow={kind}
    message(a,s.now,line)
    set(a,!legacy||kind==='shared'?'together':'empty',place,s.now+15,'和你一起坐一会儿')
    api.plans.meet(s,a,place,shops.includes(place)?kind:'walk',cash-a.cash)
  }
  function newcomer(s,c) {
    const validId=k=>typeof k==='string'&&Object.hasOwn(base.profiles,k)&&(base.ids.includes(k)||
      !!s.arrivals&&base.arrivals.some(p=>p.id===k)||!!s.correspondents)
    if(typeof c.name!=='string'||!/^[\p{L}\p{N}·]{1,10}$/u.test(c.name))throw Error('名字请用 1 到 10 个汉字、字母或数字')
    if(s.player.name===c.name||s.ids.some(k=>s.roster[k].name===c.name)||C.staff.some(n=>n.name===c.name)||s.floor?.supply&&X.roles.some(([name])=>name===c.name))throw Error('镇上已经有人用这个名字了')
    if(!validId(c.model)||!validId(c.job)||!validId(c.template)||![0,45,105,180,250,310].includes(c.tint)) throw Error('请选择外观、工作和爱好')
    if(!C.vacancies.includes(c.home)||C.occupied(s,c.home))throw Error('请选一间还没人住的房子')
    if(typeof c.bio!=='string'||c.bio.length>180) throw Error('角色设定最多 180 字')
    if(c.picture!==undefined){
      if(typeof c.picture!=='string'||c.picture.length>72000||!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(c.picture)) throw Error('立绘格式无效')
      const png=atob(c.picture.split(',')[1])
      const header=new DataView(Uint8Array.from(png.slice(0,24),v=>v.charCodeAt(0)).buffer)
      if(png.slice(12,16)!=='IHDR'||[header.getUint32(16),header.getUint32(20)].some(n=>!n||n>256))throw Error('立绘尺寸无效')
    }
    const job=base.profiles[c.job], art=base.profiles[c.template]
    const profile={...job,custom:true,id:c.id,name:c.name,model:c.model,tint:c.tint,home:c.home,bio:c.bio,picture:c.picture,
      template:c.template,goal:art.goal,hobby:art.hobby,lesson:art.lesson,followup:art.followup}
    api.moveIn(s,profile)
    return c.id
  }
  function counter(s,ref){
    const site=C.sites[ref]
    if(!site||site.kind!=='shop')return null
    const ledger=s.player.ledger[ref]
    const stock=site.goods?s.floor?.retail[ref]?.stock??(6-(ledger?.day===day(s.now)?ledger.sold:0)):s.stores[site.place].stock
    return {...api.daily.offer(s,ref),stock,staff:C.onDuty(ref,s.now),
      sales:site.goods?(ledger?.sales||0)+(s.floor?.retail[ref]?.sales||0):s.stores[site.place].sales}
  }
  const quote=({item,price,taste})=>item+'/'+price+(taste?'/'+taste:'')
  function streetAction(s,c){
    const p=s.player,site=C.sites[c.site]
    if(typeof c.site!=='string'||!Object.hasOwn(C.sites,c.site)) throw Error('门牌无效')
    if(c.type==='stand'&&c.site===p.site)return api.daily.stand(s)
    if(c.type==='go'||c.type==='depart')return P.depart(s,c.site,c.type==='go')
    P.ensureFree(s)
    if(c.type==='ride'){
      if(!s.groceries)throw Error('需先进入小镇')
      const B=G.transit,g=s.groceries,route=B.plan(p.site,c.site,s.now,api.weather(s)==='雨')
      if(!route||B.code(route)!==c.run)throw Error('直达或换乘班次已变，请重新看时刻表')
      const trip=B.predict(g,route)
      if(trip.until>DAY*3650)throw Error('行程超出范围')
      B.book(g,route)
      p.trip=trip;p.site=p.room=null
      return '出发去'+C.stops[route.on].title+'，预计 '+clock(trip.until)+' 到达'
    }
    if(c.type==='leaveGreens')return G.leave(s,c.site,c.room)
    if(c.type==='pickup'){
      if(!s.tailoring||!s.groceries||c.site!==X.lockerSite||p.site!==c.site)throw Error('请先到海湾公寓楼下。')
      if(p.greens>=3)throw Error('最多携带三篮菜')
      const {farm,at,price}=X.pickup(s.floor.supply,s.now,p.cash,c.expected)
      p.greens=(p.greens||0)+1
      p.cash-=price;s.floor.fund+=price
      p.items.push({item:G.item,site:c.site,price,time:s.now,clerk:'公寓自提柜',farm,delivered:at})
      return '从公寓菜柜取了一篮，花了 '+price+' 枚。'
    }
    if(c.type==='cookNote')return potluck.practice(s,c.site,c.key)
    if(c.type==='supper'){
      if(!s.groceries||c.site!==C.doors[P.home].site||p.site!==c.site)throw Error('请先回到海湾公寓')
      if(!p.greens)throw Error('先到便民集市买一篮时蔬')
      if(c.recipe!==undefined&&c.recipe!=='soup'&&c.recipe!=='wok')throw Error('请选择一道家常菜。')
      if(s.now+kitchen.homeDuration>DAY*3650)throw Error('时间超出范围')
      p.room=P.home
      p.greens--
      p.busy={kind:'supper',since:s.now,until:s.now+kitchen.homeDuration,...(c.recipe?{recipe:c.recipe}:{})}
      return kitchen.dishes[c.recipe||'wok']+'开始备菜，'+clock(s.now+kitchen.servedAt)+' 开饭'
    }
    if(p.site!==c.site||p.room!==site.rooms[0].key)throw Error('请先走到这家店')
    if(c.type==='collectMail'){
      if(!s.correspondents||c.site!==C.venues.plaza)throw Error('请到老城钟楼取信')
      const mail=api.daily.shifts.mail(s).filter(c=>c.posted!=null&&c.claimed==null)
      if(!mail.length)throw Error('取信格里还没有新的明信片')
      for(const {id} of mail)s.actors[id].postcard.claimed=s.now
      return '取出了 '+mail.length+' 张明信片'
    }
    if(c.type==='greens'){
      if(!s.groceries||!G.market(c.site))throw Error('请到便民集市')
      if(p.greens>=3)throw Error('最多携带三篮菜')
      const price=G.buy(s.groceries,c.site,p.cash,c.expected)
      p.greens=(p.greens||0)+1
      p.cash-=price;s.floor.fund+=price
      p.items.push({item:G.item,site:c.site,price,time:s.now,clerk:site.title})
      return '买了时蔬篮，花了 '+price+' 枚。回家可以开火了。'
    }
    if(c.type==='collect'){
      if(c.site!=='xingang70'||!p.errand || p.errand.loaded)throw Error('没有需要领取的货物')
      if(s.now%DAY<360 || s.now%DAY>=1380)throw Error('仓库收发时间为 06:00–23:00')
      if(s.floor?.supply)X.load(s.floor.supply,3)
      p.errand.loaded=true
      return '已从仓库领货，请送到'+C.sites[p.errand.site].address
    }
    const offer=counter(s,c.site)
    if(!offer?.staff)throw Error('店员已下班')
    if(c.type==='purchase'&&c.sku!==undefined)return api.dressing.purchase(s,c)
    if(c.type==='acceptJob'){
      if(!site.place || offer.stock>2 || p.errand || p.lastDelivery===day(s.now))throw Error('暂无可接的补货委托')
      p.errand={site:c.site,by:offer.staff.id,loaded:false}
      return offer.staff.name+'请你去新港路 70 号取货'
    }
    if(c.type==='deliver'){
      if(!p.errand?.loaded || p.errand.site!==c.site)throw Error('还没有取到这家店的货')
      const store=s.stores[site.place]
      if(s.floor?.supply){
        if(s.floor.fund<5)throw Error('合作社暂时付不起运费')
        X.release(s.floor.supply,3,c.site)
        s.floor.fund-=5
      }
      if(s.floor)api.daily.receive(s,site.id,3,true)
      else {store.received+=3;store.stock+=3}
      p.cash+=5;p.lastDelivery=day(s.now);p.errand=null
      const line=offer.staff.name+'签收了'+(s.floor?.supply?' 3 包谷蔬':' 3 份'+offer.item)+'，付给你 5 金币'
      log(s,s.floor?'receipt':'delivery',[],line,{place:site.place,units:3,clerk:offer.staff.id})
      return line+(s.floor?.supply?'，后厨加工上架后开卖。':s.floor?'，搬到货架后开卖。':'')
    }
    if(!['purchase','dine'].includes(c.type))throw Error('无法在这里进行这项操作')
    if(!offer.stock||p.cash<offer.price)throw Error('已售罄或零钱不足')
    const {item,price,staff}=offer
    if(c.expected!==undefined&&c.expected!==quote(offer))throw Error('菜单或价格刚有变化，请刷新后重新选择')
    if(c.type==='dine'){
      const choice=api.daily.menu(s,c.site).find(p=>p.seat===c.seat)
      if(!choice)throw Error('请选择餐厅内的座位')
      if(choice.taken)throw Error(choice.dirty?'这里还没收拾好':'这个座位已经有人')
      if(!choice.served)throw Error('店员暂时忙不过来，可以稍后再点或选外带')
      p.busy={kind:'dine',site:c.site,seat:c.seat,sat:s.now,until:s.now+18,...(offer.taste?{taste:offer.taste}:{})}
      api.daily.book(s,p.busy,p.busy.until,true,item)
    }
    if(site.goods){
      if(s.floor)s.floor.retail[c.site].stock--
      const ledger=p.ledger[c.site]??={day:day(s.now),sold:0,sales:0}
      if(ledger.day!==day(s.now)){ledger.day=day(s.now);ledger.sold=0}
      ledger.sold++; ledger.sales+=price
    } else {
      const store=s.stores[site.place]
      store.stock--;store.sold++;store.sales+=price;store.today+=price
    }
    if(s.floor)api.daily.low(s,c.site)
    if(s.floor?.supply)s.floor.fund+=price
    p.cash-=price
    if(offer.taste)api.bread.sale(s,'player')
    if(c.type!=='dine')p.items.push({item,time:s.now,site:c.site,clerk:staff.name,price,...(offer.taste?{taste:offer.taste}:{})})
    const line=c.type==='dine'?'已点'+item+' · '+clock(p.busy.served)+' 送到你的座位':staff.name+'在'+site.title+'把'+item+'交给了你'
    log(s,'sale',[],line,{place:site.place||site.id,paid:price,clerk:staff.id})
    return line
  }
  function apply(s,c,legacy,live) {
    if(H.actions.includes(c.type))return H.apply(api,s,c)
    if(c.type==='lantern')return api.lantern.apply(s,c)
    if(c.type==='teapot')return api.teaTrail.apply(s,c)
    if(c.type==='door')return api.doorstep.apply(s,c)
    if(c.type==='bread')return api.bread.apply(s,c)
    if(c.type==='film')return api.film.apply(s,c)
    if(c.type==='sketch')return api.sketches.start(s,c.site,c.mark)
    if(c.type==='publish')return api.sketches.submit(s)
    if(c.type==='heat')return potluck.setHeat(s,c.heat)
    if(c.type==='avatar'||c.type==='name'){
      if(c.type==='avatar')c.look=faces.validate(c.look)
      if(typeof c.name!=='string'||!/^[\p{L}\p{N}·]{1,10}$/u.test(c.name))throw Error('请用 1 到 10 个汉字、字母或数字取名')
      if(s.ids.some(id=>s.roster[id].name===c.name)||C.staff.some(n=>n.name===c.name)||s.floor?.supply&&X.roles.some(([name])=>name===c.name))throw Error('镇上已经有人用这个名字了')
      if(!Number.isInteger(c.coat)||c.coat<0||c.coat>=(c.type==='avatar'&&c.look.bottom!==undefined?faces.options.coat.length:4))throw Error('请选择外套')
      if(c.type==='avatar'){
        if(c.identity!==undefined)c.identity=P.identity(c.identity)
        if(c.closet!==undefined){
          if(c.look.bottom===undefined)throw Error('请使用新版衣橱')
          c.closet=faces.closet(c.closet)
        }
        if((c.look.bag===4||c.closet?.some(row=>row.bag===4))&&!faces.ownsTote(s.player))
          throw Error('先去钟楼大道 9 号的织岸服装店买一个帆布包吧')
        tailor.check(s.player,{...c.look,coat:c.coat})
        if(c.closet)for(const row of c.closet)tailor.check(s.player,row)
        if(c.closet)s.player.closet=c.closet.map(row=>({...row}))
        if(c.identity!==undefined)s.player.identity={...c.identity}
        s.player.look={...c.look}
      }
      s.player.coat=c.coat
      s.player.name=c.name
      return '大家会叫你'+P.callName(s.player)
    }
    if(c.type==='sisters')return api.welcome(s,'sisters')
    // 小群只从命令记录重放，不写入私信、居民活动或见面记忆。
    if(c.type==='group')return ''
    if(c.type==='outing'||c.type==='keepsake')return api.outings.apply(s,c)
    if(c.type==='moment')return api.moments.apply(s,c,live)
    if(c.type==='finder'){
      if(!s.timeline||!s.tailoring||!s.player.look)throw Error('请先进入个人世界。')
      const shot=api.finder.capture(s,c.id,c.x,c.y)
      ;(s.player.finder??={})[c.id]=shot
      return {...shot}
    }
    if(c.type==='moveIn')return newcomer(s,c)
    if(c.id==='player')return streetAction(s,c)
    const a=s.actors[c.id], p=s.roster[c.id], t=s.now
    if(legacy && c.type==='contact')return
    if(c.type==='introduce')return P.introduce(s,c.id)
    if(!legacy&&!P.known(s,c.id))throw Error('还不认识，先在镇上当面打个招呼吧。')
    switch(c.type) {
      case 'friendLife':return api.friendLife.apply(s,c)
      case 'goal':return api.goals.apply(s,a,c)
      case 'cafe':return api.cafeMemory.apply(s,a,c)
      case 'plan':return api.plans.apply(s,a,c)
      case 'planTalk':return api.plans.ask(s,a,c.text)
      case 'residentTalk':return api.residents.ask(s,a,c)
      case 'whisper':return api.whispers.apply(s,a,c)
      case 'handwork':return api.handwork.apply(s,a,c)
      case 'acquaint':return api.friendship.introduce(s,c)
      case 'potluck':return potluck.invite(s,c.id,c.recipe,c.repeat)
      case 'mealTalk':return potluck.talk(s,c.id,c.topic)
      case 'raiseCup':return potluck.raise(s,c.id,c.ms)
      case 'cancelPotluck':return potluck.cancel(s,c.id)
      case 'photo':return encounters.take(s,c.id)
      case 'suggest': {
        const result=api.week.suggest(s,a,c.route)
        if(a.goal?.current)api.goals.suggest(s,a)
        return result
      }
      case 'coach': {
        const reason=lessonConflict(s,a.id)
        if (reason) throw Error(reason)
        if(!legacy)P.requireHere(s,a.id)
        set(a,'coach',a.place,t+lessonMinutes,'和你一起'+p.lesson)
        if(!legacy)P.engage(s,a,'coach')
        return '开始练习'
      }
      case 'invite': {
        if (!safePlace.includes(c.place) || !slots.includes(c.minute)) throw Error('没有这个时间或地点')
        return book(s,a,c.place,upcoming(s,c.minute))
      }
      case 'confirm':
        if (!a.date?.needsConfirmation) throw Error('没有需要确认的约定')
        a.date.needsConfirmation=false;message(a,t,'好，我会按时出门。')
        api.scheduleDate(s,a)
        return '已确认'
      case 'cancel':
        if (!a.date || a.mode==='wait' || a.travel?.task==='appointment') throw Error('暂无可以取消的安排')
        a.date=null;api.goals.appointment(s,a)
        message(a,t,'好，那我自己安排了。')
        log(s,'cancel',[a.id],p.name+'和你取消了原来的约定')
        return '已取消，不影响关系'
      case 'attend': case 'miss':{
        if (a.mode!=='wait' || !a.date) throw Error('还没到碰面时间')
        if(!legacy&&c.type==='attend')P.requireHere(s,a.id)
        socialize(s,a,c.type,legacy)
        const result=a.messages.at(-1).text
        if(!legacy&&c.type==='attend'){
          P.engage(s,a,'attend')
          api.whispers.meet(s,a)
        }
        return result
      }
      case 'share':
        if (a.portions<2 || a.mode!=='holding') throw Error('她现在没在家留饭')
        if(!legacy)P.requireHere(s,a.id)
        a.portions=0; a.ate=t
        set(a,'together','home',Math.min(t+15,a.next),'在家和你一起吃饭')
        if(!legacy)P.engage(s,a,'share')
        log(s,'share',[a.id],p.name+'把特意多做的那份饭分给你')
        message(a,t,'这下两个人都吃上了。')
        return '一起吃过了'
      case 'note':
        if (a.note && a.note!==redacted) {
          const echo='你让我记住的是「'+a.note+'」。'
          for (const m of a.messages) if(m.role==='assistant' && m.text===echo) m.text=redacted
        }
        a.note=c.text
        return a.note?'只让'+p.name+'记住了':'已清除这条备忘'
      case 'chat':{
        if(c.localTalk!==undefined)return api.conversation.ask(s,a,c)
        const here=s.player.busy?.kind==='potluck'&&s.player.busy.id===a.id
        const line=c.spoken?expressive.shortReply(a.id,c.text):null
        if(c.spoken&&(!line||a.mode==='sleep'||c.online))throw Error('这句私信没有现场回应。')
        message(a,t,c.text,'user')
        api.lantern.tell(s,a.id,c.text)
        if(here)a.messages.at(-1).table=true
        if (a.mode==='sleep') { a.inbox=[c.text]; return '她睡了，醒来再回复' }
        if(!c.online){
          message(a,t,line||reply(s,a,c.text,true))
          if(here)a.messages.at(-1).table=true
        }
        return ''
      }
      case 'answer':
        if (a.mode==='sleep'||a.messages.at(-1)?.role!=='user') throw Error('这条回复已过期')
        if(c.proposal){
          const packet=api.agents.observe(s,a.id)
          const {protocol,actorId,requestId}=packet
          c.proposal=api.agents.validate(packet,{protocol,actorId,requestId,text:c.text,proposal:c.proposal}).proposal
        }
        message(a,t,c.text)
        if(a.messages.at(-2)?.table)a.messages.at(-1).table=true
        if(c.proposal)a.messages.at(-1).proposal={...c.proposal}
        return ''
      default: throw Error('不认识的操作')
    }
  }
  // 只接受有限的玩家输入。跨端导入时由相同版本的规则重算，存档不能直接写余额或事件。
  function record(s,input,legacy=false,live=false) {
    if (!input || typeof input.type!=='string') throw Error('角色或操作无效')
    if(s.timeline){
      if(['name','go','clock'].includes(input.type))throw Error('小镇不支持这项操作')
      if(!s.player.look&&input.type!=='avatar')throw Error('请先创建你的角色')
    }else if(input.type==='avatar')throw Error('此存档尚未启用角色创建')
    const town=H.actions.includes(input.type)||['lantern','teapot','door','bread','film','heat','pickup','cookNote','collectMail','ride','greens','leaveGreens','supper','avatar','sketch','publish','name','depart','go','dine','stand','purchase','moveIn','sisters','group','moment','outing','keepsake','acceptJob','collect','deliver'].includes(input.type)
    if(!town && !s.ids.includes(input.id)) throw Error('角色或操作无效')
    const c={time:s.now,id:town?'player':input.id,type:input.type}
    if(c.type==='moveIn'){
      c.id='guest'+(s.ids.filter(id=>s.roster[id].custom).length+1)
      for(const field of ['name','model','tint','job','template','home','bio'])c[field]=input[field]
      if(input.picture!==undefined)c.picture=input.picture
    }else if(c.type==='name'||c.type==='avatar'){
      c.name=input.name;c.coat=input.coat??s.player.coat
      if(c.type==='avatar'){
        c.look=input.look
        if(input.identity!==undefined)c.identity=input.identity
        if(input.closet!==undefined)c.closet=input.closet
      }
    }
    else if(c.type==='teapot'||c.type==='lantern'){
      c.step=input.step;c.close=input.close;c.ms=input.ms
    }
    else if(c.type==='door'){
      c.step=input.step;c.rev=input.rev
      if(c.step==='pin'){c.peer=input.peer;c.photo=input.photo}
      if(c.step==='inscribe')c.topic=input.topic
      if(['pin','open','inscribe','bye'].includes(c.step)&&input.ms!==undefined)c.ms=input.ms
    }
    else if(c.type==='bread'){
      c.step=input.step
      c.rev=input.rev
      c.room=input.room
      if(input.taste!==undefined)c.taste=input.taste
    }
    else if(c.type==='film'){
      c.step=input.step
      if(c.step==='mount')c.mark=input.mark
      if(['keep','allow','decline','withdraw'].includes(c.step))c.edition=input.edition
    }
    else if(c.type==='heat')c.heat=input.heat
    else if(c.type==='acquaint'){
      c.other=input.other;c.opening=input.opening;c.room=input.room
      if(input.ms!==undefined)c.ms=input.ms
    }
    else if(c.type==='mealTalk')c.topic=input.topic
    else if(c.type==='raiseCup')c.ms=input.ms
    else if(town&&!['publish','sisters','group','moment','outing','keepsake'].includes(c.type))c.site=input.site
    if(c.type==='outing'||c.type==='keepsake')Object.assign(c,api.outings.check(s,input))
    else if(c.type==='friendLife')c.op=api.friendLife.check(s,input)
    else if(c.type==='goal')c.op=api.goals.check(s,input)
    else if(c.type==='chat'&&input.localTalk!==undefined)Object.assign(c,api.conversation.check(s,input))
    else if(c.type==='cafe')Object.assign(c,api.cafeMemory.check(s,input))
    else if(c.type==='plan')Object.assign(c,api.plans.check(s,input))
    else if(c.type==='residentTalk')Object.assign(c,api.residents.check(s,input))
    else if(c.type==='planTalk'){
      if(Object.keys(input).some(k=>!['id','type','text','time'].includes(k))||!api.plans.topic(s,c.id,input.text))
        throw Error('这条邀约回忆无效。')
      c.text=input.text.trim()
    }
    else if(c.type==='moment')Object.assign(c,api.moments.check(s,input))
    else if(c.type==='finder'){
      if(Object.keys(input).some(k=>!['type','id','time','x','y'].includes(k)))throw Error('请在取景框内拍照。')
      c.x=input.x;c.y=input.y
    }
    else if(c.type==='group')Object.assign(c,api.groups.check(s,input))
    else if(c.type==='handwork'){
      if(!Array.isArray(input.moves)||input.moves.length>24)throw Error('请检查这份小样。')
      c.woke=input.woke
      c.moves=input.moves.slice()
    }else if(c.type==='whisper'){
      c.step=input.step
      if(input.pick!==undefined)c.pick=input.pick
    }else if (privateTypes.includes(c.type)) {
      if (typeof input.text!=='string' || input.text.length>(c.type==='note'?200:1500)) throw Error('文字过长')
      c.text=input.text.trim()
      if (!c.text && c.type!=='note') throw Error('消息为空')
      if(c.type==='chat'){
        c.online=input.online===true
        if(input.spoken!==undefined){
          if(input.spoken!==true||legacy||!s.tailoring)throw Error('私信格式不符。')
          c.spoken=true
        }
      }
      if(c.type==='answer'&&!legacy&&input.proposal)c.proposal=input.proposal
    }
    if(c.type==='sketch'&&input.mark!==undefined)c.mark=input.mark
    if(c.type==='boxThanks')c.topic=input.topic
    if(c.type==='cookNote')c.key=input.key
    if(c.type==='purchase'&&input.sku!==undefined)c.sku=input.sku
    if((c.type==='supper'||c.type==='potluck')&&input.recipe!==undefined)c.recipe=input.recipe
    if(c.type==='potluck'&&input.repeat!==undefined)c.repeat=input.repeat
    if(c.type==='dine')c.seat=input.seat
    if(c.type==='ride')c.run=input.run
    if(c.type==='leaveGreens')c.room=input.room
    if(['greens','pickup','dine','purchase'].includes(c.type)&&input.expected!==undefined)c.expected=input.expected
    if (c.type==='invite') { c.place=input.place; c.minute=input.minute }
    if (c.type==='suggest') c.route=input.route
    if(s.commands.length>=20000) throw Error('试用版操作记录已满，请先导出')
    const result=apply(s,c,legacy,live)
    if(c.type==='avatar')encounters.notice(s)
    if(c.type==='introduce'){
      encounters.remember(s,c.id,true)
      if(c.id===api.film.director)api.film.consider(s)
    }
    if(['share','attend','coach'].includes(c.type))encounters.remember(s,c.id)
    if (c.type==='note') {
      for(let i=s.commands.length-1;i>=0;i--) {
        const old=s.commands[i]
        if (old.type==='note' && old.id===c.id) {
          if (old.text) old.text=redacted
          break
        }
      }
    }
    s.commands.push(c)
    return result
  }
  api.real=(node?require('./time.js'):root.createBayTime)(api,advance)
  api.advance=(s,until)=>{
    if(s.timeline)throw Error('请通过游戏时钟调整时间')
    return advance(s,until)
  }
  const command=(s,input)=>{
    if(s.timeline)api.real.sync(s)
    // 仅新发送的明确话题走小记。旧版 chat 继续按当时的分支重放，不追认偏好。
    if(input?.type==='chat'&&!input.online&&api.cafeMemory.intent(s,input.id,input.text))
      return record(s,{type:'cafe',id:input.id,op:'say',text:input.text})
    if(input?.type==='chat'&&!input.online&&api.plans.topic(s,input.id,input.text))
      return record(s,{type:'planTalk',id:input.id,text:input.text})
    if(input?.type==='chat'&&!input.online&&api.residents.topic(s,input.id,input.text))
      return record(s,{type:'residentTalk',id:input.id,text:input.text})
    if(input?.type==='chat'&&!input.online&&input.localTalk===undefined&&api.conversation.topic(s,input.id,input.text))
      return record(s,{type:'chat',id:input.id,text:api.conversation.stub,online:false,localTalk:input.text})
    // Validate the absolute day the player saw, after clock sync. Old
    // recordings still resolve their slot from the recorded input minute.
    if(input?.type==='invite'&&input.expectedAt!==undefined&&input.expectedAt!==upcoming(s,input.minute))
      throw Error('原时段已不足半小时，请重新选择见面时间。')
    // Old records have no spoken flag. Reopening a save must never
    // rewrite a conversation with today's expanded offline vocabulary.
    if(input?.type==='chat'&&s.tailoring&&!input.online&&s.actors[input.id]?.mode!=='sleep'&&
        expressive.shortReply(input.id,input.text))input={...input,spoken:true}
    const gesture=['raiseCup','acquaint','teapot','lantern'].includes(input?.type)||input?.type==='door'&&['pin','open','inscribe','bye'].includes(input.step)
    const result=record(s,gesture?{...input,ms:api.real.subminute(s)}:input,false,true)
    // 先留下正常的出发记录，再让整个小镇走到到达时刻。旧档的在途指令仍由 record 逐条重放。
    if(s.timeline?.pace&&!input.scenic&&s.player.trip&&['depart','ride'].includes(input.type)){
      const from=s.now
      api.real.finish(s)
      return clock(s.now)+' 已到'+C.sites[s.player.site].title+' · 用时 '+(s.now-from)+' 分钟'
    }
    return result
  }
  Object.assign(api,{context,reply,command,counter,quote,upcoming,availability,slots,safePlace,lessonConflict,lessonMinutes})
  api.plans=(node?require('./plans.js'):root.createBayPlans)(api,base,book)
  api.goals=(node?require('./practice-goals.js'):root.createBayGoals)(api,base)
  api.conversation=(node?require('./conversation.js'):root.createBayConversation)(api,base)
  api.agents=(node?require('./agents.js'):root.createBayAgents)(api,base)
  Object.assign(api,(node?require('./archive.js'):root.createBayArchive)(api,record,privateTypes,advance))
  if (node) module.exports=api
})(globalThis)
