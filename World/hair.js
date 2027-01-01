// 头发是透明前景，脸、眉眼与饰品另画。裁片坐标按原图像素，锚点对准脸的中轴。
(function(root){
  'use strict'
  // 左、上、右、下、中心、画面顶端、宽、高。鬓角给最外侧的瞳孔留下空间。
  const locks=[
    [18,0,412,370,220,0,100,59],
    [421,24,835,402,629,1,99,65],
    [845,18,1246,411,1046,0,105,66],
    [13,411,418,765,216,2,99,54],
    [433,416,831,764,635,2,93,55],
    [836,420,1247,830,1048,1,106,74],
    [18,806,416,1245,228,0,103,67],
    [428,834,830,1253,628,1,96,75],
    [845,831,1243,1197,1046,1,98,54]
  ]
  // sRGB 亮度映射，保留发束的暖反光和深色轮廓。栗棕直接使用原色。
  const ramps=[
    ['180f20','302134','483243','62485a','826276','a7818e','d6b4bb','f8dad4','fff8df'],
    ['1d0d19','48202a','71352c','904932','ab6039','cb7952','efae72','ffd8a8','fff7de'],
    ['301222','642223','a33427','c94c2d','da6236','ea814e','ffac66','ffda9e','fff7c8'],
    ['391c24','8c4735','bf723b','e19948','f9b964','ffcf83','ffde9a','fff0c6','ffffef'],
    ['081223','142536','254656','346477','478693','63a7b1','98d4cf','d0edda','fff9d9'],
    ['211529','41294e','674685','815da3','976ebd','b08bda','d4aff6','f0dcff','fffaf4'],
    ['2c1c35','65536b','9786a2','b8afcb','cccbe5','dbe0f7','edf1ff','fffbff','ffffff'],
    ['40172b','803044','c06579','e98495','f59eac','feb7bd','ffd4ce','ffedd8','fffceb']
  ]
  const curves=ramps.map(ramp=>['R','G','B'].map((ch,k)=>
    '<feFunc'+ch+' type="table" tableValues="'+ramp.map(c=>(parseInt(c.slice(k*2,k*2+2),16)/255).toFixed(3)).join(' ')+'"/>').join(''))
  let serial=0
  function crop(file,color,[x,y,r,b],placement,meta,edge){
    const id='bay-lock-'+(++serial)
    const bounds='x="'+x+'" y="'+y+'" width="'+(r-x)+'" height="'+(b-y)+'"'
    const filter=color===1?'':'<filter id="'+id+'-tone" filterUnits="userSpaceOnUse" '+bounds+' color-interpolation-filters="sRGB">'+
      '<feColorMatrix type="saturate" values="0"/><feComponentTransfer>'+curves[color]+'</feComponentTransfer></filter>'
    const shape=edge?'<path d="'+edge+'"/>':'<rect '+bounds+'/>'
    return '<g '+meta+' transform="'+placement+'">'+
      '<defs><clipPath id="'+id+'">'+shape+'</clipPath>'+filter+'</defs>'+
      '<g clip-path="url(#'+id+')"'+(filter?' filter="url(#'+id+'-tone)"':'')+'><image href="'+file+'.png" width="1254" height="1254"/></g></g>'
  }
  // 顺着发束收尖，移开横跨眼球的几缕碎发。双辫在耳后与后发交接。
  const edges={
    0:'M18 0H412V370H264C281 314 312 307 311 249Q301 271 284 271L252 263H180L163 212C126 257 130 280 143 310Q133 304 129 298Q130 338 182 370H18Z',
    1:'M421 24H835V402H421Z M553 222Q530 248 545 281Q534 277 530 264C531 302 542 321 602 348H646Q706 333 714 291L708 299Q727 271 725 240L640 262H562Z',
    3:'M13 411H418V765H287Q298 722 303 679L285 683L260 668H145L129 641Q127 668 140 687L127 680Q125 709 143 765H13Z',
    6:'M18 806H416V1245H18Z M183 1020Q178 1073 126 1103L139 1141H313Q310 1081 278 1021L223 1006Z',
    7:'M428 834H830V1126H784L754 1163L730 1147Q701 1101 708 1064H545Q536 1102 524 1153L493 1162L467 1126H428Z',
    8:'M845 831H1243V1197H973Q961 1153 958 1134L952 1197H845Z'
  }
  function draw(hair,color){
    const [x,y,r,b,center,top,w,h]=locks[hair]
    return crop('look-hair',color,locks[hair],
      'translate(50 '+top+') scale('+w/(r-x)+' '+h/(b-y)+') translate(-'+center+' -'+y+')',
      'data-hair="'+hair+'" data-tone="'+color+'"',edges[hair])
  }

  // 后发装在颈部与衣领之后。双辫的两个根分别藏在耳后，辫梢让开肩膀。
  const trails={
    1:[[28,50,602,562,50,12,103,80,0]],
    5:[[628,4,1244,620,50,9,151,150,0]],
    6:[[88,609,622,1250,101,7,111,143,0]],
    7:[[696,634,877,1246,20.65,51.3,23.3,88,12],[989,634,1170,1246,79.35,51.3,23.3,88,-12]]
  }
  function rear(hair,color){
    if(!Object.hasOwn(trails,hair))return ''
    return trails[hair].map(([x,y,r,b,c,t,w,h,tilt],i)=>{
      const ox=hair===6?57:c,oy=hair===6?24:t
      const placement='rotate('+tilt+' '+ox+' '+oy+') translate('+(c-w/2)+' '+t+') scale('+w/(r-x)+' '+h/(b-y)+') translate(-'+x+' -'+y+')'
      return '<g class="bay-tress" data-tress="'+hair+'" style="transform-origin:'+ox+'px '+oy+'px;--lag:'+i+'">'+
        crop('wear-tresses',color,[x,y,r,b],placement,'data-strand="'+i+'" data-tone="'+color+'"')+'</g>'
    }).join('')
  }
  const api={draw,rear}
  if(typeof module==='object')module.exports=api
  else root.BayHair=api
})(globalThis)
