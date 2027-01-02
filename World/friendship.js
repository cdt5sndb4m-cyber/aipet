// A three-way introduction is a single, ordinary encounter. There is no
// private-message lookup here. Both people can keep or decline the offer
// and the weekly planner decides whether they meet a second time.
(function(root){
  'use strict'
  const pages=typeof module==='object'?require('./work-pages'):root.BayWorkPages
  const paired=e=>e.kind==='play'||e.kind==='talk'||e.kind==='review'
  function last(items,match){
    for(let i=items.length-1;i>=0;i--)if(match(items[i]))return items[i]
  }
  const length=e=>e.kind==='review'?20:3
  function active(s,id){
    const a=s.actors[id]
    if(!a||a.travel||a.place==='home'||!s.timeline)return null
    const e=last(a.memory,paired)
    if(!e||e.time>s.now||s.now-e.time>=length(e)||a.place!==e.place)return null
    const peer=e.who.find(k=>k!==id),b=s.actors[peer]
    if(!b||b.travel||b.place!==a.place||last(b.memory,paired)?.id!==e.id)return null
    const free=p=>e.kind==='review'?p.mode==='review':
      ['rest','practice'].includes(p.mode)||e.opening&&s.player.busy?.kind==='attend'&&
        s.player.busy.id===p.id&&p.mode==='together'
    return free(a)&&free(b)?e:null
  }
  function create(E,catalog,connect){
    const P=E.presence,C=E.city,{pair,stamp}=E
    const location=e=>C.sites[C.venues[e.place]]?.title||catalog.places[e.place].name
    const when=e=>stamp(e.time)+'，'+location(e)
    // A bounded index reconstructed from actual public events. In
    // particular, an existing bond is not proof of *how* two people met.
    function remember(s,e){
      if(!s.timeline||e.who.length!==2||e.kind!=='meet'&&!paired(e)||e.place==='home'||!C.venues[e.place])return
      const key=pair(...e.who)
      const row=((s.links??={})[key]??={})
      if(e.kind==='meet'){
        if(!s.bonds[key]&&!row.first&&(e.opening||!E.circle.tied(...e.who)))row.first=e
        return
      }
      // Only public appearance and the two drawings already on the table
      // belong in a recollection. Never keep an actor or dresser reference.
      if(s.dressers)e.outfits=e.who.map(id=>{
        const look=E.dressing.current(s,id)
        return {suit:{...look.suit},uniform:look.uniform}
      })
      if(e.opening)row.introduction=e
      if(e.kind==='review'){
        e.drafts=e.who.map(id=>{
          const a=s.actors[id],theme=a.template||id,plan=E.week.plans[theme],route=a.project?.route??null
          return {theme,title:plan[3][route]?.[0]||plan[1],route,note:pages.note(theme,route)}
        })
        const [one,two]=e.drafts
        const title=d=>d.route==null?'这张练习稿':'《'+d.title+'》'
        const [first,second]=e.who
        const ask=first==='qianqian'?'我把纸边压平了。能翻翻你的'+title(two)+'吗？':
          first==='wenwen'?'快给我看看你的'+title(two)+'！我能先猜猜吗？':'想看看你的'+title(two)+'。'
        const offer=second==='qianqian'?'给，沿折痕打开。我也看看你的'+title(one)+'。':
          second==='wenwen'?'给你！那你的'+title(one)+'里藏着什么呀？':'给。我也想翻翻你的'+title(one)+'。'
        e.lines=[ask,offer,two.note,one.note]
        row.review=e
      }
      row.latest=e
    }
    const present=(s,id,room)=>{
      const a=s.actors[id]
      return a&&P.known(s,id)&&!a.travel&&a.place!=='home'&&E.open(a.place,s.now)&&
        C.roomFor(s,id,a.place).key===room
    }
    function interest(s,a){
      const p=s.player,name=s.roster[a.id].name
      const meeting=p.busy?.kind==='attend'&&p.busy.id===a.id&&a.mode==='together'
      if(!meeting&&!['practice','rest'].includes(a.mode)||E.daily.actor(s,a).task)return null
      if(a.next-s.now<3||!E.open(a.place,s.now+2))return null
      if(a.memory.some(e=>paired(e)&&s.now-e.time<length(e)))return null
      if(meeting&&a.next-s.now>7)return {name,wait:a.next-7,why:'再陪我单独坐一会儿吧。'}
      const {energy,hunger}=E.needs(s,a)
      if(energy<16||a.missedFood)return {name,why:a.missedFood?'我还没吃上饭，得先走了。':'有点累了，改天再认识吧。'}
      if(hunger>=85)return {name,short:'我待会儿要去吃饭。说几句倒是来得及。'}
      if(energy<25)return {name,short:'今天有点累，打个招呼就好。'}
      if(a.mode==='practice'&&a.next-s.now<=5)return {name,short:'我快收笔了。可以说句话。'}
      return {name}
    }
    function propose(s,id,other){
      const p=s.player
      if(!s.tailoring||!s.timeline||p.trip||!p.room||!p.look||
        p.busy&&(p.busy.kind!=='attend'||![id,other].includes(p.busy.id))||
        !s.ids.includes(id)||!s.ids.includes(other)||id===other)return null
      if(!present(s,id,p.room)||!present(s,other,p.room))return null
      const a=s.actors[id],b=s.actors[other]
      if(a.place!==b.place||C.venues[a.place]!==p.site)return null
      const key=pair(id,other)
      if(s.bonds[key]||a.met.includes(b.id)||b.met.includes(a.id))return null
      const each=[interest(s,a),interest(s,b)]
      if(each.some(q=>!q))return null
      const no=each.find(q=>q.why)
      const intro={id,other,room:p.room,until:Math.min(a.next,b.next),options:[]}
      if(no)return {...intro,why:no.name+'　'+no.why,wait:no.wait}
      const wants=each.find(q=>q.short)
      if(wants)intro.note=wants.name+'　'+wants.short
      const steps=key==='chengxi/wandeng'&&a.place==='pier'
      intro.options.push(steps?{key:'steps',say:'天黑了，还认得出哪一级台阶吗？'}:
        {key:'work',say:'你们收工以后，各自在忙什么呀？'})
      if(!wants)intro.options.push({key:'round',say:'猜一拳？输了的先开口。'})
      return intro
    }
    function introduce(s,{id,other,opening,room,ms=0}){
      if(!Number.isInteger(ms)||ms<0||ms>=60000)throw Error('开场的时间无效。')
      const q=propose(s,id,other)
      if(!q||q.room!==room)throw Error('要两位都认识、同在一个公共场所，也正好有空。')
      if(q.why)throw Error(q.why)
      const option=q.options.find(o=>o.key===opening)
      if(!option)throw Error('现在不适合这样开场，先听听她们的意思。')
      const a=s.actors[id],b=s.actors[other]
      connect(s,a,b,{opening,invitation:option.say,ms})
      return s.roster[id].name+'和'+s.roster[other].name+'聊起来了。'
    }
    function here(s,room){
      const p=s.player
      if(!s.tailoring||!p.look||p.room!==room||p.trip||p.busy&&p.busy.kind!=='attend')return null
      const ids=s.ids.filter(id=>present(s,id,room))
      if(ids.length<2)return null
      if(p.busy)ids.sort((a,b)=>Number(b===p.busy.id)-Number(a===p.busy.id))
      const wants=[]
      for(let i=0;i<ids.length;i++){
        const id=ids[i]
        if(p.busy&&p.busy.id!==id)continue
        const event=active(s,id)
        if(event&&event.who.every(k=>ids.includes(k)))return {id,other:event.who.find(k=>k!==id),event}
        for(const other of ids.slice(i+1)){
          // Do not offer to introduce old friends. Previously recorded
          // introductions still replay through propose() exactly as issued.
          if(E.circle.tied(id,other))continue
          const q=propose(s,id,other)
          if(q)wants.push(q)
        }
      }
      const proposed=wants.find(q=>!q.why)||wants[0]
      if(proposed)return proposed
      if(p.busy){
        const id=p.busy.id,a=s.actors[id],shared=last(a.memory,paired)
        const other=shared?.who.find(k=>k!==id)
        return shared&&shared.place===a.place&&ids.includes(other)&&s.now-shared.time<=15?{id,other,shared}:null
      }
      for(const id of ids){
        if(!interest(s,s.actors[id]))continue
        for(const other of ids){
          if(id===other||!interest(s,s.actors[other]))continue
          const row=s.links?.[pair(id,other)]
          if(row?.latest&&!active(s,other))return {id,other,shared:row.latest}
        }
      }
      return null
    }
    const fact=(s,e)=>e.who.map((id,i)=>s.roster[id].name+'出'+E.social.hands[e.hands[i]]).join('，')+
      (e.winner?'。'+s.roster[e.winner].name+'赢了。':'。平手。')
    function answer(s,id,other,topic,e){
      if(id===other||!s.ids.includes(id)||!s.ids.includes(other)||!P.known(s,id)||!P.known(s,other))return ''
      if(topic==='first'&&E.circle.tied(id,other)){
        const story=E.circle.first(s,id,other)
        if(story)return story
      }
      const row=s.links?.[pair(id,other)]
      if(!row)return ''
      const first=row.first,peer=s.roster[other].name
      if(topic==='first'){
        if(!first)return '我和'+peer+'早就认识了。头一回在哪儿碰上的，倒记不清了。'
        if(first.introducedBy)return when(first)+'。是'+s.roster[first.introducedBy].name+'介绍我和'+peer+'认识的。'
        const details=first.opening==='steps'?'你问天黑后还数不数得清石阶。':first.opening==='round'?'你提议我们先猜一拳。':''
        return when(first)+'。'+(first.opening?'是你介绍我和'+peer+'认识的呀。'+details:'我和'+peer+'在那里第一次聊上了。')
      }
      if(!e||!e.who.includes(id)||!e.who.includes(other))return ''
      if(topic==='earlier'&&e.previous)return when(e.previous)+'。'+fact(s,e.previous)
      if(topic==='round'&&e.hands)return when(e)+'。'+fact(s,e)
      if(topic==='draft'&&e.kind==='review')return '两本呀。'+when(e)+'，我和'+peer+'把自己的草稿换着看了一遍。'
      if(topic==='after'){
        const later=[row.review,row.latest].filter(q=>q&&q.id>e.id&&q.source!==e.id)
        const last=later[0]
        if(!last)return ''
        if(last.hands){
          const hand=last.hands[last.who.indexOf(id)],theirs=last.hands[last.who.indexOf(other)]
          return when(last)+'。我出'+E.social.hands[hand]+'，'+peer+'出'+E.social.hands[theirs]+'。'+
            (last.winner===id?'这回我赢了。':last.winner?'她赢了。':'打了个平手。')
        }
        return last.kind==='review'?when(last)+'。我和'+peer+'各带了一本草稿，换着看了看。':when(last)+'。我又碰到'+peer+'了。'
      }
      return ''
    }
    function reply(s,a,text){
      if(!s.timeline||!P.known(s,a.id))return ''
      const names=s.ids.filter(k=>k!==a.id&&text.includes(s.roster[k].name))
        .sort((a,b)=>s.roster[b].name.length-s.roster[a].name.length)
      const recent=last(a.memory,paired)
      const other=names[0]||(/你们|你俩|你说的上回/.test(text)&&recent?.who.find(id=>id!==a.id))
      const about=/怎么认识|初次见|第一次见|谁介绍|上回.*哪|上一局|上次.*哪.*局|猜拳|谁赢|谁输|出[的了]什么|一起画|看过.*稿|互看.*稿|后来|之后又|再见过/
      if(!other||!about.test(text))return ''
      if(!P.known(s,other))return '等你们当面认识了，我再慢慢讲那天的事吧。'
      const row=s.links?.[pair(a.id,other)]
      if(/怎么认识|初次见|第一次见|谁介绍/.test(text)){
        const fact=answer(s,a.id,other,'first')
        return fact||(s.bonds[pair(a.id,other)]?'我们认识有一阵了，头一回的事我记不清了。':'我还没和'+s.roster[other].name+'说过话呢。')
      }
      if(s.network&&/猜拳|谁赢|谁输|出[的了]什么/.test(text)&&!/上一局|上次.*哪.*局/.test(text)){
        const round=last(a.memory,e=>e.hands&&e.who.includes(other)&&(e.kind==='play'||e.kind==='joint'))
        if(round?.kind==='joint')return stamp(round.time)+'，'+catalog.places[round.place].name+'。联谊那局我出了'+E.social.hands[round.hands[round.who.indexOf(a.id)]]+'，'+
          s.roster[other].name+'出了'+E.social.hands[round.hands[round.who.indexOf(other)]]+'。'+round.result
      }
      if(!row)return s.bonds[pair(a.id,other)]?'我记不清我俩那回具体做了什么。':'我们还没说过话呢。'
      if(/上回.*哪|上一局|上次.*哪.*局/.test(text))return answer(s,a.id,other,'earlier',row.latest)||'我记不清再往前那局了。'
      if(/猜拳|谁赢|谁输|出[的了]什么/.test(text)){
        const game=last(a.memory,e=>e.kind==='play'&&e.who.includes(other))
        return game?answer(s,a.id,other,'round',game):'最近没和'+s.roster[other].name+'猜过拳。'
      }
      if(/一起画|看过.*稿|互看.*稿/.test(text)){
        if(row.review)return answer(s,a.id,other,'draft',row.review)
        return a.visit?.id===other?'约好了'+stamp(a.visit.at)+'一起看，还没到那天呢。':'我俩还没交换过草稿。'
      }
      if(/后来|之后又|再见过/.test(text)&&row.first)return answer(s,a.id,other,'after',row.first)||'那次说完话就各忙各的了。'
      return ''
    }
    function imprint(s,id,piece){
      const e=piece?.exchange
      if(!e?.drafts||!P.known(s,id))return null
      const i=e.who.indexOf(id)
      if(i<0)return null
      const other=e.who[1-i],draft=e.drafts[i]
      if(!P.known(s,other)||piece.review!==other)return null
      return {reader:s.roster[other].name,when:stamp(e.time),place:location(e),note:draft.note,
        title:draft.route==null?null:draft.title}
    }
    function lastWork(s,id){
      const a=s.actors[id],piece=a.album?.at(-1)
      if(!piece||!s.timeline||!P.known(s,id))return null
      const margin=imprint(s,id,piece)
      return {title:piece.title,finished:stamp(piece.time),reveal:piece.reveal,playerSuggested:!!piece.suggested,
        detail:pages.plate(a.template||id,piece.route)?.detail,...(margin?{margin}:{})}
    }
    function comment(s,a,text){
      if(!s.timeline||!P.known(s,a.id)||!a.album)return ''
      const detail=/藏在|找到了|小细节|哪里特别|画里的|看哪里|圈出来|留意哪/
      const notes=/提了什么|改了什么|怎么改|给.*意见|谁.*建议|页边|批注|谁.*看过/
      if(!detail.test(text)&&!notes.test(text))return ''
      const named=last(a.album,p=>text.includes(p.title))
      if(!named&&!/你.*(?:新作|最近.*作品|上一本)|这本.*(?:页边|意见)/.test(text))return ''
      const piece=named||a.album.at(-1)
      if(!piece)return ''
      if(notes.test(text)){
        const mark=imprint(s,a.id,piece)
        if(mark)return '那天在'+mark.place+'，'+mark.reader+'说过这样一句话，“'+mark.note+'” '+piece.reveal
        return !piece.review?'《'+piece.title+'》是我自己做完的。'+piece.reveal:'下次有机会，介绍你们认识。'
      }
      return pages.plate(a.template||a.id,piece.route)?.detail||piece.reveal
    }
    function memory(s,id){
      const notes=[]
      for(const other of s.ids){
        const row=s.links?.[pair(id,other)]
        if(!row?.first?.opening||!P.known(s,other))continue
        const last=row.latest
        notes.push({with:s.roster[other].name,first:when(row.first),question:row.first.invitation,
          ...(last&&last.source!==row.first.id?{later:when(last)+'。'+last.text}:{}),
          time:last?.time??row.first.time})
      }
      return notes.sort((a,b)=>b.time-a.time).slice(0,3).map(({time,...r})=>r)
    }
    return {introduce,here,propose,active,remember,answer,reply,memory,imprint,lastWork,comment,location,length}
  }
  create.active=active
  if(typeof module==='object')module.exports=create
  else root.createBayFriendship=create
})(globalThis)
