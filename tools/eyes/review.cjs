// Compare two *packed* versions in independent browser contexts. The plate
// consists of real SVG samples. Only the cropping and labels are added here.
'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {open,dest,version}=require('./expression_check.cjs')
const png=key=>path.join(dest,'bay-eyes-'+key+'.png')
const actors=['claude','qwen']
const old=process.env.BAY_BASELINE||'build/eyes-before'
const fresh=process.env.BAY_WORLD||'build/world'
const ticks=[-40,20,80,145,220]
const width=218,height=148
async function mount({items,columns,width,height}){
  const area=document.getElementById('lens')||document.body.appendChild(document.createElement('div'))
  area.id='lens'
  area.style='position:fixed;inset:0;z-index:999999;display:grid;grid-template-columns:repeat('+columns+','+width+'px);grid-auto-rows:'+height+'px;overflow:hidden;background:#dae7e3'
  area.replaceChildren()
  const list=window.samples=items.map(({id,angle=0,pose='approach',...options})=>{
    const view=document.createElement('div')
    view.style='width:100%;height:100%;background:#dfeae7;overflow:hidden'
    area.append(view)
    view.innerHTML=BayMotion.draw(BayIdentity.local(BayCatalog.characters[id]),{task:pose,heading:angle,partner:pose==='chat'?'other':''},true)
    const svg=view.querySelector('svg')
    svg.style='display:block;width:100%;height:100%;max-height:none;overflow:hidden'
    const actor=svg.querySelector('[data-stride]')
    const eye=svg.querySelector('.eye-film'),shell=svg.querySelector('.cast-side')
    return {id,svg,actor,eye,shell,angle,pose,...options}
  })
  await Promise.all([...new Set(Array.from(area.querySelectorAll('image'),img=>img.getAttribute('href')))].map(async href=>{
    const img=new Image();img.src=href;await img.decode()
  }))
  await new Promise(requestAnimationFrame)
  for(const s of list){
    const {svg,eye}=s
    s.clocks=svg.getAnimations({subtree:true})
    for(const a of s.clocks){a.pause();a.effect.updateTiming({delay:0});a.currentTime=0}
    const blink=eye?.getAnimations().find(a=>a.animationName==='eyes-blink')
    if(blink){
      s.blink=blink
      const keys=blink.effect.getKeyframes(),d=blink.effect.getTiming().duration
      s.time=keys[1].offset*d
      s.lids=keys.slice(1,5).map(k=>Math.round(k.offset*d-s.time))
    }
  }
  window.displaySample=(s,ms,relative=null,angle=s.angle,still=false)=>{
    const {id,eye,shell,svg,actor}=s
    for(const a of s.clocks){
      a.currentTime=a.animationName==='eyes-blink'&&relative!=null?
        s.time+relative:ms
    }
    if(actor)BayMotion.orient(actor,angle)
    const side=shell&&angle!==0
    const target=side?shell:eye
    if(!target)throw Error('No close-up for '+[id,angle,s.pose])
    const row=side?target.querySelector('[data-lids]'):target.parentElement.parentElement
    if(!row)throw Error('No visible lids for '+[id,angle])
    const key=side?angle:0
    if(still||s.crop!==key){
      s.crop=key
      const project=svg.getScreenCTM().inverse().multiply(row.getScreenCTM())
      const centre={x:0,y:0},view=Math.abs(angle)
      let points=[[BayAttention.width/2,BayAttention.height/2]]
      if(side){
        const spec=BayCastGuides[id][view-1].eyes
        points=spec.marks?.map(([x,y,u,v])=>[(x+u)/2,(y+v)/2])||spec.film.map(([,q])=>q)
      }
      for(const [x,y] of points){
        const p=new DOMPoint(x,y).matrixTransform(project)
        centre.x+=p.x/points.length;centre.y+=p.y/points.length
      }
      const w=s.extent||(side?view===1?22:19:24),h=w*height/width
      svg.setAttribute('viewBox',[centre.x-w/2,centre.y-h*.408,w,h].join(' '))
    }
    const style=getComputedStyle(target)
    return {lid:+style.getPropertyValue('--lid'),cell:+style.getPropertyValue('--frame'),times:s.lids}
  }
  return list.length
}
async function plate(page,id){
  const items=[]
  for(const angle of [0,1,2])for(const at of ticks)
    items.push({id,angle,at})
  await page.setViewportSize({width:width*5,height:height*3})
  await page.evaluate(mount,{items,columns:5,width,height})
  const samples=await page.evaluate(async()=>{
    const result=window.samples.map(s=>displaySample(s,150,s.at,s.angle,true))
    await new Promise(requestAnimationFrame)
    return result
  })
  for(const [n,value] of samples.entries()){
    assert.equal(value.lid,[0,6,7,8,0][n%5],id+' sample '+n+' '+JSON.stringify(value))
  }
  const result=[]
  for(const [i,label] of ['正面','斜侧','侧面'].entries()){
    const data=await page.screenshot({clip:{x:0,y:i*height,width:width*5,height}})
    result.push({data:data.toString('base64'),label})
  }
  return result
}
// A raw painting next to both generations of overlays makes stray
// bangs and lashes visible. Keep the same head transform in all columns.
async function sourceProof(older,newer,report){
  const w=315,h=168
  const rows=actors.flatMap(id=>[0,1,2].map(angle=>({id,angle,extent:[21,19,14][angle]})))
  async function sheet(page,raw){
    const items=rows.flatMap(r=>[r,{...r,shut:!raw}])
    await page.setViewportSize({width:w*2,height:h*rows.length})
    await page.evaluate(mount,{items,columns:2,width:w,height:h})
    await page.evaluate(async raw=>{
      for(const [index,s] of window.samples.entries()){
        const frame=displaySample(s,150,s.shut?80:-40,s.angle,true)
        if(frame.lid!==(s.shut?7:0))throw Error('unexpected phase '+s.id)
        if(raw&&index%2===0){
          const film=s.angle?s.shell.querySelector('[data-lids]'):s.eye.closest('[data-attention]')
          film.style.setProperty('display','none','important')
        }
      }
      await new Promise(requestAnimationFrame)
    },raw)
    const data=[]
    for(let i=0;i<rows.length;i++){
      const image=await page.screenshot({clip:{x:0,y:i*h,width:w*2,height:h}})
      data.push(image.toString('base64'))
    }
    return data
  }
  const left=await sheet(older,true),right=await sheet(newer,false)
  await report.setViewportSize({width:4*w+142,height:h*rows.length+124})
  await report.evaluate(async({left,right,w,h,version})=>{
    document.body.style='margin:0;background:#fcf8f0;font:600 18px/1.5 "Microsoft Yahei",sans-serif;color:#24454b'
    document.body.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;height:60px;padding:0 18px"><span style="font-size:24px">小克与小千　·　原画和眼部覆盖层</span><span style="font-size:15px;font-weight:400">同一步态和角度　/　相对眼皮开始下落的时间</span></div>'
    const grid=document.createElement('div')
    grid.style='display:grid;grid-template-columns:130px repeat(4,'+w+'px);align-items:center;text-align:center'
    for(const text of ['','原画  ·  关闭覆盖层','0.21.38  ·  −40 ms',version+'  ·  −40 ms',version+'  ·  +80 ms']){
      const label=document.createElement('div')
      label.textContent=text;label.style.lineHeight='44px';grid.append(label)
    }
    document.body.append(grid)
    for(let i=0;i<left.length;i++){
      if(i===3){
        const space=document.createElement('div')
        space.style='grid-column:span 5;height:10px'
        grid.append(space)
      }
      const label=document.createElement('div')
      label.innerHTML=(i<3?'小克':'小千')+'<br>'+['正面','斜侧','侧面'][i%3]
      grid.append(label)
      for(const data of [left[i],right[i]]){
        const image=new Image()
        image.style='display:block;grid-column:span 2'
        image.width=w*2;image.height=h;image.src='data:image/png;base64,'+data
        grid.append(image);await image.decode()
      }
    }
  },{left,right,w,h,version})
  await report.screenshot({path:png('sources')})
}
function verifySources(){
  // Lock the observed release. Two tabs pointed at the same build, stale
  // files or a portrait swap would make the comparison misleading.
  const digest=(folder,name)=>require('node:crypto').createHash('sha256')
    .update(fs.readFileSync(path.join(folder,name+'.png'))).digest('hex').toUpperCase()
  assert.equal(digest(old,'cast_eyes'),'20CE6C8031E077DF66480F58E0436914D7C8CAA377CFB91B96A8AD7BF99969B7','expected 0.21.38 eyes')
  assert.notEqual(digest(old,'cast_eyes'),digest(fresh,'cast_eyes'),'identical eye sheets')
  for(const name of ['cast_lips',...actors.flatMap(id=>[id+'_idle',id+'_angles'])]){
    assert.equal(digest(old,name),digest(fresh,name),name+' changed between takes')
  }
}
async function compare(browser){
  verifySources()
  const a=await open(browser,{},old),b=await open(browser,{},fresh)
  try{
    const report=await browser.newPage({viewport:{width:width*5+194,height:height*6+168}})
    for(const id of actors){
      const [before,after]=await Promise.all([plate(a.page,id),plate(b.page,id)])
      await report.evaluate(async ({before,after,id,version,width,height,ticks})=>{
        const name=id==='claude'?'小克　Claude':'小千　Qwen'
        document.body.style='margin:0;padding:0 14px 0 0;background:#faf7f0;color:#203e49;font-family:"Microsoft Yahei",sans-serif;font-weight:600'
        document.body.innerHTML='<div style="display:flex;align-items:center;height:66px;justify-content:space-between;padding:0 14px 0 22px"><span style="font-size:25px">'+name+'　·　走路时眨眼</span><span style="font-weight:400;color:#49646b;font-size:17px">以眼皮开始下落为 0 毫秒　｜　同一姿势放大</span></div>'
        const grid=document.createElement('div')
        grid.style='display:grid;grid-template-columns:180px repeat(5,'+width+'px);align-items:center;text-align:center;font-size:19px;'
        grid.innerHTML='<div style="height:54px"></div>'+['睁眼','眼睑落下','全闭时刻','眼睑抬起','睁开'].map((x,i)=>'<div style="height:54px">'+x+'<div style="color:#60747b;font-size:15px">'+(ticks[i]>0?'+':'')+ticks[i]+' ms</div></div>').join('')
        document.body.append(grid)
        for(let i=0;i<3;i++){
          for(const [n,set] of [before,after].entries()){
            const row=set[i],label=document.createElement('div')
            label.style='font-size:19px;line-height:1.55;color:'+(n?'#126756':'#79665c')
            label.innerHTML=row.label+' · '+(n?'改后':'改前')+'<br><span style="font-size:16px;font-weight:400">'+(n?version+' 候选':'0.21.38')+'</span>'
            grid.append(label)
            const img=new Image();img.src='data:image/png;base64,'+row.data
            img.style='grid-column:span 5;width:100%;height:'+height+'px;display:block'
            grid.append(img);await img.decode()
          }
          const gap=document.createElement('div')
          gap.style='grid-column:span 6;height:16px'
          grid.append(gap)
        }
      },{id,version,width,height,ticks,before,after})
      await report.screenshot({path:png(id+'-timeline')})
    }
    await sourceProof(a.page,b.page,report)
    await report.close()
    assert.deepEqual(a.errors.concat(b.errors),[])
  }finally{await a.page.close();await b.page.close()}
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{await compare(browser);console.log('Compared',actors,'at',ticks,'ms')}finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={mount,compare}
