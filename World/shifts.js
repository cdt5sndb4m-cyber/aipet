// 主角的工作由出勤和收货触发。场景、店铺与聊天读同一份当班记录。
(function(root){
  'use strict'
  const X=typeof module==='object'?require('./supply.js'):root.BaySupply
  const cafe='boli92'
  function gauge(minute,rain){
    const tide=minute*2*Math.PI/745
    return {level:Math.round(4+2*Math.sin(tide))+(rain?1:0),rising:Math.cos(tide)>0}
  }
  function create({day,weather,off,clock,log,stock,schedule,receive,pending}){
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
        const until=s.now+5+cards.length*(art?6:2)
        if(cards.length&&until<a.finish){
          a.batch={cards,until}
          schedule(s,until,'post',a.id)
        }
      }
      if(a.id==='tangli')mix(s,a)
      if(a.id==='chengxi'||a.id==='wandeng'){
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
        if(!onDuty(a,id==='chengxi'?'pier':'light')||a.checkAt!==s.now)return
        const wet=weather(s)==='雨'
        // 游戏水尺按东八区日期连续涨落，约十二小时二十五分钟一周期。
        const {level:step,rising}=gauge(s.timeline.epochDay*1440+s.now,wet)
        const text=id==='chengxi'?'海水到石阶第 '+step+' 级，'+(rising?'还在往上涨。':'正慢慢往下退。'):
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
      }
    }
    function label(s,site,offer){
      if(s.floor&&site===cafe){
        const store=stock(s,cafe)
        if(store.sold<store.braidedThrough&&store.stock>0)return {...offer,item:'辫子面包三明治'}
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
    function activity(s,a){
      if(a.mode!=='work'||a.travel)return
      if(a.id==='shen')return port(s,a)
      if(a.id==='gpt')return {spot:'accounts',task:'write',label:'在钟楼旁核对街区的账本'}
      if(a.id==='wenxin')return {spot:'ink',task:'brush',label:a.batch?'给 '+a.batch.cards.length+' 张明信片画封面':'用毛笔描绘图书馆藏书票'}
      if(a.id==='yuanbao')return {spot:'mail',task:'stamp',label:a.batch?'核对收件人，给 '+a.batch.cards.length+' 张卡片盖戳':'在钟楼分拣街坊的信件'}
      if(a.id==='tangli'){
        const b=loaf(s),spot='bench'
        if(baking(s)){
          const t=s.now-b.start,left=b.until-s.now
          if(t<10)return {spot,task:'knead',label:'在案板上揉面、编辫子'}
          if(left>12)return {spot,task:'write',label:'面团在醒发，记下计时器的读数'}
          if(left>2)return {spot,task:'oven',label:'等辫子面包烤到金黄'}
          return {spot,task:'plate',label:'把出炉的面包装盘'}
        }
        const done=b?.day===day(s.now)&&b.until<=s.now
        return {spot,task:'write',label:done?'记录试烤口感':'核对谷蔬到货单，整理试烤配方'}
      }
      const working=a.checkAt-s.now<=8&&a.checkAt<a.finish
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
    return {reserve,baking,start,handle,label,activity,note,mail}
  }
  create.gauge=gauge
  if(typeof module==='object')module.exports=create
  else root.createBayShifts=create
})(globalThis)
