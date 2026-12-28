// Eyelids in the same painting coordinates as the face. The open part exposes
// the original iris. Only the lid and the lash are painted over it.
const eyelidArt=[
  {origin:[518,184],eyes:[
    [586,277,-.38,-1,24,24,'M547 273L553 272L555 260L562 258Q584 245 604 258L612 264L611 285L591 299Q569 305 552 296L548 290L550 286Z'],
    [686,239,-.38,1,23,23,'M654 245Q655 223 672 214Q680 210 689 210L693 205L696 210Q704 213 714 213L720 223L729 222L721 234L718 247Q701 264 671 261Q661 257 654 245Z']
  ]},
  {origin:[378,132],eyes:[
    [463,198,-.18,-1,19,16,'M436 202L442 195L446 187L452 184L463 179Q477 176 485 187L481 204Q474 214 458 211L443 208Z'],
    [519,188,-.16,1,10.1,15,'M510 181L516 169L524 166L535 174L530 184L527 198L517 200L511 195Z']
  ]},
  {origin:[608,207],eyes:[
    [710,298,-.10,-1,20,25,'M674 302L685 291L691 277L698 278Q709 269 720 270L724 274L733 282L726 288L725 314Q723 329 697 313Z']
  ]}
]
let lids
function eyelids(){lids=layer(690,414)}
function drawLids(r,view,amount,pose){
  if(amount<.015)return
  const c=lids,{origin:[l,t],eyes}=eyelidArt[view]
  c.resetTransform()
  c.clearRect(0,0,c.canvas.width,c.canvas.height)
  c.setTransform(3,0,0,3,-3*l,-3*t)
  for(const [x,y,angle,side,w,h,boundary] of eyes){
    c.save()
    c.clip(new Path2D(boundary))
    c.translate(x,y);c.rotate(angle);c.scale(side*w/22,h/22)
    const skin=c.createLinearGradient(0,-29,0,22)
    skin.addColorStop(0,'#ffceb8')
    skin.addColorStop(.45,'#ffdbcc')
    skin.addColorStop(.8,'#ffe5d6')
    skin.addColorStop(1,'#ffccb9')
    c.globalAlpha=smooth(0,.26,amount)
    c.fillStyle=skin;c.fillRect(-50,-46,102,93)
    const top=mix(-37,15,amount),bottom=mix(42,15,amount)
    if(amount<.99){
      c.globalCompositeOperation='destination-out'
      shape(c,'M-22 4Q0 '+top+' 22 1Q0 '+bottom+' -22 4Z','#000')
      c.globalCompositeOperation='source-over'
    }
    c.restore()
    c.save();c.translate(x,y);c.rotate(angle);c.scale(side*w/22,h/22)
    c.globalAlpha=smooth(0,.26,amount)
    shape(c,'M-22 4Q0 '+(top-6)+' 22 -2Q31 1 34 -5L28 3L32 5Q26 7 21 4Q0 '+(top+2)+' -22 4Z','#442137')
    line(c,'M16 0q6 -1 8 -5','#652736',1.4)
    c.restore()
  }
  r.texture('lids',c.canvas,0,true)
  r.grid('lids',[0,0,690,414],36,24,(x,y)=>pose(l+x/3,t+y/3))
}
