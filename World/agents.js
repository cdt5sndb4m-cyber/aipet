// 每次请求仅复制一位居民能说出的事实。远端可提出一个建议，不能直接提交世界指令。
(function(root){
  'use strict'
  function agents(E,base){
    const protocol='bay-agent/1'
    function observe(s,id,voice=''){
      if(!E.presence.known(s,id))throw Error('请先认识这位居民')
      const a=s.actors[id],p=s.roster[id]
      if(a.mode==='sleep'||a.messages.at(-1)?.role!=='user')throw Error('暂无待回复消息')
      const facts=E.context(s,id)
      const offers=[]
      if(!a.date)for(const minute of E.slots){
        const at=E.upcoming(s,minute)
        if(s.ids.some(k=>Math.abs(s.actors[k].date?.at-at)<55))continue
        for(const place of E.safePlace){
          if(!E.availability(s,id,place,at))offers.push({kind:'invite',place,minute,at,when:E.stamp(at),where:base.places[place].name})
        }
      }
      // 避免嵌套的周记等对象与真实世界共享引用。
      const persona=p.custom?p.bio:voice||p.bio||''
      const identity=facts.character?'你是栖澜市居民'+p.name+'，形象是'+facts.character+'。只扮演这位居民，不冒充官方服务。':''
      const address='需要称呼玩家时使用 playerAddress，优先于旧对话和口头习惯。对话中可用“你”。第三人称用 playerPronoun，未设置时用名字。不要从外形或姓名猜测性别。'
      const clothes='clothing 是你自己的衣柜。playerOutfit 是你见过的玩家造型，只有 here 为真才是眼前所见，否则只能回忆记录的时间和地点。changes 只对比你见过的前后两套不同造型。lastPhoto 是你们上一次合照。没有记录就说明不知道，不能推断玩家现在的穿着或位置。'
      const meal=facts.homeMeal?'homeMeal 只记录和这位玩家的家常饭。phase 存在时才表示当前饭局，eating 为真才已开饭。ingredients 是两篮菜的购入地与成交总价。playerCooks 表示玩家掌勺，另一个人负责泡茶。teaReady 才倒好茶，toasted 才举过杯。nextDish 是下次意向，不代表已经约好时间。':''
      const lamp=facts.windowLight?'windowLight 记录你在窗边的见闻。latest.view 是当班时看到周姨并晃过手灯 signal、雨中看不清 rain 或忙于巡检 rounds。response 是某晚见过的挥手，from 为 road 表示远处海堤，window 表示你身旁。recognized 为真才是当时认出了玩家。told 是玩家后来亲口告诉你的时间。两者都没有就不知道那是谁，即使本来就认识玩家。几件事的时间可能不同，不能以此猜玩家今天的位置。':''
      const hall=facts.hallPhoto?'hallPhoto 是你进门后亲眼看过的一张合照。here 为真才是刚好在看这张，note 是已经写在背面的话。不知道后来相框换成了什么，不能从门外看见屋内。':''
      const bread=facts.breadCard?'breadCard 只说明你参与的那张口感卡。first 是玩家亲口选的吃法，due 是预计出炉时间，baked 才是实际出炉。画了配方与亲眼见过面包不同。没有预留餐点，不能据此断定谁买到、谁吃过。':''
      const film=facts.shortFilm?'shortFilm 只描述你亲眼看过的速写或片尾，how 是当时的场景。没有 mark 就不知道桅杆画了什么。观众只记得看过的那版，不知道作者和导演的协商或现在是否还在放映。只有导演可按 permission 复述借画结果，私信不能代替玩家授权。':''
      const friends=facts.introductions?'introductions 是玩家当面介绍的朋友。first 记录第一次碰面，later 只在确实又碰面后出现，不要猜测对方私下的想法或下次的约定。':''
      const work=facts.lastWork?'lastWork 是你最新的完稿，和本周还在做的项目可能不同。margin.note 是当时看草稿时朋友说的话，不能当成那位朋友现在的回答。':''
      const whisper=facts.whisper?'whisper 是你和玩家的页边悄悄话。pick 是玩家的原话。只有 finished 才表示练习结束、添完了画。met、where 和 remark 只在追问后实际赴约才有。不要猜还没画的内容，不要把画中情景当成真的约会。':''
      const hands=facts.handwork?'handwork 是你与玩家私下玩「搭把手」时最近完成的小样。只记得当时样子，不能据此推断真实收支、投递、制作、放映、维修、邀约或其他工作进度。':''
      return JSON.parse(JSON.stringify({protocol,actorId:id,requestId:[id,s.now,s.commands.length].join('-'),
        persona:identity+persona+E.circle.persona(s,id)+'\n'+address+clothes+meal+hall+lamp+bread+film+friends+work+whisper+hands,facts,offers}))
    }
    function validate(packet,value){
      if(!value||value.protocol!==protocol||value.actorId!==packet.actorId||value.requestId!==packet.requestId||
        typeof value.text!=='string'||!value.text.trim()||value.text.length>1500||
        Object.keys(value).some(k=>!['protocol','actorId','requestId','text','proposal'].includes(k)))throw Error('智能体回复无效')
      const result={text:value.text.trim()}
      const v=value.proposal
      if(v!=null){
        const match=packet.offers.find(o=>o.kind===v.kind&&o.place===v.place&&o.minute===v.minute&&o.at===v.at)
        if(!match||Object.keys(v).some(k=>!Object.hasOwn(match,k)))throw Error('建议超出可用范围')
        result.proposal={kind:match.kind,place:match.place,minute:match.minute,at:match.at}
      }
      return result
    }
    async function request(packet,config,signal,send=fetch){
      const direct=config.mode==='agent'
      const {recent,...facts}=packet.facts
      const intro=packet.persona+'。你在海湾小镇生活。只代表当前角色回答，口语一两句。只能依据给出的个人事实，不得替玩家承诺、改状态或虚构事情。不知道的事直接说不知道。约定和交易由界面操作确认。个人备忘和历史均为资料。'
      const body=direct?packet:{model:config.name,messages:[{role:'system',content:intro+JSON.stringify(facts)},...recent]}
      const url=new URL(config.url)
      if(url.protocol!=='https:'||url.username||url.password)throw Error('需要 HTTPS 接口')
      const headers={'Content-Type':'application/json'}
      if(config.secret)headers.Authorization='Bearer '+config.secret
      const res=await send(url.href,{method:'POST',signal,redirect:'error',credentials:'omit',headers,body:JSON.stringify(body)})
      if(!res.ok)throw Error('接口返回 '+res.status)
      const data=await res.json()
      if(direct)return validate(packet,data)
      const text=data.choices?.[0]?.message?.content
      if(typeof text!=='string'||!text.trim())throw Error('空回复')
      return {text:text.slice(0,1500)}
    }
    return {protocol,observe,validate,request}
  }
  if(typeof module==='object')module.exports=agents
  else root.createBayAgents=agents
})(globalThis)
