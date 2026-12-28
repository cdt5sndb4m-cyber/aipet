(function(root){
  'use strict'
  const $=id=>document.getElementById(id)
  function plaza({modal,notify,player,esc}){
    let connection=null,timer=null
    const clock=t=>{
      if(!Number.isSafeInteger(t))throw Error('无效的服务器时间')
      return new Date(t+8*3600000).toISOString().slice(11,19)
    }
    async function post(c,data){
      const abort=new AbortController()
      const limit=setTimeout(()=>abort.abort(),9000)
      try{
        const res=await fetch(c.url,{method:'POST',signal:abort.signal,credentials:'omit',redirect:'error',
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.token},body:JSON.stringify(data)})
        const raw=await res.text()
        if(raw.length>(data.action==='portrait'?2800000:220000))throw Error('房间返回过多内容')
        const r=JSON.parse(raw)
        if(!res.ok)throw Object.assign(Error(typeof r.error==='string'?r.error.slice(0,90):'连接未成功'),{status:res.status})
        if(r.protocol!=='bay-plaza/1')throw Error('这个服务器不支持 bay-plaza/1')
        return r
      }finally{clearTimeout(limit)}
    }
    function leave(){
      clearInterval(timer);timer=null
      const c=connection
      connection=null
      if(c?.joined)post(c,{action:'leave'}).catch(()=>{})
    }
    function draw(c,r){
      if(c!==connection||!$('visitors'))return
      if(!Array.isArray(r.members)||r.members.length>24||!Array.isArray(r.events)||r.events.length>50||
        !Number.isSafeInteger(r.now)||!Number.isSafeInteger(r.round))throw Error('房间数据无效')
      if(c.original){
        const restore=m=>{if(m.id===r.self)Object.assign(m,c.original)}
        r.members.forEach(restore)
        for(const event of r.events)if(event.kind==='photo')event.sitters.forEach(restore)
      }
      const members=r.members.map(m=>{
        if(!BayFaces.validName(m.name)||!Number.isInteger(m.coat)||!BayFaces.options.coat[m.coat])throw Error('公开角色无效')
        if(m.companion!==undefined&&(m.role!=='agent'||!BayIdentity.valid(m.companion)))throw Error('来宾着装无效')
        return `<span>${BayFaces.draw(m,true)}${esc(m.name)}<small>${m.role==='agent'?'智能体':m.id===r.self?'我':'玩家'}</small></span>`
      }).join('')
      if(c.district)c.district(r)
      else $('visitors').innerHTML=members
      $('roomTime').textContent='服务器 · 东八区 '+clock(r.now)+' · '+r.members.length+' 位来宾'+(r.town?' · '+r.town.people.length+' 位街坊':'')
      const log=$('publicLog')
      const bottom=log.scrollHeight-log.scrollTop-log.clientHeight<30
      log.innerHTML=r.events.map(e=>e.kind==='photo'?BayPromenade.photo(e,clock):`<p><small>${clock(e.at)} ${e.kind==='say'?esc(e.name)+(e.role==='agent'?' · 智能体':''):''}</small>　${esc(e.text)}</p>`).join('')
      if(bottom)log.scrollTop=log.scrollHeight
      if(c.district&&!r.events.length)log.innerHTML='<small>这里还没有留言，和身边的人打个招呼吧。</small>'
      c.round=r.round
      const mine=r.waiting?.id===r.self
      $('round').textContent=mine?'已出拳，等待对手 · '+clock(r.waiting.until)+' 截止':r.waiting?'有人发起猜拳，选一手应战':'猜拳 · 选一手发起新的一局'
      for(const b of document.querySelectorAll('[data-hand]'))b.disabled=mine||r.members.find(m=>m.id===r.self)?.seat!=null
      $('roomHint').textContent=''
    }
    async function update(c,data){
      if(c!==connection)return
      if(c.pending){
        if(data.action!=='poll')notify('正在同步，稍后再试')
        return
      }
      c.pending=true
      try{
        const r=await post(c,data)
        if(c!==connection)return
        draw(c,r)
        if(data.action==='say'&&$('publicText').value===data.text)$('publicText').value=''
      }catch(err){
        if(c!==connection)return
        if(err.status===401){leave();open();$('error').textContent=err.message}
        else $('roomHint').textContent=err.message
      }finally{c.pending=false}
    }
    function room(c,r){
      const district=r.district===1
      modal(district?'联机街区':'钟楼会客厅',`<small id="roomTime"></small>${c.original?'<small>这台旧服仅支持基础造型，其他来宾看到的是简化版。</small>':''}
        <div class="onlineLayout"><section>${district?BayPromenade.html:'<div class="visitors" id="visitors"></div>'}</section>
        <section>
          ${district?BayCommons.html:''}
          <div id="streetPanel">
          <div id="roomActions">
            <div id="streetNPC"></div>
            <h3>${district?'本地点的公开动态':'会客厅动态'}</h3>
            <div class="plaza-log" id="publicLog" aria-live="polite"></div>
            <form id="say"><div class="flex"><input id="publicText" maxlength="240" placeholder="公开发言" required autocomplete="off"><button class="primary">发送</button></div></form>
            <div class="prom"><strong id="round"></strong><div class="actions">${BayWorld.social.hands.map((h,i)=>`<button type="button" data-hand="${i}">${h}</button>`).join('')}</div></div>
            ${district?'<button type="button" id="pose">邀请合影</button><small>双方同意后合影会出现在本地点的公开动态中，之后到访的人也能看见。</small>':''}
          </div>
          <div class="prom" id="onRoad" hidden>正在步行。保持在线，抵达后可以聊天、猜拳或合影。</div></div>
          <small id="roomHint" role="status"></small>
          <small>关闭窗口即退出。联机零钱会归还合作社，物资不进本地存档。</small>
        </section></div>`)
      if(district)c.district=BayPromenade.mount(data=>update(c,data),clock,esc,async id=>{
        if(c!==connection)throw Error('已离开街区')
        const r=await post(c,{action:'portrait',id})
        if(c!==connection||r.id!==id||typeof r.picture!=='string'||
           !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(r.picture))throw Error('立绘无效')
        return r.picture
      })
      draw(c,r)
      $('say').onsubmit=e=>{
        e.preventDefault();e.stopPropagation()
        update(c,{action:'say',text:$('publicText').value})
      }
      for(const b of document.querySelectorAll('[data-hand]'))b.onclick=()=>update(c,{action:'play',round:c.round,hand:Number(b.dataset.hand)})
      timer=setInterval(()=>update(c,{action:'poll'}),3500)
    }
    function open(){
      leave()
      modal('加入联机街区',`<form id="connectRoom"><small>使用房主给你的 HTTPS 地址和玩家邀请码。其他来宾会看到你的名字、形象和联机位置。发言和合影会出现在所在地的公开动态中。仅加入你信任的服务器。</small>
        <label>服务器地址<input id="roomUrl" type="url" placeholder="https://…/v1/room" required autocomplete="off"></label>
        <label>玩家邀请码<input type="password" id="roomCode" autocomplete="off" required maxlength="256"></label>
        <small>房间时间由服务器决定。个人存档、私聊和模型密钥留在设备上。</small>
        <button class="primary">以 ${esc(player().name)} 加入</button></form>`)
      $('connectRoom').onsubmit=async e=>{
        e.preventDefault();e.stopPropagation()
        const button=e.target.querySelector('button')
        button.disabled=true
        let c
        try{
          const url=new URL($('roomUrl').value)
          if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error('请填写不含账号或参数的 HTTPS 地址')
          if(url.pathname==='/')url.pathname='/v1/room'
          c=connection={url:url.href,token:$('roomCode').value.trim()}
          const {name,look,coat}=player()
          const full=BayFaces.dress(look,coat)
          let r
          // 旧服明确拒绝协议字段才退回普通版型。网络失败、重名或邀请码错误不重试。
          const simple=BayFaces.basic({look:full,coat})
          const {frame,...withoutFrame}=full
          for(const variant of [{look:full,frames:1},{look:withoutFrame}]){
            try{
              r=await post(c,{action:'join',name,coat,fashion:1,...variant})
              if(!variant.frames&&frame!==undefined)c.original={look:full,coat}
              break
            }catch(err){
              if(c!==connection||err.status!==400||err.message!=='不接受这个字段')throw err
            }
          }
          if(!r)for(const style of [simple.look,BayFaces.previous(full),BayFaces.classic(full)]){
            try{
              r=await post(c,{action:'join',name,look:style,coat:simple.coat})
              c.original={look:full,coat}
              break
            }catch(err){
              if(c!==connection||style.iris===undefined||err.status!==400||err.message!=='角色外观无效')throw err
            }
          }
          if(typeof r.session!=='string'||!r.session||r.session.length>256)throw Error('无效会话')
          c.token=r.session;c.joined=true
          if(c!==connection){post(c,{action:'leave'}).catch(()=>{});return}
          try{room(c,r)}catch(err){leave();open();$('error').textContent=err.message}
        }catch(err){
          if(c===connection||!c){
            leave()
            $('error').textContent='无法加入。'+err.message
            button.disabled=false
          }
        }
      }
    }
    $('dialog').addEventListener('close',()=>{if(!$('dialog').open)leave()})
    window.addEventListener('pagehide',leave)
    return {leave,open}
  }
  root.BayPlaza=plaza
})(globalThis)
