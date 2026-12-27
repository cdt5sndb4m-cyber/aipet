// 只接受主动提供的图片字节。服务器不会打开来宾的文件路径，也不会访问图片链接。
'use strict'
const {crc32,inflateSync}=require('node:zlib')
const limit=2*1024*1024
const pngStart=Buffer.from([137,80,78,71,13,10,26,10])
function requireImage(ok){
  if(!ok)throw Error('立绘需要 2 MiB 以内、长宽各不超过 2048 的静态 PNG 或 JPEG')
}
function size(w,h){requireImage(w>0&&w<=2048&&h>0&&h<=2048)}
function png(input){
  const out=[pngStart],deflated=[]
  let stride,h,palette=false,alpha=false,indexed=false,finished=false
  for(let i=8;i<input.length;){
    const n=input.readUInt32BE(i),begin=i+8,end=begin+n
    requireImage(end+4<=input.length)
    const type=input.toString('latin1',i+4,begin)
    requireImage(crc32(input.subarray(i+4,end))===input.readUInt32BE(end))
    if(i===8){
      requireImage(type==='IHDR'&&n===13)
      const w=input.readUInt32BE(begin)
      h=input.readUInt32BE(begin+4)
      size(w,h)
      const depth=input[begin+8],format=input[begin+9]
      indexed=format===3
      const channels=[1,0,3,1,2,0,4][format]
      requireImage(channels&&(depth===8||depth===16&&!indexed||[1,2,4].includes(depth)&&(indexed||format===0)))
      requireImage(!input[begin+10]&&!input[begin+11]&&!input[begin+12])
      stride=1+Math.ceil(w*channels*depth/8)
    }else if(type==='PLTE'){
      requireImage(!palette&&!deflated.length&&n&&n<=768&&n%3===0)
      palette=true
    }else if(type==='tRNS'){
      requireImage(!alpha&&!deflated.length&&n<=256)
      alpha=true
    }else if(type==='IDAT'){
      requireImage(!indexed||palette)
      deflated.push(input.subarray(begin,end))
    }else if(type==='IEND'){
      requireImage(n===0&&end+4===input.length&&deflated.length)
      finished=true
    }else{
      requireImage(/^[a-z][A-Za-z]{3}$/.test(type)&&!['acTL','fcTL','fdAT'].includes(type))
      // 文本、相机、地理位置、缩略图等附加块不公开。
      i=end+4
      continue
    }
    out.push(input.subarray(i,end+4))
    i=end+4
  }
  requireImage(finished)
  const raw=inflateSync(Buffer.concat(deflated),{maxOutputLength:h*stride})
  requireImage(raw.length===h*stride)
  for(let y=0;y<h;y++)requireImage(raw[y*stride]<=4)
  return Buffer.concat(out)
}
function jpeg(input){
  const out=[input.subarray(0,2)]
  let i=2,frame=false,scan=false
  while(i<input.length){
    requireImage(input[i++]===255)
    while(input[i]===255)i++
    const marker=input[i++]
    if(marker===217){
      requireImage(frame&&scan&&i===input.length)
      return Buffer.concat([...out,input.subarray(i-2,i)])
    }
    const n=input.readUInt16BE(i)
    requireImage(n>=2&&i+n<=input.length)
    if(marker>=224&&marker<=239||marker===254){i+=n;continue}
    requireImage([192,193,194,196,218,219,221].includes(marker))
    if(marker<=194){
      requireImage(!frame&&n>=11&&input[i+2]===8&&[1,3,4].includes(input[i+7])&&n===8+input[i+7]*3)
      size(input.readUInt16BE(i+5),input.readUInt16BE(i+3));frame=true
    }
    out.push(input.subarray(i-2,i+n))
    i+=n
    if(marker===218){
      requireImage(frame&&n>=8)
      scan=true
      const start=i
      while(i<input.length){
        if(input[i]!==255){i++;continue}
        if(input[i+1]===0||input[i+1]>=208&&input[i+1]<=215){i+=2;continue}
        break
      }
      requireImage(i>start)
      out.push(input.subarray(start,i))
    }
  }
  requireImage(false)
}
function encode(input){
  requireImage(Buffer.isBuffer(input)&&input.length<=limit)
  const isPNG=input.subarray(0,8).equals(pngStart)
  requireImage(isPNG||input[0]===255&&input[1]===216)
  try{
    const picture=isPNG?png(input):jpeg(input)
    return 'data:image/'+(isPNG?'png':'jpeg')+';base64,'+picture.toString('base64')
  }catch{requireImage(false)}
}
function sanitize(text){
  requireImage(typeof text==='string'&&text.length<=4*Math.ceil(limit/3)+32&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(text))
  const body=text.slice(text.indexOf(',')+1)
  const raw=Buffer.from(body,'base64')
  requireImage(raw.toString('base64')===body)
  const url=encode(raw)
  requireImage(url.split(',')[0]===text.split(',')[0])
  return url
}
module.exports={limit,encode,sanitize}
