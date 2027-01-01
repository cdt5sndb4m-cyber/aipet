'use strict'
// 在离线、临时、仅加载本地文件的触摸页面逐个走通入口。
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {E,R,M,rawAll,single}=require('./resident_samples.cjs')
const {run,dir}=require('./plan_check.cjs')
const profile=async({tap,go},id)=>{
  await tap('#phone');await go('people')
  await tap('.phRow[data-id="'+id+'"]')
}
const post=key=>'[data-post-key="'+key+'"] '
const comment=async({tap,el},q,line)=>{
  await tap(q)
  await el('#mmDraft').fill(line)
  await tap('#mmForm [type=submit]')
}
async function claudeReply(ui){
  const {tap,go,text,read,shot,restart,el}=ui
  const key=R.view(await read(),'claude').post,item=post(key)
  await profile(ui,'claude')
  await tap('[data-person-feed=claude]')
  await comment(ui,item+'[data-reply=""]','夹一片蓝色纸签')
  assert.equal(M.view(await read(),key).comments.at(-1).id,'claude')
  await el(item).scrollIntoViewIfNeeded()
  await shot('claude-post')
  await tap(item+'[data-rs-origin]')
  assert.match(await text('.rsCard'),/小克[\s\S]*写阅读札记/)
  await shot('claude')
  await tap('[data-rs-ask=comment]')
  assert.match(await text('#phLog'),/夹一片蓝色纸签[\s\S]*一行字/)
  await shot('claude-thread')
  await go('back');await go('back')
  await tap(item+'[data-mm-remove]')
  await tap(item+'[data-mm-yes]')
  assert.doesNotMatch(E.save(await read(),true),/蓝色纸签/)
  await restart(2*E.DAY)
  await tap('#phone');await go('talk')
  await tap('.phRow[data-id=claude]')
  assert.doesNotMatch(await text('#phLog'),/蓝色纸签/)
  assert.match(await text('#phLog'),/互动已删除/)
}
async function qwenDraft({tap,go,el,text,read,dims,shot,act,travel,jump,restart,card}){
  await dims(320,568)
  await tap('#phone');await go('talk');await tap('.phRow[data-id=qwen]')
  await el('#phDraft').fill('还没有写完的题名')
  await go('resident')
  assert.match(await text('.rsCard'),/小千千.*互相看了草稿/)
  await shot('qwen')
  await tap('[data-rs-ask=read]')
  assert.match(await text('#phLog'),/读到小千千的近况.*折页/)
  assert.equal(await el('#phDraft').inputValue(),'还没有写完的题名')
  await go('back');await tap('.rsDate')
  assert.match(await text('.plPaper'),/互看了草稿/)
  await shot('qwen-invite')
  await act('accept','books');await travel();await jump(5610);await act('attend')
  await shot('qwen-ink')
  await act('mark',1)
  await jump(5625)
  await restart(2*E.DAY)
  await card('qwen');await act('ask')
  assert.match(await text('#phLog'),/大学图书馆.*题名/)
  assert.equal((await read()).actors.qwen.planMemory.pick,1)
  await shot('qwen-remember')
}
async function gptPost(ui){
  const {tap,go,read,el,text,shot}=ui
  const key=R.view(await read(),'gpt').post,item=post(key)
  await profile(ui,'gpt')
  await tap('[data-person-feed=gpt]')
  assert.match(await text(item+'.mmNotes'),/小鲸/)
  await el(item).scrollIntoViewIfNeeded()
  await shot('gpt-read')
  await comment(ui,item+'[data-reply=shen]','小鲸，你也看到这一圈了吗？')
  const s=await read()
  assert.equal(R.view(s,'gpt').reply,false)
  assert.equal(R.view(s,'shen').reply,true)
  await go('home');await go('talk');await tap('.phRow[data-id=shen]');await go('resident')
  await tap('[data-rs-ask=reply]')
  assert.match(await text('#phLog'),/这一圈[\s\S]*跑步训练/)
  await shot('shen-reply')
}
async function shenBook({card,dims,shot,act,read,jump,travel,text,tap,go}){
  await card('shen')
  assert.match(await text('.plPaper'),/潮汐书屋/)
  await shot('shen-invite')
  await act('accept','bookshop');await travel();await jump(5055);await act('attend')
  await act('mark',0);await jump(5070)
  const s=await read()
  assert.equal(s.actors.shen.planMemory.place,'bookshop')
  assert.equal(s.actors.shen.planMemory.paid,0)
  await shot('shen-bowl')
  await tap('.plCard [data-go=thread]');await go('resident')
  await dims(667,375)
  assert.match(await text('.rsCard'),/潮汐书屋/)
  await shot('shen-wide')
}
async function roster({tap,go,read,text,el,dims,shot}){
  const s=await read()
  assert.equal(s.ids.length,16)
  await tap('#phone');await go('people')
  await dims(320,568)
  for(const id of s.ids){
    await tap('.phRow[data-id="'+id+'"]')
    await tap('.phProfile [data-go=resident]')
    assert.equal(await el('.rsCard').getAttribute('data-who'),id)
    assert.ok((await text('.rsCard')).includes(s.roster[id].goal))
    assert.ok((await text('.rsCard')).includes(M.view(s,R.view(s,id).post).text))
    await shot('profile-'+id)
    await go('back');await go('back')
  }
  assert.deepEqual((await read()).commands,s.commands)
}
async function chooseTwice({card,act,travel,jump,restart,shot,text,read,tap,go},pick){
  await card('gpt')
  await act('accept','books');await travel();await jump(2550);await act('attend')
  await act('mark',pick);await jump(2565)
  await restart(8025-2565)
  await card('gpt')
  const where=pick?'books':'track'
  assert.match(await text('.plOption'),pick?/答应.*大学图书馆/:/答应.*操场/)
  assert.match(await text('.plPaper'),pick?/上次的拍子/:/上次的起跑点/)
  await shot('gpt-next-'+where)
  await act('accept',where);await travel();await jump(8310);await act('attend')
  await act('mark',1-pick);await jump(8325)
  const memory=(await read()).actors.gpt.planMemory
  assert.equal(memory.count,2)
  assert.equal(memory.place,where)
  await shot('gpt-kept-'+where)
  await tap('.plCard [data-go=thread]');await go('resident')
  await tap('[data-rs-ask=first]')
  assert.match((await read()).actors.gpt.messages.at(-1).text,/第2天 18:30.*大学图书馆/)
  await go('back');await tap('[data-rs-ask=together]')
  assert.match((await read()).actors.gpt.messages.at(-1).text,pick?/第6天 18:30.*大学图书馆/:/第6天 18:30.*操场/)
  await shot('gpt-recall-'+where)
}
const gptTrack=ui=>chooseTwice(ui,0)
const gptBooks=ui=>chooseTwice(ui,1)
async function main(){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.BAY_BROWSER||process.env.CHROME_PATH||undefined,
    headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync']})
  try{
    const common=E.save(single('gpt').read(2320,[],{seed:2}),true)
    const flows=[[claudeReply,3460],[qwenDraft,5280],[gptPost,11040],[shenBook,4900],
      [gptTrack,common],[gptBooks,common],[roster,16*E.DAY+950]]
    if(process.argv[2]&&!flows.some(([f])=>f.name===process.argv[2]))throw Error('未知用例')
    for(const [f,t] of flows)if(!process.argv[2]||f.name===process.argv[2])
      await run(browser,f,typeof t==='number'?rawAll(t):t,'residents')
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
