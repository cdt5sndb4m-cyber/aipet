// 2102 的相框只保存合照的稳定索引。走到门口、得到许可、看照片和落笔是不同的事。
(function(root){
  'use strict'
  function create(E){
    const {city:C,presence:P,clock}=E,site=C.doors[P.home].site
    const wait=5,stay=6,write=2
    const photo=(s,id,time)=>s.player.photos?.find(p=>p.id===id&&p.time===time)
    function hung(s){
      const q=s.player.wall?.picture
      return q&&photo(s,q.id,q.time)
    }
    function home(s){
      const p=s.player
      return !p.trip&&p.site===site&&(!p.room||p.room===P.home)&&(!p.busy||p.busy.kind==='host')
    }
    const leg=(s,a,from,to)=>Math.max(1,E.minutes(s,from,to,a))
    function plan(s){
      const wall=s.player.wall,pic=hung(s)
      if(wall?.visit)return {why:'先招呼这位朋友吧。'}
      if(!home(s))return {why:'回到家、腾出手再约吧。'}
      if(!pic)return {why:'先挑一张合照挂在玄关。'}
      const id=pic.id,a=s.actors[id],p=s.roster[id],t=s.now,base=E.DAY*a.day
      if(!P.known(s,id))return {why:'先见面认识一下吧。'}
      if(t%E.DAY<480||t%E.DAY>=1320)return {why:'邻居都在休息。白天 08:00 到 22:00 再约吧。'}
      if(a.mode==='sleep')return {why:'还在睡觉，'+clock(a.next)+' 才起。'}
      if(a.mode==='work')return {why:'还在忙着'+p.job+'，'+clock(a.next)+' 才收工。'}
      if(a.mode!=='rest'||a.travel)return {why:(a.travel?'正在路上':a.reason||'现在抽不开身')+'，'+clock(a.next)+' 以后再问问。'}
      const {energy,hunger}=E.needs(s,a)
      if(energy<20)return {why:'今天有点累，想留在家里歇歇。'}
      const at=t+leg(s,a,a.place,'foyer'),end=at+wait+stay,back=end+leg(s,a,'foyer','home')
      if(hunger>=65||back-a.ate>=360)return {why:'肚子饿了，等吃完饭再来吧。'}
      // 预留等门、做客、回家和再出发的时间。夜班按醒来的那一天算。
      if(back>base+p.sleep||end>E.day(t)*E.DAY+1320)return {why:'太晚啦，来回一趟会耽误休息。'}
      if(!a.worked&&back+E.minutes(s,'home',p.work,a)>base+p.start)return {why:'怕赶不上 '+clock(p.start)+' 的班，下班再约吧。'}
      for(const event of [a.date,a.visit])if(event&&back+E.minutes(s,'home',event.place,a)>event.at)
        return {why:clock(event.at)+' 已经约了人，来回一趟会迟到。'}
      if(!P.keeps(s,site,end))return {why:'你还有约，等回来再请朋友吧。'}
      return {id,at,until:at+wait,end,back}
    }
    function conflict(s,id,place,at){
      const v=s.player.wall?.visit
      if(!v)return false
      if(P.late(s,site,v.end,{place,at}))return true
      return id===v.id&&v.back+E.minutes(s,'home',place,s.actors[id])>at
    }
    // 用快门按下时的地点、天色和衣物，不从现在的出门装取色。
    const sky={晴:'晴天',多云:'多云',雨:'下着雨'}
    const lines={
      shen:'把这张夹进菜谱里，翻开就是两个人的份。',gpt:'今天的账上多了一笔。和你合照，一张，已签收。',kimi:'白天也好，夜里也好，我都能在这页找到你。',
      grok:'跑完最后一圈，我想跑进这张照片里。',qwen:'要是再画一次，我会先画你。',gemini:'云会飘走，这一秒不会。',claude:'两个人在同一页，刚刚好。',glm:'这一格填我们俩。',doubao:'这一帧，剪片子的时候可舍不得剪。',chengxi:'潮来潮去，这一笔还在。',tangli:'留给两个人掰开的第一块面包。',wandeng:'门一开，看见这张脸就认得路了。',yuanbao:'叮铃，把今天寄给以后的我们。',wenxin:'那天要是一本书，这就是我的书签。'
    }
    function detail(pic){
      const f=E.encounters.style(pic.player)
      return {where:C.sites[pic.site].title,coat:f.wearing[0],weather:sky[pic.sky]}
    }
    function afterword(s,id){
      // Stick to things that happened to this person. Never quote private chat.
      const meal=E.potluck.memory(s,id,true),bread=E.bread.memory(s,id),film=E.film.memory(s,id)
      if(meal)return '上回那道'+meal.dish+'，'+(meal.playerCooks?'你掌勺，我泡茶。':'我掌勺，你泡茶。')+'还想再吃一次。'
      if(bread?.first)return '下回再烤面包，我记得你想'+bread.first+'。'
      if(bread?.detail)return '面包上的星星画在'+bread.detail+'。今天这颗心留给你。'
      if(film?.title&&film.how==='橱窗放映')return '《'+film.title+'》有片尾，我们还有下一张。'
      return lines[id]||'留个记号，下次见面一起翻。'
    }
    function ink(s,pic,topic){
      const {where,coat,weather}=detail(pic)
      return (topic==='weather'?where+'，'+weather+'。':'那件'+coat+'，我一眼就认出来啦。')+afterword(s,pic.id)
    }
    function recognize(s,pic,again){
      const {where,coat}=detail(pic),time=pic.time%E.DAY
      if(again)return pic.back?'又见到这张啦。我画的小船还在背面吗？':'又见到这张啦。我还记得你穿的'+coat+'。'
      const first=s.player.contacts[pic.id].since===pic.time
      const today=E.encounters.style(s.player).wearing[0]
      const once=first?'那时咱俩刚认识。':('那会儿是'+clock(time)+'。')
      if(today!==coat)return where+'这张！那会儿你穿'+coat+'，今天换了'+today+'。'
      if(pic.id==='shen')return '咦，'+where+'这张！'+once+'你还穿着那件'+coat+'呀。'
      if(pic.id==='gpt')return '时间我还记得，'+clock(time)+'。在'+where+'，你穿着'+coat+'。对上了！'
      if(pic.id==='chengxi')return '你看，'+where+'。我先认出来的是你的'+coat+'。'
      if(pic.id==='doubao')return '等一下，别动。'+where+'这张，真像电影里定住的一帧。'
      if(pic.id==='tangli')return '哎呀，'+where+'这张挂起来了！'+once
      if(pic.id==='kimi')return '这张我记得。'+where+'，'+(time<360||time>=1140?'天都黑了。':'你穿的那件'+coat+'。')
      return '我们在'+where+'拍的！'+once+'你穿着'+coat+'。'
    }
    function notice(s,ms=0){
      const p=s.player,w=p.wall,v=w.visit,pic=hung(s)
      if(v?.phase!=='inside'||v.id!==pic?.id)return
      const id=v.id,contact=p.contacts[id],a=s.actors[id],{where}=detail(pic)
      const again=contact.hall?.photo===pic.time
      v.seen=pic.time;v.seenAt=s.now;v.seenMs=ms
      contact.hall={at:s.now,photo:pic.time}
      v.line=recognize(s,pic,again)
      E.message(a,s.now,v.line)
      E.log(s,'sawPhoto',[id],s.roster[id].name+'认出了在'+where+'一起拍的合照。')
    }
    function memory(s,id){
      const h=s.player.contacts[id]?.hall
      if(!h)return
      const pic=photo(s,id,h.photo),v=s.player.wall?.visit
      const here=v?.phase==='inside'&&v.id===id&&pic===hung(s)
      return {seen:E.stamp(h.at),taken:pic.date,...detail(pic),here,...(pic.back?{note:pic.back.text}:{})}
    }
    function reply(s,id,text){
      if(!/玄关|门铃|墙上|相框|照片背面|合照背面|背面写/.test(text))return
      const v=s.player.wall?.visit,f=memory(s,id)
      if(v?.id===id&&v.phase==='ring')return '我刚按了门铃，还在门外呢。'
      if(v?.id===id&&v.phase==='walking')return '我还在路上，差不多 '+clock(v.at)+' 到。'
      if(v?.id===id&&v.pen)return '还没写完呢，等一下再翻过来呀。'
      if(!f)return '我还没在你家的相框里见过我们的合照呢。'
      return (f.here?'就是眼前这张，':'我记得上次看到的那张，')+f.taken+'，在'+f.where+'。'+
        (f.note?'背面我写的是“'+f.note+'”':'那天你穿着'+f.coat+'。')+(f.here?'':'后来换没换，我就不知道了。')
    }
    const farewell=outcome=>({miss:'没等到你，我先回去啦。',later:'好，那换个时间见。',saw:'我回去啦，照片就留给你保管。',bye:'谢谢招待。下回见！'})[outcome]
    function leave(s,outcome,ms=0){
      const p=s.player,w=p.wall,v=w.visit,id=v.id,a=s.actors[id],name=s.roster[id].name
      const line=farewell(outcome)
      const back=s.now+leg(s,a,'foyer','home')
      const outfit=v.phase==='inside'&&E.dressing.current(s,id)
      E.set(a,'walk','foyer',back,'回家')
      a.travel={from:'foyer',dest:'home',since:s.now,task:'home'}
      if(p.busy?.kind==='host'&&p.busy.id===id)p.busy=null
      w.last={id,outcome,at:s.now,back}
      if(v.phase==='inside'){
        w.last.entrance={at:v.opened,ms:v.ms}
        w.last.ms=ms
        if(outfit)w.last.outfit={suit:{...outfit.suit},uniform:outfit.uniform}
      }
      delete w.visit
      w.rev++
      E.message(a,s.now,line)
      E.log(s,'goHome',[id],name+(outcome==='miss'?'没有等到开门，':'')+'动身回家了。')
      return name+'出发回家，预计 '+clock(back)+' 到。'
    }
    function finish(s,ms=0){
      return leave(s,s.player.wall.visit.seen!=null?'saw':'bye',ms)
    }
    function tick(s,a){
      const w=s.player.wall,v=w.visit,name=s.roster[a.id].name
      if(a.mode==='ring')return leave(s,'miss')
      if(a.mode==='signWall'){
        const pic=hung(s),topic=v.pen.topic
        pic.back={at:s.now,by:a.id,topic,text:ink(s,pic,topic)}
        delete v.pen
        v.line='写好啦，翻过来看看。还有一艘小船，像不像柜子上那艘？'
        E.set(a,'guest','foyer',v.until,'在玄关看合照')
        E.log(s,'inscribed',[a.id],name+'把写好背面的合照放回了相框。')
      }else{
        v.phase='ring'
        a.effort+=2
        E.set(a,'ring','foyer',v.until,'在门外等你')
        E.log(s,'bell',[a.id],name+'按响了你家的门铃。')
        E.message(a,s.now,'我到门外了，等你到 '+clock(v.until)+'。')
      }
      w.rev++
    }
    function canWrite(s){
      const v=s.player.wall?.visit,pic=hung(s)
      return v?.phase==='inside'&&!v.pen&&pic?.id===v.id&&!pic.back&&v.until>s.now+write
    }
    function apply(s,c){
      const p=s.player,w=p.wall||{rev:0},v=w.visit,pic=hung(s)
      if(!s.timeline||!s.tailoring||!p.look)throw Error('请先在实时小镇创建角色。')
      if(c.rev!==w.rev)throw Error('门口的情况变了，重新看看吧。')
      if(c.ms!==undefined&&(!Number.isInteger(c.ms)||c.ms<0||c.ms>=60000))throw Error('手势时间无效。')
      if(c.step==='later'&&v?.phase==='ring')return leave(s,'later')
      if(!home(s))throw Error('请先回到 2102，腾出手再来吧。')
      if(v?.pen)throw Error('等朋友写完这两行字吧。')
      if(c.step==='pin'||c.step==='clear'){
        const next=c.step==='pin'?photo(s,c.peer,c.photo):undefined
        if(c.step==='pin'&&!next)throw Error('相册里没有这张合照。')
        if(pic===next)throw Error(pic?'这张已经在相框里啦。':'相框还是空的。')
        if(next)w.picture={id:next.id,time:next.time}
        else delete w.picture
        p.room=P.home
        p.wall=w
        w.rev++
        if(next)notice(s,c.ms)
        // 屋里的私人物件不会产生全城广播或隔空刷入其他人的记忆。
        return next?'合照挂在了进门第一眼就能看见的地方。':'收回相册了。'
      }
      if(c.step==='invite'){
        const offer=plan(s)
        if(offer.why)throw Error(offer.why)
        const {id,at}=offer,a=s.actors[id],name=s.roster[id].name,from=a.place
        p.room=P.home
        w.visit={...offer,phase:'walking',since:s.now}
        w.rev++
        E.set(a,'walk',from,at,'去海湾公寓')
        a.travel={from,dest:'foyer',since:s.now,task:'doorbell'}
        E.message(a,s.now,'来我家坐一会儿吗？','user')
        E.message(a,s.now,'好，'+clock(at)+' 左右到。我到门口按铃。')
        return name+'出门了，'+clock(at)+' 左右到。'
      }
      if(c.step==='open'&&v?.phase==='ring'){
        const a=s.actors[v.id]
        if(!P.keeps(s,site,s.now+stay))throw Error('你还有约，改天再招呼朋友吧。')
        v.phase='inside'
        v.opened=s.now;v.ms=c.ms??0
        v.until=v.end=s.now+stay
        v.back=v.end+leg(s,a,'foyer','home')
        p.room=P.home
        p.busy={kind:'host',id:v.id,since:s.now,until:v.until}
        E.set(a,'guest','foyer',v.until,'到你家做客')
        w.rev++
        E.encounters.remember(s,v.id)
        E.log(s,'admit',[v.id],s.roster[v.id].name+'进门来做客。')
        notice(s,c.ms)
        return s.roster[v.id].name+'进来了。'
      }
      if(c.step==='inscribe'&&canWrite(s)){
        if(!['weather','outfit'].includes(c.topic))throw Error('想留下哪段回忆？')
        v.pen={topic:c.topic,since:s.now,ms:c.ms??0,until:s.now+write}
        w.rev++
        E.set(s.actors[v.id],'signWall','foyer',v.pen.until,'在合照背面写字')
        return '把合照翻到背面，借一支笔。'
      }
      if(c.step==='bye'&&v?.phase==='inside')return finish(s,c.ms)
      throw Error('现在还不能这样招待朋友。')
    }
    return {apply,plan,hung,home,tick,finish,farewell,conflict,memory,reply,canWrite}
  }
  if(typeof module==='object')module.exports=create
  else root.createDoorstep=create
})(globalThis)
