// 栖信 · 近况。阅读只取投影，点击私聊才把问题发给选中的一位朋友。
(function(root){
  'use strict'
  function mount({state,esc,to,icon,avatar,go,route,tick,act,note,pending,redraw}){
    const E=root.BayWorld,R=E.residents,C=E.conversation
    function link(s,id,full=false){
      if(!R.known(s,id))return ''
      return '<button class="rsLink" '+to('resident',id)+'>'+(full?'近况和打算'+icon('next'):'聊近况')+'</button>'
    }
    function practice(s,a,confirm,talk){
      const v=E.goals.view(s,a.id),p=a.project
      const button=(op,label,primary=false)=>'<button type="button" class="'+(primary?'rsMain':'')+'" data-rs-goal="'+op+'">'+label+'</button>'
      const start=button('preview','让她安排练习',true)
      const heading='<section class="rsGoal"><h3>'+icon('plan')+'她的小目标'+
        (v?'<span>'+esc(v.state)+'</span>':'')+'</h3>'
      const subject='<strong>'+esc(E.week.plans[a.id][1])+'</strong>'
      const format=s.career?38:s.moods?37:s.checkIns?36:s.feelings?35:s.friendLife?34:s.outings?.promises?33:E.hasOuting(s)?32:31
      if(!v)return heading+subject+(confirm?
        '<p>让她按天气、班表和进度安排自己的练习。可以暂停，已经出发的练习会做完。</p>'+
        '<small>日程会改变，练习进度可能影响收入。</small>'+
        (E.hasGoals(s)?'<small>本档已是 v'+format+'，不会再次替换升级备份。</small>':
          '<small>开启后使用 v'+format+'，旧版无法打开，暂停也不能降版。回到旧档只能恢复备份，之后的进度不会合并。</small>'+
          '<small>本机会保留开启练习前的完整备份（含私聊），再次升级会替换它。可在设置中恢复或删除。长期保留请先导出个人存档。</small>')+
        '<div class="rsPair">'+button('back','先不改')+button('start','确认开启',true)+'</div>':
        '<small>遇到下雨、关门或临时有约，她会自己换个时间或地点。</small>'+start)+'</section>'
      const progress='<small>周作品 · 已完成 '+v.step+' 步'+(p?.done?' · 已收进作品集':'')+'</small>'
      const thought=v.reason?'<p class="rsIdea">'+esc(v.reason)+'</p>':''
      const result=v.result?'<div class="rsProof"><b>上一次</b>'+esc(v.result)+'</div>':''
      return heading+subject+progress+'<p>'+esc(v.goal)+'</p>'+thought+result+
        '<div class="rsPair">'+talk('goalPlan','问她的打算')+(v.result?talk('goalResult','聊聊上一次'):'')+'</div>'+
        (v.enabled?button('pause','暂停自主安排'):button('start','恢复自主安排',true))+'</section>'
    }
    function life(s,id,talk,confirm){
      const v=E.friendLife.view(s,id)
      const button=(op,label,main=false)=>'<button type="button" data-rs-life="'+op+'" class="'+(main?'rsMain':'')+'">'+label+'</button>'
      const heading='<section class="rsLife"><h3>'+icon('people')+'生活手账'
      if(!v)return heading+'</h3><p>她和谁常碰面？下一件作品想做什么？</p>'+
        (confirm?'<small>为全镇主要居民开启。今后的见面会影响交友和选题，周作品和交往经历一起记入手账。可以随时暂停。</small>'+
          '<p>'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':s.influence?'当前仍用 v42。':s.chatter?'当前仍用 v41。':s.buddies?'当前仍用 v40。':s.giving?'当前仍用 v39。':s.career?'当前仍用 v38。':'存档将升级至 v34，旧版无法打开，暂停也不能降版。')+'会替换本机手账前备份（含私聊）。请先导出要保留的进度。</p>'+
          '<div class="rsPair">'+button('back','先不改')+button('start','备份并开启',true)+'</div>':
          button('preview','了解大家的生活手账'))+'</section>'
      const active=s.friendLife.active
      const works=v.works.map(w=>'<li class="'+(w.at==null?'':'rsDone')+'">'+esc(w.title)+
        '<small>'+(w.at==null?'待完成':esc(E.stamp(w.at)))+'</small></li>').join('')
      const peers=v.friends.map(f=>'<button class="rsFriend" '+to('resident',f.id)+'>'+
        '<span><b>'+esc(f.name)+'</b> · '+esc(f.level)+' · '+esc(f.bond)+'<small>'+esc(f.detail)+'</small></span>'+icon('next')+'</button>').join('')
      return heading+'<time>'+(active?'第 '+v.volume+' 册':'已暂停')+'</time></h3><strong>'+esc(v.title)+'</strong>'+
        '<ul>'+works+'<li class="'+(v.progress==='已做到'?'rsDone':'')+'">'+esc(v.goal)+'<small>'+esc(v.progress)+'</small></li></ul>'+
        (v.last?'<small>'+esc(v.last)+'</small>':'')+'<h3>她的交友圈</h3><p>'+esc(v.voice)+'</p>'+
        (peers||'<small>等她和你认识的街坊碰面后，再来翻翻。</small>')+
        (v.pick?'<p class="rsIdea">'+esc(v.pick)+'</p>':'')+(v.read?'<small>'+esc(v.read)+'</small>':'')+
        '<div class="rsPair">'+talk('company','问她喜欢和谁来往')+talk('collection','聊长远打算')+'</div>'+
        button(active?'pause':'start',active?'暂停全镇生活手账':'继续全镇生活手账')+'</section>'
    }
    function memoir(s,id,page,button){
      if(!s.memoir)return page.storyConfirm?
        '<div class="rsMemoir"><h3>共同回忆</h3><p>朋友们会记下彼此的照顾与和解，重逢时主动聊起往事。</p>'+
        '<small>升级至 v46，0.21.57 及更早版本无法打开。暂停不能降版。将替换本机回忆前备份（含私聊），请先导出个人档。</small>'+
        '<div class="rsPair">'+button('back','先不改')+button('memoir','备份并开启',true)+'</div></div>':
        button('storyPreview','开启共同回忆')
      const choices=s.ids.filter(x=>x!==id&&R.known(s,x)&&s.buddies.pairs[E.pair(id,x)])
      const recent=x=>s.memoir.pairs[E.pair(id,x)]?.talks[0]?.at||0
      choices.sort((a,b)=>recent(b)-recent(a))
      const peer=choices.includes(page.storyPeer)?page.storyPeer:choices[0]
      const control=s.memoir.active?button('pauseMemoir','暂停共同回忆'):button('memoir','继续共同回忆')
      const head='<div class="rsMemoir"><h3>共同回忆</h3>'
      if(!peer)return head+'<p>等两个人碰了面，再来翻她们的故事。</p>'+control+'</div>'
      const v=E.memoir.view(s,id,peer),who=esc(s.roster[peer].name)
      const story=t=>'<div class="rsEcho" data-echo="'+t.reason+'"><b>'+t.label+'</b> · '+esc(t.when)+
        t.lines.map((line,i)=>'<p><b>'+esc(t.who[i])+'</b>　'+esc(line)+'</p>').join('')+
        '<small>聊起了 '+esc(t.then)+' 的事</small></div>'
      const pages=v.rows.map(e=>'<li><b>'+e.label+'</b><small>'+esc(e.when)+'</small>'+esc(e.text)+'</li>').join('')
      return head+'<label>和<select id="rsStoryPeer" aria-label="选择一起回忆的朋友">'+choices.map(x=>
        '<option value="'+x+'"'+(peer===x?' selected':'')+'>'+esc(s.roster[x].name)+'</option>').join('')+'</select>的故事</label>'+
        (v.talks.length?story(v.talks[0]):'<p>还没听见她们一起聊起往事。</p>')+
        button('pastStory',page.pastStory?'收起往事':'翻开往事 · '+v.rows.length+' 件')+
        (page.pastStory?'<ol>'+pages+'</ol>'+v.talks.slice(1).map(story).join(''):'')+
        button('askStory','问问和'+who+'的回忆',true)+
        '<div class="rsPair">'+button('askAid','头一次帮忙')+button('askRepair','闹过别扭吗')+'</div>'+control+'</div>'
    }
    function buddies(s,id,page){
      const button=(op,label,main=false)=>'<button type="button" data-rs-buddies="'+op+'" class="'+(main?'rsMain':'')+'">'+label+'</button>'
      const v=E.buddies.view(s,id),head='<section class="rsBuddies"><h3>'+icon('people')+'老朋友</h3>'
      if(!v)return head+(page.buddyConfirm?
        '<p>全镇主要居民从今天记起。她们会约饭、纪念相遇、办生日小聚，一起做完一本作品。很久不见也会变生疏。</p>'+
        '<small>普通导出保留友谊和聚会。'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':s.influence?'当前仍用 v42。':s.chatter?'当前仍用 v41。':'升级至 v40，0.21.48 及更早版本无法打开，暂停也不能降版。')+'将替换本机友谊前备份（含私聊），请先导出个人存档。</small>'+
        '<div class="rsPair">'+button('back','先不改')+button('buddies','备份并开启',true)+'</div>':
        '<p>她常和谁同桌？两人约好一起做什么？</p>'+button('preview','了解长期友谊'))+'</section>'
      if(!s.buddies.active)return head+'<p>记录与新邀约已暂停。已经出发的聚会会走完。</p>'+button('buddies','继续全镇长期友谊')+'</section>'
      const i=Math.max(0,v.rows.findIndex(r=>r.other===page.buddyId)),r=v.rows[i]
      const status=v.party?'<p class="rsIdea">'+esc(v.party)+'</p>':''
      const latest=v.memory?'<p class="rsGather">'+esc(v.memory)+'</p>':''
      const card=r?'<div class="rsFriend"><h3>'+esc(r.peer)+'<time>'+esc(r.label)+'</time></h3>'+
        '<strong>'+esc(r.roles.join(' · ')||'慢慢熟悉')+'</strong>'+
        '<small>见面 '+r.days+' 天 · 同桌 '+r.meals+' 天 · 一起活动 '+r.activities+' 天</small>'+
        '<p>'+esc(r.dates)+'</p>'+(r.wish?'<p class="rsIdea">'+esc(r.wish)+'</p>':'')+
        (r.label==='最近疏远了'||r.label==='重新走近了'?'<p>'+esc(r.relation)+'</p>':'')+'</div>':
        '<small>等朋友在不同日子多碰几次面。这里会显示你也认识的朋友。</small>'
      return head+memoir(s,id,page,button)+status+latest+card+
        (v.rows.length>1?'<div class="rsPair">'+button('prev','上一位')+button('next','下一位 '+(i+1)+' / '+v.rows.length)+'</div>':'')+
        '<div class="rsPair">'+button('close','和谁最要好？',true)+button('party','最近有聚会吗？')+'</div>'+
        (r?button('wish','问问和'+esc(r.peer)+'的共同心愿'):'')+button('freeze','暂停全镇长期友谊')+'</section>'
    }
    function giving(s,id,page){
      const button=(op,label,main=false)=>'<button type="button" data-rs-giving="'+op+'" class="'+(main?'rsMain':'')+'">'+label+'</button>'
      const v=E.kindness.view(s,id)
      const head='<section class="rsGiving"><h3>'+icon('people')+'人情往来</h3>'
      if(!v)return head+(page.givingConfirm?
        '<p>全镇主要居民会用自己的零钱请客、送礼或接济朋友。有余力时再回报。其他开关保持原样。</p>'+
        '<small>普通导出保留这些往来。'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':s.influence?'当前仍用 v42。':s.chatter?'当前仍用 v41。':s.buddies?'当前仍用 v40。':'升级至 v39，0.21.47 及更早版本无法打开，暂停也不能降版。')+'将替换本机往来前备份（含私聊），请先导出要保留的进度。</small>'+
        '<div class="rsPair">'+button('back','先不改')+button('giving','备份并开启',true)+'</div>':
        '<p>上回谁请了她？她想怎么谢这位朋友？</p>'+button('preview','了解人情往来'))+'</section>'
      if(!s.giving.active)return head+'<p>往来已暂停。包好的礼物会留到恢复后再送。</p>'+button('giving','继续全镇人情往来')+'</section>'
      const cards=v.lines.map(l=>'<div class="rsToken"><small>'+esc(l.at+' · '+l.place)+'</small><p>'+esc(l.words)+'</p>'+
        '<small>'+esc((l.bought?l.bought+' 在织岸买下 · ':'')+l.cost+' 枚'+(l.reply?' · 回应 '+l.reply+' 的心意':''))+'</small></div>').join('')
      return head+(v.plan?'<p class="rsIdea">'+esc(v.plan)+'</p>':'')+
        (cards||'<small>还没有记下往来。朋友同桌吃饭、在街上碰面时，可能会有新的故事。</small>')+
        '<div class="rsPair">'+button('recent','聊聊最近往来',true)+button('thanks','谁帮过你？')+'</div>'+
        button('suspend','暂停全镇人情往来')+'</section>'
    }
    function career(s,id,page){
      const button=(op,label,main=false)=>'<button type="button" data-rs-career="'+op+'" class="'+(main?'rsMain':'')+'">'+label+'</button>'
      const v=E.career.view(s,id)
      const head='<section class="rsCareer"><h3>'+icon('plan')+'职业手账'+(v?'<time>'+esc(s.career.active?v.level:'已暂停')+'</time>':'')+'</h3>'
      if(!v)return head+(page.careerConfirm?
        '<p>全镇主要居民从现在起按自己的目标存钱、选餐和练习。职业进阶看实际领薪和作品，津贴从街区工资中支付。其他开关保持原样。</p>'+
        '<small>普通导出保留这些安排。'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':s.influence?'当前仍用 v42。':s.chatter?'当前仍用 v41。':s.buddies?'当前仍用 v40。':s.giving?'当前仍用 v39。':'存档升级至 v38，0.21.46 及更早版本无法打开，暂停也不能降版。')+'将替换本机职业前备份（含私聊），请先导出想保留的进度。</small>'+
        '<div class="rsPair">'+button('back','先不改')+button('career','备份并开启',true)+'</div>':
        '<p>她在攒钱买什么？以后想做什么工作？</p>'+button('preview','了解职业手账'))+'</section>'
      if(!s.career.active)return head+'<p>暂停期间日常收支照旧，职业进度和津贴暂停，不补记。</p>'+button('career','继续全镇职业手账')+'</section>'
      const work=page.careerWork
      return head+'<div class="rsPair">'+button('wallet','攒钱计划',!work)+button('work','职业心愿',work)+'</div>'+
        (work?'<p><strong>我想'+esc(v.dream)+'。</strong></p><small>偏爱的选题 · '+esc(v.practice)+'</small>'+
          '<p class="rsIdea">'+esc(v.progress)+'</p><p>下一步 · '+esc(v.steps)+'</p><small>'+esc(v.last+v.award)+'</small>'+
          '<p>'+esc(v.wage)+'</p><div class="rsPair">'+button('ambition','聊聊职业理想',true)+button('earnings','问问收入')+'</div>':
          '<h3>'+esc(v.title)+'<time>现有 '+v.cash+' / 目标 '+v.target+' 枚</time></h3>'+
          '<progress aria-label="攒钱进度" max="'+v.target+'" value="'+Math.min(v.cash,v.target)+'"></progress>'+
          '<p>'+esc(v.goal+v.action)+'</p><small>'+esc(v.style)+'</small>'+
          v.history.map(x=>'<p class="rsIdea">'+esc(x)+'</p>').join('')+button('saving','问问攒钱计划',true))+
        button('hold','暂停全镇职业手账')+'</section>'
    }
    function mood(s,id,page){
      const button=(op,label,main=false)=>'<button type="button" data-rs-mood="'+op+'" class="'+(main?'rsMain':'')+'">'+label+'</button>'
      const v=E.moods.view(s,id)
      const head='<section class="rsMood"><h3>'+icon('talk')+'此刻心情'+(s.moods?'<time>'+esc(v?.label||'已暂停')+'</time>':'')+'</h3>'
      if(!s.moods)return head+(page.moodConfirm?
        '<p>为全镇主要居民开启心情，同时开启或恢复生活手账、相处日记和主动联系。加班、手头余钱、朋友来往和作品进度会影响她们的回答与安排。</p>'+
        '<small>普通导出保留这些经历。'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':s.influence?'当前仍用 v42。':s.chatter?'当前仍用 v41。':s.buddies?'当前仍用 v40。':s.giving?'当前仍用 v39。':s.career?'当前仍用 v38。':'存档升级至 v37，0.21.45 及更早版本无法打开，暂停也不能降版。')+'将替换本机心情前备份（含私聊），请先导出要保留的进度。</small>'+
        '<div class="rsPair">'+button('back','先不改')+button('mood','备份并开启',true)+'</div>':
        '<p>那班下得晚，今天还想出去走走吗？</p>'+button('preview','了解居民心情'))+'</section>'
      if(!v)return head+'<p>暂停期间不记录新心情，原来的感受会随时间淡去。</p>'+button('mood','继续全镇居民心情')+'</section>'
      const causes=v.causes.map(c=>'<div class="rsCause"><time>'+esc(c.time)+'</time>'+esc(c.text)+'</div>').join('')
      return head+'<strong>'+esc(v.voice)+'</strong>'+(causes||'<p>这会儿没什么特别挂心的。</p>')+
        (v.change?'<p class="rsIdea">'+esc(v.change)+'</p>':'')+
        '<div class="rsPair">'+button('ask','今天心情如何',true)+button('plan','怎么调节心情')+'</div>'+
        button('steady','暂停全镇居民心情')+'</section>'
    }
    function reach(s,id,page){
      const button=(op,label,main=false,peer='')=>'<button type="button" data-rs-reach="'+op+'" data-peer="'+esc(peer)+'" class="'+(main?'rsMain':'')+'">'+label+'</button>'
      const active=E.checkIns.enabled(s)
      const head='<section class="rsReach"><h3>'+icon('talk')+'主动联系'+(s.checkIns?'<time>'+(active?'已开启':'已暂停')+'</time>':'')+'</h3>'
      if(!s.checkIns)return head+(page.reachConfirm?
        '<p>为全镇主要居民同时开启或恢复生活手账、相处日记和主动联系。朋友会记着当面看到的烦恼，过几天发消息，有空一起散心。读到合册动态的人也会私下祝贺。</p>'+
        '<small>普通导出保留这些经历。'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':s.influence?'当前仍用 v42。':s.chatter?'当前仍用 v41。':s.buddies?'当前仍用 v40。':s.giving?'当前仍用 v39。':s.career?'当前仍用 v38。':'将升级到 v36，0.21.44 及更早版本无法打开，暂停也不能降版。')+'将替换本机联系前备份（含私聊），请先导出要保留的进度。</small>'+
        '<div class="rsPair">'+button('back','先不改')+button('reach','备份并开启',true)+'</div>':
        '<p>朋友那天那么累，后来好些了吗？</p>'+button('preview','了解主动联系'))+'</section>'
      const items=E.feelings.view(s,id).map(v=>{
        const plan=E.checkIns.status(s,id,v.peer)
        const recent=v.history.findLast(h=>['invite','later','stroll','cheer','missed'].includes(h.kind))
        if(!recent)return
        return button('open','<span><b>'+esc(v.name)+'</b> · '+esc(recent.label)+
          '<small>'+esc(plan||recent.time+' · '+recent.place)+'</small></span>'+icon('next'),false,v.peer)
      }).filter(Boolean)
      const controls=E.feelings.enabled(s)?button(active?'quiet':'reach',active?'暂停全镇主动联系':'继续全镇主动联系'):
        '<small>请先恢复生活手账和相处日记。</small>'
      return head+(items.join('')||'<p>等她们发出问候或祝贺，再来看看吧。只有你也认识的朋友会出现在这里。</p>')+
        (active?'<small>暂停会取消还没出发的邀约。已经出发的两人会走完这趟。</small>':'')+controls+'</section>'
    }
    function heart(s,id,page){
      if(!s.friendLife)return ''
      const button=(op,label,main=false,peer='')=>'<button type="button" data-rs-heart="'+op+'" data-peer="'+esc(peer)+'" class="'+(main?'rsMain':'')+'">'+label+'</button>'
      const active=E.feelings.enabled(s)
      const head='<section class="rsHeart"><h3>'+icon('people')+'相处日记'+(s.feelings&&!active?'<time>已暂停</time>':'')+'</h3>'
      if(!s.feelings)return !s.friendLife.active?'':head+(page.heartConfirm?
        '<p>全镇一起开启。居民会记住谁在累的时候关心过自己，也会因为没被听完而失望。下回见面，她们会自己决定先找谁聊。</p>'+
        '<small>从现在起记录。普通导出会保留日记。'+(s.memoir?'当前仍用 v46。':s.reputation?'当前仍用 v45。':s.network?'当前仍用 v44。':s.clubs?'当前仍用 v43。':s.influence?'当前仍用 v42。':s.chatter?'当前仍用 v41。':s.buddies?'当前仍用 v40。':s.giving?'当前仍用 v39。':s.career?'当前仍用 v38。':'存档升级至 v35，0.21.43 及更早版本无法打开，暂停也不能降版。')+'会替换本机日记前备份（含私聊），请先导出想保留的进度。</small>'+
        '<div class="rsPair">'+button('back','先不改')+button('feel','备份并开启',true)+'</div>':
        '<p>一句话没说完，后来她们聊开了吗？</p>'+button('preview','了解相处日记'))+'</section>'
      const rows=E.feelings.view(s,id)
      const selected=rows.find(v=>v.peer===page.heartPeer)||rows[0]
      let journal='<p>还没有记下相处的片段。等你认识的两位街坊互看草稿、结伴回来或主动关心对方，再来看看。</p>'
      if(selected){
        const {peer,name,state,history}=selected
        const detail=h=>'<div class="rsEntry"><b>'+esc(h.label)+'</b><time>'+esc(h.time)+' · '+esc(h.place)+'</time>'+
          (h.read?'<small>'+esc(h.read)+' 读到合册动态</small>':'')+
          h.lines.map(l=>'<p><strong>'+esc(s.roster[l.id].name)+'</strong> '+esc(l.text)+'</p>').join('')+'</div>'
        const past=history.slice(0,-1).reverse()
        journal='<div class="rsPeers">'+rows.map(v=>button('pair',esc(v.name),peer===v.peer,v.peer)).join('')+'</div>'+
          '<h3>和'+esc(name)+'<time>'+esc(state)+'</time></h3>'+
          (E.checkIns.status(s,id,peer)?'<p class="rsIdea">'+esc(E.checkIns.status(s,id,peer))+'</p>':'')+detail(history.at(-1))+
          (past.length?button('past',page.heartPast?'收起前页':'往前翻 · '+past.length+' 段')+(page.heartPast?past.map(detail).join(''):''):'')+
          '<div class="rsPair">'+button('ask','问问她的感受',true,peer)+button('other','看'+esc(name)+'那一页',false,peer)+'</div>'
      }
      return head+journal+(s.friendLife.active?button(active?'calm':'feel',active?'暂停全镇相处日记':'继续全镇相处日记'):
        '<small>要继续记录，请先恢复生活手账。</small>')+'</section>'
    }
    function body(s,id,key,confirm,goalConfirm,lifeConfirm,page){
      const v=R.view(s,id),a=s.actors[id],name=esc(s.roster[id].name)
      const prompt=key||v.post,row=prompt&&E.moments.view(s,prompt)
      const recent=row?.author===id&&row.key.startsWith(id+'.r')?row:null
      const ask=(kind,label,origin='',cls='')=>'<button type="button" class="'+cls+'" data-rs-ask="'+kind+
        '" data-rs-key="'+origin+'">'+label+'</button>'
      const talk=(kind,label)=>'<button type="button" data-rs-talk="'+kind+'">'+label+'</button>'
      const block=(symbol,label,html)=>'<section><h3>'+icon(symbol)+label+'</h3>'+html+'</section>'
      const text=t=>'<p>'+esc(t)+'</p>'
      const action=E.plans.view(s,id)
      const date=action?'<button class="rsDate" '+to('planCard',id)+'>'+icon('plan')+
        (action.phase==='offered'?'她约你 · '+E.stamp(action.at):action.phase==='booked'?'约好了 · '+E.stamp(action.at):'出门手记')+
        icon('next')+'</button>':''
      const origin=key?'这条动态':'最近的动态'
      const post=recent?block('moments',origin+'<time>'+E.stamp(recent.time)+'</time>',
        text(recent.text)+(recent.difference?'<p class="rsIdea">'+esc(recent.difference)+'</p>':'')+
        ask('post','私聊这件事',recent.key,'rsMain')+
        (recent.comments.some(m=>m.id==='player'&&(!m.to||m.to===id))?ask('comment','问她记不记得我的留言',recent.key):'')):
        key?block('moments',origin,text('这条近况已经翻不到了。')):''
      const days=1+E.day(s.now)-E.day(s.player.contacts[id].since)
      const heading='<div class="rsHead">'+avatar(s.roster[id])+'<span><b>'+name+'</b><i>相识第 '+days+
        ' 天</i><small><i>收工 '+v.work+' 次</i> · <i>练习 '+v.practice+' 次</i></small></span>'+
        root.BayPlanCard.drawing(id,null)+'</div>'
      const last=v.activity&&v.at!==recent?.time?text(v.activity):''
      const agenda=block('album',esc(v.goal),last+(!a.goal?.enabled&&v.aim&&(!recent?.text.includes(v.aim)||v.because==='sample')?
        '<p class="rsIdea">'+(v.because==='sample'?'接着上次那一笔。':v.because==='review'?'和朋友看过草稿了。':'')+esc(v.aim)+'</p>':'')+
        (!a.goal?.enabled&&!v.aim?text('等下一次收工或练习结束，再来看看她的打算。'):'')+
        '<div class="rsPair">'+ask('recent','最近忙什么')+ask('aim','下一步呢')+'</div>'+
        '<div class="rsPair">'+talk('practice','今天练了什么')+talk('work','几点收工')+'</div>'+date+
        (E.outings.followUp(s,id)?talk('reunion','上回约的朋友呢？'):'')+
        (action?.phase==='offered'?talk('plan','聊聊下次去哪儿'):''))
      const relation=v.friend||v.read||v.shared?block('people','一起走过的日子',
        (v.shared?text(v.shared)+(v.sharedCount>1?'<div class="rsPair">'+ask('first','最早的一回')+
          ask('together','最近的一回')+'</div>':ask('together','聊我们一起做过的事')):'')+
        (v.friend?text(v.friend):'')+'<div class="rsPair">'+(v.friend?ask('friend','最近见过谁'):'')+
        (v.read?ask('read','读过谁的近况'):'')+'</div>'):''
      const mail=v.reply||v.mine?block('talk','朋友圈里的回应',
        (v.reply?ask('reply','问问上次的留言'):'')+(v.mine?ask('mine','她给我回过什么'):'') ):''
      const taste=a.meetingTaste,waiting=a.inbox.at(-1)?.localTalk
      const pendingTaste=waiting?.kind==='prefer'||waiting?.kind==='edit'
      const setting=side=>{
        const current=taste?.side===side
        if(current&&taste.count===2)return talk('preference','问她记得吗')
        const label=taste?(current?'直接确认':'改为'):'喜欢'
        return talk((taste?'set-':'')+side,label+C.label(side))
      }
      const chosen=pendingTaste?C.label(waiting.side)+' · 等她醒来再看':
        taste?C.label(taste.side)+(taste.count===2?' · 已记住':' · 只提过一次'):'还没告诉她'
      const prefs='<section class="rsPrivate"><h3>'+icon('talk')+'见面偏好</h3><strong>'+chosen+'</strong>'+
        (confirm?text('清除你告诉'+name+'的地点偏好和相关私聊？约好的见面会保留。')+
          '<div class="rsPair">'+talk('cancel','保留')+talk('forget','确认清除')+'</div>':
          '<small>只告诉她。两次明确表达或直接确认后，优先推荐合适的地点。</small>'+
          '<div class="rsPair">'+setting('inside')+setting('outside')+'</div>'+
          (taste||pendingTaste?talk('confirm','清除这份偏好'):''))+'</section>'
      const hint=pending.has(id)?'等她回完上一句再聊。':a.mode==='sleep'?'她睡了。醒来后只回复最后一条留言。':'点问题发私信，只有她会收到。'
      const goal=practice(s,a,goalConfirm,talk)
      const priority=a.goal&&!key
      return '<div class="rsCard" data-who="'+id+'">'+heading+'<small class="rsHint">'+hint+'</small>'+(priority?goal:'')+post+
        buddies(s,id,page)+giving(s,id,page)+career(s,id,page)+mood(s,id,page)+reach(s,id,page)+life(s,id,talk,lifeConfirm)+heart(s,id,page)+agenda+(priority?'':goal)+prefs+relation+mail+'<div class="rsPair rsNav"><button '+to('thread',id)+'>'+icon('talk')+' 私聊</button>'+
        '<button type="button" data-person-feed="'+id+'">'+icon('moments')+' 朋友圈</button></div></div>'
    }
    function render(s,page,first){
      if(!R.known(s,page.id))return go('home')
      const el=document.getElementById('phList')
      document.getElementById('phTitle').textContent='近况和打算'
      const html=body(s,page.id,page.origin,page.forget,page.goalConfirm,page.lifeConfirm,page)
      if(!first&&html===page.html)return
      const top=first?page.top||0:el.scrollTop
      el.innerHTML=page.html=html
      const pick=el.querySelector('#rsStoryPeer')
      if(pick){
        page.storyPeer=pick.value
        pick.onchange=()=>{
          page.storyPeer=pick.value
          page.pastStory=false
          render(state(),page,false)
          el.querySelector('.rsMemoir')?.scrollIntoView({block:'start'})
        }
      }
      el.scrollTop=top
    }
    function click(btn){
      const d=btn.dataset
      if(d.go==='resident'){
        go('resident',d.id,{origin:d.rsOrigin})
        return true
      }
      const page=route()
      if((!d.rsAsk&&!d.rsTalk&&!d.rsGoal&&!d.rsLife&&!d.rsHeart&&!d.rsReach&&!d.rsMood&&!d.rsCareer&&!d.rsGiving&&!d.rsBuddies)||page?.screen!=='resident')return false
      tick()
      if(route()!==page||!btn.isConnected){note('近况有变化，再看一眼吧。');return true}
      const id=page.id
      if(pending.has(id)){note('等她回完上一句再聊。');return true}
      if(d.rsBuddies){
        const op=d.rsBuddies
        if(op==='buddies'&&!page.buddyConfirm&&!state().buddies)return true
        if(op==='memoir'&&!page.storyConfirm&&!state().memoir)return true
        const peer=state().roster[page.storyPeer]?.name
        const story=peer&&{askStory:'你和'+peer+'最近聊起什么往事？',askAid:'还记得'+peer+'第一次帮你吗？',askRepair:'你和'+peer+'闹过别扭吗？'}[op]
        if(story){
          act('residentTalk',{text:story},id)
          go('thread',id)
          redraw()
          return true
        }
        if(op==='pastStory')page.pastStory=!page.pastStory
        page.storyConfirm=op==='storyPreview'
        const friends=E.buddies.view(state(),id)?.rows||[]
        const current=friends.find(r=>r.other===page.buddyId)||friends[0]
        const question={close:'你和谁最要好？',party:'你们最近有聚会吗？',wish:current&&'你和'+current.peer+'有什么共同心愿？'}[op]
        if(question){
          act('chat',{text:question},id)
          go('thread',id)
          redraw()
          return true
        }
        if(['buddies','freeze','memoir','pauseMemoir'].includes(op))note(act('friendLife',{op},id))
        if(op==='next'||op==='prev'){
          const rows=friends,i=Math.max(0,rows.findIndex(x=>x.other===page.buddyId))
          if(rows.length)page.buddyId=rows[(i+(op==='next'?1:-1)+rows.length)%rows.length].other
        }
        page.buddyConfirm=op==='preview'
        page.givingConfirm=page.careerConfirm=page.moodConfirm=page.reachConfirm=page.heartConfirm=page.lifeConfirm=page.goalConfirm=page.forget=false
        render(state(),page,false)
        document.querySelector('.rsBuddies')?.scrollIntoView({block:'start'})
        return true
      }
      page.buddyConfirm=false
      if(d.rsGiving){
        const op=d.rsGiving
        if(op==='giving'&&!page.givingConfirm&&!state().giving)return true
        if(op==='recent'||op==='thanks'){
          act('chat',{text:op==='recent'?'你最近和朋友有什么往来？':'你还记得谁帮过你吗？'},id)
          go('thread',id)
          redraw()
          return true
        }
        if(op==='giving'||op==='suspend')note(act('friendLife',{op},id))
        page.givingConfirm=op==='preview'
        page.careerConfirm=page.moodConfirm=page.reachConfirm=page.heartConfirm=page.lifeConfirm=page.goalConfirm=page.forget=false
        render(state(),page,false)
        document.querySelector('.rsGiving')?.scrollIntoView({block:'start'})
        return true
      }
      page.givingConfirm=false
      if(d.rsCareer){
        const op=d.rsCareer
        if(op==='career'&&!page.careerConfirm&&!state().career)return true
        const question={saving:'你在攒什么？',ambition:'你的职业理想是什么？',earnings:'你最近收入有什么变化？'}[op]
        if(question){
          act('chat',{text:question},id)
          go('thread',id)
          redraw()
          return true
        }
        if(op==='career'||op==='hold')note(act('friendLife',{op},id))
        page.careerConfirm=op==='preview'
        page.careerWork=op==='work'
        page.moodConfirm=page.reachConfirm=page.heartConfirm=page.lifeConfirm=page.goalConfirm=page.forget=false
        render(state(),page,false)
        document.querySelector('.rsCareer')?.scrollIntoView({block:'start'})
        return true
      }
      page.careerConfirm=false
      if(d.rsMood){
        const op=d.rsMood
        if(op==='mood'&&!page.moodConfirm&&!state().moods)return true
        if(op==='ask'||op==='plan'){
          act('chat',{text:op==='ask'?'你今天心情怎么样？':'你最近怎么调节心情？'},id)
          go('thread',id)
          redraw()
          return true
        }
        if(op==='mood'||op==='steady')note(act('friendLife',{op},id))
        page.moodConfirm=op==='preview'
        page.reachConfirm=page.heartConfirm=page.lifeConfirm=page.goalConfirm=page.forget=false
        render(state(),page,false)
        document.querySelector('.rsMood')?.scrollIntoView({block:'start'})
        return true
      }
      page.moodConfirm=false
      if(d.rsReach){
        const op=d.rsReach
        if(op==='reach'&&!page.reachConfirm&&!state().checkIns)return true
        if(op==='reach'||op==='quiet')note(act('friendLife',{op},id))
        page.reachConfirm=op==='preview'
        page.heartConfirm=page.lifeConfirm=page.goalConfirm=page.forget=false
        if(op==='open'){
          page.heartPeer=d.peer
          page.heartPast=true
        }
        render(state(),page,false)
        document.querySelector(op==='open'?'.rsHeart':'.rsReach')?.scrollIntoView({block:'start'})
        return true
      }
      page.reachConfirm=false
      if(d.rsHeart){
        const op=d.rsHeart
        if(op==='feel'&&!page.heartConfirm&&!state().feelings)return true
        if(op==='feel'||op==='calm')note(act('friendLife',{op},id))
        if(['pair','ask','other'].includes(op)){
          const row=E.feelings.view(state(),id).find(v=>v.peer===d.peer)
          if(!row)return true
          if(op==='ask'){
            act('chat',{text:'你和'+row.name+'最近相处得怎么样？'},id)
            go('thread',id)
            redraw()
            return true
          }
          if(op==='other'){
            go('resident',row.peer)
            route().heartPeer=id
            render(state(),route(),false)
          }else page.heartPeer=row.peer
        }
        page.heartConfirm=op==='preview'
        page.heartPast=op==='past'&&!page.heartPast
        page.goalConfirm=page.lifeConfirm=page.forget=false
        if(route()===page)render(state(),page,false)
        document.querySelector('.rsHeart')?.scrollIntoView({block:'start'})
        return true
      }
      page.heartConfirm=false
      if(d.rsLife){
        const op=d.rsLife
        if(op==='start'&&!page.lifeConfirm&&!state().friendLife)return true
        if(op==='start'||op==='pause')note(act('friendLife',{op},id))
        page.lifeConfirm=op==='preview'
        page.goalConfirm=page.forget=false
        render(state(),page,false)
        document.querySelector('.rsLife')?.scrollIntoView({block:'start'})
        return true
      }
      if(d.rsGoal){
        page.lifeConfirm=false
        const op=d.rsGoal
        if(op==='start'&&!page.goalConfirm&&!state().actors[id].goal)return true
        if(op==='start'||op==='pause')note(act('goal',{op},id))
        page.goalConfirm=op==='preview'
        page.forget=false
        render(state(),page,false)
        document.querySelector('.rsGoal')?.scrollIntoView({block:'nearest'})
        return true
      }
      const kind=d.rsTalk
      if(kind==='confirm'||kind==='cancel'){
        page.goalConfirm=false
        page.forget=kind==='confirm'
        render(state(),page,false)
        document.querySelector('.rsPrivate')?.scrollIntoView({block:'nearest'})
        return true
      }
      if(kind){
        if(kind==='forget'&&!page.forget)return true
        const text=kind==='set-inside'||kind==='set-outside'?'把我的见面偏好改成'+C.label(kind.slice(4)):C.lines[kind]
        if(!C.topic(state(),id,text))return true
        act('chat',{text},id)
        page.forget=false
      }else{
        const text=R.questions[d.rsAsk],key=d.rsKey
        act('residentTalk',{text,...(key?{key}:{})},id)
      }
      go('thread',id)
      redraw()
      return true
    }
    return {link,render,click}
  }
  root.BayResidentPage={mount}
})(globalThis)
