// 两个想法都是将来想做的事。只有动作结算，才可以用对应的过去式。
(function(root){
  'use strict'
  const profile=(work,practice,thought,reader,goals)=>({work,practice,thought,reader,goals})
  const people={
    claude:profile('修补旧书的班结束了','写阅读札记','一行字能在另一页找到回声，读书最有意思的就是这里。','我把这一句又读了一遍。',
      ['想去听听街声，给札记找个开头。','我想把隔了好几章的两段话并起来读。']),
    qwen:profile('整理地方志的这班，收工了','画海港速写','画港口最难的啊，是舍得空出一片水。','这句有意思，值得在页边打个圈。',
      ['想去看海港的明暗，先把影子铺开。','想摊开地方志，给速写找个题名。']),
    gpt:profile('核对街区账目的班次结束了','跑步训练','我喜欢把大目标拆成一圈，再拆成一步。','这一步值得记下。我读到了。',
      ['想去操场试一段能稳住呼吸的步频。','想把起跑和收尾的节奏分开记。']),
    shen:profile('给渔船清点物资的班上完啦','收集家常菜谱','我呢，最在意的是一道菜什么时候能端上桌。','这句我喜欢。慢慢来呀。',
      ['想去老城广场找点家常菜的灵感。','想给菜谱排排先后，免得汤凉了。']),
    grok:profile('灯塔线路的检修班收工','练长跑','我跑步不爱盯终点。先把眼前这一段跑漂亮！','看到了！下回你还打算怎么试？',
      ['想去操场量一量最后的冲刺段。','想把长跑的上坡段单独画出来。']),
    gemini:profile('咖啡馆的班上完啦','拍云的照片','云一动，取景框里就换了一场戏。','读到这儿，脑袋里已经有画面啦！',
      ['想去灯塔找朵轮廓漂亮的云！','想比一比两档曝光，看看哪种留得住云边。']),
    glm:profile('出版社的校对班结束了','解数独','留两个候选数，后面才有办法验算。','这句我读明白了。让我再想一想。',
      ['想用广场的地砖比个九宫格。','想从候选数最少的那一格开始推。']),
    doubao:profile('给小店拍片的班结束啦','剪海湾短片','片尾多停半拍，听的人就有空喘口气啦。','看完啦！这句特别适合当片尾。',
      ['想去码头给片尾找一小段海浪声！','想排排镜头，试试先放哪一格。']),
    chengxi:profile('海面水尺的值班结束了','绘潮间带观察簿','我想让每一笔水线都有个能回去对照的地方。','这一笔，我读到了。',
      ['想去码头选一块每次都认得出的礁石。','想把观察簿的两条水线叠起来比。']),
    wandeng:profile('夜航灯的巡检班结束了','画亮灯地图','地图上最好能分清，哪一点光是在等人回家。','这一段读起来，像一小盏灯。',
      ['想去灯塔看看，哪边适合标方向。','想把灯闪的间隔留在地图边上。']),
    qianqian:profile('图书馆修整折页的班结束了','做街声纸艺','纸边留窄一点，展开时才看得到细节。','读到这句，我想试着折一小片。',
      ['想去广场听一听钟响中间的空隙。','想拿一条窄纸试试新的折法。']),
    wenwen:profile('码头观潮的班结束啦','研究海潮的痕迹','同一级石阶，涨潮和退潮时会差多少呀？','读完啦！我还想听下一段呢！',
      ['想去码头看看哪一级台阶先湿！','想把涨潮和退潮的石阶并排画。']),
    tangli:profile('云端咖啡的烘焙班收工啦','收集面包口味','我想给面包心和脆边各留一个好听的词。','读得我想把这一小句夹进手记里！',
      ['想找一种跟脆边一样好听的声音。','想给手记里软乎乎的那一页留点白。']),
    kimi:profile('试做明日甜点的班结束了','记月相','嗯……月亮旁边也该留一点空。','嗯，我看见这句了。',
      ['想再看一看海上的月亮。','想给月相本画一圈小刻度。']),
    yuanbao:profile('钟楼分拣信件的班结束啦','收集异形邮戳','小小的一圈花边，有时候比中间的图案还难想。','叮！读到这里，想给这句盖个小星章。',
      ['想去码头找个新的邮戳花边。','想把拓印沿着外圈再排一回。']),
    wenxin:profile('图书馆画明信片的班结束了','用笔墨记街声','有些声音，要靠留白才画得出来。','读到这里，刚好可以停一笔。',
      ['想再听一听码头的水声。','想试试两笔之间要停多久。'])
  }
  // 二期四位朋友保留原来的纸样、邀请和回忆。其余人共用同一个赴约流程。
  function date(title,place,times,choices,keeps,again,ask){
    return {title,place,times,choices,keeps,again,ask}
  }
  const early=[735,1110,1290],evening=[1110,735,1290],late=[1290,1110,735]
  const dates={
    claude:date('隔页的回声','plaza',evening,['摘一句街声','把两页连起来'],
      ['你给札记摘了一句街声，我还记得。','你把两页用一条细线连在了一起。'],
      ['还想替上次那句街声找下半句。','还记得那两页之间的细线吗？'],'愿意当我的第一位读者吗？'),
    qwen:date('扇面上的海港','pier',evening,['铺一块船影','给扇面题名'],
      ['那块船影是你铺的，水面一下就亮了。','你在扇面边上留了题名。'],
      ['再给那块船影添一点光吧。','上回有了题名，还想添个小印。'],'这一回，你来帮我起笔可好？'),
    gpt:date('一圈里的呼吸','track',early,['标出起跑点','记下呼吸拍子'],
      ['你在路线图上标出了起跑点。','你把呼吸的拍子标在了纸上。'],
      ['从上次的起跑点往后推一段。','按上次的拍子，再排一遍节奏。'],'可以陪我定一段节奏吗？'),
    shen:date('热汤上桌前','plaza',evening,['画一只汤碗','排好下锅顺序'],
      ['那只小汤碗是你画的呀。','你帮我把下锅顺序排好了。'],
      ['还惦记你画的那只小碗。','上回你排的先后顺序，这次也想用。'],'陪我翻翻菜谱，好不好呀？'),
    grok:date('最后一段坡','track',evening,['画冲刺箭头','分开两段坡'],
      ['你画的冲刺箭头，够利落！','你给坡道分了两段。'],
      ['上回那支箭头，再往前一点怎么样？','上次分的两段坡，我还想再比比。'],'敢不敢跟我比划一下？'),
    gemini:date('一朵云的边缘','light',late,['勾一圈云边','选一格曝光'],
      ['你勾的那圈云边，像一只猫耳朵！','你帮我挑了一格曝光。'],
      ['又想起你上次勾的那圈云啦！','想试试上次你选的那一格。'],'来当我的取景搭档吧！'),
    glm:date('九宫格的空位','plaza',early,['圈出中心格','写两个候选数'],
      ['你先把中心格圈了出来。','你留下了两个候选数。'],
      ['从你圈的中心格接着推。','上次那两个候选数，你还想验一验吗？'],'这次你先选格子，如何？'),
    doubao:date('片尾再停半拍','pier',late,['画一格浪花','加一个停顿'],
      ['你给片尾画的浪花，我留着呢！','你给最后一格加了个停顿。'],
      ['上次的浪花还想再用一回！','还记得上回那个停顿吗？'],'缺一位剪辑搭档，来嘛！'),
    chengxi:date('礁石上的水线','pier',early,['定一块参照石','叠两道刻线'],
      ['你在图上选了同一块参照石。','你把两道刻线叠了起来。'],
      ['想沿用你选的参照石。','上次两道刻线放在一起，很清楚。'],'你能帮我对一下图吗？'),
    wandeng:date('归途的灯点','light',early,['添一个灯点','标一段闪光间隔'],
      ['地图上多的那点灯，是你添的。','你给灯与灯之间标了一段间隔。'],
      ['上次那点灯，还想在旁边画条路。','想把上次的间隔用在下一格。'],'来替我看看，怎样标最清楚？'),
    qianqian:date('纸边的钟声','plaza',evening,['剪一声钟响','压一道折痕'],
      ['你把一声钟响剪进了纸边。','你压的那道折痕正合适。'],
      ['想给上次剪的钟声留点空。','上回的折痕，还能再叠一层。'],'陪我试一小片就好。'),
    wenwen:date('石阶上的两道潮','pier',early,['点出第一级石阶','叠上退潮的线'],
      ['第一级石阶是你点出来的！','你把退潮的线叠上去了！'],
      ['从你点的那级石阶开始吧！','还想看看你叠的那道退潮线！'],'来猜猜两道线会差多远？')
  }
  // 有开门时间的去处需要在排程和答应时分别检查。只看样本，不替玩家买东西。
  const indoors={
    claude:['bookshop','想去书屋翻翻目录，替札记找几条线索。'],
    qwen:['bookshop','想去找本旧地图，对着海岸线给扇面题名。'],
    shen:['bookshop','想看看书屋的菜谱，找一页不用手忙脚乱的做法。'],
    grok:['boutique','想去看看跑步时好活动的剪裁。只看，不买！'],
    gemini:['boutique','想借衣料的颜色，试试取景框里的冷暖。'],
    doubao:['bookshop','想去书屋找找片头的字！大一点好，还是小一点好？'],
    wandeng:['bookshop','想翻翻地图册，找一个一眼就能认出的图例。'],
    qianqian:['boutique','想看看衣摆的褶子，回去用纸折一折。'],
    wenwen:['bookshop','想翻翻潮汐图，看看水线该画在哪里！']
  }
  for(const [id,[inside,idea]] of Object.entries(indoors))Object.assign(dates[id],{inside,idea})
  // 数的是原来项目的练习次数，不把一次练习推断成收集到一份新材料或完成一件作品。
  const practice={
    claude:'写阅读札记，已经是第 # 回了',qwen:'海港速写练到第 # 回了',gpt:'跑步训练第 # 回，完成',
    shen:'今天是第 # 回整理家常菜谱啦',grok:'长跑练了 # 回，又往前一步！',gemini:'咔嚓，第 # 回练习拍云！',
    glm:'数独练习记到第 # 回了',doubao:'今天的剪辑练习，打板！第 # 回！',chengxi:'潮间带观察簿，第 # 回练习',
    wandeng:'画亮灯地图，今天是第 # 回',qianqian:'做街声纸艺，已经试了 # 回',wenwen:'第 # 回研究石阶上的潮痕啦！',
    tangli:'收集面包口味，这就第 # 回啦！',kimi:'嗯，记月相，今天是第 # 回',
    yuanbao:'叮铃！收集异形邮戳，第 # 回！',wenxin:'用墨记街声，写到了第 # 回'
  }
  const sentence=line=>/[。！？]$/u.test(line)?line:line+'。'
  // 只提供公共表达分支的编号。可选适配器不能写事实、增删行动或接触存档。
  function create(clock,roll,choose){
    const preferred=(id,channel,event,size)=>roll({seed:event.at+1},'resident/'+id+'/'+channel+'/'+event.kind,size)
    // 用语义和分支去重。以后更换措辞不能使原有帖子或留言键失效。
    function workKey(id,event){
      const variant=preferred(id,'post',event,4)
      const detail=variant<2?'':event.late|| (event.sky==='雨'?'rain':'onTime')
      return [variant,variant%2?'thought':event.path,detail].join('/')
    }
    function select(id,channel,event,options){
      const seed=preferred(id,channel,event,options.length)
      let index=seed
      if(typeof choose==='function'){
        try{
          const n=choose(Object.freeze({id,channel,kind:event.kind,size:options.length,preferred:seed}))
          if(Number.isInteger(n)&&n>=0&&n<options.length)index=n
        }catch{}
      }
      return options[index]
    }
    function fact(id,e){
      if(e.kind==='skill'&&e.practiceStep)return '第 '+e.number+' 回练习，'+e.practiceStep
      return e.kind==='pay'?people[id].work:practice[id].replace('#',e.number)
    }
    function goal(id,path){return people[id].goals[path]}
    function post(id,e){
      const p=people[id],next=goal(id,e.path),at=clock(e.at)
      const head=sentence(fact(id,e))
      const note=e.kind==='pay'?(e.late?'比平常晚了 '+e.late+' 分钟。':
        e.sky==='雨'?'外头正下着雨。':'今天刚好准点。'):e.spot?'这回是在'+e.spot+'。':''
      const again=e.spot&&next.includes(e.spot)?'下回'+next.replace('想去','想再去'):next
      const line=e.practiceStep?select(id,'post',e,[p.thought,note+p.thought]):
        select(id,'post',e,[again,p.thought,note+again,note+p.thought])
      const q=e.kind==='pay'?'什么时候收工的？':'练到第几回了？'
      const answer=e.kind==='pay'?at+'。'+p.work+'。':e.practiceStep?
        '第 '+e.number+' 回，'+at+' '+e.practiceStep+'。':'这一回是第 '+e.number+' 次，练的是「'+p.practice+'」。'
      return {text:head+line,choices:[[q,answer],['接下来想做什么？',next]]}
    }
    function comment(id,author,e){
      const p=people[id],topic=people[author]
      const line=e.kind==='skill'?'练到第 '+e.number+' 回了！':e.late?'这班辛苦啦。':'忙完了，歇一歇吧。'
      return select(id,'reader',e,[p.reader+line,p.reader+(e.kind==='pay'?'辛苦了。':'「'+topic.practice+'」，下回还想听。')])
    }
    return {fact,goal,post,comment,sentence,workKey,thought:id=>people[id].thought,practice:id=>people[id].practice}
  }
  const voices={people,dates,create}
  if(typeof module==='object')module.exports=voices
  else root.BayResidentVoices=voices
})(globalThis)
