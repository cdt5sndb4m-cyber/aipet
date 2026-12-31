// 手机与私聊共用同一份居民消息。已读位置只在本机保存，不参与游戏回放。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const E=node?require('./engine.js'):root.BayWorld
  const B=node?require('./catalog.js'):root.BayCatalog
  const F=node?require('./faces.js'):root.BayFaces
  const key='aipet.bay.phone.v1'
  function contact(s,id){
    if(typeof id!=='string'||!E.presence.known(s,id)||!s.ids.includes(id))return
    const p=s.roster[id],a=s.actors[id]
    if(p?.id!==id||a?.id!==id||!F.validName(p.name))return
    if(p.custom)return /^guest[1-9]\d*$/.test(id)?p:undefined
    if(Object.hasOwn(B.profiles,id)||s.sisters&&B.sisters.some(r=>r.id===id))return p
  }
  function create(storage){
    if(storage===undefined&&!node)try{storage=root.localStorage}catch{}
    const marks=new Map()
    let active=null,restore=true
    function reset(){
      active=null
      marks.clear()
      restore=false
      try{storage?.removeItem(key)}catch{}
    }
    function use(s){
      if(active===s)return
      if(active)reset()
      active=s
      if(!restore)return
      restore=false
      try{
        const raw=storage?.getItem(key)
        if(!raw||raw.length>8192)return
        const [seed,epoch,start,rows]=JSON.parse(raw)
        if(seed!==s.seed||epoch!==(s.timeline?.epochDay??-1)||start!==(s.timeline?.start??0)||!Array.isArray(rows))return
        for(const row of rows){
          if(!Array.isArray(row)||row.length!==4||!row.every(Number.isSafeInteger))continue
          const [index,since,source,n]=row,id=s.ids[index]
          if(!contact(s,id))continue
          const c=s.player.contacts[id]
          if(c.since===since&&(c.source??-1)===source&&n>=0&&n<=E.messageCursor(s.actors[id]).incoming)marks.set(id,n)
        }
      }catch{} // 私密浏览、空间不足或损坏的本机标记都不影响收发。
    }
    function read(s,id){
      if(!contact(s,id))return false
      use(s)
      const n=E.messageCursor(s.actors[id]).incoming
      if(marks.get(id)===n)return true
      marks.set(id,n)
      // 只写数字。没有姓名、正文、头像、模型配置或私人记忆。
      const rows=Array.from(marks,([who,count])=>{
        const c=s.player.contacts[who]
        return [s.ids.indexOf(who),c.since,c.source??-1,count]
      })
      try{storage?.setItem(key,JSON.stringify([s.seed,s.timeline?.epochDay??-1,s.timeline?.start??0,rows]))}catch{}
      return true
    }
    function list(s){
      use(s)
      const rows=[]
      let unread=0
      for(const id of Object.keys(s.player.contacts)){
        const p=contact(s,id)
        if(!p)continue
        const a=s.actors[id],since=s.player.contacts[id].since
        const {incoming,order}=E.messageCursor(a),latest=a.messages.at(-1)
        const last=latest?.time>=since?latest:null
        const seen=marks.get(id)
        // 旧档没有已读信息，只提示最后一批尚未接话的来信。
        // 之后按序号计算，且不把已移出 60 条窗口的消息算进红点。
        let n=0
        for(let i=a.messages.length-1;i>=0;i--){
          const m=a.messages[i]
          if(m.time<since||seen==null&&m.role==='user')break
          if(m.role==='assistant')n++
        }
        if(seen!=null)n=Math.min(n,incoming-seen)
        unread+=n
        rows.push({id,name:p.name,at:last?.time??since,role:last?.role||'',text:last?.text||'',
          unread:n,asleep:a.mode==='sleep',queued:a.inbox.length>0,order})
      }
      rows.sort((a,b)=>b.at-a.at||b.order-a.order)
      for(const row of rows)delete row.order
      const letters=[]
      let ready=0
      for(const c of E.daily.shifts.mail(s)){
        const p=contact(s,c.id)
        if(!p||!B.star(p))continue
        if(c.posted!=null&&c.claimed==null)ready++
        const stage=c.claimed!=null?'已签收':c.posted!=null?'等你来取':c.illustrated!=null?'等邮差盖戳':'等图书馆配画'
        letters.push({id:c.id,name:p.name,stage,at:c.claimed??c.posted??c.illustrated??c.written})
      }
      letters.sort((a,b)=>b.at-a.at)
      return {rows,unread,letters,ready}
    }
    return {list,read,reset}
  }
  const api={create}
  if(node)module.exports=api
  else root.BayPhone=api
})(globalThis)
