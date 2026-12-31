'use strict'
// This page is a fresh, isolated test context. Seed it before the first
// app boot, when a returning player's save would already be present.
// Later reloads must read only what the app wrote, even if the save is gone.
module.exports=async function openSaved(page,url,key,save){
  const seed=await page.addInitScript(([k,v])=>{
    if(sessionStorage.getItem('fixture-loaded'))return
    sessionStorage.setItem('fixture-loaded','1')
    localStorage.setItem(k,v)
  },[key,save])
  await page.goto(url)
  await seed?.dispose()
}
