// 个人经历、与谁有过交集、此刻的打算分开记。没有全镇共享的私聊记录。
(function(root){
  'use strict'
  const lib=typeof module==='object'?require('./resident-voices.js'):root.BayResidentVoices
  const own=(o,k)=>Object.hasOwn(o,k)
  const questions={
    recent:'最近忙了些什么？',aim:'接下来你想做什么？',friend:'最近和谁碰过面？',
    together:'还记得我们一起做过什么吗？',first:'我们最早一起做过什么？',read:'你读过谁的近况？',
    reply:'我在你那儿留过什么言？',mine:'你在我的动态下说过什么？',
    reaction:'跟朋友来往时，最近有什么心事？',mutual:'最近谁介绍你认识了新朋友？',socialLife:'最近和朋友相处得怎么样？',
    clubExit:'上次为什么退出小圈子？',club:'你最近在什么小圈子里？',inspired:'读了这条，你也想试试吗？',sharedPost:'这条动态里，你也在场吗？',sharedThread:'那条动态后来还有谁接话？',
    post:'说说这条近况吧。',comment:'我在这条动态下留了什么？'
  }
  const clean=text=>text.trim().normalize('NFKC').replace(/[?。!~]+$/u,'')
  const topics=Object.fromEntries(Object.entries(questions).map(([key,text])=>[clean(text),key]))
  Object.assign(topics,{'你最近忙什么':'recent','你最近在忙什么':'recent','最近在忙什么':'recent',
    '你接下来想做什么':'aim','你下一步想做什么':'aim','你最近见过谁':'friend',
    '我们一起做过什么':'together','你看过谁的动态':'read','你还记得我的留言吗':'reply',
    '我在你动态下留了什么':'reply','你看过我发的朋友圈吗':'mine'})
  const limits={peers:6,posts:8,mail:8}
  const keep=(o,n)=>{const keys=Object.keys(o);if(keys.length>n)delete o[keys[0]]}
  function create(E,B,roll,choose){
    const voice=lib.create(E.clock,roll,choose)
    const {day,DAY,stamp}=E
    const livesHere=(s,id)=>typeof id==='string'&&own(lib.people,id)&&!!(s.timeline&&s.tailoring&&
      s.actors[id]&&!s.roster[id].custom)
    const known=(s,id)=>livesHere(s,id)&&!!s.player.look&&E.presence.known(s,id)
    const extra=id=>typeof id==='string'&&own(lib.dates,id)
    const loc=k=>B.places[k].name
    const keyOf=(id,event)=>id+'.r'+event.at
    const latest=a=>a.diary?.[a.diary.last]?.recent
    const links=a=>a.relations??={friends:{}}
    // 未认识玩家时也会积累自己的经历。个人总数和相识后的可见次数分开。
    function complete(s,a,kind){
      const at=s.now,id=a.id,job=kind==='pay'
      if(a.next!==at||(job?a.mode!=='work'||!a.worked:a.mode!=='practice'||!a.practiced))return
      const diary=a.diary??={posts:{}}
      const bucket=diary[kind]??={first:at,count:0,visible:0}
      if(bucket.recent?.at>=at)return
      const previous=bucket.visible?bucket.recent:undefined
      const event={at,kind,sky:E.weather(s,at)}
      if(job){
        event.late=Math.max(0,at-a.day*DAY-s.roster[id].end)
        if(E.city.venues[a.place]&&!B.places[a.place].private)event.site=loc(a.place)
      }
      else{
        event.number=a.skill
        if(E.city.venues[a.place])event.spot=loc(a.place)
      }
      bucket.count++
      bucket.recent=event
      diary.last=kind
      // 一次真实会面选定的方向优先于职业惯例。这里不读取私聊或口味。
      const outsidePractice=['gpt','grok','gemini','qwen','doubao','chengxi','wenwen'].includes(id)
      const review=a.relations?.review
      const sample=extra(id)&&a.planMemory?.pick!=null
      const study=extra(id)&&review&&at-review.at<2*DAY&&(!sample||review.at>a.planMemory.marked)
      const path=study?1:sample?a.planMemory.pick:job===outsidePractice?1:0
      a.lifeGoal={at,kind,path,reason:study?(review.shared?'review':'personal'):sample?'sample':kind}
      if(!known(s,id))return
      bucket.visible++
      if(previous)bucket.previous=previous
      // 认识的当天先留给自我介绍。此后同一天至多一条，能换题时不连发相同内容。
      const last=diary.posts[diary.published]
      if(day(at)<=day(s.player.contacts[id].since)||last&&
        (day(at)===day(last.at)||last.kind===kind&&at-last.at<2*DAY))return
      const page={...event,path}
      // 只附上同一人上一次亲历的公开事实，不把私聊、选择或朋友圈正文串进下一页。
      if(previous)page.previous=previous
      // 同一作息下可能连续几次准点收工。表达适配器不参与发帖决策。
      if(job){
        const signature=voice.workKey(id,page)
        if(Object.values(diary.posts).some(p=>p.kind==='pay'&&day(at)-day(p.at)<7&&voice.workKey(id,p)===signature))return
      }
      diary.published=at
      diary.posts[at]=page
      keep(diary.posts,limits.posts)
    }
    function shared(s,a,kind){
      const at=s.now
      let event
      if(kind==='kept'&&a.mode==='wait'&&a.kept)event={at,kind,place:a.place}
      if(kind==='lesson'&&a.guided&&a.mode==='coach')event={at,kind}
      if(kind==='potluck'&&s.player.contacts[a.id].supper?.at===at)
        event={at,kind,dish:E.potluck.memory(s,a.id,true).dish}
      if(!event)return
      const r=links(a)
      if(r.player?.last.at===at&&r.player.last.kind===kind)return
      r.player={first:r.player?.first||event,last:event,count:(r.player?.count||0)+1}
    }
    function pair(s,e){
      const [left,right]=e.who
      if(e.who.length!==2||left===right||!livesHere(s,left)||!livesHere(s,right)||!E.city.venues[e.place])return
      const both=[s.actors[left],s.actors[right]]
      if(both.some(a=>a.travel||a.place!==e.place))return
      const shared=known(s,left)&&known(s,right)
      const before=both[0].relations?.friends[right]
      if(before?.at===e.time&&before.kind===e.kind)return
      for(const [a,b] of [both,[both[1],both[0]]]){
        const r=links(a),prior=r.friends[b.id]
        delete r.friends[b.id]
        r.friends[b.id]={at:e.time,place:e.place,kind:e.kind,count:(prior?.count||0)+1,shared}
        if(prior?.read)r.friends[b.id].read=prior.read
        if(e.kind==='review')r.review={id:b.id,at:e.time,shared}
        if(shared)r.last=b.id
        keep(r.friends,limits.peers)
        if(r.last&&!r.friends[r.last])delete r.last
      }
      if(!shared)return
      // 只在有真实交谈或互评的现场，挑一份已经公开的近况一起看。只记读到的那一条。
      for(const [author,reader] of [both,[both[1],both[0]]]){
        const page=author.diary?.posts[author.diary.published]
        const r=links(reader)
        if(!page||page.peer||page.at>=e.time||e.time-page.at>DAY||
          r.read&&day(r.read.seen)===day(e.time))continue
        page.peer=reader.id
        page.peerTime=e.time
        r.read={id:author.id,at:page.at,kind:page.kind,seen:e.time}
        if(page.number!=null)r.read.number=page.number
        r.friends[author.id].read=r.read
        break
      }
    }
    function remember(s,e){
      if(!s.timeline||!s.tailoring||e.time!==s.now)return
      if(e.kind==='meet'||e.kind==='review')return pair(s,e)
      const id=e.who[0]
      if(e.who.length!==1||!livesHere(s,id))return
      const a=s.actors[id]
      if(e.kind==='skill'||e.kind==='pay')complete(s,a,e.kind)
      else if(known(s,id))shared(s,a,e.kind)
    }
    function story(s,id,at){
      if(!known(s,id)||at>s.now)return
      const key=id+'.r'+at
      const event=s.actors[id].diary?.posts[at]||s.player.moments?.marks[key]?.resident
      if(!event||event.at!==at||event.at<s.player.contacts[id].since)return
      const row={key,author:id,time:at,media:null,...voice.post(id,event),resident:event}
      if(E.conversation)row.choices.push(...E.conversation.suggestions(row))
      if(event.peer&&known(s,event.peer)&&event.peerTime<=s.now){
        row.peer=event.peer
        row.peerTime=event.peerTime
        row.comment=voice.comment(event.peer,id,event)
      }
      return row
    }
    function recent(s,id){
      if(!known(s,id))return []
      return Object.values(s.actors[id].diary?.posts||{}).filter(e=>day(s.now)-day(e.at)<7).map(e=>keyOf(id,e))
    }
    function respond(s,row,id,text){
      if(!row.resident)return
      if(id===row.peer)return '我读到的是这句。「'+voice.sentence(voice.fact(row.author,row.resident))+'」'
      if(id!==row.author)return
      if(/下次|下回|打算|接下来|想做/.test(text))return row.choices[1][1]
      if(/天气|下雨|晴天/.test(text))return '发这条的时候，镇上的天气是'+row.resident.sky+'。'
      if(/在哪|哪里/.test(text)&&row.resident.spot)return '这次是在'+row.resident.spot+'。'
      if(/哪天|几点|时间/.test(text))return '那是'+stamp(row.resident.at)+'。'
      if(/几|收工|练/.test(text))return row.choices[0][1]
      return lib.people[id].thought
    }
    // 不另存玩家原话。键指向朋友圈的原始留言，到投递时间后才能从这个索引读到。
    function index(s,id,key,no,at){
      if(!known(s,id))return
      const mail=s.actors[id].residentMail??=[]
      if(mail.some(x=>x.no===no&&x.key===key))return
      mail.push({key,no,at})
      if(mail.length>limits.mail)mail.shift()
    }
    function receipt(s,a,kind,key,no){
      const feed=s.player.moments
      if(!feed)return
      const target=key&&kind!=='mine'?feed.marks[key]?.comments.filter(c=>c.reply?.id===a.id).map(c=>({key,no:c.no,at:c.reply.time})):a.residentMail
      let hit
      for(const x of target||[]){
        if(key&&x.key!==key||no!=null&&x.no!==no)continue
        const mine=x.key.startsWith('player.p')&&Number(x.key.slice(8))===x.no
        if(mine!==(kind==='mine')||x.at>s.now||hit&&(hit.at>x.at||hit.at===x.at&&hit.no>x.no))continue
        const m=mine?feed.mine[x.key]:feed.marks[x.key]?.comments.find(c=>c.no===x.no)
        const reply=mine?m?.comments.find(c=>c.id===a.id):m?.reply
        if(reply?.id===a.id&&reply.time===x.at)hit={...x,text:m.text,line:reply.text}
      }
      return hit
    }
    function retract(s,key,no){
      for(const id of s.ids){
        const a=s.actors[id]
        const matches=x=>x?.key===key&&(no==null||x.no===no)
        if(a.residentMail){
          a.residentMail=a.residentMail.filter(x=>!matches(x))
          if(!a.residentMail.length)delete a.residentMail
        }
        for(const m of a.messages)if(matches(m.residentRef)){
          m.text='（这条朋友圈互动已删除）'
          delete m.residentRef
        }
      }
    }
    function sharedLine(s,a,first=false){
      const r=a.relations?.player,e=first?r?.first:r?.last
      if(!e)return '还没有一起赴约、练习或吃完家常饭的记录。'
      if(e.kind==='kept'&&a.planMemory?.time===e.at)return E.plans.recall(a)
      const line=e.kind==='kept'?'我们在'+loc(e.place)+'见了面。':e.kind==='potluck'?
        '我们一起吃了'+e.dish+'。':'我们一起'+s.roster[a.id].lesson+'。'
      return stamp(e.at)+'，'+line
    }
    function friendLine(s,a){
      const r=a.relations,b=r?.last,e=r?.friends[b]
      if(!e||!known(s,b))return '最近没有能说起的共同见面记录。'
      return stamp(e.at)+'，我和'+s.roster[b].name+'在'+loc(e.place)+(e.kind==='review'?'互相看了草稿。':'碰过面。')
    }
    function view(s,id){
      if(!known(s,id))return
      const a=s.actors[id],r=a.relations
      const e=a.diary?.[a.diary.last]?.visible?latest(a):undefined,g=e&&a.lifeGoal
      const source=a.diary?.posts[a.diary.published]
      return {id,goal:s.roster[id].goal,activity:e?stamp(e.at)+'，'+voice.sentence(voice.fact(id,e)):'',kind:e?.kind,
        aim:g?voice.goal(id,g.path):'',because:g?.reason,work:a.diary?.pay?.visible||0,practice:a.diary?.skill?.visible||0,
        friend:r?.last?friendLine(s,a):'',shared:r?.player?sharedLine(s,a):'',sharedCount:r?.player?.count||0,at:e?.at,
        reply:!!receipt(s,a,'reply'),mine:!!receipt(s,a,'mine'),
        post:source?keyOf(id,source):undefined,read:r?.read?stamp(r.read.seen)+'，我读到'+s.roster[r.read.id].name+
          '的近况。「'+voice.sentence(voice.fact(r.read.id,r.read))+'」':''}
    }
    function topic(s,id,text,key){
      if(!known(s,id)||typeof text!=='string'||text.length>48)return
      const line=clean(text)
      if(s.memoir&&key===undefined){
        for(const peer of s.ids){
          if(peer===id||!known(s,peer))continue
          const name=s.roster[peer].name
          if(line==='你和'+name+'最近聊起什么往事'||line==='你和'+name+'有什么共同回忆')return {kind:'sharedPast',peer}
          if(line==='还记得'+name+'第一次帮你吗')return {kind:'firstAid',peer}
          if(line==='你和'+name+'闹过别扭吗')return {kind:'settledPast',peer}
        }
      }
      if(s.reputation&&key===undefined){
        const peer=s.ids.find(x=>x!==id&&known(s,x)&&E.influence.favourite(x)&&
          ['你怎么看'+s.roster[x].name,'你信任'+s.roster[x].name+'吗'].includes(line))
        if(peer)return {kind:'opinion',peer}
      }
      if(!own(topics,line))return
      const kind=topics[line]
      if(kind==='mutual'||kind==='socialLife'||kind==='reaction')return s.network&&key===undefined?{kind}:undefined
      if(kind==='clubExit')return s.clubs?.left[id]&&key===undefined?{kind}:undefined
      if(kind==='club')return s.clubs&&key===undefined?{kind}:undefined
      if(kind==='inspired'){
        const q=typeof key==='string'?E.influence.find(s,key):key===undefined&&s.influence?.book.find(x=>x.ids[0]===id)
        if(q&&q.ids[0]===id)return {kind,key:q.source}
        return
      }
      if(kind==='sharedPost'||kind==='sharedThread'){
        const p=key===undefined?E.chatter.context(s,id):typeof key==='string'&&E.chatter.post(s,key)
        if(!E.chatter.visible(s,p,id))return
        return {kind,key:p.key}
      }
      if(kind==='post'||kind==='comment'){
        if(typeof key!=='string'||!key.startsWith(id+'.r')||!E.moments.view(s,key))return
        return {kind,key}
      }
      if(key===undefined)return {kind}
    }
    function response(s,a,q){
      const id=a.id,v=view(s,id)
      if(['sharedPast','firstAid','settledPast'].includes(q.kind))return {text:E.memoir.answer(s,id,q.peer,q.kind)}
      if(q.kind==='opinion')return {text:E.reputation.answer(s,id,q.peer)}
      if(q.kind==='mutual'||q.kind==='socialLife'||q.kind==='reaction')return {text:E.network.answer(s,id,q.kind)}
      if(q.kind==='clubExit')return {text:E.clubs.exitReply(s,id)}
      if(q.kind==='club')return {text:E.clubs.answer(s,id)}
      if(q.kind==='inspired')return {text:E.influence.answer(s,E.influence.find(s,q.key))}
      if(q.kind==='sharedPost'||q.kind==='sharedThread')
        return {text:E.chatter.answer(s,E.chatter.post(s,q.key),id,q.kind==='sharedThread')+
          (q.kind==='sharedPost'?E.influence.authorReply(s,q.key,id):'')}
      if(q.kind==='recent')return {text:v.activity||'认识以后还没有做完一班工作或一次练习。'}
      if(q.kind==='aim'&&a.goal?.enabled)return E.goals.reply(s,a,{kind:'goalPlan'})
      if(q.kind==='aim')return {text:v.aim||'我想'+v.goal+'，下一步还没想好。'}
      if(q.kind==='friend')return {text:friendLine(s,a)}
      if(q.kind==='together'||q.kind==='first')return {text:sharedLine(s,a,q.kind==='first')}
      if(q.kind==='read')return {text:v.read||'还没和朋友一起读过近况呢。'}
      if(q.kind==='post'){
        const row=story(s,id,Number(q.key.split('.r')[1]))
        return {text:row?stamp(row.time)+'，'+voice.sentence(voice.fact(id,row.resident))+'那时'+row.choices[1][1]:'那条近况已经翻不到了。'}
      }
      const ref=receipt(s,a,q.kind,q.key)
      if(!ref)return {text:q.kind==='mine'?'我还没有能翻到的回帖。':'我这边还没有能翻到的留言。'}
      return {text:(ref.text?'你写的是「'+ref.text+'」':'那次你发了张图。')+' 我当时回你「'+ref.line+'」',
        ref:{key:ref.key,no:ref.no}}
    }
    function message(s,a,text,role){
      E.message(a,s.now,text,role)
      const m=a.messages.at(-1)
      m.resident=true
      if(s.player.busy?.kind==='potluck'&&s.player.busy.id===a.id)m.table=true
      return m
    }
    function deliver(s,a,q){
      const {text,ref}=response(s,a,q)
      const m=message(s,a,text,'assistant')
      if(ref)m.residentRef=ref
      if(q.kind==='inspired'||q.kind==='sharedPost'||q.kind==='sharedThread')m.sharedKey=q.key
      const focus=E.conversation?.anchor(s,a,q)
      if(focus)m.focus=focus
    }
    function check(s,input){
      const q=topic(s,input.id,input.text,input.key)
      if(!q||Object.keys(input).some(k=>!['id','type','time','text',...(q.key?['key']:[])].includes(k)))
        throw Error('找不到能和她接着聊的这条近况。')
      return {text:input.text.trim(),...(q.key?{key:q.key}:{})}
    }
    function ask(s,a,c){
      const q=topic(s,a.id,c.text,c.key)
      message(s,a,c.text,'user')
      if(a.mode==='sleep'){a.inbox=[{resident:q}];return '她睡了，醒来再回复'}
      deliver(s,a,q)
      return ''
    }
    return {known,extra,voice,dates:lib.dates,questions,limits,remember,story,recent,respond,index,receipt,retract,view,topic,response,check,ask,deliver}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayResidents=create
})(globalThis)
