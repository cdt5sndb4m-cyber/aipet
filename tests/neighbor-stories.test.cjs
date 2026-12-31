'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const N=require('../World/neighbor-stories'),E=require('../World/session')
const C=E.city,X=require('../World/supply'),T=require('../World/transit')
const {visit}=require('../tools/whisper_samples.cjs')
const v=visit('gpt')
const oldTown=[...C.staff,...X.roles.map(([name],i)=>({id:'supply'+i,name}))]
const idle=()=>v.read(615,[],{commands:v.steps.slice(0,1)})

test('二十位店员和四位供货人各有性格、家里与双向故事，点击可以一路认识整座老城',()=>{
  const s=idle()
  assert.equal(Object.keys(s.player.contacts).length,0)
  const before=E.save(s,true),all=new Set(),voices=new Set(),households=new Set()
  const plain={floor:{supply:{},ties:{}}}
  const walk=id=>{
    if(all.has(id))return
    all.add(id)
    const row=N.worker(plain,id)
    assert.ok(row.temper.length>3)
    voices.add(row.voice)
    households.add(row.family)
    assert.ok(row.links.length>=2,row.name)
    for(const q of row.links){
      assert.notEqual(q.id,id)
      const peer=N.worker(plain,q.id),reply=peer.links.find(r=>r.id===id)
      assert.equal(q.name,peer.name)
      assert.equal(reply.name,row.name)
      assert.ok(reply.line&&q.line&&reply.role&&q.role)
      assert.notEqual(q.line,reply.line)
      walk(q.id)
    }
  }
  walk('npc0')
  assert.deepEqual([all.size,voices.size,households.size],[24,24,24])
  for(const n of oldTown){
    assert.ok(all.has(n.id))
    const q=N.worker(s,n.id),html=N.render(q)
    assert.equal(q.name,n.name)
    assert.match(html,/性格/)
    assert.match(html,/家里/)
    assert.doesNotMatch(html,/undefined|NaN|data-person|data-action|data-site|<script|[<>]小鲸|晚灯|小谷|小千|小克/)
  }
  assert.equal(E.save(s,true),before)
  assert.equal(N.worker(s,'shen'),undefined)
  assert.equal(N.worker(s,'__proto__'),undefined)
  assert.equal(N.worker(s,'guest1'),undefined)
  assert.equal(N.worker({},'supply0'),undefined)
  assert.ok(N.worker({},'npc3').links.every(q=>!q.id.startsWith('supply')))
})

test('店员同桌、跨区串门只按实际记录显示，旧档或没有饭局时不虚构次数',()=>{
  const s=idle(),before=E.save(s,true),later=v.read(1380)
  const known=N.worker({floor:{plans:{npc1:{friend:'npc2'}},ties:{}}},'npc1')
  assert.ok(known.links.every(q=>!q.meals))
  let shared=0
  for(const p of C.staff){
    const row=N.worker(later,p.id)
    for(const note of row.links){
      const record=later.floor.ties[[p.id,note.id].sort().join('/')]
      assert.equal(note.meals,record?.meals)
      if(note.meals)shared++
    }
  }
  assert.ok(shared>0)
  const link=T.links[0],q=link.worker,z=C.zones[link.from],pos=z.locals.indexOf(q)
  assert.equal(N.resident(s,z,pos).links.find(p=>p.id===link.friend.id).visits,s.groceries.transit.records[0].count)
  const old={...s,groceries:{...s.groceries,transit:null}}
  assert.equal(N.resident(old,z,pos).links.length,2)
  assert.equal(N.resident({},z,pos),undefined)
  assert.equal(N.resident(s,C.zones[0],0),undefined)
  assert.equal(E.save(s,true),before)
})

test('地图可按姓名找到店员、送货人和楼上街坊，不搜可联系居民和自建角色',()=>{
  const s=idle()
  s.roster.guest1={name:'自建街坊',custom:true}
  for(const input of ['小鲸','小谷','小克','晚灯','自建街坊','<i>','__proto__',''])assert.equal(N.search(s,input),'')
  assert.match(N.search(s,' 小 姚 '),/data-npc="npc1"/)
  assert.match(N.search(s,'陆行'),/data-supplier="supply3"/)
  assert.equal(N.search({},'陆行'),'')
  for(const p of [C.zones[1].locals[0],C.zones[63].locals[26]]){
    assert.ok(N.search(s,p.name).includes('data-room="'+p.room+'"'))
    assert.equal(N.search({},p.name),'')
  }
})

test('全部 1,701 位街坊用自己的真实岗位、住处与搭班人，画像稳定，链接指回原楼层',()=>{
  const s=idle(),before=JSON.stringify(s),profiles=new Set(),voices=new Set()
  let neighbors=0,shifts=0
  for(const z of C.zones.slice(1)){
    const homes=new Set(),tempers=new Set()
    for(const [i,p] of z.locals.entries()){
      const row=N.resident(s,z,i)
      assert.equal(row.id,p.id)
      assert.equal(row.name,p.name)
      const line=T.links.find(q=>q.worker===p)
      assert.equal(row.workplace,line?.friend.site||p.site)
      assert.ok(row.voice.includes(C.sites[p.site].title))
      if(line)assert.ok(row.links.find(q=>q.id===line.friend.id).line.includes(C.sites[row.workplace].title))
      voices.add(row.voice)
      assert.doesNotMatch(N.render(row),/undefined|NaN|data-person|data-action|<script/)
      tempers.add(row.temper)
      homes.add(row.family)
      profiles.add([row.temper,row.family,row.voice].join(' '))
      for(const link of row.links){
        const other=C.doors[link.room],target=C.zones[C.sites[other.site].zone]
        const person=target.locals.findIndex(q=>q.room===link.room)
        const friend=N.resident(s,target,person)
        assert.equal(link.name,friend.name)
        assert.equal(link.id,friend.id)
        const back=friend.links.find(q=>q.room===p.room)
        assert.ok(back)
        if(link.visits!=null){
          shifts++
          assert.equal(link.visits,back.visits)
          assert.notEqual(link.line,back.line)
          assert.equal(row.workplace,friend.workplace)
        }else{
          neighbors++
          assert.equal(p.home,other.site)
          assert.equal(link.topic,back.topic)
          assert.notEqual(link.line,back.line)
        }
      }
    }
    assert.equal(tempers.size,27)
    assert.equal(homes.size,27)
  }
  assert.deepEqual([profiles.size,voices.size,neighbors,shifts],[1701,1701,3402,T.links.length*2])
  assert.equal(JSON.stringify(s),before)
})
