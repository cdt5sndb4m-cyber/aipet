// 云端咖啡 · 棠梨和小月。只从已结算的玩法事件留下印象。
// 私信、公开留言与实际出炉是三种不同来源。发动态只读本人参与的实事。
(function(root){
  'use strict'
  const erased='（已清除口味记录）'
  const removed='（原来的朋友圈互动已删除）'
  const tasteOf=word=>word==='脆边'?'crust':'crumb'
  function create(E){
    const {baker,artist,name:names}=E.bread
    const supports=id=>id===baker||id===artist
    const known=(s,id)=>supports(id)&&s.timeline&&s.tailoring&&s.player.look&&E.presence.known(s,id)
    // 这几个槽位不会随最近 24 条经历一起滚走。重放时不保存事件全文或引用。
    function remember(s,e){
      const {kind,who,time:at}=e
      if(!s.timeline)return
      if(kind==='potluck'){
        const id=who[0]
        if(!supports(id))return
        const supper=s.player.contacts[id]?.supper
        if(supper?.at!==at)return
        const record=s.actors[id].cafeLife??={}
        const meal={at,dish:E.potluck.memory(s,id,true).dish,playerCooks:supper.lead==='player'}
        record.firstMeal??=meal
        record.meals=supper.count
        return
      }
      const r=s.player.breadCard
      if(!r?.number||!who.includes(baker))return
      if(kind==='bakeNote'&&r.batch.until===at){
        const book=s.actors[baker].cafeLife??={}
        book.bake??={at,taste:r.taste}
      }
      if(kind==='breadInk'&&r.ink?.at===at&&who.includes(artist)){
        const book=s.actors[artist].cafeLife??={}
        // 先添画、同一分钟才认识，也不能给新朋友补一条旧动态。
        book.ink??={at,taste:r.taste,model:r.ink.model,shared:!!known(s,artist)}
        // 棠梨知道有人落笔，却不替小月描述画画时看见的东西。
        const owner=s.actors[baker].cafeLife??={}
        owner.signed??=at
      }
    }
    const visibleAt=(s,id,t)=>t<=s.now&&known(s,id)&&s.player.contacts[id].since<=t
    function story(s,id){
      if(!known(s,id))return
      const book=s.actors[id].cafeLife
      const event=id===baker?book?.bake:book?.ink
      if(!event||event.shared===false||!visibleAt(s,id,event.at))return
      const time=event.at,crisp=event.taste==='crust'
      const row={key:id+'.b'+time,time,author:id,media:null}
      if(id===baker){
        row.text=crisp?'辫子面包出炉！今天把辫尾搓细了一点，想给第一口留一声咔嚓。':
          '辫子面包出炉啦。今天把中间那股编松了，想让面包心里也住一小朵云。'
        row.choices=[['这一炉改了哪里？',crisp?'最后那一截！搓得细一点，边儿就容易烤脆。':'中间那股。我特意留了空隙，好让它松一点。'],
          ['还有得买吗？','来柜台看看吧。发这条的时候刚出炉，我没给谁留份哦。']]
        if(visibleAt(s,artist,book.signed)){
          const ink=s.actors[artist].cafeLife?.ink
          if(ink?.shared&&ink.at===book.signed){
            row.peer=artist
            row.peerTime=ink.at
            row.comment=ink.model==='loaf'?'嗯。照着柜台上那一份，添了颗小星星。':'我照着你留的配方画了。星星落在'+names[ink.taste]+'旁边。'
          }
        }
      }else{
        const loaf=event.model==='loaf'
        row.text=(loaf?'照着柜台上的辫子面包画了一小张。':'面包没在柜台上。我借了棠梨的配方画了一小张。')+
          '嗯，给'+names[event.taste]+'点了颗星。'
        row.choices=[['你照着什么画的？',loaf?'画的时候，那份面包还在柜台上。':'照着配方。画里那份，是我照着字想出来的。'],
          ['星星点在哪儿了？',crisp?'在脆边上。笔尖也跟着拐了个弯。':'在松松的软心边，留了一点白。']]
      }
      return row
    }
    function eventReply(s,id,key,text){
      if(!supports(id)||!key.includes('.b'))return
      const row=story(s,id)
      if(!row)return
      if(/卖给|谁买|谁吃|买到|买了|吃过|吃了|替我留|帮我留/.test(text))return '这件事我没法从口感卡上看出来。'
      if(id===artist){
        if(/照着|实物|配方|看到|看见|怎么画/.test(text))return row.choices[0][1]
        if(/星星|哪一处|画在哪/.test(text))return row.choices[1][1]
        return '嗯，收到啦。你看，画里有颗小星星。'
      }else{
        if(/怎么做|哪里|改了|脆边|软心|辫尾/.test(text))return row.choices[0][1]
        if(/还能买|卖完|有剩|留一份/.test(text))return row.choices[1][1]
        return '收到啦！这一炉，我最想让你尝尝'+names[s.actors[baker].cafeLife.bake.taste]+'。'
      }
    }
    // 收到针对自己的留言、实际给玩家回过帖，才算读过。点赞和同处一屋不算。
    // 按需读原帖，不把正文复制进居民档案；删帖或撤回后索引自然失效。
    function receipt(s,id,kind='both'){
      const feed=s.player.moments
      if(!known(s,id)||!feed)return
      let hit
      function consider(source,at,key,no,text,line){
        if(at>s.now||hit&&(hit.at>at||hit.at===at&&hit.no>no))return
        hit={source,at,key,no,text,line}
      }
      if(kind!=='post')for(const [key,mark] of Object.entries(feed.marks)){
        if(kind==='breadComment'&&!key.includes('.b'))continue
        for(const c of mark.comments)if(c.reply?.id===id)
          consider('comment',c.reply.time,key,c.no,c.text,c.reply.text)
      }
      if(kind==='post'||kind==='both')for(const [key,post] of Object.entries(feed.mine)){
        const answer=post.comments.find(c=>c.id===id)
        if(answer)consider('post',answer.time,key,Number(key.slice(8)),post.text,answer.text)
      }
      return hit
    }
    function retract(s,key,no){
      for(const id of [baker,artist])for(const m of s.actors[id]?.messages||[]){
        if(m.cafeRef?.key===key&&(no==null||no===m.cafeRef.no)){
          m.text=removed
          delete m.cafeRef
        }
      }
    }
    // 只认明确的第一人称肯定句。疑问、转述、否定和普通闲聊都不计入偏好。
    function intent(s,id,text){
      if(!known(s,id)||typeof text!=='string'||text.length>96)return
      const line=text.normalize('NFKC').trim().replace(/[。!~呀啦啊]+$/u,'')
      const told=/^我(?:还是|更|最|比较|一直|真的|现在更|现在)?喜欢(?:吃|先掰|先揪|面包的)?(脆边|软心)$/.exec(line)
      if(told)return {kind:'taste',value:tasteOf(told[1])}
      const q=line.replace(/[?呢吗]+$/u,'').replace(/[, ]/g,'')
      if(/^(?:(?:你)?(?:还)?记得)?我(?:的口味|喜欢(?:吃)?(?:哪一口|什么|哪种面包))$/.test(q)||
        /^(?:下次|今天|这次)?(?:你)?(?:推荐我|建议我|推荐)(?:吃|先吃|先掰|选)?(?:哪一口|哪种面包|什么面包|哪种|什么)$/.test(q))return {kind:'taste'}
      const question=q.replace(/^(?:你)?(?:还)?(?:记得|看到|看见|读到)(?:了)?/,'')
      const comment=question.match(/^我(?:刚才|上次|刚刚|刚|之前)?(?:在|的)?(?:你|你的)?(朋友圈|那条动态|那条面包动态|面包动态)(?:里|下|下面|上|里的|下的|上的|的)?(?:留的言|留言|评论|说了什么|写了什么|留了什么|说过什么|评论了什么|留言说了什么|留言了|留的评论)$/)
      if(comment)return {kind:comment[1].includes('面包')?'breadComment':'comment'}
      if(/^我(?:上次|刚才)?的(?:留言|评论)$/.test(question))return {kind:'comment'}
      if(/^(?:你)?(?:看过|看到|看了|看见|记得)?我(?:发的|的|刚发的)(?:那条)?朋友圈(?:你看了|你看过|你看到了|说了什么)?$/.test(q)||
        /^我(?:刚刚|上次|刚才)?(?:在)?朋友圈发了什么$/.test(q))return {kind:'post'}
      if(/^(?:说说|聊聊|你还记得|还记得)?(?:那张口感卡|那次出炉|咖啡店的事|你发的那条面包动态|我们第一次一起做饭)$/.test(q))
        return {kind:q.includes('做饭')?'meal':'story'}
    }
    function recommend(a){
      const t=a.cafeTaste
      if(!t)return a.id===artist?'嗯，还不知道你喜欢哪一口。脆边，还是软心？':'先说说看，你喜欢脆边还是软心呀？'
      if(t.count<2)return t.choice&&t.choice!==t.last?'你上次说喜欢'+names[t.last]+'，和从前不一样。下次我再问问你。':
        '你说过一次喜欢'+names[t.last]+'。先记这一回，下次还想吃这个吗？'
      if(a.id===artist)return t.choice==='crust'?'脆边吧。你喜欢那一声轻轻的咔嚓。':'软心吧。你喜欢松一点的那一口。'
      return t.choice==='crust'?'先掰脆边吧！我记得你喜欢那一口。':'先揪软心吧！我记得你爱吃松松的那一口。'
    }
    function recollect(s,a,kind){
      const b=a.cafeLife
      if(kind==='meal'){
        const f=b?.firstMeal
        return f?E.stamp(f.at)+'，第一次一起做的是'+f.dish+'。'+(f.playerCooks?'你':'我')+'掌勺。'+(b.meals>1?'算起来，一起吃过 '+b.meals+' 回啦。':''):
          '还没有一起吃完过一顿家常饭呢。'
      }
      if(a.id===baker){
        if(!b?.bake)return '点心簿里还没有烤好的那一炉呢。'
        return E.stamp(b.bake.at)+'，那炉辫子面包出炉了。'+
          (b.bake.taste==='crust'?'当时我把辫尾搓细了。':'那次中间那股编得松一点。')+(b.signed!=null?'小月后来还添了一幅画。':'')
      }
      if(!b?.ink)return '嗯……我还没给那张卡添过画。'
      return E.stamp(b.ink.at)+'，我照着'+(b.ink.model==='loaf'?'柜台上的面包':'棠梨留下的配方')+'画了，给'+names[b.ink.taste]+'点了颗星。'
    }
    function response(s,a,q){
      if(q.kind==='erased')return {text:erased}
      if(q.kind==='taste')return {text:recommend(a)}
      if(q.kind==='story'||q.kind==='meal')return {text:recollect(s,a,q.kind)}
      const r=receipt(s,a.id,q.kind)
      if(!r)return {text:q.kind==='post'?'我还没有在你的动态下说过话呢。':'我这里还没收到能翻到的朋友圈留言。'}
      const where=r.source==='post'?'那条动态里':r.key.startsWith('tangli.b')?'那炉面包下面':
        r.key.startsWith('kimi.b')?'那张小画下面':'那条留言里'
      const quote=r.text?'你在'+where+'写了「'+r.text+'」':'那次你发了张图。'
      const line=a.id===artist?'嗯，还记得。'+quote+' 我当时回你「'+r.line+'」':
        quote+' 我还跟你说「'+r.line+'」'
      return {text:line,ref:{key:r.key,no:r.no}}
    }
    function message(s,a,q,text,role='assistant'){
      E.message(a,s.now,text,role)
      const m=a.messages.at(-1)
      m.cafe=q.kind
      if(s.player.busy?.kind==='potluck'&&s.player.busy.id===a.id)m.table=true
      return m
    }
    function deliver(s,a,q){
      if(q.value){
        const prior=a.cafeTaste
        // 同一分钟重复发送只算一次；改口从第一票重新观察。
        if(!prior||prior.last!==q.value||prior.at!==s.now){
          const count=prior?.last===q.value?Math.min(2,prior.count+1):1
          a.cafeTaste={at:s.now,last:q.value,count,choice:count===2?q.value:prior?.choice||null}
        }
      }
      const {text,ref}=response(s,a,q)
      const m=message(s,a,q,text)
      if(ref)m.cafeRef=ref
    }
    function clear(s,a,value){
      E.conversation?.forgetCafe(s,a)
      // 和普通备忘一样保留操作的分钟与序号，擦掉私人口味证据与引用过它的回答。
      for(let i=s.commands.length-1;i>=0;i--){
        const old=s.commands[i]
        if(old.type!=='cafe'||old.id!==a.id)continue
        // 上一次更正已擦掉更早的原话，这里只需清掉上次写入的值。
        if(old.op==='set'){old.value='';break}
        if(old.op==='say'&&intent(s,a.id,old.text)?.kind==='taste'){
          old.op='erased'
          delete old.text
        }
      }
      // 录入历史仍保留没有正文的时间占位；在聊天窗口中移除整组私信。
      a.messages=a.messages.filter(m=>m.cafe!=='taste'&&m.cafe!=='erased')
      if(['taste','erased'].includes(a.inbox.at(-1)?.kind))a.inbox=[]
      if(value)a.cafeTaste={at:s.now,last:value,count:2,choice:value,corrected:true}
      else delete a.cafeTaste
    }
    function check(s,c){
      const fields={say:'text',set:'value',erased:''}
      if(!known(s,c.id)||typeof c.op!=='string'||!Object.hasOwn(fields,c.op)||
        Object.keys(c).some(k=>!['type','time','id','op',fields[c.op]].includes(k))||
        c.op==='say'&&!intent(s,c.id,c.text)||c.op==='set'&&!['','crust','crumb'].includes(c.value))
        throw Error('这条咖啡小记无效。')
      return c.op==='say'?{op:c.op,text:c.text.trim()}:c.op==='set'?{op:c.op,value:c.value}:{op:c.op}
    }
    function apply(s,a,c){
      if(c.op==='set'){
        clear(s,a,c.value)
        return c.value?'已更正为'+names[c.value]:'已清除口味记录'
      }
      const q=c.op==='erased'?{kind:'erased'}:intent(s,a.id,c.text)
      message(s,a,q,c.text||erased,'user')
      if(a.mode==='sleep'){a.inbox=[q];return '她睡了，醒来再回复'}
      deliver(s,a,q)
      return ''
    }
    return {known,remember,story,eventReply,receipt,retract,intent,recommend,recollect,response,deliver,check,apply,names}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayCafeMemory=create
})(globalThis)
