// Rebuild just the face overlays for Shen's level, front-facing stance.
// Positions are doubled relative to (352,216) in the unoccluded walk art.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const A=require('../../World/attention.js')
const {poses}=require('./rigs.cjs')
const contour=[0,'#ffded6','#fac1be','#2c1931',
  [224,181,37,38,'M151 174Q176 141 222 141Q263 142 268 177L260 209Q228 226 187 214Z',
    'M131 164L145 164L142 150L157 155Q190 117 232 127Q265 132 270 168L265 212Q226 228 179 217Z',150,173,269,173],
  [430,181,37,38,'M384 176Q390 141 430 141Q475 140 498 170L469 213Q428 226 393 211Z',
    'M380 167Q386 127 429 126Q458 120 490 147L498 145L496 151L516 149L506 165L518 166L476 217Q437 227 388 215Z',383,175,498,172]]
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage()
    await page.addScriptTag({path:path.join(__dirname,'paint.js')})
    const src='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'../shen/poses/bodice.png')).toString('base64')
    const files=await page.evaluate(async({src,spec,contour,poses})=>{
      const {width,height,columns,inset,landing,mouth}=spec
      const img=new Image()
      img.src=src
      await img.decode()
      if(img.naturalWidth!==1024||img.naturalHeight!==1536)throw Error('Front art changed')
      const draw=(layout,paint)=>{
        const c=document.createElement('canvas')
        const w=layout.width,h=layout.height
        c.width=w*layout.columns;c.height=h
        const ctx=c.getContext('2d',{willReadFrequently:true})
        for(let i=0;i<layout.columns;i++){
          ctx.save()
          ctx.translate(w*i,0)
          ctx.beginPath()
          ctx.rect(0,0,w,h)
          ctx.clip()
          paint(ctx,i)
          ctx.restore()
          const rgba=ctx.getImageData(w*i,0,w,h).data
          const check=(x,y)=>{if(rgba[4*(x+w*y)+3])throw Error('Cropped edge '+[i,x,y])}
          for(let x=0;x<w;x++){check(x,0);check(x,h-1)}
          for(let y=1;y<h-1;y++){check(0,y);check(w-1,y)}
        }
        return c.toDataURL().split(',')[1]
      }
      return {eyes:draw({width,height,columns},(ctx,i)=>{
        if(i===9)return
        ctx.translate(-inset,-inset)
        ctx.scale(.5,.5)
        paintEyes(ctx,img,[...landing.origin,...contour],poses[i+1],[])
      }),lips:draw(mouth,(ctx,i)=>paintLips(ctx,img,landing.lip,mouth,[24,18,18,13,true],0,i))}
    },{src,spec:{width:A.width,height:A.height,columns:A.columns,inset:A.inset,landing:A.landing,mouth:A.mouth},contour,poses})
    for(const [key,b64] of Object.entries(files)){
      const bytes=Buffer.from(b64,'base64')
      fs.writeFileSync(path.join(__dirname,'../../World/art/shen_arrival_'+key+'.png'),bytes)
      console.log(key,bytes.length)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
