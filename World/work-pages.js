// Each route is a real weekly project. An unchosen route has no finished
// painting, even if the same resident completed one in a previous week.
(function(root){
  'use strict'
  // First panel of each pair, book cloth, a question that can be asked
  // while the theme is still open. Templates supply craft, not identity.
  const themes={
    shen:[0,'#1e627e','出海的人，能腾出几只手吃早饭呀？'],
    grok:[2,'#993f36','跑累了，哪儿能歇口气？'],
    qwen:[4,'#356e9c','边上留一点空，寄的时候还能写句话。'],
    gemini:[6,'#5e6191','哪一张最像云马上要飘走了？'],
    claude:[8,'#9b443c','书签翻过来，你想在背面放什么？'],
    gpt:[10,'#397991','新手怎么知道哪一段可以慢一点？'],
    kimi:[12,'#475280','要是那晚看不见月亮，怎么记呀？'],
    glm:[14,'#316c58','要是第一格就卡住了，能给个小提示吗？'],
    doubao:[16,'#a75a32','闭上眼睛也能听出来是在哪儿拍的吗？'],
    chengxi:[18,'#175f72','要是海水再浅一点，这里会露出什么？'],
    tangli:[20,'#ab5135','要赶早班的话，拿着一路走会掉渣吗？'],
    yuanbao:[22,'#a55337','两枚戳挨着摆，会不会看出别的东西？'],
    wenxin:[24,'#4a5956','声音停下来的地方，能不能留一点白？'],
    wandeng:[26,'#573e76','不熟路的人，天黑了要找哪个记号？'],
    qianqian:[28,'#24715e','纸叠起来以后，最长的那一声藏在哪一折？'],
    wenwen:[30,'#a44065','再等一等，退潮时会不会多看见一点？']
  }
  // Location on the open spread, margin note from a reader, small
  // detail the author can point out later. Coordinates are percentages.
  const plates=[
    [78,47,'船要赶潮水，开火时间写在潮汐表旁边怎么样？','粥还冒着热气，旁边的小船就要开了。'],
    [31,44,'碗端不稳。包成三角形，单手能拿吗？','这一只掰开了，能看见里头的鲑鱼。'],
    [81,31,'最后那段坡有多陡？把好走的那条也标上吧。','沿着橙色虚线走，转两道弯就到塔下。'],
    [27,42,'每圈留一小段走路的地方呢？','小亭子对面是直道。跑到那儿我就放慢一点。'],
    [42,71,'水里那半条船，能不能少画几笔？','我喜欢倒影里的那条船。风一吹就散了。'],
    [25,21,'烟囱和屋顶之间，能留一条天吗？','烟囱上面还留了一小片蓝天。'],
    [77,23,'把三张并排摆，云就会自己跑了吧？','偏粉的那片是最后一张，天快晚了。'],
    [28,73,'玻璃上的倒影淡一点，会不会看得清那只杯子？','左下角的咖啡上还有一片小叶子。'],
    [73,36,'两版书的页码不一样，翻到背面能接上吗？','一串小蓝花，夹在哪一页都好找。'],
    [37,57,'书签要是贴着窗影放，线会不会刚好接上？','叶子的影子落在了那道细金线上。'],
    [72,26,'第二圈跑慢一点，再试试最后两圈？','四种颜色，一圈一圈地看过去就好。'],
    [69,50,'光画路不够呀。歇脚的地方也标上吧。','沿着虚线找，喷泉边藏了三把长椅。'],
    [20,64,'每一页都留一截塔尖吧，月亮就有参照了。','塔尖不动，换位置的是月亮。'],
    [75,22,'看不见月亮的晚上，就把那扇窗空着？','右上那扇窗里，只有星星。'],
    [22,67,'你能再看看左下那一格吗？我总觉得还有别的填法。','放大镜压着的是我验算最久的地方。'],
    [78,40,'提示藏到背面怎么样？只给第一步就好。','纸角翻起来了。那颗星星就藏在底下。'],
    [65,41,'船开走以后，海浪声可以留久一点吗？','远处那一小点白，就是开走的渡轮。'],
    [25,59,'踩进水洼的那一下，能不能让我再听一遍？','鞋底刚擦过水面，钟楼的倒影就碎了。'],
    [81,58,'把退潮那张拓片叠上来，看看两条线之间。','右边那对钳子，一大一小。'],
    [77,50,'用一张能透光的纸画水位，翻开会怎么样？','右边那座小岛中间，有个海水穿过的洞。'],
    [36,57,'赶车的人手里还有包，能沿着缝掰开吗？','从正中间轻轻掰一下，里面还是软的。'],
    [79,76,'大家都写满了，下一位的口味记在哪儿？','右下还有张没写过的小卡片。'],
    [52,58,'船帆缺的那一角，能让另一条船补上吗？','红帆和蓝帆下面，两条船的船头快碰到了。'],
    [34,17,'第一班信要放哪儿？从钟面顶上开始排呢？','两只邮袋中间，信封围着钟面绕了一圈。'],
    [31,68,'雨落到茶杯里的声音，也能画吗？','水滴刚好碰到茶面，晕开了一圈。'],
    [77,34,'钟声已经过去了，最后一笔就停在这里吧。','看最右边，笔锋慢慢断开了。'],
    [20.2,11.9,'在图边上标三个点呢？这样我也能跟着数。','沿着塔顶那道光，数一数纸边的三个金点。'],
    [79,69,'码头拐角那里暗，路牌能不能反一点光？','右边的木牌上，有一道亮边。'],
    [83.3,58,'右边这扇窗，能留条缝让猫探头吗？','右边窗子里有只橘猫。看它的爪子，刚好搭在窗台上。'],
    [74.9,84,'把纸燕留在穗尾，试试看它能飞多久？','顺着纸穗找到末端。那只金色小燕子，是用扇面剩下的一角剪的。'],
    [75.3,66,'浮标往上走时，这圈红绳会不会松开？','水面上那圈红绳还松着呢。你说，再涨多高才会把它拉直？'],
    [31.8,74.4,'海星旁边的两只小白螺，也一起画上吧？','看左下角！海星旁边有两只白螺。它们挨得那么近，是不是也在说悄悄话？']
  ]
  const theme=name=>Object.prototype.hasOwnProperty.call(themes,name)?themes[name]:null
  function plate(owner,route){
    const row=theme(owner)
    if(!row||route!==0&&route!==1)return null
    const n=row[0]+route,[x,y,note,detail]=plates[n]
    return {n,x,y,note,detail,color:row[1]}
  }
  const note=(owner,route)=>plate(owner,route)?.note||theme(owner)?.[2]||'你想从哪一页开始讲？'
  function source(n){
    if(n>=28){
      const i=n-28
      return ['folio-sisters',i%2*768+5,Math.floor(i/2)*512+5,758,502]
    }
    if(n===26)return ['manuscripts',538,592,508,382]
    const i=n===27?26:n
    const file=['harbor','window','oldtown'][Math.floor(i/9)]
    const x=i%3*512+5,y=Math.floor(i%9/3)*341+5
    return ['folio-'+file,x,y,502,331]
  }
  // An SVG viewport crops an intact sheet. It never has to decode an
  // enlarged intermediate bitmap or put art in the player's save file.
  function windowAt(n,w,h,fill=false){
    const [name,x,y,width,height]=source(n)
    return '<svg data-panel="'+n+'" x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+
      '" viewBox="'+[x,y,width,height].join(' ')+'" preserveAspectRatio="'+(fill?'xMidYMid slice':'none')+'" overflow="hidden">'+
      '<image href="scene-'+name+'.png" width="1536" height="1024"/></svg>'
  }
  const brass='#ffde92'
  const unknown='<path d="M-17 -6H-3M-17 -3H-6M3 6H18M4 9H15" stroke="#bb986b" opacity=".65" fill="none" stroke-width=".7"/>'+
    '<path d="M-18 8q5 -8 9 -3l4 -2l2 5Z M4 -3q3 -7 8 -4l6 5Z" fill="#74a599"/>'
  function cover(owner,route){
    const p=plate(owner,route),color=theme(owner)?.[1]||'#276364'
    const picture=p?windowAt(p.n,10.2,9.5,true):
      '<path d="M-4 1l4 -4l5 4l-4 2ZM-4 3H5" fill="none" stroke="'+brass+'" stroke-width=".5"/>'
    return '<rect x="-7.5" y="-9.6" width="15" height="19.6" rx="1" fill="#f5ce91" stroke="#603322" stroke-width=".6"/>'+
      '<rect x="-7.5" y="-10" width="15" height="19.3" rx="1" fill="'+color+'" stroke="#5d3019" stroke-width=".5"/>'+
      '<path d="M-5.4 -9.6V9 M-4.2 -7.9H6V7.9H-4.2Z" stroke="'+brass+'" stroke-width=".31" fill="none"/>'+
      '<g transform="translate(.9 0)">'+picture+'</g><path d="M-4.3 -4.8H6V4.8H-4.3Z" stroke="'+brass+'" stroke-width=".4" fill="none"/>'+
      '<path d="M4.2 8v3.6l.8 -.7.7 .8V8Z" fill="#bf4933"/>'
  }
  // Coordinates are the same on the close-up table, the street and the
  // personal journal. Night lighthouse is already painted as an open book.
  function spread(owner,route){
    const p=plate(owner,route),color=theme(owner)?.[1]||'#285067'
    if(p?.n===26)return windowAt(26,46,29.5)+
      '<g fill="#ffcf55" stroke="#785538" stroke-width=".12">'+[-16,-14.9,-13.8].map(x=>'<circle cx="'+x+'" cy="-12.2" r=".42"/>').join('')+'</g>'
    const pages='M-22 -12.7Q-11 -15 0 -12.7Q11 -15 22 -12.7V13Q11 11.4 0 13.8Q-11 11.4 -22 13Z'
    return '<path d="M-23 -12.6Q-11.6 -15.6 0 -13Q11 -15.6 23 -12.6V14Q11 12.5 0 14.8Q-11 12.5 -23 14Z" fill="'+color+'" stroke="#513023" stroke-width=".28"/>'+
      '<path d="'+pages+'" transform="translate(0 .56)" fill="#cfa466" stroke="#986339" stroke-width=".48"/>'+
      '<path d="'+pages+'" fill="#fff0d4" stroke="#fff7db" stroke-width=".22"/>'+
      (p?windowAt(p.n,43.65,25.25):unknown)+
      '<path d="M-1.7 -12.94L0 -12.7L1 -12.88V13.58L0 13.8L-1.7 13.46Z" fill="#734522" opacity=".09"/>'+
      '<path d="M0 -12.7V13.8" stroke="#79401e" stroke-width=".17" opacity=".5"/>'+
      '<path d="M.34 -12.76V13.64" stroke="#fff9de" stroke-width=".24" opacity=".72"/>'+
      '<path d="M-16 12.58l-.12 2.5l.64 -.48l.58 .5l.1 -2.6Z" fill="#c24732"/>'
  }
  const api={plate,note,cover,spread}
  if(typeof module==='object')module.exports=api
  else root.BayWorkPages=api
})(globalThis)
