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
  // 原立绘统一放入 300×300 取景框，等比缩放、顶端对齐。记录脸中线、下巴、嘴、头像宽度、
  // 外套、主色与发梢轮廓。动作时仅剪出同一张原画里可独立转动的头部，不带上坐姿和手中物品。
  const actors={
    gpt:[151,95,85,125,3,'#ded6ef','M84 0H222V81L207 84L213 97L189 90L184 103L180 91L174 108L167 93L169 89Q147 102 132 87L123 103L108 89L95 90L87 80Z'],
    shen:[154,82,72,123,3,'#28365d','M87 0H220V62L200 63L210 89L185 79L179 91L173 86L170 75Q154 89 132 78L148 93L141 102L128 87L114 82L96 88L84 73Z'],
    gemini:[151,89,79,127,3,'#41437a','M90 0H226V63L219 76L193 73L185 88L173 79Q146 98 126 82L131 98L119 88L105 91L96 74L64 100V54H90Z'],
    grok:[158,70,63,117,3,'#702637','M92 0H224V55L191 56L185 76L178 64L167 63Q153 77 139 65L122 77L113 58L88 53Z'],
    qwen:[151,67,58,106,3,'#515994','M92 0H205V57L198 73L175 68L168 62Q159 73 146 65L134 64L113 70L104 68L94 59Z'],
    claude:[148,62,54,97,3,'#ab643c','M96 0H204V65L187 62L180 75L168 58Q148 71 130 56L125 71L112 80L116 65L88 76Z'],
    kimi:[149,69,63,106,3,'#343356','M99 0H208V67L190 62L184 79L173 65Q149 75 137 67L136 78L121 71L99 80Z'],
    glm:[152,83,75,146,3,'#3d3546','M61 0H224V84L201 76L191 88L170 76Q151 90 128 78L124 89L110 76L100 92L82 67L47 64Z'],
    doubao:[145,72,63,100,0,'#977bdf','M81 0H215V47L195 54L185 76L177 62Q151 80 131 67L120 72L99 70L71 59Z'],
    yuanbao:[151,112,99,158,1,'#296247','M60 0H240V116L210 112L187 128L180 107Q152 119 127 107L115 125L103 113L83 124L70 96Z'],
    wenxin:[165,108,99,159,3,'#b33235','M50 0H224V95L212 89L198 112L186 103Q152 115 139 99L118 126L99 112L70 123L54 99Z'],
    chengxi:[149,90,82,124,2,'#2a5673','M60 0H222V104L187 96L173 105L172 85Q147 95 134 86L125 105L98 90L65 87Z'],
    tangli:[155,103,91,149,1,'#b9482c','M64 0H242V106L189 101L183 94Q157 110 133 98L115 110L58 108Z'],
    wandeng:[152,85,79,116,3,'#543556','M77 0H226V105L189 99L182 81Q153 88 121 82L116 97L91 105Z']
  }
  const original=id=>'<image width="300" height="300" preserveAspectRatio="xMidYMin meet" href="'+id+'_idle.png"/>'
  function illustration(id,bust=false){
    if(!Object.hasOwn(actors,id))return ''
    const [x,,,width]=actors[id]
    const box=bust?[x-width/2,0,width,width].join(' '):'0 0 300 300'
    return '<svg class="originalArt" data-original="'+id+'" viewBox="'+box+'" aria-hidden="true">'+original(id)+'</svg>'
  }
  let serial=0
  function actor(model){
    const [x,y,mouth,width,coat,color,path]=actors[model]
    const clip='bay-art-'+(++serial),k=Math.min(60/y,82/width)
    const head='<g transform="translate(50 67) scale('+k+') translate(-'+x+' -'+y+')">'+
      '<defs><clipPath id="'+clip+'"><path d="'+path+'"/></clipPath></defs><g clip-path="url(#'+clip+')">'+original(model)+'</g></g>'
    return {index:model,coat,color,skin:0,head,mouth:67+(mouth-y)*k}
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
    const k=Math.min(66/(chin-y),80/(r-x))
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
