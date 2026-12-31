// 搭把手。每次起床有一份新邀约。带回去的是两人一起做的小样，
// 不会改动真实账目、邮局信件、放映清单、库存或居民的日程。
(function(root){
  'use strict'
  const jobs={
    gpt:['核两张票','站我这边，翅膀能挡风。两种配法都对，看你先挑中哪两张。',b=>'上回你挑了'+b.result+'。这页也交给你，我来复核。'],
    yuanbao:['钟楼分信','叮铃！帮我看看信封上的小谜语，猜猜该投哪一筐？',b=>'叮铃！上回的'+b.item+'还记得吗？我又写了三道小谜语！'],
    wenxin:['调一碟墨','先蘸水，景里会起雾。先蘸墨，笔锋就清楚。你想画哪一种？',b=>'《'+b.item+'》'+(b.wet?'里那团雾还没散':'的笔锋还在')+'。换一张纸，今天你先落笔？'],
    gemini:['猫耳云合影','嘘～两团猫耳云！你负责取景，我来按快门！',b=>'我把《'+b.item+'》洗出来啦！今天还有一对，快来～'],
    claude:['给旧书穿线','这本书都快被我翻散了。你来穿线，我替你按着这一页，好吗？',b=>'上回的'+b.item+'还很牢。今天这一本，也请你来穿线好吗？'],
    qwen:['拼一面折扇','本小姐才没有装反。你来，把扇面上的风景接起来。',b=>'那把'+b.item+'，我带着呢。今天画了新景，只给你先看。'],
    grok:['点亮塔灯','这个模型可比我的斧子轻多了。三个开关，敢不敢试试？',b=>'「'+b.item+'」那一关过了。换了一组开关，留给你试。'],
    kimi:['压一块月饼','想吃哪一边的月亮？帮我挪一挪模子……',b=>'上次那块'+b.result+'。这回……换个形状吧。'],
    glm:['补完方格','这次多留了几格。不许掀尾巴看答案。',b=>'上次是'+b.item+'。我把题转了个方向。再来？'],
    doubao:['剪掉穿帮帧','小电视发现三处穿帮！一条片子挑一格，帮我剪掉吧？',b=>'《'+b.item+'》，小电视看了五遍！今天新拍的，还请你挑穿帮！']
  }
  const range=n=>Array.from({length:n},(_,i)=>i)
  const turn=(a,k)=>a.slice(k).concat(a.slice(0,k))
  const variants=[[0,1,2],[1,0,2],[1,2,0],[0,2,1],[2,1,0],[2,0,1]]
  const receipt=['纸张','铅笔','墨水','封蜡']
  const sites=['码头','钟楼','灯塔']
  const riddles=[
    ['潮水退了，栈桥下的小蟹就出来。','上船前，请系好船缆。','海鸥在这里等渔船卸货。'],
    ['指针重合时，整条街都听得见。','请替我校一校怀表。','站在大钟脚下，往上看。'],
    ['海面一黑，我就睁开眼。','给夜航的船，指一条路。','旋转的光束划过海雾。']
  ]
  const fanParts=['灯塔','白帆','海鸥','远山']
  const cutNames=['小电视','船帆','猫耳']
  const cutMiss=['嘴角反了','小旗反了','少了一边耳尖']
  // Every puzzle exposes its available controls, a next-step hint and
  // the exact legal moves. The UI and replay run the same finite rules.
  function ledger({v,k},moves){
    const prices=turn([0,3,1,4],k%4).map(n=>3+k%5+v+n)
    const target=2*(3+k%5+v)+4,subtotal=moves.reduce((n,i)=>n+prices[i],0)
    const next=moves.length?prices.indexOf(target-subtotal):prices.indexOf(Math.min(...prices))
    const legal=moves.length?[next]:range(4),done=moves.length===2
    const pair=moves.map(i=>receipt[i]).join('和')
    return {prices,subtotal,target,done,legal,next,options:prices.map((p,i)=>receipt[i]+' '+p),
      task:'挑两张票，凑成 '+target+' 枚。'+(moves.length&&!done?'还差 '+(target-subtotal)+' 枚。':''),
      hint:moves.length?'差额正好是'+receipt[next]+'那张。':'从最小的试起，找一张能和它凑整的。',
      miss:'总额还对不上。我只退回第二张，你再核一眼。',
      item:['晨市账页','午间账页','暮色账页'][v],result:pair+'，共 '+target+' 枚',
      answer:'你挑了'+pair+'，正好 '+target+' 枚。复核完毕。收工吧，回去那段逆风的路我走前面。'}
  }
  function letters({v,k},moves){
    const route=variants[k%6],i=Math.min(2,moves.length),next=route[i]
    const addressed=moves.map(n=>sites[n]).join('、')
    return {card:riddles[next][(v+i)%3],destination:next,done:moves.length===3,legal:[next],next,options:sites,
      task:moves.length?'分好了 '+moves.length+' 封。再看下一封的提示。':'读信封上的一句话，选下面的投递筐。共三封。',
      hint:['听见栈桥边的水声了吗？','耳朵竖起来，听听整点的钟声！','夜里的光，能给海上的船指路。'][next],
      miss:'叮！这封还在我手里。别拆信哦，再读一读外面那句。',
      item:['贝壳封','银杏封','红心封'][v],result:addressed+'，各一封',
      answer:'叮、叮、叮！三只筐都有信啦。最后那封到'+sites[next]+'，我把信角也给它抚平了！'}
  }
  function ink({v},moves){
    const need=[1,2,3][v],dark=moves.filter(i=>i===0).length,clear=moves.length-dark
    const legal=[...(dark<need?[0]:[]),...(clear<4-need?[1]:[])]
    const name=['雾里远山','雨中小桥','岸边松影'][v]
    const wet=moves[0]===1
    return {dark,clear,need,wet,done:moves.length===4,legal,next:legal[0],options:['添一滴墨','添一滴水'],
      task:name+'，调入 '+need+' 滴墨、'+(4-need)+' 滴水。',
      hint:dark<need?'还差 '+(need-dark)+' 滴墨。慢慢来。':'墨色够了，再添 '+(4-need-clear)+' 滴水。',
      miss:dark>=need?'再浓些，纸上的景就看不清了。现在只添水。':'水够了。笔尖蘸一点墨就好。',
      item:name,result:(wet?'水先落纸':'墨先落纸')+'，'+need+' 滴墨、'+(4-need)+' 滴水',
      answer:wet?['你这滴水藏起了半座山。退后三步，再找找看。','小桥一头是雾，一头已经放晴。想往哪一头走？','松尖没入雾里了。留点空白，等一只鹤。'][v]:
        ['山脊那道线，一笔就立住了。让我照着它，再练一次。','半水半墨。连桥栏上那一点雨痕都分明。','松影浓了，连风过针尖的声音也听得见。'][v]}
  }
  const delta=[[-1,0],[0,-1],[0,1],[1,0]]
  function camera({v,k},moves){
    const tx=1+k%3,ty=v%3
    let x=tx>2?0:4,y=ty===2?0:2
    for(const i of moves){x+=delta[i][0];y+=delta[i][1]}
    const legal=range(4).filter(i=>x+delta[i][0]>=0&&x+delta[i][0]<=4&&y+delta[i][1]>=0&&y+delta[i][1]<=2)
    const next=x!==tx?x<tx?3:0:y<ty?2:1,done=x===tx&&y===ty
    return {x,y,tx,ty,done,legal,next,options:['← 左','↑ 上','↓ 下','→ 右'],
      task:'挪动取景框，把两团猫耳云一起放进四个白角里。',
      hint:'镜头往'+['左','上','下','右'][next]+'挪一格！我帮你盯着边。',miss:'要掉出相片啦！换个方向～',
      item:['晨光双云','海上双云','落日双云'][v],result:'两团猫耳云同框',
      answer:['咔嚓！两只都在！左边那只还带着日出的粉鼻头～','咔嚓！小猫排排坐，海风都吹不散啦！','咔嚓！快收好，等天黑了，我们就是最后见过它们的人～'][v]}
  }
  // Six holes on two sides of the spine. Only move to a neighbouring hole,
  // never re-pierce the page. A hint must leave a path to the final knot.
  function stitchPath(goal,path){
    if(path.length===6)return path.at(-1)===goal?path:null
    const i=path.at(-1)
    if(i===goal)return null
    for(const j of [i-2,i+2,i^1]){
      if(j<0||j>=6||path.includes(j))continue
      const answer=stitchPath(goal,path.concat(j))
      if(answer)return answer
    }
    return null
  }
  function binding({v,k},moves){
    const [first,goal]=[[0,1],[4,5],[0,5]][v].map(n=>n^(k%2))
    const path=[first,...moves],i=path.at(-1),done=moves.length===5
    const legal=[i-2,i+2,i^1].filter(j=>j>=0&&j<6&&!path.includes(j)&&stitchPath(goal,path.concat(j)))
    const next=legal[0],options=['左上','右上','左中','右中','左下','右下']
    return {path,first,goal,done,legal,next,options,
      task:'从线头走到书签旁。每次只穿相邻一孔，六孔都得经过。',
      hint:'下一针试试穿过'+options[next]+'那一孔，再绕回来。',miss:'这样会漏掉一孔。沿着纸边，横着或竖着走一针。',
      item:['花瓣书脊','车票书脊','羽毛书脊'][v],result:'六孔一线，末针在'+options[goal],
      answer:['翻页试试。看，装订线里还藏了一小片向日葵。','旧车票又能安稳地待在书里了。这一页，我想读给你听。','恰好够打一个结。余下那根羽毛，就留作你的书签吧。'][v]}
  }
  function fan({v,k},moves){
    const order=turn([2,0,3,1],k%4)
    for(const i of moves)[order[i],order[i+1]]=[order[i+1],order[i]]
    const next=order.findIndex((n,i)=>n>order[i+1]),done=next===-1
    const options=['换 1、2','换 2、3','换 3、4']
    return {order,names:fanParts,options,next,done,legal:range(3),
      task:'从左到右排成「灯塔、白帆、海鸥、远山」。每次交换相邻两片。',
      hint:'先换第 '+(next+1)+' 片和第 '+(next+2)+' 片。嗯，扇骨借你扶着。',miss:'再看一眼次序。',
      item:['朝雾扇','晴港扇','晚霞扇'][v],result:fanParts.join('、')+'，连成一面',
      answer:['哼。晨雾里那点灯光，本小姐本来就想留在最左边的。','展开时一只白帆，合上时半只。还算你拼得仔细。','夕阳正好卡在那道折痕里。只开半扇，便有人能看见。'][v]}
  }
  const lamps=[3,7,6]
  function tower({v},moves){
    const target=[3,5,7][v],pressed=moves.reduce((n,i)=>n^(1<<i),0),left=target^pressed
    const bits=range(3).reduce((b,i)=>left&(1<<i)?b^lamps[i]:b,7)
    const next=range(3).find(i=>left&(1<<i)),options=['左开关','中开关','右开关']
    return {bits,done:bits===7,legal:range(3),next,options,
      task:'把三盏灯全点亮。按一下，正上方和紧挨的灯都会反转。',
      hint:'先按'+options[next]+'。留意旁边那盏也会跟着变。',miss:'看看亮的是哪一盏。',
      item:['港口试灯','雾夜试灯','满塔星光'][v],result:'三盏灯全亮了',
      answer:['行，三盏都亮了。看清路了吧？走靠里那侧。','雾倒没散。亮成这样，你总能看见我了吧。','够亮。最上头那点光，是我偷偷留给你的。'][v]}
  }
  function moon({v,k},moves){
    const target=(v+1)*(k%2?1:-1),cut=moves.filter(i=>i<2).reduce((x,i)=>x+(i===0?-1:1),0)
    const done=moves.at(-1)>=2,matched=cut===target,next=matched?2:cut>target?0:1
    const phase=['弯月','半月','盈月'][v]
    const shape=(target>0?'左':'右')+phase,flavor=moves.at(-1)===2?'椰蓉':'桂花'
    return {cut,target,matched,done,next,options:['模子向左','模子向右','撒椰蓉','撒桂花'],
      legal:matched?[2,3]:[...(cut> -3?[0]:[]),...(cut<3?[1]:[])],
      task:matched?'月亮出来了。最后想撒点什么？':'挪动圆模，露出跟样子一样的金色'+shape+'。',
      hint:matched?'选你喜欢的。都好。':'往'+(cut>target?'左':'右')+'，再挪 '+Math.abs(cut-target)+' 格。',miss:'慢一点……模子到边了。',
      item:phase+'饼',result:shape+'，撒了'+flavor,
      answer:flavor==='椰蓉'?'像一层薄雪。嗯，今晚的月亮是甜的。':'桂花落在月亮上了。……想再闻一会儿。'}
  }
  function sudoku({v,k},moves){
    const gaps=[[0,7,10,13],[5,9,15,2],[12,14,3,1]][v]
    const digits=turn(k%2?[2,4,1,3]:[3,1,4,2],k%4)
    const all=range(16).map(i=>digits[([0,2,1,3][i>>2]+i%4)%4])
    const cells=all.map((n,i)=>gaps.includes(i)&&gaps.indexOf(i)>=moves.length?0:n)
    const focus=gaps[moves.length],next=all[focus]-1,done=moves.length===gaps.length
    return {cells,gaps,focus,done,next,legal:[next],options:['1','2','3','4'],
      task:'填金色格。每行、每列、每个粗框里，1 到 4 各用一次。',
      hint:'第 '+(1+(focus>>2))+' 行，第 '+(1+focus%4)+' 列。排除重复的数字，余下 '+(next+1)+'。',
      miss:'重复了。横着看一遍，再竖着看一遍。',item:['左上开局','中央开局','角落开局'][v],
      result:'最后填下 '+(moves.at(-1)+1),answer:'验过了。最后的 '+(moves.at(-1)+1)+'，和我藏在尾巴下面的一致。'}
  }
  function film({v,k},moves){
    const n=Math.min(moves.length,2),scene=(n+v)%3,next=(k+n*3)%4
    return {scene,bad:next,done:moves.length===3,legal:[next],next,
      options:range(4).map(i=>'第 '+(i+1)+' 格'+(i===next?'，'+cutMiss[scene]:'，'+cutNames[scene])),
      task:'找出四格里不一样的那一格，点一下剪掉。共三段。',
      hint:'盯着'+cutNames[scene]+'看！第 '+(next+1)+' 格，'+cutMiss[scene]+'啦。',miss:'咔！这格没穿帮，给它留下吧！',
      item:['首映花絮','出海花絮','猫耳花絮'][v],result:'三段穿帮都剪好了',
      answer:['好！小电视这回从头笑到尾！剪辑师那栏，咱俩并排写！','帆船总算不用倒着开了！等等，那只海鸥怎么还在后退？','耳朵两只，尾巴一条！这回数对啦，给你看第一遍！'][v]}
  }
  const games={gpt:ledger,yuanbao:letters,wenxin:ink,gemini:camera,claude:binding,
    qwen:fan,grok:tower,kimi:moon,glm:sudoku,doubao:film}
  function board(card,moves){
    const [title,invite]=jobs[card.id],b=games[card.id](card,moves)
    if(b.done){b.legal=[];b.next=null;b.hint=''}
    return {...b,title,invite}
  }
  function create(E,B,roll){
    function today(s,id){
      if(!s.tailoring||!Object.hasOwn(games,id)||!E.presence.known(s,id)||!B.star(s.roster[id]))return
      const a=s.actors[id],book=a.handwork,old=book?.cards[book.last],count=book?.count||0
      if(old&&old.woke===a.woke)return old
      if(a.mode==='sleep')return
      // Consecutive completions always see three different designs. The
      // arrangement within each design also varies by the actor's wake time.
      return {id,woke:a.woke,v:(roll(s,'hands-'+id,3)+count)%3,k:roll(s,'hands-'+id+'-'+a.woke,120)}
    }
    function apply(s,a,c){
      const card=today(s,a.id)
      if(a.mode==='sleep')throw Error('她睡了，等她醒来再接着做。')
      if(!card||card.at!=null||card.woke!==c.woke)throw Error('她已经换了一份小样，重新打开看看吧。')
      if(!Array.isArray(c.moves)||c.moves.length>24)throw Error('请检查这份小样。')
      const moves=[]
      for(const n of c.moves){
        if(!Number.isInteger(n)||!board(card,moves).legal.includes(n))throw Error('这一步接不上，重新打开看看吧。')
        moves.push(n)
      }
      const end=board(card,moves)
      if(!end.done)throw Error('小样还没做好。')
      const book=a.handwork??={count:0,cards:{}}
      book.count++
      book.last=card.v
      book.cards[card.v]={...card,at:s.now,moves}
      delete book.invited
      // An online response that is still on its way belongs to the previous
      // user message. It must not be interpreted as a response to this puzzle.
      if(a.messages.at(-1)?.role!=='user')E.message(a,s.now,end.answer)
    }
    function invite(s,id){
      const book=s.actors[id].handwork
      if(!book)return jobs[id][1]
      const last=book.cards[book.last]
      return jobs[id][2](board(last,last.moves))
    }
    function wake(s,a){
      const book=a.handwork
      if(!book||book.invited!=null)return
      book.invited=s.now
      if(a.messages.at(-1)?.role!=='user'&&!a.inbox.length)E.message(a,s.now,invite(s,a.id))
    }
    function memory(s,id){
      const book=s.actors[id].handwork
      if(!book)return
      const card=book.cards[book.last],b=board(card,card.moves)
      return {title:b.title,item:b.item,result:b.result,when:E.stamp(card.at),times:book.count,reply:b.answer}
    }
    function reply(s,a,text){
      if(!/搭把手|搭个手|上次一起做的|上回一起做的|一起做过什么|咱俩的小样/.test(text))return
      if(!today(s,a.id))return
      const last=memory(s,a.id)
      if(!last)return jobs[a.id][1]
      const {item,result}=last
      return {
        gpt:'「'+item+'」上那两张，'+result+'。我在页脚补了两个名字。你的，排在我前面。',
        yuanbao:'我的'+item+'！'+result+'。下回要不要听我学钟楼报时？',
        wenxin:'《'+item+'》。'+result+'。我把那天的调色记在画背面了。',
        gemini:'《'+item+'》！看左边那朵，耳朵跟我的一样，风一吹就歪～',
        claude:'那本做了'+item+'的书吗？'+result+'。你系的结，我一摸就能认出来。',
        qwen:'你是说'+item+'？哼，当然还在。看，本小姐连扇袋都绣好了。',
        grok:'「'+item+'」。三盏一起亮的时候，你眼睛也亮了一下。嗯，看见了。',
        kimi:'嗯……'+item+'。'+result+'。还想吃的话，记得跟我说。',
        glm:item+'那盘。'+result+'。你看尾巴的次数就不计了。',
        doubao:'《'+item+'》！剪掉的三格我都留着呢，要给小电视看看它自己穿帮的样子！'
      }[a.id]
    }
    return {today,board,apply,wake,memory,reply,invite}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayHands=create
})(globalThis)
