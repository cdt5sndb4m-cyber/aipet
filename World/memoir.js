// A conversation belongs to a pair. The public activity log, rewards and
// encounter IDs are unchanged. Keep proof references, never player messages.
(function(root){
  'use strict'
  const triggers={anniversary:'相遇纪念',reunion:'久别重逢',return:'故地重游'}
  const titles={first:'初识',early:'最早的记录',meal:'第一次请饭',care:'第一次关心',help:'第一次帮忙',
    clash:'闹别扭',repair:'说开了',album:'合册'}
  function create(E,B){
    const {pair,day,DAY,stamp}=E
    const enabled=s=>s.memoir?.active&&s.buddies?.active
    const name=(s,id)=>s.roster[id].name
    const where=e=>B.places[e.place].name
    function toggle(s,on){
      const k=s.memoir??={pairs:{},since:s.now}
      k.active=on
      return on?'老朋友会记下共同经历，在相聚时聊起往事。':'已暂停记录和回忆，原来的故事还在。'
    }
    function take(s,from,to,kind,proof,place,detail){
      if(!enabled(s)||!proof||from===to||!E.influence.favourite(from)||!E.influence.favourite(to)||
        !B.places[place]||place==='home')return
      const r=s.memoir.pairs[pair(from,to)]??={pages:{},talks:[]}
      const key=kind==='repair'||kind==='clash'?kind:kind+'/'+to
      r.pages[key]??={at:s.now,from,to,kind,proof,place,...(detail?{detail}:{})}
    }
    function pages(s,r){
      const key=pair(...r.ids),first=s.links?.[key]?.first
      const intro=first?{kind:'first',place:first.place,at:first.time,proof:first.id,
        via:first.introducedBy,player:!!first.opening}:{kind:'early',place:r.firstPlace,at:r.first}
      const list=[intro,...Object.values(s.memoir.pairs[key]?.pages||{})]
      if(r.album)list.push({kind:'album',at:r.album.at,place:'books',title:r.album.title})
      return list.sort((a,b)=>a.at-b.at)
    }
    function describe(s,e,id,peer){
      const you=name(s,peer),me=e.from===id
      if(e.kind==='first')return e.via?name(s,e.via)+'介绍我认识了'+you+'。':
        e.player?'你介绍我认识了'+you+'。':'我和'+you+'第一次聊上了。'
      if(e.kind==='early')return '我和'+you+'在手账里最早的一次相遇。'
      if(e.kind==='meal')return (me?'我请'+you:you+'请我')+'吃了'+(e.detail||'饭')+'。'
      if(e.kind==='care')return me?'我问'+you+'要不要先歇一歇。':you+'看出我不太对劲，劝我先照顾好自己。'
      if(e.kind==='help')return me?'那回我帮了'+you+'一把。':you+'在我为难的时候帮了我。'
      if(e.kind==='clash')return '那次看'+(e.detail?'《'+e.detail+'》':'稿')+'，'+(me?'我急着提意见，没听'+you+'讲完。':you+'没听我讲完，我很失望。')
      if(e.kind==='repair')return me?'我先听'+you+'说完了。我们和好了。':you+'这回听我讲完了。我们和好了。'
      return '我和'+you+'把两页作品合成了《'+e.title+'》。'
    }
    function exchange(s,e,ids,reason,days){
      const [a,b]=ids
      const lead=e.kind==='repair'?e.from:e.to||a
      const peer=lead===a?b:a
      const cue=reason==='reunion'?'隔了'+days+'天才见到你。':reason==='return'?'又回到这里了。':'又到咱们的纪念日了。'
      const then='第'+(day(e.at)+1)+'天，在'+where(e)
      const style=E.friendLife.style(peer)
      const reply=style==='regular'?'记得。没想到后来能见这么多回。':
        style==='review'?'记得。要写咱俩的故事，我想从那天写起。':'当然记得！下回还想和你去个新地方。'
      const answers={claude:'记得。那天还不敢多说，现在有好多话想跟你聊。',wandeng:'记得。一路走来，幸好有你作伴。',kimi:'嗯。我还想和你再去坐坐。',grok:'记得！再回去走一趟，看谁先认出地方。',tangli:'记得呀。老地方和老朋友，我都舍不得忘。',yuanbao:'记得。那一天，值得单独寄张明信片。'}
      let lines
      if(e.kind==='help')lines=['那回在'+where(e)+'，多亏你帮了我。我一直没忘。','我记得。你肯跟我说，我其实挺高兴的。']
      else if(e.kind==='care')lines=['还记得在'+where(e)+'，你看我不太对劲，特意停下来问我吗？','嗯。今天呢，过得还好吗？']
      else if(e.kind==='meal')lines=['想起你在'+where(e)+'请我吃的'+(e.detail||'那顿饭')+'了。','记得呀。下次有空，再一起吃顿饭吧。']
      else if(e.kind==='repair')lines=['我还记得在'+where(e)+'，总算听你把话讲完了。'+(e.detail?'那次为了《'+e.detail+'》，是我太心急。':''),'嗯。那次说开了，以后也让我先讲完，好吗？']
      else if(e.kind==='album')lines=['还记得咱俩拼起来的《'+e.title+'》吗？','记得。拆开看，哪一页都少了点什么。']
      else lines=[then+'，'+(e.via?name(s,e.via)+'介绍咱俩认识。':e.player?'有人牵线，咱俩才认识。':
        e.kind==='first'?'咱俩第一次说上话。':'我们在手账上记下了那次相遇。'),answers[peer]||reply]
      lines[0]=cue+lines[0]
      return {lead,peer,lines}
    }
    function recall(s,r,reason,place,proof,days,publicOnly=false){
      if(!enabled(s)||!r.told||!reason||r.days<2)return
      const key=pair(...r.ids),bond=s.feelings?.pairs[key]
      if(['hurt','sorry'].includes(bond?.phase))return
      const k=s.memoir.pairs[key]??={pages:{},talks:[]},last=k.talks[0]
      if(last&&(last.at===s.now||last.proof===proof&&proof!=null||
        reason!=='anniversary'&&s.now-last.at<4*DAY))return
      const candidates=pages(s,r).filter(e=>e.kind!=='clash'&&day(s.now)-day(e.at)>=3&&
        (reason!=='return'||place===e.place)&&(!publicOnly||!e.from)&&
        !k.talks.some(t=>t.memory.kind===e.kind&&t.memory.at===e.at&&
          s.now-t.at<(reason==='anniversary'?4:28)*DAY))
      const score=e=>(e.kind==='repair'?7:e.kind==='help'?6:e.kind==='album'?5:e.from?4:3)+
        (reason==='anniversary'&&['first','early'].includes(e.kind)?6:0)-
        (last?.memory.at===e.at&&last.memory.kind===e.kind?12:0)
      const memory=candidates.sort((a,b)=>score(b)-score(a)||b.at-a.at)[0]
      if(!memory)return
      const item={at:s.now,place,proof,reason,memory,...exchange(s,memory,r.ids,reason,days)}
      k.talks.unshift(item)
      if(k.talks.length>3)k.talks.pop()
      return item
    }
    function encounter(s,r,kind,place,proof){
      if(!enabled(s)||!['meet','meal','outing'].includes(kind))return
      const days=r.reunion?.at===s.now?r.reunion.days:0
      recall(s,r,days?'reunion':'return',place,proof,days,kind==='outing')
    }
    function anniversary(s,t,r){
      if(t.kind!=='anniversary'||!t.met||t.met!==t.at)return
      const item=recall(s,r,'anniversary',t.place,t.serial,0,true)
      if(item)for(const id of t.ids){
        const scene=s.actors[id].scene
        scene.who=[item.lead,item.peer]
        scene.lines=item.lines.slice()
      }
    }
    function view(s,id,other){
      if(!s.memoir||!E.residents.known(s,id)||!E.residents.known(s,other))return
      const key=pair(id,other),r=s.buddies.pairs[key]
      if(!r)return
      const rows=pages(s,r).map(e=>({kind:e.kind,at:e.at,label:titles[e.kind],
        when:stamp(e.at)+' · '+where(e),text:describe(s,e,id,other)}))
      const talks=(s.memoir.pairs[key]?.talks||[]).map(t=>({at:t.at,reason:t.reason,
        label:triggers[t.reason],when:stamp(t.at)+' · '+where(t),then:stamp(t.memory.at),
        who:[name(s,t.lead),name(s,t.peer)],lines:t.lines.slice()}))
      return {rows,talks}
    }
    function answer(s,id,other,kind){
      const v=view(s,id,other)
      if(!v)return '我和她还没有记下能聊的往事。'
      const peer=name(s,other),last=v.talks[0]
      if(kind==='sharedPast'&&last){
        const i=Number(last.who[0]!==name(s,id))
        return last.when+'，'+(i?peer:'我')+'先开了口。「'+last.lines[0]+'」'+(i?'我':peer)+'说「'+last.lines[1]+'」'
      }
      const past=v.rows.filter(e=>e.kind==='clash'||e.kind==='repair')
      if(kind==='settledPast')return past.map(e=>e.when+'，'+e.text).join('')||'没记下我们闹别扭的经过，我不想乱猜。'
      const aid=Object.values(s.memoir.pairs[pair(id,other)]?.pages||{}).filter(e=>
        e.to===id&&['meal','help','care'].includes(e.kind)).sort((a,b)=>a.at-b.at)[0]
      if(kind==='firstAid')return aid?'我记下的头一回是'+stamp(aid.at)+'，在'+where(aid)+'。'+describe(s,aid,id,other):
        '我还没记下她第一次帮我的事。'
      const first=v.rows.find(e=>e.kind==='first'||e.kind==='early')
      return first.when+'，'+first.text+(first.kind==='early'?'更早是怎么认识的，我说不准。':'')
    }
    return {toggle,enabled,take,encounter,anniversary,view,answer}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayMemoir=create
})(globalThis)
