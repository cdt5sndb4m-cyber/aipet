// 旧时钟只供历史场景复现。客户端用 start / resume，回放只看已记录的游戏分钟。
(function(root){
  'use strict'
  // Presentation only. The same world minute lights the map, counters,
  // doorway and saved conversations. Work and sleep use their own clocks.
  function daylight(minutes){
    const t=(minutes%1440+1440)%1440
    return t<330||t>=1140?'night':t<435?'dawn':t<1010?'day':'dusk'
  }
  function realtime(E,advance){
    const day=1440, minute=60000, east=480
    const begin=Date.now(), mono=performance.now()
    function local(){
      const utc=Date.now()
      if(Math.abs(utc-begin-(performance.now()-mono))>90000)
        throw Error('检测到设备时钟变化，请核对系统时间后重新打开。')
      return Math.floor(utc/minute)+east
    }
    function fresh(seed,now=local()){
      const s=E.create(seed,0,0,0)
      s.timeline={epochDay:Math.floor(now/day),start:0,count:0,fresh:true}
      E.daily.setup(s)
      E.welcome(s)
      E.welcome(s,'correspondents')
      E.dressing.setup(s)
      advance(s,now%day)
      return s
    }
    function sync(s){
      if(s.timeline?.pace)return false
      const now=local()
      if(!s.timeline){
        // 旧档先按历史规则回放，向前对齐一次，绝不倒放已经发生的事。
        const start=s.now+((now-s.now)%day+day)%day
        advance(s,start)
        s.timeline={epochDay:(now-start)/day,start,count:s.commands.length,fresh:false}
        E.daily.setup(s)
      }
      const until=now-s.timeline.epochDay*day
      if(until<s.now)throw Error('设备时间早于存档，请校准设备后再打开。')
      const changed=until!==s.now||!s.correspondents||!s.tailoring
      if(until!==s.now)advance(s,until)
      E.welcome(s)
      E.welcome(s,'correspondents')
      E.dressing.setup(s)
      return changed
    }
    function wall(s){return (s.timeline.epochDay*day+s.now-east)*minute}
    function label(s){
      const date=new Date(wall(s)+east*minute).toISOString()
      return date.slice(5,10).replace('-','月')+'日 '+date.slice(11,16)
    }
    // 每分钟在前台停留的毫秒数。地图和手势共用分钟内的位置，
    // 但动画帧、设备时间、挂起时长都不写入存档，也不参与重放。
    const periods={normal:12000,fast:3000,pause:0}
    const validPace=p=>typeof p==='string'&&Object.hasOwn(periods,p)
    const timers=new WeakMap()
    const epoch=20089 // 1 月 1 日，给潮汐和相册一个固定的日历起点
    function start(seed){
      return resume(fresh(seed,epoch*day+480))
    }
    function resume(s){
      if(!s.timeline){
        s.timeline={epochDay:epoch,start:s.now,count:s.commands.length,fresh:false}
        E.daily.setup(s)
      }
      if(!s.timeline.pace)s.timeline.pace='normal'
      E.welcome(s)
      E.welcome(s,'correspondents')
      E.dressing.setup(s)
      // 同一分钟重新打开时，不让刚记录的挥手落到未来。
      let sub=0
      for(let i=s.commands.length-1;i>=0&&s.commands[i].time===s.now;i--)
        sub=Math.max(sub,s.commands[i].ms||0)
      reset(s,sub)
      return s
    }
    function reset(s,sub=0,running=false){
      timers.set(s,{sub,at:performance.now(),running})
    }
    function portion(timer,at,pace){
      const dt=at-timer.at
      // 系统休眠和 WebView 停调没有可靠的逐帧边界。丢弃长间断，不补算。
      return timer.sub+(timer.running&&periods[pace]&&dt>0&&dt<=3000?dt*minute/periods[pace]:0)
    }
    function subminute(s){
      const pace=s.timeline?.pace,t=timers.get(s)
      if(!pace)return Date.now()%minute
      return t?Math.min(minute-1,Math.floor(portion(t,performance.now(),pace))):0
    }
    function setPace(s,pace){
      if(!s.timeline?.pace||!validPace(pace))throw Error('请选择游戏速度。')
      reset(s,subminute(s))
      s.timeline.pace=pace
    }
    function tick(s,running){
      if(!s.timeline?.pace)return false
      const t=timers.get(s)
      if(!t){reset(s,0,running);return false}
      const at=performance.now()
      const sub=running?portion(t,at,s.timeline.pace):t.sub
      const steps=Math.floor(sub/minute)
      if(steps)advance(s,s.now+steps)
      t.at=at;t.sub=sub%minute;t.running=running
      return steps>0
    }
    function skip(s,to){
      if(!s.timeline?.pace||!s.player.look||!Number.isSafeInteger(to)||to<=s.now||to>s.now+day)
        throw Error('请选择接下来一天内的时间。')
      advance(s,to)
      reset(s)
    }
    function finish(s){
      const trip=s.player.trip
      if(trip?.run){
        // 傍晚乘客名单确定时可能改乘下一班，在分界点重读实际到达时间。
        const bus=E.groceries.transit,decision=bus.midnight(trip.since)+bus.decision
        if(s.now<decision&&decision<trip.until)skip(s,decision)
      }
      if(trip&&!s.player.trip)return
      const task=s.player.trip||s.player.busy
      if(!task)throw Error('这一段已经结束了。')
      skip(s,task.until)
    }
    return {fresh,sync,wall,label,daylight,start,resume,validPace,setPace,tick,subminute,skip,finish}
  }
  realtime.daylight=daylight
  if(typeof module==='object')module.exports=realtime
  else root.createBayTime=realtime
})(globalThis)
