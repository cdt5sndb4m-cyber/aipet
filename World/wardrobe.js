// 个人城的衣柜与到店日程。只在结账事件中动库存和钱，界面只读。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const T=node?require('./tailor.js'):root.BayTailor
  const {site}=T,tryMinutes=8
  function create(E,roll){
    const {city:C,day,weather,log,minutes}=E
    const seller=C.staff.find(n=>n.site===site)
    const base=s=>day(s.now)*1440
    const box=s=>s.floor.retail[site]
    function setup(s){
      if(s.tailoring||!s.groceries)return
      s.tailoring={start:s.now,count:s.commands.length}
      E.groceries.enableClothes(s.groceries)
      s.dressers={}
      for(const id of [...s.ids,...C.staff.map(n=>n.id)])s.dressers[id]=T.wardrobe(s.seed,id)
      const b=box(s)
      b.rack=T.rack()
      b.sold=T.rack()
      b.received=T.rack()
      plan(s)
    }
    function plan(s){
      const b=box(s),q=s.floor.jobs[site]||[]
      // 共享秀姐的搬货班次。已发出的货箱在下一次盘点中也要算数。
      const loads=T.rack()
      for(const g of T.goods){
        const road=q.reduce((v,j)=>v+(j.garments?.[g.id]||0),0)
        loads[g.id]=Math.max(0,5-b.rack[g.id]-road)
      }
      if(Object.values(loads).some(Boolean)){
        const job=q.find(j=>!j.garments&&j.at>=s.now)||E.daily.receive(s,site,0)
        job.garments=loads
      }
      // 先排工作、上下班、约饭与往返，再在剩下的时间里找逛店窗口。
      const d=base(s),rain=weather(s,d+720)==='雨'
      for(const n of C.staff){
        const id=n.id,w=s.dressers[id]
        delete w.trip
        if(w.receipts.length===T.goods.length)continue
        const commute=C.duration(C.route(n.home,n.site),rain)
        const travel=C.duration(C.route(n.home,site),rain)
        const p=s.floor.plans[id]
        const busy=[[d+n.start-commute,d+n.end+commute]]
        if(p)busy.push([p.arrive-p.travel,p.leave+p.travel+15])
        const windows=[]
        for(let at=d+seller.start+12;at+tryMinutes<d+seller.end;at+=12){
          if(at-travel<=s.now||busy.some(([start,end])=>at-travel<end&&at+tryMinutes+travel>start))continue
          windows.push(at-travel)
        }
        if(windows.length)E.daily.schedule(s,windows[roll(s,'woven'+id+d,windows.length)],'browse',id)
        else{
          // 长班店员可在打烊前订货。秀姐留一件在取货柜，晚班结束后仍要走去取。
          const order=Math.max(d+seller.end-20,s.now+1)
          if(order>=d+seller.end)continue
          const depart=Math.max(d+seller.end,d+n.end+commute,p?p.leave+p.travel+15:0)
          if(depart+2*travel+tryMinutes<d+1440)E.daily.schedule(s,order,'reserve',id)
        }
      }
    }
    function hang(s,loads){
      const b=box(s)
      for(const [id,count] of Object.entries(loads)){
        b.rack[id]+=count;b.received[id]+=count
      }
      log(s,'delivery',[],'秀姐把'+Object.keys(loads).filter(k=>loads[k]).map(k=>T.find(k).item+' × '+loads[k]).join('、')+'摆上了货架',{place:site})
    }
    function sell(s,id,g,held=false,recipient){
      const w=s.dressers[id],a=s.actors[id],b=box(s),clerk=held?seller:C.onDuty(site,s.now)
      const cash=a?a.cash:s.floor.wallets[id]
      if(held)b.rack[g.id]++
      if(!clerk||cash<g.price+4||!b.rack[g.id]||!recipient&&T.owned(w,g))return false
      if(recipient){
        const peer=s.actors[recipient]
        if(!E.kindness.valid(s,a,peer,g))return false
        b.rack[g.id]--
      }else T.sale(w,g,b.rack,s.now)
      if(a){
        a.cash-=g.price
        if(!recipient)E.career.sale(s,a,g)
      }
      else s.floor.wallets[id]-=g.price
      s.floor.fund+=g.price
      b.sales=(b.sales||0)+g.price
      b.sold[g.id]++
      const name=a?s.roster[id].name:C.staff.find(n=>n.id===id).name
      const sale=log(s,'sale',a?[id]:[],name+'在织岸花 '+g.price+' 枚买下了'+g.item+(recipient?'，请店员包起来。':''),{place:site,paid:g.price,buyer:id,clerk:clerk.id,sku:g.id})
      if(recipient)E.kindness.wrap(s,a,s.actors[recipient],g,sale)
      return true
    }
    function staffEvent(s,kind,id){
      const w=s.dressers[id]
      if(kind==='checkout'){
        const trip=w.trip
        trip.paid=sell(s,id,T.find(trip.id),trip.held)
        return
      }
      const n=C.staff.find(n=>n.id===id),sky=weather(s)
      const g=T.choose(w,s.floor.wallets[id],box(s).rack,sky,s.floor.plans[id]?.friend?'social':'work',s.now)
      if(!g)return
      const rain=sky==='雨',travel=C.duration(C.route(n.home,site),rain),held=kind==='reserve'
      let depart=s.now
      if(held){
        const p=s.floor.plans[id]
        depart=Math.max(base(s)+seller.end,base(s)+n.end+C.duration(C.route(n.home,n.site),rain),p?p.leave+p.travel+15:0)
        box(s).rack[g.id]--
        log(s,'reserve',[],n.name+'预留了'+g.item+'，下班后去织岸取货',{place:site,buyer:id,sku:g.id})
      }
      const arrive=depart+travel
      w.trip={id:g.id,travel,arrive,held,leave:arrive+tryMinutes}
      E.daily.schedule(s,w.trip.leave,'checkout',id)
    }
    function staffStatus(s,n,t){
      const p=s.dressers?.[n.id].trip
      if(!p||t<p.arrive-p.travel||t>=p.leave+p.travel)return
      if(t<p.arrive)return {mode:'walk',label:p.held?'去织岸取预订的衣服':'去织岸挑衣服',point:C.point(C.route(n.home,site),1-(p.arrive-t)/p.travel)}
      if(t>=p.leave)return {mode:'walk',label:p.paid?'买了'+T.find(p.id).item+'，正在回家':'没买到，回家了',point:C.point(C.route(site,n.home),(t-p.leave)/p.travel)}
      return {site,mode:'shop',spot:'shelf',task:'wait',label:(p.held?'取出预留的':'试穿')+T.find(p.id).item}
    }
    function shopping(s,a,room){
      if(!s.tailoring||a.shoppingDay===day(s.now)||a.place==='boutique'||room<tryMinutes||a.cash<8)return false
      if(s.now%1440<530||s.now%1440>=seller.end)return false
      const there=minutes(s,a.place,'boutique',a),at=s.now+there
      if(!C.onDuty(site,at)||!C.onDuty(site,at+tryMinutes)||
        there+tryMinutes+minutes(s,'boutique',a.place,a)>room)return false
      const w=s.dressers[a.id],occasion=a.date||a.visit?'social':!a.worked?'work':'out'
      const rack=box(s).rack,gift=E.kindness.choose(s,a,rack)
      const reserved=E.kindness.parcel(s,a.id)
      const stock=reserved?{...rack,[reserved.sku]:0}:rack
      const g=gift?T.find(gift.sku):E.career.active(s,a.id)?E.career.shop(s,a,w,stock,weather(s),occasion,at):
        T.choose(w,a.cash,stock,weather(s),occasion,at)
      if(gift)w.recipient=gift.id
      if(!g)return false
      a.shoppingDay=day(s.now);w.fitting=g.id
      return true
    }
    function arrive(s,a){
      const w=s.dressers[a.id],g=T.find(w.fitting)
      E.set(a,'shop','boutique',s.now+tryMinutes,w.recipient?'在织岸挑礼物 · '+g.item:'在织岸试穿'+g.item)
      E.encounter(s,a)
    }
    function finish(s,a){
      const w=s.dressers[a.id],g=T.find(w.fitting)
      if(w.recipient){
        if(!sell(s,a.id,g,false,w.recipient))log(s,'empty',[a.id],s.roster[a.id].name+'暂时没买这份礼物',{place:site})
        delete w.recipient
      }else if(!sell(s,a.id,g))log(s,'empty',[a.id],s.roster[a.id].name+'试完才发现'+g.item+'已经卖完了',{place:site})
      delete w.fitting
    }
    function current(s,id){
      const w=s.dressers?.[id]
      if(!w)return
      const a=s.actors[id],st=a||E.daily.status(s,C.staff.find(n=>n.id===id))
      const task=a?.travel?.task,mode=st.mode
      let occasion='out'
      if(mode==='shop')occasion='shop'
      else if(mode==='work'||task==='work'||st.label==='上班途中')occasion='work'
      // 同桌聊天会把店员的 mode 从 meal 改为 talk，约饭本身还没有结束。
      else if(['appointment','peer','meal'].includes(task)||['wait','together','review','peerWait','meal','eat','queue'].includes(mode)||
        st.label==='去吃饭'||mode==='talk'&&/^seat[0-3]$/.test(st.spot))occasion='social'
      else if(mode==='home'||!task&&a?.place==='home')occasion='home'
      const trial=occasion==='shop'&&!w.recipient?T.find(a?w.fitting:w.trip?.id):null
      const sky=weather(s)
      const value=T.wear(w,sky,occasion,trial,id)
      const exposed=mode==='walk'||mode==='work'&&['pier','plaza','light','track'].includes(a?.place)
      if(exposed&&sky==='雨')value.suit=T.wear(w,sky,'out',null,id).suit
      return {...value,uniform:mode==='work',trial}
    }
    function purchase(s,c){
      const g=T.find(c.sku),b=box(s),p=s.player
      if(!s.tailoring||c.site!==site||!g)throw Error('没有这款衣物')
      if(c.expected!==g.item+'/'+g.price)throw Error('款式或标价有变，请重新选择')
      if(T.owns(p,g))throw Error('已经收进衣柜了')
      if(!b.rack[g.id]||p.cash<g.price)throw Error('已售罄或零钱不足')
      b.rack[g.id]--;b.sold[g.id]++;b.sales=(b.sales||0)+g.price
      p.cash-=g.price;s.floor.fund+=g.price
      p.items.push({item:g.item,time:s.now,site,clerk:seller.name,price:g.price})
      const line=g.item+'已放进衣柜，花了 '+g.price+' 枚金币。'
      log(s,'sale',[],line,{place:site,paid:g.price,clerk:seller.id,sku:g.id,buyer:'player'})
      return line
    }
    return {setup,plan,hang,staffStatus,staffEvent,shopping,arrive,finish,current,purchase,moveIn(s,id){s.dressers[id]=T.wardrobe(s.seed,id)}}
  }
  if(node)module.exports=create
  else root.createBayWardrobe=create
})(globalThis)
