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
  const actors={
    shen:[0,16,317,329,171,282,255,0,1,'#394472'],
    gpt:[318,10,620,327,477,281,254,0,3,'#dfdcf3'],
    yuanbao:[625,31,944,311,784,286,260,0,1,'#28563b'],
    wenxin:[952,1,1257,325,1103,287,260,0,3,'#a23731'],
    gemini:[0,330,314,633,168,581,555,0,3,'#4447a2'],
    claude:[314,334,627,632,480,579,553,0,1,'#c4532a'],
    qwen:[626,324,929,643,801,575,550,0,3,'#4552a0'],
    grok:[934,335,1261,636,1106,580,555,0,3,'#6a243b'],
    kimi:[2,644,314,936,176,889,861,0,1,'#34346f'],
    glm:[319,626,614,936,470,896,868,0,1,'#30263f'],
    doubao:[618,650,960,940,794,892,866,0,0,'#936ce1'],
    chengxi:[961,648,1261,922,1113,892,866,0,2,'#28597a'],
    tangli:[6,940,313,1235,172,1197,1171,0,1,'#b44524'],
    wandeng:[321,942,618,1237,480,1197,1170,0,2,'#492944']
  }
  let serial=0
  function design(p){
    const model=p.companion?.model||p.id
    if(typeof model==='string'&&Object.hasOwn(actors,model)){
      const row=actors[model]
      return cut('stars',1261,1247,row,model,row[8],row[9])
    }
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
    return {index,coat,color,skin,head,mouth:anchor+(mouth-chin)*k}
  }
  // 工装跟随躯干。围裙和工牌位于双臂、餐具和货物后面，抬手时不会穿出袖子。
  function uniform(id,b,c){
    const {p,o,l,lin,pair}=b
    const ink='#522b39',gold='#f4b14b',cream='#fff2d1',wine='#a53632'
    if(['npc0','npc1','npc2','supply2'].includes(id)){
      l('M41 66L50 79L59 66','#27485a',2)
      p('M44 77H56V86H44Z',cream,ink,.65)
      l('M45 78H55','#21786a',2)
      o(47.4,82,1.6,1.8,gold)
      l('M50 81H54M50 83H53',ink,.72)
      return
    }
    const coffee=id==='npc3'||id==='npc4',cook=['npc5','npc6','npc7','npc13','npc15','npc19'].includes(id)
    const maker=['npc9','npc11','npc16','supply0'].includes(id)
    if(!coffee&&!cook&&!maker)return
    const paper=lin(30,94,68,97,'#b77c69','#f2d4ad',cream,'#fff9ef','#f5deb5','#c88768')
    const leather=lin(34,91,66,76,'#602d2c','#96462e','#b56838','#773d28')
    const cloth=maker?leather:paper
    p('M34 67L40 65L43 73H57L60 65L66 67L63 82L71 101Q50 106 29 101L37 82Z',cloth,ink,.83)
    p('M35 82Q49 85 65 82L67 87H33Z',coffee?'#39664e':c.deep,ink,.57)
    pair(()=>{
      o(39,72,1.1,1.1,gold,ink,.42)
      l('M38 89L35 99',maker?'#c8946c':'#d3aa8a',.74)
    })
    l('M32 99Q50 103 68 99',maker?gold:c.base,1.13)
    if(cook){
      p('M36 65Q50 70 64 65L57 74L53 73L56 82L49 79L44 82L47 73L43 74Z',wine,ink,.7)
      l('M39 67L50 73L61 67','#ff8157',1.35)
      o(50,73,2.7,2.3,'#e95835',ink,.48)
      for(const y of [78,90,95])pair(()=>o(41,y,1,1.18,c.deep))
    }else if(coffee){
      o(50,91,4.7,3.7,'#733c2b')
      l('M51 87Q47 89 50 91T49 95',cream,.95)
      l('M45 76H55M47 78H53','#ad7045',1.3)
    }else{
      l('M45 96L44 85',ink,2.6)
      l('M41 86L48 85','#a8c3d8',3.3)
      p('M38 90H61L60 97Q49 101 39 97Z',leather,ink,.8)
      l('M50 91V98M39 92H59',gold,.61)
    }
  }
  const api={design,uniform}
  if(typeof module==='object')module.exports=api
  else root.BayFolk=api
})(globalThis)
