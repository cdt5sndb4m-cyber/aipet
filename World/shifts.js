// 主角的工作由出勤和收货触发。场景、店铺与聊天读同一份当班记录。
(function(root){
  'use strict'
  const X=typeof module==='object'?require('./supply.js'):root.BaySupply
  const cafe='boli92'
  const sorting=5,minutesPerCard=art=>art?6:2
  function gauge(minute,rain){
    const tide=minute*2*Math.PI/745
    return {level:Math.round(4+2*Math.sin(tide))+(rain?1:0),rising:Math.cos(tide)>0}
  }
  function create({day,weather,off,clock,log,stock,schedule,receive,pending,bread}){
    const onDuty=(a,place)=>a?.mode==='work'&&a.place===place&&!a.travel
    const loaf=s=>s.floor.bake
    const baking=s=>loaf(s)?.until>s.now?1:0
    // 混料前这份谷蔬仍在收货箱里。后到的批次也要给同一个面团留料。
    function reserve(s,site,ready,limit){
      if(site!==cafe||!s.arrivals||!limit)return limit
      const x=s.floor.supply,b=x.bins[site],a=s.actors.tangli,p=s.roster.tangli
      const d=day(s.now),t=s.now%1440
      if(!a||off(s,a.id,d)||t+40>p.end||ready&&b.dish!==0)return limit
      let job=loaf(s)
      if(job?.day!==d){
        if(b.stock[0]<2||ready>=11||t>=p.start&&!onDuty(a,'cafe'))return limit
        job=s.floor.bake={day:d,received:s.now}
        if(onDuty(a,'cafe')){
          mix(s,a)
          if(job.start!=null)return Math.min(limit,Math.max(0,11-ready))
          job.cancelled=true
        }
        else schedule(s,d*1440+p.start+35,'releaseFlour','tangli')
      }
      return job.start==null&&!job.cancelled?Math.min(limit,Math.max(0,b.stock[0]-1)):limit
    }
    function mix(s,a){
      const b=loaf(s)
      if(b?.day!==day(s.now)||b.start!=null||b.cancelled||!onDuty(a,'cafe')||s.now+40>a.finish)return
      const ready=stock(s,cafe).stock+pending(s,cafe)
      if(ready>=12||!X.cook(s.floor.supply,cafe,ready,1))return
      b.start=s.now
      b.until=s.now+(a.learned?35:40)
      schedule(s,b.until,'loaf',a.id)
      if(s.player.breadCard)bread.attach(s)
      a.shiftNote={at:s.now,text:'从今天送到的谷蔬里取了一份，开始揉面了。'}
    }
    function start(s,a){
      if(a.id==='wenxin'||a.id==='yuanbao'){
        const art=a.id==='wenxin'
        // 到岗后才拿走这一批。工作中刚写好的卡不能混入，休息日则顺延。
        const cards=s.ids.filter(id=>{
          const c=s.actors[id].postcard
          return c&&(art?c.illustrated==null:c.illustrated!=null&&c.posted==null)
        })
        const until=s.now+sorting+cards.length*minutesPerCard(art)
        if(cards.length&&until<a.finish){
          a.batch={cards,until}
          schedule(s,until,'post',a.id)
        }
      }
      if(a.id==='tangli')mix(s,a)
      if(a.id==='qianqian')a.shiftNote={at:s.now,text:'打开了今天要修的地方志，先量折页的纸边。'}
      if(s.player.breadCard&&(a.id==='tangli'||a.id==='kimi'))bread.overlap(s)
      if(a.id==='chengxi'||a.id==='wenwen'||a.id==='wandeng'){
        a.checkAt=Math.min(a.finish-1,s.now+8)
        if(a.checkAt>s.now)schedule(s,a.checkAt,'inspection',a.id)
      }
    }
    function handle(s,kind,id){
      const a=s.actors[id]
      if(kind==='post'){
        if(a?.batch?.until!==s.now)return
        const {cards}=a.batch,art=id==='wenxin'
        delete a.batch
        if(!onDuty(a,art?'books':'plaza'))return
        for(const author of cards)s.actors[author].postcard[art?'illustrated':'posted']=s.now
        a.shiftNote={at:s.now,text:art?'给 '+cards.length+' 张明信片画完了封面，等钟楼收件。':
          '给 '+cards.length+' 张明信片盖好了邮戳，放进钟楼的取信格了。'}
        log(s,'post',[id],s.roster[id].name+a.shiftNote.text,{place:a.place})
      }else if(kind==='inspection'){
        if(!onDuty(a,id==='wandeng'?'light':'pier')||a.checkAt!==s.now)return
        const wet=weather(s)==='雨'
        // 游戏水尺按东八区日期连续涨落，约十二小时二十五分钟一周期。
        const {level:step,rising}=gauge(s.timeline.epochDay*1440+s.now,wet)
        const text=id==='wenwen'?'望远镜里，水线在第 '+step+' 级台阶。'+(rising?'还在涨！你猜下一朵浪能再够高一点吗？':'在退潮啦！这回能看见几只小螺呢？'):
          id==='chengxi'?'海水到石阶第 '+step+' 级，'+(rising?'还在往上涨。':'正慢慢往下退。'):
          ['防波堤','码头','外海','入港处'][Math.floor((s.now%1440-s.roster[id].start)/60)%4]+
          (wet?'的灯罩沾了雨水，擦干后又看清了两次闪光。':'的灯连闪两下，隔了三秒又亮了。')
        a.shiftNote={at:s.now,text}
        a.checkAt=s.now+60
        if(a.checkAt<a.finish)schedule(s,a.checkAt,'inspection',id)
      }else if(kind==='releaseFlour'){
        const b=loaf(s)
        if(!b||b.start!=null||b.day!==day(s.now))return
        b.cancelled=true
        receive(s,cafe,12)
      }else if(kind==='loaf'){
        const b=loaf(s)
        if(b?.until!==s.now)return
        const store=stock(s,cafe)
        store.stock++;store.received++
        store.braidedThrough=Math.max(store.sold,store.braidedThrough||0)+1
        a.shiftNote={at:s.now,text:'辫子面包三明治出炉了，今天这盘只做了一份。'}
        log(s,'delivery',[id],s.roster[id].name+'在云端咖啡上架了一份辫子面包三明治',{place:'cafe',units:1})
        if(s.player.breadCard)bread.cooked(s,store.braidedThrough)
      }
    }
    function onCounter(s){
      const store=stock(s,cafe)
      return store.sold<store.braidedThrough&&store.stock>0
    }
    function label(s,site,offer){
      if(s.floor&&site===cafe&&onCounter(s)){
        return {...offer,item:'辫子面包三明治',
          ...(s.player.breadCard&&bread.onShelf(s)?{taste:s.player.breadCard.taste}:{})}
      }
      return offer
    }
    function port(s,a){
      if(!onDuty(a,'pier'))return
      if(!s.floor?.supply)return {spot:'pierGoods',task:'write',label:'核对码头的出入库单'}
      const shipment=X.pier(s.floor.supply,s.now)
      const {phase,stock,pending,road}=shipment
      const label={
        market:'对照银沙鱼市的轮供单，码头这期不出货',
        load:'和陆行装车，交接 '+pending+' 包海产',
        pack:'核对 '+pending+' 包海产的封签，等陆行来取',
        count:'对着鱼箱清点库存，还剩 '+stock+' 包海产',
        sent:'核对出库单，陆行车上还有 '+road+' 包海产',
        closed:'趁休渔清点空鱼箱，核对冷库清单',
        empty:'登记空鱼箱，等下一批渔船靠岸'
      }[phase]
      return {spot:'pierGoods',task:phase==='load'?'fetch':'write',label,shipment}
    }
    // The current card is derived from the existing batch. Late arrivals
    // cannot move that cursor, including after a save or a day off.
    function desk(s,spot){
      const art=spot==='ink',a=s.actors[art?'wenxin':'yuanbao']
      if(!a||!['mail','ink'].includes(spot))return null
      const cards=mail(s)
      const ready=art?[]:cards.filter(c=>c.posted!=null&&c.claimed==null).map(c=>c.id)
      const waiting=cards.filter(c=>art?c.illustrated==null:c.illustrated!=null&&c.posted==null)
      const active=onDuty(a,art?'books':'plaza')
      const batch=active&&a.batch?.until>s.now?a.batch:null
      const count=batch?.cards.length||0,queued=Math.max(0,waiting.length-count)
      const state={spot,ready,queued,count}
      if(!count)return {...state,stage:!active?'away':art?'bookplate':'ledger'}
      const span=minutesPerCard(art),left=batch.until-s.now
      const elapsed=count*span-left
      if(elapsed<0)return {...state,stage:'sort',left,done:0}
      const done=Math.floor(elapsed/span),minute=elapsed%span
      const author=batch.cards[done]
      return {...state,stage:art?'paint':minute?'stamp':'check',left,done,minute,span,author}
    }
    function correspondence(s,a){
      const art=a.id==='wenxin',spot=art?'ink':'mail'
      const post=desk(s,spot)
      if(!post||post.stage==='away')return
      const {stage,count,author,done}=post
      const name=author?s.roster[author].name:''
      const task=stage==='stamp'?'stamp':stage==='paint'||stage==='bookplate'?'brush':'write'
      const label={
        ledger:'整理今天的投递簿',bookplate:'给图书馆的藏书票画白鹤',
        sort:'清点这批 '+count+' 张明信片，按寄件人排好',
        check:'核对'+name+'这张卡片的收件人',stamp:'给'+name+'的明信片盖船锚戳',
        paint:'给'+name+'的明信片画封面'
      }[stage]+(author?' · 第 '+(done+1)+' / '+count+' 张':'')
      return {spot,task,label,post}
    }
    // The two cafe hands work next to the clerk. Their observations must
    // never print a second ticket or reserve a second portion of bread.
    function cafeDesk(s,a){
      if(a.id==='gemini'){
        const active=s.floor.orders?.filter(o=>o.site===cafe&&o.sat<=s.now&&
          o.send!=null&&s.now<=o.send&&s.now<o.until).sort((a,b)=>a.send-b.send)[0]
        const n=stock(s,cafe).stock
        if(active)return {task:'write',spot:'coffee',desk:'ticket',seat:active.seat,
          label:'核对'+(active.seat<2?'一':'二')+'桌的'+(active.dish||'餐点')+'小票'}
        if(!n)return {task:'write',spot:'coffee',desk:'empty',label:'写下售罄的品项，等下一批到货'}
        return {task:'write',spot:'coffee',desk:'cup',label:'擦干净咖啡杯，收好杯碟'}
      }
      if(a.id==='kimi'){
        const r=s.player.breadCard
        if(r?.drawing)return {task:'write',spot:'pastry',desk:'crumbNote',taste:r.taste,
          minuteOnCard:s.now-r.drawing.start,model:r.drawing.model,
          label:'在口感卡上画'+(r.drawing.model==='loaf'?'辫子面包':'棠梨的配方')+'，给'+bread.name[r.taste]+'点一颗星'}
        const b=loaf(s),braid=b?.day===day(s.now)&&b.until<=s.now
        if(!braid)return {task:'write',spot:'pastry',desk:'crescent',label:'拿月牙模在纸上试排明天的点心'}
        const source=onCounter(s)?'柜台上的辫子面包':'棠梨的配方'
        return {task:'write',spot:'pastry',desk:'braid',label:'照着'+source+'，给明天的点心描花样'}
      }
    }
    function activity(s,a){
      if(a.mode!=='work'||a.travel)return
      if(a.place==='cafe'&&s.floor&&['gemini','kimi'].includes(a.id))return cafeDesk(s,a)
      if(a.id==='shen')return port(s,a)
      if(a.id==='gpt')return {spot:'accounts',task:'write',label:'在钟楼旁核对街区的账本'}
      if(a.id==='qianqian')return {task:'write',label:'图书馆修整地方志的折页，先量好纸边再下剪'}
      if(a.id==='wenxin'||a.id==='yuanbao')return correspondence(s,a)
      if(a.id==='tangli'){
        const b=loaf(s),spot='bench'
        if(baking(s)){
          const t=s.now-b.start,left=b.until-s.now
          const card=s.player.breadCard
          const taste=card?.batch?.start===b.start?card.taste:null
          const bench=(task,step,start,end,label)=>({spot,task,
            label:taste&&step==='braid'?bread.method[taste]:label,
            bake:{step,minute:t-start,span:end-start,...(taste?{taste}:{})}})
          const total=t+left
          if(t<6)return bench('knead','mix',0,6,'在案板上揉面')
          if(t<10)return bench('knead','braid',6,10,'把三股面团编成辫子')
          if(left>12)return bench('write','proof',10,total-12,'面团在醒发，记下计时器的读数')
          if(left>2)return bench('oven','oven',total-12,total-2,'等辫子面包烤到金黄')
          return bench('plate','plate',total-2,total,left===2?'放稳案板，把出炉的面包横着切开':'铺上菜叶和金黄的蔬饼，合起面包')
        }
        const done=b?.day===day(s.now)&&b.until<=s.now
        return {spot,task:'write',desk:done?'tasting':'ledger',label:done?'记录试烤口感':'核对谷蔬到货单，整理试烤配方'}
      }
      const working=a.checkAt-s.now<=8&&a.checkAt<a.finish
      if(a.id==='wenwen')return {task:working?'scope':'write',label:working?'码头用小望远镜找水线':'码头画下石阶上的潮痕'}
      if(a.id==='chengxi')return {spot:'rail',task:working?'scope':'write',label:working?'用望远镜对准水尺':'记录水位，画下石阶旁的礁石'}
      if(a.id==='wandeng')return {spot:'lantern',task:working?'light':'write',label:working?'提起星灯，核对闪光间隔':'往夜航图上标记路口'}
    }
    function note(s,a){
      const n=a.shiftNote
      if(!n)return null
      return {at:n.at,when:(day(n.at)===day(s.now)?'今天':'第 '+(day(n.at)+1)+' 天')+' '+clock(n.at),text:n.text}
    }
    function mail(s){
      return s.ids.filter(id=>s.actors[id].postcard).map(id=>({id,...s.actors[id].postcard})).sort((a,b)=>b.written-a.written)
    }
    return {reserve,baking,start,handle,label,activity,note,mail,desk}
  }
  create.gauge=gauge
  if(typeof module==='object')module.exports=create
  else root.createBayShifts=create
})(globalThis)
