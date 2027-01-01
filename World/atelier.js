// 图集记录原图像素边界，关节和衣片在 100 × 122 的人偶坐标中定位。
(function(root){
  'use strict'
  const tailor=typeof module==='object'?require('./tailor.js'):root.BayTailor
  const couture=typeof module==='object'?require('./couture.js'):root.BayCouture
  const puppet=typeof module==='object'?require('./puppet.js'):root.BayPuppet
  const plates=typeof module==='object'?require('./plates.js').plates:root.BayPlates.plates
  const sheets={
    sisters:[[78,92,358,519],[676,92,1000,560],[393,110,581,572],[1023,110,1198,589],[4,613,624,1210],[625,626,1248,1199]],
    // Each centre lies in the gap between the trouser legs. Both pieces
    // include their own waistband, fly, side pockets and rolled ankle.
    docktrousers:[[90,44,588,1212],[678,44,1148,1212]],
    mantles:[[21,69,599,609],[618,70,1249,577],[6,689,618,1206],[619,675,1251,1206]],
    harborhems:[[18,74,498,473],[498,28,1025,500],[1041,90,1510,425],
      [14,593,510,937],[520,562,1003,996],[1024,586,1526,937]],
    coats:[[116,7,364,312],[468,23,787,308],[864,13,1147,310],[120,323,357,622],[500,321,755,621],[892,324,1124,618],[125,635,357,931],[505,635,750,931],[882,638,1134,932],[73,948,404,1245],[510,946,742,1246],[872,947,1147,1249]],
    jackets:[[71,10,368,409],[455,15,799,403],[883,12,1190,409],[75,426,372,823],[468,428,788,822],[899,428,1172,823],[76,842,367,1243],[480,844,773,1242],[895,843,1176,1240]],
    sleeves:[[14,22,206,612],[229,24,407,606],[428,20,610,612],[632,20,827,615],[846,22,1026,612],[1052,19,1237,612],[14,643,200,1231],[228,644,408,1235],[411,643,609,1235],[628,644,825,1234],[846,645,1021,1231],[1050,644,1237,1236]],
    lower:[[50,81,370,303],[420,35,836,389],[927,27,1164,390],[16,452,416,740],[447,470,806,729],[840,433,1247,765],[99,797,317,1229],[388,812,842,1218],[854,799,1234,1233]],
    skirts:[[12,26,404,398],[423,49,827,369],[846,56,1237,351],[11,435,413,818],[428,441,826,814],[836,431,1245,821],[11,856,405,1226],[419,866,834,1215],[851,891,1238,1209]],

    hands:[[109,29,300,396],[485,29,779,401],[949,29,1122,339],[110,438,299,826],[484,438,775,827],[954,437,1129,788],[33,895,391,1220],[461,872,791,1221],[867,896,1215,1176]],
    locks:[[33,9,394,416],[444,9,808,412],[847,9,1238,411],[33,429,387,824],[450,426,804,824],[871,427,1221,827],[99,842,333,1244],[477,838,783,1243],[907,842,1142,1244]],
    wings:[[26,58,411,394],[449,52,812,390],[855,32,1221,409],[40,451,401,816],[446,451,810,815],[850,440,1230,805],[45,900,408,1191],[449,925,809,1155],[867,847,1217,1227]]
  }
  // 衣料、袖型、裙摆、鞋袜、后发。负数上装用 coats，下装用 harborhems。
  const designs={
    qianqian:[-2,1,5,0,null],wenwen:[4,8,4,8,null],
    gpt:[0,6,0,5,0],shen:[1,7,1,1,1],gemini:[2,8,2,7,2],grok:[3,9,3,6,3],
    qwen:[4,8,4,8,4],claude:[5,10,5,9,5],kimi:[6,8,6,1,0],glm:[7,7,7,1,6],doubao:[8,11,-6,2,7],
    yuanbao:[-2,1,-3,9,null],wenxin:[-11,10,-2,4,6],chengxi:[-10,7,-4,0,8],
    tangli:[5,10,-1,9,null],wandeng:[-12,9,-5,6,null]
  }
  const skirtFits=[[60,51],[55,34],[53,30],[56,42],[55,40],[56,51],[59,45],[51,40]]
  const harborFits=[[53,50],[57,58],[43,30],[45,29],[46,43],[45,25]]
  const mirrored=part=>'<g transform="translate(100 0) scale(-1 1)">'+part+'</g>'
  // 前八格是玩家调色盘，其后对应街坊的 14 种常用色。
  const hues=[356,151,220,331,277,34,0,186,6,164,221,334,20,268,195,29,216,335,172,340,26,246]
  const n=x=>+x.toFixed(3)
  function legacyTint(index,source){
    if(index==null)return ''
    if(index===6)return 'grayscale(.83) brightness(.8)'
    return 'hue-rotate('+n(hues[index]-source)+'deg)'
  }
  // Hardware and cloth share the original painting. Build a coverage
  // mask in the alpha channel before tinting. Warm metal on a cool
  // jacket, ivory trim on red wool, and highlights on yellow oilcloth
  // each need a different channel comparison.
  const masks={
    blue:[-5.4,-.43,4.6,1.34],olive:[-3,1.8,.38,1.34],
    berry:[3.8,-6.1,1.9,.17],rust:[3.4,-4.85,1.3,.12],
    amber:[.52,2.47,-3.25,.12],hide:[-.48,-3.62,3.32,1.29],
    dark:[-1.55,-.13,.58,1.48],sage:[-4.35,2.5,.84,1.46]
  }
  // Midtone of the fabric, independent of the palette colour. Short
  // boots, canvas trainers and a lacquered rain boot use different ramps.
  const cloth={
    captain:[64,'blue'],ranger:[88,'olive'],flyer:[84,'rust'],formal:[69,'berry'],
    wool:[99,'rust'],cape:[123,'sage'],marina:[92,'sage'],tea:[106,'berry'],
    rain:[179,'amber'],blazer:[78,'blue'],
    skirt1:[141,'blue'],skirt3:[101,'blue'],skirt4:[82,'blue'],skirt5:[141,'blue'],
    skirt7:[102,'berry'],skirtCafe:[92,'sage'],
    pants0:[89,'hide'],pants2:[83,'dark'],pants6:[97,'blue'],
    cargoP:[69,'hide'],denimP:[82,'blue'],
    shoe0:[83,'hide'],shoe1:[71,'blue'],shoe2:[99,'blue'],shoe3:[177,'amber'],shoe4:[96,'berry']
  }
  // A paint ID stays unique on the page. The suffix remains a stable
  // material and pigment key when comparing the same item in two views.
  let serial=0
  const swatches=new Map()
  function dyeFilter(key,index){
    const hash=key+'/'+index
    if(swatches.has(hash))return swatches.get(hash)
    const [mid,mask]=cloth[key],channel=[.28,.6,.12,0,0]
    const values=[...channel,...channel,...channel,...masks[mask].slice(0,3),0,masks[mask][3]]
    const target=tailor.palette[index]
    const transfer=['R','G','B'].map((c,i)=>{
      const pigment=parseInt(target.slice(1+2*i,3+2*i),16)
      const table=Array.from({length:25},(_,j)=>{
        const y=255*j/24
        const low=[10,9,24][i],high=[255,242,229][i]
        const light=Math.max(0,(y-mid)/(255-mid))
        const value=y<mid?low+(pigment-low)*(y/mid)**1.25:
          pigment+(high-pigment)*light**.91
        return n(value/255)
      })
      return '<feFunc'+c+' type="table" tableValues="'+table.join(' ')+'"/>'
    }).join('')
    // Atop keeps the original alpha exactly, including antialiased seams.
    const body='<feColorMatrix type="matrix" values="'+values.join(' ')+'"/>'+
      '<feComponentTransfer>'+transfer+'</feComponentTransfer><feComposite in2="SourceGraphic" operator="atop"/>'
    swatches.set(hash,body)
    return body
  }
  function fabric(tailored){
    const dyes=new Map()
    function tint(index,source,key){
      if(index==null)return ''
      if(!tailored||!cloth[key]||!Number.isInteger(index)||!tailor.palette[index])return legacyTint(index,source)
      const ref=key+'-'+index
      if(!dyes.has(ref))dyes.set(ref,{id:'bay-paint-'+(++serial)+'-dye-'+ref,key,index})
      return 'url(#'+dyes.get(ref).id+')'
    }
    // Keep definitions inside the actor's SVG so that the dressing
    // mirror, sample cards and the street can stand alone.
    function definitions(body){
      let markup=''
      for(const {id,key,index} of dyes.values()){
        if(!body.includes('url(#'+id+')'))continue
        markup+='<filter id="'+id+'" data-fabric="'+key+'" data-dye="'+index+
          '" color-interpolation-filters="sRGB">'+dyeFilter(key,index)+'</filter>'
      }
      return markup?'<defs>'+markup+'</defs>':''
    }
    return {tint,definitions}
  }
  function tile(sheet,i,x,y,w,h,filter='',from=0,to=1,left=0,right=1){
    const [a,b,c,d]=sheets[sheet][i]
    const [width,height]=sheet==='harborhems'?[1536,1024]:[1254,1254]
    const box=[a+(c-a)*left,b+(d-b)*from,(c-a)*(right-left),(d-b)*(to-from)].map(n)
    const [u,v,dx,dy]=box,clip='bay-paint-'+(++serial)+'-piece'
    const svg='<g data-piece="'+sheet+'-'+i+'" transform="translate('+n(x)+' '+n(y)+') scale('+(w/dx)+' '+(h/dy)+') translate('+(-u)+' '+(-v)+')">'+
      '<defs><clipPath id="'+clip+'"><rect x="'+u+'" y="'+v+'" width="'+dx+'" height="'+dy+'"/></clipPath></defs>'+
      '<image clip-path="url(#'+clip+')" href="wear-'+sheet+'.png" width="'+width+'" height="'+height+'"/></g>'
    if(typeof filter==='function')return filter(svg)
    return filter?'<g style="filter:'+filter+'">'+svg+'</g>':svg
  }
  // The collars in the signature sheets were painted on empty dress
  // forms. Follow the inner lip (including the notch in each standing
  // collar) so the throat replaces the lining, never a bow or a brooch.
  // Coordinates are relative to the full illustrator's sheet.
  const sockets={
    sisters:[[166,103,'Q220 120 273 103',273,103],[789,103,'Q839 120 888 103',888,103]],
    jackets:[
      [165,22,'Q172 29 199 34Q211 36 215 50L220 36L224 50Q227 37 239 33Q263 29 273 21',273,21],
      [591,26,'Q598 36 619 46Q626 49 627 58L630 46L632 58Q635 48 641 45Q658 36 665 26',665,26],
      [983,24,'Q990 32 1018 37Q1029 38 1033 52L1036 55Q1038 39 1050 37Q1079 33 1087 22',1087,22],
      [161,439,'Q179 445 193 445Q214 443 220 460Q226 445 238 445Q268 438 282 439',282,439],
      [566,439,'Q595 439 610 451L627 460L643 450Q661 436 688 438',688,438],
      [970,439,'Q1007 441 1032 455Q1056 441 1090 439',1090,439],
      [171,856,'Q200 868 208 872Q218 872 222 886Q225 872 237 871Q254 866 271 856',271,856],
      [571,854,'Q581 861 604 869Q622 876 626 889Q632 876 647 871L683 855',683,855],
      [969,856,'Q980 872 1026 876L1032 874L1042 876Q1083 873 1099 856',1099,856]
    ],
    coats:{
      1:[590,30,'Q595 43 625 46Q664 44 667 29',667,29],
      9:[199,956,'Q201 965 230 973Q235 974 237 982L240 996L242 982Q242 976 249 974Q271 969 280 957',280,957],
      10:[592,953,'L626 991L662 953',662,953],
      11:[960,953,'Q972 962 997 971Q1006 972 1009 981L1012 986L1017 976Q1044 964 1054 954',1054,954]
    }
  }
  // Height of the open rim in the original sheet and its intended
  // clearance from the chin. The point of a folded V or notch can sit
  // lower than the opening. Measure the neckline between the lapels.
  const opening={
    sisters:[[111,2.77],[111,2.8]],
    jackets:[[45,2.92],[53,2.8],[50,2.79],[457,2.96],[457,2.96],
      [454,2.7],[885,2.92],[887,2.87],[875,2.65]],
    coats:{1:[46,2.81],9:[990,3.02],10:[989,3.48],11:[984,2.82]}
  }
  function fitTop(kind,number,hem,chin){
    const [rim,gap]=opening[kind][number]
    const [,top,,bottom]=sheets[kind][number]
    const drop=(rim-top)/(bottom-top)
    // Solving for the top edge keeps the original waist height. Anchor
    // the shoulders independently of the gaze, mouth and arm pivots.
    const target=(chin+gap-drop*hem)/(1-drop)
    return n(Math.max(34.6,Math.min(37.15,target)))
  }
  function neckline(kind,i,w,h,skin,frame,at,jaw){
    const edge=sockets[kind]?.[i]
    if(!edge)return ''
    const [u,v,x,y]=sheets[kind][i],sx=w/(x-u),sy=h/(y-v)
    const {glow,fill}=puppet.throat(edge,(x+u)/2,v,sx,sy,at,frame,jaw)
    const transform='translate('+n(50-w/2)+' '+at+') scale('+sx+' '+sy+') translate('+-u+' '+-v+')'
    return puppet.group('data-collar="'+kind+'-'+i+'" transform="'+transform+'"',glow+skin(fill))
  }
  function back(id){
    const wing=i=>{
      const half=()=>tile('wings',i,57,36,39,33)
      return half()+mirrored(half())
    }
    switch(id){
      case 'gpt':return wing(0)+tile('wings',1,52,56,38,35)
      case 'shen':return tile('wings',2,54,48,38,40)
      case 'wenxin':return wing(5)
      case 'glm':return tile('wings',4,53,49,39,38)
      case 'yuanbao':case 'tangli':return tile('wings',3,52,50,40,39)
      default:return ''
    }
  }
  const uniforms={npc3:8,npc4:8,npc5:6,npc6:6,npc7:6,npc9:7,npc11:7,npc13:6,npc15:6,npc16:7,npc19:6,supply0:7}
  const dyes=[4,155,226,344,44,228,0,218,18,210,355,290]
  // 裙装在腰头缝合，裤腿沿中缝拆开，再按膝盖高度分成上下两节。
  function wardrobe({id,model=id,set,coat,bottom,shoes,f,uniform,tailored,color,skinFilter,rearHair,ornament,jaw}){
    const {tint,definitions}=fabric(tailored)
    const row=designs[id],top=row&&coat===set[0],hem=row&&bottom===set[1],sole=row&&shoes===set[2]
    const staff=uniforms[uniform]
    const sister=id==='qianqian'?0:id==='wenwen'?1:-1
    const jacket=top?row[0]:-1-(staff??coat)
    const kind=top&&sister>=0?'sisters':jacket>=0?'jackets':'coats'
    const number=kind==='sisters'?sister:jacket>=0?jacket:-1-jacket
    const sleeve=top?row[1]:[0,1,2,3,4,2,5,5,10][number]
    const arm=(...args)=>kind==='sisters'?tile('sisters',sister+2,...args):tile('sleeves',sleeve,...args)
    const foot=sole?row[3]:shoes
    const trousers=bottom===2||bottom===6
    const natural=!!top||staff!=null
    const dye=natural?'':tint(tailored?f.dye:color,dyes[number])
    const trim=hem?(id==='yuanbao'?'hue-rotate(37deg)':''):
      tint(tailored?f.hem:color,f.frame&&bottom===2?24:[23,345,69,231,137,239,215,346][Math.max(0,bottom)],
        f.frame&&bottom===2?'cargoP':f.frame&&bottom===6?'denimP':'pants'+bottom)
    const leather=sole?'':tint(tailored?f.sole:color,[20,244,216,43,353][foot],'shoe'+foot)
    const custom=top?null:couture.jacket(number,natural?null:tailored?f.dye:color,tint,skinFilter,f.frame,jaw)
    const collared=!!sockets[kind]?.[number]&&!!top
    const legWidth=f.frame===1?28:f.frame===2?24.8:29.2
    const step=i=>couture.stride(foot,i,leather,trousers,skinFilter)
    // The belt sits behind the front opening of every jacket. A curved
    // hip line lets the waistband broaden smoothly into the thigh seams.
    const rise=58
    function fitWaist(pixels,skirt=false){
      const half=f.frame===1?5.8:f.frame===2?5.6:5.4
      const l=50-half,r=50+half
      if(trousers&&!skirt){
        const hip=f.frame===1?15.3:f.frame===2?13.7:14.6
        const outline='M'+l+' '+rise+'H'+r+
          'C'+(r+.7)+' 61 '+(50+hip)+' 62.7 '+(50+hip)+' 67L78 74V120H22V74L'+(50-hip)+' 67'+
          'C'+(50-hip)+' 62.7 '+(l-.7)+' 61 '+l+' '+rise+'Z'
        return puppet.clip(outline,pixels)
      }
      return puppet.clip('M'+l+' 56H'+r+'C'+(r+1)+' 60 61 63.4 66 67L90 80V123H10V80L34 67C39 63.4 '+(l-1)+' 60 '+l+' 56Z',pixels)
    }
    function pant(y,end,side){
      const l=side===1?.5:0,r=side===0?.5:1
      const sheet=f.frame?'docktrousers':'lower'
      const cell=f.frame?Number(bottom===6):bottom
      return tile(sheet,cell,50+(l-.5)*legWidth,y,(r-l)*legWidth,end-y,trim,
        (y-rise)/(110-rise),(end-rise)/(110-rise),l,r)
    }
    // Dedicated paintings omit the hands, tools, long hair and bags
    // that overlap the waist in the full illustration. Both original
    // and replacement boots share this exact hem and its pivot.
    function signatureHem(seated=false){
      const i=row[2]
      const [w,h]=sister>=0?[53,sister?34:36]:i<0?harborFits[-1-i]:skirtFits[i]
      // Keep the waistband fitted in both poses. Only the painted
      // fabric is foreshortened between the hip and the fixed ankle.
      const height=seated?1+(h-1)*46/62:h
      const art=sister>=0?tile('sisters',sister+4,50-w/2,56,w,height):
        tile(i<0?'harborhems':'skirts',i<0?-1-i:i,50-w/2,56,w,height)
      // The bakery apron has full bows at its sides. Their folded ends
      // disappear behind the apron, following the edge of its pocket.
      const cut=id==='tangli'?puppet.clip('M42 55H58Q65 64 68 72L80 82V110H20V82L32 72Q35 64 42 55Z',art):art
      return puppet.group('data-fitted-hem="'+id+'"',fitWaist(cut,true))
    }
    function apron(seated=false){
      return hem&&trousers?signatureHem(seated):''
    }
    return {
      // 借用原型只继承背饰和后发，专属衣裙与鞋履仍按本人衣柜处理。
      back:back(model),definitions,custom,step,trousers,collared,
      // 披风沿肩线挂在后发、双臂和衣摆后面。领航服的披风用同一块染料蒙版，
      // 暖色金边、白浪和星纹跟衣领一样保留原色。
      get mantle(){
        if(!tailored||model||staff!=null||coat>3)return ''
        const [width,height]=[[56,42],[68,52],[76,62],[70,56]][coat]
        const [hue,key]=[[4,'flyer'],[171,'cape'],[230,'captain'],[279,'formal']][coat]
        const filter=f.dye===[0,1,2,4][coat]?'':tint(f.dye,hue,key)
        return puppet.group('class="bay-cloak" data-mantle="'+coat+'"',tile('mantles',coat,50-width/2,38,width,height,filter))
      },
      get hair(){
        const style=Number.isInteger(rearHair)&&rearHair>=0&&rearHair<=8?rearHair:designs[model]?.[4]
        if(style==null)return ''
        const w=[63,58,65,72,60,64,48,46,34][style],anchor=style===7?32:style===8?21:50-w/2
        return '<g class="bay-locks" data-hair-back="'+style+'">'+tile('locks',style,anchor,style===3?16:11,w,style===7?58:69)+'</g>'
      },
      get badge(){
        if(!row||![1,2,3].includes(ornament))return ''
        const [x,y]=plates[id].neck
        return tile('hands',ornament+5,x+22,y-64,29,27)
      },
      get clip(){return [1,2,3].includes(ornament)?tile('hands',ornament+5,60,26,16,15):''},
      get upper(){
        if(custom)return custom.chest
        const w=kind==='sisters'?25:kind==='jackets'?[24,27,24,24,25,23,27,24,24][number]:[26,32,29,24,28,25,28,29,29,34,24,29][number]
        const waist=38+(kind==='sisters'?24:kind==='jackets'?25:[0,4,5,6,7,8,11].includes(number)?31:28)
        const at=collared?fitTop(kind,number,waist,jaw?.[1]??36):38
        const h=waist-at
        const cloth=tile(kind,number,50-w/2,at,w,h,dye)
        if(!collared)return cloth
        // Signature tiles use the full figure's units. Anchor the collar
        // and garment on the same chest joint used by tailored clothing.
        return puppet.move('translate(50 64) scale(1.5625 1.21951219512) translate(-50 -39)',
          cloth+neckline(kind,number,w,h,skinFilter,f.frame,at,jaw))
      },
      get train(){
        return !hem&&bottom===5?couture.lower(bottom,tailored?f.hem:color,tint,staff,true):''
      },
      originalLower:seated=>puppet.lowerBody(id,signatureHem(seated),seated),
      get hem(){
        if(trousers)return fitWaist(pant(rise,74))+apron()
        if(hem)return signatureHem()
        if(bottom>0)return fitWaist(couture.lower(bottom,tailored?f.hem:color,tint,staff))
        return fitWaist(tile('lower',0,34.5,57,31,20,trim))
      },
      // 在接缝处多留两到三像素，肘膝弯曲时仍然相互覆盖。
      // When both feet are holding still there is no knee hinge to
      // cover. Retain pockets and folds as a single, unbroken painting.
      standingPants:()=>fitWaist(pant(rise,110))+apron(),
      // Seated hips drop 16 units, the knees stay at 91. Foreshorten
      // the whole lap from the belt to the knee. Cutting the standing
      // waistband over a separate thigh would split the pocket in half.
      get lap(){
        const knee=(91-16-rise)/(91-rise)
        const panel=puppet.fold([20,55,60,40],94,88,fitWaist(pant(rise,94)))
        return puppet.group('data-lap="trousers"',
          puppet.move('translate(50 '+rise+') scale(1.04 '+knee+') translate(-50 -'+rise+')',panel)+apron(true))
      },
      thigh:side=>pant(67,93.2,side),
      calf:side=>pant(88.7,110,side),
      get sleeve(){return arm(32.8,40,10.8,32,dye)},
      gesture(part){
        const wide=sleeve===3||sleeve>=6
        if(part==='shoulder')return arm(31,56.5,14,18.9,dye,0,.61)
        if(part==='cuff')return arm(wide?31.5:32,58.1,wide?13:12,13.4,dye,.478,1)
        const glove=top&&['gpt','qwen','kimi'].includes(id)
        const wave=part==='palm',i=part==='cup'?2:(glove?3:0)+Number(wave)
        return tile('hands',i,wave?33.6:34.8,69.6,wave?8.8:6.3,wave?11:9,glove?'':skinFilter)
      },
      get hold(){return tile('hands',2,17.6,88,8.3,10.8,skinFilter)},
      bag(index){return tile('wings',index+5,49,81,24,index===3?24:18)}
    }
  }
  // A work uniform can cover a purchased jacket on the same hanger.
  // Use the mapping that actually selected the painted garment.
  const uniformName=id=>({6:'厨师服',7:'港口工装',8:'咖啡馆制服'})[uniforms[id]]
  const api={wardrobe,designs,uniformName}
  if(typeof module==='object')module.exports=api
  else root.BayAtelier=api
})(globalThis)
