(function(root){
  'use strict'
  function archive(api,record,privateTypes,advance){
    const format='aipet-bay'
    // v28 是出游线，v27、v29 至 v31 是记忆线。按导出后实际留下的指令决定是否需要 v32。
    const supported=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46]
    const life=c=>c?.type==='friendLife'
    const memoir=c=>life(c)&&['memoir','pauseMemoir'].includes(c.op)
    const opinions=c=>life(c)&&['opinions','pauseOpinions'].includes(c.op)
    const network=c=>life(c)&&['connectFriends','pauseNetwork'].includes(c.op)
    const clubs=c=>life(c)&&['clubs','pauseClubs'].includes(c.op)
    const inspire=c=>life(c)&&['inspire','pauseIdeas'].includes(c.op)
    const shareDay=c=>life(c)&&['shareDay','quietDay'].includes(c.op)
    const buddies=c=>life(c)&&['buddies','freeze'].includes(c.op)
    const giving=c=>life(c)&&['giving','suspend'].includes(c.op)
    const career=c=>life(c)&&['career','hold'].includes(c.op)
    const mood=c=>life(c)&&['mood','steady'].includes(c.op)
    const reach=c=>mood(c)||life(c)&&['reach','quiet'].includes(c.op)
    const heart=c=>reach(c)||life(c)&&['feel','calm'].includes(c.op)
    const reunion=c=>c?.type==='outing'&&['mutual','regular'].includes(c.op)
    const planned=c=>c.type==='plan'||c.type==='planTalk'
    const resident=c=>c.type==='residentTalk'||c.type==='chat'&&c.localTalk!==undefined||planned(c)&&api.residents.extra(c.id)||
      c.type==='moment'&&typeof c.key==='string'&&c.key.includes('.r')
    const cafe=c=>c.type==='cafe'||c.type==='moment'&&typeof c.key==='string'&&c.key.includes('.b')
    const H=typeof module==='object'?require('./handoff.js'):root.BayHandoff
    const outing=c=>c?.type==='outing'||c?.type==='keepsake'||c?.type==='chat'&&c.spoken!==undefined
    const memory=c=>!!c&&(cafe(c)||resident(c)||planned(c)||c.type==='goal')
    const hasOuting=s=>s.commands.some(outing)
    const current=c=>c.type==='lantern'||c.type==='teapot'||c.type==='door'||c.type==='bread'||c.type==='acquaint'||c.type==='film'||c.type==='sketch'&&c.mark!==undefined||H.actions.includes(c.type)||['potluck','cancelPotluck','heat','mealTalk','raiseCup','cookNote','pickup'].includes(c.type)||c.type==='supper'&&c.recipe!==undefined
    function save(s,personal=false,wallTime=Date.now()){
      let migration=s.migration,commands=s.commands,timeline=s.timeline
      const rooms=s.floor?{start:s.floor.start,count:s.floor.count}:undefined
      const chain=s.floor?.supply?{start:s.floor.supply.start,count:s.floor.supply.count}:undefined
      const service=s.floor?.service?{...s.floor.service}:undefined
      const arrivals=s.arrivals?{...s.arrivals}:undefined
      const correspondents=s.correspondents?{...s.correspondents}:undefined
      const tailoring=s.tailoring?{...s.tailoring}:undefined
      if(timeline)wallTime=api.real.wall(s)
      if(!personal){
        commands=[]
        const seen=new Set()
        for(const [i,c] of s.commands.entries()){
          const legacy=migration&&i<s.migration.count
          if(!privateTypes.includes(c.type))commands.push(c)
          else if(legacy&&!seen.has(c.id))commands.push({id:c.id,time:c.time,type:'contact'})
          if(c.type!=='moveIn')seen.add(c.id)
          if(timeline&&i+1===s.timeline.count)timeline={...timeline,count:commands.length}
          if(chain&&i+1===s.floor.supply.count)chain.count=commands.length
          if(service&&i+1===s.floor.service.count)service.count=commands.length
          if(arrivals&&i+1===s.arrivals.count)arrivals.count=commands.length
          if(correspondents&&i+1===s.correspondents.count)correspondents.count=commands.length
          if(tailoring&&i+1===s.tailoring.count)tailoring.count=commands.length
          if(rooms&&i+1===s.floor.count)rooms.count=commands.length
          if(legacy&&i+1===s.migration.count)migration={time:migration.time,count:commands.length}
        }
      }
      // 取整段回放所需的最高衣橱版本。只打开衣橱、没有确认换装时保持原版。
      let version=timeline?(correspondents?14:arrivals?13:12):4
      if(correspondents)for(const c of commands){
        if(c.type!=='avatar')continue
        if(c.look.bottom!==undefined){version=16;break}
        if(c.look.iris!==undefined)version=15
      }
      if(tailoring)version=commands.some(c=>c.type==='avatar'&&(c.identity!==undefined||c.look.frame!==undefined))?18:17
      if(commands.some(c=>c.type==='photo'))version=19
      if(commands.some(current))version=20
      if(commands.some(c=>c.type==='whisper'))version=21
      if(commands.some(c=>c.type==='handwork'))version=22
      if(commands.some(c=>c.type==='sisters'))version=23
      if(commands.some(c=>c.type==='group'))version=24
      if(commands.some(c=>c.type==='finder'))version=25
      if(commands.some(c=>c.type==='moment'))version=26
      if(commands.some(cafe))version=27
      if(commands.some(planned))version=29
      if(commands.some(resident))version=30
      // 自主练习能改变以后的到达时间。暂停后仍需要保留开启前后的操作边界。
      if(commands.some(c=>c.type==='goal'))version=31
      if(commands.some(outing))version=version>=27?32:28
      if(commands.some(reunion))version=33
      if(commands.some(life))version=34
      if(commands.some(heart))version=35
      if(commands.some(reach))version=36
      if(commands.some(mood))version=37
      if(commands.some(career))version=38
      if(commands.some(giving))version=39
      if(commands.some(buddies))version=40
      if(commands.some(shareDay))version=41
      if(commands.some(inspire))version=42
      if(commands.some(clubs))version=43
      if(commands.some(network))version=44
      if(commands.some(opinions))version=45
      if(commands.some(memoir))version=46
      const repliesAt=personal?s.repliesAt:undefined
      return JSON.stringify({format,version,tailoring,arrivals,correspondents,routesAt:s.groceries?.transit.routesAt,socialAt:s.groceries?.socialAt,chain,service,rooms,timeline,migration,cityAt:s.cityAt,weekStart:s.weekStart,seed:s.seed,now:s.now,wallTime,personal,repliesAt,commands})
    }
    function load(raw){
      if(typeof raw!=='string'||raw.length>4000000)throw Error('存档太大')
      const data=JSON.parse(raw)
      if(!data||data.format!==format||!supported.includes(data.version)||!Number.isInteger(data.seed)||
        !Number.isSafeInteger(data.now)||!Array.isArray(data.commands)||data.commands.length>20000||
        !Number.isSafeInteger(data.wallTime)||data.wallTime<0||typeof data.personal!=='boolean')throw Error('此版本支持海湾生活 v1 至 v46 存档')
      if((data.version===46)!==data.commands.some(memoir)||data.version===46&&!data.commands.some(buddies))throw Error('共同回忆与存档版本不符')
      if(data.version<46&&(data.version===45)!==data.commands.some(opinions))throw Error('朋友口碑与存档版本不符')
      if(data.version<46&&(data.version>=44)!==data.commands.some(network))throw Error('朋友牵线与存档版本不符')
      if(data.version<46&&(data.version>=43)!==data.commands.some(clubs))throw Error('兴趣小圈子与存档版本不符')
      if(data.version<43&&(data.version===42)!==data.commands.some(inspire))throw Error('读帖邀约与存档版本不符')
      if(data.version<43&&(data.version>=41)!==data.commands.some(shareDay))throw Error('朋友圈接话与存档版本不符')
      if(data.version<41&&(data.version===40)!==data.commands.some(buddies))throw Error('长期友谊与存档版本不符')
      if(data.version<40&&(data.version===39)!==data.commands.some(giving))throw Error('人情往来与存档版本不符')
      if(data.version<39&&(data.version===38)!==data.commands.some(career))throw Error('收支与职业记录与存档版本不符')
      if(data.version<38&&(data.version===37)!==data.commands.some(mood))throw Error('居民心情与存档版本不符')
      if(data.version<38&&(data.version>=36)!==data.commands.some(reach))throw Error('主动联系与存档版本不符')
      if(data.version<38&&(data.version>=35)!==data.commands.some(heart))throw Error('相处日记与存档版本不符')
      if((data.version>=34)!==data.commands.some(life))throw Error('生活手账与存档版本不符')
      if(data.version<34&&(data.version===33)!==data.commands.some(reunion))throw Error('再约记录与存档版本不符')
      if(data.version===32&&(!data.commands.some(outing)||!data.commands.some(memory)))throw Error('混合存档缺少结伴或记忆指令')
      if(data.version===31&&!data.commands.some(c=>c?.type==='goal'))throw Error('缺少自主练习的启用记录')
      const start=data.version===1?api.day(data.now)+1:data.weekStart
      if(!Number.isSafeInteger(start)||start>api.day(data.now)+1)throw Error('缺少周计划的启用时间')
      const cityAt=data.version>=3?data.cityAt:data.now+1
      if(!Number.isSafeInteger(cityAt)||cityAt<0||cityAt>data.now+1)throw Error('街区启用时间无效')
      // 同一分钟内可能有旧操作和新操作，必须同时保存时间和命令边界。
      const migration=data.version<4?{time:data.now,count:data.commands.length}:data.migration
      if(migration!==null&&(!Number.isSafeInteger(migration?.count)||migration.count<0||migration.count>data.commands.length||
         !Number.isSafeInteger(migration.time)||migration.time>data.now))throw Error('存档升级位置无效')
      const t=data.version>=5?data.timeline:null
      if(data.version>=5&&(!Number.isSafeInteger(t?.epochDay)||t.epochDay<0||t.epochDay>100000||
        (t.pace!==undefined&&!api.real.validPace(t.pace))||
        !Number.isSafeInteger(t.count)||t.count<(migration?.count||0)||t.count>data.commands.length||
        !Number.isSafeInteger(t.start)||t.start>data.now||typeof t.fresh!=='boolean'||
        (t.fresh&&(migration||t.count!==0||t.start!==0||start!==0||cityAt!==0))||
        (!t.fresh&&t.start<1300)||api.real.wall({timeline:t,now:data.now})!==data.wallTime))
        throw Error('存档时间无效')
      const rooms=data.version>=6?data.rooms:data.version===5?{start:data.now,count:data.commands.length}:null
      if(t&&(!Number.isSafeInteger(rooms?.start)||rooms.start<t.start||rooms.start>data.now||
        !Number.isSafeInteger(rooms.count)||rooms.count<t.count||rooms.count>data.commands.length))throw Error('场景启用时间无效')
      const service=data.version>=7?data.service:t?{start:data.now,count:data.commands.length}:null
      if(t&&(!Number.isSafeInteger(service?.start)||service.start<rooms.start||service.start>data.now||
        !Number.isSafeInteger(service.count)||service.count<rooms.count||service.count>data.commands.length))throw Error('堂食启用时间无效')
      const chain=data.version>=8?data.chain:t?{start:data.now,count:data.commands.length}:null
      if(t&&(!Number.isSafeInteger(chain?.start)||chain.start<service.start||chain.start>data.now||
        !Number.isSafeInteger(chain.count)||chain.count<service.count||chain.count>data.commands.length))throw Error('食材供应启用时间无效')
      const arrivals=data.version>=13?data.arrivals:null
      if(data.version>=13&&(!Number.isSafeInteger(arrivals?.start)||arrivals.start<chain.start||arrivals.start>data.now||
        !Number.isSafeInteger(arrivals.count)||arrivals.count<chain.count||arrivals.count>data.commands.length))
        throw Error('新邻居入住时间无效')
      const correspondents=data.version>=14?data.correspondents:null
      if(data.version>=14&&(!Number.isSafeInteger(correspondents?.start)||correspondents.start<arrivals.start||correspondents.start>data.now||
        !Number.isSafeInteger(correspondents.count)||correspondents.count<arrivals.count||correspondents.count>data.commands.length))
        throw Error('明信片班组入住时间无效')
      const tailoring=data.version>=17?data.tailoring:null
      if(data.version>=17&&(!Number.isSafeInteger(tailoring?.start)||tailoring.start<correspondents.start||tailoring.start>data.now||
        !Number.isSafeInteger(tailoring.count)||tailoring.count<correspondents.count||tailoring.count>data.commands.length))
        throw Error('衣柜启用时间无效')
      // 旧档可以有叫「小谷」的玩家或自建居民。回放前先预留他们用过的
      // 名字，包括换装时提交的旧名和带后缀的名字，免得中途撞名。
      const names=new Set()
      for(const c of data.commands)
        if(['avatar','name','moveIn'].includes(c?.type)&&typeof c.name==='string')names.add(c.name)
      const s=api.create(data.seed,start,cityAt,t?.fresh?0:1300,names)
      // 旧档中的买菜指令已按当时报价成交，不让新饭局追溯改写库存。
      if(t){
        // v11 及更早的班次按旧运营范围回放，新增客流从下一天开始。
        const nextDay=api.groceries.transit.midnight(data.now)+1440
        s.routesAt=data.version<12?nextDay:data.routesAt
        if(!Number.isSafeInteger(s.routesAt)||s.routesAt<0||s.routesAt>nextDay||s.routesAt%1440)throw Error('公交启用时间无效')
        s.socialAt=data.version<10?data.now+1:data.socialAt
        if(!Number.isSafeInteger(s.socialAt)||s.socialAt<0||s.socialAt>data.now+1)throw Error('邻里往来启用时间无效')
      }
      // 新短评从对应的真实留言开始。只在私人档保留边界，旧留言不因升级而换一套回答。
      if(data.repliesAt!==undefined){
        const i=data.repliesAt,c=data.commands[i]
        if(!data.personal||data.version<30||!Number.isSafeInteger(i)||c?.type!=='moment'||c.op!=='comment'||
          typeof c.key!=='string'||!c.key.includes('.r'))throw Error('近况回应的起点无效')
      }
      for(let i=0;i<=data.commands.length;i++){
        if(i===migration?.count){
          advance(s,migration.time)
          api.presence.migrate(s)
          s.migration={time:migration.time,count:i}
        }
        if(i===t?.count){
          advance(s,t.start)
          s.timeline={epochDay:t.epochDay,start:t.start,count:i,fresh:t.fresh,...(t.pace?{pace:t.pace}:{})}
        }
        if(i===rooms?.count){
          advance(s,rooms.start)
          api.daily.setup(s,service?.count===i&&service.start===rooms.start,chain?.count===i&&chain.start===rooms.start)
        }
        if(i===service?.count&&!s.floor.service){
          advance(s,service.start)
          api.daily.enableService(s)
        }
        if(i===chain?.count&&!s.floor.supply){
          advance(s,chain.start)
          api.daily.startSupply(s)
        }
        if(i===arrivals?.count){
          advance(s,arrivals.start)
          api.welcome(s)
        }
        if(i===correspondents?.count){
          advance(s,correspondents.start)
          api.welcome(s,'correspondents')
        }
        if(i===tailoring?.count){
          advance(s,tailoring.start)
          api.dressing.setup(s)
        }
        if(i===data.commands.length)break
        const c=data.commands[i],legacy=!!migration&&i<migration.count
        if(!c||(!data.personal&&privateTypes.includes(c.type))||(c.localTalk!==undefined&&c.type!=='chat')||
          (c.spoken!==undefined&&(c.type!=='chat'||c.localTalk!==undefined))||
          (legacy&&['introduce','depart','name','sketch','publish'].includes(c.type))||
          (data.version<9&&['greens','supper'].includes(c.type))||
          (data.version<10&&c.type==='leaveGreens')||
          (data.version<11&&c.type==='ride')||
          (data.version<14&&c.type==='collectMail')||
          (!s.tailoring&&c.sku!==undefined)||
          (current(c)&&(data.version<20||!s.tailoring||legacy))||
          (c.type==='whisper'&&(data.version<21||!s.tailoring||legacy))||
          (c.type==='handwork'&&(data.version<22||!s.tailoring||legacy))||
          (c.type==='sisters'&&(data.version<23||!s.tailoring||legacy||c.id!==undefined&&c.id!=='player'))||
          (c.type==='group'&&(data.version<24||!s.tailoring||legacy))||
          (c.type==='finder'&&(data.version<25||!s.tailoring||legacy))||
          (c.type==='moment'&&(data.version<26||!s.tailoring||legacy))||
          (cafe(c)&&(data.version===28||data.version<27||!s.tailoring||legacy))||
          (outing(c)&&((data.version!==28&&data.version<32)||!s.tailoring||legacy))||
          (planned(c)&&(data.version<29||!s.tailoring||legacy))||
          (resident(c)&&(data.version<30||!s.tailoring||legacy))||
          (c.type==='goal'&&(data.version<31||!s.tailoring||legacy))||
          (life(c)&&(!s.tailoring||legacy))||
          (c.type==='photo'&&(data.version<19||!s.tailoring||legacy))||
          (data.version<18&&c.type==='avatar'&&(c.identity!==undefined||c.look?.frame!==undefined))||
          (data.version<16&&c.type==='avatar'&&(c.look?.bottom!==undefined||c.closet!==undefined))||
          (data.version<15&&c.type==='avatar'&&c.look?.iris!==undefined)||
          (data.version<4&&c.type==='contact')||
          (data.version<3&&['moveIn','go','purchase','acceptJob','collect','deliver'].includes(c.type)))throw Error('存档内容与声明不符')
        advance(s,c.time)
        if(i===data.repliesAt)s.repliesAt=i
        record(s,c,legacy)
      }
      advance(s,data.now)
      delete s.socialAt
      delete s.routesAt
      return {state:s,personal:data.personal,wallTime:data.wallTime,version:data.version}
    }
    // 三期重存四期私信时只保留了占位符。提醒导入者，不能从占位符还原内容。
    const missingTalk=s=>s.commands.some(c=>c.type==='chat'&&c.text===api.conversation.stub&&c.localTalk===undefined)
    const hasGoals=s=>s.ids.some(id=>!!s.actors[id].goal)
    // 首次启动只新增一条指令和本人的目标。复用 record 校验，避免为了备份重放整个小镇。
    // 等主档和备份都落盘才交给正在运行的世界，写入失败不需要回滚角色或模拟时间。
    function prepareGoals(s,id){
      if(!s.timeline||hasGoals(s))throw Error('当前进度无需升级，请重新查看近况。')
      api.real.sync(s)
      const a=s.actors[id],next={...s,commands:s.commands.slice(),actors:{...s.actors,[id]:{...a}}}
      const line=record(next,{type:'goal',op:'start',id},false,true)
      const command=next.commands.at(-1),goal=next.actors[id].goal
      const before=save(s,true),after=save(next,true)
      let applied=false
      return {before,after,line,apply(){
        if(applied)return
        applied=true
        a.goal=goal
        s.commands.push(command)
      }}
    }
    function prepareReunion(s){
      api.real.sync(s)
      if(!s.outings||s.outings.promises)throw Error('请重新查看结伴日历。')
      // The switch only creates a new calendar. No actor can leave before
      // the next tick, including while iOS waits for the disk receipt.
      const next={...s,commands:s.commands.slice(),outings:{...s.outings}}
      const line=record(next,{type:'outing',op:'mutual'},false,true)
      let applied=false
      return {before:save(s,true),after:save(next,true),line,apply(){
        if(applied)return
        applied=true
        s.outings=next.outings
        s.commands.push(next.commands.at(-1))
      }}
    }
    function prepareLife(s,id,op='start'){
      api.real.sync(s)
      if(op==='memoir'?s.memoir||!s.buddies?.active:op==='opinions'?s.reputation||!api.network.enabled(s):op==='connectFriends'?s.network||!s.clubs?.active:op==='clubs'?s.clubs:op==='inspire'?s.influence||!s.chatter?.active:op==='shareDay'?s.chatter:op==='buddies'?s.buddies:op==='giving'?s.giving:op==='career'?s.career:op==='mood'?s.moods:op==='reach'?s.checkIns:op==='start'?s.friendLife:op!=='feel'||s.feelings||!s.friendLife?.active)throw Error('请重新查看生活手账。')
      const next={...s,commands:s.commands.slice()}
      const line=record(next,{type:'friendLife',op,id},false,true)
      let applied=false
      return {before:save(s,true),after:save(next,true),line,apply(){
        if(applied)return
        applied=true
        if(op==='memoir')s.memoir=next.memoir
        else if(op==='opinions')s.reputation=next.reputation
        else if(op==='connectFriends')s.network=next.network
        else if(op==='clubs')s.clubs=next.clubs
        else if(op==='inspire')s.influence=next.influence
        else if(op==='shareDay')s.chatter=next.chatter
        else if(op==='buddies')s.buddies=next.buddies
        else if(op==='giving')s.giving=next.giving
        else if(op==='career')s.career=next.career
        else if(op==='reach'||op==='mood'){
          if(op==='mood')s.moods=next.moods
          s.checkIns=next.checkIns
          s.friendLife=next.friendLife
          s.feelings=next.feelings
        }else if(op==='feel')s.feelings=next.feelings
        else s.friendLife=next.friendLife
        s.commands.push(next.commands.at(-1))
      }}
    }
    return {save,load,missingTalk,hasGoals,hasOuting,hasMemory:s=>s.commands.some(memory),prepareGoals,prepareReunion,prepareLife}
  }
  if(typeof module==='object')module.exports=archive
  else root.createBayArchive=archive
})(globalThis)
