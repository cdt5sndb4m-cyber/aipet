// 栖信中的短追问。只读这位朋友自己拥有的记录，不从问句里提取已经发生的事。
(function(root){
  'use strict'
  const stub='（本地近况私聊）',removed='（见面偏好已清除）',redacted='（相关答复已清除）'
  const lines={
    reunion:'上回约的朋友呢？',
    company:'你更喜欢和谁来往？',collection:'你的长远打算是什么？',
    practice:'你今天练了什么？',work:'今天几点下班的？',next:'那后来呢？',compare:'和上回比呢？',
    where:'那次在哪儿？',how:'你怎么知道的？',why:'为什么想做这个？',there:'你也在现场吗？',
    plan:'下次我们去哪儿？',reason:'为什么选这里？',mark:'上回我留了什么？',reply:'你当时怎么回我的？',
    goalPlan:'你的小目标是什么？',goalWhy:'练习为什么这么排？',goalResult:'上回练得怎么样？',
    preference:'你记得我喜欢在哪儿见面吗？',forget:'忘掉我的见面偏好',
    inside:'我更喜欢在室内见面。',outside:'我更喜欢在户外见面。'
  }
  const label=side=>side==='inside'?'室内':'户外'
  const sideOf=place=>['track','light','pier','plaza'].includes(place)?'outside':'inside'
  const clean=t=>t.trim().normalize('NFKC').replace(/[\s,]/g,'').replace(/[!~。?呀啊啦]+$/u,'')
  const questions=[
    ['goalPlan',/^(?:你)?(?:今天|这周)?(?:的)?小目标(?:是什么|呢|定了吗|怎么样)$|^(?:你)?(?:今天|这次|下次)练习怎么安排$/],
    ['goalWhy',/^(?:这次|今天)?练习为什么(?:这么排|改时间|改期|这么安排|换地方)(?:了)?$/],
    ['goalResult',/^(?:上次|上回)练(?:习)?得怎么样$|^(?:你的)?小目标(?:完成了吗|做到了吗)$/],
    ['practice',/^(?:你)?(?:今天|今日)(?:都)?练(?:习)?(?:了什么|什么|了吗|到第几回了|得怎么样)$/],
    ['work',/^(?:你)?今天(?:几点(?:下班|收工)(?:的|了)?|下班了吗|收工了吗|加班了吗|工作怎么样)$/],
    ['next',/^(?:那)?(?:后来呢|再后来呢|之后呢|然后呢|后来怎么样了|后来又做了什么)$/],
    ['compare',/^(?:(?:这次|这回)?(?:跟|和)(?:上回|上次|前一次)(?:比|相比)(?:呢|怎么样|有什么不同|如何)?|上次呢|上回呢)$/],
    ['where',/^(?:那|这)(?:次|回|时候)(?:是)?在哪[里儿](?:的|练的|做的)?$|^在哪[里儿](?:练的|做的)$/],
    ['reply',/^(?:那)?你(?:当时|那次)(?:是)?(?:怎么回我的|回了我什么|怎么回复我的|怎么回的|回了什么)$/],
    ['mineLine',/^(?:那)?我(?:在)?那条(?:动态|近况)?(?:下|下面)(?:说|写|留)了什么$/],
    ['how',/^(?:那)?(?:你)?(?:是)?(?:怎么知道的|从哪儿知道的|听谁说的|从哪儿听说的)$/],
    ['there',/^(?:那次|那天|当时)?你(?:也)?(?:在现场|亲眼看到|亲眼看见|在场)(?:了)?吗$/],
    ['why',/^(?:那)?(?:你)?(?:为什么|怎么)(?:会)?(?:这么想|这样想|想做这个|想这么做|想到这个的|想做这件事)(?:呢)?$/],
    ['plan',/^(?:那)?(?:下次|下回)(?:我们|咱们|你想约我|想约我|你想)?(?:一起)?(?:在)?去哪[儿里]?(?:见面|碰面|好|玩|呢)?$|^(?:我们|咱们)下次(?:去哪[儿里]?|在哪[儿里]?见面)(?:呢)?$/],
    ['reason',/^(?:那)?(?:你)?(?:为什么|怎么)(?:会)?(?:选|选了|想去|提议去|想约在|推荐)(?:这|那)(?:里|儿|个地方)(?:呢|见面)?$/],
    ['mark',/^(?:还记得)?(?:上次|上回)(?:我|咱们|我们)(?:选|画|留|写)(?:了|的|下了)什么(?:吗)?$/],
    ['preference',/^(?:你)?(?:还)?(?:记得|知道)?我(?:更)?喜欢在哪[里儿]?(?:见面|碰面)(?:吗)?$|^我的见面偏好(?:是什么|呢)$/],
    ['forget',/^(?:请)?(?:忘掉|忘了|删除|清除)(?:我(?:的)?)?见面偏好(?:吧)?$/]
  ]
  const placeWord=word=>word==='室内'?'inside':'outside'
  const privateKinds=['prefer','edit','preference','plan','reason','clarify']
  const visible=m=>m.localIndex==null||m.text!==removed&&m.text!==redacted
  function parse(text){
    if(typeof text!=='string'||!text.trim()||text.length>60)return
    if(text===removed)return {kind:'removed'}
    const t=clean(text)
    // 只有明确说出自己的长期偏好才计入。疑问句、转述、否定和临时要求都不算。
    if(!/[?？]/.test(text)){
      const info=/^我(?:更|还是|最|比较|一直|现在更)?喜欢(?:在)?(室内|户外|室外)(?:见面|碰面)$/.exec(t)
      if(info)return {kind:'prefer',side:placeWord(info[1])}
      const edit=/^(?:请)?把我的见面偏好改成(室内|户外|室外)$/.exec(t)
      if(edit)return {kind:'edit',side:placeWord(edit[1])}
    }
    if(/^(?:你)?(?:更|最)?喜欢(?:和|跟)谁(?:来往|交朋友|一起玩)$/.test(t))return {kind:'company'}
    if(/^(?:你|你的)?(?:长远打算|长期目标|生活手账)(?:是什么|怎么样了|呢)$/.test(t))return {kind:'collection'}
    if(/^(?:上回|上次)约的朋友(?:呢|见到了吗)$/.test(t))return {kind:'reunion'}
    for(const [kind,re] of questions)if(re.test(t))return {kind}
    if(/^(?:你|你的)?(?:今天|最近|现在)?(?:的)?心情(?:怎么样|如何|好吗|还好吗)(?:呢|呀)?$/.test(t))return {kind:'mood'}
    if(/^(?:你)?(?:最近|今天)?怎么调节心情(?:的|呢)?$/.test(t))return {kind:'coping'}
    if(/^(?:你)?最近(?:发了什么动态|在朋友圈聊了什么)(?:呢)?$/.test(t))return {kind:'sharedRecent'}
    if(/^(?:那条动态)?后来谁接话了(?:呢)?$/.test(t))return {kind:'sharedLater'}
    if(/^(?:你)?和谁最要好(?:呢)?$/.test(t))return {kind:'buddies'}
    if(/^(?:你们)?最近有聚会吗$/.test(t))return {kind:'gather'}
    const joint=/^你和([\p{Script=Han}·0-9]{2,8})有什么共同心愿(?:呢)?$/u.exec(t)
    if(joint)return {kind:'albumWish',name:joint[1]}
    if(/^(?:你们)?有什么共同心愿(?:呢)?$/.test(t))return {kind:'albumWish'}
    if(/^(?:你)?最近和朋友有什么往来(?:呢)?$/.test(t))return {kind:'giving'}
    if(/^(?:你)?还记得谁帮过你吗$/.test(t))return {kind:'thanks'}
    if(/^(?:你)?(?:最近|现在)?(?:在)?攒钱(?:想)?买什么(?:呢)?$|^你在攒什么(?:呢)?$/.test(t))return {kind:'saving'}
    if(/^(?:你|你的)?(?:职业理想|职业心愿)(?:是什么|呢)$/.test(t))return {kind:'ambition'}
    if(/^(?:你|你的)?(?:最近)?(?:工资|收入)(?:有变化吗|怎么样|有什么变化|变了吗)$/.test(t))return {kind:'earnings'}
    const heart=/^你[和跟]([\p{Script=Han}·0-9]{2,8}?)(?:最近)?相处得怎么样(?:了|呢)?$/u.exec(t)
    if(heart)return {kind:'feeling',name:heart[1]}
    const peer=/^([\p{Script=Han}·0-9]{2,8})最近(?:在)?(?:忙什么|做什么|怎么样|做了什么)(?:呢)?$/u.exec(t)
    if(peer&&!['我们','你们','咱们','大家','你自己'].includes(peer[1]))return {kind:'peer',name:peer[1]}
    // 传闻只能用来查证。必须有明确日期和问法，避免把邀请或单纯的陈述当作见面。
    const trip=/^(?:我?听说)?(你和|你跟)?([\p{Script=Han}·0-9]{2,8}?)(今天|昨天|前天)(一起)?去(?:了|过)?(?:哪[儿里]了|([\p{Script=Han}·]{2,8}?)(?:了)?(?:是真的吗|对吗|吗|么))$/u.exec(t)
    if(trip)return {kind:'trip',name:trip[2],days:['今天','昨天','前天'].indexOf(trip[3]),
      together:!!(trip[1]||trip[4]),site:trip[5],rumor:t.startsWith('听说')||t.startsWith('我听说')}
    if(/(?:我喜欢|我更喜欢|喜欢在|不喜欢|说喜欢|想在).*(?:室内|户外|室外).*(?:见面|碰面)/.test(t))return {kind:'clarify'}
  }
  function create(E,B){
    const R=E.residents,F=R.voice
    const place=id=>B.places[id].name
    const when=e=>E.stamp(e.at)
    function fact(id,e,now=e.at){
      const line=F.sentence(F.fact(id,e))
      return E.day(now)===E.day(e.at)?line:line.replace('今天','那天')
    }
    function topic(s,id,text){
      if(!R.known(s,id))return
      const q=parse(text)
      if((q?.kind==='mood'||q?.kind==='coping')&&!s.moods)return
      if(['sharedRecent','sharedLater'].includes(q?.kind)&&!s.chatter)return
      if(['buddies','gather','albumWish'].includes(q?.kind)&&!s.buddies)return
      if(['giving','thanks'].includes(q?.kind)&&!s.giving)return
      if(['saving','ambition','earnings'].includes(q?.kind)&&!s.career)return
      if(q?.kind==='feeling'&&!s.feelings)return
      if(q?.kind==='reunion'&&!s.outings?.promises)return
      if((q?.kind==='company'||q?.kind==='collection')&&!s.friendLife)return
      if(q?.kind.startsWith('goal')&&!s.actors[id].goal)return
      // 页边悄悄话已有自己的选项和后续。明确问留笔才转到见面手记。
      if(q?.kind==='mark'&&text.includes('上次我选了什么')&&s.actors[id].whisper)return
      return q
    }
    // 保留第三期对 chat 的普通回放。旧读档器只会读到占位文字，不会在通用聊天里带出原文。
    function check(s,c){
      if(c.text!==stub||c.online!==false||!topic(s,c.id,c.localTalk)||
        Object.keys(c).some(k=>!['type','id','time','text','online','localTalk'].includes(k)))
        throw Error('这句近况私聊无效。')
      return {text:stub,online:false,localTalk:c.localTalk.trim()}
    }
    function erase(s,a,coffee=false){
      if(!coffee)delete a.meetingTaste
      const ids=new Set()
      let affected=false
      for(let i=0;i<s.commands.length;i++){
        const c=s.commands[i]
        if(c.id!==a.id)continue
        if(coffee&&c.type==='cafe'&&(c.op==='set'&&c.value||
          c.op==='say'&&E.cafeMemory.intent(s,a.id,c.text)?.value))affected=true
        if(c.type!=='chat'||!c.localTalk)continue
        const kind=parse(c.localTalk).kind
        if(!coffee&&(kind==='prefer'||kind==='edit'))affected=true
        if(coffee&&kind!=='plan'&&kind!=='reason')continue
        if(!privateKinds.includes(kind)||!affected&&kind!=='clarify')continue
        ids.add(i)
        c.localTalk=removed
      }
      for(const m of a.messages)if(ids.has(m.localIndex)){
        m.text=m.role==='user'?removed:redacted
        delete m.focus
      }
      const pending=a.inbox.at(-1)?.localTalk
      if(pending&&ids.has(pending.index))a.inbox=[{localTalk:{kind:'removed',index:pending.index,asked:pending.asked}}]
    }
    function note(s,a,q){
      const old=a.meetingTaste
      const edit=q.kind==='edit'
      const count=edit?2:old?.side===q.side?Math.min(2,old.count+Number(old.at!==s.now)):1
      a.meetingTaste={at:s.now,side:q.side,count}
      const where=label(q.side)
      if(edit)return '好，改成'+where+'了。'+(a.date?'定好的约照旧。':'')
      if(count===1)return (old&&old.side!==q.side?'好，先放下以前的习惯。':'')+
        '想在'+where+'见面，对吗？我先记下这一次，等你下次再说。'
      return '记住了。以后地方合适的话，我会先挑'+where+'。'+(a.date?'已经约好的地点不变。':'')
    }
    function preference(a){
      const p=a.meetingTaste
      if(!p)return '我还不知道你喜欢在室内还是户外见面。'
      return p.count<2?'你提过一次'+label(p.side)+'，我还不确定是不是每次都想去。':
        '记得，你更喜欢在'+label(p.side)+'见面。要是想换，直接告诉我就好。'
    }
    function prefer(a,choices){
      const p=a.meetingTaste
      if(p?.count!==2)return
      // 不把原本免费的建议换成请客。可行地点先由原有日程与路程检查筛出。
      return choices.find(k=>sideOf(k)===p.side&&!B.shops.includes(k))
    }
    function reason(a,where){
      const p=a.meetingTaste
      if(!where||p?.count!==2)return ''
      if(sideOf(where)===p.side)return '你说过更喜欢在'+label(p.side)+'见面。'
      return '记得你喜欢'+label(p.side)+'。'+(p.side==='outside'&&a.intention?.sky==='雨'?'':'这回没找到合适的地方。')
    }
    const offered=v=>v?.phase==='offered'&&v.choices.length
    const current=(v,f)=>offered(v)&&f.at===v.at&&f.from===v.from&&f.place===v.choices[0]
    function proposal(s,a,q){
      const v=E.plans.view(s,a.id),explain=q.kind==='reason'
      const focus=offered(v)?{type:'plan',at:v.at,from:v.from,place:v.choices[0]}:undefined
      if(explain&&q.focus?.type==='plan'&&!current(v,q.focus))
        return {text:'刚才的提议已经变了。'+plan(s,a,v,false),focus}
      return {text:plan(s,a,v,explain),focus}
    }
    function plan(s,a,v,explain){
      const p=a.intention
      if(a.date){
        const date=a.date,here=place(date.place)
        return (explain?'这处是我们已经说好的。':'约好了，')+E.stamp(date.at)+'，'+here+'。'+
          (date.needsConfirmation?'出发前记得确认。':'')
      }
      if(v?.phase!=='offered'){
        const aim=R.view(s,a.id).aim
        return (v?.phase==='met'?'这一次我们正见着呢。':'')+(aim||'')+'下次去哪里还没定。'
      }
      const where=v.choices[0]
      if(!where)return '刚才想的时间和路程已经对不上了，等我再看看。'
      const spot=place(where)
      if(!explain)return E.stamp(v.at)+'，一起去'+spot+'怎么样？'+
        (v.prior||v.reason||'还没定下来，等你点头。')
      const why=reason(a,where)
      const weather=v.sky==='雨'&&!v.reason.includes('雨')?'那会儿有雨，想挑个能避雨的地方。':''
      const shelter=weather||v.reason
      const date=R.dates[a.id]
      if(why){
        const idea=where===date?.inside?date.idea:date?F.goal(a.id,where===date.place?0:1):''
        return why+shelter+'我先挑了'+spot+'。'+idea
      }
      if(a.id==='gpt'&&a.planMemory?.pick!=null){
        if(where==='track'&&a.planMemory.pick===0)
          return '上回你在路线图上标了起跑点。我想从那个点出发，在操场跑一圈，试试什么时候该换气。'
        if(where==='books'&&a.planMemory.pick===1)
          return '你把呼吸的拍子标在纸上了。'+shelter+'我想在大学图书馆把那页摊开，对一下起跑和收尾的节奏。'
      }
      if(!date)return (shelter||v.prior||v.source+'。')+v.quote
      const trigger=shelter||v.prior||when(p.cause)+'，'+fact(a.id,p.cause,s.now)
      if(where===date.inside)return trigger+date.idea
      if(where===date.place)return trigger+F.goal(a.id,0)
      return trigger+'大学图书馆能摊开纸笔。'+F.goal(a.id,1)
    }
    function latest(a,kind){
      const bucket=a.diary?.[kind]
      if(bucket?.visible)return bucket.recent
    }
    function entry(e,key){
      if(!e)return
      return {type:'entry',kind:e.kind,at:e.at,...(key?{key}:{})}
    }
    function anchor(s,a,q){
      if(q.kind==='post')return entry(R.story(s,a.id,Number(q.key.split('.r')[1]))?.resident,q.key)
      if(q.kind==='recent')return entry(latest(a,a.diary?.last))
      if(q.kind==='read'&&a.relations?.read)return {type:'peer',id:a.relations.read.id,at:a.relations.read.seen}
      if(q.kind==='aim'&&a.goal?.enabled)return {type:'practicePlan',at:a.goal.current?.at}
      if(q.kind==='aim'&&R.view(s,a.id).aim)return {type:'aim',at:a.lifeGoal.at}
    }
    function focus(a,now){
      const m=a.messages.at(-1)
      if(m?.role!=='assistant'||now-m.time>180)return
      if(m.residentRef)return {type:'reply',...m.residentRef}
      return m.focus
    }
    function find(s,a,f){
      if(f?.type==='practiceResult'&&a.goal?.last?.status==='done'&&a.goal.last.at===f.at)
        f={type:'entry',kind:'skill',at:f.at}
      if(f?.type!=='entry')return
      if(f.key)return R.story(s,a.id,f.at)?.resident
      const bucket=a.diary?.[f.kind]
      return [latest(a,f.kind),bucket?.previous].find(x=>x?.at===f.at)
    }
    function before(a,e){
      if(e.previous)return e.previous
      const bucket=a.diary?.[e.kind]
      if(bucket?.recent.at===e.at)return bucket.previous
    }
    const shift=e=>e.late?'比平时晚了 '+e.late+' 分钟':'准点'
    function compare(id,e,prev){
      if(!prev)return '我能说准的是'+when(e)+'这回。再前一次我就说不准了。'
      if(e.kind==='pay'){
        const same=E.clock(e.at)===E.clock(prev.at)&&prev.late===e.late
        const weather=x=>({晴:'天晴',多云:'多云',雨:'下雨'})[x]
        const sky=prev.sky===e.sky?'':'上回'+weather(prev.sky)+'，这回'+weather(e.sky)+'。'
        return (same?'两回都是 '+E.clock(e.at)+' 收工，'+(e.late?'都'+shift(e):'都很准时')+'。':
          '上回 '+E.clock(prev.at)+' 收工，'+shift(prev)+'。这回 '+E.clock(e.at)+'，'+shift(e)+'。')+sky
      }
      const spot=prev.spot&&e.spot?(prev.spot===e.spot?'两回都在'+e.spot+'。':'上回在'+prev.spot+'，这回换到了'+e.spot+'。'):''
      return '「'+F.practice(id)+'」上回是'+when(prev)+'，第 '+prev.number+' 回。这次是第 '+e.number+' 回。'+spot
    }
    function daily(s,a,q){
      const job=q.kind==='work',kind=job?'pay':'skill',e=latest(a,kind),day=E.day(q.asked)
      const prior=a.diary?.[kind]?.previous
      const hit=[e,prior].find(x=>x&&E.day(x.at)===day&&x.at<=q.asked)
      if(hit)return {text:when(hit)+'，'+fact(a.id,hit,s.now)+(job?(hit.late?shift(hit)+'。':'正好准点。'):hit.spot?'这回在'+hit.spot+'。':''),
        focus:entry(hit)}
      if(q.asked===s.now&&a.mode===(job?'work':'practice'))
        return {text:job?'还没收工呢，正在'+s.roster[a.id].job.replace(/^在/,'')+'。':'还在练「'+s.roster[a.id].goal+'」，这回还没结束。'}
      const last=e&&e.at<=q.asked?e:null
      const none=job?'那天我还说不准收工时间。':'那天还没有练完的记录。'
      return {text:(day===E.day(s.now)?none.replace('那天','今天'):none)+
        (last?'上一次是'+when(last)+'，'+fact(a.id,last,s.now):''),focus:entry(last)}
    }
    // 只查自己的同伴索引。姓名由玩家已认识的名册解析，绝不读取对方的工作和计划。
    const named=(s,name)=>s.ids.find(id=>s.roster[id].name===name&&R.known(s,id))
    function trip(s,a,q){
      const day=E.day(q.asked)-q.days
      const onDay=at=>at<=q.asked&&E.day(at)===day
      const us=['我们','咱们','你和我','我和你'].includes(q.name)
      const id=us?null:named(s,q.name)
      if(id===a.id){
        const events=['pay','skill'].flatMap(kind=>[latest(a,kind),a.diary?.[kind]?.previous])
          .filter(x=>x&&onDay(x.at)&&(x.spot||x.site)).sort((x,y)=>y.at-x.at)
        const hit=q.site?events.find(x=>(x.spot||x.site).endsWith(q.site)):events[0]
        if(!hit)return {text:q.site?'我去没去过那里，手头的记录还说不准。':'那天去了哪儿，我没记清。'}
        return {text:when(hit)+'，我在'+(hit.spot||hit.site)+(hit.kind==='pay'?'收了工。':'练过「'+F.practice(id)+'」。'),focus:entry(hit)}
      }
      const r=a.relations,contact=id&&r?.friends[id]
      const kept=a.planMemory&&{kind:'kept',at:a.planMemory.time,place:a.planMemory.place}
      const visit=id&&s.outings?.book.findLast(x=>x.promise&&x.ids.includes(a.id)&&x.ids.includes(id)&&onDay(x.at)&&x.end<=q.asked)
      const event=us?[r?.player?.last,kept,r?.player?.first].find(x=>x?.kind==='kept'&&onDay(x.at)):
        visit||(contact?.shared&&onDay(contact.at)?contact:null)
      const whenAsked=E.day(s.now)===day?'今天':'那天'
      if(!event)return {text:us?'我没找到咱们'+whenAsked+'赴约见面的记录，说不准。':q.rumor?
        '这件事我没法确认。我也不想把听说的当成真的。':'她'+whenAsked+'去了哪儿，我说不准。'}
      const site=place(event.place)
      const note=q.site&&!site.endsWith(q.site)?'你问的那个地方，我说不准。':
        visit?'那次聊的是「'+E.outings.story(visit.key).chapters[visit.chapter].title+'」。':
        q.together?'碰面归碰面，不能说是一起出发的。':''
      const again=q.focus?.type==='met'&&q.focus.id===id&&q.focus.at===event.at
      const saw=again&&note?'我见到她的地方是'+site+'。':
        '我能确认的是'+when(event)+'，'+(us?'咱们':'我和'+q.name)+'在'+site+'见了面。'
      return {text:saw+note,
        focus:us?undefined:{type:'met',id,at:event.at}}
    }
    function peer(s,a,name){
      if(name===s.roster[a.id].name){
        const e=latest(a,a.diary?.last)
        return {text:e?when(e)+'，'+fact(a.id,e,s.now):'我还没什么可以说的新进展。',focus:entry(e)}
      }
      const id=named(s,name)
      const r=a.relations,contact=id&&r?.friends[id],read=id&&(contact?.read||(r?.read?.id===id&&r.read))
      if(read)return {text: E.stamp(read.seen)+'，我读过'+name+'的近况。她写的是「'+fact(id,read)+'」'+
        '她现在在做什么，我就不知道了。',focus:{type:'peer',id,at:read.seen}}
      // 是否已经认识两人要看交谈发生时的状态，同一分钟稍后才认识的不能补算。
      if(contact?.shared)
        return {text:'我只知道'+when(contact)+'，在'+place(contact.place)+'和'+name+
          (contact.kind==='review'?'互看过草稿。':'碰过面。')+'她最近在忙什么，我不知道。',
          focus:{type:'met',id,at:contact.at}}
      return {text:'她最近在忙什么，我不知道。我没读到她的近况。',focus:{type:'unknown'}}
    }
    function why(s,a){
      const {aim,because}=R.view(s,a.id),g=a.lifeGoal
      if(!aim)return '我想'+s.roster[a.id].goal+'。还没想好下一步怎么走。'
      if(because==='sample'&&a.planMemory?.pick!=null){
        const pick=R.dates[a.id].choices[a.planMemory.pick]
        return '上回你选了「'+pick+'」。我想顺着这一笔试试看。'+aim
      }
      const review=a.relations?.review
      if(because==='review'&&review?.shared&&review.at<=g.at&&g.at-review.at<2*E.DAY){
        const idea=a.id==='qwen'?'画面上我舍得留一片水，题名却想挑准一个字。想回地方志里找找。':
          '看完有了个念头，'+aim
        return E.stamp(review.at)+'，我和'+s.roster[review.id].name+'互看过草稿。'+idea
      }
      const e=latest(a,g.kind)
      return (e?when(e)+'，'+fact(a.id,e,s.now):'')+F.thought(a.id)
    }
    const unclear='你指的是哪一次呀？可以问我今天练了什么，或从那条近况接着聊。'
    function follow(s,a,q){
      const f=q.focus
      if(q.kind==='reply'||q.kind==='mineLine'){
        if(!f?.key)return {text:'这会儿找不到那条留言了。能从原帖再问我一次吗？'}
        const m=R.receipt(s,a,'reply',f.key,f.no)||R.receipt(s,a,'mine',f.key,f.no)
        if(!m)return {text:'那条下面我还没收到你的留言，或是已经撤回了。'}
        const text=q.kind==='reply'?'我当时回的是「'+m.line+'」':m.text?'你写的是「'+m.text+'」':'那次你只发了图片。'
        return {text,ref:{key:f.key,no:m.no}}
      }
      if(!f)return {text:unclear}
      if(f.type==='practicePlan'&&f.at===a.goal?.current?.at&&a.goal?.current&&
          (q.kind==='next'||q.kind==='where')){
        const v=E.goals.view(s,a.id)
        return {text:'这回还没有练完。'+(q.kind==='next'?v.reason:v.goal),focus:f}
      }
      const result=a.goal?.last
      if(f.type==='practiceResult'&&result?.at===f.at){
        if(result.status==='missed')return {text:'那一回没练成。'+E.goals.view(s,a.id).goal}
        if(result.status==='review')return {text:'那是互看草稿后的收尾，没有多算一回练习。'}
        if(q.kind==='where')return {text:'那回是在'+place(result.place)+'。',focus:f}
      }
      if(f.type==='unknown')return {text:'我手里没有她的消息，没法替她说。'}
      if(f.type==='peer'||f.type==='met'){
        if(q.kind!=='how'&&q.kind!=='there')return {text:'我只知道前面说的那件事。再后来怎么样，我不知道。',focus:f}
        if(q.kind==='there'&&f.type==='peer')return {text:'我只读到了她写的那一段，不能说当时也在场。',focus:f}
        return {text:f.type==='peer'?E.stamp(f.at)+'，我和'+s.roster[f.id].name+'见面时读了她的动态。'+
          '是她自己写的。':'那会儿我也在。其他时候她去了哪里，我说不准。',focus:f}
      }
      const e=find(s,a,f)
      if(!e)return {text:unclear}
      if(q.kind==='compare')return {text:compare(a.id,e,before(a,e)),focus:f}
      if(q.kind==='where'){
        const home=e.practiceStep&&result?.at===e.at&&result.place==='home'
        return {text:home?'那回是在家里。':where(e),focus:f}
      }
      if(q.kind==='how'||q.kind==='there')return {text:'那是我自己'+(e.kind==='pay'?'上完的班。':'练过的。')+when(e)+'，'+fact(a.id,e,s.now),focus:f}
      // 只说约定问及的那件事之后，下一条能从本人日志确认的动作。无记录时区分打算与事实。
      const since=f.type==='practiceResult'&&result?.review?result.review.at:e.at
      const after=a.journal.find(item=>item.time>since&&item.time<=q.asked&&item.who.length===1&&
        item.who[0]===a.id&&(item.kind==='pay'||item.kind==='skill'))
      if(after){
        const bucket=a.diary[after.kind]
        const item=[bucket.recent,bucket.previous].find(x=>x?.at===after.time)
        if(item)return {text:'后来，'+when(item)+'，'+fact(a.id,item,s.now),focus:entry(item)}
      }
      const aim=a.goal?.enabled?E.goals.view(s,a.id).goal:R.view(s,a.id).aim
      return {text:'再往后还没有能说准的收工或练习记录。'+(aim?'接下来，'+aim:''),focus:f}
    }
    function where(e){
      if(e.spot||e.site)return '那回是在'+(e.spot||e.site)+'。'
      return e.kind==='pay'?'那一班的具体地点，我没有记下来。':'那一次的地点，我没记清。'
    }
    // 朋友圈答复只使用这条动态所附的工作或练习事实。不读私信、共同笔迹和见面偏好。
    function suggestions(row){
      const e=row.resident
      return [[lines.compare,compare(row.author,e,e.previous)]]
    }
    // 作为近况下的一句补充，原文及旧互动不重写；没有明显差异时不加尾句。
    function difference(e){
      const p=e.previous
      if(!p)return ''
      if(e.kind==='pay'&&e.late!==p.late)return e.late>p.late?
        '比上回晚收工了 '+(e.late-p.late)+' 分钟。':'比上回早收工了 '+(p.late-e.late)+' 分钟。'
      if(e.kind==='skill'){
        if(e.spot&&p.spot&&e.spot!==p.spot)return '上回在'+p.spot+'练，这回换了地方。'
        const span=E.day(e.at)-E.day(p.at)
        if(span>=3)return '翻了翻记录，离第 '+p.number+' 回已经过了 '+span+' 天。'
      }
      return ''
    }
    function publicReply(row,id,text){
      if(!row.resident)return
      const e=row.resident,t=clean(text)
      if(id===row.peer){
        if(/^(?:你|那你)(?:也)?(?:在现场|亲眼看到了|在场)吗$/.test(t))return '我是读了这条近况才知道的，不能说亲眼见过。'
        return
      }
      if(id!==row.author)return
      const q=parse(text)
      if(q?.kind==='trip'||q?.kind==='peer')return '这条只写了我当时在做的事。单凭这条，我没法确认那件事。'
      if(e.practiceStep&&q?.kind==='practice')return E.stamp(e.at)+'，我'+e.practiceStep+'。'
      if(e.practiceStep&&q?.kind.startsWith('goal'))return '这条说的是我当时做的那一步。接下来的安排，我们私下聊吧。'
      if(e.practiceStep&&q?.kind==='where'&&!e.spot)return '那次练习的地点，我没写在这条动态里。'
      if(/^(?:我|我上次|我当时|我那天|我这次|那次我)(?:也)?(?:在现场|在场|跟你一起|和你一起)吗$/.test(t))
        return '这条只记了我自己的事。你当时在不在，我说不准。'
      if(/^(?:这回|这次)?(?:怎么|为什么)(?:会)?(?:这么想|想做这个|有这个打算|这样想)$/.test(t))
        return F.sentence(F.fact(id,e))+F.thought(id)+F.goal(id,e.path)
      if(q?.kind==='compare')return compare(id,e,e.previous)
      if(q?.kind==='where')return where(e)
      if(/^(?:你)?(?:知道|记得)?我(?:的见面偏好|喜欢在哪[儿里]见面)(?:吗|是什么)?$/.test(t))
        return '我们私下说这个吧。'
    }
    function response(s,a,q){
      switch(q.kind){
        case 'reunion':return {text:E.outings.followUp(s,a.id)||'我这儿还没有自己再约的记录。'}
        case 'sharedRecent':case 'sharedLater':{
          const newer=q.kind==='sharedRecent',p=newer?s.chatter.posts.find(p=>p.author===a.id):E.chatter.context(s,a.id)
          if(!p)return {text:'最近还没有这样的动态。'}
          return {sharedKey:p.key,text:newer?E.stamp(p.time)+'，我发了这条。「'+p.text+'」':E.chatter.answer(s,p,a.id,true)}
        }
        case 'buddies':case 'gather':case 'albumWish':return {text:E.buddies.answer(s,a.id,q.kind,q.name)}
        case 'giving':case 'thanks':return {text:E.kindness.answer(s,a.id,q.kind==='thanks')}
        case 'saving':case 'ambition':case 'earnings':return {text:E.career.answer(s,a.id,q.kind)}
        case 'mood':return {text:E.moods.answer(s,a.id,false),focus:{type:'mood'}}
        case 'coping':return {text:E.moods.answer(s,a.id,true)}
        case 'feeling':return {text:E.feelings.answer(s,a.id,q.name)}
        case 'company':case 'collection':return {text:E.friendLife.reply(s,a.id,q.kind)}
        case 'goalPlan':case 'goalWhy':case 'goalResult':return E.goals.reply(s,a,q)
        case 'removed':return {text:redacted}
        case 'forget':return {text:'好，见面偏好已经清除了。'+(a.date?'已经约好的地点照旧。':'')}
        case 'edit':case 'prefer':return {text:note(s,a,q)}
        case 'preference':return {text:preference(a)}
        case 'clarify':return {text:'这句话我先不当成长期偏好。具体去哪里，我们可以每次再商量。'}
        case 'practice':case 'work':return daily(s,a,q)
        case 'trip':return trip(s,a,q)
        case 'peer':return peer(s,a,q.name)
        case 'mark':return {text:a.planMemory?E.plans.recall(a):'我还没有和你赴约留笔的记录，不能说你选过什么。'}
        case 'plan':case 'reason':return proposal(s,a,q)
        case 'why':{
          if(['practicePlan','practiceResult'].includes(q.focus?.type))return E.goals.reply(s,a,{...q,kind:'goalWhy'})
          if(q.focus?.key&&q.focus.type==='entry'){
            const e=find(s,a,q.focus)
            return {text:e?F.thought(a.id)+F.goal(a.id,e.path):'那一页我已经翻不到了。',focus:q.focus}
          }
          if(!q.focus||q.focus.type==='aim'&&q.focus.at!==a.lifeGoal?.at)return {text:unclear}
          if(!['entry','aim'].includes(q.focus.type))return {text:unclear}
          return {text:why(s,a),focus:{type:'aim',at:a.lifeGoal?.at}}
        }
        default:return follow(s,a,q)
      }
    }
    function message(s,a,text,role,index){
      E.message(a,s.now,text,role)
      const m=a.messages.at(-1)
      m.resident=true
      m.localIndex=index
      if(s.player.busy?.kind==='potluck'&&s.player.busy.id===a.id)m.table=true
      return m
    }
    function deliver(s,a,q){
      const result=response(s,a,q)
      const m=message(s,a,result.text,'assistant',q.index)
      if(result.focus)m.focus=result.focus
      if(result.ref)m.residentRef=result.ref
      if(result.sharedKey)m.sharedKey=result.sharedKey
    }
    function prepare(s,a,text){
      const kind=topic(s,a.id,text)
      if(!kind)return
      const q={...kind,asked:s.now,index:s.commands.length}
      const f=focus(a,s.now)
      if(q.kind==='reason'&&f?.type==='plan'||q.kind==='trip'&&f?.type==='met')q.focus=f
      if(q.kind==='goalWhy'&&['practicePlan','practiceResult'].includes(f?.type))q.focus=f
      if(f&&f.type!=='plan'&&['next','compare','where','how','there','why','reply','mineLine'].includes(q.kind))q.focus=f
      return q
    }
    function preview(s,a,text){
      const q=prepare(s,a,text)
      if(q)return response(s,{...a},q).text
    }
    function ask(s,a,c){
      const q=prepare(s,a,c.localTalk)
      if(q.kind==='forget'||q.kind==='edit')erase(s,a)
      message(s,a,c.localTalk,'user',q.index)
      if(a.mode==='sleep'){a.inbox=[{localTalk:q}];return '她睡了，醒来再回复'}
      deliver(s,a,q)
      return ''
    }
    function prompt(s,a){
      if(!R.known(s,a.id))return []
      const f=focus(a,s.now)
      if(!f)return []
      const last=parse(s.commands[a.messages.at(-1).localIndex]?.localTalk)?.kind
      if(f.type==='mood')return s.moods?.active?['你最近怎么调节心情？']:[]
      if(f.type==='practiceResult'){
        if(a.goal?.last?.at!==f.at||a.goal.last.status!=='done')return [lines.goalPlan]
        const list=[lines.goalWhy,lines.goalPlan]
        if(last!=='next'&&find(s,a,f))list.push(lines.next)
        return list
      }
      if(f.type==='practicePlan'){
        const list=[]
        if(a.goal?.current&&a.goal.current.at===f.at)list.push(lines.goalWhy)
        if(a.goal?.last)list.push(lines.goalResult)
        return list
      }
      if(f.type==='entry'){
        const e=find(s,a,f)
        if(!e)return []
        const choices=[]
        if(f.key&&R.receipt(s,a,'reply',f.key))choices.push(lines.reply)
        if(last!=='next')choices.push(lines.next)
        if(last!=='compare'&&before(a,e))choices.push(lines.compare)
        if(last!=='where'&&(e.spot||e.site||e.practiceStep&&a.goal?.last?.at===e.at))choices.push(lines.where)
        return choices.slice(0,3)
      }
      if(f.type==='peer'||f.type==='met'){
        if(last==='there')return []
        if(last==='how')return f.type==='peer'?[lines.there]:[]
        return [lines.how]
      }
      if(f.type==='aim'&&last!=='why')return [lines.why]
      if(f.type==='plan'&&current(E.plans.view(s,a.id),f)){
        if(last==='reason')return a.planMemory?[lines.mark]:[]
        return [lines.reason]
      }
      return []
    }
    return {stub,lines,label,topic,check,ask,deliver,prefer,reason,prompt,anchor,suggestions,difference,publicReply,visible,
      preview,forgetCafe:(s,a)=>erase(s,a,true)}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayConversation=create
})(globalThis)
