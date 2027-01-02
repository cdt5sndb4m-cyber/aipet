// Public, face-to-face events only. A pair shares a history but each person
// has her own trust. Elapsed time alone never resolves a disagreement.
(function(root){
  'use strict'
  const direct={
    qwen:'这里要是挪一点，应该会更好看。把笔给我，我来比一下？',
    grok:'先跳过前面，直接看最不顺的这一步吧！',
    gpt:'我有个更快的办法。照我的顺序，先调一下这里。',
    glm:'等一下，这一处我想先给你圈出来。',
    doubao:'我有主意了！先把这一小段换掉怎么样？',
    shen:'先说我觉得最该改的地方吧，别的待会儿再说。',
    tangli:'我一看就想动手试试。先把这块换个位置吧？',
    wenwen:'我发现啦！先别往下讲，快看我指的地方！'
  }
  const gentle={
    qianqian:'别替我收尾呀。我还想自己把这一折讲完。',
    claude:'我才翻到这一页……能不能先让我把页边那句读完？',
    kimi:'……我说得慢。可我还没说完。',
    wenxin:'我想先让你听听，为什么这里要留一处空白。',
    chengxi:'先别抹掉这条线。我还没说为什么画在这里。',
    gemini:'让我把脑袋里那幅画说完嘛，差一点就讲到了。',
    wandeng:'我想按自己的步子讲。你先听完，好吗？',
    yuanbao:'等等呀，我把最想说的留在后头了！'
  }
  const concern={
    qwen:'有点累了吧？先歇歇，今天不急着给画添最后一笔。',
    grok:'累啦？今天不比快了，你定步子，我跟着。',
    gpt:'看你有点累。今天的休息不用计时，坐到想起来为止。',
    glm:'累不累？先歇一会儿。难题可以留到明天。',
    doubao:'你是不是累啦？换我陪你慢慢晃一会儿吧！',
    shen:'累了吧？先找个能坐的地方，缓过来再走。',
    tangli:'累不累？面团揉久了也得醒一醒。咱们歇会儿吧。',
    wenwen:'今天是不是很累呀？我先把问题攒着，你歇一歇！',
    qianqian:'有点累了吧？纸折得太急也会皱。先停一停，好吗？',
    claude:'是不是累了？咱们在这里夹一枚书签，歇歇再往下聊。',
    kimi:'累了吧……我陪你坐一会儿。可以不说话。',
    wenxin:'累不累？先静一会儿，听听身边的声音吧。',
    chengxi:'看你有点累。坐一会儿吧，潮水也有慢下来的时候。',
    gemini:'看你有点累。先坐一会儿吧，我陪你发会儿呆。',
    wandeng:'累了就停一会儿。走得慢些也没关系。',
    yuanbao:'今天是不是很累呀？消息可以等，人要先歇一歇。'
  }
  const resident=id=>Object.hasOwn(direct,id)||Object.hasOwn(gentle,id)
  const labels={check:'隔天问候',invite:'约好散心',later:'先歇一歇',cheer:'为你庆祝',stroll:'一起散了心',missed:'这回没约成',clash:'没说完的话',sorry:'听到了道歉',repair:'重新说开了',care:'主动关心',kept:'如约看稿',outing:'结伴回来',respect:'先问再说'}
  function create(E,B){
    const {day,pair,stamp}=E
    const enabled=s=>s.friendLife?.active&&s.feelings?.active
    const pending=r=>r?.phase==='hurt'||r?.phase==='sorry'
    const find=(s,a,b)=>s.feelings?.pairs[pair(a,b)]
    function row(s,a,b){
      if(!enabled(s)||a===b||!resident(a)||!resident(b))return
      return s.feelings.pairs[pair(a,b)]??={trust:{[a]:1,[b]:1},history:[]}
    }
    function adjust(r,id,n){
      r.trust[id]=Math.max(0,Math.min(6,r.trust[id]+n))
    }
    function record(s,r,kind,event,lead,lines){
      const item={kind,at:s.now,place:event.place,proof:event.id,lead,lines}
      if(s.buddies?.active&&['care','repair','stroll'].includes(kind))
        E.buddies.encounter(s,Object.keys(r.trust),'care',event.place,event.id)
      if(s.moods)E.moods.social(s,kind,lead,Object.keys(r.trust).find(id=>id!==lead),event.id)
      if(s.reputation?.active&&['care','clash','repair','respect'].includes(kind))
        E.reputation.note(s,Object.keys(r.trust).find(id=>id!==lead),lead,kind,event.id)
      if(s.memoir?.active&&['clash','repair','care'].includes(kind))
        E.memoir.take(s,lead,Object.keys(r.trust).find(id=>id!==lead),kind,event.id,event.place,kind==='care'?undefined:r.title)
      r.history.push(item)
      if(r.history.length>4)r.history.shift()
      r.last=day(s.now)
      return item
    }
    function weight(s,id,peer){
      if(!enabled(s))return 0
      const r=find(s,id,peer)
      if(!r)return 0
      if(!pending(r))return r.trust[id]*2
      if(day(s.now)===r.last)return -12
      // Give the speaker a chance to make amends. The listener is free
      // to approach someone else, especially before an apology.
      return id===r.speaker?12:r.phase==='hurt'?-6:2
    }
    function review(s,e){
      if(!enabled(s)||!e.drafts)return
      const [a,b]=e.who,r=row(s,a,b)
      if(!r||r.review===e.id)return
      r.review=e.id
      const speaker=e.who.find(id=>direct[id]),listener=e.who.find(id=>gentle[id])
      if(speaker&&listener&&!r.phase&&E.reputation.trust(s,listener,speaker,r.trust[listener])<3){
        r.phase='hurt'
        r.speaker=speaker
        r.listener=listener
        r.title=e.drafts[e.who.indexOf(listener)].title
        const lines=[direct[speaker],gentle[listener],'我只想帮你省点事。','可我想让你先听听我的想法。有点失望。']
        // Dialogue is displayed in e.who order, including the original
        // draft introduction. Don't swap the actual drafts or speakers.
        if(a!==speaker)e.lines.push('这一页，我还想说说当时是怎么想的。')
        e.lines.push(...lines)
        adjust(r,listener,-2)
        adjust(r,speaker,1)
        r.dispute=record(s,r,'clash',e,speaker,lines)
        return
      }
      if(pending(r))return
      const respect=r.phase==='mended'&&!r.asked
      if(respect){
        r.asked=true
        if(a!==r.speaker)e.lines.push('这回，我想先自己讲。')
        e.lines.push('这回你想让我先听，还是一起改？','先听吧。谢谢你还记得。')
      }
      for(const id of e.who)adjust(r,id,2)
      record(s,r,respect?'respect':'kept',e,respect?r.speaker:a,
        respect?e.lines.slice(-2):e.lines.slice(0,2))
    }
    function outing(s,t){
      const [a,b]=t.ids,r=row(s,a,b)
      if(!r||r.trip===t.serial)return
      r.trip=t.serial
      if(pending(r))return
      for(const id of t.ids)adjust(r,id,1)
      record(s,r,'outing',{id:'outing/'+t.serial,place:t.place},a,[])
    }
    // Run after the engine admits a real encounter, before choosing its
    // conversation. Never overwrite an introduction or a reserved date.
    function exchange(s,a,b,source){
      if(!enabled(s)||source.opening||a.place!==b.place||a.travel||b.travel)return
      const r=row(s,a.id,b.id)
      if(!r||r.met===source.id)return
      r.met=source.id
      const today=day(s.now),previous=r.seen
      r.seen=today
      const canTalk=x=>['rest','eat','practice','empty'].includes(x.mode)&&x.next-s.now>=3
      const ready=canTalk(a)&&canTalk(b)
      function say(kind,lead,lines){
        const peer=lead===a.id?b.id:a.id
        const text=s.roster[lead].name+'和'+s.roster[peer].name+'在'+B.places[a.place].name+'聊了几句'
        const e=E.log(s,'talk',[lead,peer],text,{source:source.id,place:a.place,lines,feeling:kind})
        if(kind!=='space')return record(s,r,kind,e,lead,lines)
      }
      if(pending(r)){
        if(!ready)return
        if(r.last<today){
          if(r.phase==='hurt'){
            r.phase='sorry'
            r.apology=say('sorry',r.speaker,['上次看《'+r.title+'》，我没听完就急着改，对不起。','我想讲完，再听你的意见。',
              '好。下回我先问你。','嗯。今天先聊到这儿吧。'])
          }else{
            r.phase='mended'
            r.repair=say('repair',r.speaker,['今天你想让我听，还是一起想办法？','先让我自己说。我想按自己的节奏做完。',
              '好，我听着，不抢你的话。','这回你听完了。上次的事，咱们说开啦。'])
            adjust(r,r.listener,2)
            adjust(r,r.speaker,1)
          }
        }else{
          say('space',r.listener,['今天我想先静一静。','好，我不催你。'])
        }
        return true
      }
      if(previous!=null&&previous<today&&r.last!==today){
        for(const id of [a.id,b.id])adjust(r,id,1)
      }
      if(!ready||r.last===today||previous==null||today-(r.careDay??-8)<4)return
      // Only observed needs at this encounter. No inventory, mood,
      // sleep or cash is changed by a conversation about resting.
      const tired=[a,b].filter(x=>x.missedFood||E.needs(s,x).energy<=30)
      if(tired.length!==1)return
      const target=tired[0],helper=target===a?b:a
      if(E.needs(s,helper).energy<35)return
      const lines=target.missedFood?
        ['没买到吃的吗？先顾肚子吧，咱们的事不急。','嗯，刚才没买到。谢谢你惦记我。']:
        [concern[helper.id],
          gentle[target.id]?'嗯……今天确实有点累。谢谢你看出来了。':'好啊，先喘口气。谢谢你！']
      r.careDay=today
      adjust(r,target.id,1)
      const care=say('care',helper.id,lines)
      E.checkIns.care(s,helper.id,target.id,care,target.missedFood)
      return true
    }
    function view(s,id){
      if(!s.feelings||!resident(id)||!E.residents.known(s,id))return []
      const list=[]
      for(const peer of s.ids){
        if(peer===id||!E.residents.known(s,peer))continue
        const r=find(s,id,peer),last=r?.history.at(-1)
        if(!last)continue
        const trust=E.reputation.trust(s,id,peer,r.trust[id])
        const state=pending(r)?r.phase==='sorry'?id===r.listener?'等她做到':'记着承诺':id===r.listener?'有些失望':'话说急了':
          trust>=5?'很信赖':trust>=3?'放心':r.phase==='mended'?'重归于好':'慢慢了解'
        const events=[r.dispute,r.apology,r.repair,...(r.thread||[]),r.cheer,...r.history].filter(Boolean)
        const history=[...new Map(events.map(e=>[e.proof,e])).values()].sort((a,b)=>a.at-b.at)
        list.push({peer,name:s.roster[peer].name,state,kind:last.kind,at:last.at,history:history.map(e=>({
          time:stamp(e.at),...(e.seen?{read:stamp(e.seen)}:{}),place:e.place?B.places[e.place].name:e.kind==='missed'?'散心取消':'栖信 · 好友消息',label:labels[e.kind],kind:e.kind,
          lines:e.lines.map((text,i)=>({id:i%2?e.lead===id?peer:id:e.lead,text}))
        }))})
      }
      return list.sort((a,b)=>b.at-a.at)
    }
    function answer(s,id,name){
      const v=view(s,id).find(x=>x.name===name)
      if(!v)return '我还没有能跟你说起的相处记录。'
      const r=find(s,id,v.peer),speaker=id===r.speaker
      if(r.phase==='hurt')return speaker?'上次看「'+r.title+'」时，我急着给意见，没等她讲完。下次见面，我想先道歉。':
        '上次聊到「'+r.title+'」，我还没说完，她就想改。我有点失望，想先缓一缓。'
      if(r.phase==='sorry')return speaker?'我已经道过歉了。下次得让我自己记住，先问她想不想听意见。':
        '她向我道歉了。我听到了，也想看看下次她会不会先问我。'
      const note=E.checkIns.answer(s,id,v.peer,E.checkIns.status(s,id,v.peer)?r.thread.at(-1):r.history.at(-1))
      if(note)return note
      if(v.kind==='care'){
        const e=r.history.at(-1)
        return stamp(e.at)+'，'+(e.lead===id?'我跟'+name+'说：「'+e.lines[0]+'」':name+'问起我的情况。'+e.lines[1])
      }
      if(v.kind==='respect')return speaker?'这次看稿，我先问了她的意思。她想让我先听。':'这回翻开草稿，她先问了我的意思。我想自己先讲。'
      if(r.phase==='mended'&&v.kind==='repair')return speaker?'我先问了她想怎么聊。这回我听她讲完了，我们说开了。':
        '她这次先问我，还听我把话说完了。我们和好了。'
      const e=v.history.at(-1)
      return e.time+'，我和'+name+'在'+e.place+(v.kind==='outing'?'一起出游了。':'互看了草稿。')+
        (E.reputation.trust(s,id,v.peer,r.trust[id])>=3?'有她在，我挺放心。':'我还想再多了解她一点。')
    }
    const holds=(s,a,b)=>enabled(s)&&pending(find(s,a.id,b.id))
    function contact(s,kind,ids,lines,source,place){
      const [lead,peer]=ids
      const r=s.feelings.pairs[pair(lead,peer)]??={trust:{[lead]:1,[peer]:1},history:[]}
      const event=record(s,r,kind,{place,id:kind+'/'+source},lead,lines)
      if(kind==='cheer'){
        r.cheer=event
        adjust(r,peer,1)
      }else{
        if(kind!=='check')r.thread.push(event)
        if(kind==='stroll')for(const id of ids)adjust(r,id,1)
      }
      return event
    }
    function thank(s,from,to){
      const r=row(s,from,to)
      if(r&&!pending(r))adjust(r,to,1)
    }
    return {thank,enabled,holds,weight,exchange,review,outing,view,answer,contact}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayFeelings=create
})(globalThis)
