// Canvas mattes are measured in the source art, before rig projection.
const shape=(c,d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
const line=(c,d,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))}
function prepare(r,images){
  prepareFront(r,images)
  prepareWork(r,images)
  r.texture('salute',images.salute)
  prepareFin(r,images)
  const shade=layer(700,132)
  shade.translate(350,66);shade.scale(1,.18)
  const g=shade.createRadialGradient(0,0,0,0,0,340)
  g.addColorStop(0,'#231d32a8');g.addColorStop(.46,'#25182a46');g.addColorStop(1,'#24172c00')
  shade.fillStyle=g;shade.fillRect(-350,-350,700,700)
  r.texture('shade',shade.canvas)
}

// Crops are in the right-facing profile's original 1024 x 1536 coordinates.
// Keep the canonical PNG and its four missing-angle companion sheets intact.
function buildWalk(r,img,sleeveOnly=false){
  const sheet=()=>layer(1024,1536)
  const sleeve=sheet()
  const nearCut=new Path2D('M554 597Q570 582 599 591L624 599Q614 639 615 653Q603 720 589 775Q586 793 570 799L570 809L549 860L538 858Q533 872 532 895L522 933L517 946Q511 948 509 937L510 915L502 936L495 966L490 971L487 969L484 974L480 975L477 964L474 966L470 954L467 955L462 938L461 926L466 904L499 852L492 845L505 794L512 790Q503 774 506 764L521 746L547 673L552 640L553 621L558 614Z')
  sleeve.clip(nearCut);sleeve.drawImage(img,0,0)
  if(sleeveOnly)return r.texture('sleeve',sleeve.canvas)
  const dress=sheet(),leg=sheet()
  dress.drawImage(img,0,0)
  splitFin(r,dress,90)
  dress.globalCompositeOperation='destination-out'
  dress.fill(nearCut);dress.lineWidth=3;dress.stroke(nearCut)
  shape(dress,'M732 627L903 629V748H774Q753 711 725 672Z','#000')
  dress.globalCompositeOperation='source-over'
  // Recessed folds live behind the sleeve, visible only at the extremes of the swing.
  dress.save()
  dress.strokeStyle='#312944';dress.lineWidth=5;dress.stroke(nearCut)
  dress.clip(nearCut)
  const fold=dress.createLinearGradient(535,735,600,760)
  fold.addColorStop(0,'#383154');fold.addColorStop(.35,'#252039');fold.addColorStop(.74,'#40365f');fold.addColorStop(1,'#302843')
  dress.fillStyle=fold;dress.fillRect(450,575,200,415)
  shape(dress,'M533 636L647 645Q571 678 503 948Q513 855 533 636','#211d35bb')
  shape(dress,'M637 650 Q569 710 546 899 Q584 788 637 650','#201e36af')
  shape(dress,'M510 772 Q504 856 460 965 L419 974Z','#322b50')
  shape(dress,'M542 602Q589 591 643 601L632 653L559 644Z','#302841')
  line(dress,'M555 642L640 651','#211e31',2)
  shape(dress,'M488 938Q508 933 517 918L531 920L524 948L516 957Z','#40375d')
  line(dress,'M494 974Q509 943 529 929','#28203e',2)
  dress.restore()
  line(dress,'M726 657Q729 666 725 673L772 738','#755563',2)
  const hems=new Path2D('M395 1142 L481 1115 L489 1119 L491 1112 Q516 1126 546 1118 L550 1107 L571 1114 L571 1127 L630 1129 L638 1124 Q663 1129 679 1114 Q682 1130 725 1129 L781 1138 L954 1190 L939 1536 H300Z')
  dress.globalCompositeOperation='destination-out';dress.fill(hems)
  // A folded edge next to the original cuff belongs behind the moving sleeve.
  shape(dress,'M746 682L767 702L777 733L779 749L769 733Z','#000')
  dress.globalCompositeOperation='destination-over'
  shape(dress,'M438 1079 L751 1088 L722 1129 Q676 1132 676 1119 Q618 1140 563 1123 Q516 1129 456 1113Z','#aa96af')
  line(dress,'M469 1111Q521 1133 565 1121 M641 1125Q661 1129 676 1116Q685 1132 721 1128','#65526f',1.5)
  // Continue the obscured knee behind the ivory trim.
  const skin=leg.createLinearGradient(510,1040,510,1142)
  skin.addColorStop(0,'#b6767a');skin.addColorStop(.62,'#d59995');skin.addColorStop(1,'#e6ada7')
  const top='M474 1141 Q497 1056 500 961 L586 961 Q589 1070 557 1141Z'
  shape(leg,top,skin)
  line(leg,'M474 1141 Q497 1056 500 961 M586 961 Q589 1070 557 1141','#754546',1.9)
  leg.save();leg.clip(new Path2D('M365 1137H613V1536H365Z'));leg.drawImage(img,0,0);leg.restore()
  for(const [id,c] of Object.entries({dress,sleeve,leg}))r.texture(id,c.canvas)
}
