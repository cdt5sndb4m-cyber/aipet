// Optional art build. Does not modify the game's checked-in PNG.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
// Keep the palette search in a fixed order across runs on the same workstation.
process.env.RAYON_NUM_THREADS='1'
const {chromium}=require('playwright'),sharp=require('sharp')
sharp.concurrency(1)
const build=require('./build.cjs')
async function render(page){
  const file=build()
  page.on('pageerror',err=>console.error(err.message))
  await page.goto(pathToFileURL(file).href)
  await page.waitForFunction(()=>window.drawWalkCell,null,{timeout:15000})
  const b64=await page.evaluate(()=>{
    function ctx(w,h){
      const c=document.createElement('canvas')
      c.width=w
      c.height=h
      const a=c.getContext('2d',{willReadFrequently:true})
      a.imageSmoothingQuality='high'
      return a
    }
    const w=280,h=350,a=ctx(12*w,10*h),small=ctx(768,960)
    for(let view=0;view<5;view++){
      for(let j=0;j<24;j++){
        const src=window.drawWalkCell(j/24,view)
        small.clearRect(0,0,768,960)
        small.drawImage(src,384,32,768,960,0,0,768,960)
        a.drawImage(small.canvas,(j%12)*w,(view*2+Math.floor(j/12))*h,w,h)
      }
    }
    // Leave a margin at the boundaries. The game clips the bottom three display units.
    for(let row=0;row<10;row++)for(let col=0;col<12;col++){
      const data=a.getImageData(col*w,row*h,w,h).data
      let pixels=0
      for(let i=3;i<data.length;i+=4)if(data[i]>=64){
        const x=(i>>2)%w,y=Math.floor(i/(4*w))
        if(x===0||x===w-1||y===0||y>=h*122/125)throw Error('Clipped frame '+row+','+col)
        pixels++
      }
      if(pixels<10000)throw Error('Incomplete frame '+row+','+col)
    }
    return a.canvas.toDataURL().split(',')[1]
  })
  const target=path.join(path.dirname(file),'shen_stride.png')
  const frames=Buffer.from(b64,'base64')
  const info=await sharp(frames).png({palette:true,colours:256,quality:100,dither:.14,effort:7}).toFile(target)
  console.log(target,info.width,info.height,info.size)
}
async function main(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined})
  try{await render(await browser.newPage({reducedMotion:'reduce'}))}
  finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
