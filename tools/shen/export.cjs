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
  const {b64,turn,eyelids,wave,pier,dockwear}=await page.evaluate(()=>{
    function ctx(w,h){
      const c=document.createElement('canvas')
      c.width=w
      c.height=h
      const a=c.getContext('2d',{willReadFrequently:true})
      a.imageSmoothingQuality='high'
      return a
    }
    const small=ctx(768,960)
    // The transparent borders are asymmetrical. All poses fit in one
    // 80 x 120 display window starting at (5, 2.5). Store a half-cycle
    // vertically so that even the larger sheet stays within 4096 pixels.
    const w=224
    function sheet(views,h=336){
      const a=ctx(2*w*views.length,12*h)
      const full=ctx(280,350)
      for(const [row,view] of views.entries()){
        for(let j=0;j<24;j++){
          const src=typeof view==='function'?view(j):window.drawWalkCell(j/24,view)
          small.clearRect(0,0,768,960)
          small.drawImage(src,384,32,768,960,0,0,768,960)
          full.clearRect(0,0,280,350)
          full.drawImage(small.canvas,0,0,280,350)
          const frame=full.getImageData(0,0,280,350).data
          let pixels=0
          for(let p=3;p<frame.length;p+=4)if(frame[p]>=48){
            const x=(p>>2)%280,y=Math.floor(p/(4*280))
            if(x<=14||x>=14+w-1||y<=7||y>=h+4)throw Error('Clipped frame '+[view,j,x,y])
            pixels++
          }
          if(pixels<(h===336?10000:6600))throw Error('Incomplete frame '+[view,j])
          a.drawImage(full.canvas,14,7,w,h,(row*2+Math.floor(j/12))*w,(j%12)*h,w,h)
        }
      }
      return a.canvas.toDataURL().split(',')[1]
    }
    const b64=sheet([0,45,90,135,180])
    const turn=sheet([15,30,60,75,105,120,150,165])
    // A common 2.4 second hold between two 0.6 second half-steps.
    // Columns 6 and 7 are the opposite foot, without mirroring the wave.
    const wave=sheet([j=>window.drawHelloCell(j/20),
      j=>window.drawHelloCell((24+j)/20),j=>window.drawHelloCell((48+j)/20),
      j=>window.drawHelloCell((j<12?j:j+48)/20,true)])
    const work=partial=>sheet([j=>window.drawPierCell(j/10,false,false,partial),
      j=>window.drawPierCell((24+j)/10,false,false,partial),j=>window.drawPierCell(j/15,true,false,partial),
      j=>window.drawPierCell((24+j)/15,true,false,partial),
      j=>window.drawPierCell(j/12+(j<12?0:2),false,true,partial)],partial?224:336)
    const pier=work(false),dockwear=work(true)
    // The same face patch follows the skull through 24 frames, including
    // when a look or a blink begins in the middle of the stride.
    const expressions=[
      {x:1},{x:-1,y:-.18},{x:-.32,y:.92},{close:.54},{close:1},
      {smile:.45,x:-.6},{smile:.96},{close:1,smile:.92}
    ]
    const visible=[0,15,30,45,60,75,90,105],pw=70,ph=35
    const eyes=ctx(24*pw,visible.length*expressions.length*ph)
    for(const [index,face] of expressions.entries())for(const [v,view] of visible.entries()){
      for(let j=0;j<24;j++){
        const src=window.drawWalkCell(j/24,view,face,true)
        small.clearRect(0,0,768,960)
        small.drawImage(src,384,32,768,960,0,0,768,960)
        const x=j*pw,y=ph*(index*visible.length+v)
        eyes.drawImage(small.canvas,112*768/280,63*960/350,pw*768/280,ph*960/350,x,y,pw,ph)
        const data=eyes.getImageData(x,y,pw,ph).data
        let pixels=0
        for(let i=3;i<data.length;i+=4)if(data[i]>=80){
          const a=(i>>2)%pw,b=Math.floor(i/(4*pw))
          if(!a||!b||a===pw-1||b===ph-1)throw Error('Clipped face '+[index,view,j,a,b])
          pixels++
        }
        if(pixels<10)throw Error('Empty face '+[index,view,j])
      }
    }
    return {b64,turn,wave,pier,dockwear,eyelids:eyes.canvas.toDataURL().split(',')[1]}
  })
  for(const [name,data] of [['stride',b64],['turn',turn],['lids',eyelids],['hello',wave],['pier',pier],['dockwear',dockwear]]){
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
