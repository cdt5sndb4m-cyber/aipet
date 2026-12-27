(function(root) {
  'use strict'
  if(typeof module==='object') require('./addresses.js')
  const roads=root.BayAddresses
  const blocks=['yunshang','heishi','dengshou','tushu','zhonglou','chaoxi','xingang','boli','beike']
  const lanes=['西山支路','学府街','港湾大道','滨海步道']
  const sites={}, homes={}, doors={}
  const venues={store:'boli66',cafe:'boli92',canteen:'tushu20',pier:'chaoxi21',
    books:'tushu1',plaza:'zhonglou1',light:'dengshou2',track:'tushu26'}
  const additions={
    chaoxi:[21,'渡轮码头','客运站','趸船和栈桥之间的集合点。'],
    tushu:[26,'大学操场','看台','沿海风向铺设的红色跑道。']
  }
  const width=2320,height=1390, left=90, span=710, streets=[]
  for(const [i,id] of blocks.entries()) {
    const row=Math.floor(i/3), col=i%3
    const road={...roads[id],id,x:left+col*span,y:325+row*385,sites:[]}
    streets.push(road)
    const list=road.spots.slice()
    if(additions[id]){
      const [number,title,building,detail]=additions[id]
      list.push({number,title,building,detail,floor:1,door:'001',kind:'facility'})
    }
    for(const spot of list) {
      const ref=id+spot.number
      if(!sites[ref]){
        sites[ref]={id:ref,road:id,address:road.name+' '+spot.number+' 号',number:spot.number,
          title:spot.title || (id==='boli'?'海湾公寓':road.name+'公寓'),kind:spot.kind,
          place:Object.keys(venues).find(k=>venues[k]===ref),rooms:[]}
        road.sites.push(ref)
      }
      const room={...spot,site:ref,key:ref+'_'+spot.door}
      sites[ref].rooms.push(room)
      doors[room.key]=room
      if(room.resident)homes[room.resident]=room.key
    }
    road.sites.forEach((ref,k)=>{
      const b=sites[ref]
      b.x=Math.round(road.x+62+(k+.5)*(span-124)/road.sites.length); b.y=road.y-60
    })
  }
  // 每栋公寓的空房有独立门牌。楼下商铺和楼上住户不会共用房间 ID。
  const vacancies=[]
  for(const id of blocks){
    const building=sites[streets.find(r=>r.id===id).sites.find(k=>sites[k].kind==='home')]
    for(const n of [5,6]){
      const floor=building.rooms[0].floor, door=String(floor*100+n)
      const room={site:building.id,building:building.rooms[0].building,kind:'vacant',title:'空房',floor,door,key:building.id+'_'+door,detail:'可登记入住的独立住宅。'}
      building.rooms.push(room);doors[room.key]=room;vacancies.push(room.key)
    }
  }
  const roomLabel=r=>r.building+' · '+r.floor+' 楼 '+r.door+' 室'
  const address=room=>sites[room.site].address+' · '+roomLabel(room)
  function roomFor(s,id,place) {
    return place==='home'?doors[s.roster[id].home || homes[id]]:sites[venues[place]].rooms[0]
  }
  function occupied(s,key) {return s.ids.find(id=>(s.roster[id].home||homes[id])===key)}
  const routeCache=new Map()
  function route(from,to) {
    const key=from+'/'+to
    if(routeCache.has(key))return routeCache.get(key)
    const src=sites[from],dst=sites[to], points=[{x:src.x,y:src.y,d:0}]
    let distance=0
    function add(x,y,street){
      const prev=points.at(-1)
      if(x===prev.x&&y===prev.y) return
      distance+=Math.abs(x-prev.x)+Math.abs(y-prev.y)
      points.push({x,y,d:distance,street})
    }
    if(from!==to){
      const start=src.y+60,end=dst.y+60
      add(src.x,start,roads[src.road].name)
      const across=(x,y)=>{
        const last=points.at(-1).x
        const markers=lanes.map((_,i)=>left+i*span).filter(n=>n>Math.min(last,x)&&n<Math.max(last,x))
        if(x<last)markers.reverse()
        for(const stop of [...markers,x]){
          const index=Math.floor(((points.at(-1).x+stop)/2-left)/span)
          add(stop,y,streets[Math.round((y-325)/385)*3+index].name)
        }
      }
      if(start!==end){
        const costs=lanes.map((_,i)=>Math.abs(src.x-left-i*span)+Math.abs(dst.x-left-i*span))
        const lane=costs.indexOf(Math.min(...costs)),x=left+lane*span
        across(x,start); add(x,end,lanes[lane])
      }
      across(dst.x,end); add(dst.x,dst.y,roads[dst.road].name)
    }
    const result={from,to,points,distance,meters:Math.round(distance*.40)}
    routeCache.set(key,result)
    return result
  }
  function point(path,fraction){
    const d=Math.min(1,Math.max(0,fraction))*path.distance
    const idx=path.points.findIndex((p,i)=>i>0&&p.d>=d)
    if(idx<1)return path.points.at(-1)
    const a=path.points[idx-1],b=path.points[idx],t=(d-a.d)/(b.d-a.d)
    return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),street:b.street,left:b.x<a.x}
  }
  function duration(path,rain){
    return path.distance ? Math.min(12,Math.max(2,Math.ceil(path.distance/140)))*(rain?2:1) : 0
  }
  function trip(s,a,from,to){
    return route(roomFor(s,a.id,from).site,roomFor(s,a.id,to).site)
  }
  function position(s,a,now=s.now){
    if(!a.travel)return sites[roomFor(s,a.id,a.place).site]
    return point(trip(s,a,a.place,a.travel.dest),(now-a.travel.since)/(a.next-a.travel.since))
  }
  const counters=[
    ['store','阿远',0,480,'yunshang6'],['store','小姚',480,960,'chaoxi19'],['store','阿诚',960,1440,'beike22'],
    ['cafe','若南',480,900,'heishi4'],['cafe','林夏',900,1320,'boli88'],
    ['canteen','何师傅',660,960,'tushu9'],['canteen','许姨',960,1240,'zhonglou5']
  ]
  const localShops=[
    ['chaoxi3','老陈',420,840,'鱼丸汤',3],['chaoxi11','书屋阿青',600,1200,'旧海图',4],
    ['heishi2','方师傅',480,1020,'铜门铃',6],['heishi8','阿洛',600,1140,'旧相机',9],
    ['heishi12','徐伯',540,1020,'怀表',7],['zhonglou9','秀姐',570,1170,'帆布包',5],
    ['zhonglou17','郑泽',660,1320,'黄鱼面',4],['beike6','海哥',480,1080,'冲浪蜡',2],
    ['beike26','岚姐',1020,1380,'烤虾',5],['tushu12','杜叔',480,1230,'手账本',2],
    ['dengshou5','周姨',540,1140,'岩茶',3],['yunshang9','老李',420,1020,'云雾茶',4],
    ['xingang55','范叔',360,1140,'盒饭',3]
  ]
  const staff=counters.map(([place,name,start,end,home])=>({site:venues[place],name,start,end,home,place}))
  for(const [i,[site,name,start,end,item,price]] of localShops.entries()){
    sites[site].goods={item,price}
    staff.push({site,name,start,end,home:name==='周姨'?'chaoxi19':name==='老李'?'yunshang6':sites[homes[Object.keys(homes)[i%9]].split('_')[0]].id})
  }
  staff.forEach((n,i)=>{n.id='npc'+i;n.homeRoom=(n.name==='周姨'||n.name==='老李')?sites[n.home].rooms[0]:{
    site:n.home,building:sites[n.home].rooms[0].building,floor:2,door:String(210+i),title:n.name+'家',kind:'neighbor',key:n.home+'_n'+i,detail:'街坊的住处。'}
    if(!doors[n.homeRoom.key]){doors[n.homeRoom.key]=n.homeRoom;sites[n.home].rooms.push(n.homeRoom)}
  })
  function onDuty(id,t){return staff.find(n=>n.site===id && t%1440>=n.start && t%1440<n.end)}
  // 错峰带饭。两人从各自住处出发，晚到的一位坐下后才有共同的饭后时间。
  const breaks=new Map()
  for(const [a,b,start,site] of [
    [4,13,525,'chaoxi3'],[2,15,615,'boli92'],[1,3,1075,'tushu20'],
    [5,9,1110,'zhonglou17'],[11,18,1142,'beike26'],[0,7,1168,'boli92'],
    [10,14,1195,'tushu20'],[17,19,1215,'zhonglou17'],[8,12,1255,'beike26'],[6,16,1295,'beike26']
  ]){
    for(const [i,j,lag] of [[a,b,0],[b,a,3]])breaks.set(staff[i].id,{start,site,lag,friend:staff[j]})
  }
  function status(n,t,rain){
    const minute=t%1440
    if(minute>=n.start && minute<n.end)return {site:n.site,mode:'work',label:'值班中'}
    const toWork=route(n.home,n.site),mins=duration(toWork,rain)
    const before=(n.start-minute+1440)%1440,after=(minute-n.end+1440)%1440
    if(n.home!==n.site && (before<=mins || after<mins)){
      const dest=before<=mins?n.site:n.home
      const path=dest===n.site?toWork:route(n.site,n.home)
      return {mode:'walk',label:dest===n.site?'上班途中':'下班回家',point:point(path,dest===n.site?1-before/mins:after/mins)}
    }
    const {start,site,lag,friend}=breaks.get(n.id)
    const begin=start+Math.floor(t/1440)%4,arrive=begin+lag,end=begin+40
    const out=route(n.home,site),walk=duration(out,rain)
    if(minute>=arrive-walk&&minute<end+walk){
      if(minute<arrive)return {mode:'walk',label:'去吃饭',point:point(out,1-(arrive-minute)/walk)}
      if(minute<begin+23)return {site,mode:'meal',label:'吃便当'}
      if(minute<end)return {site,mode:'talk',partner:friend.id,label:'和'+friend.name+'聊天'}
      return {mode:'walk',label:'饭后回家',point:point(route(site,n.home),(minute-end)/walk)}
    }
    return {site:n.home,mode:'home',label:'下班在家'}
  }
  const api={streets,roads,sites,homes,doors,venues,lanes,width,height,left,span,roomLabel,address,roomFor,
    route,point,duration,trip,position,staff,status,onDuty,vacancies,occupied}
  if(typeof module==='object')module.exports=api
  else root.BayCity=api
})(globalThis)
