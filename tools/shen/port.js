// Registered at the seam of each puff sleeve. Keep both cuffs, the binding,
// rope handles and fingers from the paintings. The writing hand is free.
function prepareWork(r,{ledger,crate,freight}){
  function cut(img,d){
    const c=layer(img.width,img.height)
    c.save()
    c.clip(new Path2D(d))
    c.drawImage(img,0,0)
    c.restore()
    return c
  }
  const sleeve=cut(crate,`M200 425 Q213 372 286 402 Q344 432 334 476
    Q317 498 322 554 L305 595 L305 644 Q232 675 154 622 L103 556 Z`)
  const pen=cut(ledger,`M75 590 Q136 484 289 554 L326 562 Q340 549 370 562 L414 580 Q425 570 434 546 L450 533
    Q461 499 501 511 L467 453 Q467 437 483 437 Q490 436 496 447 L552 529
    C564 538 595 534 585 564 L584 591 Q587 598 581 599 L603 644 L578 619
    L566 599 L567 626 L547 630 L452 636 Q429 637 414 656 L414 668 L380 712
    Q350 710 310 716 L293 710 Q235 731 192 727 L48 693 V631 Z`)
  // The first page occluded the lower fingertip in the painting.
  pen.save()
  pen.globalCompositeOperation='destination-over'
  const skin=pen.createLinearGradient(494,619,494,676)
  skin.addColorStop(0,'#ffddcb')
  skin.addColorStop(1,'#ea9b82')
  const edge='M404 664 Q449 663 462 653 Q480 657 512 648 Q539 644 544 630 Q564 636 566 623'
  line(pen,edge,'#ad5645',3.5)
  shape(pen,edge+'L501 586 L400 598Z',skin)
  line(pen,'M466 653 Q478 645 475 634 M513 647 Q528 643 525 632','#d47d65',2)
  pen.restore()
  const book=cut(ledger,`M931 582 Q1031 494 1137 595 L1140 635
    V731 L1042 748 Q1024 768 989 764 Q970 786 920 803 Q891 812 876 792
    L823 820 Q802 825 750 821 L706 793 L658 808 Q647 825 613 811 L441 799
    Q429 798 429 781 L412 662 Q417 634 466 634 Q535 631 598 622 Q631 620 647 637
    Q697 582 825 566 Q843 564 862 586 Q882 586 871 617 L855 675 L882 684
    L899 650 L937 586 Z`)
  // Continue the visible page under the moving grip in the same paper tones.
  shape(book,'M414 655 Q428 632 496 633 L603 622 Q631 621 646 635 L640 653 Q553 646 414 655','#ffedcf')
  line(book,'M419 650 Q486 637 590 631 Q628 627 641 641 M417 653 Q593 633 639 647','#eab17e',1.7)
  line(book,'M700 607q20 -9 44 -14m-28 12 53 -15m-48 19 75 -24m-56 25 40 -12','#a47359',2)
  const carry=cut(crate,`M116 628 Q206 507 297 581 Q315 593 330 701 L347 713 L357 681 Q303 636 378 580
    L396 540 Q401 527 430 527 L491 526 L494 524 L525 524 L525 526 L732 526
    L730 524 L764 524 L766 526 L832 527 Q851 527 861 548 L873 580
    Q942 610 915 678 L900 699 L914 708 L948 595 Q1053 501 1148 628 V700 L1062 746
    L1042 769 L984 816 Q978 821 958 819 L945 855 L898 895 Q886 902 872 898
    L829 899 L777 865 L778 856 L477 856 L477 865 L419 899 L374 898
    Q359 904 343 887 L306 854 L294 818 Q278 824 264 812 L210 769
    L186 747 L76 676 Z`)
  // Cut both fingers and the sleeve on each side of the package. Restore
  // the two hidden corners from the matching crate on the freight sheet.
  const hold=new Path2D(`M93 510H309L332 683L347 713 L357 716 Q390 739 378 752
    Q370 764 354 756 L355 820 L363 835 L405 833 Q433 817 439 840
    Q458 835 462 854 Q479 851 479 867 L411 915 H80Z`)
  const grips=layer(1254)
  for(const mirror of [false,true]){
    grips.save()
    if(mirror){grips.translate(1254,0);grips.scale(-1,1)}
    grips.clip(hold)
    grips.resetTransform()
    grips.drawImage(carry.canvas,0,0)
    grips.restore()
  }
  const load=layer(1254)
  load.clip(new Path2D(`M357 853L357 695Q343 695 330 675L325 610L369 561
    L390 499H867L891 565L932 600L924 680L897 700L897 856L887 858H367Z`))
  load.drawImage(carry.canvas,0,0)
  load.globalCompositeOperation='destination-out'
  load.drawImage(grips.canvas,0,0)
  load.globalCompositeOperation='destination-over'
  load.drawImage(freight,531,845,438,147,349,687,556,174)
  r.texture('upperWork',sleeve.canvas)
  r.texture('pen',pen.canvas)
  r.texture('book',book.canvas)
  r.texture('grips',grips.canvas)
  r.texture('load',load.canvas)
}
const LOG_PERIOD=4.8, LIFT_PERIOD=3.2
function dutyAt(time,handling,stow=0){
  const cue=greetingAt(1.8),g=cue.gait
  delete g.wave
  const span=handling?LIFT_PERIOD:LOG_PERIOD,t=time%span
  const phase=t*tau/span,breath=sin(phase-.36)
  const lift=handling?band(t,.38,1.13,2.13,2.9):0
  const brace=handling?band(t,.06,.4,.46,.96)+.58*band(t,2.34,2.82,2.86,3.19):0
  const glance=handling?band(t,.63,.81,2.16,2.38):band(t,2.69,2.83,3.64,3.86)
  const nod=handling?band(t,1.42,1.65,1.71,2.04):band(t,3.26,3.47,3.49,3.84)
  const up=handling?band(t,.79,1.18,2.27,2.65):band(t,2.76,3.17,3.72,4.09)
  const blink=handling?band(t,.43,.53,.58,.72):band(t,2.78,2.89,2.95,3.1)
  const scan=smooth(.36,2.49,t)-smooth(3.35,4.18,t)
  g.face={close:mix(.29*(1-glance),1,blink),smile:.62*up,
    x:mix(handling?.04:-.36+.48*scan,.87,glance),y:1.36-1.54*glance}
  g.lean=(handling?-.53:.74)*breath+.78*up
  g.head=0
  g.neckLift=-6.5+10*up-7*nod
  g.neckShift=1.1*up-.54*breath
  g.hipShift=3.8*up+2.6*breath
  g.bob=13+25*brace
  g.settle=13+25*brace-4.8*breath-4*lift+3.1*nod
  g.wind=PI+.55*sin(phase*2)+.22*breath
  g.breeze=.53*sin(phase*3-.55)+.38*breath
  g.drag=.39*sin(phase*2-1)+.19*breath
  g.swing=.26*sin(phase*2-.15)+.18*brace
  for(const f of g.feet){
    f.hip[1]=777+g.bob+f.lane
    f.knee=kneeAt(f.hip,f.ankle)
  }
  // Two entries, a glance at the driver, then the next line. Nib positions
  // are in page coordinates. The whole hand rotates around the pen point.
  const line=smooth(.17,1.05,t)+smooth(1.28,2.42,t)-2*smooth(3.83,4.54,t)
  const mark=band(t,.08,.19,.98,1.18)+band(t,1.25,1.4,2.41,2.59)
  const flick=sin(phase*15-.25)*mark
  const raise=band(t,2.48,2.93,3.79,4.46)
  const release=handling?smooth(.38,.01,t)+smooth(2.93,3.19,t):0
  g.work={handling,lift,brace,breath,up,stow,release,
    angle:rad*(handling?.93*breath:1.64*breath-4.1*up+8*stow),
    nibX:517+39*line+4*flick,nibY:644+4*flick-9*(1-mark)-49*raise+40*stow,
    wrist:rad*(4-3*line+2.6*flick-11*raise-24*stow)}
  return cue
}
// Only stow the ledger just before a scheduled pickup. A quiet shift
// plays complete entries and never reaches for an imaginary crate.
function ledgerChange(t){
  const local=t%4
  const edge=min(local,4-local)
  const cue=dutyAt(local*LOG_PERIOD/4,false,smooth(.97,.46,edge))
  if(edge<.46){
    // The ledger is already below the counter. Bring the free fingers
    // up over its back edge before reaching either side of the crate.
    const reach=smooth(.46,0,edge)
    const g=cue.gait
    g.work=dutyAt(0,true).gait.work
    g.work.empty=true
    g.work.clear=116*(1-reach)-192*sin(PI*reach)
    g.work.over=reach>.47
  }
  return cue
}
// Rigid load and hands. Blend the elbow only in cloth. The two mounts
// remain fixed on the bodice through a knee bend or an extended reach.
function workPose(g,trunk,pen=false,hand=0){
  const {handling,lift,brace,breath,up,angle,nibX,nibY,wrist,stow}=g.work
  const k=handling?.47+.025*lift:.443
  const cy=handling?717:643
  const center=handling?772-133*lift-21*brace+(g.work.clear||0):669+22*up-5*breath+196*stow
  const shift=handling?9*up:-2+4*breath+17*stow
  return (x,y)=>{
    const [a,b]=pen?rot(x-602,y-643,wrist):[0,0]
    if(hand){
      const release=g.work.release
      const [u,v]=rot(x-627-hand*306,y-778,hand*rad*release*15)
      x=627+hand*(306+143*release)+u
      y=778+release*14+v
    }
    const [dx,dy]=rot(((pen?nibX+a:x)-627)*k,((pen?nibY+b:y)-cy)*k,angle)
    return trunk(514+shift+dx,center+dy)
  }
}
function paintWork(r,g,trunk){
  const handling=g.work.handling
  const local=(x,y)=>[x,y]
  for(const side of [-1,1]){
    const pen=!handling&&side<0
    const end=workPose(g,local,pen,handling?side:0)
    const sx=514+side*119,sy=557
    const [ex,ey]=handling?end(627+side*404,645):pen?end(211,611):end(1017,641)
    const alpha=atan2(sx-ex,ey-sy)
    r.grid('upperWork',[120,380,360,676],21,30,(x,y)=>{
      const f=(y-427)/176
      const across=-side*(x-267+29*f)*.48
      const [a,b]=rot(across,0,alpha)
      return trunk(mix(sx,ex,f)+a,mix(sy,ey,f)+b)
    })
  }
  const pose=workPose(g,trunk)
  if(handling){
    if(!g.work.empty)r.quad('load',[310,512,948,869],pose)
    for(const side of [-1,1])r.quad('grips',side<0?[100,501,490,914]:[760,501,1150,914],
      workPose(g,trunk,false,side))
  }
  else{
    r.grid('book',[406,506,1140,835],18,12,pose)
    r.grid('pen',[75,420,612,738],16,12,workPose(g,trunk,true))
  }
}
