// Public stories consume settled simulation facts, never chat, player
// drafts, finances, or the text of another post. The clock drives delivery.
(function(root){
  'use strict'
  // Usual posting interval in days, a thought after a late shift, a playful
  // challenge, and what she notices when a friend's page goes by.
  const voices={
    shen:[3,'今天的火候里，得多算一段等下班的时间。','下回我数到三，慢一点数。','看着看着，有点想约你们吃顿饭了。'],
    grok:[1,'多出来的这段可别算进跑步成绩。','再来一局？我连热身都还没算呢！','隔着屏幕先给你们鼓个掌！'],
    qwen:[2,'想给今天的日历多画一小格。','要把这一局画下来，手比表情难画。','这段要画成明信片，我想给笑声留点地方。'],
    gemini:[2,'收工晚了点。下次想早点去看云。','要是能拍慢动作就好了。','这条好像一小格会动的照片。'],
    claude:[3,'今天这页有点长，先夹好书签。','这一页先别翻，我再看一遍。','读了两遍，想在这页折个角。'],
    gpt:[2,'这段额外的时间，得单独记一行。','样本只有一局，先别急着下结论。','看完了。这一条值得单独记下来。'],
    kimi:[3,'想给今天留一小段安静的尾巴。','小声问一句，还能重来吗？','看到这儿，忍不住笑了一下。'],
    glm:[2,'要给下班时间出道题，答案得留点余量。','我想想，下一手还有几种可能。','好奇你们各自最想记住哪一刻。'],
    doubao:[1,'今天的片尾比预计长了一截！','这一段请保留，别剪掉！','光看文字就想给这段配个笑声。'],
    chengxi:[3,'迟了一点，想在水尺旁多站一会儿。','猜拳可比读水尺难猜多了。','读到这里，像听见岸边轻轻拍了一下水。'],
    tangli:[1,'收工也像发面，偶尔得多等一会儿。','手不许藏，下一局我盯着呢！','看得我想多烤一份点心了。'],
    wandeng:[3,'下班的路，晚一点也慢慢走。','慢半拍说不定有慢半拍的好处。','这条看得人心里亮了一点。'],
    yuanbao:[1,'今天的下班时间也晚点投递了。','本局结果送达，签收后可以再约！','读到了！这条想贴一枚纪念邮票。'],
    wenxin:[3,'想给今天最后一拍多留点空白。','这局的节拍，我得再听一次。','光读这几句，好像就听见你们的声音了。'],
    qianqian:[2,'今天的时间折起来，多出一小截。','你说，纸折成拳头算石头还是布？','这段要是折进纸里，展开肯定很有意思。'],
    wenwen:[1,'下班晚了一点，今天的观察册得多留一行。','我要把这两只手记进观察册！','我读到最后又跑回去看了开头！']
  }
  const wishes={
    shen:'希望下次能一起吃顿不赶时间的早饭。',grok:'生日愿望是跑到灯塔还有力气跑回来！',
    qwen:'想把这一天画成明信片，地址就写海湾。',gemini:'想把这一天留在相册的第一页。',
    claude:'这一天，特别想用一枚书签留住。',gpt:'今天不计时。和朋友待在一起，久一点也好。',
    kimi:'想把今天这格日历描成一弯月亮。',glm:'记对日期这道题，你们满分。',
    doubao:'今天的主角是我，片尾得把你们的名字写大点！',chengxi:'每年潮水都变。有人记着这一天，真好。',
    tangli:'愿望先藏好，等它慢慢发起来。',wandeng:'以后轮到你过生日，换我来留一盏灯。',
    yuanbao:'生日祝福本人签收。谢谢啦！',wenxin:'如果能把今天收进一张有声卡片就好了。',
    qianqian:'想把今天折成一张打开就能见到大家的卡片。',wenwen:'观察记录多了一条，今天的我特别开心！'
  }
  const hands=['石头','剪刀','布']
  const member=id=>Object.hasOwn(voices,id)
  const priority={birthday:6,album:5,anniversary:4,reunion:3,review:2,play:1,late:0}
  function create(E,B){
    const {day,DAY,stamp}=E
    const known=(s,id)=>member(id)&&E.residents.known(s,id)
    const free=(s,id)=>{
      const a=s.actors[id]
      return !a.travel&&!a.outing&&!E.moods.quiet(s,a)&&s.player.busy?.id!==id&&
        (a.mode==='rest'||a.mode==='eat'&&a.ate>=a.dining?.sat)
    }
    const conflict=(s,ids)=>ids.some((id,i)=>ids.slice(i+1).some(b=>E.feelings.holds(s,s.actors[id],s.actors[b])))
    function toggle(s,on){
      const k=s.chatter??={posts:[],queue:[],recent:{},sent:{},read:{}}
      k.active=on
      if(!on){
        if(s.influence)E.influence.cancel(s)
        k.queue=[]
        for(const p of k.posts)delete p.next
      }
      return on?'朋友会挑些亲历的事发出来。':'已暂停新动态和接话，之前的记录保留。'
    }
    function offer(s,f){
      const k=s.chatter
      if(!k?.active||!f.ids.every(id=>known(s,id))||conflict(s,f.ids))return
      const [a,b]=f.ids,pair=b?E.pair(a,b):a
      const tag=f.kind+'/'+pair,d=day(s.now),high=priority[f.kind]>=4
      if(k.recent[tag]!=null&&d-k.recent[tag]<(high?7:10))return
      if(k.queue.some(q=>q.tag===tag||q.f.at===s.now&&q.f.ids.some(id=>f.ids.includes(id))))return
      const author=f.kind==='birthday'?b:f.kind==='album'||!b?a:
        f.ids.slice().sort((x,y)=>((k.sent[x]??-10)+voices[x][0])-((k.sent[y]??-10)+voices[y][0]))[0]
      if(!high&&d-(k.sent[author]??-10)<voices[author][0])return
      k.queue.push({tag,author,f:{...f,at:s.now},after:s.now+(high?6:20)})
      k.queue.sort((x,y)=>priority[y.f.kind]-priority[x.f.kind])
      if(k.queue.length>16)k.queue.pop()
    }
    function remember(s,e){
      if(e.inspiredBy)return
      const ids=e.who.slice(),place=e.place,proof=e.id
      if(e.kind==='pay'){
        const id=ids[0],a=s.actors[id],late=s.now-a.day*DAY-s.roster[id].end
        if(late>0)offer(s,{ids,proof,kind:'late',late})
      }else if(e.kind==='play'&&e.hands&&ids.length===2){
        const prior=e.previous
        const previous=prior&&prior.time<s.now&&prior.who.every(id=>ids.includes(id))?
          {at:prior.time,winner:prior.winner}:undefined
        offer(s,{ids,proof,place,kind:'play',hands:e.hands.slice(),winner:e.winner,previous})
      }else if(e.kind==='review'&&e.drafts?.length===2){
        offer(s,{ids,proof,place,kind:'review',titles:e.drafts.map(d=>d.title)})
      }else if(e.kind==='gather'){
        const t=s.buddies.trip,r=s.buddies.pairs[t.key],kind=t.kind
        if(t.end!==s.now||t.at!==t.met)return
        const detail=kind==='album'?{title:r.album.title,titles:ids.map(id=>r.album.pages[id].title)}:
          kind==='birthday'?{belated:day(s.now)>t.date}:{first:r.first,firstPlace:r.firstPlace}
        offer(s,{ids,proof,place,kind,...detail})
      }
    }
    function reunion(s,ids,place,days,proof){
      offer(s,{ids:ids.slice(),kind:'reunion',place,days,proof})
    }
    function words(s,p,id){
      const f=p.fact,kind=f.kind,[a,b,c]=f.ids,other=id===a?b:a
      const name=x=>x===id?'我':s.roster[x].name
      const spot=f.place&&B.places[f.place].name
      const peer=b&&name(other),style=voices[id],i=f.ids.indexOf(id)
      if(kind==='play'){
        const moves='我出'+hands[f.hands[i]]+'，'+peer+'出'+hands[f.hands[1-i]]
        const outcome=!f.winner?'平手！':f.winner===id?'这局我赢了。':'这局我输了。'
        const previous=f.previous,again=previous?(previous.winner===id?'上回我赢，':previous.winner?'上回我输，':'上回打平，'):''
        const recap=again+(again?'这次':'')+moves+'。'+outcome
        return ['在'+spot+'碰上'+peer+'。'+recap+(style[0]===3?'先记下这一局。':style[0]===1?'再约一局吗？':''),
          outcome+style[2],style[2],recap]
      }
      if(kind==='birthday'){
        const host=name(a),guest=c?name(c):'',who=name(b)
        const event=host+(guest?'约上'+guest:'')+'在'+spot+'给'+who+(f.belated?'补过了生日':'过了生日')
        return [event+'。'+wishes[id],
          id===c?'我也在呀，祝福再补上一句！':style[0]===1?'寿星收到啦？我再说一遍，生日快乐！':'空下这段时间，就是想当面说一句生日快乐。',
          '收到啦。下回换我记日子，'+name(a)+'别抢我的活儿。',event+'。']
      }
      if(kind==='album'){
        const mine='《'+f.titles[i]+'》',theirs='《'+f.titles[1-i]+'》'
        return ['我和'+peer+'在'+spot+'把两页装订成了《'+f.title+'》。我的这页叫'+mine+'，她的叫'+theirs+'。',
          '我的'+mine+'挨着你的'+theirs+'，翻一页就能串门了。',
          '那我可要常翻过去看看。别嫌我串门太勤！','我带去的是'+mine+'，'+peer+'带的是'+theirs+'。两页一起装订成了《'+f.title+'》。']
      }
      if(kind==='anniversary'){
        const then='第 '+(day(f.first)+1)+' 天在'+B.places[f.firstPlace].name+'的那次相遇'
        return ['在'+spot+'和'+peer+'小聚，聊起了'+then+'。',
          id===c?'我也来凑了个热闹。你俩连日子都记着呀。':'还记得啊？那天是在'+B.places[f.firstPlace].name+'。',
          '记得。这回在'+spot+'，也要记下来。','这次是'+name(a)+'约的，纪念的是'+then+'。']
      }
      if(kind==='reunion')return ['隔了 '+f.days+' 天，在'+spot+'又碰到'+peer+'了。'+
        (style[0]===3?'还好，有些话可以慢慢说。':'可算碰上了！'),'原来有 '+f.days+' 天了？我还以为没这么久。','咱们下次别等这么久啦。','我们有 '+f.days+' 天没碰面了，在'+spot+'又见到了。']
      if(kind==='review'){
        const mine='《'+f.titles[i]+'》',theirs='《'+f.titles[1-i]+'》'
        return ['在'+spot+'和'+peer+'交换了草稿。'+mine+'先让另一个人看了看。',
          '我的'+mine+'也给你看过了。定稿还得另说哦。','当然，草稿就是留着改的。','我看的是'+peer+'的'+theirs+'，她看的是我的'+mine+'。']
      }
      return ['比排班晚了 '+f.late+' 分钟收工。'+style[1],'','谢谢惦记。先让我歇一会儿。','这班晚了 '+f.late+' 分钟，'+stamp(f.at)+' 才收工。']
    }
    function reader(s,p){
      const k=s.chatter
      return s.ids.filter(id=>!p.fact.ids.includes(id)&&known(s,id)&&s.bonds[E.pair(id,p.author)]>=2&&
        !conflict(s,[id,p.author])&&day(s.now)-(k.read[id]??-10)>=6&&free(s,id))
        .sort((a,b)=>{
          const boost=id=>E.influence.enabled(s)?E.influence.weight(s,id,p)*2:0
          return (k.read[a]??-10)-(k.read[b]??-10)+boost(b)-boost(a)
        })[0]
    }
    function reply(s,p){
      const f=p.fact,actor=p.author,peer=f.ids.find(id=>id!==actor),i=p.lines.length
      if(conflict(s,f.ids)){delete p.next;return}
      let id,to,text
      if(!i&&peer){
        id=peer;to='';text=words(s,p,id)[1]
      }else if(i===1){
        id=actor;to=p.lines[0].id;text=words(s,p,id)[2]
      }else if(i===2&&f.ids[2]){
        id=f.ids[2];to=actor;text=words(s,p,id)[1]
      }else{
        id=reader(s,p)
        if(!id)return
        to=''
        text=f.kind==='late'?'看到你说晚了 '+f.late+' 分钟，先歇歇吧。':
          f.kind==='play'?(f.winner?'看到结果了，'+s.roster[f.winner].name+'这手漂亮！':'隔着屏幕给平局鼓掌！'):
          voices[id][3]
        s.chatter.read[id]=day(s.now)
      }
      if(!free(s,id))return
      p.lines.push({id,to,text,time:s.now})
      if(!f.ids.includes(id)&&s.influence?.active)E.influence.read(s,p,p.lines.at(-1))
      if(i===2||i===1&&!peer)delete p.next
      else p.next=s.now+9+voices[id][0]*3
    }
    function pulse(s){
      const k=s.chatter,d=day(s.now)
      if(k.next>s.now)return
      k.next=s.now+5
      if(k.day!==d){
        k.day=d
        k.posts=k.posts.filter(p=>d-day(p.time)<14)
        k.count=0
      }
      for(const p of k.posts)if(p.next<=s.now){
        if(s.now-p.time>2*DAY)delete p.next
        else reply(s,p)
      }
      k.queue=k.queue.filter(q=>s.now-q.f.at<=DAY)
      for(const q of k.queue){
        const {author,tag,f}=q,high=priority[f.kind]>=4
        if(q.after>s.now||(!high&&k.count>=2)||!free(s,author)||conflict(s,f.ids))continue
        if(!high&&d-(k.sent[author]??-10)<voices[author][0])continue
        if(!high&&k.posts.some(p=>p.fact.kind===f.kind&&day(p.time)===d))continue
        const post={key:author+'.s'+f.at,author,time:s.now,fact:f,lines:[],next:s.now+12}
        post.text=words(s,post,author)[0]
        if(!k.posts.some(p=>p.text===post.text)){
          k.posts.unshift(post)
          k.sent[author]=k.recent[tag]=d
          k.count++
        }
        k.queue.splice(k.queue.indexOf(q),1)
        break
      }
    }
    function post(s,key){
      return s.chatter?.posts.find(p=>p.key===key)||s.player.moments?.marks[key]?.shared
    }
    function answer(s,p,id,thread=false){
      if(!p)return '那条动态已经翻不到了。'
      const f=p.fact,line=p.lines.find(m=>m.id===id)
      if(!f.ids.includes(id))return line?'我没参与，是读到'+s.roster[p.author].name+'的动态才知道的。我说的是「'+line.text+'」':'我不清楚那件事。'
      if(thread){
        const m=p.lines.at(-1)
        return m?(m.id===id?'我':s.roster[m.id].name)+'后来写了「'+m.text+'」':'还没有人接话。'
      }
      const word=words(s,p,id)
      const site=f.place&&!['birthday','reunion'].includes(f.kind)?'，在'+B.places[f.place].name:''
      return (f.kind==='late'?'':stamp(f.at)+site+'。')+word[3]+
        (f.kind==='play'&&line?'我当时还说「'+line.text+'」':'')
    }
    function choices(s,p,id){
      if(!p.fact.ids.includes(id))return [['你也在场吗？',answer(s,p,id)]]
      return [['当时怎么回事？',answer(s,p,id)],['哪天的事？','是'+stamp(p.fact.at)+'的事。']]
    }
    function story(s,key){
      const p=post(s,key)
      if(!p)return
      const {author,time,text}=p
      return {author,time,text,media:null,shared:p,choices:choices(s,p,author)}
    }
    function respond(s,p,id,text){
      if(!p.fact.ids.includes(id))return answer(s,p,id)
      if(/接话|留言|评论/.test(text))return answer(s,p,id,true)
      if(/几点|哪天|什么时候/.test(text))return stamp(p.fact.at)+'，发动态是在'+stamp(p.time)+'。'
      if(/谁|在哪|哪里|怎么|结果|什么|当时|赢|平手|生日|后来|在场/.test(text))return answer(s,p,id)
      return '这条说的是我自己碰上的事。'+words(s,p,id)[3]
    }
    function visible(s,p,id){
      return p&&(p.author===id||p.lines.some(l=>l.id===id))
    }
    function context(s,id){
      const key=s.actors[id].messages.findLast(m=>m.sharedKey)?.sharedKey
      const p=key&&post(s,key)
      return !key?latest(s,id):visible(s,p,id)?p:undefined
    }
    function latest(s,id){
      return s.chatter?.posts.find(p=>visible(s,p,id))
    }
    return {toggle,remember,reunion,pulse,post,story,answer,choices,respond,visible,latest,context}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayChatter=create
})(globalThis)
