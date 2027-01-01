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
  function clip(shape,body,exclude=false,scaleY=1){
    const id='bay-paint-'+(++serial)+'-outline'
    const bleed=scaleY!==1?' transform="scale(1 '+scaleY+')"':''
    return '<defs><clipPath id="'+id+'"><path clip-rule="evenodd"'+bleed+' d="'+(exclude?bounds:'')+shape+'"/></clipPath></defs>'+
      group('clip-path="url(#'+id+')"',body)
  }
  const image=(file,size=300)=>'<image href="'+file+'.png" width="'+size+'" height="'+size+'"/>'
  const omit=(body,paths)=>paths.reduce((piece,path)=>clip(path,piece,true),body)
  function limb(src,[x,y,u,v,path],side,origin,scale=1,overlap=''){
    const section=(top,bottom)=>clip(path,clip(windowAt(top,bottom),src))
    // 膝盖和鞋口两侧都留余边。只有鞋尖露出的长裙仍然按脚踝转动。
    const foot=group('class="figure-foot"',section(v-4*scale,1255))
    const ankle=pin('ankle',[u,v],foot,'bay-ankle')
    // Two units on both sides cover the 9-degree bend with room for
    // antialiasing without a square tab on the outer side of a stocking.
    const shin=pin('knee',[x,y],section(y-2*scale,v+3*scale)+ankle,'bay-shin')
    return pin('hip',origin,overlap+section(-1,y+2*scale)+shin,'bay-leg-'+side)
  }
  // Fade one piece into the next inside an overlap. Keep the rest of
  // the painting (and its original outline) opaque on the solid side.
  function fold([x,y,width,height],clear,solid,body){
    const id='bay-paint-'+(++serial)+'-fold'
    const box=' x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'"'
    const fade='<linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="'+clear+'" y2="'+solid+'">'+
      '<stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>'
    return '<defs>'+fade+'<mask id="'+id+'-edge" maskUnits="userSpaceOnUse"'+box+'>'+
      '<rect'+box+' fill="url(#'+id+')"/></mask></defs>'+group('mask="url(#'+id+'-edge)"',body)
  }
  function arm(src,[x,y,u,v,path],scale=1,[lift,curl]=[],radius=0){
    const turn=(angle,cx,cy,part)=>angle?move('rotate('+angle+' '+cx+' '+cy+')',part):part
    const piece=(a,b)=>clip(path,clip(windowAt(a,b),typeof src==='function'?src():src))
    // Wide diagonal sleeves meet on a rounded overlap. The corner of
    // a horizontal cut would stick out beyond the elbow when it bends.
    function cap(part){
      if(!radius)return part
      const l=u-radius,r=u+radius
      const roundEnd='M'+(u-130)+' -1H'+(u+130)+'V'+(v-17)+'H'+(r+10)+
        'C'+(r-4)+' '+(v-17)+' '+(r+6)+' '+(v+13)+' '+u+' '+(v+13)+
        'S'+(l+4)+' '+(v-17)+' '+(l-10)+' '+(v-17)+'H'+(u-130)+'Z'
      return clip(roundEnd,part)
    }
    const overlap=(radius?7:3)*scale
    const cuff=piece(v-overlap,1255)
    const blend=radius?fold([u-160,v-overlap,320,248],v-overlap,v-3,cuff):cuff
    const elbow=pin('elbow',[u,v],blend,'bay-elbow')
    const upper=cap(piece(-1,v+overlap))+turn(curl,u,v,elbow)
    return turn(lift,x,y,pin('shoulder',[x,y],upper))
  }
  // 正面与背面有不同的覆盖顺序。后腿穿过前腿的部分用同色衬片向膝后延长。
  const crossing={
    shen:'M141 209L154 211L145 239L134 236Z',
    qwen:'M156 182L161 201L145 229L136 222Z'
  }
  const stockings={shen:'#d59790',qwen:'#373043'}
  // Both costume atlases have their own scales. Work in the actor's
  // coordinates, then project only the finished curves onto the source.
  // The outfit owns the lower seam. The jaw owns the top and its shadow.
  function throat(edge,x,y,sx,sy,at,frame,jaw=[0,36]){
    const [a,b,lip,c,d]=edge
    const n=v=>+v.toFixed(3)
    const X=u=>n(x+u/sx),Y=v=>n(y+(v-at)/sy)
    const [offset,chin]=jaw,mid=Math.max(-.68,Math.min(.68,offset*.55))
    const wide=frame===1?2.62:frame===2?2.35:2.16
    const l=mid-wide,r=mid+wide
    const seam='M'+a+' '+b+lip+'L'+c+' '+d
    const side=(v,sign)=>{
      const neck=sign>0?r:l
      const start=at+(v-y)*sy
      const arc=Math.min(start-.2,chin+.58)
      return [X(neck+sign*.07),Y(start-.34),X(neck-sign*.46),Y(arc),X(neck+sign*.52),Y(chin-2.95)]
    }
    const right=side(d,1),left=side(b,-1)
    const path=seam+'C'+right.join(' ')+'H'+left[4]+'C'+
      [left[2],left[3],left[0],left[1],a,b].join(' ')+'Z'
    const id='bay-throat-'+(++serial)
    // The throat stays with the collar. Only the soft cast shadow follows
    // the jaw. Map it back to figure space so speech, walking and a bite
    // share the exact pivot and the keyframes of the visible head.
    const glow='<defs><linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="'+X(mid)+'" y1="'+Y(chin-1.2)+
      '" x2="'+X(mid-.5)+'" y2="'+Y(chin+4.2)+'">'+
      '<stop stop-color="#e89882"/><stop offset=".48" stop-color="#ffc5a9"/>'+
      '<stop offset=".82" stop-color="#ffdfc9"/><stop offset="1" stop-color="#ffe7d6"/></linearGradient>'+
      '<linearGradient id="'+id+'-round" gradientUnits="userSpaceOnUse" x1="'+X(l-.55)+'" x2="'+X(r+.55)+'">'+
      '<stop stop-color="#a04d4866"/><stop offset=".23" stop-color="#fff2d91a"/>'+
      '<stop offset=".43" stop-color="#fff6dc40"/><stop offset=".72" stop-color="#ac47500d"/>'+
      '<stop offset="1" stop-color="#99424b63"/></linearGradient>'+
      '<radialGradient id="'+id+'-shade"><stop stop-color="#842c3f" stop-opacity=".63"/>'+
      '<stop offset=".42" stop-color="#a13947" stop-opacity=".46"/>'+
      '<stop offset=".73" stop-color="#c15552" stop-opacity=".16"/>'+
      '<stop offset="1" stop-color="#e97d68" stop-opacity="0"/></radialGradient></defs>'
    const shadow='<ellipse cx="'+n(50+mid+.22)+'" cy="'+n(chin-1.23)+'" rx="'+n(wide+2.36)+
      '" ry="3.39" fill="url(#'+id+'-shade)"/>'
    const pivot='translate('+x+' '+n(y)+') scale('+1/sx+' '+1/sy+') translate(-50 '+-at+')'
    const shade=move(pivot,group('class="bay-head bay-glance" data-jaw-shadow=""',shadow))
    // A narrow contact shadow follows the fabric, not the nodding chin.
    // Keep the entire stroke on the skin side of the opening.
    const contact='<path data-rim-shadow="" d="'+seam+'" fill="none" stroke="#823736" stroke-width="'+n(.62/sy)+
      '" stroke-linejoin="round" opacity=".17"/>'
    const fill='<path d="'+path+'" fill="url(#'+id+')"/><path d="'+path+'" fill="url(#'+id+'-round)" stroke="#934953" stroke-opacity=".78" stroke-width="'+n(.118/sx)+'"/>'+
      clip(path,shade+contact)+
      '<path d="'+seam+'" fill="none" stroke="#92534d" stroke-width="'+n(.112/sx)+'" opacity=".55"/>'
    return {glow,fill,seam}
  }
  // Keep a narrow painted overlap, not a matching pair of cut edges.
  // A union of translated inverse paths only removes the part inside all
  // the cuts. This works on bent sleeves too, without a second bitmap,
  // a filter on the face, or scaling the anatomy about the shoulder.
  function behindSleeve(paint,joint,margin){
    const id='bay-paint-'+(++serial)+'-armhole'
    const hole='<path id="'+id+'-cut" clip-rule="evenodd" d="'+bounds+joint[4]+'"/>'
    // The cuffs travel farther. Sample diagonals too, so a gap between
    // two fingertips or a pointed fold does not fall between the offsets.
    const d=Math.round(margin/Math.SQRT2*1000)/1000
    const edges=[[-margin,0],[margin,0],[0,-margin],[0,margin],[-d,-d],[d,d],[-d,d],[d,-d]]
    const reserve=edges.map(([u,v])=>'<use href="#'+id+'-cut" x="'+u+'" y="'+v+'"/>').join('')
    return '<defs><clipPath id="'+id+'">'+hole+reserve+'</clipPath></defs>'+
      group('clip-path="url(#'+id+')"',paint)
  }
  function bind(id,ornament){
    const p=plates[id],src=image(id+'_idle'),[,y]=p.waist
    const seam=windowAt(-1,y+1)
    // Leave original paint beneath the jaw as the neck pivots. A pair
    // of complementary cuts opens a slit even with subpixel head lift.
    const [cx,cy]=p.neck
    const under=clip('M'+(cx-35)+' '+(cy-13)+'h70v32h-70Z',src)
    const shoulder=under+clip(p.head,src,true)
    const upper=clip(seam,p.arms.reduce((body,joint)=>behindSleeve(body,joint,2),shoulder))
    const lower=lowerBody(id)
    const head=pin('neck',p.neck,group('class="figure-head"',clip(p.head,src+attention.eyes(id)+attention.speech(id),false,1+2.8/cy)+ornament))
    const arms=p.arms.map(a=>arm(src,a))
    const bodice=group('class="figure-chest"',upper+head+arms.join(''))
    const figure=lower+pin('spine',p.waist,bodice)
    return move('translate(50 1) scale(.393) translate(-150 0)',group('data-painting="'+id+'"',figure))
  }

  const fill=(d,c)=>'<path fill="'+c+'" d="'+d+'"/>'
  // 每张原画最后一层布料的下缘。鞋抬起后不留下鞋底或袜缘的细线。
  const ends={shen:230,qwen:249,claude:275,chengxi:221,tangli:262,wandeng:248}
  // Retain the original crossed legs, boots and independent ankle
  // pivots. The separate garment sits in front, with its own waist
  // pivot in figure space. Seated feet still land on the same floor.
  // Off-centre stances balance the basket, mail bag or long trailing
  // overskirt in the illustration. Rebalance only the separate outfit.
  const hipOrigin={chengxi:151}
  function lowerBody(id,garment='',seated=false){
    const p=plates[id],src=image(id+'_idle'),[x,y]=p.waist
    // The overlap is part of the back thigh. A stationary patch peeks
    // out beside a crossed leg as soon as the knee starts to rise.
    const under=crossing[id]?fill(crossing[id],stockings[id]):''
    const feet=p.legs.map((l,i)=>limb(src,l,i?'b':'a',[x+(i?9:-9),y+12],1,i?'':under)).join('')
    if(garment){
      const rise=seated?73:57,scale=(119-rise)/(300-y)
      const waist=p.center??hipOrigin[id]??x
      const joints=move('translate(50 '+rise+') scale('+Math.min(.43,62/(300-y))+' '+scale+') translate(-'+waist+' -'+y+')',feet)
      const skirt=pin('skirt',[50,57],garment)
      const apron=seated?move('translate(0 16)',skirt):skirt
      return group('data-painting="'+id+'" data-lower-original="'+id+'"',joints+apron)
    }
    // At the waist the sleeve and the pleats can swing in opposite
    // directions. Keep a little more of the original cloth under the
    // cuffs here than at the shoulder, without changing the leg cuts.
    const pleats=omit(clip(windowAt(y-2.5,p.hem??ends[id]),src),p.legs.map(l=>l[4]))
    const skirt=p.arms.reduce((body,joint)=>behindSleeve(body,joint,3),pleats)
    const [a,b,color]=p.lining
    const lining=p.legs.map((l,i)=>{
      const edge=i?b:a
      if(l[1]>=edge+10||['wenxin','wandeng','tangli'].includes(id))return ''
      return clip(l[4],fill(windowAt(130,edge),color))
    }).join('')
    return pin('skirt',p.waist,lining+skirt)+feet
  }
  // Keep the street atlas playing as the timing source. Load the original
  // walk renderer only for a close view, with the atlas as the fallback.
  let lensRenderer
  function walkDetail(svg,lens){
    if(!svg.querySelector('[data-stride="shen"]'))return
    if(lens==='full'){
      delete svg.dataset.detail
      root.BayWalkDetail?.stop(svg)
      return
    }
    svg.dataset.detail=lens
    if(!lensRenderer)lensRenderer=new Promise(resolve=>{
      const script=root.document.createElement('script')
      script.onload=()=>resolve(root.BayWalkDetail)
      script.onerror=()=>resolve(null)
      script.src='shen-lens.js'
      root.document.head.append(script)
    })
    lensRenderer.then(api=>{
      if(svg.isConnected&&svg.dataset.detail===lens)api?.show(svg)
    })
  }
  // Zoom the live SVG by its own figure coordinates. Switching the crop
  // must preserve the current stride, expression and any paused frame.
  function frameFigure(svg,lens){
    if(!svg)return
    svg.dataset.fullBox??=svg.getAttribute('viewBox')
    if(lens==='full'){
      svg.setAttribute('viewBox',svg.dataset.fullBox)
      walkDetail(svg,lens)
      return
    }
    const neck=lens==='neck'
    let x=50,y=neck?35:62,span=neck?45:49
    const painted=svg.querySelector('[data-painting]:not([data-lower-original])')
    const id=svg.dataset.original||painted?.dataset.painting||
      (neck&&svg.querySelector('[data-stride="shen"]')?'shen':null)
    const plate=plates[id]
    if(plate){
      let [u,v]=plate[neck?'neck':'waist']
      if(neck){
        // Keep one shoulder frame through all headings. Placing the
        // neck at the centre used to cut through horns, hats and ears.
        // Allow tall portraits room down to the hands and collar. The
        // centre of Shen's atlas is fixed even when her idle head tilts.
        span=Math.max(span,Math.ceil((1+v*.393)*1.55))
        if(id==='shen')u=150
        if(id==='glm'){span=56;u=150}
        v=Math.min(v,(span/2-(id==='tangli'?2:.6))/.393)
      }
      if(svg.dataset.original){x=u;y=v;span/=.393}
      else{
        x=50+(u-150)*.393
        if(svg.querySelector('.bay-facing')?.getAttribute('transform')?.includes('scale(-1'))x=100-x
        y=1+v*.393
      }
    }
    if(svg.querySelector('.bay-seated'))y+=16
    svg.setAttribute('viewBox',[x-span/2,y-span/2,span,span].join(' '))
    walkDetail(svg,lens)
  }
  const api={clip,omit,windowAt,move,pin,arm,limb,fold,group,image,bind,lowerBody,throat,frameFigure,plates}
  if(node)module.exports=api
  else root.BayPuppet=api
})(globalThis)
