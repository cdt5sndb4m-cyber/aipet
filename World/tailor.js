// 织岸的款号在本地、社区服和存档里一致。价格与版型只从目录读取。
(function(root){
  'use strict'
  const site='zhonglou9',slots=['coat','bottom','shoes'],tones=['dye','hem','sole']
  // Palette indices are part of the local save and community protocol.
  const dyeNames=['朱红','松绿','靛蓝','莓果','葡萄紫','蜜橘','夜灰','湖蓝']
  const palette=['#bc4539','#27866d','#415d9f','#a54575','#794f9b','#de8c32','#364054','#56aabb']
  const styles=['海风休闲','花园茶会','港口工装','夜航学院']
  const occasions={home:'居家',work:'上班',social:'赴约',out:'出门',shop:'试衣'}
  const labels=['晴','多云','雨']
  const goods=[
    ['slicker','潮汐雨衣',0,4,7,5,0,'挡雨的双排扣和反光条','雨','out'],
    ['blazer','海军绀西装',0,5,8,2,3,'金色滚边与领结','多云','work'],
    ['denim','码头牛仔裤',1,6,5,2,2,'撞色补丁和明线','多云','work'],
    ['petal','铃兰百褶裙',1,7,6,3,1,'铃兰刺绣和双层裙摆','晴','social'],
    ['wellies','灯塔雨靴',2,3,4,5,2,'防滑厚底和白色靴口','雨','out'],
    ['mary','月桂搭扣鞋',2,4,5,0,1,'金色搭扣和浅口鞋面','晴','social']
  ].map(([id,item,part,index,price,color,style,detail,sky,occasion])=>
    ({id,item,part,index,price,color,style,detail,sky,occasion,key:slots[part],tone:tones[part]}))
  const find=id=>goods.find(g=>g.id===id)
  const product=(key,index)=>goods.find(g=>g.key===key&&g.index===index)
  const owns=(player,g)=>!!player.items?.some(p=>p.site===site&&p.item===g.item)
  const rack=(count=0)=>Object.fromEntries(goods.map(g=>[g.id,count]))
  function wardrobe(seed,id){
    let i=seed
    for(const letter of id)i=Math.imul(i^letter.charCodeAt(0),16777619)
    i=(i^(i>>>13))>>>0
    return {style:i%4,tint:(i>>>4)%8,pace:1+(i>>>9)%3,receipts:[]}
  }
  const owned=(w,g)=>w.receipts.some(r=>r.id===g.id)
  // 每种偏好至少有两种出门搭配。基础款保留给没有买过衣服的住户。
  const casual=[[1,4,2],[3,1,1],[0,2,0],[2,3,1]]
  // 海风、茶会、工装、学院各有聚餐搭配。已购买的单品仍按偏好和天气覆盖各个部位。
  const dining=[[1,3,2],[3,5,1],[0,2,2],[2,3,0]]
  const outfit=(style,occasion,sky)=>{
    if(occasion==='home')return [0,style%2?1:0,2]
    if(occasion==='work')return [2,style%2?3:2,0]
    if(sky==='雨')return [1,2,0]
    if(occasion==='social')return dining[style]
    return casual[style]
  }
  function score(w,g,sky,occasion){
    if(sky!=='雨'&&g.sky==='雨')return -10
    return (g.style===w.style?5:0)+(g.sky===sky?(sky==='雨'?16:3):0)+
      (g.occasion===occasion?7:0)+(occasion==='work'&&g.occasion==='social'?-6:0)
  }
  function choose(w,cash,stock,sky,occasion,now,reserve=4){
    const last=w.receipts.at(-1)
    if(last?.at!==undefined&&Math.floor(now/1440)-Math.floor(last.at/1440)<w.pace)return
    const rank=g=>score(w,g,sky,occasion)+(w.receipts.some(r=>find(r.id).part===g.part)?0:2)
    return goods.filter(g=>stock[g.id]>0&&!owned(w,g)&&g.price+reserve<=cash&&score(w,g,sky,occasion)>=3)
      .sort((a,b)=>rank(b)-rank(a)||a.price-b.price)[0]
  }
  // 自带套装只占未被商店单品替换的部位，仍使用已有槽位，无需往存档写入新款号。
  const signatures={
    qianqian:[3,5,0,'竹叶立领衫','玉结围裙','青绿系带靴'],
    wenwen:[3,3,1,'浪花水手衫','珊瑚花边裙','海蓝长靴'],
    gpt:[3,1,1,'银花束腰衫','白龙曳尾裙','银花系带鞋'],
    shen:[3,1,1,'鲸尾领结衫','海浪围裙','蓝鲸扣鞋'],
    gemini:[3,1,1,'双星礼服','星云纱裙','星芒舞鞋'],
    grok:[3,3,0,'蔷薇束腰衣','酒红叠裙','玫瑰短靴'],
    claude:[3,5,1,'向日葵衬衫','麦穗长裙','棕色系带鞋'],
    qwen:[3,3,1,'鸢尾小礼服','折扇花边裙','蓝花扣鞋'],
    kimi:[3,5,1,'月相斗篷','月白蕾丝裙','交叉带鞋'],
    glm:[3,1,1,'银铃衬衫','棋格褶裙','黑色扣鞋'],
    doubao:[0,4,2,'薄荷短夹克','放映员短裤','撞色球鞋'],
    yuanbao:[2,2,0,'松绿邮差服','橄榄长裤','邮差短靴'],
    wenxin:[3,5,1,'白鹤交领衫','水墨长裙','绣鹤布鞋'],
    chengxi:[1,3,0,'潮间带披肩','浪花百褶裙','观潮短靴'],
    tangli:[3,1,0,'麦香衬衫','烘焙围裙','栗色短靴'],
    wandeng:[2,5,0,'夜巡呢外套','暮紫长裙','金扣短靴']
  }
  const signature=id=>Object.hasOwn(signatures,id)?signatures[id]:null
  const names=(suit,F,id)=>slots.map((k,i)=>{
    const row=signature(id)
    return row&&row[i]===suit[k]?row[i+3]:F.options[k][suit[k]]
  })
  // 老城的常服与工作服共用主色。上衣、下装、鞋、衣色、下装色、赴约上衣。
  // 这些是自带基础款，商店单品仍按原来的偏好和库存逐件替换。
  const locals=[
    [0,2,0,0,6,3],[1,1,1,1,1,3],[2,2,0,2,6,3],
    [3,1,1,3,3,1],[1,3,1,7,1,3],[0,2,0,1,6,3],[1,1,1,0,0,3],
    [2,2,0,2,6,3],[1,5,1,4,4,3],[0,2,0,5,6,2],[3,5,1,4,2,2],[2,2,0,6,6,3],
    [3,5,1,3,0,1],[0,2,0,0,6,3],[2,2,0,7,2,3],[1,1,1,3,4,3],
    [2,2,0,1,6,3],[3,5,1,4,4,1],[2,2,0,6,2,3],[0,2,0,0,6,2]
  ]
  const local=id=>/^npc\d+$/.test(id)?locals[Number(id.slice(3))]:null
  // 布料的暗部用夜灰或同色，方便相邻的衣摆、长裤和鞋子连成一套。
  function townClothes(w,sky,occasion,id,frame){
    const kit=local(id),home=occasion==='home',social=occasion==='social'
    if(kit&&!(sky==='雨'&&['out','shop'].includes(occasion))){
      const [coat,bottom,shoes,dye,hem,date]=kit
      return {coat:home?0:social?date:coat,bottom:home&&bottom===5?1:bottom,shoes:home?2:shoes,dye,hem,sole:shoes?hem:6}
    }
    const [coat,bottom,shoes]=outfit(w.style,occasion,sky)
    if(frame!=null){
      const trousers=frame!==0||bottom===2
      return {coat,bottom:trousers?2:bottom,shoes:trousers?home?2:0:shoes,
        dye:w.tint,hem:trousers?6:[0,1,2,3,4,0,2,2][w.tint],sole:trousers?6:w.tint}
    }
    return {coat,bottom,shoes,dye:w.tint,hem:(w.tint+5)%8,sole:6}
  }
  function wear(w,sky,occasion,trial,id,frame){
    const row=signature(id)
    const suit=row?{coat:row[0],bottom:row[1],shoes:row[2],dye:w.tint,hem:(w.tint+5)%8,sole:6}:
      townClothes(w,sky,occasion,id,frame)
    // 试穿优先于日程。上班穿西装，赴约穿礼裙，在外遇雨先换防雨单品。
    const matches=g=>!row||(
      sky==='雨'&&occasion!=='work'?g.sky==='雨':
      g.sky!=='雨'&&(g.occasion===occasion||occasion==='out'&&g.style===w.style&&g.occasion!=='work'))
    if(occasion!=='home')for(const key of slots){
      const g=goods.filter(g=>g.key===key&&owned(w,g)&&matches(g)&&score(w,g,sky,occasion)>=3)
        .sort((a,b)=>score(w,b,sky,occasion)-score(w,a,sky,occasion))[0]
      if(g){suit[key]=g.index;suit[g.tone]=g.style===w.style?w.tint:g.color}
    }
    if(trial){suit[trial.key]=trial.index;suit[trial.tone]=trial.color}
    return {suit,sky,occasion}
  }
  function fit(person,suit,F,uniform=false){
    const {coat,...parts}=suit
    return {...person,coat,look:{...F.dress(person.look,person.coat),...parts},dressed:true,uniform}
  }
  function tryOn(player,g,F){
    const f=F.dress(player.look,player.coat)
    const next={look:{...f,[g.tone]:g.color},coat:player.coat}
    if(g.key==='coat')next.coat=g.index
    else next.look[g.key]=g.index
    return next
  }
  function check(player,suit){
    for(const g of goods)if(suit[g.key]===g.index&&!owns(player,g))throw Error('先去织岸服装店买下'+g.item+'吧')
  }
  function sale(w,g,stock,at){
    if(!g||!stock[g.id]||owned(w,g))throw Error('织岸货物已售出或重复购买')
    stock[g.id]--
    w.receipts.push({id:g.id,at})
  }
  const skyAt=t=>['晴','多云','晴','雨','多云','雨'][((Math.floor((t-300)/1440)%6)+6)%6]
  const api={skyAt,site,goods,find,product,slots,tones,dyeNames,palette,styles,occasions,labels,owns,rack,wardrobe,owned,choose,signature,local,names,wear,fit,tryOn,check,sale}
  if(typeof module==='object')module.exports=api
  else root.BayTailor=api
})(globalThis)
