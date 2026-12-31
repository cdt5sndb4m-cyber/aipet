// Family album. Public venues guide introductions without adding a
// stranger to the phone or disclosing anyone's current private address.
(function(root){
  'use strict'
  const E=BayWorld,C=E.circle,B=BayCatalog
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const name=(s,id)=>esc((s.roster[id]||B.characters[id]).name)
  const familyName=s=>s.sisters?'扇铺三姐妹':'小千家的来信'
  const face=id=>BayFolk.illustration(id,true)
  const heads=ids=>'<span class="familyHeads" aria-hidden="true">'+ids.map(face).join('')+'</span>'
  const post=s=>'<button type="button" class="familyPost" data-family>'+heads(C.sisterIds)+
    '<span><b>'+familyName(s)+'</b><small>'+(s.sisters?'看看三姐妹最近在哪儿':'小千千和小问问想来栖澜市')+'</small></span><i>›</i></button>'
  function hint(s,id){
    const p=s.roster[id],h=E.presence.hint(s,id)
    const place=E.city.sites[h.site].title
    return {site:h.site,where:place+' · '+(h.publicNow?'此刻在场':h.usual?'通常 '+E.clock(p.start)+'–'+E.clock(p.end):'常去')}
  }
  function family(s){
    const invite=!s.sisters,can=E.canWelcomeSisters(s)
    const rows=C.sisterIds.map((id,i)=>{
      const p=s.roster[id]||B.characters[id],known=E.presence.known(s,id)
      const here=s.actors[id]&&hint(s,id)
      const label=known?'查看近况':here?here.where:p.job
      const info='<span><b>'+C.sisterNames[i]+' · '+name(s,id)+'</b><small>'+esc(label)+'</small></span>'
      if(!here)return '<div>'+info+'</div>'
      const go=known?'data-person="'+id+'"':'data-site="'+here.site+'"'
      return '<button type="button" '+go+'>'+info+'<i>›</i></button>'
    }).join('')
    const welcome=invite?'<p>「二妹寄来一对扇穗，小妹画了整页的螺壳。信末才说，她们想搬来和我住得近些。哼，房子的事，我早就留意了。」</p>':
      '<p>「扇面归我，扇穗归二妹。那个把扇子举到海风里，一路跑去试它结不结实的，就是我小妹。」</p>'
    return '<article class="familyPage"><div class="familyPicture">'+C.sisterIds.map(id=>BayFolk.illustration(id)).join('')+
      '</div>'+welcome+'<div class="familyRoutes">'+rows+'</div>'+
      (invite?'<small>'+(can?'一次接两位妹妹入住。她们会各自工作和生活。见到本人、打过招呼后才能发私信。':
        s.player.look?'镇上要有两间空房，才能接两位妹妹来住。':'先创建自己的角色。')+'</small>'+
        '<button type="button" class="primary" data-welcome-sisters '+(can?'':'disabled')+'>接她们来住</button>':
        '<small>点一位姐妹，去她常去的地方找她。已经认识的朋友可以在手机上聊。</small>')+'</article>'
  }
  function link(s,id){
    const r=C.role(s,id)
    if(!r||!E.presence.known(s,id))return ''
    const close=C.links(s,id).filter(t=>!t.made).map(t=>t.id)
    return '<button type="button" class="familyPost" data-circle="'+id+'"><span><b>性格、家里和朋友</b><small>'+
      esc(r.trait)+'</small></span>'+heads(close)+'<i>›</i></button>'
  }
  function life(s,id){
    const r=C.role(s,id),rows=C.links(s,id)
    const tile='<div class="circleIntro"><b>'+esc(r.trait)+'</b><p>'+esc(r.intro)+'</p></div>'+
      '<section class="circleHome"><h3>说起家里</h3><p>'+esc(r.family)+'</p></section>'
    const familyLink=C.sisterIds.includes(id)?post(s):''
    const cards=rows.map(t=>{
      const p=s.roster[t.id],known=p&&E.presence.known(s,t.id),next=p&&!known?hint(s,t.id):null
      const go=known?'data-circle="'+t.id+'"':next?'data-site="'+next.site+'"':'data-family'
      const tip=known?'翻到她那页':next?next.where:'读读家信'
      const art=p?.custom?BayFitting.portrait(s,p,true):face(t.id)
      return '<button class="circleRow" type="button" '+go+'><span class="circleAvatar">'+art+'</span><span><b>'+
        esc(t.name)+'<em>'+t.label+'</em></b><span>'+esc(t.line)+'</span><small>'+esc(tip)+'　›</small></span></button>'
    }).join('')
    return '<article class="circlePage">'+tile+familyLink+
      (cards?'<h3>听她说起亲友</h3>'+cards:'<small>多出门走走，慢慢就有熟人了。</small>')+
      '<button class="primary" data-text-friend="'+id+'">给'+name(s,id)+'发消息</button></article>'
  }
  // Short form in a phone profile. Longer stories have their own page.
  function phone(s,id){
    const r=C.role(s,id)
    if(!r||!E.presence.known(s,id))return ''
    const ties=C.links(s,id).slice(0,3)
    return '<button type="button" class="phCircle" data-go="circle" data-id="'+id+'"><b>'+esc(r.trait)+'</b>'+
      '<span>'+(ties.length?ties.map(t=>t.label+' · '+esc(t.name)).join('　'):'家里和朋友')+'</span><i>›</i></button>'
  }
  function mount({state,modal,act,tick,render,notify,textFriend}){
    function show(id){
      const s=state()
      if(!E.presence.known(s,id))throw Error('请先当面打个招呼。')
      modal(name(s,id)+'的亲友录',life(s,id))
      document.getElementById('dialog').scrollTop=0
    }
    function letter(){
      const s=state()
      modal(familyName(s),family(s))
      document.getElementById('dialog').scrollTop=0
    }
    function click(el){
      const d=el.dataset
      if(d.family!==undefined)letter()
      else if(d.circle)show(d.circle)
      else if(d.welcomeSisters!==undefined){
        tick()
        const result=act('sisters')
        render();letter();notify(result)
      }else if(d.textFriend){
        document.getElementById('dialog').close()
        textFriend(d.textFriend)
      }else return false
      return true
    }
    return {click,show,letter}
  }
  root.BayCircleView={post,phone,link,mount}
})(globalThis)
