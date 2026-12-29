// Reuse the uncurled hand and the matching cuff from the profile painting.
// The three painted links share a seam at the elbow and at the wrist.
const sleeveJoints=[[584,597],[558,705],[521,845],[482,968]]
// The puffy shoulder stays sewn to the bodice. Pivot the sleeve inside it.
const armAnchors={
  0:[[400,569],[626,569]],15:[[286,379],[435,379]],30:[[412,380],[551,382]],
  45:[[401,381],[518,384]],60:[[385,393],[488,390]],75:[[1141,394],[1212,389]],
  90:[[584,594],[675,583]],105:[[495,361],[478,373]],120:[[1221,368],[1169,374]],
  135:[[421,370]],150:[[1183,369]]
}
function shoulderTravel(g,angle,near,scale){
  const stride=(near?1:-1)*scale*cos(g.phase+.14)*(1-(g.rest||0))
  return [(17*sin(angle)+4*cos(angle))*stride,(4*cos(angle)-2)*stride]
}
function reach(g,near,yaw){
  // Leg 0 trails at phase zero, so its arm leads. Let the elbow release
  // before the hand. The two arms have slightly different resting angles.
  const sign=near?1:-1
  const beat=g.phase+(near?0:PI)
  const drive=cos(beat-.04),follow=cos(beat-.39),relax=cos(beat-.81)
  const travel=sin(yaw),across=cos(yaw)
  const arc=1-.19*abs(g.turn)+.05*g.breeze+.044*g.inhale
  const angles=[
    [-.16+arc*.42*drive-.02*sign,.32-.07*drive],
    [.27+arc*.51*follow+.066*cos(2*beat-.3),.29-.12*follow],
    [.04+arc*.44*relax+.028*sign+.042*sin(2*beat-.92),.05-.115*relax]
  ]
  const axes=angles.map(([a,b])=>{
    const forward=sin(a),side=-sign*sin(b)*cos(a)
    return [travel*forward+across*side,cos(a)*cos(b)+.08*(across*forward-travel*side)]
  })
  return g.rest?restArm(g,near,axes):axes
}
function sleevePose(g,near,yaw,[cx,cy],scale,attach){
  const axes=reach(g,near,yaw)
  const flip=near?1:-1
  const [sx,sy]=shoulderTravel(g,yaw,near,scale)
  let x=cx,y=cy
  const links=axes.map(([f,d],i)=>{
    const [u,v]=sleeveJoints[i],[a,b]=sleeveJoints[i+1]
    const dx=a-u,dy=b-v,len=Math.hypot(dx,dy)
    const ox=x,oy=y
    // Shorten only along a receding limb. Keep the cross section and fingers.
    const width=scale*flip/Math.hypot(f,d)
    x+=scale*len*f;y+=scale*len*d
    return (px,py)=>{
      const w=((px-u)*dy-(py-v)*dx)/len*width
      const along=((px-u)*dx+(py-v)*dy)/len*scale
      return [ox+along*f+w*d,oy+along*d-w*f]
    }
  })
  return (x,y)=>{
    const j=y<782?0:1
    const [a,b]=links[j](x,y),[c,d]=links[j+1](x,y)
    const blend=j?smooth(822,868,y):smooth(668,745,y)
    const release=smooth(590,678,y)
    const [px,py]=attach(mix(a,c,blend)+sx*release,mix(b,d,blend)+sy*release)
    return [px,py,near?1:.94]
  }
}
function paintSleeve(r,g,near,yaw,shoulder,scale,attach){
  r.grid('sleeve',[442,580,636,988],24,52,sleevePose(g,near,yaw,shoulder,scale,attach))
}

// The back painting has its own hands disappearing behind the skirt.
const rearSleeves={165:[{
    name:'backLeft',bounds:[130,395,248,580],pivot:[220,429],swing:4,wrist:[179,501,-3,0],
    edge:'M205 400L244 424L230 456L224 475L201 498L192 510L180 528L161 553L138 550Z'
  },{
    name:'backRight',bounds:[382,370,515,589],pivot:[408,389],swing:-4.1,wrist:[454,506,3.5,0],
    edge:'M385 385L477 377L506 567L482 577L449 533L431 498L413 471L396 431Z'
  }],180:[{
    name:'left',bounds:[226,380,355,592],pivot:[323,409],swing:5,wrist:[277,495,-4,0],
    edge:'M293 388L347 424L317 472L258 587L225 589L220 554Z'
  },{
    name:'right',bounds:[485,380,616,592],pivot:[515,409],swing:-5,wrist:[560,495,4,0],
    edge:'M545 388L491 424L521 472L580 587L613 589L618 554Z'
  }]}
function splitRear(r,body,deg){
  for(const a of rearSleeves[deg]){
    const cloth=layer(1536,1024)
    const path=new Path2D(a.edge)
    cloth.clip(path);cloth.drawImage(body.canvas,0,0)
    r.texture(a.name+deg,cloth.canvas)
    body.save();body.clip(path)
    body.clearRect(a.pivot[0]-100,a.pivot[1]+10,200,200)
    body.restore()
  }
}
function erase(c,path){
  c.save()
  c.globalCompositeOperation='destination-out'
  shape(c,path,'#000')
  c.restore()
}
// Replace the raised forearm at the collar with the unobstructed bow, trim
// and buttons from the other painting. The standing portrait stays intact.
function lowerCollar(c,midturn){
  c.save()
  c.globalCompositeOperation='source-over'
  c.transform(.777,-.018,.035,.782,-48,6)
  const clip='M526 490Q536 483 561 480L574 478L582 463L595 442L609 431Q616 383 660 388L678 391L677 418L662 442L661 471L637 519L617 536L601 562L541 585L519 554Z'
  c.clip(new Path2D(clip))
  const cloth=c.createLinearGradient(527,490,618,514)
  cloth.addColorStop(0,'#463a65');cloth.addColorStop(.7,'#221d34');cloth.addColorStop(1,'#544368')
  c.fillStyle=cloth;c.fillRect(508,379,199,203)
  c.save()
  c.transform(1.39,.048,-.12,1.39,41,-50)
  c.drawImage(midturn,380,269,139,148,380,269,139,148)
  c.restore()
  shape(c,'M511 530Q557 490 587 523L614 579L522 601Z','#d1baca')
  shape(c,'M522 552Q550 513 617 564L526 591Z','#9c829c')
  shape(c,'M555 589L620 546L618 579Z','#342943')
  c.restore()
}
function revealSkirt(c,left,top,right,bottom){
  const dark=c.createLinearGradient(left,top,right,bottom)
  dark.addColorStop(0,'#29223b');dark.addColorStop(.36,'#514468')
  dark.addColorStop(.72,'#322945');dark.addColorStop(1,'#201a35')
  c.save();c.globalCompositeOperation='destination-over'
  c.fillStyle=dark;c.fillRect(left,top,right-left,bottom-top)
  c.restore()
}
function freeTurn(c,deg,midturn){
  if(deg===30){
    lowerCollar(c,midturn)
    erase(c,'M543 388Q557 389 567 376L573 391L723 494V608L677 589L615 548L592 517L556 468L530 440Z')
    revealSkirt(c,510,413,547,458)
  }else{
    erase(c,'M1240 423L1373 424V494L1268 478L1237 447Z')
    erase(c,'M1122 396Q1142 385 1168 393L1152 522L1136 575Q1133 627 1115 649L1095 646L1083 618L1099 573L1101 502Z')
    revealSkirt(c,1080,378,1170,656)
  }
}
function freeThreeQuarter(c,source){
  // Both elbows originally sat in front of this apron. Continue the belt,
  // then align its twin in the same sheet using the two brass buttons.
  erase(c,'M517 389L530 382L550 402L658 407L738 449V558H614L561 490L519 445L515 424Z')
  erase(c,'M393 379L417 384L432 411L487 423L537 431L551 486L501 481L439 475L373 451L369 439Z')
  c.save()
  c.globalCompositeOperation='destination-over'
  const drape=c.createLinearGradient(389,394,437,459)
  drape.addColorStop(0,'#282039');drape.addColorStop(.46,'#4d4365')
  drape.addColorStop(.58,'#352c50');drape.addColorStop(1,'#211e38')
  shape(c,'M386 372L433 374H519V426L534 470L486 485L403 494L373 452Q400 423 386 372Z',drape)
  shape(c,'M353 414Q398 402 414 423L364 468L351 452Z','#e6cdca')
  shape(c,'M365 461Q385 430 415 424L396 446Z','#a2879b')
  line(c,'M380 464Q408 413 435 419','#35223d',2)
  c.restore()
  c.save()
  const edge='M430 384L522 389L516 423L523 439L539 456L553 480L553 497L439 496L426 463L427 442Z'
  c.clip(new Path2D(edge))
  shape(c,edge,'#f6dfd2')
  c.translate(1554,1);c.scale(-1,1)
  c.drawImage(source,0,0)
  c.restore()
}
function freeRear(c){
  erase(c,'M1241 379L1337 359L1343 457L1242 432Z')
  const edge='M1198 377Q1216 363 1242 365L1249 419L1277 480L1281 527L1296 570L1282 611L1261 610L1239 532L1226 499L1211 473Z'
  erase(c,edge)
  c.save()
  c.globalCompositeOperation='destination-over'
  const fold=c.createLinearGradient(1208,472,1287,449)
  fold.addColorStop(0,'#302945');fold.addColorStop(.26,'#514468')
  fold.addColorStop(.55,'#3f3554');fold.addColorStop(1,'#201934')
  const path='M1184 368L1243 354Q1238 410 1256 440Q1279 483 1304 534V621L1261 628Q1236 541 1210 485Z'
  line(c,'M1243 369Q1238 410 1256 440Q1279 483 1304 534','#28213b',2)
  shape(c,'M1248 436Q1259 443 1265 455Q1272 472 1295 491L1289 521Q1271 506 1279 494Q1261 492 1265 482Q1250 467 1254 460Z','#dbc3c1')
  shape(c,path,fold)
  c.restore()
}
