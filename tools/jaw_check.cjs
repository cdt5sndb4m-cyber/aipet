// Check the jaw against source landmarks after putting the head on a
// different outfit. The throat can be closed even when a cheek has a notch.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(root,'build/checks',version),before=process.argv.includes('--baseline')
const output=name=>path.join(dir,'bay-jaw-'+(before?'before-':'')+name)
const files=['grok','wenxin','glm','yuanbao','tangli','shen','gemini','kimi','gpt','claude','qwen','doubao','chengxi','wandeng','qianqian','wenwen']
// Source landmarks taken directly from the new tall portraits. Keep the
// older square paintings in the existing 300-unit coordinate system.
const tall=(...items)=>items.map(([x,y,type])=>[50+x*300/1536,y*300/1536,type])
const points={
  wenxin:tall([601,424,'skin'],[475,412,'raven'],[610,468,'air']),
  grok:tall([559,352,'skin'],[582,402,'air'],[539,324,'skin']),
  glm:tall([534,397,'skin'],[381,365,'raven'],[690,374,'raven'],[553,428,'air']),
  qianqian:tall([520,265,'skin'],[482,232,'skin'],[540,297,'air']),
  wenwen:tall([532,292,'skin'],[484,262,'skin'],[573,284,'skin'],[574,316,'air'],[514,316,'air']),
  wandeng:[[141.8,85,'skin'],[148.9,85.9,'skin'],[131,81.25,'ear'],[171.7,81.3,'raven'],[150,88.3,'air']],
  yuanbao:tall([520,468,'skin'],[501,499,'air']),
  tangli:[[188.3,101.1,'air']],
  gemini:tall([461,582,'lock'],[706,567,'lock'],[525,513,'air']),
  kimi:tall([523,453,'lock'],[557,374,'air'],[535,354,'skin']),
  gpt:[[158,63,'skin'],[148,69,'lock'],[158.6,72,'air']],
  shen:[[127,87,'air'],[173.8,85,'lock'],[187,92.5,'air']],
  claude:[[189,65,'gold'],[122,79,'copper']],
  qwen:[[150,63,'skin'],[152,70,'air']],
  chengxi:[[127,100,'jade'],[164,88.1,'air']],
  doubao:tall([407,340,'lock'],[518,352,'skin'],[524,377,'air'])
}
async function prepare(page){
  await page.goto(pathToFileURL(path.join(root,'build/world/index.html')).href)
  await page.evaluate(async ids=>{
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    const grid=document.createElement('div')
    grid.id='trims'
    document.body.append(grid)
    await Promise.all(ids.map(id=>{
      const image=new Image()
      image.src=id+'_idle.png'
      return image.decode()
    }))
  },files)
  await page.addStyleTag({content:
    '#trims{display:grid;position:fixed;inset:0;z-index:999999;background:#00ffff;overflow:hidden;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr)}'+
    '#trims figure{margin:0;position:relative;min-width:0;min-height:0;overflow:hidden}'+
    '#trims svg{height:100%;width:100%;display:block}#trims .bay-say{display:none}'+
    '#trims b{position:absolute;bottom:3px;left:5px;border-radius:6px;padding:1px 5px;background:#113e45eb;color:#fff;font:12px/1.5 system-ui}'+
    '#trims.coat{display:flex;flex-wrap:wrap;background:#739c9d}#trims.coat figure{flex:1 0 324px;height:216px;background:#bcdcec url(scene-veranda.png) center center/cover no-repeat}'})
}
async function proof(page,mode){
  await page.setViewportSize(mode?{width:1296,height:864}:{width:2304,height:972})
  const marks=await page.evaluate(async({ids,points,mode})=>{
    const grid=document.querySelector('#trims')
    grid.replaceChildren()
    grid.classList.toggle('coat',!!mode)
    const marks=[]
    for(const [i,id] of ids.entries()){
      const fig=document.createElement('figure')
      let label=BayCatalog.characters[id].name
      if(!mode){
        const [x,y]=BayPlates.plates[id].neck
        const [cx,cy]=[x-64,y-21]
        const design=BayFolk.design({id})
        fig.innerHTML='<svg viewBox="'+cx+' '+cy+' 128 54">'+design.head+'</svg>'
        // Only remove the scale into the final rig. All clip paths, other
        // transforms, original art, mouth and contour remain untouched.
        for(const layer of fig.querySelectorAll('svg>g'))layer.removeAttribute('transform')
        for(const [a,b,type] of points[id]||[]){
          if(a<cx||a>=cx+128||b<cy||b>=cy+54)throw Error(id+' landmark outside the head crop')
          marks.push({id,type,x:i%4*576+(a-cx)*4.5,y:Math.floor(i/4)*243+(b-cy)*4.5})
        }
      }else{
        const p=BayIdentity.local(BayCatalog.characters[id])
        const suit={...BayFaces.wardrobe,coat:mode===1?5:4,bottom:2,frame:mode===1?2:0}
        const actor=BayTailor.fit(p,suit,BayFaces)
        fig.innerHTML=BayMotion.draw(actor,mode===1?{task:'chat'}:{mode:'walk',left:true},true)
        const svg=fig.querySelector('svg')
        svg.setAttribute('viewBox','23 10 54 36')
        label+=' · '+(mode===1?'西装交谈':'雨衣行走')
      }
      const b=document.createElement('b')
      b.textContent=label
      fig.append(b)
      grid.append(fig)
    }
    const animations=grid.getAnimations({subtree:true})
    for(const a of animations){
      a.pause()
      const t=a.effect.getTiming()
      a.currentTime=t.delay+t.duration*(mode===2?.73:.24)
    }
    await Promise.all(animations.map(a=>a.ready))
    await Promise.all([...new Set(Array.from(grid.querySelectorAll('image'),e=>e.getAttribute('href')))].filter(Boolean)
      .map(src=>{const i=new Image();i.src=src;return i.decode()}))
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    return marks
  },{ids:files,points,mode})
  const png=await page.screenshot({path:output(['matte','talk','walk'][mode]+'.png')})
  if(mode)return
  return inspect(page,png,marks)
}
// Check the original hair in isolation, plus its position behind the
// moving shoulders. The colour samples also catch a cuff cut into a lock.
async function braids(page){
  const ids=['glm','chengxi','doubao']
  const tests=[
    [[110,135,'raven'],[202,105,'raven'],[135,114,'raven'],[237,64,'air'],[217,191,'air']],
    [[109,106,'sea'],[85,142,'sea'],[86,159,'brass'],[73,113,'air'],[113,153,'air']],
    [[199,64,'lock'],[196,85,'lock'],[147,102,'air']]
  ]
  await page.setViewportSize({width:1440,height:860})
  const marks=await page.evaluate(async({ids,tests})=>{
    const grid=document.getElementById('trims')
    grid.replaceChildren()
    grid.className=''
    grid.style.gridTemplate='430px 430px / repeat(3,1fr)'
    const marks=[]
    for(const still of [true,false])for(const [i,id] of ids.entries()){
      const fig=document.createElement('figure')
      if(still){
        const x=[24,-13,83][i],y=[44,40,0][i]
        fig.innerHTML='<svg viewBox="'+[x,y,240,215].join(' ')+'">'+BayFolk.design({id}).rear+'</svg>'
        fig.querySelector('svg>g')?.removeAttribute('transform')
        for(const [a,b,type] of tests[i])marks.push({id,type,x:i*480+(a-x)*2,y:(b-y)*2})
      }else{
        const p=BayIdentity.local(BayCatalog.characters[id])
        const actor=BayTailor.fit(p,{coat:5,bottom:2,shoes:1},BayFaces)
        fig.style.background='#ebd4ba'
        fig.innerHTML=BayMotion.draw(actor,{task:'chat'},true)
        fig.querySelector('svg').setAttribute('viewBox','-5 1 110 98.54')
      }
      grid.append(fig)
    }
    for(const a of grid.getAnimations({subtree:true})){
      a.pause()
      const t=a.effect.getTiming()
      a.currentTime=t.delay+t.duration*.27
    }
    const files=new Set(Array.from(grid.querySelectorAll('image'),e=>e.getAttribute('href')))
    await Promise.all([...files].map(src=>{const im=new Image();im.src=src;return im.decode()}))
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    return marks
  },{ids,tests})
  return inspect(page,await page.screenshot({path:output('hair.png')}),marks)
}
async function inspect(page,png,marks){
  return page.evaluate(async({img,marks})=>{
    const c=document.createElement('canvas'),i=new Image()
    i.src='data:image/png;base64,'+img
    await i.decode()
    c.width=i.width;c.height=i.height
    const ctx=c.getContext('2d')
    ctx.drawImage(i,0,0)
    const tests={
      skin:(r,g,b)=>r>236&&g>192&&b>177&&r>g,
      raven:(r,g,b)=>r<142&&g<111&&b<155&&Math.max(r,g,b)>29,
      ear:(r,g,b)=>r>112&&r>g&&g>b&&r>b+18,
      sea:(r,g,b)=>r+8<g&&g>74&&b>76&&b<225,
      brass:(r,g,b)=>r>137&&r>g&&g>b+20,
      drop:(r,g,b)=>r>95&&r>g*1.8&&r>b*1.2,
      lock:(r,g,b)=>r>85&&b>128&&b>r+4,
      gold:(r,g,b)=>r>214&&g>168&&b<241&&r>g&&g>b,
      copper:(r,g,b)=>r>185&&g<185&&g>b,
      jade:(r,g,b)=>r>110&&g>b&&r<g&&b>145,
      silver:(r,g,b)=>r>212&&g>185&&b>204&&r>b&&b>g+4&&r-b<25,
      air:(r,g,b)=>r<10&&g>240&&b>240
    }
    return marks.map(({id,type,x,y})=>{
      const rgb=Array.from(ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data).slice(0,3)
      return {id,type,rgb,pass:tests[type](...rgb)}
    })
  },{img:png.toString('base64'),marks})
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  const errors=[]
  try{
    const page=await browser.newPage({viewport:{width:2304,height:972}})
    page.setDefaultTimeout(120000)
    await page.addInitScript(()=>{window.setInterval=()=>0})
    page.on('pageerror',e=>errors.push(e.message))
    await prepare(page)
    const checks=await proof(page,0)
    for(const mode of [1,2])await proof(page,mode)
    checks.push(...await braids(page))
    fs.writeFileSync(output('metrics.json'),JSON.stringify(checks))
    const bad=checks.filter(t=>!t.pass)
    console.log(files.length,'heads, matte, talk and walk,',checks.length,'landmarks,',bad.length,'misses')
    console.log(bad.map(t=>t.id+' '+t.type+' '+t.rgb.join('/')).join(' · '))
    assert.deepEqual(errors,[])
    if(!before)assert.deepEqual(bad,[])
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
