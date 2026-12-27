// 线路选择与逐站派位只依赖路网和班次。所有时刻均为东八区世界分钟。
(function(root){
  'use strict'
  function routes(C,{midnight,lineFor,byRun,index,offset,first,last,next,period,departure,vehicle}){
    const capacity=6
    const duration=(a,b,rain)=>C.duration(C.route(a,b),rain)
    const change=id=>(id[0]==='h'?'v':'h')+C.stops[id].zone
    function service(on,exit){
      const a=C.stops[on].zone,b=C.stops[exit].zone,l=lineFor(a,on[0])
      const i=index(l,a),j=index(l,b)
      return {on,exit,l,i,dir:Math.sign(j-i),length:Math.abs(j-i)*l.step-1}
    }
    // 八横八纵的矩形路网。同轴直达，异轴只有两个一次换乘的交点。
    function paths(a,b){
      const row=a>>3,col=a%8,r=b>>3,c=b%8
      const h=(x,y)=>service('h'+x,'h'+y),v=(x,y)=>service('v'+x,'v'+y)
      if(row===r)return [[h(a,b)]]
      if(col===c)return [[v(a,b)]]
      const east=row*8+c,south=r*8+col
      return [[h(a,east),v(east,b)],[v(a,south),h(south,b)]]
    }
    function prepare(path,from,to,t,rain,arriveBy,partial=false){
      const base=midnight(t),before=duration(from,path[0].on,rain)
      let since=t
      if(arriveBy){
        let limit=t-duration(path.at(-1).exit,to,rain)
        for(let j=path.length-1;j>=0;j--){
          const {l,i,dir,length,on}=path[j]
          const end=limit-base-1-length-offset(l,i,dir)
          const k=Math.floor((Math.min(last,end)-first)/period)
          if(k<0)return null
          const d=base+departure(l.runs[k*2+Number(dir<0)],i)
          if(j)limit=d-1-duration(path[j-1].exit,on,rain)
          else since=d-3-before
        }
      }
      const legs=[]
      for(const {on,exit,l,i,dir,length} of path){
        const prev=legs.at(-1)
        const wait=prev?prev.off+1+duration(prev.exit,on,rain):since+before
        const run=next(l,i,dir,wait+1-base)
        if(!run){
          if(partial&&prev)break
          return null
        }
        const leave=base+departure(run,i)
        legs.push({on,exit,run:run.id,wait,leave,off:leave+length})
      }
      const lastLeg=legs.at(-1)
      const until=lastLeg.off+1+duration(lastLeg.exit,to,rain)
      return {from,to,since,until,...legs[0],legs,...(legs.length<path.length?{night:true}:{})}
    }
    function plan(from,to,t,rain=false,arriveBy=false){
      const a=C.sites[from],b=C.sites[to]
      if(!Number.isFinite(t)||!a||!b||a.zone===b.zone)return null
      const options=paths(a.zone,b.zone).map(p=>prepare(p,from,to,t,rain,arriveBy)).filter(Boolean)
      return options.sort((a,b)=>(arriveBy?b.since-a.since:0)||a.until-b.until||a.wait-b.wait)[0]||null
    }
    // 散场后先找全程可用的班次。末段已收车时，比较步行和坐一段再步行。
    function homeward(from,to,t,rain=false){
      const all=plan(from,to,t,rain)
      if(all)return all
      const a=C.sites[from],b=C.sites[to]
      const walk={from,to,since:t,until:t+duration(from,to,rain),legs:[],night:true}
      if(!a||!b||a.zone===b.zone)return walk
      const options=paths(a.zone,b.zone).map(p=>prepare(p,from,to,t,rain,false,true)).filter(Boolean)
      return [walk,...options].sort((a,b)=>a.until-b.until)[0]
    }
    // 在线端只在当天暂存匿名排队信息，不保留角色、住宅、会话或目的门牌。
    function ticket(trip){
      const [a,b]=trip.legs
      return {on:a.on,exit:a.exit,wait:a.wait,...(b?{end:b.exit}:{})}
    }
    function fit(trip,result,rain){
      const {legs,walk}=result
      const lastLeg=legs.at(-1)
      const until=walk?walk.at+duration(walk.stop,trip.to,rain):
        lastLeg.off+1+duration(lastLeg.exit,trip.to,rain)
      return {...trip,...legs[0],legs,until,...(walk?{walk,night:true}:{})}
    }
    // 按实际发车时间推进。每个车次独立维护座位的下车时刻，先下后上。
    // 上游乘客不会被下游预订挤走，换乘者必须先从上一站走到另一侧站台。
    function dispatch(jobs,rain=false){
      const slots=[],seats=new Map()
      let serial=0,lo=Infinity,hi=0
      function finish(q,walk){
        const {job,legs}=q
        const result={legs,...(walk?{walk}:{})}
        job.result=job.trip?fit(job.trip,result,rain):result
        const later=job.then?.(job.result)
        if(later)add(later)
      }
      function queue(q){
        const {l,i,dir}=q.path
        const run=next(l,i,dir,q.wait+1+period*q.missed)
        if(!run){
          const prev=q.legs.at(-1)
          if(!q.missed&&prev)finish(q,{stop:prev.exit,at:prev.off+1})
          else finish(q,{stop:q.path.on,exit:q.path.exit,at:q.full??q.wait,wait:q.wait,missed:q.missed,ranks:q.ranks})
          return
        }
        const at=departure(run,i)
        if(q.job.cut!==undefined&&at-1>q.job.cut)return
        q.run=run
        ;(slots[at]??=[]).push(q)
        if(at<lo)lo=at
        if(at>hi)hi=at
      }
      function add(job){
        if(job.trip&&!job.trip.legs.length){job.result=job.trip;return}
        const req=job.trip?ticket(job.trip):job.request
        queue({job,order:job.order??serial++,ranks:[],legs:[],path:service(req.on,req.exit),end:req.end,wait:req.wait,missed:0})
      }
      for(const job of jobs)add(job)
      for(let at=lo;at<=hi;at++){
        const group=slots[at]
        if(!group)continue
        group.sort((a,b)=>a.wait-b.wait||a.order-b.order)
        const positions=new Map()
        for(const q of group){
          const {run,path:{on,exit,length,l},wait,job}=q
          const rank=positions.get(run.id)||0
          positions.set(run.id,rank+1)
          q.ranks.push(rank)
          if(!seats.has(run.id))seats.set(run.id,Array(capacity).fill(-1))
          const car=seats.get(run.id),i=car.findIndex(off=>off<at)
          if(i===-1){q.missed++;q.full=at;queue(q);continue}
          const off=at+length
          // 主动退出的乘客占到下一站。保留对已经出发的班次产生的影响。
          if(job.cut!==undefined&&job.cut<off){
            car[i]=Math.min(off,at+Math.max(1,Math.floor((job.cut-at+1)/l.step)+1)*l.step-1)
            continue
          }
          car[i]=off
          q.legs.push({on,exit,run:run.id,wait,leave:at,off,seat:i+1,missed:q.missed,ranks:q.ranks})
          if(!q.end){finish(q);continue}
          const stop=change(exit)
          q.wait=off+1+duration(exit,stop,rain)
          q.path=service(stop,q.end)
          q.end=null;q.missed=0;q.full=undefined;q.ranks=[]
          queue(q)
        }
      }
      return jobs.map(job=>job.result)
    }
    // 本地存档用世界分钟，调度器只看当天。跨午夜的步行仍在同一坐标系连续前进。
    function shift(trip,by){
      if(!by)return trip
      const move=a=>({...a,wait:a.wait+by,leave:a.leave+by,off:a.off+by})
      const legs=trip.legs.map(move)
      const t={...trip,since:trip.since+by,until:trip.until+by,legs}
      if(trip.run)Object.assign(t,{wait:trip.wait+by,leave:trip.leave+by,off:trip.off+by})
      if(trip.walk)t.walk={...trip.walk,at:trip.walk.at+by,...(trip.walk.wait!==undefined?{wait:trip.walk.wait+by}:{})}
      return t
    }
    const blend=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,left:b.x<a.x})
    function platform(id){
      const p=C.stops[id]
      return {x:p.x+(id[0]==='h'?-36:51),y:p.y+(id[0]==='h'?62:36)}
    }
    function spot(id,rank=0,exit){
      const p=C.stops[id],dir=exit&&C.stops[exit].zone<p.zone?-1:1
      // 沿人行道排队，每一排不越过街区边界。
      if(id[0]==='h')return {x:p.x-33+rank%21*52,y:p.y+dir*(61+Math.floor(rank/21)*92)}
      return {x:p.x-dir*(53+Math.floor(rank/7)*56),y:p.y+43+rank%7*90}
    }
    function waiting(a,t,on,end){
      const first=end-(a.ranks?.length-1||0)*period
      const k=Math.max(0,Math.floor((t-first)/period)+1)
      const rank=a.ranks?.[k]??0
      const p=spot(on,rank,a.exit),next=first+k*period
      const q=t<next-1||k>=a.ranks?.length-1?p:blend(p,spot(on,a.ranks?.[k+1],a.exit),t-next+1)
      return {...q,mode:'wait',on,full:k,position:rank+1}
    }
    function throughDoor(bus,kerb,u,back=false){
      const door={x:bus.x+(bus.vertical?(back?42:-42*bus.run.dir):(back?-48:39)*bus.run.dir),y:bus.y+(back?-32:4)}
      return u<.25?blend(bus,door,u*4):blend(door,kerb,(u-.25)/.75)
    }
    function foot(from,to,since,until,t,first,last){
      const path=C.route(from,to)
      const walk=at=>C.point(path,(at-since)/(until-since))
      if(C.stops[from]&&t<since+.5)return blend(first||platform(from),walk(since+.5),2*(t-since))
      if(C.stops[to]){
        const dest=last||platform(to),p=C.stops[to]
        const enter=Math.min(until-since-.5,Math.max(.5,Math.hypot(dest.x-p.x,dest.y-p.y)/155))
        if(t>until-enter)return blend(walk(until-enter),dest,(t-until+enter)/enter)
      }
      return walk(t)
    }
    function phase(trip,t){
      const {from,to,since,until,legs,walk}=trip
      if(t<since)return {mode:'before',...C.sites[from]}
      if(t>=until)return {mode:'arrived',...C.sites[to]}
      let origin=from,start=since
      for(const [i,a] of legs.entries()){
        const {on,exit,wait,leave,off}=a
        const run=byRun.get(a.run)
        const attrs={leg:i,on,exit}
        if(t<wait)return {...foot(origin,on,start,wait,t,null,spot(on,a.ranks?.[0],exit)),...attrs,mode:i?'transfer':'access'}
        if(t<leave-1)return {...waiting(a,t,on,leave),...attrs}
        const rank=a.ranks?.at(-1)||0,elapsed=t-leave+1
        const enter=.25+rank*.05
        if(elapsed<enter){
          const bus=vehicle(run,leave-midnight(leave))
          const pos=throughDoor(bus,spot(on,rank,exit),1-elapsed/enter)
          return {...pos,...attrs,mode:'board',seat:a.seat,boarding:a.run}
        }
        if(t<off){
          const {x,y,left}=vehicle(run,t-midnight(leave))
          return {x,y,left,...attrs,mode:'ride',run:a.run,seat:a.seat}
        }
        if(t<off+1)return {...throughDoor(vehicle(run,off-midnight(leave)),platform(exit),Math.max(0,t-off-(a.seat-1||0)*.06)/(1-(a.seat-1||0)*.06),true),...attrs,mode:'alight'}
        origin=exit;start=off+1
      }
      if(walk){
        if(t<walk.wait)return {...foot(origin,walk.stop,start,walk.wait,t,null,spot(walk.stop,walk.ranks?.[0],walk.exit)),
          on:walk.stop,mode:legs.length?'transfer':'access'}
        if(t<walk.at)return waiting(walk,t,walk.stop,walk.at)
        origin=walk.stop;start=walk.at
      }
      return {...foot(origin,to,start,until,t,walk?.ranks&&spot(origin,walk.ranks.at(-1),walk.exit)),mode:trip.night?'night':'egress'}
    }
    function label(trip,t,p=phase(trip,t)){
      const leg=trip.legs[p.leg],name=leg&&byRun.get(leg.run).line+' 路'
      const where=C.stops[p.on]?.title,end=C.stops[p.exit]?.title
      const full=p.full?'已满 '+p.full+' 班，':''
      const home=C.sites[trip.to].title
      switch(p.mode){
        case 'access':return '步行去'+where
        case 'transfer':return '步行去'+where+'换乘'+(name||'末班车')
        case 'wait':return full+where+'等 '+(name||'末班车')
        case 'board':return '登上 '+name
        case 'ride':return '乘 '+name+' 去'+end+(leg.seat?' · '+leg.seat+' 号座':'')
        case 'alight':return end+'下车'
        case 'egress':return '步行去'+home
        case 'night':return (trip.walk?.missed?'末班满座':'已过末班')+'，步行去'+home
        case 'before':return '还未出发'
        default:return '已抵达'
      }
    }
    // 客户端收到联机快照后，用公开时刻表核对路线，不能接受越站或提前抵达。
    function validRanks(ranks,n){
      return Array.isArray(ranks)&&ranks.length===n&&ranks.every((r,i)=>Number.isInteger(r)&&r>=0&&r<512&&(!i||r<=ranks[i-1]))
    }
    function validRide(trip,from,to,t){
      if(!trip||trip.from!==from||trip.to!==to||trip.since!==t||!Array.isArray(trip.legs))return false
      const original=plan(from,to,t)
      if(!original||trip.legs.length>original.legs.length)return false
      const base=midnight(t)
      let prev=null
      for(const [i,p] of original.legs.entries()){
        const {l,dir,length,i:k}=service(p.on,p.exit)
        const wait=prev?prev.off+1+duration(prev.exit,p.on,false):p.wait
        const a=trip.legs[i]
        if(!a){
          const w=trip.walk
          if(!w||!trip.night)return false
          const r=next(l,k,dir,wait-base+1)
          if(!r)return !!prev&&w.stop===prev.exit&&w.at===prev.off+1&&
            trip.until===w.at+duration(w.stop,to,false)
          const end=base+last+offset(l,k,dir)
          return w.stop===p.on&&w.exit===p.exit&&w.wait===wait&&w.at===end&&validRanks(w.ranks,w.missed)&&
            w.missed===(end-base-departure(r,k))/period+1&&trip.until===end+duration(w.stop,to,false)
        }
        if(!Number.isInteger(a.seat)||a.seat<1||a.seat>capacity||!Number.isInteger(a.missed)||a.missed<0||
          a.wait!==wait||a.on!==p.on||a.exit!==p.exit)return false
        const r=next(l,k,dir,wait-base+1+a.missed*period)
        if(!r||!validRanks(a.ranks,a.missed+1)||a.ranks.at(-1)>=capacity||a.run!==r.id||a.leave!==base+departure(r,k)||a.off!==a.leave+length)return false
        prev=a
      }
      return !trip.walk&&!trip.night&&trip.until===prev.off+1+duration(prev.exit,to,false)
    }
    const code=trip=>trip.legs.map(a=>a.run).join('/')
    return {capacity,code,validRide,plan,homeward,change,dispatch,ticket,fit,phase,label,shift}
  }
  if(typeof module==='object')module.exports=routes
  else root.createBayRoutes=routes
})(globalThis)
