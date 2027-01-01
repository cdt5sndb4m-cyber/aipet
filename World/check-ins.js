// A check-in belongs to the two participants. A phone call is never
// logged as an encounter. Only a completed walk counts as time together.
(function(root){
  'use strict'
  const invitation={
    qwen:'出去挑个好看的角落吧？今天不带画本。',grok:'散个步吧？不比赛，你定步子。',
    gpt:'想出去走走吗？这回不计时。',glm:'想不想去透透气？今天先把题放下。',
    doubao:'一起出去溜达吧！你随时可以说停。',shen:'要不要到外头吹吹风？我陪着你。',
    tangli:'一起去散散心吧，咱们慢慢走。',wenwen:'想去找一找路边的小惊喜吗？',
    qianqian:'先把纸样收一收，陪我出去走走好吗？',claude:'要出去走一段吗？书可以回来再读。',
    kimi:'……一起走走？不说话也好。',wenxin:'想一起去听听街上的声音吗？',
    chengxi:'想出去看看天色吗？慢慢走就好。',gemini:'去看云吧？这回只看，不用画。',
    wandeng:'我陪你走段路吧？想歇就停。',yuanbao:'今天不赶着送信，想和你一起散散心。'
  }
  const cheers={
    shen:'等你有空，我想从头慢慢看一遍。',grok:'第一册到终点啦！哪一页最费劲？',
    qwen:'两页摆在一起，一定和单看时很不一样。',gemini:'要是把两页摊开，会不会又变出一幅新画？',
    claude:'我想把喜欢的那一页夹上书签。',gpt:'我想听听，做到哪一步最让你高兴？',
    kimi:'……今晚可以给自己放个小假了。',glm:'我想知道，你是怎么把两页连起来的？',
    doubao:'太好啦！下次碰面让我翻翻嘛。',chengxi:'我想看看，最早的想法还留在纸上吗？',
    tangli:'像等面包出炉，等到这一刻真替你高兴。',wandeng:'这一路走得不短，今晚好好歇一歇。',
    yuanbao:'读到这样的好消息，我也跟着开心！',wenxin:'翻过最后一页的声音，一定很好听。',
    qianqian:'我想看看你把两张纸合起来的那一道缝。',wenwen:'我有好多问题！下回能讲给我听吗？'
  }
  function create(E,B,walk){
    const {day,DAY,pair,needs,set,stamp}=E
    const enabled=s=>s.checkIns?.active&&E.feelings.enabled(s)
    const available=(s,a)=>!E.moods.quiet(s,a)&&!a.travel&&!a.outing&&s.player.busy?.id!==a.id&&
      ['rest','eat'].includes(a.mode)&&a.next>s.now
    function care(s,lead,peer,event,food){
      if(!enabled(s))return
      const key=pair(lead,peer),c=s.checkIns
      if(c.queue.some(q=>q.key===key&&q.kind!=='cheer')||c.trip?.key===key)return
      const tomorrow=(day(s.now)+1)*DAY
      c.queue.push({key,ids:[lead,peer],kind:'check',source:event.proof,care:event,food,
        due:tomorrow+540,until:tomorrow+3*DAY})
    }
    function read(s,reader,author,post,title){
      if(!enabled(s)||post.peer!==reader||post.peerTime!==s.now||post.at>=s.now)return
      const key=pair(reader,author),source=author+'.f1'
      s.checkIns.queue.push({key,kind:'cheer',ids:[reader,author],title,source,
        page:post.works[post.works[0].at>post.works[1].at?0:1].title,
        seen:s.now,due:s.now+30,until:s.now+4*DAY})
    }
    function send(s,q,kind,lines,place){
      return E.feelings.contact(s,kind,q.ids,lines,q.source,place)
    }
    function cancel(s){
      for(const q of s.checkIns.queue)if(q.kind==='invite'){
        send(s,q,'missed',[])
      }
      s.checkIns.queue=[]
    }
    function phone(s,q,people){
      const c=s.checkIns,today=day(s.now)
      if(!people.every(a=>available(s,a)&&c.sent[a.id]!==today))return true
      for(const id of q.ids)c.sent[id]=today
      if(q.kind==='cheer'){
        const e=send(s,q,'cheer',['读到你合册的消息了！《'+q.title+'》第一册，恭喜你！',
          '谢谢你！《'+q.page+'》也装进去了。',cheers[q.ids[0]],'好开心，等见面再和你细说。'])
        e.seen=q.seen
        return false
      }
      const [helper,target]=people
      const n=needs(s,target),hungry=n.hunger>=65||target.missedFood
      const tired=n.energy<=30
      const space=E.moods.needsSpace(s,target.id)
      const reply=space?'今天我想自己安静一会儿。谢谢你还惦记我。':hungry?'我正惦记着吃点东西。':tired?'现在还是想歇一会儿。':'现在还好。谢谢你还记得。'
      const follow=send(s,q,'check',[(q.food?'那天没买到吃的':'那天看你有点累')+'，今天怎么样了？',reply])
      const r=s.feelings.pairs[q.key]
      r.thread=[q.care,follow]
      if(space||E.moods.needsSpace(s,helper.id)||hungry||tired||needs(s,helper).energy<=30||r.trust[target.id]<2){
        send(s,q,'later',['那我们先各自歇歇，别赶时间。','嗯，有空再聊吧。'])
        return false
      }
      q.kind='invite'
      q.place=['kimi','wenxin','tangli','qianqian','gpt','glm','claude','yuanbao'].includes(helper.id)?'plaza':'pier'
      send(s,q,'invite',[invitation[helper.id],'好呀，找个都有空、不下雨的日子，去'+B.places[q.place].name+'走走。'])
      q.due=s.now+30
      q.until=(today+6)*DAY
      return true
    }
    function depart(s,q,people){
      const c=s.checkIns
      if(c.trip||s.outings?.trip||people.some(a=>c.walked[a.id]===day(s.now)))return true
      const slot=E.outings.slot(s,q)
      if(slot.why){q.why=slot.why;return true}
      const trip=c.trip={...q,...slot,since:s.now,serial:'stroll/'+q.source}
      for(const a of people){
        c.walked[a.id]=day(s.now)
        a.outing=trip
      }
      for(const a of people)walk(s,a,trip.place,'stroll')
      return false
    }
    function pulse(s){
      const c=s.checkIns
      if(!enabled(s)||!c.queue.length||s.now%DAY<540||s.now%DAY>=1260)return
      c.queue=c.queue.filter(q=>{
        if(q.due>s.now)return true
        const people=q.ids.map(id=>s.actors[id])
        if(E.feelings.holds(s,...people)){
          if(q.kind==='invite')send(s,q,'missed',[])
          return false
        }
        if(s.now>=q.until){
          if(q.kind==='invite')send(s,q,'missed',[])
          return false
        }
        return q.kind==='invite'?depart(s,q,people):phone(s,q,people)
      })
    }
    function arrive(s,a){
      const q=s.checkIns.trip
      if(!q||a.outing!==q||a.place!==q.place)throw Error('散心行程已变更。')
      set(a,'outWait',q.place,q.end,'等朋友一起散心')
      const people=q.ids.map(id=>s.actors[id])
      if(!people.every(b=>b.mode==='outWait'&&b.place===q.place&&!b.travel&&b.outing===q))return
      if(q.at!==s.now)throw Error('散心抵达时间不一致。')
      q.met=s.now
      const lines=['今天咱们慢慢走。','嗯，陪我走一段就好。']
      for(const b of people){
        set(b,'outing',q.place,q.end,'和'+s.roster[people.find(x=>x!==b).id].name+'一起散心')
        b.scene={kind:'talk',time:s.now,place:q.place,who:q.ids,lines}
      }
    }
    function finish(s){
      const c=s.checkIns,q=c.trip,people=q.ids.map(id=>s.actors[id])
      if(q.met===q.at&&people.every(a=>a.mode==='outing'&&!a.travel&&a.outing===q&&a.place===q.place)){
        const spot=B.places[q.place].name
        const lines=['走了这一圈，现在感觉怎么样？','谢谢你，还记得那天的事。有人陪着走真好。']
        const e=send(s,q,'stroll',lines,q.place)
        e.met=q.met
        E.log(s,'stroll',q.ids,s.roster[q.ids[0]].name+'陪'+s.roster[q.ids[1]].name+'在'+spot+'散了心',{place:q.place,lines,source:q.source})
        E.friendLife.encounter(s,q.ids,'meet',q.place,q.serial)
      }
      for(const a of people)if(a.outing===q){
        delete a.outing
        delete a.scene
        set(a,'rest',a.place,s.now+1,'散心回来')
      }
      delete c.trip
    }
    function status(s,id,peer){
      const c=s.checkIns,key=pair(id,peer)
      if(c?.trip?.key===key)return (c.trip.met?'正在散心':'已出发')+' · '+B.places[c.trip.place].name
      const q=c?.queue.find(x=>x.key===key&&x.kind==='invite')
      if(q)return '等两个人都有空 · '+B.places[q.place].name+(q.why?'。'+q.why:'')
    }
    function answer(s,id,peer,e){
      const name=s.roster[peer].name
      const me=e.lead===id
      if(e.kind==='cheer')return (me?'我给'+name+'发了祝贺。她回我':'我合册后，'+name+'给我发来一句')+'「'+e.lines[me?1:2]+'」'
      if(e.kind==='stroll')return stamp(e.at)+'，我和'+name+'在'+B.places[e.place].name+'散完了步。'+(me?'她说有人陪着走真好。':e.lines[1])
      if(e.kind==='missed')return '这回没能和'+name+'一起散步。'
      if(['check','invite','later'].includes(e.kind)){
        const cause=s.feelings.pairs[pair(id,peer)].thread[1].lines[0]
        const intro=me?'我还惦记着'+name+'，就问她':'那天的事，'+name+'还记得。她问我'
        const plan=status(s,id,peer)
        return intro+'「'+cause+'」'+(plan?'我们约了散心。'+plan:'我们说好先休息。')
      }
    }
    return {enabled,care,read,pulse,arrive,finish,cancel,status,answer}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayCheckIns=create
})(globalThis)
