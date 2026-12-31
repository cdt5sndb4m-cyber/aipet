const {test}=require('node:test'),assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
const K=require('../tools/film_samples.cjs'),E=require('../World/session')
const F=require('../World/faces'),T=require('../World/tailor')
const ui=vm.createContext({BayWorld:E,BayCity:E.city,BayFaces:F,BayTailor:T,
  BayIdentity:require('../World/identity'),BayFolk:require('../World/folk'),BayAtelier:require('../World/atelier')})
vm.runInContext(fs.readFileSync(require.resolve('../World/fitting'),'utf8'),ui)

test('名片和联系人随当日外套、裤子与鞋子变化，整套原装回到完整立绘',()=>{
  const s=E.load(K.save(806,[K.begin[0]],1)).state
  assert.equal(s.ids.length,14)
  for(const id of s.ids){
    const p=s.roster[id],w=s.dressers[id],a=s.actors[id]
    a.mode='shop'
    const snapshot=E.dressing.current(s,id)
    for(const g of T.goods){
      w.fitting=g.id
      const current=E.dressing.current(s,id)
      assert.equal(current.suit[g.key],g.index)
      const before=JSON.stringify(w)
      for(const bust of [true,false]){
        const view=ui.BayFitting.portrait(s,p,bust)
        assert.match(view,/data-wearing="1"/,id)
        assert.ok(view.includes('data-face="'+id+'"'),id)
        assert.doesNotMatch(view,/undefined|NaN|data-original=/)
      }
      assert.equal(ui.BayFitting.person(s,id,snapshot).coat,snapshot.suit.coat)
      assert.equal(JSON.stringify(w),before)
    }
    delete w.fitting
    w.receipts=[]
    for(const bust of [true,false])
      assert.equal(ui.BayFitting.portrait(s,p,bust),ui.BayFolk.illustration(id,bust))
  }
})

test('雨天在路上的街坊更换雨衣，打开名片不更改当前穿搭或收据',()=>{
  const s=E.create(1,0,0,0)
  E.daily.setup(s)
  E.dressing.setup(s)
  s.dressers.shen.receipts.push({id:'slicker',at:0})
  s.actors.shen.mode='walk'
  const coat=E.dressing.current(s,'shen').suit.coat
  assert.equal(coat,T.find('slicker').index)
  const before=JSON.stringify(s.dressers.shen)
  assert.match(ui.BayFitting.portrait(s,s.roster.shen),/data-garments="4,/)
  assert.equal(JSON.stringify(s.dressers.shen),before)
})

test('上班时衣柜读出正在穿的工作服，收工后恢复衣架上原有的款名',()=>{
  const suit={coat:5,bottom:2,shoes:0}
  for(const [id,label] of [['npc3','咖啡馆制服'],['npc5','厨师服'],['npc9','港口工装'],['npc19','厨师服']]){
    const plain=ui.BayFitting.names(suit,id,false)
    assert.equal(plain,'海军绀西装 · 工装裤 · 短靴')
    assert.equal(ui.BayFitting.names(suit,id,true),label+' · 工装裤 · 短靴')
  }
  assert.equal(ui.BayFitting.names(suit,'npc8',true),'海军绀西装 · 工装裤 · 短靴')
})
