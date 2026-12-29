// Cel registration in degrees, turning clockwise from the camera towards the
// right edge. The portrait drawings use a 2:3 scale in this table so a single
// 1024-high grid and the same arm rig can be shared with the landscape pairs.
// Clip the scallops along the inside edge, leaving the actual ruffle visible.
const bodices={
  15:{source:'frontturn',cx:344,neck:354,foot:1015,area:[14,665],
    hem:'M223 710L268 694L306 702L322 688L339 704L361 701L394 691L422 694L460 715'},
  30:{source:'turnright',cx:448,neck:475,foot:1014,area:[38,753],pivot:491,level:2,roll:12.3,
    hem:'M321 734L367 731L388 694L417 702L427 700L429 723L485 724L515 719L546 725'},
  45:{source:'midturn',cx:441,neck:477,foot:1010,area:[54,763],pivot:487,level:5,roll:11.9,
    hem:'M328 730L361 722L381 723L391 692L419 695L414 715L443 728L456 725L489 720L522 715L555 736'},
  60:{source:'sideturn',cx:411,neck:434,foot:1016,area:[0,677],
    hem:'M220 745L296 728L312 709L342 722L371 724L392 735L415 720L470 728L511 752'},
  75:{source:'turnright',cx:1146,neck:1194,foot:1014,area:[779,1450],roll:1.3,
    hem:'M1010 745L1085 741L1102 718L1130 728L1163 732L1192 726L1232 730L1255 734'},
  105:{source:'rearturn',cx:463,neck:483,foot:1010,area:[74,709],level:6,
    hem:'M297 726L354 707L370 696L402 712L445 705L461 711L508 698L529 716L586 715'},
  120:{source:'back',cx:1158,neck:1194,foot:1011,area:[781,1490],
    hem:'M1024 724L1057 712L1087 711L1089 701L1114 711L1110 718L1156 721L1174 714L1223 716L1247 730'},
  135:{source:'quarterback',cx:355,neck:361,foot:1008,area:[5,676],
    hem:'M204 727L248 708L269 700L304 707L327 699L345 710L362 699L391 705L418 699L456 728'},
  150:{source:'homeward',cx:1110,neck:1119,foot:1008,area:[803,1424],
    hem:'M932 730L1018 697L1034 686L1066 696L1091 692L1121 695L1154 689L1191 698L1245 720'},
  165:{source:'back',cx:318,neck:317,foot:1013,area:[0,737],
    hem:'M213 736L243 713L270 713L277 711L292 715L315 715L335 717L355 713L365 715L389 713L415 732'},
  180:{source:'homeward',cx:419,neck:419,foot:1010,area:[119,721],
    hem:'M276 720L332 696L355 689L380 697L397 692L418 697L429 692L461 693L493 688L513 693L561 721'}
}

// Each calf has an ankle and a knee socket. The toe direction follows the
// actual shoe painting, including the narrow three-quarter and back views.
const calves={
  0:{source:'forward',limb:[243,330,714,284,886,1015,295]},
  15:{source:'frontturn',limb:[241,341,712,280,888,1015,295]},
  45:{source:'midturn',limb:[443,603,735,503,894,1010,486]},
  60:{source:'sideturn',limb:[259,394,743,305,906,1016,336]},
  120:{source:'back',limb:[1130,1270,728,1176,895,1011,1191]},
  135:{source:'quarterback',limb:[211,327,720,261,896,1008,292]},
  150:{source:'homeward',limb:[966,1096,717,1022,893,1008,1054]},
  180:{source:'homeward',limb:[311,397,710,353,891,1010,362]}
}
const calfAt={0:0,15:15,30:45,45:45,60:60,75:60,105:120,120:120,135:135,150:150,165:150,180:180}

// Cut the arm away just below the puff. Continue the dress and the lining
// behind it. Coordinates here are in the original 1536-high drawings.
function unpick(c,deg){
  c.save()
  c.scale(2/3,2/3)
  if(deg===15){
    const side='M397 563Q433 570 463 562L451 627L444 672L399 783L374 812L362 807L346 858L322 893L317 906L277 914L277 864L312 795L303 777L322 734L324 697L374 656L391 616Z'
    const far='M619 568L678 559L686 619L708 666L756 704L750 738L784 792L774 804L814 857L798 918L775 913L740 847L729 811L715 803L668 732L640 692Z'
    for(const edge of [side,far]){
      c.save();c.clip(new Path2D(edge))
      const x=edge===side?292:770
      const shade=c.createLinearGradient(x,795,526,876)
      shade.addColorStop(0,'#463d63');shade.addColorStop(.33,'#29223d')
      shade.addColorStop(.66,'#51486b');shade.addColorStop(1,'#242037')
      c.fillStyle=shade;c.fillRect(262,540,565,402)
      shape(c,'M297 609L490 619L283 834L247 701ZM628 625L792 613L844 758L805 811Z','#e0c9c8')
      shape(c,'M297 595L488 580L473 611L297 611ZM648 613L695 571L746 614Z','#5372a3')
      line(c,'M264 887L353 920M761 905L836 873','#efbf74',4)
      c.restore()
    }
  }else if(deg===60){
    erase(c,'M548 592Q589 584 614 602L598 729L584 787L567 832L545 869L541 914L522 950L498 983L477 972L466 933L508 856L490 851L503 807L500 777L517 744L546 646Z')
    revealSkirt(c,459,581,620,986)
    erase(c,'M749 596Q785 608 843 793L880 857L931 914L892 928L854 873L833 851L810 779L773 705Z')
  }else{
    erase(c,'M597 551Q633 541 665 552L674 611L709 705L723 757L756 840L742 899L703 897L657 792L635 742L609 674Z')
    c.save()
    c.clip(new Path2D('M584 546L636 548L621 616Q661 682 721 739L813 911H583Z'))
    revealSkirt(c,584,550,813,911)
    c.restore()
  }
  c.restore()
}
function freeBodice(r,c,sheets,deg){
  if(deg===15||deg===60||deg===135)unpick(c,deg)
  if(deg===30||deg===75)freeTurn(c,deg,sheets.midturn)
  if(deg===45)freeThreeQuarter(c,sheets.midturn)
  if(deg===105)rearClothes(c)
  if(deg===120)freeRear(c)
  if(deg===150){
    erase(c,'M1162 371Q1184 365 1207 371L1236 462L1253 501L1275 554L1264 594L1232 591L1198 514L1173 462Z')
    c.save()
    c.clip(new Path2D('M1154 362L1190 362L1174 430Q1236 473 1269 540L1312 601L1151 602Z'))
    revealSkirt(c,1156,364,1312,604)
    c.restore()
  }
  if(deg===165)releaseTail(c,sheets.back)
  if(deg>=165)splitRear(r,c,deg)
}
