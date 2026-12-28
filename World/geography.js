// 门牌和班次按原有路程计时。这里定义实际街道中心线、交叉口与每栋楼的入户小路。
(function(root){
  'use strict'
  function cityPlan({zones,grid,sites,stops,left,span}){
    const gap=385,top=325
    function hash(x,y,s=0){
      let h=Math.imul(x+91,8253729)^Math.imul(y+37,32537943)^Math.imul(s+1,747796405)
      h=Math.imul(h^(h>>>16),0x45d9f3b)
      return ((h^(h>>>16))>>>0)/4294967296
    }
    const noise=(x,y,k)=>hash(x,y,k)*2-1
    const oldX=[[0,58,-68,0],[0,-64,82,0],[0,97,-18,0]]
    const oldY=[[28,-16,36,-12],[-72,5,76,-56],[-14,45,-55,28]]
    const nodes=Array.from({length:24},(_,j)=>Array.from({length:25},(_,i)=>{
      const old=i<=3&&j<=2
      // 地块边界上的十字路口由相邻两张街景共享，不能各自取样。
      const dx=old?oldX[j][i]:i%3===0?noise(i,j,7)*38:Math.sin(i*3+j*.95)*68+noise(i,j,1)*52
      const dy=old?oldY[j][i]:noise(i,j,2)*(j%3===1?84:49)+Math.sin(i*1.7+j)*19
      return {x:Math.round(left+i*span+dx),y:Math.round(top+j*gap+dy)}
    }))
    const clamp=(v,n)=>Math.max(0,Math.min(n,v))
    const mix=(a,b,t)=>a+(b-a)*t
    function curve(i,j,v,t){
      const a=nodes[j][i],b=v?nodes[j+1][i]:nodes[j][i+1]
      if(t===0)return {...a}
      if(t===1)return {...b}
      const bend=v?i%3===0?22:36:j%3===1?52:38
      const bow=4*t*(1-t)*(noise(i,j,v?5:3)*bend+Math.sin(2*Math.PI*t)*bend*.53)
      return {x:mix(a.x,b.x,t)+(v?bow:0),y:mix(a.y,b.y,t)+(v?0:bow)}
    }
    function between(a,b,t){
      return road(mix(a.gridX,b.gridX,t),mix(a.gridY,b.gridY,t),a.gridX===b.gridX)
    }
    const label=(i,j,v)=>{
      if(v&&i%3===1||!v&&j%3===1)return 'main'
      if(!v&&j<3&&i<3)return ['garden','lane','quay','main','main','main','lane','lane','quay'][j*3+i]
      if(v&&hash(i,j,26)<.48)return 'path'
      const kind=zones[grid[Math.min(23,j)*24+Math.min(i,23)].zone].ward
      const choice=hash(i,j,v?22:21)
      return choice<.28?'lane':choice<.55?'garden':choice<.76&&[0,3,7].includes(kind)?'quay':'street'
    }
    const widths={main:75,street:51,lane:35,garden:31,quay:44,path:15}
    for(const [k,r] of grid.entries()){
      const i=k%24,j=Math.floor(k/24),z=zones[r.zone],type=label(i,j,false)
      r.type=type
      r.sign=curve(i,j,false,.47+noise(i,j,12)*.18)
      const weights=r.sites.map((id,l)=>.76+hash(i,j,l+7)*.54)
      const sum=weights.reduce((a,b)=>a+b,0)
      let pos=0
      const len=nodes[j][i+1].x-nodes[j][i].x
      const margin=68/len
      // 避开街角，预留成片的活动场地。街坊有时围着小广场，有时沿一侧紧凑成排。
      const pocket=r.sites.length===4&&len>664&&hash(i,j,94)>.28?Math.floor(hash(i,j,98)*5):-1
      const space=pocket<0?0:Math.min(len-622,88+hash(i,j,95)*79)/len
      const open=()=>{
        const edge=margin+pos+space/2,at=curve(i,j,false,edge)
        r.court={x:at.x,y:at.y-74,size:Math.floor(space*len),kind:Math.floor(hash(i,j,97)*4)}
        pos+=space
      }
      for(const [l,id] of r.sites.entries()){
        if(l===pocket)open()
        const b=sites[id],w=weights[l]/sum*(1-margin*2-space)
        const t=margin+pos+w/2
        pos+=w
        const drift=Math.round(noise(i,j,l+81)*Math.min(26,len*w*.19))
        const at=curve(i,j,false,t+drift/len)
        const front=widths[type]/2+19+Math.round(hash(i,j,38+l)*(b.levels>=5?44:type==='main'?64:91))
        b.gridX=b.x;b.gridY=b.y
        b.lotWidth=Math.max(76,Math.floor(len*w))
        b.x=Math.round(at.x)-drift
        b.y=Math.max(z.y+(z.y?211:113),Math.round(at.y-front))
        // 高层楼的屋顶不跨过上一条街，保留完整的行车和候车视野。
        const prior=j?curve(i,j-1,false,t).y+57:z.y+12
        b.headroom=Math.max(104,Math.floor(b.y-Math.max(z.y+(z.y?104:8),prior)))
        b.entrance=curve(i,j,false,(Math.round(at.x)-nodes[j][i].x)/len)
      }
      if(pocket===r.sites.length)open()
      // 路口之间的建筑可前后错落。按门牌的原位置分段，使每条入户路都接在本栋楼前。
      r.anchors=[[0,0],...r.sites.map(id=>{
        const b=sites[id]
        return [(b.gridX-r.x)/span,(b.entrance.x-nodes[j][i].x)/len]
      }),[1,1]]
      for(const id of r.sites){
        const b=sites[id],a=b.entrance,dx=a.x-b.x
        b.walkway=[{x:b.x,y:b.y},{x:b.x,y:mix(b.y,a.y,.25)},
          {x:b.x+dx,y:mix(b.y,a.y,.72)},a]
      }
    }
    function road(x,y,v){
      if(v){
        const i=clamp(Math.round((x-left)/span),24)
        const u=(y-top)/gap,j=clamp(Math.floor(u),22)
        return curve(i,j,true,u-j)
      }
      const i=clamp(Math.floor((x-left)/span),23),j=clamp(Math.round((y-top)/gap),23)
      const r=grid[j*24+i],t=(x-r.x)/span
      const k=Math.max(1,r.anchors.findIndex(([u])=>u>=t))
      const [a,p]=r.anchors[k-1],[b,q]=r.anchors[k]
      return curve(i,j,false,mix(p,q,(t-a)/(b-a)))
    }
    for(const stop of Object.values(stops)){
      stop.gridX=stop.x;stop.gridY=stop.y
      Object.assign(stop,road(stop.x,stop.y,stop.id[0]==='v'))
    }
    // 门前客人沿街错开。先排靠门的一行，余下的人沿路肩往两侧延伸，不能向河里加排。
    function forecourt(id,dx=0,dy=0){
      const b=sites[id],i=Math.floor((b.gridX-left)/span),j=(b.gridY+60-top)/gap
      const row=Math.round(dy/72),group=Math.floor(row/2)
      const shift=group===0?0:(group%2?-1:1)*Math.ceil(group/2)*184
      const x=b.entrance.x+dx+shift+(row%2?21:0)
      const a=nodes[j][i],end=nodes[j][i+1]
      const p=curve(i,j,false,clamp((x-a.x)/(end.x-a.x),1))
      return {x:p.x,y:p.y+(row%2?10:-Math.min(24,(b.entrance.y-b.y)*.38))}
    }
    function trace(nodes,from,to){
      const first={x:from.x,y:from.y,d:0}
      const out=[first]
      for(let i=1;i<nodes.length;i++){
        const a=nodes[i-1],b=nodes[i],v=a.x===b.x
        if(i===1&&!from.curb||i===nodes.length-1&&!to.curb){
          const path=i===1?from.walkway:to.walkway.slice().reverse()
          for(let k=1;k<path.length;k++)out.push({...path[k],street:b.street,d:mix(a.d,b.d,k/(path.length-1))})
          continue
        }
        const count=Math.ceil((b.d-a.d)/30)
        for(let k=1;k<=count;k++){
          const t=k/count,p=road(mix(a.x,b.x,t),mix(a.y,b.y,t),v)
          out.push({...p,d:mix(a.d,b.d,t),street:b.street})
        }
      }
      return out
    }
    // 每张画布的上下左右都要多取半条街。相邻视野沿同一条路裁切。
    function segments(n){
      const z=zones[n],x=n%8*3,y=Math.floor(n/8)*3,result=[]
      function add(i,j,v){
        if(i<0||j<0||i>(v?24:23)||j>(v?22:23))return
        const type=label(i,j,v),pts=[]
        for(let k=0;k<=32;k++){
          const p=curve(i,j,v,k/32)
          pts.push(p.x-z.x,p.y-z.y)
        }
        result.push({i,j,v,type,width:widths[type],pts})
      }
      for(let j=y-1;j<=y+3;j++)for(let i=x-1;i<=x+3;i++){
        add(i,j,true);add(i,j,false)
      }
      return result
    }
    return {nodes,segments,curve,trace,road,hash,widths,between,forecourt}
  }
  if(typeof module==='object')module.exports=cityPlan
  else root.createCityPlan=cityPlan
})(globalThis)
