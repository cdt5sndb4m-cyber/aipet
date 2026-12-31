// Visible only in the personal world. Reviewing the scene cannot flip
// the handle, sign the tag, reveal the note or introduce a clerk.
(function(root){
  'use strict'
  const E=BayWorld,C=E.city,H=BayHandoff,A=BayCrate
  const date=(s,t)=>E.real.label({timeline:s.timeline,now:t})
  function link(s){
    if(!s.tailoring||!H.present(s))return ''
    const view=H.view(E,s),box=s.player.blueBox
    if(!box&&!view.night)return ''
    const [title,sub]={
      folded:['柜台边的蓝箱',view.clerk+'想请你搭把手 · 不用领货'],
      waiting:['再看看那只蓝箱','提手还朝着外面'],
      carried:['小姚提起了蓝箱','她正把这一批货放上架'],
      letter:['提手上多了一截布','箱签翻了个面，背后写着字'],
      signed:['小姚留下的箱签',view.ready?'她就在柜台前，打声招呼吧':'提手上缠着一截软布'],
      friends:['我和小姚的蓝箱','再读一遍那张箱签']
    }[view.phase]
    return '<button class="crateLink" data-blue="open"><svg viewBox="21 69 58 35" aria-hidden="true">'+A.small()+
      '</svg><span><b>'+title+'</b><small>'+sub+'</small></span><i>›</i></button>'
  }
  function actor(s,view){
    const clerk=C.onDuty(H.shop,s.now)
    const st=E.daily.status(s,clerk)
    const lifting=view.phase==='carried'
    if(!lifting&&st.spot!=='till')return ''
    const person=BayFitting.person(s,clerk.id)||{id:clerk.id,...BayFaces.staffLook(C.staff.indexOf(clerk))}
    const talking=view.phase==='friends'&&view.ready||view.phase==='folded'&&view.night
    const fig=BayMotion.draw(person,talking?{mode:'talk',left:true,indoors:true}:{...st,indoors:true,left:true},true)
    return '<span class="crateKeeper'+(lifting?' withBox':'')+'">'+fig+'</span>'
  }
  function scene(s,view,progress){
    const {phase}=view,m=s.now%1440
    const canFlip=phase==='folded'&&view.night
    const wrapped=['letter','signed','friends'].includes(phase)
    const surface=phase==='carried'?'':A.blueBox(progress??(phase==='folded'?0:1),wrapped)+(wrapped?A.tag():'')
    const pad=canFlip?'<button class="handlePad" data-handle-pad data-blue="turnHandle" aria-label="向下拖动或点一下，把蓝箱的提手翻出来"></button>':
      phase==='letter'?'<button class="notePad" data-blue="readTag" aria-label="翻开手写箱签"></button>':''
    return '<div class="crateScene'+(phase==='carried'?' handling':'')+'" data-sky="'+(m>=360&&m<1140?'day':'night')+'">'+actor(s,view)+
      '<svg class="crateSurface" aria-hidden="true" viewBox="0 0 800 400">'+surface+'</svg>'+pad+'</div>'
  }
  function note(s,b){
    return '<article class="clothNote"><small>玻璃塔路 66 号　·　'+date(s,b.wrapped)+'</small>'+
      '<p>提手朝外，拎起来真方便。<br>缠了截布，这样就不勒手了。</p>'+
      '<div>'+A.sign()+'<span>小姚</span></div></article>'
  }
  function render(s,progress=null){
    const b=s.player.blueBox,v=H.view(E,s),n=v.clerk,stage=v.phase
    const words=text=>'<p class="crateLine"><b>'+n+'</b>　'+text+'</p>'
    const end='<button data-site="'+H.shop+'" class="backToTill">回到店里</button>'
    if(!v.here)return '<p>到便利店柜台前，才能看清箱签。</p>'+end
    let story=''
    if(stage==='folded')story=v.night?
      words('仓库收工了。能帮我把提手翻到外面吗？早班每次都得从里面抠出来。')+
      '<button data-blue="turnHandle" class="primary">翻出提手</button><small>也可以在画面上向下拖动提手。这不算补货委托。</small>':
      '<p>夜班收起了空箱。等 23:00 仓库关门后再来吧。</p>'
    else if(stage==='waiting')story='<p class="crateLine">提手朝外，正好搁在箱沿上。早班还没用过这只箱子。</p>'+
      '<small>'+date(s,b.turned)+'　你帮'+C.staff.find(n=>n.id===b.witness).name+'翻出了提手。哪天顺路，再来看看。</small>'
    else if(stage==='carried'){
      const task=E.daily.status(s,H.keeper)
      story='<p class="crateLine">'+(task.task==='carry'?'小姚提着蓝箱，往货架那边走。':
        '小姚把这批货放上架，又从口袋里摸出一截橘色的布。')+'</p>'
    }
    else if(stage==='letter')story='<p class="crateLine">提手上多了一截带细纹的橘色软布。旁边压着一张翻过来的箱签。</p>'+
      '<button class="primary" data-blue="readTag">翻开箱签</button>'
    else{
      story=note(s,b)
      if(stage==='signed')story+=v.ready?'<div class="tagAsk"><button data-blue="boxThanks" data-topic="cloth">这截布是你缠的？</button>'+
        '<button data-blue="boxThanks" data-topic="handle">提手是我翻出来的</button></div>':
        '<small>'+(v.working?'小姚正忙，等她回到柜台再聊吧。':'小姚的班是 08:00 到 16:00。这张箱签会一直留在这儿。')+'</small>'
      else{
        const opening=b.topic==='cloth'?'这截布是你缠的？':'提手是我翻出来的。'
        const reply=b.topic==='cloth'?'是呀。原来，那天把提手翻出来的就是你！':'原来是你！上回我单手一提就拎起来了，真省心。'
        story+='<small>'+date(s,b.met)+'　你和小姚在柜台前</small>'+
          '<p class="crateLine"><b>我</b>　'+opening+'<br><b>小姚</b>　'+reply+'</p>'
      }
    }
    return '<section class="blueStory" data-phase="'+stage+'">'+scene(s,v,progress)+story+end+'</section>'
  }
  root.BayCounter={link,render}
})(globalThis)
