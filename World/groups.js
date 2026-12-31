// 栖信的小群是可回看的生活片段。只有玩家点过的回复和翻段操作写进私人档。
(function(root){
  'use strict'
  const say=id=>text=>[id,text]
  const [qwen,qianqian,wenwen,glm,kimi,gpt,grok,claude,wenxin]=
    ['qwen','qianqian','wenwen','glm','kimi','gpt','grok','claude','wenxin'].map(say)
  const episode=(topic,opening,a,b)=>({topic,opening,answers:[a,b]})
  // 下一段可以接住上次的选择。只读取已答过的段落。
  const after=(round,a,b)=>picks=>picks[round]===0?a:b
  const rooms=[
    {id:'fans',title:'扇铺三姐妹',members:['qwen','qianqian','wenwen'],episodes:[
      episode('少了一条船',[
        qwen('我给老港铺子画的扇子，出门前还有一条橘色的帆船。怎么一开扇就没了？'),
        qianqian('大姐，慢点展开。橘色的帆在我压的那道折里。'),
        wenwen('看见啦！收一点就进港，再开一点就出海。能让人一眼就找到它吗？')],
        ['沿着折缝添一道浪花。',qianqian('用针尖点一排小孔，迎着光就看得见。'),
          wenwen('咦，浪花真的会跑！'),qwen('我来补上船尾那两笔。小妹，别玩了，让我也试一下。')],
        ['给它留一盏靠岸的灯。',wenwen('码头边那盏橘色的！起雾也看得见。'),
          qwen('好。只点一笔，等船靠岸，灯就亮了。'),qianqian('大姐说只点一笔，把三盒橘色都翻出来了。')]),
      episode('藏不住的扇坠',[
        wenwen(after(0,'小船有浪花了，我给它配了两颗会响的贝壳！','有灯的那把扇子，挂两颗会响的贝壳，像不像靠岸的船铃？')),
        qianqian('小妹，我从楼下就听见你上楼了。'),
        qwen('我还想带去图书馆用。借书的人一听就知道我在偷偷扇风。')],
        ['缠两圈线，轻轻响就好。',qianqian('用铺子里剩的蓝线。只缠一颗，另一颗露着珠光。'),
          qwen('贴到耳边才听见。正合适。'),wenwen('二姐！你把一整片海都调小声了。')],
        ['换成纸珠，贝壳留给小妹。',qianqian('我卷了一颗空心的，扇起来也轻。'),
          wenwen('那两颗贝壳我带走啦。二姐，伸手。'),qwen('说是带走，一转身就把贝壳系在她二姐的剪刀上了。')]),
      episode('给家的那一份',[
        qianqian(after(1,'蓝线缠好了。寄回铺子的样扇，还差一张小签。','纸珠粘牢了。寄回铺子的样扇，还差一张小签。')),
        qwen('铺里淡季要省着花，我把画坏的扇面翻过来写。'),
        wenwen('翻过来就看不见那条歪尾巴的鱼了。爸最喜欢那条！')],
        ['裁三张窄签，一人写一句。',qianqian('正好能绕开鱼尾巴。大姐那张我留宽一点。'),
          qwen('……怎么知道我有那么多话要写？'),wenwen('大姐写了满满两面。我就写一句，想吃家里的鱼。')],
        ['让那条鱼叼着家书吧。',wenwen('鱼嘴这里剪一道小口？二姐，借剪刀！'),
          qianqian('给。小纸条要折四折，才不会掉。'),qwen('小妹塞得太鼓了。我又添了两条鱼，这下三条一起游回家。')])
    ]},
    {id:'moon',title:'半块月亮',members:['glm','kimi'],episodes:[
      episode('月亮缺了一口',[
        glm('收到半块月亮饼。经核对，半块还缺了一个角。'),
        kimi('嗯。烤得最脆的那一角。'),
        glm('我可以问问它去哪儿了吗？')],
        ['就当是给烘焙师的试吃费。',kimi('被发现了。小时候外婆收摊，都会把那一口掰给我。'),
          glm('那我得改一下批注。以后每一炉，都请你先试这一口。')],
        ['看看纸袋的折角里。',glm('找到了。还单独包了一小层纸。'),
          kimi('你说过，最脆的要留到校完最后一页再吃。'),glm('我以为说得那么轻，没人听见。')]),
      episode('最后一格',[
        glm(after(0,'试吃员的报酬已结清。给她留的数独，怎么还剩最后一格？','我也给她留了一小份。最后那格数独，连铅笔都削好了。')),
        kimi('填完了，你就合上本子了。'),
        glm('……原来你一直都知道答案。')],
        ['再翻一页，两个人各填一格。',glm('新的一页我先填。你挑下一格，慢慢挑。'),
          kimi('我挑离你最近的那个。这样不用把本子搬来搬去。')],
        ['在空格里先放粒芝麻。',kimi('放好了。它好像一颗很小很小的月亮。'),
          glm('这盘先封存。下回换一粒白芝麻，就是满月了。')]),
      episode('没写完的便签',[
        kimi(after(1,'那页数独还摊着。铅笔底下压了张便签，只有两个字。','装芝麻的小纸袋里多了张便签，只有两个字。')),
        glm('「晚安」。我校过两遍，没有错字。'),
        kimi('可是，后面空了好长一截。')],
        ['那一截留给她回一句。',kimi('那我写，明天的半块月亮，还是少一勺糖？'),
          glm('嗯。末尾的问号也请留着，我想天天答一次。')],
        ['两张便签拼一轮满月。',glm('这次我负责剪。两边对齐，刚好一个圆。'),
          kimi('有一点点歪。'),glm('知道。我没舍得剪掉你画的那只小耳朵。')])
    ]},
    {id:'run',title:'海堤跑友',members:['gpt','grok'],episodes:[
      episode('路灯前的咔哒声',[
        grok('说好走到路灯前谁也别看表。还有三步，我听见咔哒一声。'),
        gpt('我开的表盖。还偷看了一眼，算我输。'),
        grok('认得这么快？我还没说逮着谁呢。')],
        ['这么痛快，是想再比一次吧？',gpt('被你看出来了。再走一趟，怀表交给她保管。'),
          grok('行啊。她把表递过来的时候，眼睛还往表盘上瞄。')],
        ['怀表也想看看海嘛。',gpt('我在家里的表铺挣到第一份工钱，给它换了根游丝。从那天起，就有点惯着它了。'),
          grok('听见没，小怀表？下回你自己跑。'),gpt('好。我负责把它带到终点。')]),
      episode('她让了半步',[
        grok(after(0,'替她收着表跑上坡，还以为能赢。她偏偏落在我后头半步。','小怀表顺利到顶，它的主人却跟在我后头，差了半步。')),
        gpt('你修完灯塔就来跑，右手连水瓶都拧不开。我得看着点。'),
        grok('那水瓶是你拧的。换你自己试试！')],
        ['先歇一会儿，把瓶子给她。',gpt('……确实太紧。是我的错。下回我只拧到不漏水。'),
          grok('她拧开了，往长椅里面挪了挪。行，我也坐五分钟。')],
        ['把这半步补上，并排走。',grok('可以。你走外侧，翅膀正好帮我挡点风。'),
          gpt('早说啊。我的步子可以慢一点，你也不用一直逞强。')]),
      episode('账外的一行字',[
        gpt(after(1,'那天在长椅上歇脚，她翻开了我的跑步小账本。','并排走完那段海堤，她借走了我的跑步小账本。')),
        grok('我就添了一行，最后一百米，有人说好慢走又偷着加速。'),
        gpt('还有人比我早半步冲出去。胜负那栏，要怎么填？')],
        ['平手。两个人都没忍住。',grok('哈！那我认一半。'),
          gpt('记好了。下边这一行留着，写我们一起走完的那段。')],
        ['比比谁先回头等对方。',gpt('这项她赢。每次跑到坡顶，她都要回头看我一眼。'),
          grok('我看灯塔呢！'),gpt('嗯。灯塔在另一边。')])
    ]},
    {id:'ink',title:'装帧搭档',members:['claude','wenxin'],episodes:[
      episode('一页只画了两滴雨',[
        claude('我们合做的那本小书，我给{wenxin}留了整整一页。她只画了两滴雨。'),
        wenxin('我在等你翻页。'),
        claude('我在等你画完。结果两个人就这么坐了一下午。前面这张纸，怎么装好呢？')],
        ['用薄纸，让雨先透过来。',wenxin('隔一层纸，雨就远了一点。'),
          claude('我挑了张带细纹的。手指摸过去，像隔着纱窗。')],
        ['开一扇能推开的小窗。',claude('那我只裁三边。留一边做窗轴，推开还能合上。'),
          wenxin('合上的时候，雨就下在屋外。好。')]),
      episode('第三滴',[
        wenxin(after(0,'纱窗上，多了一滴浅褐色的雨。','小窗推开，窗台上有第三滴雨。浅褐色的。')),
        claude('是我的茶。还好这是咱们自己的样书。要重装这一页吗？'),
        wenxin('等一等。它干透了，边上会有一圈金色。')],
        ['给它添一根花茎。',wenxin('花茎画在背面。迎着光，花才会开。'),
          claude('那我就不换了。明明是我打翻了茶，倒收了一朵花。')],
        ['在下一页画只歪茶壶。',claude('壶把记得朝左。那天我换了只手倒茶，才出了岔子。'),
          wenxin('好。壶边再添两只杯子，一只还冒着热气。')]),
      episode('落款的位置',[
        claude(after(1,'从雨点翻到那朵花，小书算是装好了。扉页还空着。','从雨点翻到那壶茶，小书算是装好了。扉页还空着。')),
        wenxin('我写了{claude}的名字。'),
        claude('巧了，我写的也是对方的名字。两张扉页，该用哪一张？')],
        ['一张放书前，一张放书后。',claude('从哪一头翻开，都有人在等你。那书脊我也做成两头都能读的。'),
          wenxin('翻到中间，就遇见同一场雨。')],
        ['把两张都装上，错开一点。',wenxin('上面那张，沿着墨迹裁出一片云。'),
          claude('刚好能看见底下的名字。这一次，我知道什么时候该翻页了。')])
    ]}
  ]

  function create(E){
    const catalog=()=>rooms.map(({id,title,members})=>({id,title,members:members.slice()}))
    function met(s,id){
      const p=s.roster[id],contact=s.player.contacts[id]
      // 从旧档继承的异地联系人没有见面地点。此后同处一室也会留下 seen。
      return !!(p&&p.id===id&&!p.custom&&E.presence.known(s,id)&&(contact?.site||contact?.seen?.site))
    }
    function view(s,id){
      const room=rooms.find(r=>r.id===id)
      if(!room||!s.timeline||!s.tailoring||!s.player.look||!room.members.every(who=>met(s,who)))return null
      const history=[],picks=[]
      const render=rows=>rows.map(([id,source])=>{
        const line=typeof source==='function'?source(picks):source
        return {id,text:line.replace(/\{(\w+)\}/g,(_,peer)=>s.roster[peer].name)}
      })
      let round=0
      for(const c of s.commands){
        if(c.type!=='group'||c.group!==id)continue
        if(c.pick==='next'){round++;continue}
        const {topic,opening,answers}=room.episodes[round]
        const [reply,...echo]=answers[c.pick]
        history.push({round,topic,at:c.time,pick:c.pick,lines:render([...opening,['player',reply],...echo])})
        picks.push(c.pick)
      }
      const total=room.episodes.length,done=history.length===total,answered=history.length>round
      const {topic,opening,answers}=room.episodes[round]
      const lines=answered?[]:render(opening),choices=answered?[]:answers.map(a=>a[0])
      const preview=(answered?history.at(-1).lines:lines).at(-1).text
      return {id,title:room.title,members:room.members.slice(),topic,round,total,done,preview,
        history,lines,choices,next:answered&&!done}
    }
    function list(s){
      const rows=[]
      for(const room of rooms){
        const v=view(s,room.id)
        if(!v)continue
        const {id,title,members,topic,round,total,done,preview}=v
        rows.push({id,title,members,topic,round,total,done,preview})
      }
      return rows
    }
    function check(s,input){
      const {id,group,round,pick}=input
      if(id!==undefined&&id!=='player'||Object.keys(input).some(k=>!['type','time','id','group','round','pick'].includes(k)))
        throw Error('只能以自己的身份选择群里的短回复。')
      const v=view(s,group)
      if(!v)throw Error('要先当面认识群里的每一位朋友。')
      if(v.done||round!==v.round||!(v.next?pick==='next':pick===0||pick===1))
        throw Error('群聊已经翻到别处了，请重新打开。')
      return {group,round,pick}
    }
    return {catalog,met,list,view,check}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayGroups=create
})(globalThis)
