// Group stories live inside 栖信. Only member names and public introductions
// are available before the player has met the entire group.
(function(root){
  'use strict'
  const E=BayWorld,G=E.groups,B=BayCatalog
  const groups=G.catalog()
  const people=(s,id)=>s.roster[id]||B.characters[id]
  const memories={
    fans:{title:'一开扇，船就靠岸了',alt:'三姐妹围着一把折扇，小问问指着扇面上的橘帆',who:'qwen',
      notes:['三张小签都装进去了。你猜到哪一张最重了吧？','三条鱼排成一排，歪尾巴的那条游在最前面。']},
    moon:{title:'先别合上本子',alt:'窗外是月亮，小谱等小月填完最后一格，桌上还剩半块饼',who:'kimi',
      notes:['今晚我又多留了一行。她的铅笔还在我这里。','圆圆的便签，留着小耳朵。她说这样才认得出是我剪的。']},
    run:{title:'路灯前的三步',alt:'海风吹起了小谷的马尾，小格笑着指向她手里打开的怀表',who:'gpt',
      notes:['平局我认。那段路慢慢走一遍，倒比跑的时候记得清楚。','她回头看了三次。第三次，我才告诉她灯塔在哪边。']},
    ink:{title:'纸上落了第三滴雨',alt:'小克托起透光的纸，墨羽的笔尖正对着那滴茶',who:'claude',
      notes:['两张扉页都留住了。下次我们就一人从一头读起。','把落款错开一点，刚好够让一朵云从两个人的名字中间飘过去。']}
  }
  const otherNotes={
    qianqian:['大姐写到纸边还剩三个字。我把结往旁边挪了一点。','给小妹递剪刀的时候，她已经把纸条折好了。今天手最快的是她。'],
    wenwen:['我写的是想吃鱼。大姐偷偷在我那张后面画了整桌菜！','那条鱼现在可神气啦，嘴里叼着我们三个人的话。'],
    glm:['她每天都问一遍。答案一直是少一勺糖。这个问题我不嫌重复。','量过了，那只小耳朵只占半格。允许它长在圆外面。'],
    grok:['写的平手？行。她合上表盖以后那一段，我走得挺开心的。','灯塔在另一边怎么了？我回头看看她跟上没有，不行啊。'],
    wenxin:['雨点正好落在中缝上。无论从哪头翻，都能听见。','那天的云在纸上停得久。她的名字露出来，刚好够我读完。']
  }
  const file=id=>'scene-group-'+id+'.png'
  const collected=(s,member)=>G.list(s).filter(g=>g.done&&(!member||g.members.includes(member)))
  function print(id){
    const m=memories[id]
    return '<button class="groupPrint" type="button" data-print-group="'+id+'">'+
      '<img width="1536" height="1024" alt="'+m.alt+'" src="'+file(id)+'"><span>'+m.title+'　⤢</span></button>'
  }
  function album(s,member){
    const items=collected(s,member)
    if(!items.length)return ''
    return '<section class="groupAlbum"><h3>小群里的画</h3><div>'+items.map(g=>print(g.id)).join('')+'</div></section>'
  }
  // Only the choice recorded in the current personal archive determines
  // the inscription. Reopening or zooming a painting writes nothing.
  function show(s,id){
    const items=collected(s)
    let at=items.findIndex(g=>g.id===id)
    if(at<0)return
    const box=document.createElement('dialog')
    box.className='groupFrame'
    box.setAttribute('aria-label','小群里的画')
    box.innerHTML='<div><button type="button" data-prev aria-label="上一张">‹</button><strong></strong>'+
      '<button type="button" data-next aria-label="下一张">›</button>'+
      '<button type="button" data-exit autofocus>收起</button></div>'+
      '<section><button type="button" data-zoom aria-pressed="false"><img width="1536" height="1024"></button></section>'+
      '<nav aria-label="换个人听她说"></nav><p aria-live="polite"></p><small>轻点画面放大，再点还原</small>'
    const q=selector=>box.querySelector(selector)
    function voice(who){
      const g=items[at],m=memories[g.id]
      if(!g.members.includes(who))return
      const {pick}=G.view(s,g.id).history.at(-1)
      const lines=m.who===who?m.notes:otherNotes[who]
      q('p').textContent='「'+lines[pick]+'」'
      for(const b of box.querySelectorAll('[data-voice]'))b.setAttribute('aria-pressed',String(b.dataset.voice===who))
    }
    function look(i){
      at=(i+items.length)%items.length
      const g=items[at],m=memories[g.id]
      q('strong').textContent=m.title
      q('nav').replaceChildren(...g.members.map(id=>{
        const b=document.createElement('button')
        b.type='button'
        b.dataset.voice=id
        b.textContent=s.roster[id].name
        return b
      }))
      voice(m.who)
      q('img').alt=m.alt
      q('img').src=file(g.id)
      q('[data-zoom]').setAttribute('aria-pressed','false')
      q('[data-prev]').disabled=q('[data-next]').disabled=items.length<2
      q('section').scrollTo(0,0)
    }
    box.addEventListener('click',e=>{
      e.stopPropagation()
      const d=e.target.closest('button')?.dataset
      if(!d)return
      if('exit' in d)box.close()
      else if('prev' in d)look(at-1)
      else if('next' in d)look(at+1)
      else if(d.voice)voice(d.voice)
      else if('zoom' in d){
        const holder=q('section'),photo=q('img'),toggle=q('[data-zoom]')
        const r=photo.getBoundingClientRect()
        const x=e.detail?(e.clientX-r.left)/r.width:.5,y=e.detail?(e.clientY-r.top)/r.height:.5
        toggle.setAttribute('aria-pressed',String(toggle.getAttribute('aria-pressed')!=='true'))
        holder.scrollTo(photo.clientWidth*x-holder.clientWidth/2,photo.clientHeight*y-holder.clientHeight/2)
      }
    })
    box.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        if(q('[data-zoom]').getAttribute('aria-pressed')==='true')return
        e.preventDefault()
        look(at+(e.key==='ArrowRight'?1:-1))
      }
    })
    box.addEventListener('close',()=>box.remove(),{once:true})
    document.body.append(box)
    look(at)
    box.showModal()
  }
  function mount({esc,to,icon,avatar}){
    const face=(s,id)=>G.met(s,id)?avatar(s.roster[id]):
      '<span class="phFace">'+BayFolk.illustration(id,true)+'</span>'
    const heads=(s,ids)=>'<span class="phCluster" aria-hidden="true">'+ids.map(k=>face(s,k)).join('')+'</span>'
    const names=(s,ids)=>ids.map(id=>esc(people(s,id).name)).join('、')
    const missing=(s,g)=>g.members.filter(id=>!G.met(s,id))
    function entry(s){
      const joined=G.list(s)
      const g=joined.find(g=>!g.done)||joined[0]||groups[0]
      const hint=joined.length?g.title+' · '+g.topic:'当面见过所有群友就能加入'
      return '<button class="phSmallGroups" '+to('groups')+'>'+heads(s,g.members)+
        '<span><b>小群聊</b><span class="phCut">'+esc(hint)+'</span></span>'+icon('next')+'</button>'
    }
    function profile(s,id){
      const g=groups.find(g=>g.members.includes(id))
      return g?'<button '+to('group',g.id)+'>小群聊 · '+esc(g.title)+icon('next')+'</button>':''
    }
    function index(s){
      const joined=G.list(s)
      const cards=groups.map(g=>{
        const current=joined.find(item=>item.id===g.id)
        const toMeet=missing(s,g)
        const mark=current?current.done?'已聊完':(current.round+1)+' / '+current.total:'认识 '+(g.members.length-toMeet.length)+' / '+g.members.length
        const line=current?esc(current.topic):'还没见过'+names(s,toMeet)
        return '<button class="phGroupTile'+(!current?' phLocked':'')+'" '+to('group',g.id)+'>'+
          '<span>'+heads(s,g.members)+'<small>'+mark+'</small></span><b>'+esc(g.title)+'</b>'+
          '<span class="phGroupHint">'+line+icon('next')+'</span></button>'
      }).join('')
      return '<div class="phGroups">'+cards+'</div><p class="phGroupHelp">见过所有群友后，选一句话接着聊。聊完三段，她们会在相册里留一张画。</p>'
    }
    function unlock(s,g){
      const rows=g.members.map(id=>{
        const met=G.met(s,id),moved=!!s.actors[id]
        const tip=met?'已经见过':!moved?'读读小千家的来信':'去'+E.city.sites[E.presence.hint(s,id).site].title+'找她'
        const route=met?to('profile',id):moved?to('groupMeet',id):to('family')
        return '<button class="phRow" '+route+'>'+face(s,id)+'<span><b>'+esc(people(s,id).name)+'</b>'+
          '<span class="phCut">'+esc(tip)+'</span></span>'+icon('next')+'</button>'
      }).join('')
      return '<div class="phGroupDoor">'+heads(s,g.members)+'<b>'+esc(g.title)+'</b>'+
        '<p>当面和每位群友打过招呼，就能加入这个小群。</p></div>'+rows
    }
    function bubble(s,line){
      if(line.id==='player')return '<div class="phBubble phMe"><span class="phForReader">我说 </span>'+esc(line.text)+'</div>'
      const p=s.roster[line.id]
      return '<div class="phGroupSpeech"><button '+to('profile',line.id)+' aria-label="查看'+esc(p.name)+'的名片">'+face(s,line.id)+
        '</button><div><small>'+esc(p.name)+'</small><div class="phBubble">'+esc(line.text)+'</div></div></div>'
    }
    function chat(s,id){
      const g=groups.find(g=>id===g.id),v=G.view(s,id)
      if(!v)return {title:'认识群友',body:unlock(s,g),actions:''}
      const parts=v.history.concat(v.lines.length?[v]:[])
      const log=parts.map(item=>'<section class="phGroupPart" data-round="'+item.round+'">'+
        '<h3><small>'+(item.round+1)+' / '+v.total+'</small> '+esc(item.topic)+'</h3>'+
        item.lines.map(l=>bubble(s,l)).join('')+'</section>').join('')
      const action=(pick,text)=>'<button type="button" data-round="'+v.round+'" data-pick="'+pick+'">'+esc(text)+'</button>'
      const actions=v.done?'<small>画已收进手机相册，点开看看她的落款。</small>':
        v.next?action('next','下一段聊天　›'):v.choices.map((line,i)=>action(i,line)).join('')
      const heading='<div class="phGroupNote">群聊回放　·　'+names(s,g.members)+'和我</div>'
      return {title:v.title,body:heading+log+(v.done?print(id):''),actions}
    }
    return {entry,index,profile,chat}
  }
  root.BayGroupView={mount,album,show}
})(globalThis)
