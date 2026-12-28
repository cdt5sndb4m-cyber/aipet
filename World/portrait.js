// 静态立绘使用透明原稿。全部定位点是 1254 方图的像素坐标，主界面与放大图共用。
// 每套衣服沿领口分层。用下巴的锚点对位，衣领下的颈部和两手随肤色一起变化。
(function(root){
  'use strict'
  const plates=[
    {
      file:'look-courier.png',color:0,title:'邮差',x:655,y:375,
      cut:'M290 361H540L548 373L554 367L567 372L568 366L580 370L588 376L587 369L603 374L601 368L610 374L612 370L625 375L655 376Q681 372 691 367L697 374L698 365L703 373L707 365L722 362L732 357H984',
      collar:'M286 371H547L575 370L603 374L625 377L631 374L654 374L686 367L690 377L700 371L712 368H984',
      skin:'M628 365H686V383L658 400L629 386Z M400 622Q404 604 437 600Q445 599 442 611Q457 606 457 618L455 621Q466 619 460 632Q466 671 433 664Q405 657 400 622Z M654 635Q654 621 682 610Q718 604 729 634L731 659Q723 667 698 666L678 671Q669 671 671 662Q663 663 664 652Q657 652 659 643Q652 643 654 635Z',
      face:'M532 260Q534 236 552 218Q546 241 556 250Q557 231 594 193Q588 236 570 243Q598 232 620 199Q617 222 595 239Q614 229 625 207Q615 236 603 247C629 238 649 184 661 151Q670 199 639 220C676 199 681 155 681 140Q726 167 723 229Q730 219 732 201L753 239L758 251Q755 287 728 310L749 296Q742 310 722 320Q744 317 760 299C749 340 708 360 655 376C578 375 571 355 550 330L567 332Q542 327 530 293C545 314 550 323 562 322Q542 315 529 283Z M511 293Q497 320 516 335Q538 354 560 345Q519 311 511 293Z M747 326C772 331 806 299 794 273Q787 260 777 263L768 292L755 309Z',
      eyes:[[578,277],[709,261]],mouth:[651,329],brows:[[565,213],[696,196]],star:[778,149],
      light:[0,34,54,66,85,113,155,215,255]
    },{
      file:'look-botanist.png',color:2,title:'写生',x:652,y:370,
      cut:'M290 414H491L512 420Q528 408 556 399L588 382Q600 379 609 390Q619 388 619 374L627 377L627 369L652 371L681 364L683 376L692 379L695 392Q699 393 705 389Q724 393 750 409L787 415H984',
      collar:'M286 423H507L515 422C534 412 567 393 590 383Q598 381 610 390Q619 388 620 375L627 377V369L652 370L681 363L682 377Q690 377 691 386L694 391Q698 393 705 390Q748 410 773 425H984',
      skin:'M626 365L681 360V378L660 388L628 380Z M511 677Q511 647 536 643L565 640L596 654Q597 664 576 659L599 669Q602 678 591 680Q594 689 583 689Q582 697 574 696Q572 704 557 700Q527 693 511 677Z M582 626Q586 607 618 602Q628 602 654 615Q666 629 660 649Q654 661 620 656Q604 663 602 650Q594 650 594 642Q586 641 590 632Q580 634 582 626Z',
      face:'M526 274L531 238L537 215Q539 237 557 251Q544 229 551 205Q550 234 561 244Q547 215 571 154Q568 214 587 239L579 204Q590 239 601 239L592 208L606 239L619 237L615 210Q621 236 628 236L626 214L633 234L646 231L651 207L653 233Q668 210 663 138Q688 175 708 218Q698 192 696 174Q719 227 744 229L760 246L755 279Q747 303 720 316Q739 315 748 299Q740 319 716 325Q729 327 751 307Q728 351 652 372C571 367 568 351 548 323L565 326Q537 319 532 290L552 312Q539 295 527 285Z M510 294Q500 316 521 333Q535 311 517 294Z M541 323Q538 336 527 341Q549 356 565 345Z M739 325L755 329L758 297Z M766 261Q790 251 794 281Q795 304 765 321Q773 294 766 261Z',
      eyes:[[580,274],[706,258]],mouth:[650,326],brows:[[559,211],[691,192]],star:[776,150],
      light:[0,49,82,99,119,145,181,229,255]
    },{
      file:'look-navigator.png',color:4,title:'领航',x:647,y:377,
      cut:'M290 398H477L494 409L520 412L545 406L560 378L608 373L637 377L647 379L672 372L696 369L727 398L735 409L757 402L786 382H984',
      collar:'M286 416H480L508 414Q538 410 577 406Q594 378 619 376L648 377L673 371Q695 374 714 400L741 411L744 417L799 415L817 374H984',
      skin:'M618 370L675 363V385L660 395L620 384Z M477 666Q483 644 508 635L548 616L574 623Q574 632 551 629L574 643Q579 654 568 651L545 642L569 656Q569 667 556 661L534 656L557 671Q554 678 535 669L523 668Q495 686 477 666Z M711 625Q711 619 716 619Q708 611 717 606Q709 597 719 593Q715 583 728 582Q731 569 750 577Q776 584 782 610Q785 636 770 644Q748 647 716 633Z',
      face:'M510 281Q514 260 523 248Q542 222 546 207Q543 231 554 248Q545 224 591 147Q585 223 566 245Q601 235 619 180Q608 224 593 248C622 228 632 186 626 118Q644 112 654 125Q677 192 630 237Q666 219 660 139Q689 209 649 252C685 223 682 185 683 158Q703 218 752 242L760 260Q764 296 712 323Q731 322 747 308C734 357 697 366 647 379Q565 372 544 349L531 327L556 331Q524 322 510 282Z M496 289Q472 304 507 341L508 312Q498 301 496 289Z M520 322L516 344Q534 359 547 349L535 332Z M735 338L751 336L747 314Z M760 333Q791 319 788 299L772 279Q772 298 762 310Z',
      metal:'M417 177Q420 94 494 59L498 74Q437 104 431 196L422 208Z M758 74L766 60Q845 109 827 198L818 196Q826 116 758 74Z',
      eyes:[[573,279],[704,264]],mouth:[644,333],brows:[[562,207],[695,196]],star:[776,147],
      light:[0,24,40,57,83,116,157,208,255]
    },{
      file:'look-host.png',color:5,title:'茶会',x:649,y:371,
      cut:'M290 406H554L600 396L605 393L597 374L609 370L622 375L622 369L650 372L677 363L679 371L690 369L699 378L694 394L739 403H984',
      collar:'M286 402H565L605 396L599 377L611 371L623 378L623 369L649 371L677 362L678 371Q690 368 697 377L691 397L714 400L750 404H984',
      skin:'M623 362L676 358V378L656 389L622 377Z M552 614Q555 586 577 573L599 567Q613 566 618 582L610 584Q625 590 612 599Q615 609 604 610Q605 620 593 621Q563 635 556 625Z M654 650L700 643Q722 620 729 623Q750 624 745 650Q720 678 700 671L675 666L664 655Z',
      face:'M522 267L538 243Q562 225 568 200Q564 229 552 241Q572 222 585 161Q585 193 611 212Q638 242 604 237Q623 261 643 234Q657 218 634 182Q657 186 662 169Q634 196 623 145Q661 119 688 154L706 201L701 177C724 225 730 219 745 234L751 254Q751 309 712 315Q736 319 756 297C736 343 704 360 650 372Q566 367 545 326L565 324Q534 324 525 290Z M519 306Q513 344 556 343L542 326Z M735 325Q744 329 757 323L757 300Z M772 279Q783 293 779 308L786 293Z',
      eyes:[[579,274],[700,258]],mouth:[646,326],brows:[[563,211],[689,194]],star:[777,152],
      light:[0,65,102,130,154,182,211,240,255]
    }
  ]

  // 以原稿各自的亮度分布重新挂色。中间调保留发束层次，最高光仍带暖色。
  const tints=[
    ['180f21','362338','482e45','583a52','724865','9b607b','ca8495','ffc89c','fff7db'],
    ['231421','4c2627','64332d','844630','a05a38','c87952','e59a70','ffd496','fff9d8'],
    ['301222','66221f','903726','b54c31','d8603a','e6774c','ff9c64','ffce88','fff7c8'],
    ['442438','8e4935','b86d40','dc944e','f5b964','ffd07c','ffe0a2','ffedc4','fffef3'],
    ['0b101a','11202b','18313d','244357','315d70','487f92','7fafb9','c7d8ce','fff1c2'],
    ['2e1a39','59314f','884e72','a7688e','c688a6','dc9eb8','ffbbc5','ffe0d2','fffbfa']
  ]
  const skins=['ffdecd','ffc09b','e99b6b','b66b4d','854739']
  const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))
  const tones=tints.map(list=>list.map(rgb))
  function dye(source,color){
    const ramp=tones[color],light=source.light
    const curve=Array.from({length:33},(_,i)=>{
      const v=i/32*255,j=Math.max(1,light.findIndex(x=>x>=v))
      const t=(v-light[j-1])/(light[j]-light[j-1])
      return ramp[j].map((c,k)=>((ramp[j-1][k]*(1-t)+c*t)/255).toFixed(3))
    })
    const table=['R','G','B'].map((ch,k)=>
      '<feFunc'+ch+' type="table" tableValues="'+curve.map(v=>v[k]).join(' ')+'"/>').join('')
    return '<feColorMatrix type="saturate" values="0"/><feComponentTransfer>'+table+'</feComponentTransfer>'+
      '<feComposite in2="SourceGraphic" operator="arithmetic" k2=".94" k3=".06"/>'
  }
  function tan(skin){
    const target=rgb(skins[skin]),base=rgb(skins[0])
    // 深肤色保留手指和脸颊的暖反光，深色轮廓不压成纯黑。
    return '<feComponentTransfer>'+['R','G','B'].map((ch,k)=>{
      const power=1+skin*[.055,.145,.12][k]
      const gain=(target[k]/255)/Math.pow(base[k]/255,power)
      return '<feFunc'+ch+' type="gamma" amplitude="'+gain.toFixed(3)+'" exponent="'+power+'"/>'
    }).join('')+'</feComponentTransfer>'
  }
  const image=file=>'<image href="'+file+'" width="1254" height="1254"/>'
  const move=(tx,ty,body,extra='')=>'<g transform="translate('+tx+' '+ty+') '+extra+'">'+body+'</g>'
  const path=(d,fill,more='')=>'<path d="'+d+'" fill="'+fill+'" '+more+'/>'
  const stroke=(d,col,w)=>path(d,'none','stroke="'+col+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"')
  const dot=(x,y,r,fill,ry=r)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+ry+'" fill="'+fill+'"/>'
  let serial=0
  function studio(){
    const prefix='bay-portrait-'+(++serial)+'-'
    let defs=''
    const url=key=>'url(#'+prefix+key+')'
    function clip(key,d,art){
      defs+='<clipPath id="'+prefix+key+'"><path d="'+d+'"/></clipPath>'
      return '<g clip-path="'+url(key)+'">'+art+'</g>'
    }
    function filter(key,body,art){
      defs+='<filter id="'+prefix+key+'" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="290" y="0" width="690" height="'+(key==='hair'?440:710)+'">'+body+'</filter>'
      return '<g filter="'+url(key)+'">'+art+'</g>'
    }
    function gradient(key,colors,radial=false){
      const tag=radial?'radialGradient':'linearGradient'
      const stops=colors.map(([at,color,opacity=1])=>'<stop offset="'+at+'" stop-color="'+color+'" stop-opacity="'+opacity+'"/>').join('')
      defs+='<'+tag+' id="'+prefix+key+'" '+(radial?'':'x1="0" y1="0" x2="0" y2="1"')+'>'+stops+'</'+tag+'>'
      return url(key)
    }
    return {clip,filter,gradient,url,finish:art=>(defs?'<defs>'+defs+'</defs>':'')+art}
  }
  function outfit(b,plate,head,f){
    const paper=image(plate.file)
    const fits=plate===head&&!f.shape
    if(fits&&!f.skin&&f.color===head.color)return paper
    const top=image(head.file)
    let coat=paper,face=top
    if(f.skin)coat+=b.clip('hands',plate.skin,b.filter('skin',tan(f.skin),paper))
    if(f.color!==head.color){
      face=b.filter('hair',dye(head,f.color),top)
      if(head.metal)face+=b.clip('clasp',head.metal,top)
    }
    const skin=f.skin?'<g filter="'+b.url('skin')+'">'+top+'</g>':top
    if(fits&&f.color===head.color)return coat+b.clip('tone',head.face,skin)
    face+=b.clip('skinArea',head.face,skin)
    let back=''
    if(!fits&&(f.hair===1||f.hair===3)){
      // 换成较低的领口时，后发垂在肩膀后面，衣领始终压住发尾。
      const dark=tints[f.color]
      const locks=path('M-113 -60Q-133 -3 -123 20L-118 12Q-97 41 -74 37L-80 30Q-33 55 1 33Q65 49 90 26L87 36Q124 20 124 -6L102 -70Z','#'+dark[1])+
        path('M-89 -22Q-112 16 -94 29Q-107 15 -89 -22M81 -29Q125 10 91 32Q114 13 81 -29','#'+dark[2])
      back=align(plate,head,f,move(head.x,head.y,locks))
    }
    return back+(fits?coat:b.clip('body',plate.collar+'V1254H290Z',coat))+
      align(plate,head,f,b.clip('head',head.cut+'V-2H290Z',face))
  }
  function align(plate,head,f,art){
    const scale=[1,.947,.91][f.shape]
    const inset=plate===head&&!f.shape?0:4
    return move(plate.x,plate.y+inset,art,'scale('+scale+' 1) translate('+-head.x+' '+-head.y+')')
  }

  // 眼睛保留原稿的虹膜和睫毛。局部坐标随脸的倾角对齐，调眼距时镜框一并跟随。
  function expression(b,head,f){
    const tilt=-7,dy=(f.height-3)*1.65
    const features=f.eye||dy||f.gap!==3
    const shade='#'+skins[f.skin]
    let art=''
    const veil=features||f.brow||f.mouth?
      b.gradient('veil',[[0,shade],[.77,shade],[1,shade,0]],true):null
    if(features||f.skin){
      // 只取眼白与虹膜，外轮廓用弧线收尖。睫毛间露出的皮肤由肤色层提供。
      const eyeCut='M-37 3C-31 -23 11 -29 26 -10Q33 -3 28 14Q25 21 16 21C-8 26 -27 26 -37 3Z'
      for(const [i,[x,y]] of head.eyes.entries()){
        const side=i?1:-1,dx=side*(f.gap-3)*1.6
        const local='rotate('+tilt+') scale('+-side+' 1)'
        if(features)art+=move(x,y,dot(-6,-2,58,veil,39),local)
        let eye
        if(f.eye===1){
          eye=stroke('M-33 -13Q-12 -29 18 -13','#b9544570',2.5)+
            path('M31 7C11 -14 -7 -23 -33 -12L-44 -19Q-43 -12 -37 -8L-49 -11Q-44 -4 -33 -2C-11 -17 10 -6 31 7Z','#401827')+
            path('M-24 -12L-30 -23Q-30 -14 -27 -11L-35 -17L-30 -11Z','#361827')+
            stroke('M-29 7L-35 12M-21 9L-26 15M-13 11L-17 16','#ea79789e',1.8)
        }else{
          const painted=move(0,0,image(head.file),'scale('+-side+' 1) rotate('+-tilt+') translate('+-x+' '+-y+')')
          eye=b.clip('eye'+i,eyeCut,painted)
          if(features){
            eye+=path('M-51 -1Q-44 0 -33 -12Q-40 -14 -40 -18Q-29 -14 -23 -20L-28 -25Q-19 -20 -10 -24L-13 -29Q-8 -25 -5 -25Q23 -26 32 -5C14 -27 -25 -21 -36 6Q-41 1 -51 -1Z','#321b25')+
              path('M-46 -7Q-35 -4 -28 -12L-33 -6Q-40 -4 -46 -7ZM-32 -21Q-29 -18 -23 -18L-26 -16ZM-34 8L-39 10L-35 6Z','#69352c')+
              stroke('M-33 10Q-25 30 22 20','#943e324d',1.7)+
              stroke('M-24 -26Q8 -41 28 -16','#9f483b77',1.7)+
              stroke('M-29 14L-33 15M-24 18L-26 21M-19 20L-20 23','#753325',1.15)
          }
          if(f.eye===2)eye='<g transform="scale(1.04 1.12)">'+eye+'</g>'
        }
        art+=move(x+dx,y+dy,eye,local)
      }
    }
    if(f.brow){
      const d=f.brow===1?'M-30 4Q-1 -24 25 0Q-5 -12 -30 4Z':'M-30 -9Q-5 -10 25 5Q0 2 -30 -9Z'
      for(const [i,[x,y]] of head.brows.entries()){
        const body=dot(0,0,38,veil,12)+path(d,'#'+tints[f.color][1],'opacity=".85"')
        art+=move(x,y,body,'rotate('+tilt+') scale('+(i?-1:1)+' 1)')
      }
    }
    if(f.mouth){
      const smile=f.mouth===1?stroke('M-14 2Q-3 0 14 1',f.skin>1?'#581829':'#9d3c38',2.6):
        path('M-20 -2Q-2 1 20 -4C16 23 -12 25 -20 -2Z','#982e3d','stroke="#792032" stroke-width="2"')+
        path('M-14 7Q1 0 14 6C6 20 -7 19 -14 7Z','#fe8182')+
        stroke('M-12 0Q0 2 9 -1','#fff0de',2.2)+stroke('M-4 12L2 11','#ffd3a7',2.4)
      art+=move(...head.mouth,dot(0,0,31,veil,13)+smile,'rotate('+tilt+')')
    }
    if(f.skin){
      const shine=b.gradient('nose',[[0,'#fff3de',.94],[.55,'#ffebc6',.32],[1,'#ffcaaf',0]],true)
      const blush=b.gradient('rose',[[0,'#ff7c78',.32],[1,'#f17366',0]],true)
      const [[lx,ly],[rx,ry]]=head.eyes
      art+=dot(lx+1,ly+35,31,blush,14)+dot(rx+1,ry+35,31,blush,14)
      art+=dot((lx+rx)/2+1,(ly+ry)/2+26,5,shine,4)
      if(f.skin>1&&!f.mouth)art+=move(...head.mouth,stroke('M-15 -1Q0 5 16 -2','#692134',2)+stroke('M-3 4L3 4','#f7a98b',1.9),'rotate(-7)')
    }
    if(f.extra===2){
      const ink=['#bb5a49','#af5145','#913637','#873139','#542030'][f.skin]
      for(const [i,[x,y]] of head.eyes.entries())
        art+=move(x,y+32,dot(-12,0,2.8,ink)+dot(-24,6,2.2,ink)+dot(0,8,2.6,ink)+dot(9,2,1.7,ink),'rotate('+tilt+') scale('+(i?-1:1)+' 1)')
    }
    return art?b.clip('features',head.face,art):''
  }
  function ornament(b,head,f){
    if(f.extra!==1&&f.extra!==3)return ''
    const gold=b.gradient('brass',[[0,'#fffad5'],[.16,'#ffc445'],[.39,'#ad4911'],[.67,'#ffe69d'],[1,'#e3912d']])
    if(f.extra===3){
      const star=path('M-4 -34L8 -12L34 -10L17 8L23 35L0 22L-25 33L-20 7L-38 -9L-11 -13Z',gold,'stroke="#612539" stroke-width="3"')+
        path('M0 0L-4 -34L8 -12ZM0 0L34 -10L17 8ZM0 0L23 35L0 22ZM0 0L-25 33L-20 7ZM0 0L-38 -9L-11 -13Z','#b05618')+
        path('M-4 -34L-11 -13L0 0L-4 -25L5 -12L34 -10L8 -14Z','#fff3b8')+
        stroke('M12 24L17 65','#612539',4)+[31,40,49,58].map((dy,i)=>dot(13+i,dy,3.8,gold)).join('')+
        dot(17,69,10,'#562337')+dot(17,69,8.6,gold)+dot(14,65,2.8,'#fffde3')
      return move(...head.star,star,'rotate(-10)')
    }
    const [[lx,ly],[rx,ry]]=head.eyes
    const span=Math.hypot(rx-lx,ry-ly)/2+(f.gap-3)*1.6
    const y=(ly+ry)/2+5+(f.height-3)*1.65
    const lens=b.gradient('lenses',[[0,'#fff6e4',.25],[.6,'#ffc9a6',.018],[1,'#fff',.2]])
    const bridge='M'+(-span+51)+' 1Q0 -10 '+(span-51)+' 1'
    let frames=stroke(bridge,'#5b2734',8)+stroke(bridge,gold,4)
    for(const side of [-1,1]){
      const rim='M-50 -7Q-52 -48 0 -48Q53 -48 51 -7C49 60 -47 59 -50 -7Z'
      frames+=move(span*side,0,stroke('M49 -10L64 -15','#56213a',9)+stroke('M49 -10L64 -15',gold,5)+
        path(rim,lens,'stroke="#602637" stroke-width="7"')+stroke(rim,gold,4.6)+
        stroke('M-34 -34Q-23 -42 -11 -42','#fffbe2dd',2.8)+
        stroke('M7 41Q25 39 34 27','#fff7da',2.3)+dot(50,-9,4.7,gold),'scale('+side+' 1)')
    }
    return move((lx+rx)/2,y,frames,'rotate(-7)')
  }

  // 每幅立绘有独立的渐变与裁剪编号。直接引用安装包内的图片，在 file:// 下也无需读回画布。
  function draw(f,coat,bust=false,companion=null){
    let box=bust?'331 -6 602 533':'300 -6 670 1266'
    let body,token=''
    if(companion&&root.BayIdentity?.valid(companion)&&companion.model!=='custom'){
      const model=companion.model
      body=image(model+'_idle.png')
      if(bust)box=({chengxi:'250 -4 664 565',tangli:'229 -4 677 587',wandeng:'323 -6 615 533',yuanbao:'213 -8 760 628',wenxin:'211 -4 728 634'})[model]||'200 32 854 712'
      else if(!['chengxi','tangli','wandeng'].includes(model))box='0 0 1254 1254'
      const [x,y,w,h]=box.split(' ').map(Number)
      body+=root.BayIdentity.pin(companion,x+w*.8,y+h*.22,w*.096)
    }else{
      const b=studio(),p=plates[coat],h=plates[f.hair]
      const detail=expression(b,h,f)+ornament(b,h,f)
      body=b.finish(outfit(b,p,h,f)+(detail?align(p,h,f,detail):''))
      token=' data-look="'+coat+Object.keys(root.BayFaces.defaults).map(key=>f[key]).join('')+'"'
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" class="paintedPortrait" aria-hidden="true" viewBox="'+box+'"'+token+'>'+body+'</svg>'
  }

  // 放大时重绘一份独立的全身像，避免原图所在的面板刷新后影响灯箱或更改表单。
  function expand(trigger){
    const figure=trigger.querySelector('svg[data-look],svg[data-folk]'),img=trigger.querySelector('img')
    if(!figure&&!img)return
    const dialog=document.createElement('dialog')
    dialog.className='portraitViewer'
    dialog.setAttribute('aria-label',trigger.getAttribute('aria-label')||'全身立绘')
    const close=document.createElement('button')
    close.type='button'
    close.textContent='收起'
    if(figure?.dataset.folk){
      dialog.innerHTML=root.BayFaces.draw({id:figure.dataset.folk,look:root.BayFaces.defaults,coat:0})
    }else if(figure){
      const [coat,...parts]=Array.from(figure.dataset.look,Number)
      const look=Object.fromEntries(Object.keys(root.BayFaces.defaults).map((key,i)=>[key,parts[i]]))
      dialog.innerHTML=root.BayFaces.draw({look,coat})
    }else dialog.append(img.cloneNode(false))
    dialog.append(close)
    document.body.append(dialog)
    dialog.addEventListener('close',()=>dialog.remove(),{once:true})
    dialog.onclick=()=>dialog.close()
    dialog.showModal()
  }
  root.document?.addEventListener('click',e=>{
    const button=e.target.closest('button[data-zoom-art]')
    if(button)expand(button)
  })
  const sets=plates.map(({file,color,title},i)=>({file,color,title,hair:i,coat:i}))
  root.BayPortrait={draw,sets}
})(globalThis)
