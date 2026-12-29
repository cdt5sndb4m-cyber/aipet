// 头像原稿不含肩颈。每格记录边界、下巴和嘴的位置，给等车、说话和进食共用。
(function(root){
  'use strict'
  // 左、上、右、下、脸中心、下巴、嘴高、肤色。透明边缘按每个发型单独定位。
  const harbor=[
    [2,8,309,300,163,296,261,0],[310,6,619,306,467,291,256,0],[623,5,919,300,773,297,256,1],[923,25,1247,308,1086,298,261,1],
    [2,326,320,615,170,606,570,0],[321,307,608,619,467,614,566,1],[609,311,933,619,761,612,570,0],[930,327,1247,617,1075,612,564,2],
    [5,628,320,928,164,908,873,0],[312,624,613,920,473,909,870,1],[607,630,934,920,771,908,870,0],[935,626,1238,927,1084,915,867,1],
    [3,931,307,1254,171,1227,1190,0],[309,931,624,1246,472,1228,1190,1],[626,933,917,1232,773,1226,1188,1],[918,947,1247,1248,1082,1220,1184,0]
  ]
  const hills=[
    [10,12,320,308,173,302,250,1],[327,11,633,307,483,288,252,0],[643,16,920,300,781,294,249,1],[946,12,1254,307,1083,295,252,3],
    [4,318,322,630,169,603,567,0],[317,320,629,611,478,603,567,1],[622,317,939,613,776,602,566,0],[938,313,1254,606,1095,603,566,1],
    [3,631,318,947,172,899,859,0],[318,626,627,902,480,898,862,0],[631,626,943,914,790,898,861,3],[941,623,1254,905,1100,899,862,0],
    [4,936,313,1247,167,1201,1166,0],[321,925,621,1231,478,1206,1169,0],[624,917,933,1211,782,1206,1166,1],[934,927,1254,1246,1097,1201,1166,0]
  ]
  const paint=['#b34639','#2c816b','#405e9d','#99496c','#865034','#70578d','#307b93',
    '#a9692e','#39547b','#a65476','#438078','#793e52','#936847','#444069']
  const uniforms=[0,1,2,3,1,0,1,2,1,0,3,2,3,0,2,1,2,3,2,0,1,3,1,0]
  const tint=[0,1,2,4,6,0,11,8,1,4,5,2,11,7,6,0,1,5,8,0,1,6,11,7]
  // 原立绘统一放入 300×300 取景框。脸中线、头像宽度、外套和主色。
  // 头像裁片和全身动作共用 plates.js 的下颌轮廓与颈根。
  const actors={
    gpt:[151,125,3,'#ded6ef'],
    shen:[154,123,3,'#28365d'],
    gemini:[151,127,3,'#41437a'],
    grok:[158,117,3,'#702637'],
    qwen:[151,106,3,'#515994'],
    claude:[148,97,3,'#ab643c'],
    kimi:[149,106,3,'#343356'],
    glm:[152,146,3,'#3d3546'],
    doubao:[145,100,0,'#977bdf'],
    yuanbao:[151,158,1,'#296247'],
    wenxin:[165,159,3,'#b33235'],
    chengxi:[149,124,2,'#2a5673'],
    tangli:[155,149,1,'#b9482c'],
    wandeng:[152,116,3,'#543556']
  }
  // A detached head no longer has the original contrapposto beneath it.
  // Leave a few degrees of expression, and rotate around the neck attachment.
  const level={shen:18,gpt:12,gemini:16,grok:14,qwen:16,claude:15,kimi:12,
    glm:15,doubao:10,yuanbao:9,wenxin:14,chengxi:12,tangli:14,wandeng:9}
  const plates=typeof module==='object'?require('./plates.js').plates:root.BayPlates.plates
  const attention=typeof module==='object'?require('./attention.js'):root.BayAttention
  const original=id=>'<image width="300" height="300" preserveAspectRatio="xMidYMin meet" href="'+id+'_idle.png"/>'
  function illustration(id,bust=false){
    if(!Object.hasOwn(actors,id))return ''
    const [x,width]=actors[id]
    const box=bust?[x-width/2,0,width,width].join(' '):'0 0 300 300'
    return '<svg class="originalArt" data-original="'+id+'" viewBox="'+box+'" aria-hidden="true">'+original(id)+'</svg>'
  }
  let serial=0
  function actor(model){
    const [,width,coat,color]=actors[model]
    const {neck:[x,y],head:path}=plates[model]
    const clip='bay-art-'+(++serial),k=Math.min(63/y,86/width)
    const head='<g transform="translate(50 67) scale('+k+') translate(-'+x+' -'+y+')">'+
      '<defs><clipPath id="'+clip+'"><path d="'+path+'"/></clipPath></defs><g clip-path="url(#'+clip+')">'+original(model)+attention.eyes(model)+attention.speech(model)+'</g></g>'
    const [lx,ly]=attention.lips[model]
    const tilt=level[model],rad=tilt*Math.PI/180,dx=(lx*300/1254-x)*k,dy=(ly*300/1254-y)*k
    return {index:model,coat,color,skin:0,head,tilt,
      mouth:67+dy*Math.cos(rad)+dx*Math.sin(rad),mouthX:50+dx*Math.cos(rad)-dy*Math.sin(rad)}
  }
  function design(p){
    const model=p.companion?.model||p.id
    if(typeof model==='string'&&Object.hasOwn(actors,model))return actor(model)
    if(p.companion)return
    const match=/^(npc|supply|city)(\d+)$/.exec(p.id)
    if(!match)return
    const n=Number(match[2])
    if(!Number.isSafeInteger(n))return
    let index,coat,color
    if(match[1]==='city'){
      // 每 32 人轮换一次配装，街区边界不重置。一座城市内没有两套相同的搭配。
      const group=Math.floor(n/32)
      index=(n%32*13+group*7)%32
      coat=((uniforms[index]??index)+group)%4
      color=(Math.floor(group/4)+index*3)%paint.length
    }else{
      if(n>=(match[1]==='npc'?20:4))return
      index=n+(match[1]==='npc'?0:20)
      coat=uniforms[index];color=tint[index]
    }
    const local=index<16
    return local?cut('harbor',1247,1261,harbor[index],index,coat,paint[color]):
      cut('hills',1254,1254,hills[index%16],index,coat,paint[color])
  }
  function cut(file,w,h,[x,y,r,b,c,chin,mouth,skin],index,coat,color){
    const k=Math.min(65/(chin-y),81/(r-x))
    const anchor=67
    const clip='bay-folk-'+(++serial)
    const head='<g transform="translate(50 '+anchor+') scale('+k+') translate(-'+c+' -'+chin+')">'+
      '<defs><clipPath id="'+clip+'"><rect x="'+x+'" y="'+y+'" width="'+(r-x)+'" height="'+(b-y)+'"/></clipPath></defs>'+
      '<image clip-path="url(#'+clip+')" width="'+w+'" height="'+h+'" href="folk-'+file+'.png"/></g>'
    return {index,coat,color,tint:8+paint.indexOf(color),skin,head,mouth:anchor+(mouth-chin)*k}
  }
  const api={design,illustration}
  if(typeof module==='object')module.exports=api
  else root.BayFolk=api
})(globalThis)
