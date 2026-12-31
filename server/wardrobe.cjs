// 同一个房间里，同色同徽记只给一位来宾。内置主角保留自己的名字和装束。
'use strict'
const W=require('../World/identity.js')
const catalog=require('../World/catalog.js')
const city=require('../World/city.js')
const supply=require('../World/supply.js')
const portraits=require('./portrait.cjs')
const key=name=>name.normalize('NFKC').toLowerCase().replace(/[ ·]/g,'')
const reserved=new Set([
  ...W.aliases.keys(),
  // 妹妹不开放借用形象，也要为她们保留原名。
  ...Object.values(catalog.characters).map(p=>p.name),...city.staff.map(p=>p.name),
  ...city.zones.flatMap(z=>(z.locals||[]).map(p=>p.name)),...supply.roles.map(([name])=>name)
].map(key))
function taken(name,members){
  const k=key(name)
  return !k||reserved.has(k)||members.some(p=>key(p.name)===k)
}
function alias(name,members){
  if(!taken(name,members))return name
  for(let n=2;n<=reserved.size+members.length+2;n++){
    const suffix='·'+n
    const label=Array.from(name).slice(0,10-suffix.length).join('')+suffix
    if(!taken(label,members))return label
  }
  throw Error('没有可用的来宾名')
}
function reserve(input,members){
  const c=input.companion
  const model=W.resolve(c?.model)
  if(!W.validModel(model)||!c||Object.keys(c).some(k=>!['model','mark','color','picture','hairColor'].includes(k))||
     (model==='custom')!==(c.picture!==undefined))throw Error('请选择内置形象或提供专属立绘')
  const color=c.color??0,mark=c.mark??'leaf'
  const hair=c.hairColor===undefined?{}:{hairColor:c.hairColor}
  if(!W.valid({model,color,mark,...hair}))throw Error('请选择有效的衣色和徽记')
  const used=new Set(members.filter(p=>p.companion).map(p=>W.signature(p.companion)))
  for(const p of [...catalog.arrivals,...catalog.correspondents])used.add(W.signature(W.local(p).companion))
  // 冲突时先换颜色，再换徽记。组合数量足够容纳满员房间。
  for(let i=0;i<W.marks.length;i++)for(let j=0;j<W.colors.length;j++){
    const companion={model,...hair,color:(color+j)%W.colors.length,mark:W.marks[(W.marks.indexOf(mark)+i)%W.marks.length]}
    if(used.has(W.signature(companion)))continue
    const picture=model==='custom'?portraits.sanitize(c.picture):undefined
    const body=picture?{}:W.appearance(model)
    return {...body,companion,picture,name:alias(input.name,members)}
  }
  throw Error('暂时没有可用的着装')
}
module.exports={reserve,taken}
