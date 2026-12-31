'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const BayFolk=require('../World/folk'),BayIdentity=require('../World/identity')
const {profiles}=require('../World/catalog'),{plates}=require('../World/plates')
const ctx={BayIdentity,BayFolk}
vm.runInNewContext(fs.readFileSync(require.resolve('../World/portrait'),'utf8'),ctx)
const P=ctx.BayPortrait

test('来宾头像和合影使用本地立绘同一取景框，竖图、方图等比居中，徽章完整落在画框内',()=>{
  for(const model of Object.keys(profiles)){
    const c={model,color:2,mark:'star'}
    assert.equal(P.source(c),model+'_idle.png')
    for(const bust of [false,true]){
      const [x,y,w,h]=BayFolk.frame(model,bust)
      const original=BayFolk.illustration(model,bust),guest=P.draw(c,bust)
      assert.equal(guest.match(/viewBox="([^"]+)"/)[1],original.match(/viewBox="([^"]+)"/)[1],model)
      assert.match(guest,/<image [^>]+width="300" height="300" preserveAspectRatio="xMidYMin meet"/)
      assert.ok(guest.includes('href="'+model+'_idle.png"'))
      assert.equal(y,0)
      assert.equal(w,h)
      if(!bust)assert.deepEqual([x,y,w,h],[0,0,300,300])
      else if(plates[model].face?.bust)assert.deepEqual([x+w/2,w],plates[model].face.bust)
      const [,cx,cy,scale]=guest.match(/data-pin="star" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"/).map(Number)
      const radius=13.6*scale
      assert.ok(cx-radius>=x&&cy-radius>=y&&cx+radius<=x+w&&cy+radius<=y+h,model)
      if(bust){
        assert.ok(Math.hypot(cx-x-w/2,cy-y-h/2)+radius<=w/2,model)
        assert.ok(cy-radius>y+h*.65,model)
      }
    }
  }
})

test('不把上传立绘或未经验证的型号拼成内置图片路径',()=>{
  for(const model of ['custom','../gpt','constructor','unknown']){
    const c={model,color:2,mark:'star'}
    assert.equal(BayFolk.frame(model,true),null)
    assert.equal(BayFolk.illustration(model,true),'')
    assert.throws(()=>P.source(c),/专属形象无效/)
    assert.throws(()=>P.draw(c),/专属形象无效/)
  }
})
