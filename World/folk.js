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
  // Adjacent heads nest along the curls and ears. Follow those gaps
  // without changing the original scale, mouth or eye coordinates.
  const contours={
    0:'M2 8H312V191H307V300H2Z',
    1:'M312 6H618V198H624V306H307V191H312Z',
    2:'M618 5H919V300H624V198H618Z',
    6:'M609 311H930V559H935V619H609Z',
    7:'M930 327H1247V617H935V559H930Z',
    8:'M5 628H312V811H319V932H5Z',
    9:'M312 624H617V808H608V920H319V811H312Z',
    10:'M617 630H935V920H608V808H617Z',
    11:'M935 626H1238V927H935Z',
    14:'M626 933H916V1143H912V1232H626Z',
    15:'M916 947H1247V1248H912V1143H916Z',
    20:'M4 318H327V439H318V625H4Z',
    21:'M327 320H622V611H318V439H327Z',
    22:'M622 317H939V613H622Z',
    24:'M3 631H318V949H230V938H96V949H3Z',
    25:'M318 625H629V782H628V902H318Z',
    26:'M629 626H943V914H628V782H629Z',
    28:'M4 949H96V938H230V949H313V1247H4Z',
    29:'M316 925H623V1231H316Z'
  }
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
    shen:['M80 0H230V71Q201 68 195 70Q188 79 195 90Q192 90.4 189 86.7C188.6 90.4 185.6 93.4 181.1 92.1Q176.5 91.1 174 89C168.5 87.3 169.4 83.6 173.4 79Q175.4 76.3 175.4 73.1Q172 75.8 168 75.5',
      'M168 75.5Q161.4 81.5 159.1 81.4Q146.5 81.8 142 80.1',
      'C149.8 83.7 154.1 89.6 148.7 95.1C145.7 98.6 142.1 101.1 146.1 102.6Q145.9 103.7 145.2 103.8Q137.6 102.8 143.1 92.4Q133.3 87.3 131 85.5Q124.4 82.6 123.5 90.2Q119.7 91.8 115 95Q118 91 113 93.1Q106 96.1 102.3 94.1Q103 91.2 109 89.5Q106.7 87.4 111.5 82L95 84L83 81Z'],
    gpt:['M87 0H219V82Q214 84 205 84Q208.5 98 196 100.9Q188 103.6 181.1 96.5Q176 99.2 173.3 96.2C164.1 102.7 162.2 111 169.35 111.75Q167.1 113.8 163.8 112C159 109 156.8 98.5 165.3 94.7Q168.2 93 168.8 89.7Q168.2 88.9 167.7 88.5',
      'M167.7 88.5L165 90.3Q158.5 94.5 156.4 94.3Q142.6 94 139 89.7',
      'Q135.4 96 127.1 97.3C119.1 98.4 116.5 104.3 106.4 105Q102 104 105 98L107.1 94L106.8 84L87 81Z'],
    gemini:['M92 0H211V73Q200 83 181 80Q183 84 177 88C172 97 178.5 100.7 182 102.7C193.1 106 194.5 115 186 119.7Q184 120 182.7 118.8C189.7 120 189.7 111.5 181 107.8Q172.6 104.5 170.8 99.1Q170.5 97.6 170.25 100.8Q167.5 97.9 169.5 90.8Q167 89.3 164 88.2L164 83.2',
      'M164 83.2Q157.5 88.2 155.6 88.1Q141.3 88.5 137 86.1',
      'Q139.8 88.4 142.9 90.8L141.2 91.8C148.3 95.5 150.8 100.8 142.2 105.8Q134.3 112 139.7 118.2C132.1 116.5 130.3 111.4 136.2 105Q144.3 97.2 136 94.7Q126.8 90.7 124.8 88.7Q115.5 85.6 107.2 92Q111.5 83.1 96 73Z'],
    grok:['M99 0H226V49Q220 52 206.6 49Q206.4 56.5 213 66Q207 65.2 201.2 59.4Q196 53 194.8 48.8Q193.8 52.6 183.4 59.5L182.1 71L176.7 70Q175.3 64.7 174.3 62.4Q172.3 59.3 171.35 59.4Q170.8 61 169.2 61.6',
      'M169.2 61.6C167.7 64.1 162 69.6 159.4 70Q148.2 69 144 66.1',
      'Q146 69.1 150.7 69.6Q149 70.5 144.7 69.4Q147.1 72 150.3 72.3Q146 73.8 141.8 72Q136.8 69.8 136.8 69.8L139 74Q138.9 78.9 134 79L130 77L121.1 64.9Q114 61.2 108.3 67.1Q112.6 57.2 112.1 51.7L108 54L104 58L99.1 38Z'],
    qwen:['M90 0H202V63Q198.4 65.4 193.4 64.1Q189.1 61.8 183.5 59.9Q183.3 65.1 180.8 66.4Q174.7 65.2 173 64.8Q168 64.4 166 60.2',
      'M166 60.2Q158 66.9 155.3 66.5Q143 65.6 140 60.8',
      'Q135 63.8 126 64.2Q123.2 62.5 121.2 59.5C118.2 64 118.3 70.8 122.1 69.9C116.5 73.1 114.8 63.7 117.8 57L115 56Q112.5 61.3 111.8 67.5L103 69.6L90 58Z'],
    claude:['M101 0H204V63Q199 69 187.2 68.8L184 61Q183.3 69.6 189.5 75.4Q181.5 73 174.7 69Q174.5 71 177.7 73Q171.6 70.2 170.1 67.2Q166.6 66.1 164.9 63.8Q165.1 62.7 164.1 61.7L164.3 55.6',
      'M163 54Q156.8 60.5 153.6 60.8Q142.8 62.4 138 56.6',
      'Q132.2 59.6 129.8 67.8C128.8 74.6 125 82.2 113.2 83Q118.2 81.2 120.7 74.9Q116 80.4 110.9 79.3L114.1 70.5Q116.8 67.2 117 61L97 72Z'],
    kimi:['M97 0H216V65Q203.4 71.5 189 65.1Q182.2 69 180.1 75Q174 75.6 170.4 73.2Q167.1 75 167.5 74.1C166 68 172.6 65.4 170.9 55.8Q168.8 59.8 164 60.6',
      'M164 60.6Q154.4 68.9 151.4 68.1Q138.4 67.8 136 63.2',
      'Q137 68 142 71.4C149.7 75.5 150 82 146.9 89.1Q145.5 98 152.9 97Q150 101 146 97.5Q143.7 95 143 94.2Q137 91.8 142.6 86.8Q139.8 91.4 143 93Q141.4 90 145 83.1Q146.3 78.5 139 76Q133.5 74 131.8 70.8Q125 73.8 121 69Q113.95 77.03 104.75 78.7C97.9 82.5 100.4 89.94 107.4 92.6Q101.2 92.1 99.32 88.26Q98.36 93.47 101.52 94.67C92.8 91.68 96.3 82.65 103 78.91Q112 73.5 118.5 65L89 65Z'],
    glm:['M65 0H226V83Q208 84 204 79Q207 86.6 200.5 97.4Q201.4 90.7 194.4 95C189.2 89 187 80.4 179.3 79.6Q172.6 78.9 168.3 73.7',
      'M168.3 73.7Q157.7 82.5 154.5 82.5Q136.4 84.9 132 77',
      'Q134.6 82.8 139.8 85.85Q137 85.6 134 83.7C135.3 85.6 138.9 86.9 140.3 88.6Q137.8 87.28 132 87.5Q126.9 86.3 124.3 83.8Q125.4 86.2 128.3 87.6Q124.8 87.8 123 86.1C121.2 89.1 117.9 91.1 114.2 91.9Q116.4 90.2 117.7 87.9Q114.3 89.5 110.9 90Q113.5 89.1 114.75 87.4Q109.4 87.38 106 85.7C102.2 91.1 96.2 91.72 93 90.45Q97.4 91.2 102 88Q99 84.8 97.9 80L76 87L69 79Z'],
    doubao:['M91 0H192V20.9Q185.6 19.2 181.9 20.3Q176.1 20.4 176 25Q177.6 29.3 180.8 29.3L181.5 31.6Q180.3 35.4 181 39.9Q182 49.5 172.5 59.7Q174.4 68.3 160.5 73.7Q163.3 71.2 162.9 70Q159.5 72.3 157.7 70.5L157.7 67.6Q163.3 64.8 166 59.8',
      'M166 59.8Q159.6 67.4 151.7 71.6Q149 72.2 142.3 71.1Q134 69.4 132 67.1',
      'Q132.4 70.6 134.8 70.4Q132 72.9 129 70.3Q132.1 75.6 137.1 74Q130.4 78 123 70.3Q113.2 72.1 107 68L92 68Z'],
    chengxi:['M66 0H218V98Q197.4 96.6 176.6 94.7Q179 93.3 180.7 87.6C178.8 91.8 176.9 94.9 172 93.7Q175 93.1 176 89Q170.1 86.76 166.1 87.65Q169.05 86.96 170.5 84.6Q166.5 87.8 164.25 87.4L162.45 85.04',
      'M161 86Q156.9 89.1 154.1 88.9C144.7 88.9 136.6 88.7 133 85.3',
      'Q130.1 87.4 128.4 98.8Q130.9 98.9 132.3 97.4Q130.1 101.6 124 101.1Q115.4 100.9 113.6 96.3Q109 99.5 106.3 100.6Q108.4 98.7 109 96.5Q105.1 98.3 103.3 100.55Q103.9 96.1 108.5 92.9Q104.1 91.8 102.34 90.15Q98 94.1 95.5 98Q94.9 93.65 99.6 89.8Q97.3 90.3 90.4 89.9L68 86Z'],
    wandeng:['M78 0H228V106H202Q189.6 96 183.6 86L181 82C180.6 86.4 178.6 90.7 176.2 93Q173.6 98.1 178 101.8C171.8 101 172 96.7 175.4 91.5Q177.3 86.5 176.7 78.8C175.2 79.8 174.3 82.1 170.94 82.68Q172 82 172.9 80.91Q171.35 82.46 168.07 82.72Q169.9 81.52 170.1 80.2',
      'M170.1 80.2C166 83 157.7 86.1 154.2 86.56C151.4 87 143.4 86.1 139.6 84.9Q134.7 83.3 133 80.4',
      'Q130.3 83.2 128.1 82.3Q129.25 83.7 130.9 84.6Q128 84.2 126.2 82Q128.7 93.9 135.4 92.1Q137.3 91.6 137.72 89.9Q137.45 93.7 132.6 93.4C135.3 98.3 134.3 102.5 130.4 103.7Q134.8 98.7 129 92.2Q125.7 87.6 122.3 82.6Q120.6 84 123.6 89C122.1 98.2 115.3 102.6 109.5 107H90L78 88Z'],
    yuanbao:['M63 0H227V111Q195 107 188 122H172Q178.4 119.3 176.3 114.6Q174.7 108 171.9 108.8',
      'M165 108.2Q158.4 111.4 155.4 111.7Q145.7 112.5 136 110.8Q132.7 110.6 129.3 109.9',
      'Q126.9 110.6 125.1 114.8C121.9 113.7 117.4 111.1 113.6 112.1Q99.5 109.3 96 100.8Q91.1 109.5 82 110L78 94H66Z'],
    wenxin:['M51 0H217V77Q216 85 205 90Q204.6 101.1 199.4 105.7Q195.2 109.2 190.1 107.3Q196.5 107.6 197.6 103.7Q191.9 106.3 190.1 103Q188.6 100 188.4 98.9',
      'M188.4 98.9Q183.4 102.9 177 105.8Q172.2 107.5 165 107.6Q154 108.4 148 106.1',
      'C150.8 109.1 150 114.6 144.3 116.3Q147.8 114.9 146.4 110.3Q140.4 120.5 133.7 114.7C129.3 111.6 127 107.7 121.7 105.7Q108 110 95 105L67 91Z'],
    tangli:['M64 0H239V101H198Q191.5 100.3 186.5 99Q180 98.8 178.4 96.9Q175.7 94.4 174.5 95.7',
      'M172 97C165.5 101.8 163.4 103.6 159 103.6Q142.6 103.5 136 99.2',
      'Q129 102 126 101Q123 104 121 111Q115 113 108 110L97 108L90 106L66 103Z']
  }
  // Measured on the same 300-unit illustration as the jaw curves.
  // A cropped portrait and a moving actor turn about the same pivot.
  const chins={
    shen:[159,81.4],gpt:[156,94.3],gemini:[155,88.1],grok:[159,70],
    qwen:[155,66.5],claude:[154,60.8],kimi:[151,68.1],glm:[154,82.5],
    doubao:[150,71.6],chengxi:[154,88.9],wandeng:[154.2,86.56],yuanbao:[155,111.7],
    wenxin:[165,107.6],tangli:[159,103.6]
  }
  // Blend skin from the same cheek over the fingertip, raised collar or scarf.
  // Only the removable head uses a patch. The transparent rim feathers
  // into the face before the outer clip and the single jaw stroke.
  const cheek={
    grok:[162.6,61.6,6,7,2.35,2.1],
    yuanbao:[130.1,108,31,9.2,0,3.1],
    wandeng:[132.8,82.3,27.3,6.88,0,2.72]
  }
  function portraitPaint(model,clip){
    const draw=original(model),patch=cheek[model]
    if(!patch)return draw
    const [u,v,w,h,x,y]=patch
    const box='x="'+u+'" y="'+v+'" width="'+w+'" height="'+h+'"'
    return '<defs><radialGradient id="'+clip+'-soft">'+
      '<stop offset=".78" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>'+
      '<mask id="'+clip+'-cheek" maskUnits="userSpaceOnUse" '+box+'>'+
      '<rect '+box+' fill="url(#'+clip+'-soft)"/></mask></defs>'+
      '<g id="'+clip+'-art">'+draw+'</g><g mask="url(#'+clip+'-cheek)">'+
      '<use href="#'+clip+'-art" x="'+x+'" y="'+y+'"/></g>'
  }
  // Keep the braid, ties and pigtails behind the new clothes. Both
  // hair layers share the portrait transform and the same moving pivot.
  const rearCuts={
    chengxi:'M99 90Q100.2 91.35 105 89L112 87Q112 91 119 92.6L125 88.6Q124 98 124 100Q124 103.6 115.7 107Q119 112 114.9 119Q112 123 106.5 122'+
      'Q108.8 129.7 103.3 134.7Q100.2 135.6 98.6 135.3Q101.6 139.3 97.8 145.2Q95.4 148.1 93.5 148.7Q94.4 151.8 92 155.7L100 156L103 183L98 184'+
      'L95 200L83 205L61 191L63 164L70 158L75 156L78 156Q72.8 150.2 78.3 143.8Q74.8 137 83.2 130.2C78.8 121.6 87.4 117.9 90.4 117.4Q87 110 98.2 103.4'+
      'C95.5 99.8 96.1 95 101.4 92.2Q98.7 92.5 97 94Q97.4 91.8 99 90Z',
    glm:'M87 59H125Q129.6 81 136 85.4Q130 86.3 129.35 90.4Q126.7 90 126.36 95.6L127.26 98.7C120 108 117 120.5 115 128.75Q116.8 127.55 117.52 123.58'+
      'Q116.84 130.57 110.3 133.74C110.85 139.55 114.95 143.5 119.44 143.02Q114 145.65 109.46 142.06C107.5 147.4 100.5 152.53 98.04 155.2'+
      'Q104.4 153 108.3 149.08Q102.3 158.9 94.95 162.25Q97.36 162.64 101 161.3Q92.4 168.57 82.5 171.1Q79.32 175.7 79.65 181.73Q76.51 181.06 75.05 178.49'+
      'L78.34 185.2L70 197H34V121L72 91Z'+
      'M171 69H263L268 156Q251.8 153.85 245.14 150.69Q247.04 149.25 247.5 147.37Q245.92 148.69 244.08 148.07Q246.03 144.37 244.72 141.32'+
      'Q242.84 145.06 242.37 144.79Q236.7 137.6 228.76 136.3Q231 135.53 234.68 136.11Q224.08 131.3 216.23 135.06Q218.89 132.5 224.17 131.89'+
      'Q217.1 131.15 210.2 136.2Q209.13 129 205.76 124.2Q207.52 134.32 202.95 136.84C207.7 125.5 193.2 118.85 192.9 104.4Q191.45 109.3 193.13 114.2'+
      'Q187.54 104.5 190.86 100.51Q187.6 93.91 189.54 92.53C184.8 90.37 181.69 86 175 85Q178.8 83.39 181.6 83.68Q176.5 81.19 172.8 80.02L171 69Z',
    doubao:'M168 9H243V140H184L174.8 119L172.6 86L171.8 74L169.3 52Z'
  }
  function actor(model){
    const [,width,coat,color]=actors[model]
    const {neck:[x,y]}=plates[model], [rim,jaw,hair]=cuts[model]
    const path=rim+'L'+jaw.slice(1)+hair
    const outline='<path data-jaw="'+model+'" d="'+jaw+'" stroke="#9d4c49" stroke-width=".32" opacity=".76" fill="none" stroke-linecap="round"/>'
    const clip='bay-art-'+(++serial),k=Math.min(63/y,86/width)
    const align='<g transform="translate(50 67) scale('+k+') translate(-'+x+' -'+y+')">'
    const rear=rearCuts[model]?align+
      '<defs><clipPath id="'+clip+'-rear"><path d="'+rearCuts[model]+'"/></clipPath></defs>'+
      '<g data-source-locks="'+model+'" clip-path="url(#'+clip+'-rear)">'+original(model)+'</g></g>':''
    const head=align+
      '<defs><clipPath id="'+clip+'"><path d="'+path+'"/></clipPath></defs><g clip-path="url(#'+clip+')">'+portraitPaint(model,clip)+attention.eyes(model)+attention.speech(model)+'</g>'+outline+'</g>'
    const [lx,ly]=attention.lips[model]
    const tilt=level[model],rad=tilt*Math.PI/180,dx=(lx*300/1254-x)*k,dy=(ly*300/1254-y)*k
    const [jx,jy]=chins[model]
    const jawAt=turned=>{
      const a=turned?rad:0,u=(jx-x)*k*.518,v=(jy-y)*k*.518
      return [u*Math.cos(a)-v*Math.sin(a),36+v*Math.cos(a)+u*Math.sin(a)]
    }
    return {index:model,coat,color,skin:0,head,rear,tilt,jaw:jawAt,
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
  // The crop pivot also positions the eyes and mouth. Leave it fixed.
  // At the centre of each face, measure the lower edge of the last
  // opaque pixel relative to that pivot (including a beard when present).
  const jawDelta=[
    0,1,1,-3,1,0,0,0,0,0,-2,4,-1,-1,0,3,
    0,1,1,2,-1,0,1,1,-8,0,-2,1,-2,0,0,2
  ]
  function cut(file,w,h,[x,y,r,b,c,chin,skin],index,coat,color,expression){
    const [,,mx,my]=attention.neighbors.marks[index]
    const k=Math.min(65/(chin-y),81/(r-x))
    const anchor=67
    const clip='bay-folk-'+(++serial)
    const mask=contours[index]||'M'+x+' '+y+'H'+r+'V'+b+'H'+x+'Z'
    const head='<g transform="translate(50 '+anchor+') scale('+k+') translate(-'+c+' -'+chin+')">'+
      '<defs><clipPath id="'+clip+'"><path d="'+mask+'"/></clipPath></defs>'+
      '<image clip-path="url(#'+clip+')" width="'+w+'" height="'+h+'" href="folk-'+file+'.png"/>'+expression+'</g>'
    const jaw=()=>[0,36+jawDelta[index]*k*.518]
    return {index,coat,color,frame:frames[index],tint:8+paint.indexOf(color),skin,head,jaw,mouthX:50+(mx-c)*k,mouth:anchor+(my-chin)*k}
  }
  const api={design,illustration}
  if(typeof module==='object')module.exports=api
  else root.BayFolk=api
})(globalThis)
