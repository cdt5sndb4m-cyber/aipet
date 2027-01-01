// 栖信 · 朋友圈。居民日常按相识时刻、作息及种子重建，翻看不会产生指令。
// 作品只能来自真的周作品册；玩家动态和留言在内存里建索引，换档时由指令重建。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const stories=(node?require('./moment-stories.js'):root.BayMomentStories).all
  const voices=node?require('./moment-voices.js'):root.BayMomentVoices
  const {mood}=node?require('./moment-mood.js'):root.BayMomentMood
  const own=(o,k)=>!!o&&Object.hasOwn(o,k)
  const limit=160,shortLimit=80
  // Each pair shares only the part of the scene that happened in every
  // branch. Neither a personal reply nor its absence changes this post.
  const reunions={
    moon:[['校样上最难校的三个字，竟然是「一点点」。','……掰一小块，尝过就知道了。'],
      ['红笔交出去了。先改「每人一块」。','两个人，就能多尝一种。']],
    thread:[['差点剪掉一个比花纹还老的结。还好二妹认得。','那是我头一回帮你打的结，怎么会忘。'],
      ['这回轮到我学打结。先说好，谁也别替我收尾。','我只借你一根手指，撑着圈。']],
    tide:[['画了这么久的船，今天才知道还有第四扇窗。','来我这边看！就在牌子后头。'],
      ['本小姐的笔今天听小妹指挥。','先找缆绳上那个歪歪的结！']],
    shell:[['风铃也怕挤。一串全是好看的壳，却听不见响。','每一颗都挑了好久，舍不得呀。'],
      ['贝壳住进了小布套。','想听的时候再让它响！']],
    pace:[['过弯少了半步。把表递过去，才问出来为什么。','怕蹭着翅膀。这也能让你看出来？'],
      ['这圈先说了想歇一会儿，才摸表。','行，歇会儿。我看看你的表盖。']],
    ink:[['量准了书脊，却差点让针脚穿过一滴雨。','画能挪。那滴雨还想留在原处。'],
      ['带了本空白样书去，给自己也留到了一页。','用线画，好不好？']],
    soup:[['半个饭团在饭盒里让来让去，差点走了第三趟。','你一直忙着分汤，自己的还没吃。'],
      ['这回饭盒分两格，先给自己留一份。','我的速写也分两格。铅笔归你了。']],
    cloud:[['喜欢纸云跳起来的那一下。还想和导演再想个拍法。','鼓点留着，云还能再跳！'],
      ['小电视转过来，轮到我挑想拍的片段啦。','导演也能客串，举爪就停！']],
    bell:[['谜底揭晓，原来打暗号的时候她在擦眼镜。','戴好眼镜，你刚好把手放下。'],
      ['这回没等我问，灯先递过来了！','想绕广场，慢慢走。']],
    crust:[['……没点头，是因为还想多嚼一会儿。','盘子放下啦，慢慢尝。'],
      ['喜欢软心。脆边……还想再薄一点。','平时都是我追着问，今天也被问到最喜欢哪块了！']],
    clock:[['写问候之前，先问对方想不想比快。','表盖一响，我的「好」字都分成两半啦。'],
      ['怀表收好了。这封信，想写给画邮戳的人。','我的信也要盖咱们的钟楼戳！']]
  }
  // 四人卡有一条与四条回应两种现场。撤回后只保留分支和序号，
  // 否则回放旧私信时，中性的占位字会让另外三个人凭空读到原帖。
  const deleted=(rev,single=false)=>'（已删除 '+rev+(single?' · 单条回应':'')+'）'
  const guest=[
    ['带来的那只纸箱终于拆完了。最长的一段棉绳没舍得扔。','留着做什么','打个结，挂几张喜欢的照片。','恭喜安顿下来','嗯，少了个箱子，地板都宽了。'],
    ['听见街角有个小孩跟海鸥道晚安。原来它们也是有名字的。','他喊什么呀','一只叫白面包，另一只叫别抢了。','海鸥听见了吗','其中一只真的回头啦。'],
    ['试着闭眼认路，卖面包的那条街最好认。','闻着就饿了','是啊，一拐弯就想找零钱。','小心看路','只闭了两秒。还好有个拐角拦着我。'],
    ['喜欢小镇的窗子。到了晚上，一格一格亮起来。','哪一格最好看','最后亮的那格。终于回家了。','像一盒糖','左上角那颗准是橘子味的。'],
    ['把常走的路画下来，最熟悉的转弯反而忘了往哪儿拐。','再走一回吧','说不定脚一动就想起来了。','我也这样','原来路真的记在脚底下。'],
    ['杯垫上多了个淡淡的圆。换个方向，又多了个月亮。','有几个月亮了','一整套，从月牙到满月。','拍下来呀','正打算呢，得赶在水干之前。'],
    ['逛小店最开心的事，找回小时候吃过的糖。','什么味的','说是柠檬，其实净是糖的味道。','包装还一样吗','边上那排小花一点没变。']
  ]
  function dayStory(s,id,n,roll){
    if(own(stories,id))return stories[id][n%stories[id].length]
    const [text,a,b,c,d]=guest[(n+roll(s,'moments/guest/'+id,guest.length))%guest.length]
    return {text,choices:[[a,b],[c,d]]}
  }
  function clean(text,max,empty){
    if(typeof text!=='string'||text.length>max*2||Array.from(text).length>max)
      throw Error('请写在 '+max+' 字以内。')
    if(/[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(text))
      throw Error('文字里有无法显示的字符。')
    const t=text.trim().replace(/\n{3,}/g,'\n\n')
    if(!empty&&!t.replace(/[\u200b-\u200d\ufeff]/gu,'').trim())throw Error('先写下想说的话吧。')
    return t
  }
  function create(E,roll,places){
    const {DAY,day}=E
    const current=s=>s.player.moments?.rev||0
    const member=(s,id)=>s.ids.includes(id)&&E.presence.known(s,id)&&s.roster[id]?.id===id
    const active=s=>!!(s.timeline&&s.tailoring&&s.player.look)
    const contacts=s=>active(s)?s.ids.filter(id=>member(s,id)):[]
    function available(s,id,time,live=true){
      const p=s.roster[id],base=day(time-p.wake)*DAY
      if(live&&s.now===time&&s.actors[id].mode==='sleep')return s.actors[id].next
      return time<base+p.sleep?time:base+DAY+p.wake
    }
    function date(s,id,n){
      const since=s.player.contacts[id].since,p=s.roster[id]
      if(!n)return since
      const start=(day(since-p.wake)+n)*DAY+p.wake
      return start+15+roll(s,'moments/time/'+id+'/'+n,Math.min(540,p.sleep-p.wake-20))
    }
    const latest=(s,id)=>day(s.now-s.roster[id].wake)-day(s.player.contacts[id].since-s.roster[id].wake)
    function story(s,id,n){
      if(n>latest(s,id))return
      const time=date(s,id,n)
      if(time>s.now)return
      const row=dayStory(s,id,n,roll)
      const object=own(stories,id)&&[0,4].includes(n%7)
      return {author:id,time,text:row.text,choices:row.choices,peer:row.peer,comment:row.comment,
        media:object?{kind:'object',id,life:n%7===0}:null,first:n===0}
    }
    function work(s,id,time,key){
      if(s.friendLife?.people[id]?.first?.at===time)return
      // 照旧保留六册的原上限。喜欢或评论过的页由当时的互动记下标题和画种。
      const piece=s.player.moments?.marks[key]?.piece||s.actors[id].album?.find(p=>p.time===time)
      if(!piece||time<s.player.contacts[id].since||time>s.now||s.roster[id].custom)return
      const {title,route,reveal}=piece
      return {author:id,time,text:'《'+title+'》收进这周的作品册了。',media:{kind:'work',id,route},
        choices:[['最喜欢哪一处？',reveal],['想翻翻下一页','好，我把今天这一页收好，留点空白给下一次。']],
        piece:{title,route,reveal}}
    }
    function get(s,key){
      if(!active(s)||typeof key!=='string'||key.length>38)return
      const parts=/^([a-z][a-z0-9]*)\.(d|w|p|b|r|u|f|s)(0|[1-9]\d{0,7})$/.exec(key)
      if(!parts)return
      const [,id,kind,num]=parts,n=Number(num)
      if(kind==='p')return id==='player'?s.player.moments?.mine[key]:undefined
      if(!member(s,id))return
      if(kind==='s')return E.chatter.story(s,key)
      if(kind==='f')return n===1?E.friendLife.post(s,id):undefined
      if(kind==='u'){
        const r=E.outings.record(s,n)
        if(!r?.promise||r.ids[0]!==id||r.end>s.now)return
        const [text,comment]=reunions[r.key][r.chapter-1]
        const peer=r.ids[1],peerTime=available(s,peer,r.end+3,false)
        return {author:id,text,time:r.end,peer,peerTime,comment,
          choices:[['在哪儿碰面的？',E.stamp(r.at)+'，在'+places[r.place].name+'。'],
            ['这回约得顺利吗？',r.promise.tries?'换过时间，还是见着了。':'等到两个人都有空，我们就出门了。']]}
      }
      if(kind==='r')return E.residents.story(s,id,n)
      if(kind==='b'){
        const post=E.cafeMemory.story(s,id)
        return post?.key===key?post:undefined
      }
      return kind==='d'?story(s,id,n):work(s,id,n,key)
    }
    function picture(s,media){
      if(media==='')return null
      if(media==='self'||media==='self.close')return {kind:'self',close:media==='self.close',time:s.now,sky:E.weather(s),person:{
        name:s.player.name,coat:s.player.coat,look:{...s.player.look}}}
      if(typeof media==='string'&&media.length<=32){
        if(/^pair\.(0|[1-9]\d{0,5})$/.test(media)){
          const index=Number(media.slice(5)),photo=s.player.photos?.[index]
          if(photo&&photo.time<=s.now&&member(s,photo.id))return {kind:'pair',id:photo.id,index}
        }else if(media.startsWith('card.')){
          const place=media.slice(5)
          if(E.finder.edition(s,place)?.ready)return {kind:'card',place}
        }else if(/^find\.[a-z]+$/.test(media)){
          const id=media.slice(5)
          if(own(s.player.finder,id)&&s.player.finder[id].at<=s.now&&member(s,id))return {kind:'find',id}
        }
      }
      throw Error('请从自己的相册里选一张。')
    }
    function wallpaper(s,code=s.player.moments?.wall||''){
      if(code==='')return null
      if(typeof code==='string'&&code.startsWith('life.')){
        const id=code.slice(5)
        if(member(s,id)&&own(stories,id))return {kind:'life',id}
      }
      if(typeof code==='string'&&code.startsWith('card.'))return picture(s,code)
      throw Error('先认识这位朋友，或收齐相应明信片。')
    }
    function reactions(s,text,media,serial){
      const first=media?.id
      // 锁定发出当时的好友。后来刚认识的人不会突然出现在旧留言里。
      const ids=contacts(s),comments=[],likes=[]
      if(media?.kind==='card'){
        const low=mood(text)==='low'||text===deleted(serial,true)
        for(const [i,id] of E.finder.edition(s,media.place).ids.entries()){
          const time=available(s,id,s.now+i*2)
          likes.push({id,time})
          if(!low||i===0)comments.push({id,time,text:voices.answer(id,text,'card')})
        }
      }else if(ids.length){
        const order=ids.map((_,i)=>ids[(serial+i)%ids.length])
        if(first&&ids.includes(first)){
          order.unshift(...order.splice(order.indexOf(first),1))
          // 合影或同款照片下，优先请已经认识的亲友接话。
          const friend=order.findIndex((id,i)=>i>0&&E.circle.tied(id,first))
          if(friend>1)order.splice(1,0,...order.splice(friend,1))
        }
        for(const [i,id] of order.slice(0,3).entries()){
          const time=available(s,id,s.now+[0,1,3][i])
          likes.push({id,time})
          if(!i||i===1&&first&&E.circle.tied(id,first))comments.push({id,time,text:
            voices.answer(id,text,media?.kind,first===id)})
        }
      }
      return {likes,comments}
    }
    function choices(s,row,to=''){
      if(row.shared)return E.chatter.choices(s,row.shared,to||row.author)
      if(!to)return row.choices||[]
      if(row.media?.kind==='card'&&mood(row.text)!=='low'&&row.comments.some(m=>m.id===to))
        return voices.follow(to)
      return []
    }
    function suggestions(s,key,to){
      const row=get(s,key)
      if(!row||to&&!view(s,key).comments.some(c=>c.id===to))return []
      return choices(s,row,to).map(c=>c[0])
    }
    function view(s,key){
      const row=get(s,key)
      if(!row)return
      const mark=s.player.moments?.marks[key],comments=[],likes=[]
      const {author,time,text,media,first,peer,peerTime}=row
      const mine=author==='player'
      const add=m=>{if(m.time<=s.now)comments.push({...m})}
      if(mine){
        for(const hit of row.likes)if(hit.time<=s.now)likes.push(hit.id)
        row.comments.forEach(add)
      }else if(row.shared){
        row.shared.lines.forEach(add)
      }else if(peer&&member(s,peer)){
        // 旧动态的互评时刻只按固定作息重建，连续翻看时不取当前动作。
        const at=peerTime??available(s,peer,Math.max(time,s.player.contacts[peer].since),false)
        if(at<=s.now){
          likes.push(peer)
          add({id:peer,text:row.comment,time:at})
        }
      }
      if(mark?.liked)likes.push('player')
      const said=new Set()
      for(const m of mark?.comments||[]){
        const {time,no,text,to}=m
        add({id:'player',time,no,text,to,waiting:!!m.reply&&m.reply.time>s.now})
        if(m.reply){
          const line=m.reply.id+'/'+m.reply.text
          if(!said.has(line)&&m.reply.time<=s.now){said.add(line);add(m.reply)}
        }
      }
      comments.sort((a,b)=>a.time-b.time)
      const activity=Math.max(time,comments.at(-1)?.time||0,mark?.time||0,
        ...(mine?row.likes.map(m=>m.time<=s.now?m.time:0):[]))
      return {key,author,mine,time,text,media,first,liked:!!mark?.liked,likes,comments,activity,
        ...(row.shared?{shared:true}:{}),
        ...(row.resident?{difference:E.conversation.difference(row.resident)}:{}),
        suggestions:row.choices?.map(c=>c[0])||[]}
    }
    function recent(s,id){
      const keys=E.residents.recent(s,id),start=latest(s,id)
      if(s.chatter)for(const p of s.chatter.posts)if(p.author===id&&day(s.now)-day(p.time)<7)keys.push(p.key)
      const life=E.friendLife.post(s,id)
      if(life&&day(s.now)-day(life.time)<7)keys.push(life.key)
      if(s.outings?.promises)for(const r of s.outings.book){
        if(r.promise&&r.ids[0]===id&&day(s.now)-day(r.end)<7)keys.push(id+'.u'+r.serial)
      }
      const cafe=E.cafeMemory.story(s,id)
      if(cafe&&day(s.now)-day(cafe.time)<7)keys.push(cafe.key)
      for(let i=start;i>=0&&i>=start-6;i--){
        // 保留相识页和其后首周原有剧情。此后只翻新的实际近况、作品和特别事件。
        // 原日常键仍能解析，旧档已赞过、聊过的页面不会改写。
        if(i>7&&E.residents.known(s,id))continue
        const at=date(s,id,i)
        if(at<=s.now&&day(s.now)-day(at)<7)keys.push(id+'.d'+i)
      }
      if(!s.roster[id].custom)for(const pic of s.actors[id].album||[]){
        if(pic.time===life?.time)continue
        if(pic.time>=s.player.contacts[id].since&&day(s.now)-day(pic.time)<7)keys.push(id+'.w'+pic.time)
      }
      return keys
    }
    function list(s,filter='all',offset=0,size=8){
      const book=s.player.moments,keys=new Set()
      if(!active(s))return {rows:[],total:0}
      const mine=filter==='mine',involved=filter==='interactions'
      if(mine||filter==='all'||involved)for(const key of Object.keys(book?.mine||{}))keys.add(key)
      if(filter==='shared'){
        for(const p of s.chatter?.posts||[])if(day(s.now)-day(p.time)<7)keys.add(p.key)
      }else if(!mine){
        if(involved)for(const key of Object.keys(book?.marks||{}))keys.add(key)
        else for(const id of contacts(s)){
          if(filter==='all'||filter===id)for(const key of recent(s,id))keys.add(key)
        }
      }
      const rows=[]
      for(const key of keys){
        const v=view(s,key)
        if(!v||involved&&v.mine&&!v.likes.length&&!v.comments.length)continue
        rows.push(v)
      }
      const field=involved?'activity':'time'
      rows.sort((a,b)=>b[field]-a[field]||Number(b.mine)-Number(a.mine)||
        (a.mine?Number(b.key.slice(8))-Number(a.key.slice(8)):b.time-a.time))
      return {total:rows.length,rows:rows.slice(offset,offset+size)}
    }
    function check(s,input){
      if(!active(s)||input.id!==undefined&&input.id!=='player')throw Error('先创建自己的角色。')
      const {op,rev,key}=input
      const fields={wall:['media'],post:['media','text'],comment:['key','to','text'],like:['key','on'],drop:['key'],remove:['key','no']}
      if(typeof op!=='string'||!own(fields,op)||Object.keys(input).some(k=>
        !['time','id','type','op','rev',...fields[op]].includes(k)))throw Error('这项朋友圈操作不可用。')
      if(rev!==current(s))throw Error('朋友圈有新变化，再试一次吧。')
      if(op==='wall'){
        if(typeof input.media!=='string'||input.media.length>32)throw Error('请选择手机壁纸。')
        wallpaper(s,input.media)
        if(input.media===(s.player.moments?.wall||''))throw Error('正在用这张壁纸。')
        return {op,rev,media:input.media}
      }
      if(op==='post'){
        picture(s,input.media)
        return {op,rev,media:input.media,text:clean(input.text,limit,!!input.media)}
      }
      const v=view(s,key)
      if(!v)throw Error('找不到这条动态。')
      const data={op,rev,key}
      if(op==='drop'){
        if(!v.mine)throw Error('只能删除自己的动态。')
      }else if(op==='like'){
        if(typeof input.on!=='boolean'||input.on===v.liked)throw Error('点赞状态已经变了。')
        data.on=input.on
      }else if(op==='comment'){
        const to=input.to
        if(to!==''&&(!member(s,to)||!v.comments.some(m=>m.id===to)))throw Error('这条留言不在这里。')
        data.to=to
        data.text=clean(input.text,shortLimit,false)
        if(v.comments.filter(m=>m.id==='player').length>=8)throw Error('这条下面已经写了八句，换一条继续聊吧。')
      }else{
        if(!Number.isSafeInteger(input.no)||!v.comments.some(m=>m.id==='player'&&m.no===input.no))
          throw Error('只能删除自己还在的留言。')
        data.no=input.no
      }
      return data
    }
    function apply(s,c,live=false){
      const {op,rev,key,text}=c
      const book=s.player.moments??={rev:0,mine:{},marks:{}}
      book.rev++
      if(op==='wall'){
        book.wall=c.media
        return c.media
      }
      if(op==='post'){
        const media=picture(s,c.media),key='player.p'+rev
        book.mine[key]={author:'player',time:s.now,media,text,...reactions(s,text,media,rev)}
        for(const r of book.mine[key].comments)E.residents.index(s,r.id,key,rev,r.time)
        return key
      }
      if(op==='drop'||op==='remove'){
        E.cafeMemory.retract(s,key,c.no)
        E.residents.retract(s,key,c.no)
        // 与私人备忘一致，抹掉此前操作里的正文，保留回放所需的时间和序号。
        for(const old of s.commands)if(old.type==='moment'&&
          (op==='drop'&&(old.op==='post'&&'player.p'+old.rev===key||old.op==='comment'&&old.key===key)||
            op==='remove'&&old.op==='comment'&&old.rev===c.no))
          old.text=deleted(old.rev,old.op==='post'&&book.mine[key].media?.kind==='card'&&book.mine[key].comments.length===1)
        if(op==='drop'){
          delete book.mine[key]
          delete book.marks[key]
          return key
        }
      }
      const row=get(s,key)
      const m=book.marks[key]??={comments:[],liked:false,...(row.piece?{piece:row.piece}:{}),
        ...(row.shared?{shared:row.shared}:{}),...(row.resident?{resident:row.resident}:{})}
      m.time=s.now
      if(op==='like')m.liked=c.on
      if(op==='remove')m.comments=m.comments.filter(x=>x.no!==c.no)
      if(op==='comment'){
        const msg={time:s.now,no:rev,text,to:c.to}
        const id=c.to||row.author
        if(id!=='player'){
          const direct=choices(s,row,c.to).find((x,i)=>x[0]===text&&(!row.resident||i<2))
          const contextual=!row.shared&&(live||s.repliesAt!=null)&&E.conversation.publicReply(row,id,text)
          if(contextual)s.repliesAt??=s.commands.length
          const answer=direct?direct[1]:row.shared?E.chatter.respond(s,row.shared,id,text):contextual||E.residents.respond(s,row,id,text)||E.cafeMemory.eventReply(s,id,key,text)||voices.answer(id,text,'comment')
          msg.reply={time:available(s,id,s.now),id,to:'player',text:answer}
          E.residents.index(s,id,key,rev,msg.reply.time)
        }
        m.comments.push(msg)
      }
      if(!m.liked&&!m.comments.length)delete book.marks[key]
      return key
    }
    return {check,apply,current,view,list,picture,contacts,limit,shortLimit,suggestions,wallpaper}
  }
  if(node)module.exports=create
  else root.createBayMoments=create
})(globalThis)
