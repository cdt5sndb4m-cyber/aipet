// 餐厅的第二个镜头只读当前房间的工位，不分配座位，不推进用餐。
// 街坊、店员、本地玩家和社区成员复用各自在房间里的着装与姓名可见性。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const F=node?require('./fixtures'):root.BayFixtures
  const food=node?require('./meals'):root.BayMeals
  const faces=node?require('./faces'):root.BayFaces
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const seated=q=>!!q&&['dine','chat','wait'].includes(q.state.task)
  function arrange(site,cast){
    if(!F.food.includes(site))return []
    const seats=[null,null,null,null]
    for(const entry of cast){
      const {spot,task}=entry.state
      if(!/^seat[0-3]$/.test(spot)||!['approach','dine','chat','wait'].includes(task))continue
      const i=Number(spot.at(-1))
      if(!seats[i])seats[i]=entry
    }
    const rows=[]
    for(const i of [0,2]){
      const row=seats.slice(i,i+2)
      if(!row.some(seated))continue
      rows.push({index:i/2,places:row})
    }
    return rows
  }
  function label(entry,used){
    if(!entry)return used?'待收桌':'空座'
    const {task,dish,portions}=entry.state
    if(task==='approach')return '正在入座'
    const item=food.ticket(dish,portions)
    if(task==='wait')return item?'等'+item.name:'等餐'
    const status=task==='chat'?'聊天':!item?'用餐中':['吃完了','最后几口','吃了一半','刚上桌'][item.portions]
    return item?item.name+' · '+status:status
  }
  // Every room has the same far edge at 348 on a 768 × 512 stage.
  // The two camera plates meet at that edge. In the atlas the edge falls
  // on different rows. Cropping each part independently keeps elbows on it.
  const rooms={
    // left, top, table edge, rectangle occupied by the exterior
    tushu20:[0,0,387,[113,2,621,256]],
    boli66:[768,0,387,[121,40,543,226]],
    zhonglou17:[0,512,328,[145,81,464,184]],
    xingang55:[768,512,328,[71,25,575,238]],
    chaoxi3:[0,0,388,[192,104,470,141]],
    beike26:[768,0,388,[59,57,634,219]],
    boli92:[0,0,0,[39,41,687,220]]
  }
  function clock(minute,night){
    const hands=(angle,h,w)=>'<path transform="rotate('+angle+')" stroke-width="'+w+'" d="M0 4V-'+h+'"/>'
    const marks=Array.from({length:12},(_,i)=>'<path transform="rotate('+i*30+')" d="M0 -31v'+(i%3===0?6:3)+'"/>')
    return '<g data-campus-clock="'+minute+'" transform="translate(43.5 69.5)" stroke="#382a23" stroke-linecap="round" stroke-width="2">'+
      '<circle r="38" fill="'+(night?'#bd7742':'#946b47')+'"/><circle r="34" fill="'+(night?'#ffd998':'#ffebc4')+'"/>'+
      marks.join('')+hands(minute%720/2,17,4)+hands(minute%60*6,26,2.7)+'<circle r="3" fill="#d08c3d"/></g>'
  }
  function showers([x,y,w,h]){
    // Only the view outside the window gets falling rain.
    const tracks=step=>{
      let d=''
      for(let i=0;i<41;i++)d+='M'+((i*179+step*47)%w)+' '+((i*i*83+step*131)%(h+77)-52)+'l-3 '+(5+step*3)
      return '<path class="rainLayer'+step+'" d="'+d+'"/>'
    }
    return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" overflow="hidden">'+
      '<rect width="100%" height="100%" fill="#55718e38"/><g stroke="#d8fff7" stroke-linecap="round" opacity=".58">'+
      tracks(0)+tracks(1)+'</g></svg>'
  }
  function scene(site,minute,night,rain){
    const [x,y,edge,glass]=rooms[site],sea=site==='chaoxi3'||site==='beike26'
    const sheet=sea?'coast':night?'evening':'rooms'
    const top=sea&&night?512:y
    const source=name=>'<image width="1536" height="1024" href="scene-'+name+'.png"/>'
    const segment=(row,h,offset,depth)=>'<svg y="'+row+'" width="768" height="'+h+'" viewBox="'+
      [x+1,top+offset,766,depth].join(' ')+'" preserveAspectRatio="none" overflow="hidden">'+source(sheet)+'</svg>'
    const room=edge?segment(0,349,2,edge-1)+segment(348,165,edge,510-edge):
      '<g transform="scale(.5)">'+source(night?'baylights':'windowseat')+'</g>'
    return '<span class="boothScene" aria-hidden="true"><svg viewBox="0 0 768 512">'+room+
      (site==='tushu20'?clock(minute,night):'')+(rain?showers(glass):'')+'</svg></span>'
  }
  function abandoned(rest,i){
    if(rest===null)return ''
    const item=food.ticket(rest?.dish,rest?.portions)
    if(!item)return '<span class="usedSeat used'+i+'" aria-hidden="true"></span>'
    // Keep the plate in its original seat coordinate system, including
    // the reflection of the right-hand diner.
    return '<svg class="leftPlate used'+i+'" viewBox="0 0 100 122" aria-hidden="true">'+
      '<ellipse cx="50" cy="67" rx="12" ry="2.1" fill="#48252632"/>'+
      '<g transform="'+(i?'translate(100 0) scale(-1 1)':'')+'">'+faces.atChest(food.plate(item))+'</g></svg>'
  }
  function service(site,cast,minute,rain,used=[],host,leftovers={}){
    const light=minute<360||minute>=1140?'night':minute<450||minute>=1020?'sunset':'day'
    return arrange(site,cast).map(({index,places})=>{
      const key=site+'-'+index
      const mine=places.some(p=>seated(p)&&p.me)
      // Do not reopen a deliberately collapsed table on the next minute.
      const old=host?.querySelector('[data-booth="'+key+'"]')
      const open=old&&mine===old.hasAttribute('data-my-table')?old.open:mine
      const name=index?'二桌':'一桌'
      const busy=places.filter(seated).length
      const people=places.map((p,i)=>{
        const n=index*2+i
        if(!seated(p))return used.includes(n)?abandoned(leftovers?.[n],i):''
        return '<div class="tablePlace side'+i+'" data-side="'+i+'">'+p.art({...p.state,
          left:!!i,indoors:true,site,minute,windowSeat:true})+'</div>'
      }).join('')
      const legend=places.map((p,i)=>'<div><b>'+(p?esc(p.name):(i?'右座':'左座'))+'</b>'+
        '<span>'+label(p,used.includes(index*2+i))+'</span></div>').join('')
      return '<details class="liveBooth" data-booth="'+key+'"'+(mine?' data-my-table':'')+(open?' open':'')+'>'+
        '<summary><strong>'+name+' · '+(mine?'我的座位':'看餐桌')+'</strong><span>'+busy+' 人入座</span></summary>'+
        '<div class="windowSeat" data-restaurant="'+site+'" data-light="'+light+'"'+(rain?' data-rain':'')+'>'+
        scene(site,minute,light==='night',rain)+people+'</div><div class="placeNames">'+legend+'</div></details>'
    }).join('')
  }
  const api={arrange,service,label}
  if(node)module.exports=api
  else root.BayBooth=api
})(globalThis)
