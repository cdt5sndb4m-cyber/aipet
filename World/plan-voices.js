// 各自的想法、可以当面留下的两种小样。私信中的口味只参与这次推荐。
(function(root){
  'use strict'
  const people={
    tangli:{
      title:'一口面包的声音',times:[1110,735,1290],
      choices:['把「咔嚓」写在辫尾','给面包心画一朵云'],
      keeps:['咔嚓！我给辫尾那两个字描了个脆生生的边。','你画的云正好卧在面包心里，我都舍不得揪了。'],
      again:['上次那个「咔嚓」，这回想给它配幅画。','还想画朵云吗？我给它留点儿地方！']
    },
    kimi:{
      title:'星星旁边的月亮',times:[1290,1110,735],
      choices:['留一弯细月','点一串星星'],
      keeps:['嗯。你留的那弯细月，刚好盛得住一点光。','你点的那串星星……像面包屑，一路落到了月亮边。'],
      again:['你那弯月亮旁边，还能坐几颗星星。','上次那串星星，我想沿着它找个地方落笔。']
    },
    yuanbao:{
      title:'邮戳外面那一圈',times:[1110,735,1290],
      choices:['刻一圈小浪花','添一艘邮船'],
      keeps:['叮！你那圈浪花刚好绕了一整圈，纸样我收好啦。','邮船靠岸！你看看，船头差一点儿就驶出纸样啦。'],
      again:['上回那圈浪花还缺条小船！','叮铃！给上次那艘邮船找点浪花吧？']
    },
    wenxin:{
      title:'两声钟之间',times:[735,1290,1110],
      choices:['在两笔之间留白','补一笔淡墨'],
      keeps:['你留的那道白，正好把两声钟隔开了。','那一点淡墨落下来，第二声就有了回音。'],
      again:['记得你那道留白。这次想试一笔浅的。','上次那笔淡墨很好。还想请你替我停一次笔。']
    }
  }
  const hold={date:'已经有约，等空下来再想。',sleep:'等睡醒再看时间。',space:'今天先各忙各的，明天再想。',busy:'先忙完手上的事。',friend:'先去给朋友搭把手。',tired:'想先歇一会儿。',hungry:'有点饿，吃过饭再说。',calendar:'要再对一对班表和来回的路程。'}
  function create(E,B){
    const R=E.residents,roles={...people,...R.dates}
    const place=k=>B.places[k].name
    function places(a,p){
      const old=a.planMemory
      if(R.extra(a.id)){
        const {place,inside}=roles[a.id]
        if(p.cause.reason==='review')return ['books',...(inside?[inside]:[]),place]
        const shelter=inside?[inside,'books']:['books']
        return p.cause.path===0?[place,...shelter]:[...shelter,place]
      }
      if(a.id==='tangli'){
        // 上回没买齐就先约不花钱的地方。第一次只提公共场所，熟悉后才考虑请客。
        const first=p.cause.taste==='crust'||old?.pick===0?['pier','books']:['books','pier']
        return a.kept&&!a.caution&&!['empty','gave'].includes(old?.result)?['cafe','store',...first]:first
      }
      if(a.id==='kimi')return p.cause.model==='loaf'||old?.pick===1?['books','pier']:['pier','books']
      if(a.id==='yuanbao')return old?.pick===0?['books','pier']:['pier','books']
      return old?.pick===1?['pier','books']:['books','pier']
    }
    function score(a,minute){
      const i=roles[a.id].times.indexOf(minute)
      return i<0?-12:6-i*3
    }
    function prefer(a,valid){
      const favorite=a.cafeTaste
      if(favorite?.count===2){
        const goal=favorite.choice==='crust'?'pier':'books'
        if(valid.includes(goal))return goal
      }
      return valid[0]
    }
    function source(c,id){
      if(R.extra(id))return R.voice.fact(id,c)
      if(c.kind==='meal')return '一起吃了'+c.dish
      if(c.kind==='bake')return '那炉'+E.bread.name[c.taste]+'辫子面包出炉了'
      if(c.kind==='ink')return '照着'+(c.model==='loaf'?'柜台上的面包':'棠梨的配方')+'给口感卡添了画'
      if(c.kind==='stamp')return '给 '+c.count+' 张明信片盖了邮戳'
      return '画完了 '+c.count+' 张明信片的封面'
    }
    function invite(a,p,where){
      if(R.extra(a.id)){
        const {place,inside,idea,ask}=roles[a.id]
        return (where===inside?idea:R.voice.goal(a.id,where===place?0:1))+ask
      }
      const c=p.cause,meal=c.kind==='meal',outside=where==='pier'
      if(a.id==='tangli'){
        const start=meal?'吃饭时就想问你啦。':a.cafeTaste?.count===2?'':'还记得那炉辫子面包吗？'
        return start+(B.shops.includes(where)?'要不要陪我做一页面包手记？这次我请客！':
          outside?'去听听浪花吧！我想找个跟脆边一样好听的词儿。':
          a.cafeTaste?.choice==='crust'&&a.cafeTaste.count===2?'找个安静的地方写写看？我想把咔嚓那一声也夹进手记里。':
            '来帮我画一页面包手记吧！软乎乎那一口，要怎么画才好呢？')
      }
      if(a.id==='kimi')return (meal?'上回吃完饭，有点想画画。':c.model==='loaf'?'那份面包的弧线，像月牙。':'照着字画的那颗星星，好像有点孤单。')+
        (outside?'想去海边找找月亮。你愿意陪我吗？':'嗯……想找张安静的桌子，和你一起画夜空。')
      if(a.id==='yuanbao')return (meal?'叮铃！上次没来得及问你。':'叮！印章盖得越多，越想给它换个花边！')+
        (outside?'想跟你去码头找个好图案！':'来翻翻船图吧？咱们另画张纸样，信件可不能乱动。')
      return (meal?'那顿饭的声音，还留在心里。':'画完封面，想把钟声也画进去。')+
        (outside?'去码头听一听水声吧。你来帮我停笔。':'图书馆有张长桌。请你陪我试一笔，可以吗？')
    }
    const keepsake=a=>roles[a.id].keeps[a.planMemory.pick]
    function facts(a){
      const old=a.planMemory
      const food=old.result==='empty'?'那次没买到吃的。':old.result==='gave'?'只买到给你的那一份。':
        old.result==='shared'?'那次买了两份吃的。':''
      return E.stamp(old.time)+'，我们在'+place(old.place)+'见了面。'+food
    }
    function recall(a){
      return facts(a)+(a.planMemory.pick!=null?keepsake(a):
        a.intention?.phase==='met'?'还来得及在纸上添一笔呢。':'那回没在纸上留笔。')
    }
    function describe(a,p,where){
      const person=roles[a.id],old=a.planMemory,met=old?.from===p.cause.at
      const prior=old?.pick!=null&&!met?person.again[old.pick]:''
      const reason=B.shops.includes(where)?'这会儿没留餐，到时看柜台的余量和价格。':
        p.cause.reason==='review'&&where==='books'?'前两天和朋友互看了草稿，想找张大桌子再理一理。':
        p.sky==='雨'?'那会儿有雨，约在屋里。':
        a.id==='tangli'&&['empty','gave'].includes(old?.result)?'上回没买齐，这次只带笔和纸。':''
      const n=a.cafeTaste
      const preference=E.conversation.reason(a,where)||(n?.count===2?'记得你喜欢'+E.bread.name[n.choice]+'。':'')
      return {title:person.title,source:source(p.cause,a.id),choicesText:person.choices,
        quote:where?preference+invite(a,p,where):'',prior,reason,hold:hold[p.hold]||'',
        memory:old?(met?facts(a):recall(a)):'',picked:met?old.pick:undefined,
        kept:met&&old.pick!=null?keepsake(a):'',paid:met?old.paid:0}
    }
    return {places,score,prefer,describe,keepsake,recall}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayPlanVoices=create
})(globalThis)
