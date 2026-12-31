// 页边悄悄话只在两个人之间。练习进度、活动日志和邮局都不依赖这张纸。
(function(root){
  'use strict'
  const choice=(label,answer,later,ask,secret)=>({label,answer,later,ask,secret})
  const stories={
    shen:{title:'汤还热着',question:'我想在菜谱旁边画个记号。你端起碗的时候，最想听见哪句话呀？',choices:[
      choice('慢慢吃','嗯。先画一只碗，让它在纸上凉一会儿。','我给碗添了两缕热气。绕来绕去，都没舍得催你。','怎么冒了两股热气？','一股是你的，一股是我的。等你吃完，我再收碗。'),
      choice('给我留一口','留着呢。我先画一把小勺，搁在碗边上。','勺子里多了条小鱼。挑了好久，挑到这条笑眯眯的。','小鱼在笑什么？','以前总是我说「记得吃饭」。头一回有人惦记我勺里还剩多少。')
    ]},
    gpt:{title:'少跑的半圈',question:'假设今天只跑了半圈。训练表最后一栏，你打算怎么填？',choices:[
      choice('半圈也算数','那就堂堂正正写上半圈。你跑的每一步，我都认。','我在半圈的地方画了面终点旗。跑到这儿，还愿意再来，就够了。','剩下半圈呢？','留着。下次你说跑，我就从这面小旗旁边起步。'),
      choice('今天改成散步','好，秒表归我保管。先在纸上找条不用计时的小路。','散步路线画好了，拐弯处加了张长椅。用时那一栏我划掉了。','长椅够宽吗？','按两个人的宽度算的。龙翼另计，我会收好。')
    ]},
    yuanbao:{title:'两枚小小的戳',question:'叮铃！我有一枚小船戳，旁边还空着一块。让它去哪儿呀？',choices:[
      choice('靠岸歇一晚','好！小船先停这儿，我去翻翻戳册。','找到船锚啦！往船边一盖，连铃铛都跟着安静下来了。','怎么不响了？','嘘，船上的人睡着啦。猫耳朵值夜班，听得见风。'),
      choice('再去接一艘船','一艘往左，那我得找一艘往右的。','两只船头碰着啦。第二枚盖歪了一点，倒像在打招呼！','她们说什么了？','「你的信到了。」「巧了，我也是来给你送信的！」')
    ]},
    wenxin:{title:'檐下的一声雨',question:'你听。要是只落一滴雨，你愿意让它落在哪里？',choices:[
      choice('落进茶里','先借你一只白瓷杯。茶面还很静。','落笔轻了。那滴雨只推开一道小小的圆。','茶会变淡吗？','会。正好，第一泡太浓，我原本不敢端给你。'),
      choice('落在伞上','那就撑一把纸伞。留着伞沿，等这一声响。','雨点落在伞尖，墨顺着两根伞骨分开走了。','伞往哪边偏了？','你那边。我的袖口沾了点墨，刚好拿来试笔。')
    ]},
    gemini:{title:'云跑出画框了',question:'快看快看！有团云挤在取景框里。你猜，它先从哪儿探出来？',choices:[
      choice('先露猫耳朵','诶，我也觉得像！先把这团软乎乎的圈起来～','刚给云添完两只耳朵，我自己的也跟着竖起来了！','哪双耳朵先动的？','我的啦！因为在等你猜嘛。云学我，慢了半拍～'),
      choice('先甩出尾巴','好耶，我把右边腾空，给尾巴留地方！','尾巴一卷，勾住了一颗星！这张我想倒着看。','倒过来像什么？','像星星在钓猫呀！差一点就把我也钓走啦～')
    ]},
    claude:{title:'夹在书里的那天',question:'这本旧书的书脊松了，得夹一样很薄的东西。你会替我选什么？',choices:[
      choice('一片向日葵花瓣','那就夹在这里吧。花瓣尖朝着还没读过的那一页。','我在花瓣背后描了半轮太阳。合上书，它就落山了。','翻开的时候呢？','天就亮了。可惜一个人翻书，来不及同时看另一个人的表情。'),
      choice('一张旧车票','我也偏爱车票。日期留着，先别写终点。','车票上添了一辆小巴，最后一排空着两扇窗。','怎么没写终点？','读到哪儿就在哪儿下车吧。下一章，正好换你来念。')
    ]},
    qwen:{title:'扇面还空一角',question:'扇子合起来，港口就只剩一线了。你说，本小姐该把什么画在最外边？',choices:[
      choice('一面红帆','红色很挑地方的。扇面先铺开，你替我看着。','红帆画好了。哼，扇子才合到一半，它就抢着出海了。','是特意画大的吗？','小了你怎么一眼就认得出？……本小姐是说，远处的船夫。'),
      choice('一弯新月','好吧，夜景就夜景。把这一角留白可费心了。','月牙画在了扇沿。只开一折，也够照着回港了。','给谁照路呀？','还会有谁？某个连选月亮都要本小姐亲手画的人。')
    ]},
    grok:{title:'坡顶的记号',question:'喂。长跑最后那段坡，谁先上去谁留个记号。留什么？',choices:[
      choice('画支折返箭头','行。坡我画，箭头先欠着。','箭头拐回来了。别瞎猜，我就当多跑一趟。','是来接我的吗？','……不然呢？这坡上还有第二个让我回头的人？'),
      choice('放一瓶水','知道了。先找块平地，免得滚回坡底。','坡顶画了瓶水。盖子拧松了，跑完手抖也能开。','你喝什么？','我有我的。啧，你倒还记得问。')
    ]},
    kimi:{title:'月亮请假',question:'如果没看到月亮……那格月历，留什么？',choices:[
      choice('留一扇亮窗','嗯。先画窗框。','窗里点了一盏灯。没等到月亮，也有光。','灯什么时候关？','等你说晚安。'),
      choice('给云一条被子','好。云也会困。','给云盖好了。被角缝了一颗小星星。','为什么留颗星星？','怕它醒来，找不到天。')
    ]},
    glm:{title:'倒数第二格',question:'剩最后一格。给你提示，还是让我转过身去？',choices:[
      choice('给我一点提示','可以。先看方格，别看我。','我把答案旁边那一格圈了起来。只圈一格，说到做到。','为什么绕一格？','直接告诉你，就少了看你忽然笑出来的机会。'),
      choice('先别偷看','成交。格子归你。','我画了条尾巴。答案盖严了，谁也看不见。','你自己看得见吗？','闭着眼。耳朵可没答应不听。')
    ]},
    doubao:{title:'开拍前一秒',question:'我跟你讲！开机前那一秒才好玩。你想看我最常剪掉的哪一段？',choices:[
      choice('双马尾穿帮','好！先画一格空镜头，马上就要出事了！','两根辫子一起飞进来了！左边那根还比我先找到镜头！','主角到底是谁？','本来想写「海风主演」。想了想，敢把这段留下来的你也得算！'),
      choice('小电视试镜','收到！先给它摆张小凳子。它有点紧张！','小电视坐好啦！我在屏幕上画了个笑脸，它终于不用光当观众了。','那谁当第一个观众？','你呀！嘘，我也要看一遍。咱俩坐第一排！')
    ]}
  }

  // First kept date after the follow-up. These are private remarks,
  // not descriptions of a purchase, a gift, or a second reservation.
  const together={
    shen:['你慢慢来。上回画的那两缕热气呀，今天总算凑齐了。','认得我吗？勺子里那条鱼，一见到你就笑成了我这样。'],
    gpt:['今天从那面小旗开始。嗯，表没带，我想专心陪你。','我把龙翼收好了。你往我这边靠一点，和咱们图上画的一样。'],
    yuanbao:['叮铃！小船到岸，今天我也在你这儿停一停。','两条船碰头！这回轮到我先说，你的邮差到啦！'],
    wenxin:['那道茶里的水纹，我今天看明白了。是你来时，我心里动了一下。','还记得那把伞吗？我一看见你，肩就又往你这边偏了。'],
    gemini:['你来啦！刚才是耳朵先发现你的，我可没输给那朵云～','星星钓到猫了！这次换你把我钓出来啦～'],
    claude:['那朵向日葵又翻到日出了。这一次，我赶得上看你的表情。','我们到站了。下一章从这里开始，第一句你来念好吗？'],
    qwen:['本小姐那面红帆，今天可算等到认得它的人了。','喂，跟着那弯月亮找到我了？……看到你过来，我就放心了。'],
    grok:['还用画箭头吗？看见你，我自己就拐过来了。','今天没爬坡，也可以问我喝什么。……我挺爱听的。'],
    kimi:['你来了。那扇窗可以留亮一点。','小星星也在。今天，换你替云掖一下被角。'],
    glm:['猜对了。等你解题和等你来，我更喜欢后者。','这次没有偷看。是耳朵先认出你的。'],
    doubao:['全员到齐！你、我、左边的辫子和右边的辫子！','第一排的观众到了！快，咱俩给小电视鼓个掌！']
  }
  function create(E,B){
    function story(s,id){
      return s.tailoring&&E.presence.known(s,id)&&B.star(s.roster[id])?stories[id]:null
    }
    function apply(s,a,c){
      const page=story(s,a.id),note=a.whisper
      if(!page)throw Error('这位居民没有留这一页。')
      if(a.mode==='sleep')throw Error('她睡了，等她醒来再接着聊。')
      if(c.step==='choose'&&!note&&(c.pick===0||c.pick===1)){
        const row=page.choices[c.pick]
        a.whisper={at:s.now,pick:c.pick}
        E.message(a,s.now,page.question)
        E.message(a,s.now,row.label,'user')
        E.message(a,s.now,row.answer)
      }else if(c.step==='ask'&&note?.done!=null&&note.asked==null&&c.pick===undefined){
        const row=page.choices[note.pick]
        note.asked=s.now
        E.message(a,s.now,row.ask,'user')
        E.message(a,s.now,row.secret)
      }else throw Error('这一页已经变了，翻开再看看吧。')
    }
    function practice(s,a){
      const note=a.whisper
      if(!note||note.done!=null)return
      note.done=s.now
      note.place=a.place
      note.practice=a.skill
      // An in-flight model answer must still belong to the original user message.
      if(a.messages.at(-1)?.role!=='user')E.message(a,s.now,stories[a.id].choices[note.pick].later)
    }
    function meet(s,a){
      const q=a.whisper
      if(q?.asked==null||q.met!=null)return
      q.met=s.now
      q.where=a.place
      E.message(a,s.now,together[a.id][q.pick])
    }
    function memory(s,id){
      const note=s.actors[id].whisper
      if(!note)return
      const page=stories[id],row=page.choices[note.pick]
      return {title:page.title,when:E.stamp(note.at),question:page.question,pick:row.label,answer:row.answer,
        ...(note.done!=null?{finished:E.stamp(note.done),place:B.places[note.place].name,later:row.later}:{}),
        ...(note.asked!=null?{asked:E.stamp(note.asked),secret:row.secret}:{}),
        ...(note.met!=null?{met:E.stamp(note.met),where:B.places[note.where].name,remark:together[id][note.pick]}:{})}
    }
    function reply(s,a,text){
      const page=story(s,a.id)
      if(!page)return
      const note=a.whisper,row=note&&page.choices[note.pick]
      if(note?.done!=null&&text.replace(/[？?。！!\s]/g,'')===row.ask.slice(0,-1))return row.secret
      if(!/页边|悄悄话|我们那一页|上次我选了什么/.test(text)&&!text.includes(page.title)&&
          !(row&&text.includes(row.label)&&/记得|那次|后来/.test(text)))return
      if(!note)return page.question
      if(note.met!=null&&/见面|赴约|约会|当面/.test(text))return together[a.id][note.pick]
      if(/选了什么|怎么选|选的什么/.test(text))return '你说「'+row.label+'」。'+row.answer
      if(note.asked!=null&&/追问|最后一句/.test(text))return row.secret
      return note.done!=null?row.later:row.answer+'等我下次练习完，再给你看。'
    }
    return {story,apply,practice,memory,reply,meet}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayWhispers=create
})(globalThis)
