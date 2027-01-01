'use strict'
// 隔离的同源对照。仅使用玩家操作和世界时间，原始存档与演员状态不写到磁盘。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {isDeepStrictEqual:equal}=require('node:util')
const {E,rawAll,advance,press}=require('./resident_samples.cjs'),X=require('../World/supply')
const D=E.DAY,start=1100,checkpoints=[7,28,84,182,364]
const seeds=Array.from({length:12},(_,i)=>i+1),extra=new Set([1,2,4,9])
const output=path.resolve(__dirname,'../build/goal-audit')
const sum=xs=>Object.values(xs).reduce((x,y)=>x+y,0)
const balance=s=>s.floor.fund+s.player.cash+sum(s.ids.map(id=>s.actors[id].cash))+
  sum(s.floor.wallets)+sum(s.floor.supply.cash)
const on=(s,id)=>press(s,{type:'goal',op:'start',id})
const file=seed=>path.join(output,'balance-'+seed+'.json')
const range=xs=>[Math.min(...xs),Math.max(...xs)]
const mean=xs=>Number((sum(xs)/xs.length).toFixed(3))
function run(raw,mode,days,verify=false){
  let s=E.load(raw).state
  const ids=s.ids,initial=balance(s),seed=s.seed,stats={},snapshots={}
  assert.equal(ids.length,16)
  if(mode==='all')for(const id of ids)on(s,id)
  if(ids.includes(mode))on(s,mode)
  const starts=[...new Set([...ids.map(id=>s.roster[id].start),start])].sort((a,b)=>a-b)
  const label=seed+' '+mode
  let fundMin=Infinity,fundMax=0,minWallet=Infinity,nightMin=Infinity
  for(const id of ids)stats[id]={name:s.roster[id].name,shifts:0,workLate:0,wage:0,short:0,cap:0,skills:0,works:0,
    firstSkill:0,lastSkill:0,clockTotal:0,latePractice:0,homePractice:0,defers:0,retries:0,review:0,
    sale:0,spent:0,cook:0,empty:0,bedTotal:0,bedMin:Infinity,bedMax:-Infinity,lateBed:0,
    nightMin:Infinity,mealGap:0,gapMax:0,noMeal:0,cashMin:Infinity,cash:0}
  for(let d=0;d<days;d++){
    const base=d*D,through=base+D+239
    // 每位分别开启的模式从第 1 天起每天 18:20 开启一人。三个主要组按相同分钟观察。
    for(const minute of starts){
      if(base+minute<s.now)continue
      if(s.now<base+minute)advance(s,base+minute)
      if(mode==='gradual'&&minute===start&&d<ids.length)on(s,ids[d])
      if(!d)continue // 第一天 18:20 以前没有观察值。
      for(const id of ids)if(s.roster[id].start===minute&&!E.week.isOff(s,id,d)&&s.actors[id].mode!=='work')
        stats[id].workLate++
    }
    // engine.choose 最早在平常就寝前 50 分钟收工。按现有的 next 找精确入睡时刻。
    const awake=new Set(ids)
    while(awake.size){
      let time=through+1
      for(const id of awake)time=Math.min(time,Math.max(base+s.roster[id].sleep-50,s.actors[id].next))
      assert.ok(time>s.now&&time<=through,label+' D'+(d+1)+' unable to settle '+[...awake])
      advance(s,time)
      for(const id of awake){
        const a=s.actors[id],r=stats[id]
        if(a.mode!=='sleep')continue
        const offset=s.now-base-s.roster[id].sleep,gap=s.now-a.ate,night=a.next-s.now
        r.bedTotal+=offset
        r.bedMin=Math.min(r.bedMin,offset)
        r.bedMax=Math.max(r.bedMax,offset)
        r.lateBed+=Number(offset>0)
        r.nightMin=Math.min(r.nightMin,night)
        nightMin=Math.min(nightMin,night)
        r.noMeal+=Number(a.ate<a.woke)
        r.mealGap+=gap
        r.gapMax=Math.max(r.gapMax,gap)
        awake.delete(id)
      }
    }
    advance(s,through)
    const day=label+' D'+(d+1)
    assert.equal(balance(s),initial,day+' unbalanced')
    assert.equal(s.player.cash,60,day+' player money')
    assert.ok(s.floor.fund>=35&&X.valid(s.floor.supply,s.now,true),day+' supply')
    assert.ok(Object.values(s.stores).concat(Object.values(s.floor.retail)).every(k=>k.stock>=0),day+' stock')
    const wallet=Math.min(...Object.values(s.floor.wallets),...s.floor.supply.cash,...ids.map(id=>s.actors[id].cash))
    assert.ok(wallet>=0,day+' overdraft')
    minWallet=Math.min(minWallet,wallet)
    fundMin=Math.min(fundMin,s.floor.fund)
    fundMax=Math.max(fundMax,s.floor.fund)
    for(const id of ids){
      const a=s.actors[id],r=stats[id],who=day+' '+id
      const log=a.journal.filter(e=>e.time>=base+300&&e.time<=through)
      const pay=log.filter(e=>e.kind==='pay'),skills=log.filter(e=>e.kind==='skill'),works=log.filter(e=>e.kind==='workpiece')
      assert.equal(pay.length,Number(!E.week.isOff(s,id,d)),who+' paid shifts')
      assert.equal(log.filter(e=>e.kind==='miss').length,0,who+' absent')
      assert.ok(skills.length<=1&&works.length<=1,who+' duplicate progress')
      assert.equal(a.salary,8+Math.min(4,Math.floor(r.skills/3)),who+' morning wage')
      if(a.salary===12&&!r.cap)r.cap=d+1
      if(pay.length){
        const p=pay[0]
        assert.ok(p.amount>=0&&p.amount<=a.salary&&p.time===a.finish,who+' payroll')
        r.shifts++
        r.wage+=p.amount
        r.short+=a.salary-p.amount
      }
      if(skills.length){
        const at=skills[0].time
        assert.equal(a.diary.skill.recent.at,at,who+' skill time')
        r.skills++
        const minute=at-base
        r.clockTotal+=minute
        r.latePractice+=Number(minute>=1320)
        if(!r.firstSkill)r.firstSkill=at
        r.lastSkill=at
        r.homePractice+=Number(log.some(e=>(e.kind==='progress'||e.kind==='workpiece')&&e.place==='home'&&e.time===at))
      }
      assert.equal(a.earned,r.wage,who+' cash credited')
      assert.equal(a.skill,r.skills,who+' skill credited')
      if(works.length){
        assert.equal(a.album.at(-1).time,works[0].time,who+' completed object')
        r.works++
      }
      const last=a.goal?.last
      if(last?.day===d){
        r.defers+=Number(last.status==='missed')
        r.retries+=Number(!!last.retry)
        if(last.status==='missed')assert.equal(skills.length,0,who+' false skill')
      }
      for(const e of log){
        if(e.kind==='review')r.review++
        if(e.kind==='cook')r.cook++
        if(e.kind==='empty')r.empty++
        if(e.kind==='sale'&&e.who[0]===id){r.sale++;r.spent+=e.paid}
      }
      r.cashMin=Math.min(r.cashMin,a.cash)
      r.cash=a.cash
    }
    if(checkpoints.includes(d+1)){
      const active=ids.filter(id=>s.actors[id].goal?.enabled).length
      const ordinary=E.save(s,false),archive=JSON.parse(ordinary)
      assert.equal(archive.commands.filter(c=>c.type==='goal').length,active)
      assert.equal(archive.version,active?31:23)
      if(verify&&days===d+1){
        const reopened=E.load(ordinary).state
        assert.ok(equal(s,reopened),day+' replay')
      }
      snapshots[d+1]={active,fundMin,fundMax,minWallet,nightMin,total:initial,fund:s.floor.fund,
        dues:s.floor.dues,paid:s.floor.wages,stats:structuredClone(stats)}
    }
  }
  return snapshots
}
function perSeed(seed){
  fs.mkdirSync(output,{recursive:true})
  const raw=rawAll(start,[],{seed}),s=E.load(raw).state,series={}
  const modes=['off','all',...(extra.has(seed)?['gradual',...s.ids]:[])]
  console.log('seed '+seed+' · '+E.weather(s)+' · '+modes.length+' runs')
  for(const mode of modes){
    const single=s.ids.includes(mode)
    const verify=seed===2&&(!single||mode==='claude')
    series[mode]=run(raw,mode,single?84:364,verify)
    if(!single)console.log('  '+mode+' day 364, min fund '+series[mode][364].fundMin+', shortest sleep '+series[mode][364].nightMin)
  }
  fs.writeFileSync(file(seed),JSON.stringify({seed,ids:s.ids,series})+'\n')
}

function summarize(){
  const data=seeds.map(seed=>JSON.parse(fs.readFileSync(file(seed))))
  const full=[],all=[]
  for(const {seed,ids,series} of data){
    assert.equal(Object.keys(series).length,extra.has(seed)?19:2)
    for(const [mode,snapshots] of Object.entries(series)){
      const days=ids.includes(mode)?84:364
      assert.ok(snapshots[days])
      for(const [time,after] of Object.entries(snapshots)){
        const before=series.off[time]
        const group=ids.includes(mode)?'single':mode
        assert.equal(after.active,group==='single'?1:mode==='off'?0:mode==='gradual'?Math.min(Number(time),16):16)
        assert.equal(after.total,before.total)
        for(const id of ids){
          const a=after.stats[id],b=before.stats[id],row={seed,id,mode,day:Number(time),
            group:group==='single'&&id!==mode?'peer':group,a,b,after,before}
          assert.equal(a.shifts,b.shifts)
          assert.equal(a.works,b.works)
          if(Number(time)>=28){
            assert.ok(a.cap>0&&b.cap>0)
            const ref=snapshots[28].stats[id].wage-series.off[28].stats[id].wage
            assert.equal(a.wage-b.wage,ref,'工资差仍扩大 '+[seed,mode,id,time])
          }
          if(Number(time)===days)full.push(row)
          all.push(row)
        }
      }
    }
  }
  const totals=(xs,k)=>sum(xs.map(x=>x.a[k]))
  const span=xs=>({range:range(xs),mean:mean(xs)})
  function stats(xs){
    const d=k=>span(xs.map(x=>x.a[k]-x.b[k]))
    const time=r=>r.clockTotal/r.skills
    const changes=xs.map(x=>x.a.wage-x.b.wage)
    const pair=(key,s=1)=>[mean(xs.map(x=>x.b[key]/s)),mean(xs.map(x=>x.a[key]/s))]
    const days=xs[0].day
    return {n:xs.length,earned:pair('wage'),wage:span(changes),down:changes.filter(n=>n<0).length,
      flat:changes.filter(n=>n===0).length,up:changes.filter(n=>n>0).length,
      practice:pair('skills'),skills:d('skills'),pieces:pair('works'),
      topDay:days>=28?pair('cap'):null,cap:days>=28?d('cap'):null,
      practiceMinutes:[mean(xs.map(x=>time(x.b))),mean(xs.map(x=>time(x.a)))],
      shift:span(xs.map(x=>Number((time(x.a)-time(x.b)).toFixed(2)))),
      bedtime:pair('bedTotal',days),bedChange:span(xs.map(x=>Number(((x.a.bedTotal-x.b.bedTotal)/days).toFixed(2)))),
      lateNights:[sum(xs.map(x=>x.b.lateBed)),totals(xs,'lateBed')],
      household:pair('cash'),cash:d('cash'),spent:pair('spent'),purchases:pair('sale'),cooks:pair('cook'),
      unavailable:pair('empty'),beforeSleep:pair('mealGap',days),review:pair('review'),home:pair('homePractice'),
      fund:range(xs.map(x=>x.after.fund)),fundDelta:span(xs.map(x=>x.after.fund-x.before.fund)),
      postponed:totals(xs,'defers'),retries:totals(xs,'retries')}
  }
  const result={modes:{},byId:{},checks:{}}
  for(const g of ['all','gradual','single','peer']){
    result.modes[g]={}
    for(const day of checkpoints){
      const group=all.filter(r=>r.day===day&&r.group===g)
      if(!group.length)continue
      const m=result.modes[g][day]=stats(group)
      console.log(g,day,m.n,'wage',m.earned.join('->'),m.wage,'skills',m.practice.join('->'),m.skills.range)
    }
    result.byId[g]=Object.fromEntries(data[0].ids.map(id=>[id,stats(full.filter(x=>x.group===g&&x.id===id))]))
  }
  const ever=full.filter(x=>x.day===364),off=ever.filter(x=>x.mode==='off')
  const v=full.filter(x=>x.mode!=='off')
  const examples=v.map(x=>({seed:x.seed,mode:x.mode,id:x.id,day:x.day,name:x.a.name,
    change:x.a.wage-x.b.wage,cap:[x.b.cap,x.a.cap],income:[x.b.wage,x.a.wage],skills:[x.b.skills,x.a.skills]}))
    .sort((a,b)=>a.change-b.change)
  result.examples=[examples[0],examples.at(-1)]
  result.checks={seeds:seeds.length,worlds:full.length/16,pairsFromDay28:v.length,days:sum(full.map(r=>r.day))/16,
    residentDays:sum(full.map(r=>r.day)),wages:totals(full,'wage'),paidShifts:totals(full,'shifts'),
    wageShort:totals(full,'short'),workLate:totals(full,'workLate'),works:totals(full,'works'),
    noMeal:totals(full,'noMeal'),lateBed:totals(full,'lateBed'),latePractice:totals(full,'latePractice'),
    nightMin:Math.min(...full.map(x=>x.a.nightMin)),gapMax:Math.max(...full.map(x=>x.a.gapMax)),
    wealth:range(full.map(x=>x.after.total)),walletMin:Math.min(...full.map(x=>x.after.minWallet)),
    fundMin:Math.min(...full.map(x=>x.after.fundMin)),fundMax:Math.max(...full.map(x=>x.after.fundMax)),
    capDays:range(full.map(x=>x.a.cap)),capDaysOff:range(off.map(x=>x.a.cap)),
    maxLate:Math.max(...full.map(x=>x.a.bedMax)),maxEarly:Math.min(...full.map(x=>x.a.bedMin))}
  console.log('checks',JSON.stringify(result.checks))
  console.log('examples',JSON.stringify(result.examples))
  fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(result,null,2)+'\n')
}
const args=process.argv.slice(2)
if(args[0]==='summarize')summarize()
else for(const seed of args.length?args.map(Number):seeds){
  assert.ok(seeds.includes(seed))
  perSeed(seed)
}
