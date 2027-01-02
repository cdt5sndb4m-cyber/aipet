// Only settled, public world events enter these indexes. Never consult the
// player's private timeline, draft messages, choices or unread posts.
(function(root){
  'use strict'
  // Personal collection, social inclination, favourite setting, first-person reason.
  const profiles={
    shen:['出港前的两份早餐','regular','canteen','我喜欢跟能坐下来慢慢吃完一顿饭的人说话。'],
    grok:['从操场跑到灯塔','explore','track','换个人并肩跑，才知道哪段路得慢下来。'],
    qwen:['海风吹过两张明信片','review','pier','我想找个肯看第二眼的人，挑出我画漏的细节。'],
    gemini:['两面天空的云册','explore','light','同一片云，每个人看出的形状都不同呀。'],
    claude:['从书页到窗边的午后','regular','books','多碰几次面，我才敢把页边的小字念出来。'],
    gpt:['秒针走过的两条跑道','review','track','有人肯跟我对一遍记录，比独自再计一次时有用。'],
    kimi:['窗里窗外的月相簿','regular','light','熟悉的人在旁边，安静一会儿也很好。'],
    glm:['一套随身带的入门题','review','books','我喜欢把草稿摊开，听听别人卡在哪一步。'],
    doubao:['城里城外的脚步声','explore','plaza','我想多认识几个人，每个人走路都有自己的拍子！'],
    chengxi:['潮水退去的两张图','review','pier','我想让另一双眼睛帮我看看，潮线有没有画偏。'],
    tangli:['从早班到广场的面包簿','explore','cafe','新来的客人总能提醒我一种没想到的吃法。'],
    wandeng:['从码头到灯塔的夜路','regular','pier','和常走这段路的人多聊几回，才知道哪儿还缺盏灯。'],
    yuanbao:['邮袋里的两种钟声','explore','plaza','多听一个人的故事，就多一个想寄信的地方。'],
    wenxin:['钟声落进檐下雨','regular','books','有些声音，第二次一起听才听得清。'],
    qianqian:['折进扇穗的一条老街','review','books','我想把纸样递出去，看别人会从哪一道折痕展开。'],
    wenwen:['潮边的小小观察册','explore','pier','多一个人帮我找，说不定就能发现一颗小海星！']
  }
  const tasks={regular:'和同一个朋友在不同日子碰面',review:'与朋友当面互看一次草稿',explore:'与三位不同的朋友碰面'}
  const kinds=['regular','review','explore']
  const eligible=id=>Object.hasOwn(profiles,id)
  const fresh=()=>({peers:{},volume:1,works:{},visitors:{}})
  const task=(id,row)=>kinds[(kinds.indexOf(profiles[id][1])+row.volume-1)%3]
  function create(E,B){
    const {day,stamp}=E
    function check(s,c){
      const heart=c.op==='feel'||c.op==='calm'
      const reach=c.op==='reach'||c.op==='quiet'
      const mood=c.op==='mood'||c.op==='steady'
      const career=c.op==='career'||c.op==='hold'
      const giving=c.op==='giving'||c.op==='suspend'
      const buddies=c.op==='buddies'||c.op==='freeze'
      const share=c.op==='shareDay'||c.op==='quietDay'
      const plans=c.op==='inspire'||c.op==='pauseIdeas'
      const clubs=c.op==='clubs'||c.op==='pauseClubs'
      const network=c.op==='connectFriends'||c.op==='pauseNetwork'
      const opinions=c.op==='opinions'||c.op==='pauseOpinions'
      const memoir=c.op==='memoir'||c.op==='pauseMemoir'
      const valid=memoir?s.buddies?.active&&(c.op==='memoir')!==!!s.memoir?.active:
        opinions?E.network.enabled(s)&&(c.op==='opinions')!==!!s.reputation?.active:
        network?s.clubs?.active&&(c.op==='connectFriends')!==!!s.network?.active:
        clubs?(c.op==='clubs')!==!!s.clubs?.active:
        plans?s.chatter?.active&&(c.op==='inspire')!==!!s.influence?.active:
        share?(c.op==='shareDay')!==!!s.chatter?.active:
        buddies?(c.op==='buddies')!==!!s.buddies?.active:
        giving?(c.op==='giving')!==!!s.giving?.active:
        career?(c.op==='career')!==!!s.career?.active:
        mood?(c.op==='mood')!==!!s.moods?.active:
        reach?(c.op==='reach')!==!!s.checkIns?.active&&(!s.checkIns||E.feelings.enabled(s)):
        heart?s.friendLife?.active&&(c.op==='feel')!==!!s.feelings?.active:
        ['start','pause'].includes(c.op)&&(c.op==='start')!==!!s.friendLife?.active
      if(!E.residents.known(s,c.id)||!eligible(c.id)||!valid||
         Object.keys(c).some(k=>!['type','id','op','time'].includes(k)))throw Error('请在朋友近况中确认当前的生活手账状态。')
      return c.op
    }
    function apply(s,c){
      if(c.op==='memoir'||c.op==='pauseMemoir')return E.memoir.toggle(s,c.op==='memoir')
      if(c.op==='opinions'||c.op==='pauseOpinions')return E.reputation.toggle(s,c.op==='opinions')
      if(c.op==='connectFriends'||c.op==='pauseNetwork')return E.network.toggle(s,c.op==='connectFriends')
      if(c.op==='clubs'||c.op==='pauseClubs')return E.clubs.toggle(s,c.op==='clubs')
      if(c.op==='inspire'||c.op==='pauseIdeas')return E.influence.toggle(s,c.op==='inspire')
      if(c.op==='shareDay'||c.op==='quietDay')return E.chatter.toggle(s,c.op==='shareDay')
      if(c.op==='buddies'||c.op==='freeze')return E.buddies.switchOn(s,c.op==='buddies')
      if(c.op==='giving'||c.op==='suspend'){
        const book=s.giving??={pairs:{},last:{},parcels:{},received:{},history:[]}
        book.active=c.op==='giving'
        return book.active?'朋友间的心意会记在这里。':'暂停了人情往来，已买的礼物会保留到恢复后。'
      }
      if(c.op==='career'||c.op==='hold'){
        const career=s.career??={people:{}}
        career.active=c.op==='career'
        return career.active?'大家开始为自己的生活目标做打算。':'收支与职业记录已暂停，日常收支照旧。'
      }
      if(c.op==='mood'||c.op==='steady'){
        if(!s.moods){
          s.friendLife={since:s.now,people:{},...s.friendLife,active:true}
          s.feelings={pairs:{},...s.feelings,active:true}
          s.checkIns={queue:[],sent:{},walked:{},...s.checkIns,active:true}
          s.moods={people:{}}
        }
        s.moods.active=c.op==='mood'
        return s.moods.active?'大家会把近期心情带进日常安排。':'心情记录已暂停。已经开始的事会继续。'
      }
      if(c.op==='reach'||c.op==='quiet'){
        if(!s.checkIns){
          s.friendLife={since:s.now,people:{},...s.friendLife,active:true}
          s.feelings={pairs:{},...s.feelings,active:true}
          s.checkIns={queue:[],sent:{},walked:{}}
        }
        s.checkIns.active=c.op==='reach'
        if(!s.checkIns.active)E.checkIns.cancel(s)
        return s.checkIns.active?'大家会记住朋友的近况，主动联系。':'已暂停。出发的散心行程会走完。'
      }
      if(c.op==='feel'||c.op==='calm'){
        if(s.checkIns&&c.op==='calm')E.checkIns.cancel(s)
        const heart=s.feelings??={pairs:{}}
        heart.active=c.op==='feel'
        return heart.active?'相处日记已开启。':'相处日记已暂停，先前的经历会保留。'
      }
      const life=s.friendLife??={since:s.now,people:{}}
      life.active=c.op==='start'
      if(s.checkIns&&!life.active)E.checkIns.cancel(s)
      return life.active?'生活手账已开启。大家会从现在开始记。':'生活手账已暂停，先前的记忆和约定会保留。'
    }
    // Real conversations on separate days matter more than a string of
    // same-minute events. Old friends lose priority gradually, not their history.
    function score(s,id,b){
      const [,style,spot]=profiles[id],f=s.friendLife.people[id]?.peers[b]
      if(!f)return 0
      const gap=day(s.now)-day(f.at)
      const familiar=Math.min(5,f.days)*(style==='regular'?3:1)
      const reviews=Math.min(3,f.reviews)*(style==='review'?5:2)
      return Math.max(1,4+familiar+reviews+Math.min(4,f.visits)*2+Math.min(3,f.favourite)*2+
        (f.place===spot?1:0)-Math.min(18,gap))
    }
    function rank(s,id,b){
      const bond=Math.min(s.bonds[E.pair(id,b)]||0,5)
      if(!eligible(b))return bond
      const row=s.friendLife.people[id],met=row?.peers[b],novel=profiles[id][1]==='explore'
      const revisit=row&&!row.social&&task(id,row)==='regular'&&row.visitors[b]!=null&&row.visitors[b]<day(s.now)
      const newFace=row&&!row.social&&task(id,row)==='explore'&&row.visitors[b]==null
      const willing=met&&day(met.at)===day(s.now)?-8:0
      return score(s,id,b)+E.feelings.weight(s,id,b)+bond+willing+(novel&&!met?16:0)+(revisit||newFace?10:0)
    }
    function choose(s,a,present){
      if(!eligible(a.id)||present.length<2)return present[0]
      if(E.network.enabled(s)){
        const friend=E.network.prefer(s,a.id,present)
        if(friend)return friend
      }
      if(s.buddies?.active||E.reputation.enabled(s)){
        const scoreFor=b=>(s.friendLife?.active?rank(s,a.id,b.id):Math.min(s.bonds[E.pair(a.id,b.id)]||0,8))+
          (s.buddies?.active?E.buddies.preference(s,a.id,b.id):0)+E.reputation.weight(s,a.id,b.id)
        return present.reduce((best,b)=>scoreFor(b)>scoreFor(best)?b:best)
      }
      if(!s.friendLife?.active)return present[0]
      // Stable ties retain the ordinary bond order. A preference cannot
      // create a meeting or bypass the engine's introduction check.
      return present.reduce((best,b)=>rank(s,a.id,b.id)>rank(s,a.id,best.id)?b:best)
    }
    function order(s,id,row){
      return Object.keys(row.peers).sort((a,b)=>score(s,id,b)-score(s,id,a)||row.peers[b].at-row.peers[a].at)
    }
    function route(s,a){
      if(!eligible(a.id))return
      const row=s.friendLife?.active&&s.friendLife.people[a.id]
      if(row&&!!row.works[0]!==!!row.works[1])return {index:row.works[0]?1:0,why:'collection'}
      const career=E.career.route(s,a)
      if(career||!row)return career
      const options=E.week.plans[a.id][3]
      for(const id of order(s,a.id,row)){
        const f=row.peers[id]
        if(f.days<2||day(s.now)-day(f.at)>7)continue
        const index=options.findIndex(r=>r[1]===f.place)
        if(index>=0)return {index,why:'company'}
      }
    }
    function settle(s,id,row){
      if(!row.social||!row.works[0]||!row.works[1])return
      const proof={at:s.now,volume:row.volume,works:row.works,social:row.social}
      row.last=proof
      if(s.moods)E.moods.note(s,id,'volume',row.volume,'《'+profiles[id][0]+'》第 '+row.volume+' 册合好了，真有成就感。')
      // Just the first volume gets a permanent public key. Later volumes
      // never overwrite a post the player could have commented on.
      if(!row.first&&E.residents.known(s,id))row.first={...proof}
      row.volume++
      row.works={}
      row.visitors={}
      delete row.social
    }
    function encounter(s,ids,kind,place,proof,selected=false){
      if(s.buddies?.active)E.buddies.encounter(s,ids,kind,place,proof)
      const life=s.friendLife
      if(!life?.active||ids.length!==2||ids[0]===ids[1]||!ids.every(eligible)||place==='home'||
        !ids.every(id=>s.actors[id]?.place===place&&!s.actors[id].travel))return
      for(const id of ids){
        const other=ids.find(b=>b!==id),row=life.people[id]??=fresh()
        const f=row.peers[other]??={days:0,reviews:0,visits:0,favourite:0}
        if(f.proof===proof)continue
        if(f.at==null||day(f.at)!==day(s.now))f.days++
        if(kind==='review')f.reviews++
        if(kind==='outing')f.visits++
        if(place===profiles[id][2]&&f.spotDay!==day(s.now)){f.favourite++;f.spotDay=day(s.now)}
        Object.assign(f,{at:s.now,kind,place,proof})
        if(selected&&id===ids[0])row.pick={other,place,at:s.now,proof}
        const today=day(s.now),prior=row.visitors[other]
        row.visitors[other]??=today
        const goal=task(id,row)
        if(!row.social&&(goal==='regular'&&prior!=null&&prior<today||
          goal==='review'&&kind==='review'||goal==='explore'&&Object.keys(row.visitors).length>=3)){
          row.social={goal,other,at:s.now,place,proof}
        }
        const post=row.first
        if(post&&!post.peer&&post.at<s.now&&today-day(post.at)<7&&ids.every(b=>E.residents.known(s,b))){
          post.peer=other
          post.peerTime=s.now
          post.peerPlace=place
          const reader=life.people[other]??=fresh()
          reader.read={id,at:s.now,place,title:profiles[id][0]}
          E.checkIns.read(s,other,id,post,profiles[id][0])
        }
        settle(s,id,row)
      }
    }
    function piece(s,a,event){
      if(!s.friendLife?.active||!eligible(a.id))return
      const work=a.album.at(-1)
      if(!a.project.done||work?.time!==s.now||event.kind!=='workpiece')return
      const row=s.friendLife.people[a.id]??=fresh()
      row.works[work.route]??={title:work.title,at:s.now,event:event.id}
      settle(s,a.id,row)
    }
    function view(s,id){
      if(!s.friendLife||!eligible(id)||!E.residents.known(s,id))return
      const row=s.friendLife.people[id]||fresh(),goal=task(id,row)
      const friends=order(s,id,row).filter(b=>E.residents.known(s,b)).slice(0,3).map(b=>{
        const f=row.peers[b],gap=day(s.now)-day(f.at)
        const level=gap>=14?'久未碰面':f.days>=4?'常来往':f.days>=2?'渐熟':'刚碰过面'
        const why=f.kind==='review'?'互看草稿':f.kind==='outing'?'结伴回来':'聊过天'
        return {id:b,name:s.roster[b].name,level,days:f.days,at:f.at,
          detail:stamp(f.at)+'，在'+B.places[f.place].name+why,
          bond:f.reviews?'互看过 '+f.reviews+' 次草稿':f.visits?'结伴 '+f.visits+' 次':'碰面 '+f.days+' 天'}
      })
      const works=E.week.plans[id][3].map(([title],i)=>({title,at:row.works[i]?.at}))
      const progress=row.social?'已做到':goal==='explore'?Object.keys(row.visitors).length+' / 3':'还在等机会'
      const pick=row.pick,read=row.read
      return {title:profiles[id][0],voice:profiles[id][3],volume:row.volume,friends,works,
        pick:pick&&E.residents.known(s,pick.other)?stamp(pick.at)+'，在'+B.places[pick.place].name+'，我先去和'+s.roster[pick.other].name+'聊了聊。':'',
        read:read&&E.residents.known(s,read.id)?stamp(read.at)+'，和'+s.roster[read.id].name+'碰面时读了《'+read.title+'》的合册动态。':'',
        goal:tasks[goal],progress,last:row.last&&stamp(row.last.at)+'，第 '+row.last.volume+' 册完成 · '+tasks[row.last.social.goal]}
    }
    function reply(s,id,kind){
      const v=view(s,id),f=v.friends[0]
      if(kind==='company'){
        if(!f)return v.voice+'最近还没有能和你聊起的碰面记录。'
        return v.voice+(f.days>1?'说起这个，我会想到'+f.name+'。我们已经在 '+f.days+' 个不同的日子碰过面了。':'我想再和'+f.name+'聊聊。')+
          '上回是'+f.detail+'。'
      }
      const left=v.works.filter(w=>w.at==null)
      return (v.last?'上一本已经合好了。':'')+'我在攒《'+v.title+'》的第 '+v.volume+' 册。'+
        (left.length===2?'想把《'+left[0].title+'》和《'+left[1].title+'》放在一起。':
          left.length?'还差《'+left[0].title+'》这页。':'两页都齐了。')+
        (v.progress==='已做到'?'这回已经做到「'+v.goal+'」了。':'这回还想'+v.goal+'。')
    }
    function post(s,id){
      const p=s.friendLife?.people[id]?.first
      if(!p||!E.residents.known(s,id))return
      const route=p.works[0].at>p.works[1].at?0:1
      const ending=E.week.plans[id][3][route][4]
      return {key:id+'.f1',author:id,time:p.at,media:{kind:'work',id,route},
        text:'《'+profiles[id][0]+'》合成一册了。「'+p.works[0].title+'」和「'+p.works[1].title+'」，这回可以一起翻了。'+ending,
        peer:p.peer,peerTime:p.peerTime,comment:p.peer?'在'+B.places[p.peerPlace].name+'碰到你，正好读到这条。我想先翻《'+p.works[profiles[p.peer][1]==='explore'?1:0].title+'》。':'',
        choices:[['先做完的是哪一页？','先完成了《'+p.works[1-route].title+'》。'],
          ['什么时候合册的？',stamp(p.at)+'。两页和那件想做的事都齐了。']]}
    }
    return {style:id=>profiles[id]?.[1],check,apply,choose,route,encounter,piece,view,reply,post}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayFriendLife=create
})(globalThis)
