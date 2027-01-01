// 栖信 · 来自朋友的邀请。打开、翻看、关掉页面都不会代替玩家作决定。
(function(root){
  'use strict'
  const status={thinking:'在想时间',offered:'等你答复',booked:'约好了',met:'一起留一笔',done:'见面手记',
    declined:'已婉拒',changed:'另有安排',expired:'已经过期',cancel:'已取消',miss:'这次没去',elapsed:'等待结束'}
  const finish={declined:'这回就先不约了。',changed:'时间另定了，新的约定请看日程。',expired:'没有在期限内约好。这不算失约。',cancel:'这次没有成行。',miss:'你明确告诉她这次不去了。',elapsed:'她等了一会儿，已经离开了。'}
  const picture={...root.BayResidentSketch,
    tangli:[
      '<path fill="#efb463" d="M13 49C8 28 45 7 76 18C99 27 85 53 54 62Q17 72 13 49Z"/><path fill="#ffd58b" d="M14 43C16 22 62 7 77 19Q92 37 54 51Q24 62 14 43Z"/><path d="M29 26q9 0 11 12M45 20q10 1 12 12M61 18q9 2 11 10" stroke-width="4"/>',
      '<path d="m72 47 6 3 1-9 7 7 6-8M18 14l4 5M30 8l-1 6" stroke-width="3"/>',
      '<path fill="#fffbe6" d="M50 53q-7-12 8-12q3-16 18-6q13-4 14 8q12 11-4 16H56Z"/>'],
    kimi:[
      '<circle cx="49" cy="36" r="29" fill="#c9c5ea"/><path fill="#fee1a0" d="M63 12Q29 35 70 53A25 25 0 1 1 63 12Z"/><path fill="#fff6c9" d="M74 21l3 6 7 2-6 4-1 7-5-5-7 1 3-7-3-6Z"/>',
      '<path d="M46 36q4 14 24 13Q52 51 46 36Z" fill="white"/><path d="M16 18l3 6M14 22l7-2"/>',
      '<path d="M45 18l5 5m0-5-5 5m8 8 5 5m0-5-5 5m26 8 5 5m0-5-5 5" stroke-width="3"/>'],
    yuanbao:[
      '<path fill="#ffe4b6" d="M8 26 70 15l8 42-62 10Z"/><path d="m8 26 36 17 26-28"/><circle cx="68" cy="32" r="23" fill="#fff1cf"/><circle cx="68" cy="32" r="18" stroke-dasharray="2 4"/>',
      '<path d="M53 29q4 6 8 0t8 0 8 0 8 0M53 36q4 6 8 0t8 0 8 0 8 0" stroke-width="2.5"/>',
      '<path fill="#ec9a6b" d="M54 34h28l-6 8H60Z"/><path d="M66 34V19l11 11H66"/>'],
    wenxin:[
      '<path fill="#fcf5d8" d="M10 14 81 9l5 50-71 6Z"/><circle cx="63" cy="24" r="8" fill="#e49d84" stroke="none"/><path d="M16 52q16-14 23-8t20-3q8-6 21-5" stroke-width="5" opacity=".35"/><path d="M20 36q6-5 10 0 2-7 9-6M26 24q5-2 7 2 2-4 6-4"/>',
      '<path d="M23 53l14-3m17-2 18-4" stroke-width="3.3"/>',
      '<path d="M25 54q10-6 17-3t17-2l13-5" stroke-width="4" opacity=".7"/>']
  }
  const drawing=(id,pick)=>'<svg class="plSketch" viewBox="0 0 100 74" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+
    picture[id][0]+(pick==null?'':picture[id][pick+1])+'</svg>'
  function mount({state,esc,to,avatar,icon,act,tick,pending,go,route,note,redraw,changeTime}){
    const E=root.BayWorld,P=E.plans,B=root.BayCatalog
    const label=a=>a.intention.phase==='met'&&a.planMemory?.pick!=null?'已留一笔':status[a.intention.phase]
    const active=s=>P.list(s).filter(id=>{
      const a=s.actors[id]
      return a.intention.phase==='offered'||a.intention.phase==='met'&&a.planMemory?.pick==null
    })
    const open=(id,text,cls)=>'<button '+to('planCard',id)+' class="'+cls+'">'+text+'</button>'
    function link(s,id,full=false){
      const p=s.actors[id]?.intention
      if(!p||p.queued)return ''
      return open(id,(p.phase==='offered'?'她约你 · '+E.clock(p.at):'出门手记')+(full?icon('next'):''),'plLink')
    }
    function desk(s){
      const ids=active(s)
      if(!ids.length)return ''
      const id=ids[0],p=s.actors[id].intention
      const hint=p.phase==='met'?'一起留一笔':'约你 '+E.clock(p.at)+' 见'
      return open(id,icon('plan')+'<b class="phCut">'+esc(s.roster[id].name)+' · '+hint+'</b>'+
        (ids.length>1?'<em>另有 '+(ids.length-1)+' 份</em>':'')+icon('next'),'plLetter')
    }
    function calendar(s){
      const ids=P.list(s)
      if(!ids.length)return ''
      return '<h3>她们的邀约</h3>'+ids.map(id=>{
        const p=s.actors[id].intention
        return open(id,avatar(s.roster[id])+'<span><b>'+esc(s.roster[id].name)+' · '+label(s.actors[id])+'</b><span class="phCut">'+
          (p.phase==='offered'?E.stamp(p.at)+'　':'')+esc(P.view(s,id).title)+'</span></span>'+icon('next'),'phRow plRow')
      }).join('')
    }
    function body(s,v,confirm){
      const {id,phase,at,from,place}=v,a=s.actors[id],name=esc(s.roster[id].name)
      const button=(op,text,cls='',value='')=>'<button type="button" class="'+cls+'" data-plan-action="'+op+
        '" data-plan-value="'+value+'" data-when="'+(at??'')+'" data-from="'+from+'">'+text+'</button>'
      const line=(text,cls='')=>text?'<p class="'+cls+'">'+esc(text)+'</p>':''
      const check=(op,ask,yes)=>'<div class="plConfirm">'+line(ask)+button('undo','返回')+button(op,yes,'plWarn')+'</div>'
      let content=''
      if(phase==='thinking')content=line(v.hold||'让我想想哪天有空。')
      else if(phase==='offered'){
        const when='<div class="plTime">'+icon('plan')+'<b>'+E.stamp(at)+'</b><span>'+v.sky+'</span></div>'
        const options=v.choices.map((place,i)=>{
          const fee=v.fees[i],cost=fee?name+'请客 · 预计两份 '+fee+' 枚':'无需消费'
          return button('accept','<span>'+(i?'改约':'答应')+' · '+B.places[place].name+'</span><small>'+cost+'</small>',
            'plOption'+(i===0?' plMain':''),place)
        }).join('')
        content=line(v.prior,'plSoft')+line(v.quote||'原来的时段赶不上了。看看能不能换一天？')+when+
          line(v.reason,'plSoft')+(confirm==='pass'?check('pass','这次不约了？不会影响你们的关系。','确认婉拒'):
          options+'<div class="plPair">'+(!v.revised?button('later','换个时间'):'')+button('passAsk','这次不了')+'</div>')+
          '<small>'+E.stamp(at-30)+' 前答复。'+(a.caution?'约好后还要确认出发。':'答应后仍需亲自赴约。')+'</small>'
      }else if(phase==='booked'){
        const date=a.date,to=E.city.venues[place],waiting=a.mode==='wait',left=a.travel?.task==='appointment'
        const trip=s.player.trip,busy=s.player.busy
        content='<div class="plTime">'+icon('plan')+'<b>'+E.stamp(at)+'</b><span>'+B.places[place].name+'</span></div>'
        if(confirm==='cancel'&&!waiting&&!left)content+=check('cancel','取消已经答应的约定？','取消约定')
        else{
          if(date.needsConfirmation)content+=line('上回没有碰上，她想等你确认后再出发。')+button('confirm','确认出发','plMain')
          else{
            content+=line(waiting?'她已经到了，等你到 '+E.clock(a.next)+'。':left?'她正在赶来。':'她把这段时间留给你了。')
            if(trip||busy)content+=line(E.presence.describe(s),'plSoft')
            else if(s.player.site!==to){
              const walk=E.presence.plan(s,to)
              content+=line(walk.arrival>at?'现在出发会迟到。':'建议最迟 '+E.stamp(E.presence.leaveBy(s,to,at))+' 出发。','plSoft')
              if(walk.arrival<at+15)content+=button('depart','步行直达 · '+walk.minutes+' 分钟','plMain')
            }else content+=waiting?button('attend','我到了，和'+name+'见面','plMain'):at>s.now?button('wait','等到见面 · '+E.stamp(at),'plMain'):line('你已到达，等她过来。','plSoft')
          }
          if(!waiting&&!left)content+=button('cancelAsk','取消约定')
          if(waiting)content+=confirm==='miss'?check('miss','告诉她你这次不去了？下次约好后她会等你再确认。','这次不去'):button('missAsk','告诉她这次不去')
        }
      }else if(phase==='met'&&v.pick){
        content=line('你们见面了。'+E.clock(a.next)+' 前，还能一起给这页添一笔。')+
          v.choicesText.map((label,i)=>button('mark',drawing(id,i)+'<b>'+esc(label)+'</b>','plChoice',i)).join('')
      }else content=line(finish[phase]||v.kept||'你们见过面了。')
      const current=phase==='done'||phase==='met'
      const memory=v.hasMemory&&!v.pick?'<section class="plHistory"><b>'+(current?'这次见面':'上次见面')+'</b>'+
        line(v.memory)+(v.paid?line(name+'实际付了 '+v.paid+' 枚。','plSoft'):'')+
        (a.mode!=='sleep'&&!pending.has(id)?button('ask','私聊，问她还记不记得'):'')+'</section>':''
      return '<div class="plCard" data-who="'+id+'"><div class="plHeading">'+avatar(s.roster[id])+'<span><b>'+name+'</b><small>'+
        label(a)+'</small></span>'+drawing(id,v.picked)+'</div><section class="plPaper"><h2>'+esc(v.title)+'</h2>'+
        '<div class="plOrigin">'+E.stamp(from)+' · '+esc(v.source)+'</div>'+content+'</section>'+memory+
        '<div class="plPair"><button '+to('thread',id)+'>'+icon('talk')+' 私聊</button><button '+to('plan')+'>'+icon('plan')+' 全部日程</button></div></div>'
    }
    function render(s,page,first){
      const v=P.view(s,page.id)
      if(!v)return go('home')
      const list=document.getElementById('phList')
      document.getElementById('phTitle').textContent='出门手记'
      if(page.phase!==v.phase){page.phase=v.phase;page.check=null;page.top=0;list.scrollTop=0}
      const top=first?page.top||0:list.scrollTop
      const html=body(s,v,page.check)
      if(first||page.html!==html){list.innerHTML=html;page.html=html;list.scrollTop=top}
    }
    function click(btn){
      const d=btn.dataset
      if(d.go==='planCard'){go('planCard',d.id);return true}
      const page=route(),op=d.planAction
      if(!op||page?.screen!=='planCard')return false
      tick()
      if(route()!==page||!btn.isConnected){note('手记有变化，再看一眼吧。');return true}
      const id=page.id,a=state().actors[id],p=a.intention
      if(op==='undo'||op.endsWith('Ask')){
        page.check=op==='undo'?null:op.slice(0,-3)
        render(state(),page,false)
        document.querySelector('.plConfirm')?.scrollIntoView({block:'nearest'})
        return true
      }
      if(pending.has(id)){note('等她回完上一条消息再聊吧。');return true}
      if(['pass','cancel','miss'].includes(op)&&page.check!==op)return true
      page.check=null
      if(op==='ask'){
        act('chat',{text:'你还记得上次你约我去哪儿了吗？'},id)
        go('thread',id)
        redraw()
        return true
      }
      if(['accept','later','pass','mark'].includes(op)){
        const command={op,from:Number(d.from),at:Number(d.when)}
        if(op==='accept')command.place=d.planValue
        if(op==='mark')command.pick=Number(d.planValue)
        act('plan',command,id)
      }else if(p.phase==='booked'&&a.date?.at===Number(d.when)){
        if(op==='depart')act('depart',{site:E.city.venues[a.date.place]},'player')
        else if(op==='wait'&&!a.date.needsConfirmation&&state().player.site===E.city.venues[a.date.place]&&!state().player.busy){
          changeTime({until:a.date.at})
          return true
        }
        else if(['attend','miss','confirm','cancel'].includes(op))act(op,{},id)
      }
      redraw()
      return true
    }
    return {link,active,desk,calendar,render,click}
  }
  root.BayPlanCard={mount,drawing}
})(globalThis)
