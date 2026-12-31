// Compare the actual offline portraits, face layers and fitted outfits.
'use strict'
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const base=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(base,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.join(base,'build/checks',version)
const url=pathToFileURL(path.resolve(base,process.argv[2]||'build/world','index.html')).href
const ids=['gpt','claude','qwen','yuanbao','wenxin','gemini','grok','doubao','kimi','glm','qianqian','wenwen']
async function run(){
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined})
  const errors=[]
  try{
    fs.mkdirSync(dir,{recursive:true})
    const page=await browser.newPage()
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{window.setInterval=()=>0})
    await page.goto(url)
    await page.evaluate(()=>{
      for(const d of document.querySelectorAll('dialog[open]'))d.close()
      const panel=document.createElement('div')
      panel.id='lineup'
      document.body.append(panel)
    })
    await page.addStyleTag({content:
      '#lineup{position:fixed;inset:0;display:grid;grid-template:1fr 1fr /repeat(6,minmax(0,1fr));z-index:9000;background:#f1ebdc}'+
      '#lineup figure{margin:0;position:relative;display:grid;place-items:center;min-height:0;overflow:hidden;background:linear-gradient(140deg,#fff9ed,#ddd2bd)}'+
      '#lineup figure:nth-child(even){background:linear-gradient(135deg,#edf8f7,#bad3d3)}'+
      '#lineup svg{width:100%;height:100%;position:absolute;inset:0;display:block}'+
      '#lineup b{position:absolute;bottom:10px;left:8px;background:#173044d9;border-radius:12px;color:white;padding:2px 11px;font-size:14px}'+
      '#lineup[data-mode=faces] figure{display:flex;flex-direction:column}#lineup[data-mode=faces] svg{height:33.33%;position:static}'+
      '#lineup[data-mode=faces] b{display:none}#lineup :is(.eye-film,.lip-film){animation:none!important}'+
      '#lineup :is([data-attention],[data-speech]){display:inline!important}'})
    const snapshot=async(mode,width,height)=>{
      await page.setViewportSize({width,height})
      const report=await page.evaluate(async({ids,mode})=>{
        const panel=document.querySelector('#lineup')
        panel.replaceChildren()
        panel.dataset.mode=mode
        const result=[]
        for(const id of ids){
          const who=BayCatalog.characters[id],local=BayIdentity.local(who)
          const outfit=BayTailor.fit(local,{coat:5,bottom:6,shoes:3},BayFaces)
          const figure=document.createElement('figure')
          const close=(lid,vowel)=>{
            const [x,y]=BayPlates.plates[id].neck
            const box=[x-41,y-34,82,42].join(' ')
            return '<svg viewBox="'+box+'" style="--lid:'+lid+';--vowel:'+vowel+'">'+
              '<image href="'+id+'_idle.png" width="300" height="300"/>'+BayAttention.eyes(id)+BayAttention.speech(id)+'</svg>'
          }
          const html=mode==='folio'?BayFolk.illustration(id):mode==='faces'?close(0,0)+close(7,1)+close(2,2):
            mode==='coat'?BayMotion.draw(outfit,{task:'wait'},true):mode==='bust'?BayFolk.illustration(id,true):
            BayMotion.draw(local,{task:'wait'},true)
          if(/NaN|undefined|Infinity/.test(html))throw Error(id+' '+mode)
          figure.innerHTML=html+'<b>'+who.name+'</b>'
          if(mode==='folio')figure.querySelector('svg').setAttribute('viewBox','44 -5 212 310')
          panel.append(figure)
          result.push([id,figure.querySelectorAll('[data-jaw]').length,figure.querySelectorAll('[data-bone=ankle]').length])
        }
        for(const a of panel.getAnimations({subtree:true})){
          a.pause()
          a.currentTime=a.effect.getTiming().delay+2300
        }
        await Promise.all([...new Set([...panel.querySelectorAll('image')].map(img=>img.getAttribute('href')))]
          .map(src=>{const img=new Image();img.src=src;return img.decode()}))
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        return result
      },{ids,mode})
      for(const [id,jaws,feet] of report){
        if(mode==='coat')assert.equal(jaws,1,id)
        if(mode==='stance')assert.equal(feet,2,id)
      }
      await page.screenshot({path:path.join(dir,'bay-ensemble-'+mode+'.png')})
    }
    for(const mode of ['folio','bust','faces','stance','coat']){
      await snapshot(mode,mode==='bust'?1200:1800,({folio:880,bust:400,faces:910,stance:726,coat:756})[mode])
    }
    assert.deepEqual(errors,[])
    console.log('12 portraits × 5 views: full, bust, expressions, joints, fitted clothes')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
