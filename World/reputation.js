// Evidence belongs to an observer. Only a public gathering may be
// recommended once, by a participant during a real introduction.
(function(root){
  'use strict'
  const lines={
    kept:'按约带了草稿来，我们互相看过了。',wait:'没来，我在约好的地方等到最后也没见到她。',
    reply:'按约回了消息，我们都赶上了联谊前的碰头。',miss:'没赶上约好的线上碰头。我回了消息，到点也没等到她。',
    care:'看我不太对劲，停下来关心我。',help:'在我需要的时候帮了我一把。',meal:'请我吃了饭。',
    gift:'把亲手挑的礼物交给了我。',repair:'这回先问我的想法，听我讲完了。我们说开了。',
    clash:'没等我说完就提了修改意见。',respect:'记得先问我想怎么聊。',
    bridge:'牵线让我认识了新朋友。',host:'张罗了联谊，也真的和我们一起参加了。',club:'组织了小聚，我也在场。'
  }
  function create(E){
    const {DAY,stamp}=E
    const enabled=s=>s.reputation?.active&&E.network.enabled(s)
    const known=(s,x)=>!!E.influence.favourite(x)&&E.residents.known(s,x)
    function toggle(s,on){
      const k=s.reputation??={views:{}}
      k.active=on
      if(!on&&s.network.plan)delete s.network.plan.call
      return on?'从现在起，朋友们会记住彼此的表现。':'已暂停记录和选择影响，原有印象保留。'
    }
    const entries=(s,id,peer)=>s.reputation?.views[id]?.[peer]||[]
    function note(s,id,peer,kind,proof,via){
      if(!enabled(s)||!proof||id===peer||!known(s,id)||!known(s,peer))return
      const list=(s.reputation.views[id]??={})[peer]??=[]
      if(list.some(e=>e.proof===proof&&e.kind===kind))return
      list.unshift({kind,proof,at:s.now,...(via?{via}:{})})
      if(list.length>6)list.pop()
    }
    function both(s,[a,b],kind,proof){
      note(s,a,b,kind,proof)
      note(s,b,a,kind,proof)
    }
    function event(s,e){
      if(!enabled(s))return
      const [a,b]=e.who
      if(e.kind==='review'&&e.source)both(s,e.who,'kept',e.id)
      if(e.kind==='peerCancel'){
        for(const id of e.who){
          const x=s.actors[id],v=x.visit
          if(v&&v.booking===e.source&&x.mode==='peerWait'&&x.place===v.place&&s.now>=v.at+10&&
            s.actors[v.id].visit?.booking===v.booking&&s.actors[v.id].mode!=='peerWait')
            note(s,id,v.id,'wait',e.id)
        }
      }
      if(e.kind==='sale'&&b&&e.recipient===b)note(s,b,a,'meal',e.id)
      if(e.kind==='club'||e.kind==='joint'){
        for(const host of e.who.slice(0,e.kind==='joint'?2:1))
          for(const id of e.who)note(s,id,host,e.kind==='joint'?'host':'club',e.id)
      }
      if(e.kind==='meet'&&e.introducedBy){
        const host=e.introducedBy
        for(const [id,peer] of [[a,b],[b,a]]){
          note(s,id,host,'bridge',e.id)
          const tip=entries(s,host,peer).find(v=>!v.via&&['club','host'].includes(v.kind)&&s.now-v.at<=21*DAY)
          if(tip)note(s,id,peer,tip.kind,tip.proof,host)
        }
      }
    }
    // Only the two hosts commit to a time. A pause, a cancelled plan or
    // nobody answering cannot turn into a one-sided missed appointment.
    function book(s,p,offer){
      if(!enabled(s)||p.due%DAY+30>=1260||E.day(p.due)!==E.day(s.now))return
      p.call={start:p.due,end:p.due+30,seen:{},proof:'call/'+offer.no}
      offer.call=p.due
    }
    function check(s,p,free){
      const q=p.call
      if(!q||!enabled(s)||s.now<q.start)return
      if(s.now<=q.end)for(const id of p.hosts)if(free(s,id))q.seen[id]??=s.now
      const seen=p.hosts.filter(id=>q.seen[id]!=null)
      if(seen.length===2)both(s,p.hosts,'reply',q.proof)
      else if(s.now<q.end){q.checked=s.now;return true}
      // Ignore a window interrupted by a trip or a long scheduling gap.
      else if(seen.length===1&&s.now-q.end<=20&&q.checked>=q.end-20)note(s,seen[0],p.hosts.find(id=>id!==seen[0]),'miss',q.proof)
      delete p.call
    }
    function value(s,id,peer){
      const style=E.friendLife.style(id)
      let sum=0,limit=4,latest=true
      for(const e of entries(s,id,peer)){
        const age=s.now-e.at
        if(age>42*DAY)continue
        if(e.via){if(age<=14*DAY)sum+=1;continue}
        const miss=e.kind==='miss'||e.kind==='wait'
        const listens=e.kind==='repair'||e.kind==='respect'
        const friendly=['bridge','host','club','care','help'].includes(e.kind)
        const points=miss?(style==='regular'?-4:-3):e.kind==='clash'?(style==='review'?-3:-2):
          listens||e.kind==='help'?2+Number(style==='review'&&listens):
          Number(style==='explore'&&friendly||style==='regular'&&['kept','reply'].includes(e.kind))+1
        if(latest&&(miss||e.kind==='clash')&&age<=7*DAY)limit=-1
        sum+=age<=21*DAY?points:Math.trunc(points/2)
        latest=false
      }
      return Math.max(-4,Math.min(limit,sum))
    }
    const weight=(s,id,peer)=>enabled(s)?value(s,id,peer):0
    function trust(s,id,peer,base){
      const change=weight(s,id,peer)
      return Math.max(0,Math.min(6,base+Math.sign(change)*Math.floor(Math.abs(change)/2)))
    }
    function answer(s,id,peer){
      const list=entries(s,id,peer),e=list[0],name=s.roster[peer].name
      if(!e)return '我还没有足够的经历来评价'+name+'。等一起做过些事再说吧。'
      const proof=e.via?s.roster[e.via].name+'介绍我们认识时，说她参加过'+name+'组织的'+(e.kind==='club'?'小聚。':'联谊。'):
        name+lines[e.kind]
      const score=value(s,id,peer),past=list.slice(1).find(x=>['miss','wait','clash'].includes(x.kind)&&s.now-x.at<=42*DAY)
      const sign=past&&!['miss','wait','clash'].includes(e.kind)?(past.kind==='clash'?'之前有过分歧。':'之前有一次没等到她。'):''
      const style=E.friendLife.style(id)
      const view=s.now-e.at>42*DAY?'已经有段日子了，想再接触看看。':
        E.feelings.holds(s,s.actors[id],s.actors[peer])?'还有些话没说开，我想先缓一缓。':
        score<0&&sign?'这次好些了。我想再看看，下回先约别人吧。':
        score<0?'要是有别人能来，我想先约别人。':
        score>=2?(style==='regular'?'有她在我就放心，还想跟她约个老地方。':
          style==='review'?'我信得过她，想把下一页草稿也带给她看。':'下次要找人一起张罗，我愿意信她。'):e.via?'我想自己再了解她。':'我还想再相处看看。'
      return sign+stamp(e.at)+'，'+proof+view
    }
    return {enabled,toggle,note,event,book,check,weight,trust,answer}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayReputation=create
})(globalThis)
