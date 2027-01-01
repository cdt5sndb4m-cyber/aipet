// Savings are an earmark inside cash, never another balance. Purchases
// and income still settle through the shop and the district payroll.
(function(root){
  'use strict'
  const T=typeof module==='object'?require('./tailor.js'):root.BayTailor
  // Aspiration, preferred first project, everyday reserve, two wardrobe goals.
  const paths={
    shen:['给早班船员设计能带上船的早餐',1,6,'wellies','slicker'],
    grok:['把巡灯塔的路线做成体能训练课',0,4,'denim','wellies'],
    qwen:['为地方志画一套老城街景',1,5,'blazer','mary'],
    gemini:['把窗边的云画成咖啡馆明信片',1,4,'petal','mary'],
    claude:['做一名能读懂旧书页边笔记的修复师',0,6,'blazer','denim'],
    gpt:['把街区记账的方法用在跑团训练记录里',0,6,'denim','blazer'],
    kimi:['把月相画进甜点店的日历',1,5,'mary','petal'],
    glm:['把难题编成人人能读懂的入门册',1,5,'blazer','denim'],
    doubao:['为街坊拍一部老城短片集',1,4,'denim','slicker'],
    chengxi:['把码头水尺记录画成观潮指南',0,6,'wellies','slicker'],
    tangli:['为赶早班的人烤一款招牌面包',0,5,'mary','blazer'],
    wandeng:['画出夜班街坊能放心走的灯塔路线',1,6,'slicker','wellies'],
    yuanbao:['把钟楼邮路写成一册投递故事',1,6,'wellies','denim'],
    wenxin:['为老城的雨声设计一套有声卡片',0,4,'petal','slicker'],
    qianqian:['把地方志里的老街折成一套立体书',0,5,'petal','blazer'],
    wenwen:['把潮汐观测做成海边自然图鉴',1,4,'wellies','slicker']
  }
  const styles={4:'喜欢的先攒，宽裕时想吃顿喜欢的。',5:'先顾日常开销，再一件件添置。',6:'总想多留一顿饭钱，买东西慢一点。'}
  const levels=['起步','入门','独立上手','熟练']
  const member=id=>Object.hasOwn(paths,id)
  function create(E,B){
    const {day,DAY,stamp,minutes}=E
    const active=(s,id)=>s.career?.active&&member(id)
    const fresh=()=>({shifts:0,works:[0,0],level:0,awards:0})
    function row(s,id){return s.career.people[id]??=fresh()}
    function improve(s,r){
      const total=r.works[0]+r.works[1]
      const level=r.shifts>=12&&total>=4&&Math.min(...r.works)>0?3:
        r.shifts>=6&&Math.min(...r.works)>0?2:r.shifts>=3&&total?1:0
      if(level>r.level){
        if(r.level<2&&level>=2)r.qualified=r.shifts
        r.level=level
        r.advanced=s.now
      }
    }
    // Earn one extra coin on every third paid shift after qualification.
    // Only the portion actually funded above base salary counts as a bonus.
    function bonus(s,a){
      const r=s.career?.people[a.id]
      return active(s,a.id)&&r?.level>=2&&(r.shifts-r.qualified)%3===2?1:0
    }
    function wage(s,a,paid,dues){
      if(!active(s,a.id))return
      const r=row(s,a.id)
      if(r.wage?.at===s.now)return
      const extra=Math.max(0,paid-a.salary)
      if(paid>0)r.shifts++
      r.awards+=extra
      const net=paid-dues
      const late=s.now-a.day*DAY-s.roster[a.id].end
      if(late>0)r.late=s.now
      const delta=r.wage?net-r.wage.net:null
      r.wage={at:s.now,paid,dues,net,delta,extra}
      improve(s,r)
    }
    function piece(s,a){
      if(!active(s,a.id))return
      const p=a.album?.at(-1)
      if(!p||p.time!==s.now)return
      const r=row(s,a.id)
      if(r.last?.at===p.time)return
      r.works[p.route]++
      r.last={at:p.time,title:p.title}
      improve(s,r)
    }
    function plan(s,a){
      const id=a.id,r=s.career?.people[id]||fresh(),[,interest,base,...wish]=paths[id]
      const stress=s.now-(r.late??-DAY)<DAY
      const cut=r.wage?.delta<0&&s.now-r.wage.at<2*DAY
      const raise=r.wage?.delta>0&&s.now-r.wage.at<2*DAY
      const floor=base+Number(stress)+Number(cut)
      const w=s.dressers?.[id]
      const item=w&&wish.map(T.find).find(g=>!T.owned(w,g))
      const target=item?floor+item.price:floor+6+r.level
      const enough=a.cash>=target
      return {stress,cut,raise,floor,item,target,enough,base,interest}
    }
    function route(s,a){
      if(!active(s,a.id))return
      const r=s.career.people[a.id]||fresh(),p=plan(s,a)
      const other=1-p.interest
      if(r.works[p.interest]>r.works[other])return {index:other,why:'breadth'}
      if(p.stress){
        const options=E.week.plans[a.id][3]
        const travel=i=>minutes(s,'home',options[i][1],a)
        if(travel(other)<travel(p.interest))return {index:other,why:'nearby'}
      }
      if(s.friendLife?.active&&r.level>=2&&r.works[0]===r.works[1])return
      return {index:p.interest,why:'career'}
    }
    function shop(s,a,w,stock,sky,occasion,at){
      const p=plan(s,a),last=w.receipts.at(-1)
      if(p.stress||p.cut||!p.enough||last&&day(at)-day(last.at)<Math.max(w.pace,p.base-3))return
      if(p.item)return stock[p.item.id]>0?p.item:undefined
      return T.choose(w,a.cash,stock,sky,occasion,at,p.target)
    }
    // A decision is not a receipt. The player can see what settled even
    // if the shelf emptied on the way or prices changed before arrival.
    function sale(s,a,g){
      if(!active(s,a.id))return
      const r=row(s,a.id)
      r.purchase={at:s.now,item:g.item,price:g.price,id:g.id}
    }
    function meal(s,a,choices,price,room){
      if(!active(s,a.id)||choices.length<2)return
      const p=plan(s,a),id=a.id
      const stock=choices.filter(k=>s.stores[k].stock)
      if(!stock.length)return
      const favorite=s.roster[id].food
      const treat=!p.stress&&!p.cut&&(p.raise||p.base===4)&&stock.includes(favorite)&&
        a.cash-price(favorite)>=p.target
      const save=p.cut||!p.enough||a.cash-price(choices[0])<p.target
      if(!save&&!treat)return
      const dest=treat?favorite:stock.reduce((x,y)=>price(y)<price(x)?y:x)
      if(dest===choices[0]||!treat&&price(dest)>=price(choices[0]))return
      const there=minutes(s,a.place,dest,a)
      const back=Math.max(...['home',s.roster[id].work,a.date?.place,a.visit?.place].filter(Boolean).map(k=>minutes(s,dest,k,a)))
      if(room<there+22+back+10||!E.open(dest,s.now+there))return
      const why=treat?'留足余钱，想吃喜欢的那一餐':p.cut?'到手的钱少了，改选便宜的一餐':'想攒些钱，改选便宜的一餐'
      row(s,id).meal={at:s.now,place:dest,why}
      choices[0]=dest
      return true
    }
    function view(s,id){
      if(!s.career||!member(id)||!E.residents.known(s,id))return
      const a=s.actors[id],r=s.career.people[id]||fresh(),p=plan(s,a),w=r.wage
      const [dream,index]=paths[id],total=r.works[0]+r.works[1]
      const title=p.item?p.item.item:'生活备用金'
      const goal=p.item?'攒 '+p.item.price+' 枚买'+title+'，另外留 '+p.floor+' 枚过日子。':'想把生活备用金攒到 '+p.target+' 枚。'
      const pause=p.stress?'上一班晚收工，先休整一天，暂缓添置。':p.cut?'到手的钱少了，先缓一缓，多留一枚。':''
      const fitting=s.dressers?.[id]?.fitting
      const action=s.dressers?.[id]?.recipient?'在为朋友挑礼物，还没结账。':fitting?(a.mode==='shop'?'正在试穿':'正去试穿')+T.find(fitting).item+'，还没结账。':pause||(p.raise?'这班到手多了些。':'')+(p.enough?
        p.item?'钱够了，等有空又有货时去织岸看看。':'备用金够了，有余钱才考虑别的。':
        '离目标还差 '+(p.target-a.cash)+' 枚，先留意餐价。')
      const wage=w?stamp(w.at)+' 发薪 '+w.paid+'，分摊食宿 '+w.dues+'，净得 '+w.net+' 枚'+
        (w.extra?'（含津贴 1 枚）':'')+(w.delta?'，比上次'+(w.delta>0?'多 ':'少 ')+Math.abs(w.delta)+' 枚':'')+'。':'还在等开启后的第一笔工资。'
      const shifts=[3,6,12][r.level]-r.shifts
      const pieces=[1,2,4][r.level]-total
      const missing=r.works.indexOf(0)
      const steps=r.level===3?'继续积累两种选题的作品':[
        shifts>0?'再上 '+shifts+' 班并领薪':'',
        r.level===1&&missing>=0?'完成《'+E.week.plans[id][3][missing][0]+'》':
          pieces>0?'再完成 '+pieces+' 件周作品':''
      ].filter(Boolean).join('，')
      const practice=E.week.plans[id][3][index][0]
      const last=r.last?'上次做完了《'+r.last.title+'》。':''
      const history=[r.purchase&&{at:r.purchase.at,text:'在织岸花 '+r.purchase.price+' 枚买下'+r.purchase.item+'。'},
        r.meal&&{at:r.meal.at,text:r.meal.why+'，动身去'+B.places[r.meal.place].name+'。'}]
        .filter(Boolean).sort((x,y)=>y.at-x.at).map(x=>stamp(x.at)+' · '+x.text)
      return {dream,style:styles[p.base],cash:a.cash,target:p.target,title,goal,action,wage,history,
        level:levels[r.level],steps,practice,last,progress:'领薪 '+r.shifts+' 班 · 作品 '+total+' 件 · '+r.works.filter(Boolean).length+' 种选题',
        award:r.level>=2?'进阶后每领薪 3 班有 1 枚津贴，累计实领 '+r.awards+' 枚。':'独立上手后，每领薪 3 班可获 1 枚津贴。'}
    }
    function answer(s,id,kind){
      const v=view(s,id)
      if(!v||!s.career.active)return '这阵子没有在记这本账，等我理一理再聊。'
      if(kind==='earnings')return v.wage+v.award
      if(kind==='ambition')return '我想'+v.dream+'。'+(v.last||'我偏爱《'+v.practice+'》这个题。')+'下一步想'+v.steps+'。'
      return v.style+v.goal+v.action
    }
    return {member,plan,active,bonus,wage,piece,route,shop,sale,meal,view,answer}
  }
  if(typeof module==='object')module.exports=create
  else root.createBayCareer=create
})(globalThis)
