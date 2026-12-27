// 站点和班次使用世界分钟。个人世界、社区服和街景共用同一份时刻表。
(function(root){
  'use strict'
  const C=typeof module==='object'?require('./city'):root.BayCity
  const day=1440,first=310,last=1366,period=12,decision=1130
  const midnight=t=>Math.floor(t/day)*day
  const axes=['h','v'],lines=[],runs=[],byRun=new Map()
  const offset=(l,k,dir)=>(dir===1?k:7-k)*l.step
  function lineFor(n,axis){
    return lines[axis==='h'?Math.floor(n/8):8+n%8]
  }
  for(const axis of axes)for(let i=0;i<8;i++){
    const h=axis==='h',step=h?5:3,half=h?36:24
    const l={id:(h?101:201)+i,axis,step,half,stops:[],runs:[]}
    for(let j=0;j<8;j++)l.stops.push(C.stops[axis+(h?i*8+j:j*8+i)])
    for(let k=0;first+period*k<=last;k++){
      const start=first+period*k
      for(const dir of [1,-1]){
        const id=l.id+'-'+(dir>0?'E':'W')+k
        const fleet=half/period,turn=Math.floor(k/fleet)
        const vehicle=l.id+'·'+(k%fleet+1+((dir<0)!==!!(turn%2)?fleet:0))
        const run={id,line:l.id,dir,vehicle,start,end:start+7*step-1,
          next:k+fleet<=(last-first)/period?start+half:null}
        byRun.set(id,run);l.runs.push(run);runs.push(run)
      }
    }
    lines.push(l)
  }
  const line=id=>lines[id>=201?id-201+8:id-101]
  const index=(l,n)=>l.axis==='h'?n%8:Math.floor(n/8)
  function departure(run,k){
    return run.start+offset(line(run.line),k,run.dir)
  }
  function next(l,k,dir,t){
    const start=first+offset(l,k,dir),j=Math.max(0,Math.ceil((t-start)/period))
    return l.runs[j*2+Number(dir<0)]
  }
  function upcoming(n,t){
    const rows=[]
    for(const axis of axes){
      const l=lineFor(n,axis),k=index(l,n)
      for(const dir of [1,-1]){
        if(k+dir<0||k+dir>7)continue
        const run=next(l,k,dir,t-midnight(t))
        rows.push({line:l,stop:l.stops[k],end:l.stops[dir>0?7:0],run,
          depart:run?midnight(t)+departure(run,k):null,last:last+offset(l,k,dir)})
      }
    }
    return rows.sort((a,b)=>(a.depart??Infinity)-(b.depart??Infinity))
  }
  // 在站停一分钟。折返前停在终点，同一车号从同一处发出下一程。
  function vehicle(run,t){
    const l=line(run.line),m=t-run.start
    if(m< -1||t>=(run.next??run.end+2)-1)return null
    const step=Math.min(7,Math.max(0,Math.floor((m+1)/l.step)))
    const k=run.dir===1?step:7-step,j=step===7?k:k+run.dir
    const station=l.stops[k],target=l.stops[j],depart=departure(run,k)
    const progress=step===7?0:Math.max(0,(t-depart)/(l.step-1))
    const x=station.x+(target.x-station.x)*progress,y=station.y+(target.y-station.y)*progress
    const lane=step===7&&run.next?Math.min(1,(t-run.end)/(run.next-1-run.end)):0
    const side=run.dir*19*(1-2*lane)
    return {x:x+(l.axis==='v'?-side:0),y:y+(l.axis==='h'?side:0),run,k,station,target,depart,parked:step===7,open:t<depart||step===7,
      left:run.dir<0,vertical:l.axis==='v'}
  }
  function visible(p,n,edge=0){
    if(!edge)return C.area(p)===n
    const z=C.zones[n],x=p.x-z.x,y=p.y-z.y
    return x>=-edge&&x<=C.width+edge&&y>=-edge&&y<=C.height+edge
  }
  function buses(t,n,edge=0){
    const m=t-midnight(t),list=[]
    for(const axis of axes){
      const l=lineFor(n,axis)
      const a=Math.max(0,Math.floor((m-first-l.half)/period))
      for(let i=a*2;i<l.runs.length&&l.runs[i].start<=m+1;i++){
        const p=vehicle(l.runs[i],m)
        if(p&&visible(p,n,edge))list.push(p)
      }
    }
    return list
  }
  const factory=typeof module==='object'?require('./routes'):root.createBayRoutes
  const routes=factory(C,{midnight,lineFor,byRun,index,offset,first,last,next,period,departure,vehicle})
  const {plan,phase,label}=routes
  // 选用已有住户和工作门牌。外勤在邻区与同事一起工作，收工前回原单位交班。
  const links=[],near=C.zones.map(()=>[]),travellers=new Set(),hosts=new Set()
  for(const late of [false,true])for(const axis of axes)for(const z of C.zones.slice(1)){
    const n=z.n^(axis==='h'?2:32)
    if(!n)continue
    const role=axis==='h'?0:late?2:1
    const list=z.locals.filter(p=>p.ix%3===role&&p.site!==z.market&&
      (late?p.start>=780:p.start>=410&&p.start<=530))
    const worker=list.sort((a,b)=>Math.abs(a.start-480)-Math.abs(b.start-480))[0]
    if(!worker)throw Error('缺少对应跨区班次')
    travellers.add(worker.id)
    links.push({id:links.length,axis,late,worker,from:z.n,to:n})
  }
  for(const link of links){
    const {worker,from,to}=link
    const list=C.zones[to].locals.filter(p=>!travellers.has(p.id)&&!hosts.has(p.id)&&p.site!==C.zones[to].market&&
      (link.late?p.start>=780:p.ix%3!==2&&p.start<=530))
    const friend=list.sort((a,b)=>Math.abs(a.start-worker.start)-Math.abs(b.start-worker.start))[0]
    if(!friend)throw Error('跨区岗位缺少搭班人')
    link.friend=friend;hosts.add(friend.id)
    near[from].push(link);near[to].push(link)
  }
  // 保留旧存档中已结识的搭班人。新岗位从还未参与跨区班表的住户中分配。
  const directCount=links.length
  function available(n){
    const z=C.zones[n]
    return z.locals.filter(p=>!travellers.has(p.id)&&!hosts.has(p.id)&&p.site!==z.market&&p.site!==z.orchard&&p.start<=530)
  }
  for(const z of C.zones.slice(1)){
    const from=z.n,to=from^18
    if(!to)continue
    const worker=available(from).sort((a,b)=>Math.abs(a.start-490)-Math.abs(b.start-490))[0]
    const friend=available(to).sort((a,b)=>Math.abs(a.start-worker.start)-Math.abs(b.start-worker.start))[0]
    const l={id:links.length,axis:'hv',from,to,late:false,worker,friend}
    travellers.add(worker.id);hosts.add(friend.id)
    links.push(l);near[from].push(l);near[to].push(l)
  }
  // 临川区的晚场轮流开演。散场有先后，有人要赶末班，也有人只能沿街走回去。
  const riders=links.slice(),audience=[]
  for(const [from,to,end,group] of [[4,6,1280,0],[9,15,1356,0],[19,23,1290,1],[26,31,1370,1]]){
    for(const worker of available(from)){
      const l={id:riders.length,from,to,worker,show:C.zones[to].source,end,group}
      riders.push(l);audience.push(l);near[from].push(l);near[to].push(l)
    }
  }
  const schedules=[]
  function timetable(rain){
    const key=Number(rain)
    if(schedules[key])return schedules[key]
    return schedules[key]=riders.map(l=>{
      const {worker:w,friend:f}=l
      if(l.show){
        const visit=plan(w.home,l.show,decision+14+w.ix%19,rain)
        const home=routes.homeward(l.show,w.home,l.end+w.ix%3,rain)
        return {visit,home}
      }
      const there=plan(w.home,f.site,w.start,rain,true)
      const back=plan(f.site,w.site,w.end-6,rain,true)
      const visit=l.late?null:plan(w.home,f.home,decision+6+l.id%39,rain)
      const home=visit&&routes.homeward(f.home,w.home,visit.until+28,rain)
      if(!there||!back||back.since-Math.max(w.start,f.start)<240||!l.late&&(!home||home.until>=day))
        throw Error('跨区岗位无法完成往返')
      return {there,back,visit,home}
    })
  }
  // 先排通勤，再把已接受的邀请、当日观众和真实来宾一起交给同一个调度器。
  function build(rain,data,tickets=[]){
    const table=timetable(rain).map((row,id)=>({...row,id})),jobs=[],guests=[]
    const add=(row,key,then)=>{
      const job={trip:row[key],order:row.id,then:trip=>{
        row[key]=trip
        return then?.(trip)
      }}
      return job
    }
    for(const l of links){
      if(data.extended===false&&l.id>=directCount)break
      const row=table[l.id]
      jobs.push(add(row,'there'),add(row,'back'))
    }
    for(const i of data.visits||[]){
      const row=table[i]
      if(!row?.visit||!links[i])continue
      jobs.push(add(row,'visit',trip=>{
        row.home=routes.homeward(trip.to,trip.from,trip.until+28,rain)
        return add(row,'home')
      }))
    }
    for(const i of data.shows||[]){
      const row=table[i]
      if(!riders[i]?.show)continue
      jobs.push(add(row,'visit',trip=>{
        if(trip.until>=row.home.since)row.home=routes.homeward(trip.to,trip.from,trip.until+2,rain)
        return add(row,'home')
      }))
    }
    for(const request of tickets){
      const j={request,order:riders.length+guests.length,cut:request.cut}
      guests.push(j);jobs.push(j)
    }
    routes.dispatch(jobs,rain)
    return {table,loads:guests.map(j=>j.result)}
  }
  const empty={},cache=new WeakMap(),standard=[]
  function shifts(rain=false,data=empty){
    const key=Number(rain)
    if(!data.visits?.length&&!data.shows?.length&&!data.changes?.length&&data.extended!==false)
      return standard[key]??=build(rain,empty).table
    if(!cache.has(data))cache.set(data,[])
    const variants=cache.get(data)
    if(!variants[key]){
      const table=build(rain,data).table
      for(const change of data.changes||[]){
        const {id,key:part,legs,walk,since}=change,row=table[id]
        if(!row||!['there','back','visit','home'].includes(part)||!row[part])continue
        // 始终从未分座的班表恢复。满座后步行的街坊不能沿用无来宾时的座号。
        const trip=timetable(rain)[id][part]
        const base=trip.since===since?trip:routes.homeward(trip.from,trip.to,since,rain)
        row[part]=routes.fit(base,{legs,walk},rain)
      }
      variants[key]=table
    }
    return variants[key]
  }
  // 缓存以当日出票/散场事件为界，不随每帧刷新重新排全城的乘客。
  const live=new WeakMap()
  function board(g,base=midnight(g.at)){
    const d=g.transit,rain=d.rain
    const prior=live.get(d)
    if(prior?.base===base)return prior
    const data={start:d.start,extended:base>=d.routesAt,
      visits:d.records.flatMap((v,i)=>v.last===base+decision?[i]:[]),shows:d.shows.slice(),trail:d.trail.slice()}
    const out={base,data}
    if(d.tickets.length){
      const normal=shifts(rain,data)
      const {table,loads}=build(rain,data,d.tickets)
      const changes=[]
      // 广播受影响的街坊班次，不把来宾的历史排队信息发给其他人。
      for(const [id,row] of table.entries()){
        for(const [key,t] of Object.entries(row)){
          const p=normal[id][key]
          if(key==='id'||!t||t===p)continue
          if(t.since===p.since&&t.until===p.until&&t.legs.length===p.legs.length&&
            JSON.stringify(t.walk)===JSON.stringify(p.walk)&&t.legs.every((a,j)=>{
              const b=p.legs[j]
              return a.run===b.run&&a.seat===b.seat&&a.missed===b.missed&&a.ranks?.join()===b.ranks?.join()
            }))continue
          changes.push({id,key,since:t.since,legs:t.legs,walk:t.walk})
        }
      }
      if(changes.length)data.changes=changes
      const tables=[]
      tables[Number(rain)]=table
      cache.set(data,tables)
      out.loads=loads
    }
    live.set(d,out)
    return out
  }
  function snapshot(g){return board(g).data}
  function predict(g,trip){
    const base=midnight(trip.since),d=g.transit,raw=routes.shift(trip,-base)
    const tickets=[...d.tickets,routes.ticket(raw)]
    const result=build(d.rain,snapshot(g),tickets).loads.at(-1)
    return routes.shift(routes.fit(raw,result,d.rain),base)
  }
  function book(g,trip){
    const d=g.transit,base=midnight(trip.since)
    if(base!==midnight(g.at)||!trip.run||trip.since<g.at)throw Error('公交班次已过期')
    const claim=routes.ticket(routes.shift(trip,-base))
    d.tickets.push(claim)
    live.delete(d)
    return claim
  }
  function resolve(g,trip,claim){
    const d=g.transit,base=midnight(trip.since),i=d.tickets.indexOf(claim)
    if(i<0||base!==midnight(g.at))return trip
    const result=board(g).loads[i]
    return routes.shift(routes.fit(routes.shift(trip,-base),result,d.rain),base)
  }
  function release(g,claim,at){
    const d=g.transit,i=d.tickets.indexOf(claim)
    if(i<0)return
    const cut=at-midnight(g.at),a=board(g).loads[i]?.legs[0]
    if(!a||a.leave-1>cut)d.tickets.splice(i,1)
    else claim.cut=cut
    live.delete(d)
  }
  function extend(g,routesAt){
    const d=g.transit
    if(d.records.length!==directCount)throw Error('原公交记录数量无效')
    while(d.records.length<links.length)d.records.push({count:0,last:-1})
    Object.assign(d,{routesAt,rain:false,tickets:[],shows:[],trail:[]})
  }
  function enable(g,start){
    g.transit={start,records:links.slice(0,directCount).map(()=>({count:0,last:-1}))}
    extend(g,start)
  }
  // 返程拥挤时以实际交班时刻发薪。太晚就不赶集，直接沿街回家。
  const lateByBoard=new WeakMap()
  function delays(data,rain){
    if(!data?.changes?.length)return
    if(lateByBoard.has(data))return lateByBoard.get(data)
    const table=shifts(rain,data),endings=[]
    for(const {id,key} of data.changes){
      const l=links[id]
      if(!l||key!=='back')continue
      const w=l.worker,end=table[id].back.until
      if(end<=w.end)continue
      const close=end+36+C.duration(C.route(C.zones[l.from].market,w.home),rain)>=day
      const home=close?{from:w.site,to:w.home,since:end,until:end+C.duration(C.route(w.site,w.home),rain),legs:[]}:null
      ;(endings[l.from]??=[])[w.ix%27]={end,home,id}
    }
    lateByBoard.set(data,endings.length?endings:undefined)
    return lateByBoard.get(data)
  }
  function decide(g,t,rain){
    const base=midnight(t),d=g.transit,days=(base-d.start)/day+1
    const free=(p,n,when)=>{
      const i=p.ix%27,r=g.rows[n],at=r.homes[i].lastMeal
      if(at<base||at>t||at+22>base+when)return false
      const dinner=r.visits.find(v=>v.host>=0&&v.host!==i&&(v.a===i||v.b===i))
      if(!dinner)return true
      const other=C.zones[n].locals[dinner.host]
      return at+22+(C.duration(C.route(other.home,p.home),rain)||2)<=base+when
    }
    if(base>=d.routesAt)d.shows=audience.filter(l=>l.group===(days-1)%2&&
      free(l.worker,l.from,timetable(rain)[l.id].visit.since)).map(l=>l.id)
    const work=d.tickets.length?shifts(rain,board(g,base).data):shifts(rain)
    if(days>=2)for(const l of links){
      if(l.late||l.id>=directCount&&base<d.routesAt+day)continue
      const {id,worker:w,friend:f}=l,r=d.records[id]
      const {there,back,visit,home}=work[id]
      if(!free(w,l.from,visit.since)||!free(f,l.to,visit.since)||r.last>=0&&t-r.last<3*day)continue
      if(Math.min(back.since,f.end)-Math.max(there.until,w.start,f.start)<240||home.until>1370||
         (days+id*3)%5>1||visit.since<Math.max(w.end,f.end)+130)continue
      r.last=t
    }
    live.delete(d)
  }
  function night(g,base,rain){
    const d=g.transit
    // 跨午夜只需接续最后一段步行。当日车票和已散场的名单在日界线清理。
    const tail=[]
    if(d.shows.length||d.tickets.length){
      const data=board(g,base-day).data
      const table=shifts(d.rain,data)
      for(const late of (delays(data,d.rain)||[]).flat()){
        if(!late.home||late.home.until<=day)continue
        const {home,id}=late,back=table[id].back
        const row={id,from:home.from,since:home.since-day,until:home.until-day}
        if(row.since>=0){
          row.via=home.from;row.at=row.since
          row.from=back.walk?.stop||back.legs.at(-1).exit
          row.since=(back.walk?.at??back.legs.at(-1).off+1)-day
        }
        tail.push(row)
      }
      for(const id of [...d.shows,...data.visits]){
        const {home}=table[id]
        if(home.until<=day)continue
        const leg=home.legs.at(-1)
        const from=home.walk?.stop||leg?.exit||home.from
        const since=home.walk?.at??(leg?leg.off+1:home.since)
        tail.push({id,from,since:since-day,until:home.until-day})
      }
    }
    Object.assign(d,{trail:tail,shows:[],tickets:[],rain})
    live.delete(d)
  }
  function advance(g,base,lo,hi,rain){
    const d=g.transit
    if(base<d.start)return false
    const within=m=>lo<=base+m&&hi>base+m
    let dirty=false
    if(lo===base){
      night(g,base,rain)
      dirty=true
    }
    if(within(decision)){decide(g,base+decision,rain);dirty=true}
    // 来宾登车会影响车上其他人和下游的排队。即使这一分钟没有交易也要落盘。
    if(!dirty&&d.tickets.some(q=>q.cut===undefined)){
      dirty=board(g,base).loads.some(trip=>trip?.legs.some(a=>within(a.leave-1)))
    }
    if(hi>base+decision){
      const table=shifts(rain,board(g,base).data)
      for(const [i,r] of d.records.entries()){
        if(links[i].late||r.last!==base+decision)continue
        if(within(table[i].visit.until+10)){r.count++;dirty=true}
      }
    }
    return dirty
  }
  function valid(g,t){
    const d=g.transit
    const validDate=a=>Number.isSafeInteger(a)&&a>=0&&a%day===0&&a<=midnight(t)+day
    const unique=(a,max)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length
    const stop=id=>typeof id==='string'&&Object.hasOwn(C.stops,id)
    const validPair=(a,b)=>stop(a)&&stop(b)&&a!==b&&lineFor(C.stops[a].zone,a[0])===lineFor(C.stops[b].zone,b[0])
    return validDate(d?.start)&&validDate(d.routesAt)&&d.routesAt>=d.start&&typeof d.rain==='boolean'&&
      unique(d.shows,audience.length)&&d.shows.every(i=>Number.isInteger(i)&&riders[i]?.show&&t%day>=decision&&t>=d.routesAt)&&
      Array.isArray(d.trail)&&unique(d.trail.map(a=>a?.id),riders.length)&&d.trail.every(a=>
        Number.isInteger(a?.id)&&riders[a.id]&&typeof a.from==='string'&&
        (stop(a.from)||a.from===riders[a.id].show||a.from===riders[a.id].worker.site)&&
        (a.via===undefined||a.via===riders[a.id].worker.site&&Number.isInteger(a.at)&&a.at>=0&&a.at<a.until)&&
        Number.isInteger(a.since)&&a.since<0&&a.since>=-day&&Number.isInteger(a.until)&&a.until>0&&a.until<day)&&
      Array.isArray(d.tickets)&&d.tickets.every(q=>q&&validPair(q.on,q.exit)&&
        (q.end===undefined||validPair(routes.change(q.exit),q.end))&&Number.isFinite(q.wait)&&q.wait>=0&&q.wait<day&&
        (q.cut===undefined||Number.isFinite(q.cut)&&q.cut>=q.wait&&q.cut<day))&&
      Array.isArray(d.records)&&d.records.length===links.length&&d.records.every((r,i)=>
        Number.isSafeInteger(r?.count)&&r.count>=0&&Number.isSafeInteger(r.last)&&
        (r.last===-1?r.count===0:!links[i].late&&r.last>=(i<directCount?d.start:d.routesAt)+day&&
          r.last<=t&&r.last%day===decision&&r.count<=(r.last-d.start)/day))
  }
  // 返回一个人当下唯一的位置。未出发和交班之后继续走本街区的班表。
  function activity(l,t,rain,data){
    const base=midnight(t),m=t-base
    if(!data||base<data.start||data.extended===false&&l.id>=directCount)return null
    const path=(trip,kind)=>{
      const point=phase(trip,m)
      return {trip,kind,point,label:label(trip,m,point)}
    }
    const {worker:w,friend:f}=l
    if(m<day/3){
      const prev=data.trail?.find(v=>v.id===l.id&&m<v.until)
      if(prev){
        const leg=!prev.via?prev:m<prev.at?{...prev,to:prev.via,until:prev.at}:{...prev,from:prev.via,since:prev.at}
        return path({to:w.home,...leg,legs:[],night:!prev.via||m<prev.at},'夜归')
      }
    }
    const {there,back,visit,home}=shifts(rain,data)[l.id]
    if(l.show){
      if(!data.shows?.includes(l.id)||m<visit.since||m>=home.until)return null
      if(m<visit.until)return path(visit,'去看戏')
      if(m<home.since)return {site:l.show,kind:'看戏',label:m<1210?'等候开场':'在剧院看戏'}
      return path(home,'散场回家')
    }
    if(m>=there.since&&m<back.until){
      if(m<there.until)return path(there,'上班')
      if(m<back.since)return {site:f.site,early:m<w.start,kind:'上班',label:m<w.start?'已到岗，准备上班':'跨区当班'}
      return path(back,'回单位交班')
    }
    const after=delays(data,rain)?.[l.from]?.[w.ix%27]?.home
    if(after&&m>=after.since&&m<after.until)return path(after,'交班后回家')
    if(!visit||!data.visits?.includes(l.id)||m<visit.since||m>=home.until)return null
    if(m<visit.until)return path(visit,'串门')
    if(m<home.since)return {site:f.home,room:f.room,kind:'串门',label:'和'+f.name+'聊天'}
    return path(home,'串门回家')
  }
  function actor(p){return {...p,...C.appearance(p.ix),workplace:p.site}}
  function populate(cast,n,t,rain,data){
    for(const l of near[n]){
      const a=activity(l,t,rain,data)
      if(!a)continue
      const {worker:w,friend:f}=l
      if(l.from===n){
        const p=cast[w.ix%27]
        // 在原籍保留索引。地图按真实坐标只画一次，单位和住宅由目的街区显示。
        Object.assign(p,{site:null,room:null,mode:a.trip?a.point.mode:'away',transit:true,trip:null,label:a.label})
      }else if(!a.trip){
        const p={...actor(w),site:a.site,room:a.room,mode:a.early?'wait':'work',task:a.early?'wait':'write',label:a.label,role:'跨区当班'}
        if(l.show)Object.assign(p,{mode:'watch',task:'wait',role:'观众'})
        if(a.room){
          const host=cast[f.ix%27]
          Object.assign(p,{mode:'visit',task:'chat',spot:'seat1',partner:f.id,visiting:true,role:'串门'})
          Object.assign(host,{task:'chat',spot:'seat0',partner:w.id,label:'和'+w.name+'聊天'})
        }
        cast.push(p)
      }
    }
    return cast
  }
  function movement(t,rain,data,player,guests=[]){
    const moving=[]
    if(data)for(const l of riders){
      const a=activity(l,t,rain,data)
      if(a?.trip)moving.push({...a,who:l.worker,id:l.id})
    }
    if(player?.trip?.run&&t>=player.trip.since&&t<player.trip.until)
      moving.push({id:-1,who:player,point:phase(player.trip,t),trip:player.trip,kind:'我的行程',label:label(player.trip,t)})
    for(const p of guests){
      const trip=p.trip?.bus
      if(!trip||t<trip.since||t>=trip.until)continue
      const point=phase(trip,t)
      moving.push({id:p.id,who:p,point,trip,kind:p.role==='agent'?'智能体':'玩家',guest:true,label:label(trip,t,point)})
    }
    const lines=new Map()
    for(const p of moving){
      const q=p.point
      if(q.mode!=='wait')continue
      const a=p.trip.legs[q.leg]||p.trip.walk
      const dest=a.exit||p.trip.exit,stop=q.on
      const dir=Math.sign(C.stops[dest].zone-C.stops[stop].zone)
      const key=stop+'/'+dir
      if(!lines.has(key))lines.set(key,[])
      lines.get(key).push(p)
      q.ready=a.wait+(p.who.ix===undefined?0:midnight(t))
      q.direction=dir
    }
    for(const row of lines.values()){
      // 同一时刻到站时按派位记录排序。房间成员列表的顺序只表示进房先后。
      row.sort((a,b)=>a.point.ready-b.point.ready||a.point.position-b.point.position)
      row.forEach((p,i)=>{p.point.position=i+1;p.point.total=row.length})
    }
    return moving
  }
  const api={first,last,period,decision,lines,line,lineFor,byRun,links,near,midnight,departure,upcoming,vehicle,buses,visible,
    ...routes,riders,audience,directCount,actor,shifts,enable,extend,advance,valid,snapshot,activity,populate,movement,
    book,predict,resolve,release,delays}
  if(typeof module==='object')module.exports=api
  else root.BayTransit=api
})(globalThis)
