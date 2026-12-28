// Runtime mattes in the coordinates of the bundled 1254x1254 painting.
// The front painting comes from World/art/shen_idle.png.
const shape=(c,d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
const line=(c,d,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))}
function prepare(r,image,midturn){
  const armEdge='M738.6 539 Q740 532 747 517 Q769 502 791.6 515 Q797 526 801.5 542 Q807 544 808 546 L811 551 Q824 570 856 572 L901 608 L907 624 L952 648 L945 667 L918 668 L919 675 L940 692 Q946 696 945 702 Q944 705 939 703 L922 693 L929 702 Q938 713 938 721 Q936 727 931 722 L906 694 L911 720 Q912 729 908 730 Q902 732 901 721 L896 706 L883 712 L870 713 L866 679 L822 656 L789 636 L778 619 L763.8 591 Q761 585 756 579 Q753 574 750.5 568 L744 553 Z'
  const armPath=new Path2D(armEdge)
  const body=layer(1254)
  body.drawImage(image,0,0)
  body.globalCompositeOperation='destination-out';body.fill(armPath);body.lineWidth=2;body.stroke(armPath)
  // Fill the very small occluded sliver of tail revealed when the fingers lift off it.
  body.globalCompositeOperation='destination-over'
  body.save();body.clip(new Path2D('M894 710L909 704L926 697L938 686L949 694L947 729L903 743Z'))
  const ocean=body.createLinearGradient(904,702,929,734)
  ocean.addColorStop(0,'#7376a4');ocean.addColorStop(.47,'#454773');ocean.addColorStop(1,'#424575')
  shape(body,'M876 720 C909 716 937 692 950 668 L954 712 L905 739 L873 728Z',ocean)
  line(body,'M879 719 Q924 713 948 671','#252039',2.5)
  line(body,'M880 722 Q925 717 950 674','#8b8ab4',4.5)
  body.restore()
  // Hidden cuff-root and strand behind the sleeve.
  const lilac=body.createLinearGradient(744,551,777,577)
  lilac.addColorStop(0,'#c1b5ce');lilac.addColorStop(.5,'#8784a7');lilac.addColorStop(1,'#615e87')
  line(body,'M738 555 Q788 535 760 597','#4e405c',2.3)
  shape(body,'M736 556 Q788 535 759 600 L742 587Z',lilac)
  shape(body,'M739 534 Q753 544 793 513 L804 485 L743 480Z','#201c32')
  shape(body,'M763 510 Q758 555 813 548 L811 507Z','#536997')
  line(body,'M771 536 Q784 554 811 548','#353455',2)
  body.globalCompositeOperation='source-over'
  // Isolate the flukes all the way down to the bend. The hem covers the root.
  const tail=layer(1254)
  const cut=new Path2D('M866 492 L937 479 L1098 416 L1098 855 L969 855 L926 823 Q915 812 899 805 Q896 798 889 790 L832 711 L840 687 L863 557Z')
  tail.save();tail.clip(cut);tail.drawImage(body.canvas,0,0);tail.restore()
  body.globalCompositeOperation='destination-out';body.fill(cut)
  r.texture('tail',tail.canvas)
  lowerCollar(body,midturn)
  prepPivot(r,body.canvas)
  const shade=layer(700,132)
  shade.translate(350,66);shade.scale(1,.18)
  const g=shade.createRadialGradient(0,0,0,0,0,340)
  g.addColorStop(0,'#231d32a8');g.addColorStop(.46,'#25182a46');g.addColorStop(1,'#24172c00')
  shade.fillStyle=g;shade.fillRect(-350,-350,700,700)
  r.texture('shade',shade.canvas)
}

function prepPivot(r,original){
  const top=layer(1254),inner=layer(1254)
  // Front flounces stay in FRONT. The petticoat at the back sits behind both legs.
  const pair=new Path2D('M510 841 Q537 858 557 848 L564 830 Q575 828 588 835 L584 849 Q591 861 613 860 Q638 860 644 870 Q648 875 632 878 Q642 891 660 886 L660 896 Q676 904 700 901 L701 984 L757 1208 L750 1254 L447 1254 L463 1000Z')
  top.drawImage(original,0,0);top.globalCompositeOperation='destination-out';top.fill(pair)
  const lining=inner.createLinearGradient(604,834,608,952)
  lining.addColorStop(0,'#756387');lining.addColorStop(.72,'#a998ae');lining.addColorStop(1,'#c7b4c9')
  const d='M460 819 L728 835 L717 947 Q680 952 659 939 Q640 947 614 932 Q580 938 558 925 Q531 930 495 911Z'
  shape(inner,d,lining)
  inner.save();inner.clip(new Path2D(d))
  for(let i=0;i<5;i++){
    inner.save()
    inner.translate(491+i*47,848+5*i)
    inner.rotate(.091)
    inner.drawImage(original,492,862,54,55,-2,0,55,74)
    inner.restore()
  }
  inner.restore()
  line(inner,'M495 911 Q531 930 558 925 Q580 938 614 932 Q640 947 659 939 Q680 952 717 947','#775974',1.3)
  for(const [n,c] of Object.entries({top,inner}))r.texture(n,c.canvas)
}

// Crops are in the right-facing profile's original 1024 x 1536 coordinates.
// Keep the canonical PNG and its four missing-angle companion sheets intact.
function buildWalk(r,img){
  const sheet=()=>layer(1024,1536)
  const dress=sheet(),sleeve=sheet(),leg=sheet()
  dress.drawImage(img,0,0)
  const nearCut=new Path2D('M554 597Q570 582 599 591L624 599Q614 639 615 653Q603 720 589 775Q586 793 570 799L570 809L549 860L538 858Q533 872 532 895L522 933L517 946Q511 948 509 937L510 915L502 936L495 966L490 971L487 969L484 974L480 975L477 964L474 966L470 954L467 955L462 938L461 926L466 904L499 852L492 845L505 794L512 790Q503 774 506 764L521 746L547 673L552 640L553 621L558 614Z')
  sleeve.clip(nearCut);sleeve.drawImage(img,0,0)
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
