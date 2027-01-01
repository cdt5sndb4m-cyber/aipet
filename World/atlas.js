// 鸟瞰图用作底画。选区沿实际道路取样，车线、换乘点和当前位置全部共用同一投影。
(function(root){
  'use strict'
  const C=BayCity,G=C.geography
  const project=(x,y)=>[+(x/35.9).toFixed(1),+(y/41.3).toFixed(1)]
  const at=(i,j,v,u)=>{
    const p=G.curve(i,j,v,u)
    return project(p.x,p.y)
  }
  const pos=n=>project(C.stops['h'+n].x,C.stops['h'+n].y)
  function area(n){
    const x=n%8*3,y=Math.floor(n/8)*3
    const edge=[]
    for(let j=0;j<3;j++)for(let k=0;k<5;k++)edge.push(at(x+j,y,false,k/5))
    for(let j=0;j<2;j++)for(let k=0;k<5;k++)edge.push(at(x+3,y+j,true,k/5))
    for(let j=2;j>=0;j--)for(let k=5;k>0;k--)edge.push(at(x+j,y+2,false,k/5))
    for(let j=1;j>=0;j--)for(let k=5;k>0;k--)edge.push(at(x,y+j,true,k/5))
    return edge.join(' ')
  }
  const backdrop='<image href="scene-city-atlas.png" width="480" height="232" preserveAspectRatio="none"/>'
  function map(n,here,trip){
    const [x,y]=pos(here),points=area(n)
    return backdrop+'<g stroke-linejoin="round">'+
      '<polygon points="'+points+'" fill="#ffe6a55c" stroke="#713b3a" stroke-width="4"/>'+
      '<polygon points="'+points+'" fill="none" stroke="#ffe789" stroke-width="2.4"/>'+
      '<g fill="none" stroke-linecap="round">'+BayBusView.overlay(trip)+'</g></g>'+
      '<circle cx="'+x+'" cy="'+y+'" r="8.7" fill="#ae292448" stroke="#fffae2"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="5.3" fill="#d53b33" stroke="#fff" stroke-width="2"/>'
  }
  // 牌子换到同区另一端，给红点、所选街区和换乘站让位。整块区域都能触摸选中。
  function labels(n,here,trip){
    const stops=(trip?.legs||[]).flatMap(leg=>[leg.on,leg.exit]).map(k=>C.stops[k])
    const busy=[pos(here),pos(n),...stops.map(p=>project(p.x,p.y))]
    return C.wards.map(([name],i)=>{
      const x=i%4*120+60,y=i<4?0:116
      const center=[86,27,57].find(k=>busy.every(([a,b])=>Math.abs(x-a)>51||Math.abs(y+k-b)>26))??57
      return '<button type="button" data-ward="'+i+'" aria-pressed="'+(i===C.zones[n].ward)+
        '" style="--height:'+Math.round(center/116*100)+'%"><span>'+name+'区</span></button>'
    }).join('')
  }
  root.BayAtlas={map,pos,project,labels}
})(globalThis)
