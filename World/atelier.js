// 透明原画裁片。统一用 1254 方图的像素记边界，骨骼里的点和尺寸使用人偶的 100 × 122 坐标。
(function(root){
  'use strict'
  const couture=typeof module==='object'?require('./couture.js'):root.BayCouture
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
  function tint(index,source){
    if(index==null)return ''
    if(index===6)return 'grayscale(.83) brightness(.8)'
    return 'hue-rotate('+n(hues[index]-source)+'deg)'
  }
  let serial=0
  function tile(sheet,i,x,y,w,h,filter='',from=0,to=1,left=0,right=1){
    const [a,b,c,d]=sheets[sheet][i]
    const box=[a+(c-a)*left,b+(d-b)*from,(c-a)*(right-left),(d-b)*(to-from)].map(n)
    const [u,v,dx,dy]=box,clip='bay-paint-'+(++serial)+'-piece'
    const svg='<g data-piece="'+sheet+'-'+i+'" transform="translate('+n(x)+' '+n(y)+') scale('+(w/dx)+' '+(h/dy)+') translate('+(-u)+' '+(-v)+')">'+
      '<defs><clipPath id="'+clip+'"><rect x="'+u+'" y="'+v+'" width="'+dx+'" height="'+dy+'"/></clipPath></defs>'+
      '<image clip-path="url(#'+clip+')" href="wear-'+sheet+'.png" width="1254" height="1254"/></g>'
    return filter?'<g style="filter:'+filter+'">'+svg+'</g>':svg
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
  function wardrobe({id,model=id,set,coat,bottom,shoes,f,uniform,tailored,color,skin,rearHair,ornament}){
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
      tint(tailored?f.hem:color,f.frame&&bottom===2?24:[23,345,69,231,137,239,215,346][Math.max(0,bottom)])
    const leather=sole?'':tint(tailored?f.sole:color,[20,244,216,43,353][foot])
    const skinFilter=['','sepia(.23) saturate(1.55) brightness(.93)','sepia(.48) saturate(1.8) brightness(.82)','sepia(.68) saturate(2.25) brightness(.62)','sepia(.69) saturate(2.1) brightness(.45)'][skin]||''
    const custom=top?null:couture.jacket(number,natural?null:tailored?f.dye:color,tint,skinFilter,f.frame)
    const groupTone=part=>'<g style="filter:'+trim+'">'+part+'</g>'
    const leg=couture.trousers(bottom,f.frame)
    const step=i=>couture.stride(foot,i,leather,trousers)
    function pant(y,end,side=0){
      if(leg)return groupTone(leg(y,end,side))
      const half=side===1?.5:0
      return tile('lower',bottom,side?50:35.4,y,14.6,end-y,trim,(y-59)/51,(end-59)/51,half,half+.5)
    }
    return {
      // 借用原型只继承背饰和后发，专属衣裙与鞋履仍按本人衣柜处理。
      back:back(model),custom,step,trousers,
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
        const h=kind==='jackets'?25:([0,4,5,6,7,8,11].includes(number)?31:28)
        return tile(kind,number,50-w/2,38,w,h,dye)
      },
      get hem(){
        if(leg)return groupTone(leg(59,71.75))
        if(trousers)return tile('lower',bottom,35.4,59,29.2,12.75,trim,0,.25)
        if(!hem&&bottom>0)return couture.lower(bottom,tailored?f.hem:color,tint,staff)
        const i=bottomId>=0?bottomId:-1-bottomId
        const [w,h]=bottomId>=0?
          [[60,51],[55,32],[53,30],[56,42],[55,40],[56,47],[59,45],[51,35],[45,26]][i]:
          [[31,20],[51,32],null,[43,25],[34,19],[51,42],null,[53,36],[52,50]][i]
        return tile(bottomId>=0?'skirts':'lower',i,50-w/2,57,w,h,trim)
      },
      // 在接缝处多留两到三像素，肘膝弯曲时仍然相互覆盖。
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
