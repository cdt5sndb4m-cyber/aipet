'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {randomUUID}=require('node:crypto')
const C=require('../World/city.js')
const F=require('../World/fixtures.js')
const T=require('./town.cjs')
const G=require('../World/groceries.js')
const X=require('../World/supply.js')
const W=require('../World/tailor.js')
const natural=n=>Number.isSafeInteger(n)&&n>=0
function fixtures(s){
  const taken=new Set()
  for(const p of s.people){
    if(p.mode==='queue'&&(![2,4,6].includes(p.waited)||!F.food.includes(p.site)))return false
    if(p.seat==null&&p.sat==null)continue
    if(p.mode!=='meal'||!Number.isSafeInteger(p.sat)||p.sat>s.minute||p.sat+24!==p.next||
      !natural(p.seat)||p.seat>=F.tables(p.site)*2)return false
    if(!F.food.includes(p.site))continue
    const key=p.site+'/'+p.seat
    if(taken.has(key))return false
    taken.add(key)
  }
  if(!Array.isArray(s.orders)||s.orders.length>F.food.length*5)return false
  const reserved=new Set()
  for(const o of s.orders){
    if(!o||!F.food.includes(o.site)||!natural(o.seat)||o.seat>=4||
       (o.dish!==undefined&&!T.onMenu(o.site,o.dish))||
       (o.left!==undefined&&(!o.dish||o.until>s.minute||![null,0,1,2,3].includes(o.left)))||
       ![o.sat,o.until,o.clean].every(Number.isSafeInteger)||o.sat>s.minute||o.until<o.sat||o.until>o.sat+32||
       o.clean<o.until||o.clean>o.until+2880||o.clean+3<=s.minute||
       o.send!==null&&(!Number.isSafeInteger(o.send)||o.send<=o.sat||o.send>o.sat+10||o.send+2>o.clean))return false
    if(o.clean+2<=s.minute)continue
    const key=o.site+'/'+o.seat
    if(reserved.has(key)||taken.has(key)&&!s.people.some(p=>p.site===o.site&&p.seat===o.seat&&
      p.sat===o.sat&&p.next===o.until&&!o.guest))return false
    reserved.add(key)
  }
  for(const site of F.food){
    const spans=F.windows(s.orders,site,s.stores[site].job?[s.stores[site].job]:[])
    if(spans.some(([a],i)=>i>0&&a<spans[i-1][1]))return false
  }
  return T.venues.every(id=>{
    const b=s.stores[id],j=b.job
    if(j==null)return true
    if(!Number.isSafeInteger(j.at)||j.at>s.minute||j.end<=s.minute||!(j.units===1&&b.stock<3||id===W.site&&j.units===0&&!j.delivered)||
      typeof j.delivered!=='boolean'||!s.people.some(p=>p.mode==='work'&&p.id===j.worker&&p.site===id))return false
    const expected=F.shift(id,j.worker,j.at,j.units,j.delivered)
    return expected&&Object.keys(expected).every(k=>j[k]===expected[k])
  })
}
function portions(s){
  return X.food.reduce((n,id)=>{
    const b=s.stores?.[id]
    return n+b?.stock+b?.sold+(b?.job?.units||0)
  },0)
}
function validClothes(s){
  const c=s.clothes
  if(!c||!W.goods.every(({id})=>natural(c.rack?.[id])&&c.rack[id]<=3&&natural(c.sold?.[id])&&
    natural(c.received?.[id])&&c.rack[id]+c.sold[id]===c.received[id]))return false
  const owned=W.rack()
  return C.staff.every(({id})=>{
    const w=c.dressers?.[id],initial=W.wardrobe(s.opened,id)
    if(!w||w.style!==initial.style||w.tint!==initial.tint||w.pace!==initial.pace||
      !Array.isArray(w.receipts)||w.receipts.length>W.goods.length)return false
    const seen=new Set()
    for(const r of w.receipts){
      if(!W.find(r?.id)||seen.has(r.id)||!Number.isSafeInteger(r.at)||r.at>s.minute||r.at<s.opened||
        ++owned[r.id]>c.sold[r.id])return false
      seen.add(r.id)
    }
    return true
  })
}
function valid(s){
  return s?.version===7&&s.groceries?.outlets===true&&validClothes(s)&&G.valid(s.groceries,s.minute,false)&&Number.isSafeInteger(s.minute)&&Number.isSafeInteger(s.opened)&&s.opened<=s.minute&&
    natural(s.credit)&&natural(s.fund)&&Array.isArray(s.news)&&s.news.length<=64&&
    s.people?.length===C.staff.length&&C.staff.every(({id},i)=>{
      const p=s.people[i]
      return p.id===id&&natural(p.cash)&&natural(p.shifts)&&natural(p.meals)&&Number.isSafeInteger(p.next)&&
        p.next>s.minute&&p.next<=s.minute+1440&&['walk','queue','meal','work','home','relax'].includes(p.mode)&&
        (p.mode==='walk'?p.site===null&&C.sites[p.trip.from]&&C.sites[p.trip.to]&&p.trip.until===T.wall(p.next):C.sites[p.site])
    })&&T.venues.every(id=>natural(s.stores[id].stock)&&s.stores[id].stock<=3&&natural(s.stores[id].sold))&&
    Object.values(s.today).every(natural)&&s.bonds&&X.valid(s.supply,s.minute)&&natural(s.supply.opening)&&
    portions(s)===s.supply.opening+s.supply.used[0]+s.supply.used[1]&&T.total(s)===680&&fixtures(s)
}
// 单机自托管。先取得锁再读档，避免误开第二个进程时回收仍在线的来宾余额。
function lockWorld(file){
  fs.mkdirSync(path.dirname(file),{recursive:true})
  const lock=file+'.lock',holder=String(process.pid)
  const acquire=()=>fs.writeFileSync(lock,holder,{flag:'wx',mode:0o600})
  try{acquire()}catch(e){
    if(e.code!=='EEXIST')throw e
    const pid=Number(fs.readFileSync(lock,'utf8'))
    if(!natural(pid)||pid===0)throw Error('请确认本机没有房主进程后再检查世界锁文件')
    try{process.kill(pid,0)}catch(err){
      if(err.code!=='ESRCH')throw err
      fs.unlinkSync(lock)
      acquire()
      return release
    }
    throw Error('此世界已经由本机进程 '+pid+' 运行')
  }
  function release(){
    if(fs.existsSync(lock)&&fs.readFileSync(lock,'utf8')===holder)fs.unlinkSync(lock)
  }
  return release
}
// 每次提交写入同目录新文件，再原子替换。
function openWorld(file,now){
  if(file)fs.mkdirSync(path.dirname(file),{recursive:true})
  const saved=file&&fs.existsSync(file)
  const state=saved?JSON.parse(fs.readFileSync(file,'utf8')):T.fresh(now)
  if(state&&state.orders===undefined)state.orders=[]
  let upgrade=state?.version===1&&state.supply===undefined
  if(upgrade){
    state.version=2
    state.supply={...X.fresh(state.minute),opening:portions(state)}
    state.today={sourcing:0,rent:0,...state.today}
  }
  if(state?.version===2&&state.groceries===undefined&&Number.isSafeInteger(state.minute)){
    state.groceries=G.fresh(state.minute,undefined,state.minute+1)
    state.version=4
    upgrade=true
  }
  if(state?.version===3&&state.groceries?.socialAt===undefined&&Array.isArray(state.groceries?.rows)){
    try{G.supper.enable(state.groceries,state.minute+1)}catch{throw Error('联机世界记录无效，停止以保护原文件')}
    state.version=4
    upgrade=true
  }
  if(state?.version===4&&state.groceries&&Number.isSafeInteger(state.minute)){
    G.transit.enable(state.groceries,G.transit.midnight(state.minute)+1440)
    state.version=6
    upgrade=true
  }
  if(state?.version===5&&state.groceries?.transit&&Number.isSafeInteger(state.minute)){
    try{G.transit.extend(state.groceries,G.transit.midnight(state.minute)+1440)}
    catch{throw Error('联机世界记录无效，停止以保护原文件')}
    state.version=6
    upgrade=true
  }
  if(state?.version===6&&Number.isSafeInteger(state.opened)){
    if(!state.clothes)T.wardrobe(state)
    else if(state.groceries?.rows)G.enableClothes(state.groceries)
    state.version=7;upgrade=true
  }
  if(!valid(state))throw Error('联机世界记录无效，停止以保护原文件')
  // 临时来宾不跨重启。未兑换的工钱回到合作社，不保存来宾身份。
  // 乘车中的会话与其他来宾一起结束。已经发出的车保持原来的让座和排队结果。
  const interrupted=state.groceries.transit.tickets.filter(q=>q.cut===undefined)
  for(const q of interrupted)G.transit.release(state.groceries,q,state.minute)
  const diners=state.orders.filter(o=>o.guest)
  for(const o of diners)T.stand(state,o)
  const cargo=state.supply.held
  X.release(state.supply,cargo)
  const returned=state.credit
  state.fund+=returned
  state.credit=0
  let failed=false
  function save(){
    if(!file)return
    try{
      if(!valid(state))throw Error('世界状态异常')
      const tmp=file+'.'+randomUUID()+'.tmp'
      fs.writeFileSync(tmp,JSON.stringify(state),{flag:'wx',mode:0o600,flush:true})
      fs.renameSync(tmp,file)
    }catch(e){
      failed=true
      console.error('联机世界写入失败，请检查存储并重启服务。',e.code||e.message)
      throw Object.assign(Error('世界暂停，等待房主恢复存储'),{status:503})
    }
  }
  function tick(time,force=false){
    if(failed)throw Object.assign(Error('世界暂停，等待房主恢复存储'),{status:503})
    if(T.minute(time)<state.minute)throw Object.assign(Error('请房主核对服务器时钟'),{status:503})
    // A guest's serving can change on a quiet minute with no resident
    // scheduled. Restart cleanup uses the last persisted minute.
    const dining=T.minute(time)>state.minute&&state.orders.some(o=>o.guest&&o.until>state.minute)
    if(T.advance(state,time)||force||dining)save()
  }
  tick(now,!saved||upgrade||cargo>0||!!returned||diners.length>0||interrupted.length>0)
  return {state,tick,save}
}
module.exports={openWorld,lockWorld}
