// The lids share two anchors with the original lash. The iris is sampled
// from the source painting, so highlight patterns and heterochromia stay intact.
function paintEyes(ctx,art,rig,pose,fringe){
  const [ox,oy,tilt,skin,cheek,lash,...eyes]=rig
  const [x,y,close=0,smile=0]=pose
  const tau=Math.PI*2
  function hairline(){
    ctx.save()
    ctx.globalCompositeOperation='source-atop'
    for(const [d,fill,line] of fringe){
      const path=new Path2D(d)
      ctx.fillStyle=fill;ctx.fill(path)
      ctx.lineWidth=2.2;ctx.strokeStyle=line;ctx.stroke(path)
    }
    ctx.restore()
  }
  // Winks and smiling paintings can hide an iris. Use the corners of
  // their original lashes and a matching hand-picked iris gradient.
  function peek(mark){
    const [cx,cy,rx,ry,dark,light,l,t,r,b,lashMask]=mark
    // On a wink, the visible eye closes along a different arc from a
    // smile. Pair its ordinary blink with a lowered second lash too.
    const wink=!eyes[0][4].startsWith('#')
    if(close>=.8&&!wink||smile)return
    ctx.save()
    const k=wink?1-close:close===0?1:.51
    const side=cx<360?-1:1
    const far=side<0?l:r,near=side<0?r:l
    const h=ry*(.79-y*.18)
    const lid=cy+(wink?ry*.31*close:0)
    const peak=lid-h*k
    const u=side<0?t:b,v=side<0?b:t
    const rim=new Path2D(lashMask)
    ctx.fillStyle=ctx.strokeStyle=skin
    ctx.lineWidth=6;ctx.lineJoin='round'
    ctx.fill(rim);ctx.stroke(rim)
    hairline()
    const ax=far,ay=(u+cy)/2+ry*.14
    const bx=near,by=(v+cy)/2+ry*.08
    const ctrl=2*peak-(ay+by)/2
    const lower=lid+ry*(k*.98)
    const edge='M'+ax+' '+ay+'Q'+cx+' '+ctrl+' '+bx+' '+by
    if(wink&&close===1){
      ctx.fillStyle=lash
      ctx.fill(new Path2D(edge+'Q'+cx+' '+(ctrl-ry*.53)+' '+ax+' '+ay+'l15 -8 -9 11Z'))
      ctx.restore()
      return
    }
    const aperture=new Path2D(edge+'Q'+cx+' '+(2*lower-(ay+by)/2)+' '+ax+' '+ay+'Z')
    ctx.save()
    ctx.clip(aperture)
    ctx.fillStyle='#fff9f5';ctx.fillRect(0,0,720,368)
    const px=cx+rx*(x*.24+y*.065),py=cy+ry*(y*.22-x*.044)
    const spot=(u,v,w,h,color)=>{
      ctx.beginPath()
      ctx.ellipse(px+rx*u,py+ry*v,rx*w,ry*h,tilt,0,tau)
      ctx.fillStyle=color;ctx.fill()
    }
    const ink=ctx.createLinearGradient(px,py-ry,px,py+ry)
    ink.addColorStop(0,lash);ink.addColorStop(.39,dark);ink.addColorStop(.76,light);ink.addColorStop(1,'#fff1bc')
    spot(0,0,1.04,1.08,lash)
    spot(0,0,.97,1,ink)
    spot(.1,.18,.76,.58,'#ffecbd29')
    spot(0,-.11,.29,.55,lash)
    spot(-.4,.53,.16,.11,'#ffeaaf88')
    spot(.43,.43,.17,.19,'#fffcd580')
    spot(-.26,-.23,.18,.19,'white')
    spot(.22,-.16,.087,.094,'#fffddd')
    spot(.16,.7,.12,.06,'#ffffefe8')
    const shadow=ctx.createLinearGradient(l,t-rx*.84,l+ry*.76,t+ry)
    shadow.addColorStop(0,'#45183460');shadow.addColorStop(.61,'#541e3422');shadow.addColorStop(.92,'#6e201f00')
    ctx.fillStyle=shadow;ctx.fillRect(l-22,b-50,r-l+52,t-b+112)
    ctx.strokeStyle='#943d4588';ctx.lineWidth=1.65;ctx.stroke(aperture)
    ctx.restore()
    ctx.fillStyle=lash
    ctx.fill(new Path2D(edge+' Q'+cx+' '+(ctrl-ry*.96)+' '+(ax+side*4)+' '+(ay-ry*.45)+
      'Q'+(ax+side*10)+' '+(ay-ry*.3)+' '+(ax+side*16)+' '+(ay-ry*.52)+
      'L'+(ax+side*7)+' '+(ay-ry*.1)+'L'+(ax+side*10)+' '+(ay+.5)+'Z'))
    ctx.strokeStyle='#aa5652a8';ctx.lineWidth=1.5
    ctx.stroke(new Path2D('M'+(ax-side*4)+' '+(ay-ry*.68)+'Q'+cx+' '+(ctrl-ry*1.12)+' '+(bx+side*2)+' '+(by-ry*.27)))
    ctx.restore()
  }
  function eye(edge,side){
    if(edge[4][0]==='#')return peek(edge)
    const [cx,cy,rx,ry,inside,matte,x0,y0,x1,y1]=edge
    const aperture=new Path2D(inside)
    const outline=new Path2D(matte)
    const shiftX=rx*(x*.27-y*Math.sin(tilt)*.24)
    const shiftY=ry*(y*.23+x*Math.sin(tilt)*.11)
    ctx.save()
    ctx.clip(aperture)
    const white=ctx.createLinearGradient(cx,cy-ry,cx,cy+ry)
    white.addColorStop(0,'#916965')
    white.addColorStop(.51,'#fcf2ee')
    white.addColorStop(1,'#fffdfa')
    ctx.fillStyle=white
    ctx.fillRect(0,0,720,368)
    ctx.save()
    ctx.translate(shiftX,shiftY)
    ctx.beginPath()
    ctx.ellipse(cx,cy,rx+.7,ry+.7,0,0,tau)
    ctx.clip()
    ctx.drawImage(art,ox,oy,360,184,0,0,720,368)
    ctx.restore()
    // As the eye looks down the lid shadows and covers the very top
    // of the iris. Keep the original upper lash, outer corners and bangs.
    if(y>0&&!close){
      const shade=ctx.createLinearGradient(cx,cy-ry,cx,cy+ry)
      shade.addColorStop(0,lash)
      shade.addColorStop(.31,lash)
      shade.addColorStop(.51,'rgba(97,34,42,.18)')
      shade.addColorStop(.67,'rgba(144,80,57,0)')
      ctx.lineWidth=ry*.55*y
      ctx.strokeStyle=shade
      ctx.stroke(aperture)
    }
    ctx.restore()
    if(close<=0){
      const border=ctx.createLinearGradient(cx,cy-ry,cx,cy+ry)
      border.addColorStop(0,lash)
      border.addColorStop(.25,lash+'ca')
      border.addColorStop(.62,'#98525119')
      border.addColorStop(1,'#cc81787e')
      ctx.strokeStyle=border;ctx.lineWidth=1.5;ctx.stroke(aperture)
      return
    }
    ctx.save()
    const base=ctx.getTransform()
    const L=Math.hypot(x1-x0,y1-y0)/2
    const a=Math.atan2(y1-y0,x1-x0)
    const midX=(x1+x0)*.5,midY=(y1+y0)*.5
    ctx.translate(midX,midY)
    ctx.rotate(a)
    const h=ry
    ctx.scale(side*L,h)
    const apex=.26-.58*smile
    const top=-1.16+(1.16+apex)*close
    const bottom=1.15-(1.15-apex)*close
    const shape=(path,color)=>{
      ctx.fillStyle=color
      ctx.fill(new Path2D(path))
    }
    const apertureNow=new Path2D('M-1.01 .12Q-.05 '+(2*top)+' 1.02 0Q-.05 '+(2*bottom)+' -1.01 .12Z')
    apertureNow.rect(-3,-4,6,8)
    ctx.save()
    ctx.clip(apertureNow,'evenodd')
    ctx.setTransform(base)
    const matteColor=ctx.createLinearGradient(cx,cy-ry*1.35,cx,cy+ry*1.26)
    matteColor.addColorStop(0,cheek)
    matteColor.addColorStop(.42,skin)
    matteColor.addColorStop(.7,skin)
    matteColor.addColorStop(1,cheek)
    ctx.strokeStyle=ctx.fillStyle=matteColor
    ctx.lineJoin='round'
    for(const region of [outline,aperture]){
      ctx.lineWidth=12
      ctx.globalAlpha=.63
      ctx.stroke(region)
      ctx.globalAlpha=1
      ctx.fill(region)
      ctx.lineWidth=5.5
      ctx.stroke(region)
    }
    hairline()
    ctx.restore()
    ctx.lineJoin='round'
    ctx.lineCap='round'
    const sweep=2*top
    if(close<.83){
      ctx.strokeStyle='rgba(168,82,78,.67)'
      ctx.lineWidth=.042
      ctx.stroke(new Path2D('M-.65 '+(bottom*.57+.06)+'Q.29 '+(bottom*1.59)+' 1.0 .01'))
    }
    const depth=ctx.createLinearGradient(-1,0,1.2,0)
    depth.addColorStop(0,'#ad5255')
    depth.addColorStop(.25,lash)
    depth.addColorStop(.64,'#150f21')
    depth.addColorStop(1,'#7f3126')
    const crease=new Path2D('M-.94 -.08 Q-.18 '+(sweep-.74)+' .92 -.26')
    ctx.strokeStyle='rgba(184,82,72,.32)'
    ctx.lineWidth=.045
    ctx.stroke(crease)
    // Let the tip fan out at the temple, keeping the inner corner thin.
    shape('M-1.04 .14 Q-.04 '+(sweep-.38)+' 1.02 -.14 Q1.17 -.08 1.31 -.27 Q1.28 -.1 1.13 .04 Q1.18 .09 1.27 .09 Q1.08 .19 .87 .07 Q-.05 '+(sweep+.09)+' -1.04 .14Z',depth)
    shape('M.59 '+(top*.65-.03)+' Q.83 '+(top*.42-.1)+' .88 '+(top*.31-.28)+' Q.93 '+(top*.25-.05)+' .72 '+(top*.55+.015)+'Z',lash)
    shape('M-.79 -.01 Q-.07 '+(sweep-.17)+' .72 '+(top*.45-.065)+' Q0 '+(sweep-.07)+' -.79 -.01Z','rgba(171,99,91,.27)')
    ctx.restore()
  }
  if(eyes[0])eye(eyes[0],-1)
  if(eyes[1])eye(eyes[1],1)
}

// Work in the local orientation of the jaw. A narrow, feathered film
// blends the linework with the cheek on either side of the old smile.
function paintLips(ctx,art,anchor,size,config,tilt,frame){
  const [x,y]=anchor,[rx,ry,width,depth,open]=config
  if((frame===0&&!open)||(frame===1&&open))return
  const source=document.createElement('canvas')
  source.width=size.width;source.height=size.height
  const swatch=source.getContext('2d')
  swatch.translate(size.width/2,size.height/2)
  swatch.rotate(-tilt)
  swatch.drawImage(art,-x,-y)
  const data=swatch.getImageData(0,0,size.width,size.height).data
  const sample=(u,v)=>{
    const i=4*(Math.round(u+size.width/2)+Math.round(v+size.height/2)*size.width)
    return data.slice(i,i+3)
  }
  ctx.save()
  ctx.translate(size.width/2,size.height/2)
  ctx.rotate(tilt)
  // Sample skin around the painted mouth. Reject the dark contour of
  // the jaw, nearby glasses and stray highlights when averaging.
  const colors=[]
  for(let i=0;i<3;i++){
    for(const side of [-1,0,1]){
      const shades=[]
      for(let a=0;a<48;a++){
        const t=a*Math.PI/24,dx=Math.cos(t),dy=Math.sin(t)
        if(Math.abs(dx-side)>.58||Math.abs(dy-(i-1))>.74)continue
        const rgb=sample(dx*(rx+1),dy*(ry+1))
        if(rgb[0]>222&&rgb[1]>148&&rgb[1]<247&&rgb[2]>132)shades.push(rgb)
      }
      if(!shades.length)shades.push(sample(side*rx,-ry))
      colors.push([0,1,2].map(j=>shades.reduce((n,r)=>n+r[j],0)/shades.length))
    }
  }
  const layer=swatch.createImageData(size.width,size.height)
  for(let v=0;v<size.height;v++)for(let u=0;u<size.width;u++){
    const dx=(u+.5-size.width/2)/rx,dy=(v+.5-size.height/2)/ry
    // The corners of a broad smile are well outside an ellipse at the
    // top. Round the mask into a rectangle for those two paintings.
    const span=width>20&&dy<0?(dx**6+dy**6)**(1/6):Math.hypot(dx,dy)
    const alpha=Math.min(1,(1.12-span)/.24)
    if(alpha<=0)continue
    const offset=4*(v*size.width+u),col=dx>0?2:0,row=dy>0?6:0
    const blend=(a,b,k)=>a+(b-a)*Math.min(1,Math.abs(k))
    for(let j=0;j<3;j++){
      const line=i=>blend(colors[i+1][j],colors[i+col][j],dx)
      layer.data[offset+j]=blend(line(3),line(row),dy)
    }
    layer.data[offset+3]=255*alpha
  }
  swatch.putImageData(layer,0,0)
  ctx.drawImage(source,-size.width/2,-size.height/2)
  ctx.lineCap='round'
  const closed=frame===0||frame===3
  const w=width*(frame===2?.48:frame===3?.63:1)
  const h=depth*(frame===2?.88:1.08)
  const heavy=width>20
  ctx.save()
  ctx.scale(w,h)
  if(closed){
    ctx.translate(frame===3?.09:0,frame===3?.12:0)
    const smile=new Path2D(frame===3?'M-.92 0Q-.03 .28 .92 -.04':'M-.94 -.06Q-.05 .45 .94 -.12')
    ctx.lineWidth=heavy?.16:.24;ctx.strokeStyle='#fff4e9';ctx.stroke(smile)
    ctx.strokeStyle=heavy?'#984830':'#a54d41';ctx.lineWidth=heavy?.078:.112;ctx.stroke(smile)
  }else{
    const arc=new Path2D(frame===2?
      'M-.72 -.26C-.48 -.81 .43 -.81 .72 -.26C1 .34 .33 .71 -.09 .64Q-.77 .57 -.72 -.26Z':
      'M-.94 -.36Q-.55 -.66 .04 -.52Q.51 -.49 .94 -.42C.87 .52 .36 .65 -.08 .65Q-.83 .58 -.94 -.36Z')
    ctx.strokeStyle='#fff4ef';ctx.lineWidth=.202;ctx.stroke(arc)
    const red=ctx.createLinearGradient(0,-.54,0,.55)
    red.addColorStop(0,'#7f302a');red.addColorStop(.37,'#c65551');red.addColorStop(1,'#f59c8d')
    ctx.fillStyle=red;ctx.fill(arc)
    ctx.clip(arc)
    ctx.fillStyle='#f6938a'
    ctx.beginPath();ctx.ellipse(.07,.55,.86,.5,-.08,0,Math.PI*2);ctx.fill()
    if(frame===1){
      ctx.fillStyle='#fff8e9'
      ctx.fill(new Path2D('M-.79 -.55Q-.3 -.12 .58 -.44L.39 -.71Z'))
    }
    ctx.lineWidth=.097;ctx.strokeStyle='#a55345';ctx.stroke(arc)
  }
  ctx.restore()
  ctx.restore()
}
