// 墙钟只在设备边界读取，回放永远使用已经记录的世界分钟。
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
    function fresh(seed){
      const now=local()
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
    return {fresh,sync,wall,label,daylight}
  }
  realtime.daylight=daylight
  if(typeof module==='object')module.exports=realtime
  else root.createBayTime=realtime
})(globalThis)
