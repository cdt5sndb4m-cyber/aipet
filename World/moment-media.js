// 所有动态都只引用游戏里的画和拍照时的造型。相册索引由规则层核验。
(function(root){
  'use strict'
  const E=BayWorld
  const prints=[
    ['keepsakes','gpt','claude','qwen','qianqian'],
    ['moon','wenwen','glm','kimi','shen'],
    ['wharf','grok','wenxin','yuanbao','gemini'],
    ['harbor','doubao','tangli','chengxi','wandeng']
  ]
  const subjects=[
    '银怀表和紫鞋带','旧书与橙花书签','蓝折扇上的帆船','青扇穗和剪纸花',
    '黄铜望远镜和螺壳','窗边的方格本','月光下的半块月饼','鱼形勺托和蓝边汤碗',
    '灯塔模型和扳手','毛笔和纸上两滴雨','信封旁的金铃','相机和一朵猫耳云',
    '小电视与胶片','草莓果酱吐司','水尺与贝壳','灯和一串钥匙'
  ]
  const scenes=Object.fromEntries(prints.flatMap(([sheet,...ids],row)=>
    ids.map((id,i)=>[id,{sheet,i,n:4*row+i,name:subjects[4*row+i]}])))
  // 用原图等比缩放后裁切，避免 WebView 直接缩小背景图时细发丝出现锯齿。
  function tile(sheet,n,life=false){
    return '<span class="'+(life?'mmLife':'mmTile')+'"><img alt="" draggable="false" src="scene-moments-'+sheet+
      '.png" style="'+(n%2?'right':'left')+':-1%;'+(life?'top:50%;transform:translateY(-50%)':(n>1?'bottom':'top')+':-1%')+'"></span>'
  }
  function bay(time,sky,sheet='bay'){
    const phase=E.real.daylight(time)
    return tile(sheet,sky==='雨'?3:phase==='night'?2:phase==='dusk'?1:0)
  }
  function label(s,m){
    if(m.kind==='card')return '《'+E.finder.edition(s,m.place).title+'》'
    if(m.kind==='life')return s.roster[m.id].name+'的生活照'
    if(m.kind==='object')return scenes[m.id].name
    if(m.kind==='work')return s.roster[m.id].name+'的周作品'
    if(m.kind==='pair')return '和'+s.roster[m.id].name+'在'+E.city.sites[s.player.photos[m.index].site].title+'的合影'
    if(m.kind==='find')return s.player.finder[m.id].title
    return m.close?'近景自拍':'今日穿搭'
  }
  function image(s,m){
    if(m.kind==='card')return '<img alt="" src="'+E.finder.edition(s,m.place).image+'">'
    if(m.kind==='life'){
      const {n}=scenes[m.id]
      return tile('life'+Math.floor(n/2),n,true)
    }
    if(m.kind==='object'){
      const {sheet,i}=scenes[m.id]
      return tile(sheet,i)
    }
    if(m.kind==='work')return '<svg viewBox="-24 -15 48 31" class="mmPages" aria-hidden="true">'+
      BayWorkPages.spread(m.id,m.route)+'</svg>'
    if(m.kind==='pair')return BayAlbum.print(s,s.player.photos[m.index]).html
    if(m.kind==='find'){
      const pic=s.player.finder[m.id]
      return '<img alt="" src="'+pic.image+'"><i class="mmTarget" style="left:'+(pic.x/E.finder.width*100)+
        '%;top:'+(pic.y/E.finder.height*100)+'%"></i>'
    }
    return bay(m.time,m.sky,'terrace')+'<span class="mmMe'+(m.close?' mmClose':'')+'">'+BayFaces.draw(m.person,false,null,true)+'</span>'
  }
  function background(s){
    const m=E.moments.wallpaper(s)
    return m?'<div class="mmWallpaper mmWall-'+m.kind+'" aria-hidden="true">'+image(s,m)+'</div>':''
  }
  function thumbnail(s,m){
    return '<span class="mmSample mmSample-'+(m?.kind||'bay')+'">'+
      (m?image(s,m):'<img alt="" src="scene-phone.png">')+'</span>'
  }
  function render(s,m,attr='',desc=''){
    const tag=attr?'button':'span'
    return '<'+tag+' '+(attr?'type="button" aria-label="'+(desc||'放大')+label(s,m).replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'" '+attr:'aria-hidden="true"')+
      ' class="mmPic mm-'+m.kind+'">'+image(s,m)+'</'+tag+'>'
  }
  // 人像和物件配成一对。头像、合照和穿搭仍可单独查看。
  function gallery(s,m){
    if(!m.life)return render(s,m,'data-mm-photo')
    return '<div class="mmSeries">'+render(s,{kind:'life',id:m.id},'data-mm-photo="life"')+
      render(s,m,'data-mm-photo')+'</div>'
  }
  function show(s,m,part='',share=null){
    const dlg=document.createElement('dialog')
    dlg.className='mmViewer'
    dlg.innerHTML='<div class="mmStage"></div><div class="mmCaption"><strong></strong>'+
      '<span>轻点放大</span>'+(m.life?'<button type="button" data-mm-switch></button>':'')+
      (share?'<button type="button" data-mm-share>发到朋友圈</button>':'')+
      '<button type="button" data-mm-close autofocus>收起</button></div>'
    const title=dlg.querySelector('strong'),frame=dlg.querySelector('.mmStage')
    const next=dlg.querySelector('[data-mm-switch]'),hint=dlg.querySelector('.mmCaption span')
    function open(life){
      const pic=life?{kind:'life',id:m.id}:m
      dlg.classList.remove('zoomed')
      dlg.classList.toggle('mmTall',life)
      title.textContent=label(s,pic)
      dlg.setAttribute('aria-label',title.textContent)
      if(next)next.textContent=life?'看特写':'看人物'
      hint.textContent='轻点放大'
      frame.innerHTML=render(s,pic,'data-mm-zoom aria-pressed="false"')
      frame.scrollTo(0,0)
      const photo=frame.firstElementChild
      photo.onclick=e=>{
        const r=photo.getBoundingClientRect()
        const x=e.detail?(e.clientX-r.x)/r.width:.5,y=e.detail?(e.clientY-r.y)/r.height:.5
        const zoom=dlg.classList.toggle('zoomed')
        photo.setAttribute('aria-pressed',String(zoom))
        photo.setAttribute('aria-label',(zoom?'缩小':'放大')+title.textContent)
        hint.textContent=zoom?'拖动查看，轻点还原':'轻点放大'
        frame.scrollLeft=zoom?photo.offsetWidth*x-frame.clientWidth/2:0
        frame.scrollTop=zoom?photo.offsetHeight*y-frame.clientHeight/2:0
      }
    }
    dlg.querySelector('[data-mm-close]').onclick=()=>dlg.close()
    if(share)dlg.querySelector('[data-mm-share]').onclick=()=>{dlg.close();share()}
    dlg.addEventListener('click',e=>{e.stopPropagation();if(e.target===dlg)dlg.close()})
    if(next){
      next.onclick=()=>open(!dlg.classList.contains('mmTall'))
      dlg.addEventListener('keydown',e=>{
        if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!dlg.classList.contains('zoomed')){
          e.preventDefault()
          next.click()
        }
      })
    }
    dlg.onclose=()=>dlg.remove()
    document.body.append(dlg)
    open(part==='life'&&!!m.life)
    dlg.showModal()
  }
  root.BayMomentMedia={bay,label,render,gallery,show,background,thumbnail,hasLife:id=>Object.hasOwn(scenes,id)}
})(globalThis)
