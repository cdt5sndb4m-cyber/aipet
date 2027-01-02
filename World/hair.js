// 头发是透明前景，脸、眉眼与饰品另画。裁片坐标按原图像素，锚点对准脸的中轴。
(function(root){
  'use strict'
  // 左、上、右、下、中心、画面顶端、宽、高。鬓角给最外侧的瞳孔留下空间。
  const locks=[
    [18,0,412,370,220,0,101,64],
    [421,24,835,402,629,1,104,72],
    [845,18,1246,411,1046,0,109,73],
    [13,411,418,765,216,2,99,60],
    [433,416,831,764,635,2,98,62],
    [836,420,1247,830,1048,1,111,78],
    [18,806,416,1245,228,0,108,70],
    [428,834,830,1253,628,1,101,79],
    [845,831,1243,1197,1046,1,103,61]
  ]
  // sRGB 亮度映射，保留发束的暖反光和深色轮廓。栗棕直接使用原色。
  const ramps=[
    ['141324','221e34','312c46','433f5d','60587d','8d83ac','cfbdda','fce4e3','fff8df'],
    ['1d0d19','48202a','71352c','904932','ab6039','cb7952','efae72','ffd8a8','fff7de'],
    ['301222','642223','a33427','c94c2d','da6236','ea814e','ffac66','ffda9e','fff7c8'],
    ['391c24','8c4735','bf723b','e19948','f9b964','ffcf83','ffde9a','fff0c6','ffffef'],
    ['081223','142536','254656','346477','478693','63a7b1','98d4cf','d0edda','fff9d9'],
    ['211529','382449','54387a','70539e','9070bd','b38cde','d4aff6','f0dcff','fffaf4'],
    ['2c1c35','584564','897599','ab9cbd','ccc4e2','e0dcf7','fcf1ff','fffbff','ffffff'],
    ['40172b','803044','c06579','e98495','f59eac','feb7bd','ffd4ce','ffedd8','fffceb']
  ]
  const curves=ramps.map(ramp=>['R','G','B'].map((ch,k)=>
    '<feFunc'+ch+' type="table" tableValues="'+ramp.map(c=>(parseInt(c.slice(k*2,k*2+2),16)/255).toFixed(3)).join(' ')+'"/>').join(''))
  let serial=0
  function crop(file,color,[x,y,r,b],placement,meta,edge,under){
    const id='bay-lock-'+(++serial)
    const bounds='x="'+x+'" y="'+y+'" width="'+(r-x)+'" height="'+(b-y)+'"'
    const filter=color===1?'':'<filter id="'+id+'-tone" filterUnits="userSpaceOnUse" '+bounds+' color-interpolation-filters="sRGB">'+
      '<feColorMatrix type="saturate" values="0"/><feComponentTransfer>'+curves[color]+'</feComponentTransfer></filter>'
    const shape=edge?'<path d="'+edge+'"/>':'<rect '+bounds+'/>'
    const image='<image id="'+id+'-paint" href="'+file+'.png" width="1254" height="1254"/>'
    const fore='<g clip-path="url(#'+id+')">'+image+'</g>'
    return '<g '+meta+' transform="'+placement+'">'+
      '<defs><clipPath id="'+id+'">'+shape+'</clipPath>'+filter+'</defs>'+
      '<g'+(filter?' filter="url(#'+id+'-tone)"':'')+'>'+(under?under(id):'')+fore+'</g></g>'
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
  // 从原发稿取出有完整笔触的三束额发和一绺鬓发。按各自发缝压在表层之下，
  // 与原画共用一次染色。裁片以发梢为锚点，末端落在眉间或眼尾外侧。
  const wisps=[
    [648,1057,'M564 893Q620 852 659 891C683 939 619 1020 678 1050Q649 1051 636 1036L648 1057C581 1052 568 994 580 945Q575 961 563 972Q581 927 564 893Z'],
    [550,264,'M538 110Q590 55 652 81C659 186 664 241 598 264Q616 253 620 228Q592 264 550 264Q578 249 589 218L550 241Q582 204 575 148Z'],
    [234,253,'M181 101Q225 78 271 98C222 135 213 196 250 220Q220 215 215 192Q218 236 248 257Q202 242 194 211L202 245Q164 208 181 101Z'],
    [170,352,'M82 186Q116 135 157 149C126 211 122 243 171 292Q150 286 137 267C139 294 168 318 179 336Q150 315 145 309Q166 336 170 352Q108 300 103 245Q97 267 100 286Q75 263 82 186Z']
  ]
  // 额发的暗线和细高光跟着裁片染色、缩放。根部被主发束遮住，发梢保留松散的细线。
  const strands=[
    ['M582 940C578 992 587 1024 631 1055C585 1029 575 995 582 940M603 946Q583 1019 645 1053Q581 1024 603 946M644 926Q618 1029 666 1048C632 1041 624 1006 644 926',
      'M590 962Q587 1009 607 1027Q584 1006 590 962M630 952Q617 1007 644 1031Q615 1010 630 952'],
    ['M631 147Q629 238 550 264Q625 232 631 147M654 132Q681 239 593 266Q674 239 654 132M625 189Q608 249 563 256Q606 243 625 189',
      'M644 178Q631 229 586 249Q629 225 644 178M651 190Q650 225 618 251Q648 223 651 190'],
    ['M188 123Q165 205 234 249Q165 212 188 123M204 119Q183 208 234 252Q180 209 204 119M235 128Q195 194 245 219Q192 198 235 128M188 160Q176 234 207 250Q173 235 188 160',
      'M196 141Q178 209 225 232Q182 206 196 141M218 165Q211 213 231 232Q209 215 218 165'],
    ['M105 197Q93 277 167 350Q88 282 105 197M124 194Q106 266 172 293Q101 271 124 194M129 256Q136 311 177 337Q134 316 129 256',
      'M119 245Q124 289 152 321Q120 286 119 245']
  ]
  // 裁片、发梢坐标、横纵比、倾斜。负横比用于反向分缝。
  const insets=[
    [[0,52,46,-.188,.208,7],[2,55,49,.197,.167,-6],[3,34,59,.168,.14,-3],[3,68,58,-.14,.13,2]],
    [[2,59,45,.178,.18,2]],
    [[0,51,46,.14,.136,0]],
    [[2,51,47,.16,.149,9]],
    [[1,44,46,.164,.16,-8],[3,30,57,.157,.136,0],[3,68,55,-.136,.121,0]],
    [[2,57,42,-.152,.172,4],[0,54,48,.221,.218,9]],
    [[0,54,48,.239,.202,6],[3,32,55,.121,.118,7],[3,69,54,-.108,.126,1]],
    [[2,48,47,-.148,.15,-4]],
    [[2,56,46,.17,.13,-3],[3,32,55,.134,.12,-5],[3,70,56,-.135,.12,0]]
  ]
  function draw(hair,color){
    const [x,y,r,b,center,top,w,h]=locks[hair]
    const under=id=>{
      const fringe=insets[hair].map(([i,u,v,sx,sy,angle],j)=>{
        const [cx,cy,edge]=wisps[i],key=id+'-strand-'+j
        // 压暗藏在分缝下的发根。老画稿的高光留在发梢，避免额前多出横向亮边。
        const root=i!==0?'':'<defs><linearGradient id="'+key+'-shade" x2="0" y2="1">'+
          '<stop offset=".28" stop-color="#412333bf"/><stop offset=".68" stop-color="#45293700"/></linearGradient></defs>'+
          '<path d="'+edge+'" fill="url(#'+key+'-shade)"/>'
        const [ink,light]=strands[i]
        return '<g transform="translate('+u+' '+v+') rotate('+angle+') scale('+sx+' '+sy+') translate(-'+cx+' -'+cy+')">'+
          '<defs><clipPath id="'+key+'"><path d="'+edge+'"/></clipPath></defs>'+
          '<use href="#'+id+'-paint" clip-path="url(#'+key+')"/>'+root+
          '<path d="'+ink+'" fill="#50203569"/><path d="'+light+'" fill="#ffddbd8c"/></g>'
      }).join('')
      return '<g transform="translate('+center+' '+y+') scale('+(r-x)/w+' '+(b-y)/h+') translate(-50 -'+top+')">'+fringe+'</g>'
    }
    return crop('look-hair',color,locks[hair],
      'translate(50 '+top+') scale('+w/(r-x)+' '+h/(b-y)+') translate(-'+center+' -'+y+')',
      'data-hair="'+hair+'" data-tone="'+color+'"',edges[hair],under)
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
