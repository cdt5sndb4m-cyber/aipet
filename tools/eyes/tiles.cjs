// Generate one small UI sprite from the same portraits and album photos.
// The list does not need to decode a full painting to show a 36 px face.
'use strict'
const path=require('node:path'),fs=require('node:fs')
const {chromium}=require('playwright')
const A=require('../../World/attention.js')
const folk=require('../../World/folk.js')
const stories=require('../../World/outing-stories.js')
const directory=path.resolve(__dirname,'../../World')
const uri=(folder,name)=>'data:image/png;base64,'+fs.readFileSync(path.join(directory,folder,name)).toString('base64')
const art=id=>['chengxi','tangli','wandeng'].includes(id)?'portraits':
  ['shen','claude','qwen'].includes(id)?'art':'ensemble'

async function tiles(page){
  if(A.roster.length!==16||stories.length>12)throw Error('Update the phone sprite grid')
  await page.evaluate(async src=>{
    const c=document.createElement('canvas')
    c.width=768;c.height=576
    const ctx=c.getContext('2d')
    ctx.imageSmoothingQuality='high'
    const read=async url=>{
      const img=new Image()
      img.src=url
      await img.decode()
      return img
    }
    const eyes=await read(src)
    window.cards={
      draw:async({url,row,box,eye})=>{
        const image=await read(url)
        if(!box){
          if(image.naturalWidth!==1536||image.naturalHeight!==1024)throw Error('unexpected photo size')
          ctx.drawImage(image,row%4*192,192+Math.floor(row/4)*128,192,128)
          return
        }
        const card=document.createElement('canvas')
        card.width=card.height=1254
        const layer=card.getContext('2d')
        const w=image.naturalWidth/image.naturalHeight*1254
        layer.drawImage(image,(1254-w)/2,0,w,1254)
        if(eye){
          const [x,y,width,height]=eye
          layer.drawImage(eyes,9*width,row*height,width,height,x,y,width,height)
        }
        ctx.drawImage(card,...box.map(n=>n*1254/300),row%8*96,Math.floor(row/8)*96,96,96)
      },
      encode:()=>c.toDataURL('image/png').split(',')[1]
    }
  },uri('art','cast_eyes.png'))
  for(const [row,id] of A.roster.entries()){
    const [x,y]=A.roots[id],box=folk.frame(id,true)
    const eye=['claude','qwen'].includes(id)?[x+A.inset,y+A.inset,A.width,A.height]:null
    await page.evaluate(value=>cards.draw(value),{url:uri(art(id),id+'_idle.png'),row,box,eye})
  }
  for(const [row,{key}] of stories.entries()){
    await page.evaluate(value=>cards.draw(value),{url:uri('portraits','scene-outing-'+key+'.png'),row})
  }
  const bytes=Buffer.from(await page.evaluate(()=>cards.encode()),'base64')
  fs.writeFileSync(path.join(directory,'art','cast_tiles.png'),bytes)
  console.log('cast_tiles.png',bytes.length,'bytes')
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await tiles(await browser.newPage())}finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports=tiles
