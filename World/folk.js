// 头像原稿不含肩颈。每格记录裁切边界与下巴，眼睛和嘴共用 attention.js 的原图坐标。
(function(root){
  'use strict'
  // 左、上、右、下、脸中心、下巴、肤色。透明边缘按每个发型单独定位。
  const harbor=[
    [2,8,309,300,163,296,0],[310,6,619,306,467,291,0],[623,5,919,300,773,297,1],[923,25,1247,308,1086,298,1],
    [2,326,320,615,170,606,0],[321,307,608,619,467,614,1],[609,311,933,619,761,612,0],[930,327,1247,617,1075,612,2],
    [5,628,320,928,164,908,0],[312,624,613,920,473,909,1],[607,630,934,920,771,908,0],[935,626,1238,927,1084,915,1],
    [3,931,307,1254,171,1227,0],[309,931,624,1246,472,1228,1],[626,933,917,1232,773,1226,1],[918,947,1247,1248,1082,1220,0]
  ]
  const hills=[
    [10,12,320,308,173,302,1],[327,11,633,307,483,288,0],[643,16,920,300,781,294,1],[946,12,1254,307,1083,295,3],
    [4,318,322,630,169,603,0],[317,320,629,611,478,603,1],[622,317,939,613,776,602,0],[938,313,1254,606,1095,603,1],
    [3,631,318,947,172,899,0],[318,626,627,902,480,898,0],[631,626,943,914,790,898,3],[941,623,1254,905,1100,899,0],
    [4,936,313,1247,167,1201,0],[321,925,621,1231,478,1206,0],[624,917,933,1211,782,1206,1],[934,927,1254,1246,1097,1201,0]
  ]
  const paint=['#b34639','#2c816b','#405e9d','#99496c','#865034','#70578d','#307b93',
    '#a9692e','#39547b','#a65476','#438078','#793e52','#936847','#444069']
  const uniforms=[0,1,2,3,1,0,1,2,1,0,3,2,3,0,2,1,2,3,2,0,1,3,1,0]
  const tint=[0,1,2,4,6,0,11,8,1,4,5,2,11,7,6,0,1,5,8,0,1,6,11,7]
  // 对齐原稿的肩宽和衣领。脸型固定，衣服颜色、购买的单品和上班穿的制服仍按个人选择。
  const frames=[2,0,2,0,0,1,0,1,0,1,0,1,0,2,1,0,1,0,1,1,0,0,0,2,0,2,0,2,0,0,2,0]
  // 原立绘统一放入 300×300 取景框。脸中线、头像宽度、外套和主色。
  // 头像裁片和全身动作共用 plates.js 的颈根。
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
  // The full-body cut includes the painted neck and the top of the
  // original outfit. A detached face needs a smaller cut through the ink
  // under the jaw. Work in the same 300-unit source coordinates as the
  // eyes and mouth, before turning the head around its existing pivot.
  const cuts={
    shen:['M80 0H224V76L196 70L189 82L194 92Q180 99 178 77',
      'M168 75.5Q161.4 81.5 159.1 81.4Q146.5 81.8 142 80.1',
      'Q151.8 87 150.8 94.6L144 104.8Q137 102 141.5 95L143 93Q129 87 111 80L95 87L83 81Z'],
    gpt:['M87 0H219V84L205 86Q210 97 191 101Q177 95 165 90',
      'M165 90Q158.5 94.5 156.4 94.3Q142.6 94 139 89.7',
      'Q131 91 123 102L110 106L94 95Z'],
    gemini:['M92 0H211V73L190 71L170 95',
      'M164 83.2Q157.5 88.2 155.6 88.1Q141.3 88.5 137 86.1',
      'L147 96L140 103L137 99L139 94L117 81L96 73Z'],
    grok:['M103 0H226V54L192 55L181 73',
      'M171 62Q161.3 70.1 159.3 70Q147.8 69 144 66.1',
      'Q140 67 136 68L124 76L114 53L103 45Z'],
    qwen:['M90 0H200V59L183 51L175 68',
      'M166 60.2Q158 66.9 155.3 66.5Q143 65.6 140 60.8',
      'L137 64L123 67L115 56L97 68Z'],
    claude:['M101 0H204V63L177 54L172 66L165 61',
      'M163 54Q156.8 60.5 153.6 60.8Q142.8 62.4 138 56.6',
      'Q133 60 131 69L114 81L117 61L97 72Z'],
    kimi:['M97 0H212V61L194 62L184 78L176 62',
      'M164 60.6Q154.4 68.9 151.4 68.1Q138.4 67.8 136 63.2',
      'Q138 73 142 79L119 65L92 81Z'],
    glm:['M65 0H220V81L198 76L194 88L178 78L170 78',
      'M166 73.6Q156.5 82.5 154.5 82.5Q136.4 84.9 132 77',
      'L116 85L96 68L70 56Z'],
    doubao:['M91 0H205V58L181 50L173 69',
      'M166 59.8Q159.6 67.4 151.7 71.6Q149 72.2 142.3 71.1Q134 69.4 132 67.1',
      'L125 65L114 72L92 62Z'],
    chengxi:['M69 0H216V100L186 89L173 88L176 78.6',
      'M161 86Q156.9 89.1 154.1 88.9C144.7 88.9 136.6 88.7 133 85.3',
      'Q130 88 128 99L118 104L115 95L91 96L70 82Z'],
    wandeng:['M87 0H225V97L190 98L176 82L177 71Q170 79 162 83',
      'M162 83Q154.9 86.4 152.2 86Q141 84.1 137 83.6Q134 82.8 133 80.4',
      'Q127 81 126 81L122 94L99 104L89 91Z'],
    yuanbao:['M63 0H227V106L202 110L191 122L177 116L175 109',
      'M165 108.2Q157 112.1 155.4 111.7Q143.3 108.3 136 110.8',
      'Q123 108 108 116L88 112L83 111L77.8 95.4L70 95.4Z'],
    wenxin:['M51 0H218V94L197 93L193 104L184 100.2',
      'M177 105.8Q171.4 107.9 165 107.6Q154 108.4 148 106.1',
      'L135 119L122 102L92 103L67 91Z'],
    tangli:['M67 0H235V107L190 101L178 96',
      'M172 97Q163.5 103.2 161 103.5Q141 104.5 136 99.2',
      'Q129 102 126 101Q123 104 121 111Q115 113 108 110L97 108L90 106L66 103Z']
  }
  function actor(model){
    const [,width,coat,color]=actors[model]
    const {neck:[x,y]}=plates[model], [rim,jaw,hair]=cuts[model]
    const path=rim+'L'+jaw.slice(1)+hair
    const outline='<path data-jaw="'+model+'" d="'+jaw+'" stroke="#9d4c49" stroke-width=".32" opacity=".76" fill="none" stroke-linecap="round"/>'
    const clip='bay-art-'+(++serial),k=Math.min(63/y,86/width)
    const head='<g transform="translate(50 67) scale('+k+') translate(-'+x+' -'+y+')">'+
      '<defs><clipPath id="'+clip+'"><path d="'+path+'"/></clipPath></defs><g clip-path="url(#'+clip+')">'+original(model)+attention.eyes(model)+attention.speech(model)+'</g>'+outline+'</g>'
    const [lx,ly]=attention.lips[model]
    const tilt=level[model],rad=tilt*Math.PI/180,dx=(lx*300/1254-x)*k,dy=(ly*300/1254-y)*k
    return {index:model,coat,color,skin:0,head,tilt,
      mouth:67+dy*Math.cos(rad)+dx*Math.sin(rad),mouthX:50+dx*Math.cos(rad)-dy*Math.sin(rad)}
  }
  function design(p,animate=true){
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
    const seed=match[1]==='city'?32+n%9781:index
    const expression=animate?attention.resident(index,seed):''
    return local?cut('harbor',1247,1261,harbor[index],index,coat,paint[color],expression):
      cut('hills',1254,1254,hills[index%16],index,coat,paint[color],expression)
  }
  function cut(file,w,h,[x,y,r,b,c,chin,skin],index,coat,color,expression){
    const [,,mx,my]=attention.neighbors.marks[index]
    const k=Math.min(65/(chin-y),81/(r-x))
    const anchor=67
    const clip='bay-folk-'+(++serial)
    const head='<g transform="translate(50 '+anchor+') scale('+k+') translate(-'+c+' -'+chin+')">'+
      '<defs><clipPath id="'+clip+'"><rect x="'+x+'" y="'+y+'" width="'+(r-x)+'" height="'+(b-y)+'"/></clipPath></defs>'+
      '<image clip-path="url(#'+clip+')" width="'+w+'" height="'+h+'" href="folk-'+file+'.png"/>'+expression+'</g>'
    return {index,coat,color,frame:frames[index],tint:8+paint.indexOf(color),skin,head,mouthX:50+(mx-c)*k,mouth:anchor+(my-chin)*k}
  }
  const api={design,illustration}
  if(typeof module==='object')module.exports=api
  else root.BayFolk=api
})(globalThis)
