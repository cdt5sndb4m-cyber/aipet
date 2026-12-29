// One scored piece is picked up and eaten in two bites. The order owns
// the elapsed minutes. Reopening a camera never resets the missing edge.
(function(root){
  'use strict'
  const node=typeof module==='object'
  const {group,clip}=node?require('./puppet'):root.BayPuppet
  const hands=node?require('./hands'):root.BayHands
  const bakery=node?require('./bakery'):root.BayBakery
  const round=x=>Math.round(x*100)/100
  // Interlock neighbouring shapes along the same ragged seam. Narrow
  // ends have a single piece, wider columns split across the filling.
  function pieces(count,soft){
    const cols=Math.ceil(count/2)+1,r=soft?14.3:16.25
    const seam=i=>{
      const x=round(r*(i*2/cols-1)),dir=i%2?1:-1
      if(!i||i===cols)return [-13,-3,6].map(y=>[i?20:-20,y])
      const jag=[[-.5,-13],[-.24,-8],[.42,-6.8],[-.27,-5.5],[.58,-4.4],[0,-3],
        [-.6,-2],[.26,-.4],[-.4,.6],[.5,2],[0,6]]
      return jag.map(([dx,y])=>[round(x+dx*dir),y])
    }
    const bits=[]
    for(let i=0;i<cols;i++){
      const left=seam(i),right=seam(i+1),x=round(r*((i*2+1)/cols-1))
      const push=(pts,y)=>bits.push({x,y,path:'M'+pts.map(p=>p.join(' ')).join('L')+'Z'})
      if(!i||i===cols-1||count%2&&i===cols-2)push([...left,...right.reverse()],-2.3)
      else{
        const mid=[[round(x-.56),-2.6],[x,-3.4],[round(x+.59),-2.85]]
        const a=left.findIndex(p=>p[1]===-3),b=right.findIndex(p=>p[1]===-3)
        push([...left.slice(0,a+1),...mid,...right.slice(0,b+1).reverse()],-5.7)
        push([...left.slice(a),...right.slice(b).reverse(),...mid.reverse()],.2)
      }
    }
    if(soft){
      const center=bits.findIndex(p=>p.y===-5.7&&Math.abs(p.x)<=r/cols+.05)
      // Start with the soft centre. Tear along the top to the nearest
      // edge before returning for the lower layer. Never float a filling.
      return [bits[center],...bits.slice(0,center).filter(p=>p.y===-5.7).reverse(),
        ...bits.slice(0,center+2).filter(p=>p.y!==-5.7),...bits.slice(center+2)]
    }
    return bits
  }
  function plan(time,taste){
    const {step,count,still}=time||{}
    if(!Number.isInteger(count)||count<6||count>36||
       !Number.isInteger(step)||step<0||step>=count)return null
    const soft=taste==='crumb',bits=pieces(count,soft),{x,y}=bits[step]
    const edge=step===0?!soft:Math.abs(x)>9||y>0
    const rest=i=>bits.slice(i).map(b=>b.path).join('')
    const target=[round(50+x-3.6),round(90.7+y)]
    return {step,count,still:still===true,edge,target,before:rest(step),after:rest(step+1)}
  }
  function plate(cut,food){
    const {step,count,before,after,still}=cut
    const front=step?clip(before,food):food
    const next=after?clip(after,food):''
    return group('data-tear="'+step+'" data-slices="'+count+'"',still?front:
      group('class="breadIntact"',front)+group('class="breadLeft"',next))
  }
  // The pinch and the torn bite have a fixed offset. After the first
  // bite the wrist travels a little farther to bring the short end back.
  function eat(art,meal,heldTool,x,y){
    const [lx,ly]=art.lips,cut=meal.tear
    const [a,b]=cut.target,z=cut.step%2?1:-1
    const rest=[61.6,92,6]
    const path=[
      [0,...rest],[.46,(54+a)*.5,83,0],[.94,a,b,-5],[1.14,a,b,-5],[1.37,a+z,b-2,-11],
      [1.82,55,74,-4],[2.26,x+6,y+5,12],[2.53,x,y,18],[2.83,x,y,18],
      [3.12,x+5,y+4,14],[3.9,56,68,6],[4.8,57,74,1],[6.2,57.8,75.5,-3],
      [8.5,56+z,76,-6],[9.8,55,72,-11],[10.7,55.2,72.4,-6],[12,56,73,2],
      [14.5,57+z,76,4],[17.6,57,75.5,3],[20.45,56+z,75,1],[21.5,55,71,5],
      [22.48,x+5,y+7,14],[22.99,x-3.3,y-1,17],[23.47,x-3.3,y-1,17],
      [23.83,x+4,y+5,12],[24.38,53,72,8],[25,56,83,3],[25.84,...rest],
      [30,62,92,5],[33,62,92,3],[34,59,90,2],[34.65,57.5,92.3,-4],[35.36,61,92,1],
      [35.9,59.5,92,1],[36.36,61.4,92.7,4],[38.8,62,93,5],
      [42.5,61,92,5],[46,...rest],[60,...rest]
    ]
    const hold=hands.gripArt(art,false,'bread'),grip=[6.7,2.1]
    const bite=bakery.part(cut.edge?'crust':'crumb',-.5,-3.4,9.3,6.95)
    const half=clip('M3.2 -5L4 -2.8L3.3 -1.6L4 .2L3 1.7L4.5 4H11V-5Z',bite)
    const sample=group('data-utensil="bread" transform="translate('+-grip[0]+' '+-grip[1]+')"',
      group('class="breadWhole"',bite)+group('class="breadHalf"',half))
    const palm=group('class="breadGrasp"',hold.palm)+group('class="breadFree"',hands.aligned(art,false,hold,'ease'))
    return group('class="bay-bite" data-lips="'+lx+' '+ly+'"',
      heldTool(art,'bread',60,path,grip,sample+palm,0,hold))
  }
  const api={plan,plate,eat}
  if(node)module.exports=api
  else root.BayBreadTable=api
})(globalThis)
