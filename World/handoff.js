// A particular empty return crate stays at the shop. Its handle can
// change without creating inventory, assigning a job or moving any wages.
(function(root){
  'use strict'
  const C=typeof module==='object'?require('./city'):root.BayCity
  const shop='boli66',warehouse='xingang70'
  const keeper=C.onDuty(shop,480)
  const open=t=>t%1440>=360&&t%1440<1380
  const morning=t=>Math.floor(t/1440)*1440+(t%1440>=1380?1440:0)+360
  const onSite=s=>s.player.site===shop&&s.player.room===C.sites[shop].rooms[0].key
  const present=s=>onSite(s)&&!s.player.trip&&!s.player.busy
  const available=(s,staff)=>!!staff&&staff.id===keeper.id&&C.onDuty(shop,s.now)?.id===keeper.id
  const actions=['turnHandle','readTag','boxThanks']
  function apply(E,s,c){
    const p=s.player,b=p.blueBox
    E.presence.ensureFree(s)
    if(!s.tailoring||!s.floor?.supply||c.site!==shop||!onSite(s))throw Error('先到新港便利店的柜台前吧。')
    const clerk=C.onDuty(shop,s.now)
    if(c.type==='turnHandle'){
      if(open(s.now)||!clerk)throw Error('仓库收工后，夜班才把空箱留在柜台边。')
      if(b)throw Error('提手已经翻出来了。')
      p.blueBox={turned:s.now,witness:clerk.id}
      return '把提手留在外边了。没接单，也不用等早班。'
    }
    if(b?.wrapped==null)throw Error('蓝箱上还没有新的字迹。')
    if(c.type==='readTag'){
      if(b.seen!=null)throw Error('已经读过箱签。')
      b.seen=s.now
      return '小姚在箱签背后留了一行字。'
    }
    if(c.type!=='boxThanks'||!['cloth','handle'].includes(c.topic))throw Error('请选择想对小姚说的话。')
    if(b.met!=null)throw Error('已经和小姚聊过这只箱子了。')
    if(b.seen==null)throw Error('先读读箱签吧。')
    if(!available(s,clerk))throw Error('等小姚在店里再和她说吧。')
    if(E.daily.status(s,keeper).task!=='serve')throw Error('等她忙完回到柜台再聊吧。')
    b.met=s.now;b.topic=c.topic
    return '小姚认出你了。'
  }
  function matching(s,job){
    const b=s.player.blueBox
    return !!b&&b.wrapped==null&&job?.site===shop&&job.worker===keeper.id&&
      job.units>0&&job.at>=b.turned&&C.onDuty(shop,job.ready)?.id===keeper.id
  }
  function carrying(s,job,t){
    return matching(s,job)&&t>=job.ready&&t<job.end
  }
  // Called by the existing shelf transaction, including offline replay.
  // Clock changes, opening a panel or a shift starting cannot sign the tag.
  function returned(s,job){
    if(!matching(s,job)||s.now!==job.end)return
    Object.assign(s.player.blueBox,{wrapped:s.now,by:job.worker,batch:job.at,units:job.units})
  }
  function view(E,s){
    const b=s.player.blueBox,t=s.now
    const working=available(s,C.onDuty(shop,t))
    const ready=working&&E.daily.status(s,keeper).task==='serve'
    const busy=carrying(s,s.floor?.jobs[shop]?.[0],t)
    return {here:present(s),night:!open(t),clerk:C.onDuty(shop,t)?.name,
      phase:!b?'folded':busy?'carried':b.wrapped==null?'waiting':b.seen==null?'letter':b.met==null?'signed':'friends',
      working,ready}
  }
  const api={shop,warehouse,keeper,open,morning,onSite,present,actions,apply,carrying,returned,view}
  if(typeof module==='object')module.exports=api
  else root.BayHandoff=api
})(globalThis)
