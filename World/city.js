(function(root) {
  'use strict'
  if(typeof module==='object') require('./addresses.js')
  const roads={...root.BayAddresses}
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
  // 八个城区，每区八个街区。坐标采用同一套路网，街景只投影当前街区。
  const wards=[
    ['海湾','港口与旧街','鱼市','潮汐馆','航运社','船具行','冰库','海鲜行','渔具铺','渡运站','码头'],
    ['青麓','梯田与果园','种苗站','稻作社','花圃','菜场','茶园','粮仓','晒场','农机站','果园'],
    ['松庭','大学与科研','档案馆','天文台','工学院','图书馆','译社','设计院','书坊','实验室','研修院'],
    ['临川','河岸与戏院','剧院','画室','唱片行','书局','展馆','影厅','琴房','排练厅','博物馆'],
    ['江浦','物流与制造','货场','机修厂','物流园','分拣站','车库','钢构厂','集散仓','转运站','修造所'],
    ['星桥','商业与金融','商厦','会展馆','交易所','报社','百货','银行','国际中心','酒店','商行'],
    ['锦里','工艺与街坊','织坊','陶社','木工房','印坊','绣庄','瓷坊','漆器行','制衣所','纸坊'],
    ['南汀','滨水与休闲','船坞','帆船社','水族馆','海钓场','观鲸台','露营地','沙滩','游艇会','灯塔']
  ]
  const names=[
    '老城 银沙 双桅 芦渡 东埠 沙湾 望潮 栈桥','禾田 梅岭 茶山 杏坞 北麓 青藤 麦坡 云杉',
    '砚湖 知行 长风 星野 竹溪 溪亭 白塔 南苑','清音 画舫 月桥 春堤 蒹葭 望川 松鹤 碧津',
    '铸港 车坊 铜山 石渠 北船 铁桥 新浦 重云','星洲 云顶 中天 银帆 金庭 汇川 天街 远望',
    '青瓷 桑陌 石板 棉坊 南巷 绮罗 樟木 梧桐','日落 白鹭 海角 潮音 青沙 南屿 银礁 泊舟'
  ].map(v=>v.split(' '))
  const suffix=['北路','东街','里巷','西街','大道','河路','南街','新路','环路']
  const civic=['社区中心','消防站','邮政所','门诊部','公园','幼儿园','体育场','花园','客运站']
  const craft=['烘焙坊','修理铺','药房','果蔬站','便民集市','咖啡馆','早餐铺','洗衣房','面馆']
  const families='赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜'
  const given='明清小若子知嘉宁安书文江沐向林夏'
  const last='川晴风阳遥蓝和茗亭然羽霖南雪山青'
  const zones=[],wide=3*span,tall=3*385,grid=[]
  for(let i=lanes.length;i<=24;i++)lanes.push('纵贯线 '+i+' 路')
  for(let n=0;n<64;n++){
    const col=n%8,row=Math.floor(n/8),ward=Math.floor(col/2)+4*Math.floor(row/4)
    const name=names[ward][row%4*2+col%2],w=wards[ward]
    const zone={n,name,ward,region:w[0]+'区',theme:w[1],x:wide*col,y:tall*row,roads:[],locals:[]}
    zones.push(zone)
    for(let j=0;j<9;j++){
      const x=col*3+j%3,y=row*3+Math.floor(j/3),id='z'+n+'r'+j
      if(n===0){
        const r=streets[j]
        grid[y*24+x]=r;zone.roads.push(r);r.zone=0
        for(const ref of r.sites)sites[ref].zone=0
        continue
      }
      const r=roads[id]={id,zone:n,name:name+suffix[j],block:zone.region,note:w[1]+' · '+name+'街区',
        x:left+x*span,y:325+y*385,spots:[],sites:[]}
      grid[y*24+x]=r;streets.push(r);zone.roads.push(r)
      const kind=(j*5+n)%9
      const titles=[name+['里','公寓','新村','庭院','人家','嘉园','小筑','苑','家园'][j],
        name+w[2+kind],name+civic[(j+n)%9],name+craft[(j+3*n)%9]]
      for(let k=0;k<4;k++){
        const number=2+(j+3*n)%7+12*k,ref=id+'b'+number,title=titles[k]
        const b=sites[ref]={id:ref,road:id,zone:n,title,number,kind:k?'facility':'home',rooms:[],
          x:Math.round(r.x+62+((k+n+j)%4+.5)*(span-124)/4),y:r.y-60,
          address:r.name+' '+number+' 号',style:k,levels:k?1+(n+j+k)%3:6}
        const outside=k===2&&['公园','花园','体育场'].includes(civic[(j+n)%9])
        b.park=outside
        r.sites.push(ref)
        if(k===1&&kind===0)zone.source=ref
        if(k===3&&(j+3*n)%9===3){zone.orchard=ref;b.orchard=true}
        if(k===3&&(j+3*n)%9===4){zone.market=ref;b.bazaar=true}
        for(let a=0;a<(k?1:5);a++){
          const floor=k?1:(a+2),door=k?'001':String(floor*100+1)
          const room={door,floor,site:ref,key:ref+'_'+door,kind:k?'facility':a<3?'resident':'vacant',
            title:k?title:a<3?'住户':'空房',building:k?title:'1 栋',detail:k?zone.region+' · '+w[1]+'。'+title+'的公共入口。':'独立住宅。'}
          if(!k&&a>=3)vacancies.push(room.key)
          doors[room.key]=room;b.rooms.push(room);r.spots.push(room)
        }
      }
      r.sites.sort((a,b)=>sites[a].x-sites[b].x)
    }
    if(!n)continue
    for(let j=0;j<9;j++)for(let i=0;i<3;i++){
      const ix=(n-1)*27+j*3+i,code=(ix*997+331)%8192
      const person=families[code%32]+given[Math.floor(code/32)%16]+last[Math.floor(code/512)]
      const home=zone.roads[j].sites.find(id=>sites[id].kind==='home')
      const site=zone.roads[(j+1+i*2)%9].sites.find(id=>sites[id].style===i+1)
      const room=sites[home].rooms[i]
      room.title=person+'家'
      const start=site===zone.orchard?600:site===zone.market?815:j%3===2&&i!==1?780+(ix%7)*15:360+((ix*17)%21)*10
      zone.locals.push({id:'city'+ix,name:person,site,home,room:room.key,start,end:start+480,ix})
    }
  }
  const area=p=>p.zone??(Math.max(0,Math.min(7,Math.floor((p.x-left)/wide)))+8*Math.max(0,Math.min(7,Math.floor((p.y-100)/tall))))
  const project=(p,n)=>({...p,x:p.x-zones[n].x,y:p.y-zones[n].y})
  function tile(n=0){
    const z=zones[n]
    if(!z.view){
      const streets=z.roads.map(r=>project(r,n))
      const subset={}
      for(const r of streets)for(const id of r.sites)subset[id]=project(sites[id],n)
      z.view={streets,sites:subset,span}
    }
    return z.view
  }
  // 读取某一街区的班表，不把几千个路人写入个人存档或挤占联机会话。
  function appearance(i){
    // 原有脸型、发色、发型、肤色每 48 人循环。用区间序号错开服装与表情，
    // 让同一条街有不同搭配，公交、合影、住宅都能从居民编号还原同一形象。
    const face=i%48,group=Math.floor(i/48)
    const style=(face*31+Math.floor(face/4)*11+group*17)%144
    return {coat:Math.floor(style/9)%4,look:{
      shape:i%3,hair:i%4,skin:(i>>2)%4,eye:i%3,color:i%6,
      extra:Math.floor(style/36),brow:Math.floor(style/3)%3,mouth:style%3,
      gap:2+Math.floor(i/5)%3,height:2+Math.floor(i/7)%3
    }}
  }
  function locals(n,t,rain=false,delays){
    const z=zones[n],m=t%1440,rows=[]
    for(const p of z.locals){
      const {home,site,start}=p,delay=delays?.[p.ix%27],end=delay?.end??p.end
      const trip=(from,to,at,arrive=false)=>{
        const path=route(from,to),minutes=duration(path,rain),since=arrive?at-minutes:at
        if(m>=since&&m<since+minutes)return {from,to,since:t-m+since,until:t-m+since+minutes}
      }
      const journey=trip(home,site,start,true)||(!delay?.home&&(trip(site,z.market,end)||trip(z.market,home,end+34)))||null
      const work=m>=start&&m<end,market=!delay?.home&&m>=end&&m<end+34
      const stop=journey?null:work?site:market?z.market:home
      const task=journey?'approach':work?['fetch','write','serve'][p.ix%3]: 'wait'
      rows.push({...p,end,...appearance(p.ix),role:journey?'通勤':work?'当班':market?'赶集':'在家',workplace:site,site:stop,trip:journey,task,mode:journey?'walk':work?'work':market?'shop':'home',
        label:journey?'前往'+sites[journey.to].title:work?'当班':market?'下班买菜':'在家休息'})
    }
    return rows
  }
  const roomLabel=r=>r.building+' · '+r.floor+' 楼 '+r.door+' 室'
  const address=room=>sites[room.site].address+' · '+roomLabel(room)
  // 织岸有独立的零售库存，不加入餐厅与外送委托。
  venues.boutique='zhonglou9'
  venues.bookshop='chaoxi11'
  function roomFor(s,id,place) {
    if(place==='foyer')return doors.boli88_2102
    return place==='home'?doors[s.roster[id].home || homes[id]]:sites[venues[place]].rooms[0]
  }
  function occupied(s,key) {return s.ids.find(id=>(s.roster[id].home||homes[id])===key)}
  // 每个街区两处路边站点。与门牌共用道路坐标，不占用住宅或公共建筑编号。
  const stops={}
  for(const z of zones){
    for(const [axis,x,y] of [['h',1030,710],['v',800,526]]){
      const id=axis+z.n
      stops[id]={id,zone:z.n,x:z.x+x,y:z.y+y,curb:true,title:z.name+(axis==='h'?'大道站':'西街站')}
    }
  }
  const geography=(typeof module==='object'?require('./geography'):root.createCityPlan)({zones,grid,sites,stops,left,span})
  const routeCache=new Map()
  function route(from,to) {
    const key=from+'/'+to
    if(routeCache.has(key))return routeCache.get(key)
    const src=sites[from]||stops[from],dst=sites[to]||stops[to], points=[{x:src.gridX,y:src.gridY,d:0}]
    let distance=0
    function add(x,y,street){
      const prev=points.at(-1)
      if(x===prev.x&&y===prev.y) return
      distance+=Math.abs(x-prev.x)+Math.abs(y-prev.y)
      points.push({x,y,d:distance,street})
    }
    if(from!==to){
      const start=src.gridY+(src.curb?0:60),end=dst.gridY+(dst.curb?0:60)
      add(src.gridX,start,roads[src.road]?.name||src.title)
      const across=(x,y)=>{
        const last=points.at(-1).x
        const markers=lanes.map((_,i)=>left+i*span).filter(n=>n>Math.min(last,x)&&n<Math.max(last,x))
        if(x<last)markers.reverse()
        for(const stop of [...markers,x]){
          const index=Math.floor(((points.at(-1).x+stop)/2-left)/span)
          add(stop,y,grid[Math.round((y-325)/385)*24+index].name)
        }
      }
      // 西街站在两处路口之间，横穿街区时必须先走到真实路口。
      const verticalA=src.curb&&from[0]==='v',verticalB=dst.curb&&to[0]==='v'
      if(verticalA&&verticalB&&src.gridX!==dst.gridX){
        const cross=start+(end<start?-201:184)
        add(src.gridX,cross,lanes[(src.gridX-left)/span])
        across(dst.gridX,cross)
        add(dst.gridX,end,lanes[(dst.gridX-left)/span])
      }else if(start!==end){
        const costs=lanes.map((_,i)=>Math.abs(src.gridX-left-i*span)+Math.abs(dst.gridX-left-i*span))
        const lane=verticalA?(src.gridX-left)/span:verticalB?(dst.gridX-left)/span:costs.indexOf(Math.min(...costs))
        across(left+lane*span,start); add(left+lane*span,end,lanes[lane])
      }
      across(dst.gridX,end); add(dst.gridX,dst.gridY,roads[dst.road]?.name||dst.title)
    }
    // 计程沿用街道里程，绘制与行走取同一份折线。只算 ETA 时不展开整条长途路径。
    let trace
    const result={from,to,nodes:points,distance,meters:Math.round(distance*.40),
      get points(){return trace??=geography.trace(points,src,dst)}}
    if(routeCache.size>=4096)routeCache.delete(routeCache.keys().next().value)
    routeCache.set(key,result)
    return result
  }
  function point(path,fraction){
    const d=Math.min(1,Math.max(0,fraction))*path.distance
    const idx=path.points.findIndex((p,i)=>i>0&&p.d>=d)
    if(idx<1)return path.points.at(-1)
    const a=path.points[idx-1],b=path.points[idx],t=(d-a.d)/(b.d-a.d)
    // Include the projected tangent, even on a vertical road. A display
    // offset can then use the walker's own right independently of which
    // side of the other traveller they happen to be on in this frame.
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1
    return {x:a.x+t*dx,y:a.y+t*dy,street:b.street,left:dx<0,ux:dx/length,uy:dy/length}
  }
  function duration(path,rain){
    if(!path.distance)return 0
    const mins=Math.max(2,Math.ceil(path.distance/140))
    const near=(sites[path.from]||stops[path.from])?.zone===(sites[path.to]||stops[path.to])?.zone
    return (near?Math.min(12,mins):mins)*(rain?2:1)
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
    return {site:n.home,mode:'home',label:'下班在家'}
  }
  const itinerary=streets=>(streets.length<=5?streets:[streets[0],streets[1],'途经 '+(streets.length-4)+' 条街',...streets.slice(-2)]).join(' → ')
  const api={geography,itinerary,zones,wards,area,project,tile,locals,appearance,streets,roads,sites,stops,homes,doors,venues,lanes,width,height,left,span,roomLabel,address,roomFor,
    route,point,duration,trip,position,staff,status,onDuty,vacancies,occupied}
  if(typeof module==='object')module.exports=api
  else root.BayCity=api
})(globalThis)
