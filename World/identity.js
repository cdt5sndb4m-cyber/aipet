// 可公开的着装信息和立绘代号。模型、文件路径与连接凭据都不进入角色身份。
(function(root){
  'use strict'
  const catalog=typeof module==='object'?require('./catalog.js'):root.BayCatalog
  const models=Object.keys(catalog.profiles)
  const key=s=>s.normalize('NFKC').toLowerCase().replace(/[ ·]/g,'')
  const aliases=new Map()
  for(const [id,p] of Object.entries(catalog.stars))
    for(const name of [id,p.tag,p.label,...(p.aliases||[])])aliases.set(key(name),id)
  const resolve=s=>typeof s==='string'?aliases.get(key(s))??s:s
  const locals=[...catalog.arrivals,...catalog.correspondents].map(p=>p.id)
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
    shen:[1,4,0,0,1,'#384678'],grok:[2,0,0,0,3,'#ddd5d1'],qwen:[1,5,2,0,2,'#425d9b'],
    gemini:[2,5,1,3,3,'#a279b3'],claude:[1,2,0,0,0,'#bd7055'],gpt:[1,5,0,0,2,'#cabfdc'],
    kimi:[1,5,0,0,2,'#b4accb'],glm:[1,0,0,0,1,'#282437'],doubao:[2,5,1,0,0,'#7756a7'],
    yuanbao:[0,3,1,0,1,'#e9a13c'],wenxin:[1,0,0,0,3,'#302740'],
    chengxi:[1,4,0,0,2,'#376478'],tangli:[3,1,2,2,0,'#994928'],wandeng:[2,0,0,1,3,'#432a4e'],
    custom:[1,0,0,0,1,'#434359']
  }
  const validModel=id=>typeof id==='string'&&(id==='custom'||models.includes(id))
  const native=id=>locals.includes(id)
  const valid=c=>c&&validModel(c.model)&&Number.isInteger(c.color)&&c.color>=0&&c.color<colors.length&&marks.includes(c.mark)&&
    (c.hairColor===undefined||c.model==='custom'&&typeof c.hairColor==='string'&&/^#[0-9a-f]{6}$/i.test(c.hairColor))
  const signature=c=>c.color+'/'+c.mark
  const title=c=>names[c.color]+' · '+titles[marks.indexOf(c.mark)]
  function pin(c,x=77,y=26,r=13){
    if(!valid(c))return ''
    return '<g data-pin="'+c.mark+'" transform="translate('+x+' '+y+') scale('+r/13+')">'+
      '<circle cy="1" r="13.6" fill="#533842" opacity=".68"/>'+
      '<circle r="13" fill="'+colors[c.color]+'" stroke="#e2ad64" stroke-width="1.8"/>'+
      '<circle r="11.6" fill="none" stroke="#fff2ce" stroke-width=".8"/>'+
      '<path d="'+motifs[marks.indexOf(c.mark)]+'" fill="#fff3bd" stroke="#a05634" stroke-width=".65"/>'+
      '<path d="M-11 -1A11 11 0 0 1 3 -10Q-6 -6 -11 -1" fill="#fff9e7" opacity=".66"/></g>'
  }
  function appearance(model){
    if(!validModel(model))throw Error('形象代号无效')
    const [hair,color,eye,extra,coat]=designs[model]
    return {look:{shape:0,hair,skin:0,color,eye,brow:1,mouth:['tangli','yuanbao'].includes(model)?2:0,extra,gap:3,height:3},coat}
  }
  function local(p){
    const model=p.model||p.id
    const sister=catalog.sisters.find(r=>r.id===p.id)
    if(sister&&!p.custom&&!p.picture){
      const green=p.id==='qianqian'
      return {id:p.id,coat:3,look:{shape:0,hair:green?0:2,skin:0,color:green?4:3,eye:0,brow:1,mouth:green?0:2,extra:0,gap:3,height:3}}
    }
    if(!p.custom&&!p.picture&&catalog.ids.includes(p.id))
      return {...appearance(model),id:p.id}
    if(p.custom&&!p.picture&&catalog.ids.includes(model))return {...appearance(model),id:p.id,companion:{model,color:(p.tint||0)%6,mark:'shell'}}
    if(!native(model)||p.picture)return null
    const i=locals.indexOf(model)
    const c={model,color:[0,1,2,0,1][i],mark:marks[i]}
    if(p.custom){c.color=(c.color+1+(p.tint||0)%5)%6;c.mark=marks[(i+3)%marks.length]}
    return {...appearance(model),id:p.id,companion:c}
  }
  function style(c){
    if(!valid(c))return null
    const i=marks.indexOf(c.mark),coat=colors[c.color],hair=c.hairColor||designs[c.model][5]
    const silk=['#8ce4cf','#ffefc4','#ffc14e','#9ad7ff','#ffcdc0','#ffe496'][c.color]
    const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>'
    let back='',top='',front=''
    if(c.model==='shen'){
      back=path('M69 96Q90 81 87 66L74 53Q86 49 91 56L99 41Q105 64 94 68Q96 87 77 101Z','#36497c')+
        path('M6 37L20 32L17 49Q7 51 0 40ZM94 37L80 32L83 49Q93 51 100 40Z',hair)
      top=path('M20 15Q17 6 28 7Q35 -2 42 4Q51 -2 59 4Q71 2 72 9L77 13Q48 3 20 18Z','#fffaf7')
      front=path('M37 80H63L68 97H32Z','#fffafa')
    }else if(c.model==='gpt'||c.model==='wenxin'){
      const dragon=c.model==='gpt'
      for(const side of ['','translate(100 0) scale(-1 1)']){
        back+='<g transform="'+side+'">'+path(dragon?'M31 73Q14 55 1 85Q8 79 15 93Q19 84 32 94Z':'M35 80Q13 64 3 67L12 76L5 74Q13 89 32 92Z',dragon?'#c1afe3':'#ffece0')+'</g>'
        if(dragon)top+='<g transform="'+side+'"><path d="M22 18Q11 9 24 0Q22 7 34 13Z" stroke="#9789ad" fill="#f8f3ff"/></g>'
      }
      if(!dragon)top=path('M21 22Q5 22 1 10L18 15L9 4Q23 6 29 19Z','#fff5e7')+path('M17 19L30 14L31 19L18 24Z','#ca3424')
    }else if(c.model==='yuanbao'){
      back=path('M68 95Q86 88 83 69Q79 50 94 52Q106 56 97 80Q91 96 72 101Z',hair)+path('M84 68Q77 52 94 52L97 65Z','#fff1dc')
      top=path('M11 28L14 1L37 14ZM65 14L86 1L91 31Z',hair)+path('M16 19L17 7L27 14ZM76 14L83 7L85 18Z','#ffd1bc')
      front=path('M28 71L66 93L63 97L25 74Z','#65311e')+path('M49 84L75 89L72 101L46 96Z','#9b4b23')
    }else if(c.model==='tangli'){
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
    return {back,costume:front,top:top+pin(c,75,21,i===1?11:12),front:front+scarf,coat,hair}
  }
  const api={models,colors,marks,names,titles,native,valid,validModel,signature,appearance,style,pin,title,local,resolve,aliases}
  if(typeof module==='object')module.exports=api
  else root.BayIdentity=api
})(globalThis)
