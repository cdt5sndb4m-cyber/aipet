// A reader can follow up only on the public story she actually commented on.
// Keep the cause separate from the later meeting. No reward for an intention.
(function(root){
  'use strict'
  const interests={
    play:['猜拳','切磋一局','一起猜拳',['出拳前能先数三下吗？','好，你来数！']],
    pages:['创作','聊聊作品','一起聊创作',['你是从哪一笔开始想的？','咱们从标题聊起吧。']],
    walk:['散步','出去走走','结伴散步',['咱们挑条平时少走的路吧。','好，慢慢走，不赶时间。']]
  }
  const styles={
    shen:['walk','我喜欢两个人慢慢走，顺带想想晚饭。'],
    grok:['play','一说比试，我就想挽袖子！'],
    qwen:['pages','有点想把别人的故事画成连环画了。'],
    gemini:['pages','好想知道换个角度会是什么样子。'],
    claude:['pages','值得夹枚书签，等碰面再细聊。'],
    gpt:['play','我想看看连着两局会不会出同一手。'],
    kimi:['walk','……能找个人安静地走一段就好了。'],
    glm:['play','猜别人下一手，比做题还难吧？'],
    doubao:['play','这么好玩的事，可别让我只看花絮！'],
    chengxi:['walk','想沿着岸边，听人慢慢说。'],
    tangli:['walk','一边走一边聊，灵感也会发起来。'],
    wandeng:['walk','想看看平时匆匆走过的那段路。'],
    yuanbao:['walk','偶尔也想两手空空地走一趟！'],
    wenxin:['pages','我好奇那一页念出来的节奏。'],
    qianqian:['pages','好想听听一张纸能装下多少故事。'],
    wenwen:['play','要是我也能上场，就能多观察一双手！']
  }
  const topic=kind=>kind==='play'?'play':['review','album'].includes(kind)?'pages':'walk'
  function create(E,B,walk){
    const {day,DAY,set,stamp,pair}=E
    const enabled=s=>s.influence?.active&&s.chatter?.active
    const pending=q=>q.stage==='idea'||q.stage==='invited'
    const spot=q=>B.places[q.place].name
    const find=(s,key)=>s.influence?.book.find(q=>q.source===key)
    function close(s,q,reason){
      q.stage='closed'
      q.closed=s.now
      q.reason=reason
    }
    function cancel(s){
      for(const q of s.influence.book){
        if(pending(q))close(s,q,'计划暂停了，这次没有成行。')
        delete q.publish
      }
    }
    function toggle(s,on){
      const k=s.influence??={book:[],tastes:{},last:{},next:s.now}
      k.active=on
      if(!on)cancel(s)
      return on?'朋友会留心读到的故事，找机会约作者见面。':'暂停新计划，已经出发的朋友会走完这一趟。'
    }
    // An impression fades in game days. Going together reinforces it.
    function interest(s,id,kind){
      const t=s.influence.tastes[id]?.[kind]
      return t?Math.max(0,t.level-Math.floor((day(s.now)-day(t.at))/7)):0
    }
    function learn(s,id,kind){
      const tastes=s.influence.tastes[id]??={}
      tastes[kind]={at:s.now,level:Math.min(3,interest(s,id,kind)+1)}
    }
    function weight(s,id,p){
      const kind=topic(p.fact.kind)
      return (styles[id][0]===kind?1:0)+interest(s,id,kind)
    }
    function read(s,p,line){
      const k=s.influence,id=line.id,peer=p.author
      if(!enabled(s)||line.time!==s.now||p.lines.at(-1)!==line||p.fact.ids.includes(id)||
        p.time>=s.now||find(s,p.key)||!styles[id]||!styles[peer])return
      const f=p.fact,kind=topic(f.kind),prior=interest(s,id,kind)
      const title=f.kind==='album'?f.title:f.kind==='review'?f.titles[f.ids.indexOf(peer)]:null
      const about=title?'《'+title+'》':f.kind==='play'?'那局猜拳':f.kind==='late'?'晚收工的事':
        f.kind==='birthday'?'过生日的事':f.kind==='anniversary'?'相识纪念日':'久别重逢的事'
      const ids=[id,peer],match=styles[id][0]===kind
      const place=kind==='pages'?'books':kind==='play'?'plaza':'pier'
      const q={source:p.key,ids,seen:s.now,kind,about,place,prior,stage:'idea',
        due:s.now+(match||prior?35:180),until:s.now+5*DAY}
      learn(s,id,kind)
      k.book.unshift(q)
      // Reader cooldown is six days per resident. Never evict a live plan.
      if(k.book.length>48)k.book.splice(k.book.findLastIndex(x=>!pending(x)&&x!==k.trip&&!x.publish),1)
    }
    function ready(s,a){
      return a.mode==='rest'&&!a.travel&&!a.outing&&s.player.busy?.id!==a.id&&
        !E.moods.quiet(s,a)&&!E.moods.needsSpace(s,a.id)&&!a.missedFood&&
        E.needs(s,a).energy>20&&E.needs(s,a).hunger<65
    }
    function pulse(s){
      const k=s.influence
      if(!enabled(s)||s.now<k.next)return
      k.next=s.now+10
      k.book=k.book.filter(q=>day(s.now)-day(q.seen)<14)
      for(const q of k.book.slice().reverse()){
        if(q.publish&&s.now>=q.publish){
          // Only a completed outing can add a coda. It is not a new seed.
          const [reader,author]=q.ids,p=s.chatter.posts.find(x=>x.key===q.source)
          if(!p||s.now-q.end>DAY||E.feelings.holds(s,s.actors[reader],s.actors[author]))delete q.publish
          else if(ready(s,s.actors[reader])){
            const text='后来真约上啦！'+stamp(q.at)+'，我和'+s.roster[author].name+'在'+spot(q)+'碰了面。'+result(s,q)
            p.lines.push({id:reader,to:author,text,time:s.now,followup:q.proof})
            q.posted=s.now
            delete q.publish
          }
        }
        if(!pending(q)||s.now<q.due)continue
        const people=q.ids.map(id=>s.actors[id])
        if(s.now>=q.until||E.feelings.holds(s,...people)){
          close(s,q,'没约到合适的时间，这次就算了。')
          continue
        }
        if(s.now%DAY<480||s.now%DAY>=1260)continue
        const [id,peer]=q.ids
        if(q.stage==='idea'){
          if(q.ids.some(x=>day(s.now)-(k.last[x]??-10)<3)||!people.every(a=>ready(s,a)))continue
          if(k.book.some(other=>other.stage==='invited'&&other.ids.some(x=>q.ids.includes(x))))continue
          q.invited=s.now
          q.reply=q.kind==='pages'?'好呀，我想听听你读到这个题目时在想什么。':q.kind==='walk'?'好啊，找个天晴的日子一起走走。':'好呀，我可不会让着你哦！'
          q.stage='invited'
          q.due=s.now+30
          q.offer='看了你写的'+q.about+'，想约你去'+spot(q)+interests[q.kind][1]+'，好吗？'
          k.last[id]=k.last[peer]=day(s.now)
          continue
        }
        if(k.trip||s.outings?.trip||s.checkIns?.trip||s.buddies?.trip)continue
        const slot=E.outings.slot(s,q)
        if(slot.why||!people.every(a=>ready(s,a))){
          const rain=E.weather(s)==='雨'&&q.place!=='books'
          q.wait=rain?'下雨了，等天晴。':'还没凑到两个人都有空的时候。'
          if(!q.delayed)q.delayed=s.now
          if(rain)q.rain=true
          q.due=s.now+30
          continue
        }
        Object.assign(q,slot,{stage:'going',since:s.now,serial:'influence/'+q.source})
        k.trip=q
        for(const a of people)a.outing=q
        for(const a of people)walk(s,a,q.place,'influence')
      }
    }
    function arrive(s,a){
      const q=s.influence.trip
      if(!q||a.outing!==q||a.place!==q.place)throw Error('读帖后的约会地点变了。')
      set(a,'outWait',a.place,q.end,'等朋友来碰面')
      const people=q.ids.map(id=>s.actors[id])
      if(!people.every(b=>b.mode==='outWait'&&b.outing===q&&b.place===q.place&&!b.travel))return
      if(q.at!==s.now)throw Error('读帖后的碰面时间有变。')
      q.met=s.now
      for(const b of people){
        set(b,'outing',q.place,q.end,interests[q.kind][2])
        b.scene={kind:'talk',time:s.now,place:q.place,who:q.ids,lines:interests[q.kind][3]}
      }
    }
    function finish(s){
      const k=s.influence,q=k.trip,people=q.ids.map(id=>s.actors[id])
      if(s.now===q.end&&q.met===q.at&&people.every(a=>a.outing===q&&a.mode==='outing'&&!a.travel&&a.place===q.place)){
        const [id,peer]=q.ids,key=pair(id,peer)
        const names=s.roster[id].name+'和'+s.roster[peer].name
        const text=names+'在'+spot(q)+(q.kind==='pages'?'聊起了'+q.about:q.kind==='walk'?'散了步':'碰面猜拳')
        const e=E.log(s,'meet',q.ids,text,{place:q.place,inspiredBy:q.source})
        q.proof=e.id
        q.stage='done'
        if(enabled(s))q.publish=s.now+20
        if(q.kind==='play'){
          const game=E.social.exchange(s,...people,e,true)
          q.round={id:game.id,hands:game.hands,winner:game.winner}
        }
        s.bonds[key]=Math.min(100,(s.bonds[key]||0)+1)
        E.friendLife.encounter(s,q.ids,'outing',q.place,e.id)
        learn(s,id,q.kind)
      }else close(s,q,'这回没能一起待到最后。')
      for(const a of people)if(a.outing===q){
        delete a.outing
        delete a.scene
        set(a,'rest',a.place,s.now+1,'和朋友道别')
      }
      delete k.trip
    }
    function result(s,q){
      if(q.round){
        const [a,b]=q.round.hands,h=E.social.hands
        return '我出'+h[a]+'，她出'+h[b]+'。'+(!q.round.winner?'平手！':q.round.winner===q.ids[0]?'我赢了！':'她赢了！')
      }
      return q.kind==='pages'?'我们聊了'+q.about+'。':'我们一起散了步。'
    }
    function answer(s,q){
      if(!q)return '这件事我记不清了。'
      const [id,peer]=q.ids,name=s.roster[peer].name
      const cause='我读了'+name+'写的'+q.about+'。'
      const interest=q.prior?'之前就对'+interests[q.kind][0]+'动了心，这回又被勾起了兴致。':
        styles[id][0]===q.kind?styles[id][1]:'我也想试试'+interests[q.kind][0]+'。'
      if(q.stage==='closed')return cause+q.reason
      if(q.stage==='idea')return cause+interest+'还没开口约她呢。'
      if(q.stage==='invited')return cause+'我问她「'+q.offer+'」她回我「'+q.reply+'」'+(q.wait||'等我们都有空。')
      if(q.stage==='going')return cause+(q.met?'已经在'+spot(q)+'碰面了。':'我正去'+spot(q)+'和她碰面。')
      return cause+(q.rain?'下雨改了期。':q.delayed?'等了好一阵，':'')+stamp(q.at)+'，我约她在'+spot(q)+'见了面。'+result(s,q)
    }
    // The author hears about a reader's idea only when the invitation arrives.
    function authorReply(s,key,id){
      const q=find(s,key)
      if(!q?.invited||q.ids[1]!==id)return ''
      const name=s.roster[q.ids[0]].name
      if(q.stage==='closed')return '后来'+name+'约过我，可惜没约成。'
      if(q.stage==='done'){
        const intro='后来'+name+'读了这条，约我去了'+spot(q)+'。'
        if(!q.round)return intro+(q.kind==='pages'?'我们聊了'+q.about+'。':'我们一起散了步。')
        return intro+'新的一局我出'+E.social.hands[q.round.hands[1]]+'，'+
          (!q.round.winner?'打平了。':q.round.winner===id?'我赢了。':name+'赢了。')
      }
      return name+'看完约我去'+spot(q)+'，我回她「'+q.reply+'」'
    }
    function summary(s,q){
      const name=s.roster[q.ids[0]].name
      const label={idea:'动了心',invited:q.wait?'等改期':'约好了',going:q.met?'碰面了':'已出发',closed:'没约成',done:'已赴约'}
      return name+' · '+interests[q.kind][0]+' · '+label[q.stage]
    }
    return {favourite:id=>Object.hasOwn(styles,id)&&styles[id][0],toggle,cancel,enabled,read,pulse,arrive,finish,answer,authorReply,find,summary,weight,interest}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayInfluence=create
})(globalThis)
