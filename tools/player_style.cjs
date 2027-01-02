// 打包后用独立的离线创建页检查玩家和本地角色。两边使用同一个相机，保留原来的脸和衣领。
'use strict'
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)</)[1]
const dir=path.join(root,'build/checks',version)

async function compare(kind){
  const F=BayFaces
  const player=(values,coat=2)=>({id:'player',coat,look:{...F.starter().look,...values}})
  const people=[
    player({}),BayIdentity.local({id:'shen'}),
    player({frame:0,eye:0,shape:1,iris:2,hair:5,color:1,clip:2,bottom:5,hem:3,dye:3},3),BayIdentity.local({id:'claude'}),
    player({frame:0,hair:7,color:5,eye:1,clip:4,cheek:1,dye:5,bottom:3},1),BayIdentity.local({id:'qwen'}),
    player({frame:2,hair:1,color:6,skin:1,brow:0,shape:1,eye:3,iris:5,clip:3}),BayIdentity.local({id:'kimi'}),
    player({frame:1,hair:4,color:4,brow:0,clip:0,eye:0,iris:1,dye:6},0),BayIdentity.local({id:'gpt'}),
    player({frame:0,hair:6,color:0,skin:3,shape:2,iris:0,clip:0,eye:2,brow:2,bottom:1,dye:2}),BayIdentity.local({id:'glm'})
  ]
  // 同一行只换配饰。眼距最大、眼位最低时，检查眉尾、下睑、镜框和脸饰之间的留白。
  const full=kind==='figure',sheet=kind==='hair',detail=kind==='detail'
  const list=detail?[0,1,2].flatMap(frame=>[0,1,2,0].map((extra,i)=>player({
    frame,extra,gap:6,height:6,hair:4,clip:0,eye:2,brow:2,cheek:i===3?2:3,mouth:i===3?2:0
  }))):sheet?Array.from({length:18},(_,i)=>player({frame:Math.floor(i/6),hair:i%9,color:i%8,skin:i%5,
    gap:i%2?6:0,height:i%2?0:6,brow:i%4,eye:[0,2,3,1][i%4],iris:i%6,extra:i%3,clip:i%5,shape:i%3})):people
  const host=document.createElement('dialog')
  host.id='styleCompare'
  const cols=sheet||full?6:4,w=sheet?220:full?235:330,h=sheet?204:full?314:302
  host.style.cssText='display:grid;margin:0;padding:0;border:none;border-radius:0;max-width:none;max-height:none;background:#f7efdf;overflow:hidden;grid-template-columns:repeat('+cols+','+w+'px)'
  host.style.width=cols*w+'px'
  host.style.height=h*list.length/cols+'px'
  host.style.outline='none'
  for(const who of list){
    const panel=document.createElement('div')
    panel.style.cssText='height:'+h+'px;overflow:hidden;background:linear-gradient(#c5ddde,#fff3de)'
    panel.innerHTML=F.draw(who,!full)
    const svg=panel.firstElementChild
    svg.style.cssText='width:100%;height:100%;display:block'
    if(!full)svg.setAttribute('viewBox',detail?'24 20 52 48':'5 0 90 82')
    host.append(panel)
  }
  document.body.append(host)
  host.showModal()
  const sources=new Set(Array.from(host.querySelectorAll('image'),el=>el.getAttribute('href')))
  await Promise.all([...sources].map(src=>{const img=new Image();img.src=src;return img.decode()}))
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  return {width:cols*w,height:h*list.length/cols,players:host.querySelectorAll('[data-hair]').length,
    residents:host.querySelectorAll('svg[data-face]').length,broken:host.querySelectorAll('[transform*="NaN"]').length}
}
// 从实际 SVG 的头部变换倒推嘴唇位置，避免用渲染器的同一套公式自证。
function contact(){
  const host=document.body.appendChild(document.createElement('div'))
  host.style.cssText='position:fixed;left:0;top:0;width:300px'
  let count=0,maxDrift=0
  for(const frame of [0,1,2])for(let hair=0;hair<9;hair++){
    const p={id:'player',...BayFaces.starter()}
    Object.assign(p.look,{frame,hair,height:hair%2?6:0,shape:hair%3,extra:frame})
    host.innerHTML=BayMotion.draw(p,{task:'dine',spot:'seat0',dish:'时蔬汤',portions:2},true)
    const lip=host.querySelector('.player-speech')
    const [x,y]=host.querySelector('[data-lips]').dataset.lips.split(' ').map(Number)
    const point=new DOMPoint(50,parseFloat(lip.style.getPropertyValue('--lip-line')))
    const head=lip.closest('.figure-head').parentNode
    const pos=point.matrixTransform(head.getScreenCTM().inverse().multiply(lip.getScreenCTM()))
    maxDrift=Math.max(maxDrift,Math.hypot(pos.x-x,pos.y-y))
    count++
  }
  host.remove()
  return {count,maxDrift}
}
// 在手机宽度下从真实表单切换眼型和瞳色。小样点击应只改变相应选项。
function editor(){
  const form=document.querySelector('#avatar')
  form.querySelector('[data-page="2"]').click()
  const inputs=[...form.querySelectorAll('.features input')]
  const sample=input=>input.nextElementSibling.querySelector('svg')
  const fit=inputs.every(input=>{
    const el=sample(input),r=el.getBoundingClientRect()
    return r.width>30&&r.left>=0&&r.right<=innerWidth&&el.getAttribute('aria-hidden')==='true'
  })
  const eyes=inputs.filter(el=>el.name==='eye')
  const before=sample(eyes[0])
  const iris=form.elements.namedItem('iris').value
  const swap=(Number(iris)+1)%6
  form.querySelector('input[name="iris"][value="'+swap+'"]').click()
  const changed=sample(eyes[0])
  const colors=changed.innerHTML.includes(BayFaces.palettes.iris[swap])&&!before.isConnected
  const gap=form.elements.namedItem('gap')
  gap.value='6'
  gap.dispatchEvent(new Event('input',{bubbles:true}))
  const reused=sample(eyes[0])===changed
  eyes[1].click()
  const f=BayCreator.read(form).look
  return {count:inputs.length,fit,colors,reused,selected:f.eye===1&&f.iris===swap&&f.gap===6&&
    !!form.querySelector('#facePreview [data-rest="smile"]')}
}
function styles(){
  const form=document.querySelector('#avatar')
  const read=()=>BayCreator.read(form),click=selector=>form.querySelector(selector).click()
  click('[data-page="6"]')
  click('input[name="gender"][value="male"]')
  const independent=read().look.frame===2
  for(const [key,value] of Object.entries({skin:3,extra:2,clip:1,bag:3,coat:1}))
    form.elements.namedItem(key).value=String(value)
  click('[data-page="6"]')
  const before=read(),buttons=[...form.querySelectorAll('[data-face-style]')]
  const keep=buttons.every((button,i)=>{
    const avatar=button.querySelector('svg').dataset.look
    button.click()
    const person=read()
    return button.getAttribute('aria-pressed')==='true'&&person.look.frame===1&&
      form.querySelector('#facePreview svg').dataset.look===avatar&&person.look.hair===[8,4][i]&&
      person.look.skin===before.look.skin&&person.identity.gender==='male'&&
      JSON.stringify(BayFaces.suit(person))===JSON.stringify(BayFaces.suit(before))
  })
  click('input[name="gender"][value="female"]')
  const still=read().look.frame===1
  click('#restore')
  return {count:buttons.length,keep,still,independent,restored:read().look.frame===2&&read().look.clip===0}
}
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage({viewport:{width:1440,height:940},offline:true,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(path.join(root,'build/world/index.html')).href)
    await page.locator('#avatar').waitFor()
    for(const kind of ['faces','figure','hair','detail']){
      const {width,height,players,residents,broken}=await page.evaluate(compare,kind)
      assert.deepEqual([players,residents,broken],kind==='hair'?[18,0,0]:kind==='detail'?[12,0,0]:[6,6,0])
      await page.screenshot({path:path.join(dir,'bay-player-style-'+kind+'.png'),clip:{x:0,y:0,width,height},animations:'disabled'})
      await page.evaluate(()=>{const d=document.querySelector('#styleCompare');d.close();d.remove()})
    }
    const result=await page.evaluate(contact)
    assert.equal(result.count,27)
    assert.ok(result.maxDrift<.001,JSON.stringify(result))
    // 1150 × 865 窗口在 125% 缩放时的视口。首屏应能看见两款短发。
    for(const [width,height] of [[920,692],[1280,720],[390,844],[360,780]]){
      await page.setViewportSize({width,height})
      const visible=await page.evaluate(()=>{
        const form=document.querySelector('#avatar')
        form.querySelector('[data-page="6"]').click()
        const list=form.querySelector('#rack6')
        const bounds=list.closest('.parts').getBoundingClientRect()
        return [...list.querySelectorAll('[data-face-style]')].map(button=>{
          const r=button.getBoundingClientRect()
          return r.height>=40 && r.top>=bounds.top && r.bottom<=bounds.bottom+1 && r.right<=innerWidth
        })
      })
      assert.deepEqual(visible,[true,true],width+' × '+height+' 短发试选')
    }
    await page.setViewportSize({width:360,height:780})
    assert.deepEqual(await page.evaluate(editor),{count:12,fit:true,colors:true,reused:true,selected:true})
    assert.deepEqual(await page.evaluate(styles),{count:2,keep:true,still:true,independent:true,restored:true})
    assert.deepEqual(errors,[])
    console.log('已采集同机位头像、全身、九种发型和眼距边界组合。手机宽度下已切换五官小样。用餐对位',result)
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports=compare
