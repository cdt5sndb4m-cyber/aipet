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
  function buses(t,n){
    const m=t-midnight(t),list=[]
    for(const axis of axes){
      const l=lineFor(n,axis)
      const a=Math.max(0,Math.floor((m-first-l.half)/period))
      for(let i=a*2;i<l.runs.length&&l.runs[i].start<=m+1;i++){
        const p=vehicle(l.runs[i],m)
        if(p&&C.area(p)===n)list.push(p)
      }
    }
    return list
  }
  // 出发前要走到站台，关门后不能上车。按到岗时间倒推时选能赶上的最后一班。
  function plan(from,to,t,rain=false,arriveBy=false){
    const a=C.sites[from],b=C.sites[to]
    if(!a||!b||a.zone===b.zone)return null
    const axis=Math.floor(a.zone/8)===Math.floor(b.zone/8)?'h':a.zone%8===b.zone%8?'v':null
    if(!axis)return null
    const l=lineFor(a.zone,axis),i=index(l,a.zone),j=index(l,b.zone),dir=Math.sign(j-i)
    const board=l.stops[i],exit=l.stops[j]
    const before=C.duration(C.route(from,board.id),rain),after=C.duration(C.route(exit.id,to),rain)
    const base=midnight(t),m=t-base,duration=Math.abs(j-i)*l.step-1
    const depart=arriveBy?m-after-duration-1:m+before+1
    let run
    if(arriveBy){
      const k=Math.floor((Math.min(last,depart-offset(l,i,dir))-first)/period)
      if(k<0)return null
      run=l.runs[k*2+Number(dir<0)]
    }else run=next(l,i,dir,depart)
    if(!run)return null
    const leave=base+departure(run,i),off=leave+duration
    const since=arriveBy?leave-before-3:t
    return {from,to,run:run.id,on:board.id,exit:exit.id,since,wait:since+before,leave,off,until:off+1+after}
  }
  const blend=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,left:b.x<a.x})
  function platform(id){
    const p=C.stops[id]
    return {x:p.x+(id[0]==='h'?-36:51),y:p.y+(id[0]==='h'?62:36)}
  }
  function throughDoor(vehicle,kerb,u){
    const door={x:vehicle.x+(vehicle.vertical?42:39*vehicle.run.dir),y:vehicle.y+4}
    return u<.25?blend(vehicle,door,u*4):blend(door,kerb,(u-.25)/.75)
  }
  function phase(trip,t){
    const {from,to,on,exit,since,wait,leave,off,until}=trip
    const run=byRun.get(trip.run)
    const walk=(a,b,u)=>C.point(C.route(a,b),u)
    if(t<since)return {mode:'before',...C.sites[from]}
    if(t>=until)return {mode:'arrived',...C.sites[to]}
    if(t<wait){
      const q=walk(from,on,(t-since)/(wait-since))
      return {...(t>wait-.5?blend(walk(from,on,1-.5/(wait-since)),platform(on),2*(t-wait+.5)):q),mode:'access'}
    }
    if(t<leave-1)return {...platform(on),mode:'wait'}
    if(t<leave-.5)return {...throughDoor(vehicle(run,leave-midnight(leave)),platform(on),(leave-.5-t)*2),mode:'board'}
    if(t<off){
      const {x,y,left}=vehicle(run,t-midnight(trip.leave))
      return {x,y,left,mode:'ride',run:trip.run}
    }
    if(t<off+1)return {...throughDoor(vehicle(run,off-midnight(leave)),platform(exit),Math.min(1,t-off)),mode:'alight'}
    const len=until-off-1,dt=t-off-1
    return {...(dt<.5?blend(platform(exit),walk(exit,to,.5/len),dt*2):walk(exit,to,dt/len)),mode:'egress'}
  }
  function label(trip,t){
    const run=byRun.get(trip.run),name=run.line+' 路',where=C.stops[trip.on].title,end=C.stops[trip.exit].title
    return {before:'还未出发',access:'步行去'+where,wait:where+'等 '+name,board:'登上 '+name,
      ride:'乘 '+name+' 去'+end,alight:end+'下车',egress:'步行去'+C.sites[trip.to].title,arrived:'已抵达'}[phase(trip,t).mode]
  }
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
  const schedules=[]
  function shifts(rain){
    const key=Number(rain)
    if(schedules[key])return schedules[key]
    return schedules[key]=links.map(link=>{
      const {worker:w,friend:f}=link
      const there=plan(w.home,f.site,w.start,rain,true)
      const back=plan(f.site,w.site,w.end-6,rain,true)
      const visit=link.late?null:plan(w.home,f.home,decision+6+link.id%39,rain)
      const home=visit&&plan(f.home,w.home,visit.until+28,rain)
      if(!there||!back||back.since-Math.max(w.start,f.start)<240||!link.late&&(!home||home.until>=day))
        throw Error('跨区岗位无法完成往返')
      return {there,back,visit,home}
    })
  }
  function enable(g,start){
    g.transit={start,records:links.map(()=>({count:0,last:-1}))}
  }
  function decide(g,t,rain){
    const base=midnight(t),data=g.transit,days=(base-data.start)/day+1
    if(days<2)return
    for(const l of links){
      if(l.late)continue
      const {id,worker:w,friend:f}=l,r=data.records[id]
      const free=(p,n)=>g.rows[n].homes[p.ix%27].lastMeal>=base
      if(!free(w,l.from)||!free(f,l.to)||r.last>=0&&t-r.last<3*day)continue
      // 班次中确实同场、两人都已经吃完饭、赶得上回程才接受串门。
      const {back,visit,home}=shifts(rain)[id]
      if(Math.min(back.since,f.end)-Math.max(w.start,f.start)<240||home.until>1370||
         (days+id*3)%5>1||visit.since<Math.max(w.end,f.end)+130)continue
      r.last=t
    }
  }
  function advance(g,base,lo,hi,rain){
    if(base<g.transit.start)return false
    const within=m=>lo<=base+m&&hi>base+m
    let dirty=false
    if(within(decision)){decide(g,base+decision,rain);dirty=true}
    if(hi>base+decision){
      for(const [i,r] of g.transit.records.entries()){
        if(links[i].late||r.last!==base+decision)continue
        if(within(shifts(rain)[i].visit.until+10)){r.count++;dirty=true}
      }
    }
    return dirty
  }
  function snapshot(g){
    const today=midnight(g.at)
    return {start:g.transit.start,visits:g.transit.records.flatMap((v,i)=>v.last===today+decision?[i]:[])}
  }
  function valid(g,t){
    const d=g.transit
    return Number.isSafeInteger(d?.start)&&d.start>=0&&d.start%day===0&&d.start<=midnight(t)+day&&
      Array.isArray(d.records)&&d.records.length===links.length&&d.records.every((r,i)=>
        Number.isSafeInteger(r?.count)&&r.count>=0&&Number.isSafeInteger(r.last)&&
        (r.last===-1?r.count===0:!links[i].late&&r.last>=d.start+day&&r.last<=t&&r.last%day===decision&&r.count<=(r.last-d.start)/day))
  }
  // 返回一个人当下唯一的位置。未出发和交班之后继续走本街区的班表。
  function activity(l,t,rain,data){
    const base=midnight(t),m=t-base
    if(!data||base<data.start)return null
    const {there,back,visit,home}=shifts(rain)[l.id]
    const {worker:w,friend:f}=l
    const path=(trip,kind)=>({trip,kind,point:phase(trip,m),label:label(trip,m)})
    if(m>=there.since&&m<back.until){
      if(m<there.until)return path(there,'上班')
      if(m<back.since)return {site:f.site,early:m<w.start,kind:'上班',label:m<w.start?'已到岗，准备上班':'跨区当班'}
      return path(back,'回单位交班')
    }
    if(!visit||!Array.isArray(data.visits)||!data.visits.includes(l.id)||m<visit.since||m>=home.until)return null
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
  function movement(t,rain,data,player){
    const moving=[]
    if(data)for(const l of links){
      const a=activity(l,t,rain,data)
      if(a?.trip)moving.push({...a,who:l.worker,id:l.id})
    }
    if(player?.trip?.run&&t>=player.trip.since&&t<player.trip.until)
      moving.push({id:-1,who:player,point:phase(player.trip,t),trip:player.trip,kind:'我的行程',label:label(player.trip,t)})
    return moving
  }
  const api={first,last,period,decision,lines,line,lineFor,byRun,links,near,midnight,departure,upcoming,vehicle,buses,
    plan,phase,label,actor,shifts,enable,advance,valid,snapshot,activity,populate,movement}
  if(typeof module==='object')module.exports=api
  else root.BayTransit=api
})(globalThis)
