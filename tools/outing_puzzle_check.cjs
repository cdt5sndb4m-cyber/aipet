// 用 pack_world.py 生成的离线页面，浏览器上下文独立，完成回调只计数和重放。
// BAY_OUTING_WORLD 可指定打包目录，BAY_OUTING_CHECK 可指定验收图目录。
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const P=require('../World/outing-puzzle'),trips=require('../World/outing-stories')
const root=path.resolve(__dirname,'..')
const world=path.resolve(root,process.env.BAY_OUTING_WORLD||process.env.BAY_WORLD||'build/world')
const version=fs.readFileSync(path.join(root,'clients/windows/BayTown.csproj'),'utf8').match(/<Version>([\d.]+)<\/Version>/)[1]
const dir=path.resolve(root,process.env.BAY_OUTING_CHECK||'build/checks/'+version)
const url=f=>pathToFileURL(f).href
const picture=key=>'scene-outing-'+key+'.png'

async function setup(browser,mobile=true){
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:mobile,hasTouch:mobile,offline:true})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!/^(file|data):/.test(r.url()))errors.push('非本地请求')})
  await page.goto(url(path.join(world,'index.html')),{timeout:30000})
  await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()})
  return {page,errors}
}

async function lifecycle(page){
  await page.locator('#phone').click()
  const launcher=page.locator('#handset [data-go=close]')
  await launcher.focus()
  const invalid=await page.evaluate(()=>{
    window.attempts=[]
    const options={key:'moon',title:'这是一张合照',onWin:result=>attempts.push(result)}
    const rejected=['../scene-test.png','scene-outing-pace.png'].map(image=>{
      try{BayOutingPuzzleView.open({...options,image});return false}catch{return true}
    })
    BayOutingPuzzleView.open({...options,image:'scene-outing-moon.png'})
    // 只在临时浏览器内模拟一次本地图片载入失败，不改资源或存档。
    document.querySelector('#outingPuzzle .opOriginal').src='scene-puzzle-unavailable.png'
    return rejected
  })
  assert.deepEqual(invalid,[true,true])
  await page.locator('#outingPuzzle[data-state="missing"]').waitFor()
  assert.ok(await page.locator('[data-op=retry]').isVisible())
  assert.ok(await page.locator('[data-op=shuffle]').isDisabled())
  await page.locator('[data-op=retry]').tap()
  await page.locator('#outingPuzzle[data-state=play]').waitFor()
  await page.evaluate(image=>{
    const options={key:'moon',title:'月牙饼的校样',image,onWin:r=>attempts.push(r)}
    BayOutingPuzzleView.open(options)
    BayOutingPuzzleView.open(options)
  },picture('moon'))
  await page.locator('#outingPuzzle[data-state=play]').waitFor()
  assert.equal(await page.locator('#outingPuzzle').count(),1)
  await page.locator('[data-tile="0"]').tap()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('[data-tile][aria-pressed=true]').count(),0)
  assert.ok(await page.locator('#outingPuzzle').isVisible())
  await page.keyboard.press('Escape')
  await page.locator('#outingPuzzle').waitFor({state:'detached'})
  assert.ok(await page.locator('#handset[open]').isVisible())
  assert.ok(await launcher.evaluate(b=>b===document.activeElement))
  assert.deepEqual(await page.evaluate(()=>window.attempts),[])
  await launcher.tap()
  await page.locator('#handset').waitFor({state:'hidden'})
}

async function scenario(page,key,width,height,level,kind){
  const {title}=trips.find(row=>row.key===key)
  const image=picture(key)
  const art=fs.readFileSync(path.join(world,image))
  assert.ok(art.equals(fs.readFileSync(path.join(root,'World','portraits',image))),'包内图片已过期 '+image)
  assert.equal(art.readUInt32BE(16)*2,art.readUInt32BE(20)*3,image)
  await page.setViewportSize({width,height})
  await page.emulateMedia({reducedMotion:width===320?'reduce':'no-preference'})
  await page.locator('#phone').click()
  const phone=page.locator('#handset[open]')
  await phone.waitFor()
  const screen=await phone.getAttribute('data-screen')
  const begin=()=>page.evaluate(({key,title,image,fail})=>{
    window.attempts=[]
    BayOutingPuzzleView.open({key,title,image,onWin(result){
      attempts.push({...result,ok:BayOutingPuzzle.verify(key,result.level,result.moves)})
      if(fail&&attempts.length===1)throw Error('本次保存未完成，请重试。')
    }})
  },{key,title,image,fail:kind==='retry'})
  await begin()
  const box=page.locator('#outingPuzzle')
  const button=name=>box.locator('[data-op="'+name+'"]')
  const press=locator=>kind==='desktop'?locator.click():locator.tap()
  const tap=name=>press(button(name))
  const tile=i=>box.locator('[data-tile="'+i+'"]')
  const wait=mode=>page.locator('#outingPuzzle[data-state="'+mode+'"]:not([data-moving])').waitFor()
  const calls=()=>page.evaluate(()=>window.attempts)
  const position=()=>box.locator('[data-tile] img').evaluateAll(list=>list.map(b=>b.style.left+' '+b.style.top))
  const cues=()=>box.locator('[data-cue]').evaluateAll(list=>list.map(b=>+b.dataset.tile))
  const progress=()=>box.locator('progress').evaluate(el=>el.value)
  let frame
  const snap=async label=>{
    const dimensions=await box.evaluate(d=>{
      const r=d.getBoundingClientRect(),a=d.querySelector('.opStage').getBoundingClientRect()
      const info=d.querySelector('.opInfo'),count=d.querySelector('.opCount')
      return {visible:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,
        rect:[a.left,a.top,a.width,a.height],
        overflow:Math.max(d.scrollWidth-d.clientWidth,info.scrollWidth-info.clientWidth,count.scrollWidth-count.clientWidth,
          d.scrollHeight-d.clientHeight,info.scrollHeight-info.clientHeight),
        aspect:Math.abs(a.width-1.5*a.height),minPiece:a.width/(d.dataset.level==='easy'?3:6)}
    })
    assert.ok(dimensions.visible&&dimensions.overflow<=1&&dimensions.aspect<1&&dimensions.minPiece>=42,
      JSON.stringify({key,width,height,...dimensions}))
    if(!frame)frame=dimensions.rect
    if(label!=='rotated')assert.ok(frame.every((x,i)=>Math.abs(x-dimensions.rect[i])<1),
      '相纸在切换状态时跳动 '+JSON.stringify({key,label,frame,rect:dimensions.rect}))
    await page.screenshot({path:path.join(dir,'bay-puzzle-'+key+'-'+width+'-'+label+'.png')})
  }
  const center=async index=>{
    const r=await tile(index).boundingBox()
    return {x:r.x+r.width/2,y:r.y+r.height/2}
  }
  const drag=async(a,b)=>{
    const from=await center(a),to=await center(b)
    await page.mouse.move(from.x,from.y)
    await page.mouse.down()
    await page.mouse.move(to.x,to.y,{steps:7})
    await page.mouse.up()
  }
  await wait('play')
  if(level==='challenge')await tap('challenge')
  const count=level==='easy'?6:24
  assert.equal((await position()).length,count)
  assert.equal(new Set(await position()).size,count)
  assert.equal(await progress(),0)
  await page.waitForFunction(()=>document.querySelector('[data-op=preview] img').naturalWidth)
  assert.equal(await box.locator('[data-op=preview] img').evaluate(i=>i.naturalWidth),art.readUInt32BE(16))
  const sources=await box.locator('img').evaluateAll(images=>[...new Set(images.map(i=>i.src))])
  assert.deepEqual(sources,[url(path.join(world,image))])
  await snap('start')
  const before=await position()
  await tap('shuffle')
  await wait('play')
  let start=await position()
  assert.notDeepEqual(start,before)
  await tap('preview')
  await wait('reference')
  await snap('reference')
  await press(box.locator('.opOriginal'))
  await wait('play')
  assert.deepEqual(await position(),start)
  await tap('hint')
  const [a,b]=await cues()
  assert.ok(a!=null&&b!=null)
  await press(tile(a))
  await press(tile(a))
  assert.equal(await progress(),0)
  await tap('hint')
  if(kind==='touch'){
    // 浏览器真实触摸事件。被系统打断或拖到相纸外，不应交换或遗留悬浮片。
    const client=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
    const from=await center(a),to=await center(b)
    for(const point of [null,{x:4,y:5},{x:width-3,y:height-3}]){
      await touch('touchStart',from)
      await touch('touchMove',point||to)
      await box.locator('.opDrag').waitFor()
      if(!point)await snap('drag')
      await touch(point?'touchEnd':'touchCancel')
      await box.locator('.opDrag').waitFor({state:'detached'})
      assert.deepEqual(await position(),start)
      assert.equal(await progress(),0)
    }
    await touch('touchStart',from)
    // 一步甩到远处，不在目标停留。下一次真实按钮点击仍应生效。
    await touch('touchMove',to)
    // 交换结束时紧接的点击，不能误选下一片或撤销刚拼好的步骤。
    await box.evaluate(d=>{
      d.addEventListener('pointerup',()=>{
        d.querySelector('[data-tile]:not([data-fixed])').click()
        d.querySelector('[data-op=undo]').click()
      },{once:true})
    })
    await touch('touchEnd')
    assert.equal(await box.locator('[data-tile][aria-pressed=true]').count(),0)
    await client.detach()
  }else await drag(a,b)
  await wait('play')
  assert.ok(await progress()>0)
  const changed=await position()
  if(kind==='touch'){
    await tap('close')
    await wait('leave')
    await tap('close')
    await wait('leave')
    await tap('resume')
    await wait('play')
    assert.deepEqual(await position(),changed)
    await page.setViewportSize({width:height,height:width})
    await snap('rotated')
    assert.deepEqual(await position(),changed)
    await page.setViewportSize({width,height})
  }
  await tap(level==='easy'?'challenge':'easy')
  assert.equal((await position()).length,level==='easy'?24:6)
  if(kind==='desktop'){
    await page.keyboard.press('Escape')
    await wait('leave')
    await page.keyboard.press('Escape')
    await wait('play')
  }
  await tap(level)
  assert.deepEqual(await position(),changed)
  await tap('shuffle')
  await wait('confirm')
  await page.keyboard.press('Escape')
  await wait('play')
  assert.deepEqual(await position(),changed)
  await tap('undo')
  assert.deepEqual(await position(),start)
  assert.equal(await progress(),0)
  assert.deepEqual(await calls(),[])
  if(kind==='touch'){
    await tile(a).tap()
    await tile(b).tap()
    await wait('play')
    await tap('shuffle')
    await wait('confirm')
    await tap('restart')
    await wait('play')
    assert.notDeepEqual(await position(),start)
    start=await position()
    assert.equal(await progress(),0)
    assert.deepEqual(await calls(),[])
  }
  const keyboard=kind==='keyboard'||kind==='desktop'
  if(keyboard){
    await tile(0).focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await box.locator('[data-tile]:focus').getAttribute('data-tile'),'1')
    await page.keyboard.press('End')
    assert.equal(await box.locator('[data-tile]:focus').getAttribute('data-tile'),String(count-1))
    await page.keyboard.press('Home')
    await page.keyboard.press('r')
    await wait('reference')
    await page.keyboard.press('Escape')
    await wait('play')
  }
  for(let step=0;step<count;step++){
    if(keyboard){
      await page.keyboard.press('h')
      await page.keyboard.press('Enter')
      await page.keyboard.press('h')
      await page.keyboard.press('Space')
    }else{
      await tap('hint')
      const pair=await cues()
      assert.equal(pair.length,2)
      if(kind==='drag')await drag(...pair)
      else{
        await tile(pair[0]).tap()
        if(step===1)await snap('selected')
        await tile(pair[1]).tap()
      }
    }
    if((await calls()).length)break
    await wait('play')
    assert.ok(await progress()>step)
  }
  const first=await calls()
  assert.equal(first.length,1)
  assert.ok(first[0].ok&&P.verify(key,level,first[0].moves))
  if(kind==='retry'){
    await wait('retry')
    await tap('retry')
    assert.deepEqual(await calls(),[first[0],first[0]])
  }
  await wait('won')
  assert.equal(await progress(),count)
  assert.ok(await box.locator('.opOriginal').isVisible())
  assert.ok(!await box.locator('.opTiles').isVisible())
  await snap('won')
  await tap(level==='easy'?'challenge':'easy')
  await tap(level)
  await wait('won')
  await tap('again')
  await wait('play')
  assert.equal(await progress(),0)
  const again=await position()
  assert.notDeepEqual(again,start)
  assert.equal((await calls()).length,kind==='retry'?2:1)
  await tap('close')
  await box.waitFor({state:'detached'})
  assert.equal(await phone.getAttribute('data-screen'),screen)
  await begin()
  await wait('play')
  if(level==='challenge')await tap('challenge')
  assert.notDeepEqual(await position(),again)
  assert.deepEqual(await calls(),[])
  await page.keyboard.press('Escape')
  await box.waitFor({state:'detached'})
  assert.equal(await phone.getAttribute('data-screen'),screen)
  await phone.locator('[data-go=close]').click()
  await phone.waitFor({state:'hidden'})
  console.log(key,width,height,level,kind,first[0].moves.length,'characters')
}
async function main(){
  for(const name of ['outing-puzzle.js','outing-puzzle-view.js','outing-puzzle.css','outing-stories.js']){
    assert.ok(fs.readFileSync(path.join(world,name)).equals(fs.readFileSync(path.join(root,'World',name))),
      '包内文件已过期 '+name)
  }
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined})
  try{
    const {page,errors}=await setup(browser)
    await lifecycle(page)
    const cases=[
      ['moon',320,568,'easy','keyboard'],['pace',390,844,'challenge','touch'],
      ['ink',667,375,'easy','drag'],['thread',568,320,'challenge','drag'],
      ['clock',320,480,'easy','retry'],['shell',480,320,'challenge','keyboard']
    ]
    for(const row of cases)await scenario(page,...row)
    for(const key of P.keys)if(key!=='cloud'&&!cases.some(row=>row[0]===key))await scenario(page,key,390,844,'easy','tap')
    assert.deepEqual(errors,[])
    await page.close()
    const desktop=await setup(browser,false)
    await scenario(desktop.page,'cloud',1180,800,'challenge','desktop')
    assert.deepEqual(desktop.errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
