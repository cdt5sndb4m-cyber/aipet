// Iris and lid geometry in source pixels. Preserve the real painted iris,
// including the tiny secondary highlights. Only the exposed sclera moves
// relative to it. A separate skin mask hides the mouth behind relaxed lips.
const faces={
  0:{art:'forward',origin:[401,246],eyes:[
    [465.5,308.5,18.6,18.8,-1,26,22,'M436 307Q442 289 465 290Q485 290 486 304L484 322Q474 328 459 326Q441 324 436 311Z'],
    [567,308,18.5,18.8,1,26,22,'M548 302Q551 288 569 290Q590 290 595 307Q594 323 573 326Q558 326 548 322Z']
  ],mouth:[516.5,354,20,24,0,'M494 348Q516 344 539 348Q539 378 516 378Q494 376 494 348Z']},
  15:{art:'frontturn',origin:[433,235],eyes:[
    [507,303,20,19,-1,27,22,'M474 303Q477 288 504 284Q523 284 529 296C531.3 310.8 522.8 322.5 506 321.5Q481 322 474 303Z'],
    [603,301,14,18,1,19,21,'M589 295Q597 274 620 287Q626 291 625 301Q620 322 597 320Q588 318 589 295Z']
  ],mouth:[560,348,19,24,0,'M537 344Q557 341 583 342Q582 373 558 374Q537 372 537 344Z']},
  30:{art:'turnright',origin:[383,134],eyes:[
    [468.5,203.3,12.4,13.2,-1,18,15,'M450 205Q459 189 476 191Q486 193 485 206Q482 216 466 216Q451 215 450 205Z'],
    [526.5,189.5,7.2,12.6,1,9.3,14,'M519 185Q526 174 534 179Q540 187 534 198Q527 206 520 196Z']
  ],mouth:[510.6,226,10.6,15.6,-.21,'M497 225Q501 221 522 220Q524 239 512 242Q497 242 497 225Z']},
  45:{art:'midturn',origin:[380,130],eyes:[
    [467.6,199,11.6,12.6,-1,17.6,15.2,'M448 203Q452 192 465 189Q477 184 482 195Q482 210 468 211Q453 212 448 203Z'],
    [518.4,187.2,5.8,11.6,1,8.6,13.4,'M512 187Q514 177 521 176Q528 178 525 192Q523 201 515 197Q512 195 512 187Z']
  ],mouth:[503.5,223.5,10.2,15.4,-.22,'M489 224Q500 219 516 218Q516 239 504 241Q489 240 489 224Z']},
  60:{art:'sideturn',origin:[616,234],eyes:[
    [706,304,15,19,-1,24,23,'M672 304Q691 280 719 286C725 293 724 313 715 322Q685 326 672 304Z'],
    [762,304,5,15,1,6,16,'M755 309Q757 288 768 287L764 320Q755 319 755 309Z']
  ],mouth:[742,358,14,21,.035,'M725 352Q742 349 759 353Q756 366 749 377Q741 381 732 375Q724 366 725 352Z']},
  75:{art:'turnright',origin:[1110,132],eyes:[
    [1216.5,197.5,6.6,13.4,-1,13.6,16.2,'M1200 198Q1204 187 1218 185Q1225 186 1223 203Q1221 211 1216 210Q1201 208 1200 198Z']
  ],mouth:[1236.3,230.2,6,11.2,.075,'M1227.5 226Q1235 225 1244 228L1243 232Q1240 239 1238.4 243Q1231 246 1227.5 231Z']},
  90:{art:'profile',origin:[613,238],eyes:[
    [715.4,300,9.2,20.2,-1,18.5,23,'M691 303Q694 288 715 282Q727 279 724 310Q723 321 717 320Q697 318 691 303Z']
  ],mouth:[742.5,351.6,8.6,18,.07,'M731.7 345Q743 344 753 349L752.4 352Q749.5 364 745 372.4C741 376 730 368 731.7 345Z']},
  105:{art:'rearturn',origin:[424,129],eyes:[
    [540.2,187.4,3.3,11.6,-1,8,13,'M532 187Q533 181 542 177L543 178Q545 186 541 199Q536 195 532 187Z']
  ],mouth:[546.4,219.8,3.9,9,.16,'M541.6 214.8Q548 214 551.6 217L547.1 229.7Q540 230 541.6 214.8Z']}
}
let faceCanvas
function prepareFaces(images){
  faceCanvas=layer(684,423)
  for(const face of Object.values(faces))face.image=images[face.art]
}
function iris(c,face,eye,x,y){
  const [cx,cy,rx,ry,side,w,h,path]=eye
  const along=rx/ry
  const shift=clamp(x,-1,1)*(x>0?.29:.44)*rx
  const squeeze=abs(x)*(.045+.05*(1-along))
  c.save()
  c.clip(new Path2D(path))
  const shade=c.createLinearGradient(cx,cy-h,cx,cy+h)
  shade.addColorStop(0,'#967b97');shade.addColorStop(.46,'#f6e7ec')
  shade.addColorStop(.78,'#fff5f3')
  c.fillStyle=shade;c.fillRect(cx-w*2,cy-h*2,4*w,4*h)
  c.translate(cx+shift,cy+ry*y*.21)
  c.scale(1-squeeze,1)
  c.beginPath();c.ellipse(0,0,rx,ry,0,0,tau)
  c.clip()
  c.fillStyle='#343261';c.fillRect(-rx,-ry,rx*2,ry*2)
  c.drawImage(face.image,cx-rx,cy-ry,rx*2,ry*2,-rx,-ry,rx*2,ry*2)
  c.restore()
}
const lipTone={
  0:['#fddbd1','#fddfd5'],15:['#fdd8cc','#fddbd0'],30:['#fdded4','#fddfd6'],
  45:['#fddace','#fcdcd1'],60:['#fdd8cd','#fdd8cc'],75:['#fbdad0','#fddbce'],
  90:['#fcdfd6','#fcded4'],105:['#fdd8cc','#fddbd1']
}
function expression(c,view,face,{x=0,y=0,close=0,smile=0}){
  const [mx,my,mw,mh,angle,d]=face.mouth
  const skin=c.createLinearGradient(mx,my-mh*.28,mx,my+mh*1.15)
  // Side-facing cheeks come very close to the edge of the silhouette.
  // Extend the skin past the painted lip highlight, not past the chin.
  const [upper,lower]=lipTone[view]
  skin.addColorStop(0,upper)
  skin.addColorStop(1,lower)
  shape(c,d,skin)
  c.save();c.translate(mx,my);c.rotate(angle)
  c.scale(mw/20,mh/24)
  c.lineCap='round'
  const open=clamp(smile)
  const w=14+5*open
  if(open>.04){
    const path='M-'+w+' 0 Q0 '+(-5*open)+' '+w+' 0 C'+(w*.75)+' '+(26*open)+' '+(-w*.82)+' '+(26*open)+' -'+w+' 0'
    c.save()
    const blush=c.createLinearGradient(0,0,0,21*open)
    blush.addColorStop(0,'#862e32');blush.addColorStop(.31,'#b44643')
    blush.addColorStop(.7,'#e48376');blush.addColorStop(1,'#ffb5a6')
    shape(c,path,blush);c.clip(new Path2D(path))
    c.beginPath();c.ellipse(0,17*open,16,12*open,0,0,tau)
    const tongue=c.createLinearGradient(0,5*open,0,22*open)
    tongue.addColorStop(0,'#e47f73');tongue.addColorStop(1,'#ffb8a9')
    c.fillStyle=tongue;c.fill()
    if(open>.3)shape(c,'M-12 -3H12Q1 '+(8*open)+' -14 -3','#fffaf3')
    c.restore()
    line(c,path,'#ac544d',.89)
    line(c,'M-11 '+(-3*open)+'Q-3 '+(-5*open)+' 6 '+(-4*open),'#fff8efab',1.25)
  }else{
    line(c,'M-14 1Q-1 8 14 0','#ac544b',1.85)
    line(c,'M-3 9Q0 10 4 9','#fff9f4',1.6)
  }
  c.restore()
  for(const e of face.eyes){
    // Keep the painter's original irises and lash shading at rest.
    if(x||y)iris(c,face,e,x,y)
    if(close>.012)lid(c,e,view,close,smile)
  }
}
const eyeCache=new WeakMap()
function drawFace(r,view,mood,pose){
  const face=faces[view]
  if(!face)return
  const c=faceCanvas,[x,y]=face.origin
  // A walking head moves every step. Its gaze can hold for dozens of
  // steps, so reuse its texture and move only the mesh until it changes.
  const id=[view,mood.x,mood.y,mood.close,mood.smile].join('/')
  const previous=eyeCache.get(r.texture)
  if(previous?.canvas!==c||previous.id!==id){
    c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height)
    c.setTransform(3,0,0,3,-x*3,-y*3)
    expression(c,view,face,mood)
    r.texture('face',c.canvas,0,true)
    eyeCache.set(r.texture,{canvas:c,id})
  }
  const unit=view===15||view===60?2/3:1
  r.grid('face',[0,0,684,423],36,24,(u,v)=>pose((x+u/3)*unit,(y+v/3)*unit))
}
// Bounds include the painted lashes, but stop short of the eyebrow and fringe.
const lashes={
  0:['M425 305Q429 301 430 289L435 286L441 279L448 283Q464 278 477 285Q489 291 488 307Q485 327 462 328Q439 327 425 309Z',
     'M544 303Q546 288 558 284Q572 279 582 282L586 278L591 285L599 286L597 293L605 303L607 305L600 311Q590 332 562 327Q544 326 544 303Z'],
  15:['M461 300L468 295L472 285L476 286L483 274L488 278Q518 266 531 291L530 311Q522 327 497 322Q471 320 461 300Z',
    'M586 296Q593 274 614 276L621 270L624 278L633 279L630 286L642 297L631 312Q614 328 590 317Z'],
  30:['M440 207L442 204L442 199L446 196L448 190L453 190Q463 182 476 182L483 186L486 196Q491 212 470 217Q453 218 440 209Z','M517 187Q518 176 528 170L533 168L536 171L539 178L540 179L539 182Q540 201 528 203Q518 203 519 190Z'],
  45:['M436 203L441 198L442 194L446 191L448 186L452 187Q467 175 481 182Q489 197 478 207Q462 219 439 205Z',
     'M511 185Q514 172 524 167L527 169L530 175L531 177L529 182Q527 201 518 200Q513 200 511 185Z'],
  60:['M654 305L665 297L663 290L678 287Q704 267 720 279L724 273L731 283L721 289Q727 305 715 325Q680 329 654 305Z',
    'M755 294L774 280L765 319Q751 326 755 294Z'],
  75:['M1186 200L1199 188L1195 184L1205 179Q1219 168 1227 182L1224 210Q1217 216 1203 208Z'],
  90:['M673 302L685 291L691 277L698 278Q709 269 720 270L724 274L734 282L726 288L726 318Q723 329 697 315Z'],
  105:['M526 189Q534 170 547 169L546 191L541 201L532 194Z']
}
function lid(c,eye,view,amount,smile){
  const [ix,iy,rx,ry,side,w,h]=eye
  const off=view>=75?.54:view>.1?.23:.12
  const x=ix+off*w*side,y=iy-.1*h
  const roll=view<=15?0:view<=45?-.19:-.12
  const boundary=lashes[view][faces[view].eyes.indexOf(eye)]
  c.save()
  const art=c.getTransform()
  c.translate(x,y);c.rotate(roll);c.scale(side*w/22,h/22)
  const skin=c.createLinearGradient(ix,iy-ry*1.45,ix,iy+ry*1.2)
  skin.addColorStop(0,'#fdd6cb');skin.addColorStop(.45,'#fdddd2')
  skin.addColorStop(.76,'#ffdbcd');skin.addColorStop(1,'#f9c7b9')
  c.globalAlpha=smooth(0,.24,amount)
  const top=mix(-42,14-24*smile,amount),bottom=mix(40,14-24*smile,amount)
  const opening='M-22 4Q0 '+top+' 22 1Q0 '+bottom+' -22 4Z'
  const p=new Path2D(opening)
  p.rect(-65,-55,130,110)
  // Feather the matte across both the painted lash and the entire sclera,
  // so a highlight cannot escape from under the lid when the gaze moves.
  c.save()
  c.clip(p,'evenodd')
  c.setTransform(art)
  c.fillStyle=c.strokeStyle=skin
  c.lineJoin='round'
  for(const d of [eye[6],boundary]){
    const mask=new Path2D(d)
    c.fill(mask)
    c.lineWidth=view===0||view===15||view===60?3:1.65;c.stroke(mask)
    c.save();c.globalAlpha*=.35;c.lineWidth*=1.7;c.stroke(mask);c.restore()
  }
  c.restore()
  shape(c,'M-22 4Q0 '+(top-6)+' 22 -2Q31 1 34 -5L28 3L32 5Q26 7 21 4Q0 '+(top+2)+' -22 4Z','#442137')
  line(c,'M16 0q6 -1 8 -5','#652736',1.45)
  c.restore()
}
