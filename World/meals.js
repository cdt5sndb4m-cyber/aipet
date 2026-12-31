// 餐单只有菜名和剩余分量。图集裁片、餐具和匙尖上的小块都在客户端确定。
(function(root){
  'use strict'
  const P=typeof module==='object'?require('./puppet.js'):root.BayPuppet
  const bake=typeof module==='object'?require('./bakery'):root.BayBakery
  const table=typeof module==='object'?require('./bread-table'):root.BayBreadTable
  const special='辫子面包三明治'
  const cells=[
    [12,34,297,274],[319,40,596,258],[616,28,907,275],[928,38,1212,270],[1234,37,1523,274],
    [10,301,302,508],[315,298,600,516],[615,320,900,509],[917,291,1215,527],[1222,323,1532,502],
    [16,538,294,771],[315,539,598,770],[616,559,902,748],[917,538,1213,775],[1234,560,1518,765],
    [12,815,294,1014],[304,780,601,1018],[615,801,896,1014],[919,787,1208,1017],[1222,813,1514,1015]
  ]
  // 菜名、餐具、器皿、切下一口的画面中心和半径。餐前餐后共用同一只器皿。
  const recipes=[
    ['番茄面','sticks','bowl',187,183,33],['热三明治','bread','plate',466,184,47],
    ['关东煮','spoon','bowl',802,187,38],['鱼丸汤','spoon','bowl',1126,133,34],
    ['黄鱼面','sticks','bowl',1367,159,40],['烤虾','sticks','plate',234,423,34],
    ['盒饭','sticks','box',497,405,38],['鱼丸串','sticks','plate',777,432,28],
    ['鲜虾沙拉','fork','bowl',1090,400,48],['清蒸鱼','sticks','plate',1394,413,31],
    ['萝卜汤','spoon','bowl',142,665,38],['阳春面','sticks','bowl',486,646,36],
    ['烤玉米','fork','plate',739,668,30],['海鲜拼盘','fork','bowl',1094,690,33],
    ['饭团','bread','plate',1383,672,63],['牛角包','bread','plate',167,916,56],
    ['盖饭','spoon','bowl',393,878,36],['自带便当','sticks','box',720,941,38],
    ['清炒时蔬','sticks','plate',188,173,45],['时蔬汤','spoon','bowl',240,430,32],
    ['萝卜焖时蔬','sticks','plate',148,201,49],['胡萝卜浓汤','spoon','bowl',205,494,45],
    [special,'bread','plate']
  ]
  const menu=new Map(recipes.map(([name,tool,vessel,x,y,r],index)=>[name,{name,tool,vessel,index,x,y,r}]))
  function ticket(name,portions,taste,breadTime){
    const entry=menu.get(name)
    if(!entry)return null
    const details=name===special&&['crust','crumb'].includes(taste)?{taste}:{}
    if(name===special&&portions>0&&portions<=3&&Number.isInteger(portions)){
      const tear=table.plan(breadTime,details.taste)
      if(tear)details.tear=tear
    }
    return {...entry,...details,portions:Number.isInteger(portions)&&portions>=0&&portions<=3?portions:3}
  }
  const source=name=>'<image width="1536" height="1024" href="scene-'+name+'.png"/>'
  function sprite(sheet,i,width,height){
    const [l,t,r,b]=cells[i]
    return P.move('scale('+width/(r-l)+' '+height/(b-t)+') translate('+(-(l+r)/2)+' '+(-(t+b)/2)+')',
      P.clip('M'+l+' '+t+'H'+r+'V'+b+'H'+l+'Z',source(sheet)))
  }
  function greens(cell,width,height,sheet='greens'){
    const x=cell%4*384,y=[43,352,688][Math.floor(cell/4)]
    const h=[282,330,328][Math.floor(cell/4)]
    return P.move('scale('+width/384+' '+height/h+') translate('+(-x-192)+' '+(-y-h/2)+')',
      P.clip('M'+x+' '+y+'h384v'+h+'h-384Z',source(sheet)))
  }
  // Three painted servings, then the used vessel. The last two cells
  // in the final sheet are the empty lacquer and bamboo lunch boxes.
  // Keep the carrier, the food and the torn end separate. A plate
  // returned halfway through the meal still shows the correct remainder.
  function braided(portions,taste,tear){
    const first=taste==='crumb'?'crumb':'crust'
    const food=bake.bread('sandwich',taste,-16,-10.1,32,14.6)
    const serve=filling=>sprite('dishes',19,40,18.6)+'<g data-bread-first="'+first+'">'+filling+'</g>'
    if(tear&&portions)return serve(table.plate(tear,food))
    const broken=first==='crust'?'M-4 -10Q-1 -8 -3 -5L-1 -3L-4 -1L-1 2L-2 5H18V-11Z':
      'M-15 -10H-4Q-6 -6 -3 -4Q1 -1 4 -5L6 -7L15 -9V6H-15Z'
    const piece=portions===3?food:portions===2?P.clip(broken,food):
      portions===1?bake.part(first==='crust'?'crumb':'crust',-9,-6,13.5,10.2):''
    const crumbs=!portions||portions===3?'':'<path d="M-12 2h1.9v1H-12ZM-8 -.5h1v1.9h-1ZM6 4h2v1H6Z" fill="#a45b28"/>'
    return serve(piece+crumbs)
  }
  function plate({vessel,index,portions,taste,tear}){
    const flat=vessel==='plate',box=vessel==='box'
    const width=flat?40:36,height=flat?18.6:box?21:23.5
    const sheet=portions===1||!portions&&box?'last':portions===2?'halves':'dishes'
    const cell=portions?index:box?(index===6?18:19):(flat?19:18)
    return '<g data-dish-art="'+index+'" data-portions-left="'+portions+'" transform="translate(50 '+(100-height/2)+')">'+
      (index===22?braided(portions,taste,tear):index>=18?greens(4*(index%2)+3-portions,width,height,index>=20?'braise':'greens'):sprite(sheet,cell,width,height))+'</g>'
  }
  // Location of the next forkful in each successive painting. Convert
  // from the dish's front view to the same table coordinates as the wrist.
  const remaining=[
    [43,88,43,92],[45,88,40,92],[44,86,42,92],[44,88,43,91],
    [43,87,42,91],[42,88,40,92],[43,88,46,93],[44,91,41,91],
    [44,88,43,92],[46,91,45,91],[43,88,43,93],[44,88,43,92],
    [43,91,42,92],[54,90,52,93],[47,89,42,92],[43,91,40,92],
    [43,88,42,92],[43,89,41,91],[46,91,50,91],[48,88,50,90],[46,91,50,91],[48,88,50,91]
  ]
  function pickup(meal){
    if(!meal)return [45,81]
    if(meal.tear)return meal.tear.target
    if(meal.name===special){
      if(meal.portions===3)return meal.taste==='crumb'?[49,88]:[39,89]
      return meal.portions===2?[55,89]:[47,91]
    }
    if(meal.portions===3)return meal.vessel==='plate'?[50,89]:[50,85]
    const cell=remaining[meal.index]
    return meal.portions===2?cell.slice(0,2):cell.slice(2)
  }
  // Sample a bite from the ordered dish. Noodles hang from the chopstick
  // tips. Both pieces pivot with the hand, including after a left/right flip.
  const spoonBowl=()=>'<ellipse cx=".1" cy="1.24" rx="4.36" ry="1.76" fill="#685e61"/>'+
      '<ellipse cx=".1" cy=".94" rx="4.23" ry="1.52" fill="#efe5d7"/>'+
      '<ellipse cx=".12" cy=".85" rx="3.5" ry="1.02" fill="#b2aca3"/>'+
      '<path d="M-2.45 1.07Q-1.3 .2 .7 .39" fill="none" stroke="white" stroke-width=".47"/>'
  const chopsticks=()=>
      '<g stroke="#542c32" stroke-width=".24" stroke-linejoin="round">'+
      '<path d="M-.65 .23L31 .61L31 1.73L-.65 .81Z" fill="#bc6b41"/>'+
      '<path d="M0 .35L30.85 .79M0 .72L30.85 1.56" stroke="#f2ac63" stroke-width=".15"/>'+
      '<path d="M26.4 .65V1.65M28 .7V1.69" stroke="#ffe282" stroke-width=".65"/>'+
      '<g class="bay-pinch"><path d="M-.65 -.72L31 -3.55L31 -2.31L-.65 -.18Z" fill="#8e4033"/>'+
      '<path d="M0 -.59L30.9 -3.33" stroke="#dc9459" stroke-width=".18"/>'+
      '<path d="M26.4 -2.06V-3.22M28 -2.19V-3.3" stroke="#ffde81" stroke-width=".65"/></g></g>'
  function bite(m){
    const {tool,x,y,r}=m
    const bread=tool==='bread',sticks=tool==='sticks'
    const grip=bread?[8,2.5]:sticks?[23,-1]:[24,.8]
    if(m.name===special){
      const crust=(m.taste!=='crumb')===(m.portions===3)
      const sample=bake.part(crust?'crust':'crumb',-.75,-3.3,11.2,7.25)
      return {grip,utensil:'',sample,strands:''}
    }
    const noodles=[0,4,11].includes(m.index)
    const food=bread?'M-1 -2L2 -5Q8 -7 12 -3L14 2Q11 6 4 4L1 5L-1 2Z':
      'M-3.5 -1Q-3 -3.7 -.5 -3.4Q3 -4 4 -.4Q5 3 0 2Q-4 3 -3.5 -1Z'
    const sample=P.move(bread?'translate(0 1) scale(.78 .65)':'translate(0 .48) scale(.72 .62)',P.clip(food,P.move('translate('+(bread?6:0)+' 0) scale('+((bread?8:4.3)/r)+') translate('+-x+' '+-y+')',source(m.index>=20?'braise':m.index>=18?'greens':'dishes'))))
    const hanging='M-2 0Q-3.6 1 -2 4T-2 8M1 0Q2.5 2 1 3T1 6M-.5 0Q1 1 -.6 3T0 9'
    const strands=noodles?'<g class="bay-strands" fill="none" stroke-linecap="round">'+
      '<path d="'+hanging+'" stroke="#b56b2b" stroke-width=".8"/>'+
      '<path d="'+hanging+'" stroke="#ffdb86" stroke-width=".53"/></g>':''
    const utensil=sticks?
      chopsticks():
      tool==='fork'?'<path d="M-4 -1.75H2Q4 -1.7 5 -.7L28 -1.1Q33 0 28 1.1L5 .7Q4 1.7 2 1.75H-4V1L1 .66L-4 .37V-.37L1 -.66L-4 -1Z" fill="#e8efeb" stroke="#70575c" stroke-width=".36"/>':''
    return {grip,utensil,sample,strands}
  }
  const api={ticket,plate,bite,pickup,greens,chopsticks,spoonBowl}
  if(typeof module==='object')module.exports=api
  else root.BayMeals=api
})(globalThis)
