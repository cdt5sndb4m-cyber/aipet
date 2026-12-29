'use strict'
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const marks=require('./residents.cjs')
const {poses}=require('./rigs.cjs')
const A=require('../../World/attention').neighbors
const output=path.resolve(__dirname,'../../World/portraits')
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage()
    await page.addScriptTag({path:path.join(__dirname,'residents.js')})
    const inputs=['harbor','hills'].map(key=>'data:image/png;base64,'+
      fs.readFileSync(path.join(output,'folk-'+key+'.png')).toString('base64'))
    await page.evaluate(async({A,inputs,marks,poses})=>{
      const {width,height,columns,mouth}=A
      const images=await Promise.all(inputs.map(async url=>{
        const img=new Image()
        img.src=url
        await img.decode()
        return img
      }))
      const canvas=(w,h)=>{
        const e=document.createElement('canvas')
        e.width=w;e.height=h
        return e.getContext('2d')
      }
      const eye=canvas(width*columns,height*A.marks.length)
      const lip=canvas(mouth.width*mouth.columns,mouth.height*A.marks.length)
      const draw=(ctx,x,y,w,h,paint)=>{
        ctx.save()
        ctx.translate(x,y)
        ctx.beginPath()
        ctx.rect(0,0,w,h)
        ctx.clip()
        paint()
        ctx.restore()
      }
      for(const [i,[x,y]] of A.marks.entries()){
        const img=images[i<16?0:1]
        for(let k=1;k<=columns;k++){
          if(k===10&&!marks.resting[i]||marks.resting[i]&&(k===7||k===9))continue
          draw(eye,width*(k-1),i*height,width,height,()=>{
            eye.translate(width/2-x,height/2-y)
            neighborEyes(eye,img,marks,i,poses[k])
          })
        }
        for(let k=0;k<mouth.columns;k++)draw(lip,mouth.width*k,i*mouth.height,mouth.width,mouth.height,
          ()=>neighborSpeech(lip,marks,i,mouth,k))
      }
      window.output={eyes:eye.canvas,lips:lip.canvas}
    },{A,inputs,marks,poses})
    for(const name of ['eyes','lips']){
      const b64=await page.evaluate(k=>window.output[k].toDataURL('image/png').split(',')[1],name)
      const bytes=Buffer.from(b64,'base64')
      fs.writeFileSync(path.join(output,'folk-'+name+'.png'),bytes)
      console.log(name,bytes.length)
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
