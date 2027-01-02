// 所有摆姿都用人偶的 100 × 122 坐标。先确定支撑脚，再从腰、肩、颈逐节传递重心。
(function(root){
  'use strict'
  const actors={
    qianqian:'ease',wenwen:'spark',shen:'thought',gpt:'steady',yuanbao:'shy',wenxin:'grace',gemini:'spark',claude:'ease',
    qwen:'thought',grok:'bold',kimi:'shy',glm:'bold',doubao:'spark',chengxi:'ease',tangli:'grace',wandeng:'thought'
  }
  const folk=[
    'ease','shy','bold','grace','spark','steady','ease','steady',
    'thought','ease','spark','steady','bold','ease','steady','grace',
    'steady','grace','ease','bold','shy','ease','bold','steady',
    'grace','thought','steady','spark','ease','bold','shy','thought'
  ]
  // 居民换衣保留习惯。玩家、外来访客按造型选姿势，不以性别限制穿搭。
  function choose(index,hair,coat,bottom,frame){
    if(typeof index==='string'&&Object.hasOwn(actors,index))return actors[index]
    if(Number.isInteger(index))return folk[index]
    if(frame===1)return coat===2?'steady':coat===1?'ease':'bold'
    if(frame===2){
      if(bottom===4)return 'spark'
      if(coat===2&&(bottom===2||bottom===6))return 'relaxed'
      return coat===2?'steady':'ease'
    }
    if(hair===6||bottom===4)return 'spark'
    if(coat===3||bottom===5||bottom===7)return 'grace'
    if(hair===2||hair===7)return 'shy'
    if(hair===5||bottom===1||bottom===3)return 'thought'
    return coat===2?'bold':coat===4?'steady':'ease'
  }
  // 腰的偏移、衣摆倾角、肩线、头部相对肩线的角度、左右手、双腿从大腿到脚尖的弯曲角。
  const poses={
    grace:{hip:3,hem:-5,lean:-8,tilt:14,hands:['heart','float'],legs:[[-10,22,-20],[-3,0,3]],breath:4.8},
    thought:{hip:-2.4,hem:4,lean:6,tilt:-12,hands:['cheek','drop'],legs:[[-2,0,2],[-7,15,-12]],breath:5.6},
    spark:{hip:-2.4,hem:5,lean:6,tilt:2,hands:['float','wave'],legs:[[-6,0,6],[-8,49,-13]],breath:3.9},
    bold:{hip:3,hem:-5,lean:-7,tilt:4,hands:['hip','drop'],legs:[[6,5,-11],[-3,0,3]],breath:4.5},
    shy:{hip:1,hem:-3,lean:-3,tilt:-4,hands:['fold','fold'],legs:[[-7,15,-13],[-4,6,-2]],breath:5.3},
    ease:{hip:-1,hem:2,lean:2,tilt:-5,hands:['drop','hip'],legs:[[-2,0,2],[3,6,-9]],breath:4.7},
    relaxed:{hip:-1.6,hem:2,lean:3,tilt:-5,hands:['hip','drop'],legs:[[-2,0,2],[3,6,-9]],breath:4.7},
    steady:{hip:0,hem:0,lean:-1,tilt:4,hands:['hip','hip'],legs:[[5,0,-5],[5,0,-5]],breath:5}
  }
  // 以左肩为原点，记录肘的位置、前臂方向与腕部回折。右手在人物坐标中镜像。
  const gesture={
    heart:[30,59,-135,-9],cheek:[32,56,-154,-6],wave:[27,54,150,17],
    float:[33,60,47,20],hip:[27,56,-62,-17],fold:[35,61,-50,-20],drop:[35,60,12,-15],offer:[32,59,94,-12],swing:[34,61,-6,-9]
  }
  const mirror=body=>'<g transform="translate(100 0) scale(-1 1)">'+body+'</g>'
  const move=(x,y,r,body)=>'<g transform="translate('+x+' '+y+') rotate('+r+')">'+body+'</g>'
  const turn=(angle,x,y,body)=>'<g transform="rotate('+angle+' '+x+' '+y+')">'+body+'</g>'
  const wrap=(name,body)=>body?'<g class="bay-'+name+'">'+body+'</g>':''
  // 肩 → 肘 → 腕。袖子沿上臂和前臂的局部纵轴绘制，手饰继承手腕的角度。
  function sleeve(art,hand,pose=gesture[hand],table=false){
    const [x,y,angle,wrist,length=13.75]=pose,dx=39-x,dy=y-45
    const upper=move(39,45,(Math.atan2(dx,dy)*180/Math.PI).toFixed(2),
      '<g transform="scale(.78 '+(Math.hypot(dx,dy)/13).toFixed(3)+') translate(-38 -60)">'+art.gesture('shoulder',table)+'</g>')
    const palm=hand==='hold'?'':turn(wrist,0,0,'<g transform="scale(.81 .92) translate(-38 -71)">'+
      art.gesture(hand==='wave'?'palm':hand==='cheek'?'cup':'hand')+'</g>')
    const forearm=move(0,0,angle,move(0,length,0,wrap('wrist',palm))+'<g transform="scale(.77 '+(length/11).toFixed(3)+') translate(-38 -60)">'+art.gesture('cuff',table)+'</g>')
    return '<g data-gesture="'+hand+'">'+upper+move(x,y,0,wrap('elbow',forearm))+'</g>'
  }
  // 工具定义的是手心位置。两段骨骼解出肘点，近身时向镜头弯肘，掌心由道具层绘制。
  function elbow(x,y,grip=false,table=false,close=false,bendX,bendY){
    const tx=50+(x-50)*.64,ty=39+(y-64)*.82,dx=tx-39,dy=ty-45
    const span=Math.hypot(dx,dy)||1
    const offset=Math.sqrt(Math.max(0,15*15-span*span/4))
    const ex=39+dx/2-Math.max(0,dy/span)*offset
    const ey=45+dy/2+dx/span*offset
    // At a table the forearm projects towards the viewer. Tuck the elbow
    // close to the ribs instead of solving a planar, sideways reach.
    const u=bendX??(table?31+(tx-36)*.28:ty<58?Math.min(37,tx+3):ex)
    const v=bendY??(table?55.5+(ty-59)*(ty>59?.35:.16):ty<58?Math.max(52,ty+7):Math.max(51,ey))
    const angle=Math.atan2(u-tx,ty-v)*180/Math.PI
    const length=Math.max(close?.42:3,Math.hypot(tx-u,ty-v)-(grip?0:1.75))
    return [u,v,angle,0,length]
  }
  function reach(art,x,y,contact=false){
    if(x>50)return mirror(reach(art,100-x,y,contact))
    // 撤销道具层变换，保持肩点与空手行走一致。
    return '<g transform="translate(50 64) scale(1.5625 1.219512) translate(-50 -39)">'+
      sleeve(art,'hold',elbow(x,y,contact,contact),contact)+'</g>'
  }
  // Solve the elbow from the animated grip. Put both pieces in the same
  // space as a static reach, without ever translating the shoulder.
  function rightArm(art,track,table,close){
    const round=n=>Math.round(1000*n)/1000
    let last=null
    const poses=track.map(([time,x,y,bendX,bendY,pivot])=>{
      const [u,v,a,,size]=elbow(100-x,y,true,table,close,bendX,bendY)
      let twist=a
      if(last!=null)twist+=360*Math.round((last-a)/360)
      last=twist
      const bone=(x,y,angle,w,h)=>'translate('+round(x)+'px,'+round(y)+'px) rotate('+round(angle)+
        'deg) scale('+w+','+round(h)+') translate(-38px,-60px)'
      const [sx,sy]=pivot?pivot(39,45):[39,45]
      const upper=bone(sx,sy,Math.atan2(sx-u,v-sy)*180/Math.PI,.78,Math.hypot(sx-u,v-sy)/13)
      return [time,upper,bone(u,v,twist,.77,size/11)]
    })
    const layer=(name,j)=>[name,art.gesture(name,table),poses.map(p=>[p[0],p[j]])]
    return [layer('shoulder',1),layer('cuff',2)]
  }
  // 行走时每条手臂单独逆着腿摆，交谈时改用向同伴摊开的手。
  function arms(art,action,stance){
    if(art.tailoredArm){
      const arm=art.tailoredArm
      if(action==='walk')return wrap('arm-a',arm(0,[-5,-8]))+wrap('arm-b',arm(1,[5,8]))
      if(action==='talk')return arm(0,[-4,-17])+wrap('offer',arm(1,[-6,24]))
      if(action==='idle')return arm(0,[-7,-16])+arm(1,[7,16])
    }
    if(action==='walk')return wrap('arm-a',sleeve(art,'swing'))+wrap('arm-b',mirror(sleeve(art,'swing')))
    if(action==='idle')return sleeve(art,'fold')+mirror(sleeve(art,'fold'))
    const hand=poses[stance].hands[0]
    return sleeve(art,hand==='fold'?'drop':hand)+wrap('wave',mirror(sleeve(art,'offer')))
  }
  function legs(art,pose){
    const [a,b]=poses[pose].legs
    const bend=([hip,knee,toe],i)=>{
      const dir=i?-1:1
      return turn(hip*.48*dir,i?56:44,67,art.sideLeg(i,knee*.46*dir,toe*.42*dir))
    }
    return wrap('leg-a',bend(a,0))+wrap('leg-b',bend(b,1))
  }
  // 原画外套的肩和肘沿衣服本身的支点弯曲，双手自然收回身侧。
  const bends={
    grace:[[-6,-19],[-3,4]],thought:[[-4,-22],[6,7]],spark:[[3,-10],[-4,17]],
    bold:[[-4,-24],[7,8]],shy:[[-6,-18],[6,18]],ease:[[-6,-7],[3,21]],steady:[[-6,-11],[5,13]],
    relaxed:[[7,-48],[2,3]]
  }
  function draw(art,pose){
    const {hip,hem,lean,tilt,hands,breath}=poses[pose]
    const head=image=>image?wrap('glance',turn(tilt*.55,50,37,image)):''
    const shoulders=body=>turn(lean*.58,50,59,wrap('breath',body))
    const costume=art.originalLower?'':art.hem
    const waist=art.trousers?'':turn(hem,50,59,art.flared?wrap('hem',costume):costume)
    const hair=shoulders(head(art.hairBack))
    const arm=i=>art.tailoredArm?art.tailoredArm(i,bends[pose][i]):i?mirror(sleeve(art,hands[1])):sleeve(art,hands[0])
    const body=waist+shoulders(art.jacket+head(art.atHead(art.head))+
      wrap('reach-a',arm(0))+wrap('reach-b',arm(1)))
    const balance=layer=>move(art.trousers?hip*.16:hip,0,0,wrap('balance',layer))
    const behind=art.fixedMantle?balance(shoulders(art.back)):wrap('mantle',art.back)
    return '<g data-stance="'+pose+'" style="--breath:'+breath+'s">'+
      behind+balance(hair)+(art.originalLower?art.originalLower(false):legs(art,pose))+(art.trousers?costume:'')+balance(body)+'</g>'
  }
  const api={choose,draw,legs,arms,reach,rightArm}
  if(typeof module==='object')module.exports=api
  else root.BayPosture=api
})(globalThis)
