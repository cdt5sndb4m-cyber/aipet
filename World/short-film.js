// One drawing can be lent for one version of one completed short. The
// bookstore sample, a viewing and permission to screen are separate acts.
(function(root){
  'use strict'
  function create(E){
    const C=E.city,P=E.presence,shop=E.sketches.shop,pier='chaoxi21',director='doubao'
    const title='码头的一天'
    const marks={plain:'原稿',fish:'风向鱼',swallow:'燕尾旗',flags:'一串彩旗'}
    const drawing=s=>s.player.pages.find(p=>p.site===pier)
    const atShop=s=>s.player.site===shop&&s.player.room===C.sites[shop].rooms[0].key&&!s.player.busy&&!s.player.trip
    const clerk=s=>atShop(s)&&C.onDuty(shop,s.now)
    const published=s=>s.player.pages.slice(0,s.player.published).some(p=>p.site===pier)
    const agreed=r=>!!r?.credit&&r.removed==null
    const screening=r=>r?.done!=null&&agreed(r)
    const heard=r=>r?.asked!=null&&(!r.relay||r.collected!=null)
    const actions=['mount','display','takeBack','show','collect','keep','allow','decline','withdraw']
    function validate(s,site,mark){
      if(!s.tailoring||site!==pier||typeof mark!=='string'||!Object.hasOwn(marks,mark))
        throw Error('请在渡轮码头选一种画法。')
    }
    function finish(s,page){
      const r=s.player.shortFilm={mark:page.mark,viewers:{}}
      if(page.who.includes(director))r.seen={at:s.now,how:'pier'}
      consider(s)
    }
    // A rough cut exists only after a topic and the first edit. An
    // unanswered request never holds up the director's weekly work.
    function consider(s){
      const r=s.player.shortFilm,a=s.actors[director],pr=a?.project
      if(!r?.seen||!pr||pr.route!==0||pr.steps.length<2)return
      if(r.asked==null){
        if(pr.done)return
        const direct=P.known(s,director)
        if(!direct&&(!r.sample||r.seen.sample!==r.sample.id))return
        if(r.seen.how==='sample'&&r.seen.sample!==r.sample?.id)return
        r.asked=s.now
        r.week=pr.week
        r.relay=!direct
      }
      if(r.week===pr.week&&pr.done&&r.done==null){
        const piece=a.album.at(-1)
        if(piece?.title===title)r.done=piece.time
      }
    }
    function canShow(s){
      const r=s.player.shortFilm
      if(!r||r.asked!=null||!P.known(s,director)||s.player.busy||s.player.trip)return false
      if(r.seen&&(r.seen.how!=='sample'||r.sample))return false
      const a=s.actors[director]
      return a.place!=='home'&&['practice','rest'].includes(a.mode)&&P.locate(s,director).room===s.player.room
    }
    function apply(s,{step,edition,mark}){
      P.ensureFree(s)
      const r=s.player.shortFilm
      // Returning players may mount a copy of an old page. No one who
      // saw the original can claim to have seen a later annotation.
      if(step==='mount'){
        if(r||!drawing(s)||s.player.site!==pier)throw Error('请带着还没装裱的旧画回渡轮码头。')
        validate(s,pier,mark)
        s.player.shortFilm={mark,viewers:{},mounted:s.now}
        return '把旧画装在了新纸上。原稿还在手账里。'
      }
      if(!s.tailoring||!r||!actions.includes(step))throw Error('请先完成一张码头速写。')
      const staff=clerk(s)
      if(step==='display'){
        if(!staff||!published(s))throw Error('请在书屋营业时，先交包含《渡轮靠岸》的三页稿。')
        if(r.sample||r.asked!=null)throw Error('这页不用再留样了。')
        r.issue=(r.issue||0)+1
        r.sample={at:s.now,id:r.issue,clerk:staff.id,credit:s.player.name}
        consider(s)
        return staff.name+'把这一张放进了样册。放映还得等你点头。'
      }
      if(step==='takeBack'){
        if(!r.sample)throw Error('样册里没有这张画。')
        delete r.sample
        return agreed(r)?'样稿已撤下。已同意的放映可以另行收回。':'样稿已撤下。'
      }
      if(step==='show'){
        if(!canShow(s))throw Error('等小豆在公共场所休息或练习时，当面给她看。')
        r.seen={how:'show',at:s.now}
        consider(s)
        return '小豆看完了《渡轮靠岸》，对着桅杆比了个取景框。'
      }
      if(step==='collect'){
        if(!staff||!r.relay||heard(r))throw Error('请在书屋营业时来取捎话。')
        r.collected=s.now
        r.clerk=staff.id
        return staff.name+'把小豆留的样片递给你。'
      }
      if(!heard(r)||edition!==r.asked)throw Error('先看看小豆这一次剪的样片吧。')
      if(step==='withdraw'){
        if(!agreed(r))throw Error('没有正在使用的授权。')
        r.removed=s.now
        return '已收回这一版的放映许可。小豆会用自己的空镜。'
      }
      if(r.choice)throw Error('这次借画已经答复过了。')
      if(step==='keep'&&r.mark==='plain')throw Error('这张原稿没有另外添笔。')
      r.choice=step
      r.replied=s.now
      if(step==='decline')return '小豆会照常交片，用她原来的片尾。'
      r.credit=s.player.name
      return step==='keep'?'小豆把署名移到下方，留出桅杆。':'同意了这一版在潮汐书屋放映。'
    }
    // Use real walking legs. Reserve the return journey before a date,
    // another review or a work shift, and complete the visit before closing.
    function trip(s,a,room,energy,hunger){
      const r=s.player.shortFilm
      if(!r||energy<32||hunger>58||a.place==='bookshop')return null
      const browse=a.id===director&&r.sample&&r.asked==null&&r.seen?.sample!==r.sample.id&&
        (!r.seen||r.seen.how==='sample'||!P.known(s,director))&&a.project?.route!==1
      const watch=a.id==='qwen'&&screening(r)&&r.viewers[a.id]==null
      if(!browse&&!watch)return null
      const to=E.minutes(s,a.place,'bookshop',a),at=s.now+to
      const duration=browse?8:3
      if(!C.onDuty(shop,at)||!C.onDuty(shop,at+duration-1))return null
      if(to+duration+E.minutes(s,'bookshop',a.place,a)+6>room)return null
      return browse?'folio':'cinema'
    }
    function arrive(s,a,task){
      const r=s.player.shortFilm
      if(task==='folio'){
        a.sampleId=r.sample?.id
        E.set(a,task,'bookshop',s.now+8,'翻看书屋的街景样册')
      }else{
        a.watching=screening(r)
        E.set(a,task,'bookshop',s.now+3,'在橱窗前看短片')
      }
    }
    function leave(s,a){
      const r=s.player.shortFilm
      if(a.mode==='folio'){
        if(r.sample&&a.sampleId===r.sample.id&&r.asked==null){
          r.seen={how:'sample',at:s.now,sample:r.sample.id}
          consider(s)
        }
        delete a.sampleId
      }else{
        if(a.watching&&screening(r))r.viewers[a.id]=s.now
        delete a.watching
      }
    }
    // A witness can recall seeing the drawing without knowing the private
    // conversation or even the existence of a still-unpublished film.
    function memory(s,id){
      const r=s.player.shortFilm
      if(!r)return null
      const viewer=r.viewers[id]
      const mark=marks[r.mark]
      if(viewer!=null)return {title,at:viewer,how:'橱窗放映',artist:r.credit,
        mark:r.choice==='keep'?mark:null}
      if(id!==director||!r.seen)return null
      const how={pier:'码头看着收笔',show:'当面翻看',sample:'到潮汐书屋翻样册'}[r.seen.how]
      const seen={at:r.seen.at,how,mark}
      if(r.asked==null)return seen
      return {...seen,title,asked:r.asked,done:r.done??null,screening:screening(r),
        permission:r.removed!=null?'已收回':!r.choice?'等答复':r.choice==='decline'?'未出借':
          r.choice==='keep'?'保留桅杆细节':'同意原剪辑'}
    }
    function reply(s,id,text){
      if(!/片尾|拍片|剪片|短片|码头的一天|风向鱼|彩旗|燕尾旗|借画|放映|样片|样册|渡轮靠岸/.test(text))return ''
      const m=memory(s,id)
      if(!m)return ''
      const r=s.player.shortFilm
      if(id!==director)return '我在潮汐书屋窗前看过《'+title+'》。'+
        (m.mark?'船顶上的'+m.mark+'，我一眼就记住了。':'片尾那张画，落款是'+m.artist+'。')
      const where={pier:'在码头看着你收的笔',show:'那次你亲手翻给我看',sample:'在潮汐书屋翻样册时看到的'}[r.seen.how]
      if(/哪|怎么见|谁给|样册|怎么知/.test(text)||!m.title)return '那张《渡轮靠岸》？'+where+'，我还记得。'
      if(r.removed!=null)return '已经换回我自己拍的空码头了，你的画没再放。'
      if(r.choice==='decline')return '那三秒我留给了海浪。下次遇见有意思的景，我再去拍。'
      if(!r.choice)return '镜头里船已经走了，还剩三秒海浪声。我想借你的画当片尾，你慢慢想。'
      if(r.choice==='keep')return '差点把'+m.mark+'裁掉了！后来我把名字往下移，正好让它露出来。'
      return r.done==null?'我把纸上的船和水面的那道白光对齐了，还在剪呢。':'你看见了吗？最后那三秒，我让船从纸上回来了。'
    }
    return {shop,pier,director,title,marks,actions,validate,drawing,finish,consider,atShop,clerk,published,
      agreed,screening,heard,canShow,apply,trip,arrive,leave,memory,reply}
  }
  if(typeof module==='object')module.exports=create
  else root.createShortFilm=create
})(globalThis)
