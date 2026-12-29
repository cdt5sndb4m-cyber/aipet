// 头发是透明前景，脸、眉眼与饰品另画。裁片坐标按原图像素，锚点对准脸的中轴。
(function(root){
  'use strict'
  // 左、上、右、下、中心、画面顶端、宽、高。眼睛最高到 y=44.6。
  const locks=[
    [0,0,417,367,214,0,86,60],
    [417,20,839,409,630,4,89,65],
    [840,3,1254,413,1046,1,91,68],
    [0,414,419,754,211,3,91,53],
    [429,421,823,738,629,5,83,53],
    [823,417,1254,831,1039,3,96,77],
    [10,798,415,1242,215,0,84,70],
    [420,831,823,1254,624,3,94,73],
    [831,829,1254,1175,1046,1,89,52]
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
  function draw(hair,color){
    const [x,y,r,b,center,top,w,h]=locks[hair]
    // 沿左右发辫交错的暗线收口，短辫梢由耳后的长辫接续。
    const edge=hair===7?'M420 831H823V1129H781Q777 1145 765 1152Q754 1159 746 1175Q738 1164 724 1157Q712 1151 705 1139H541Q533 1153 519 1160Q505 1167 500 1178Q492 1161 480 1155Q469 1148 461 1135H420Z':''
    return crop('look-hair',color,locks[hair],
      'translate(50 '+top+') scale('+w/(r-x)+' '+h/(b-y)+') translate(-'+center+' -'+y+')',
      'data-hair="'+hair+'" data-tone="'+color+'"',edge)
  }

  // 后发装在颈部与衣领之后。双辫的两个根分别藏在耳后，辫梢让开肩膀。
  const trails={
    1:[[38,56,604,563,50,15,103,78,0]],
    5:[[657,5,1218,620,50,12,137,141,0]],
    6:[[98,617,615,1247,99,7,101,133,0]],
    7:[[706,631,875,1245,20.65,51.3,22.6,83,12],[992,631,1168,1245,79.35,51.3,22.6,83,-12]]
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
