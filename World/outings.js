// Public commands let two residents reserve a real gap in their days.
// Lines left by the player, puzzle moves and the phone wallpaper stay in
// the personal archive. Neither a reply nor a preview can move a resident.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const stories=node?require('./outing-stories.js'):root.BayOutingStories
  const puzzle=node?require('./outing-puzzle.js'):root.BayOutingPuzzle
  const storiesByKey=new Map(stories.map(t=>[t.key,t]))
  const outside=new Set(['pier','track','plaza'])
  const length=35,quiet=70,limit=3,first=420,last=1340
  function create(E,B,roll,walk){
    const {DAY,day,open,weather,minutes,needs,set}=E
    const story=key=>storiesByKey.get(key)
    const known=(s,t)=>t.ids.every(id=>s.actors[id]&&E.presence.known(s,id))
    const chapters=(s,key)=>(s.outings?.book||[]).filter(r=>r.key===key)
    const count=(s,key)=>chapters(s,key).length
    const remaining=(s,t)=>count(s,t.key)<t.chapters.length
    const possible=(s,t)=>known(s,t)&&remaining(s,t)
    const reward=(s,key)=>key==='moon'||count(s,key)>0
    const record=(s,serial)=>s.outings?.book.find(r=>r.serial===serial)
    const nextDay=s=>(day(s.now)+1)*DAY+first
    function live(s,trip=s.outings?.trip){
      return !!(trip&&trip.outfits&&s.now>=trip.at&&s.now<trip.end&&
        trip.ids.every(id=>{
          const a=s.actors[id]
          return a?.mode==='outing'&&a.place===trip.place&&a.outing?.serial===trip.serial&&
            !a.travel&&a.scene?.key===trip.key
        }))
    }
    function scene(s,r,part='lines'){
      const t=story(r.key),chapter=t.chapters[r.chapter]
      const answer=s.player.keepsakes?.answers[r.serial]
      const reply=part==='reply'&&answer
      return {kind:'outing',key:t.key,who:t.ids.slice(),place:t.place,
        time:reply?answer.time:r.at,lines:reply?chapter.choices[answer.pick].reply:chapter.lines,
        outfits:r.outfits}
    }
    function view(s,r){
      const t=story(r.key),chapter=t.chapters[r.chapter]
      const answer=s.player.keepsakes?.answers[r.serial]
      const choice=answer?chapter.choices[answer.pick]:null
      return {story:t,chapter,answer,choice,ending:choice||chapter.solo}
    }
    // Bound reservations by the return journey as well as their arrival.
    // A work shift, player date, or appointment to review a draft wins.
    function slot(s,t){
      const people=t.ids.map(id=>s.actors[id]),dest=t.place
      if(outside.has(dest)&&weather(s)==='雨')return {why:'下雨了，等放晴再去'}
      for(const a of people){
        const name=s.roster[a.id].name
        if(E.moods.quiet(s,a))return {why:name+'想先安静一会儿'}
        if(a.mode!=='rest'||a.travel||a.outing||s.player.busy?.id===a.id||a.day!==day(s.now))
          return {why:name+(a.mode==='sleep'?'还在休息':a.mode==='work'?'还没下班':'手头还有事')}
        const n=needs(s,a)
        if(n.hunger>=65||n.energy<=14||a.missedFood||a.portions>=2)
          return {why:'等'+name+'吃好饭、歇一会儿'}
      }
      const at=s.now+Math.max(...people.map(a=>minutes(s,a.place,dest,a)))
      const end=at+length
      if(!open(dest,at)||!open(dest,end-1)||day(end)!==day(s.now))
        return {why:'等'+B.places[dest].name+'开门，有空再碰面'}
      for(const a of people){
        const p=s.roster[a.id],base=a.day*DAY
        const ready=place=>end+1+minutes(s,dest,place,a)
        if(ready('home')>base+p.sleep||!a.worked&&ready(p.work)>base+p.start||
            a.date&&ready(a.date.place)>a.date.at||a.visit&&ready(a.visit.place)>a.visit.at)
          return {why:p.name+'另有安排，先给她留出赶路时间'}
      }
      return {at,end}
    }
    function reason(s,t){
      if(!known(s,t))return '先和两位当面打个招呼'
      if(!remaining(s,t))return '三段都收进了手账'
      const o=s.outings
      if(o?.trip?.key===t.key)return live(s)?'正在一起聊天':'正在赴约'
      if(o?.book.some(r=>r.key===t.key&&day(r.at)===day(s.now)))return '今天已见面，改天聊下一段'
      if(o?.trip)return '等这一趟结束再约'
      if(o?.book.filter(r=>day(r.at)===day(s.now)).length>=limit)return '今天的三趟都结束了'
      if(s.now%DAY<first||s.now%DAY>=last)return '白天再找个都有空的时候'
      if(o?.book.at(-1)?.end+quiet>s.now)return '刚结束一趟，先歇一会儿'
      return slot(s,t).why||'两人现在都有空'
    }
    function delay(s){
      const o=s.outings,now=s.now%DAY
      if(now<first)return s.now-now+first
      if(now>=last||o.book.filter(r=>day(r.at)===day(s.now)).length>=limit)return nextDay(s)
      return Math.max(s.now,(o.book.at(-1)?.end??-quiet)+quiet)
    }
    // Only a settled trip can start a follow-up. The second visit teaches
    // the pair a real departure time for the third. Never read private notes.
    function propose(s,t,prior){
      const o=s.outings
      if(!o.mutual||!remaining(s,t))return
      const proposer=t.ids[(prior.chapter+1)%2]
      const hour=prior.since%DAY
      const target=Math.max(day(prior.at)+1,day(s.now))*DAY+hour
      const due=Math.max(target,s.now+1)
      o.promises[t.key]={from:prior.serial,proposer,due,first:due,tries:0}
    }
    function postpone(s,t,p,why){
      // Check again at an actual change of activity. Rain lasts the whole
      // game day. If the evening ran out, try an earlier window tomorrow.
      const rain=outside.has(t.place)&&weather(s)==='雨'
      const change=Math.min(...t.ids.map(id=>s.actors[id].next))
      const retry=Math.max(s.now+15,change)
      const tomorrow=(day(s.now)+1)*DAY
      p.due=rain?tomorrow+p.first%DAY:retry<day(s.now)*DAY+last?retry:
        tomorrow+Math.max(first,p.first%DAY-90)
      if(!p.tries)p.firstReason=why
      p.tries++
      p.blocked=s.now
      p.why=why
    }
    function followUp(s,id){
      const o=s.outings
      if(!o?.promises)return
      const involves=r=>r.ids.includes(id)
      const trip=o.trip?.promise&&involves(o.trip)?o.trip:null
      const pending=o.active&&Object.entries(o.promises).filter(([k])=>involves(story(k)))
        .sort((a,b)=>a[1].due-b[1].due)[0]
      const done=o.book.findLast(r=>r.promise&&involves(r))
      const recent=done&&day(done.end)===day(s.now)
      const r=trip||(recent?done:pending&&story(pending[0]))||done
      if(!r)return
      const p=r.promise||pending[1]
      const friend=s.roster[r.ids.find(x=>x!==id)].name
      const who=p.proposer===id?'我约了'+friend:friend+'约了我'
      const place=B.places[r.place].name
      const previous=record(s,p.from)
      const title=story(r.key).chapters[previous.chapter].title
      const intro='上回聊到「'+title+'」，'+who+'再去'+place+'。'
      if(trip)return intro+(live(s)?'我们已经碰面了，还在聊呢。':'这一趟已经出发了，还没聊完。')
      if(!r.promise)return intro+(p.tries?'原来没约成，'+p.why.replace(s.roster[id].name,'我')+'。':'')+
        (p.due>s.now?'打算'+E.stamp(p.due)+'再看看有没有空。':'还在等合适的空档。')
      const delay=p.firstReason?.includes('下雨')?'先前下雨，等放晴了才去的。':
        p.firstReason===s.roster[id].name+'还没下班'?'那次我还没下班，后来换了个时间。':
        p.tries?'中间改过时间，后来还是见到了。':''
      const next=o.active&&o.promises[r.key]
      return who+'去'+place+'。'+delay+E.stamp(done.at)+'，我们聊了「'+story(r.key).chapters[done.chapter].title+'」。'+
        (next&&next.due>s.now?'下回想试试'+E.stamp(next.due)+'，还得看那天忙不忙。':'')
    }
    function schedule(s){
      const o=s.outings
      if(!o)return
      if(o.trip){o.next=o.trip.end;return}
      o.next=null
      if(!o.active)return
      const options=stories.filter(t=>possible(s,t))
      if(!options.length){o.active=false;o.focus=null;return}
      const notBefore=delay(s)
      if(notBefore>s.now){o.next=notBefore;return}
      const today=new Set(o.book.filter(r=>day(r.at)===day(s.now)).map(r=>r.key))
      const choices=options.filter(t=>!today.has(t.key))
      if(!choices.length){o.next=nextDay(s);return}
      // A preference wins only if that pair can actually leave now.
      // Rotate the rest, giving earlier chapters the first free window.
      const priority=t=>t.key===o.focus?-1:count(s,t.key)*1000+roll(s,'out/'+day(s.now)+'/'+t.key,1000)
      const due=t=>t.key===o.focus?-1:o.promises?.[t.key]?.due??Infinity
      choices.sort((a,b)=>due(a)-due(b)||priority(a)-priority(b))
      let next=nextDay(s)
      for(const t of choices){
        const p=o.promises?.[t.key]
        if(p&&due(t)>s.now){next=Math.min(next,p.due);continue}
        if(!p&&outside.has(t.place)&&weather(s)==='雨')continue
        const {at,end,why}=slot(s,t)
        if(at!==undefined){
          const trip=o.trip={key:t.key,place:t.place,ids:t.ids.slice(),serial:++o.serial,
            chapter:count(s,t.key),since:s.now,at,end}
          if(p){
            if(s.now>=p.due)trip.promise=p
            delete o.promises[t.key]
          }
          o.next=end
          for(const id of t.ids)s.actors[id].outing=trip
          for(const id of t.ids)walk(s,s.actors[id],trip.place,'outing')
          return
        }
        if(p&&p.due<=s.now){
          postpone(s,t,p,why)
          next=Math.min(next,p.due)
          if(t.key!==o.focus)continue
        }
        // Recheck after the next change of activity, never once per frame
        // or once per minute while both residents are still at work.
        for(const id of t.ids)next=Math.min(next,s.actors[id].next)
      }
      o.next=Math.max(s.now+1,next)
    }
    function answer(s,trip,pick,how){
      const log=keepsakes(s)
      log.answers[trip.serial]={pick,how,time:s.now}
      delete log.notes[trip.key]
      const e=scene(s,trip,'reply')
      for(const id of trip.ids)s.actors[id].scene=e
    }
    function arrive(s,a){
      const trip=s.outings?.trip
      if(!trip||trip.serial!==a.outing?.serial||!trip.ids.includes(a.id)||trip.place!==a.place)
        throw Error('结伴行程已变更。')
      const people=trip.ids.map(id=>s.actors[id])
      const partner=people.find(b=>a.id!==b.id)
      set(a,'outWait',trip.place,trip.end,'在等'+s.roster[partner.id].name)
      if(!people.every(b=>b.mode==='outWait'&&!b.travel&&b.place===trip.place&&b.outing?.serial===trip.serial))return
      if(s.now!==trip.at)throw Error('请检查结伴的抵达时间。')
      trip.outfits=people.map(b=>{
        const {suit,uniform}=E.dressing.current(s,b.id)
        return {suit:{...suit},uniform}
      })
      const e=scene(s,trip)
      for(const b of people){
        set(b,'outing',trip.place,trip.end,'和'+s.roster[people.find(c=>c!==b).id].name+'在一起')
        b.scene=e
      }
      const note=s.player.keepsakes?.notes[trip.key]
      if(note?.chapter===trip.chapter)answer(s,trip,note.pick,'note')
    }
    function finish(s){
      const o=s.outings,trip=o.trip
      const people=trip.ids.map(id=>s.actors[id])
      if(trip.outfits&&people.every(a=>a.mode==='outing'&&!a.travel&&a.place===trip.place&&a.outing?.serial===trip.serial)){
        o.book.push(trip)
        E.feelings.outing(s,trip)
        E.friendLife.encounter(s,trip.ids,'outing',trip.place,'outing/'+trip.serial)
        propose(s,story(trip.key),trip)
        if(o.focus===trip.key)o.focus=null
      }
      for(const a of people){
        if(a.outing?.serial!==trip.serial)continue
        delete a.outing
        delete a.scene
        if(a.mode==='outWait'||a.mode==='outing')set(a,'rest',a.place,s.now+1,'刚和朋友道过别')
      }
      o.trip=null
      // The normal scheduler will consider the next pair after processing
      // all regular appointments due in this same minute.
      o.next=s.now
    }
    function keepsakes(s){
      return s.player.keepsakes??={answers:{},notes:{},solved:{},wall:null}
    }
    function wallpaper(s){
      const wall=s.player.keepsakes?.wall
      if(!wall)return ''
      // The existing wallpaper picker remains authoritative. A later
      // selection there also supersedes the souvenir after a replay.
      for(let i=s.commands.length-1;i>wall.index;i--){
        const c=s.commands[i]
        if(c.type==='moment'&&c.op==='wall')return ''
      }
      return wall.key
    }
    const operations={
      outing:{start:[],pause:[],prefer:['key'],mutual:[],regular:[]},
      keepsake:{reply:['key','serial','pick'],note:['key','chapter','pick'],erase:['key','chapter'],
        solve:['key','level','moves'],pin:['key'],unpin:[]}
    }
    function check(s,input){
      if(!s.timeline||!s.tailoring||!s.player.look)throw Error('请先进入个人世界。')
      const {type,op,key}=input,ops=operations[type]
      if(typeof op!=='string'||!Object.hasOwn(operations,type)||!Object.hasOwn(ops,op))
        throw Error('没有这样的结伴操作。')
      const fields=ops[op]
      if(input.id!==undefined&&input.id!=='player'||Object.keys(input).some(k=>
        !['type','id','time','op'].includes(k)&&!fields.includes(k))||
        fields.some(k=>!Object.hasOwn(input,k)))throw Error('请检查这条结伴记录。')
      const t=story(key)
      if(fields.includes('key')&&!t)throw Error('找不到这组朋友。')
      const o=s.outings,trip=o?.trip,book=s.player.keepsakes
      if(fields.includes('pick')&&![0,1].includes(input.pick))throw Error('请选择其中一句。')
      if(type==='outing'){
        if(op==='mutual'||op==='regular'){
          if(!o?.active||!!o.mutual===(op==='mutual'))throw Error('请先确认结伴日历的状态。')
        }else if(op==='pause'){
          if(!o?.active)throw Error('结伴日历已经暂停。')
        }else{
          if(t&&!possible(s,t)||!stories.some(row=>possible(s,row)))throw Error('先认识两位还有故事的朋友吧。')
          if(o?.active&&(op==='prefer'?key===o.focus:!o.focus))throw Error('已经记在日历上了。')
          if(t&&trip?.key===key)throw Error('她们已经出门了。')
        }
      }else if(op==='reply'){
        if(!live(s)||trip.serial!==input.serial||key!==trip.key||book?.answers[trip.serial])
          throw Error('这段对话已经结束，或你已经接过话了。')
      }else if(op==='note'||op==='erase'){
        if(!possible(s,t)||input.chapter!==count(s,key)||trip?.key===key&&trip.outfits)
          throw Error('这张便签已经过时，回到当下的对话看看吧。')
        const old=book?.notes[key]
        if(op==='erase'?!old:input.pick===old?.pick)throw Error('便签没有变化。')
      }else if(op==='solve'){
        if(!reward(s,key)||!puzzle.verify(key,input.level,input.moves))throw Error('这张合照还没拼好。')
        if(book?.solved[key]?.[input.level])throw Error('这张合照已收好。')
      }else if(op==='pin'){
        if(!book?.solved[key]||wallpaper(s)===key)throw Error('请选一张已拼好的合照。')
      }else if(op==='unpin'&&!wallpaper(s))throw Error('已经用回原来的壁纸。')
      return {op,...Object.fromEntries(fields.map(k=>[k,input[k]]))}
    }
    function apply(s,c){
      const {key,op}=c
      if(c.type==='outing'){
        const o=s.outings??={next:null,trip:null,serial:0,book:[],focus:null}
        if(op==='mutual'||op==='regular'){
          o.mutual=op==='mutual'
          o.promises={}
          if(o.mutual)for(const t of stories){
            const prior=chapters(s,t.key).at(-1)
            if(prior&&o.trip?.key!==t.key)propose(s,t,prior)
          }
          if(!o.trip)o.next=s.now+1
          return o.mutual?'她们会记住这次的空档，自己再约。':'已恢复普通排期，出门的朋友会走完这一趟。'
        }
        o.active=op!=='pause'
        o.focus=op==='prefer'?key:null
        schedule(s)
        if(!o.active)return o.trip?'这一趟照常，之后先不约了。':'结伴日历已暂停。'
        return o.trip?'已排上，点开看看她们走到哪儿了。':'记下了。两个人都有空才会出门。'
      }
      const book=keepsakes(s)
      if(op==='note'){
        book.notes[key]={chapter:c.chapter,pick:c.pick}
        return '便签收好了。碰面后她们会一起看。'
      }
      if(op==='erase'){delete book.notes[key];return '已收回便签。'}
      if(op==='reply'){
        const trip=s.outings.trip,site=E.city.venues[trip.place]
        const here=s.player.site===site&&s.player.room&&trip.ids.every(id=>E.presence.locate(s,id).room===s.player.room)
        answer(s,trip,c.pick,here?'here':'phone')
        return here?'当面接了一句。':'她们收到你的消息了。'
      }
      if(op==='solve'){
        const levels=book.solved[key]??={}
        levels[c.level]=true
        return '合照已收好，可以设为手机壁纸。'
      }
      if(op==='pin'){
        book.wall={key,index:s.commands.length}
        return '已换上结伴合照。'
      }
      book.wall=null
      return '已用回原来的壁纸。'
    }
    return {stories,story,known,chapters,count,remaining,possible,reward,record,live,scene,view,
      slot,reason,schedule,arrive,finish,wallpaper,check,apply,followUp}
  }
  if(node)module.exports=create
  else root.createBayOutings=create
})(globalThis)
