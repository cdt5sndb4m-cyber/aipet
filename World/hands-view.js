// Every in-progress attempt stays in this dialog. Flipping back to a saved
// sample leaves the attempt alone. Only handing in a finished piece is an act.
(function(root){
  'use strict'
  const E=BayWorld,H=E.handwork
  function link(s,id,chat=false){
    const card=H.today(s,id)
    if(!card)return ''
    const b=H.board(card,card.moves||[]),kept=card.at!=null
    return '<button type="button" data-handwork="'+id+'" class="handLink'+(chat?' handShort':'')+'">'+
      (chat?'搭把手':'<span>'+(kept?'一起留的': '搭把手')+'</span><b>'+(kept?b.item:b.title)+'</b><i>›</i>')+'</button>'
  }
  function home(s){
    // Pick just one awake contact who wants another round, or who is doing
    // the relevant work now. Never reveal a stranger via a recommendation.
    let pick,score=0
    for(const id of Object.keys(s.player.contacts)){
      const a=s.actors[id],card=H.today(s,id)
      if(!card||card.at!=null)continue
      const drawing=['gemini','glm','qwen','doubao','kimi'].includes(id)
      const busy=a.mode==='practice'?drawing:a.mode==='work'&&!['gemini','glm'].includes(id)
      const rank=a.handwork?.invited===a.woke?2:busy?1:0
      if(rank>score){score=rank;pick=card}
    }
    if(!pick)return ''
    const p=s.roster[pick.id],b=H.board(pick,[])
    return '<button type="button" class="handLink handInvite" data-handwork="'+p.id+'">'+
      BayFitting.portrait(s,p,true)+'<b>'+p.name+(score===2?'又约你':'邀你')+b.title+'</b><i>›</i></button>'
  }
  const readyLine={
    gpt:'一枚不差。把这页递给我，我来签字。',
    yuanbao:'叮铃！三封都齐啦，我来盖邮戳！',
    wenxin:'到这儿就好。落款的地方，替你空着。',
    gemini:'都入镜啦！三、二、一……别眨眼！',
    claude:'最后一针了。你松开手吧，我来打结。',
    qwen:'嗯……先别合上。本小姐还想再看一会儿。',
    grok:'行啊，没用上我的螺丝刀。',
    kimi:'嘘……让月亮在盘子里躺一会儿。',
    glm:'尾巴挪开了。你来对一遍。',
    doubao:'咔！杀青！剪辑师，请你签收第一卷！'
  }
  function reaction(id,b,moves){
    if(b.done)return readyLine[id]
    const n=moves.at(-1)
    switch(id){
      case 'gpt':return '这张我来压着。还有 '+(b.target-b.subtotal)+' 枚，慢慢看。'
      case 'yuanbao':return '叮！去'+b.options[n]+'的收好啦。再读一封？'
      case 'wenxin':return n===0?'看碟底。新添的墨晕开了。':'水落得很轻。纸上要透出光来了。'
      case 'gemini':return b.x===b.tx?'左右刚好～再瞧瞧头顶和脚底！':'再挪一点～两只猫耳朵都要留在框里！'
      case 'claude':return ['这针很稳。别急着抽线。','我替你压着纸，继续吧。','听见了吗？针穿过纸的沙沙声。','还差书签旁边那一针。'][moves.length-1]
      case 'qwen':return b.order[0]===0?'灯塔归位了。嗯，我替你扶好左边。':'留意最左边。谁该站在码头迎船？'
      case 'grok':return b.bits?'别只盯着正上方，旁边那盏也会动。':'嘿，全黑了。别慌，再按一次就回来。'
      case 'kimi':return b.matched?'月亮出来了。想尝哪种味道？':'嗯……比比两只盘子里的月亮。'
      case 'glm':return moves.length===3?'最后一格。我没有偷看你。':'填 '+(n+1)+'。成立。看下一格。'
      case 'doubao':return '咔！第 '+(n+1)+' 格留作花絮。下一段，开机！'
    }
  }
  function description(id,b){
    if(b.done)return b.result
    switch(id){
      case 'gpt':return '已有 '+b.subtotal+' 枚'
      case 'yuanbao':return '信封写着「'+b.card+'」'
      case 'wenxin':return b.dark+' 滴墨，'+b.clear+' 滴水'
      case 'gemini':return '云心在第 '+(b.tx+1)+' 列、第 '+(b.ty+1)+' 行，镜头在第 '+(b.x+1)+' 列、第 '+(b.y+1)+' 行'
      case 'claude':return '线头在'+b.options[b.path.at(-1)]+'，书签在'+b.options[b.goal]
      case 'qwen':return b.order.map(i=>b.names[i]).join('、')
      case 'grok':return [0,1,2].map(n=>b.bits&(1<<n)?'亮':'暗').join('、')
      case 'kimi':return '样子偏移 '+b.target+' 格，模子偏移 '+b.cut+' 格'
      case 'glm':return '金色格在第 '+(1+(b.focus>>2))+' 行、第 '+(1+b.focus%4)+' 列。'+[0,4,8,12].map(n=>b.cells.slice(n,n+4).map(k=>k||'空').join(' ')).join('。')
      case 'doubao':return '找穿帮。依次看四格。'
    }
  }
  const button=(attr,label,disabled=false)=>'<button type="button" '+attr+(disabled?' disabled':'')+'>'+label+'</button>'
  function controls(id,b,moves){
    return '<div class="handChoices">'+b.options.map((label,n)=>{
      if(id==='kimi'&&(n>=2)!==b.matched)return ''
      const edge=['gemini','kimi'].includes(id)&&!b.legal.includes(n)
      return button('data-hand-step="'+n+'"',label,edge||moves.length>=24)
    }).join('')+'</div>'
  }
  function mount({state,act,modal,render,pending,tick}){
    const dialog=document.getElementById('dialog')
    let draft
    const sheet=()=>dialog.open&&dialog.querySelector('[data-hand-sheet]')
    function show({open=false,focus=null,finished=false,moved=false}={}){
      const s=state(),{card,archive,moves,voice}=draft,{id}=card,p=s.roster[id],book=s.actors[id].handwork
      const sample=archive||card,kept=sample.at!=null,steps=kept?sample.moves:moves
      const b=H.board(sample,steps),title=p.name+' · '+b.title
      const message=kept?b.answer:voice||H.invite(s,id)
      const figure=finished?BayMotion.greeting(BayFitting.person(s,id)||BayIdentity.local(p),{mode:'rest'},message,0):
        BayFitting.portrait(s,p,true)
      const stage=BayHandsArt(sample,b,steps)
      const explain=kept?b.item+' · '+b.result:b.done?'做好了！'+b.result:b.task
      const ready=b.done&&!kept
      const buttons=kept||stage.hits||ready?'':controls(id,b,moves)
      const actions=kept?'':('<div class="handActions">'+
        button('data-hand-undo','退一步',!moves.length)+button('data-hand-clear','重来',!moves.length)+
        (ready?button('class="primary" data-hand-send','和'+p.name+'收好'):button('data-hand-hint','请她提示'))+'</div>')
      const status=kept?E.stamp(sample.at)+' · 一起做了 '+book.count+' 次，收齐 '+Object.keys(book.cards).length+' / 3 款':
        moves.length>=24?'试了好多次，退一步或重来吧。':'收好才记进私聊。下次她起床，会带来新的一份。'
      const old=book?Object.values(book.cards).filter(q=>q.at!==card.at).sort((x,y)=>y.at-x.at):[]
      const turn=old.length?'<div class="handShelf" role="group" aria-label="一起留的小样">'+
        button('data-hand-card="today" aria-pressed="'+!archive+'"',card.at==null?'继续做':'这次的')+
        old.map(q=>button('data-hand-card="'+q.v+'" aria-pressed="'+(archive===q)+'"',H.board(q,q.moves).item)).join('')+'</div>':''
      const inner='<section data-hand-sheet="'+id+'" class="handSheet" data-saved="'+kept+'" data-moved="'+moved+'">'+
        '<div class="handTalk"><span class="handFace'+(finished?' handThanks':'')+'">'+figure+'</span>'+
        '<p aria-live="polite">'+message+'</p></div>'+
        '<div class="handTask" aria-live="polite">'+explain+'</div>'+
        '<div class="handBoard" role="group" aria-label="'+description(id,b)+'">'+stage.art+stage.hits+'</div>'+
        buttons+actions+'<small>'+status+'</small>'+turn+'</section>'
      if(open){
        modal(title,inner)
        dialog.scrollTop=0
      }else{
        sheet().outerHTML=inner
        document.getElementById('error').textContent=''
      }
      const select=ready?sheet().querySelector('[data-hand-send]'):focus&&sheet().querySelector(focus+':not(:disabled)')
      const next=select||sheet().querySelector('button:not(:disabled)')||dialog.querySelector('[data-action="close"]')
      next.focus({preventScroll:true})
    }
    function start(id,finished=false){
      const card=H.today(state(),id)
      if(!card)throw Error('等她醒来，再看看她的小样吧。')
      draft={card,archive:null,moves:[],voice:''}
      show({open:true,finished})
    }
    function refresh(){
      if(!sheet())return false
      const {id,woke,at}=draft.card
      const current=H.today(state(),id)
      if(!current){
        modal('搭把手','<p>她睡了。等她醒来再看看新的一份吧。</p>')
      }else if(current.woke!==woke||current.at!==at)start(id)
      return true
    }
    function click(el){
      const d=el.dataset
      if(d.handwork){tick();start(d.handwork);return true}
      if(!el.closest('[data-hand-sheet]'))return false
      const {card,moves}=draft,{id}=card
      if(d.handCard!=null){
        draft.archive=d.handCard==='today'?null:state().actors[id].handwork.cards[d.handCard]
        show({focus:'[data-hand-card="'+d.handCard+'"]'})
        return true
      }
      if(draft.archive||card.at!=null)return true
      const b=H.board(card,moves)
      let focus,moved=false
      if(d.handSend!=null){
        tick()
        if(draft.card!==card||!sheet())return true
        if(pending.has(id))throw Error('等她回完这条私信，再一起收好吧。')
        act('handwork',{woke:card.woke,moves},id)
        render(!!document.getElementById('compose'))
        start(id,true)
        return true
      }
      if(d.handStep!=null){
        const n=Number(d.handStep)
        focus='[data-hand-step="'+n+'"]'
        if(moves.length>=24)draft.voice='先退一步，或者从头再试。'
        else if(!b.legal.includes(n))draft.voice=b.miss
        else{
          moves.push(n)
          moved=true
          draft.voice=reaction(id,H.board(card,moves),moves)
        }
      }else if(d.handHint!=null){
        draft.voice=b.hint
        focus='[data-hand-hint]'
      }else{
        if(d.handUndo!=null)moves.pop()
        if(d.handClear!=null)moves.length=0
        draft.voice=''
      }
      show({focus,moved})
      return true
    }
    return {click,refresh,sheet}
  }
  root.BayHandsView={link,home,mount}
})(globalThis)
