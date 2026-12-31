// 玩家与街坊的服装原画。工作服和日常装同用一套衣领、肩肘、腰头和膝盖坐标。
// 每个裁片保留原图比例及左右手的不同轮廓，坐标均为原始 PNG 像素。
(function(root){
  'use strict'
  const P=typeof module==='object'?require('./puppet.js'):root.BayPuppet
  const {clip,move,omit,image,windowAt,group}=P
  const blueprints={
    // 图集、颈中心、腰高、肩、肘、手腕、袖子内侧、衣摆结束、原色
    flyer:['harbor',324,8,213,246,64,225,148,202,223,'M231 52L250 57L257 122L250 182L235 235L221 301H139V15H215Z',230,12],
    ranger:['harbor',903,7,221,825,68,806,142,785,227,'M799 101L835 104L837 153L827 187L818 235L807 301H703V80Z',260,119],
    captain:['harbor',327,634,837,250,689,228,769,206,851,'M233 683L251 676L267 726L271 752L259 786L253 806L233 858L219 931H154V649H221Z',865,223],
    formal:['harbor',902,631,829,828,685,808,775,785,856,'M813 673L836 668L852 739L842 782L816 841L807 928H709V667Z',864,328],
    tea:['promenade',345,8,157,292,50,270,114,214,203,'M296 29L301 97L302 113L278 173L257 202L235 216L218 219L191 262L142 262V0H286Z',187,346],
    college:['promenade',908,7,165,846,55,833,124,793,204,'M848 32L872 119L857 147L830 173L806 201L791 222L757 263L709 265V1H846Z',197,226],
    stars:['promenade',345,628,783,282,681,263,768,208,839,'M254 731L292 758L281 799L263 835L230 846L212 852L179 903L121 901V722Z',793,253],
    wool:['promenade',909,628,788,846,677,821,757,768,843,'M844 673L847 742L815 815L806 847L773 868L746 904L665 904V637H820Z',820,5],
    chef:['quay',345,10,191,255,65,242,152,214,220,'M251 45L271 60L275 153L239 226L230 300H135V12H237Z',202,145],
    cargo:['quay',902,10,180,828,65,809,150,791,225,'M824 48L846 89L844 141L824 210L800 273L781 310H670V2H826Z',192,99],
    cafe:['quay',346,633,788,290,683,273,759,224,833,'M290 656L297 683L301 740L285 779L274 808L260 827L242 840L224 850L198 900H135V642H284Z',794,21],
    marina:['quay',903,633,778,845,674,827,759,777,839,'M846 653L859 728L839 790L814 833L781 897L681 911V638H845Z',845,170],
    rain:['boutique',324,8,145,262,66,235,152,189,219,'M241 89L282 111L258 160L221 217L204 235L172 273H102V72Z',231,41],
    blazer:['boutique',936,7,150,873,64,855,135,810,219,'M872 30L893 96L886 135L858 201L821 235L777 293H689V2H868Z',212,231],
    sport:['boutique',326,632,786,263,683,239,759,207,842,'M266 664L278 740L266 782L254 822L230 847L200 868L184 903H113V639H262Z',792,159],
    cape:['boutique',933,629,782,860,695,852,778,832,845,'M801 791L878 727L897 731L875 808L848 862L796 903L753 882Z',789,172]
  }
  const tailored=['flyer','ranger','captain','formal']
  const counter=['wool','cape','marina','tea','rain','blazer','chef','cargo','cafe']
  const skirts={
    1:['cape',783,1086,52,38,'M883 1018L907 1006L911 990L930 1000L938 1016L963 1025L986 1023L989 1110H879Z',220],
    3:['college',178,361,45,26,'M853 320L867 325L874 318L889 323L900 334L915 336L939 334L954 335L951 386H852Z',228],
    4:['sport',787,900,31,20,'M251 885L278 893L301 896L325 893L334 896L373 895L400 886L397 929H250Z',229],
    5:['stars',779,1195,54,56,'M291 952L310 947L329 933L347 946L367 958L395 959L402 1058L381 1139L379 1202H296L298 1108L287 1042Z',255],
    7:['blazer',154,431,53,38,'M892 356L916 355L928 344L931 324L951 324L967 319L974 317L973 351L982 396L981 444H883Z',342],
    cafe:['cafe',785,1046,43,36,'M286 1035L400 1034V1062H286Z',171]
  }
  function panel(key){
    const [file,x,y,waist,sx,sy,ex,ey,wx,wy,left,hem,hue]=blueprints[key]
    const src=image('wear-'+file,1254)
    const col=x<620?0:627,row=y<620?0:620
    const cell=()=>clip('M'+col+' '+row+'h626v632h-626Z',src)
    const right=left.replace(/(M|L|H)(\d+)/g,(_,c,n)=>c+(2*x-n))
    const without=()=>omit(cell(),[left,right])
    return {x,y,waist,sx,sy,ex,ey,wx,wy,left,right,cell,without,hem,hue}
  }
  const dyed=(style,part)=>typeof style==='function'?style(part):style?group('style="filter:'+style+'"',part):part
  // Each neckline follows the edge of the shirt in atlas pixels. Leave
  // the ruffle, buckle or hood with the fabric when dyeing darker skin.
  const collars={
    flyer:[305,29.8,'Q324 42.2 343 29.8',343,29.8],
    ranger:[886,14,'Q886 19 894 23L903 46L911 24Q920 18 920 14',920,14],
    captain:[310,638,'Q311 645 319 649Q326 652 327 658Q329 650 337 649L344 643',344,637],
    formal:[883,634,'Q883 639 892 642L902 656L912 643Q921 638 921 634',921,634],
    tea:[331,15,'L331 23L341 27L345 34L350 27L359 23',359,14],
    wool:[894,646.2,'Q909 655.1 924 646.2',924,646.2],
    chef:[325,16,'L326 21Q339 24 343 40L345 40Q348 23 361 20',361,16],
    cargo:[886,14,'L886 22L902 48L917 21',917,14],
    cafe:[331,638,'L331 646Q336 649 342 650L347 658L351 651L362 646',362,638],
    marina:[889,639,'Q889 645 898 648L903 655Q910 648 917 645',917,639],
    rain:[305,34,'Q308 41 313 43Q325 40 336 43Q340 40 343 34',343,34],
    blazer:[920,14,'Q921 20 925 21Q929 21 931 24Q935 22 939 24Q942 21 945 21Q948 19 948 14',948,14],
    cape:[913,658,'L920 667Q933 663 947 668L953 658',953,658]
  }
  // Deepest part of the visible neckline (atlas y) and its intended
  // clearance below the chin in figure units. For a V this is where it
  // opens up, not the narrow tip behind the tie or the very top of a lapel.
  const opening={
    flyer:[36,2.33],wool:[650.65,2.33],
    captain:[652,2.02],formal:[651,2.02],chef:[32,2.06],cafe:[655,2.31],
    tea:[31,2.24],marina:[653,2.23],blazer:[23,1.99],
    rain:[42,2.73],cape:[665,2.81],ranger:[40,2.71]
  }
  function fitCollar(key,top,anchor,factor,chin){
    if(!opening[key])return 0
    const [rim,clearance]=opening[key]
    // Scale about the anchor. A point on the rim moves only part of the
    // amount the top edge moves. Keep the sleeve caps inside their seams.
    const drop=rim-top
    const lift=(34.3+drop*factor-chin-clearance)/(1-drop/(anchor-top))
    const limit={rain:3.92,cape:3.23,flyer:1.6,wool:1.4,ranger:1.42}[key]??.68
    return Math.max(key==='formal'?-2.35:-2.08,Math.min(limit,lift))
  }
  // The two sweaters include the mannequin's neck in the source image.
  // Reuse a strip of their own knit under the new throat. This backing
  // stays with the dyed garment even when the head moves sideways.
  function backKnit(key,cloth,cell){
    if(key!=='wool'&&key!=='flyer')return cloth
    const wool=key==='wool'
    const hole=wool?'M891 625H927V639L924 646.2Q909 655.1 894 646.2L891 639Z':
      'M301 4H347L343 30Q324 42.2 305 30Z'
    const band=wool?'M891 637Q891 630 903 630H915Q927 630 927 637V646Q909 657 891 646Z':
      'M302 17Q305 11 324 11Q342 11 346 17V29Q324 46 302 29Z'
    const sample=wool?'translate(0 -22)':'translate(-64.8 -31) scale(1.2 1)'
    return clip(hole,cloth,true)+
      '<g data-knit-back="'+key+'">'+clip(band,move(sample,cell()))+
      '<path d="'+band+'" fill="#442032" fill-opacity=".45" stroke="#4e2936" stroke-width=".7"/></g>'
  }
  let collarSerial=0
  function neckline(key,x,y,scale,factor,frame,skin,cloth,jaw,lift){
    // Preserve the back rim of open coats. Cutting a rectangle out of
    // the fabric here exposes the scene between the nape and the lapel.
    const {glow,fill}=P.throat(collars[key],x,y,scale,factor,34.3-lift,frame,jaw)
    return group('data-neckline="'+key+'"',glow+cloth+dyed(skin,fill))
  }
  // Cut along the actual cuff, including the lace on the white sleeve.
  // The cape front and its lining stay on the shoulders while hands move.
  // Follow the painted border of the undershirt at the wrist. Keep
  // the white frills, lace and knitted cuff out of the skin filter.
  const cuffs={
    ranger:'M773 228L779 227L784 227L788 228L792 231L793 236L805 286V319H709V257Z',
    flyer:'M192 228L194 225L197 224L202 224L206 226L210 230L213 243V318H130V252Z',
    captain:'M195 852L199 850L204 850L208 851L213 854L214 858L216 877V928H155V876Z',
    formal:'M772 853L776 852L781 852L787 853L791 856L793 865L796 927H724V880Z',
    tea:'M194 211L201 208L206 209L212 215L213 219L201 255H140V236Z',
    wool:'M748 850L754 847L757 846L762 848L767 854L768 858L761 891L746 904H674V870Z',
    chef:'M202 221L206 218L210 217L216 218L221 221L224 225L226 249V299H164V248Z',
    cargo:'M782 227L786 225L791 225L796 226L800 230L800 242L809 301H740V253Z',
    cafe:'M209 840L216 835L221 835L225 838L229 843L218 864L199 895H153V864Z',
    marina:'M767 843L775 835L780 836L787 839L792 844L787 855L786 895H726V868Z',
    rain:'M180 224L189 218L193 214L198 216L203 220L204 227L192 246L184 273H138V242Z',
    blazer:'M798 223L809 214L811 218L815 220L818 223L813 235L803 277H742V250Z',
    cape:'M788 863L815 851L824 845L828 843L829 849L834 850L837 852L830 864L820 911H754V884Z'
  }
  const movingSleeve={
    wool:'M844 673L847 742L815 815L811 828L809 841L804 853L799 861L795 862L777 860L769 866L761 883L745 900H665V637H820Z',
    blazer:'M871 35L885 78L890 103L875 144L850 193L820 229L796 281H741V15Z',
    formal:'M819 673L834 670L844 711L843 758L827 802L813 841L800 926H716V651Z',
    // Trace the white blouse independently from the gold cape edging.
    cape:'M844 785Q854 760 863 753Q881 738 889 733Q896 749 891 773Q888 797 879 818L872 824L865 828L857 831L849 845L849 862L837 864L832 862Q830 858 827 865Q825 869 817 873L804 884Q800 887 800 882L810 867Q805 868 800 871L794 888Q792 893 790 889L792 878L789 890Q784 894 786 888L790 872L780 883Q775 886 778 880L788 867L799 859L813 851L811 838L827 831L834 818Q820 803 844 785Z',
    ranger:'M806 102L821 102L836 108L841 113L839 140L829 168L817 198L798 243L793 292H744V170Z',
    rain:'M250 103L267 109L279 111L273 127L262 150L241 184L221 219L209 230L204 232L196 239L185 254L183 264L178 274H140V141H228Z'
  }
  // The original hands have different fingertips. Only the cut at the
  // upper sleeve is symmetric. A mirrored mask used to clip the pinky.
  const rightSleeve={
    marina:'M957 658L949 671L957 706L957 738L971 776L990 817L1019 857L1039 903H1118V637H968Z',
    cape:'M1017 785Q1001 768 993 754Q982 741 976 734Q970 750 976 777Q980 804 987 818L995 826L1009 831L1017 845L1018 864Q1032 853 1040 868L1058 877L1067 883Q1071 886 1070 881L1058 867Q1064 867 1069 870L1073 885Q1076 890 1077 884L1076 877Q1078 887 1082 890Q1086 892 1083 887L1081 877L1089 883Q1095 885 1090 879L1080 867L1072 860L1054 852L1058 837L1043 832L1032 819Q1047 803 1017 785Z',
    rain:'M398 103L378 110L369 112L375 127L386 150L407 184L427 219L439 230L444 232L452 239L463 254L465 264L470 274H508V146H421Z'
  }
  const mirrorShape=(path,x)=>path.replace(/(M|L|H)(\d+)/g,(_,c,n)=>c+(2*x-n))
  function capeLining(){
    const id='bay-drape-'+(++collarSerial)
    const cloth='<defs><linearGradient id="'+id+'" x1="0" x2=".93" y2=".26">'+
      '<stop stop-color="#8c8478"/><stop offset=".22" stop-color="#626f67"/>'+
      '<stop offset=".55" stop-color="#3e4d4e"/><stop offset="1" stop-color="#242b3c"/></linearGradient></defs>'
    // Use the fold from behind the cuff for the inner fabric. The mirrored
    // panels have continuous piping right up to the edge of the shoulders.
    const edge='M887 691Q835 728 761 824C748 844 753 860 769 875Q789 894 808 902Q859 888 918 806Z'
    const folds=move('translate(823 827) rotate(14) scale(4.9 5.6) translate(-801 -836)',
      image('wear-boutique',1254))
    const side=()=>'<path d="'+edge+'" fill="url(#'+id+')" stroke="#bc986a" stroke-width="3.6"/>'+
      clip(edge,group('opacity=".67"',folds)+
        '<path d="M882 716Q818 785 793 880Q807 827 869 786Q834 841 830 894L918 867L926 733Z" fill="#1c233a63"/>'+
        '<path d="M853 748Q807 800 780 871Q804 828 846 781L825 789Z" fill="#f2e2cf26"/>')+
      '<path d="M776 816C724 865 803 887 811 898Q855 883 878 859" fill="none" stroke="#ffe9af" stroke-width="1.65" opacity=".78"/>'
    return group('data-lining="cape"',cloth+side()+move('translate(1866 0) scale(-1 1)',side()))
  }
  // These edges sit under the moving sleeves. In a raised pose a strip
  // of the original sleeve or skirt here would stay behind on the body.
  const bodices={
    ranger:'M788 1H1019V97L1006 109L994 117L971 122L961 144L980 253L929 260L922 220H883L876 260L827 254L846 144L837 120L808 115L798 109L789 98Z',
    rain:'M223 4H426V96L419 112L397 119L381 126L362 134L360 146Q413 205 465 315L401 307L376 236L353 238L351 227Q324 224 292 232L290 238L272 237L256 307L185 314Q227 206 289 146L285 132L272 124L257 115L236 107L222 94Z',
    blazer:'M855 4H1014V57L991 78L978 100L969 131L974 152L1014 199Q992 210 976 210L960 185L954 160L945 165L936 161L926 166L917 161Q905 201 893 211Q885 213 855 201L893 150L901 135L890 106L882 80L858 62Z',
    tea:'M268 5H426V68L394 91L382 111Q373 132 378 143L398 163L382 169L365 187L354 168Q345 172 336 168L328 187L307 170L291 162L312 141Q314 131 302 108L293 87L272 61Z',
    wool:'M803 623H1012V685L982 703L965 707L966 762L998 816L976 825L949 827L940 799L931 770Q909 771 887 770L879 799L871 827L839 823L820 818L850 766L852 708L831 706L809 689Z',
    marina:'M821 628H983V666L964 689L952 717L935 761L942 779Q970 810 981 833Q930 855 910 839Q876 854 822 834L863 779L868 762L852 716L838 691L824 672Z',
    formal:'M807 626H998V679L975 695L963 724L950 782L966 837L928 861L901 837L877 862L838 838L854 782L843 723L832 694L810 684Z',
    flyer:'M221 2H428V55L408 67L388 124L395 223L356 229L347 218H302L294 230L250 225L260 125L241 67L219 56Z',
    captain:'M221 628H434V671L410 683L389 725L380 778L400 856Q355 867 303 864L297 827L293 863L256 857L272 781L264 725L245 686L224 674Z',
    cape:'M751 628H1115V839Q1081 815 1045 799Q1017 788 1010 769L995 757Q978 749 976 772L978 786H889L891 772Q892 747 865 753Q854 756 839 765Q827 771 834 792Q792 809 757 837H751Z'
  }
  function jacket(number,color,tint,skin,frame,jaw=[0,36]){
    const key=frame&&tailored[number]||counter[number]
    if(!key)return null
    const q=panel(key),{x,y,waist,ex,ey,wy,hem,left,right,cell}=q
    // The rain cape and the field jacket are fixed above the armpit.
    // Hinge the arm under their edging, not at the top of the hood.
    const [sx,sy]=key==='ranger'?[821,108]:key==='rain'?[259,110]:[q.sx,q.sy]
    const straight=key===tailored[number]
    const factor=(straight?25.5:24)/(waist-y)
    const scale=straight?(frame===1?.191:.165):Math.min(.165,Math.max(.131,factor))
    const dye=tint(color,q.hue,key)
    const place=part=>move('translate(50 34.3) scale('+scale+' '+factor+') translate(-'+x+' -'+y+')',part)
    // Upper coat and table reach share the same coordinates as the
    // accessories, palms and changing tools, including in the fitting room.
    const chestSpace=part=>move('translate(50 '+(64+(34.3-39)/.82)+') scale('+
      (scale/.64)+' '+(factor/.82)+') translate(-'+x+' -'+y+')',part)
    const sleevePath=i=>i&&rightSleeve[key]?rightSleeve[key]:movingSleeve[key]?
      i?mirrorShape(movingSleeve[key],x):movingSleeve[key]:i?right:left
    // Offsets from the original seam to elbow and wrist, and the
    // half-width of the sleeve where the painted forearm folds.
    const [elbowOffset,cuffOffset,radius]=({flyer:[6,5,23],ranger:[13,6,19],captain:[14,6,21],formal:[9,0,23],
      tea:[7,9,18],wool:[10,7,17],chef:[-4,6,30],cargo:[5,2,22],cafe:[0,8,16],marina:[4,14,17],
      rain:[9,13,18],blazer:[14,8,15],cape:[13,4,20]})[key]||[0,0,0]
    function sleeve(i,bend){
      const mirror=a=>i?2*x-a:a
      const shape=path=>i?mirrorShape(path,x):path
      const path=sleevePath(i)
      const edge=cuffs[key]
      // Match the slant of the cuff on both sides, below the frills.
      const painted=()=>{
        if(!edge)return dyed(dye,clip(windowAt(y,wy+1),cell()))+
          dyed(skin,clip(windowAt(wy-1,wy+80),cell()))
        const rim=shape(edge)
        return dyed(dye,clip(rim,cell(),true))+dyed(skin,clip(rim,cell()))
      }
      // Keep the short blouse under the cape attached to the actual
      // armhole instead of swinging it from the tip of the mantle.
      const pivot=key==='cape'?[mirror(888),730]:[mirror(sx),sy]
      return place(P.arm(painted,[...pivot,mirror(ex+elbowOffset),ey,path],2,bend,radius))
    }
    // 握餐具时不再借另一件外套的袖子。用原稿的肘与袖口确定前臂方向，
    // 在袖子局部纵轴上缩短透视长度，掌心与勺柄仍由道具层控制。
    function reach(px,py,wrist,animate,mobile=false,between=''){
      const rightSide=px>50,mirror=a=>rightSide?2*x-a:a
      const tx=x+(px-50)*.64/scale,ty=y+(39+(py-64)*.82-34.3)/factor
      // Reach and relaxed arms rotate about the same sleeve centre.
      const u=mirror(ex+elbowOffset),ax=mirror(q.wx+cuffOffset)-u,ay=wy-ey
      // 抬勺的一侧向外展肘，前臂仍朝向手心，袖子不会在肘点折成薄片。
      const lift=key==='rain'||key==='cape'?0:rightSide?-12:6,r=lift*Math.PI/180
      const ax0=u-mirror(sx),ay0=ey-sy
      const a=mirror(sx)+ax0*Math.cos(r)-ay0*Math.sin(r),b=sy+ax0*Math.sin(r)+ay0*Math.cos(r)
      const dx=tx-a,dy=ty-b
      const angle=(a,b)=>Math.atan2(b,a)*180/Math.PI
      const length=Math.max(.43,(Math.hypot(dx,dy)+.8)/Math.hypot(ax,ay))
      // The cape hangs behind the arm. Only the white sleeve bends.
      const pattern=shape=>rightSide?mirrorShape(shape,x):shape
      const seam=key==='cape'?pattern('M887 729L891 724L897 751L885 802L878 820L872 825L858 830L849 854L814 840L830 829L835 819L831 814L830 799L844 785L859 755L873 747Z'):sleevePath(rightSide)
      const upperSeam=key==='cape'?pattern('M854 698L894 698L896 751L885 802L835 805L830 799L840 773L840 750L846 726Z'):seam
      const part=(a,b)=>clip(a===y?upperSeam:seam,clip(windowAt(a,b),cell()))
      // Cut across the painted forearm, perpendicular to its own grain.
      // A horizontal cut stretches into a spike behind a folded elbow.
      // Leave only a short, rounded overlap on the shoulder piece.
      const along=angle(ax,ay)
      const elbowCap='M35 -38C12 -29 -12 -20 -12 0S10 29 35 38H183V-38Z'
      const cuff=move('translate('+u+' '+ey+') rotate('+along+')',
        clip(elbowCap,move('rotate('+-along+') translate('+-u+' '+-ey+')',part(ey-20,wy))))
      const plain='translate('+a+' '+b+') rotate('+angle(dx,dy)+') scale('+length+' '+(rightSide?.8:1)+') rotate('+
        -angle(ax,ay)+') translate('+-u+' '+-ey+')'
      const upperAxis=angle(ax0,ay0)
      // A short sleeve under a mantle needs less overlap along the
      // upper arm, otherwise its stretched cap sticks out past the elbow.
      const cap=key==='ranger'||key==='rain'?
        'M-45 -39C-20 -34 -8 -23 0 -21C10 -19 11 18 2 21C-11 24 -26 32 -45 39H-180V-39Z':
        'M-45 -39C-20 -32 -10 -22 0 -20C20 -16 20 17 4 21C-10 24 -26 32 -45 39H-180V-39Z'
      const shoulder=move('translate('+u+' '+ey+') rotate('+upperAxis+')',
        clip(cap,move('rotate('+-upperAxis+') translate('+-u+' '+-ey+')',part(y,ey+20))))
      let upper=move('rotate('+lift+' '+mirror(sx)+' '+sy+')',shoulder)
      if(!wrist)return chestSpace(dyed(dye,upper+move(plain,cuff)))
      // In the kitchen the reach is much wider than a bite. Let the elbow
      // follow part of the reach, keeping the shoulder seam on the jacket.
      let prior
      const shoulderTrack=[],cuffTrack=[]
      const anchor=mirror(sx),radius=Math.hypot(ax0,ay0)
      for(const [t,X,Y,bendX,bendY,pivot] of wrist){
        const wx=x+(X-50)*.64/scale,wy=y+(39+(Y-64)*.82-34.3)/factor
        let ex=a,ey2=b
        if(mobile){
          if(bendX!=null){
            // Below the rain cape the exposed elbow is already near
            // waist height. It settles closer in on a relaxed arm.
            const ease=key==='rain'?Math.max(0,Math.min(1,(bendY-50)/6)):0
            ex=mirror(x+(bendX+2.35*ease-50)/scale)
            ey2=y+(bendY+1.9*ease-34.3)/factor
          }else{
            ex+=.32*(wx-a)+(rightSide?1:-1)*radius*.1
            ey2+=Math.max(-.2*radius,Math.min(.38*radius,(wy-b)*.34))
          }
          let tx=anchor,ty=sy
          if(pivot){
            const [at,down]=pivot(50+(anchor-x)*scale,34.3+(sy-y)*factor)
            tx=x+(at-50)/scale
            ty=y+(down-34.3)/factor
          }
          const dx=ex-tx,dy=ey2-ty,stretch=Math.hypot(dx,dy)/radius
          shoulderTrack.push([t,'translate('+tx+'px,'+ty+'px) rotate('+angle(dx,dy)+'deg) scale('+
            stretch+',1) rotate('+-upperAxis+'deg) translate('+-anchor+'px,'+-sy+'px)'])
        }
        const dx=wx-ex,dy=wy-ey2
        const k=Math.max(mobile?.04:.25,(Math.hypot(dx,dy)-(mobile?0:2))/Math.hypot(ax,ay))
        const raw=angle(dx,dy)
        prior=prior==null?raw:raw+360*Math.round((prior-raw)/360)
        cuffTrack.push([t,'translate('+ex+'px,'+ey2+'px) rotate('+prior+'deg) scale('+k+',.8) rotate('+
          -angle(ax,ay)+'deg) translate('+-u+'px,'+-ey+'px)'])
      }
      if(mobile)upper=animate('shoulder',shoulder,shoulderTrack)
      const lower=animate('cuff',cuff,cuffTrack,[u+ax,ey+ay])
      if(between)return chestSpace(dyed(dye,upper))+between+chestSpace(dyed(dye,lower))
      return chestSpace(dyed(dye,upper+lower))
    }
    return {
      get lining(){
        return key==='cape'?place(dyed(dye,capeLining())):''
      },
      get apron(){
        if(key!=='chef')return ''
        return place(clip('M272 181L414 181L456 426L411 442L382 449L346 433L316 446L226 422Z',cell()))
      },
      get chest(){
        const cut=bodices[key]
        // The cafe apron bows belong to the skirt. Their tips should
        // never float behind a lifted sleeve when wearing trousers.
        const torso=key==='cafe'?'M239 624H462V757H382L389 781L366 793L350 782L329 793L306 781L312 757H239Z':windowAt(y-3,hem)
        const paint=cut?clip(cut,cell()):clip(torso,q.without())
        // Compress the flare below the belt, keeping the painted
        // reflective band visible along the bottom of both tails.
        const body=key==='rain'?clip(windowAt(y-3,150),paint)+
          move('translate(324 148) scale(1.08 .72) translate(-324 -148)',clip(windowAt(148,321),clip(cut,cell()))):paint
        // Staff uniforms still use the original sleeve exclusion.
        const seam=cut?'':clip('M'+(sx-15)+' '+(y+20)+'H'+(2*x-sx+15)+'V'+sy+
          'L'+(2*x-sx-14)+' '+(sy+37)+'H'+(sx+14)+'L'+(sx-15)+' '+sy+'Z',cell())
        // A coat or cape covers its sleeve caps. For a tailored shirt
        // only reshape the fabric above the armholes so a change of
        // neck clearance cannot open a gap above the shoulder seam.
        const anchor=key==='rain'||key==='cape'?waist:sy+7
        const lift=fitCollar(key,y,anchor,factor,jaw[1])
        const fit=factor+lift/(anchor-y)
        const joined=lift&&anchor!==waist
        const id=joined?'bay-panel-'+(++collarSerial):''
        // Continue the cream pullover into the waistband. The buckle on
        // the painter's original shorts belongs to the old lower layer.
        const shirt=key==='wool'?clip('M884 769H935L941 791Q910 796 878 791Z',
          move('translate(910 770) scale(1.32 1.6) translate(-910 -756)',cell())):''
        const panel=dyed(dye,shirt+seam+backKnit(key,body,cell))
        const cloth=joined?group('id="'+id+'"',panel):panel
        const coat=neckline(key,x,y,scale,fit,frame,skin,cloth,jaw,lift)
        if(!lift)return chestSpace(coat)
        const upper=joined?clip(windowAt(0,anchor),coat):coat
        const lower=joined?clip(windowAt(anchor-1.5,1255),'<use href="#'+id+'"/>'):''
        return chestSpace(lower+move('translate(0 '+anchor+') scale(1 '+fit/factor+') translate(0 -'+anchor+')',upper))
      },
      arm:sleeve,reach
    }
  }
  // 星河长裙的拖尾在双腿后面。以原稿暗褶补齐被原腿挡住的窄条。
  function train(q,base){
    const edge='M256 932H435V1053L400 1101Q392 1116 375 1115Q354 1117 348 1112Q332 1104 323 1106L295 1119L256 1095Z'
    const fold=move('translate(342 1040) scale(4.3 1.39) translate(-273 -1039)',image('wear-promenade',1254))
    const lining=clip(edge,fold+
      '<path d="M259 937L274 1107L303 1124L294 994L334 1118L319 935M327 925L349 1120L366 1115L351 941M361 931L403 1110L416 1093L390 932" fill="#26194555"/>')
    const border='M282 908H410L399 991L397 1050L389 1103L383 1116L390 1117L390 1195H290V1131L299 1127L295 1104L286 1048Z'
    return group('data-train="stars"',lining+clip(border,base,true))
  }
  // Keep the waistband and skirt. The hands, coat tails and cape on
  // the same sheet belong to the original top. They cannot travel with
  // the hips when the player wears this skirt with a different jacket.
  const waistlines={
    cape:'M890 782H975Q990 811 1013 860L1020 866L1044 909Q1050 916 1062 931L1082 958Q1086 965 1077 973Q1097 993 1113 1013Q1117 1026 1105 1032L1109 1070L1046 1086H809L753 1066L755 1034Q742 1024 754 1009L787 972Q773 964 789 946L818 910L846 864Q872 827 890 782Z',
    college:'M850 177H965L996 220L1025 252L1082 288V370H731V286L787 249L820 219Z',
    sport:'M272 786H380L408 867L421 893V910H227V895L244 869Z',
    stars:'M307 779H382L403 809L444 877L474 893L523 963L554 1137L505 1195H162L140 946L220 893L246 874L288 807Z',
    blazer:'M917 153H953Q969 213 985 213L1019 205L1052 253L1106 308V439H760V308L817 253L854 205L889 213Q902 213 917 153Z',
    cafe:'M276 783H410L448 883L513 1010V1063H181V1008L239 883Z'
  }
  function lower(bottom,color,tint,staff,rear=false){
    const spec=skirts[staff===8&&bottom%2===1&&bottom<6?'cafe':bottom]
    if(!spec)return ''
    const [key,y,end,w,h,legs,hue]=spec
    const q=panel(key)
    const dx=w/({stars:365,blazer:322,sport:174,cafe:306,cape:430,college:312}[key])
    const side=259
    const area='M'+(q.x-side)+' '+y+'h'+(2*side)+'v'+(end-y)+'h-'+(2*side)+'Z'
    if(rear&&key!=='stars')return ''
    const outer=clip(waistlines[key],clip(area,q.cell()))
    // The blue lapels cover the top of the embroidered skirt on the
    // atlas. Continue the folds from the centre panel under the lapels
    // before joining another jacket at the waistband.
    const base=key==='blazer'?clip('M887 154H983Q1004 187 1024 216L987 226H884L850 216Q872 179 887 154Z',
      move('translate(936 215) scale(2.08 1.34) translate(-936 -224)',q.cell()))+outer:outer
    const flounce='M162 765H529V904L489 954L512 978L492 1000L505 1040Q461 1034 416 1028Q410 1010 430 1006Q466 988 419 983Q393 982 404 968Q400 951 385 960Q354 962 329 937Q330 951 321 951L298 953L295 976Q279 993 250 980L218 1018L170 993Z'
    const cloth=key==='stars'?(rear?train(q,base):clip(flounce,base)):clip(legs,base,true)
    return move('translate(50 57) scale('+dx+' '+h/(end-y)+') translate(-'+q.x+' -'+y+')',dyed(tint(color,hue,key==='cafe'?'skirtCafe':'skirt'+bottom),cloth))
  }
  // 每行五双独立鞋袜。分界线顺着两腿之间的透明区域，保留前脚的鞋尖和后脚的鞋跟。
  const footwear=[
    [65,166,174,189,392,380,120,120,129,154,154],
    [303,407,177,181,407,365,355,351,371,380,397],
    [547,648,178,183,388,368,595,589,611,632,632],
    [797,906,183,187,369,350,851,840,861,883,890],
    [1046,1149,181,189,455,433,1099,1090,1116,1145,1135],
    [64,172,815,819,1053,1007,120,115,145,149,158],
    [307,410,811,816,1034,1003,362,356,385,389,404],
    [550,654,812,819,1050,1004,603,600,626,636,639],
    [797,906,812,819,1060,1007,850,844,858,885,893],
    [1045,1151,810,812,974,953,1101,1098,1118,1135,1141]
  ]
  const border=[1,255,497,744,995,1253]
  // 原图是前后脚的站姿。用鞋底和靴口的实测落点校正到同一地面。
  // 裤腿已经画到脚踝，靴筒应塞在裤脚后，不要把袜子覆在裤子上。
  const soles=[
    [589,563,84,213],[589,552,315,448],[588,563,565,693],[590,561,816,951],[588,550,1061,1194],
    [602,559,78,211],[601,569,333,455],[600,559,572,702],[602,566,815,948],[601,564,1066,1202]
  ]
  // 裸露的腿和鞋子分开染色。袜边、绑带和蝴蝶结仍使用鞋色。
  const ankleCuts={
    1:[
      'M250 2H366V365H337L339 407Q320 412 303 406L297 380H250Z M320 454L329 455L348 452L368 502Q345 490 320 507L313 496L323 483L318 476Z M323 522Q342 504 364 511L375 531Q367 540 347 540Q329 539 323 522Z',
      'M377 2H496V338H449L448 364Q433 384 413 380L410 344H377Z M412 425L438 419L449 444L459 450L454 474Q433 465 411 472Z M414 486Q429 477 454 488Q450 504 436 511Q417 515 410 507Z'
    ],
    2:[
      'M497 2H590V354H575V384Q558 391 535 385L530 356H497Z',
      'M600 2H736V330H696L696 355Q681 374 658 370L655 343H600Z'
    ],
    4:[
      'M993 2H1133V452L1091 458L1090 468L1083 479L1059 468L1056 462L1042 461H993Z M1052 479L1073 487L1054 508Q1047 490 1052 479Z M1083 495Q1102 509 1109 530Q1096 544 1068 533L1060 524Z M1089 487L1095 479L1098 494Z',
      'M1141 2H1253V375L1203 379L1206 400L1191 402Q1187 406 1197 419L1176 440L1160 420L1156 386H1141Z M1183 447L1209 423Q1211 445 1204 467Z M1160 436L1171 448L1160 459Z M1175 455L1200 480Q1195 508 1169 505Q1158 505 1155 496L1161 471Z'
    ]
  }
  function stride(foot,side,leather,pants,skin){
    const [lx,rx,ly,ry,la,ra,...gap]=footwear[foot]
    const col=foot%5,y=foot>4?629:3
    const edge=border[col+side],x=side?rx:lx,knee=side?ry:ly,ankle=side?ra:la
    const path='M'+edge+' '+y+'H'+gap[0]+'L'+gap[1]+' '+knee+'L'+gap[2]+' '+(knee+130)+
      'L'+gap[3]+' '+(knee+269)+'L'+gap[4]+' '+(y+604)+'H'+edge+'Z'
    const src=image('wear-stride',1254)
    const sole=soles[foot],sx=.09,sy=51.5/sole[side]
    const heel=sole[side+2],mid=side?56:44
    const dy=67
    const joint=dy+(knee-y)*sy
    const borderTop=foot===4?(side?385:444):ankle-8
    const bend=dy+(ankle-y)*sy
    const shift=(x-heel)*sx
    // The stocking, boot and knee remain a single continuous contour.
    // A common origin avoids a lateral jump between the upper/lower cuts.
    const base=mid+shift*.7
    const mask=ankleCuts[foot]?.[side]
    const tone=part=>skin&&mask?skin(part,foot===2?'#d8baa7':'#f6e5dc'):part
    function section(a,b,centre=base,boot=false){
      const piece=()=>clip(path,clip(windowAt(a,Math.min(b,y+sole[side]+2)),src))
      const fabric=boot&&mask?
        group('data-ankle="skin"',tone(clip(mask,piece())))+dyed(leather,clip(mask,piece(),true)):
        boot?dyed(leather,piece()):tone(piece())
      return move('translate('+centre+' '+dy+') scale('+sx+' '+sy+') translate(-'+x+' -'+y+')',fabric)
    }
    return {
      joint,bend,origin:base,
      get thigh(){return section(y,knee+28)},
      get calf(){return section(knee-26,borderTop+9)},
      get foot(){
        const top=pants?Math.max(borderTop,y+409):borderTop
        return section(top,y+606,pants?mid+shift+(side?1.1:-1.1):base,true)
      },
      get sample(){return section(borderTop,y+606,base,true)}
    }
  }
  const api={jacket,lower,stride}
  if(typeof module==='object')module.exports=api
  else root.BayCouture=api
})(globalThis)
