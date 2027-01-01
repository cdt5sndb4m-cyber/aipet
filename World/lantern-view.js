// Both views share one minute of street time. Opening the pocket shows
// a still record of what the player saw, without rescheduling the actors.
(function(root){
  'use strict'
  const E=BayWorld,L=E.lantern,T=E.teaTrail,C=E.city
  const icon=()=>'<svg viewBox="-16 -4 32 40" aria-hidden="true">'+BayLanternActing.star()+'</svg>'
  const verb=(step,at,text,extra='')=>'<button type="button" data-lantern="'+step+'" data-close="'+at+'" '+extra+'>'+text+'</button>'
  const cue=(step,close,title,where,go)=>({
    id:'coast-'+step+close+where,
    html:()=>verb(step,close,icon()+'<span>'+title+'<small>'+where+'</small></span><b>'+go+'</b>','class="teaPrompt nightPrompt"')
  })
  function prompt(s,ms){
    const p=s.player,r=p.trip
    if(L.waiting(s))return cue('cancel',p.busy.until,'等周姨收摊','19:00 一起出门去渡轮码头','取消同行')
    const x=L.invitation(s,ms)
    if(x)return cue('join',x.close,T.known(s)?'和周姨走一段':'她也往码头走',(s.now<x.close?'等到 19:00':'现在出发')+' · '+E.clock(x.until)+' 到码头','一起走')
    const side=L.view(s,ms)
    if(side){
      const a=L.present(s),saw=p.lantern?.[side]?.at===a.at,road=side==='road'
      const line=road?'周姨抬头看了看':a.kind==='rain'?'雨点敲着窗':'海堤上有人提着壶'
      const place=road?'滨海步道':'灯塔值班室'
      return cue(saw?'open':'look',a.close,line,place+' · '+E.clock(a.at),road?'看向灯塔':'望向海堤')
    }
    if(r?.stroll&&L.pair(s,s.now+ms/60000))return cue('part',r.since,'和周姨并肩走','潮汐路口分开 · 你去码头','先走一步')
    return null
  }
  function hint(s,ref){
    if(ref!==T.shop&&ref!==L.tower)return ''
    const line=L.label(s,ref)
    if(!line||L.waiting(s)||L.view(s,0))return ''
    const x=s.floor.lantern
    const title=ref===T.shop?'周姨捎的话':x?'上回窗边 · '+E.clock(x.at)+' '+x.sky:'窗台上'
    return '<small class="windowNote"><b>'+title+'</b>　'+line+'</small>'
  }
  const spot=side=>side==='road'?'滨海步道':'灯塔值班室'
  function pocket(s){
    const x=L.memory(s)
    if(!x)return ''
    return '<button class="story-link teaLink" data-lantern="memory"><span>海堤与那扇窗<small>'+
      spot(x.side)+' · '+E.clock(x.at)+'　'+x.sky+'</small></span>'+icon()+'</button>'
  }
  function words(x){
    const road=x.side==='road',wave=x.wave!=null
    const name=x.knowsLamp?'晚灯':'戴圆眼镜的女孩'
    const aunt=x.knowsKeeper?'周姨':'提茶壶的阿姨'
    if(x.kind==='rain'){
      if(road)return ['伞沿上都是水','这场雨，瞧不清她在不在。我在上头值夜班那会儿，听雨就知道哪扇窗没关好。','伞往上一抬，只望见塔顶的灯。']
      return ['雨顺着窗缝往下淌','','看得见灯影，分不清谁正从海堤上经过。']
    }
    if(x.kind==='away'){
      if(road)return ['那扇小窗暗着','以前我值班，最怕桌上的茶凉。后来才知道，站下面看，那个窗口就这么小。','周姨拢了拢手心里的壶把。']
      return ['空窗','','下面有个提壶的人，走过路灯时抬了抬头。身边的椅子空着。']
    }
    if(x.kind==='rounds')return road?['先让她忙吧','轮到她巡灯啦。我也得赶回去吃饭喽。','塔顶照常亮着。']:
      ['巡检的时候','','她正在核对夜航灯的闪光间隔。你没打断她。']
    if(road)return wave?['这次，你替她挥了手','那丫头上班头一天，我教她的。以前我在上头，她在下面。','周姨笑着把茶壶往上提了提。']:
      [x.other?'这回换你站在下面':'塔顶往下，第一扇窗',
        x.ms>12000?'看，窗边那颗星星。她刚才晃了两下。你替我挥挥手，我手里还拎着壶。':
          '瞧那扇小窗。星灯晃两下，是她在打招呼。你替我挥一下吧。',
        '周姨指给你看。']
    return wave?['认得那把壶吗','我第一天值夜班，是她站在这儿，教我怎么跟底下的人打招呼。',aunt+'把茶壶举高了一点。']:
      [x.other?'换到窗里看':'星灯在她手里',
        x.knowsKeeper?'看，周姨下班了。你也跟她打个招呼吧。':'往下瞧。那个提茶壶的人抬头了。',
        name+'让出窗边的位置。']
  }
  const who=s=>BayFitting.person(s,L.watch)||BayIdentity.local(s.roster[L.watch])
  const actor=(model,name,st)=>'<div class="teaActor '+name+'">'+BayMotion.draw(model,st,true)+'</div>'
  function scenery(s,x,ms){
    const road=x.side==='road',rain=x.kind==='rain',hit=x.kind==='signal'
    const [title,line]=words(x),near=ms-x.ms
    const mine=x.wave!=null
    const age=Math.max(0,mine?ms-x.wave:near)
    const player=actor({...s.player,id:'player'},'wallMe',{mode:'talk',
      teaAct:{part:mine?'wave':'listen',age,left:road},promenade:road?ms+192:null})
    const keeper=!road&&rain?'':actor(BayTea.host(s),road?'wallKeeper':'passingKeeper',{
      mode:'talk',promenade:ms,seaAct:{part:mine?'answer':'shore',rain,turned:x.turned,passing:!road,
        age:near,answerAt:mine?x.wave-x.ms:0,line:road?line:''}})
    const keeperTime=mine?x.wave:x.ms
    const watcher=hit?actor(who(s),'atWindow',{mode:'talk',seaAct:{part:'watch',age:ms,
      looked:keeperTime,line:road?'':line}}):!road&&x.inside?
        actor(who(s),'atWindow',{mode:'work',task:x.kind==='rounds'?'light':'write'}):''
    const far=road?watcher:keeper
    const see=!rain&&(hit||!road)
    const lens=see?verb('lens',x.close,road?'看那扇窗':'看那把壶','aria-pressed="false"'):''
    const ground='<div class="seaPaving"><i></i><i></i><i></i></div>'
    const view=see?'<div class="seaView">'+(road?'':ground)+far+'</div>':''
    const room='<div class="signalBase"></div>'+(road?ground:'')
    const drops=rain?BayTea.rain():''
    const stage=road?room+keeper+player+drops:room+drops+watcher+player+'<div class="watchDesk"></div>'
    return '<div class="teaScene seaScene" data-way="'+x.side+'" data-condition="'+x.kind+
      '" style="--sea-age:-'+ms+'ms" role="group" aria-label="'+title+'">'+stage+view+lens+'</div>'
  }
  function scene(s,x,ms,zoom=false){
    const [title,line,hint]=words(x)
    const who=x.side==='road'?'周姨':x.knowsLamp?'晚灯':'戴圆眼镜的女孩'
    const wave=L.canWave(s,ms)?verb('wave',x.close,x.side==='road'?'替周姨挥挥手':'向海堤挥挥手','class="primary"'):''
    const body=scenery(s,x,ms)
    const meet=x.side==='window'&&x.wave!=null&&!E.presence.known(s,L.watch)
    const next=x.side==='road'?'<button data-action="close">继续去码头</button>':
      meet?'<button class="primary" data-meet="'+L.watch+'">向她介绍自己</button>':
        '<button data-site="'+L.tower+'">回到值班室</button>'
    return '<div class="teaPage seaPage" data-view="live" data-zoom="'+zoom+'" data-close="'+x.close+'">'+
      body+'<div class="teaText"><small>'+spot(x.side)+' · '+E.clock(x.at)+'　'+x.sky+'</small>'+
      '<h3>'+title+'</h3><p>'+hint+'</p>'+(line?'<p><b>'+who+'</b>　「'+line+'」</p>':'')+
      wave+next+'</div></div>'
  }
  function memory(s,side){
    const x=s.player.lantern?.[side]||L.memory(s)
    if(!x)return ''
    const [title,line,hint]=words(x),road=x.side==='road'
    const other=road?'window':'road',also=s.player.lantern[other]
    const when=E.stamp(x.at)+'　'+x.sky
    return '<div class="teaPage seaPage" data-view="record">'+
      '<div class="teaScene seaScene" data-way="'+x.side+'" data-condition="'+x.kind+'">'+
        '<div class="signalBase"></div>'+(x.kind==='rain'?BayTea.rain():'')+
        (x.kind==='signal'&&road?'<i class="seaMemory"></i>':'')+'</div>'+
      '<div class="teaText"><small>'+spot(x.side)+' · '+when+'</small><h3>'+title+'</h3>'+
      '<p>'+hint+'</p>'+(line?'<p>「'+line+'」</p>':'')+
      (also?verb('memory',also.close,'再看'+spot(other)+'那一页','data-side="'+other+'"'):'')+
      '<button data-site="'+(road?T.shop:L.tower)+'">'+(road?'找找礁石茶摊':'看看值班室')+'</button></div></div>'
  }
  function mount({state,modal,act,render,notify}){
    const dialog=document.getElementById('dialog')
    function show(mark,side,zoom=false){
      const s=state(),ms=E.real.subminute(s),x=L.memory(s)
      if(!x)return
      if(!mark&&(!L.view(s,ms)||L.present(s)?.close!==x.close))mark=true
      modal(mark?'海堤与那扇窗':spot(x.side),mark?memory(s,side):scene(s,x,ms,zoom))
      dialog.scrollTop=0
      if(zoom)setLens(dialog.querySelector('[data-lantern=lens]'),true)
    }
    function setLens(btn,value){
      if(!btn)return
      const panel=btn.closest('.seaPage')
      panel.dataset.zoom=String(value)
      btn.setAttribute('aria-pressed',String(value))
      const road=panel.querySelector('.seaScene').dataset.way==='road'
      btn.textContent=value?'放下望远镜':road?'看那扇窗':'看那把壶'
    }
    function click(el){
      const {lantern:step,close,side}=el.dataset
      if(!step)return false
      if(step==='lens')setLens(el,el.getAttribute('aria-pressed')!=='true')
      else if(step==='memory')show(true,side)
      else if(step==='open'){
        if(L.present(state())?.close!==Number(close))throw Error('已经走过去了。')
        show(false)
      }else{
        const zoom=el.closest('.seaPage')?.dataset.zoom==='true'
        const message=act('lantern',{step,close:Number(close)},'player')
        render()
        if(step==='look'||step==='wave')show(false,null,zoom)
        else{
          if(dialog.open)dialog.close()
          if(step==='join')BayView.control('focus')
          notify(message)
        }
      }
      return true
    }
    function refresh(){
      const page=dialog.open&&dialog.querySelector('.seaPage')
      if(!page)return false
      if(page.dataset.view==='live'&&L.present(state())?.close!==Number(page.dataset.close))show(true)
      return true
    }
    return {click,refresh}
  }
  root.BayLantern={prompt,hint,pocket,scene,memory,mount}
})(globalThis)
