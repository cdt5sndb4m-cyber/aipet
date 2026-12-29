// Every eye cell is a transparent patch on the 1254 px painting, never a
// second portrait. Apply it before any crop, neck pivot or facing transform.
(function(root){
  'use strict'
  const roots={
    shen:[457,167],
    gpt:[457,215],
    yuanbao:[443,258],
    wenxin:[515,268],
    gemini:[453,192],
    grok:[470,134],
    kimi:[439,133],
    doubao:[425,127],
    chengxi:[442,184],
    tangli:[458,226],
    wandeng:[456,177],
    qwen:[447,117],
    claude:[442,100],
    glm:[445,184]
  }
  const width=332,height=144,columns=10,inset=8
  // The same anchor positions the mouth drawing and the tip of a spoon.
  const lips={
    shen:[654,303],gpt:[648,358],yuanbao:[637,414],wenxin:[721,409],
    gemini:[642,330],grok:[658,263],kimi:[628,264],doubao:[615,266],
    chengxi:[641,330],tangli:[658,386],wandeng:[641,329],
    qwen:[641,244],claude:[635,227],glm:[638,312]
  }
  const mouth={width:96,height:80,columns:4}
  const roster=Object.keys(roots)
  let serial=0
  function eyes(id){
    if(!Object.hasOwn(roots,id))return ''
    const [x,y]=roots[id],row=roster.indexOf(id)
    const clip='bay-eyes-'+(++serial)
    // Rows are in the same order as the export tool. Leaving column zero
    // outside the clip reveals the unmodified smile from the painting.
    return '<g data-attention="'+id+'" transform="scale('+300/1254+') translate('+(x+inset)+' '+(y+inset)+')">'+
      '<defs><clipPath id="'+clip+'"><rect width="'+width+'" height="'+height+'"/></clipPath></defs>'+
      '<g clip-path="url(#'+clip+')">'+
      '<image class="eye-film" href="cast_eyes.png" y="'+(-row*height)+'" width="'+width*columns+'" height="'+height*roster.length+
      '" style="--window:'+width+'px;--pulse:'+(12.7+(row*13%37)/10).toFixed(1)+'s;--stagger:-'+(row*2297%9781)+'ms"/></g></g>'
  }
  function speech(id){
    if(!Object.hasOwn(lips,id))return ''
    const [x,y]=lips[id],row=roster.indexOf(id)
    const clip='bay-speech-'+(++serial),{width:w,height:h,columns:cols}=mouth
    return '<g data-speech="'+id+'" transform="scale('+300/1254+') translate('+(x-w/2)+' '+(y-h/2)+')">'+
      '<defs><clipPath id="'+clip+'"><rect width="'+w+'" height="'+h+'"/></clipPath></defs>'+
      '<g clip-path="url(#'+clip+')">'+
      '<image class="lip-film" href="cast_lips.png" y="'+(-row*h)+'" width="'+w*cols+'" height="'+h*roster.length+
      '" style="--strip:'+w+'px"/></g></g>'
  }
  const api={eyes,roots,roster,width,height,columns,inset,lips,mouth,speech}
  if(typeof module==='object')module.exports=api
  else root.BayAttention=api
})(globalThis)
