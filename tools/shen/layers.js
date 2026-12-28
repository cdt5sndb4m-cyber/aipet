// Runtime mattes in the coordinates of the bundled 1254x1254 painting.
// The front painting comes from World/art/shen_idle.png.
const shape=(c,d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
const line=(c,d,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))}
function prepare(r,image){
  const armEdge='M738.6 539 Q740 532 747 517 Q769 502 791.6 515 Q797 526 801.5 542 Q807 544 808 546 L811 551 Q824 570 856 572 L901 608 L907 624 L952 648 L945 667 L918 668 L919 675 L940 692 Q946 696 945 702 Q944 705 939 703 L922 693 L929 702 Q938 713 938 721 Q936 727 931 722 L906 694 L911 720 Q912 729 908 730 Q902 732 901 721 L896 706 L883 712 L870 713 L866 679 L822 656 L789 636 L778 619 L763.8 591 Q761 585 756 579 Q753 574 750.5 568 L744 553 Z'
  const armPath=new Path2D(armEdge)
  const body=layer(1254),arm=layer(1254),joint=layer(1254),front=layer(1254)
  // Preserve the old folds right up to the elbow and independently drive the wrist.
  arm.save();arm.clip(armPath);arm.drawImage(image,0,0);arm.restore()
  body.drawImage(image,0,0)
  body.globalCompositeOperation='destination-out';body.fill(armPath)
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
  // The upper sleeve overlaps the elbow cap. This keeps the fold round in a deep bend.
  const velvet=joint.createRadialGradient(790,528,3,778,540,41)
  velvet.addColorStop(0,'#50486a');velvet.addColorStop(.64,'#302943');velvet.addColorStop(1,'#1e1a30')
  shape(joint,'M742 539 C747 512 784 501 799 530 C824 568 785 589 764 572 Q751 562 742 539Z',velvet)
  joint.save();joint.clip(new Path2D('M722 488L834 495L808 548Q801 592 760 568L736 546Z'));joint.drawImage(arm.canvas,0,0);joint.restore()
  front.save()
  front.clip(new Path2D('M753 550 Q765 519 787 522 Q808 527 814 547 L978 652 L946 747 L769 665 L753 568Z'))
  front.drawImage(arm.canvas,0,0);front.restore()
  // Isolate the flukes all the way down to the bend. The hem covers the root.
  const tail=layer(1254)
  const cut=new Path2D('M893 457 L1098 416 L1098 855 L969 855 L926 823 Q915 812 899 805 Q896 798 889 790 L832 711 L840 687 L870 557Z')
  tail.save();tail.clip(cut);tail.drawImage(body.canvas,0,0);tail.restore()
  body.globalCompositeOperation='destination-out';body.fill(cut)
  for(const [id,c] of Object.entries({body,joint,front,tail}))r.texture(id,c.canvas)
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
  const dress=sheet(),near=sheet(),far=sheet(),leg=sheet()
  dress.drawImage(img,0,0)
  const nearCut=new Path2D('M550 602 Q554 592 580 590 Q605 588 617 596 L625 602 Q615 623 615 647 Q614 659 609 672 L600 709 Q588 751 587 780 Q586 796 572 801 L568 817 L550 860 L535 859 L532 899 L527 926 L518 946 Q511 952 507 938 L496 967 L485 976 L468 957 L459 936 L463 905 L492 852 L491 842 L503 796 L511 790 L502 772 L503 761 L519 741 L529 705 L546 669 L552 642 L551 624 L556 616Z')
  const farCut=new Path2D('M728 644 L741 630 L903 638 L904 740 L775 738 L758 714 L746 693 L733 677 L723 669Z')
  for(const [c,path] of [[near,nearCut],[far,farCut]]){
    c.save();c.clip(path);c.drawImage(img,0,0);c.restore()
    dress.globalCompositeOperation='destination-out';dress.fill(path)
  }
  far.globalCompositeOperation='destination-over'
  const remote=far.createLinearGradient(704,611,691,685)
  remote.addColorStop(0,'#4b4364');remote.addColorStop(.57,'#383054');remote.addColorStop(1,'#211e31')
  const continuation='M605 518 C662 467 692 524 710 593 Q716 633 738 651 L770 685 Q760 732 679 678 Q644 653 605 518Z'
  shape(far,continuation,remote)
  line(far,continuation,'#221a32',2.8)
  line(far,'M675 660 Q687 638 732 650','#594b73',3)
  dress.globalCompositeOperation='source-over'
  // Recessed folds live behind the sleeve, visible only at the extremes of the swing.
  dress.save();dress.clip(nearCut)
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
  for(const [id,c] of Object.entries({dress,near,far,leg}))r.texture(id,c.canvas)
}
