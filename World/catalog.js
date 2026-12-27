// 时间以存档内当天的分钟数表示。地点坐标与 TownMapBay 使用同一归一化坐标系。
(function (root) {
  'use strict'
  const places = {
    home:   { name: '家里' },
    pier:   { name: '码头', x: .705, y: .438 },
    plaza:  { name: '老城广场', x: .322, y: .442 },
    light:  { name: '灯塔', x: .86, y: .372 },
    books:  { name: '大学图书馆', x: .065, y: .785 },
    track:  { name: '操场', x: .205, y: .862 },
    cafe:   { name: '云端咖啡', x: .63, y: .695, item: '热三明治', price: 6, open: 480, close: 1320, supply: 8 },
    canteen:{ name: '学生食堂', x: .28, y: .806, item: '番茄面', price: 3, open: 660, close: 1240, supply: 7 },
    store:  { name: '新港便利店', x: .73, y: .635, item: '关东煮', price: 4, open: 0, close: 1440, supply: 4 }
  }
  // 每个人有一份真正占用时间的工作，及一个可以积累成果的个人项目。
  const people = {
    shen:   ['小鲸',7,23,'pier',540,810,'给渔船清点物资','plaza','收集家常菜谱','canteen','好呀'],
    grok:   ['小格',8,24,'light',605,900,'检修灯塔线路','track','练长跑','store','行'],
    qwen:   ['小千',7,23,'books',525,785,'整理地方志','pier','画海港速写','cafe','那就说定了'],
    gemini: ['小双',9,24,'cafe',665,945,'在咖啡馆值班','light','拍云的照片','canteen','好呀，等我！'],
    claude: ['小克',7,23,'books',570,855,'修补旧书','cafe','写阅读札记','cafe','好，我会准时到'],
    gpt:    ['小G',6,23,'plaza',475,805,'核对街区账目','track','跑步训练','canteen','已记下'],
    kimi:   ['小月',11,26,'cafe',795,1035,'试做明日甜点','light','记月相','store','嗯，我来'],
    glm:    ['小谱',12,27,'home',1200,1390,'校对出版社的稿子','books','解数独','store','可行'],
    doubao: ['小豆',8,25,'plaza',630,895,'给小店拍宣传片','pier','剪海湾短片','store','好！那说好了哦']
  }
  // 同一种陪练机制，练习方法和独立完成后的回信由角色决定。
  const lessons = {
    shen: ['把菜谱按下锅顺序重排','今天照着咱们排的顺序做，鱼起锅的时候，汤也刚好。'],
    grok: ['给长跑路线标出分段点','试了你上次标的分段。最后那段坡，我居然还有力气冲。'],
    qwen: ['先画港口的明暗大块','先铺阴影真的管用。今天赶在船开走前画完了。'],
    gemini: ['整理相机的曝光预设','我把上次存的那组参数调出来了，云边那圈光也拍到了！'],
    claude: ['给读书笔记做主题索引','今天找到两段隔了好几章的呼应。幸好上次一起做了索引。'],
    gpt: ['按呼吸节奏调整步频','今天我自己试了一遍，跑完最后一圈呼吸还是稳的。'],
    kimi: ['在观测本上画好月相刻度','上次一起画的那圈刻度，我今天自己用上了。空白那页也填好了。'],
    glm: ['把候选数字标进每个小格','今天那盘，我照上次的办法先标候选数。没擦过一次。'],
    doubao: ['给素材按镜头分组','上次咱俩分的那几组镜头，我今天一口气剪完啦。片尾留了海浪声。']
  }
  const ids = Object.keys(people)
  const roster = Object.fromEntries(ids.map(id => {
    const [name,wake,sleep,work,start,end,job,hobby,goal,food,yes] = people[id]
    const [lesson,followup] = lessons[id]
    return [id,{id,name,wake:wake*60,sleep:sleep*60,work,start,end,job,hobby,goal,food,yes,lesson,followup}]
  }))
  const catalog = { places, roster, ids, shops: Object.keys(places).filter(k => places[k].item) }
  if (typeof module === 'object') module.exports = catalog
  else root.BayCatalog = catalog
})(globalThis)
