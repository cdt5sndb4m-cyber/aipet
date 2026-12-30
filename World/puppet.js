// 立绘的透明像素、发丝、手指、裙褶和鞋尖沿用同一张原稿。
// 所有旋转都在原稿的局部坐标计算，最后统一放入街景的 100 × 122 画框。
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {plates}=node?require('./plates.js'):root.BayPlates
  const attention=node?require('./attention.js'):root.BayAttention
  let serial=0
  const group=(tag,body)=>'<g '+tag+'>'+body+'</g>'
  const move=(transform,body)=>group('transform="'+transform+'"',body)
  const bounds='M-5 -5H1260V1260H-5Z'
  const windowAt=(y,end)=>'M-2 '+y+'H1256V'+end+'H-2Z'
  const pin=(name,[x,y],body,cls='')=>group('data-bone="'+name+'" style="transform-origin:'+x+'px '+y+'px"'+(cls?' class="'+cls+'"':''),body)
  // 排除区用独立的反选路径。两个手臂在胸前相遇时，重叠处不会变回可见。
  function clip(shape,body,exclude=false){
    const id='bay-paint-'+(++serial)+'-outline'
    return '<defs><clipPath id="'+id+'"><path clip-rule="evenodd" d="'+(exclude?bounds:'')+shape+'"/></clipPath></defs>'+
      group('clip-path="url(#'+id+')"',body)
  }
  const image=(file,size=300)=>'<image href="'+file+'.png" width="'+size+'" height="'+size+'"/>'
  const omit=(body,paths)=>paths.reduce((piece,path)=>clip(path,piece,true),body)
  function limb(src,[x,y,u,v,path],side,origin,scale=1){
    const section=(top,bottom)=>clip(path,clip(windowAt(top,bottom),src))
    // 膝盖和鞋口两侧都留余边。只有鞋尖露出的长裙仍然按脚踝转动。
    const foot=group('class="figure-foot"',section(v-4*scale,1255))
    const ankle=pin('ankle',[u,v],foot,'bay-ankle')
    const shin=pin('knee',[x,y],section(y-4*scale,v+3*scale)+ankle,'bay-shin')
    return pin('hip',origin,section(-1,y+4*scale)+shin,'bay-leg-'+side)
  }
  function arm(src,[x,y,u,v,path],scale=1,[lift,curl]=[],round=false){
    const turn=(angle,cx,cy,part)=>angle?move('rotate('+angle+' '+cx+' '+cy+')',part):part
    const piece=(a,b)=>clip(path,clip(windowAt(a,b),typeof src==='function'?src():src))
    // Wide diagonal sleeves meet on a rounded overlap. The corner of
    // a horizontal cut would stick out beyond the elbow when it bends.
    function cap(side,part){
      if(!round)return part
      const back=v-side*48,tip=v+side*16
      return clip('M'+(u-88)+' '+back+'Q'+u+' '+(tip+48*side)+' '+(u+88)+' '+back+
        'V'+(side>0?-1:1255)+'H'+(u-88)+'Z',part)
    }
    const overlap=(round?4:3)*scale
    const elbow=pin('elbow',[u,v],cap(-1,piece(v-overlap,1255)),'bay-elbow')
    const upper=cap(1,piece(-1,v+overlap))+turn(curl,u,v,elbow)
    return turn(lift,x,y,pin('shoulder',[x,y],upper))
  }
  // 正面与背面有不同的覆盖顺序。后腿穿过前腿的部分用同色衬片向膝后延长。
  const crossing={
    gpt:'M144 201L148 207L143 222L137 243L131 235Z',
    shen:'M141 209L154 211L145 239L134 236Z',
    gemini:'M144 187L157 189L143 218L135 213Z',
    grok:'M157 171L173 171L151 230L139 227Z',
    qwen:'M156 182L161 201L145 229L136 222Z',
    kimi:'M145 204L154 206L140 234L130 233Z',
    glm:'M144 208L156 210L142 234L130 234Z',
    doubao:'M128 171L150 177L134 224L125 222Z'
  }
  const stockings={gpt:'#d7a59e',shen:'#d59790',gemini:'#de9c98',grok:'#44303a',qwen:'#373043',kimi:'#d7b9ba',glm:'#d9bfc1',doubao:'#d9a193'}
  function bind(id,ornament){
    const p=plates[id],src=image(id+'_idle'),[,y]=p.waist
    const cuts=[p.head,...p.arms.map(a=>a[4])]
    const seam=windowAt(-1,y+1)
    const upper=clip(seam,omit(src,cuts))
    const lower=lowerBody(id,false)
    const head=pin('neck',p.neck,group('class="figure-head"',clip(p.head,src+attention.eyes(id)+attention.speech(id))+ornament))
    const arms=p.arms.map(a=>arm(src,a))
    const bodice=group('class="figure-chest"',upper+head+arms.join(''))
    const figure=lower+pin('spine',p.waist,bodice)
    return move('translate(50 1) scale(.393) translate(-150 0)',group('data-painting="'+id+'"',figure))
  }
  // 把衣摆从披发、道具与伸出的手中分开。同一组裁片可以配商店上装、工作动作或坐姿。
  const outline={
    gpt:'M130 137H162L169 158L170 169Q195 177 203 167L212 201L260 232V300H56V218L98 209L122 170Z',
    shen:'M145 128L174 126L188 141L226 193L247 227V300H45V199L92 155L115 148Z',
    gemini:'M141 128L168 129L196 155L212 158L237 198L226 228V300H83V191L110 158L130 151Z',
    grok:'M138 115H175L177 128L194 134L225 183V300H128L121 221L106 134Z',
    qwen:'M143 120L172 120L196 152L224 191V300H68V186L95 151L123 141Z',
    claude:'M141 106L172 105L185 119L194 154L235 226V300H64V184L121 145L122 121Z',
    kimi:'M147 115L169 115L182 137L218 177L258 216V300H52V219L75 164L103 142L127 145Z',
    glm:'M147 132L169 133L180 153L218 219V300H59V187L114 152Z',
    doubao:'M114 127L161 122L177 162L232 200V300H64V185L98 155Z',
    yuanbao:'M129 166L170 166L197 195L195 220L162 230V300H68V211L126 192Z',
    wenxin:'M137 159H203L236 224L217 300H47L91 237L112 179Z',
    chengxi:'M140 158L181 158L215 211V300H91V207L106 194L126 175Z',
    tangli:'M110 157H187L196 198L214 243V300H61V219L89 192Z',
    wandeng:'M115 162H190L205 264V300H85V237Z'
  }
  const fill=(d,c)=>'<path fill="'+c+'" d="'+d+'"/>'
  // 每张原画最后一层布料的下缘。鞋抬起后不留下鞋底或袜缘的细线。
  const ends={gpt:285,shen:230,gemini:223,grok:261,qwen:249,claude:275,kimi:274,glm:239,
    doubao:238,yuanbao:230,wenxin:291,chengxi:221,tangli:262,wandeng:248}
  function lowerBody(id,separate,seated=false){
    const p=plates[id],src=image(id+'_idle'),[x,y]=p.waist
    const skirt=omit(clip(windowAt(y-1,ends[id]),src),[...p.arms.map(a=>a[4]),...p.legs.map(l=>l[4])])
    const [a,b,color]=p.lining
    const lining=p.legs.map((l,i)=>{
      const edge=i?b:a
      if(l[1]>=edge+10||['wenxin','wandeng','tangli'].includes(id))return ''
      return clip(l[4],fill(windowAt(130,edge),color))
    }).join('')
    const legs=p.legs.map((l,i)=>limb(src,l,i?'b':'a',[x+(i?9:-9),y+12]))
    const under=crossing[id]?fill(crossing[id],stockings[id]):''
    const apron=separate?clip(outline[id],skirt):skirt
    const folds=pin('skirt',p.waist,lining+apron)
    const body=folds+under+legs.join('')
    if(!separate)return body
    const rise=seated?73:57,scale=(119-rise)/(300-y)
    return move('translate(50 '+rise+') scale('+Math.min(.43,62/(300-y))+' '+scale+') translate(-'+x+' -'+y+')',
      group('data-painting="'+id+'" data-lower-original="'+id+'"',body))
  }
  const api={clip,omit,windowAt,move,pin,arm,limb,group,image,bind,lowerBody,plates}
  if(node)module.exports=api
  else root.BayPuppet=api
})(globalThis)
