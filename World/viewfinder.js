// 同款取景。所有端都按原图像素验点，缩放和拖动不进入存档。
(function(root){
  'use strict'
  const width=1536,height=1024
  const places={pier:'渡轮码头',plaza:'钟楼广场',books:'大学图书馆',cafe:'云端咖啡'}
  // 中心与椭圆半径直接量自各张原画。标题和线索可以提前看，落款只在拍到后出现。
  // 微小物件可另指定提示圈半径，手指点按仍使用较宽松的范围。
  const scene=(place,x,y,rx,ry,title,clue,hint,signature,guide=[rx,ry])=>
    ({place,x,y,rx,ry,title,clue,hint,signature,guide})
  const scenes={
    shen:scene('pier',405,181,105,75,'漏数的一尾',
      '唔，我清点的时候少了一尾银鱼。船顶那位，嘴里是不是藏着什么？',
      '看左边蓝漆小船的舱顶，顺着海鸥的黄嘴找。',
      '原来早饭已经让它领走了。嘘，别惊着它。你的那份，我看着呢。',[42,36]),
    chengxi:scene('pier',1305,226,112,121,'潮线之上',
      '湿木头上长了白藤壶。再往上，有一圈红白相间的东西，潮水还没碰到它。',
      '看栈桥右边最高的木桩，一圈粗绳把它吊在半空。',
      '连救生圈下面那道水痕也拍进来了。下回潮涨到哪儿，咱们可以对着看。'),
    wenwen:scene('pier',338,819,112,89,'白天的星星',
      '谁说非得天黑才能找星星？这颗有五只胳膊，趴在石头上晒太阳呢！',
      '往左下角的浅水里瞧，海带边上有一点橘红。',
      '你放大看！海星身上还有一颗颗小白点。数到第几颗了？我又得从头数啦。'),
    doubao:scene('pier',1181,749,160,92,'片尾还在睡',
      '缆绳盘成了一张小床。帮我拍下那位从开机睡到收工的主演！',
      '沿木板往右找，绿筐旁有条橘色尾巴，快盖住鼻尖了。',
      '咔，过了！先别关收音，最后这两声呼噜，我要留在片尾。'),
    gpt:scene('plaza',338,222,78,84,'抬头对个时',
      '跑到黄白条纹的雨篷前，我总会摸一下怀表。替我拍下头顶那对长短针，好吗？',
      '左边开满粉花的楼，青色圆顶正下方，找那张圆表盘。',
      '明明说好散步，先看时间的又是我。好，怀表收起来。余下这段，陪你慢慢走。'),
    yuanbao:scene('plaza',215,595,105,159,'不拆信的同事',
      '我的红衣同事站在花盆旁。它收信从不拆信，你能拍到它收信的那张小嘴吗？',
      '左边长椅旁，红邮筒的圆帽檐下有道窄缝。',
      '叮！投信口也照得这么清楚。它替你保管信，我替你保管今天的好心情。',[49,32]),
    grok:scene('plaza',1212,849,136,76,'一步跨过的海',
      '海上的船我追不上。这条小的可没装马达，风一吹就往落叶上撞。来，拍它！',
      '右下方的水洼里，找一条叠着蓝色折痕的小船。',
      '嘿，这只纸船折得比我的稳。下回跑完一人折一只，咱比个短程的！'),
    wandeng:scene('plaza',1264,207,99,132,'第一盏灯',
      '太阳还没落，有位老朋友已经亮起来了。雨珠挂在它的玻璃罩下。',
      '右边石墙伸出一只弯钩，红穗子上面是亮着的灯罩。',
      '灯下那滴雨还没落呢。等你往回走，认准这盏灯，下面的路就平了。',[95,81]),
    qwen:scene('books',382,766,85,68,'掌心里的海',
      '这里有好几条白帆船。我要的那条呀，本小姐一合扇，它就靠岸了。',
      '看左下方的蓝扇面。浪尖旁边，白帆正对着一根扇骨。',
      '这么小的船也叫你找着了。下回我画双人座的，至于带谁……你猜？',[50,62]),
    qianqian:scene('books',1223,802,127,95,'停在书上的翅膀',
      '我用剩下的绿花纸折了只小家伙。它替我压着那本最厚的蓝书，别惊动它。',
      '右下角两本书摞在一起。找那对翅膀，一边开着白花。',
      '纸鹤左边的翅尖有点歪。我一直想重折，你这么一拍，倒像它正要起飞。'),
    claude:scene('books',249,212,127,133,'书架上的远行',
      '那条船从来没下过水。它泊在两排书之间，陪我读完了好多本游记。',
      '抬头看左边的书架。白帆下面，蓝船身架在两只小木脚上。',
      '我给那条船留了整整一格。小时候读到喜欢的地方，就把船头转向那边。'),
    glm:scene('books',1375,175,116,109,'绕一周',
      '好几道金线交在一起。顺着其中一条走，绕完世界，正好回到原点。',
      '右上角书柜顶上，找金圈中间那颗蓝绿相间的球。',
      '经线、纬线，都对上了。还有一个点没标。你按快门时站的地方。'),
    kimi:scene('cafe',388,788,98,79,'留给夜班的半块',
      '天还亮着，月亮就落进蓝花盘子里了。轻一点，碰掉的糖霜也要拍进去。',
      '左下方那只深蓝色盘子里，有块弯弯的金黄小饼。',
      '我留给小谱的那半块，先让你看见了。再等一炉吧，脆边留给你。'),
    tangli:scene('cafe',1289,651,139,104,'甜味打了个结',
      '熬好的草莓酱得盖严实。我给它戴了顶格子帽，还系了个蝴蝶结。好看吗？',
      '右下角两颗鲜草莓旁边，找红白格布盖子上的麻绳结。',
      '绳头一长一短，让你发现啦！短的那头一拉就开，早上抹面包方便。',[88,48]),
    gemini:scene('cafe',1266,211,105,80,'这回轮到它入镜',
      '平时都是它拍别人。今天换你来，看看那只圆眼睛里，有没有藏着一朵云？',
      '在挂成一排的杯子上方，找绿机身正中的黑色镜头。',
      '咔嚓！我家的老相机头一回当模特。你看，镜头里反着一小块蓝天呢！',[51,51]),
    wenxin:scene('cafe',269,310,143,87,'窗前的一团白',
      '窗边有一团白，落在竹篮里。只在两只耳朵尖上，轻轻染了一点粉。',
      '看左边的窗台。蓝格子布上，有双闭着的眼睛。',
      '这只猫若是入画，身上就留白。最细的那一笔，留给它弯弯的眼睛。',[103,83])
  }
  // 同一地点的四张照片留齐，才翻开明信片。进度只从确实拍到的照片计算。
  const editions={
    pier:['片尾轻一点','shen','wenwen','doubao','chengxi'],
    plaza:['纸船计时赛','yuanbao','gpt','grok','wandeng'],
    books:['借一阵风','claude','qwen','qianqian','glm'],
    cafe:['月亮有多甜','wenxin','kimi','tangli','gemini']
  }
  function create(E){
    function edition(s,place){
      if(typeof place!=='string'||!Object.hasOwn(editions,place))return null
      const [title,...ids]=editions[place]
      const photos=ids.map(id=>s.player.finder?.[id]).filter(p=>p?.place===place&&p.at<=s.now)
      const progress={place,total:ids.length,count:photos.length,ready:photos.length===ids.length}
      if(!progress.ready)return progress
      return {...progress,title,ids,at:Math.max(...photos.map(p=>p.at)),image:'scene-moments-card-'+place+'.png'}
    }
    function collection(s){
      return Object.keys(editions).map(k=>edition(s,k)).filter(v=>v.ready).sort((a,b)=>b.at-a.at)
    }
    function card(s,id){
      if(typeof id!=='string'||!Object.hasOwn(scenes,id)||!E.groups.met(s,id))return null
      const {place,title,clue}=scenes[id],site=E.city.venues[place],where=places[place],p=s.player
      const photo=p.finder?.[id]
      const here=p.site===site&&p.room===E.city.sites[site].rooms[0].key
      const closed=!E.open(place,s.now)
      const reason=photo?'这张已经收进相册了。':
        p.trip?(p.trip.to===site?'正在去'+where+'，预计 '+E.clock(p.trip.until)+' 到。':'到达当前目的地后再去取景。'):
        p.busy?'先忙完手头的事，'+E.clock(p.busy.until)+' 后再来取景。':
        closed?'云端咖啡 08:00 至 22:00 营业，开门后才能拍。':
        !here?'先到'+where+'，就能拍下这个细节。':''
      return {id,name:s.roster[id].name,place,site,where,title,clue,image:'scene-finder-'+place+'.png',
        ready:!reason,reason,found:!!photo,travel:!photo&&!here&&!p.trip&&!p.busy,
        ...(photo?{at:photo.at,signature:photo.signature,x:photo.x,y:photo.y}:{})}
    }
    function capture(s,id,x,y){
      const v=card(s,id)
      if(!v)throw Error('要先当面认识这位朋友。')
      if(!v.ready)throw Error(v.reason)
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=width||y<0||y>=height)
        throw Error('请在画面里选一个位置。')
      const p=scenes[id]
      if(((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2>1)throw Error('还没对上。放大一点，再找找看。')
      const {place,site,title,image}=v
      return {id,place,site,title,image,x,y,at:s.now,signature:p.signature}
    }
    function hint(s,id,step){
      if(!card(s,id)?.ready)return null
      const {x,y,guide:[rx,ry],hint}=scenes[id]
      if(step===1)return {text:hint}
      // 第二次只框一片区域，最后一次再给可用键盘确认的准确位置。
      if(step===2)return {text:'就在这一带。拖动画面，找找那处细节。',scale:2.5,
        x:Math.floor(x/320)*320+160,y:Math.floor(y/224)*224+112}
      // 让提示圈围住整个物件，尤其是救生圈等中空的轮廓。
      if(step===3)return {text:'点一下圈里的细节，或按回车拍下来。',
        scale:Math.min(3.5,Math.floor(height*.43/ry*4)/4),x,y,rx,ry,guide:true}
      return null
    }
    return {card,capture,hint,width,height,edition,collection}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayViewfinder=create
})(globalThis)
