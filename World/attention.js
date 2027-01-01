// Every eye cell is a transparent patch in the common 1254 px square, never a
// second portrait. Apply it before any crop, neck pivot or facing transform.
(function(root){
  'use strict'
  const roots={
    shen:[457,167],
    gpt:[486,131],
    yuanbao:[464,216],
    wenxin:[519,210],
    gemini:[469,229],
    grok:[494,163],
    kimi:[458,158],
    doubao:[450,138],
    chengxi:[442,184],
    tangli:[458,226],
    wandeng:[456,177],
    qwen:[447,117],
    claude:[442,100],
    glm:[459,187],
    qianqian:[458,96],
    wenwen:[464,113]
  }
  const width=332,height=144,columns=10,inset=8
  // The same anchor positions the mouth drawing and the tip of a spoon.
  const lips={
    shen:[654,303],gpt:[663,250],yuanbao:[648,349],wenxin:[705,333],
    gemini:[655,357],grok:[678,278],kimi:[643,277],doubao:[638,266],
    chengxi:[641,330],tangli:[658,386],wandeng:[641,329],
    qwen:[641,244],claude:[635,227],glm:[643,309],
    qianqian:[635,202],wenwen:[652,220]
  }
  // Face index follows the two 4 × 4 portrait sheets. All four entries
  // are in source pixels: eye-window centre, then the actual mouth.
  const neighborMarks=[
    [174,210,179,264],[472,207,480,260],[781,208,789,265],[1094,211,1101,261],
    [177,515,185,569],[473,501,480,570],[774,523,783,575],[1085,499,1094,560],
    [168,819,175,873],[477,814,483,869],[781,814,790,866],[1092,799,1094,859],
    [179,1147,184,1199],[479,1134,485,1191],[785,1135,792,1197],[1094,1128,1103,1181],
    [172,199,176,247],[486,205,490,251],[781,182,782,238],[1082,189,1085,240],
    [181,510,187,552],[489,512,494,554],[785,511,790,555],[1090,509,1096,554],
    [184,805,188,847],[487,810,491,856],[795,807,801,851],[1104,805,1107,855],
    [174,1121,179,1165],[480,1126,485,1169],[786,1122,790,1170],[1093,1120,1099,1164]
  ]
  const neighbors={width:208,height:84,columns:10,mouth:{width:84,height:60,columns:4},marks:neighborMarks}
  const mouth={width:96,height:80,columns:4}
  const roster=Object.keys(roots)
  // Slow readers linger. The lively sisters and quick speakers blink
  // more often. No RNG or per-resident timer is needed in the simulation.
  const periods={claude:64.8,qwen:56.3,gpt:62.2,glm:59.8,kimi:63.7,wenwen:51.6,doubao:52.9}
  const blink=seed=>{
    const period=periods[roster[seed]]??(51.4+(seed*17%131)/10)
    return '--pulse:'+period.toFixed(1)+'s;--stagger:-'+(seed*21973%49829)+'ms'
  }
  const blinkTiming=id=>Object.hasOwn(roots,id)?blink(roster.indexOf(id)):''
  let serial=0
  // Work in the coordinate system of the actual image. Only the original
  // cast is rescaled from 1254 to 300. Folk heads use raw atlas pixels.
  function film(id,kind,file,row,rows,layout,x,y,seed,scale=''){
    const clip='bay-'+kind+'-'+(++serial)
    const {width:w,height:h,columns:cols}=layout
    const eye=kind==='eyes'
    const style=eye?'--window:'+w+'px;'+blink(seed):
      '--strip:'+w+'px'
    return '<g data-'+(eye?'attention':'speech')+'="'+id+'" transform="'+scale+'translate('+x+' '+y+')">'+
      '<defs><clipPath id="'+clip+'"><rect width="'+w+'" height="'+h+'"/></clipPath></defs>'+
      '<g clip-path="url(#'+clip+')">'+
      '<image class="'+(eye?'eye':'lip')+'-film" href="'+file+'.png" y="'+(-row*h)+'" width="'+w*cols+'" height="'+h*rows+
      '" style="'+style+'"/></g></g>'
  }
  const scale='scale('+300/1254+') '
  function eyes(id){
    if(!Object.hasOwn(roots,id))return ''
    const [x,y]=roots[id],row=roster.indexOf(id)
    return film(id,'eyes','cast_eyes',row,roster.length,{width,height,columns},x+inset,y+inset,row,scale)
  }
  function speech(id){
    if(!Object.hasOwn(lips,id))return ''
    const [x,y]=lips[id],row=roster.indexOf(id)
    return film(id,'speech','cast_lips',row,roster.length,mouth,x-mouth.width/2,y-mouth.height/2,row,scale)
  }
  const landing={origin:[352,216],lip:[517,361]}
  function atDoor(){
    const [x,y]=landing.origin,[mx,my]=landing.lip
    return film('shen','eyes','shen_arrival_eyes',0,1,{width,height,columns},x+inset,y+inset,0)+
      film('shen','speech','shen_arrival_lips',0,1,mouth,mx-mouth.width/2,my-mouth.height/2,0)
  }
  function resident(row,seed=row){
    if(!Number.isSafeInteger(row)||row<0||row>=neighborMarks.length)return ''
    const [x,y,mx,my]=neighborMarks[row],id='folk'+row
    const {width:w,height:h,mouth:m}=neighbors
    // A familiar face can show up on two blocks. Time the blink by
    // identity, while the look and the bite follow the activity clock.
    const phase=Number.isSafeInteger(seed)&&seed>=0?seed%9781:row
    return film(id,'eyes','folk-eyes',row,neighborMarks.length,neighbors,x-w/2,y-h/2,phase)+
      film(id,'speech','folk-lips',row,neighborMarks.length,m,mx-m.width/2,my-m.height/2,phase)
  }
  const api={eyes,roots,roster,width,height,columns,inset,lips,mouth,speech,neighbors,resident,landing,atDoor,blinkTiming}
  if(typeof module==='object')module.exports=api
  else root.BayAttention=api
})(globalThis)
