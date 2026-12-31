// 用掌心与指尖的握点反推手腕，贴图随肤色变化，衣袖按当前穿搭绘制。
(function(root){
  'use strict'
  const {clip,group,move}=typeof module==='object'?require('./puppet'):root.BayPuppet
  // Atlas coordinates include a contact landmark and a point just inside
  // the wrist. A teaspoon, the edge of a tray and a pan handle all have
  // different contact points, even when the elbow stays in one place.
  // [left,top,right,bottom, contact x,y, wrist x,y, width,height]
  const gestures={
    flat:[8,164,480,442,337,308,86,270,12.6,7.9],
    pinch:[521,126,962,401,932,371,601,273,11.8,7.7],
    guard:[1033,159,1507,407,1354,323,1122,275,11.5,7.5],
    hold:[8,625,450,923,318,772,94,780,10.1,8.3],
    hook:[513,624,921,904,851,706,594,779,10.7,8],
    support:[977,654,1519,885,1318,781,1067,798,13.7,7.2],
    // Paper on a table calls for a relaxed palm. A short page turn
    // changes the fingers while the same wrist rides the same sleeve.
    curled:[24,178,490,390,413,342,105,294,13.7,5.95,2],
    glide:[524,140,1014,399,978,311,608,301,13.3,6.1,2],
    trace:[1044,115,1501,414,1476,133,1126,337,13.5,7.1,2],
    thumb:[22,661,457,882,426,741,100,783,12.1,6.1,2],
    leaf:[522,651,1013,899,971,731,603,790,13.7,6.2,2],
    tell:[1024,642,1517,909,1401,740,1100,820,15.7,7.4,2],
    // The throw is driven from the wrist, so the open hand, V and fist
    // can replace one another at the same point on a moving sleeve.
    fist:[12,128,419,421,88,285,88,285,13.1,8.4,1],
    scissors:[504,132,997,400,581,292,581,292,16.6,8.1,1],
    paper:[1013,73,1533,441,1097,290,1097,290,17.8,11.1,1],
    fingertip:[5,658,497,911,470,703,94,799,15.3,7.1,1],
    handle:[506,627,958,905,873,754,591,798,11.5,8.1,1],
    hello:[1016,563,1523,914,1403,728,1101,805,16.6,10.2,1]
  }
  // tilt is in the local frame of the prop, relative to its working hand.
  const poses={
    rock:['fist',0,true],paper:['paper',0,true],scissors:['scissors',0,true],
    loose:['curled',0,true],hang:['curled',0],aimDown:['curled',16,true],
    indicate:['fingertip',16,true],page:['thumb',0],offer:['glide',0,true],wave:['hello',-64,true],
    lantern:['handle',-7],lower:['curled',-64,true],aside:['curled',-19,true],
    release:['curled',0,true],ease:['curled',0],turn:['thumb',0,true],
    read:['leaf',0,true],point:['trace',0,true],explain:['tell',-19,true],
    rest:['flat',110],sort:['flat',47],pick:['pinch',5],guide:['guard',17],
    knife:['hold',91],pan:['hold',28,true],pot:['hold',-41],ladle:['hold',-19],
    lid:['guard',-17],spout:['hold',5],tongs:['hold',2],set:['pinch',40],
    cup:['hook',83],drink:['hook',2],under:['support',1],carry:['support',52],
    steady:['guard',48],bamboo:['hook',28],rim:['support',24],tray:['support',18],
    sticks:['hook',-7],spoon:['hook',-12],fork:['hook',-11],bread:['pinch',-8]
  }
  function gripArt(art,left,pose){
    const [shape,tilt,reverse]=poses[pose],sign=pose==='point'||left!==Boolean(reverse)?1:-1
    const [l,t,r,b,tipX,tipY,x,y,w,h,extra]=gestures[shape]
    const cx=pose==='loose'?x:tipX,cy=pose==='loose'?y:tipY
    let sx=sign*w/(r-l),sy=h/(b-t),angle=sign*tilt
    if((extra===2&&pose!=='loose')||pose==='wave'||pose==='indicate'){
      // Normalise page poses around two pins, in the local space of
      // the hand. The contact sits ten units along the forearm. Align
      // both pins before switching drawings, including mirrored thumbs.
      if(pose==='offer'||pose==='point'&&!left)sy=-sy
      const dx=(cx-x)*Math.abs(sx),dy=(cy-y)*sy,k=10/Math.hypot(dx,dy)
      angle-=sign*Math.atan2(dy,dx)*180/Math.PI
      sx*=k;sy*=k
    }
    // Round the overlap where bare skin goes inside the painted cuff.
    // A rectangular wrist otherwise protrudes when the forearm faces us.
    const heel='M'+(x+24)+' '+t+'H'+r+'V'+b+'H'+(x+24)+'V'+(y+76)+
      'Q'+(x-86)+' '+y+' '+(x+24)+' '+(y-76)+'Z'
    const sheet=extra===2?'paper-hands':extra?'acquaint':'hands'
    const image=clip(heel,'<image href="scene-'+sheet+'.png" width="1536" height="1024"/>')
    const palm=group('data-hand-pose="'+pose+'" data-wrist="'+x+' '+y+'" data-hold="'+cx+' '+cy+
      '" transform="rotate('+angle+') scale('+sx+' '+sy+') translate('+-cx+' '+-cy+')"',art.skin(image))
    function wrist([time,X,Y,a=0]){
      const rad=(angle+a)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
      const dx=(x-cx)*sx,dy=(y-cy)*sy
      return [time,X+dx*c-dy*s,Y+dx*s+dy*c]
    }
    return {palm,wrist}
  }
  // Swap finger poses without moving either the wrist or the contact.
  // A loose hand is anchored at its wrist only and cannot hold an item.
  function aligned(art,left,base,pose){
    const palm=gripArt(art,left,pose)
    const [,u,v]=base.wrist([0,0,0]),[,x,y]=palm.wrist([0,0,0])
    const span=Math.hypot(x,y)
    if(!span||!(u||v))throw new Error('Hand pose needs two pins')
    const scale=Math.hypot(u,v)/span
    const turn=(Math.atan2(v,u)-Math.atan2(y,x))*180/Math.PI
    return move('rotate('+turn+') scale('+scale+')',palm.palm)
  }
  function forearm(track,wrist){
    const out=[wrist(track[0])]
    for(let j=1;j<track.length;j++){
      const [t,x,y,a=0]=track[j-1],[end,X,Y,A=0]=track[j]
      const travel=Math.hypot(X-x,Y-y)+Math.abs(A-a)*.16
      if(travel>1.5){
        // Sample the very same ease-in-out cubic as the prop in both
        // dimensions. The sleeve rotates and foreshortens between samples.
        const n=Math.max(4,Math.ceil(travel/2.2))
        for(let i=1;i<n;i++){
          const u=i/n,phase=u*(1.26+u*(-.78+u*.52)),w=u*u*(3-2*u)
          out.push(wrist([t+(end-t)*phase,x+(X-x)*w,y+(Y-y)*w,a+(A-a)*w]))
        }
      }
      out.push(wrist(track[j]))
    }
    return out
  }
  // A static hold has the same wrist-to-grip relation as a moving prop.
  function steady(art,left,pose,x,y){
    const {palm,wrist}=gripArt(art,left,pose)
    const [,u,v]=wrist([0,x,y])
    return {arm:art.tableArm(u,v),palm:move('translate('+x+' '+y+')',palm)}
  }
  // In a seated view the elbow stays close to the ribs. Project the
  // wrist in the same chest plane for the pinching and supporting arms.
  function tableElbow(_pose,x,y){
    // As the wrist crosses the jacket, keep some visible forearm in
    // front of the upper sleeve. Ease out of the fold on either side.
    const d=Math.max(0,1-Math.hypot((x-34)/9,(y-49.5)/10))
    const fold=d*d*(3-2*d)
    return [30.6+(x-32)*.24-3.1*fold,51.2+(y-52)*.24+3*fold]
  }
  const api={gripArt,aligned,forearm,steady,tableElbow}
  if(typeof module==='object')module.exports=api
  else root.BayHands=api
})(globalThis)
