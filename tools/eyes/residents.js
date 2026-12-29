// A resident's two eyes follow the same target, but use the contours and
// visible area of each painted eye. Coordinates below are in the atlas.
function neighborEyes(c,img,marks,index,pose){
  const {eyes,lenses,colors,resting}=marks
  const [skin,cheek,lash]=colors[index].map(col=>'#'+col)
  const [x,y,close=0,smile=0]=pose
  const strong=[0,2,7,9,13,14,16,19,23,25,27,30].includes(index)
  const shut=resting[index]
  function eye([cx,cy,r,outer,oy,inner,iy,high,low],side){
    c.save()
    const lens=lenses[index]?.[side]
    if(lens){
      c.beginPath()
      c.ellipse(lens[0],lens[1],lens[2]-.5,lens[3]-1.25,0,0,2*Math.PI)
      c.clip()
    }
    // The low reading glasses on Zhou sit behind the open upper lashes.
    // Continue that fine brass curve once the lashes drop below it.
    const rim=index===17&&(close>0)
    c.translate(cx,cy)
    c.scale(side===1?1:-1,1)
    const len=Math.abs(outer-cx),a=Math.abs(inner-cx)
    const u=oy-cy,v=iy-cy
    const fill=(p,t)=>{c.fillStyle=t;c.fill(p)}
    const line=(p,t,w)=>{c.strokeStyle=t;c.lineWidth=w;c.stroke(p)}
    c.lineJoin=c.lineCap='round'
    const edge=high-cy,end=low-cy
    const centre=(v+u)*.5
    const apex=smile?Math.min(centre-3,-.5*r):Math.max(centre+4,.33*r)
    const top=(shut?-r*.76:edge)+(apex-(shut?-r*.76:edge))*close
    const bottom=(shut?r*.81:end)+(apex-(shut?r*.81:end))*close
    const upper=(h,wing=0)=>'M'+(-a)+' '+v+'Q0 '+(h*2-centre)+' '+(len+wing)+' '+u
    const bottomAt=h=>'C'+(len*.76)+' '+(h*.91)+' '+(r*.79)+' '+h+' 0 '+h+
      'C'+(-r*.72)+' '+h+' '+(-a*.94)+' '+(h*1.02)+' '+(-a)+' '+v+'Z'
    const lid=new Path2D(upper(top))
    const opening=new Path2D(upper(top)+bottomAt(bottom))
    if(close||shut){
      const cover=c.createLinearGradient(0,edge-8,0,end+4)
      cover.addColorStop(0,skin)
      cover.addColorStop(.35,skin)
      cover.addColorStop(.78,skin)
      cover.addColorStop(1,cheek)
      const tail=strong?5:7
      const p=new Path2D('M'+(-a-3)+' '+v+
        'Q'+(-a+3)+' '+(edge-10)+' 0 '+(edge-10)+
        'Q'+(len*.6)+' '+(edge-10)+' '+(len-5)+' '+(u-11)+
        'L'+(len+tail)+' '+(u-6)+'L'+(len+4)+' '+(u+3)+
        'Q'+(len-2)+' '+(end+3)+' 0 '+(end+2)+'Q'+(-a-3)+' '+(end+4)+' '+(-a-3)+' '+v+'Z')
      c.globalAlpha=.43;line(p,cover,5)
      c.globalAlpha=1;line(p,cover,1.4)
      fill(p,cover)
    }
    if(close<1){
      c.save()
      c.clip(opening)
      if(!close&&!shut){
        // Limit repainting the whites to the iris and its destination.
        c.beginPath()
        c.ellipse(0,0,r+3,r+2,0,0,Math.PI*2)
        c.ellipse((side?1:-1)*x*r*.28,y*r*.225,r+3,r+2,0,0,Math.PI*2)
        c.clip()
      }
      const sclera=c.createLinearGradient(0,edge-1,0,end)
      sclera.addColorStop(0,'#c49490')
      sclera.addColorStop(.43,'#fff4f0')
      sclera.addColorStop(.85,'#fff9f2')
      sclera.addColorStop(1,'#ffe0cc')
      fill(opening,sclera)
      const px=(side?1:-1)*x*r*.28,py=y*r*.225
      if(shut){
        const point=(u,v,w,h,color)=>{
          c.beginPath()
          c.ellipse(px+r*u,py+r*v,r*w,r*h,0,0,Math.PI*2)
          c.fillStyle=color
          c.fill()
        }
        const g=c.createLinearGradient(px,py-r,px,py+r)
        g.addColorStop(0,lash);g.addColorStop(.4,shut[0]);g.addColorStop(.82,shut[1]);g.addColorStop(1,'#ffd184')
        point(0,0,1,1,lash);point(0,0,.92,.93,g)
        point(.04,.55,.52,.3,'#f7ae6f54')
        point(0,-.06,.36,.49,lash);point(.36,.43,.19,.15,'#ffeed577')
        point(side?-.27:.27,-.31,.19,.2,'white')
        point(side?.42:-.42,.2,.07,.08,'#fff7ef')
      }else{
        // Preserve the two separate specular highlights and iris colour.
        c.save()
        c.translate(px,py)
        c.beginPath()
        c.ellipse(0,0,r+.25,r+.25,0,0,2*Math.PI)
        c.clip()
        c.scale(side?1:-1,1)
        c.drawImage(img,-cx,-cy)
        c.restore()
      }
      if(y||close)line(lid,'#5e354855',6)
      c.restore()
    }
    if(shut||close){
      const w=strong?2.65:3.2
      const ink=c.createLinearGradient(-a,0,len,0)
      ink.addColorStop(0,'#8e4943');ink.addColorStop(.24,lash);ink.addColorStop(.63,lash);ink.addColorStop(1,'#5c2b28')
      line(new Path2D(upper(top-6.2)),'#a74c453d',1.2)
      fill(new Path2D(upper(top)+'Q'+(len+2)+' '+(u-2)+' '+(len+6)+' '+(u-6)+
        'L'+(len-2)+' '+(u-3)+'Q0 '+(top*2-centre-w*2.9)+' '+(-a-1)+' '+v+'Z'),ink)
      line(lid,lash,.96)
      if(!strong&&!shut&&!lens&&close<1)fill(new Path2D('M'+(len-10)+' '+(u-1+(top-u)*.46)+
        'l7 -4l-2 6Z'),lash)
    }
    if(rim){
      const wire=new Path2D('M-29 0 C-24 -16 -1 -26 18 -16 Q29 -10 31 -3')
      line(wire,'#654021',2.5)
      line(wire,'#f8de85',1.25)
    }
    c.restore()
  }
  eyes[index].forEach(eye)
}

function neighborSpeech(c,marks,index,size,frame){
  const [rx,ry,width,depth,open]=marks.lips[index]
  if((frame===0&&!open)||(frame===1&&open))return
  // Stay below the moustache and above the beard, even during chewing.
  const masks={
    5:'M-29 -9 Q-10 -14 0 -26 Q10 -14 29 -9 C29 26 -29 35 -29 -9Z',
    11:'M-31 -4.5 Q-14 -2 -8 -3 Q-3 -4 0 -6 Q7 -1 16 -2 Q23 -3 30 -5 C23 10 -22 11 -31 -4.5Z',
    16:'M-32 -6 Q-12 -5 0 -7 Q16 -4 32 -6 C30 12 -30 12 -32 -6Z',
    18:'M-30 -1 Q-20 -4 -12 -6 Q-4 -9 0 -14 Q7 -6 18 -5 L29 -2 Q24 12 0 10 Q-19 11 -30 -1Z',
    19:'M-38 -4 Q0 -6 38 -4 Q40 9 0 8 Q-37 9 -38 -4Z'
  }
  c.save()
  c.translate(size.width/2,size.height/2)
  const mask=masks[index]
  let skin='#'+marks.colors[index][3]
  if(mask){
    const shade=c.createRadialGradient(0,index===5?-24:-11,2,0,index===5?-24:-11,index===5?30:17)
    shade.addColorStop(0,'#'+(['d67a4e','d4987b','f8b18f','dd8358','c5815c'][[5,11,16,18,19].indexOf(index)]))
    shade.addColorStop(1,skin)
    skin=shade
  }
  const cover=new Path2D(mask||'')
  if(!mask)cover.roundRect(-rx,-ry,rx*2,ry*2,Math.min(ry*.52,6))
  c.fillStyle=c.strokeStyle=skin
  c.lineWidth=mask?1.65:3
  c.globalAlpha=.55;c.stroke(cover)
  c.globalAlpha=1;c.fill(cover)
  if(mask)c.clip(cover)
  const closed=frame===0||frame===3
  const w=width*(frame===2?.47:frame===3?.74:.93)
  const h=depth*(frame===2?.9:1.04)
  c.lineJoin=c.lineCap='round'
  const shadow=mask?'#702e20':'#782a28'
  if(closed){
    const smile=frame===3?'M-.92 -.01Q-.03 .26 .92 -.08':'M-.93 -.07Q-.04 .49 .94 -.13'
    c.save()
    c.scale(w,h)
    c.lineWidth=(mask?1.9:1.65)/h
    c.strokeStyle=shadow
    c.stroke(new Path2D(smile))
    c.restore()
  }else{
    c.scale(w,h)
    const arc=new Path2D(frame===2?
      'M-.79 -.28C-.47 -.78 .47 -.76 .8 -.24C1 .33 .38 .72 -.07 .66Q-1 .48 -.79 -.28Z':
      'M-.94 -.32Q.12 -.42 .97 -.41C.84 .37 .31 .72 -.05 .69Q-.81 .59 -.94 -.32Z')
    const ink=c.createLinearGradient(0,-.45,0,.7)
    ink.addColorStop(0,'#702322');ink.addColorStop(.56,'#ac4142');ink.addColorStop(1,'#db625a')
    c.fillStyle=ink;c.fill(arc)
    c.strokeStyle=shadow;c.lineWidth=1.4/h;c.stroke(arc)
    c.clip(arc)
    c.fillStyle='#f68978'
    c.fill(new Path2D('M-.85 .45Q-.04 -.13 .85 .34L.85 1H-.85Z'))
    c.fillStyle='#ffb097'
    c.fill(new Path2D('M-.55 .49Q-.24 .17 .13 .31Q-.29 .33 -.55 .49'))
    if(frame===1){
      c.fillStyle='#fff9e6'
      c.fill(new Path2D('M-.83 -.43Q-.21 -.08 .73 -.34L.73 -.61H-.83Z'))
    }
  }
  c.restore()
}
