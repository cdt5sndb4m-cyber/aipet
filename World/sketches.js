(function(root){
  'use strict'
  // 每条街挑一个能从公共空间观察的对象。手账是玩家自己的活动和作品。
  function sketches(E){
    const {city:C,presence:P,weather,log,clock}=E
    const views={
      zhonglou1:['钟楼的长针','把长针画得比短针细一半，才有了走动的感觉。'],
      boli88:['对面的阳台','隔壁把床单晾在栏杆上。风一吹，半栋楼的窗子都藏起来了。'],
      heishi8:['旧货铺橱窗','玻璃上映着对街的招牌，和橱窗里的相机叠在了一起。'],
      chaoxi21:['渡轮靠岸','栈桥底下的缆绳一头松一头紧，画到第三次才顺手。'],
      dengshou9:['海平线','平台的栏杆刚好把海面分成了三格。'],
      beike30:['两把高脚椅','我在椅背之间留了点空白，刚好能放下那面小红旗。'],
      tushu1:['六层的窗','从路口往上看，图书馆顶楼的玻璃像一条窄窄的海。'],
      yunshang12:['梯田的弧线','从木台边缘往下描，田埂一圈一圈铺到了山脚。'],
      xingang70:['仓库外的车辙','我没进收货区，在路边照着地上的轮印画了一条弯道。']
    }
    const subjects=[
      ['冰筐','把刚上岸的鱼和筐沿都留成白色，靠两道细线分开。'],
      ['秧盘','一盘盘嫩苗排成斜线，靠墙那排只剩一小块绿。'],
      ['旧卷','画到纸张的毛边时，铅笔尖恰好折了。'],
      ['开场前','等人群往里走了几步，才看清海报上那张脸。'],
      ['货场','吊钩悬在两摞集装箱之间，地上的影子刚好落在车辙里。'],
      ['倒影','玻璃外墙把对面的楼折成一段一段，接缝刚好穿过云层。'],
      ['经纬','从织机上垂下来的几束线，到了布面就看不出头尾了。'],
      ['船台','木架托住船底，两端的弧线比我以为的要平。']
    ]
    for(const z of C.zones.slice(1)){
      const [subject,note]=subjects[z.ward]
      views[z.source]=[z.name+' · '+subject,note]
    }
    const shop='chaoxi11'
    const minutes=s=>12-3*Math.min(2,Math.floor(s.player.pages.length/3))
    function start(s,site,mark){
      P.ensureFree(s)
      const p=s.player
      if(!Object.hasOwn(views,site)||p.site!==site)throw Error('请走到取景处再动笔')
      if(p.pages.some(r=>r.site===site))throw Error('这一页已经完成了')
      if(mark!==undefined)E.film.validate(s,site,mark)
      const until=s.now+minutes(s)
      if(until>E.DAY*3650)throw Error('时间超出范围')
      const witnesses=s.ids.filter(id=>{
        const a=s.actors[id]
        return a.place!=='home'&&a.next>until&&['rest','eat','practice'].includes(a.mode)&&P.locate(s,id).room===p.room
      })
      p.busy={kind:'sketch',until,since:s.now,sky:weather(s),site,witnesses}
      if(mark!==undefined)p.busy.mark=mark
      return '开始画《'+views[site][0]+'》，预计 '+clock(until)+' 完成'
    }
    function finish(s,work){
      const {since,sky,site,witnesses}=work
      const here=s.player
      const who=witnesses.filter(id=>P.locate(s,id).room===here.room)
      const [title,detail]=views[site]
      const local=E.groceries.local(s,C.sites[site].zone,sky==='雨').find(p=>p.site===site&&p.mode==='work')
      const line=local?'画完时，'+local.name+'还在'+C.sites[site].title+'当班。':''
      const light=sky==='雨'?'躲在檐下，纸边还是沾到了雨点。':since%1440<360||since%1440>=1140?'借着路灯，铅笔的影子落在纸上。':'这张从最亮的地方开始留白。'
      const event=log(s,'sketch',who,here.name+'在'+C.sites[site].title+'画了《'+title+'》'+(who.length?'，有人停下来看了会儿':''),{site})
      const page={site,title,since,sky,detail:light+detail+line,finished:s.now,event:event.id,who}
      here.pages.push(page)
      if(work.mark!==undefined){
        page.mark=work.mark
        E.film.finish(s,page)
      }
    }
    function submit(s){
      P.ensureFree(s)
      const p=s.player,n=C.onDuty(shop,s.now)
      if(p.site!==shop||!n)throw Error('请在 10:00 到 20:00 之间把速写送到潮汐书屋')
      if(p.pages.length-p.published<3)throw Error('还需要攒够三张新速写')
      const batch=p.pages.slice(p.published,p.published+3)
      if(s.floor?.supply){
        if(s.floor.fund<8)throw Error('书屋周转金不足，请稍后再来')
        s.floor.fund-=8
      }
      p.cash+=8;p.published+=3
      const line=n.name+'收下了《'+batch.map(x=>x.title).join('》《')+'》，付了 8 金币稿费'
      log(s,'publish',[],line,{clerk:n.id,site:shop,amount:8,sources:batch.map(x=>x.event)})
      return line
    }
    return {views,shop,minutes,start,finish,submit}
  }
  if(typeof module==='object')module.exports=sketches
  else root.createBaySketches=sketches
})(globalThis)
