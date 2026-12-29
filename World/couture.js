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
    rain:['boutique',324,8,145,262,66,248,130,194,219,'M241 89L282 111L258 160L221 217L204 235L172 273H102V72Z',231,41],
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
  function jacket(number,color,tint,skin,frame){
    const key=frame&&tailored[number]||counter[number]
    if(!key)return null
    const q=panel(key),{x,y,waist,sx,sy,ex,ey,wy,hem,left,right,cell}=q
    const straight=key===tailored[number]
    const factor=(straight?25.5:24)/(waist-y)
    const scale=straight?(frame===1?.191:.165):Math.min(.165,Math.max(.131,factor))
    const dye=tint(color,q.hue)
    const place=part=>move('translate(50 34.3) scale('+scale+' '+factor+') translate(-'+x+' -'+y+')',part)
    function sleeve(i,bend){
      const mirror=a=>i?2*x-a:a
      const path=i?right:left
      // 手掌和袖口一起绕肘转，皮肤和布料分开染色。
      const painted=()=>dyed(dye,clip(windowAt(y,wy+1),cell()))+
        dyed(skin,clip(windowAt(wy-1,wy+80),cell()))
      return place(P.arm(painted,[mirror(sx),sy,mirror(ex),ey,path],2,bend))
    }
    // 握餐具时不再借另一件外套的袖子。用原稿的肘与袖口确定前臂方向，
    // 在袖子局部纵轴上缩短透视长度，掌心与勺柄仍由道具层控制。
    function reach(px,py,wrist,animate){
      const rightSide=px>50,mirror=a=>rightSide?2*x-a:a
      const tx=x+(px-50)*.64/scale,ty=y+(39+(py-64)*.82-34.3)/factor
      // The walking hinge is on the seam. For a deep bend, rotate
      // through the painted sleeve centre instead of its outside edge.
      const [elbowOffset,cuffOffset]=({flyer:[6,5],ranger:[13,6],captain:[14,6],formal:[9,0],
        tea:[7,9],wool:[10,7],chef:[-4,6],cargo:[5,2],cafe:[0,8],marina:[4,14],
        rain:[9,13],blazer:[14,8],cape:[13,4]})[key]||[0,0]
      const u=mirror(ex+elbowOffset),ax=mirror(q.wx+cuffOffset)-u,ay=wy-ey
      // 抬勺的一侧向外展肘，前臂仍朝向手心，袖子不会在肘点折成薄片。
      const lift=key==='rain'||key==='cape'?0:rightSide?-12:6,r=lift*Math.PI/180
      const ax0=u-mirror(sx),ay0=ey-sy
      const a=mirror(sx)+ax0*Math.cos(r)-ay0*Math.sin(r),b=sy+ax0*Math.sin(r)+ay0*Math.cos(r)
      const dx=tx-a,dy=ty-b
      const angle=(a,b)=>Math.atan2(b,a)*180/Math.PI
      const length=Math.max(.43,(Math.hypot(dx,dy)+.8)/Math.hypot(ax,ay))
      // The cape hangs behind the arm. Only the white sleeve bends.
      const seam=key==='cape'?'M887 729L891 724L897 751L885 802L878 820L872 825L858 830L849 854L814 840L830 829L835 819L831 814L830 799L844 785L859 755L873 747Z':left
      // Keep the shoulder fastener and the top fold on the body side of
      // the elbow. The short overlap bridges the tabletop in a close-up.
      const upperSeam=key==='cape'?'M854 698L894 698L896 751L885 802L835 805L830 799L840 773L840 750L846 726Z':left
      const pattern=shape=>rightSide?shape.replace(/(M|L|H)(\d+)/g,(_,c,n)=>c+(2*x-n)):shape
      const part=(a,b)=>clip(pattern(a===y?upperSeam:seam),clip(windowAt(a,b),cell()))
      // Cut across the painted forearm, perpendicular to its own grain.
      // A horizontal cut stretches into a spike behind a folded elbow.
      // Leave only a short, rounded overlap on the shoulder piece.
      const along=angle(ax,ay)
      const elbowCap='M35 -38C12 -29 -12 -20 -12 0S10 29 35 38H183V-38Z'
      const cuff=move('translate('+u+' '+ey+') rotate('+along+')',
        clip(elbowCap,move('rotate('+-along+') translate('+-u+' '+-ey+')',part(ey-20,wy))))
      const plain='translate('+a+' '+b+') rotate('+angle(dx,dy)+') scale('+length+' '+(rightSide?.8:1)+') rotate('+
        -angle(ax,ay)+') translate('+-u+' '+-ey+')'
      // Keep this coat's actual sleeve. The elbow stays planted while the
      // forearm follows the same wrist keys as the utensil in chest space.
      let prior
      const elbow=wrist?animate('cuff',cuff,wrist.map(([t,X,Y])=>{
        const dx=x+(X-50)*.64/scale-a,dy=y+(39+(Y-64)*.82-34.3)/factor-b
        const k=Math.max(.25,(Math.hypot(dx,dy)-2)/Math.hypot(ax,ay))
        const raw=angle(dx,dy)
        prior=prior==null?raw:raw+360*Math.round((prior-raw)/360)
        return [t,'translate('+a+'px,'+b+'px) rotate('+prior+'deg) scale('+k+',.8) rotate('+
          -angle(ax,ay)+'deg) translate('+-u+'px,'+-ey+'px)']
      })):move(plain,cuff)
      const upperAxis=angle(ax0,ay0)
      const cap='M-45 -39C-20 -32 -10 -22 0 -20C20 -16 20 17 4 21C-10 24 -26 32 -45 39H-180V-39Z'
      const shoulder=move('translate('+u+' '+ey+') rotate('+upperAxis+')',
        clip(cap,move('rotate('+-upperAxis+') translate('+-u+' '+-ey+')',part(y,ey+20))))
      const upper=move('rotate('+lift+' '+mirror(sx)+' '+sy+')',shoulder)
      const sleeve=dyed(dye,upper+elbow)
      return move('translate(50 64) scale(1.5625 1.219512) translate(-50 -39)',place(sleeve))
    }
    return {
      get apron(){
        if(key!=='chef')return ''
        return place(clip('M272 181L414 181L456 426L411 442L382 449L346 433L316 446L226 422Z',cell()))
      },
      get chest(){
        const body=()=>{
          const cut=({
            flyer:'M245 5H402V225L349 229L342 218H306L298 229L241 225Z',
            ranger:'M791 0H1013V130L992 258L932 261L923 222H883L875 261L805 258V135Z',
            captain:'M215 628H441V783H394L406 857L369 864L319 866L301 866L297 842L288 863L248 856L260 783H215Z',
            formal:'M812 623H993V836L927 861L901 836L878 862L812 832Z'
          })[key]
          return cut?clip(cut,q.without()):clip(windowAt(y-3,hem),q.without())
        }
        // 有色布料与手、领口用不同的颜色变换。
        // 肩缝内多留一片同色布料，抬臂时填上衣身与转动裁片间的空隙。
        const seam=clip('M'+(sx-15)+' '+(y+20)+'H'+(2*x-sx+15)+'V'+sy+
          'L'+(2*x-sx-14)+' '+(sy+37)+'H'+(sx+14)+'L'+(sx-15)+' '+sy+'Z',cell())
        // Keep the V of the neckline. The top edge on the mannequin belongs
        // behind the character's neck, especially in a seated close-up.
        return place(dyed(dye,seam+clip(windowAt(y+20,hem),body()))+dyed(skin,clip(windowAt(y+10,y+21),body())))
      },
      arm:sleeve,reach
    }
  }
  function lower(bottom,color,tint,staff){
    const spec=skirts[staff===8&&bottom%2===1&&bottom<6?'cafe':bottom]
    if(!spec)return ''
    const [key,y,end,w,h,legs,hue]=spec
    const q=panel(key)
    const dx=w/({stars:365,blazer:322,sport:174,cafe:306,cape:430,college:312}[key])
    const side=259
    const area='M'+(q.x-side)+' '+y+'h'+(2*side)+'v'+(end-y)+'h-'+(2*side)+'Z'
    const gate=key==='stars'?'M278 780H412L522 910L548 1109L451 1195H383L375 1138L313 1121L289 1195H151L140 925Z':area
    const cloth=clip(legs,clip(gate,clip(area,q.without())),true)
    return move('translate(50 57) scale('+dx+' '+h/(end-y)+') translate(-'+q.x+' -'+y+')',dyed(tint(color,hue),cloth))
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
  function stride(foot,side,leather,pants){
    const [lx,rx,ly,ry,la,ra,...gap]=footwear[foot]
    const col=foot%5,y=foot>4?629:3
    const edge=border[col+side],x=side?rx:lx,knee=side?ry:ly,ankle=side?ra:la
    const path='M'+edge+' '+y+'H'+gap[0]+'L'+gap[1]+' '+knee+'L'+gap[2]+' '+(knee+130)+
      'L'+gap[3]+' '+(knee+269)+'L'+gap[4]+' '+(y+604)+'H'+edge+'Z'
    const src=image('wear-stride',1254)
    const sx=.09,sy=52/590
    const mid=side?56:44
    const dy=67
    const joint=dy+(knee-y)*sy
    const bend=dy+(ankle-y)*sy
    const section=(a,b,dyOffset=0)=>move('translate('+mid+' '+(dy+dyOffset)+') scale('+sx+' '+sy+') translate(-'+x+' -'+y+')',
      clip(path,clip(windowAt(a,b),src)))
    return {
      joint,bend,
      get thigh(){return section(y,knee+28)},
      get calf(){return section(knee-26,ankle+19)},
      get foot(){return dyed(leather,section(pants?Math.max(ankle,y+426):ankle-8,y+601,pants&&side?2:0))},
      get sample(){return dyed(leather,section(ankle-9,y+601))}
    }
  }
  // 新版工装裤与牛仔裤来自同一张正面原画。保留左右裤袋、裤脚和鞋尖的差异。
  function trousers(bottom,frame){
    if(!frame||![2,6].includes(bottom))return null
    const jeans=bottom===6,mid=jeans?324:903,start=jeans?230:260,end=505
    const width=frame===1?30:26
    const sy=51/(end-start),sx=width/(jeans?138:156)
    return (top,low,side)=>{
      const left=side===1?mid:mid-83,right=side===0?mid:mid+83
      const shape='M'+left+' '+(start+(top-59)/sy)+'H'+right+'V'+(start+(low-59)/sy)+'H'+left+'Z'
      return move('translate(50 59) scale('+sx+' '+sy+') translate(-'+mid+' -'+start+')',
        clip(shape,image('wear-harbor',1254)))
    }
  }
  const api={jacket,lower,stride,trousers}
  if(typeof module==='object')module.exports=api
  else root.BayCouture=api
})(globalThis)
