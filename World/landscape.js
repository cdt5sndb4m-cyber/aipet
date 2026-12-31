// Hand-painted street atlas. pack_world makes one external script per sheet
// so a local WKWebView can export the same canvases it draws on screen.
(function(root){
  'use strict'
  const sheets={
    fronts:{cafe:[45,10,447,480],market:[541,14,451,477],tailor:[1043,25,465,466],
      books:[34,514,458,485],tea:[531,516,472,484],noodles:[1033,515,478,484]},
    villas:{rose:[48,4,435,537],sage:[560,15,415,519],lemon:[1037,38,452,499],
      cottage:[21,600,476,399],library:[519,535,490,466],warehouse:[1025,600,496,400]},
    'services-clear':{cinema:[4,9,504,491],repair:[516,9,504,491],clinic:[1028,9,504,491],
      surf:[4,521,504,484],greenhouse:[516,521,504,484],produce:[1028,521,504,484]},
    landmarks:{bay:[64,11,473,991],lighthouse:[647,18,309,984],clock:[1130,7,300,995]},
    grove:{elm:[9,17,401,389],pine:[423,28,402,378],maple:[844,29,402,377],
      flowers:[7,460,408,305],hedge:[416,512,417,238],rocks:[840,480,408,286],
      lamp:[159,830,110,406],bench:[427,940,386,269],planter:[839,893,413,318]},
    quays:{ferry:[7,34,405,317],sails:[457,13,333,352],trawler:[839,31,410,329],
      stop:[9,429,405,380],stall:[431,427,392,386],fountain:[858,419,362,398],
      pier:[116,831,206,419],ring:[457,865,308,356],rope:[833,941,414,186]},
    grounds:{grass:[3,3,621,621],sea:[630,3,621,621],stone:[3,630,621,621],sand:[630,630,621,621]},
    coves:{cove:[4,0,698,724],landing:[708,0,747,724],pond:[1466,0,706,724]},
    gardens:{gazebo:[27,5,462,469],track:[516,86,503,372],gate:[1028,28,500,438],
      bistro:[37,514,438,499],deck:[511,559,512,434],field:[1031,529,501,460]},
    terraces:{ivory:[18,125,350,861],coral:[404,45,342,941],ocean:[781,136,342,850],hotel:[1165,41,346,945]},
    public:{post:[26,5,461,483],fire:[542,10,450,476],terminal:[1031,11,481,474],
      baker:[15,514,470,489],civic:[526,513,481,496],craft:[1035,513,486,494]}
  }
  const cells=new Map(),images=new Map(),textures=new Map()
  for(const [sheet,parts] of Object.entries(sheets)){
    for(const [name,rect] of Object.entries(parts))cells.set(name,[sheet,...rect])
  }
  function accept(name,url){
    const image=new Image()
    image.src=url
    images.set(name,image)
  }
  function load(name){
    return new Promise(resolve=>{
      const script=document.createElement('script')
      script.src='scene-'+name+'.js'
      const finish=ok=>{
        if(!ok)images.delete(name)
        script.remove()
        resolve(ok)
      }
      script.onerror=()=>finish(false)
      script.onload=()=>{
        const image=images.get(name)
        if(!image){finish(false);return}
        image.decode().then(()=>finish(true),()=>finish(false))
      }
      document.head.append(script)
    })
  }
  // Make the whole set visible on one frame. A crop or photograph taken
  // during startup must never get cached under the completed street's key.
  let loaded=false
  const has=name=>loaded&&images.has(cells.get(name)?.[0])
  // Sample each native-size cutout against its own pixel grid. Chrome's
  // filtered drawImage can otherwise shift a bright edge when a camera
  // translates it. Bound the reuse pool, including after long bus rides.
  const cuts=new Map()
  let pixels=0
  function nativeSize(name,src,u,v,a,b,w,h){
    const key=name+'/'+w+'/'+h
    let tile=cuts.get(key)
    if(tile)cuts.delete(key)
    else{
      tile=document.createElement('canvas')
      tile.width=w;tile.height=h
      const pen=tile.getContext('2d',{willReadFrequently:true})
      pen.imageSmoothingQuality='medium'
      pen.drawImage(src,u,v,a,b,0,0,w,h)
      pixels+=w*h
      while(cuts.size&&pixels>2700000){
        const oldest=cuts.keys().next().value,prior=cuts.get(oldest)
        pixels-=prior.width*prior.height
        cuts.delete(oldest)
      }
    }
    cuts.set(key,tile)
    return tile
  }
  function stamp(g,name,x,y,w,h,native){
    if(!has(name))return false
    const [sheet,u,v,a,b]=cells.get(name)
    const left=Math.round(x-w/2),top=Math.round(y-h)
    const source=images.get(sheet)
    if(native)g.drawImage(nativeSize(name,source,u,v,a,b,Math.round(x+w/2)-left,Math.round(y)-top),left,top)
    else g.drawImage(source,u,v,a,b,x-w/2,y-h,w,h)
    return true
  }
  // Bounds on the printed sheets, in source pixels. Each pane keeps the
  // original mullions, arched tops, curtains, balconies and flower boxes.
  // The central bay windows are wider than the side windows.
  const panes={
    bay:[
      [[152,189,416,451],158,208],[[278,324],155,230],
      ...[289,407,524,644].map(y=>[[143,185,256,348,418,459],y,y+61]),
      [[132,189,412,470],790,927]
    ],
    rose:[
      [[185,220,333,366],100,145],[[178,225,332,375],191,248],
      [[178,225,332,375],309,366],[[150,186,360,397],425,481]
    ],
    sage:[[[672,714,824,866],147,209],[[672,714,824,866],284,345],[[647,682,855,891],426,482]],
    lemon:[[[1134,1172],199,265],[[1283,1357],141,266],[[1357,1398],329,425]],
    coral:[
      [[499,538,618,655],135,175],
      ...[251,382,516,656].map(y=>[[499,538,618,655],y,y+55])
    ],
    ocean:[[[926,978],232,309],...[357,502,645].map(y=>[[867,914,990,1036],y,y+57])],
    ivory:[338,484,634].map(y=>[[126,169,243,285],y,y+67]),
    hotel:[201,320,438,557,676].map(y=>[[1233,1277,1319,1362,1404,1448],y,y+54])
  }
  const glass=new Map()
  function windows(name){
    if(!panes[name]||!has(name))return null
    if(glass.has(name))return glass.get(name)
    const [sheet,u,v,w,h]=cells.get(name)
    const tile=document.createElement('canvas')
    tile.width=w;tile.height=h
    const pen=tile.getContext('2d',{willReadFrequently:true})
    pen.drawImage(images.get(sheet),u,v,w,h,0,0,w,h)
    const ink=pen.getImageData(0,0,w,h).data
    const light=pen.createImageData(w,h),data=light.data,rects=[]
    for(const [cols,y0,y1] of panes[name]){
      for(let k=0;k<cols.length;k+=2){
        const left=cols[k]-u,right=cols[k+1]-u,top=y0-v,bottom=y1-v
        rects.push([left,top,right,bottom])
        for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
          const i=(y*w+x)*4,r=ink[i],g=ink[i+1],b=ink[i+2]
          // Only translucent blue glass emits. Keep the dark furnishings
          // at the bottom and the brush texture of the reflected sky.
          const blue=Math.min(1,(b-r-9)/26,(b-g-2)/15,(g-35)/37)
          if(blue<=0)continue
          const warmth=(y-top)/(bottom-top),value=(g*.6+b*.4)-130
          data[i]=252+value*.16
          data[i+1]=155+warmth*48+value*.53
          data[i+2]=76+warmth*33+value*.38
          data[i+3]=ink[i+3]*blue*.97
        }
      }
    }
    pen.putImageData(light,0,0)
    const cut={tile,rects}
    glass.set(name,cut)
    return cut
  }
  function illuminate(g,name,x,y,w,h,native,seed,night,strength,glow){
    const panes=windows(name)
    if(!panes)return
    let {tile,rects}=panes
    const {width:a,height:b}=tile
    let left=x-w/2,top=y-h
    if(native){
      left=Math.round(left);top=Math.round(top)
      w=Math.round(x+w/2)-left;h=Math.round(y)-top
      tile=nativeSize('light-'+name,tile,0,0,a,b,w,h)
    }
    // A light switch must not consume a random number from the street's
    // tree placement sequence. The same home stays lit on either side
    // of a camera seam, including a high-resolution journal photo.
    g.save()
    for(const [x0,y0,x1,y1] of rects){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      if(seed/4294967296>=(night?.57:.34))continue
      const u=Math.max(0,Math.floor(x0*tile.width/a)-1),v=Math.max(0,Math.floor(y0*tile.height/b)-1)
      const dw=Math.min(tile.width,Math.ceil(x1*tile.width/a)+1)-u,dh=Math.min(tile.height,Math.ceil(y1*tile.height/b)+1)-v
      const amount=strength*(.84+((seed>>>10)&31)/200)
      g.globalAlpha=amount
      g.drawImage(tile,u,v,dw,dh,left+u*w/tile.width,top+v*h/tile.height,dw*w/tile.width,dh*h/tile.height)
      glow(left+(x0+x1)*w/(2*a),top+(y0+y1)*h/(2*b),Math.max((x1-x0)*w/a,(y1-y0)*h/b)*1.08,'#ffae52',amount*.29)
    }
    g.restore()
  }
  // Mirror a small patch into a seamless tile, then anchor the repeat in
  // world space. Panning, stopping on a border and taking a print all agree.
  function surface(g,name,zone,fallback){
    const [crop,width,wash]=materials[name]
    if(!has(crop))return fallback
    if(!textures.has(name)){
      const [sheet,u,v,a,b]=cells.get(crop),tile=document.createElement('canvas')
      // Rasterize at the native repeat period. Keeping the pattern unscaled
      // avoids refiltering hundreds of road and pavement strokes per crop.
      const size=width
      tile.width=tile.height=size*2
      const pen=tile.getContext('2d',{alpha:false,willReadFrequently:true})
      pen.imageSmoothingQuality='medium'
      for(const dx of [-1,1])for(const dy of [-1,1]){
        pen.setTransform(dx,0,0,dy,size,size)
        pen.drawImage(images.get(sheet),u,v,a,b,0,0,size,size)
      }
      if(wash){
        pen.resetTransform()
        pen.fillStyle=wash
        pen.fillRect(0,0,tile.width,tile.height)
      }
      textures.set(name,tile)
    }
    const pattern=g.createPattern(textures.get(name),'repeat')
    pattern.setTransform({e:-zone.x,f:-zone.y})
    return pattern
  }
  const materials={
    grass:['grass',229,'#417e776a'],orchard:['grass',249,'#68965455'],
    sea:['sea',198,'#176d9941'],sand:['sand',178,'#dbb78133'],
    stone:['stone',141,'#e8cfaa35'],brick:['stone',123,'#bc735f96'],
    road:['sand',213,'#3f6073c7'],dirt:['sand',170,'#ae8c6384']
  }
  // Every site has one stable facade independent of zoom and time of day.
  const fixed={
    boli88:'bay',boli66:'market',boli92:'cafe',boli100:'civic',
    dengshou2:'lighthouse',zhonglou1:'clock',zhonglou9:'tailor',zhonglou13:'cinema',
    zhonglou17:'noodles',heishi2:'repair',heishi4:'sage',heishi8:'craft',heishi12:'repair',
    chaoxi3:'noodles',chaoxi7:'coral',chaoxi11:'books',chaoxi19:'lemon',tushu1:'library',
    tushu9:'ivory',tushu12:'books',tushu16:'civic',tushu20:'noodles',dengshou5:'tea',
    yunshang6:'cottage',yunshang9:'tea',xingang55:'noodles',xingang70:'warehouse',
    xingang74:'repair',beike6:'surf',beike26:'noodles',beike30:'terminal'
  }
  const uses=[
    [/灯塔$/,'lighthouse'],[/果蔬站|便民集市|菜场|鱼市|海鲜行$/,'produce'],[/茶园|果园|种苗站|花圃$/,'greenhouse'],
    [/茶铺$/,'tea'],[/面馆|早餐铺$/,'noodles'],[/烘焙坊$/,'baker'],[/咖啡馆$/,'cafe'],
    [/消防站$/,'fire'],[/邮政所|报社$/,'post'],[/药房|门诊部$/,'clinic'],[/幼儿园|学院|研修院|设计院$/,'civic'],
    [/剧院|影厅|琴房|唱片行|展馆|排练厅$/,'cinema'],[/图书馆|译社|档案馆|实验室|银行|社区中心|博物馆|天文台$/,'library'],
    [/书坊|书局|印坊$/,'books'],[/机站|修理铺|车库|厂|修造所$/,'repair'],[/酒店|商厦|国际中心|交易所$/,'hotel'],
    [/船坞|转运站|分拣站|冰库|仓|物流园|货场|具行$/,'warehouse'],[/潮汐馆|码头|站|水族馆|游艇会|航运社|帆船社$/,'terminal'],
    [/观鲸台|沙滩|海钓场$/,'surf'],[/商行|百货|铺$/,'market'],[/织坊|绣庄|制衣所|洗衣房$/,'tailor']
  ]
  function facade(b){
    if(fixed[b.id])return fixed[b.id]
    if(b.kind==='home'){
      const variants=b.levels>=5?['coral','ocean','hotel','ivory']:['rose','sage','ivory','ocean','coral']
      return variants[(b.gridX+7*b.gridY+b.zone)%variants.length]
    }
    return uses.find(([pattern])=>pattern.test(b.title))?.[1]||'craft'
  }
  const atlas=root.BayLandscape={accept,has,stamp,surface,illuminate,facade,sheets,get loaded(){return loaded}}
  if(root.document)atlas.ready=Promise.all(Object.keys(sheets).map(load)).then(ok=>{
    loaded=true
    return ok.every(Boolean)
  })
})(globalThis)
