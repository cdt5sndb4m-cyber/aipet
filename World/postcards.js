// Keep illustration coordinates identical at the easel, in the cubby
// and when a collected card is turned over. Do not store another picture
// or a second clock in the save file.
(function(root){
  'use strict'
  const folios=[
    ['shen','小火慢熬','碗上的热气卷成了两道海浪'],
    ['gpt','双人训练','长椅上并排放着两双跑鞋和一只秒表'],
    ['yuanbao','停靠','邮筒和信封上都有一枚船锚'],
    ['wenxin','檐下避雨','钟楼前下着雨，两只燕子挤在檐下'],
    ['gemini','云尾拉钩','两朵猫形的云把尾巴勾在了一起'],
    ['grok','路口等你','红单车靠在爬坡的岔路口'],
    ['qwen','拓印海湾','一面折扇映着靛蓝色的港湾'],
    ['claude','下一页','图书馆的向日葵旁摊着两页白纸'],
    ['kimi','留给月亮','月牙照着海边石阶，右上角留白'],
    ['glm','最后一格','贝壳和纸船排成方阵，最后一格空着'],
    ['doubao','海浪的片尾','沙滩上有一架摄影机和一枚海螺'],
    ['bookplate','银杏与白鹤','白鹤飞过图书馆和海湾']
  ]
  const covers=Object.fromEntries(folios.map(([id,title,alt],i)=>[id,{title,alt,
    file:i<6?'scene-letters.png':'scene-letters-b.png',x:i%2*627+5,y:Math.floor(i%6/2)*418+5}]))
  function cover(id){return Object.hasOwn(covers,id)?covers[id]:covers.bookplate}
  let serial=0
  function crop(file,w,h,[l,t,d,f],x,y,width,height){
    const id='post-crop-'+(++serial)
    return '<defs><clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'"/></clipPath></defs>'+
      '<g clip-path="url(#'+id+')"><image href="'+file+'" width="'+w+'" height="'+h+
      '" transform="translate('+x+' '+y+') scale('+width/d+' '+height/f+') translate(-'+l+' -'+t+')"/></g>'
  }
  function painting(id,x,y,w,h){
    const {file,x:l,y:t}=cover(id)
    return crop(file,1254,1254,[l,t,617,408],x,y,w,h)
  }
  function seal(x,y,r){
    return '<g data-imprint="" transform="translate('+x+' '+y+') scale('+r/30+') rotate(-14)" fill="none" stroke="#9e3925" stroke-linecap="round">'+
      '<circle r="28" stroke-width="3"/><circle r="23" stroke-width="1.5" stroke-dasharray="1 3"/>'+
      '<g stroke-width="3"><circle cy="-12" r="4"/><path d="M0-8V16M-8-4H8M-15 4Q0 27 15 4M-15 10V4H-9M15 10V4H9"/></g></g>'
  }
  function folded(x,y,w){
    const h=w*.43
    return '<g transform="translate('+x+' '+y+') scale('+w/100+' '+h/43+')" stroke-linejoin="round">'+
      '<rect width="100" height="43" rx="3" fill="#fff3ce" stroke="#aa6a42" stroke-width="2"/>'+
      '<path d="M1 41L42 19H59L99 41M1 1L50 30L99 1" fill="#f5d8ab" stroke="#bd8555" stroke-width="2.5"/>'+
      '<circle cx="50" cy="26" r="9" fill="#b83427"/><circle cx="48" cy="24" r="5" fill="#e66d46"/></g>'
  }
  // Props are in the 480 × 256 room, separate from the worker. The three
  // cubbies each hold a stack. One sealed envelope per uncollected letter.
  function furniture(mail,x,desk,age=0){
    const ready=desk?.ready||[]
    const shadow='<ellipse cx="'+x+'" cy="214" rx="76" ry="7" fill="#2b162953"/>'
    const top=mail?[40,97,1456,394]:[34,568,1468,404]
    const board=crop('scene-desks.png',1536,1024,top,x-75,148,150,68)
    let tools=''
    if(mail){
      for(let i=0;i<ready.length;i++){
        const slot=i%3,row=Math.floor(i/3),left=x+42*(slot-1)
        tools+='<g data-letter-slot="'+slot+'" transform="translate('+left+' '+(175-row*2.55)+') rotate('+(i%2?2:-2)+')">'+
          folded(-14,-6,28)+'</g>'
      }
      tools+=crop('wear-correspondence.png',1254,1254,[660,826,562,270],x+18,145,24,11)
      // Only the hand and the handle change at release. The base is cut
      // from the same painted stamp, on top of the same red ink pad.
      const parked='<g transform="translate('+(x+30)+' 147)">'+
        '<path d="M-2-5Q0-9-2-12C-7-19 7-19 2-12Q0-9 2-5Z" fill="#982b19" stroke="#4a1a22" stroke-width=".55"/>'+
        '<circle cx="-1" cy="-15" r="1.1" fill="#fff6ca"/>'+
        crop('wear-correspondence.png',1254,1254,[144,452,301,184],-4.8,-5.8,9.6,6)+'</g>'
      if(desk?.stage==='stamp'){
        tools+='<g class="mail-rest" style="--age:-'+age+'ms" opacity="'+(age>=7200?1:0)+'">'+
          parked+'<g transform="translate('+(x-30)+' '+(152-desk.done*1.8)+') scale(1 .44)">'+folded(-10,-4,20)+'</g></g>'
      }else tools+=parked
    }else{
      tools+='<g transform="translate('+(x+53)+' 151)"><ellipse cy="3" rx="12" ry="2" fill="#331c2744"/>'+
        '<path d="M-8-11Q-15 4 0 4T8-11Z" fill="#285972" stroke="#243244"/><path d="M-8-6Q0-3 8-6M-7-3Q0 0 7-3" stroke="#edb855" fill="none"/>'+
        '<ellipse cy="-11" rx="9" ry="3" stroke="#dfb066" fill="#1d233b"/><path d="M-3-11L-7-27M1-11L9-28" stroke="#8c4228" stroke-width="2.5"/></g>'
    }
    const waiting=(desk?.queued||0)+(desk?.count||0)-(desk?.done||0)-(desk?.author?1:0)
    for(let i=0;i<Math.min(5,waiting);i++)tools+='<g transform="translate('+(x-55)+' '+(152-i*1.9)+') scale(1 .48) rotate('+(i%2?5:-4)+')">'+folded(-13,-6,26)+'</g>'
    for(let i=0;i<(desk?.done||0);i++)tools+='<g transform="translate('+(x+(mail?-30:31))+' '+(153-i*1.8)+') scale(1 .44)">'+folded(-10,-4,20)+'</g>'
    return '<g data-fixture="'+(mail?'post':'studio')+'" data-ready="'+ready.length+'">'+shadow+board+tools+'</g>'
  }
  const api={cover,painting,seal,furniture}
  if(typeof module==='object')module.exports=api
  else root.BayCards=api
})(globalThis)
