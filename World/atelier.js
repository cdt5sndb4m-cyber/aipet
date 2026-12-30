// 透明原画裁片。统一用 1254 方图的像素记边界，骨骼里的点和尺寸使用人偶的 100 × 122 坐标。
(function(root){
  'use strict'
  const tailor=typeof module==='object'?require('./tailor.js'):root.BayTailor
  const couture=typeof module==='object'?require('./couture.js'):root.BayCouture
  const puppet=typeof module==='object'?require('./puppet.js'):root.BayPuppet
  const plates=typeof module==='object'?require('./plates.js').plates:root.BayPlates.plates
  const sheets={
    coats:[[116,7,364,312],[468,23,787,308],[864,13,1147,310],[120,323,357,622],[500,321,755,621],[892,324,1124,618],[125,635,357,931],[505,635,750,931],[882,638,1134,932],[73,948,404,1245],[510,946,742,1246],[872,947,1147,1249]],
    jackets:[[71,10,368,409],[455,15,799,403],[883,12,1190,409],[75,426,372,823],[468,428,788,822],[899,428,1172,823],[76,842,367,1243],[480,844,773,1242],[895,843,1176,1240]],
    sleeves:[[14,22,206,612],[229,24,407,606],[428,20,610,612],[632,20,827,615],[846,22,1026,612],[1052,19,1237,612],[14,643,200,1231],[228,644,408,1235],[411,643,609,1235],[628,644,825,1234],[846,645,1021,1231],[1050,644,1237,1236]],
    lower:[[50,81,370,303],[420,35,836,389],[927,27,1164,390],[16,452,416,740],[447,470,806,729],[840,433,1247,765],[99,797,317,1229],[388,812,842,1218],[854,799,1234,1233]],
    skirts:[[12,26,404,398],[423,49,827,369],[846,56,1237,351],[11,435,413,818],[428,441,826,814],[836,431,1245,821],[11,856,405,1226],[419,866,834,1215],[851,891,1238,1209]],

    hands:[[109,29,300,396],[485,29,779,401],[949,29,1122,339],[110,438,299,826],[484,438,775,827],[954,437,1129,788],[33,895,391,1220],[461,872,791,1221],[867,896,1215,1176]],
    locks:[[33,9,394,416],[444,9,808,412],[847,9,1238,411],[33,429,387,824],[450,426,804,824],[871,427,1221,827],[99,842,333,1244],[477,838,783,1243],[907,842,1142,1244]],
    wings:[[26,58,411,394],[449,52,812,390],[855,32,1221,409],[40,451,401,816],[446,451,810,815],[850,440,1230,805],[45,900,408,1191],[449,925,809,1155],[867,847,1217,1227]]
  }
  // 衣料、袖型、裙摆、鞋袜、后发。负数上装和下装引用街坊也能穿的款式。
  const designs={
    gpt:[0,6,0,5,0],shen:[1,7,1,1,1],gemini:[2,8,2,7,2],grok:[3,9,3,6,3],
    qwen:[4,8,4,8,4],claude:[5,10,5,9,5],kimi:[6,8,6,1,0],glm:[7,7,7,1,6],doubao:[8,11,8,2,7],
    yuanbao:[-2,1,-3,9,null],wenxin:[-11,10,-9,4,6],chengxi:[-10,7,-4,0,8],
    tangli:[5,10,-2,9,null],wandeng:[-12,9,-6,6,null]
  }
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
    const box=[a+(c-a)*left,b+(d-b)*from,(c-a)*(right-left),(d-b)*(to-from)].map(n)
    const [u,v,dx,dy]=box,clip='bay-paint-'+(++serial)+'-piece'
    const svg='<g data-piece="'+sheet+'-'+i+'" transform="translate('+n(x)+' '+n(y)+') scale('+(w/dx)+' '+(h/dy)+') translate('+(-u)+' '+(-v)+')">'+
      '<defs><clipPath id="'+clip+'"><rect x="'+u+'" y="'+v+'" width="'+dx+'" height="'+dy+'"/></clipPath></defs>'+
      '<image clip-path="url(#'+clip+')" href="wear-'+sheet+'.png" width="1254" height="1254"/></g>'
    if(typeof filter==='function')return filter(svg)
    return filter?'<g style="filter:'+filter+'">'+svg+'</g>':svg
  }
  // The collars in the signature sheets were painted on empty dress
  // forms. Follow the inner lip (including the notch in each standing
  // collar) so the throat replaces the lining, never a bow or a brooch.
  // Coordinates are relative to the full illustrator's sheet.
  const sockets={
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
  function neckline(kind,i,w,h,skin,frame,at){
    const edge=sockets[kind]?.[i]
    if(!edge)return ''
    const [l,b,seam,r,d]=edge
    const [u,v,x,y]=sheets[kind][i]
    const dx=(x-u)/w,dy=(y-v)/h,c=(x+u)/2
    const span=(frame===1?3.16:frame===2?2.97:2.78)*dx
    const top=v-7*dy,curve=v-1.14*dy
    const id='bay-neck-'+(++serial)
    const ink='M'+l+' '+b+seam
    const start=c-span,end=c+span
    const shadow=v-.38*dy
    const path=ink+'C'+(end+2)+' '+(d-2)+' '+(end-4)+' '+curve+' '+(end+3)+' '+top+
      'H'+(start-3)+'C'+(start+4)+' '+curve+' '+(start-1)+' '+(b-2)+' '+l+' '+b+'Z'
    const light='<defs><linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="'+c+'" y1="'+(v-2.8*dy)+
      '" x2="'+(c+.6*dx)+'" y2="'+(v+1.6*dy)+'"><stop stop-color="#cf766e"/>'+
      '<stop offset=".39" stop-color="#f5a38f"/><stop offset=".84" stop-color="#ffe1ce"/>'+
      '<stop offset="1" stop-color="#ffe9d8"/></linearGradient></defs>'
    const glint='<path d="M'+(start+5)+' '+curve+'Q'+start+' '+shadow+' '+(l+4)+' '+b+
      'L'+(l+9)+' '+(b+3)+'Z" fill="#fff3d888"/>'
    const depth='<path d="M'+(end-6)+' '+curve+'Q'+(end-8)+' '+v+' '+(r-5)+' '+(d+3)+
      'L'+(r-9)+' '+(d+5)+'Z" fill="#b34c4b44"/>'
    const throat='<path d="'+path+'" fill="url(#'+id+')" stroke="#a64c53" stroke-width="1.35"/>'+
      puppet.clip(path,glint+depth)+
      '<path d="'+ink+'" fill="none" stroke="#9b564b" stroke-width="1.9" opacity=".62"/>'
    const transform='translate('+n(50-w/2)+' '+at+') scale('+(1/dx)+' '+(1/dy)+') translate('+-u+' '+-v+')'
    return puppet.group('data-collar="'+kind+'-'+i+'" transform="'+transform+'"',light+skin(throat))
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
  function wardrobe({id,model=id,set,coat,bottom,shoes,f,uniform,tailored,color,skinFilter,rearHair,ornament}){
    const {tint,definitions}=fabric(tailored)
    const row=designs[id],top=row&&coat===set[0],hem=row&&bottom===set[1],sole=row&&shoes===set[2]
    const staff=uniforms[uniform]
    const jacket=top?row[0]:-1-(staff??coat)
    const kind=jacket>=0?'jackets':'coats',number=jacket>=0?jacket:-1-jacket
    const sleeve=top?row[1]:[0,1,2,3,4,2,5,5,10][number]
    const bottomId=hem?row[2]:-1-Math.max(0,bottom)
    const foot=sole?row[3]:shoes
    const trousers=bottom===2||bottom===6
    const natural=!!top||staff!=null
    const dye=natural?'':tint(tailored?f.dye:color,dyes[number])
    const trim=hem?(id==='tangli'?'hue-rotate(23deg)':id==='yuanbao'?'hue-rotate(37deg)':''):
      tint(tailored?f.hem:color,f.frame&&bottom===2?24:[23,345,69,231,137,239,215,346][Math.max(0,bottom)],
        f.frame&&bottom===2?'cargoP':f.frame&&bottom===6?'denimP':'pants'+bottom)
    const leather=sole?'':tint(tailored?f.sole:color,[20,244,216,43,353][foot],'shoe'+foot)
    const custom=top?null:couture.jacket(number,natural?null:tailored?f.dye:color,tint,skinFilter,f.frame)
    const collared=!!sockets[kind]?.[number]&&!!top
    const groupTone=part=>'<g style="filter:'+trim+'">'+part+'</g>'
    const leg=couture.trousers(bottom,f.frame)
    const step=i=>couture.stride(foot,i,leather,trousers,skinFilter)
    // Blend the wide hip of the working trousers into the narrower
    // waist of a fitted jacket. The legs start at 67 in every stride.
    function fitWaist(pixels){
      // Keep a single waist for each body, independent of the chosen top.
      const half=f.frame===1?5.8:f.frame===2?5.6:5.4
      const l=50-half,r=50+half
      const rise=trousers?59:56
      return puppet.clip('M'+l+' '+rise+'H'+r+'C'+(r+1)+' 60 61 63.4 66 67L90 80V123H10V80L34 67C39 63.4 '+(l-1)+' 60 '+l+' '+rise+'Z',pixels)
    }
    function pant(y,end,side=0){
      if(leg)return groupTone(leg(y,end,side))
      const half=side===1?.5:0
      return tile('lower',bottom,side?50:35.4,y,14.6,end-y,trim,(y-59)/51,(end-59)/51,half,half+.5)
    }
    return {
      // 借用原型只继承背饰和后发，专属衣裙与鞋履仍按本人衣柜处理。
      back:back(model),definitions,custom,step,trousers,collared,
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
        const w=kind==='jackets'?[24,27,24,24,25,23,27,24,24][number]:[26,32,29,24,28,25,28,29,29,34,24,29][number]
        // Keep the waist at the same height. Bring the top of a high
        // collar up under the chin, leaving space for the jaw in motion.
        const at=collared?36.65:38
        const h=(kind==='jackets'?25:[0,4,5,6,7,8,11].includes(number)?31:28)+(38-at)
        const cloth=tile(kind,number,50-w/2,at,w,h,dye)
        if(!collared)return cloth
        // Signature tiles use the full figure's units. Anchor the collar
        // and garment on the same chest joint used by tailored clothing.
        return puppet.move('translate(50 64) scale(1.5625 1.21951219512) translate(-50 -39)',
          cloth+neckline(kind,number,w,h,skinFilter,f.frame,at))
      },
      get train(){
        return !hem&&bottom===5?couture.lower(bottom,tailored?f.hem:color,tint,staff,true):''
      },
      get hem(){
        if(leg)return fitWaist(groupTone(leg(59,71.75)))
        if(trousers)return fitWaist(tile('lower',bottom,35.4,59,29.2,12.75,trim,0,.25))
        if(!hem&&bottom>0)return fitWaist(couture.lower(bottom,tailored?f.hem:color,tint,staff))
        const i=bottomId>=0?bottomId:-1-bottomId
        const [w,h]=bottomId>=0?
          [[60,51],[55,32],[53,30],[56,42],[55,40],[56,47],[59,45],[51,35],[45,26]][i]:
          [[31,20],[51,32],null,[43,25],[34,19],[51,42],null,[53,36],[52,50]][i]
        const cloth=tile(bottomId>=0?'skirts':'lower',i,50-w/2,57,w,h,trim)
        return hem?cloth:fitWaist(cloth)
      },
      // 在接缝处多留两到三像素，肘膝弯曲时仍然相互覆盖。
      // When both feet are holding still there is no knee hinge to
      // cover. Retain pockets and folds as a single, unbroken painting.
      standingPants:()=>fitWaist(leg?groupTone(leg(59,110)):tile('lower',bottom,35.4,59,29.2,51,trim)),
      thigh:side=>pant(67,93.2,side),
      calf:side=>pant(88.7,110,side),
      get sleeve(){return tile('sleeves',sleeve,32.8,40,10.8,32,dye)},
      gesture(part){
        const wide=sleeve===3||sleeve>=6
        if(part==='shoulder')return tile('sleeves',sleeve,31,56.5,14,18.9,dye,0,.61)
        if(part==='cuff')return tile('sleeves',sleeve,wide?31.5:32,58.1,wide?13:12,13.4,dye,.478,1)
        const glove=top&&['gpt','qwen','kimi'].includes(id)
        const wave=part==='palm',i=part==='cup'?2:(glove?3:0)+Number(wave)
        return tile('hands',i,wave?33.6:34.8,69.6,wave?8.8:6.3,wave?11:9,glove?'':skinFilter)
      },
      get hold(){return tile('hands',2,17.6,88,8.3,10.8,skinFilter)},
      bag(index){return tile('wings',index+5,49,81,24,index===3?24:18)}
    }
  }
  const api={wardrobe,designs}
  if(typeof module==='object')module.exports=api
  else root.BayAtelier=api
})(globalThis)
