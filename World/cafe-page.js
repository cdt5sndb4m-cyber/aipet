// 栖信内的私人口味与回忆。此处只发给当前联系人，绝不替玩家发朋友圈。
(function(root){
  'use strict'
  const prompts={
    crust:'我喜欢脆边',crumb:'我喜欢软心',suggest:'下次推荐我先吃哪一口？',
    story:'你还记得那张口感卡吗？',meal:'还记得我们第一次一起做饭吗？',
    comment:'我上次在朋友圈留了什么？',post:'你看过我发的朋友圈吗？',
    breadComment:'我在那条面包动态下留了什么？'
  }
  const doodle='<svg class="cmBread" viewBox="0 0 96 64" fill="none" aria-hidden="true">'+
    '<g stroke="#894e34" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+
    '<path fill="#e4974e" d="M12 37C18 17 49 5 69 16s13 34-14 39S6 55 12 37Z"/>'+
    '<path fill="#ffcc73" d="M12 37C17 19 51 3 69 16 85 27 71 42 50 46S5 56 12 37Z"/>'+
    '<path d="M25 23q12-2 18 12M41 16q9 0 15 12M56 14q7 1 11 9" stroke="#a85e35" stroke-width="4"/>'+
    '<path d="M25 21q12-2 18 12M41 14q9 0 15 12M56 12q7 1 11 9" stroke="#fff2bd" stroke-width="3"/>'+
    '<path fill="#fff4bb" d="m73 35 4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1Z"/>'+
    '<path d="M13 15v9m-4-5h8M83 10v9m-4-5h8"/></g></svg>'
  function mount({state,esc,to,icon,avatar,act,tick,pending,go,route,refresh,note}){
    const E=root.BayWorld,M=E.cafeMemory
    const link=(s,id,full=false)=>M.known(s,id)?'<button '+to('cafe',id)+'>咖啡小记'+(full?icon('next'):'')+'</button>':''
    const ask=(q,title)=>'<button type="button" data-cafe-ask="'+q+'">'+esc(title)+'</button>'
    const action=(op,title)=>'<button type="button" data-cafe-action="'+op+'">'+esc(title)+'</button>'
    function management(t,edit){
      if(edit==='forget')return '<div class="cmEdit"><p>清除她记下的口味和相关小记对话？实际做过的面包和公开留言会保留。</p>'+
        action('cancel','取消')+action('clear','确认忘掉')+'</div>'
      if(edit==='edit')return '<div class="cmEdit"><p>直接告诉她现在的口味，替换以前的小记口味和相关对话。</p>'+
        action('crust','改为脆边')+action('crumb','改为软心')+action('cancel','取消')+'</div>'
      return t?'<div class="cmManage">'+action('edit','更正口味')+action('forget','忘掉口味')+'</div>':''
    }
    function pageHTML(s,id,edit){
      const a=s.actors[id],p=s.roster[id],t=a.cafeTaste,life=a.cafeLife
      const event=life?.bake||life?.ink
      const reply=M.receipt(s,id)
      const posted=reply?.source==='post'
      const older=event&&reply&&!reply.key.includes('.b')&&M.receipt(s,id,'breadComment')
      const status=t?(t.count===2?(t.corrected?'你更正的口味':'听你说过两次'):'听你说过一次')+' · '+M.names[t.last]:'还没说过口味'
      const ready=!pending.has(id)&&a.mode!=='sleep'
      const hint=pending.has(id)?'等她回完上一条消息再聊。':a.mode==='sleep'?'她睡了，醒来再聊吧。':'点一句发私信，只有她能收到。'
      const said=reply?'<section class="cmRecall"><h3>'+icon('moments')+(posted?'她回过的动态':'她收到的留言')+'</h3>'+
        '<q>'+esc(reply.text||'分享了一张照片')+'</q><p>'+esc(p.name)+'　'+esc(reply.line)+'</p>'+
        (ready?ask(posted?'post':'comment','私聊接着说'):'')+'</section>':''
      const eventCard=event?'<section class="cmRecall"><h3>'+icon('home')+(life.ink?'画在卡上的星星':'出炉那一刻')+'</h3>'+
        '<p>'+esc(M.recollect(s,a,'story'))+'</p>'+(ready?ask('story','私聊问问那张卡'):'')+
        (older&&ready?ask('breadComment','回想面包动态下的留言'):'')+'</section>':''
      const meal=life?.firstMeal?'<section class="cmRecall"><h3>'+icon('album')+'一起吃过的饭</h3><p>'+esc(M.recollect(s,a,'meal'))+
        '</p>'+(ready?ask('meal','聊起第一顿饭'):'')+'</section>':''
      const empty=eventCard||meal||said?'':'<p class="cmEmpty">'+(id==='tangli'?'当面和棠梨聊聊第一口，等她在云端咖啡烤好面包。':
        '棠梨烤好面包后，先别急着取卡。等她和小月一起当班，看看卡上会多出什么。')+'</p>'
      return '<div class="cmPage" data-owner="'+id+'"><div class="cmHeading">'+avatar(p)+
        '<div><b>'+esc(p.name)+'</b><small>云端咖啡 · 只在本机</small></div>'+doodle+'</div>'+
        '<section class="cmSlip"><strong>'+esc(status)+'</strong><p>'+esc(M.recommend(a))+'</p>'+
        '<small>'+hint+'</small>'+(ready?'<div class="cmSend">'+ask('crust',prompts.crust)+ask('crumb',prompts.crumb)+
          ask('suggest',prompts.suggest)+'</div>':'')+
        '<small>不同分钟连续说两次，她会记下你的偏好。换了口味也可以直接更正。</small>'+
        management(t||a.inbox.at(-1)?.kind==='taste',edit)+'</section>'+said+eventCard+meal+empty+
        '<div class="phPair"><button '+to('thread',id)+'>'+icon('talk')+'私聊</button>'+
        '<button type="button" data-person-feed="'+id+'">'+icon('moments')+'朋友圈</button></div></div>'
    }
    function render(s,page,first){
      if(!M.known(s,page.id))return go('home')
      const list=document.getElementById('phList'),top=first?page.top||0:list.scrollTop
      document.getElementById('phTitle').textContent='咖啡小记'
      const html=pageHTML(s,page.id,page.edit)
      if(first||page.html!==html){list.innerHTML=html;page.html=html;list.scrollTop=top}
    }
    function click(btn){
      const d=btn.dataset
      if(d.go==='cafe'&&M.known(state(),d.id)){go('cafe',d.id);return true}
      const page=route()
      if(page?.screen!=='cafe'||!(d.cafeAction||d.cafeAsk))return false
      tick()
      if(route()!==page)return true
      const {id}=page,a=state().actors[id]
      if(d.cafeAsk&&Object.hasOwn(prompts,d.cafeAsk)){
        if(pending.has(id)||a.mode==='sleep'){refresh();return true}
        act('chat',{text:prompts[d.cafeAsk]},id)
        go('back')
        if(route()?.screen!=='thread'||route()?.id!==id)go('thread',id)
        else document.getElementById('phLog').scrollTop=document.getElementById('phLog').scrollHeight
        return true
      }
      const op=d.cafeAction
      if(op==='edit'||op==='forget')page.edit=op
      else{
        if((page.edit==='forget'&&op==='clear')||(page.edit==='edit'&&Object.hasOwn(M.names,op))){
          note(act('cafe',{op:'set',value:op==='clear'?'':op},id))
        }
        page.edit=null
      }
      refresh()
      document.querySelector('.cmEdit')?.scrollIntoView({block:'nearest'})
      return true
    }
    return {link,render,click}
  }
  root.BayCafePage={mount}
})(globalThis)
