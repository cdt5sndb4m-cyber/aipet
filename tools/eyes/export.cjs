// Developer-only. Rebuild transparent overlays from the existing full-size art.
// This reads source paintings directly, before the native bundle is assembled.
'use strict'
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const A=require('../../World/attention.js')
const rigs=require('./rigs.cjs')
const shapes=require('./lips.cjs')
const directory=path.resolve(__dirname,'../../World')
const portrait=id=>['chengxi','tangli','wandeng'].includes(id)?'portraits':
  ['shen','claude','qwen'].includes(id)?'art':'ensemble'

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage()
    await page.addScriptTag({path:path.join(__dirname,'paint.js')})
    await page.addScriptTag({path:path.join(__dirname,'lids.js')})
    await page.evaluate(async src=>{
      window.readingArt=new Image()
      readingArt.src=src
      await readingArt.decode()
      if(readingArt.naturalWidth!==1536||readingArt.naturalHeight!==1024)throw Error('Check reading.png')
    },'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'reading.png')).toString('base64'))
    const {width,height,columns,inset,roots,roster}=A
    await page.evaluate(s=>{
      window.sheet=document.createElement('canvas')
      sheet.width=s.columns*s.width
      sheet.height=s.height*s.rows
      window.speech=document.createElement('canvas')
      speech.width=s.mouth.width*s.mouth.columns
      speech.height=s.mouth.height*s.rows
    },{columns,width,height,rows:roster.length,mouth:A.mouth})
    for(const [row,id] of roster.entries()){
      const input=path.join(directory,portrait(id),id+'_idle.png')
      const src='data:image/png;base64,'+fs.readFileSync(input).toString('base64')
      const rig=roots[id].concat(rigs.contours[id]),fringe=rigs.fringe[id],poses=rigs.poses
      await page.evaluate(async({src,rig,id,row,fringe,poses,columns,width,height,inset,anchor,size,shape})=>{
        const source=new Image()
        source.src=src
        await source.decode()
        // Mirror the SVG image's xMidYMid meet in the common 1254 px square.
        function square(read=false){
          if(source.naturalWidth===1254&&source.naturalHeight===1254)return source
          if(source.naturalWidth*3!==source.naturalHeight*2)throw Error('Check painting size: '+id)
          const canvas=document.createElement('canvas')
          canvas.width=canvas.height=1254
          canvas.getContext('2d',read?{willReadFrequently:true}:{}).drawImage(source,209,0,836,1254)
          return canvas
        }
        // Keep lip generation unchanged. Frequent readback of the eyes
        // should not switch the sampling backend halfway through a row.
        const img=square(),eyes=square(true)
        const lips=speech.getContext('2d')
        for(let k=0;k<size.columns;k++){
          const u=size.width*k,v=size.height*row
          lips.save();lips.translate(u,v)
          paintLips(lips,img,anchor,size,shape,rig[2],k)
          lips.restore()
        }
        const c=sheet.getContext('2d',{willReadFrequently:true})
        for(let k=1;k<=columns;k++){
          if(k===10&&!rig.slice(6).some(eye=>eye?.[4].startsWith('#')))continue
          const u=width*(k-1),v=height*row
          c.save();c.beginPath();c.rect(u,v,width,height);c.clip()
          c.translate(u-inset,v-inset);c.scale(.5,.5)
          paintCast(c,eyes,readingArt,id,rig,poses[k],fringe)
          c.restore()
          const bytes=c.getImageData(u,v,width,height).data
          const border=(x,y)=>{
            if(bytes[4*(x+y*width)+3])throw Error('Clipped patch '+[id,k,x,y])
          }
          for(let x=0;x<width;x++){border(x,0);border(x,height-1)}
          for(let y=1;y<height-1;y++){border(0,y);border(width-1,y)}
        }
      },{src,rig,id,row,fringe,poses,columns,width,height,inset,
        anchor:A.lips[id],size:A.mouth,shape:shapes[id]})
    }
    for(const [key,output] of [['sheet','cast_eyes.png'],['speech','cast_lips.png']]){
      const encoded=await page.evaluate(key=>window[key].toDataURL('image/png').split(',')[1],key)
      const bytes=Buffer.from(encoded,'base64')
      fs.writeFileSync(path.join(directory,'art',output),bytes)
      console.log(output+': '+roster.length+' residents, '+bytes.readUInt32BE(16)+' × '+bytes.readUInt32BE(20)+', '+bytes.length+' bytes')
    }
    await require('./tiles.cjs')(page)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
