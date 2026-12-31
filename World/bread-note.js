// One answer on a page of the bakery notebook. The suggestion can
// influence the next unshaped dough. It never buys or reserves a meal.
(function(root){
  'use strict'
  const shop='boli92',baker='tangli',artist='kimi',special='辫子面包三明治'
  const name={crust:'脆边',crumb:'软心'}
  const want={crust:'先掰脆边',crumb:'先揪软心'}
  const method={crust:'把辫尾搓细，烤得脆一点',crumb:'把辫股编松，给中间多留一点空隙'}
  const note={crust:'我多留了一截辫尾，掰开会咔嚓一声。',crumb:'中间那股我没拉紧，手指一揪就能牵出一团云。'}
  function create(E){
    const room=E.city.sites[shop].rooms[0].key
    const atBench=(s,id)=>{
      const a=s.actors[id]
      return !!a&&!a.travel&&a.mode==='work'&&a.place==='cafe'&&s.now<a.finish
    }
    const here=s=>s.player.site===shop&&s.player.room===room&&!s.player.busy&&!s.player.trip&&E.open('cafe',s.now)
    const ready=s=>s.tailoring&&s.arrivals&&s.floor?.supply&&E.presence.known(s,baker)
    function canAnswer(s){
      if(!ready(s)||s.player.trip||s.player.busy)return false
      const p=s.player,a=s.actors[baker]
      return !!p.room&&p.room===E.presence.locate(s,baker).room&&
        ['work','rest','practice','eat'].includes(a.mode)&&E.presence.hint(s,baker).publicNow
    }
    const pliable=(s,r)=>!r?.batch||s.now<r.batch.start+6
    function attach(s){
      const r=s.player.breadCard,b=s.floor?.bake
      if(!r||r.batch||b?.start==null||s.now<b.start||s.now>=b.start+6||!atBench(s,baker))return
      r.batch={start:b.start,until:b.until}
    }
    // Only the piece whose till number is next can inherit the note.
    // Consecutive fresh loaves and a leftover share the same FIFO.
    function onShelf(s){
      const r=s.player.breadCard,store=s.stores.cafe
      return !!r?.number&&!r.sale&&store.sold+1===r.number&&store.stock>0
    }
    function sale(s,buyer){
      const r=s.player.breadCard
      if(!r?.number||r.sale||r.number!==s.stores.cafe.sold)return
      r.sale={buyer,at:s.now}
    }
    function cooked(s,number){
      const r=s.player.breadCard
      if(r?.batch?.until!==s.now||r.number)return
      r.number=number
      E.log(s,'bakeNote',[baker],'棠梨把写着「'+name[r.taste]+'」的纸条夹在了咖啡店的点心簿里。',{place:'cafe'})
      overlap(s)
    }
    // Four uninterrupted minutes of overlapping shifts. Even a sold
    // sandwich leaves a recipe. The artist can only use what she saw.
    function overlap(s){
      const r=s.player.breadCard
      if(!r?.number||r.drawing||r.ink||r.taken!=null||!atBench(s,baker)||!atBench(s,artist))return
      const end=s.now+4
      if(end>=Math.min(s.actors[baker].finish,s.actors[artist].finish))return
      r.drawing={start:s.now,end,model:onShelf(s)?'loaf':'recipe'}
      E.daily.schedule(s,end,'breadInk',artist)
    }
    function sign(s){
      const r=s.player.breadCard,d=r?.drawing
      if(!d||d.end!==s.now)return
      delete r.drawing
      if(r.taken!=null||!atBench(s,artist)||!atBench(s,baker))return
      r.ink={at:s.now,model:d.model}
      E.log(s,'breadInk',[baker,artist],'小月照着'+(d.model==='loaf'?'柜台上的那份面包':'棠梨留下的配方')+
        '，把一幅小画添在口感卡的空白处。',{place:'cafe'})
    }
    function apply(s,c){
      const p=s.player,r=p.breadCard
      if(!ready(s))throw Error('先当面认识棠梨吧。')
      if(c.step==='take'&&!here(s))throw Error('请在营业时来云端咖啡的点心台取卡。')
      if(c.room!==p.room||!p.room||c.rev!==(r?.rev||0))throw Error('这张口感卡刚变了，请重新看一眼。')
      if(c.step==='choose'){
        if(!canAnswer(s))throw Error('等能当面说话时，再告诉棠梨吧。')
        if(!pliable(s,r))throw Error('这盘面包已经定型了。')
        if(!['crust','crumb'].includes(c.taste)||c.taste===r?.taste)throw Error('请选一处想先掰开的地方。')
        const prior=!!r
        const card=p.breadCard={rev:(r?.rev||0)+1,told:s.now,taste:c.taste,site:p.site}
        attach(s)
        const words=name[card.taste]
        E.log(s,'firstBite',[baker],E.presence.callName(p)+'告诉棠梨，吃面包想'+want[card.taste]+'。',{site:p.site})
        return (prior?'我把上一笔划掉了。':'写下来了，'+words+'。')+
          (card.batch?'这盘还来得及，':'等我下次有面团，')+'我试试'+method[card.taste]+'。'
      }
      if(c.step==='take'&&c.taste===undefined){
        if(!r?.number)throw Error('这盘面包还没出炉。')
        if(r.taken!=null)throw Error('口感卡已经收在手账里了。')
        if(r.drawing)throw Error('等笔尖离开纸再拿吧。')
        r.rev++
        r.taken=s.now
        return '收好了。以后可以在手账里翻开这张口感卡。'
      }
      throw Error('没有这项面包手册操作。')
    }
    function view(s){
      if(!ready(s))return null
      const r=s.player.breadCard
      const canChoose=canAnswer(s)&&pliable(s,r)
      if(!r&&!canChoose)return null
      const b=r?.batch
      const stage=!r?'ask':r.taken!=null?'kept':r.ink?'signed':r.drawing?'drawing':
        r.number?'ready':!b?'next':s.now<b.start+6?'mix':s.now<b.start+10?'braid':
        s.now<b.until-12?'proof':s.now<b.until-2?'oven':'plate'
      return {stage,rev:r?.rev||0,canChoose,here:here(s),shelf:onShelf(s),
        canTake:!!r?.number&&r.taken==null&&!r.drawing&&here(s)}
    }
    function memory(s,id){
      const r=s.player.breadCard
      if(!r||id!==baker&&id!==artist)return null
      if(id===artist){
        if(!r.ink)return null
        return {detail:name[r.taste],drew:E.stamp(r.ink.at),model:r.ink.model==='loaf'?'柜台上的面包':'棠梨留下的配方'}
      }
      const b=r.batch
      return {first:want[r.taste],told:E.stamp(r.told),method:method[r.taste],
        ...(b?{mixed:E.stamp(b.start),...(r.number?{baked:E.stamp(b.until)}:{due:E.stamp(b.until)})}:{}),
        ...(r.ink?{drawing:E.stamp(r.ink.at)}:{})}
    }
    function reply(s,id,text){
      const r=s.player.breadCard
      if(!r||!/口感卡|脆边|软心|面包|辫尾|第一口|我喜欢吃哪|记得我喜欢/.test(text))return ''
      if(id===artist&&r.ink)return r.ink.model==='loaf'?
        '我画的时候，它还摆在柜台上呢。我在你说想先掰的'+name[r.taste]+'那里，点了一颗星。':
        '那份面包没在柜台上。我借了棠梨的配方，给你喜欢的'+name[r.taste]+'点了颗星。'
      if(id!==baker)return ''
      const first='你说要'+want[r.taste]+'。'
      if(!r.batch)return first+'下一盘还没开始，我会试试'+method[r.taste]+'。'
      if(!r.number)return first+'我这次想'+method[r.taste]+'。顺利的话，'+E.clock(r.batch.until)+' 就出炉。'
      if(r.ink&&/小月|画|口感卡/.test(text))return '小月拿笔的时候，我还怕没给她留够地方。她给'+name[r.taste]+'点了颗星。'
      return first+note[r.taste]
    }
    return {shop,room,baker,artist,special,name,want,method,note,atBench,canAnswer,attach,onShelf,
      sale,cooked,overlap,sign,apply,view,memory,reply}
  }
  if(typeof module==='object')module.exports=create
  else root.createBreadNote=create
})(globalThis)
