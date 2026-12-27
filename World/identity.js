// 可公开的着装信息和立绘代号。模型、文件路径与连接凭据都不进入角色身份。
(function(root){
  'use strict'
  const catalog=typeof module==='object'?require('./catalog.js'):root.BayCatalog
  const models=Object.keys(catalog.profiles)
  const marks=['gull','wheat','star','moon','leaf','shell']
  const titles=['海鸥','麦穗','星灯','新月','嫩叶','贝壳']
  const colors=['#177b78','#b8442b','#6d468e','#325592','#a63465','#835519']
  const names=['松绿','朱红','葡萄紫','航海蓝','莓果粉','琥珀棕']
  const motifs=[
    'M-10 -4 Q-4 -5 0 0 Q5 -6 10 -4 L4 1 0 6 -5 1Z',
    'M-4 9 L-3 4 Q-10 0 -7 -5 Q-1 -2 -2 3 L1 -1 Q-2 -7 4 -10 Q7 -4 3 -1 L1 2 Q5 -1 9 1 Q6 6 0 5 L-2 9Z',
    'M0 -10 3 -3 10 -3 5 2 6 9 0 6 -6 9 -5 2 -10 -3 -3 -3Z',
    'M4 -9 A10 10 0 1 0 9 4 Q-4 6 4 -9Z',
    'M-8 6 Q-10 -6 9 -9 Q10 7 -5 8 L4 -4Z',
    'M-3 8 Q-14 -2 -7 -5 Q-4 -10 0 -7 Q4 -10 7 -5 Q14 -2 3 8Z'
  ]
  // 发型、发色、瞳形、配饰和外套。借用同一形象时保留发色，徽记和衣色按来宾另配。
  const designs={
    shen:[1,4,0,0,1,'#335d85'],grok:[0,0,0,0,3,'#453454'],qwen:[1,5,2,0,2,'#615d9b'],
    gemini:[2,5,1,3,3,'#a279b3'],claude:[1,2,0,0,0,'#bd7055'],gpt:[1,5,0,0,2,'#cabfdc'],
    kimi:[1,5,0,0,2,'#b4accb'],glm:[3,1,0,1,1,'#643d39'],doubao:[2,1,1,0,0,'#a95f42'],
    chengxi:[1,4,0,0,2,'#376478'],tangli:[3,1,2,2,0,'#994928'],wandeng:[2,0,0,1,3,'#432a4e'],
    custom:[1,0,0,0,1,'#434359']
  }
  const validModel=id=>typeof id==='string'&&(id==='custom'||models.includes(id))
  const native=id=>catalog.arrivals.some(p=>p.id===id)
  const valid=c=>c&&validModel(c.model)&&Number.isInteger(c.color)&&c.color>=0&&c.color<colors.length&&marks.includes(c.mark)&&
    (c.hairColor===undefined||c.model==='custom'&&typeof c.hairColor==='string'&&/^#[0-9a-f]{6}$/i.test(c.hairColor))
  const signature=c=>c.color+'/'+c.mark
  const title=c=>names[c.color]+' · '+titles[marks.indexOf(c.mark)]
  function pin(c,x=77,y=26,r=13){
    if(!valid(c))return ''
    return '<g data-pin="'+c.mark+'" transform="translate('+x+' '+y+') scale('+r/13+')">'+
      '<circle r="13" fill="'+colors[c.color]+'" stroke="#fff5d5" stroke-width="2"/>'+
      '<path d="'+motifs[marks.indexOf(c.mark)]+'" fill="#fff3bd"/></g>'
  }
  function appearance(model){
    if(!validModel(model))throw Error('形象代号无效')
    const [hair,color,eye,extra,coat]=designs[model]
    return {look:{shape:0,hair,skin:0,color,eye,brow:1,mouth:model==='tangli'?2:0,extra,gap:3,height:3},coat}
  }
  function local(p){
    const model=p.model||p.id
    if(!native(model)||p.picture)return null
    const i=['chengxi','tangli','wandeng'].indexOf(model)
    const c={model,color:i,mark:marks[i]}
    if(p.custom){c.color=(i+1+(p.tint||0)%5)%6;c.mark=marks[i+3]}
    return {...appearance(model),id:p.id,companion:c}
  }
  function style(c){
    if(!valid(c))return null
    const i=marks.indexOf(c.mark),coat=colors[c.color],hair=c.hairColor||designs[c.model][5]
    const silk=['#8ce4cf','#ffefc4','#ffc14e','#9ad7ff','#ffcdc0','#ffe496'][c.color]
    const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>'
    let back='',top='',front=''
    if(c.model==='tangli'){
      for(const flip of [1,-1])top+='<g transform="translate('+(flip>0?0:100)+' 0) scale('+flip+' 1)">'+
        path('M14 29Q4 12 16 2Q29 3 36 16Z',hair)+path('M16 20Q12 12 18 8L26 15Z','#ffe6bd')+'</g>'
      back=path('M37 97C-2 118 -6 56 12 64Q24 65 20 76Q13 87 35 82Z','#bf5425')+
        path('M3 78L20 75L19 81L4 86ZM8 95L24 84L28 87L16 101Z','#743323')
      front=path('M39 76L50 82L61 76L67 96Q50 102 33 96Z','#fff0c5')+path('M38 85H61V95H38Z',coat)
    }else if(c.model==='chengxi'){
      back=path('M17 43L1 32L6 54L21 57ZM83 43L99 32L94 54L79 57Z','#9bd6e5')
      top=[56,65,74,83].map((y,j)=>'<ellipse cx="'+(17-j)+'" cy="'+y+'" rx="'+(9-j)+'" ry="8" fill="'+hair+'" stroke="#9edfd8" stroke-width="1"/>').join('')+
        path('M10 89L21 89L13 101Z','#87e1d7')
      front=path('M27 73L33 61H67L76 78L61 73L50 87Z','#31436b')+path('M35 68H65L49 83Z','#fff3d0')
    }else if(c.model==='wandeng'){
      front=path('M53 69H68L71 98L61 96Z',silk)+path('M40 81H53V84H40ZM40 89H53V92H40Z','#eab16d')
      top='<path d="M82 26V43" stroke="#ffcf56" stroke-width="1.8"/><circle cx="82" cy="43" r="3" fill="#ffd553"/>'
    }
    const scarf=path('M30 64Q50 71 70 64L68 72Q50 79 32 72Z',silk)
    return {back,top:top+pin(c,75,21,i===1?11:12),front:front+scarf,coat,hair}
  }
  const api={models,colors,marks,names,titles,native,valid,validModel,signature,appearance,style,pin,title,local}
  if(typeof module==='object')module.exports=api
  else root.BayIdentity=api
})(globalThis)
