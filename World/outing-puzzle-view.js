// 拼图只在当前弹窗里保留。由外层核验完成的那一局，再决定是否解锁壁纸。
(function(root){
  'use strict'
  const P=root.BayOutingPuzzle
  let active
  const nextDeal=new Map()
  const icons={
    photo:'M4 7h16v14H4zM7 4h11M5 18l5-5 3 3 2-2 4 4M15 11h1',
    eye:'M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 4-3m6-7c1-1 2-2 4-2h2m-3-3 3 3-3 3',
    back:'M3 10h12a6 6 0 0 1 0 12h-4M8 5l-5 5 5 5',
    hint:'M9 17v-2C9 13 6 12 6 8a6 6 0 1 1 12 0c0 4-3 5-3 7v2ZM10 21h4',
    close:'M6 6l12 12M6 18 18 6'
  }
  const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
  const button=(cmd,text,symbol)=>'<button type="button" data-op="'+cmd+'">'+(symbol?icon(symbol):'')+'<span>'+text+'</span></button>'
  function close(){
    if(!active)return
    const box=active
    active=null
    if(box.open)box.close()
    box.remove()
  }
  function open({key,title,image,onWin}){
    if(!P.keys.includes(key)||image!=='scene-outing-'+key+'.png'||
      typeof onWin!=='function')throw Error('请从结伴页打开一张合照。')
    close()
    const box=active=document.createElement('dialog')
    box.id='outingPuzzle'
    box.setAttribute('aria-labelledby','opTitle')
    box.innerHTML=`
      <div class="opHead">
        <div><small>${icon('photo')}拼回合照</small><h2 id="opTitle" tabindex="-1" autofocus></h2></div>
        <button type="button" data-op="close" aria-label="关闭拼图">${icon('close')}</button>
      </div>
      <div class="opModes" role="group" aria-label="拼图难度">
        ${button('easy','轻松 · 6 片')}${button('challenge','挑战 · 24 片')}${button('shuffle','打散','shuffle')}
      </div>
      <div class="opMat">
        <div class="opPaper">
          <div class="opStage">
            <div class="opTiles" role="group" aria-label="照片碎片" aria-describedby="opKeys"></div>
            <img class="opOriginal" alt="完整合照" draggable="false" hidden>
          </div>
        </div>
      </div>
      <div class="opInfo">
        <div class="opProgress">
          <button type="button" data-op="preview" aria-label="查看原图"><img alt="" draggable="false"></button>
          <div><div class="opCount"><strong><span>已归位 </span><b></b></strong><small></small></div>
            <progress aria-label="归位进度"></progress><span class="opReward"></span>
          </div>
        </div>
        <p id="opStatus" role="status" aria-live="polite"></p>
        <span id="opKeys">方向键移动。回车或空格选片，再选一片交换。H 提示，R 对照原图，Z 撤回。</span>
        <div class="opActions">
          ${button('reference','看原图','eye')}${button('hint','提示','hint')}${button('undo','撤回','back')}
          ${button('resume','继续拼')}${button('restart','打散重来','shuffle')}${button('quit','收起拼图')}
          ${button('again','再拼一局','shuffle')}${button('done','收好合照')}${button('retry','重试')}
        </div>
      </div>`
    const el=selector=>box.querySelector(selector),by=cmd=>el('[data-op="'+cmd+'"]')
    const grid=el('.opTiles'),art=el('.opOriginal'),status=el('#opStatus'),bar=el('progress')
    for(const [cmd,shortcut] of [['reference','R'],['hint','H'],['undo','Z']]){
      by(cmd).setAttribute('aria-keyshortcuts',shortcut)
      by(cmd).title=by(cmd).textContent+' ('+shortcut+')'
    }
    by('shuffle').title='打散重来'
    const live=()=>active===box&&box.open
    function round(level){
      const name=key+'/'+level
      const deal=nextDeal.get(name)??Math.floor(Math.random()*P.dealCount)
      nextDeal.set(name,(deal+1)%P.dealCount)
      return {game:P.start(key,level,deal),won:false,error:''}
    }
    const games={easy:round('easy'),challenge:round('challenge')}
    let row=games.easy,mode='loading',selected=null,tip=null,focus=0,drag,blocked=false,cells=[]
    const fixed=i=>row.game.tiles[i]===i
    function lock(){
      blocked=true
      box.dataset.moving='true'
      setTimeout(()=>{blocked=false;delete box.dataset.moving},160)
    }
    function buttons(...commands){
      for(const b of box.querySelectorAll('.opActions button'))b.hidden=!commands.includes(b.dataset.op)
    }
    function say(text){status.textContent=text}
    function decorate(){
      for(const [i,b] of cells.entries()){
        b.tabIndex=mode==='play'&&i===focus?0:-1
        b.setAttribute('aria-pressed',i===selected)
        b.toggleAttribute('data-cue',!!tip?.includes(i))
      }
    }
    function render(text=''){
      const g=row.game,playing=mode==='play',original=mode==='reference',won=mode==='won'
      const waiting=mode==='loading'||mode==='missing'
      box.dataset.state=mode
      box.dataset.level=g.level
      for(const level of ['easy','challenge']){
        by(level).setAttribute('aria-pressed',level===g.level)
        by(level).disabled=waiting
      }
      by('shuffle').disabled=!playing
      by('preview').disabled=!playing&&!original
      by('preview').setAttribute('aria-label',original?'回到拼图':'查看原图')
      el('.opCount b').textContent=g.correct+'/'+g.tiles.length
      el('.opCount small').textContent=g.steps+' 步'
      bar.max=g.tiles.length
      bar.value=g.correct
      el('.opReward').textContent=won?'手机壁纸已解锁':'拼好可解锁手机壁纸'
      grid.hidden=!(playing||mode==='confirm'||mode==='leave')
      art.hidden=!original&&!g.done
      by('undo').disabled=!g.steps
      if(playing){
        buttons('reference','hint','undo')
        say(text||(tip?'交换亮框里的两片，至少能归位一片。':
          selected!==null?'再点一片交换。点原处可以放下。':
          g.guided?'选中一片，按提示送回原位。':'点两片或拖动交换，归位后会固定。'))
      }else if(original){
        buttons('resume')
        say('这是原图。点照片回到刚才的位置。')
      }else if(mode==='confirm'){
        buttons('resume','restart')
        say('打散会清空这个难度的进度。要再来一局吗？')
      }else if(mode==='leave'){
        buttons('resume','quit')
        say('收起后不会保留未拼完的进度。')
      }else if(won){
        buttons('again','done')
        say('拼好啦，去手机里换上吧。')
      }else if(mode==='missing'||mode==='retry'){
        buttons('retry')
        say(mode==='missing'?'照片没有载入，请重试。':row.error)
      }else{buttons();say('正在展开相纸…')}
      if(grid.hidden)return
      if(cells.length!==g.tiles.length){
        grid.style.setProperty('--op-cols',g.cols)
        grid.style.setProperty('--op-rows',g.rows)
        cells=g.tiles.map((_,i)=>{
          const b=document.createElement('button')
          b.type='button'
          b.dataset.tile=i
          // 在很小的手机上也由浏览器按原图缩采样，避免背景贴图缩放的锯齿。
          const photo=document.createElement('img')
          photo.alt=''
          photo.draggable=false
          photo.src=art.src
          b.append(photo)
          return b
        })
        grid.replaceChildren(...cells)
      }
      const where=i=>'第'+(Math.floor(i/g.cols)+1)+'行第'+(i%g.cols+1)+'列'
      if(fixed(focus))focus=g.tiles.findIndex((p,i)=>p!==i)
      for(const [i,b] of cells.entries()){
        const p=g.tiles[i]
        const photo=b.firstElementChild
        photo.style.left=-(p%g.cols)*100+'%'
        photo.style.top=-Math.floor(p/g.cols)*100+'%'
        b.setAttribute('aria-disabled',!playing||fixed(i))
        b.setAttribute('aria-label',where(i)+(fixed(i)?'，已归位':'，原图位置'+where(p)))
        b.toggleAttribute('data-fixed',fixed(i))
      }
      decorate()
    }
    function focusPiece(i){
      if(!cells[i])return
      focus=i
      decorate()
      cells[i].focus({preventScroll:true})
    }
    function finish(){
      const {game:g}=row
      if(row.won||!P.verify(key,g.level,g.moves))return
      try{
        onWin({level:g.level,moves:g.moves})
        row.won=true
        mode='won'
      }catch(e){
        row.error=e?.message||'这张合照没能收好，请重试。'
        mode='retry'
      }
      if(!live())return
      render()
      by(row.won?'done':'retry').focus({preventScroll:true})
    }
    function exchange(a,b){
      const g=P.swap(row.game,a,b)
      if(!g){
        selected=focus=a
        tip=P.hint(row.game,a)
        say('把这片放回原位吧。试试另一个亮框。')
        decorate()
        return
      }
      const added=g.correct-row.game.correct
      row.game=g
      selected=tip=null
      lock()
      if(g.done){finish();return}
      const keyed=grid.contains(document.activeElement)
      render(added?'归位 '+added+' 片。再看看旁边的颜色。':'换好啦。还可以撤回上一步。')
      if(keyed)focusPiece(focus)
      if(cells[a].animate&&!root.matchMedia('(prefers-reduced-motion: reduce)').matches){
        const r=cells[a].getBoundingClientRect(),t=cells[b].getBoundingClientRect()
        for(const [i,dir] of [[a,1],[b,-1]])cells[i].animate([
          {transform:'translate('+(t.x-r.x)*dir+'px,'+(t.y-r.y)*dir+'px) scale(.96)',zIndex:3},
          {transform:'none',zIndex:3}],{duration:155,easing:'ease-out'})
      }
    }
    function pick(i){
      if(blocked||mode!=='play'||!cells[i])return
      if(fixed(i)){say('这一片已归位，换一片吧。');return}
      focus=i
      if(i===selected){
        selected=tip=null
        say('已放下。可以重新选一片。')
      }else if(selected!==null){exchange(selected,i);return}
      else{
        selected=i
        if(row.game.guided)tip=P.hint(row.game,i)
        else if(!tip?.includes(i))tip=null
        say(tip?'点另一个亮框，交换这两片。':'再点一片交换。点原处可以放下。')
      }
      decorate()
    }
    function change(level,again=false){
      if(again)games[level]=round(level)
      row=games[level]
      mode=row.won?'won':row.game.done?'retry':'play'
      selected=tip=null
      focus=0
      render()
    }
    function act(cmd,keyboard=false){
      if(cmd==='done'||cmd==='quit'){close();return}
      if(cmd==='close'){
        if(row.game.done||!Object.values(games).some(r=>r.game.steps&&!r.game.done)){close();return}
        stop()
        mode='leave'
        render()
        by('resume').focus({preventScroll:true})
        return
      }
      if(blocked||drag)return
      const g=row.game
      if(cmd==='retry'){
        if(mode==='missing')load()
        else if(mode==='retry')finish()
        return
      }
      if(cmd==='easy'||cmd==='challenge'){if(cmd!==g.level)change(cmd);return}
      if(cmd==='again'||cmd==='restart'){change(g.level,true);lock();return}
      if(cmd==='resume'||mode==='reference'&&(cmd==='reference'||cmd==='preview')){
        mode='play';render()
        if(keyboard)focusPiece(focus)
        return
      }
      if(mode!=='play')return
      if(cmd==='shuffle'){
        if(!g.steps){change(g.level,true);lock();return}
        mode='confirm';render()
      }else if(cmd==='hint'){
        tip=P.hint(g,selected)
        say(selected===null?'交换亮框里的两片，至少能归位一片。':'再点另一个亮框。')
        decorate()
        if(keyboard)focusPiece(selected===null?tip[0]:tip[1])
      }else if(cmd==='reference'||cmd==='preview'){
        mode='reference';render()
        if(keyboard)by('resume').focus({preventScroll:true})
      }else if(cmd==='undo'&&g.steps){
        row.game=P.undo(g)
        selected=tip=null
        render('已经退回一步。')
        if(keyboard)focusPiece(focus)
      }
    }
    // 在原棋盘坐标中判断落点，抬起的碎片只负责显示，不参与命中。
    function stop(){
      if(!drag)return
      const {a,ghost,over}=drag
      cells[a].removeAttribute('data-lift')
      cells[over]?.removeAttribute('data-over')
      ghost?.remove()
      drag=null
    }
    grid.addEventListener('pointerdown',e=>{
      if(drag){stop();return}
      if(mode!=='play'||blocked||e.button!==0||!e.isPrimary)return
      const b=e.target.closest('[data-tile]')
      if(!b)return
      const a=Number(b.dataset.tile)
      if(fixed(a)){say('这一片已归位，换一片吧。');return}
      drag={id:e.pointerId,a,x:e.clientX,y:e.clientY,over:a}
      grid.setPointerCapture(e.pointerId)
    })
    // 棋盘只由指针事件交换。快速甩动若被当作惯性滚动，浏览器会吞掉下一次按钮点击。
    grid.addEventListener('touchstart',e=>{
      if(mode==='play'&&root.PointerEvent&&e.cancelable)e.preventDefault()
    },{passive:false})
    function move(e){
      if(drag?.id!==e.pointerId)return
      const g=row.game,d=drag,r=grid.getBoundingClientRect()
      const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
      const over=x>=0&&x<1&&y>=0&&y<1?Math.floor(y*g.rows)*g.cols+Math.floor(x*g.cols):-1
      cells[d.over]?.removeAttribute('data-over')
      d.over=over
      if(!d.ghost){
        if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return
        d.ghost=document.createElement('span')
        d.ghost.className='opDrag'
        d.ghost.append(cells[d.a].firstElementChild.cloneNode())
        d.ghost.style.width=100/g.cols+'%'
        d.ghost.style.height=100/g.rows+'%'
        d.ghost.style.left=(d.a%g.cols)*100/g.cols+'%'
        d.ghost.style.top=Math.floor(d.a/g.cols)*100/g.rows+'%'
        cells[d.a].setAttribute('data-lift','')
        grid.append(d.ghost)
      }
      d.ghost.style.transform='translate('+(e.clientX-d.x)+'px,'+(e.clientY-d.y)+'px) rotate(2deg) scale(1.05)'
      if(over>=0&&over!==d.a&&!fixed(over))cells[over].setAttribute('data-over','')
    }
    grid.addEventListener('pointermove',move)
    grid.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId)return
      move(e)
      const {a,over,ghost}=drag
      stop()
      if(!ghost&&a===over)pick(a)
      else if(ghost&&over>=0&&a!==over&&!fixed(over))exchange(a,over)
    })
    for(const type of ['pointercancel','lostpointercapture'])grid.addEventListener(type,stop)
    grid.addEventListener('contextmenu',e=>e.preventDefault())
    grid.addEventListener('focusin',e=>{
      if(!row.game.steps&&!tip&&selected===null&&e.target.matches(':focus-visible'))
        say('方向键移动，回车选两片交换。H 提示。')
    })
    box.addEventListener('click',e=>{
      e.stopPropagation()
      const b=e.target.closest('button')
      if(e.target===art&&mode==='reference')act('resume')
      else if(b?.dataset.op)act(b.dataset.op,e.detail===0)
      else if(b&&e.detail===0&&b.dataset.tile!==undefined)pick(Number(b.dataset.tile))
    })
    function dismiss(){
      if(drag)stop()
      else if(mode==='reference'||mode==='confirm'||mode==='leave')act('resume',true)
      else if(selected!==null||tip){selected=tip=null;render()}
      else act('close',true)
    }
    box.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      if(e.key==='Escape'){
        e.preventDefault()
        e.stopPropagation()
        if(!e.repeat)dismiss()
        return
      }
      if(drag)return
      const key=e.key.toLowerCase(),g=row.game,b=e.target.closest('[data-tile]')
      if(e.repeat&&(key==='enter'||key===' ')){e.preventDefault();return}
      if(['h','z','r'].includes(key)){
        if(!e.repeat)act({h:'hint',z:'undo',r:'reference'}[key],true)
      }else if(b&&mode==='play'){
        const i=Number(b.dataset.tile),n=cells.length
        if(key==='enter'||key===' '){if(!e.repeat)pick(i)}
        else if(key==='home'||key==='end'){
          const first=key==='home'?0:n-1
          for(let j=0;j<n;j++){const k=Math.abs(first-j);if(!fixed(k)){focusPiece(k);break}}
        }else if(['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
          const step={arrowleft:-1,arrowright:1,arrowup:-g.cols,arrowdown:g.cols}[key]
          for(let j=1;j<n;j++){const k=(i+step*j+n*n)%n;if(!fixed(k)){focusPiece(k);break}}
        }else return
      }else return
      e.preventDefault()
      e.stopPropagation()
    })
    box.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
    box.addEventListener('close',()=>{if(box===active)close()})
    function load(){
      mode='loading'
      render()
      art.onload=()=>{
        if(!live())return
        by('preview').querySelector('img').src=image
        change('easy')
      }
      art.onerror=()=>{if(live()){mode='missing';render()}}
      art.src=image
    }
    el('#opTitle').textContent=title
    document.body.append(box)
    box.showModal()
    load()
  }
  root.BayOutingPuzzleView={open,close}
})(globalThis)
