(function(root){
  'use strict'
  const hands=['石头','剪刀','布']
  const result=(a,b)=>a===b?0:(a+1)%3===b?1:-1
  // 本地居民只读自己的需求、经历和眼前的人。旧版本的往事不追加新事件。
  function social(E,catalog){
    function play(s,a,b){
      const previous=a.memory.slice().reverse().find(e=>e.kind==='play'&&e.who.includes(b.id))
      const random=E.roll(s,'hand/'+a.id+'/'+b.id+'/'+s.now,3)
      if(!previous||!E.roll(s,'respond/'+a.id+'/'+s.now,2))return random
      const seen=previous.hands[previous.who.indexOf(b.id)]
      return (seen+2)%3
    }
    const offDuty={
      shen:'我在收菜谱。常做的那道就好，大菜我也学不来。',
      grok:'我去海堤跑两圈。最后那段坡，每次都想偷懒。',
      qwen:'我带了本小速写，画到哪儿算哪儿。今天想画船。',
      qianqian:'我在剪街上的声音。卖糖人的小锣，就用一圈很细的纸。你听过吗？',
      wenwen:'退潮以后石阶会多露出几级呀？走，去码头数数看！',
      gemini:'拍云。昨天好容易等到一朵像猫的，拿出相机就散了。',
      claude:'我喜欢抄书里的一两句。哪一页也得写上，要不就找不到了。',
      gpt:'我爱跑步。账要算得分毫不差，跑到海边，我倒喜欢把表摘了。',
      kimi:'我在记月亮。阴天就空着，月亮总有一天会出来的。',
      glm:'解数独。越是最后那几格，越容易把自己绕进去。',
      doubao:'我在攒小片段。海风把招牌吹得吱呀响，也想录进去。',
      chengxi:'我想把潮水退下去才看得见的东西，都画进一本小册子。',
      tangli:'我在问大家喜欢什么面包。你喜欢软一点的，还是脆的？',
      wandeng:'我画亮灯的路。晚上从外面回来，远远就能认出家。',
      yuanbao:'我收邮戳，尤其喜欢码头那种歪歪的，像个小船锚。',
      wenxin:'我在试，怎么用毛笔把老城的声音写下来。'
    }
    function voices(x,y,opening){
      if(opening==='steps'){
        const questions=['从上面数，第六级有道细缝。','有第六级吗？晚上我只数到五。','灯往这边挪一点。看，水里那条白线。','看见了！原来我每晚都少数了一级。']
        return x.id==='chengxi'?questions:
          ['晚上巡完灯回来，我只数到五级。','第六级在水底下。你看，有道细缝。','我把灯举高点。你指的是水里那条白线？','嗯，就这儿。我把水痕也描下来。']
      }
      if(opening==='round')return ['准备好了？','来，三、二、一！']
      const line=p=>!p.custom&&offDuty[p.id]||'一有空，我就想'+p.goal+'。'
      return ['我叫'+x.name+'。'+line(x),'叫我'+y.name+'就好。'+line(y)]
    }
    // Say something one speaker can answer, using a detail both can see.
    function talk(s,a,b,previous){
      if(b.mode==='wait'||a.mode==='wait')return a.mode==='wait'?
        ['我在这儿等人，你先走吧。','嗯，回头聊。']:['正想跟你聊一会儿呢。','我约了人，改天再说好吗？']
      const shared=E.circle.scene(s,a.id,b.id)
      if(shared&&(!previous||s.now-previous.time>720))return shared
      if(previous){
        const memory=previous.winner===b.id?'记得。那回是我赢。':previous.winner?'上回输你一局，我可记着呢。':'记得，咱俩出的还一样。'
        return ['上回在'+catalog.places[previous.place].name+'那局还记得吗？',memory]
      }
      if(a.mode==='eat'||b.mode==='eat')return a.mode==='eat'?
        ['刚坐下来，正好碰到你。','慢慢吃，等你咽下去再说。']:['你也来这儿吃饭呀。','嗯。我先吃两口，有点饿了。']
      const local={
        track:['你跑到哪儿才肯歇一会儿？','跑过那个弯道，就慢慢走回来。'],
        pier:['听见了吗？绳子敲在桅杆上。','刚才还以为是谁在打拍子。'],
        light:['这儿能看见来时的路吗？','看那边，沿着海弯回去的那一条。'],
        books:['这儿说话会不会吵着人？','嘘，咱们小声点。'],
        plaza:['走到这个路口，总想抬头看看钟。','我也会。看完走两步又忘了几点。'],
        cafe:['你喜欢靠窗还是靠里？','靠窗。坐那儿能看见街上的人。'],
        store:['刚才想买什么来着……','从进门的时候想一遍呢？']
      }
      const p=s.roster[b.id],answer=!p.custom&&offDuty[b.id]||'一有空，我就想'+p.goal+'。'
      if(E.weather(s)==='雨'&&['pier','plaza','light','track'].includes(a.place))return ['雨点打到脸上了。','嗯，别站在风口。']
      return local[a.place]&&E.roll(s,'chatter/'+a.id+'/'+b.id+'/'+s.now,3)?local[a.place]:['你最近收工以后都在忙什么？',answer]
    }
    function round(s,a,b,previous,winning){
      const start=previous?'再来一局？':'猜一拳？'
      const answer=previous?(previous.winner===b.id?'好，三、二、一！':'来，三、二、一！'):'三、二、一！'
      if(!winning)return [start,answer,'诶，一模一样。','我们是不是想到一块儿去了？']
      if(previous?.winner&&previous.winner!==winning)return [start,answer,
        winning===a.id?'这回换我赢啦。':'你扳回一局啦。',winning===a.id?'下次我得换一招。':'哈，终于猜对了。']
      const won=winning===a.id
      const connected=s.links?.[E.pair(a.id,b.id)]?.introduction?.opening==='steps'
      if(connected&&a.place==='pier')return [start,answer,won?'赢了！换你数台阶。':'啊，输了。罚我数台阶？',
        won?(b.id==='wandeng'?'这回我可记得往水里看了。':'那你把灯借我一下。'):'好啊，从最下面那一级开始。']
      return [start,answer,won?'猜中了。':'就差一点啊。',won?'你是不是看穿我了？':'嘿，这回是我赢。']
    }
    function arrange(e,plan){
      e.arranged={at:plan.at,place:plan.place,booking:plan.id}
      const where=catalog.places[plan.place].name
      const i=e.hands?2:0
      // Once the invitation replaces the opener, don't leave a dangling
      // second exchange about a different subject below the appointment.
      if(!e.hands)e.lines.length=i+2
      e.lines[i]=(e.hands?(e.winner===e.who[0]?'我赢了。':e.winner?'你赢啦。':'平手！'):'')+'明天交换草稿，好吗？'
      e.lines[i+1]='好。'+E.clock(plan.at)+'，'+where+'见。'
    }
    function exchange(s,a,b,source,plannedRound=false){
      const x=s.roster[a.id],y=s.roster[b.id],where=catalog.places[a.place].name
      const free=p=>['rest','eat','practice'].includes(p.mode)&&p.next-s.now>=3&&E.needs(s,p).energy>=20
      const recent=a.memory.slice(0,-1).reverse().find(e=>e.kind==='play'&&e.who.includes(b.id))
      const game=source.opening?source.opening==='round':plannedRound||free(a)&&free(b)&&(!recent||s.now-recent.time>720)
      const lines=source.opening?voices(x,y,source.opening):game?[]:talk(s,a,b,recent)
      const details={source:source.id,place:a.place,lines}
      if(plannedRound)details.inspiredBy=source.inspiredBy
      if(source.opening)Object.assign(details,{opening:source.opening,invitation:source.invitation,ms:source.ms})
      if(source.opening==='steps'){
        const gauge=typeof module==='object'?require('./shifts').gauge:root.createBayShifts.gauge
        details.tide=gauge(s.timeline.epochDay*1440+s.now,E.weather(s)==='雨')
        const i=a.id==='chengxi'?0:1
        lines[i]='水尺到第 '+details.tide.level+' 格，'+(details.tide.rising?'还在涨。':'正在退。')+'第六级有道细缝。'
      }
      // Carry the exact round referred to, not the latest round involving
      // someone else. Do not recursively attach the whole history.
      if(recent&&!source.opening)details.previous={id:recent.id,time:recent.time,place:recent.place,
        hands:recent.hands.slice(),winner:recent.winner,who:recent.who.slice()}
      let summary=x.name+'和'+y.name+'在'+where+'聊了几句'
      if(game){
        const left=play(s,a,b),right=play(s,b,a),outcome=result(left,right)
        const winner=outcome>0?a.id:outcome<0?b.id:null
        Object.assign(details,{hands:[left,right],winner})
        if(source.opening){
          const lost=p=>'好，我先说。我叫'+p.name+'，平时'+p.job+'。'
          const second=p=>'我是'+p.name+'。我平时'+p.job+'。'
          if(winner===a.id)lines.push('这下轮到你啦。',lost(y),second(x))
          else if(winner===b.id)lines.push(lost(x),second(y))
          else lines.push('平手。那我数到三，一起说名字？','好，我叫'+y.name+'。','我叫'+x.name+'。')
        }else lines.push(...round(s,a,b,recent,winner))
        summary=x.name+'出了'+hands[left]+'，'+y.name+'出了'+hands[right]+'，'+(winner?s.roster[winner].name+'赢了':'打成平手')
      }
      return E.log(s,game?'play':'talk',[a.id,b.id],summary,details)
    }
    return {exchange,arrange,play,hands,result}
  }
  if(typeof module==='object')module.exports=Object.assign(social,{hands,result})
  else root.createBaySocial=social
})(globalThis)
