// 市域图只用道路中心线和实际门牌。选区边界沿外圈街道取样，不重复平铺图标。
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
  const path=(d,c,w)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
  let base
  function plan(){
    const parts=['<rect width="480" height="232" fill="#66b0b8"/>']
    for(let i=0;i<370;i++){
      const x=G.hash(48,i)*480,y=G.hash(31,i)*232
      parts.push(path('M'+x.toFixed(1)+' '+y.toFixed(1)+'h'+(2+i%6),'#a7dcce',.6))
    }
    const land='M12 6L55 2L87 8L101 3L165 4L191 10L233 5L278 8L328 4L375 6L393 2L443 7L468 2L476 18L468 37L474 61L465 73L477 99L465 119L474 141L453 171L463 184L447 199L469 212L438 226L417 219L382 230L350 219L329 228L300 219L270 230L225 224L187 231L175 222L150 227L130 217L103 227L85 221L58 227L17 221L4 198L12 177L4 157L14 130L8 114L24 102L7 84L17 65L8 58L20 41L4 26Z'
    parts.push('<defs><clipPath id="bayLand"><path d="'+land+'"/></clipPath></defs><path d="'+land+'" fill="#bad09a" stroke="#fbe8b1" stroke-width="4"/><g clip-path="url(#bayLand)">')
    const palette=['#cfcf9e','#96bf79','#b1c891','#c8d7a5','#a5c1ad','#e6c894','#dac79d','#94c991']
    for(let i=0;i<430;i++){
      const x=G.hash(i,88)*480,y=G.hash(i,3)*232
      const zone=C.zones[Math.min(7,Math.floor(x/60))+8*Math.min(7,Math.floor(y/29))]
      parts.push('<ellipse cx="'+Math.round(x)+'" cy="'+Math.round(y)+'" rx="'+(12+i%17)+'" ry="'+(7+i%11)+'" fill="'+palette[zone.ward]+'"/>')
    }
    for(let i=0;i<200;i++){
      const x=Math.floor(G.hash(i,11)*470),y=Math.floor(G.hash(i,48)*227)
      if(y>124&&x<350)continue
      parts.push('<path d="M'+x+' '+y+'l4 -6 2 3 3 -5 5 8Z" fill="#639e75" opacity=".77"/>')
    }
    for(const d of ['M-1 102C66 94 96 138 151 117S229 106 263 116S310 106 351 114S422 145 482 122','M339 -8Q351 41 327 63T351 114Q380 131 371 158T378 233','M2 42Q46 55 70 47T125 52L144 59']){
      parts.push(path(d,'#e7e5ba',8),path(d,'#569da8',5.7))
    }
    const main=[],minor=[]
    for(let v=0;v<2;v++)for(let i=0;i<(v?25:24);i++)for(let j=0;j<(v?23:24);j++){
      const major=(v?i:j)%3===1&&G.hash(i,j,64)>.2
      if(!major&&G.hash(i,j,v)<.64)continue
      const p=[]
      for(let k=0;k<=4;k++)p.push(at(i,j,v,k/4).join(','))
      ;(major?main:minor).push('M'+p.join('L'))
    }
    for(const z of C.zones)for(const r of z.roads)for(const id of r.sites){
      const b=C.sites[id],[x,y]=project(b.x,b.y)
      parts.push('<rect x="'+x+'" y="'+y+'" width="'+(b.park?3:1.5)+'" height="1.2" fill="'+(b.park?'#417c64':b.kind==='home'?'#bf8562':'#d7dfb7')+'"/>')
    }
    parts.push(path(minor.join(''),'#faf1cd',.52),path(main.join(''),'#ae9868',1.64),path(main.join(''),'#fff7d6',1.2),'</g>')
    return parts.join('')
  }
  function map(n,here,trip){
    base??=plan()
    const [x,y]=pos(here)
    return base+'<polygon points="'+area(n)+'" fill="#ffcb53af" stroke="#965124" stroke-width="3"/>'+
      '<polygon points="'+area(n)+'" fill="none" stroke="#fff1a1" stroke-width="1.8"/>'+BayBusView.overlay(trip)+
      '<circle cx="'+x+'" cy="'+y+'" r="5" fill="#c34235" stroke="#fff" stroke-width="2"/>'
  }
  root.BayAtlas={map,pos,project}
})(globalThis)
