(function(root){
  'use strict'
  const C=BayCity,V=BayView,E=BayWorld,B=BayCatalog
  const $=id=>document.getElementById(id)
  const siteButton=b=>`<button data-site="${b.id}">${b.title}<small>${b.address}</small></button>`
  const roadIndex=query=>C.streets.map(r=>{
    const list=r.sites.map(k=>C.sites[k]).filter(b=>
      !query||[r.name,r.block,b.title,b.address,...b.rooms.map(x=>x.door)].join(' ').includes(query))
    return list.length?`<details ${query?'open':''}><summary>${r.name}　·　${r.block}</summary><p>${r.note}</p><div class="address-grid">${list.map(siteButton).join('')}</div></details>`:''
  }).join('')||'<small>没有找到门牌。</small>'
  function streets({state,modal,act,choose,notice,esc,afterTravel}){
    const rain=()=>E.weather(state())==='雨'
    function directory(){
      modal('海湾街道',`<input type="search" id="finder" placeholder="查街道、门牌或店名" aria-label="查门牌"><div id="roadIndex" class="street-index">${roadIndex('')}</div>`)
      $('finder').oninput=()=>{$('roadIndex').innerHTML=roadIndex($('finder').value.trim())}
    }
    function inside(b,key){
      const s=state(), room=C.doors[key]||b.rooms[0]
      const live=s.ids.filter(id=>{
        const a=s.actors[id]
        return !a.travel && C.roomFor(s,id,a.place).key===room.key
      })
      const crew=C.staff.filter(n=>{
        const st=C.status(n,s.now,rain())
        return st.mode==='work'?n.site===b.id:st.mode==='home'&&n.homeRoom.key===room.key
      })
      const present=live.map(id=>`<button data-person="${id}">${V.sprite(s.roster[id],s.actors[id].mode)}<b>${s.roster[id].name}</b></button>`).join('')+
        crew.map(n=>`<button data-npc="${n.id}">${V.citizen(n)}<b>${n.name}</b></button>`).join('')
      const desc=live.map(id=>s.roster[id].name+' · '+s.actors[id].reason).concat(crew.map(n=>n.name+' · '+C.status(n,s.now,rain()).label))
      return `<div class="room ${b.kind}"><div class="window ${s.now%1440<360||s.now%1440>1140?'dark':''}"></div><div class="rack"></div><div class="desk"></div><div class="present">${present}</div></div>
        <small>${desc.join('　')||'当前没有人在这里。'}</small>`
    }
    function task(p){
      if(!p.errand)return ''
      const site=C.sites[p.errand.site], loaded=p.errand.loaded
      const dest=loaded?site:C.sites.xingang70
      return `<div class="prom"><strong>给${site.title}补货 · 5 金币</strong>
        <small>${loaded?'已领货，营业时交给店员':'去新港路 70 号仓库领货 · 06:00–23:00'}</small>
        <button data-site="${dest.id}">查看${dest.title}</button></div>`
    }
    function visit(ref,key,receipt=''){
      const s=state(), b=C.sites[ref], room=C.doors[key]||b.rooms[0]
      const roomName=r=>{
        const occupant=C.occupied(s,r.key)
        return occupant?s.roster[occupant].name+'家':r.title
      }
      V.focus(b,true)
      const offer=E.counter(s,ref), path=C.route(s.player.site,ref)
      const minutes=C.duration(path,rain())
      const route=Array.from(new Set(path.points.map(p=>p.street).filter(Boolean))).join(' → ')
      const person=C.occupied(s,room.key)
      const list=b.rooms.map(r=>`<option value="${r.key}" ${r.key===room.key?'selected':''}>${C.roomLabel(r)} · ${roomName(r)}</option>`).join('')
      const checkout=offer?`<div class="prom"><div class="detail"><strong>${offer.item} · ${offer.price} 金币</strong><span>余 ${offer.stock} 份</span></div>
        ${offer.staff?`<button data-npc="${offer.staff.id}">${offer.staff.name} 当班 · 打个招呼</button>`:'<small>已打烊，下个班次再来吧。</small>'}
        <small>累计营业额 ${offer.sales} · 你的零钱 ${s.player.cash}</small>
        ${!minutes&&offer.staff?`<button data-buy="${ref}" class="primary">买一份</button>`:''}</div>`:''
      const job=s.player.errand
      const canAccept=offer?.staff && b.place && offer.stock<=2 && !job && s.player.lastDelivery!==E.day(s.now)
      const action=canAccept?['acceptJob','接下补货委托 · 5 金币']:
        job && ref==='xingang70' && !job.loaded?['collect','领取店铺货物']:
        job?.loaded && ref===job.site?['deliver','交给店员 · 领取 5 金币']:null
      const request=action&&!minutes?`<button data-job="${action[0]}" data-ref="${ref}" class="primary">${action[1]}</button>`:''
      const travel=minutes?`<small>${route} · 约 ${path.meters} 米</small><button data-go="${ref}" class="primary">走到这里 · ${minutes} 分钟</button>`:'<small>你现在就在这里。</small>'
      const personInfo=person?`<button data-person="${person}">找${s.roster[person].name} · ${E.location(s,person)}</button>`:
        room.kind==='vacant'?`<button data-vacant="${room.key}">安排一位新居民入住</button>`:''
      modal(b.title,`<small>${C.roads[b.road].block} · ${b.address}</small>
        <select id="door" aria-label="楼层和房号">${list}</select>${inside(b,room.key)}
        <p>${person && room.kind==='vacant'?esc(s.roster[person].bio)||'新搬来的邻居。':room.detail}</p>
        ${receipt?'<strong>'+receipt+'</strong>':''}${travel}${request}${checkout}${personInfo}${!request?task(s.player):""}
        <div class="actions"><button data-action="directory">其他街道</button><button data-action="bag">我的口袋</button></div>`)
      $('door').onchange=e=>visit(ref,e.target.value)
    }
    function neighbors(){
      const s=state()
      const list=C.staff.map(n=>{
        const st=C.status(n,s.now,rain())
        return `<button data-npc="${n.id}" class="entry-row">${V.citizen(n)}<span>${n.name} · ${C.sites[n.site].title}<small>${st.label}　${E.clock(n.start)}–${E.clock(n.end)}</small></span></button>`
      })
      modal('街坊与店员','<small>按班次开店，店员也有住处和通勤路线。</small><div class="street-index">'+list.join('')+'</div>')
    }
    function npc(id){
      const s=state(),n=C.staff.find(n=>n.id===id),st=C.status(n,s.now,rain()),ref=n.site
      const b=C.sites[ref], sale=E.counter(s,ref)
      const line=st.mode==='work'?(sale.stock?'今天还有 '+sale.stock+' 份'+sale.item+'，一份 '+sale.price+' 金币。':'今天已经卖完啦。'):
        st.mode==='home'?'我下班了。想找我可以等到 '+E.clock(n.start)+' 再来店里。':'我在'+st.point.street+'，还在路上。'
      V.focus(st.point||C.sites[st.site],true)
      modal(n.name,`<div class="entry-row">${V.citizen(n)}<span>${b.title} · ${st.label}<small>${E.clock(n.start)}–${E.clock(n.end)} · ${b.address}</small></span></div>
        <p>“${line}”</p><button data-site="${ref}" class="primary">去店里看看</button>
        <button data-room="${n.homeRoom.key}">住处 · ${C.address(n.homeRoom)}</button>
        <button data-action="neighbors">全部街坊</button>`)
    }
    function bag(){
      const p=state().player
      modal('我的口袋',`<h2>${p.cash} 金币</h2>${task(p)}<small>当前位置 · ${C.sites[p.site].address}。从地图点进商店，步行到店后可以向当班店员买东西。</small>
        <div class="street-index">${p.items.slice().reverse().map(x=>`<button data-site="${x.site}" class="entry-row"><span>${x.item} · ${x.price} 金币<small>${E.stamp(x.time)} · ${x.clerk} · ${C.sites[x.site].title}</small></span></button>`).join('')||'还没有购物记录。'}</div><button data-action="directory">去逛街</button>`)
    }
    function newcomer(key){
      const s=state(),free=C.vacancies.filter(k=>!C.occupied(s,k))
      const options=fn=>B.ids.map(k=>`<option value="${k}">${fn(B.roster[k])}</option>`).join('')
      if(!free.length)return modal('新居民','<p>现有公寓都住满了。</p>')
      modal('新居民入住',`<form id="settle" class="guest">
        <div class="guest-preview"><img alt="形象预览" id="preview"><label>名字<input id="fullName" required maxlength="10" placeholder="例如 小禾"></label></div>
        <div class="address-grid"><label>形象<select id="modelId">${options(p=>p.name+'款')}</select></label>
        <label>配色<select id="tint">${[0,45,105,180,250,310].map((n,i)=>`<option value="${n}">${['原色','杏黄','青柠','海蓝','紫藤','蔷薇'][i]}</option>`).join('')}</select></label></div>
        <label>自带立绘（可选，优先使用透明全身图）<input id="portrait" type="file" accept="image/png,image/jpeg,image/webp"></label>
        <label>住址<select id="homeKey">${free.map(k=>`<option value="${k}" ${k===key?'selected':''}>${C.address(C.doors[k])}</option>`).join('')}</select></label>
        <label>职业与作息<select id="job">${options(p=>p.job+' · '+E.clock(p.start)+'–'+E.clock(p.end))}</select></label>
        <label>爱好与周计划<select id="hobby">${options(p=>p.goal+' · '+E.week.plans[p.id][1])}</select></label>
        <label>角色设定<textarea id="bio" rows="2" maxlength="180" placeholder="性格、说话习惯、人物背景"></textarea></label>
        <small>立绘会缩小保存在本机，和角色设定一起随存档导出。使用模型私聊时会发送设定，图片留在本机。</small>
        <button class="primary">确认入住</button></form>`)
      function preview(){
        if($('portrait').dataset.url)return
        $('preview').src=$('modelId').value+'_idle.png'
        $('preview').style.filter='hue-rotate('+$('tint').value+'deg)'
      }
      $('portrait').onchange=async event=>{
        const field=event.target, file=field.files[0], form=$('settle'), submit=form.querySelector('.primary')
        const err=$('error')
        err.textContent='';delete field.dataset.url
        $('tint').disabled=$('modelId').disabled=false
        preview()
        if(!file)return
        submit.disabled=true;field.disabled=true
        try{
          if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024) throw Error()
          const src=await new Promise((resolve,reject)=>{
            const reader=new FileReader()
            reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)
          })
          const img=new Image();img.src=src;await img.decode()
          if(!form.isConnected)return
          const canvas=document.createElement('canvas')
          for(const size of [256,192,144,108]){
            const scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight))
            canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
            canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
            canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
            const data=canvas.toDataURL('image/png')
            if(data.length<72000 && data.startsWith('data:image/png;base64,')){
              field.dataset.url=data
              $('preview').src=data;$('preview').style.filter=''
              $('tint').disabled=$('modelId').disabled=true
              return
            }
          }
          throw Error()
        }catch{
          err.textContent='图片无法读取，请选择 8 MB 以内的 PNG、JPEG 或 WebP。'
          field.value=''
        }finally{submit.disabled=false;field.disabled=false}
      }
      $('modelId').onchange=$('tint').onchange=preview
      preview()
    }
    function settle(){
      const id=act('moveIn',{name:$('fullName').value.trim(),model:$('modelId').value,tint:Number($('tint').value),
        home:$('homeKey').value,job:$('job').value,template:$('hobby').value,bio:$('bio').value.trim(),picture:$('portrait').dataset.url})
      choose(id);notice('新居民已入住')
    }
    function click(d){
      if(d.site)visit(d.site)
      else if(d.room)visit(C.doors[d.room].site,d.room)
      else if(d.map)V.control(d.map,state(),d.selected)
      else if(d.npc)npc(d.npc)
      else if(d.vacant)newcomer(d.vacant)
      else if(d.job){
        const line=act(d.job,{site:d.ref})
        afterTravel();visit(d.ref,null,line)
      }
      else if(d.go||d.buy){
        const ref=d.go||d.buy
        const line=act(d.go?'go':'purchase',{site:ref})
        afterTravel();visit(ref,null,line)
      } else return false
      return true
    }
    return {directory,newcomer,neighbors,bag,click,settle}
  }
  root.BayStreets=streets
})(globalThis)
