// 新区每户独立收支。日程按道路和班次编排，镜头只读取已经结算的结果。
(function(root){
  'use strict'
  const C=typeof module==='object'?require('./city'):root.BayCity
  const F=typeof module==='object'?require('./fixtures'):root.BayFixtures
  const S=typeof module==='object'?require('./supper'):root.BaySupper
  const B=typeof module==='object'?require('./transit'):root.BayTransit
  let clothes
  const tailor=()=>clothes??=(typeof module==='object'?require('./tailor.js'):root.BayTailor)
  const day=1440,capacity=46,opening=81,item='时蔬篮'
  const districts=C.zones.slice(1),departures=[660,1010]
  const transport=(z,rain)=>C.duration(C.route(z.orchard,z.market),rain)
  const time=(a,b,rain)=>C.duration(C.route(a,b),rain)
  const tables=[]
  // 一份班表供全城复用。到货先于同分钟买菜。每户只在到摊后结一次账。
  const order={deliver:0,pay:1,load:2,buy:3,unpack:4,cook:5}
  const compare=(a,b)=>order[a.kind]-order[b.kind]||a.index-b.index
  function agenda(rain){
    const key=Number(rain)
    if(tables[key])return tables[key]
    const rows=[]
    for(const z of districts){
      const add=(at,kind,index)=>rows.push({at,n:z.n,kind,index})
      const travel=transport(z,rain)
      for(const [i,depart] of departures.entries()){
        add(depart,'load',i)
        add(depart+travel+2,'deliver',i)
      }
      z.locals.forEach((p,i)=>{
        add(p.end,'pay',i)
        add(p.end+time(p.site,z.market,rain)+2,'buy',i)
        const back=p.end+34+time(z.market,p.home,rain)
        add(back,'unpack',i)
        add(back+2,'cook',i)
      })
    }
    // 每日只遍历到期时点，离线补算与逐分钟推进使用同一顺序。
    const slots=Array.from({length:day},()=>[])
    for(const event of rows)slots[event.at].push(event)
    for(const list of slots)list.sort(compare)
    return tables[key]=slots
  }
  const timing=new WeakMap()
  function adjusted(rain,late){
    if(!late)return agenda(rain)
    if(timing.has(late))return timing.get(late)
    const base=agenda(rain),slots=base.slice(),changed=new Set()
    const edit=at=>{
      if(!changed.has(at)){slots[at]=base[at].slice();changed.add(at)}
      return slots[at]
    }
    for(const list of base)for(const e of list){
      const delay=late[e.n]?.[e.index]
      if(!delay||e.kind==='deliver'||e.kind==='load')continue
      const old=edit(e.at),at=e.at+delay.end-C.zones[e.n].locals[e.index].end
      old.splice(old.indexOf(e),1)
      if(at<day&&(!delay.home||e.kind==='pay'))edit(at).push({...e,at})
    }
    for(const at of changed)slots[at].sort(compare)
    timing.set(late,slots)
    return slots
  }
  function fresh(t,rainAt,socialAt=0,routesAt){
    const g={at:Math.floor(t/day)*day-1,rows:[null]}
    for(const z of districts)g.rows.push({
      pool:opening,stock:0,returned:-1,run:null,harvested:0,exported:0,receipts:0,sales:0,
      sold:0,short:0,missed:0,cooked:0,history:[],
      homes:z.locals.map(()=>({cash:4,carry:0,pantry:0,wages:0,rent:0,spent:0,bought:0,meals:0,hungry:0,
        lastBuy:-1,lastTry:-1,lastMeal:-1}))
    })
    S.enable(g,socialAt)
    B.enable(g,B.midnight(t))
    if(routesAt!==undefined)g.transit.routesAt=Math.max(g.transit.start,routesAt)
    advance(g,t,rainAt)
    return g
  }
  const price=r=>r.stock<=4?3:r.stock>=26?1:2
  function remember(row,at,who,units,cost){
    row.history.push({at,who,units,cost})
    if(row.history.length>5)row.history.shift()
  }
  // 每个集市独立记账。衣物最多六件，将所有权压缩为六位，购入款式可直接推算支出。
  const glyphs='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'
  function enableClothes(g){
    if(g.outlets)return
    g.outlets=true
    for(const r of g.rows.slice(1)){
      r.rack=tailor().rack()
      r.unpacked=tailor().rack()
      for(const p of r.homes){p.clothes=0;p.fitted=-1}
    }
  }
  function wardrobe(id,bits){
    const T=tailor(),w=T.wardrobe(917,id)
    for(const [k,g] of T.goods.entries())if(bits&(1<<k))w.receipts.push({id:g.id})
    return w
  }
  function clothesCost(bits){
    return bits?tailor().goods.reduce((v,g,i)=>v+(bits&(1<<i)?g.price:0),0):0
  }
  function browse(g,e,t,sky){
    const r=g.rows[e.n],p=r.homes[e.index],d=Math.floor(t/day)
    if(p.cash<6||p.clothes===63||p.carry+p.pantry+p.parcel<1||p.fitted>=d*day)return
    const w=wardrobe(C.zones[e.n].locals[e.index].id,p.clothes),T=tailor()
    if(p.fitted>=0&&d-Math.floor(p.fitted/day)<w.pace)return
    const occasion=S.paired(r,e.index)?'social':d%3===0?'work':'out'
    const item=T.choose(w,p.cash,r.rack,sky,occasion,t,2)
    if(!item)return
    r.rack[item.id]--;r.pool+=item.price;p.cash-=item.price
    p.clothes|=1<<T.goods.indexOf(item);p.fitted=t
  }
  function styles(g,sky){
    if(!g?.outlets)return
    return {sky,bits:g.rows.slice(1).map(r=>r.homes.map(p=>glyphs[p.clothes]).join('')).join('')}
  }
  function dress(p,data){
    if(!data||p.ix===undefined)return p
    const bits=typeof data.bits==='string'?glyphs.indexOf(data.bits[p.ix]):data.bits,T=tailor()
    if(!Number.isInteger(bits)||bits<0||bits>63||!T.labels.includes(data.sky))throw Error('街坊穿搭无效')
    const w=wardrobe(p.id,bits)
    // A guest is still visiting while they help cook. The kitchen task
    // must not make them change into their at-home outfit mid-visit.
    const home=p.site===p.home&&!p.visiting&&['home','cook','meal'].includes(p.mode)
    const occasion=p.mode==='work'?'work':home?'home':
      p.visiting||p.visitRoom||p.mode==='visit'||p.partner?'social':'out'
    const f=typeof module==='object'?require('./faces.js'):root.BayFaces
    const folk=typeof module==='object'?require('./folk.js'):root.BayFolk
    return T.fit(p,T.wear(w,data.sky,occasion,null,p.id,folk.cityFrame(p.ix)).suit,f,p.mode==='work')
  }
  function step(g,e,t,rain){
    const {n,kind,index:i}=e,r=g.rows[n],p=r.homes[i]
    if(kind==='load'){
      const crop=(i?12:17)+((Math.floor(t/day)*5+n*5+i)%11)-5
      // 缺货时记录未买到菜的住户，下一趟在采收上限内增配。
      const extra=Math.min(5,r.short)
      const units=Math.min(capacity-r.stock,(rain?Math.floor(crop*.8):crop)+extra)
      r.short=0
      if(units>0){
        r.harvested+=units
        r.run={units,since:t,until:t+transport(C.zones[n],rain)+2}
      }
    }else if(kind==='deliver'){
      if(!r.run)return
      // 午班货车顺路捎来代售箱，等到货后才可卖。
      if(g.outlets&&i===0)for(const item of tailor().goods){
        const units=Math.min(2,4-r.rack[item.id])
        r.rack[item.id]+=units;r.unpacked[item.id]+=units
      }
      r.stock+=r.run.units
      remember(r,t,-1,r.run.units,0)
      r.returned=r.run.since
      r.run=null
    }else if(kind==='pay'){
      const wage=Math.min(r.pool,2+Number(i%3===0))
      const savings=g.outlets&&p.clothes!==63&&r.pool>34?10:6
      const rent=Math.max(0,p.cash+wage-savings)
      r.pool+=rent-wage
      p.cash+=wage-rent
      p.wages+=wage;p.rent+=rent
    }else if(kind==='buy'){
      const unit=price(r)
      // 余粮只够一餐时再买一篮。缺货或付不起就带家中存粮做饭。
      const want=2-p.pantry-p.parcel
      const count=Math.min(want,r.stock,Math.floor(p.cash/unit))
      p.lastTry=t
      if(!count){r.missed++;if(!r.stock)r.short++;return}
      const cost=count*unit
      p.cash-=cost;p.spent+=cost
      p.bought+=count;p.carry=count;p.lastBuy=t
      r.stock-=count;r.pool+=cost;r.sold+=count;r.sales+=cost
      remember(r,t,i,count,cost)
    }else if(kind==='unpack'){
      p.pantry+=p.carry+p.parcel;p.carry=p.parcel=0
    }else if(kind==='cook'){
      if(S.paired(r,i)?.host>=0)return
      if(!p.pantry){p.hungry++;return}
      p.pantry--;p.lastMeal=t;p.meals++;r.cooked++
    }
  }
  function advance(g,t,rainAt=()=>false,skyAt){
    if(!Number.isSafeInteger(t)||t<g.at)throw Error('集市结算时间无效')
    const q=S.pending(g)
    let dirty=false
    for(let start=g.at+1;start<=t;){
      const base=Math.floor(start/day)*day,end=Math.min(t+1,base+day)
      const rain=rainAt(base+720)
      const sky=g.outlets&&(skyAt?skyAt(base+720):tailor().skyAt(base+720))
      const late=g.at>=base&&g.transit.tickets.length?B.delays(B.snapshot(g),rain):undefined
      const slots=adjusted(rain,late)
      if(start===base)for(const r of g.rows)if(r?.visits.length){r.visits=[];dirty=true}
      for(let at=start;at<end;at++){
        const events=slots[at-base]
        if(events.length)dirty=true
        for(const e of events){
          step(g,e,at,rain)
          if(e.kind==='buy'&&g.outlets)browse(g,e,at,sky)
          if(e.kind==='buy'&&at>=g.socialAt)S.meet(q,g.rows[e.n],e.n,e.index,at,rain,late?.[e.n])
        }
        if(S.settle(q,g,at))dirty=true
      }
      if(B.advance(g,base,start,end,rain))dirty=true
      start=end
    }
    g.at=t
    return dirty
  }
  function market(site){
    const b=C.sites[site]
    return b?.bazaar?b.zone:0
  }
  function buy(g,site,cash,expected){
    const n=market(site),r=n&&g.rows[n]
    if(!r)throw Error('请到便民集市')
    if(!r.stock)throw Error('菜篮已售罄，请等果蔬站补货')
    const cost=price(r)
    if(expected!==item+'/'+cost)throw Error('集市价格已变，请重新选择')
    if(cash<cost)throw Error('零钱不足')
    // 对外零售由原合作社代销，回款入其账户。街坊之间的工资和采购使用本区周转金。
    r.stock--;r.exported++;r.receipts+=cost
    remember(r,g.at,-2,1,cost)
    return cost
  }
  function report(g,n){
    if(!n||!g)return null
    const r=g.rows[n]
    return {n,...(g.outlets?{rack:{...r.rack},garments:r.homes.reduce((a,p)=>a+tailor().goods.filter((g,i)=>p.clothes&(1<<i)).length,0)}:{}),price:price(r),stock:r.stock,run:r.run&&{...r.run},cooked:r.cooked,
      now:g.at,visits:S.details(r,C.zones[n],g.at),
      sold:r.sold+r.exported,short:r.short,missed:r.missed,history:r.history.slice(-3).map(e=>({...e}))}
  }
  function accepts(g,n,i){
    const p=g.rows[n]?.homes[i]
    return !!p&&g.at%day<C.zones[n].locals[i].end&&!p.pantry&&!p.parcel
  }
  function leave(s,site,room){
    const g=s.groceries,n=C.sites[site]?.zone,z=C.zones[n]
    const i=z?.locals.findIndex(q=>q.room===room&&q.home===site)??-1
    if(!g||i<0||s.player.site!==site)throw Error('请先走到这位街坊家楼下')
    if(!s.player.greens)throw Error('请先到集市买一篮菜')
    if(!accepts(g,n,i))throw Error('这家已有存粮或已经下班')
    const h=g.rows[n].homes[i]
    s.player.greens--
    h.parcel=1;h.presents++
    return '给'+z.locals[i].name+'留了一篮菜，回家后就能收到。'
  }
  // 联机只广播当日提菜、落空和开火的标志，以及当前配送量。无需发送 1,701 份私人账本。
  function flags(r,t){
    const base=t-t%day
    let bags=0,empty=0,cooking=0
    for(let i=0;i<r.homes.length;i++){
      const p=r.homes[i]
      if(p.lastBuy>=base)bags|=1<<i
      else if(p.lastTry>=base)empty|=1<<i
      if(p.lastMeal>=base)cooking|=1<<i
    }
    return [bags,empty,cooking,r.run?.units||0,r.returned>=base?r.returned-base:-1,S.flags(r,t)]
  }
  function people(n,t,rain,mask,transit,soup=rain){
    const late=B.delays(transit,rain)?.[n]
    const cast=C.locals(n,t,rain,late)
    if(!n||!mask)return cast
    const z=C.zones[n],m=t%day,base=t-m
    const [bags,empty,meals,units]=mask
    let stalls=0
    for(const [i,p] of cast.entries()){
      const bit=1<<i,bag=!!(bags&bit)
      if(p.workplace===z.orchard&&p.mode==='work'){
        const d=transport(z,rain)
        for(const start of departures){
          const at=m-start
          if(at>=-12&&at<0)Object.assign(p,{task:'fetch',label:'采收分装',spot:'dock'})
          else if(at>=0&&at<d&&units){
            Object.assign(p,{mode:'walk',site:null,task:'carry',role:'送菜',label:'送菜去集市',
              trip:{from:z.orchard,to:z.market,since:base+start,until:base+start+d}})
          }else if(at>=d&&at<d+2&&units){
            Object.assign(p,{site:z.market,task:'place',spot:'shelf',label:'卸菜上架'})
          }else if(at>=d+2&&at<d*2+2&&mask[4]===start){
            Object.assign(p,{mode:'walk',site:null,task:'approach',role:'返程',label:'返回果蔬站',
              trip:{from:z.market,to:z.orchard,since:base+start+d+2,until:base+start+d*2+2}})
          }
        }
      }else if(p.mode==='work'&&p.site===z.market){
        Object.assign(p,{spot:'till',task:'write',label:'在集市收银'})
      }else if(p.mode==='shop'){
        p.basket=bag
        if(stalls<3)p.spot='stall'+stalls++
        Object.assign(p,{task:bag?'fetch':'wait',label:bag?'买到时蔬，准备回家':empty&bit?'没买到菜':'挑选时蔬'})
      }else if(p.trip?.from===z.market&&p.trip.to===p.home&&bag){
        Object.assign(p,{task:'carry',basket:true,role:'带菜回家',label:'带菜回家'})
      }else if(p.mode==='home'&&m>=p.end&&!late?.[i]?.home){
        const since=m-p.end-34-time(z.market,p.home,rain)-2
        if(since<0)Object.assign(p,{basket:bag,label:bag?'把菜收进厨房':'刚刚到家',task:bag?'place':'wait'})
        else if(!(meals&bit))p.label='没有余粮，今晚没能开火'
        else if(since<F.homeDuration)Object.assign(p,F.atHome(since,{recipe:rain?'soup':'wok'}))
      }
    }
    S.pose(cast,z,t,rain,mask[5],soup)
    const people=B.populate(cast,n,t,rain,transit)
    return transit?.outfits?people.map(p=>dress(p,transit.outfits)):people
  }
  function local(s,n,rain){
    const r=s.groceries?.rows[n]
    const sky=s.tailoring&&(typeof module==='object'?require('./engine.js'):root.BayWorld).weather(s)
    const cast=people(n,s.now,rain,r&&flags(r,s.now),r&&B.snapshot(s.groceries))
    if(!s.groceries?.outlets)return cast
    return cast.map(p=>{
      const h=s.groceries.rows[1+Math.floor(p.ix/27)].homes[p.ix%27]
      const q=dress(p,{sky,bits:h.clothes})
      if(p.mode==='shop'&&h.fitted>=s.now-4)q.label='在织岸摊买了新衣'
      return q
    })
  }
  // Origin rows preserve the household index when someone crosses a district.
  // Read a present visitor's actual outfit and pose from the destination.
  function resident(s,n,i,rain){
    const home=local(s,n,rain)[i]
    if(!home?.transit)return home
    const line=B.near[n].find(l=>l.worker.id===home.id)
    const where=line&&B.activity(line,s.now,rain,B.snapshot(s.groceries))
    if(where?.site){
      const here=local(s,line.to,rain).find(p=>p.id===home.id&&p.site===where.site)
      if(here)return here
    }
    // While riding there is no workstation or meal at the home address.
    return {...home,spot:null,partner:null,basket:false,task:home.mode==='walk'?'approach':'wait'}
  }
  function valid(g,t,rainOnly){
    const nat=x=>Number.isSafeInteger(x)&&x>=0
    if(!g||g.at!==t||!nat(g.socialAt)||g.socialAt>t+1||!Array.isArray(g.rows)||g.rows.length!==64||g.rows[0]!==null||!B.valid(g,t))return false
    return districts.every(z=>{
      const r=g.rows[z.n]
      if(!r||!Number.isSafeInteger(r.returned)||r.returned>t||r.returned!==-1&&!departures.includes(r.returned%day)||![r.pool,r.stock,r.short,r.sold,r.exported,r.receipts,r.sales,r.missed,r.cooked,r.harvested].every(nat)||
        r.short>r.missed||!Array.isArray(r.homes)||r.homes.length!==27||!Array.isArray(r.history)||r.history.length>5||
        !r.history.every(e=>e&&nat(e.at)&&e.at<=t&&Number.isInteger(e.who)&&e.who>=-2&&e.who<27&&nat(e.units)&&nat(e.cost)))return false
      const run=r.run
      if(run!==null&&(!run||!nat(run.units)||!run.units||!nat(run.since)||!departures.includes(run.since%day)||
        run.since>t||run.until<=t||!(rainOnly===undefined?[false,true]:[rainOnly]).some(rain=>run.until===run.since+transport(z,rain)+2)))return false
      let cash=r.pool,sold=0,meals=0,sales=0
      const count=g.outlets?tailor().rack():null
      for(const p of r.homes){
        if(!p||![p.cash,p.carry,p.pantry,p.wages,p.rent,p.spent,p.bought,p.meals,p.hungry,p.given,p.received,p.presents].every(nat)||
          ![p.lastTry,p.lastBuy,p.lastMeal].every(v=>Number.isSafeInteger(v)&&v>=-1&&v<=t)||
          p.lastBuy>p.lastTry||p.cash>(g.outlets?10:6)||!nat(p.parcel)||p.parcel>1||p.parcel>p.presents||rainOnly===false&&p.presents||
          p.carry+p.pantry+p.parcel>2||p.cash!==4+p.wages-p.rent-p.spent-(g.outlets?clothesCost(p.clothes):0)||
          p.bought+p.received+p.presents!==p.meals+p.pantry+p.carry+p.given+p.parcel||p.spent<p.bought||p.spent>3*p.bought)return false
        if(g.outlets){
          if(!nat(p.clothes)||p.clothes>63||!Number.isSafeInteger(p.fitted)||p.fitted>t||
            (p.clothes?p.fitted<0:p.fitted!==-1))return false
          for(const [i,g] of tailor().goods.entries())if(p.clothes&(1<<i))count[g.id]++
        }
        sold+=p.bought;meals+=p.meals;sales+=p.spent;cash+=p.cash
      }
      if(g.outlets&&!tailor().goods.every(({id})=>nat(r.rack?.[id])&&r.rack[id]<=4&&r.unpacked?.[id]===count[id]+r.rack[id]))return false
      return S.valid(r,z,t,g.socialAt,rainOnly)&&r.stock+(run?.units||0)<=capacity&&r.harvested===r.stock+(run?.units||0)+sold+r.exported&&
        r.receipts>=r.exported&&r.receipts<=3*r.exported&&r.cooked===meals&&r.sold===sold&&r.sales===sales&&cash===opening+27*4
    })
  }
  const api={enableClothes,clothesCost,styles,dress,wardrobe,fresh,advance,market,buy,price,report,people,local,resident,flags,valid,item,supper:S,accepts,leave,transit:B}
  if(typeof module==='object')module.exports=api
  else root.BayGroceries=api
})(globalThis)
