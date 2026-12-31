// Check the clip paths against connected paint in the shipping images.
// The 32 portraits interleave at the edges. A rectangle can pick up a
// lock of hair from a neighbour even if its anchor and scale are correct.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'../..')
const F=require('../../World/folk')
const heads=[],chins=[]
for(let i=0;i<32;i++){
  const model=F.design({id:'city'+i},false)
  heads[model.index]=model.head
  chins[model.index]=model.jaw?.()[1]
}
async function scan(page,name,offset){
  const asset=fs.readFileSync(path.join(root,'World/portraits/folk-'+name+'.png')).toString('base64')
  return page.evaluate(async({asset,offset,heads,chins})=>{
    const img=new Image()
    img.src='data:image/png;base64,'+asset
    await img.decode()
    const canvas=document.createElement('canvas')
    const w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(img,0,0)
    const rgba=ctx.getImageData(0,0,w,h).data
    const ink=new Uint8Array(w*h)
    for(let i=0;i<ink.length;i++)ink[i]=+(rgba[4*i+3]>=32)
    const stack=new Int32Array(w*h),labels=new Uint8Array(w*h)
    let pieces=0
    const cells=[0]
    for(let p=0;p<ink.length;p++)if(ink[p]){
      let n=1,size=0
      stack[0]=p
      ink[p]=0
      const label=cells.length
      let sumX=0,sumY=0
      while(n){
        const i=stack[--n],x=i%w,y=Math.floor(i/w)
        labels[i]=label
        sumX+=x;sumY+=y
        size++
        for(let py=Math.max(0,y-1);py<Math.min(h,y+2);py++)
          for(let px=Math.max(0,x-1);px<Math.min(w,x+2);px++){
            const j=py*w+px
            if(ink[j]){stack[n++]=j;ink[j]=0}
          }
      }
      cells.push(1+Math.floor(sumX/size*4/w)+4*Math.floor(sumY/size*4/h))
      if(size>5000)pieces++
    }
    const defects=[]
    for(let n=0;n<16;n++){
      const i=n+offset
      const source=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+heads[i]+'</svg>','image/svg+xml')
      const el=source.querySelector('clipPath').firstElementChild
      ctx.clearRect(0,0,w,h)
      if(el.localName==='rect')ctx.fillRect(...['x','y','width','height'].map(k=>Number(el.getAttribute(k))))
      else ctx.fill(new Path2D(el.getAttribute('d')))
      const mask=ctx.getImageData(0,0,w,h).data
      let lost=0,neighbour=0
      for(let k=0;k<labels.length;k++){
        if(!labels[k])continue
        if(cells[labels[k]]===n+1&&mask[k*4+3]<128)lost++
        if(cells[labels[k]]!==n+1&&mask[k*4+3]>=128)neighbour++
      }
      if(lost||neighbour)defects.push({i,lost,neighbour})
      const parts=source.querySelector('g').getAttribute('transform').match(/-?[\d.]+/g).map(Number)
      const [,,scale,dx,dy]=parts
      const x=-dx
      let y=h-1
      while(y>=0&&(mask[4*(w*y+x)+3]<128||rgba[4*(w*y+x)+3]<128))y--
      const chin=36+(y+1+dy)*scale*.518
      if(!Number.isFinite(chins[i])||Math.abs(chin-chins[i])>.01)defects.push({i,chin,rig:chins[i]})
    }
    return {pieces,defects}
  },{asset,offset,heads,chins})
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage()
    const results=[await scan(page,'harbor',0),await scan(page,'hills',16)]
    console.log(JSON.stringify(results))
    for(const {pieces,defects} of results){
      assert.equal(pieces,16)
      if(!process.argv.includes('--baseline'))assert.deepEqual(defects,[])
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
