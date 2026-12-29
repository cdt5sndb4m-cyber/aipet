// 带菜上门。邀请只在居民愿意接待且双方都有整段空闲时成立。
// 菜随玩家走，到门口才下锅。行程、掌勺人、手里的菜都由操作回放还原。
(function(root){
  'use strict'
  const F=typeof module==='object'?require('./fixtures'):root.BayFixtures
  function create(E){
    const {presence:P,city:C,clock,DAY}=E
    // Check the whole visit, including each person's walk to their next
    // commitment. Later invitations must also respect an accepted meal.
    function late(s,site,until,date){
      const path=C.route(site,C.venues[date.place])
      return until+C.duration(path,E.weather(s,until)==='雨')>date.at
    }
    function overlaps(s,place,at){
      const {busy,trip,site}=s.player
      if(trip?.potluck)return late(s,trip.to,trip.until+F.course(trip.potluck).end,{place,at})
      if(busy?.kind==='potluck'||busy?.kind==='supper'&&busy.heat)
        return late(s,site,busy.until,{place,at})
      return false
    }
    function conflict(s,id,site,until){
      if(until>DAY*3650)return '这顿饭会超出世界时间。'
      if(id){
        const a=s.actors[id],profile=s.roster[id],base=a.day*DAY
        const misses=(at,where)=>until+E.minutes(s,'home',where,a)>at
        if(until>base+profile.sleep)return '吃完就过了睡觉时间，明天再做吧。'
        if(!a.worked&&misses(base+profile.start,profile.work))return '还得赶去上班，怕来不及。'
        if(a.visit&&misses(a.visit.at,a.visit.place))return '我和朋友约好看草稿，得留出路上的时间。'
        if(a.date&&misses(a.date.at,a.date.place))return '会赶不上已经约好的见面。'
      }
      for(const k of s.ids){
        const date=s.actors[k].date
        if(date&&late(s,site,until,date))return '会赶不上已经约好的见面。'
      }
      return ''
    }
    const other=recipe=>recipe==='soup'?'wok':'soup'
    function preference(s,id){
      const a=s.actors[id],last=s.player.contacts[id].supper
      const tired=E.needs(s,a).energy<25
      const soup=E.weather(s)==='雨'||s.roster[id].food==='cafe'
      if(last?.topic==='learn')return {lead:'player',favorite:last.recipe,
        heat:last.heat||'normal',want:'还记得你说想掌勺。再做一回'+F.course(last).dish+'吧？'}
      if(last?.topic==='change')return {lead:tired?'player':id,favorite:other(last.recipe),
        want:'记得你想换个口味，今天试试'+F.dishes[other(last.recipe)]+'吧。'+(tired?'我有些累，能请你掌勺吗？':'这回我来做。')}
      const lead=tired||last?.lead===id?'player':id
      return {lead,favorite:soup?'soup':'wok',want:soup?'想喝一碗热汤':'想吃脆一点的炒菜'}
    }
    function plan(s,id){
      const p=s.player,a=s.actors[id],friend=p.contacts[id]
      if(!s.tailoring||!s.groceries||!E.own(s.actors,id)||!P.known(s,id))return {why:'先在城里当面认识吧。'}
      if(p.busy||p.trip)return {why:'等手头的事做完再约吧。'}
      if(!friend.supper&&!friend.tableAt&&!a.guided&&!a.kept&&!E.encounters.latest(s,id))
        return {first:true,why:'我们才打过招呼。先拍张合照、赴一次约，或一起练习吧。'}
      if(a.mode==='sleep')return {why:'已经睡了，明天再约吧。'}
      if(a.travel?.dest==='home')return {why:'正在回家，预计 '+clock(a.next)+' 到。到家后再问我吧。'}
      if(a.mode==='work')return {why:'还在上班，'+clock(a.next)+' 才收工。'}
      if(a.travel||a.place!=='home')return {why:'现在没在家，等我回去再约吧。'}
      if(a.mode!=='rest')return {why:a.mode==='cook'||a.mode==='holding'?'我家已经开饭了。':'我正在忙，晚点再来吧。'}
      const profile=s.roster[id],room=C.roomFor(s,id,'home')
      const {arrival,minutes}=P.plan(s,room.site),until=arrival+F.homeDuration
      const base=a.day*DAY
      if(s.now<base+480||arrival>=base+1320||until>base+profile.sleep)
        return {why:'八点以后再约，晚上十点前到家吧。'}
      const why=conflict(s,id,room.site,until)
      if(why)return {why}
      const {hunger,energy}=E.needs(s,a)
      if(energy<15)return {why:'我今天有点累，想早点睡。'}
      if(hunger<30)return {why:'我刚吃过，还不饿。'+clock(a.ate+135)+' 以后再问我吧。'}
      if(hunger>=68&&minutes>10)return {why:'我已经饿了，等不到你走过来啦。'}
      return {room:room.key,site:room.site,arrival,until,minutes,...preference(s,id)}
    }
    function repeat(s,id,ready=plan(s,id)){
      if(ready.why||!ready.heat)return null
      const {heat,favorite:recipe,arrival,site}=ready
      const {served,end,dish}=F.course({recipe,heat})
      const until=arrival+end,at=arrival+served
      return {heat,recipe,until,at,dish,why:conflict(s,id,site,until)}
    }
    function baskets(p){
      // Like the pantry, spend the oldest baskets first. The receipt is
      // the paid price, independent of subsequent shortages or deliveries.
      const stock=p.greens||0
      if(!stock)return null
      const items=p.items.filter(row=>row.item===E.groceries.item).slice(-stock).slice(0,2)
      if(items.length!==2)return null
      return {markets:[...new Set(items.map(q=>q.farm?'公寓菜柜':C.sites[q.site].title))],cost:items[0].price+items[1].price}
    }
    function start(s,invite){
      const {id,recipe,lead}=invite,p=s.player,a=s.actors[id],since=s.now
      const room=C.roomFor(s,id,'home')
      if(p.site!==room.site||p.greens<2||a.place!=='home'||a.travel)throw Error('双方和食材还没到齐。')
      const {served,end,dish}=F.course(invite)
      const until=since+end
      const ingredients=baskets(p)
      p.greens-=2
      p.room=room.key
      p.busy={kind:'potluck',id,recipe,lead,since,until,ingredients,...(invite.heat?{heat:invite.heat}:{})}
      E.set(a,'together','home',until,'和你在厨房做'+dish)
      E.daily.schedule(s,since+served,'homeFood',id)
      E.encounters.remember(s,id)
      E.message(a,since,(lead===id?'锅交给我，你帮我倒两杯茶吧。':'你来掌勺吧，我把茶泡上。')+
        clock(since+served)+' 开饭。')
    }
    function invite(s,id,recipe,again){
      if(recipe!=='wok'&&recipe!=='soup')throw Error('请选择一道家常菜。')
      const p=s.player,planNow=plan(s,id)
      if(planNow.why)throw Error(planNow.why)
      if(!(p.greens>=2))throw Error('两个人吃饭，需要两篮时蔬。')
      const {site,arrival,minutes,lead}=planNow
      const visit={id,lead,recipe}
      if(again!==undefined){
        const option=repeat(s,id,planNow)
        if(again!==true||!option||option.recipe!==recipe)throw Error('没有说好要重做这道菜。')
        if(option.why)throw Error(option.why)
        visit.heat=option.heat
      }
      const {dish,served}=F.course(visit)
      if(minutes){
        P.depart(s,site,false)
        p.trip.potluck=visit
        E.set(s.actors[id],'hosting','home',arrival,'等你带菜来家里')
        E.message(s.actors[id],s.now,'好，我在家等你。'+clock(arrival)+' 左右到，对吧？')
      }else start(s,visit)
      return (minutes?'带两篮菜出发了，'+clock(arrival)+' 到家。':'菜已经下锅了。')+
        clock(arrival+served)+' 和'+s.roster[id].name+'吃'+dish+'。'
    }
    function cancel(s,id){
      const trip=s.player.trip
      if(trip?.potluck?.id!==id)throw Error('没有还在路上的饭局。')
      delete trip.potluck
      E.set(s.actors[id],'rest','home',s.now+1,'晚饭改天再约')
      E.message(s.actors[id],s.now,'那今天先不等了，我自己安排晚饭。')
      return '已取消饭局。仍会走到楼下，两篮菜都在身上。'
    }
    function heatOption(s,heat){
      const p=s.player,b=p.busy
      if(heat!=='high'&&heat!=='low')return {why:'请选择大火或小火。'}
      if(!b||!['supper','potluck'].includes(b.kind))return {why:'要先在家下厨。'}
      if(b.heat)return {why:'这锅菜已经定好火候了。'}
      if(s.now>=b.since+F.adjustBefore)return {why:'菜快熟了，这一锅来不及改了。'}
      const {dish,served,end}=F.course({...b,heat})
      const until=b.since+end,at=b.since+served
      const why=conflict(s,b.id,p.site,until)
      return {dish,until,at,heat,why}
    }
    function setHeat(s,heat){
      const b=s.player.busy,{dish,at,until,why}=heatOption(s,heat)
      if(why)throw Error(why)
      const soup=b.recipe==='soup',line=(heat==='high'?(soup?'大火滚汤':'大火快炒'):(soup?'小火熬浓':'小火慢焖'))+
        '，'+clock(at)+' 开饭，'+clock(until)+' 收桌。'
      if(b.kind==='potluck'){
        const actor=s.actors[b.id],q=s.floor.events
        const i=q.findIndex(e=>e.kind==='homeFood'&&e.id===b.id&&e.at===b.since+F.servedAt)
        if(i<0||actor.mode!=='together'||actor.next!==b.until)throw Error('这场饭局已经结束了。')
        q.splice(i,1)
        E.daily.schedule(s,at,'homeFood',b.id)
        E.set(actor,'together','home',until,'和你在厨房做'+dish)
        const comment=heat==='high'?(soup?'水滚了就下菜，喝个鲜。':'好，我也喜欢脆生生的菜梗。'):
          (soup?'好，把胡萝卜煮软压碎，汤会更甜。':'好，让萝卜多焖一会儿，咬下去才有汁。')
        E.message(actor,s.now,comment+clock(at)+' 开饭。')
      }
      b.heat=heat
      b.until=until
      return line
    }
    // The action itself is identical. What each neighbor notices
    // depends on which side of the table cooked or poured.
    function greeting(s,id){
      const chef=s.player.busy.lead===id
      switch(id){
        case 'shen':return (chef?'你倒的茶还温着呢。':'辛苦啦，锅先放着。')+'慢慢喝，我陪你。'
        case 'gpt':return chef?'两杯茶，温度刚好。提议，先敬今天的采购员！':'分工完成！这杯敬大厨，下一口留给我尝菜。'
        case 'grok':return chef?'行，碰一个。小口点，烫。':'敬你。别忙着看我，趁热吃。'
        case 'qwen':return chef?'这茶倒得还算像样。哼，本小姐也敬你一杯。':'今天这杯，当然要先敬掌勺的人。'
        case 'gemini':return chef?'杯子举高一点！你看，茶面上有两扇窗！':'说好了，碰完杯我要尝第一口！'
        case 'claude':return chef?'从集市走到餐桌，刚好一壶茶的工夫。敬你。':'这一桌有你的手艺，也有我的茶。敬今天的相聚。'
        case 'kimi':return chef?'嗯。茶很香。':'辛苦了。慢点喝。'
        case 'glm':return chef?'茶温正好。干杯。':'分工合理。下次继续。'
        case 'doubao':return chef?'来来来，今天买菜的人先喝！':'哇，大厨举杯了！我也要碰一个！'
        case 'wenxin':return chef?'茶香和菜香都齐了。坐近点，咱们碰一个。':'这杯我先举。等会儿你得教教我怎么做的。'
        case 'yuanbao':return chef?'叮！这杯敬把菜一路提来的人。':'敬大厨！托你的福，我今天就管泡茶啦。'
        default:return chef?'这杯茶泡得刚好。敬你带来的菜！':'辛苦大厨了！来，喝一口。'
      }
    }
    function raise(s,id,ms){
      const b=s.player.busy
      if(b?.kind!=='potluck'||b.id!==id)throw Error('先和对方坐到同一桌。')
      const age=s.now-b.since,{served,end}=F.course(b)
      if(age<served||age>=end-1)throw Error('等菜上桌、收桌前再举杯吧。')
      if(b.toastAt!=null)throw Error('这杯茶已经一起喝过了。')
      // Only the animation needs sub-minute precision. No clock, food or
      // scheduling decision reads a timestamp supplied with a command.
      if(!Number.isInteger(ms)||ms<0||ms>=60000)throw Error('举杯动作记录无效。')
      b.toastAt=age*60000+ms
      const line=greeting(s,id)
      E.message(s.actors[id],s.now,line)
      s.actors[id].messages.at(-1).table=true
      return line
    }
    function talk(s,id,topic){
      const b=s.player.busy
      if(b?.kind!=='potluck'||b.id!==id)throw Error('要和对方坐到同一桌。')
      if(b.topic)throw Error('已经说好下回吃什么了。')
      const age=s.now-b.since,{dish,served,end}=F.course(b)
      if(age<served||age>=end-1)throw Error('开饭后、收桌前才能聊下次的菜。')
      if(topic!=='learn'&&topic!=='change')throw Error('请选择下次想做的事。')
      const learn=topic==='learn',p=s.actors[id]
      const me=learn?'下次我来做'+dish+'吧。':'下次换个口味，你想做什么？'
      const answer=learn?(b.lead===id?'好啊，下次换你掌勺，我来帮你备菜。':'好，下回还想吃你做的这道'+dish+'。'):
        '下回我想做'+F.dishes[other(b.recipe)]+'。你管泡茶，怎么样？'
      b.topic=topic
      b.talkAt=age
      b.answer=answer
      E.message(p,s.now,me,'user')
      E.message(p,s.now,answer)
      return answer
    }
    // The player keeps the first evening for each recipe / heat pair.
    // Only settled meals add pages or practice marks. Never copy personal chat.
    const pageKey=({recipe,heat})=>recipe+'-'+(heat||'normal')
    const findPage=(s,key)=>s.player.recipes?.find(n=>n.key===key)
    function practiceOption(s,key){
      const note=findPage(s,key),p=s.player,site=C.doors[P.home].site
      if(!note)return {why:'这道菜还没有记进手记。'}
      if(p.busy||p.trip)return {why:'等手头的事做完再开火吧。'}
      if(!p.greens)return {why:'需要一篮时蔬。',market:true}
      if(p.site!==site)return {why:'先回海湾公寓。',walk:P.plan(s,site).minutes}
      const {dish,served,end}=F.course(note),until=s.now+end
      const why=conflict(s,null,site,until)
      return {why,dish,until,at:s.now+served,note,site}
    }
    function practice(s,site,key){
      const {why,dish,note,until,at}=practiceOption(s,key)
      if(why)throw Error(why)
      if(site!==s.player.site)throw Error('请先回到海湾公寓。')
      const {recipe,heat}=note,p=s.player
      p.greens--
      p.room=P.home
      p.busy={kind:'supper',note:key,recipe,heat,since:s.now,until}
      return '照着手记做'+dish+'，'+clock(at)+' 开饭。'
    }
    function practiced(s,b){
      const note=findPage(s,b.note)
      note.tried++
      note.lastMade=s.now
    }
    function taste(s,b){
      if(b.lead!=='player'||s.now<=b.since+F.course(b).served)return ''
      const note=findPage(s,pageKey(b))
      if(!note?.tried)return ''
      // Comments are about the food on the table, not knowledge of a
      // private visit to the player's kitchen or a previous conversation.
      const again=note.id===b.id
      const prefix=again?(note.lead===b.id?'咦，是那天我做的味道！':'还记得这一口。'):'让我先尝一口。'
      const soup=b.recipe==='soup'
      const finish=b.heat==='low'?(soup?'勺底都挂上了薄薄一层，萝卜好甜。':'萝卜一咬就有汤汁，再给我夹一块吧。'):
        b.heat==='high'?(soup?'叶子还这么绿，喝着真鲜。':'听见了吗？菜梗咬下去还会响。'):
        soup?'菜叶软了，汤还是清的。给我再盛一点吧。':'菜叶嫩，梗也刚好熟了。'
      return prefix+finish
    }
    function recordPage(s,b,feedback){
      const p=s.player,key=pageKey(b),note=findPage(s,key)
      if(feedback){
        note.shared=(note.shared||0)+1
        note.lastTable={id:b.id,at:s.now,feedback}
      }
      if(b.topic!=='learn'||note)return
      p.recipes??=[]
      p.recipes.push({key,id:b.id,lead:b.lead,recipe:b.recipe,heat:b.heat||'normal',at:s.now,tried:0,
        toasted:b.toastAt!=null,ingredients:b.ingredients})
    }
    function finish(s,b){
      const feedback=taste(s,b)
      recordPage(s,b,feedback)
      const friend=s.player.contacts[b.id],count=(friend.supper?.count||0)+1
      friend.supper={at:s.now,...(feedback?{feedback}:{}),lead:b.lead,recipe:b.recipe,count,ingredients:b.ingredients,toasted:b.toastAt!=null,
        ...(b.heat?{heat:b.heat}:{}),...(b.topic?{topic:b.topic}:{})}
      s.player.suppers=(s.player.suppers||0)+1
      E.log(s,'potluck',[b.id],s.player.name+'带了两篮菜，和'+s.roster[b.id].name+'在家吃了'+
        F.course(b).dish+'。'+(b.lead===b.id?s.roster[b.id].name:s.player.name)+'掌勺。',{site:s.player.site})
      s.player.room=null
    }
    function memory(s,id,previous=false){
      const p=s.player,b=p.busy,visit=p.trip?.potluck
      const meal=previous?null:b?.kind==='potluck'&&b.id===id?b:visit?.id===id?visit:null
      const last=p.contacts[id]?.supper
      const feedback=meal?(visit?'':taste(s,b)):last?.feedback
      const roles=m=>({...(feedback?{feedback}:{}),dish:F.course(m).dish,cook:m.lead===id?s.roster[id].name:p.name,
        playerCooks:m.lead==='player',teaReady:previous||m.at!=null||s.now>=(visit?p.trip.until:b.since)+3,
        toasted:!!m.toasted||m.toastAt!=null,heat:m.heat==='low'?'小火':m.heat==='high'?'大火':'中火',
        ...(m.ingredients?{ingredients:{markets:[...m.ingredients.markets],cost:m.ingredients.cost}}:{}),
        ...(m.topic?{nextDish:m.topic==='learn'?F.course(m).dish:F.dishes[other(m.recipe)],
          nextCook:m.topic==='learn'?p.name:s.roster[id].name,playerCooksNext:m.topic==='learn'}:{})})
      if(meal){
        const since=visit?p.trip.until:b.since,served=since+F.course(meal).served
        return {...roles(meal),phase:visit?'等你到家':F.atHome(s.now-since,meal,id).label,
          served:clock(served),eating:s.now>=served,minutesToEat:Math.max(0,served-s.now),
          leaving:clock(since+F.course(meal).end)}
      }
      return last?{...roles(last),when:E.stamp(last.at),times:last.count}:null
    }
    function comment(s,a,text,meal){
      // Resolve references to a previous visit before replying about the
      // current one. Names are not identities (two players may be namesakes).
      if(/上[次回]/.test(text))meal=memory(s,a.id,true)
      const cooking=/这顿|那顿|火候|食材|[饭菜汤茶]|下厨|掌勺|举杯|家常|味道|手艺|好吃吗|好喝吗/.test(text)
      const here=meal?.phase&&!/衣服|衣柜|外套|鞋|包包|饰品|穿搭|公交|车票|上班/.test(text)
      if(here&&/^(那|所以|一共|得|要|花了|花|合计)*(多少[钱枚]|几枚|贵吗|哪儿|哪家|谁呀)[呢啊呀？，。？?\s]*$/.test(text)){
        const messages=a.messages,tail=messages.at(-1)
        const last=messages.slice(0,tail?.role==='user'&&tail.text===text?-1:undefined)
          .reverse().find(m=>m.role==='user'&&m.table&&m.time>=s.player.busy?.since)
        if(last&&/集市|菜价|菜钱|买.*菜|菜.*买|食材/.test(last.text))text='这顿饭的菜钱'
        else if(last&&/泡茶|倒茶|茶.*[倒泡]/.test(last.text)&&text.includes('谁'))text='谁泡的茶'
      }
      if(meal&&(here||cooking||/你.*喜欢.*[吃喝]/.test(text))){
        if(/举杯|碰杯|敬.*茶|谁.*[泡倒].*茶|茶.*谁.*[泡倒]|喝茶了吗|谁.*[倒泡]的/.test(text))
          return (meal.teaReady?(meal.playerCooks?'茶是我泡的。':'是你给我们泡的茶。'):
            meal.playerCooks?'我来泡茶，你忙你的。':'我掌勺，你帮我泡壶茶吧。')+
            (meal.toasted?'我们还一起举了杯。':meal.eating?'要一起举杯吗？':
              /举杯/.test(text)?meal.phase?'等上菜再一起举杯吧。':'上回没碰杯，留到下次吧。':'')
        if(/食材|菜价|菜钱|菜.*[哪几].*买|哪[里家儿].*买|买.*菜|花了多少|[这那]顿.*[金币钱]|菜.*[几多].*[钱枚币]/.test(text)){
          const q=meal.ingredients
          return q?'你从'+q.markets.join('和')+'带来的两篮菜，一共花了 '+q.cost+' 枚金币。':
            '菜还在路上呢。等你到了，我们再看看小票。'
        }
        if(/火候|多大火|什么火|怎么做的|大火|小火|怎么煮/.test(text))return meal.dish+'用'+meal.heat+'。'+
          (meal.heat==='小火'?(meal.dish==='胡萝卜浓汤'?'胡萝卜煮软了再压碎，喝起来才细。':'把汤汁焖进萝卜里才入味。'):
           meal.dish==='时蔬汤'?'最后再放青菜，颜色更好看。':'先下菜梗，叶子最后再放。')
        if(/味道|合.*口味|好吃吗|好喝吗|做得怎么样|尝.*[了吗]|手艺/.test(text)){
          if(meal.feedback)return meal.feedback
          if(meal.phase&&!meal.eating)return '还没开饭呀，等 '+meal.served+' 端上来再尝。'
          if(meal.phase&&s.player.busy?.kind==='potluck'&&s.now===s.player.busy.since+F.course(s.player.busy).served)
            return '刚端上桌，还有点烫。让我先尝一口。'
          return meal.dish+'，'+(meal.heat==='小火'?'萝卜的甜味都煮出来了。':
            meal.dish==='时蔬汤'?'汤很清，能喝出青菜的鲜味。':'我喜欢菜梗还带一点脆。')
        }
        if(/你.*喜欢.*[吃喝菜]/.test(text)){
          const soup=E.weather(s)==='雨'||s.roster[a.id].food==='cafe'
          const taste=soup?(E.weather(s)==='雨'?'下雨天，我最想捧着碗喝点热的。':'我喜欢喝热汤，尤其是刚端上来的第一口。'):
            '我最喜欢刚出锅的菜梗，咬起来脆脆的。'
          return taste+(meal.phase&&!meal.eating?'还没开饭呢，等会儿和你一起尝。':'')
        }
        if(meal.phase&&/做什么菜|什么菜|在做什么|吃什么|喝什么|还要多久|还要等|几分钟|收桌|吃到几点/.test(text)&&!/上[次回]|下[次回]/.test(text))
          return '这顿吃'+meal.dish+'。'+(meal.eating?'我们已经开饭啦，'+meal.leaving+' 收桌。':
            '还有 '+meal.minutesToEat+' 分钟，'+meal.served+' 一起吃。')
      }
      if(!/一起做饭|带菜|来做饭|来你家吃|谁.*(掌勺|做饭|做的|下厨)|[饭菜汤].*谁.*做|上次.*[饭菜汤]|什么时候开饭|几点开饭|哪道菜|我们.*做了什么|下[次回].*(吃|菜|做|谁)|上回.*[饭菜汤]/.test(text))return ''
      if(meal?.nextDish&&/下[次回]/.test(text))return '说好了，下回做'+meal.nextDish+'，'+
        (meal.playerCooksNext?'你来掌勺。':'我来掌勺。')
      if(meal?.phase&&/下[次回]/.test(text)){
        const want=F.dishes[other((s.player.trip?.potluck||s.player.busy).recipe)]
        return '换个口味怎么样？下回我想做'+want+'，你来泡茶吧。'
      }
      const who=meal?.playerCooks?'你':'我'
      if(meal?.phase&&!/上次|上回/.test(text)){
        if(meal.eating)return '已经开饭啦。'+meal.dish+'是'+who+'做的，趁热吃吧。'
        return (meal.phase==='等你到家'?'我在家等你。':'我在'+meal.phase+'。')+meal.dish+'由'+who+'掌勺，'+meal.served+' 开饭。'
      }
      if(/上次|上回|谁掌勺|做了什么/.test(text)){
        const last=s.player.contacts[a.id]?.supper
        return last?'上次在我家吃的'+F.course(last).dish+'，'+
          (last.lead==='player'?'你掌勺，我泡茶。':'我掌勺，你泡茶。')+'一起开过 '+last.count+' 次火了。':'咱们还没一起吃完一顿家常饭呢。'
      }
      const q=plan(s,a.id)
      return q.why||'我在家，'+q.want+' 带两篮菜，从「我的口袋」约我吧。'
    }
    return {plan,repeat,start,invite,cancel,finish,memory,comment,overlaps,heatOption,setHeat,talk,raise,practiceOption,practice,practiced,taste,pageKey}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayPotluck=create
})(globalThis)
