// Transfers settle in the existing shop or wallet. A parcel has one owner
// until its actual hand-off. No timers, debt collection or offline dice.
(function(root){
  'use strict'
  const T=typeof module==='object'?require('./tailor.js'):root.BayTailor
  function create(E,B){
    const {pair,DAY,stamp}=E
    const member=a=>E.career.member(a.id)
    const parcel=(s,id)=>s.giving?.parcels[id]
    const find=(s,a,b)=>s.giving.pairs[pair(a.id,b.id)]
    const due=(r,id)=>r?.thanks?.to===id
    function friends(s,a,b){
      return a!==b&&member(a)&&member(b)&&(s.bonds[pair(a.id,b.id)]||0)>=2&&!E.feelings.holds(s,a,b)
    }
    function ready(s,a,b){
      const k=s.giving,r=find(s,a,b)
      if(!friends(s,a,b)||parcel(s,a.id)?.from===b.id||parcel(s,b.id)?.from===a.id)return false
      if([a,b].some(x=>s.now-(k.last[x.id]??-DAY)<DAY))return false
      if(r?.thanks)return due(r,a.id)&&s.now-r.thanks.at>=2*DAY
      return !r?.last||s.now-r.last.at>=7*DAY
    }
    function spare(s,a,price,gift=false){
      const p=E.career.plan(s,a)
      if(gift&&(p.cut||p.stress))return false
      return a.cash>=p.floor+price
    }
    function settle(s,a,b,kind,item,cost,source,purchase){
      const from=a.id,to=b.id,k=s.giving,key=pair(from,to)
      const r=k.pairs[key]??={},previous=r.thanks
      const e={at:s.now,from,to,kind,item,cost,source,place:a.place}
      if(purchase!=null)e.purchase=purchase
      // A return closes the original kindness without creating another debt.
      if(previous){
        e.reply={at:previous.at,kind:previous.kind,item:previous.item,source:previous.source}
        delete r.thanks
      }else r.thanks=e
      k.received[to]=e
      r.last=e
      k.last[from]=k.last[to]=s.now
      k.history.unshift(e)
      if(k.history.length>96)k.history.pop()
      s.bonds[key]=Math.min(100,(s.bonds[key]||0)+1)
      if(kind==='help'||kind==='meal')E.memoir.take(s,from,to,kind,source,a.place,kind==='meal'?item:undefined)
      E.feelings.thank(s,from,to)
      if(kind!=='meal')E.reputation.note(s,to,from,kind,source)
      if(s.buddies?.active)E.buddies.encounter(s,[from,to],'care',a.place,source)
      if(s.moods)E.moods.social(s,'kindness',from,to,source)
    }
    function host(s,a,price){
      if(!member(a)||!s.floor?.supply)return
      const b=E.daily.companion(s,a,a.dining.site,s.now)
      if(b&&ready(s,b,a)&&spare(s,b,price))return b
    }
    function treat(s,b,a,sale,dish){
      settle(s,b,a,'meal',dish,sale.paid,sale.id)
    }
    function meet(s,a,b,record){
      if(!friends(s,a,b)||a.place!==b.place||a.travel||b.travel||
        ![a,b].every(x=>['eat','rest','practice','empty'].includes(x.mode)&&x.next-s.now>=2))return
      const k=s.giving,key=pair(a.id,b.id),r=k.pairs[key]??={}
      if(r.met===record.id)return
      r.met=record.id
      for(const [x,y] of [[a,b],[b,a]]){
        const p=parcel(s,y.id)
        if(p?.from!==x.id)continue
        const g=T.find(p.sku)
        s.dressers[y.id].receipts.push({id:g.id,at:s.now,from:x.id})
        delete k.parcels[y.id]
        settle(s,x,y,'gift',g.item,g.price,record.id,p)
        return
      }
      // Each person shares her own wish here. A shopper can't consult a
      // stranger's diary or the player's messages for a present.
      r.wishes={}
      for(const x of [a,b]){
        const g=E.career.plan(s,x).item
        if(g)r.wishes[x.id]=g.id
      }
      r.at=s.now
      for(const [x,y] of [[a,b],[b,a]]){
        // The person short of cash asks in private, without disclosing
        // her balance to the world log or friends of friends.
        if(y.cash>2||!ready(s,x,y)||!spare(s,x,2))continue
        x.cash-=2
        y.cash+=2
        settle(s,x,y,'help','两枚应急钱',2,record.id)
        return
      }
    }
    function valid(s,a,b,g){
      if(!s.giving?.active||!ready(s,a,b)||!spare(s,a,g.price,true))return false
      if(parcel(s,b.id)||Object.values(s.giving.parcels).some(p=>p.from===a.id))return false
      const r=find(s,a,b),w=s.dressers[b.id]
      return r?.wishes?.[b.id]===g.id&&!T.owned(w,g)&&w.fitting!==g.id
    }
    function choose(s,a,stock){
      if(!s.giving?.active||!member(a))return
      const options=[]
      for(const id of s.ids){
        const b=s.actors[id],r=find(s,a,b),sku=r?.wishes?.[id]
        if(!sku||!stock[sku]||!valid(s,a,b,T.find(sku)))continue
        const repay=due(r,a.id)
        if(!repay&&s.bonds[pair(a.id,id)]<4)continue
        options.push({id,sku,score:repay?200:s.bonds[pair(a.id,id)],at:r.at})
      }
      return options.sort((x,y)=>y.score-x.score||y.at-x.at)[0]
    }
    function wrap(s,a,b,g,sale){
      s.giving.last[a.id]=s.now
      s.giving.parcels[b.id]={from:a.id,sku:g.id,at:s.now,receipt:sale.id,wish:find(s,a,b).at}
    }
    function view(s,id){
      const k=s.giving
      if(!k||!E.career.member(id)||!E.residents.known(s,id))return
      const name=x=>E.residents.known(s,x)?s.roster[x].name:'一位朋友'
      const describe=e=>e.kind==='meal'?'请我吃了'+e.item:e.kind==='gift'?'送了我'+e.item:'给了我两枚应急钱'
      const lines=k.history.filter(e=>e.from===id||e.to===id).slice(0,4).map(e=>{
        const outgoing=e.from===id,peer=name(outgoing?e.to:e.from)
        const words=outgoing?(e.kind==='meal'?'我请'+peer+'吃了'+e.item:e.kind==='gift'?'我把'+e.item+'送给了'+peer:peer+'说手头有点紧，我给她留了两枚应急钱'):peer+describe(e)
        const why=e.reply?(outgoing?'上回她'+describe(e.reply)+'，这次换我来。':'她还记着我上次的心意。'):''
        return {at:stamp(e.at),words:words+'。'+why,cost:e.cost,kind:e.kind,reply:e.reply&&stamp(e.reply.at),place:B.places[e.place].name,
          bought:e.purchase&&stamp(e.purchase.at)}
      })
      const owed=Object.values(k.pairs).map(r=>r.thanks).filter(e=>e?.to===id).sort((a,b)=>b.at-a.at)[0]
      const parcelFor=Object.entries(k.parcels).find(([,p])=>p.from===id)
      const packed=parcelFor&&T.find(parcelFor[1].sku)
      const memory=k.received[id]
      const received=memory?stamp(memory.at)+'，'+name(memory.from)+describe(memory)+'。':''
      const plan=packed?'在织岸花了 '+packed.price+' 枚买下'+packed.item+'，下次碰见'+name(parcelFor[0])+'再亲手送出。':
        owed?stamp(owed.at)+'，'+name(owed.from)+describe(owed)+'。等手头宽裕些，也想为她做点事。':''
      return {lines,plan,received}
    }
    function answer(s,id,thanks){
      const v=view(s,id)
      if(!v)return '还没记过这些事。'
      if(thanks)return v.received||'最近还没有记下谁帮过我。'
      const line=v.lines[0]
      return line?line.at+'，在'+line.place+'，'+line.words:'最近还没有记下这样的事。'
    }
    return {host,treat,meet,parcel,choose,valid,wrap,view,answer}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayKindness=create
})(globalThis)
