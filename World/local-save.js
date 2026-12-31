// Two local slots. The active slot is written only after a recoverable
// copy is in place. A rejected native write unwinds those steps in reverse.
(function(root){
  'use strict'
  function check(raw){
    if(typeof raw!=='string'||raw.length>4000000)throw Error('存档过大，请先导出进度。')
    return raw
  }
  function stage(store,key,raw,prior){
    check(raw)
    const backup=key+'.previous'
    const current=store.getItem(key),last=store.getItem(backup)
    // On recovery, do not overwrite a working backup with a damaged file.
    const keep=prior==null?last??current:check(prior)
    const changed=keep!=null&&keep!==last&&keep!==raw
    const restore=(k,v)=>v==null?store.removeItem(k):store.setItem(k,v)
    if(changed)store.setItem(backup,keep)
    try{
      if(current!==raw)store.setItem(key,raw)
    }catch(error){
      if(changed)restore(backup,last)
      throw error
    }
    return ()=>{
      if(current!==raw)restore(key,current)
      if(changed)restore(backup,last)
    }
  }
  const api={check,stage}
  if(typeof module==='object')module.exports=api
  else root.BayLocal=api
})(globalThis)
