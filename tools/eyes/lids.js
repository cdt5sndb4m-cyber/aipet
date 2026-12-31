// Offline drawing coordinates use the same doubled, local 360 × 184 window
// as rigs.cjs. Each outline follows the old *lashes*, including their tips.
// The moving line runs from the nasal corner to the temple on both sides.
const eyelids={
  // Inner x,y, outer x,y, half-height and the part covered by the moving lid.
  shen:[
    [301,220,196,238,38,'M168 253Q176 159 244 166Q294 171 308 206L310 238L260 264Q225 271 168 253Z'],
    [410,153,514,131,37,'M396 146Q403 103 430 93L458 86L473 74L477 86L514 89L511 98L531 110L550 108L518 157L489 183L437 188Z']],
  chengxi:[
    [294,222,163,242,44,'M122 246Q145 191 186 176Q250 145 300 184L303 235L225 263Q162 275 122 246Z'],
    [412,157,542,135,44,'M406 163Q412 108 467 92L485 75L490 88L516 86L542 75L538 94L562 106L589 99L554 134L539 164L509 185L439 193Z']],
  tangli:[
    [279,221,133,246,54,'M91 266Q102 145 194 134Q266 123 287 181L287 248L224 284L162 284Z'],
    [431,149,578,125,53,'M418 139Q426 72 504 60L521 50L539 66Q594 79 625 112L586 158L540 195L500 201L459 204Z']],
  claude:[
    [320,215,248,235,29,'M220 237L249 225L242 212L253 214Q282 191 321 205L328 217Q286 244 249 248Z'],
    [406,174,487,145,30,'M398 180Q409 147 446 136L463 124L461 132L482 125L480 134L503 126L488 144L483 159Q442 154 403 181Z']],
  qwen:[
    [320,209,249,232,30,'M228 238L245 221L243 213L254 213Q285 184 322 198L326 213Q266 249 243 246Z'],
    [406,170,484,144,31,'M399 177Q403 141 436 135L468 122L467 129L483 125L481 133L502 127L501 145L493 158Q444 154 399 177Z']],
  gpt:[
    [310,167,230,171,26,'M204 159L227 156L222 139L248 141L243 132Q289 130 315 158L308 191Q273 210 241 192Z'],
    [381,153,460,137,26,'M377 150Q380 121 427 115L441 107L438 115L462 109L454 123L490 118L448 165L413 181L385 174Z']],
  glm:[
    [290,172,184,193,41,'M136 195Q175 164 181 136L200 142L203 129L222 138Q274 119 298 165L289 205Q239 231 192 208Z'],
    [398,135,506,105,40,'M389 138L399 107Q418 87 437 86L452 75L453 82L478 72L478 82L501 81L495 88L531 97L506 117L493 143L464 160L409 161Z']],
  yuanbao:[
    [285,190,153,201,50,'M110 198Q135 174 119 146L157 129L159 112L186 118Q236 98 285 138L294 195L215 231L153 224Z'],
    [404,141,537,119,51,'M397 133Q394 92 430 76L456 56L456 68L482 61L477 72L525 67L521 80L553 80L539 96L579 115L549 134L532 169L507 187L425 182Z']],
  wenxin:[
    [297,178,187,192,35,'M133 198Q163 186 178 151L208 138L207 130L236 141Q284 125 315 163L299 197L254 216L202 208Z'],
    [406,151,505,124,34,'M394 149Q397 113 436 104L461 92L462 97L482 86L480 100L504 92L504 107L536 115L496 133L474 162Q429 180 401 170Z']],
  gemini:[
    [288,185,173,207,44,'M149 208L159 199L147 182L175 179L166 167L191 157L174 147L202 151Q252 126 291 166L293 209L256 231L207 231Z'],
    [399,134,513,110,41,'M387 132Q393 79 455 73L467 60L469 71L494 61L487 73L510 70L505 81L521 86L516 97L548 94L519 120L503 153L480 169L405 166Z']],
  grok:[
    [304,180,224,188,26,'M202 181L216 174L209 157L231 157L226 147L241 152Q297 137 307 168L306 192L266 208L234 201Z'],
    [385,141,465,118,27,'M377 145Q381 109 411 103L426 92L426 99L445 87L446 98L476 88L471 98L497 92L477 129L455 161L403 164Z']],
  kimi:[
    [295,191,194,201,29,'M164 202L198 184L180 175L210 173L199 164L224 164Q263 152 300 174L298 201L252 218L211 216Z'],
    [388,140,482,108,30,'M380 145Q383 113 428 100L458 81L458 90L495 79L492 87L522 83L488 115L473 152L407 158Z']],
  doubao:[
    [297,189,198,207,37,'M176 211L190 199L181 182L203 180L197 155L221 156L214 144L245 146Q285 136 307 184L296 209L268 227L215 220Z'],
    [388,133,488,111,39,'M380 133Q377 98 409 89L417 78L434 82L456 73L455 83L489 77L482 90L516 102L492 124L469 164L406 169Z']],
  qianqian:[
    [300,150,232,161,24,'M210 168L220 144L235 123L251 125Q279 108 305 134L301 162L267 177L233 170Z'],
    [376,122,446,109,25,'M370 117Q382 90 403 91L420 82L421 88L446 89L444 99L462 109L445 129L425 145L385 144Z']],
  wenwen:[
    [307,155,237,166,28,'M222 166L238 146L228 139L242 136L236 125L252 125L248 115L265 120Q298 111 315 140L311 169Q280 189 238 175Z'],
    [388,111,459,99,28,'M382 103Q397 72 417 76L424 65L425 74L446 68L444 75L464 81L461 91L478 97L456 111L432 139L399 140Z']]
}
// Only extend the colour of a lock across pixels occupied by the old
// outer lashes. This preserves the temple line when the lids move below
// the original corner. The glasses on Wandeng stay above the skin as well.
const temples={
  shen:[
    ['M130 283V128H165Q170 164 194 198L180 189Q177 223 192 253Q201 270 232 280Z','#696891','#392e49'],
    ['M447 27Q485 99 540 107Q534 147 508 170Q563 130 586 59Z','#514f78','#2a223b']],
  chengxi:[
    ['M90 250V110H157Q138 190 157 229Q169 267 197 280Z','#58787a','#33484b'],
    ['M530 51Q590 115 533 204L643 101Z','#607f7f','#364951']],
  tangli:[
    ['M65 300V106H151Q144 156 128 187Q112 217 95 237Q111 270 147 295Z','#a15135','#6a2e1d'],
    ['M578 43Q635 115 570 202L667 183V97Z','#ab6748','#713325']],
  claude:[
    ['M184 256V206H216Q219 226 232 236Q244 243 261 264Z','#bf5e39','#7b382a'],
    ['M486 108Q495 152 479 186L544 145V100Z','#ee8853','#ad4934']],
  qwen:[
    ['M198 269V192H234Q235 230 244 240Q260 251 270 266Z','#9387d1','#5a476d'],
    ['M484 108Q495 139 487 186L551 137V100Z','#a79add','#72557f']],
  glm:[
    ['M100 229V93H194Q174 154 161 182Q172 204 219 235Z','#463245','#24182d'],
    ['M495 50Q534 120 483 185L600 134V50Z','#493441','#2f1d2b']],
  gemini:[
    ['M95 238V125H164Q164 166 158 198Q158 224 201 247Z','#6963ae','#443055'],
    ['M490 30Q541 98 501 175L584 137V30Z','#aa94d8','#804d83']],
  yuanbao:[
    ['M79 239V62H150Q139 175 167 212Q176 223 192 228L118 230Z','#ed9c5b','#a35139'],
    ['M487 40Q581 96 523 179L610 145V56Z','#eb994c','#993b23']],
  wenxin:[
    ['M92 229V105H245Q217 140 179 177Q177 189 206 216Z','#392638','#200f24'],
    ['M470 46Q515 92 493 174L561 149V46Z','#3d2431','#211121']],
  doubao:[
    ['M130 124H183Q175 199 211 232L130 240Z','#9789cb','#604263'],
    ['M472 42Q515 115 468 175L551 144V45Z','#ae95d1','#804f8f']],
  grok:[
    ['M151 201V112H220Q206 154 224 188L254 225Z','#ecac80','#9e5437'],
    ['M475 52Q473 98 459 158L556 151V50Z','#f3c38c','#ad603f']],
  kimi:[
    ['M116 172L195 152L184 202L218 229H115Z','#d1bcd5','#794b66'],
    ['M483 64Q494 108 475 157L539 129V52Z','#ceb2d7','#935977']],
  gpt:[
    ['M130 239L215 125Q208 176 254 217Z','#e6cddd','#9d506c'],
    ['M452 53Q485 117 446 168L521 133V59Z','#e7caea','#a26685']],
  qianqian:[
    ['M190 88H225Q219 156 249 184L188 210Z','#58777a','#424058'],
    ['M412 50Q467 86 446 150L510 122V53Z','#57736e','#473644']],
  wenwen:[
    ['M155 91H242Q227 151 242 192L155 218Z','#e98e9a','#7d3446'],
    ['M440 35Q474 87 444 144L512 120V42Z','#e191af','#984062']]
}
// Where a painted lash lies over a strand, interpolate just the missing
// hair between two clean cross-sections of that same lock. Outside that
// band retain the artist's original colour. This only runs in the exporter.
const bands={
  shen:[[153,271,.12],[87,146,-.25]],chengxi:[[168,263,.32],[61,165,-.13]],
  tangli:[[148,275,-.34],[65,152]],glm:[[138,205,-.15],[78,134,-.2]],
  gemini:[[157,222],[67,130]],yuanbao:[[110,238,.14],[63,169,.08]],
  kimi:[[152,213,.14],[68,136,-.06]],grok:[[141,211,.22],[78,154,-.21]],
  wenxin:[[127,219,-.7],[74,152,.5]],doubao:[[154,232,.08],[71,135,-.04]],
  gpt:[[140,190],[105,153]],qianqian:[[130,169],[86,125]],
  wenwen:[[133,177],[83,122]]
}
const strands=new Map()
function repairLock(source,rig,id,side,lock,fill){
  const key=id+side
  if(strands.has(key))return strands.get(key)
  const field=document.createElement('canvas')
  const w=field.width=360,h=field.height=184
  const c=field.getContext('2d',{willReadFrequently:true})
  c.drawImage(source,-rig[0],-rig[1])
  const pixels=c.getImageData(0,0,w,h)
  const [topY,bottomY,slope=0]=bands[id][side]
  const a=Math.round(topY/2),b=Math.round(bottomY/2)
  const fallback=fill.slice(1).match(/../g).map(s=>parseInt(s,16))
  const sign=side?1:-1
  const colour=(x,y)=>{
    // Stay a few pixels on the hair side of the seam. Exclude the
    // transparent outside of the portrait and loose strands at the edge.
    for(let d=0;d<30;d++){
      const u=x+sign*d,k=(u+y*w)*4
      if(u<=1||u>=w-1)break
      if(!c.isPointInPath(lock,(u-2*sign)*2,y*2)||pixels.data[k+3]<248)continue
      const rgb=Array.from(pixels.data.subarray(k,k+3))
      if(rgb.some((v,i)=>Math.abs(v-fallback[i])>78))continue
      return rgb
    }
    return fallback
  }
  const stripe=y=>Array.from({length:w},(_,x)=>colour(x,y))
  const upper=stripe(a),lower=stripe(b)
  for(let x=side?180:0;x<(side?w:180);x++){
    for(let y=a+1;y<b;y++){
      const top=upper[x+Math.round((a-y)*slope)]||fallback
      const bottom=lower[x+Math.round((b-y)*slope)]||fallback
      const k=(x+y*w)*4,f=(y-a)/(b-a)
      for(let i=0;i<3;i++)pixels.data[k+i]=top[i]*(1-f)+bottom[i]*f
      pixels.data[k+3]=255
    }
  }
  c.putImageData(pixels,0,0)
  strands.set(key,field)
  return field
}
function extendLocks(ctx,locks,source,rig,id){
  ctx.save()
  ctx.globalCompositeOperation='source-atop'
  for(const [i,[d,body,shadow]] of locks.entries()){
    const lock=new Path2D(d)
    ctx.fillStyle=body;ctx.fill(lock)
    ctx.save();ctx.clip(lock)
    if(bands[id])ctx.drawImage(repairLock(source,rig,id,i,lock,body),0,0,720,368)
    else{
      ctx.globalAlpha=.76
      if(i)ctx.drawImage(source,rig[0]+238,rig[1]+77,24,7,476,99,48,93)
      else ctx.drawImage(source,-2*rig[0]+18,-2*rig[1],2508,2508)
    }
    ctx.restore()
    ctx.strokeStyle=shadow;ctx.lineWidth=2.25;ctx.stroke(lock)
  }
  ctx.restore()
}
// A newly drawn pair of open eyes belongs to each smiling portrait. Use
// landmarks rather than stretching the entire face or exposing its hair.
const readingEyes={
  // Pupil in source and target, uniform scale, tilt, art boundary, aperture, iris radius.
  claude:[
    [249,576,288,224,.405,-.075,
      'M86 606L127 586L107 573L154 574L130 551L160 557L159 539L185 549Q258 505 332 574L300 603L191 642L161 631Z',
      'M156 599Q210 531 317 576L300 594L214 623Q175 632 156 599Z',48,43],
    [542,490,446,160,.416,-.066,
      'M454 534Q470 462 548 426L584 396L580 421L621 403L609 427L648 415L630 432L682 423L640 468L625 506L502 542Z',
      'M470 524Q526 430 628 457L606 505L519 531Z',47,45]],
  qwen:[
    [1036,572,289,220,.403,-.05,
      'M884 606L919 586L901 575L940 574L916 560L948 564L941 541L978 544L972 519L994 534Q1061 509 1119 571L1088 598L979 640Z',
      'M948 599Q999 526 1101 571L1085 590L988 623Q965 623 948 599Z',48,45],
    [1312,495,447,155,.417,-.076,
      'M1230 531Q1247 460 1317 434L1346 412L1344 436L1377 417L1368 439L1404 430L1393 445L1453 452L1406 486L1395 517L1274 546Z',
      'M1252 513Q1307 436 1398 479L1387 514L1306 529L1271 535Z',48,44]]
}
function reading(ctx,source,params,x,y){
  const [u,v,tx,ty,k,angle,outline,window,rx,ry]=params
  ctx.save()
  ctx.translate(tx,ty);ctx.rotate(angle);ctx.scale(k,k);ctx.translate(-u,-v)
  ctx.clip(new Path2D(outline))
  ctx.drawImage(source,0,0)
  if(x||y){
    // Keep the eyelids on their original corners. Small movements use
    // only the exposed part of the iris; they never drag a second lash.
    ctx.clip(new Path2D(window))
    const dx=x*rx*.235+y*3,dy=y*ry*.13-x*2.8
    ctx.translate(dx,dy)
    ctx.beginPath()
    ctx.ellipse(u,v,rx+1,ry+4,-.3,0,Math.PI*2)
    ctx.clip()
    ctx.drawImage(source,0,0)
  }
  ctx.restore()
}
function paintCast(ctx,source,ref,id,rig,pose,fringe){
  const [,,,skin,blush,ink,...eyes]=rig
  const [x,y,closed=0,smile=0]=pose
  const original=readingEyes[id]
  if(original&&smile)return
  if(!original&&!closed)return paintEyes(ctx,source,rig,pose,fringe)
  for(const [i,eye] of eyes.entries()){
    let [cx,cy,rx,ry,,outline,l,t,r,b]=eye
    if(original){
      cx=original[i][2];cy=original[i][3];ry=30
    }
    const [ax,ay,bx,by,height,mask]=eyelids[id]?.[i]||
      (i?[l,t,r,b,ry,outline]:[r,b,l,t,ry,outline])
    const path=new Path2D(mask)
    const base=ctx.getTransform()
    const cover=()=>{
      const gradient=ctx.createLinearGradient(cx,cy-height*1.6,cx+height*.48,cy+height*1.36)
      gradient.addColorStop(0,id==='yuanbao'?'#ffdcc8':blush)
      gradient.addColorStop(.32,skin)
      gradient.addColorStop(.56,skin)
      gradient.addColorStop(id==='tangli'||id==='yuanbao'?.88:1,blush)
      ctx.save()
      ctx.fillStyle=ctx.strokeStyle=gradient
      ctx.lineJoin='round'
      ctx.lineWidth=12;ctx.globalAlpha=.18;ctx.stroke(path)
      ctx.lineWidth=7;ctx.globalAlpha=.4;ctx.stroke(path)
      ctx.lineWidth=3;ctx.globalAlpha=1;ctx.stroke(path);ctx.fill(path)
      ctx.restore()
    }
    if(original){
      cover()
      if(closed<1)reading(ctx,ref,original[i],x,y)
      if(!closed)continue
    }
    // Keep the lower part of the actual iris visible while the upper lid
    // descends. The two partial poses have different widths. In full closure
    // fill the whole eye, including the one-pixel glint at the inner corner.
    ctx.save()
    ctx.transform((bx-ax)/2,(by-ay)/2,0,height,(ax+bx)/2,(ay+by)/2)
    const top=smile?-.42:closed===1?.28:closed>.5?-.11:-.56
    const bottom=closed>.5?.54:.79
    ctx.save()
    if(closed<1){
      const aperture=new Path2D('M-1 .04Q-.04 '+(top*2)+' 1 0Q-.08 '+(bottom*2)+' -1 .04Z')
      aperture.rect(-6,-6,12,12)
      ctx.clip(aperture,'evenodd')
    }
    ctx.setTransform(base)
    cover()
    ctx.restore()
    const curve=top*2,w=smile?.42:.33
    ctx.lineCap='round'
    ctx.lineWidth=.048
    ctx.strokeStyle='#a74f4b4d'
    ctx.stroke(new Path2D('M-.91 -.11Q-.2 '+(curve-.66)+' .87 -.26'))
    const lash=new Path2D('M-1.04 .08Q-.02 '+(curve-w)+' .98 -.14L1.25 -.34Q1.18 -.11 1.09 -.06L1.22 -.06Q1.06 .14 .85 .1Q-.05 '+(curve+.14)+' -1.04 .08Z')
    const color=ctx.createLinearGradient(-1,0,1.26,0)
    color.addColorStop(0,'#b9645a');color.addColorStop(.31,ink);color.addColorStop(.79,ink);color.addColorStop(1,'#752e35')
    ctx.fillStyle=color;ctx.fill(lash)
    ctx.fill(new Path2D('M.38 '+(top*.77-.09)+'Q.76 '+(top*.5-.08)+' .88 '+(top*.45-.35)+'L.78 '+(top*.47-.03)+'Z'))
    if(closed<1){
      ctx.lineWidth=.04;ctx.strokeStyle='#af5c51a3'
      ctx.stroke(new Path2D('M-.76 '+(bottom*.43)+'Q-.12 '+(bottom*1.84)+' .91 .09'))
    }
    ctx.restore()
  }
  // Keep the painted locks above both the eyelid and the outer lash.
  extendLocks(ctx,temples[id]||fringe||[],source,rig,id)
}
