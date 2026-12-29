// 各自的见面记忆。用日程和换装指令还原，查询、渲染、私聊都不会制造一次见面。
(function(root){
  'use strict'
  function encounters(E,F,T){
    const C=E.city,P=E.presence
    function visible(s,id){
      const p=s.player,a=s.actors[id]
      if(!s.tailoring||!p.look||!p.room||p.trip||!a||!P.known(s,id)||a.travel||
        ['sleep','walk','shop'].includes(a.mode))return false
      const room=C.roomFor(s,id,a.place)
      if(!room||room.site!==p.site||room.key!==p.room)return false
      if(a.place==='foyer')return p.busy?.kind==='host'&&p.busy.id===id
      return a.place==='home'?p.busy?.id===id:E.open(a.place,s.now)||p.busy?.id===id
    }
    const colors=['朱红','松绿','靛蓝','莓果','葡萄紫','蜜橘','夜灰','湖蓝']
    const hairColors=['墨色','棕色','橘红','金色','青色','紫色','银白','粉色']
    function style(p){
      const f=F.dress(p.look,p.coat)
      return {hair:hairColors[f.color]+F.options.hair[f.hair],
        wearing:T.names({...f,coat:p.coat},F),colors:T.tones.map(k=>colors[f[k]]),
        extras:['extra','clip','bag'].filter(k=>f[k]).map(k=>F.options[k][f[k]])}
    }
    function differences(before,now){
      const changes=[]
      if(before.hair!==now.hair)changes.push('从'+before.hair+'换成了'+now.hair)
      now.wearing.forEach((item,i)=>{
        if(before.wearing[i]!==item)changes.push('把'+before.wearing[i]+'换成了'+item)
        else if(before.colors[i]!==now.colors[i])changes.push(item+'从'+before.colors[i]+'换成了'+now.colors[i])
      })
      for(const item of now.extras)if(!before.extras.includes(item))changes.push('多了'+item)
      for(const item of before.extras)if(!now.extras.includes(item))changes.push('收起了'+item)
      return changes
    }
    function remember(s,id,introduction=false){
      const p=s.player
      if(!s.tailoring||!p.look||!introduction&&!visible(s,id))return
      const contact=p.contacts[id]
      const look={time:s.now,site:p.site,atDoor:!p.room,...style(p)}
      if(introduction)contact.first=look
      if(contact.seen&&differences(contact.seen,look).length)contact.prior=contact.seen
      contact.seen=look
    }
    function notice(s){
      if(!s.tailoring||!s.player.room)return
      for(const id of Object.keys(s.player.contacts))remember(s,id)
    }
    function latest(s,id){
      const pics=s.player.photos||[]
      for(let i=pics.length-1;i>=0;i--)if(pics[i].id===id)return pics[i]
    }
    function reason(s,id){
      const a=s.actors[id],p=s.player
      if(!P.known(s,id))return '先当面认识一下吧。'
      if(!visible(s,id))return '等两个人在同一间屋里或同一个公共场所再拍吧。'
      if(latest(s,id)?.time===s.now)return '这一分钟已经拍过啦。'
      if((p.busy||a.mode==='together')&&!(p.busy?.id===id&&p.busy.kind==='attend'))return '先把手头的事做完吧。'
      // 值班时只在刚打完招呼的短暂空隙合影，不打断烘焙、上菜等操作。
      if(a.mode==='work'){
        if(s.now-p.contacts[id].since>=2||['knead','plate','oven','light','scope'].includes(E.daily.actor(s,a).task))
          return '还在值班，等下班再一起拍吧。'
      }else if(!['rest','practice','wait','together'].includes(a.mode))return '现在腾不出手，等会儿再拍吧。'
      return ''
    }
    function take(s,id){
      const why=reason(s,id)
      if(why)throw Error(why)
      const p=s.player,b=C.sites[p.site],profile=s.roster[id]
      const {suit,uniform}=E.dressing.current(s,id)
      const rack=s.floor.retail[p.site]?.rack
      const shot={id,time:s.now,site:p.site,sky:E.weather(s),wall:E.real.wall(s),date:E.real.label(s),
        stock:b.bazaar?s.groceries.rows[b.zone].stock:E.counter(s,p.site)?.stock??null,
        rack:rack?{...rack}:null,player:{name:p.name,coat:p.coat,look:{...p.look}},
        suit:{...suit},uniform}
      if(!p.photos)p.photos=[]
      p.photos.push(shot)
      remember(s,id)
      E.log(s,'photo',[id],p.name+'和'+profile.name+'在'+b.title+'拍了张合照',{site:p.site})
      return '和'+profile.name+'的合照已收入相册'
    }
    function describe(look){
      const b=C.sites[look.site]
      return {when:E.stamp(look.time),where:b.kind==='home'?(look.atDoor?'家门口':'家里'):b.title,
        hair:look.hair,wearing:[...look.wearing],colors:[...look.colors],extras:[...look.extras]}
    }
    function facts(s,id){
      const contact=s.player.contacts[id]
      if(!contact||!s.tailoring)return {}
      const here=visible(s,id),photo=latest(s,id)
      const seen=here?{time:s.now,site:s.player.site,...style(s.player)}:contact.seen
      const result={}
      if(seen)result.playerOutfit={here,...describe(seen)}
      if(here&&contact.prior)result.playerOutfit.changes=differences(contact.prior,seen)
      if(photo)result.lastPhoto={...describe({...photo,...style(photo.player)}),weather:photo.sky,
        residentWearing:s.roster[id].picture?null:T.names(photo.suit,F,id)}
      return result
    }
    function comment(s,id,text,f){
      const shot=f.lastPhoto,live=f.playerOutfit
      const photo=/合照|合影|拍照|照片|一起拍/.test(text)
      const outfit=/穿|衣服|这(一)?身|外套|裤子|裙子|发型|头发|发色|鞋|靴|发夹|眼镜|搭配|配饰|换了什么/.test(text)
      if(photo){
        if(!shot)return '我们还没合过影。下次见面，一起拍一张吧。'
        const ours=shot.residentWearing
        return '记得呀，'+shot.when+'，在'+shot.where+'。你穿着'+shot.wearing.join('、')+'。'+
          (ours?'我那天穿的是'+ours[0]+'。':'')
      }
      if(/我.{0,6}(哪里变了|哪儿变了|有啥变化|有什么变化|换了什么|哪里不同|跟上次一样|有什么不一样)|看出我.{0,4}变化/.test(text)){
        if(!live?.here)return '隔着屏幕我看不见呀，等见了面再让我猜猜。'
        if(!live.changes?.length)return '我只记得你这一身，还没看出来哪里变了。'
        return f.playerAddress+'，我看出来了！'+live.changes.slice(0,3).join('，')+'。'
      }
      const you=/我(的|这|那|今天|现在|上次|当时|那天|刚才|穿|换|头发|发型|发色|戴|脚上|身上|新|看起来)|我.{0,6}(穿|换了|这身)|你觉得这一?身/.test(text)
      if(!outfit||!you||/我(想穿|要穿|该穿|应该穿|适合|可以穿|能穿|帮你|问你|猜你|觉得你)|你(今天|现在|那天)?穿/.test(text))return
      const first=/初见|初次|第一次|刚认识/.test(text)
      const contact=s.player.contacts[id]
      const prior=live?.here&&/上次|上一身|之前/.test(text)?contact?.prior:null
      const look=first?(contact?.first&&describe(contact.first)):prior?describe(prior):live
      if(!look)return first?'第一次见面时的衣服，我已经想不起来了。':'我还没见过你这身打扮。下次碰面让我看看吧。'
      const hair=/发型|头发|发色/.test(text),extras=/眼镜|发夹|配饰|戴/.test(text)
      const where=look.here?f.playerAddress+'，':(first?'刚认识那天，':prior?'上次那套我记得，':'我上次见到你是')+look.when+'，在'+look.where+'。那会儿'
      const what=hair?'你留着'+look.hair:extras?(look.extras.length?'我看到了你的'+look.extras.join('、'):'没看见你戴配饰'):
        '你穿的是'+look.colors[0]+'的'+look.wearing[0]+'，配'+look.wearing[1]+'和'+look.wearing[2]
      return where+what+'。'+(!first&&!look.here&&!prior?'现在有没有换，我就不知道啦。':'')
    }
    return {visible,remember,notice,reason,take,latest,style,facts,comment}
  }
  if(typeof module==='object')module.exports=encounters
  else root.createBayEncounters=encounters
})(globalThis)
