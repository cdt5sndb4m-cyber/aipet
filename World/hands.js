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
    // The throw is driven from the wrist, so the open hand, V and fist
    // can replace one another at the same point on a moving sleeve.
    fist:[15,135,422,417,88,285,88,285,13.2,8.3,1],
    scissors:[516,140,994,389,581,292,581,292,16.3,7.8,1],
    paper:[1026,83,1529,436,1096,289,1096,289,17.9,11.6,1],
    index:[18,668,494,900,477,705,82,795,16.2,7.9,1],
    page:[516,635,960,900,926,747,581,799,12.3,8.4,1],
    hello:[1027,575,1512,905,1355,736,1102,805,15.6,10.7,1]
  }
  // tilt is in the local frame of the prop, relative to its working hand.
  const poses={
    rock:['fist',0,true],paper:['paper',0,true],scissors:['scissors',0,true],
    indicate:['index',0,true],page:['page',0],offer:['page',0,true],wave:['hello',-50,true],
    rest:['flat',110],sort:['flat',47],pick:['pinch',5],guide:['guard',17],
    knife:['hold',91],pan:['hold',28,true],pot:['hold',-41],ladle:['hold',-19],
    lid:['guard',-17],spout:['hold',5],tongs:['hold',2],set:['pinch',40],
    cup:['hook',83],drink:['hook',2],under:['support',1],carry:['support',52],
    steady:['guard',48],bamboo:['hook',28],rim:['support',24],tray:['support',18],
    sticks:['hook',-7],spoon:['hook',-12],fork:['hook',-11],bread:['pinch',-8]
  }
  function gripArt(art,left,pose){
    const [shape,tilt,reverse]=poses[pose],sign=left!==Boolean(reverse)?1:-1
    const [l,t,r,b,cx,cy,x,y,w,h,extra]=gestures[shape],sx=sign*w/(r-l),sy=h/(b-t)
    // Round the overlap where bare skin goes inside the painted cuff.
    // A rectangular wrist otherwise protrudes when the forearm faces us.
    const heel='M'+(x+24)+' '+t+'H'+r+'V'+b+'H'+(x+24)+'V'+(y+76)+
      'Q'+(x-86)+' '+y+' '+(x+24)+' '+(y-76)+'Z'
    const image=clip(heel,'<image href="scene-'+(extra?'acquaint':'hands')+'.png" width="1536" height="1024"/>')
    const angle=sign*tilt
    const palm=group('data-hand-pose="'+pose+'" data-wrist="'+x+' '+y+'" data-hold="'+cx+' '+cy+
      '" transform="rotate('+angle+') scale('+sx+' '+sy+') translate('+-cx+' '+-cy+')"',art.skin(image))
    function wrist([time,X,Y,a=0]){
      const rad=(angle+a)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
      const dx=(x-cx)*sx,dy=(y-cy)*sy
      return [time,X+dx*c-dy*s,Y+dx*s+dy*c]
    }
    return {palm,wrist}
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
  const api={gripArt,forearm,steady}
  if(typeof module==='object')module.exports=api
  else root.BayHands=api
})(globalThis)
