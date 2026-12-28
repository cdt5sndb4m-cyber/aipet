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
  const {b64,turn,eyelids}=await page.evaluate(()=>{
    function ctx(w,h){
      const c=document.createElement('canvas')
      c.width=w
      c.height=h
      const a=c.getContext('2d',{willReadFrequently:true})
      a.imageSmoothingQuality='high'
      return a
    }
    const w=280,h=350,small=ctx(768,960)
    function sheet(views){
      const a=ctx(12*w,2*h*views.length)
      for(const [row,view] of views.entries()){
        for(let j=0;j<24;j++){
          const src=window.drawWalkCell(j/24,view)
          small.clearRect(0,0,768,960)
          small.drawImage(src,384,32,768,960,0,0,768,960)
          a.drawImage(small.canvas,(j%12)*w,(row*2+Math.floor(j/12))*h,w,h)
        }
      }
      // Leave a margin at the boundaries. The game clips the bottom three display units.
      for(let row=0;row<2*views.length;row++)for(let col=0;col<12;col++){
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
    }
    const b64=sheet([0,1,2,3,4])
    const turn=sheet([.5,1.5,2.5,3.5])
    // Four eyelid frames per visible angle, at phases 8..11 and the opposite
    // stance 20..23. The eye layer runs on its own clock, not on every step.
    const eyes=ctx(12*w,2*140)
    const close=[.48,1,.96,.43]
    for(let view=0;view<3;view++)for(let half=0;half<2;half++)for(let j=0;j<4;j++){
      const src=window.drawWalkCell((8+half*12+j)/24,view,close[j])
      small.clearRect(0,0,768,960)
      small.drawImage(src,384,32,768,960,0,0,768,960)
      const x=(4*view+j)*w,y=140*half
      eyes.drawImage(small.canvas,0,0,768,384,x,y,w,140)
      const data=eyes.getImageData(x,y,w,140).data
      if(!data.some((a,i)=>i%4===3&&a>160))throw Error('Empty eyelid patch')
    }
    return {b64,turn,eyelids:eyes.canvas.toDataURL().split(',')[1]}
  })
  fs.writeFileSync(path.join(path.dirname(file),'shen_lids.png'),Buffer.from(eyelids,'base64'))
  for(const [name,data] of [['stride',b64],['turn',turn]]){
    const target=path.join(path.dirname(file),'shen_'+name+'.png')
    const frames=Buffer.from(data,'base64')
    const info=await sharp(frames).png({palette:true,colours:256,quality:100,dither:.14,effort:7}).toFile(target)
    console.log(target,info.width,info.height,info.size)
  }
}
async function main(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined})
  try{await render(await browser.newPage({reducedMotion:'reduce'}))}
  finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
